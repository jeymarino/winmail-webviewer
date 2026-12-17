// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Dai tre formati (winmail.dat, .msg, .eml) a un unico modello di messaggio:
// {formato, oggetto, da, a, cc, data, intestazioni, corpo{html, testo, origine}, allegati[],
//  riunione, classe, avvisi[]}

import * as moduloMsg from "@kenjiuno/msgreader";
import { decompressRTF } from "@kenjiuno/decompressrtf";
import PostalMime from "postal-mime";
import { decodifica, decodificaHtml } from "./codifiche.js";
import { rtfInHtml } from "./rtf.js";
import { t } from "./i18n.js";
import { eTnef, leggiTnef, stringa, PSETID_APPOINTMENT } from "./tnef.js";

// il pacchetto è CommonJS con «exports.default»: Node e esbuild lo importano in modo diverso
const MsgReader = moduloMsg.default?.default || moduloMsg.default || moduloMsg;

const FIRMA_CFB = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
export const eMsg = (u8) => u8.length >= 8 && FIRMA_CFB.every((b, i) => u8[i] === b);

/** Il formato di un file dai suoi primi byte (il nome conta solo per gli .eml). */
export function formatoDi(u8, nome = "") {
  if (eTnef(u8)) return "tnef";
  if (eMsg(u8)) return "msg";
  const testa = new TextDecoder("latin1").decode(u8.subarray(0, 4096));
  if (/^(?:[\x21-\x39\x3b-\x7e]+:[^\r\n]*\r?\n(?:[ \t][^\r\n]*\r?\n)*){2,}/.test(testa.replace(/^\s+/, "")) &&
      /^(from|to|subject|date|mime-version|received|return-path|message-id|content-type):/im.test(testa)) return "eml";
  if (/\.(eml|mht|mhtml)$/i.test(nome)) return "eml";
  return null;
}

/** Errore con il testo nel dizionario (tradotto al momento di mostrarlo). */
export class ErroreLettura extends Error {
  constructor(chiave, param) { super(chiave); this.chiave = chiave; this.param = param; }
}

export async function apri(u8, nome) {
  const f = formatoDi(u8, nome);
  if (f === "tnef") return daTnef(u8);
  if (f === "msg") return daMsg(u8);
  if (f === "eml") return daEml(u8);
  throw new ErroreLettura("er_formato");
}

// ------------------------------------------------------------------ comuni

function rtfCompresso(byte) {
  try {
    const rtf = new Uint8Array(decompressRTF(Array.from(byte)));
    return rtfInHtml(rtf);
  } catch {
    return null;
  }
}

function indirizzoValido(x) {
  return typeof x === "string" && /^[^\s@<>]+@[^\s@<>]+$/.test(x.trim()) ? x.trim() : null;
}

function nomiDaVisualizzare(s) {
  return (s || "").split(";").map((x) => x.trim()).filter(Boolean).map((nome) => ({ nome, indirizzo: null }));
}

/** Corpo: HTML se c'è, altrimenti RTF (ricostruendo l'HTML incapsulato), altrimenti testo. */
function scegliCorpo({ html, rtf, testo }, avvisi) {
  if (html && html.trim()) return { html, testo: testo || null, origine: "html" };
  if (rtf) {
    const r = rtfCompresso(rtf);
    if (r && r.daHtml && r.html.trim()) {
      avvisi.push({ k: "av_rtfHtml" });
      return { html: r.html, testo: testo || null, origine: "rtf-html" };
    }
    if (r && r.testo && r.testo.trim()) {
      avvisi.push({ k: "av_rtf" });
      return { html: r.html, testo: testo || r.testo, origine: "rtf" };
    }
  }
  if (testo && testo.trim()) return { html: null, testo, origine: "testo" };
  return { html: null, testo: null, origine: null };
}

