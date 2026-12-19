// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Interfaccia: apertura dei file, vista del messaggio, allegati, .eml, stampa.

import DOMPurify from "dompurify";
import { apri, formatoDi } from "./modello.js";
import { creaEml, creaZip } from "./esporta.js";
import { t, scegliLingua, impostaLingua, traduciPagina, locale, linguaCorrente } from "./i18n.js";
import { nativo, avvisa, salvaNativo, stampaNativa, avviaOspite } from "./ospite.js";

/* global __REPO__ */
const PARAMETRI = { repo: __REPO__, suffissoTitolo: document.body.dataset.suffissoTitolo || "" };
const nomeFormato = (f) => t("formati")[f];

const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const CSP_MESSAGGIO = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:";
// con le immagini esterne mostrate su richiesta (solo immagini, solo https)
const CSP_ESTERNE = "default-src 'none'; img-src data: https:; style-src 'unsafe-inline'; font-src data:";
const STILE_MESSAGGIO = "body{margin:16px;font-family:Calibri,Arial,sans-serif;font-size:15px;color:#111;background:#fff;overflow-wrap:anywhere}"
  + "img{max-width:100%;height:auto}pre.testo{white-space:pre-wrap;font-family:inherit;margin:0}";

let pila = [];   // file aperti: [{nome, m, corpo}], l'ultimo è quello mostrato

// ------------------------------------------------------------------ utilità

function dimensione(n) {
  if (n < 1024) return `${n} byte${linguaCorrente() !== "it" && n !== 1 ? "s" : ""}`;
  if (n < 1048576) return `${(n / 1024).toLocaleString(locale(), { maximumFractionDigits: 1 })} kB`;
  return `${(n / 1048576).toLocaleString(locale(), { maximumFractionDigits: 1 })} MB`;
}

