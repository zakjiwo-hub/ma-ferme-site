# Gestion SYSCOHADA – application mobile (Expo)

Version mobile de la gestion commerciale et comptabilité SYSCOHADA du dossier `../gestion`.
L'application web est embarquée telle quelle dans l'appli (aucune connexion internet requise) ;
l'impression, les exports CSV et les sauvegardes passent par les fonctions du téléphone.

## Ouvrir dans Expo Go

Prérequis : Node.js 20 ou plus sur l'ordinateur, et l'application **Expo Go** à jour sur le téléphone.

```bash
git clone https://github.com/zakjiwo-hub/ma-ferme-site.git
cd ma-ferme-site/gestion-expo
npm install
npm start            # ou : npx expo start --tunnel  (si le téléphone n'est pas sur le même Wi-Fi)
```

Scannez ensuite le QR code affiché : avec l'appareil photo sur iPhone, depuis Expo Go sur Android.

`npm start` régénère d'abord `assets/web-bundle.js` à partir de `../gestion` (script `scripts/bundle-web.js`).
Après une modification de l'application web, relancez `npm start` ou `npm run bundle-web`.

## Données

- Les données sont stockées sur le téléphone : dans la WebView, et dans une copie de secours
  (`gestion-syscohada.json`) qui sert à les retrouver si le stockage de la WebView est vidé.
- Paramètres → Sauvegarde : « Télécharger une sauvegarde » ouvre le menu de partage du téléphone
  (e-mail, WhatsApp, Drive…) ; « Restaurer une sauvegarde » ouvre le sélecteur de fichiers.
- Désinstaller Expo Go, ou en effacer les données, supprime les données de l'appli : faites des sauvegardes.
