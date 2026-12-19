// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Stampa del messaggio: la pagina prepara l'HTML da stampare (intestazioni e corpo), l'app lo
// carica in un WKWebView non visibile e apre la finestra di stampa del Mac, da cui si può anche
// salvare in PDF. La stampa del browser (window.print) dentro un WKWebView non è disponibile.

import AppKit
import WebKit

final class Stampa: NSObject, WKNavigationDelegate {
    private let web: WKWebView
    private let titolo: String
    private weak var finestra: NSWindow?
    private let allaFine: (Stampa) -> Void

    init(html: String, titolo: String, finestra: NSWindow, allaFine: @escaping (Stampa) -> Void) {
        let configurazione = WKWebViewConfiguration()
        // il contenuto del messaggio non ha bisogno di script
        configurazione.defaultWebpagePreferences.allowsContentJavaScript = false
        web = WKWebView(frame: NSRect(x: 0, y: 0, width: 800, height: 1000), configuration: configurazione)
        self.titolo = titolo
        self.finestra = finestra
        self.allaFine = allaFine
        super.init()
        web.navigationDelegate = self
        // per stampare, il WebView deve stare in una finestra: lo mettiamo sotto la pagina, invisibile
        web.alphaValue = 0
        finestra.contentView?.addSubview(web, positioned: .below, relativeTo: nil)
        web.loadHTMLString(html, baseURL: nil)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard let finestra else { fine(); return }
        let info = (NSPrintInfo.shared.copy() as? NSPrintInfo) ?? NSPrintInfo()
        info.isHorizontallyCentered = false
        info.isVerticallyCentered = false
        info.topMargin = 36
        info.bottomMargin = 36
        info.leftMargin = 36
        info.rightMargin = 36
        let operazione = web.printOperation(with: info)
        operazione.jobTitle = titolo
        operazione.showsPrintPanel = true
        operazione.showsProgressPanel = true
        // senza una dimensione esplicita WebKit può produrre pagine vuote
        operazione.view?.frame = web.bounds
        operazione.runModal(for: finestra, delegate: self,
                            didRun: #selector(stampaFinita(_:riuscita:contesto:)), contextInfo: nil)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        fine()
    }

    @objc private func stampaFinita(_ operazione: NSPrintOperation, riuscita: Bool, contesto: UnsafeMutableRawPointer?) {
        fine()
    }

    private func fine() {
        web.removeFromSuperview()
        allaFine(self)
    }
}
