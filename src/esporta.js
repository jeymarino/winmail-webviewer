// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Uscite: messaggio .eml (MIME standard) e archivio zip degli allegati.

import { zipSync } from "fflate";

const utf8 = new TextEncoder();

function base64(byte) {
  let s = "";
  const passo = 0x8000;
  for (let i = 0; i < byte.length; i += passo) s += String.fromCharCode.apply(null, byte.subarray(i, i + passo));
  return btoa(s);
}
const aCapo = (b64) => b64.replace(/.{1,76}/g, "$&\r\n");
const ascii = (s) => /^[\x20-\x7e]*$/.test(s);

// parola codificata RFC 2047 (UTF-8, base64), spezzata per rispettare la lunghezza delle righe
function codificaIntestazione(s) {
  if (ascii(s)) return s;
  const pezzi = [];
  let corrente = "";
  for (const ch of s) {
    if (utf8.encode(corrente + ch).length > 42) { pezzi.push(corrente); corrente = ""; }
    corrente += ch;
  }
  if (corrente) pezzi.push(corrente);
  return pezzi.map((p) => `=?UTF-8?B?${base64(utf8.encode(p))}?=`).join("\r\n ");
}

function indirizzo(x) {
  if (!x) return null;
  const nome = (x.nome || "").replace(/[\r\n"]/g, " ").trim();
  if (x.indirizzo) {
    if (!nome || nome === x.indirizzo) return `<${x.indirizzo}>`;
    return `${ascii(nome) ? `"${nome}"` : codificaIntestazione(nome)} <${x.indirizzo}>`;
  }
  // solo il nome (winmail.dat spesso non ha gli indirizzi dei destinatari): gruppo vuoto
  return nome ? `${ascii(nome) ? `"${nome}"` : codificaIntestazione(nome)} :;` : null;
}

function dataRfc(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  return d.toUTCString().replace(/GMT$/, "+0000");
}

function nomeFileParametro(nome) {
  // RFC 2231 per i nomi non ASCII, più la forma codificata 2047 per i client vecchi
  if (ascii(nome)) return { tipo: `name="${nome.replace(/"/g, "")}"`, disp: `filename="${nome.replace(/"/g, "")}"` };
  const enc = encodeURIComponent(nome).replace(/['()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());
  return { tipo: `name="${codificaIntestazione(nome)}"`, disp: `filename*=UTF-8''${enc}` };
}

const confine = () => "=_winmail_" + crypto.getRandomValues(new Uint32Array(3)).join("_");

function parteTesto(tipo, testo) {
  return `Content-Type: ${tipo}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${aCapo(base64(utf8.encode(testo)))}`;
}

function parteFile(a, inline) {
  const n = nomeFileParametro(a.nome);
  const tipo = a.tipo || "application/octet-stream";
  let h = `Content-Type: ${tipo}; ${n.tipo}\r\nContent-Transfer-Encoding: base64\r\n`
        + `Content-Disposition: ${inline ? "inline" : "attachment"}; ${n.disp}\r\n`;
  if (a.cid) h += `Content-ID: <${a.cid}>\r\n`;
  return `${h}\r\n${aCapo(base64(a.dati))}`;
}

function multiparte(tipo, parti) {
  const b = confine();
  return `Content-Type: multipart/${tipo}; boundary="${b}"\r\n\r\n`
    + parti.map((p) => `--${b}\r\n${p}`).join("\r\n") + `\r\n--${b}--\r\n`;
}

/**
 * Messaggio .eml dal modello. html/testo: il corpo già pronto (l'HTML originale, oppure quello
 * ricavato dall'RTF); usati: Content-ID citati nell'HTML (vanno come immagini incorporate).
 */
export function creaEml(m, { html, testo, usati, origine }) {
  const righe = [];
  const da = indirizzo(m.da);
  if (da) righe.push(`From: ${da}`);
  const a = m.a.map(indirizzo).filter(Boolean);
  if (a.length) righe.push(`To: ${a.join(",\r\n ")}`);
  const cc = m.cc.map(indirizzo).filter(Boolean);
  if (cc.length) righe.push(`Cc: ${cc.join(",\r\n ")}`);
  righe.push(`Subject: ${codificaIntestazione(m.oggetto || "")}`);
  const data = dataRfc(m.data);
  if (data) righe.push(`Date: ${data}`);
  righe.push(`Message-ID: <${crypto.randomUUID()}@${location.hostname || "winmail-webviewer.local"}>`);
  righe.push("MIME-Version: 1.0");
  righe.push(`X-Winmail-Webviewer: ${origine}`);

  const alternative = [];
  if (testo) alternative.push(parteTesto("text/plain", testo));
  if (html) alternative.push(parteTesto("text/html", html));
  let corpo = alternative.length > 1 ? multiparte("alternative", alternative)
    : alternative[0] || parteTesto("text/plain", "");
  const incorporati = m.allegati.filter((x) => x.cid && usati.has(x.cid));
  if (html && incorporati.length) corpo = multiparte("related", [corpo, ...incorporati.map((x) => parteFile(x, true))]);
  const altri = m.allegati.filter((x) => !(x.cid && usati.has(x.cid) && html));
  const tutto = altri.length ? multiparte("mixed", [corpo, ...altri.map((x) => parteFile(x, false))]) : corpo;
  return utf8.encode(righe.join("\r\n") + "\r\n" + tutto);
}

/** Zip degli allegati, con nomi resi unici. */
export function creaZip(allegati) {
  const file = {};
  const visti = new Set();
  for (const a of allegati) {
    let nome = a.nome;
    const punto = nome.lastIndexOf(".");
    const base = punto > 0 ? nome.slice(0, punto) : nome;
    const est = punto > 0 ? nome.slice(punto) : "";
    for (let k = 2; visti.has(nome.toLowerCase()); k++) nome = `${base} (${k})${est}`;
    visti.add(nome.toLowerCase());
    // già compressi: si memorizzano e basta
    const compresso = /\.(zip|jpe?g|png|gif|webp|mp[34]|m4a|docx|xlsx|pptx|odt|ods|odp|pdf|7z|rar|gz)$/i.test(nome);
    file[nome] = [a.dati, { level: compresso ? 0 : 6 }];
  }
  return zipSync(file);
}
