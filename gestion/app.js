/* Interface de la gestion commerciale SYSCOHADA. Les données restent dans ce navigateur (localStorage). */
(function () {
  'use strict';
  const C = window.Compta;
  const CLE = 'gestion-syscohada-v1';
  let S = null;
  const UI = { du: '', au: '' };
  // Pont vers l'application mobile (Expo / React Native WebView), absent dans un navigateur.
  const RN = window.ReactNativeWebView || null;
  const versNatif = (msg) => RN && RN.postMessage(JSON.stringify(msg));

  /* ------------------------------------------------------------------ */
  /* Utilitaires d'affichage                                              */
  /* ------------------------------------------------------------------ */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const today = C.today;
  const fr = (d) => (d ? d.split('-').reverse().join('/') : '');
  const dec = () => +S.societe.decimales || 0;
  const fmt = (n, vide) => {
    n = +n || 0;
    if (!n && vide) return '';
    return n.toLocaleString('fr-FR', { minimumFractionDigits: dec(), maximumFractionDigits: dec() });
  };
  const money = (n) => `${fmt(n)} ${esc(S.societe.devise)}`;
  const plusJours = (d, j) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + j); return x.toISOString().slice(0, 10); };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(/\s/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };

  function toast(msg, erreur) {
    const t = $('#toast');
    t.textContent = msg; t.className = 'vu' + (erreur ? ' erreur' : '');
    clearTimeout(toast.t); toast.t = setTimeout(() => (t.className = ''), erreur ? 5000 : 2600);
  }

  function sauver() {
    const json = JSON.stringify(S);
    try { localStorage.setItem(CLE, json); } catch (e) { if (!RN) toast("Impossible d'enregistrer dans ce navigateur : " + e.message, true); }
    if (RN) { clearTimeout(sauver.t); sauver.t = setTimeout(() => versNatif({ type: 'save', data: json }), 300); }
  }
  function charger() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { d = null; }
    if (!d && window.__ETAT_NATIF__) { try { d = JSON.parse(window.__ETAT_NATIF__); } catch (e) { d = null; } }
    S = C.load(d);
    if (!d) S.nouveau = true;
    initPeriode();
  }
  function initPeriode() { UI.du = S.societe.exercice.debut; UI.au = S.societe.exercice.fin; }

  /** Exécute une modification, enregistre et rafraîchit ; affiche l'erreur éventuelle. */
  function agir(fn, msg) {
    try {
      const r = fn();
      delete S.nouveau;
      sauver();
      if (msg) toast(typeof msg === 'function' ? msg(r) : msg);
      rendre();
      return r ?? true;
    } catch (e) {
      if (!e.utilisateur) console.error(e);
      toast(e.message, true);
      return false;
    }
  }

  function telecharger(nom, contenu, type) {
    if (RN) return versNatif({ type: 'download', name: nom, content: contenu, mime: (type || 'text/plain').split(';')[0] });
    const blob = new Blob([contenu], { type: type || 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function csv(nom, entetes, lignes) {
    const c = (v) => {
      if (typeof v === 'number') return String(v).replace('.', ',');
      const s = String(v ?? '');
      return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const txt = '﻿' + [entetes, ...lignes].map((l) => l.map(c).join(';')).join('\r\n');
    telecharger(nom, txt, 'text/csv;charset=utf-8');
  }

  function majDatalist() {
    $('#dl-comptes').innerHTML = S.comptes.map((c) => `<option value="${esc(c.num)}">${esc(c.num)} – ${esc(c.intitule)}</option>`).join('');
  }

  /* ---- Dialogue ---- */
  const dlg = () => $('#dlg');
  function dialogue({ titre, corps, pied, etroit }) {
    const d = dlg();
    d.className = etroit ? 'etroit' : '';
    d.innerHTML = `<div class="dlg-tete"><h2>${titre}</h2><button type="button" class="fermer" data-close aria-label="Fermer">×</button></div>
      <div class="dlg-corps">${corps}</div>${pied ? `<div class="dlg-pied">${pied}</div>` : ''}`;
    if (!d.open) d.showModal();
    const f = d.querySelector('input:not([type=hidden]):not([readonly]), select, textarea');
    if (f && !etroit) setTimeout(() => f.focus(), 30);
    return d;
  }
  const fermer = () => dlg().open && dlg().close();
  function confirmer(titre, texte, libelle, action) {
    const d = dialogue({ titre, etroit: true, corps: `<p>${texte}</p>`, pied: `<button data-close>Annuler</button><button class="primaire" id="ok">${libelle}</button>` });
    $('#ok', d).onclick = () => { if (action() !== false) fermer(); };
  }
  function lireForm(f) {
    const o = {};
    for (const el of f.elements) if (el.name) o[el.name] = el.type === 'checkbox' ? el.checked : el.value;
    return o;
  }

  /* ---- Composants ---- */
  const badgeStatut = (d) => {
    if (d.type === 'devis') {
      const m = { brouillon: ['', 'En cours'], accepte: ['bleu', 'Accepté'], facture: ['vert', 'Facturé'], refuse: ['rouge', 'Refusé'] }[d.statut] || ['', d.statut];
      return `<span class="badge ${m[0]}">${m[1]}</span>`;
    }
    if (d.statut === 'brouillon') return '<span class="badge">Brouillon</span>';
    const p = C.statutPaiement(d);
    const cls = { 'soldé': 'vert', partiel: 'bleu', 'en retard': 'rouge', 'à régler': 'orange' }[p];
    return `<span class="badge ${cls}">${p === 'soldé' ? 'Soldé' : p === 'partiel' ? 'Partiel' : p === 'en retard' ? 'En retard' : 'À régler'}</span>`;
  };
  function periode(extra) {
    return `<div class="filtres">
      <label>Du <input type="date" id="p-du" value="${UI.du}"></label>
      <label>Au <input type="date" id="p-au" value="${UI.au}"></label>
      <button data-act="periode-exercice">Exercice</button>
      <button data-act="periode-mois">Mois en cours</button>
      <button data-act="periode-mois-prec">Mois précédent</button>
      ${extra || ''}
    </div>`;
  }
  const optionsTiers = (type, sel, vide = true) =>
    (vide ? '<option value="">— Choisir —</option>' : '') + S.tiers.filter((t) => !type || t.type === type)
      .sort((a, b) => a.nom.localeCompare(b.nom))
      .map((t) => `<option value="${t.id}" ${t.id === sel ? 'selected' : ''}>${esc(t.nom)} (${esc(t.code)})</option>`).join('');
  const optionsTresorerie = (sel) => C.comptesTresorerie().map((c) => `<option value="${c.num}" ${c.num === sel ? 'selected' : ''}>${c.num} – ${esc(c.intitule)}</option>`).join('');
  const titrePage = (titre, sous, actions) => `<div class="titre-page"><div><h1>${titre}</h1>${sous ? `<p>${sous}</p>` : ''}</div><div class="actions">${actions || ''}</div></div>`;
  const onglets = (route, liste, actif) => `<div class="onglets">${liste.map(([k, l]) => `<a href="#/${route}?o=${k}" class="${k === actif ? 'actif' : ''}">${l}</a>`).join('')}</div>`;

  /* ------------------------------------------------------------------ */
  /* Routage                                                              */
  /* ------------------------------------------------------------------ */
  function route() {
    const h = location.hash.replace(/^#\/?/, '');
    const [p, q] = h.split('?');
    return { page: p || 'accueil', params: Object.fromEntries(new URLSearchParams(q || '')) };
  }
  const PAGES = {};
  function rendre() {
    const { page, params } = route();
    const f = PAGES[page] || PAGES.accueil;
    $$('#nav a').forEach((a) => a.classList.toggle('actif', a.dataset.route === page));
    $('#nom-societe').textContent = S.societe.nom || 'Gestion commerciale';
    $('#nom-societe-mobile').textContent = S.societe.nom || 'Gestion commerciale';
    const ex = S.societe.exercice;
    $('#exercice-cours').textContent = `Exercice ${fr(ex.debut)} – ${fr(ex.fin)}`;
    document.title = `${S.societe.nom || 'Gestion'} – Gestion commerciale SYSCOHADA`;
    majDatalist();
    const y = window.scrollY;
    $('#vue').innerHTML = f(params);
    if (PAGES[page] && PAGES[page].apres) PAGES[page].apres(params);
    if (rendre.memePage === page) window.scrollTo(0, y); else window.scrollTo(0, 0);
    rendre.memePage = page;
  }

  /* ------------------------------------------------------------------ */
  /* Tableau de bord                                                      */
  /* ------------------------------------------------------------------ */
  PAGES.accueil = function () {
    const ex = S.societe.exercice;
    if (S.nouveau || (!S.ecritures.length && !S.documents.length && !S.tiers.length)) {
      return titrePage('Bienvenue', 'Gestion commerciale et comptabilité SYSCOHADA révisé') + `
      <div class="carte">
        <h2>Pour commencer</h2>
        <ol>
          <li>Renseignez votre entreprise (nom, RCCM, NCC/IFU, taux de TVA, devise) et les dates de l'exercice dans <a href="#/parametres">Paramètres</a>.</li>
          <li>Créez vos <a href="#/tiers">clients et fournisseurs</a> et vos <a href="#/articles">articles</a>.</li>
          <li>Établissez devis, factures et factures fournisseurs : à la validation, l'écriture comptable est générée automatiquement dans les journaux de ventes et d'achats.</li>
          <li>Enregistrez les encaissements et paiements ; consultez balance, grand livre, bilan, compte de résultat et TVA.</li>
        </ol>
        <p class="doux">Les données sont enregistrées uniquement dans ce navigateur. Pensez à faire des sauvegardes régulières (Paramètres → Sauvegarde).</p>
        <div class="actions"><button class="primaire" data-act="demo">Charger des données de démonstration</button><a class="btn" href="#/parametres">Paramétrer mon entreprise</a></div>
      </div>`;
    }
    const cr = C.compteResultat(ex.debut, ex.fin).valeurs;
    const m = C.mouvements({ au: today() });
    let treso = 0, clients = 0, fourn = 0;
    for (const [n, x] of Object.entries(m)) {
      const s = x.debit - x.credit;
      if (/^5/.test(n)) treso += s;
      if (/^41/.test(n)) clients += s;
      if (/^40/.test(n)) fourn -= s;
    }
    // Ventes mensuelles
    const mois = [];
    let d = new Date(ex.debut + 'T12:00:00Z');
    const fin = new Date(ex.fin + 'T12:00:00Z');
    while (d <= fin && mois.length < 24) {
      mois.push(d.toISOString().slice(0, 7));
      d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1, 12));
    }
    const ventes = Object.fromEntries(mois.map((k) => [k, 0]));
    for (const e of S.ecritures) {
      const k = e.date.slice(0, 7);
      if (!(k in ventes) || (e.origine && e.origine.type === 'cloture')) continue;
      for (const l of e.lignes) if (/^70/.test(l.compte)) ventes[k] += (l.credit || 0) - (l.debit || 0);
    }
    const max = Math.max(1, ...Object.values(ventes));
    const nomsMois = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
    const eclients = C.echeancier('vente').slice(0, 8), efourn = C.echeancier('achat').slice(0, 8);
    const bas = S.articles.filter((a) => a.type !== 'service' && a.stockMin && C.stock(a.id) <= a.stockMin);
    const brouillard = S.ecritures.filter((e) => e.statut === 'brouillard').length;
    const brouillons = S.documents.filter((x) => x.statut === 'brouillon' && x.type !== 'devis').length;
    const kpi = (l, v, neg) => `<div class="kpi"><div class="lib">${l}</div><div class="val ${neg && v < 0 ? 'neg' : ''}">${money(v)}</div></div>`;
    const ligneEch = (x) => `<tr><td>${esc(x.doc.numero)}</td><td>${esc(x.tiers ? x.tiers.nom : '')}</td><td>${fr(x.echeance)} ${x.echeance < today() ? '<span class="badge rouge">retard</span>' : ''}</td><td class="n">${fmt(x.reste)}</td></tr>`;
    return titrePage('Tableau de bord', `Exercice du ${fr(ex.debut)} au ${fr(ex.fin)}`,
      '<a class="btn primaire" href="#/ventes?o=factures&nouveau=facture">+ Facture</a><a class="btn" href="#/achats?nouveau=achat">+ Achat</a><a class="btn" href="#/reglements?nouveau=1">+ Règlement</a>') +
      (brouillard || brouillons ? `<div class="alerte">${brouillons ? `${brouillons} document(s) au brouillon non validé(s). ` : ''}${brouillard ? `${brouillard} écriture(s) au brouillard à valider dans <a href="#/ecritures">Journaux</a>.` : ''}</div>` : '') +
      `<div class="grille">
        ${kpi("Chiffre d'affaires HT", cr.XB || 0)}
        ${kpi('Marge commerciale', cr.XA || 0, true)}
        ${kpi('Résultat provisoire', cr.XI || 0, true)}
        ${kpi('Trésorerie disponible', treso, true)}
        ${kpi('Créances clients', clients)}
        ${kpi('Dettes fournisseurs', fourn)}
      </div>
      <div class="carte"><h2>Ventes HT par mois</h2>
        <div class="barres">${mois.map((k) => `<div class="col" title="${nomsMois[+k.slice(5) - 1]} ${k.slice(0, 4)} : ${fmt(ventes[k])}"><div class="b" style="height:${Math.max(0, ventes[k]) / max * 100}%"></div><div class="m">${nomsMois[+k.slice(5) - 1]}</div></div>`).join('')}</div>
      </div>
      <div class="deux">
        <div class="carte"><h2>Clients : à encaisser</h2>${eclients.length ? `<div class="tableau"><table><thead><tr><th>Facture</th><th>Client</th><th>Échéance</th><th class="n">Reste dû</th></tr></thead><tbody>${eclients.map(ligneEch).join('')}</tbody></table></div>` : '<p class="doux">Aucune facture en attente de règlement.</p>'}</div>
        <div class="carte"><h2>Fournisseurs : à payer</h2>${efourn.length ? `<div class="tableau"><table><thead><tr><th>Pièce</th><th>Fournisseur</th><th>Échéance</th><th class="n">Reste dû</th></tr></thead><tbody>${efourn.map(ligneEch).join('')}</tbody></table></div>` : '<p class="doux">Aucune facture fournisseur à payer.</p>'}</div>
      </div>
      ${bas.length ? `<div class="carte"><h2>Articles sous le stock minimum</h2><div class="tableau"><table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Stock</th><th class="n">Minimum</th></tr></thead><tbody>${bas.map((a) => `<tr><td>${esc(a.ref)}</td><td>${esc(a.designation)}</td><td class="n">${C.stock(a.id)}</td><td class="n">${a.stockMin}</td></tr>`).join('')}</tbody></table></div></div>` : ''}`;
  };

  /* ------------------------------------------------------------------ */
  /* Ventes et achats                                                     */
  /* ------------------------------------------------------------------ */
  function listeDocuments(types, params) {
    const q = (params.q || '').toLowerCase();
    const st = params.st || '';
    let docs = S.documents.filter((d) => types.includes(d.type));
    if (q) docs = docs.filter((d) => {
      const t = C.tiers(d.tiersId);
      return [d.numero, d.refExterne, d.objet, t && t.nom].some((x) => (x || '').toLowerCase().includes(q));
    });
    if (st) docs = docs.filter((d) => (st === 'brouillon' ? d.statut === 'brouillon' : st === 'impaye' ? d.statut === 'valide' && C.resteDu(d) > 0 : st === 'solde' ? d.statut === 'valide' && C.resteDu(d) <= 0 : true));
    docs.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.numero || '').localeCompare(a.numero || '')));
    const devis = types[0] === 'devis';
    const rows = docs.map((d) => {
      const t = C.tiers(d.tiersId), tot = C.totaux(d), cfg = C.DOCS[d.type];
      const avoir = cfg.signe < 0;
      const actions = [`<button class="mini" data-act="voir-doc" data-id="${d.id}">Voir</button>`];
      if (d.statut === 'brouillon' || (devis && d.statut !== 'facture')) actions.push(`<button class="mini" data-act="editer-doc" data-id="${d.id}">Modifier</button>`);
      if (cfg.compta && d.statut === 'brouillon') actions.push(`<button class="mini primaire" data-act="valider-doc" data-id="${d.id}">Valider</button>`);
      if (devis && d.statut !== 'facture') actions.push(`<button class="mini primaire" data-act="convertir-devis" data-id="${d.id}">Facturer</button>`);
      if (cfg.compta && d.statut === 'valide' && C.resteDu(d) > 0) actions.push(`<button class="mini" data-act="regler-doc" data-id="${d.id}">${(cfg.sens === 'vente') === !avoir ? 'Encaisser' : 'Payer'}</button>`);
      if (cfg.compta && d.statut === 'valide' && !avoir) actions.push(`<button class="mini" data-act="avoir-doc" data-id="${d.id}">Avoir</button>`);
      if (d.statut !== 'valide' && d.statut !== 'facture') actions.push(`<button class="mini danger" data-act="supprimer-doc" data-id="${d.id}">Supprimer</button>`);
      return `<tr>
        <td>${fr(d.date)}</td>
        <td><strong>${esc(d.numero || '(brouillon)')}</strong>${avoir ? ' <span class="badge orange">avoir</span>' : ''}${d.refExterne ? `<div class="doux petit">Réf. ${esc(d.refExterne)}</div>` : ''}</td>
        <td>${esc(t ? t.nom : '?')}${d.objet ? `<div class="doux petit">${esc(d.objet)}</div>` : ''}</td>
        <td class="n">${fmt(tot.ht)}</td><td class="n">${fmt(tot.ttc)}</td>
        <td class="n">${devis ? '' : d.statut === 'valide' ? fmt(C.resteDu(d)) : ''}</td>
        <td>${badgeStatut(d)}</td>
        <td class="actions-cell">${actions.join('')}</td></tr>`;
    }).join('');
    const tot = docs.filter((d) => d.statut === 'valide' || devis).reduce((s, d) => { const t = C.totaux(d), sg = C.DOCS[d.type].signe || 1; s.ht += sg * t.ht; s.ttc += sg * t.ttc; s.reste += devis ? 0 : sg * C.resteDu(d); return s; }, { ht: 0, ttc: 0, reste: 0 });
    return `<div class="filtres">
        <label>Recherche <input type="search" id="f-q" value="${esc(params.q || '')}" placeholder="N°, tiers, objet…"></label>
        ${devis ? '' : `<label>Statut <select id="f-st"><option value="">Tous</option><option value="brouillon" ${st === 'brouillon' ? 'selected' : ''}>Brouillons</option><option value="impaye" ${st === 'impaye' ? 'selected' : ''}>Non soldés</option><option value="solde" ${st === 'solde' ? 'selected' : ''}>Soldés</option></select></label>`}
      </div>
      <div class="tableau"><table><thead><tr><th>Date</th><th>Numéro</th><th>Tiers</th><th class="n">Total HT</th><th class="n">Total TTC</th><th class="n">${devis ? '' : 'Reste dû'}</th><th>Statut</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="8" class="vide">Aucun document.</td></tr>'}</tbody>
      ${docs.length ? `<tfoot><tr class="total"><td colspan="3">Total ${devis ? '' : 'validé (avoirs déduits)'}</td><td class="n">${fmt(tot.ht)}</td><td class="n">${fmt(tot.ttc)}</td><td class="n">${devis ? '' : fmt(tot.reste)}</td><td colspan="2"></td></tr></tfoot>` : ''}
      </table></div>`;
  }
  function filtresDocs(route) {
    const go = () => {
      const p = new URLSearchParams(location.hash.split('?')[1] || '');
      const q = $('#f-q'), st = $('#f-st');
      if (q) (q.value ? p.set('q', q.value) : p.delete('q'));
      if (st) (st.value ? p.set('st', st.value) : p.delete('st'));
      history.replaceState(null, '', `#/${route}?${p}`);
      rendre();
    };
    const q = $('#f-q');
    if (q) q.addEventListener('input', () => { clearTimeout(filtresDocs.t); filtresDocs.t = setTimeout(() => { go(); const n = $('#f-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
    const st = $('#f-st'); if (st) st.addEventListener('change', go);
  }

  PAGES.ventes = function (p) {
    const o = p.o === 'devis' ? 'devis' : 'factures';
    return titrePage('Ventes', 'Devis, factures et avoirs clients',
      `<button data-act="nouveau-doc" data-type="devis">+ Devis</button><button class="primaire" data-act="nouveau-doc" data-type="facture">+ Facture</button><button data-act="nouveau-doc" data-type="avoir">+ Avoir</button>`) +
      onglets('ventes', [['factures', 'Factures & avoirs'], ['devis', 'Devis']], o) +
      listeDocuments(o === 'devis' ? ['devis'] : ['facture', 'avoir'], p);
  };
  PAGES.ventes.apres = (p) => { filtresDocs('ventes'); if (p.nouveau) { history.replaceState(null, '', '#/ventes?o=factures'); editerDocument(p.nouveau); } };
  PAGES.achats = function (p) {
    return titrePage('Achats', 'Factures et avoirs fournisseurs',
      `<button class="primaire" data-act="nouveau-doc" data-type="achat">+ Facture fournisseur</button><button data-act="nouveau-doc" data-type="avoir_achat">+ Avoir fournisseur</button>`) +
      listeDocuments(['achat', 'avoir_achat'], p);
  };
  PAGES.achats.apres = (p) => { filtresDocs('achats'); if (p.nouveau) { history.replaceState(null, '', '#/achats'); editerDocument(p.nouveau); } };

  /* ---- Éditeur de document ---- */
  const ligneVide = () => ({ articleId: '', designation: '', unite: '', qte: 1, pu: 0, remise: 0, tva: S.societe.tva, compte: '' });
  function ligneDocHTML(l, vente) {
    const taux = [...new Set([0, +S.societe.tva, +l.tva || 0])].sort((a, b) => a - b);
    const a = l.articleId && C.article(l.articleId);
    const defaut = a ? (vente ? a.compteVente : a.compteAchat) : (vente ? '701' : '601');
    return `<tr>
      <td class="c-art"><select data-f="articleId"><option value="">— Ligne libre —</option>${S.articles.map((x) => `<option value="${x.id}" ${x.id === l.articleId ? 'selected' : ''}>${esc(x.ref)} – ${esc(x.designation)}</option>`).join('')}</select></td>
      <td class="c-des"><input data-f="designation" value="${esc(l.designation)}" placeholder="Désignation"></td>
      <td class="c-q"><input data-f="qte" inputmode="decimal" value="${l.qte}" aria-label="Quantité"></td>
      <td class="c-pu"><input data-f="pu" inputmode="decimal" value="${l.pu}" aria-label="Prix unitaire HT"></td>
      <td class="c-r"><input data-f="remise" inputmode="decimal" value="${l.remise || 0}" aria-label="Remise %"></td>
      <td class="c-t"><select data-f="tva" aria-label="TVA %">${taux.map((t) => `<option value="${t}" ${+t === +l.tva ? 'selected' : ''}>${t} %</option>`).join('')}</select></td>
      <td class="c-c"><input data-f="compte" list="dl-comptes" value="${esc(l.compte || '')}" placeholder="${defaut}" aria-label="Compte" title="Compte de ${vente ? 'produit' : 'charge'} (laisser vide pour le compte de l'article)"></td>
      <td class="c-m num" data-m>${fmt(C.baseLigne(l))}</td>
      <td><button type="button" class="mini danger" data-suppr-ligne aria-label="Supprimer la ligne">×</button></td>
    </tr>`;
  }
  function editerDocument(type, id, preset) {
    const cfg = C.DOCS[type];
    const vente = cfg.sens === 'vente';
    const typeTiers = vente ? 'client' : 'fournisseur';
    const d0 = id ? clone(C.document(id)) : Object.assign({ type, date: today(), echeance: plusJours(today(), 30), lignes: [ligneVide()] }, preset || {});
    const nbTiers = S.tiers.filter((t) => t.type === typeTiers).length;
    const d = dialogue({
      titre: `${id ? 'Modifier' : 'Nouveau'} : ${cfg.label.toLowerCase()}${d0.numero ? ' ' + esc(d0.numero) : ''}`,
      corps: `<form id="f-doc" class="formulaire">
          <label>${vente ? 'Client' : 'Fournisseur'} *<select name="tiersId" required>${optionsTiers(typeTiers, d0.tiersId)}</select>
            ${nbTiers ? '' : `<span class="petit">Aucun ${typeTiers} : <a href="#" data-act="tiers-rapide" data-type="${typeTiers}" data-doc="${type}">en créer un</a></span>`}</label>
          <label>Date *<input type="date" name="date" value="${d0.date}" required></label>
          <label>${type === 'devis' ? 'Valable jusqu\'au' : 'Échéance'}<input type="date" name="echeance" value="${d0.echeance || ''}"></label>
          ${vente ? '' : `<label>N° de facture du fournisseur<input name="refExterne" value="${esc(d0.refExterne || '')}"></label>`}
          <label class="large">Objet<input name="objet" value="${esc(d0.objet || '')}" placeholder="Facultatif"></label>
        </form>
        <h3>Lignes <span class="doux petit">(prix hors taxes)</span></h3>
        <div class="tableau"><table class="lignes-doc"><thead><tr><th>Article</th><th>Désignation</th><th>Qté</th><th>P.U. HT</th><th>Rem. %</th><th>TVA</th><th>Compte</th><th class="n">Montant HT</th><th></th></tr></thead>
          <tbody id="lignes">${d0.lignes.map((l) => ligneDocHTML(l, vente)).join('')}</tbody></table></div>
        <p><button type="button" id="ajout-ligne">+ Ajouter une ligne</button></p>
        <div class="deux"><label class="formulaire" style="display:block"><span class="doux petit">Notes / conditions</span><textarea id="notes">${esc(d0.notes ?? (vente ? S.societe.conditions : ''))}</textarea></label><div class="totaux" id="totaux"></div></div>`,
      pied: `<button data-close>Annuler</button><button id="enr">${cfg.compta ? 'Enregistrer en brouillon' : 'Enregistrer'}</button>${cfg.compta ? '<button class="primaire" id="enr-val">Enregistrer et valider</button>' : ''}`,
    });
    d.className = '';
    const tb = $('#lignes', d);
    const lire = () => $$('tr', tb).map((tr) => {
      const g = (f) => $(`[data-f="${f}"]`, tr).value;
      return { articleId: g('articleId'), designation: g('designation').trim(), unite: (C.article(g('articleId')) || {}).unite || '', qte: num(g('qte')), pu: num(g('pu')), remise: num(g('remise')), tva: num(g('tva')), compte: g('compte').trim() };
    });
    const total = () => {
      const ls = lire();
      $$('tr', tb).forEach((tr, i) => { $('[data-m]', tr).textContent = fmt(C.baseLigne(ls[i])); });
      const t = C.totaux({ lignes: ls });
      $('#totaux', d).innerHTML = `<div><span>Total HT</span><span>${money(t.ht)}</span></div>
        ${t.detail.filter((x) => x.taux).map((x) => `<div><span>TVA ${x.taux} % sur ${fmt(x.base)}</span><span>${money(x.tva)}</span></div>`).join('') || '<div><span>TVA</span><span>' + money(0) + '</span></div>'}
        <div class="ttc"><span>Total TTC</span><span>${money(t.ttc)}</span></div>`;
    };
    tb.addEventListener('input', total);
    tb.addEventListener('change', (e) => {
      if (e.target.dataset.f === 'articleId') {
        const tr = e.target.closest('tr'), a = C.article(e.target.value);
        if (a) {
          $('[data-f="designation"]', tr).value = a.designation;
          $('[data-f="pu"]', tr).value = vente ? a.prixVente : a.prixAchat;
          const tv = a.tva === false ? 0 : S.societe.tva;
          $('[data-f="tva"]', tr).value = String(tv);
          $('[data-f="compte"]', tr).placeholder = vente ? a.compteVente : a.compteAchat;
        } else $('[data-f="compte"]', tr).placeholder = vente ? '701' : '601';
      }
      total();
    });
    tb.addEventListener('click', (e) => {
      if (e.target.matches('[data-suppr-ligne]')) { e.target.closest('tr').remove(); if (!tb.children.length) tb.insertAdjacentHTML('beforeend', ligneDocHTML(ligneVide(), vente)); total(); }
    });
    $('#ajout-ligne', d).onclick = () => { tb.insertAdjacentHTML('beforeend', ligneDocHTML(ligneVide(), vente)); $('tr:last-child select', tb).focus(); total(); };
    total();
    const enregistrer = (valider) => {
      const f = lireForm($('#f-doc', d));
      const doc = Object.assign({}, id ? { id } : {}, d0.devisId ? { devisId: d0.devisId } : {}, d0.avoirDe ? { avoirDe: d0.avoirDe } : {}, { type, tiersId: f.tiersId, date: f.date, echeance: f.echeance, objet: f.objet.trim(), refExterne: (f.refExterne || '').trim(), notes: $('#notes', d).value, lignes: lire() });
      const r = agir(() => { const x = C.saveDocument(doc); if (valider) C.validerDocument(x.id); return x; },
        (x) => (valider ? `${cfg.label} ${x.numero} validée et comptabilisée.` : `${cfg.label} enregistré${type === 'devis' ? '' : ' au brouillon'}.`));
      if (r) { fermer(); if (valider) apercuDocument(r.id); }
    };
    $('#enr', d).onclick = () => enregistrer(false);
    if (cfg.compta) $('#enr-val', d).onclick = () => enregistrer(true);
  }

  /* ---- Aperçu / impression ---- */
  function pieceHTML(doc) {
    const s = S.societe, t = C.tiers(doc.tiersId) || {}, cfg = C.DOCS[doc.type], tot = C.totaux(doc);
    const vente = cfg.sens === 'vente';
    const titre = doc.type === 'facture' ? 'FACTURE' : doc.type === 'avoir' ? 'FACTURE D\'AVOIR' : doc.type === 'devis' ? 'DEVIS' : cfg.label.toUpperCase();
    const ref = doc.avoirDe ? C.document(doc.avoirDe) : null;
    const regle = doc.statut === 'valide' ? C.regle(doc.id) : 0;
    const coord = (x) => [x.adresse, [x.ville, x.pays].filter(Boolean).join(', '), x.tel && 'Tél. ' + x.tel, x.email].filter(Boolean).map(esc).join('<br>');
    const ids = (x) => [x.rccm && 'RCCM : ' + esc(x.rccm), x.ncc && 'N° contribuable : ' + esc(x.ncc)].filter(Boolean).join(' · ');
    const emetteur = vente ? s : t, dest = vente ? t : s;
    return `<div class="piece">
      <div class="p-tete">
        <div class="p-soc"><strong>${esc(emetteur.nom)}</strong>${emetteur.forme ? ' ' + esc(emetteur.forme) : ''}<br>${coord(emetteur)}${ids(emetteur) ? '<br>' + ids(emetteur) : ''}</div>
        <div class="p-titre"><h1>${titre}</h1><div><strong>N° ${esc(doc.numero || 'BROUILLON')}</strong></div>
          <div>Date : ${fr(doc.date)}</div>${doc.echeance ? `<div>${doc.type === 'devis' ? 'Valable jusqu\'au' : 'Échéance'} : ${fr(doc.echeance)}</div>` : ''}
          ${doc.refExterne ? `<div>Réf. fournisseur : ${esc(doc.refExterne)}</div>` : ''}${ref ? `<div>Avoir sur facture ${esc(ref.numero)}</div>` : ''}</div>
      </div>
      <div class="p-dest"><div class="doux petit">${vente ? 'Client' : 'Destinataire'}</div><strong>${esc(dest.nom)}</strong>${t.code && vente ? ` (${esc(t.code)})` : ''}<br>${coord(dest)}${ids(dest) ? '<br>' + ids(dest) : ''}</div>
      ${doc.objet ? `<p><strong>Objet :</strong> ${esc(doc.objet)}</p>` : ''}
      <table><thead><tr><th>Désignation</th><th class="n">Qté</th><th class="n">P.U. HT</th><th class="n">Remise</th><th class="n">TVA</th><th class="n">Montant HT</th></tr></thead>
        <tbody>${doc.lignes.map((l) => `<tr><td>${esc(l.designation)}</td><td class="n">${l.qte}${l.unite ? ' ' + esc(l.unite) : ''}</td><td class="n">${fmt(l.pu)}</td><td class="n">${l.remise ? l.remise + ' %' : ''}</td><td class="n">${l.tva} %</td><td class="n">${fmt(C.baseLigne(l))}</td></tr>`).join('')}</tbody></table>
      <div class="totaux" style="margin-top:12px">
        <div><span>Total HT</span><span>${money(tot.ht)}</span></div>
        ${tot.detail.filter((x) => x.taux).map((x) => `<div><span>TVA ${x.taux} % (base ${fmt(x.base)})</span><span>${money(x.tva)}</span></div>`).join('')}
        <div class="ttc"><span>Net à payer TTC</span><span>${money(tot.ttc)}</span></div>
        ${regle ? `<div><span>Déjà réglé</span><span>${money(regle)}</span></div><div class="ttc"><span>Reste dû</span><span>${money(tot.ttc - regle)}</span></div>` : ''}
      </div>
      <p class="lettres">Arrêté${doc.type === 'devis' ? ' le présent devis' : 'e la présente facture'} à la somme de : <strong>${esc(cap(C.enLettres(tot.ttc)))} ${esc(s.devise === 'FCFA' ? 'francs CFA' : s.devise)}</strong>.</p>
      ${doc.notes ? `<p>${esc(doc.notes).replace(/\n/g, '<br>')}</p>` : ''}
      ${vente && s.banque ? `<p class="petit">Coordonnées bancaires : ${esc(s.banque)}</p>` : ''}
      <div class="p-pied">${esc(s.nom)}${s.forme ? ' – ' + esc(s.forme) : ''}${s.regime ? ' – Régime : ' + esc(s.regime) : ''}${ids(s) ? ' – ' + ids(s) : ''}</div>
    </div>`;
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  function apercuDocument(id) {
    const doc = C.document(id);
    if (!doc) return;
    const e = doc.ecritureId && C.ecriture(doc.ecritureId);
    const d = dialogue({
      titre: `${C.DOCS[doc.type].label} ${esc(doc.numero || '(brouillon)')}`,
      corps: pieceHTML(doc) + (e ? `<h3>Écriture comptable ${esc(e.numero)}</h3>${tableEcriture(e)}` : '') + historiqueReglements(doc),
      pied: `<button data-close>Fermer</button><button class="primaire" id="imprimer">Imprimer / PDF</button>`,
    });
    $('#imprimer', d).onclick = () => imprimer(pieceHTML(doc));
  }
  function historiqueReglements(doc) {
    const rs = S.reglements.filter((r) => r.documentId === doc.id);
    if (!rs.length) return '';
    return `<h3>Règlements</h3><div class="tableau"><table><thead><tr><th>Date</th><th>Compte</th><th>Référence</th><th class="n">Montant</th><th></th></tr></thead><tbody>
      ${rs.map((r) => `<tr><td>${fr(r.date)}</td><td>${r.tresorerie} – ${esc(C.intitule(r.tresorerie))}</td><td>${esc(r.reference || '')}</td><td class="n">${fmt(r.montant)}</td><td>${r.annule ? '<span class="badge rouge">annulé</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function imprimer(html) {
    if (RN) return versNatif({ type: 'print', html: `<div class="impression">${html}</div>` });
    const z = $('#impression');
    z.innerHTML = html;
    document.body.classList.add('imprime-piece');
    const fin = () => { document.body.classList.remove('imprime-piece'); z.innerHTML = ''; window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    setTimeout(() => { window.print(); setTimeout(fin, 500); }, 50);
  }
  function tableEcriture(e) {
    return `<div class="tableau"><table><thead><tr><th>Compte</th><th>Intitulé</th><th>Libellé</th><th class="n">Débit</th><th class="n">Crédit</th></tr></thead><tbody>
      ${e.lignes.map((l) => `<tr><td>${esc(l.compte)}</td><td>${esc(C.intitule(l.compte))}${l.tiersId ? ` <span class="badge">${esc((C.tiers(l.tiersId) || {}).nom || '')}</span>` : ''}</td><td>${esc(l.libelle || e.libelle)}</td><td class="n">${fmt(l.debit, 1)}</td><td class="n">${fmt(l.credit, 1)}</td></tr>`).join('')}
      </tbody></table></div>`;
  }

  /* ------------------------------------------------------------------ */
  /* Règlements et trésorerie                                             */
  /* ------------------------------------------------------------------ */
  PAGES.reglements = function (p) {
    const o = ['echeancier', 'tresorerie'].includes(p.o) ? p.o : 'liste';
    let html = titrePage('Règlements & trésorerie', 'Encaissements clients, paiements fournisseurs, dépenses et recettes diverses',
      `<button class="primaire" data-act="nouveau-reglement">+ Règlement client / fournisseur</button><button data-act="operation" data-sens="depense">+ Dépense diverse</button><button data-act="operation" data-sens="recette">+ Recette diverse</button>`) +
      onglets('reglements', [['liste', 'Règlements'], ['echeancier', 'Échéancier'], ['tresorerie', 'Soldes de trésorerie']], o);
    if (o === 'liste') {
      const rs = [...S.reglements].sort((a, b) => (a.date < b.date ? 1 : -1));
      html += `<div class="tableau"><table><thead><tr><th>Date</th><th>Tiers</th><th>Sens</th><th>Document</th><th>Compte</th><th>Référence</th><th class="n">Montant</th><th></th></tr></thead><tbody>
        ${rs.map((r) => { const t = C.tiers(r.tiersId), d = r.documentId && C.document(r.documentId); return `<tr>
          <td>${fr(r.date)}</td><td>${esc(t ? t.nom : '?')}</td><td>${r.sens === 'encaissement' ? '<span class="badge vert">Encaissement</span>' : '<span class="badge orange">Décaissement</span>'}</td>
          <td>${d ? esc(d.numero) : '<span class="doux">acompte / sans pièce</span>'}</td><td>${r.tresorerie} – ${esc(C.intitule(r.tresorerie))}</td><td>${esc(r.reference || '')}</td>
          <td class="n">${fmt(r.montant)}</td><td class="actions-cell">${r.annule ? '<span class="badge rouge">annulé</span>' : `<button class="mini danger" data-act="annuler-reglement" data-id="${r.id}">Annuler</button>`}</td></tr>`; }).join('') || '<tr><td colspan="8" class="vide">Aucun règlement.</td></tr>'}
        </tbody></table></div>
        <p class="doux petit">Les dépenses et recettes diverses (sans facture) sont comptabilisées directement dans les journaux de trésorerie : voir <a href="#/ecritures">Journaux</a>.</p>`;
    } else if (o === 'echeancier') {
      for (const [sens, titre] of [['vente', 'Clients – factures à encaisser'], ['achat', 'Fournisseurs – factures à payer']]) {
        const e = C.echeancier(sens);
        const tot = e.reduce((s, x) => s + (C.DOCS[x.doc.type].signe) * x.reste, 0);
        html += `<h2>${titre}</h2><div class="tableau"><table><thead><tr><th>Échéance</th><th>Pièce</th><th>Tiers</th><th class="n">TTC</th><th class="n">Réglé</th><th class="n">Reste</th><th>Retard</th><th></th></tr></thead><tbody>
          ${e.map((x) => { const j = Math.floor((new Date(today()) - new Date(x.echeance)) / 864e5); return `<tr><td>${fr(x.echeance)}</td><td>${esc(x.doc.numero)}${C.DOCS[x.doc.type].signe < 0 ? ' <span class="badge orange">avoir</span>' : ''}</td><td>${esc(x.tiers ? x.tiers.nom : '')}</td>
            <td class="n">${fmt(x.ttc)}</td><td class="n">${fmt(x.regle, 1)}</td><td class="n"><strong>${fmt(x.reste)}</strong></td><td>${j > 0 ? `<span class="badge rouge">${j} j</span>` : ''}</td>
            <td class="actions-cell"><button class="mini" data-act="regler-doc" data-id="${x.doc.id}">Régler</button></td></tr>`; }).join('') || '<tr><td colspan="8" class="vide">Rien à régler.</td></tr>'}
          </tbody>${e.length ? `<tfoot><tr class="total"><td colspan="5">Total net</td><td class="n">${fmt(tot)}</td><td colspan="2"></td></tr></tfoot>` : ''}</table></div>`;
      }
    } else {
      const m = C.mouvements({ au: today() });
      const cs = S.comptes.filter((c) => /^5/.test(c.num));
      let t = 0;
      html += `<div class="tableau"><table><thead><tr><th>Compte</th><th>Intitulé</th><th class="n">Entrées</th><th class="n">Sorties</th><th class="n">Solde au ${fr(today())}</th><th></th></tr></thead><tbody>
        ${cs.filter((c) => m[c.num]).map((c) => { const x = m[c.num], s = x.debit - x.credit; t += s; return `<tr><td>${c.num}</td><td>${esc(c.intitule)}</td><td class="n">${fmt(x.debit)}</td><td class="n">${fmt(x.credit)}</td><td class="n"><strong>${fmt(s)}</strong></td><td class="actions-cell"><a class="btn mini" href="#/grand-livre?c=${c.num}">Détail</a></td></tr>`; }).join('') || '<tr><td colspan="6" class="vide">Aucun mouvement de trésorerie.</td></tr>'}
        </tbody><tfoot><tr class="total"><td colspan="4">Trésorerie nette</td><td class="n">${fmt(t)}</td><td></td></tr></tfoot></table></div>
        <p class="doux petit">Pour un virement entre comptes (banque → caisse, dépôt d'espèces…), passez une écriture au journal de trésorerie dans <a href="#/ecritures">Journaux &amp; saisie</a>.</p>`;
    }
    return html;
  };
  PAGES.reglements.apres = (p) => { if (p.nouveau) { history.replaceState(null, '', '#/reglements'); formReglement(); } };

  function formReglement(docId) {
    const doc0 = docId && C.document(docId);
    const d = dialogue({
      titre: 'Nouveau règlement', etroit: true,
      corps: `<form id="f-reg" class="formulaire">
        <label class="large">Tiers *<select name="tiersId" id="r-tiers"><option value="">— Choisir —</option>
          <optgroup label="Clients">${optionsTiers('client', doc0 && doc0.tiersId, false)}</optgroup>
          <optgroup label="Fournisseurs">${optionsTiers('fournisseur', doc0 && doc0.tiersId, false)}</optgroup></select></label>
        <label class="large">Pièce réglée<select name="documentId" id="r-doc"></select></label>
        <label>Sens<select name="sens" id="r-sens"><option value="encaissement">Encaissement (entrée)</option><option value="decaissement">Décaissement (sortie)</option></select></label>
        <label>Montant *<input name="montant" id="r-mt" inputmode="decimal" required></label>
        <label>Date *<input type="date" name="date" value="${today()}"></label>
        <label>Compte de trésorerie<select name="tresorerie">${optionsTresorerie('521')}</select></label>
        <label class="large">Référence (n° chèque, virement, transaction Mobile Money…)<input name="reference"></label>
      </form>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    const majDocs = (sel) => {
      const tid = $('#r-tiers', d).value, t = C.tiers(tid);
      const docs = S.documents.filter((x) => x.tiersId === tid && x.statut === 'valide' && C.resteDu(x) > 0);
      $('#r-doc', d).innerHTML = '<option value="">— Aucune (acompte / règlement global) —</option>' + docs.map((x) => `<option value="${x.id}" ${x.id === sel ? 'selected' : ''}>${esc(x.numero)} du ${fr(x.date)} – reste ${fmt(C.resteDu(x))}</option>`).join('');
      if (t) $('#r-sens', d).value = t.type === 'client' ? 'encaissement' : 'decaissement';
      majDoc();
    };
    const majDoc = () => {
      const x = C.document($('#r-doc', d).value);
      if (!x) return;
      const cfg = C.DOCS[x.type];
      $('#r-mt', d).value = C.resteDu(x);
      $('#r-sens', d).value = (cfg.sens === 'vente') === (cfg.signe > 0) ? 'encaissement' : 'decaissement';
    };
    $('#r-tiers', d).onchange = () => majDocs();
    $('#r-doc', d).onchange = majDoc;
    majDocs(docId);
    $('#ok', d).onclick = () => {
      const f = lireForm($('#f-reg', d));
      f.montant = num(f.montant);
      if (agir(() => C.addReglement(f), 'Règlement enregistré et comptabilisé.')) fermer();
    };
  }

  function formOperation(sens) {
    const dep = sens === 'depense';
    const suggestions = dep
      ? [['605', 'Autres achats'], ['6052', 'Électricité'], ['6051', 'Eau'], ['618', 'Carburant / transport'], ['622', 'Loyer'], ['624', 'Entretien, réparations'], ['625', 'Assurance'], ['628', 'Téléphone, internet'], ['631', 'Frais bancaires'], ['641', 'Impôts et taxes'], ['661', 'Salaires'], ['658', 'Charges diverses']]
      : [['707', 'Produits accessoires'], ['706', 'Services vendus'], ['701', 'Ventes de marchandises (comptoir)'], ['758', 'Produits divers'], ['771', 'Intérêts reçus']];
    const d = dialogue({
      titre: dep ? 'Dépense diverse (sans facture fournisseur)' : 'Recette diverse (sans facture client)', etroit: true,
      corps: `<form id="f-op" class="formulaire">
        <label class="large">Libellé *<input name="libelle" required placeholder="${dep ? 'ex. Carburant, loyer, salaire…' : 'ex. Vente au comptoir'}"></label>
        <label>Compte de ${dep ? 'charge' : 'produit'} *<select name="compte">${suggestions.map(([n, l]) => `<option value="${n}">${n} – ${esc(l)}</option>`).join('')}<option value="autre">Autre compte…</option></select></label>
        <label>Autre compte<input name="autre" list="dl-comptes" placeholder="n° de compte"></label>
        <label>Montant TTC *<input name="montant" inputmode="decimal" required></label>
        <label>TVA incluse<select name="tva"><option value="0">Sans TVA</option><option value="${S.societe.tva}">${S.societe.tva} %</option></select></label>
        <label>Date *<input type="date" name="date" value="${today()}"></label>
        <label>Payé ${dep ? 'par' : 'sur'}<select name="tresorerie">${optionsTresorerie('571')}</select></label>
        <label class="large">N° de pièce justificative<input name="piece"></label>
      </form>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    $('#ok', d).onclick = () => {
      const f = lireForm($('#f-op', d));
      f.sens = sens; f.montant = num(f.montant);
      if (f.compte === 'autre') f.compte = f.autre.trim();
      if (agir(() => C.addOperationTresorerie(f), (e) => `Écriture ${e.numero} enregistrée.`)) fermer();
    };
  }

  /* ------------------------------------------------------------------ */
  /* Tiers                                                                */
  /* ------------------------------------------------------------------ */
  PAGES.tiers = function (p) {
    const type = p.o === 'fournisseur' ? 'fournisseur' : 'client';
    const q = (p.q || '').toLowerCase();
    const liste = S.tiers.filter((t) => t.type === type && (!q || [t.nom, t.code, t.ville, t.tel].some((x) => (x || '').toLowerCase().includes(q)))).sort((a, b) => a.nom.localeCompare(b.nom));
    let total = 0;
    const rows = liste.map((t) => {
      const s = C.soldeTiers(t.id) * (type === 'client' ? 1 : -1);
      total += s;
      return `<tr><td>${esc(t.code)}</td><td><strong>${esc(t.nom)}</strong>${t.contact ? `<div class="doux petit">${esc(t.contact)}</div>` : ''}</td><td>${esc(t.ville || '')}</td><td>${esc(t.tel || '')}</td><td>${esc(t.ncc || '')}</td>
        <td class="n ${s < 0 ? 'doux' : ''}">${fmt(s)}</td>
        <td class="actions-cell"><a class="btn mini" href="#/grand-livre?t=${t.id}">Relevé</a><button class="mini" data-act="editer-tiers" data-id="${t.id}">Modifier</button><button class="mini danger" data-act="supprimer-tiers" data-id="${t.id}">Supprimer</button></td></tr>`;
    }).join('');
    return titrePage('Clients & fournisseurs', `Comptes de tiers : clients en ${'411'}, fournisseurs en ${'401'} (comptes collectifs avec suivi auxiliaire)`,
      `<button class="primaire" data-act="editer-tiers" data-type="${type}">+ ${type === 'client' ? 'Client' : 'Fournisseur'}</button>`) +
      onglets('tiers', [['client', 'Clients'], ['fournisseur', 'Fournisseurs']], type) +
      `<div class="filtres"><label>Recherche <input type="search" id="f-q" value="${esc(p.q || '')}" placeholder="Nom, code, ville…"></label></div>
      <div class="tableau"><table><thead><tr><th>Code</th><th>Nom</th><th>Ville</th><th>Téléphone</th><th>N° contribuable</th><th class="n">${type === 'client' ? 'Solde dû par le client' : 'Solde dû au fournisseur'}</th><th></th></tr></thead>
      <tbody>${rows || '<tr><td colspan="7" class="vide">Aucun tiers.</td></tr>'}</tbody>
      <tfoot><tr class="total"><td colspan="5">Total</td><td class="n">${fmt(total)}</td><td></td></tr></tfoot></table></div>`;
  };
  PAGES.tiers.apres = () => filtresDocs('tiers');
  function formTiers(id, type, apres) {
    const t = id ? C.tiers(id) : { type };
    const d = dialogue({
      titre: id ? `Modifier ${esc(t.nom)}` : `Nouveau ${type === 'fournisseur' ? 'fournisseur' : 'client'}`, etroit: true,
      corps: `<form id="f-tiers" class="formulaire">
        <label class="large">Nom / raison sociale *<input name="nom" value="${esc(t.nom || '')}" required></label>
        <label>Code<input name="code" value="${esc(t.code || '')}" placeholder="automatique" ${id ? 'readonly' : ''}></label>
        <label>Contact<input name="contact" value="${esc(t.contact || '')}"></label>
        <label class="large">Adresse<input name="adresse" value="${esc(t.adresse || '')}"></label>
        <label>Ville<input name="ville" value="${esc(t.ville || '')}"></label>
        <label>Pays<input name="pays" value="${esc(t.pays || '')}"></label>
        <label>Téléphone<input name="tel" value="${esc(t.tel || '')}"></label>
        <label>E-mail<input type="email" name="email" value="${esc(t.email || '')}"></label>
        <label>RCCM<input name="rccm" value="${esc(t.rccm || '')}"></label>
        <label>N° contribuable (NCC / IFU / NIU)<input name="ncc" value="${esc(t.ncc || '')}"></label>
        <label>Délai de paiement (jours)<input name="delai" inputmode="numeric" value="${esc(t.delai ?? 30)}"></label>
      </form>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    $('#ok', d).onclick = () => {
      const f = lireForm($('#f-tiers', d));
      f.type = t.type; f.delai = num(f.delai);
      if (id) f.id = id; else if (!f.code) delete f.code;
      const r = agir(() => C.saveTiers(f), 'Tiers enregistré.');
      if (r) { fermer(); if (apres) apres(r); }
    };
  }

  /* ------------------------------------------------------------------ */
  /* Articles                                                             */
  /* ------------------------------------------------------------------ */
  PAGES.articles = function (p) {
    const o = p.o === 'mouvements' ? 'mouvements' : 'liste';
    let html = titrePage('Articles & stock', 'Marchandises, produits et services – stock valorisé au coût moyen pondéré (CUMP)',
      '<button class="primaire" data-act="editer-article">+ Article</button>') +
      onglets('articles', [['liste', 'Articles'], ['mouvements', 'Mouvements de stock']], o);
    if (o === 'liste') {
      let tv = 0;
      const rows = [...S.articles].sort((a, b) => a.ref.localeCompare(b.ref)).map((a) => {
        const q = a.type === 'service' ? null : C.stock(a.id);
        const v = q == null ? 0 : Math.max(q, 0) * (a.prixAchat || 0);
        tv += v;
        return `<tr><td>${esc(a.ref)}</td><td><strong>${esc(a.designation)}</strong></td><td>${esc(C.TYPES_ARTICLE[a.type].label)}</td><td>${esc(a.unite || '')}</td>
          <td class="n">${fmt(a.prixVente)}</td><td class="n">${fmt(a.prixAchat)}</td>
          <td class="n">${q == null ? '—' : `${q}${a.stockMin && q <= a.stockMin ? ' <span class="badge rouge">bas</span>' : ''}`}</td><td class="n">${q == null ? '' : fmt(v)}</td>
          <td class="petit doux">${a.compteVente} / ${a.compteAchat}${a.compteStock ? ' / ' + a.compteStock : ''}</td>
          <td class="actions-cell">${a.type !== 'service' ? `<button class="mini" data-act="ajuster-stock" data-id="${a.id}">Stock</button>` : ''}<button class="mini" data-act="editer-article" data-id="${a.id}">Modifier</button><button class="mini danger" data-act="supprimer-article" data-id="${a.id}">Supprimer</button></td></tr>`;
      }).join('');
      html += `<div class="tableau"><table><thead><tr><th>Réf.</th><th>Désignation</th><th>Type</th><th>Unité</th><th class="n">P.V. HT</th><th class="n">CUMP</th><th class="n">Stock</th><th class="n">Valeur</th><th>Comptes V / A / S</th><th></th></tr></thead>
        <tbody>${rows || '<tr><td colspan="10" class="vide">Aucun article.</td></tr>'}</tbody>
        <tfoot><tr class="total"><td colspan="7">Valeur totale du stock</td><td class="n">${fmt(tv)}</td><td colspan="2"></td></tr></tfoot></table></div>
        <p class="doux petit">Inventaire intermittent (SYSCOHADA) : les achats sont comptabilisés en charges (60x). À la clôture, l'écriture d'inventaire ajuste les comptes de stock (31x, 32x, 33x, 36x) par les comptes de variation (603x, 736) – voir Paramètres &amp; clôture.</p>`;
    } else {
      const ms = [...S.mouvements].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 500);
      html += `<div class="tableau"><table><thead><tr><th>Date</th><th>Article</th><th>Libellé</th><th class="n">Quantité</th></tr></thead><tbody>
        ${ms.map((m) => { const a = C.article(m.articleId); return `<tr><td>${fr(m.date)}</td><td>${esc(a ? a.designation : '?')}</td><td>${esc(m.libelle)}</td><td class="n" style="color:var(${m.qte < 0 ? '--rouge' : '--vert'})">${m.qte > 0 ? '+' : ''}${m.qte}</td></tr>`; }).join('') || '<tr><td colspan="4" class="vide">Aucun mouvement.</td></tr>'}
        </tbody></table></div>`;
    }
    return html;
  };
  function formArticle(id) {
    const a = id ? C.article(id) : { type: 'marchandise', tva: true, unite: 'unité' };
    const types = Object.entries(C.TYPES_ARTICLE).map(([k, v]) => `<option value="${k}" ${k === a.type ? 'selected' : ''}>${v.label}</option>`).join('');
    const d = dialogue({
      titre: id ? `Modifier ${esc(a.designation)}` : 'Nouvel article', etroit: true,
      corps: `<form id="f-art" class="formulaire">
        <label class="large">Désignation *<input name="designation" value="${esc(a.designation || '')}" required></label>
        <label>Référence<input name="ref" value="${esc(a.ref || '')}" placeholder="automatique"></label>
        <label>Type<select name="type" id="a-type">${types}</select></label>
        <label>Unité<input name="unite" value="${esc(a.unite || '')}"></label>
        <label>Soumis à la TVA<select name="tva"><option value="1" ${a.tva !== false ? 'selected' : ''}>Oui (${S.societe.tva} %)</option><option value="0" ${a.tva === false ? 'selected' : ''}>Non (exonéré)</option></select></label>
        <label>Prix de vente HT<input name="prixVente" inputmode="decimal" value="${a.prixVente ?? ''}"></label>
        <label>Prix d'achat HT / CUMP<input name="prixAchat" inputmode="decimal" value="${a.prixAchat ?? ''}"></label>
        ${id ? '' : '<label>Stock initial<input name="stockInitial" inputmode="decimal" value="0"></label>'}
        <label>Stock minimum (alerte)<input name="stockMin" inputmode="decimal" value="${a.stockMin ?? ''}"></label>
        <label>Compte de vente<input name="compteVente" id="a-cv" list="dl-comptes" value="${esc(a.compteVente || '')}"></label>
        <label>Compte d'achat<input name="compteAchat" id="a-ca" list="dl-comptes" value="${esc(a.compteAchat || '')}"></label>
        <label>Compte de stock<input name="compteStock" id="a-cs" list="dl-comptes" value="${esc(a.compteStock || '')}"></label>
      </form>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    const maj = () => { const t = C.TYPES_ARTICLE[$('#a-type', d).value]; $('#a-cv', d).placeholder = t.vente; $('#a-ca', d).placeholder = t.achat; $('#a-cs', d).placeholder = t.stock || '—'; };
    $('#a-type', d).onchange = () => { $('#a-cv', d).value = ''; $('#a-ca', d).value = ''; $('#a-cs', d).value = ''; maj(); };
    maj();
    $('#ok', d).onclick = () => {
      const f = lireForm($('#f-art', d));
      f.tva = f.tva === '1'; f.prixVente = num(f.prixVente); f.prixAchat = num(f.prixAchat); f.stockMin = num(f.stockMin);
      if ('stockInitial' in f) f.stockInitial = num(f.stockInitial);
      if (id) f.id = id; else if (!f.ref) delete f.ref;
      if (agir(() => C.saveArticle(f), 'Article enregistré.')) fermer();
    };
  }
  function formStock(id) {
    const a = C.article(id);
    const d = dialogue({
      titre: `Ajuster le stock : ${esc(a.designation)}`, etroit: true,
      corps: `<p>Stock actuel : <strong>${C.stock(id)} ${esc(a.unite || '')}</strong></p>
        <form id="f-st" class="formulaire">
          <label>Stock constaté (inventaire)<input name="constate" inputmode="decimal" placeholder="ou saisir une variation ci-contre"></label>
          <label>Ou variation (+ entrée / − sortie)<input name="qte" inputmode="decimal"></label>
          <label>Date<input type="date" name="date" value="${today()}"></label>
          <label class="large">Motif<input name="libelle" placeholder="Inventaire, casse, perte, don…"></label>
        </form><p class="doux petit">L'ajustement modifie les quantités ; l'impact comptable est constaté par l'écriture d'inventaire de fin d'exercice.</p>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    $('#ok', d).onclick = () => {
      const f = lireForm($('#f-st', d));
      const q = f.constate !== '' ? num(f.constate) - C.stock(id, f.date) : num(f.qte);
      if (agir(() => C.ajusterStock(id, q, f.date, f.libelle || (f.constate !== '' ? 'Inventaire physique' : '')), 'Stock ajusté.')) fermer();
    };
  }

  /* ------------------------------------------------------------------ */
  /* Écritures et journaux                                                */
  /* ------------------------------------------------------------------ */
  PAGES.ecritures = function (p) {
    const j = p.j || '', q = (p.q || '').toLowerCase();
    let es = S.ecritures.filter((e) => (!j || e.journal === j) && (!UI.du || e.date >= UI.du) && (!UI.au || e.date <= UI.au));
    if (p.st === 'brouillard') es = es.filter((e) => e.statut === 'brouillard');
    if (q) es = es.filter((e) => [e.numero, e.libelle, e.piece, ...e.lignes.map((l) => l.compte)].some((x) => (x || '').toLowerCase().includes(q)));
    es.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.numero.localeCompare(a.numero)));
    const lim = es.slice(0, 300);
    let td = 0, tc = 0;
    for (const e of es) for (const l of e.lignes) { td += l.debit || 0; tc += l.credit || 0; }
    const rows = lim.map((e) => {
      const tot = e.lignes.reduce((s, l) => s + (l.debit || 0), 0);
      const acts = [];
      if (e.statut === 'brouillard') acts.push(`<button class="mini" data-act="editer-ecriture" data-id="${e.id}">Modifier</button><button class="mini primaire" data-act="valider-ecriture" data-id="${e.id}">Valider</button><button class="mini danger" data-act="supprimer-ecriture" data-id="${e.id}">Supprimer</button>`);
      else if (!e.contrePasseePar && !(e.origine && ['cloture', 'contrepassation'].includes(e.origine.type)) && !(e.origine && e.origine.type === 'document') && !(e.origine && e.origine.type === 'reglement')) acts.push(`<button class="mini" data-act="contrepasser" data-id="${e.id}">Contre-passer</button>`);
      const orig = { document: 'Facturation', reglement: 'Règlement', operation: 'Trésorerie', tva: 'TVA', cloture: 'Clôture', stock: 'Inventaire', contrepassation: 'Contre-passation', manuelle: 'Saisie' }[(e.origine || {}).type] || '';
      return `<tr class="titre"><td>${fr(e.date)}</td><td>${esc(e.numero)}</td><td>${e.journal}</td><td>${esc(e.piece || '')}</td><td colspan="2">${esc(e.libelle)} <span class="badge">${orig}</span> ${e.statut === 'brouillard' ? '<span class="badge orange">brouillard</span>' : ''}${e.contrePasseePar ? '<span class="badge rouge">contre-passée</span>' : ''}</td><td class="n">${fmt(tot)}</td><td class="actions-cell">${acts.join('')}</td></tr>` +
        e.lignes.map((l) => `<tr class="sous"><td></td><td>${esc(l.compte)}</td><td colspan="3">${esc(C.intitule(l.compte))}${l.tiersId ? ' · ' + esc((C.tiers(l.tiersId) || {}).nom || '') : ''}${l.libelle && l.libelle !== e.libelle ? ' · ' + esc(l.libelle) : ''}</td><td class="n">${fmt(l.debit, 1)}</td><td class="n">${fmt(l.credit, 1)}</td><td></td></tr>`).join('');
    }).join('');
    return titrePage('Journaux & saisie', 'Écritures comptables – journaux VE, AC, BQ, CA, MM, OD',
      `<button class="primaire" data-act="editer-ecriture">+ Saisir une écriture</button><button data-act="export-ecritures">Exporter (CSV)</button><button data-act="imprimer-page">Imprimer</button>`) +
      periode(`<label>Journal <select id="f-j"><option value="">Tous</option>${Object.entries(C.JOURNAUX).map(([k, v]) => `<option value="${k}" ${k === j ? 'selected' : ''}>${k} – ${v}</option>`).join('')}</select></label>
        <label>Statut <select id="f-st"><option value="">Tous</option><option value="brouillard" ${p.st === 'brouillard' ? 'selected' : ''}>Brouillard</option></select></label>
        <label>Recherche <input type="search" id="f-q" value="${esc(p.q || '')}" placeholder="N°, libellé, compte…"></label>`) +
      `<div class="tableau"><table><thead><tr><th>Date</th><th>N° / Compte</th><th>Jnl</th><th>Pièce</th><th colspan="2">Libellé</th><th class="n">Débit</th><th class="n">Crédit</th></tr></thead>
        <tbody>${rows || '<tr><td colspan="8" class="vide">Aucune écriture sur la période.</td></tr>'}</tbody>
        <tfoot><tr class="total"><td colspan="5">${es.length} écriture(s)${es.length > lim.length ? ` – ${lim.length} affichées` : ''}</td><td class="n">${fmt(td)}</td><td class="n">${fmt(tc)}</td><td></td></tr></tfoot></table></div>`;
  };
  PAGES.ecritures.apres = () => {
    const go = () => {
      const p = new URLSearchParams();
      const j = $('#f-j').value, q = $('#f-q').value, st = $('#f-st').value;
      if (j) p.set('j', j); if (q) p.set('q', q); if (st) p.set('st', st);
      history.replaceState(null, '', '#/ecritures?' + p);
      rendre();
    };
    $('#f-j').onchange = go; $('#f-st').onchange = go;
    $('#f-q').addEventListener('input', () => { clearTimeout(go.t); go.t = setTimeout(() => { go(); const n = $('#f-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 300); });
  };

  function ligneEcrHTML(l) {
    return `<tr>
      <td style="width:15%"><input data-f="compte" list="dl-comptes" value="${esc(l.compte || '')}" placeholder="Compte" aria-label="Compte"><div class="doux petit" data-int>${esc(l.compte ? C.intitule(l.compte) : '')}</div></td>
      <td style="width:22%"><select data-f="tiersId" aria-label="Tiers"><option value="">— Tiers —</option>${optionsTiers(null, l.tiersId, false)}</select></td>
      <td><input data-f="libelle" value="${esc(l.libelle || '')}" placeholder="Libellé (facultatif)"></td>
      <td style="width:14%"><input data-f="debit" inputmode="decimal" value="${l.debit || ''}" placeholder="Débit" aria-label="Débit"></td>
      <td style="width:14%"><input data-f="credit" inputmode="decimal" value="${l.credit || ''}" placeholder="Crédit" aria-label="Crédit"></td>
      <td><button type="button" class="mini danger" data-suppr-ligne aria-label="Supprimer">×</button></td></tr>`;
  }
  function formEcriture(id) {
    const e0 = id ? clone(C.ecriture(id)) : { journal: 'OD', date: today(), lignes: [{}, {}] };
    const d = dialogue({
      titre: id ? `Modifier l'écriture ${esc(e0.numero)}` : 'Saisie d\'une écriture',
      corps: `<form id="f-ecr" class="formulaire">
        <label>Journal<select name="journal">${Object.entries(C.JOURNAUX).map(([k, v]) => `<option value="${k}" ${k === e0.journal ? 'selected' : ''}>${k} – ${v}</option>`).join('')}</select></label>
        <label>Date *<input type="date" name="date" value="${e0.date}"></label>
        <label>N° de pièce<input name="piece" value="${esc(e0.piece || '')}"></label>
        <label class="large">Libellé *<input name="libelle" value="${esc(e0.libelle || '')}" required></label>
      </form>
      <h3>Lignes</h3>
      <div class="tableau"><table class="lignes-doc"><tbody id="l-ecr">${e0.lignes.map(ligneEcrHTML).join('')}</tbody>
        <tfoot><tr class="total"><td colspan="3" id="ecart"></td><td class="n" id="t-d"></td><td class="n" id="t-c"></td><td></td></tr></tfoot></table></div>
      <p><button type="button" id="aj">+ Ajouter une ligne</button></p>
      <p class="doux petit">Exemples : virement banque → caisse (571 / 521), dotation aux amortissements (681 / 284), affectation du résultat (131 / 111, 121), paiement de la TVA due (4441 / 521), salaires (661 / 422).</p>`,
      pied: `<button data-close>Annuler</button><button id="brouillard">Enregistrer au brouillard</button><button class="primaire" id="valider">Enregistrer et valider</button>`,
    });
    const tb = $('#l-ecr', d);
    const lire = () => $$('tr', tb).map((tr) => ({ compte: $('[data-f=compte]', tr).value.trim(), tiersId: $('[data-f=tiersId]', tr).value, libelle: $('[data-f=libelle]', tr).value.trim(), debit: num($('[data-f=debit]', tr).value), credit: num($('[data-f=credit]', tr).value) }));
    const total = () => {
      const ls = lire();
      const td = C.rm(ls.reduce((s, l) => s + l.debit, 0)), tc = C.rm(ls.reduce((s, l) => s + l.credit, 0));
      $('#t-d', d).textContent = fmt(td); $('#t-c', d).textContent = fmt(tc);
      $('#ecart', d).innerHTML = td === tc ? (td ? '<span class="badge vert">Équilibrée</span>' : 'Total') : `<span class="badge rouge">Écart ${fmt(Math.abs(td - tc))}</span>`;
      return { td, tc };
    };
    tb.addEventListener('input', (e) => {
      if (e.target.dataset.f === 'compte') $('[data-int]', e.target.closest('tr')).textContent = e.target.value ? C.intitule(e.target.value.trim()) : '';
      total();
    });
    tb.addEventListener('click', (e) => { if (e.target.matches('[data-suppr-ligne]')) { e.target.closest('tr').remove(); total(); } });
    $('#aj', d).onclick = () => {
      const { td, tc } = total();
      const l = {};
      if (td > tc) l.credit = C.rm(td - tc); else if (tc > td) l.debit = C.rm(tc - td);
      tb.insertAdjacentHTML('beforeend', ligneEcrHTML(l));
      $('tr:last-child input', tb).focus();
      total();
    };
    total();
    const enr = (valider) => {
      const f = lireForm($('#f-ecr', d));
      const e = Object.assign({}, id ? { id } : {}, f, { lignes: lire().filter((l) => l.compte || l.debit || l.credit) });
      for (const l of e.lignes) if (!l.tiersId) delete l.tiersId;
      if (agir(() => { const x = C.saveEcritureManuelle(e); if (valider) C.validerEcriture(x.id); return x; }, (x) => `Écriture ${x.numero} ${valider ? 'validée' : 'enregistrée au brouillard'}.`)) fermer();
    };
    $('#brouillard', d).onclick = () => enr(false);
    $('#valider', d).onclick = () => enr(true);
  }

  /* ------------------------------------------------------------------ */
  /* Grand livre                                                          */
  /* ------------------------------------------------------------------ */
  PAGES['grand-livre'] = function (p) {
    const c = (p.c || '').trim(), tid = p.t || '';
    const exact = c && C.compte(c);
    const gl = C.grandLivre({ compte: exact ? c : '', prefixe: exact ? '' : c, tiersId: tid, du: UI.du, au: UI.au });
    const t = tid && C.tiers(tid);
    let html = titrePage('Grand livre', t ? `Compte auxiliaire : ${esc(t.nom)} (${esc(t.code)})` : 'Détail des mouvements par compte',
      '<button data-act="export-gl">Exporter (CSV)</button><button data-act="imprimer-page">Imprimer</button>') +
      periode(`<label>Compte ou racine <input id="f-c" list="dl-comptes" value="${esc(c)}" placeholder="ex. 521, 41, 6"></label>
        <label>Tiers <select id="f-t"><option value="">Tous</option>${optionsTiers(null, tid, false)}</select></label>`);
    if (!gl.length) return html + '<div class="carte vide">Aucun mouvement pour cette sélection.</div>';
    for (const g of gl) {
      html += `<h3>${esc(g.num)} – ${esc(g.intitule)}</h3><div class="tableau"><table><thead><tr><th>Date</th><th>Jnl</th><th>N°</th><th>Pièce</th><th>Libellé</th><th class="n">Débit</th><th class="n">Crédit</th><th class="n">Solde</th></tr></thead><tbody>
        ${g.report ? `<tr class="sous"><td colspan="5">Report au ${fr(UI.du)}</td><td class="n">${g.report > 0 ? fmt(g.report) : ''}</td><td class="n">${g.report < 0 ? fmt(-g.report) : ''}</td><td class="n">${fmt(g.report)}</td></tr>` : ''}
        ${g.lignes.map((l) => `<tr><td>${fr(l.date)}</td><td>${l.journal}</td><td>${esc(l.numero)}</td><td>${esc(l.piece || '')}</td><td>${esc(l.libelle)}${l.tiersId && !tid ? ` <span class="badge">${esc((C.tiers(l.tiersId) || {}).nom || '')}</span>` : ''}</td><td class="n">${fmt(l.debit, 1)}</td><td class="n">${fmt(l.credit, 1)}</td><td class="n">${fmt(l.solde)}</td></tr>`).join('')}
        </tbody><tfoot><tr class="total"><td colspan="5">Total ${esc(g.num)} – solde ${g.solde >= 0 ? 'débiteur' : 'créditeur'}</td><td class="n">${fmt(g.debit)}</td><td class="n">${fmt(g.credit)}</td><td class="n">${fmt(Math.abs(g.solde))}</td></tr></tfoot></table></div>`;
    }
    return html;
  };
  PAGES['grand-livre'].apres = () => {
    const go = () => {
      const p = new URLSearchParams();
      const c = $('#f-c').value.trim(), t = $('#f-t').value;
      if (c) p.set('c', c); if (t) p.set('t', t);
      history.replaceState(null, '', '#/grand-livre?' + p);
      rendre();
    };
    $('#f-c').onchange = go; $('#f-t').onchange = go;
  };

  /* ------------------------------------------------------------------ */
  /* Balance                                                              */
  /* ------------------------------------------------------------------ */
  PAGES.balance = function (p) {
    const b = C.balance(UI.du, UI.au);
    const cl = p.cl || '';
    const lignes = b.lignes.filter((l) => !cl || l.num[0] === cl);
    const parClasse = {};
    for (const l of lignes) { const k = l.num[0]; const t = parClasse[k] || (parClasse[k] = { od: 0, oc: 0, md: 0, mc: 0, sd: 0, sc: 0 }); for (const x in t) t[x] += l[x]; }
    let html = titrePage('Balance générale', `Du ${fr(UI.du)} au ${fr(UI.au)}`, '<button data-act="export-balance">Exporter (CSV)</button><button data-act="imprimer-page">Imprimer</button>') +
      periode(`<label>Classe <select id="f-cl"><option value="">Toutes</option>${Object.entries(C.CLASSES).map(([k, v]) => `<option value="${k}" ${k === cl ? 'selected' : ''}>${k} – ${v}</option>`).join('')}</select></label>`);
    const eq = b.total.sd === b.total.sc && b.total.md === b.total.mc;
    html += `<div class="alerte ${eq ? 'ok' : 'erreur'}">${eq ? 'Balance équilibrée.' : 'Attention : balance déséquilibrée.'}</div>`;
    const tr = (l, cls, lib) => `<tr class="${cls || ''}"><td>${lib ? '' : esc(l.num)}</td><td>${lib || esc(l.intitule)}</td><td class="n">${fmt(l.od, 1)}</td><td class="n">${fmt(l.oc, 1)}</td><td class="n">${fmt(l.md, 1)}</td><td class="n">${fmt(l.mc, 1)}</td><td class="n">${fmt(l.sd, 1)}</td><td class="n">${fmt(l.sc, 1)}</td></tr>`;
    let body = '', cur = '';
    for (const l of lignes) {
      if (l.num[0] !== cur) { if (cur) body += tr(parClasse[cur], 'solde-intermediaire', `Total classe ${cur}`); cur = l.num[0]; body += `<tr class="titre"><td colspan="8">Classe ${cur} – ${C.CLASSES[cur]}</td></tr>`; }
      body += tr(l);
    }
    if (cur) body += tr(parClasse[cur], 'solde-intermediaire', `Total classe ${cur}`);
    html += `<div class="tableau"><table><thead><tr><th rowspan="2">Compte</th><th rowspan="2">Intitulé</th><th colspan="2" class="n">Soldes d'ouverture</th><th colspan="2" class="n">Mouvements de la période</th><th colspan="2" class="n">Soldes de clôture</th></tr>
      <tr><th class="n">Débit</th><th class="n">Crédit</th><th class="n">Débit</th><th class="n">Crédit</th><th class="n">Débiteur</th><th class="n">Créditeur</th></tr></thead>
      <tbody>${body || '<tr><td colspan="8" class="vide">Aucun mouvement.</td></tr>'}</tbody>
      ${cl ? '' : `<tfoot>${tr(b.total, 'total', 'TOTAL GÉNÉRAL')}</tfoot>`}</table></div>`;
    return html;
  };
  PAGES.balance.apres = () => { $('#f-cl').onchange = (e) => { history.replaceState(null, '', '#/balance' + (e.target.value ? '?cl=' + e.target.value : '')); rendre(); }; };

  /* ------------------------------------------------------------------ */
  /* Bilan et compte de résultat                                          */
  /* ------------------------------------------------------------------ */
  PAGES.bilan = function (p) {
    const b = C.bilan(UI.au);
    const det = p.d === '1';
    const ligneA = (l) => {
      if (l.t) return `<tr class="titre"><td colspan="5">${l.t}</td></tr>`;
      const v = b.actif[l.r] || { brut: 0, amort: 0, net: 0 };
      const cls = l.grand ? 'grand' : l.sum ? 'solde-intermediaire' : '';
      return `<tr class="${cls}"><td>${l.r}</td><td>${l.l}</td><td class="n">${fmt(v.brut, !l.sum)}</td><td class="n">${fmt(v.amort, 1)}</td><td class="n">${fmt(v.net, !l.sum)}</td></tr>` +
        (det && !l.sum ? (b.detail[l.r] || []).map((x) => `<tr class="sous"><td></td><td>${x.num} ${esc(x.intitule)}</td><td class="n">${x.col === 'brut' ? fmt(x.v) : ''}</td><td class="n">${x.col === 'amort' ? fmt(x.v) : ''}</td><td></td></tr>`).join('') : '');
    };
    const ligneP = (l) => {
      if (l.t) return `<tr class="titre"><td colspan="3">${l.t}</td></tr>`;
      const v = b.passif[l.r] || 0;
      const cls = l.grand ? 'grand' : l.sum ? 'solde-intermediaire' : '';
      let sous = '';
      if (det && !l.sum) {
        sous = (b.detail[l.r] || []).map((x) => `<tr class="sous"><td></td><td>${x.num} ${esc(x.intitule)}</td><td class="n">${fmt(x.v)}</td></tr>`).join('');
        if (l.r === 'CJ') sous += `<tr class="sous"><td></td><td>Classes 6 à 8 (résultat non encore affecté par la clôture)</td><td class="n">${fmt(v - (b.detail.CJ || []).reduce((s, x) => s + x.v, 0))}</td></tr>`;
      }
      return `<tr class="${cls}"><td>${l.r}</td><td>${l.l}</td><td class="n">${fmt(v, !l.sum && l.r !== 'CJ')}</td></tr>` + sous;
    };
    return titrePage('Bilan', `Situation au ${fr(UI.au)} – présentation SYSCOHADA révisé (système normal)`,
      `<a class="btn" href="#/bilan${det ? '' : '?d=1'}">${det ? 'Masquer' : 'Afficher'} le détail des comptes</a><button data-act="imprimer-page">Imprimer</button>`) +
      periode() +
      `<div class="alerte ${b.equilibre ? 'ok' : 'erreur'}">${b.equilibre ? 'Bilan équilibré : total actif = total passif.' : `Écart actif / passif : ${fmt(b.ecart)}`}</div>
      <div class="deux">
        <div class="tableau"><table><thead><tr><th>Réf.</th><th>ACTIF</th><th class="n">Brut</th><th class="n">Amort./Dépréc.</th><th class="n">Net</th></tr></thead><tbody>${C.BILAN_ACTIF.map(ligneA).join('')}</tbody></table></div>
        <div class="tableau"><table><thead><tr><th>Réf.</th><th>PASSIF</th><th class="n">Net</th></tr></thead><tbody>${C.BILAN_PASSIF.map(ligneP).join('')}</tbody></table></div>
      </div>
      <p class="doux petit">Le bilan cumule toutes les écritures jusqu'à la date choisie (seule la date de fin est prise en compte). Les comptes de tiers sont classés à l'actif ou au passif selon le sens de leur solde.</p>`;
  };
  PAGES.resultat = function (p) {
    const r = C.compteResultat(UI.du, UI.au);
    const det = p.d === '1';
    const rows = C.COMPTE_RESULTAT.map((l) => {
      const v = r.valeurs[l.r] || 0;
      if (!l.sum && !v && !det) return '';
      const cls = l.grand ? 'grand' : l.sum ? 'solde-intermediaire' : '';
      return `<tr class="${cls}"><td>${l.r}</td><td>${l.l}</td><td class="n">${fmt(v, !l.sum)}</td></tr>` +
        (det && !l.sum ? (r.detail[l.r] || []).map((x) => `<tr class="sous"><td></td><td>${x.num} ${esc(x.intitule)}</td><td class="n">${fmt(x.v)}</td></tr>`).join('') : '');
    }).join('');
    return titrePage('Compte de résultat', `Du ${fr(UI.du)} au ${fr(UI.au)} – soldes intermédiaires de gestion SYSCOHADA révisé`,
      `<a class="btn" href="#/resultat${det ? '' : '?d=1'}">${det ? 'Vue synthétique' : 'Afficher tous les postes et comptes'}</a><button data-act="imprimer-page">Imprimer</button>`) +
      periode() +
      `<div class="tableau"><table><thead><tr><th>Réf.</th><th>Libellés</th><th class="n">Montant</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="doux petit">Produits en positif, charges en négatif. ${r.resultat >= 0 ? 'Bénéfice' : 'Perte'} de la période : <strong>${money(r.resultat)}</strong>.</p>`;
  };

  /* ------------------------------------------------------------------ */
  /* TVA                                                                  */
  /* ------------------------------------------------------------------ */
  PAGES.tva = function () {
    const t = C.tva(UI.du, UI.au);
    const tab = (titre, l, tot) => `<h3>${titre}</h3><div class="tableau"><table><thead><tr><th>Compte</th><th>Intitulé</th><th class="n">Montant</th></tr></thead><tbody>
      ${l.map((x) => `<tr><td>${x.num}</td><td>${esc(x.intitule)}</td><td class="n">${fmt(x.v)}</td></tr>`).join('') || '<tr><td colspan="3" class="vide">Néant</td></tr>'}</tbody>
      <tfoot><tr class="total"><td colspan="2">Total</td><td class="n">${fmt(tot)}</td></tr></tfoot></table></div>`;
    return titrePage('TVA', `Déclaration du ${fr(UI.du)} au ${fr(UI.au)}`, '<button data-act="imprimer-page">Imprimer</button>') +
      periode() +
      `<div class="deux"><div>${tab('TVA collectée (443)', t.collectee, t.totalCollectee)}</div><div>${tab('TVA déductible (445)', t.deductible, t.totalDeductible)}</div></div>
      <div class="carte" style="margin-top:16px">
        <div class="totaux" style="margin:0;max-width:420px">
          <div><span>TVA collectée</span><span>${money(t.totalCollectee)}</span></div>
          <div><span>– TVA déductible</span><span>${money(t.totalDeductible)}</span></div>
          <div><span>– Crédit de TVA antérieur (4449)</span><span>${money(t.creditAnterieur)}</span></div>
          <div class="ttc"><span>${t.net >= 0 ? 'TVA nette à payer' : 'Crédit de TVA à reporter'}</span><span>${money(Math.abs(t.net))}</span></div>
        </div>
        <p>${t.liquidations.length ? `<span class="badge vert">Liquidée</span> écriture ${esc(t.liquidations[0].numero)}. Enregistrez le paiement par une écriture 4441 / 521.` : '<button class="primaire" data-act="liquider-tva">Passer l\'écriture de liquidation</button>'}</p>
        <p class="doux petit">La liquidation solde les comptes 443 et 445 de la période vers 4441 « État, TVA due » ou 4449 « Crédit de TVA à reporter ». Choisissez la période (généralement le mois) avant de liquider.</p>
      </div>`;
  };

  /* ------------------------------------------------------------------ */
  /* Plan comptable                                                       */
  /* ------------------------------------------------------------------ */
  PAGES.plan = function (p) {
    const cl = p.cl || '', q = (p.q || '').toLowerCase();
    const cs = S.comptes.filter((c) => (!cl || c.num[0] === cl) && (!q || c.num.startsWith(q) || c.intitule.toLowerCase().includes(q)));
    let cur = '', body = '';
    for (const c of cs) {
      if (c.num[0] !== cur) { cur = c.num[0]; body += `<tr class="titre"><td colspan="3">Classe ${cur} – ${C.CLASSES[cur] || ''}</td></tr>`; }
      body += `<tr><td>${esc(c.num)}</td><td>${esc(c.intitule)} ${c.perso ? '<span class="badge bleu">ajouté</span>' : ''}</td><td class="actions-cell"><a class="btn mini" href="#/grand-livre?c=${c.num}">Grand livre</a><button class="mini" data-act="editer-compte" data-num="${c.num}">Renommer</button>${c.perso ? `<button class="mini danger" data-act="supprimer-compte" data-num="${c.num}">Supprimer</button>` : ''}</td></tr>`;
    }
    return titrePage('Plan comptable', 'SYSCOHADA révisé – vous pouvez créer des sous-comptes (ex. 5211 « Banque X », 6011 …)', '<button class="primaire" data-act="editer-compte">+ Compte</button>') +
      `<div class="filtres"><label>Classe <select id="f-cl"><option value="">Toutes</option>${Object.entries(C.CLASSES).map(([k, v]) => `<option value="${k}" ${k === cl ? 'selected' : ''}>${k} – ${v}</option>`).join('')}</select></label>
       <label>Recherche <input type="search" id="f-q" value="${esc(p.q || '')}" placeholder="Numéro ou intitulé"></label></div>
      <div class="tableau"><table><thead><tr><th>Compte</th><th>Intitulé</th><th></th></tr></thead><tbody>${body || '<tr><td colspan="3" class="vide">Aucun compte.</td></tr>'}</tbody></table></div>`;
  };
  PAGES.plan.apres = () => {
    const go = () => {
      const p = new URLSearchParams();
      const cl = $('#f-cl').value, q = $('#f-q').value;
      if (cl) p.set('cl', cl); if (q) p.set('q', q);
      history.replaceState(null, '', '#/plan?' + p); rendre();
    };
    $('#f-cl').onchange = go;
    $('#f-q').addEventListener('input', () => { clearTimeout(go.t); go.t = setTimeout(() => { go(); const n = $('#f-q'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); });
  };
  function formCompte(numero) {
    const c = numero ? C.compte(numero) : {};
    const d = dialogue({
      titre: numero ? `Compte ${esc(numero)}` : 'Nouveau compte', etroit: true,
      corps: `<form id="f-cpt" class="formulaire"><label>Numéro *<input name="num" value="${esc(c.num || '')}" ${numero ? 'readonly' : ''} inputmode="numeric"></label>
        <label class="large">Intitulé *<input name="intitule" value="${esc(c.intitule || '')}"></label></form>`,
      pied: '<button data-close>Annuler</button><button class="primaire" id="ok">Enregistrer</button>',
    });
    $('#ok', d).onclick = () => { const f = lireForm($('#f-cpt', d)); if (agir(() => C.ajouterCompte(f.num, f.intitule), 'Compte enregistré.')) fermer(); };
  }

  /* ------------------------------------------------------------------ */
  /* Paramètres, clôture, sauvegarde                                      */
  /* ------------------------------------------------------------------ */
  PAGES.parametres = function () {
    const s = S.societe, ex = s.exercice;
    const r = C.compteResultat(ex.debut, ex.fin);
    const stocks = C.propositionStocks(ex.fin);
    const champ = (n, l, extra) => `<label>${l}<input name="${n}" value="${esc(s[n] ?? '')}" ${extra || ''}></label>`;
    return titrePage('Paramètres & clôture', 'Identité de l\'entreprise, exercice comptable, sauvegardes') +
      `<div class="carte"><h2>Entreprise</h2><form id="f-soc" class="formulaire">
        ${champ('nom', 'Raison sociale *')}${champ('forme', 'Forme juridique (SARL, SA, EI…)')}${champ('activite', 'Activité')}
        <label class="large">Adresse<input name="adresse" value="${esc(s.adresse)}"></label>
        ${champ('ville', 'Ville')}${champ('pays', 'Pays')}${champ('tel', 'Téléphone')}${champ('email', 'E-mail')}
        ${champ('rccm', 'RCCM')}${champ('ncc', 'N° contribuable (NCC / IFU / NIU)')}
        <label>Régime fiscal<select name="regime">${['Réel normal', 'Réel simplifié', 'Synthétique / micro', 'Exonéré'].map((x) => `<option ${x === s.regime ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
        ${champ('devise', 'Devise')}${champ('decimales', 'Décimales des montants', 'inputmode="numeric"')}${champ('tva', 'Taux de TVA normal (%)', 'inputmode="decimal"')}
        <label class="large">Coordonnées bancaires (affichées sur les factures)<input name="banque" value="${esc(s.banque)}"></label>
        <label class="large">Conditions de paiement par défaut<input name="conditions" value="${esc(s.conditions)}"></label>
      </form><p><button class="primaire" data-act="sauver-societe">Enregistrer</button></p></div>

      <div class="carte"><h2>Exercice comptable</h2>
        <form id="f-ex" class="formulaire"><label>Début<input type="date" name="debut" value="${ex.debut}"></label><label>Fin<input type="date" name="fin" value="${ex.fin}"></label></form>
        <p><button data-act="sauver-exercice">Modifier les dates</button></p>
        ${S.clotures.length ? `<h3>Exercices clôturés</h3><div class="tableau"><table><thead><tr><th>Exercice</th><th>Clôturé le</th><th class="n">Résultat</th></tr></thead><tbody>${S.clotures.map((c) => `<tr><td>${fr(c.debut)} – ${fr(c.fin)}</td><td>${fr(c.le)}</td><td class="n">${fmt(c.resultat)}</td></tr>`).join('')}</tbody></table></div><p class="doux petit">Les écritures jusqu'au ${fr(C.dateVerrou())} sont verrouillées.</p>` : ''}
      </div>

      <div class="carte"><h2>Travaux de fin d'exercice</h2>
        <ol>
          <li><strong>Inventaire des stocks</strong> – ${stocks.length ? `écarts à constater au ${fr(ex.fin)} :
            <div class="tableau" style="margin:8px 0"><table><thead><tr><th>Compte de stock</th><th class="n">Solde actuel</th><th class="n">Stock final (CUMP)</th><th class="n">Variation</th></tr></thead><tbody>
            ${stocks.map((x) => `<tr><td>${x.stock} – ${esc(C.intitule(x.stock))} / ${x.variation}</td><td class="n">${fmt(x.initial)}</td><td class="n">${fmt(x.final)}</td><td class="n">${fmt(x.ecart)}</td></tr>`).join('')}</tbody></table></div>
            <button data-act="passer-stocks">Passer l'écriture d'inventaire</button>` : 'comptes de stock à jour.'}</li>
          <li><strong>Écritures d'inventaire</strong> : dotations aux amortissements (681 / 28x), provisions, charges et produits constatés d'avance – par <a href="#/ecritures">saisie manuelle</a>.</li>
          <li><strong>Impôt sur le résultat</strong> (891 / 441), puis contrôle de la <a href="#/balance">balance</a>, du <a href="#/bilan">bilan</a> et du <a href="#/resultat">compte de résultat</a>.</li>
          <li><strong>Clôture</strong> : soldes des comptes de charges et produits (classes 6 à 8) virés au compte 131 (bénéfice) ou 139 (perte), verrouillage de la période et ouverture de l'exercice suivant. L'affectation du résultat (131 → 111, 121, 465…) se fait ensuite par saisie.</li>
        </ol>
        <p>Résultat provisoire de l'exercice : <strong>${money(r.resultat)}</strong></p>
        <button class="primaire" data-act="cloturer">Clôturer l'exercice ${fr(ex.debut)} – ${fr(ex.fin)}</button>
      </div>

      <div class="carte"><h2>Sauvegarde des données</h2>
        <p class="doux">Les données sont stockées dans ce navigateur uniquement. Exportez régulièrement une sauvegarde : elle permet aussi de transférer le dossier sur un autre appareil.</p>
        <div class="actions">
          <button class="primaire" data-act="export-json">Télécharger une sauvegarde</button>
          ${RN ? '<button data-act="import-natif">Restaurer une sauvegarde</button>' : '<label class="btn">Restaurer une sauvegarde<input type="file" id="import-json" accept="application/json,.json" hidden></label>'}
          <button data-act="export-ecritures-tout">Exporter toutes les écritures (CSV)</button>
          <button data-act="demo">Charger la démonstration</button>
          <button class="danger" data-act="reset">Effacer toutes les données</button>
        </div>
      </div>`;
  };
  function restaurer(texte) {
    try {
      const d = JSON.parse(texte);
      if (!d || !d.societe || !Array.isArray(d.ecritures)) throw new Error('Fichier de sauvegarde non reconnu.');
      confirmer('Restaurer la sauvegarde', `Remplacer toutes les données actuelles par la sauvegarde « ${esc(d.societe.nom)} » (${d.ecritures.length} écritures) ?`, 'Restaurer', () => {
        S = C.load(d); initPeriode(); sauver(); rendre(); toast('Sauvegarde restaurée.');
      });
    } catch (err) { toast(err.message === 'Fichier de sauvegarde non reconnu.' ? err.message : 'Fichier illisible : ce n\'est pas une sauvegarde JSON.', true); }
  }
  window.__restaurer = restaurer;
  window.__toast = toast;
  PAGES.parametres.apres = () => {
    const inp = $('#import-json');
    if (!inp) return;
    inp.onchange = (e) => {
      const f = e.target.files[0];
      if (!f) return;
      const rd = new FileReader();
      rd.onload = () => restaurer(rd.result);
      rd.readAsText(f);
    };
  };

  /* ------------------------------------------------------------------ */
  /* Exports                                                              */
  /* ------------------------------------------------------------------ */
  function exportEcritures(toutes) {
    const es = S.ecritures.filter((e) => toutes || ((!UI.du || e.date >= UI.du) && (!UI.au || e.date <= UI.au))).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.numero.localeCompare(b.numero)));
    const L = [];
    for (const e of es) for (const l of e.lignes) {
      const t = l.tiersId && C.tiers(l.tiersId);
      L.push([e.journal, C.JOURNAUX[e.journal], e.numero, fr(e.date), l.compte, C.intitule(l.compte), t ? t.code : '', t ? t.nom : '', e.piece || '', l.libelle || e.libelle, l.debit || 0, l.credit || 0, e.statut]);
    }
    csv(`ecritures_${UI.du || 'debut'}_${UI.au || 'fin'}.csv`, ['Journal', 'Libellé journal', 'N° écriture', 'Date', 'Compte', 'Intitulé', 'Code tiers', 'Tiers', 'Pièce', 'Libellé', 'Débit', 'Crédit', 'Statut'], L);
  }

  /* ------------------------------------------------------------------ */
  /* Actions (délégation d'événements)                                    */
  /* ------------------------------------------------------------------ */
  const moisBornes = (decal) => {
    const d = new Date(); const y = d.getFullYear(), m = d.getMonth() + decal;
    const a = new Date(Date.UTC(y, m, 1)), b = new Date(Date.UTC(y, m + 1, 0));
    return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)];
  };
  const ACT = {
    'periode-exercice': () => { initPeriode(); rendre(); },
    'periode-mois': () => { [UI.du, UI.au] = moisBornes(0); rendre(); },
    'periode-mois-prec': () => { [UI.du, UI.au] = moisBornes(-1); rendre(); },
    'imprimer-page': () => (RN ? versNatif({ type: 'print', html: `<main class="contenu impression">${$('#vue').innerHTML}</main>` }) : window.print()),
    'import-natif': () => versNatif({ type: 'import' }),
    demo: () => confirmer('Données de démonstration', 'Remplacer toutes les données actuelles par un dossier de démonstration ?', 'Charger', () => {
      S = C.demo(); initPeriode(); sauver(); rendre(); toast('Dossier de démonstration chargé.');
    }),
    reset: () => confirmer('Effacer toutes les données', 'Cette action supprime définitivement toutes les données de ce navigateur. Téléchargez une sauvegarde avant si nécessaire.', 'Tout effacer', () => {
      S = C.load(null); S.nouveau = true; initPeriode(); sauver(); location.hash = '#/accueil'; rendre(); toast('Données effacées.');
    }),
    'nouveau-doc': (el) => editerDocument(el.dataset.type),
    'editer-doc': (el) => { const d = C.document(el.dataset.id); editerDocument(d.type, d.id); },
    'voir-doc': (el) => apercuDocument(el.dataset.id),
    'valider-doc': (el) => {
      const d = C.document(el.dataset.id), t = C.totaux(d);
      confirmer('Valider le document', `Valider ce document de <strong>${money(t.ttc)}</strong> TTC ? Il recevra un numéro définitif, sera comptabilisé et ne pourra plus être modifié.`, 'Valider', () => agir(() => C.validerDocument(d.id), (x) => `${C.DOCS[x.type].label} ${x.numero} comptabilisée.`));
    },
    'supprimer-doc': (el) => confirmer('Supprimer', 'Supprimer définitivement ce document ?', 'Supprimer', () => agir(() => C.supprimerDocument(el.dataset.id), 'Document supprimé.')),
    'convertir-devis': (el) => { const f = agir(() => C.convertirDevis(el.dataset.id), 'Facture créée au brouillon à partir du devis.'); if (f) { location.hash = '#/ventes?o=factures'; editerDocument('facture', f.id); } },
    'avoir-doc': (el) => {
      const d = C.document(el.dataset.id);
      const type = d.type === 'facture' ? 'avoir' : 'avoir_achat';
      editerDocument(type, null, { tiersId: d.tiersId, avoirDe: d.id, objet: `Avoir sur ${d.numero}`, refExterne: '', echeance: '', lignes: clone(d.lignes) });
    },
    'regler-doc': (el) => formReglement(el.dataset.id),
    'nouveau-reglement': () => formReglement(),
    'annuler-reglement': (el) => confirmer('Annuler le règlement', 'Une écriture de contre-passation sera passée à la date du jour et le document redeviendra à régler.', 'Annuler le règlement', () => agir(() => C.annulerReglement(el.dataset.id), 'Règlement annulé.')),
    operation: (el) => formOperation(el.dataset.sens),
    'editer-tiers': (el) => formTiers(el.dataset.id, el.dataset.type),
    'tiers-rapide': (el) => {
      fermer();
      formTiers(null, el.dataset.type, (t) => editerDocument(el.dataset.doc, null, { tiersId: t.id }));
    },
    'supprimer-tiers': (el) => confirmer('Supprimer le tiers', 'Supprimer ce tiers ?', 'Supprimer', () => agir(() => C.supprimerTiers(el.dataset.id), 'Tiers supprimé.')),
    'editer-article': (el) => formArticle(el.dataset.id),
    'ajuster-stock': (el) => formStock(el.dataset.id),
    'supprimer-article': (el) => confirmer('Supprimer l\'article', 'Supprimer cet article et ses mouvements de stock ?', 'Supprimer', () => agir(() => C.supprimerArticle(el.dataset.id), 'Article supprimé.')),
    'editer-ecriture': (el) => formEcriture(el.dataset.id),
    'valider-ecriture': (el) => agir(() => C.validerEcriture(el.dataset.id), 'Écriture validée.'),
    'supprimer-ecriture': (el) => confirmer('Supprimer l\'écriture', 'Supprimer cette écriture du brouillard ?', 'Supprimer', () => agir(() => C.supprimerEcriture(el.dataset.id), 'Écriture supprimée.')),
    contrepasser: (el) => confirmer('Contre-passer', 'Passer une écriture inverse à la date du jour pour annuler cette écriture ?', 'Contre-passer', () => agir(() => C.contrePasser(el.dataset.id, today()), (e) => `Écriture ${e.numero} passée.`)),
    'export-ecritures': () => exportEcritures(false),
    'export-ecritures-tout': () => exportEcritures(true),
    'export-gl': () => {
      const { params } = route();
      const c = (params.c || '').trim(), exact = c && C.compte(c);
      const gl = C.grandLivre({ compte: exact ? c : '', prefixe: exact ? '' : c, tiersId: params.t || '', du: UI.du, au: UI.au });
      const L = [];
      for (const g of gl) {
        if (g.report) L.push([g.num, g.intitule, fr(UI.du), '', '', '', 'Report', g.report > 0 ? g.report : 0, g.report < 0 ? -g.report : 0, g.report]);
        for (const l of g.lignes) L.push([g.num, g.intitule, fr(l.date), l.journal, l.numero, l.piece || '', l.libelle, l.debit, l.credit, l.solde]);
      }
      csv(`grand-livre_${UI.du}_${UI.au}.csv`, ['Compte', 'Intitulé', 'Date', 'Journal', 'N°', 'Pièce', 'Libellé', 'Débit', 'Crédit', 'Solde'], L);
    },
    'export-balance': () => {
      const b = C.balance(UI.du, UI.au);
      csv(`balance_${UI.du}_${UI.au}.csv`, ['Compte', 'Intitulé', 'Ouverture débit', 'Ouverture crédit', 'Mouvements débit', 'Mouvements crédit', 'Solde débiteur', 'Solde créditeur'],
        [...b.lignes.map((l) => [l.num, l.intitule, l.od, l.oc, l.md, l.mc, l.sd, l.sc]), ['', 'TOTAL', b.total.od, b.total.oc, b.total.md, b.total.mc, b.total.sd, b.total.sc]]);
    },
    'export-json': () => {
      const { nouveau, ...d } = S; void nouveau;
      telecharger(`sauvegarde_${(S.societe.nom || 'dossier').replace(/[^\w-]+/g, '_')}_${today()}.json`, JSON.stringify(d, null, 1), 'application/json');
    },
    'liquider-tva': () => confirmer('Liquider la TVA', `Passer l'écriture de liquidation de la TVA du ${fr(UI.du)} au ${fr(UI.au)} (datée du ${fr(UI.au)}) ?`, 'Liquider', () => agir(() => C.liquiderTva(UI.du, UI.au), (e) => `Écriture ${e.numero} passée.`)),
    'editer-compte': (el) => formCompte(el.dataset.num),
    'supprimer-compte': (el) => confirmer('Supprimer le compte', `Supprimer le compte ${esc(el.dataset.num)} ?`, 'Supprimer', () => agir(() => C.supprimerCompte(el.dataset.num), 'Compte supprimé.')),
    'sauver-societe': () => {
      const f = lireForm($('#f-soc'));
      if (!f.nom.trim()) return toast('La raison sociale est obligatoire.', true);
      f.decimales = Math.max(0, Math.min(3, Math.round(num(f.decimales))));
      f.tva = num(f.tva);
      agir(() => Object.assign(S.societe, f), 'Paramètres enregistrés.');
    },
    'sauver-exercice': () => {
      const f = lireForm($('#f-ex'));
      if (!f.debut || !f.fin || f.fin <= f.debut) return toast('Dates d\'exercice invalides.', true);
      const v = C.dateVerrou();
      if (v && f.debut <= v) return toast(`L'exercice doit commencer après le ${fr(v)} (dernière clôture).`, true);
      agir(() => { S.societe.exercice = { debut: f.debut, fin: f.fin }; initPeriode(); }, 'Exercice modifié.');
    },
    'passer-stocks': () => confirmer('Inventaire des stocks', `Passer l'écriture de variation des stocks au ${fr(S.societe.exercice.fin)} d'après les quantités et les coûts moyens actuels ?`, 'Passer l\'écriture', () => agir(() => C.passerStocks(S.societe.exercice.fin), (e) => `Écriture ${e.numero} passée.`)),
    cloturer: () => {
      const ex = S.societe.exercice;
      const r = C.compteResultat(ex.debut, ex.fin).resultat;
      confirmer('Clôturer l\'exercice', `Résultat de l'exercice : <strong>${money(r)}</strong> (${r >= 0 ? 'bénéfice → 131' : 'perte → 139'}).<br><br>Les écritures au brouillard seront validées, la période jusqu'au ${fr(ex.fin)} sera <strong>définitivement verrouillée</strong> et l'exercice suivant sera ouvert. Téléchargez une sauvegarde avant de continuer.`, 'Clôturer', () =>
        agir(() => { const x = C.cloturer(); initPeriode(); return x; }, (x) => `Exercice clôturé. Résultat : ${fmt(x.resultat)} ${S.societe.devise}.`));
    },
  };

  document.addEventListener('click', (e) => {
    const close = e.target.closest('[data-close]');
    if (close) { e.preventDefault(); fermer(); return; }
    const el = e.target.closest('[data-act]');
    if (el && ACT[el.dataset.act]) { e.preventDefault(); ACT[el.dataset.act](el); }
    if (e.target.closest('#nav a')) $('#barre').classList.remove('ouverte');
  });
  document.addEventListener('change', (e) => {
    if (e.target.id === 'p-du' || e.target.id === 'p-au') {
      UI[e.target.id === 'p-du' ? 'du' : 'au'] = e.target.value;
      rendre();
    }
  });
  dlg().addEventListener('click', (e) => { if (e.target === dlg()) fermer(); });
  $('#menu').onclick = () => $('#barre').classList.toggle('ouverte');
  window.addEventListener('hashchange', () => { fermer(); rendre(); });
  // Signale au téléphone si une fenêtre est ouverte : le bouton retour la ferme d'abord.
  new MutationObserver(() => versNatif({ type: 'dialog', open: dlg().open })).observe(dlg(), { attributes: true, attributeFilter: ['open'] });
  window.__fermerDialogue = fermer;
  window.addEventListener('storage', (e) => { if (e.key === CLE) { charger(); rendre(); } });

  charger();
  rendre();
})();
