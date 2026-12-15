import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Alert, BackHandler, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { PAGE, CSS } from './assets/web-bundle';

/* L'application de gestion (dossier ../gestion) est embarquée telle quelle dans une WebView.
 * Les données vivent dans le localStorage de la WebView ; une copie est gardée dans un fichier
 * du téléphone pour les retrouver si le stockage de la WebView est vidé. */

const fichierEtat = () => new File(Paths.document, 'gestion-syscohada.json');

function lireEtatSauve() {
  try {
    const f = fichierEtat();
    return f.exists ? f.textSync() : null;
  } catch {
    return null;
  }
}

function ecrire(file, texte) {
  if (!file.exists) file.create();
  file.writeSync(texte);
}

const pageImprimable = (corps) => `<!doctype html><html lang="fr" data-theme="light"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1"><style>${CSS}
body { background:#fff; } .impression { padding: 0; } .piece { border:none; padding:0; }
.actions, .filtres, .onglets, button, .btn { display:none !important; }
.deux { grid-template-columns: 1fr; } .tableau { overflow: visible; } th { position: static; }</style></head>
<body>${corps}</body></html>`;

function Application() {
  const web = useRef(null);
  const peutReculer = useRef(false);
  const dialogueOuvert = useRef(false);

  // Avant le chargement : passe la copie de sauvegarde à la page (utilisée si le localStorage est vide).
  const injection = useMemo(() => {
    const etat = lireEtatSauve();
    return `window.__ETAT_NATIF__ = ${etat ? JSON.stringify(etat) : 'null'}; true;`;
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (dialogueOuvert.current && web.current) {
        web.current.injectJavaScript('window.__fermerDialogue && window.__fermerDialogue(); true;');
        return true;
      }
      if (peutReculer.current && web.current) {
        web.current.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, []);

  const toast = (msg, erreur) =>
    web.current?.injectJavaScript(`window.__toast && window.__toast(${JSON.stringify(msg)}, ${erreur ? 'true' : 'false'}); true;`);

  const onMessage = useCallback(async (event) => {
    let m;
    try {
      m = JSON.parse(event.nativeEvent.data);
    } catch {
      return;
    }
    try {
      switch (m.type) {
        case 'dialog':
          dialogueOuvert.current = !!m.open;
          break;
        case 'save':
          ecrire(fichierEtat(), m.data);
          break;
        case 'download': {
          const f = new File(Paths.cache, m.name.replace(/[^\w.\-]+/g, '_'));
          if (f.exists) f.delete();
          ecrire(f, m.content);
          if (await Sharing.isAvailableAsync()) {
            await Sharing.shareAsync(f.uri, { mimeType: m.mime, dialogTitle: m.name });
          } else {
            Alert.alert('Partage indisponible', "Ce téléphone ne permet pas de partager le fichier.");
          }
          break;
        }
        case 'print':
          await Print.printAsync({ html: pageImprimable(m.html) });
          break;
        case 'import': {
          const r = await File.pickFileAsync({ mimeTypes: ['application/json', 'text/plain', '*/*'] });
          if (r.canceled || !r.result) return;
          const texte = await r.result.text();
          web.current?.injectJavaScript(`window.__restaurer(${JSON.stringify(texte)}); true;`);
          break;
        }
      }
    } catch (e) {
      // Fermer l'impression ou le partage sans aller au bout n'est pas une erreur à signaler.
      if (!/cancel|annul/i.test(String(e?.message))) toast(`Erreur : ${e?.message || e}`, true);
    }
  }, []);

  return (
    <SafeAreaView style={styles.fond} edges={['top', 'bottom']}>
      <StatusBar style="auto" />
      <WebView
        ref={web}
        style={styles.fond}
        originWhitelist={['*']}
        source={{ html: PAGE, baseUrl: 'https://gestion-syscohada.local/' }}
        injectedJavaScriptBeforeContentLoaded={injection}
        onMessage={onMessage}
        onNavigationStateChange={(n) => { peutReculer.current = n.canGoBack; }}
        domStorageEnabled
        javaScriptEnabled
        setSupportMultipleWindows={false}
        textZoom={100}
        allowsBackForwardNavigationGestures
      />
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Application />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fond: { flex: 1, backgroundColor: '#f6f7f4' },
});
