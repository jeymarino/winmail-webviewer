// winmail-webviewer — Visualizza e gestisci winmail.dat e altri formati anomali
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Testi dell'interfaccia in italiano, inglese e spagnolo.
// I valori possono essere stringhe o funzioni (per i plurali e i parametri).
// Le voci con «html» nel nome contengono markup scritto qui: non vanno mai riempite con dati esterni.

export const LINGUE = ["it", "en", "es"];
export const NOMI_LINGUE = { it: "Italiano", en: "English", es: "Español" };
const LOCALE = { it: "it-IT", en: "en-GB", es: "es-ES" };

const plurale = (n, uno, molti) => (n === 1 ? uno : molti);

const TESTI = {
  it: {
    leggibilita: "Alta leggibilità",
    salta: "Vai al contenuto",
    titoloPagina: "Visualizza e gestisci winmail.dat e altri formati anomali",
    descrizionePagina: "Apri i file winmail.dat, i messaggi .msg di Outlook e gli .eml: leggi la mail, scarica gli allegati, salvala come .eml o in PDF. Tutto nel browser.",
    titolo: "Visualizza e gestisci winmail.dat e altri formati anomali",
    macTitolo: "Scarica l'app per macOS",
    macNota: "Gratis · macOS 12 o successivo · Apple Silicon e Intel",
    macPrimaVoltaHtml: (p) => `<a href="${p.repo}/blob/main/README.it.md#installarla-come-app">Come aprirla la prima volta</a>`,
    introHtml: "Apri i <b>winmail.dat</b> inviati da Outlook, i messaggi <b>.msg</b> e gli <b>.eml</b>: leggi la mail, scarica gli allegati, salvala come <b>.eml</b> (si apre con qualsiasi programma di posta) o stampala in PDF.",
    zonaHtml: "Trascina qui il file, oppure <u>sceglilo dal computer</u>",
    zonaNota: "winmail.dat, ATT00001.dat, .msg, .eml",
    privacy: "Il file viene letto dal tuo browser e non viene inviato al server. Le immagini esterne contenute nei messaggi non vengono caricate, a meno che tu non lo chieda.",
    lingua: "Lingua",
    salvaEml: "Salva come .eml",
    stampa: "Stampa o salva in PDF",
    zip: "Scarica tutti gli allegati (.zip)",
    altro: "Apri un altro file",
    corpoTitolo: "Testo del messaggio",
    allegati: (n) => (n ? `Allegati (${n})` : "Nessun allegato"),
    incorporate: (n) => `Immagini incorporate nel testo (${n})`,
    intestazioniOriginali: "Intestazioni originali",
    scarica: "Scarica",
    apri: "Apri",
    file: "File",
    fileAperti: "File aperti",
    senzaOggetto: "(senza oggetto)",
    senzaTesto: "(messaggio senza testo)",
    da: "Da", a: "A", cc: "Cc", data: "Data", formato: "Formato", elencoAllegati: "Allegati",
    formati: { tnef: "winmail.dat (TNEF di Outlook)", msg: "messaggio di Outlook (.msg)", eml: "messaggio standard (.eml)" },
    riunione: "Invito a una riunione",
    riunioneDal: (d) => `dal ${d}`, riunioneAl: (d) => `al ${d}`, riunioneLuogo: (l) => `luogo: ${l}`,
    immagineEsterna: "[immagine esterna non caricata]",
    esterneHtml: (n) => `${plurale(n, "Un'immagine esterna non è stata caricata", `${n} immagini esterne non sono state caricate`)}, per evitare che il mittente sappia che hai aperto il messaggio.`,
    mostraEsterne: "Mostrale comunque",
    esterneMostrate: "Le immagini esterne sono state scaricate dai siti del mittente.",
    erroreStampa: "Stampa non riuscita",
    nomeAllegato: (n) => `allegato-${n}`,
    messaggioAllegato: "messaggio allegato",
    allegatiZip: "allegati",
    // avvisi sul messaggio
    av_rtfHtml: "Il testo è stato ricostruito dalla versione RTF del messaggio, che contiene l'HTML originale.",
    av_rtf: "Il testo è stato ricavato dalla versione RTF del messaggio: la formattazione può differire dall'originale.",
    av_troncato: "Il file sembra incompleto: è stato letto fino al punto in cui si interrompe.",
    av_proprieta: "Alcune proprietà del messaggio non sono leggibili.",
    av_allegatoVuoto: (p) => `L'allegato ${p.n} (${p.nome || "senza nome"}) non contiene dati.`,
    av_allegatoIlleggibile: (p) => `L'allegato ${p.nome} non è leggibile.`,
    av_contieneTnef: "Il messaggio contiene un winmail.dat: aprilo dall'elenco degli allegati per vederne il contenuto.",
    av_senzaDestinatari: "Un winmail.dat di solito non riporta i destinatari: sono nella mail che lo conteneva.",
    // errori
    er_formato: "Formato non riconosciuto: il file non è un winmail.dat, un .msg di Outlook né un .eml.",
    er_tnef: "Il file non è un winmail.dat valido.",
    er_msg: (d) => `Il file .msg non è leggibile: ${d}`,
    // spiegazione
    cosEtitolo: "Che cos'è un winmail.dat",
    cosEtesto: "Quando Outlook invia una mail in formato RTF a chi non usa Outlook, mette testo e allegati in un unico file, winmail.dat, che gli altri programmi di posta non sanno aprire: questo servizio lo apre e ne estrae il contenuto.",
    cosEevitare: "Per evitarlo, puoi chiedere a chi scrive di impostare in Outlook il formato HTML o testo normale.",
    segnalaHtml: 'Per favore segnala eventuali bug e consigli a <a href="mailto:contact@joram.it">contact@joram.it</a>.',
    segnalaGithubHtml: (p) => `Per favore segnala eventuali bug e consigli a <a href="mailto:contact@joram.it">contact@joram.it</a> o <a href="${p.repo}/issues">su GitHub</a>.`,
    // piè di pagina
    versione: "Versione",
    licenzaHtml: (p) => `software libero, licenza GNU AGPL 3.0: <a href="${p.repo}">codice sorgente su GitHub</a> (segnala un problema <a href="${p.repo}/issues">su GitHub</a> o <a href="mailto:contact@joram.it">via email</a>)`,
    includeHtml: 'Include msgreader e decompressrtf (kenjiuno), postal-mime, DOMPurify e fflate: <a href="LICENZE.txt">licenze</a>.',
  },

  en: {
    leggibilita: "High legibility",
    salta: "Skip to content",
    titoloPagina: "View and manage winmail.dat and other unusual email formats",
    descrizionePagina: "Open winmail.dat files, Outlook .msg messages and .eml files: read the email, download the attachments, save it as .eml or PDF. Everything happens in your browser.",
    titolo: "View and manage winmail.dat and other unusual email formats",
    macTitolo: "Download the macOS app",
    macNota: "Free · macOS 12 or later · Apple Silicon and Intel",
    macPrimaVoltaHtml: (p) => `<a href="${p.repo}#install-it-as-an-app">How to open it the first time</a>`,
    introHtml: "Open <b>winmail.dat</b> files sent by Outlook, <b>.msg</b> messages and <b>.eml</b> files: read the email, download the attachments, save it as <b>.eml</b> (any email program can open it) or print it to PDF.",
    zonaHtml: "Drop the file here, or <u>choose it from your computer</u>",
    zonaNota: "winmail.dat, ATT00001.dat, .msg, .eml",
    privacy: "The file is read by your browser and is never sent to the server. External images in messages are not loaded unless you ask for them.",
    lingua: "Language",
    salvaEml: "Save as .eml",
    stampa: "Print or save as PDF",
    zip: "Download all attachments (.zip)",
    altro: "Open another file",
    corpoTitolo: "Message text",
    allegati: (n) => (n ? `Attachments (${n})` : "No attachments"),
    incorporate: (n) => `Images embedded in the text (${n})`,
    intestazioniOriginali: "Original headers",
    scarica: "Download",
    apri: "Open",
    file: "File",
    fileAperti: "Open files",
    senzaOggetto: "(no subject)",
    senzaTesto: "(message without text)",
    da: "From", a: "To", cc: "Cc", data: "Date", formato: "Format", elencoAllegati: "Attachments",
    formati: { tnef: "winmail.dat (Outlook TNEF)", msg: "Outlook message (.msg)", eml: "standard email (.eml)" },
    riunione: "Meeting invitation",
    riunioneDal: (d) => `from ${d}`, riunioneAl: (d) => `to ${d}`, riunioneLuogo: (l) => `location: ${l}`,
    immagineEsterna: "[external image not loaded]",
    esterneHtml: (n) => `${plurale(n, "One external image was not loaded", `${n} external images were not loaded`)}, so that the sender cannot tell you opened the message.`,
    mostraEsterne: "Show them anyway",
    esterneMostrate: "External images were downloaded from the sender's websites.",
    erroreStampa: "Printing failed",
    nomeAllegato: (n) => `attachment-${n}`,
    messaggioAllegato: "attached message",
    allegatiZip: "attachments",
    av_rtfHtml: "The text was rebuilt from the RTF version of the message, which contains the original HTML.",
    av_rtf: "The text was taken from the RTF version of the message: the formatting may differ from the original.",
    av_troncato: "The file seems incomplete: it was read up to the point where it breaks off.",
    av_proprieta: "Some message properties could not be read.",
    av_allegatoVuoto: (p) => `Attachment ${p.n} (${p.nome || "no name"}) contains no data.`,
    av_allegatoIlleggibile: (p) => `Attachment ${p.nome} could not be read.`,
    av_contieneTnef: "The message contains a winmail.dat: open it from the list of attachments to see what is inside.",
    av_senzaDestinatari: "A winmail.dat usually does not list the recipients: they are in the email that contained it.",
    er_formato: "Unknown format: the file is not a winmail.dat, an Outlook .msg or an .eml.",
    er_tnef: "The file is not a valid winmail.dat.",
    er_msg: (d) => `The .msg file cannot be read: ${d}`,
    cosEtitolo: "What is a winmail.dat",
    cosEtesto: "When Outlook sends an email in RTF format to someone who does not use Outlook, it packs the text and the attachments into a single file, winmail.dat, that other email programs cannot open: this service opens it and extracts its contents.",
    cosEevitare: "To avoid it, you can ask the sender to set the HTML or plain text format in Outlook.",
    segnalaHtml: 'Please report bugs and suggestions to <a href="mailto:contact@joram.it">contact@joram.it</a>.',
    segnalaGithubHtml: (p) => `Please report bugs and suggestions to <a href="mailto:contact@joram.it">contact@joram.it</a> or <a href="${p.repo}/issues">on GitHub</a>.`,
    versione: "Version",
    licenzaHtml: (p) => `free software, GNU AGPL 3.0 license: <a href="${p.repo}">source code on GitHub</a> (report a problem <a href="${p.repo}/issues">on GitHub</a> or <a href="mailto:contact@joram.it">by email</a>)`,
    includeHtml: 'Includes msgreader and decompressrtf (kenjiuno), postal-mime, DOMPurify and fflate: <a href="LICENZE.txt">licenses</a>.',
  },

  es: {
    leggibilita: "Alta legibilidad",
    salta: "Ir al contenido",
    titoloPagina: "Ver y gestionar winmail.dat y otros formatos de correo poco comunes",
    descrizionePagina: "Abre archivos winmail.dat, mensajes .msg de Outlook y archivos .eml: lee el correo, descarga los adjuntos, guárdalo como .eml o en PDF. Todo en el navegador.",
    titolo: "Ver y gestionar winmail.dat y otros formatos de correo poco comunes",
    macTitolo: "Descarga la app para macOS",
    macNota: "Gratis · macOS 12 o posterior · Apple Silicon e Intel",
    macPrimaVoltaHtml: (p) => `<a href="${p.repo}/blob/main/README.es.md#instalarla-como-app">Cómo abrirla la primera vez</a>`,
    introHtml: "Abre los <b>winmail.dat</b> enviados por Outlook, los mensajes <b>.msg</b> y los <b>.eml</b>: lee el correo, descarga los adjuntos, guárdalo como <b>.eml</b> (se abre con cualquier programa de correo) o imprímelo en PDF.",
    zonaHtml: "Arrastra aquí el archivo, o <u>elígelo en tu ordenador</u>",
    zonaNota: "winmail.dat, ATT00001.dat, .msg, .eml",
    privacy: "El archivo lo lee tu navegador y no se envía al servidor. Las imágenes externas de los mensajes no se cargan, salvo que lo pidas.",
    lingua: "Idioma",
    salvaEml: "Guardar como .eml",
    stampa: "Imprimir o guardar en PDF",
    zip: "Descargar todos los adjuntos (.zip)",
    altro: "Abrir otro archivo",
    corpoTitolo: "Texto del mensaje",
    allegati: (n) => (n ? `Adjuntos (${n})` : "Sin adjuntos"),
    incorporate: (n) => `Imágenes incrustadas en el texto (${n})`,
    intestazioniOriginali: "Cabeceras originales",
    scarica: "Descargar",
    apri: "Abrir",
    file: "Archivo",
    fileAperti: "Archivos abiertos",
    senzaOggetto: "(sin asunto)",
    senzaTesto: "(mensaje sin texto)",
    da: "De", a: "Para", cc: "Cc", data: "Fecha", formato: "Formato", elencoAllegati: "Adjuntos",
    formati: { tnef: "winmail.dat (TNEF de Outlook)", msg: "mensaje de Outlook (.msg)", eml: "correo estándar (.eml)" },
    riunione: "Invitación a una reunión",
    riunioneDal: (d) => `desde el ${d}`, riunioneAl: (d) => `hasta el ${d}`, riunioneLuogo: (l) => `lugar: ${l}`,
    immagineEsterna: "[imagen externa no cargada]",
    esterneHtml: (n) => `${plurale(n, "No se ha cargado una imagen externa", `No se han cargado ${n} imágenes externas`)}, para que el remitente no sepa que has abierto el mensaje.`,
    mostraEsterne: "Mostrarlas de todos modos",
    esterneMostrate: "Las imágenes externas se han descargado de los sitios del remitente.",
    erroreStampa: "No se ha podido imprimir",
    nomeAllegato: (n) => `adjunto-${n}`,
    messaggioAllegato: "mensaje adjunto",
    allegatiZip: "adjuntos",
    av_rtfHtml: "El texto se ha reconstruido a partir de la versión RTF del mensaje, que contiene el HTML original.",
    av_rtf: "El texto se ha obtenido de la versión RTF del mensaje: el formato puede ser distinto del original.",
    av_troncato: "El archivo parece incompleto: se ha leído hasta el punto en que se interrumpe.",
    av_proprieta: "Algunas propiedades del mensaje no se pueden leer.",
    av_allegatoVuoto: (p) => `El adjunto ${p.n} (${p.nome || "sin nombre"}) no contiene datos.`,
    av_allegatoIlleggibile: (p) => `No se puede leer el adjunto ${p.nome}.`,
    av_contieneTnef: "El mensaje contiene un winmail.dat: ábrelo desde la lista de adjuntos para ver su contenido.",
    av_senzaDestinatari: "Un winmail.dat no suele incluir los destinatarios: están en el correo que lo contenía.",
    er_formato: "Formato no reconocido: el archivo no es un winmail.dat, un .msg de Outlook ni un .eml.",
    er_tnef: "El archivo no es un winmail.dat válido.",
    er_msg: (d) => `No se puede leer el archivo .msg: ${d}`,
    cosEtitolo: "Qué es un winmail.dat",
    cosEtesto: "Cuando Outlook envía un correo en formato RTF a quien no usa Outlook, pone el texto y los adjuntos en un único archivo, winmail.dat, que los demás programas de correo no saben abrir: este servicio lo abre y extrae su contenido.",
    cosEevitare: "Para evitarlo, puedes pedir a quien te escribe que configure en Outlook el formato HTML o texto sin formato.",
    segnalaHtml: 'Por favor, comunica errores y sugerencias a <a href="mailto:contact@joram.it">contact@joram.it</a>.',
    segnalaGithubHtml: (p) => `Por favor, comunica errores y sugerencias a <a href="mailto:contact@joram.it">contact@joram.it</a> o <a href="${p.repo}/issues">en GitHub</a>.`,
    versione: "Versión",
    licenzaHtml: (p) => `software libre, licencia GNU AGPL 3.0: <a href="${p.repo}">código fuente en GitHub</a> (informa de un problema <a href="${p.repo}/issues">en GitHub</a> o <a href="mailto:contact@joram.it">por correo</a>)`,
    includeHtml: 'Incluye msgreader y decompressrtf (kenjiuno), postal-mime, DOMPurify y fflate: <a href="LICENZE.txt">licencias</a>.',
  },
};