function dataEstesa(d) {
  if (!(d instanceof Date) || Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(locale(), { dateStyle: "full", timeStyle: "short" }).format(d);
}

function persona(x) {
  if (!x) return "";
  if (x.nome && x.indirizzo && x.nome !== x.indirizzo) return `${esc(x.nome)} &lt;${esc(x.indirizzo)}&gt;`;
  return esc(x.nome || x.indirizzo || "");
}

function scarica(dati, nome, tipo = "application/octet-stream") {
  if (nativo) { salvaNativo(dati, nome, tipo); return; }
  const url = URL.createObjectURL(new Blob([dati], { type: tipo }));
  const a = document.createElement("a");
  a.href = url; a.download = nome; a.rel = "noopener";
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

function dataUrl(a) {
  let s = "";
  for (let i = 0; i < a.dati.length; i += 0x8000) s += String.fromCharCode.apply(null, a.dati.subarray(i, i + 0x8000));
  return `data:${a.tipo || tipoImmagine(a.nome)};base64,${btoa(s)}`;
}

const TIPI = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", bmp: "image/bmp", webp: "image/webp",
  tif: "image/tiff", tiff: "image/tiff", svg: "image/svg+xml", pdf: "application/pdf", txt: "text/plain", csv: "text/csv",
  htm: "text/html", html: "text/html", rtf: "application/rtf", zip: "application/zip", ics: "text/calendar",
  doc: "application/msword", xls: "application/vnd.ms-excel", ppt: "application/vnd.ms-powerpoint",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  odt: "application/vnd.oasis.opendocument.text", ods: "application/vnd.oasis.opendocument.spreadsheet",
  odp: "application/vnd.oasis.opendocument.presentation", eml: "message/rfc822", msg: "application/vnd.ms-outlook",
  mp3: "audio/mpeg", mp4: "video/mp4", wav: "audio/wav",
};
const tipoDaNome = (nome) => TIPI[(nome.split(".").pop() || "").toLowerCase()] || "application/octet-stream";
const tipoImmagine = tipoDaNome;
// il tipo dichiarato, se è sensato; altrimenti quello ricavato dall'estensione
const tipoDi = (a) => (a.tipo && /^[a-z]+\/[a-z0-9.+-]+$/i.test(a.tipo) && a.tipo !== "application/octet-stream" ? a.tipo : tipoDaNome(a.nome));

function nomeBase(m) {
  const s = (m.oggetto || "messaggio").replace(/[\0-\x1f\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return s || "messaggio";
}

function linkifica(testoEscapato) {
  return testoEscapato.replace(/\b(https?:\/\/[^\s<>"']+[^\s<>"'.,;:)\]])/g, '<a href="$1">$1</a>');
}

// ------------------------------------------------------------------ corpo del messaggio

DOMPurify.addHook("afterSanitizeAttributes", (n) => {
  if (n.tagName === "A" && n.hasAttribute("href")) {
    n.setAttribute("target", "_blank");
    n.setAttribute("rel", "noopener noreferrer");
  }
});

/** Prepara il corpo per la vista: HTML ripulito, immagini incorporate, immagini esterne tolte. */
function preparaCorpo(m, mostraEsterne = false) {
  const usati = new Set();
  let esterne = 0;
  const perCid = new Map(m.allegati.filter((a) => a.cid).map((a) => [a.cid.toLowerCase(), a]));
  const perNome = new Map(m.allegati.map((a) => [a.nome.toLowerCase(), a]));
  let doc;
  if (m.corpo.html) {
    const pulito = DOMPurify.sanitize(m.corpo.html, {
      WHOLE_DOCUMENT: true,
      FORBID_TAGS: ["form", "input", "button", "textarea", "select", "option", "meta", "base", "link", "iframe", "frame", "object", "embed"],
      FORBID_ATTR: ["action", "formaction", "srcset", "ping"],
    });
    doc = new DOMParser().parseFromString(pulito, "text/html");
    for (const el of doc.querySelectorAll("[src]")) {
      const src = el.getAttribute("src").trim();
      if (/^cid:/i.test(src)) {
        const id = decodeURIComponent(src.slice(4)).replace(/^<|>$/g, "").toLowerCase();
        const a = perCid.get(id) || perNome.get(id.split("@")[0]);
        if (a) { usati.add(a.cid || a.nome); el.setAttribute("src", dataUrl(a)); }
        else el.removeAttribute("src");
      } else if (!/^data:image\//i.test(src)) {
        esterne++;
        if (mostraEsterne && el.tagName === "IMG" && /^(https?:)?\/\//i.test(src)) {
          el.setAttribute("src", src.replace(/^(http:)?\/\//i, "https://"));
          continue;
        }
        el.removeAttribute("src");
        if (el.tagName === "IMG" && !el.getAttribute("alt")) el.setAttribute("alt", t("immagineEsterna"));
      }
    }
    for (const el of doc.querySelectorAll("[background]")) { esterne++; el.removeAttribute("background"); }
  } else {
    doc = document.implementation.createHTMLDocument("");
    const testo = m.corpo.testo || "";
    doc.body.innerHTML = testo ? `<pre class="testo">${linkifica(esc(testo))}</pre>` : `<p><i>${esc(t("senzaTesto"))}</i></p>`;
    for (const a of doc.querySelectorAll("a")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
  }
  const testa = doc.head;
  testa.insertAdjacentHTML("afterbegin",
    `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${mostraEsterne ? CSP_ESTERNE : CSP_MESSAGGIO}"><style>${STILE_MESSAGGIO}</style>`);
  return { doc, usati, esterne, mostraEsterne };
}

/** Testo semplice ricavato dall'HTML (per la parte text/plain del .eml). */
function testoDaHtml(doc) {
  const c = doc.body.cloneNode(true);
  for (const el of c.querySelectorAll("style,script,title")) el.remove();
  for (const el of c.querySelectorAll("br")) el.replaceWith("\n");
  for (const el of c.querySelectorAll("p,div,tr,li,h1,h2,h3,h4,h5,h6,table,blockquote")) el.append("\n");
  return c.textContent.replace(/[ \t\u00a0]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

function srcdoc(doc) { return "<!DOCTYPE html>\n" + doc.documentElement.outerHTML; }

function adattaAltezza(iframe) {
  const misura = () => {
    try {
      const d = iframe.contentDocument;
      if (d) iframe.style.height = Math.min(Math.max(d.documentElement.scrollHeight, 120), 20000) + "px";
    } catch { /* non accessibile */ }
  };
  iframe.addEventListener("load", () => {
    misura();
    try { for (const img of iframe.contentDocument.images) img.addEventListener("load", misura); } catch { /* */ }
    setTimeout(misura, 300);
  });
}

// ------------------------------------------------------------------ vista

function mostra(scorri = true) {
  const voce = pila[pila.length - 1];
  const { m, corpo } = voce;
  const sez = $("#risultato");
  sez.hidden = false;
  $("#errore").hidden = true;

  // percorso dei file aperti (messaggi dentro messaggi)
  $("#percorso").innerHTML = pila.length > 1
    ? esc(t("fileAperti")) + ": " + pila.map((v, i) => i === pila.length - 1 ? `<b>${esc(v.nome)}</b>`
      : `<a href="#" data-livello="${i}">${esc(v.nome)}</a>`).join(" › ")
    : `${esc(t("file"))}: <b>${esc(voce.nome)}</b>`;

  const righe = righeIntestazione(m);
  righe.push([t("formato"), esc(nomeFormato(m.formato))]);
  $("#oggetto").textContent = m.oggetto || t("senzaOggetto");
  $("#intestazione").innerHTML = righe.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join("");

  const avvisi = m.avvisi.map((a) => t(a.k, a.p));
  if (m.formato === "tnef" && !m.a.length && !m.cc.length) avvisi.push(t("av_senzaDestinatari"));
  let voceEsterne = "";
  if (corpo.esterne && !corpo.mostraEsterne) {
    voceEsterne = `<li>${esc(t("esterneHtml", corpo.esterne))}
      <button type="button" class="collegamento" data-esterne>${esc(t("mostraEsterne"))}</button></li>`;
  } else if (corpo.mostraEsterne) {
    voceEsterne = `<li>${esc(t("esterneMostrate"))}</li>`;
  }
  $("#avvisi").innerHTML = avvisi.map((a) => `<li>${esc(a)}</li>`).join("") + voceEsterne;
  if (voceEsterne) avvisi.push(voceEsterne);
  $("#avvisi").hidden = !avvisi.length;

  if (m.riunione) {
    const r = m.riunione;
    const parti = [];
    if (r.inizio) parti.push(esc(t("riunioneDal", dataEstesa(r.inizio))));
    if (r.fine) parti.push(esc(t("riunioneAl", dataEstesa(r.fine))));
    if (r.luogo) parti.push(esc(t("riunioneLuogo", r.luogo)));
    $("#riunione").innerHTML = `<b>${esc(t("riunione"))}</b> ${parti.join(", ")}`;
    $("#riunione").hidden = false;
  } else $("#riunione").hidden = true;

  // corpo, in un riquadro isolato: niente script, niente risorse esterne
  const vecchio = $("#corpo");
  const iframe = document.createElement("iframe");
  iframe.id = "corpo";
  iframe.title = t("corpoTitolo");
  iframe.setAttribute("sandbox", "allow-same-origin allow-popups allow-popups-to-escape-sandbox");
  iframe.setAttribute("referrerpolicy", "no-referrer");
  adattaAltezza(iframe);
  iframe.srcdoc = srcdoc(corpo.doc);
  vecchio.replaceWith(iframe);

  // allegati: quelli normali, poi le immagini incorporate nel testo
  const normali = m.allegati.filter((a) => !corpo.usati.has(a.cid || a.nome));
  const incorporate = m.allegati.filter((a) => corpo.usati.has(a.cid || a.nome));
  const riga = (a) => {
    const i = m.allegati.indexOf(a);
    const f = formatoDi(a.dati, a.nome);
    const apribile = f ? `<button type="button" class="pulsante secondario piccolo" data-apri="${i}">${esc(t("apri"))}</button>` : "";
    return `<li><span class="nome">${esc(a.nome)}</span> <span class="nota">${dimensione(a.dati.length)}${f ? " · " + esc(nomeFormato(f)) : ""}</span>
      <span class="azioni-riga"><button type="button" class="pulsante secondario piccolo" data-scarica="${i}">${esc(t("scarica"))}</button>${apribile}</span></li>`;
  };
  $("#titolo-allegati").textContent = t("allegati", normali.length);
  $("#allegati").innerHTML = normali.map(riga).join("");
  $("#incorporate").hidden = !incorporate.length;
  $("#incorporate summary").textContent = t("incorporate", incorporate.length);
  $("#elenco-incorporate").innerHTML = incorporate.map(riga).join("");
  $("#zip").disabled = !m.allegati.length;

  $("#intestazioni-originali").hidden = !m.intestazioni;
  $("#testo-intestazioni").textContent = m.intestazioni || "";

  if (scorri) sez.scrollIntoView({ behavior: "smooth", block: "start" });
}

function righeIntestazione(m) {
  const righe = [];
  if (m.da && (m.da.nome || m.da.indirizzo)) righe.push([t("da"), persona(m.da)]);
  if (m.a.length) righe.push([t("a"), m.a.map(persona).join(", ")]);
  if (m.cc.length) righe.push([t("cc"), m.cc.map(persona).join(", ")]);
  const data = dataEstesa(m.data);
  if (data) righe.push([t("data"), esc(data)]);
  return righe;
}

function mostraErrore(msg) {
  $("#errore").hidden = false;
  $("#errore").textContent = msg;
  $("#errore").scrollIntoView({ behavior: "smooth", block: "center" });
}

async function apriDati(dati, nome, figlio) {
  try {
    const m = await apri(dati, nome);
    const corpo = preparaCorpo(m);
    if (!figlio) pila = [];
    pila.push({ nome, m, corpo, dati });
    mostra();
    if (!figlio) avvisa("aperto", { nome, oggetto: m.oggetto || "" });
  } catch (e) {
    console.error(e);
    mostraErrore(`${nome}: ${e.chiave ? t(e.chiave, e.param) : (e.message || e)}`);
  }
}

async function apriFile(file) {
  if (!file) return;
  const dati = new Uint8Array(await file.arrayBuffer());
  await apriDati(dati, file.name, false);
}

// ------------------------------------------------------------------ azioni

function salvaEml() {
  const { m, corpo } = pila[pila.length - 1];
  const usati = new Set();
  let html = m.corpo.html || null;
  if (html) {
    for (const x of html.matchAll(/cid:([^"'\s)>]+)/gi)) {
      const id = decodeURIComponent(x[1]).toLowerCase();
      const a = m.allegati.find((y) => y.cid && y.cid.toLowerCase() === id);
      if (a) usati.add(a.cid);
    }
  }
  const testo = m.corpo.testo || (html ? testoDaHtml(corpo.doc) : "");
  const conTipi = { ...m, allegati: m.allegati.map((a) => ({ ...a, tipo: tipoDi(a) })) };
  const dati = creaEml(conTipi, { html, testo, usati, origine: t("formati")[m.formato] });
  scarica(dati, nomeBase(m) + ".eml", "message/rfc822");
}

function stampa() {
  const { m, corpo } = pila[pila.length - 1];
  const doc = corpo.doc.cloneNode(true);
  const righe = righeIntestazione(m);
  const allegati = m.allegati.filter((a) => !corpo.usati.has(a.cid || a.nome));
  if (allegati.length) righe.push([t("elencoAllegati"), allegati.map((a) => `${esc(a.nome)} (${dimensione(a.dati.length)})`).join("; ")]);
  doc.head.insertAdjacentHTML("beforeend", `<style>
    .stlc-testa{font-family:Arial,sans-serif;border-bottom:2px solid #333;margin:0 0 16px;padding:0 0 10px}
    .stlc-testa h1{font-size:18pt;margin:0 0 8px}
    .stlc-testa table{border-collapse:collapse;font-size:10.5pt}
    .stlc-testa th{text-align:left;vertical-align:top;padding:2px 12px 2px 0;white-space:nowrap}
    .stlc-testa td{padding:2px 0}
    @page{margin:15mm}
    @media print{body{margin:0}}
  </style>`);
  doc.body.insertAdjacentHTML("afterbegin", `<div class="stlc-testa"><h1>${esc(m.oggetto || t("senzaOggetto"))}</h1>
    <table>${righe.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</table></div>`);
  doc.title = nomeBase(m);
  if (nativo) { stampaNativa(srcdoc(doc), doc.title); return; }
  const f = document.createElement("iframe");
  f.setAttribute("sandbox", "allow-same-origin allow-modals");
  f.className = "per-stampa";
  f.title = t("stampa");
  f.addEventListener("load", () => {
    try {
      f.contentWindow.focus();
      f.contentWindow.print();
    } catch (e) { mostraErrore(t("erroreStampa") + ": " + (e.message || e)); }
    setTimeout(() => f.remove(), 60000);
  });
  f.srcdoc = srcdoc(doc);
  document.body.append(f);
}

function scaricaTutti() {
  const { m } = pila[pila.length - 1];
  if (!m.allegati.length) return;
  scarica(creaZip(m.allegati), `${nomeBase(m)} - ${t("allegatiZip")}.zip`, "application/zip");
}

// ------------------------------------------------------------------ eventi

function avviaLingueELeggibilita() {
  scegliLingua(document.documentElement.dataset.linguaPredefinita);
  traduciPagina(PARAMETRI);
  for (const a of document.querySelectorAll("[data-lingua]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      impostaLingua(a.dataset.lingua);
      try {
        const u = new URL(location.href);
        u.searchParams.set("lang", a.dataset.lingua);
        history.replaceState(null, "", u);
      } catch { /* */ }
      traduciPagina(PARAMETRI);
      if (pila.length) mostra(false);
    });
  }
  // alta leggibilità (solo nella pagina pubblica): il pulsante compare solo con JavaScript
  const b = $(".leggibilita");
  if (b) {
    const h = document.documentElement;
    b.hidden = false;
    b.setAttribute("aria-pressed", h.classList.contains("leggibile") ? "true" : "false");
    b.addEventListener("click", () => {
      const acceso = h.classList.toggle("leggibile");
      b.setAttribute("aria-pressed", acceso ? "true" : "false");
      try { localStorage.setItem("winmail-leggibile", acceso ? "1" : "0"); } catch { /* */ }
    });
  }
}

function avvia() {
  avviaLingueELeggibilita();
  const input = $("#file");
  input.addEventListener("change", () => apriFile(input.files[0]).finally(() => { input.value = ""; }));
  const zona = $("#zona");
  for (const ev of ["dragenter", "dragover"]) document.addEventListener(ev, (e) => { e.preventDefault(); zona.classList.add("sopra"); });
  for (const ev of ["dragleave", "drop"]) document.addEventListener(ev, (e) => { e.preventDefault(); if (ev === "drop" || e.target === document.documentElement) zona.classList.remove("sopra"); });
  document.addEventListener("drop", (e) => apriFile(e.dataTransfer?.files?.[0]));

  $("#risultato").addEventListener("click", (e) => {
    const t = e.target.closest("[data-scarica],[data-apri],[data-livello],[data-esterne]");
    if (!t) return;
    e.preventDefault();
    const voce = pila[pila.length - 1];
    if (t.dataset.esterne !== undefined) { voce.corpo = preparaCorpo(voce.m, true); mostra(false); return; }
    if (t.dataset.livello !== undefined) { pila = pila.slice(0, Number(t.dataset.livello) + 1); mostra(); return; }
    const a = voce.m.allegati[Number(t.dataset.scarica ?? t.dataset.apri)];
    if (t.dataset.scarica !== undefined) scarica(a.dati, a.nome, tipoDi(a));
    else apriDati(a.dati, a.nome, true);
  });
  $("#eml").addEventListener("click", salvaEml);
  $("#stampa").addEventListener("click", stampa);
  $("#zip").addEventListener("click", scaricaTutti);
  $("#altro").addEventListener("click", () => input.click());
  avviaOspite(apriFile);
}

avvia();
