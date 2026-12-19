# winmail-webviewer

[English](README.md) · **Italiano** · [Español](README.es.md)

Apri i file **winmail.dat** (TNEF di Outlook), i messaggi **.msg** di Outlook e gli **.eml**
direttamente nel browser: leggi la mail, scarica gli allegati uno per uno o in uno zip, salva il
messaggio come **.eml** standard (si apre con qualsiasi programma di posta) o stampalo in PDF.

**Usala online: https://jeymarino.github.io/winmail-webviewer/**

## Perché

Quando Outlook invia una mail in formato RTF a chi non usa Outlook, mette testo e allegati in un
unico file, `winmail.dat`, che gli altri programmi di posta non sanno aprire. Questa pagina lo apre e
ne estrae il contenuto.

## Riservatezza e sicurezza

- Tutto avviene nel browser: i file non vengono mai inviati da nessuna parte. La pagina è fatta solo
  di file statici, senza codice lato server.
- Il messaggio viene ripulito (DOMPurify) e mostrato in un riquadro isolato, senza script né moduli.
- Le immagini esterne non vengono caricate, così il mittente non sa che hai aperto il messaggio,
  a meno che tu non lo chieda (solo https).

## Funzioni

- winmail.dat, `.msg` ed `.eml`, anche uno dentro l'altro (un `.eml` con un winmail.dat allegato,
  un `.msg` dentro un `.msg`).
- Testo dalla versione HTML, dall'RTF compresso (ricostruendo l'HTML originale quando Outlook ce l'ha
  incapsulato) o dal testo semplice; code page dei messaggi non Unicode.
- Immagini incorporate, inviti alle riunioni (inizio, fine, luogo), intestazioni originali.
- Interfaccia in italiano, inglese e spagnolo; modalità ad alta leggibilità (OpenDyslexic, più spazio).

## Installarla come app

- **Chrome o Edge (Windows, macOS, Linux, ChromeOS):** apri la pagina e scegli *Installa* (l'icona
  nella barra degli indirizzi, o il menu del browser). L'app installata funziona anche senza rete e
  compare in *Apri con* per i file `.dat`, `.msg` ed `.eml`.
- **App per macOS:** scarica `Winmail-WebViewer-<versione>.dmg` dalle
  [release](https://github.com/jeymarino/winmail-webviewer/releases), trascina l'app in Applicazioni
  e usa *Apri con* (o impostala come app predefinita per i winmail.dat). È una piccola app nativa
  (macOS 12 o successivo, Apple Silicon e Intel) che contiene questa stessa pagina: funziona senza
  rete, salva con la finestra *Salva* del Mac e stampa con la finestra di stampa del Mac (compreso
  *Salva come PDF*).
  L'app non è firmata con un Developer ID di Apple, quindi macOS la blocca la prima volta: aprila
  una volta, poi vai in *Impostazioni di Sistema › Privacy e sicurezza* e premi *Apri comunque* (su
  macOS 14 e precedenti basta clic destro sull'app › *Apri*). In alternativa, dal Terminale:
  `xattr -dr com.apple.quarantine "/Applications/Winmail WebViewer.app"`.
  Il codice sorgente è in `macos/`; `bash macos/crea-app.sh` la compila su un Mac
  con Xcode, e il workflow `macos.yml` la compila a ogni release (e la firma e notarizza, se sono
  impostati i segreti descritti nel workflow).

## Compilare

Node.js 22:

```sh
npm ci
npm run build        # pagina pubblica in dist/
```

`dist/` si può pubblicare con qualsiasi server web statico. Il flusso `.github/workflows/pages.yml`
la pubblica su GitHub Pages a ogni push su `main`.

## Licenza

Copyright (C) 2026 Joram Marino.

Questo programma è software libero: puoi redistribuirlo e/o modificarlo secondo i termini della GNU
Affero General Public License pubblicata dalla Free Software Foundation, versione 3 della licenza o
(a tua scelta) qualsiasi versione successiva. È distribuito nella speranza che sia utile, ma SENZA
ALCUNA GARANZIA; senza neppure la garanzia implicita di COMMERCIABILITÀ o di IDONEITÀ A UN
PARTICOLARE SCOPO. Vedi la [GNU Affero General Public License](LICENSE).

Ogni compilazione contiene `sorgenti.zip`, il codice sorgente completo con i pacchetti di terzi
inclusi, accanto alla pagina.

Componenti di terzi: msgreader e decompressrtf di kenjiuno (Apache-2.0, BSD-2-Clause), postal-mime
(MIT-0), DOMPurify (MPL-2.0 o Apache-2.0), fflate (MIT) e le loro dipendenze; caratteri Atkinson
Hyperlegible (Braille Institute of America) e OpenDyslexic (Abbie Gonzalez), SIL OFL 1.1. I testi
delle licenze sono in `LICENZE.txt` di ogni compilazione.

Bug e suggerimenti: [segnalazioni](https://github.com/jeymarino/winmail-webviewer/issues) o contact@joram.it.