let lingua = "it";

export function linguaCorrente() { return lingua; }
export function locale() { return LOCALE[lingua]; }

export function t(chiave, ...arg) {
  const v = TESTI[lingua][chiave] ?? TESTI.it[chiave];
  if (v === undefined) return chiave;
  return typeof v === "function" ? v(...arg) : v;
}

/** Lingua iniziale: ?lang=, poi la scelta salvata, poi quella del browser, poi la predefinita. */
export function scegliLingua(predefinita) {
  const valida = (x) => (x && LINGUE.includes(x) ? x : null);
  let scelta = null;
  try { scelta = valida(new URL(location.href).searchParams.get("lang")); } catch { /* */ }
  if (!scelta) { try { scelta = valida(localStorage.getItem("winmail.lingua")); } catch { /* */ } }
  if (!scelta) {
    for (const l of navigator.languages || [navigator.language || ""]) {
      scelta = valida(String(l).slice(0, 2).toLowerCase());
      if (scelta) break;
    }
  }
  lingua = scelta || valida(predefinita) || "it";
  return lingua;
}

export function impostaLingua(l) {
  if (!LINGUE.includes(l)) return;
  lingua = l;
  try { localStorage.setItem("winmail.lingua", l); } catch { /* */ }
}

/** Testi fissi della pagina: [data-i18n] (testo) e [data-i18n-html] (markup del dizionario). */
export function traduciPagina(parametri = {}) {
  document.documentElement.lang = lingua;
  document.title = t("titoloPagina") + (parametri.suffissoTitolo || "");
  document.querySelector('meta[name="description"]')?.setAttribute("content", t("descrizionePagina"));
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n, parametri);
  for (const el of document.querySelectorAll("[data-i18n-html]")) el.innerHTML = t(el.dataset.i18nHtml, parametri);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria, parametri));
  for (const el of document.querySelectorAll("[data-lingua]")) {
    if (el.dataset.lingua === lingua) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current");
  }
}
