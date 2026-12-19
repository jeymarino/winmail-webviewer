// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Una finestra con la pagina di winmail-webviewer. La pagina e l'app si parlano così:
//  - app → pagina: window.winmailApri(indirizzo, nome), con un indirizzo winmail://app/__file/…
//    che SchemaApp serve leggendo il file dal disco;
//  - pagina → app: window.webkit.messageHandlers.winmail.postMessage({azione, …}) con
//    «pronta», «aperto» (file aperto dalla pagina), «salva» (finestra Salva) e «stampa».

import AppKit
import WebKit

final class Finestra: NSObject, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    let finestra: NSWindow
    let web: WKWebView
    private let schema = SchemaApp()
    private let quandoChiusa: (Finestra) -> Void
    private var pronta = false
    private var daConsegnare: URL?
    private var stampe: [Stampa] = []
    /// Nessun file aperto: la finestra si può riusare per il prossimo file dal Finder.
    private(set) var vuota = true

    init(quandoChiusa: @escaping (Finestra) -> Void) {
        self.quandoChiusa = quandoChiusa
        let configurazione = WKWebViewConfiguration()
        configurazione.setURLSchemeHandler(schema, forURLScheme: SchemaApp.nome)
        let contenuti = WKUserContentController()
        configurazione.userContentController = contenuti
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1100, height: 820), configuration: configurazione)
        finestra = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1100, height: 820),
            styleMask: [.titled, .closable, .miniaturizable, .resizable],
            backing: .buffered,
            defer: false
        )
        super.init()
        // il gestore dei messaggi è trattenuto da WebKit: un intermediario debole evita un ciclo
        contenuti.add(IntermediarioDebole(self), name: "winmail")
        web.navigationDelegate = self
        web.uiDelegate = self
        web.allowsMagnification = true
        finestra.contentView = web
        finestra.delegate = self
        finestra.title = Testi.nomeApp
        finestra.isReleasedWhenClosed = false
        finestra.minSize = NSSize(width: 480, height: 400)
        finestra.center()
        web.load(URLRequest(url: SchemaApp.pagina))
    }

    func mostra() {
        finestra.makeKeyAndOrderFront(nil)
    }

    /// Apre un file: lo consegna alla pagina appena è pronta.
    func apri(_ url: URL) {
        vuota = false
        finestra.representedURL = url
        finestra.title = url.lastPathComponent
        NSDocumentController.shared.noteNewRecentDocumentURL(url)
        if pronta { consegna(url) } else { daConsegnare = url }
    }

    private func consegna(_ url: URL) {
        let indirizzo = schema.registra(url)
        let js = "window.winmailApri && window.winmailApri(\(Self.json(indirizzo.absoluteString)), \(Self.json(url.lastPathComponent)))"
        web.evaluateJavaScript(js, completionHandler: nil)
    }

    private static func json(_ s: String) -> String {
        guard let dati = try? JSONEncoder().encode(s), let testo = String(data: dati, encoding: .utf8) else { return "\"\"" }
        return testo
    }

    // MARK: - messaggi dalla pagina

    func userContentController(_ controller: WKUserContentController, didReceive messaggio: WKScriptMessage) {
        guard let corpo = messaggio.body as? [String: Any], let azione = corpo["azione"] as? String else { return }
        switch azione {
        case "pronta":
            pronta = true
            if let url = daConsegnare {
                daConsegnare = nil
                consegna(url)
            }
        case "aperto":
            vuota = false
            let oggetto = (corpo["oggetto"] as? String) ?? ""
            let nome = (corpo["nome"] as? String) ?? ""
            finestra.title = oggetto.isEmpty ? nome : oggetto
            if !nome.isEmpty && finestra.representedURL?.lastPathComponent != nome {
                finestra.representedURL = nil
            }
        case "salva":
            guard let base64 = corpo["base64"] as? String, let dati = Data(base64Encoded: base64) else { return }
            salva(dati, nome: (corpo["nome"] as? String) ?? "allegato")
        case "stampa":
            guard let html = corpo["html"] as? String else { return }
            stampa(html, titolo: (corpo["titolo"] as? String) ?? Testi.nomeApp)
        default:
            break
        }
    }

    private func salva(_ dati: Data, nome: String) {
        let pannello = NSSavePanel()
        pannello.nameFieldStringValue = nome
        pannello.canCreateDirectories = true
        pannello.isExtensionHidden = false
        pannello.beginSheetModal(for: finestra) { [weak self] risposta in
            guard risposta == .OK, let url = pannello.url, let self else { return }
            do {
                try dati.write(to: url, options: .atomic)
            } catch {
                NSAlert(error: error).beginSheetModal(for: self.finestra, completionHandler: nil)
            }
        }
    }

    private func stampa(_ html: String, titolo: String) {
        let s = Stampa(html: html, titolo: titolo, finestra: finestra) { [weak self] fatta in
            self?.stampe.removeAll { $0 === fatta }
        }
        stampe.append(s)
    }

    // MARK: - menu

    @objc func stampaMessaggio(_ sender: Any?) {
        web.evaluateJavaScript("(() => { const b = document.querySelector('#stampa'); if (b && b.offsetParent) b.click(); })()", completionHandler: nil)
    }

    @objc func ingrandisci(_ sender: Any?) { web.pageZoom = min(web.pageZoom + 0.1, 3) }
    @objc func rimpicciolisci(_ sender: Any?) { web.pageZoom = max(web.pageZoom - 0.1, 0.5) }
    @objc func dimensioneReale(_ sender: Any?) { web.pageZoom = 1 }

    // MARK: - navigazione: le pagine esterne si aprono nel browser

    func webView(_ webView: WKWebView, decidePolicyFor azione: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = azione.request.url, let tipo = url.scheme?.lowercased() else {
            decisionHandler(.allow)
            return
        }
        if ["http", "https", "mailto"].contains(tipo) {
            NSWorkspace.shared.open(url)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    /// Link con target="_blank": si aprono nel browser predefinito.
    func webView(_ webView: WKWebView, createWebViewWith configurazione: WKWebViewConfiguration,
                 for azione: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = azione.request.url, ["http", "https", "mailto"].contains(url.scheme?.lowercased() ?? "") {
            NSWorkspace.shared.open(url)
        }
        return nil
    }

    /// <input type="file"> della pagina.
    func webView(_ webView: WKWebView, runOpenPanelWith parametri: WKOpenPanelParameters,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping ([URL]?) -> Void) {
        let pannello = NSOpenPanel()
        pannello.allowsMultipleSelection = parametri.allowsMultipleSelection
        pannello.canChooseDirectories = false
        pannello.canChooseFiles = true
        pannello.beginSheetModal(for: finestra) { risposta in
            completionHandler(risposta == .OK ? pannello.urls : nil)
        }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage messaggio: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        let avviso = NSAlert()
        avviso.messageText = messaggio
        avviso.beginSheetModal(for: finestra) { _ in completionHandler() }
    }

    /// Se il processo della pagina termina (memoria, errore), la si ricarica.
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        pronta = false
        webView.load(URLRequest(url: SchemaApp.pagina))
    }

    // MARK: - finestra

    func windowWillClose(_ notification: Notification) {
        quandoChiusa(self)
    }
}

/// Intermediario con riferimento debole per WKUserContentController, che trattiene i gestori.
final class IntermediarioDebole: NSObject, WKScriptMessageHandler {
    private weak var destinatario: WKScriptMessageHandler?

    init(_ destinatario: WKScriptMessageHandler) {
        self.destinatario = destinatario
    }

    func userContentController(_ controller: WKUserContentController, didReceive messaggio: WKScriptMessage) {
        destinatario?.userContentController(controller, didReceive: messaggio)
    }
}