function nomeSicuro(nome, ripiego) {
  nome = (nome || "").replace(/[\0-\x1f\\/:*?"<>|]+/g, "_").replace(/^[.\s]+/, "").trim();
  return nome || ripiego;
}

// ------------------------------------------------------------------ winmail.dat

export function daTnef(u8) {
  const tn = leggiTnef(u8);
  const cp = tn.cp;
  const P = tn.props;
  const s = (k) => stringa(P, k, cp);
  const avvisi = [];
  if (tn.troncato) avvisi.push({ k: "av_troncato" });
  if (P.has("__errore")) avvisi.push({ k: "av_proprieta" });

  const classe = s(0x001a) || (tn.attr[tn.A.MSG_CLASS] ? decodifica(tn.attr[tn.A.MSG_CLASS], cp) : null);
  const oggetto = s(0x0037) || (tn.attr[tn.A.SUBJECT] ? decodifica(tn.attr[tn.A.SUBJECT], cp) : "");

  const da = {
    nome: s(0x0042) || s(0x0c1a) || null,
    indirizzo: indirizzoValido(s(0x5d02)) || indirizzoValido(s(0x5d01)) || indirizzoValido(s(0x0065))
      || indirizzoValido(s(0x0c1f)) || null,
  };
  let a = [], cc = [];
  if (tn.destinatari.length) {
    for (const r of tn.destinatari) {
      const x = { nome: stringa(r, 0x3001, cp), indirizzo: indirizzoValido(stringa(r, 0x39fe, cp)) || indirizzoValido(stringa(r, 0x3003, cp)) };
      const tipo = r.get(0x0c15)?.valore;
      (tipo === 2 ? cc : tipo === 3 ? [] : a).push(x);
    }
  } else {
    a = nomiDaVisualizzare(s(0x0e04));
    cc = nomiDaVisualizzare(s(0x0e03));
  }
  const data = P.get(0x0039)?.valore || P.get(0x0e06)?.valore || tn.dataInvio || null;

  // corpo
  let html = null;
  const h = P.get(0x1013)?.valore;
  const cpInternet = P.get(0x3fde)?.valore;
  if (h instanceof Uint8Array) html = decodificaHtml(h, cpInternet || cp);
  else if (typeof h === "string") html = h;
  const rtf = P.get(0x1009)?.valore instanceof Uint8Array ? P.get(0x1009).valore : null;
  const testo = s(0x1000) || (tn.attr[tn.A.BODY] ? decodifica(tn.attr[tn.A.BODY], cp) : null);
  const corpo = scegliCorpo({ html, rtf, testo }, avvisi);

  // allegati
  const allegati = [];
  tn.allegati.forEach((al, i) => {
    const Q = al.props;
    const q = (k) => stringa(Q, k, cp);
    const metodo = Q.get(0x3705)?.valore;
    let dati = al.attr[0x800f] || null;
    const obj = Q.get(0x3701);
    let tipo = q(0x370e) || null;
    let nome = q(0x3707) || q(0x3704) || q(0x3001) || (al.attr[0x8010] ? decodifica(al.attr[0x8010], cp) : null);
    let incorporato = false;
    if (metodo === 5 && obj && obj.valore instanceof Uint8Array) {
      // messaggio allegato: PT_OBJECT = IID (16 byte) + flusso TNEF del messaggio
      const interno = obj.tipo === 0x000d ? obj.valore.subarray(16) : obj.valore;
      if (eTnef(interno)) {
        dati = interno; incorporato = true;
        nome = (q(0x3001) || nome || t("messaggioAllegato")) + ".dat";
        tipo = "application/ms-tnef";
      }
    }
    if (!dati && obj && obj.valore instanceof Uint8Array) dati = obj.tipo === 0x000d ? obj.valore.subarray(16) : obj.valore;
    if (!dati) {
      avvisi.push({ k: "av_allegatoVuoto", p: { n: i + 1, nome } });
      return;
    }
    allegati.push({
      nome: nomeSicuro(nome, t("nomeAllegato", i + 1)),
      tipo,
      dati,
      cid: (q(0x3712) || "").replace(/^<|>$/g, "") || null,
      nascosto: Q.get(0x7ffe)?.valore === true,
      incorporato,
    });
  });

  // riunioni: proprietà con nome dell'appuntamento, oppure attributi TNEF di inizio e fine
  let riunione = null;
  const inizio = P.get(`${PSETID_APPOINTMENT}:${0x820d}`)?.valore || tn.dataInizio;
  const fine = P.get(`${PSETID_APPOINTMENT}:${0x820e}`)?.valore || tn.dataFine;
  const luogo = stringa(P, `${PSETID_APPOINTMENT}:${0x8208}`, cp);
  if (/schedule|meeting|appointment|mtg/i.test(classe || "") && (inizio || luogo)) riunione = { inizio, fine, luogo };

  return {
    formato: "tnef", oggetto, da, a, cc, data, classe,
    intestazioni: s(0x007d), corpo, allegati, riunione, avvisi,
  };
}

// ------------------------------------------------------------------ .msg

const INTERNET_ANSI = {
  50220: 932, 50221: 932, 50222: 932, 51932: 932, 932: 932, 28591: 1252, 28592: 1250, 28595: 1251,
  20866: 1251, 21866: 1251, 28597: 1253, 28599: 1254, 28598: 1255, 28596: 1256, 28594: 1257,
  50225: 949, 51949: 949, 949: 949, 52936: 936, 54936: 936, 936: 936, 950: 950, 874: 874,
};
function codepageAnsi(msgCp, internetCp) {
  if (msgCp && msgCp !== 1200 && msgCp !== 65001) return msgCp;
  if (internetCp >= 1250 && internetCp <= 1258) return internetCp;
  return INTERNET_ANSI[internetCp] || null;
}

export function daMsg(u8) {
  const buf = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  let lettore = new MsgReader(buf);
  let f = lettore.getFileData();
  if (f.error) throw new ErroreLettura("er_msg", f.error);
  // i .msg non Unicode hanno le stringhe nella code page ANSI del mittente: si rilegge il file
  // con quella code page (indicata dal messaggio o ricavata da quella Internet)
  const ansi = codepageAnsi(f.messageCodepage, f.internetCodepage);
  if (ansi && ansi !== 1252) {
    try {
      const altro = new MsgReader(buf);
      altro.parserConfig = { ansiEncoding: String(ansi) };
      const g = altro.getFileData();
      if (!g.error) { lettore = altro; f = g; }
    } catch { /* si tiene la prima lettura */ }
  }
  const avvisi = [];
  const cp = f.internetCodepage || f.messageCodepage || 65001;
  let html = f.bodyHtml || null;
  if (!html && f.html instanceof Uint8Array && f.html.length) html = decodificaHtml(f.html, cp);
  const corpo = scegliCorpo({ html, rtf: f.compressedRtf || null, testo: f.body || null }, avvisi);
  const dest = (f.recipients || []).map((r) => ({
    tipo: r.recipType || "to",
    nome: r.name || null,
    indirizzo: indirizzoValido(r.smtpAddress) || indirizzoValido(r.email) || null,
  }));
  const allegati = [];
  (f.attachments || []).forEach((a, i) => {
    let ris;
    try { ris = lettore.getAttachment(a); } catch (e) {
      avvisi.push({ k: "av_allegatoIlleggibile", p: { nome: a.fileName || i + 1 } });
      return;
    }
    let nome = ris.fileName || a.fileName || a.fileNameShort || a.name;
    if (a.innerMsgContent && !/\.msg$/i.test(nome || "")) nome = (nome || a.name || t("messaggioAllegato")) + ".msg";
    allegati.push({
      nome: nomeSicuro(nome, t("nomeAllegato", i + 1)),
      tipo: a.attachMimeTag || (a.innerMsgContent ? "application/vnd.ms-outlook" : null),
      dati: ris.content,
      cid: (a.pidContentId || "").replace(/^<|>$/g, "") || null,
      nascosto: a.attachmentHidden === true,
      incorporato: a.innerMsgContent === true,
    });
  });
  const data = f.clientSubmitTime || f.messageDeliveryTime || f.creationTime;
  const riunione = /schedule|meeting|appointment/i.test(f.messageClass || "") && f.location
    ? { inizio: null, fine: null, luogo: f.location } : null;
  return {
    formato: "msg",
    oggetto: f.subject || "",
    da: { nome: f.senderName || f.sentRepresentingName || null,
          indirizzo: indirizzoValido(f.senderSmtpAddress) || indirizzoValido(f.senderEmail)
            || indirizzoValido(f.sentRepresentingSmtpAddress) || null },
    a: dest.filter((d) => d.tipo === "to"),
    cc: dest.filter((d) => d.tipo === "cc"),
    data: data ? new Date(data) : null,
    classe: f.messageClass || null,
    intestazioni: f.headers || null,
    corpo, allegati, riunione, avvisi,
  };
}

// ------------------------------------------------------------------ .eml

export async function daEml(u8) {
  const m = await PostalMime.parse(u8, { attachmentEncoding: "arraybuffer" });
  const avvisi = [];
  const corpo = scegliCorpo({ html: m.html || null, rtf: null, testo: m.text || null }, avvisi);
  const persona = (x) => ({ nome: x?.name || null, indirizzo: indirizzoValido(x?.address) || null });
  const elenco = (v) => (v || []).flatMap((x) => (x.group ? x.group : [x])).map(persona);
  const allegati = (m.attachments || []).map((a, i) => {
    const dati = new Uint8Array(a.content);
    const tnef = /ms-tnef/i.test(a.mimeType || "") || eTnef(dati);
    return {
      nome: nomeSicuro(a.filename, tnef ? "winmail.dat" : t("nomeAllegato", i + 1)),
      tipo: a.mimeType || null,
      dati,
      cid: (a.contentId || "").replace(/^<|>$/g, "") || null,
      nascosto: a.disposition === "inline" && !!a.contentId && !a.filename,
      incorporato: false,
    };
  });
  if (allegati.some((a) => /ms-tnef/i.test(a.tipo || "") || eTnef(a.dati))) {
    avvisi.push({ k: "av_contieneTnef" });
  }
  const intestazioni = (m.headers || []).map((h) => `${h.originalKey || h.key}: ${h.value}`).join("\n") || null;
  return {
    formato: "eml",
    oggetto: m.subject || "",
    da: persona(m.from),
    a: elenco(m.to),
    cc: elenco(m.cc),
    data: m.date ? new Date(m.date) : null,
    classe: null,
    intestazioni, corpo, allegati, riunione: null, avvisi,
  };
}
