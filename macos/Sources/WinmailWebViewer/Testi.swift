// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Testi dell'app (menu e pannelli) in italiano, inglese e spagnolo, secondo la lingua del sistema.
// La pagina sceglie la sua lingua da sola, allo stesso modo.

import Foundation

enum Testi {
    private static let lingua: String = {
        for l in Locale.preferredLanguages {
            let codice = String(l.prefix(2)).lowercased()
            if ["it", "en", "es"].contains(codice) { return codice }
        }
        return "en"
    }()

    private static func t(_ it: String, _ en: String, _ es: String) -> String {
        switch lingua {
        case "it": return it
        case "es": return es
        default: return en
        }
    }

    static let nomeApp = "Winmail WebViewer"
    static var informazioni: String { t("Informazioni su \(nomeApp)", "About \(nomeApp)", "Acerca de \(nomeApp)") }
    static var nascondi: String { t("Nascondi \(nomeApp)", "Hide \(nomeApp)", "Ocultar \(nomeApp)") }
    static var nascondiAltre: String { t("Nascondi altre", "Hide Others", "Ocultar otros") }
    static var mostraTutte: String { t("Mostra tutte", "Show All", "Mostrar todo") }
    static var esci: String { t("Esci da \(nomeApp)", "Quit \(nomeApp)", "Salir de \(nomeApp)") }
    static var archivio: String { t("Archivio", "File", "Archivo") }
    static var nuovaFinestra: String { t("Nuova finestra", "New Window", "Nueva ventana") }
    static var apri: String { t("Apri…", "Open…", "Abrir…") }
    static var chiudi: String { t("Chiudi", "Close", "Cerrar") }
    static var stampa: String { t("Stampa…", "Print…", "Imprimir…") }
    static var composizione: String { t("Composizione", "Edit", "Edición") }
    static var annulla: String { t("Annulla", "Undo", "Deshacer") }
    static var ripeti: String { t("Ripeti", "Redo", "Rehacer") }
    static var taglia: String { t("Taglia", "Cut", "Cortar") }
    static var copia: String { t("Copia", "Copy", "Copiar") }
    static var incolla: String { t("Incolla", "Paste", "Pegar") }
    static var selezionaTutto: String { t("Seleziona tutto", "Select All", "Seleccionar todo") }
    static var vista: String { t("Vista", "View", "Visualización") }
    static var ingrandisci: String { t("Ingrandisci", "Zoom In", "Ampliar") }
    static var rimpicciolisci: String { t("Rimpicciolisci", "Zoom Out", "Reducir") }
    static var dimensioneReale: String { t("Dimensioni reali", "Actual Size", "Tamaño real") }
    static var schermoIntero: String { t("Entra in modalità a tutto schermo", "Enter Full Screen", "Pantalla completa") }
    static var finestraMenu: String { t("Finestra", "Window", "Ventana") }
    static var contrai: String { t("Contrai", "Minimize", "Minimizar") }
    static var zoom: String { t("Zoom", "Zoom", "Zoom") }
    static var portaInPrimoPiano: String { t("Porta tutto in primo piano", "Bring All to Front", "Traer todo al frente") }
    static var aiuto: String { t("Aiuto", "Help", "Ayuda") }
    static var progetto: String { t("Progetto su GitHub", "Project on GitHub", "Proyecto en GitHub") }
    static var versioneWeb: String { t("Versione web", "Web version", "Versión web") }
    static var scegliFile: String {
        t("Scegli un file winmail.dat, .msg o .eml", "Choose a winmail.dat, .msg or .eml file", "Elige un archivo winmail.dat, .msg o .eml")
    }
}
