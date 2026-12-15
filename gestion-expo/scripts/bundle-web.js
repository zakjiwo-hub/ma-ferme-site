/* Regroupe l'application web ../gestion (HTML, CSS, JS) en une seule page
 * embarquée dans l'appli mobile : assets/web-bundle.js. Lancé avant `npm start`. */
const fs = require('fs');
const path = require('path');

const src = path.join(__dirname, '..', '..', 'gestion');
const lire = (f) => fs.readFileSync(path.join(src, f), 'utf8');
const js = (f) => lire(f).replace(/<\/script/gi, '<\\/script');

let html = lire('index.html');
const css = lire('style.css');
html = html.replace('<link rel="stylesheet" href="style.css">', () => `<style id="css">${css}</style>`);
html = html.replace('<script src="compta.js"></script>', () => `<script>${js('compta.js')}</script>`);
html = html.replace('<script src="app.js"></script>', () => `<script>${js('app.js')}</script>`);
if (/src="(compta|app)\.js"|href="style\.css"/.test(html)) throw new Error('Remplacement incomplet de index.html');

const out = path.join(__dirname, '..', 'assets', 'web-bundle.js');
fs.writeFileSync(out, `// Fichier généré par scripts/bundle-web.js : ne pas modifier.\nexport const PAGE = ${JSON.stringify(html)};\nexport const CSS = ${JSON.stringify(css)};\n`);
console.log(`web-bundle.js : ${(fs.statSync(out).size / 1024).toFixed(0)} Ko`);
