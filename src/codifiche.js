// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Code page di Windows → etichette di TextDecoder (WHATWG Encoding).

const NOMI = {
  437: "ibm866", 708: "iso-8859-6", 720: "ibm866", 866: "ibm866", 874: "windows-874",
  932: "shift_jis", 936: "gbk", 949: "euc-kr", 950: "big5",
  1200: "utf-16le", 1201: "utf-16be", 10000: "macintosh", 20127: "utf-8", 20866: "koi8-r",
  21866: "koi8-u", 50220: "iso-2022-jp", 50221: "iso-2022-jp", 50222: "iso-2022-jp",
  51932: "euc-jp", 51949: "euc-kr", 52936: "gbk", 54936: "gb18030", 65001: "utf-8",
};

const cache = new Map();

export function etichetta(cp) {
  cp = Number(cp) || 0;
  if (NOMI[cp]) return NOMI[cp];
  if (cp >= 1250 && cp <= 1258) return "windows-" + cp;
  if (cp >= 28591 && cp <= 28606) return "iso-8859-" + (cp - 28590);
  return null;
}

export function decoder(cp) {
  const nome = etichetta(cp) || "windows-1252";
  if (!cache.has(nome)) {
    let d;
    try { d = new TextDecoder(nome); } catch { d = new TextDecoder("windows-1252"); }
    cache.set(nome, d);
  }
  return cache.get(nome);
}

/** Testo a 8 bit nella code page indicata, senza i NUL finali. */
export function decodifica(byte, cp) {
  return decoder(cp).decode(byte).replace(/\0+$/, "");
}

/** Testo UTF-16LE (PT_UNICODE), senza i NUL finali. */
export function decodificaUnicode(byte) {
  return new TextDecoder("utf-16le").decode(byte).replace(/\0+$/, "");
}

/** Charset dichiarato in una pagina HTML (meta charset o http-equiv), letto dai primi 4 KB. */
export function charsetHtml(byte) {
  const testa = new TextDecoder("windows-1252").decode(byte.subarray(0, 4096));
  const m = testa.match(/<meta[^>]+charset\s*=\s*["']?\s*([A-Za-z0-9_:.\-]+)/i);
  return m ? m[1].toLowerCase() : null;
}

/** HTML in byte: prima il charset dichiarato nella pagina, poi la code page del messaggio. */
export function decodificaHtml(byte, cp) {
  const dichiarato = charsetHtml(byte);
  if (dichiarato) {
    try { return new TextDecoder(dichiarato).decode(byte).replace(/\0+$/, ""); } catch { /* sconosciuto */ }
  }
  return decodifica(byte, cp || 65001);
}
