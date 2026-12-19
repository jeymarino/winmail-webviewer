// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// L'app: una finestra per ogni file aperto, ciascuna con un WKWebView che mostra la pagina di
// winmail-webviewer contenuta nell'app (Contents/Resources/web), senza bisogno di rete.
// I file arrivano dal Finder («Apri con», doppio clic, trascinamento sull'icona nel Dock)
// o dal menu Archivio › Apri.

import AppKit

@main
final class Applicazione: NSObject, NSApplicationDelegate {
    /// NSApplication tiene il delegato con un riferimento debole: lo conserviamo qui.
    private static var istanza: Applicazione?

    static func main() {
        let app = NSApplication.shared
        let delegato = Applicazione()
        istanza = delegato
        app.delegate = delegato
        app.setActivationPolicy(.regular)
        app.run()
    }

    private var finestre: [Finestra] = []
    private var inAttesa: [URL] = []
    private var avviata = false

    func applicationWillFinishLaunching(_ notification: Notification) {
        NSApp.mainMenu = Menu.crea()
    }

    func applicationDidFinishLaunching(_ notification: Notification) {
        avviata = true
        if inAttesa.isEmpty {
            nuovaFinestra(nil)
        } else {
            inAttesa.forEach { apri($0) }
            inAttesa.removeAll()
        }
        NSApp.activate(ignoringOtherApps: true)
    }

    /// File aperti dal Finder o trascinati sull'icona; all'avvio possono arrivare prima della fine del lancio.
    func application(_ application: NSApplication, open urls: [URL]) {
        if avviata {
            urls.forEach { apri($0) }
        } else {
            inAttesa.append(contentsOf: urls)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if !flag { nuovaFinestra(nil) }
        return true
    }

    func applicationSupportsSecureRestorableState(_ app: NSApplication) -> Bool { true }

    // MARK: - finestre

    /// Apre il file in una finestra ancora vuota, se c'è, altrimenti in una nuova.
    func apri(_ url: URL) {
        if let vuota = finestre.first(where: { $0.vuota }) {
            vuota.apri(url)
            vuota.mostra()
        } else {
            nuovaFinestra(url)
        }
    }

    @discardableResult
    func nuovaFinestra(_ url: URL?) -> Finestra {
        let f = Finestra { [weak self] chiusa in
            self?.finestre.removeAll { $0 === chiusa }
        }
        finestre.append(f)
        if let url { f.apri(url) }
        f.mostra()
        return f
    }

    // MARK: - azioni del menu (arrivano qui attraverso la catena dei responder)

    @objc func apriDocumento(_ sender: Any?) {
        let pannello = NSOpenPanel()
        pannello.allowsMultipleSelection = true
        pannello.canChooseDirectories = false
        pannello.canChooseFiles = true
        pannello.message = Testi.scegliFile
        if pannello.runModal() == .OK {
            pannello.urls.forEach { apri($0) }
        }
    }

    @objc func nuovaFinestraVuota(_ sender: Any?) {
        nuovaFinestra(nil)
    }

    @objc func mostraProgetto(_ sender: Any?) {
        if let url = URL(string: "https://github.com/jeymarino/winmail-webviewer") {
            NSWorkspace.shared.open(url)
        }
    }

    @objc func mostraVersioneWeb(_ sender: Any?) {
        if let url = URL(string: "https://jeymarino.github.io/winmail-webviewer/") {
            NSWorkspace.shared.open(url)
        }
    }
}
