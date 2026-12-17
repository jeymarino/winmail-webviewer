// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Lettore TNEF (winmail.dat), secondo [MS-OXTNEF].
//
// Il file è una sequenza di attributi: livello (messaggio o allegato), identificativo,
// lunghezza, dati, somma di controllo. Alcuni attributi contengono un blocco di proprietà
// MAPI, dove stanno le informazioni più ricche (HTML, RTF compresso, nomi lunghi, Content-ID).

import { decodifica, decodificaUnicode } from "./codifiche.js";

export const FIRMA_TNEF = 0x223e9f78;

const LIV_MESSAGGIO = 1;
const LIV_ALLEGATO = 2;

// identificativi degli attributi (16 bit bassi)
const A = {
  FROM: 0x8000, SUBJECT: 0x8004, DATE_SENT: 0x8005, DATE_RECD: 0x8006, MSG_CLASS: 0x8008,
  BODY: 0x800c, ATTACH_DATA: 0x800f, ATTACH_TITLE: 0x8010, ATTACH_MODIFY: 0x8013,
  RENDDATA: 0x9002, MSG_PROPS: 0x9003, RECIP_TABLE: 0x9004, ATTACHMENT: 0x9005, OEM_CP: 0x9007,
  DATE_START: 0x0006, DATE_END: 0x0007,
};

// tipi delle proprietà MAPI
const PT = {
  SHORT: 0x0002, LONG: 0x0003, FLOAT: 0x0004, DOUBLE: 0x0005, CURRENCY: 0x0006, APPTIME: 0x0007,
  ERROR: 0x000a, BOOLEAN: 0x000b, OBJECT: 0x000d, I8: 0x0014, STRING8: 0x001e, UNICODE: 0x001f,
  SYSTIME: 0x0040, CLSID: 0x0048, SVREID: 0x00fb, BINARY: 0x0102, NULL: 0x0001,
};
const MV = 0x1000;

export const PSETID_APPOINTMENT = "00062002-0000-0000-c000-000000000046";

export function eTnef(u8) {
  return u8.length >= 6 && new DataView(u8.buffer, u8.byteOffset, u8.byteLength).getUint32(0, true) === FIRMA_TNEF;
}

function guid(u8, o) {
  const h = (i) => u8[o + i].toString(16).padStart(2, "0");
  return [h(3) + h(2) + h(1) + h(0), h(5) + h(4), h(7) + h(6), h(8) + h(9),
          h(10) + h(11) + h(12) + h(13) + h(14) + h(15)].join("-");
}

export function filetimeInData(basso, alto) {
  const ms = (alto * 4294967296 + basso) / 10000 - 11644473600000;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return new Date(ms);
}

/**
 * Blocco di proprietà MAPI → Map. Chiave: numero della proprietà (es. 0x1013) per quelle
 * standard, "guid:lid" o "guid:nome" per quelle con nome. Valore: {tipo, valore}; le stringhe
 * a 8 bit restano in byte (vanno decodificate con la code page del messaggio).
 */
export function leggiProprieta(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const props = new Map();
  let p = 0;
  const serve = (k) => { if (p + k > u8.length) throw new RangeError("proprietà troncate"); };
  const allinea = () => { p = (p + 3) & ~3; };
  try {
    serve(4);
    const quante = dv.getUint32(p, true); p += 4;
    for (let i = 0; i < quante; i++) {
      serve(4);
      const tipo = dv.getUint16(p, true);
      const id = dv.getUint16(p + 2, true);
      p += 4;
      let chiave = id;
      if (id >= 0x8000) {
        serve(20);
        const g = guid(u8, p); p += 16;
        const genere = dv.getUint32(p, true); p += 4;
        if (genere === 0) { serve(4); chiave = g + ":" + dv.getUint32(p, true); p += 4; }
        else {
          serve(4);
          const lung = dv.getUint32(p, true); p += 4;
          serve(lung);
          chiave = g + ":" + decodificaUnicode(u8.subarray(p, p + lung));
          p += lung; allinea();
        }
      }
      const base = tipo & ~(MV | 0x2000);
      const multiplo = (tipo & MV) !== 0;
      const variabile = [PT.STRING8, PT.UNICODE, PT.BINARY, PT.OBJECT, PT.SVREID].includes(base);
      let n = 1;
      if (multiplo || variabile) { serve(4); n = dv.getUint32(p, true); p += 4; }
      const valori = [];
      for (let k = 0; k < n; k++) {
        switch (base) {
          case PT.SHORT: serve(4); valori.push(dv.getInt16(p, true)); p += 4; break;
          case PT.BOOLEAN: serve(4); valori.push(dv.getUint16(p, true) !== 0); p += 4; break;
          case PT.LONG: case PT.ERROR: serve(4); valori.push(dv.getInt32(p, true)); p += 4; break;
          case PT.FLOAT: serve(4); valori.push(dv.getFloat32(p, true)); p += 4; break;
          case PT.DOUBLE: case PT.APPTIME: serve(8); valori.push(dv.getFloat64(p, true)); p += 8; break;
          case PT.CURRENCY: case PT.I8: serve(8); valori.push(dv.getBigInt64(p, true)); p += 8; break;
          case PT.SYSTIME: serve(8); valori.push(filetimeInData(dv.getUint32(p, true), dv.getUint32(p + 4, true))); p += 8; break;
          case PT.CLSID: serve(16); valori.push(guid(u8, p)); p += 16; break;
          case PT.NULL: valori.push(null); break;
          case PT.STRING8: case PT.UNICODE: case PT.BINARY: case PT.OBJECT: case PT.SVREID: {
            serve(4);
            const lung = dv.getUint32(p, true); p += 4;
            serve(lung);
            const dati = u8.subarray(p, p + lung);
            p += lung; allinea();
            valori.push(base === PT.UNICODE ? decodificaUnicode(dati) : dati);
            break;
          }
          default:
            throw new TypeError("tipo di proprietà sconosciuto 0x" + base.toString(16));
        }
      }
      props.set(chiave, { tipo: base, valore: multiplo ? valori : valori[0] });
    }
  } catch (e) {
    props.set("__errore", { tipo: 0, valore: String(e.message || e) });
  }
  return props;
}

