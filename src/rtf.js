// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// RTF → HTML.
//
// Due casi:
// - RTF che incapsula HTML (\fromhtml1, [MS-OXRTFEX]): si ricostruisce l'HTML originale
//   dai gruppi \*\htmltag e dal testo fuori dalle zone \htmlrtf;
// - RTF «vero» (o \fromtext): si ricava un HTML semplice con paragrafi, grassetto, corsivo,
//   sottolineato e collegamenti.

import { decoder } from "./codifiche.js";

// destinazioni che non producono testo visibile
const SALTA = new Set([
  "fonttbl", "colortbl", "stylesheet", "info", "pict", "object", "header", "footer", "headerl",
  "headerr", "headerf", "footerl", "footerr", "footerf", "listtable", "listoverridetable",
  "rsidtbl", "generator", "xmlnstbl", "themedata", "colorschememapping", "datastore",
  "latentstyles", "pgdsctbl", "mmathPr", "filetbl", "revtbl", "nonshppict", "shppict",
  "background", "fldinst", "bkmkstart", "bkmkend", "sp", "shpinst", "userprops", "docvar",
  "wgrffmtfilter", "fchars", "lchars", "pnseclvl", "xe", "tc", "template", "mhtmltag",
  "htmlbase", "listtext", "pntext", "pntxta", "pntxtb", "ftnsep", "ftnsepc", "aftnsep",
]);

// caratteri speciali con nome
const PAROLE = {
  emdash: "\u2014", endash: "\u2013", bullet: "\u2022", lquote: "\u2018", rquote: "\u2019",
  ldblquote: "\u201C", rdblquote: "\u201D", enspace: "\u2002", emspace: "\u2003",
  qmspace: "\u2005", zwj: "\u200D", zwnj: "\u200C", ltrmark: "\u200E", rtlmark: "\u200F",
};

// charset di \fcharset → code page
const CHARSET_CP = {
  128: 932, 129: 949, 130: 1361, 134: 936, 136: 950, 161: 1253, 162: 1254, 163: 1258,
  177: 1255, 178: 1256, 186: 1257, 204: 1251, 222: 874, 238: 1250,
};

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * @param {Uint8Array} byte RTF già decompresso
 * @returns {{html: string, testo: string, daHtml: boolean}}
 */
