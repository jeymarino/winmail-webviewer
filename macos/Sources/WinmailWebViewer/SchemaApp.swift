// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Indirizzi winmail://app/…: la pagina web contenuta nell'app (Contents/Resources/web) e, sotto
// winmail://app/__file/<chiave>, i file da aprire, letti dal disco una sola volta.
// Uno schema proprio, invece di file://, dà alla pagina un'origine vera: i moduli JavaScript,
// fetch() e la Content-Security-Policy della pagina funzionano come sul web.

import Foundation
import WebKit

final class SchemaApp: NSObject, WKURLSchemeHandler {
    static let nome = "winmail"
    static let pagina = URL(string: "winmail://app/index.html")!

    private var daServire: [String: URL] = [:]

    /// Registra un file da aprire e restituisce l'indirizzo con cui la pagina lo leggerà.
    func registra(_ file: URL) -> URL {
        let chiave = UUID().uuidString
        daServire[chiave] = file
        return URL(string: "winmail://app/__file/\(chiave)")!
    }

    func webView(_ webView: WKWebView, start compito: WKURLSchemeTask) {
        guard let url = compito.request.url else {
            compito.didFailWithError(URLError(.badURL))
            return
        }
        var percorso = url.path
        if percorso.hasPrefix("/__file/") {
            let chiave = String(percorso.dropFirst("/__file/".count))
            guard let file = daServire.removeValue(forKey: chiave), let dati = try? Data(contentsOf: file) else {
                rispondi(compito, url: url, stato: 404, dati: Data(), tipo: "text/plain")
                return
            }
            rispondi(compito, url: url, stato: 200, dati: dati, tipo: "application/octet-stream")
            return
        }
        if percorso.isEmpty || percorso == "/" { percorso = "/index.html" }
        guard let radice = Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true).standardizedFileURL else {
            rispondi(compito, url: url, stato: 500, dati: Data(), tipo: "text/plain")
            return
        }
        let file = radice.appendingPathComponent(String(percorso.dropFirst())).standardizedFileURL
        // niente percorsi che escono dalla cartella della pagina
        guard file.path.hasPrefix(radice.path + "/"), let dati = try? Data(contentsOf: file) else {
            rispondi(compito, url: url, stato: 404, dati: Data(), tipo: "text/plain")
            return
        }
        rispondi(compito, url: url, stato: 200, dati: dati, tipo: Self.tipo(file.pathExtension))
    }

    func webView(_ webView: WKWebView, stop compito: WKURLSchemeTask) {
        // le risposte sono immediate: non c'è nulla da interrompere
    }

    private func rispondi(_ compito: WKURLSchemeTask, url: URL, stato: Int, dati: Data, tipo: String) {
        let intestazioni = [
            "Content-Type": tipo,
            "Content-Length": String(dati.count),
            "Cache-Control": "no-store",
        ]
        guard let risposta = HTTPURLResponse(url: url, statusCode: stato, httpVersion: "HTTP/1.1", headerFields: intestazioni) else {
            compito.didFailWithError(URLError(.cannotParseResponse))
            return
        }
        compito.didReceive(risposta)
        compito.didReceive(dati)
        compito.didFinish()
    }

    private static func tipo(_ estensione: String) -> String {
        switch estensione.lowercased() {
        case "html": return "text/html; charset=utf-8"
        case "js", "mjs": return "text/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "svg": return "image/svg+xml"
        case "png": return "image/png"
        case "woff2": return "font/woff2"
        case "json", "webmanifest": return "application/json"
        case "txt": return "text/plain; charset=utf-8"
        case "zip": return "application/zip"
        default: return "application/octet-stream"
        }
    }
}
