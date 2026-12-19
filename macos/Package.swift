// swift-tools-version:5.9
// winmail-webviewer per macOS — Copyright (C) 2026 Joram Marino — SPDX-License-Identifier: AGPL-3.0-or-later
// Si compila con macos/crea-app.sh, che costruisce anche la pagina web e assembla l'app.
import PackageDescription

let package = Package(
    name: "WinmailWebViewer",
    platforms: [.macOS(.v12)],
    targets: [
        .executableTarget(
            name: "WinmailWebViewer",
            path: "Sources/WinmailWebViewer",
            linkerSettings: [.linkedFramework("AppKit"), .linkedFramework("WebKit")]
        ),
    ]
)
