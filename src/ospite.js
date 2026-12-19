// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Integrazione con l'ambiente che ospita la pagina:
//  - app per macOS (WKWebView): riceve i file aperti dal Finder e chiede all'app di salvare e stampare,
//    perché dentro un WebView lo scaricamento e la stampa del browser non sono disponibili;
//  - PWA installata da Chrome o Edge: riceve i file aperti con «Apri con» (File Handling API)
//    e lavora anche senza rete grazie al service worker.

const ponte = window.webkit?.messageHandlers?.winmail || null;

/** true dentro l'app per macOS. */
export const nativo = Boolean(ponte);

/** Avvisa l'app di un evento (file aperto, titolo da mostrare…); fuori dall'app non fa nulla. */
export function avvisa(azione, dati = {}) {
  if (ponte) ponte.postMessage({ azione, ...dati });
}

function base64(dati) {
  let s = "";
  for (let i = 0; i < dati.length; i += 0x8000) s += String.fromCharCode.apply(null, dati.subarray(i, i + 0x8000));
  return btoa(s);
}

/** Salvataggio con la finestra «Salva» del Mac. */
export function salvaNativo(dati, nome, tipo) {
  const byte = dati instanceof Uint8Array ? dati : new Uint8Array(dati);
  ponte.postMessage({ azione: "salva", nome, tipo, base64: base64(byte) });
}

/** Stampa con la finestra di stampa del Mac (anche «Salva come PDF»). */
export function stampaNativa(html, titolo) {
  ponte.postMessage({ azione: "stampa", html, titolo });
}

export function avviaOspite(apriFile) {
  // ciò che serve solo a chi usa la pagina nel browser (il pulsante per scaricare l'app per macOS)
  // non compare dentro l'app né nella PWA installata
  const installata = window.matchMedia?.("(display-mode: standalone)").matches;
  if (nativo || installata) for (const el of document.querySelectorAll("[data-solo-browser]")) el.hidden = true;
  // app per macOS: il codice nativo chiama winmailApri con un indirizzo winmail://app/__file/… da leggere
  window.winmailApri = async (indirizzo, nome) => {
    const risposta = await fetch(indirizzo);
    const blob = await risposta.blob();
    await apriFile(new File([blob], nome));
  };
  // PWA: file aperti dal sistema con «Apri con»
  if ("launchQueue" in window) {
    window.launchQueue.setConsumer(async (parametri) => {
      const maniglia = parametri.files?.[0];
      if (maniglia) await apriFile(await maniglia.getFile());
    });
  }
  // service worker: solo sul web (https o localhost), non dentro l'app
  if (!nativo && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    // chiede subito se c'è una versione nuova del service worker (il browser lo farebbe più tardi)
    navigator.serviceWorker.register("sw.js").then((r) => r.update()).catch(() => { /* senza service worker funziona lo stesso, ma non senza rete */ });
    // quando subentra il service worker di una versione nuova, la pagina si ricarica una volta,
    // purché non ci sia un messaggio aperto
    const controllata = Boolean(navigator.serviceWorker.controller);
    let ricaricata = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      const risultato = document.querySelector("#risultato");
      if (!controllata || ricaricata || (risultato && !risultato.hidden)) return;
      ricaricata = true;
      location.reload();
    });
  }
  avvisa("pronta");
}
