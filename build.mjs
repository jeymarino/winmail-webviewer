// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Compilazione:
//   node build.mjs           → dist/ (la pagina pubblica, per GitHub Pages o qualsiasi server statico)
//   node build.mjs <nome>    → altre varianti della pagina, descritte da pagine/<nome>.json e
//                              pagine/<nome>.html (cornice con __APP__ e __LINGUE__)
// In ogni compilazione c'è sorgenti.zip, il codice sorgente completo che la AGPL chiede di offrire.
import { build } from "esbuild";
import { zipSync } from "fflate";
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";

const nome = process.argv[2] || "pubblica";
if (!/^[a-z0-9-]+$/.test(nome)) { console.error(`nome di variante non valido: ${nome}`); process.exit(1); }
let V;
if (nome === "pubblica") {
  V = { dest: "dist", segnala: null, caratteri: true, pwa: true, file: ["pubblica.css", "favicon.svg", "leggibilita.js"] };
} else {
  try { V = JSON.parse(readFileSync(`pagine/${nome}.json`, "utf8")); } catch {
    console.error(`variante sconosciuta: ${nome} (manca pagine/${nome}.json)`); process.exit(1);
  }
}
V.pagina = `pagine/${nome}.html`;

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const versione = pkg.version;
const repo = pkg.repository.url.replace(/\.git$/, "");
const pagina = pkg.homepage;

rmSync(V.dest, { recursive: true, force: true });
mkdirSync(V.dest, { recursive: true });
const risultato = await build({
  entryPoints: ["src/main.js"], bundle: true, format: "esm", minify: true, target: ["es2020"],
  outfile: `${V.dest}/app.js`, legalComments: "eof", charset: "utf8", metafile: true,
  define: { __REPO__: JSON.stringify(repo) },
});

// pagina: cornice della variante + contenuto comune + selettore delle lingue
const lingue = `<nav class="lingue" data-i18n-aria="lingua" aria-label="Lingua">`
  + [["it", "IT", "Italiano"], ["en", "EN", "English"], ["es", "ES", "Español"]]
    .map(([l, s, n]) => `<a href="?lang=${l}" data-lingua="${l}" lang="${l}" hreflang="${l}" title="${n}">${s}</a>`).join("")
  + `</nav>`;
// «segnala»: frase per le segnalazioni sotto il visualizzatore; nella pagina pubblica non c'è,
// perché il piè di pagina rimanda già alle segnalazioni su GitHub e via email
let app = V.segnala
  ? readFileSync("src/app.html", "utf8").replace("__SEGNALA__", V.segnala)
  : readFileSync("src/app.html", "utf8").replace(/^.*__SEGNALA__.*\n/m, "");
// pulsante per scaricare l'app per macOS: solo nella pagina pubblica
app = V.pwa
  ? app.replace(/<!--\/?app-macos-->\n/g, "").replaceAll("__REPO__", repo)
  : app.replace(/<!--app-macos-->[\s\S]*?<!--\/app-macos-->\n/, "");
const html = readFileSync(V.pagina, "utf8")
  .replace("__APP__", app).replace("__LINGUE__", lingue)
  .replaceAll("__VERSIONE__", versione).replaceAll("__PAGINA__", pagina);
writeFileSync(`${V.dest}/index.html`, html);
writeFileSync(`${V.dest}/app.css`, readFileSync("app.css", "utf8") + (V.css ? "\n" + readFileSync(V.css, "utf8") : ""));
for (const f of V.file) copyFileSync(f, `${V.dest}/${f}`);

// caratteri (solo nella pagina pubblica: nel portale li fornisce MUSA)
const CARATTERI = {
  "@fontsource/atkinson-hyperlegible": ["atkinson-hyperlegible-latin-400-normal.woff2", "atkinson-hyperlegible-latin-700-normal.woff2",
    "atkinson-hyperlegible-latin-400-italic.woff2"],
  "@fontsource/opendyslexic": ["opendyslexic-latin-400-normal.woff2", "opendyslexic-latin-700-normal.woff2"],
};
if (V.caratteri) {
  mkdirSync(`${V.dest}/fonts`, { recursive: true });
  for (const [p, files] of Object.entries(CARATTERI)) {
    for (const f of files) copyFileSync(`node_modules/${p}/files/${f}`, `${V.dest}/fonts/${f}`);
    copyFileSync(`node_modules/${p}/LICENSE`, `${V.dest}/fonts/OFL-${p.split("/")[1]}.txt`);
  }
}