export function rtfInHtml(byte) {
  const s = new TextDecoder("latin1").decode(byte);  // un carattere per byte
  const testa = s.slice(0, 1024);
  const daHtml = /\\fromhtml1?\b/.test(testa);
  const cpDoc = Number((testa.match(/\\ansicpg(\d+)/) || [])[1]) || 1252;

  const font = new Map();      // \fN → code page
  let fontInTabella = null;

  // stato del gruppo corrente
  let st = { salta: false, uc: 1, b: false, i: false, u: false, cp: cpDoc, htmltag: false,
             htmlrtf: false, fldinst: false, fldrslt: false, fonttbl: false };
  const pila = [];

  // uscita
  const html = [];           // per \fromhtml: testo HTML; altrimenti frammenti già in HTML
  let testo = "";            // solo testo, per l'anteprima e per il .eml
  let paragrafo = [];        // frammenti del paragrafo in corso (RTF vero)
  let byteInAttesa = [];     // byte \'hh da decodificare insieme
  let saltaCaratteri = 0;    // caratteri da saltare dopo \uN
  let asteriscoInAttesa = false;  // appena letto \* (destinazione facoltativa)
  let istruzioneCampo = "";  // testo di \fldinst (per i collegamenti)
  const pilaCampi = [];      // {url, inizio}

  const attivo = () => !st.salta && (daHtml ? (st.htmltag || !st.htmlrtf) : true);

  function emettiTesto(t) {
    if (!t) return;
    if (st.fldinst) { istruzioneCampo += t; return; }
    if (!attivo()) return;
    testo += t;
    if (daHtml) { html.push(t); return; }
    let h = esc(t).replace(/\t/g, "&emsp;");
    if (st.u) h = `<u>${h}</u>`;
    if (st.i) h = `<i>${h}</i>`;
    if (st.b) h = `<b>${h}</b>`;
    paragrafo.push(h);
  }
  function scaricaByte() {
    if (!byteInAttesa.length) return;
    const t = decoder(st.cp).decode(new Uint8Array(byteInAttesa));
    byteInAttesa = [];
    emettiTesto(t);
  }
  function fineParagrafo(tipo) {
    scaricaByte();
    if (st.fldinst || !attivo()) return;
    testo += "\n";
    if (daHtml) { html.push(tipo === "line" ? "\n" : "\r\n"); return; }
    if (tipo === "line") { paragrafo.push("<br>"); return; }
    html.push(`<p>${paragrafo.join("") || "<br>"}</p>`);
    paragrafo = [];
  }

  let p = 0;
  const n = s.length;
  while (p < n) {
    const c = s[p];
    if (c === "{") {
      scaricaByte();
      pila.push(st);
      st = { ...st };
      p++;
      continue;
    }
    if (c === "}") {
      scaricaByte();
      const chiuso = st;
      st = pila.pop() || st;
      if (chiuso.fonttbl && fontInTabella) fontInTabella = null;
      if (chiuso.fldinst && !st.fldinst) {
        const m = istruzioneCampo.match(/HYPERLINK\s+(?:\\l\s+)?"([^"]+)"/i);
        pilaCampi.push({ url: m ? m[1] : null, inizio: -1 });
        istruzioneCampo = "";
      }
      if (chiuso.fldrslt && !st.fldrslt && pilaCampi.length) {
        const campo = pilaCampi.pop();
        if (campo.url && campo.inizio >= 0 && !daHtml && /^(https?:|mailto:)/i.test(campo.url)) {
          const pezzo = paragrafo.splice(campo.inizio).join("");
          paragrafo.push(`<a href="${esc(campo.url)}">${pezzo}</a>`);
        }
      }
      p++;
      continue;
    }
    if (c === "\\") {
      const d = s[p + 1];
      if (d === undefined) break;
      if (d === "'") {                       // \'hh
        const v = parseInt(s.substr(p + 2, 2), 16);
        p += 4;
        if (saltaCaratteri > 0) { saltaCaratteri--; continue; }
        if (!Number.isNaN(v)) byteInAttesa.push(v);
        continue;
      }
      if (/[a-zA-Z]/.test(d)) {              // parola di controllo
        let q = p + 1;
        while (q < n && /[a-zA-Z]/.test(s[q])) q++;
        const parola = s.slice(p + 1, q);
        let param = null;
        const mm = /^-?\d+/.exec(s.slice(q, q + 12));
        if (mm) { param = Number(mm[0]); q += mm[0].length; }
        if (s[q] === " ") q++;
        p = q;
        if (parola !== "u") scaricaByte();
        if (parola === "bin" && param > 0) { p += param; continue; }
        // destinazione «\*\parola»: si salta il gruppo se la parola non è gestita
        const asterisco = asteriscoInAttesa;
        asteriscoInAttesa = false;
        switch (parola) {
          case "htmltag": st.htmltag = true; st.salta = false; continue;
          case "htmlrtf": st.htmlrtf = param !== 0; continue;
          case "fonttbl": st.fonttbl = true; st.salta = true; continue;
          case "f":
            if (st.fonttbl) { fontInTabella = param; font.set(param, cpDoc); }
            else if (font.has(param)) st.cp = font.get(param);
            continue;
          case "fcharset":
            if (st.fonttbl && fontInTabella !== null && CHARSET_CP[param]) font.set(fontInTabella, CHARSET_CP[param]);
            continue;
          case "cpg": if (st.fonttbl && fontInTabella !== null) font.set(fontInTabella, param); continue;
          case "fldinst": st.fldinst = true; st.salta = false; continue;
          case "fldrslt": st.fldrslt = true; if (pilaCampi.length) pilaCampi[pilaCampi.length - 1].inizio = paragrafo.length; continue;
          case "uc": st.uc = param ?? 1; continue;
          case "u": {
            scaricaByte();
            let v = param ?? 0;
            if (v < 0) v += 65536;
            emettiTesto(String.fromCharCode(v));
            saltaCaratteri = st.uc;
            continue;
          }
          case "par": fineParagrafo("par"); continue;
          case "line": fineParagrafo("line"); continue;
          case "tab": emettiTesto("\t"); continue;
          case "cell": emettiTesto("\t"); continue;
          case "row": fineParagrafo("par"); continue;
          case "plain": st.b = st.i = st.u = false; continue;
          case "b": st.b = param !== 0; continue;
          case "i": st.i = param !== 0; continue;
          case "ul": st.u = param !== 0; continue;
          case "ulnone": st.u = false; continue;
          default:
            if (PAROLE[parola]) { emettiTesto(PAROLE[parola]); continue; }
            if (SALTA.has(parola) || asterisco) st.salta = true;
            continue;
        }
      }
      // simboli di controllo
      p += 2;
      switch (d) {
        case "\\": case "{": case "}": scaricaByte(); emettiTesto(d); break;
        case "~": scaricaByte(); emettiTesto("\u00A0"); break;
        case "_": scaricaByte(); emettiTesto("\u2011"); break;
        case "\n": case "\r": fineParagrafo("par"); break;
        case "*": asteriscoInAttesa = true; break;
        default: break;                       // \- \| \: e altri
      }
      continue;
    }
    if (c === "\r" || c === "\n") { p++; continue; }
    // testo semplice (fino al prossimo carattere speciale)
    let q = p;
    while (q < n && s[q] !== "\\" && s[q] !== "{" && s[q] !== "}" && s[q] !== "\r" && s[q] !== "\n") q++;
    let pezzo = s.slice(p, q);
    p = q;
    if (saltaCaratteri > 0) {
      const k = Math.min(saltaCaratteri, pezzo.length);
      pezzo = pezzo.slice(k);
      saltaCaratteri -= k;
    }
    for (const ch of pezzo) byteInAttesa.push(ch.charCodeAt(0));
  }
  scaricaByte();
  if (!daHtml && paragrafo.length) html.push(`<p>${paragrafo.join("")}</p>`);

  if (daHtml) return { html: html.join(""), testo: "", daHtml: true };
  return {
    html: `<div style="font-family: Calibri, Arial, sans-serif; font-size: 11pt">${html.join("\n")}</div>`,
    testo: testo.replace(/\n{3,}/g, "\n\n").trim(),
    daHtml: false,
  };
}
