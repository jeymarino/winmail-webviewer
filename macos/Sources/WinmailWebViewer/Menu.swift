// winmail-webviewer per macOS
// Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Barra dei menu. Le azioni con destinatario nil percorrono la catena dei responder:
// finestra attiva → suo delegato (Finestra) → NSApplication → delegato dell'app (Applicazione).

import AppKit

enum Menu {
    static func crea() -> NSMenu {
        let barra = NSMenu()

        let app = sottomenu(barra, Testi.nomeApp)
        app.addItem(voce(Testi.informazioni, #selector(NSApplication.orderFrontStandardAboutPanel(_:))))
        app.addItem(.separator())
        app.addItem(voce(Testi.nascondi, #selector(NSApplication.hide(_:)), "h"))
        let altre = voce(Testi.nascondiAltre, #selector(NSApplication.hideOtherApplications(_:)), "h")
        altre.keyEquivalentModifierMask = [.command, .option]
        app.addItem(altre)
        app.addItem(voce(Testi.mostraTutte, #selector(NSApplication.unhideAllApplications(_:))))
        app.addItem(.separator())
        app.addItem(voce(Testi.esci, #selector(NSApplication.terminate(_:)), "q"))

        let archivio = sottomenu(barra, Testi.archivio)
        archivio.addItem(voce(Testi.nuovaFinestra, #selector(Applicazione.nuovaFinestraVuota(_:)), "n"))
        archivio.addItem(voce(Testi.apri, #selector(Applicazione.apriDocumento(_:)), "o"))
        archivio.addItem(.separator())
        archivio.addItem(voce(Testi.chiudi, #selector(NSWindow.performClose(_:)), "w"))
        archivio.addItem(.separator())
        archivio.addItem(voce(Testi.stampa, #selector(Finestra.stampaMessaggio(_:)), "p"))

        let modifica = sottomenu(barra, Testi.composizione)
        modifica.addItem(voce(Testi.annulla, Selector(("undo:")), "z"))
        let ripeti = voce(Testi.ripeti, Selector(("redo:")), "z")
        ripeti.keyEquivalentModifierMask = [.command, .shift]
        modifica.addItem(ripeti)
        modifica.addItem(.separator())
        modifica.addItem(voce(Testi.taglia, #selector(NSText.cut(_:)), "x"))
        modifica.addItem(voce(Testi.copia, #selector(NSText.copy(_:)), "c"))
        modifica.addItem(voce(Testi.incolla, #selector(NSText.paste(_:)), "v"))
        modifica.addItem(voce(Testi.selezionaTutto, #selector(NSText.selectAll(_:)), "a"))

        let vista = sottomenu(barra, Testi.vista)
        vista.addItem(voce(Testi.dimensioneReale, #selector(Finestra.dimensioneReale(_:)), "0"))
        vista.addItem(voce(Testi.ingrandisci, #selector(Finestra.ingrandisci(_:)), "+"))
        vista.addItem(voce(Testi.rimpicciolisci, #selector(Finestra.rimpicciolisci(_:)), "-"))
        vista.addItem(.separator())
        let schermo = voce(Testi.schermoIntero, #selector(NSWindow.toggleFullScreen(_:)), "f")
        schermo.keyEquivalentModifierMask = [.command, .control]
        vista.addItem(schermo)

        let finestra = sottomenu(barra, Testi.finestraMenu)
        finestra.addItem(voce(Testi.contrai, #selector(NSWindow.performMiniaturize(_:)), "m"))
        finestra.addItem(voce(Testi.zoom, #selector(NSWindow.performZoom(_:))))
        finestra.addItem(.separator())
        finestra.addItem(voce(Testi.portaInPrimoPiano, #selector(NSApplication.arrangeInFront(_:))))
        NSApp.windowsMenu = finestra

        let aiuto = sottomenu(barra, Testi.aiuto)
        aiuto.addItem(voce(Testi.versioneWeb, #selector(Applicazione.mostraVersioneWeb(_:))))
        aiuto.addItem(voce(Testi.progetto, #selector(Applicazione.mostraProgetto(_:))))
        NSApp.helpMenu = aiuto

        return barra
    }

    private static func sottomenu(_ barra: NSMenu, _ titolo: String) -> NSMenu {
        let voce = NSMenuItem(title: titolo, action: nil, keyEquivalent: "")
        let menu = NSMenu(title: titolo)
        voce.submenu = menu
        barra.addItem(voce)
        return menu
    }

    private static func voce(_ titolo: String, _ azione: Selector, _ tasto: String = "") -> NSMenuItem {
        NSMenuItem(title: titolo, action: azione, keyEquivalent: tasto)
    }
}