function dataTnef(u8) {
  if (u8.length < 12) return null;
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const v = (i) => dv.getUint16(i * 2, true);
  if (!v(0)) return null;
  return new Date(v(0), v(1) - 1, v(2), v(3), v(4), v(5));
}

/**
 * Legge il flusso TNEF. Restituisce gli attributi grezzi, ancora da interpretare
 * (vedi modello.js): {props, attr, allegati[{props, attr}], destinatari[], cp, troncato}.
 */
export function leggiTnef(u8) {
  if (!eTnef(u8)) throw new Error("non è un file TNEF (winmail.dat)");
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const msg = { attr: {}, props: new Map(), destinatari: [] };
  const allegati = [];
  let corrente = null;
  let troncato = false;
  let p = 6;
  while (p + 9 <= u8.length) {
    const livello = u8[p];
    const id = dv.getUint32(p + 1, true) & 0xffff;
    const lung = dv.getUint32(p + 5, true);
    const inizio = p + 9;
    if (inizio + lung > u8.length) { troncato = true; break; }
    const dati = u8.subarray(inizio, inizio + lung);
    p = inizio + lung + 2;
    if (livello === LIV_ALLEGATO) {
      if (id === A.RENDDATA || !corrente) { corrente = { attr: {}, props: new Map() }; allegati.push(corrente); }
      if (id === A.ATTACHMENT) corrente.props = leggiProprieta(dati);
      else corrente.attr[id] = dati;
    } else if (livello === LIV_MESSAGGIO) {
      if (id === A.MSG_PROPS) {
        for (const [k, v] of leggiProprieta(dati)) msg.props.set(k, v);
      } else if (id === A.RECIP_TABLE) {
        msg.destinatari = leggiTabellaDestinatari(dati);
      } else msg.attr[id] = dati;
    }
  }
  if (p < u8.length - 2) troncato = true;
  // code page: attributo OEM, poi PR_MESSAGE_CODEPAGE, poi Windows-1252
  let cp = 1252;
  const oem = msg.attr[A.OEM_CP];
  if (oem && oem.length >= 4) cp = new DataView(oem.buffer, oem.byteOffset, 4).getUint32(0, true) || cp;
  const cpMsg = msg.props.get(0x3ffd)?.valore;
  if (typeof cpMsg === "number" && cpMsg > 0) cp = cpMsg;
  return { ...msg, allegati, cp, troncato,
           dataInvio: msg.attr[A.DATE_SENT] ? dataTnef(msg.attr[A.DATE_SENT]) : null,
           dataInizio: msg.attr[A.DATE_START] ? dataTnef(msg.attr[A.DATE_START]) : null,
           dataFine: msg.attr[A.DATE_END] ? dataTnef(msg.attr[A.DATE_END]) : null,
           A };
}

function leggiTabellaDestinatari(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const righe = [];
  if (u8.length < 4) return righe;
  const quante = dv.getUint32(0, true);
  // ogni riga è un blocco di proprietà senza il proprio conteggio di righe: si legge
  // ricostruendo un blocco «conteggio + proprietà» riga per riga
  let p = 4;
  for (let r = 0; r < quante && p < u8.length; r++) {
    const nProp = dv.getUint32(p, true);
    // si legge il blocco a partire da p (che inizia proprio con il numero di proprietà)
    const props = leggiProprieta(u8.subarray(p));
    if (props.has("__errore")) break;
    righe.push(props);
    p += lunghezzaBlocco(u8.subarray(p), nProp);
  }
  return righe;
}

// lunghezza in byte di un blocco di proprietà (per avanzare tra le righe dei destinatari)
function lunghezzaBlocco(u8, quante) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let p = 4;
  for (let i = 0; i < quante; i++) {
    const tipo = dv.getUint16(p, true); const id = dv.getUint16(p + 2, true); p += 4;
    if (id >= 0x8000) {
      p += 16; const genere = dv.getUint32(p, true); p += 4;
      if (genere === 0) p += 4; else { const l = dv.getUint32(p, true); p += 4 + l; p = (p + 3) & ~3; }
    }
    const base = tipo & ~(MV | 0x2000);
    const variabile = [PT.STRING8, PT.UNICODE, PT.BINARY, PT.OBJECT, PT.SVREID].includes(base);
    let n = 1;
    if ((tipo & MV) || variabile) { n = dv.getUint32(p, true); p += 4; }
    for (let k = 0; k < n; k++) {
      if (variabile) { const l = dv.getUint32(p, true); p += 4 + l; p = (p + 3) & ~3; }
      else if ([PT.DOUBLE, PT.APPTIME, PT.CURRENCY, PT.I8, PT.SYSTIME].includes(base)) p += 8;
      else if (base === PT.CLSID) p += 16;
      else if (base !== PT.NULL) p += 4;
    }
  }
  return p;
}

/** Stringa di una proprietà (Unicode o a 8 bit). */
export function stringa(props, chiave, cp) {
  const v = props.get(chiave)?.valore;
  if (v == null) return null;
  if (typeof v === "string") return v;
  if (v instanceof Uint8Array) return decodifica(v, cp);
  return null;
}