// pacchetti di terzi inclusi in app.js: tutti quelli che esbuild ha usato
const pacchetti = [...new Set(Object.keys(risultato.metafile.inputs)
  .map((f) => (f.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//) || [])[1]).filter(Boolean))].sort();

// licenze
const testoLicenza = (dir) => {
  const n = readdirSync(dir).find((x) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(x));
  if (!n) throw new Error(`${dir}: file di licenza non trovato`);
  return readFileSync(`${dir}/${n}`, "utf8").trim();
};
const terzi = [...pacchetti, ...(V.caratteri ? Object.keys(CARATTERI) : [])];
const voci = [`=== winmail-webviewer ${versione} ===
Copyright (C) 2026 Joram Marino — GNU Affero General Public License, version 3 or later.
Source code: ${repo} — and sorgenti.zip, next to this page.

${readFileSync("LICENSE", "utf8").trim()}
`];
for (const p of terzi) {
  const pj = JSON.parse(readFileSync(`node_modules/${p}/package.json`, "utf8"));
  voci.push(`=== ${p} ${pj.version} (${pj.license}) ===\n\n${testoLicenza(`node_modules/${p}`)}\n`);
}
writeFileSync(`${V.dest}/LICENZE.txt`, voci.join("\n\n"));

// sorgenti.zip: i file del progetto più i pacchetti di terzi inclusi, nelle versioni installate
// (quelle del package-lock.json). Date e ordine fissi: la stessa versione dà lo stesso archivio.
const data = new Date("2026-01-01T00:00:00Z");
const file = {};
const aggiungi = (percorso, nelloZip, filtro = () => true) => {
  const st = statSync(percorso);
  if (st.isDirectory()) {
    for (const n of readdirSync(percorso).sort()) aggiungi(join(percorso, n), `${nelloZip}/${n}`, filtro);
  } else if (st.isFile() && filtro(percorso)) {
    file[nelloZip] = [readFileSync(percorso), { mtime: data }];
  }
};
const radice = `winmail-webviewer-${versione}`;
for (const f of ["LICENSE", "README.md", "README.it.md", "README.es.md", "package.json", "package-lock.json", "build.mjs",
  ".gitignore", ".github", "app.css", "pubblica.css", "favicon.svg", "leggibilita.js", "src", "icone"]) {
  aggiungi(f, `${radice}/${f}`);
}
// app per macOS: i sorgenti, non i prodotti della compilazione
aggiungi("macos", `${radice}/macos`, (f) => !/\/(\.build|build)\//.test(f));
// cornici delle pagine: quella pubblica e quella della variante compilata
aggiungi("pagine", `${radice}/pagine`, (f) => /\/pubblica\.html$/.test(f) || f.includes(`/${nome}.`));
for (const p of pacchetti) aggiungi(`node_modules/${p}`, `${radice}/dipendenze/${p}`);
for (const [p, files] of Object.entries(CARATTERI)) {
  aggiungi(`node_modules/${p}`, `${radice}/dipendenze/${p}`, (f) => /\/(LICENSE|package\.json|README\.md)$/.test(f) || files.some((x) => f.endsWith("/" + x)));
}
writeFileSync(`${V.dest}/sorgenti.zip`, zipSync(file, { level: 9, mtime: data }));

// PWA (solo pagina pubblica): manifest con i «file handlers», icone e service worker per l'uso senza rete
if (V.pwa) {
  mkdirSync(`${V.dest}/icone`, { recursive: true });
  for (const f of readdirSync("icone").sort()) copyFileSync(`icone/${f}`, `${V.dest}/icone/${f}`);
  const manifest = {
    name: "winmail-webviewer",
    short_name: "winmail",
    description: "View and manage winmail.dat (Outlook TNEF), .msg and .eml files",
    id: "./", start_url: "./", scope: "./", display: "standalone",
    background_color: "#f5f7fb", theme_color: "#00264d",
    icons: [
      { src: "icone/icona-192.png", sizes: "192x192", type: "image/png" },
      { src: "icone/icona-512.png", sizes: "512x512", type: "image/png" },
      { src: "icone/icona-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "favicon.svg", sizes: "any", type: "image/svg+xml" },
    ],
    file_handlers: [{
      action: "./",
      accept: {
        "application/vnd.ms-tnef": [".dat"],
        "application/vnd.ms-outlook": [".msg"],
        "message/rfc822": [".eml"],
      },
    }],
    launch_handler: { client_mode: "focus-existing" },
  };
  writeFileSync(`${V.dest}/manifest.webmanifest`, JSON.stringify(manifest, null, 2) + "\n");
  // il service worker conserva la pagina e tutto ciò che serve per aprirla senza rete;
  // a ogni versione cambia nome della cache, così il browser scarica i file nuovi
  const daConservare = [];
  const elenca = (dir, pre = "") => {
    for (const n of readdirSync(dir).sort()) {
      const pieno = join(dir, n);
      if (statSync(pieno).isDirectory()) elenca(pieno, pre + n + "/");
      else if (!["sorgenti.zip", "LICENZE.txt", "VERSIONE", "sw.js"].includes(pre + n)) daConservare.push(pre + n);
    }
  };
  elenca(V.dest);
  // nome della cache: versione e impronta dei file, così cambia a ogni pubblicazione che cambia
  // qualcosa (anche a parità di versione) e il browser installa il service worker nuovo
  const impronta = createHash("sha256");
  for (const f of ["index.html", ...daConservare]) impronta.update(f).update(readFileSync(join(V.dest, f)));
  const cache = `winmail-webviewer-${versione}-${impronta.digest("hex").slice(0, 12)}`;
  writeFileSync(`${V.dest}/sw.js`, `// winmail-webviewer ${versione} — service worker (generato da build.mjs)
// SPDX-License-Identifier: AGPL-3.0-or-later
// Prima la rete, sempre: con la rete si ha l'ultima versione pubblicata, e ogni risposta
// aggiorna la copia conservata; senza rete si usa la copia conservata.
const CACHE = "${cache}";
const FILE = ${JSON.stringify(["./", ...daConservare])};
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((k) => Promise.all(k.filter((n) => n.startsWith("winmail-webviewer-") && n !== CACHE).map((n) => caches.delete(n))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  // una sola copia per file: senza ?v=… nell'indirizzo, la pagina sotto «./»
  const u = new URL(r.url);
  u.search = "";
  const chiave = r.mode === "navigate" ? "./" : u.href;
  e.respondWith(fetch(r).then((risposta) => {
    if (risposta.ok) {
      const copia = risposta.clone();
      e.waitUntil(caches.open(CACHE).then((c) => c.put(chiave, copia)));
    }
    return risposta;
  }).catch(() => caches.match(chiave, { cacheName: CACHE })));
});
`);
}

writeFileSync(`${V.dest}/VERSIONE`, versione + "\n");
console.log("pacchetti inclusi: " + pacchetti.join(", "));
console.log(`winmail-webviewer ${versione} (${nome}) compilata in ${V.dest}`);
