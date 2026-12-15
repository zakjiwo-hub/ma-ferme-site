/* Moteur de gestion commerciale et de comptabilité — SYSCOHADA révisé.
 * Aucune dépendance. Fonctionne dans le navigateur (window.Compta) et sous Node (module.exports). */
(function (root) {
  'use strict';

  /* ------------------------------------------------------------------ */
  /* Plan comptable SYSCOHADA révisé (comptes principaux)                */
  /* ------------------------------------------------------------------ */
  const PLAN = [
    // Classe 1 — Comptes de ressources durables
    ['101', 'Capital social'], ['103', 'Capital personnel'], ['104', "Compte de l'exploitant"],
    ['105', 'Primes liées au capital social'], ['106', 'Écarts de réévaluation'], ['109', 'Apporteurs, capital souscrit non appelé'],
    ['111', 'Réserve légale'], ['112', 'Réserves statutaires ou contractuelles'], ['118', 'Autres réserves'],
    ['121', 'Report à nouveau créditeur'], ['129', 'Report à nouveau débiteur'],
    ['131', 'Résultat net : bénéfice'], ['139', 'Résultat net : perte'],
    ['141', "Subventions d'équipement"], ['151', 'Amortissements dérogatoires'],
    ['161', 'Emprunts obligataires'], ['162', 'Emprunts et dettes auprès des établissements de crédit'],
    ['165', 'Dépôts et cautionnements reçus'], ['166', 'Intérêts courus'], ['168', 'Autres emprunts et dettes'],
    ['172', 'Dettes de location-acquisition / crédit-bail immobilier'], ['173', 'Dettes de location-acquisition / crédit-bail mobilier'],
    ['191', 'Provisions pour litiges'], ['194', 'Provisions pour pertes de change'], ['198', 'Autres provisions pour risques et charges'],
    // Classe 2 — Actif immobilisé
    ['211', 'Frais de développement'], ['212', 'Brevets, licences, concessions et droits similaires'], ['213', 'Logiciels et sites internet'],
    ['215', 'Fonds commercial'], ['221', 'Terrains'], ['231', 'Bâtiments industriels, agricoles, administratifs et commerciaux'],
    ['234', 'Aménagements, agencements et installations techniques'], ['241', 'Matériel et outillage industriel et commercial'],
    ['243', 'Matériel et outillage agricole'], ['244', 'Matériel et mobilier de bureau'], ['2444', 'Matériel informatique'],
    ['245', 'Matériel de transport'], ['246', 'Actifs biologiques'], ['251', 'Avances et acomptes versés sur immobilisations incorporelles'],
    ['252', 'Avances et acomptes versés sur immobilisations corporelles'], ['261', 'Titres de participation'],
    ['271', 'Prêts et créances non commerciales'], ['275', 'Dépôts et cautionnements versés'],
    ['281', 'Amortissements des immobilisations incorporelles'], ['283', 'Amortissements des bâtiments, installations techniques et agencements'],
    ['284', 'Amortissements du matériel'], ['2845', 'Amortissements du matériel de transport'],
    ['291', 'Dépréciations des immobilisations incorporelles'], ['294', 'Dépréciations des immobilisations corporelles (matériel)'],
    ['297', 'Dépréciations des autres immobilisations financières'],
    // Classe 3 — Stocks
    ['311', 'Marchandises'], ['321', 'Matières premières'], ['331', 'Matières consommables'], ['335', 'Emballages'],
    ['361', 'Produits finis'], ['391', 'Dépréciations des stocks de marchandises'], ['392', 'Dépréciations des stocks de matières premières'],
    // Classe 4 — Comptes de tiers
    ['401', 'Fournisseurs, dettes en compte'], ['408', 'Fournisseurs, factures non parvenues'], ['409', 'Fournisseurs débiteurs (avances et acomptes versés)'],
    ['411', 'Clients'], ['416', 'Créances clients litigieuses ou douteuses'], ['418', 'Clients, produits à recevoir'],
    ['419', 'Clients créditeurs (avances et acomptes reçus)'], ['421', 'Personnel, avances et acomptes'], ['422', 'Personnel, rémunérations dues'],
    ['431', 'Sécurité sociale'], ['441', "État, impôt sur les bénéfices"], ['442', 'État, autres impôts et taxes'],
    ['4431', 'TVA facturée sur ventes'], ['4432', 'TVA facturée sur prestations de services'], ['4441', 'État, TVA due'],
    ['4449', 'État, crédit de TVA à reporter'], ['4451', 'TVA récupérable sur immobilisations'], ['4452', 'TVA récupérable sur achats'],
    ['4453', 'TVA récupérable sur transport'], ['4454', 'TVA récupérable sur services extérieurs et autres charges'],
    ['447', 'État, impôts retenus à la source'], ['461', 'Associés, opérations sur le capital'], ['462', 'Associés, comptes courants'],
    ['471', 'Débiteurs et créditeurs divers'], ['476', "Charges constatées d'avance"], ['477', "Produits constatés d'avance"],
    ['478', 'Écarts de conversion actif'], ['479', 'Écarts de conversion passif'], ['481', "Fournisseurs d'investissements"],
    ['485', "Créances sur cessions d'immobilisations"], ['491', 'Dépréciations des comptes clients'], ['499', 'Provisions pour risques à court terme'],
    // Classe 5 — Trésorerie
    ['501', 'Titres du Trésor et bons de caisse à court terme'], ['511', 'Effets à encaisser'], ['521', 'Banques locales'],
    ['531', 'Chèques postaux'], ['552', 'Monnaie électronique (Mobile Money)'], ['561', 'Banques, crédits de trésorerie'],
    ['565', "Banques, crédits d'escompte"], ['571', 'Caisse siège social'], ['585', 'Virements de fonds'],
    // Classe 6 — Charges des activités ordinaires
    ['601', 'Achats de marchandises'], ['6019', 'Rabais, remises et ristournes obtenus (sur achats de marchandises)'],
    ['602', 'Achats de matières premières et fournitures liées'], ['6031', 'Variations des stocks de marchandises'],
    ['6032', 'Variations des stocks de matières premières et fournitures liées'], ['6033', "Variations des stocks d'autres approvisionnements"],
    ['604', 'Achats stockés de matières et fournitures consommables'], ['605', 'Autres achats'], ['6051', 'Fournitures non stockables – Eau'],
    ['6052', 'Fournitures non stockables – Électricité'], ['6053', 'Fournitures non stockables – Autres énergies'],
    ['6055', 'Fournitures de bureau non stockables'], ['608', "Achats d'emballages"],
    ['612', 'Transports sur ventes'], ['614', 'Transports du personnel'], ['618', 'Autres frais de transport'],
    ['621', 'Sous-traitance générale'], ['622', 'Locations et charges locatives'], ['624', 'Entretien, réparations et maintenance'],
    ['625', "Primes d'assurance"], ['626', 'Études, recherches et documentation'], ['627', 'Publicité, publications, relations publiques'],
    ['628', 'Frais de télécommunications'], ['631', 'Frais bancaires'], ['632', "Rémunérations d'intermédiaires et de conseils"],
    ['633', 'Frais de formation du personnel'], ['638', 'Autres charges externes'],
    ['641', 'Impôts et taxes directs'], ['645', 'Impôts et taxes indirects'], ['646', "Droits d'enregistrement"],
    ['651', 'Pertes sur créances clients et autres débiteurs'], ['658', 'Charges diverses'],
    ['661', 'Rémunérations directes versées au personnel national'], ['663', 'Indemnités forfaitaires versées au personnel'],
    ['664', 'Charges sociales'], ['668', 'Autres charges sociales'],
    ['671', 'Intérêts des emprunts'], ['674', 'Autres intérêts'], ['676', 'Pertes de change financières'],
    ['681', "Dotations aux amortissements d'exploitation"], ['691', "Dotations aux provisions et dépréciations d'exploitation"],
    ['697', 'Dotations aux provisions et dépréciations financières'],
    // Classe 7 — Produits des activités ordinaires
    ['701', 'Ventes de marchandises'], ['7019', 'Rabais, remises et ristournes accordés'], ['702', 'Ventes de produits finis'],
    ['703', 'Ventes de produits intermédiaires'], ['704', 'Ventes de produits résiduels'], ['705', 'Travaux facturés'],
    ['706', 'Services vendus'], ['707', 'Produits accessoires'], ['711', "Subventions d'exploitation"],
    ['721', 'Production immobilisée'], ['736', 'Variations des stocks de produits finis'], ['758', 'Produits divers'],
    ['771', 'Intérêts de prêts et créances diverses'], ['776', 'Gains de change financiers'],
    ['781', "Transferts de charges d'exploitation"], ['787', 'Transferts de charges financières'],
    ['791', "Reprises de provisions et dépréciations d'exploitation"], ['797', 'Reprises de provisions et dépréciations financières'],
    ['798', "Reprises d'amortissements"], ['799', 'Reprises de subventions d\'investissement'],
    // Classe 8 — Autres charges et produits (HAO)
    ['812', "Valeurs comptables des cessions d'immobilisations corporelles"], ['822', "Produits des cessions d'immobilisations corporelles"],
    ['831', 'Charges HAO constatées'], ['841', 'Produits HAO constatés'], ['851', 'Dotations aux provisions réglementées'],
    ['861', 'Reprises de provisions réglementées'], ['871', 'Participation légale aux bénéfices'], ['881', "Subventions d'équilibre"],
    ['891', "Impôts sur les bénéfices de l'exercice"], ['895', 'Impôt minimum forfaitaire (IMF)'],
  ];

  const CLASSES = {
    1: 'Ressources durables', 2: 'Actif immobilisé', 3: 'Stocks', 4: 'Tiers', 5: 'Trésorerie',
    6: 'Charges des activités ordinaires', 7: 'Produits des activités ordinaires', 8: 'Autres charges et produits (HAO)', 9: 'Engagements / analytique',
  };

  const JOURNAUX = { VE: 'Ventes', AC: 'Achats', BQ: 'Banque', CA: 'Caisse', MM: 'Mobile Money', OD: 'Opérations diverses' };

  const TYPES_ARTICLE = {
    marchandise: { label: 'Marchandise', vente: '701', achat: '601', stock: '311' },
    produit: { label: 'Produit fini', vente: '702', achat: '602', stock: '361' },
    matiere: { label: 'Matière première', vente: '707', achat: '602', stock: '321' },
    fourniture: { label: 'Fourniture consommable', vente: '707', achat: '604', stock: '331' },
    service: { label: 'Service', vente: '706', achat: '605', stock: '' },
  };

  // Couple compte de stock / compte de variation (inventaire intermittent)
  const VARIATIONS = { '311': '6031', '321': '6032', '331': '6033', '335': '6033', '361': '736' };

  const DOCS = {
    devis: { label: 'Devis', prefix: 'DV', sens: 'vente', compta: false, signe: 0 },
    facture: { label: 'Facture', prefix: 'FA', sens: 'vente', compta: true, signe: 1 },
    avoir: { label: 'Avoir client', prefix: 'AV', sens: 'vente', compta: true, signe: -1 },
    achat: { label: 'Facture fournisseur', prefix: 'FF', sens: 'achat', compta: true, signe: 1 },
    avoir_achat: { label: 'Avoir fournisseur', prefix: 'AF', sens: 'achat', compta: true, signe: -1 },
  };

  /* ------------------------------------------------------------------ */
  /* Bilan et compte de résultat (présentation SYSCOHADA révisé)         */
  /* ------------------------------------------------------------------ */
  const BILAN_ACTIF = [
    { t: 'ACTIF IMMOBILISÉ' },
    { r: 'AD', l: 'Immobilisations incorporelles' }, { r: 'AI', l: 'Immobilisations corporelles' },
    { r: 'AP', l: 'Avances et acomptes versés sur immobilisations' }, { r: 'AQ', l: 'Immobilisations financières' },
    { r: 'AZ', l: 'TOTAL ACTIF IMMOBILISÉ', sum: ['AD', 'AI', 'AP', 'AQ'] },
    { t: 'ACTIF CIRCULANT' },
    { r: 'BA', l: 'Actif circulant HAO' }, { r: 'BB', l: 'Stocks et encours' }, { r: 'BH', l: 'Fournisseurs, avances versées' },
    { r: 'BI', l: 'Clients' }, { r: 'BJ', l: 'Autres créances' },
    { r: 'BK', l: 'TOTAL ACTIF CIRCULANT', sum: ['BA', 'BB', 'BH', 'BI', 'BJ'] },
    { t: 'TRÉSORERIE – ACTIF' },
    { r: 'BQ', l: 'Titres de placement' }, { r: 'BR', l: 'Valeurs à encaisser' }, { r: 'BS', l: 'Banques, chèques postaux, caisse et assimilés' },
    { r: 'BT', l: 'TOTAL TRÉSORERIE – ACTIF', sum: ['BQ', 'BR', 'BS'] },
    { r: 'BU', l: 'Écart de conversion – Actif' },
    { r: 'BZ', l: 'TOTAL GÉNÉRAL', sum: ['AZ', 'BK', 'BT', 'BU'], grand: true },
  ];
  const BILAN_PASSIF = [
    { t: 'CAPITAUX PROPRES ET RESSOURCES ASSIMILÉES' },
    { r: 'CA', l: 'Capital' }, { r: 'CD', l: 'Primes liées au capital social' }, { r: 'CE', l: 'Écarts de réévaluation' },
    { r: 'CF', l: 'Réserves' }, { r: 'CH', l: 'Report à nouveau (+ ou –)' },
    { r: 'CI', l: 'Résultat en instance d\'affectation (+ ou –)' },
    { r: 'CJ', l: "Résultat net de l'exercice (bénéfice + ou perte –)" },
    { r: 'CL', l: "Subventions d'investissement" }, { r: 'CM', l: 'Provisions réglementées' },
    { r: 'CP', l: 'TOTAL CAPITAUX PROPRES', sum: ['CA', 'CD', 'CE', 'CF', 'CH', 'CI', 'CJ', 'CL', 'CM'] },
    { t: 'DETTES FINANCIÈRES ET RESSOURCES ASSIMILÉES' },
    { r: 'DA', l: 'Emprunts et dettes financières diverses' }, { r: 'DB', l: 'Dettes de location-acquisition' },
    { r: 'DC', l: 'Provisions pour risques et charges' },
    { r: 'DD', l: 'TOTAL DETTES FINANCIÈRES', sum: ['DA', 'DB', 'DC'] },
    { r: 'DF', l: 'TOTAL RESSOURCES STABLES', sum: ['CP', 'DD'] },
    { t: 'PASSIF CIRCULANT' },
    { r: 'DH', l: 'Dettes circulantes HAO' }, { r: 'DI', l: 'Clients, avances reçues' }, { r: 'DJ', l: "Fournisseurs d'exploitation" },
    { r: 'DK', l: 'Dettes fiscales et sociales' }, { r: 'DM', l: 'Autres dettes' }, { r: 'DN', l: 'Provisions pour risques à court terme' },
    { r: 'DP', l: 'TOTAL PASSIF CIRCULANT', sum: ['DH', 'DI', 'DJ', 'DK', 'DM', 'DN'] },
    { t: 'TRÉSORERIE – PASSIF' },
    { r: 'DQ', l: "Banques, crédits d'escompte" }, { r: 'DR', l: 'Banques, établissements financiers et crédits de trésorerie' },
    { r: 'DT', l: 'TOTAL TRÉSORERIE – PASSIF', sum: ['DQ', 'DR'] },
    { r: 'DV', l: 'Écart de conversion – Passif' },
    { r: 'DZ', l: 'TOTAL GÉNÉRAL', sum: ['DF', 'DP', 'DT', 'DV'], grand: true },
  ];

  const COMPTE_RESULTAT = [
    { r: 'TA', l: 'Ventes de marchandises' }, { r: 'RA', l: 'Achats de marchandises' },
    { r: 'RB', l: 'Variation de stocks de marchandises' },
    { r: 'XA', l: 'MARGE COMMERCIALE', sum: ['TA', 'RA', 'RB'] },
    { r: 'TB', l: 'Ventes de produits fabriqués' }, { r: 'TC', l: 'Travaux, services vendus' }, { r: 'TD', l: 'Produits accessoires' },
    { r: 'XB', l: "CHIFFRE D'AFFAIRES", sum: ['TA', 'TB', 'TC', 'TD'] },
    { r: 'TE', l: 'Production stockée (ou déstockage)' }, { r: 'TF', l: 'Production immobilisée' },
    { r: 'TG', l: "Subventions d'exploitation" }, { r: 'TH', l: 'Autres produits' }, { r: 'TI', l: "Transferts de charges d'exploitation" },
    { r: 'RC', l: 'Achats de matières premières et fournitures liées' }, { r: 'RD', l: 'Variation de stocks de matières premières' },
    { r: 'RE', l: 'Autres achats' }, { r: 'RF', l: "Variation de stocks d'autres approvisionnements" },
    { r: 'RG', l: 'Transports' }, { r: 'RH', l: 'Services extérieurs' }, { r: 'RI', l: 'Impôts et taxes' }, { r: 'RJ', l: 'Autres charges' },
    { r: 'XC', l: 'VALEUR AJOUTÉE', sum: ['XA', 'TB', 'TC', 'TD', 'TE', 'TF', 'TG', 'TH', 'TI', 'RC', 'RD', 'RE', 'RF', 'RG', 'RH', 'RI', 'RJ'] },
    { r: 'RK', l: 'Charges de personnel' },
    { r: 'XD', l: "EXCÉDENT BRUT D'EXPLOITATION", sum: ['XC', 'RK'] },
    { r: 'TJ', l: "Reprises d'amortissements, provisions et dépréciations" },
    { r: 'RL', l: 'Dotations aux amortissements, provisions et dépréciations' },
    { r: 'XE', l: "RÉSULTAT D'EXPLOITATION", sum: ['XD', 'TJ', 'RL'] },
    { r: 'TK', l: 'Revenus financiers et assimilés' }, { r: 'TL', l: 'Reprises de provisions et dépréciations financières' },
    { r: 'TM', l: 'Transferts de charges financières' }, { r: 'RM', l: 'Frais financiers et charges assimilées' },
    { r: 'RN', l: 'Dotations aux provisions et aux dépréciations financières' },
    { r: 'XF', l: 'RÉSULTAT FINANCIER', sum: ['TK', 'TL', 'TM', 'RM', 'RN'] },
    { r: 'XG', l: 'RÉSULTAT DES ACTIVITÉS ORDINAIRES', sum: ['XE', 'XF'] },
    { r: 'TN', l: "Produits des cessions d'immobilisations" }, { r: 'TO', l: 'Autres produits HAO' },
    { r: 'RO', l: "Valeurs comptables des cessions d'immobilisations" }, { r: 'RP', l: 'Autres charges HAO' },
    { r: 'XH', l: 'RÉSULTAT HORS ACTIVITÉS ORDINAIRES', sum: ['TN', 'TO', 'RO', 'RP'] },
    { r: 'RQ', l: 'Participation des travailleurs' }, { r: 'RS', l: 'Impôts sur le résultat' },
    { r: 'XI', l: 'RÉSULTAT NET', sum: ['XG', 'XH', 'RQ', 'RS'], grand: true },
  ];

  function posteResultat(num) {
    const p2 = num.slice(0, 2), p3 = num.slice(0, 3), p4 = num.slice(0, 4);
    switch (num[0]) {
      case '6':
        if (p4 === '6031') return 'RB';
        if (p4 === '6032') return 'RD';
        if (p3 === '603') return 'RF';
        if (p3 === '601') return 'RA';
        if (p3 === '602') return 'RC';
        if (p2 === '60') return 'RE';
        if (p2 === '61') return 'RG';
        if (p2 === '62' || p2 === '63') return 'RH';
        if (p2 === '64') return 'RI';
        if (p2 === '65') return 'RJ';
        if (p2 === '66') return 'RK';
        if (p2 === '67') return 'RM';
        if (p3 === '697') return 'RN';
        return 'RL'; // 68, 69
      case '7':
        if (p3 === '701') return 'TA';
        if (p3 === '702' || p3 === '703' || p3 === '704') return 'TB';
        if (p3 === '705' || p3 === '706') return 'TC';
        if (p2 === '70') return 'TD';
        if (p2 === '71') return 'TG';
        if (p2 === '72') return 'TF';
        if (p2 === '73') return 'TE';
        if (p2 === '77') return 'TK';
        if (p3 === '787') return 'TM';
        if (p2 === '78') return 'TI';
        if (p3 === '797') return 'TL';
        if (p2 === '79') return 'TJ';
        return 'TH'; // 74, 75, 76
      case '8':
        if (p2 === '81') return 'RO';
        if (p2 === '82') return 'TN';
        if (p2 === '83' || p2 === '85') return 'RP';
        if (p2 === '87') return 'RQ';
        if (p2 === '89') return 'RS';
        return 'TO'; // 84, 86, 88
    }
    return null;
  }

  /** Classement d'un compte au bilan. s = débit − crédit. */
  function posteBilan(num, s) {
    const c1 = num[0], p2 = num.slice(0, 2), p3 = num.slice(0, 3);
    const A = (r, col = 'brut', v = s) => ({ cote: 'A', r, col, v });
    const P = (r) => ({ cote: 'P', r, v: -s });
    switch (c1) {
      case '1':
        if (p3 === '105') return P('CD');
        if (p3 === '106') return P('CE');
        if (p2 === '10') return P('CA');
        if (p2 === '11') return P('CF');
        if (p2 === '12') return P('CH');
        if (p2 === '13') return P('CI');
        if (p2 === '14') return P('CL');
        if (p2 === '15') return P('CM');
        if (p2 === '17') return P('DB');
        if (p2 === '19') return P('DC');
        return P('DA');
      case '2':
        if (p2 === '28' || p2 === '29') {
          const k = num[2];
          const r = k === '1' ? 'AD' : (k === '5' ? 'AP' : (k >= '6' ? 'AQ' : 'AI'));
          return A(r, 'amort', -s);
        }
        if (p2 === '21') return A('AD');
        if (p2 === '25') return A('AP');
        if (p2 === '26' || p2 === '27') return A('AQ');
        return A('AI');
      case '3':
        return p2 === '39' ? A('BB', 'amort', -s) : A('BB');
      case '4':
        if (p3 === '478') return A('BU');
        if (p3 === '479') return P('DV');
        if (p3 === '499') return P('DN');
        if (p3 === '491') return A('BI', 'amort', -s);
        if (p2 === '49') return A('BJ', 'amort', -s);
        if (p3 === '485' || p3 === '488') return A('BA');
        if (p3 === '481' || p3 === '482' || p3 === '484') return P('DH');
        if (p3 === '409') return A('BH');
        if (p3 === '419') return P('DI');
        if (p2 === '40') return s > 0 ? A('BH') : P('DJ');
        if (p2 === '41') return s >= 0 ? A('BI') : P('DI');
        if (p2 === '42' || p2 === '43' || p2 === '44') return s > 0 ? A('BJ') : P('DK');
        return s > 0 ? A('BJ') : P('DM');
      case '5':
        if (p2 === '50') return A('BQ');
        if (p2 === '51') return A('BR');
        if (p2 === '59') return A('BS', 'amort', -s);
        if (p3 === '564' || p3 === '565') return P('DQ');
        if (p2 === '56') return P('DR');
        return s >= 0 ? A('BS') : P('DR');
    }
    return null; // classes 6 à 9 : hors bilan (résultat calculé à part)
  }

  /* ------------------------------------------------------------------ */
  /* Utilitaires                                                          */
  /* ------------------------------------------------------------------ */
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const fail = (msg) => { const e = new Error(msg); e.utilisateur = true; throw e; };

  function defaultState() {
    const y = new Date().getFullYear();
    return {
      version: 1,
      societe: {
        nom: 'Mon entreprise', forme: '', activite: '', adresse: '', ville: '', pays: '', tel: '', email: '',
        rccm: '', ncc: '', regime: 'Réel normal', devise: 'FCFA', decimales: 0, tva: 18,
        conditions: 'Paiement à 30 jours.', banque: '',
        exercice: { debut: `${y}-01-01`, fin: `${y}-12-31` },
      },
      clotures: [],
      comptes: PLAN.map(([num, intitule]) => ({ num, intitule })),
      tiers: [], articles: [], documents: [], reglements: [], ecritures: [], mouvements: [], seq: {},
    };
  }

  /* ------------------------------------------------------------------ */
  /* Moteur                                                               */
  /* ------------------------------------------------------------------ */
  let S = null;
  const C = {};

  C.PLAN = PLAN; C.CLASSES = CLASSES; C.JOURNAUX = JOURNAUX; C.TYPES_ARTICLE = TYPES_ARTICLE; C.DOCS = DOCS;
  C.BILAN_ACTIF = BILAN_ACTIF; C.BILAN_PASSIF = BILAN_PASSIF; C.COMPTE_RESULTAT = COMPTE_RESULTAT;
  C.posteResultat = posteResultat; C.posteBilan = posteBilan;
  C.uid = uid; C.today = today; C.defaultState = defaultState;

  C.load = function (state) {
    const d = defaultState();
    S = Object.assign(d, state || {});
    S.societe = Object.assign(defaultState().societe, S.societe || {});
    S.societe.exercice = Object.assign(defaultState().societe.exercice, S.societe.exercice || {});
    for (const k of ['clotures', 'comptes', 'tiers', 'articles', 'documents', 'reglements', 'ecritures', 'mouvements']) if (!Array.isArray(S[k])) S[k] = [];
    if (!S.comptes.length) S.comptes = PLAN.map(([num, intitule]) => ({ num, intitule }));
    S.seq = S.seq || {};
    return S;
  };
  C.state = () => S;

  /** Arrondi monétaire selon le nombre de décimales de la devise (0 pour le FCFA). */
  C.rm = function (n) {
    const f = 10 ** (S ? +S.societe.decimales || 0 : 0);
    return Math.round(+((+n || 0) * f).toFixed(6)) / f;
  };
  const rm = (n) => C.rm(n);

  function seq(key) { S.seq[key] = (S.seq[key] || 0) + 1; return S.seq[key]; }

  /* ---- Comptes ---- */
  C.compte = (num) => S.comptes.find((c) => c.num === num);
  C.intitule = function (num) {
    if (!num) return '';
    const c = C.compte(num);
    if (c) return c.intitule;
    for (let i = num.length - 1; i >= 2; i--) { const p = C.compte(num.slice(0, i)); if (p) return p.intitule; }
    return '(compte non répertorié)';
  };
  C.ajouterCompte = function (num, intitule) {
    num = String(num || '').trim(); intitule = String(intitule || '').trim();
    if (!/^[1-9]\d{1,9}$/.test(num)) fail('Le numéro de compte doit contenir de 2 à 10 chiffres et commencer par la classe (1 à 9).');
    if (!intitule) fail("L'intitulé du compte est obligatoire.");
    const c = C.compte(num);
    if (c) { c.intitule = intitule; return c; }
    const n = { num, intitule, perso: true };
    S.comptes.push(n);
    S.comptes.sort((a, b) => a.num.localeCompare(b.num));
    return n;
  };
  C.compteUtilise = (num) => S.ecritures.some((e) => e.lignes.some((l) => l.compte === num))
    || S.articles.some((a) => a.compteVente === num || a.compteAchat === num || a.compteStock === num);
  C.supprimerCompte = function (num) {
    if (C.compteUtilise(num)) fail('Ce compte est utilisé : il ne peut pas être supprimé.');
    S.comptes = S.comptes.filter((c) => c.num !== num);
  };
  C.comptesTresorerie = () => S.comptes.filter((c) => /^5[2-7]/.test(c.num) && !/^56/.test(c.num));
  C.journalTresorerie = (num) => (/^57/.test(num) ? 'CA' : /^55/.test(num) ? 'MM' : 'BQ');

  /* ---- Période et verrouillage ---- */
  C.dateVerrou = () => S.clotures.reduce((m, c) => (c.fin > m ? c.fin : m), '');
  C.verifierDate = function (date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) fail('Date invalide.');
    const v = C.dateVerrou();
    if (v && date <= v) fail(`La période jusqu'au ${fr(v)} est clôturée : aucune écriture ne peut y être passée.`);
  };
  const fr = (d) => (d ? d.split('-').reverse().join('/') : '');

  /* ---- Tiers ---- */
  C.tiers = (id) => S.tiers.find((t) => t.id === id);
  C.compteTiers = (t) => (t && t.type === 'fournisseur' ? '401' : '411');
  C.saveTiers = function (t) {
    if (!t.nom || !t.nom.trim()) fail('Le nom est obligatoire.');
    if (!['client', 'fournisseur'].includes(t.type)) fail('Type de tiers invalide.');
    if (t.id) { Object.assign(C.tiers(t.id), t); return C.tiers(t.id); }
    const pre = t.type === 'client' ? 'C' : 'F';
    const n = Object.assign({ id: uid(), code: t.code || pre + String(seq('tiers-' + pre)).padStart(4, '0') }, t);
    S.tiers.push(n);
    return n;
  };
  C.tiersUtilise = (id) => S.documents.some((d) => d.tiersId === id) || S.reglements.some((r) => r.tiersId === id)
    || S.ecritures.some((e) => e.lignes.some((l) => l.tiersId === id));
  C.supprimerTiers = function (id) {
    if (C.tiersUtilise(id)) fail('Ce tiers a des documents ou des écritures : il ne peut pas être supprimé.');
    S.tiers = S.tiers.filter((t) => t.id !== id);
  };
  /** Solde comptable d'un tiers (débit − crédit) sur son compte collectif. */
  C.soldeTiers = function (id) {
    let s = 0;
    for (const e of S.ecritures) for (const l of e.lignes) if (l.tiersId === id && /^4[01]/.test(l.compte)) s += (l.debit || 0) - (l.credit || 0);
    return rm(s);
  };

  /* ---- Articles et stock ---- */
  C.article = (id) => S.articles.find((a) => a.id === id);
  C.saveArticle = function (a) {
    if (!a.designation || !a.designation.trim()) fail('La désignation est obligatoire.');
    const ty = TYPES_ARTICLE[a.type] || TYPES_ARTICLE.marchandise;
    a.compteVente = a.compteVente || ty.vente;
    a.compteAchat = a.compteAchat || ty.achat;
    a.compteStock = a.type === 'service' ? '' : (a.compteStock || ty.stock);
    a.prixAchat = +a.prixAchat || 0; a.prixVente = +a.prixVente || 0; a.stockMin = +a.stockMin || 0;
    for (const k of ['compteVente', 'compteAchat']) if (!C.compte(a[k])) fail(`Le compte ${a[k]} n'existe pas dans le plan comptable.`);
    if (a.id) {
      const ex = C.article(a.id);
      const { stockInitial, ...rest } = a;
      Object.assign(ex, rest);
      return ex;
    }
    const n = Object.assign({ id: uid(), ref: a.ref || 'ART' + String(seq('article')).padStart(4, '0') }, a);
    const ini = +n.stockInitial || 0;
    delete n.stockInitial;
    S.articles.push(n);
    if (ini && n.type !== 'service') S.mouvements.push({ id: uid(), date: today(), articleId: n.id, qte: ini, libelle: 'Stock initial', origine: 'inventaire' });
    return n;
  };
  C.articleUtilise = (id) => S.documents.some((d) => d.lignes.some((l) => l.articleId === id));
  C.supprimerArticle = function (id) {
    if (C.articleUtilise(id)) fail('Cet article figure sur des documents : il ne peut pas être supprimé.');
    S.articles = S.articles.filter((a) => a.id !== id);
    S.mouvements = S.mouvements.filter((m) => m.articleId !== id);
  };
  C.stock = (id, au) => S.mouvements.reduce((s, m) => (m.articleId === id && (!au || m.date <= au) ? s + m.qte : s), 0);
  C.ajusterStock = function (articleId, qte, date, libelle) {
    const a = C.article(articleId);
    if (!a) fail('Article introuvable.');
    if (a.type === 'service') fail('Un service n\'a pas de stock.');
    qte = +qte;
    if (!qte) fail('Indiquez une quantité (positive pour une entrée, négative pour une sortie).');
    S.mouvements.push({ id: uid(), date: date || today(), articleId, qte, libelle: libelle || 'Ajustement d\'inventaire', origine: 'inventaire' });
  };
  /** Valeur du stock au coût moyen pondéré, regroupée par compte de stock. */
  C.valeurStock = function (au) {
    const res = {};
    for (const a of S.articles) {
      if (a.type === 'service' || !a.compteStock) continue;
      const q = C.stock(a.id, au);
      const v = rm(Math.max(q, 0) * (a.prixAchat || 0));
      res[a.compteStock] = rm((res[a.compteStock] || 0) + v);
    }
    return res;
  };

  /* ---- Documents commerciaux ---- */
  C.document = (id) => S.documents.find((d) => d.id === id);
  C.baseLigne = (l) => rm((+l.qte || 0) * (+l.pu || 0) * (1 - (+l.remise || 0) / 100));
  C.totaux = function (doc) {
    let ht = 0; const bases = {};
    for (const l of doc.lignes || []) {
      const b = C.baseLigne(l);
      ht += b;
      const t = +l.tva || 0;
      bases[t] = (bases[t] || 0) + b;
    }
    let tva = 0; const detail = [];
    for (const t of Object.keys(bases).sort((a, b) => a - b)) {
      const m = rm(bases[t] * t / 100);
      tva += m;
      detail.push({ taux: +t, base: rm(bases[t]), tva: m });
    }
    ht = rm(ht); tva = rm(tva);
    return { ht, tva, ttc: rm(ht + tva), detail };
  };
  function compteLigne(doc, l) {
    const vente = DOCS[doc.type].sens === 'vente';
    if (l.compte) return l.compte;
    const a = l.articleId && C.article(l.articleId);
    if (a) return vente ? a.compteVente : a.compteAchat;
    return vente ? '701' : '601';
  }
  function controlerDocument(doc) {
    const cfg = DOCS[doc.type];
    if (!cfg) fail('Type de document inconnu.');
    const t = C.tiers(doc.tiersId);
    if (!t) fail(cfg.sens === 'vente' ? 'Choisissez un client.' : 'Choisissez un fournisseur.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(doc.date || '')) fail('La date du document est invalide.');
    doc.lignes = (doc.lignes || []).filter((l) => (l.designation || '').trim() || l.articleId);
    if (!doc.lignes.length) fail('Ajoutez au moins une ligne.');
    for (const l of doc.lignes) {
      if (!(+l.qte > 0)) fail(`Quantité invalide sur la ligne « ${l.designation} ».`);
      if (+l.pu < 0) fail(`Prix unitaire négatif sur la ligne « ${l.designation} ».`);
      if (+l.remise < 0 || +l.remise > 100) fail('La remise doit être comprise entre 0 et 100 %.');
      l.qte = +l.qte; l.pu = +l.pu || 0; l.remise = +l.remise || 0; l.tva = +l.tva || 0;
    }
  }
  C.saveDocument = function (doc) {
    controlerDocument(doc);
    if (doc.id) {
      const ex = C.document(doc.id);
      if (!ex) fail('Document introuvable.');
      if (ex.statut === 'valide') fail('Un document validé ne peut plus être modifié. Établissez un avoir.');
      Object.assign(ex, doc);
      return ex;
    }
    const n = Object.assign({ id: uid(), statut: 'brouillon', creeLe: today() }, doc);
    if (n.type === 'devis') n.numero = `DV${n.date.slice(0, 4)}-${String(seq('DV' + n.date.slice(0, 4))).padStart(4, '0')}`;
    S.documents.push(n);
    return n;
  };
  C.supprimerDocument = function (id) {
    const d = C.document(id);
    if (!d) return;
    if (d.statut === 'valide') fail('Un document validé ne peut pas être supprimé. Établissez un avoir.');
    S.documents = S.documents.filter((x) => x.id !== id);
  };
  C.validerDocument = function (id) {
    const doc = C.document(id);
    if (!doc) fail('Document introuvable.');
    const cfg = DOCS[doc.type];
    if (!cfg.compta) fail('Ce document ne se valide pas en comptabilité.');
    if (doc.statut === 'valide') fail('Document déjà validé.');
    controlerDocument(doc);
    C.verifierDate(doc.date);
    const t = C.totaux(doc);
    if (!(t.ttc > 0)) fail('Le montant du document doit être positif.');
    const tiers = C.tiers(doc.tiersId);
    const vente = cfg.sens === 'vente';
    const annee = doc.date.slice(0, 4);
    const numero = `${cfg.prefix}${annee}-${String(seq(cfg.prefix + annee)).padStart(4, '0')}`;

    // Écriture : la facture de vente débite le client, l'achat crédite le fournisseur ; l'avoir inverse.
    const bases = {};
    for (const l of doc.lignes) { const c = compteLigne(doc, l); bases[c] = (bases[c] || 0) + C.baseLigne(l); }
    const sensTiersDebit = vente ? cfg.signe > 0 : cfg.signe < 0;
    const ligne = (compte, montant, debit, extra) => Object.assign({ compte, debit: debit ? rm(montant) : 0, credit: debit ? 0 : rm(montant) }, extra || {});
    const lib = `${cfg.label} ${numero} – ${tiers.nom}`;
    const lignes = [ligne(C.compteTiers(tiers), t.ttc, sensTiersDebit, { tiersId: tiers.id, libelle: lib, echeance: doc.echeance || '' })];
    for (const [c, m] of Object.entries(bases)) if (rm(m)) lignes.push(ligne(c, m, !sensTiersDebit, { libelle: lib }));
    if (t.tva) lignes.push(ligne(vente ? '4431' : '4452', t.tva, !sensTiersDebit, { libelle: `TVA ${numero}` }));
    const e = C.addEcriture({
      journal: vente ? 'VE' : 'AC', date: doc.date, libelle: lib, piece: vente ? numero : (doc.refExterne || numero),
      lignes, origine: { type: 'document', id: doc.id }, statut: 'valide',
    });

    // Stock et coût moyen pondéré
    const sensStock = (vente ? -1 : 1) * cfg.signe;
    for (const l of doc.lignes) {
      const a = l.articleId && C.article(l.articleId);
      if (!a || a.type === 'service') continue;
      if (!vente && cfg.signe > 0) {
        const q0 = Math.max(C.stock(a.id), 0), cu = C.baseLigne(l) / l.qte;
        a.prixAchat = q0 + l.qte > 0 ? Math.round(((q0 * (a.prixAchat || 0) + l.qte * cu) / (q0 + l.qte)) * 100) / 100 : cu;
      }
      S.mouvements.push({ id: uid(), date: doc.date, articleId: a.id, qte: sensStock * l.qte, libelle: `${cfg.label} ${numero}`, origine: 'document', docId: doc.id });
    }
    doc.numero = numero; doc.statut = 'valide'; doc.ecritureId = e.id; doc.valideLe = today();
    if (doc.devisId) { const dv = C.document(doc.devisId); if (dv) dv.statut = 'facture'; }
    return doc;
  };
  C.convertirDevis = function (id, date) {
    const dv = C.document(id);
    if (!dv || dv.type !== 'devis') fail('Devis introuvable.');
    const f = clone(dv);
    delete f.id; delete f.numero; delete f.statut;
    Object.assign(f, { type: 'facture', date: date || today(), devisId: dv.id, objet: dv.objet || `Selon devis ${dv.numero}` });
    if (dv.echeance && dv.echeance < f.date) f.echeance = '';
    const n = C.saveDocument(f);
    dv.statut = 'accepte';
    return n;
  };
  C.regle = (docId) => rm(S.reglements.filter((r) => r.documentId === docId && !r.annule).reduce((s, r) => s + r.montant, 0));
  C.resteDu = function (doc) {
    if (!doc || doc.statut !== 'valide') return 0;
    return rm(C.totaux(doc).ttc - C.regle(doc.id));
  };

  /* ---- Règlements ---- */
  C.addReglement = function (r) {
    const t = C.tiers(r.tiersId);
    if (!t) fail('Choisissez un tiers.');
    r.montant = rm(r.montant);
    if (!(r.montant > 0)) fail('Le montant doit être positif.');
    if (!C.compte(r.tresorerie) || !/^5/.test(r.tresorerie)) fail('Choisissez un compte de trésorerie.');
    if (!['encaissement', 'decaissement'].includes(r.sens)) fail('Sens du règlement invalide.');
    C.verifierDate(r.date);
    if (r.documentId) {
      const d = C.document(r.documentId);
      if (!d || d.tiersId !== t.id) fail('Le document ne correspond pas au tiers.');
      if (r.montant > C.resteDu(d) + 1e-9) fail(`Le montant dépasse le reste à régler (${C.resteDu(d)}).`);
    }
    const n = Object.assign({ id: uid() }, r);
    const doc = r.documentId && C.document(r.documentId);
    const lib = `${r.sens === 'encaissement' ? 'Encaissement' : 'Règlement'} ${t.nom}${doc ? ' – ' + doc.numero : ''}`;
    const ct = C.compteTiers(t), enc = r.sens === 'encaissement';
    const e = C.addEcriture({
      journal: C.journalTresorerie(r.tresorerie), date: r.date, libelle: lib, piece: r.reference || (doc ? doc.numero : ''),
      lignes: [
        { compte: r.tresorerie, debit: enc ? r.montant : 0, credit: enc ? 0 : r.montant, libelle: lib },
        { compte: ct, debit: enc ? 0 : r.montant, credit: enc ? r.montant : 0, tiersId: t.id, libelle: lib },
      ],
      origine: { type: 'reglement', id: n.id }, statut: 'valide',
    });
    n.ecritureId = e.id;
    S.reglements.push(n);
    return n;
  };
  C.annulerReglement = function (id, date) {
    const r = S.reglements.find((x) => x.id === id);
    if (!r || r.annule) fail('Règlement introuvable ou déjà annulé.');
    const e = C.contrePasser(r.ecritureId, date || today());
    r.annule = true; r.annulationId = e.id;
    return r;
  };

  /** Dépense ou recette sans facture (ex. carburant payé en espèces). Montant saisi TTC. */
  C.addOperationTresorerie = function (o) {
    o.montant = rm(o.montant);
    if (!(o.montant > 0)) fail('Le montant doit être positif.');
    if (!o.libelle || !o.libelle.trim()) fail('Le libellé est obligatoire.');
    if (!C.compte(o.compte)) fail(`Le compte ${o.compte || ''} n'existe pas dans le plan comptable.`);
    if (!C.compte(o.tresorerie) || !/^5/.test(o.tresorerie)) fail('Choisissez un compte de trésorerie.');
    C.verifierDate(o.date);
    const taux = +o.tva || 0;
    const ht = taux ? rm(o.montant / (1 + taux / 100)) : o.montant;
    const tva = rm(o.montant - ht);
    const dep = o.sens === 'depense';
    const L = (compte, m, debit) => ({ compte, debit: debit ? m : 0, credit: debit ? 0 : m, libelle: o.libelle });
    const lignes = [L(o.compte, ht, dep)];
    if (tva) lignes.push(L(dep ? '4452' : '4431', tva, dep));
    lignes.push(L(o.tresorerie, o.montant, !dep));
    return C.addEcriture({
      journal: C.journalTresorerie(o.tresorerie), date: o.date, libelle: o.libelle, piece: o.piece || '',
      lignes, origine: { type: 'operation' }, statut: 'valide',
    });
  };

  /* ---- Écritures ---- */
  C.ecriture = (id) => S.ecritures.find((e) => e.id === id);
  function controlerEcriture(e) {
    if (!JOURNAUX[e.journal]) fail('Journal invalide.');
    C.verifierDate(e.date);
    if (!e.libelle || !e.libelle.trim()) fail("Le libellé de l'écriture est obligatoire.");
    e.lignes = (e.lignes || []).filter((l) => l.compte || +l.debit || +l.credit);
    if (e.lignes.length < 2) fail('Une écriture comporte au moins deux lignes.');
    let d = 0, c = 0;
    for (const l of e.lignes) {
      l.compte = String(l.compte || '').trim();
      if (!C.compte(l.compte)) fail(`Le compte « ${l.compte} » n'existe pas dans le plan comptable.`);
      l.debit = rm(l.debit); l.credit = rm(l.credit);
      if (l.debit < 0 || l.credit < 0) fail('Les montants doivent être positifs.');
      if (l.debit && l.credit) fail('Une ligne ne peut pas être à la fois au débit et au crédit.');
      if (!l.debit && !l.credit) fail(`La ligne du compte ${l.compte} n'a pas de montant.`);
      if (l.tiersId && !C.tiers(l.tiersId)) delete l.tiersId;
      d += l.debit; c += l.credit;
    }
    if (rm(d) !== rm(c)) fail(`Écriture déséquilibrée : débit ${rm(d)} ≠ crédit ${rm(c)}.`);
  }
  C.addEcriture = function (e) {
    controlerEcriture(e);
    const n = Object.assign({ id: uid(), statut: 'valide', origine: { type: 'manuelle' }, saisieLe: today() }, e);
    n.numero = `${n.journal}${n.date.slice(0, 4)}-${String(seq('E' + n.journal + n.date.slice(0, 4))).padStart(5, '0')}`;
    S.ecritures.push(n);
    return n;
  };
  /** Saisie manuelle : enregistrée au brouillard (modifiable) puis validée. */
  C.saveEcritureManuelle = function (e) {
    if (e.id) {
      const ex = C.ecriture(e.id);
      if (!ex) fail('Écriture introuvable.');
      if (ex.statut !== 'brouillard') fail('Une écriture validée ne peut plus être modifiée : contre-passez-la.');
      const tmp = Object.assign(clone(ex), e);
      controlerEcriture(tmp);
      if (tmp.journal !== ex.journal || tmp.date.slice(0, 4) !== ex.date.slice(0, 4)) {
        tmp.numero = `${tmp.journal}${tmp.date.slice(0, 4)}-${String(seq('E' + tmp.journal + tmp.date.slice(0, 4))).padStart(5, '0')}`;
      }
      Object.assign(ex, tmp);
      return ex;
    }
    return C.addEcriture(Object.assign({}, e, { statut: e.statut === 'valide' ? 'valide' : 'brouillard', origine: { type: 'manuelle' } }));
  };
  C.validerEcriture = function (id) {
    const e = C.ecriture(id);
    if (!e) fail('Écriture introuvable.');
    C.verifierDate(e.date);
    e.statut = 'valide';
  };
  C.supprimerEcriture = function (id) {
    const e = C.ecriture(id);
    if (!e) return;
    if (e.statut !== 'brouillard') fail('Seules les écritures au brouillard peuvent être supprimées. Contre-passez une écriture validée.');
    S.ecritures = S.ecritures.filter((x) => x.id !== id);
  };
  C.contrePasser = function (id, date) {
    const e = C.ecriture(id);
    if (!e) fail('Écriture introuvable.');
    if (e.contrePasseePar) fail('Cette écriture a déjà été contre-passée.');
    const n = C.addEcriture({
      journal: e.journal, date: date || today(), libelle: `Contre-passation ${e.numero} – ${e.libelle}`, piece: e.piece,
      lignes: e.lignes.map((l) => Object.assign({}, l, { debit: l.credit, credit: l.debit })),
      origine: { type: 'contrepassation', id: e.id }, statut: 'valide',
    });
    e.contrePasseePar = n.id;
    return n;
  };

  /* ------------------------------------------------------------------ */
  /* États                                                                */
  /* ------------------------------------------------------------------ */
  function* lignesFiltrees({ du, au, exclure }) {
    for (const e of S.ecritures) {
      if (du && e.date < du) continue;
      if (au && e.date > au) continue;
      if (exclure && exclure(e)) continue;
      for (const l of e.lignes) yield [e, l];
    }
  }
  const estCloture = (e) => e.origine && e.origine.type === 'cloture';

  /** Totaux par compte : { num: {debit, credit} } */
  C.mouvements = function (opts) {
    const m = {};
    for (const [, l] of lignesFiltrees(opts || {})) {
      const x = m[l.compte] || (m[l.compte] = { debit: 0, credit: 0 });
      x.debit += l.debit || 0; x.credit += l.credit || 0;
    }
    for (const k in m) { m[k].debit = rm(m[k].debit); m[k].credit = rm(m[k].credit); }
    return m;
  };

  const veille = (d) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
  C.veille = veille;

  /** Balance générale à 6 colonnes. */
  C.balance = function (du, au) {
    const ouv = du ? C.mouvements({ au: veille(du) }) : {};
    const per = C.mouvements({ du, au });
    const nums = [...new Set([...Object.keys(ouv), ...Object.keys(per)])].sort();
    const lignes = []; const tot = { od: 0, oc: 0, md: 0, mc: 0, sd: 0, sc: 0 };
    for (const num of nums) {
      const o = ouv[num] || { debit: 0, credit: 0 }, p = per[num] || { debit: 0, credit: 0 };
      const so = rm(o.debit - o.credit), sf = rm(so + p.debit - p.credit);
      const l = { num, intitule: C.intitule(num), od: so > 0 ? so : 0, oc: so < 0 ? -so : 0, md: p.debit, mc: p.credit, sd: sf > 0 ? sf : 0, sc: sf < 0 ? -sf : 0 };
      if (!l.od && !l.oc && !l.md && !l.mc) continue;
      lignes.push(l);
      for (const k in tot) tot[k] = rm(tot[k] + l[k]);
    }
    return { lignes, total: tot };
  };

  /** Grand livre d'un compte (ou de tous) avec solde progressif. */
  C.grandLivre = function ({ compte, prefixe, tiersId, du, au }) {
    const match = (l) => (compte ? l.compte === compte : prefixe ? l.compte.startsWith(prefixe) : true) && (!tiersId || l.tiersId === tiersId);
    const comptes = {};
    const tri = [...S.ecritures].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.numero < b.numero ? -1 : 1));
    for (const e of tri) {
      if (au && e.date > au) continue;
      for (const l of e.lignes) {
        if (!match(l)) continue;
        const g = comptes[l.compte] || (comptes[l.compte] = { num: l.compte, intitule: C.intitule(l.compte), report: 0, lignes: [], debit: 0, credit: 0 });
        if (du && e.date < du) { g.report = rm(g.report + (l.debit || 0) - (l.credit || 0)); continue; }
        g.debit = rm(g.debit + (l.debit || 0)); g.credit = rm(g.credit + (l.credit || 0));
        g.lignes.push({ date: e.date, journal: e.journal, numero: e.numero, piece: e.piece, libelle: l.libelle || e.libelle, tiersId: l.tiersId, debit: l.debit || 0, credit: l.credit || 0, ecritureId: e.id });
      }
    }
    const res = Object.values(comptes).sort((a, b) => a.num.localeCompare(b.num));
    for (const g of res) {
      let s = g.report;
      for (const l of g.lignes) { s = rm(s + l.debit - l.credit); l.solde = s; }
      g.solde = s;
    }
    return res.filter((g) => g.lignes.length || g.report);
  };

  /** Compte de résultat (hors écriture de clôture) sur la période. */
  C.compteResultat = function (du, au) {
    const m = C.mouvements({ du, au, exclure: estCloture });
    const v = {}; const detail = {};
    for (const [num, x] of Object.entries(m)) {
      const r = posteResultat(num);
      if (!r) continue;
      const val = rm(x.credit - x.debit);
      v[r] = rm((v[r] || 0) + val);
      (detail[r] = detail[r] || []).push({ num, intitule: C.intitule(num), v: val });
    }
    for (const l of COMPTE_RESULTAT) if (l.sum) v[l.r] = rm(l.sum.reduce((s, k) => s + (v[k] || 0), 0));
    return { valeurs: v, detail, resultat: v.XI || 0 };
  };

  /** Bilan à la date « au ». Le résultat de l'exercice est issu des classes 6 à 8 non encore clôturées. */
  C.bilan = function (au) {
    const m = C.mouvements({ au });
    const A = {}, P = {}, detail = {};
    let res = 0;
    for (const [num, x] of Object.entries(m)) {
      const s = rm(x.debit - x.credit);
      if (!s) continue;
      if ('678'.includes(num[0])) { res += -s; continue; }
      const p = posteBilan(num, s);
      if (!p) continue;
      if (p.cote === 'A') {
        const a = A[p.r] || (A[p.r] = { brut: 0, amort: 0 });
        a[p.col] = rm(a[p.col] + p.v);
      } else P[p.r] = rm((P[p.r] || 0) + p.v);
      (detail[p.r] = detail[p.r] || []).push({ num, intitule: C.intitule(num), v: p.v, col: p.col });
    }
    P.CJ = rm((P.CJ || 0) + res);
    for (const k in A) A[k].net = rm(A[k].brut - A[k].amort);
    for (const l of BILAN_ACTIF) if (l.sum) {
      A[l.r] = { brut: 0, amort: 0, net: 0 };
      for (const k of l.sum) for (const c of ['brut', 'amort', 'net']) A[l.r][c] = rm(A[l.r][c] + ((A[k] || {})[c] || 0));
    }
    for (const l of BILAN_PASSIF) if (l.sum) P[l.r] = rm(l.sum.reduce((s, k) => s + (P[k] || 0), 0));
    return { actif: A, passif: P, detail, equilibre: rm(A.BZ.net) === rm(P.DZ), ecart: rm(A.BZ.net - P.DZ) };
  };

  /** Déclaration de TVA de la période (hors écritures de liquidation). */
  C.tva = function (du, au) {
    const estLiq = (e) => e.origine && e.origine.type === 'tva';
    const m = C.mouvements({ du, au, exclure: estLiq });
    const collectee = [], deductible = [];
    let tc = 0, td = 0;
    for (const [num, x] of Object.entries(m)) {
      if (num.startsWith('443')) { const v = rm(x.credit - x.debit); if (v) { collectee.push({ num, intitule: C.intitule(num), v }); tc += v; } }
      if (num.startsWith('445')) { const v = rm(x.debit - x.credit); if (v) { deductible.push({ num, intitule: C.intitule(num), v }); td += v; } }
    }
    const av = C.mouvements({ au: veille(du) })['4449'];
    const credit = av ? Math.max(rm(av.debit - av.credit), 0) : 0;
    const net = rm(tc - td - credit);
    const liquidations = S.ecritures.filter((e) => estLiq(e) && e.origine.du === du && e.origine.au === au && !e.contrePasseePar);
    return { collectee, deductible, totalCollectee: rm(tc), totalDeductible: rm(td), creditAnterieur: credit, net, aPayer: net > 0 ? net : 0, creditAReporter: net < 0 ? -net : 0, liquidations };
  };
  C.liquiderTva = function (du, au) {
    const t = C.tva(du, au);
    if (t.liquidations.length) fail('La TVA de cette période a déjà été liquidée.');
    const L = [];
    for (const c of t.collectee) L.push({ compte: c.num, debit: c.v > 0 ? c.v : 0, credit: c.v < 0 ? -c.v : 0 });
    for (const c of t.deductible) L.push({ compte: c.num, debit: c.v < 0 ? -c.v : 0, credit: c.v > 0 ? c.v : 0 });
    if (t.creditAnterieur) L.push({ compte: '4449', debit: 0, credit: t.creditAnterieur });
    if (t.net > 0) L.push({ compte: '4441', debit: 0, credit: t.net });
    if (t.net < 0) L.push({ compte: '4449', debit: -t.net, credit: 0 });
    if (L.length < 2) fail('Aucune TVA à liquider sur cette période.');
    return C.addEcriture({ journal: 'OD', date: au, libelle: `Liquidation de la TVA du ${fr(du)} au ${fr(au)}`, lignes: L, origine: { type: 'tva', du, au }, statut: 'valide' });
  };

  /** Écritures d'inventaire des stocks (variation de stock, inventaire intermittent). */
  C.propositionStocks = function (date) {
    const val = C.valeurStock(date);
    const m = C.mouvements({ au: date });
    const res = [];
    for (const [cs, cv] of Object.entries(VARIATIONS)) {
      const actuel = m[cs] ? rm(m[cs].debit - m[cs].credit) : 0;
      const final = val[cs] || 0;
      if (rm(final - actuel)) res.push({ stock: cs, variation: cv, initial: actuel, final, ecart: rm(final - actuel) });
    }
    return res;
  };
  C.passerStocks = function (date) {
    const p = C.propositionStocks(date);
    if (!p.length) fail('Les comptes de stock sont déjà à jour.');
    const L = [];
    for (const x of p) {
      const v = Math.abs(x.ecart), hausse = x.ecart > 0;
      L.push({ compte: x.stock, debit: hausse ? v : 0, credit: hausse ? 0 : v, libelle: `Stock final ${C.intitule(x.stock)}` });
      L.push({ compte: x.variation, debit: hausse ? 0 : v, credit: hausse ? v : 0, libelle: `Variation ${C.intitule(x.stock)}` });
    }
    return C.addEcriture({ journal: 'OD', date, libelle: `Inventaire des stocks au ${fr(date)}`, lignes: L, origine: { type: 'stock' }, statut: 'valide' });
  };

  /** Clôture de l'exercice : solde des classes 6 à 8 vers 131 / 139, verrouillage, ouverture de l'exercice suivant. */
  C.cloturer = function () {
    const ex = S.societe.exercice;
    if (!ex.debut || !ex.fin || ex.fin < ex.debut) fail("Les dates de l'exercice sont invalides.");
    C.verifierDate(ex.fin);
    if (S.ecritures.some((e) => e.date < ex.debut && e.date > C.dateVerrou() && e.statut === 'brouillard')) fail('Des écritures au brouillard antérieures à l\'exercice doivent d\'abord être validées.');
    for (const e of S.ecritures) if (e.date >= ex.debut && e.date <= ex.fin && e.statut === 'brouillard') e.statut = 'valide';
    const m = C.mouvements({ au: ex.fin });
    const L = []; let res = 0;
    for (const [num, x] of Object.entries(m)) {
      if (!'678'.includes(num[0])) continue;
      const s = rm(x.debit - x.credit);
      if (!s) continue;
      res += -s;
      L.push({ compte: num, debit: s < 0 ? -s : 0, credit: s > 0 ? s : 0, libelle: 'Solde du compte' });
    }
    res = rm(res);
    let ecr = null;
    if (L.length) {
      if (res > 0) L.push({ compte: '131', debit: 0, credit: res, libelle: 'Bénéfice de l\'exercice' });
      if (res < 0) L.push({ compte: '139', debit: -res, credit: 0, libelle: 'Perte de l\'exercice' });
      if (L.length >= 2) ecr = C.addEcriture({ journal: 'OD', date: ex.fin, libelle: `Clôture de l'exercice ${fr(ex.debut)} – ${fr(ex.fin)} : détermination du résultat`, lignes: L, origine: { type: 'cloture' }, statut: 'valide' });
    }
    S.clotures.push({ debut: ex.debut, fin: ex.fin, resultat: res, le: today(), ecritureId: ecr && ecr.id });
    const d = new Date(ex.fin + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + 1);
    const nd = d.toISOString().slice(0, 10);
    const f = new Date(ex.fin + 'T12:00:00Z'); f.setUTCFullYear(f.getUTCFullYear() + 1);
    S.societe.exercice = { debut: nd, fin: f.toISOString().slice(0, 10) };
    return { resultat: res, ecriture: ecr };
  };

  /** Documents restant à régler (échéancier). */
  C.echeancier = function (sens) {
    const res = [];
    for (const d of S.documents) {
      if (d.statut !== 'valide' || DOCS[d.type].sens !== sens) continue;
      const reste = C.resteDu(d);
      if (!reste) continue;
      res.push({ doc: d, tiers: C.tiers(d.tiersId), ttc: C.totaux(d).ttc, regle: C.regle(d.id), reste, echeance: d.echeance || d.date });
    }
    return res.sort((a, b) => (a.echeance < b.echeance ? -1 : 1));
  };

  C.statutPaiement = function (d) {
    if (d.statut !== 'valide') return '';
    const r = C.resteDu(d), ttc = C.totaux(d).ttc;
    if (r <= 0) return 'soldé';
    if (r < ttc) return 'partiel';
    if (d.echeance && d.echeance < today()) return 'en retard';
    return 'à régler';
  };

  /* ---- Montant en lettres ---- */
  C.enLettres = function (n) {
    n = Math.floor(Math.abs(+n || 0));
    if (n === 0) return 'zéro';
    const u = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
    const d = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante'];
    const s100 = (x) => {
      if (x < 17) return u[x];
      if (x < 20) return 'dix-' + u[x - 10];
      if (x < 70) { const t = Math.floor(x / 10), r = x % 10; return d[t] + (r === 0 ? '' : r === 1 ? ' et un' : '-' + u[r]); }
      if (x < 80) return x === 71 ? 'soixante et onze' : 'soixante-' + s100(x - 60);
      return x === 80 ? 'quatre-vingts' : 'quatre-vingt-' + s100(x - 80);
    };
    const s1000 = (x) => {
      const c = Math.floor(x / 100), r = x % 100;
      if (!c) return s100(r);
      const cent = c === 1 ? 'cent' : u[c] + ' cent' + (r ? '' : 's');
      return r ? cent + ' ' + s100(r) : cent;
    };
    const parts = [];
    const mrd = Math.floor(n / 1e9), mio = Math.floor(n / 1e6) % 1000, k = Math.floor(n / 1000) % 1000, r = n % 1000;
    if (mrd) parts.push(s1000(mrd) + ' milliard' + (mrd > 1 ? 's' : ''));
    if (mio) parts.push(s1000(mio) + ' million' + (mio > 1 ? 's' : ''));
    if (k) parts.push(k === 1 ? 'mille' : s1000(k).replace(/(cent|vingt)s$/, '$1') + ' mille');
    if (r) parts.push(s1000(r));
    return parts.join(' ');
  };

  /* ---- Données de démonstration ---- */
  C.demo = function () {
    const st = C.load(defaultState());
    const y = st.societe.exercice.debut.slice(0, 4);
    const D = (m, j) => `${y}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
    Object.assign(st.societe, {
      nom: 'Comptoir Démo SARL', forme: 'SARL', activite: 'Commerce général et prestations', adresse: 'Rue du Commerce, BP 1234',
      ville: 'Abidjan', pays: "Côte d'Ivoire", tel: '+225 01 02 03 04 05', email: 'contact@exemple.ci', rccm: 'CI-ABJ-2024-B-00000', ncc: '0000000 A', banque: 'Banque locale – compte n° 000000000000',
    });
    const add = (e) => C.addEcriture(Object.assign({ statut: 'valide' }, e));
    add({ journal: 'OD', date: D(1, 2), libelle: 'Apport en capital', piece: 'STATUTS', lignes: [{ compte: '521', debit: 5000000, credit: 0 }, { compte: '101', debit: 0, credit: 5000000 }] });
    add({ journal: 'BQ', date: D(1, 3), libelle: 'Approvisionnement caisse', piece: 'CHQ001', lignes: [{ compte: '571', debit: 300000, credit: 0 }, { compte: '521', debit: 0, credit: 300000 }] });
    add({ journal: 'OD', date: D(1, 5), libelle: 'Achat ordinateur portable', piece: 'FAC-INFO-12', lignes: [{ compte: '2444', debit: 450000, credit: 0 }, { compte: '521', debit: 0, credit: 450000 }] });
    const c1 = C.saveTiers({ type: 'client', nom: 'Boutique Awa', ville: 'Abidjan', tel: '+225 07 00 00 00 01' });
    const c2 = C.saveTiers({ type: 'client', nom: 'Hôtel du Plateau', ville: 'Abidjan', ncc: '1111111 B' });
    const f1 = C.saveTiers({ type: 'fournisseur', nom: 'Grossiste Import SA', ville: 'Abidjan' });
    const f2 = C.saveTiers({ type: 'fournisseur', nom: 'Électricité Nationale', ville: 'Abidjan' });
    const a1 = C.saveArticle({ type: 'marchandise', designation: 'Riz parfumé – sac 25 kg', unite: 'sac', prixAchat: 14000, prixVente: 18500, tva: true, stockMin: 10 });
    const a2 = C.saveArticle({ type: 'marchandise', designation: 'Huile végétale – bidon 20 L', unite: 'bidon', prixAchat: 21000, prixVente: 26000, tva: true, stockMin: 5 });
    const a3 = C.saveArticle({ type: 'marchandise', designation: 'Sucre en morceaux – carton', unite: 'carton', prixAchat: 9500, prixVente: 12500, tva: true, stockMin: 8 });
    const a4 = C.saveArticle({ type: 'service', designation: 'Livraison', unite: 'forfait', prixVente: 5000, tva: true });
    const T = st.societe.tva;
    const L = (a, qte, pu, remise) => ({ articleId: a.id, designation: a.designation, unite: a.unite, qte, pu: pu ?? a.prixVente, remise: remise || 0, tva: a.tva === false ? 0 : T });
    const ach = C.saveDocument({ type: 'achat', tiersId: f1.id, date: D(1, 10), echeance: D(2, 10), refExterne: 'GI-2041', lignes: [L(a1, 60, 14000), L(a2, 30, 21000), L(a3, 40, 9500)] });
    C.validerDocument(ach.id);
    C.addReglement({ tiersId: f1.id, sens: 'decaissement', montant: C.totaux(ach).ttc, date: D(2, 8), tresorerie: '521', documentId: ach.id, reference: 'VIR-0001' });
    const dv = C.saveDocument({ type: 'devis', tiersId: c2.id, date: D(2, 1), echeance: D(3, 1), objet: 'Approvisionnement mensuel', lignes: [L(a1, 20), L(a2, 10, undefined, 5), L(a4, 1)] });
    const fa1 = C.convertirDevis(dv.id, D(2, 5)); fa1.echeance = D(3, 5);
    C.validerDocument(fa1.id);
    C.addReglement({ tiersId: c2.id, sens: 'encaissement', montant: 300000, date: D(2, 20), tresorerie: '521', documentId: fa1.id, reference: 'CHQ 778812' });
    const fa2 = C.saveDocument({ type: 'facture', tiersId: c1.id, date: D(2, 12), echeance: D(2, 27), lignes: [L(a1, 8), L(a3, 10)] });
    C.validerDocument(fa2.id);
    C.addReglement({ tiersId: c1.id, sens: 'encaissement', montant: C.totaux(fa2).ttc, date: D(2, 26), tresorerie: '552', documentId: fa2.id, reference: 'OM 55127' });
    const fa3 = C.saveDocument({ type: 'facture', tiersId: c1.id, date: D(3, 3), echeance: D(3, 18), lignes: [L(a2, 4), L(a3, 6)] });
    C.validerDocument(fa3.id);
    const el = C.saveDocument({ type: 'achat', tiersId: f2.id, date: D(2, 28), echeance: D(3, 15), refExterne: 'CIE-02', lignes: [{ designation: 'Électricité février', qte: 1, pu: 65000, remise: 0, tva: T, compte: '6052' }] });
    C.validerDocument(el.id);
    C.addOperationTresorerie({ sens: 'depense', date: D(2, 14), libelle: 'Carburant véhicule de livraison', compte: '618', montant: 25000, tva: 0, tresorerie: '571', piece: 'TICKET 14' });
    C.addOperationTresorerie({ sens: 'depense', date: D(2, 28), libelle: 'Salaire vendeur février', compte: '661', montant: 120000, tva: 0, tresorerie: '571', piece: 'BUL-02' });
    C.addOperationTresorerie({ sens: 'depense', date: D(3, 1), libelle: 'Loyer du magasin mars', compte: '622', montant: 150000, tva: 0, tresorerie: '521', piece: 'QUITT-03' });
    C.saveEcritureManuelle({ journal: 'OD', date: D(3, 31), libelle: 'Frais bancaires mars (à vérifier)', piece: 'RELEVÉ-03', lignes: [{ compte: '631', debit: 4500, credit: 0 }, { compte: '521', debit: 0, credit: 4500 }] });
    return st;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.Compta = C;
})(typeof window !== 'undefined' ? window : globalThis);
