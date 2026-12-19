# winmail-webviewer

**English** · [Italiano](README.it.md) · [Español](README.es.md)

Open **winmail.dat** files (Outlook TNEF), Outlook **.msg** messages and **.eml** files directly in
your browser: read the email, download the attachments one by one or as a zip, save the message as a
standard **.eml** that any email program can open, or print it to PDF.

**Use it online: https://jeymarino.github.io/winmail-webviewer/**

## Why

When Outlook sends an email in RTF format to someone who does not use Outlook, it packs the text and
the attachments into a single file, `winmail.dat`, that other email programs cannot open. This page
opens it and extracts what is inside.

## Privacy and security

- Everything happens in your browser: files are never uploaded anywhere. The page works as a set of
  static files, with no server-side code.
- The message is cleaned (DOMPurify) and shown in an isolated frame, without scripts or forms.
- External images are not loaded, so the sender cannot tell you opened the message, unless you ask
  for them (https only).

## Features

- winmail.dat, `.msg` and `.eml`, also nested in each other (an `.eml` with a winmail.dat attached,
  a `.msg` inside a `.msg`).
- Body taken from the HTML version, from the compressed RTF (rebuilding the original HTML when
  Outlook encapsulated it), or from plain text; code pages of non-Unicode messages.
- Embedded images, meeting invitations (start, end, location), original headers.
- Interface in Italian, English and Spanish; high-legibility mode (OpenDyslexic, more spacing).

## Install it as an app

- **Chrome or Edge (Windows, macOS, Linux, ChromeOS):** open the page and choose *Install*
  (the icon in the address bar, or the browser menu). The installed app works offline and appears
  in *Open with* for `.dat`, `.msg` and `.eml` files.
- **macOS app:** download `Winmail-WebViewer-<version>.dmg` from the
  [releases](https://github.com/jeymarino/winmail-webviewer/releases), drag the app to Applications
  and use *Open with* (or set it as the default app for winmail.dat files). It is a small native
  app (macOS 12 or later, Apple Silicon and Intel) that contains this same page: it works offline,
  saves with the Mac *Save* dialog and prints with the Mac print dialog (including *Save as PDF*).
  The app is not signed with an Apple Developer ID, so macOS blocks it the first time: open it
  once, then go to *System Settings › Privacy & Security* and click *Open Anyway* (on macOS 14 and
  earlier, Control-click the app and choose *Open*). Alternatively, in Terminal:
  `xattr -dr com.apple.quarantine "/Applications/Winmail WebViewer.app"`.
  Its source code is in `macos/`; `bash macos/crea-app.sh` builds it on a Mac with Xcode, and the
  `macos.yml` workflow builds it for every release (and signs and notarises it, if the signing
  secrets described in the workflow are set).

## Build

Node.js 22:

```sh
npm ci
npm run build        # public page in dist/
```

`dist/` can be served by any static web server. The `.github/workflows/pages.yml` workflow publishes
it on GitHub Pages at every push to `main`.

## License

Copyright (C) 2026 Joram Marino.

This program is free software: you can redistribute it and/or modify it under the terms of the GNU
Affero General Public License as published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version. It is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
PARTICULAR PURPOSE. See the [GNU Affero General Public License](LICENSE).

Every build includes `sorgenti.zip`, the complete source code with the bundled third-party packages,
next to the page.

Third-party components: msgreader and decompressrtf by kenjiuno (Apache-2.0, BSD-2-Clause),
postal-mime (MIT-0), DOMPurify (MPL-2.0 or Apache-2.0), fflate (MIT) and their dependencies; fonts
Atkinson Hyperlegible (Braille Institute of America) and OpenDyslexic (Abbie Gonzalez), SIL OFL 1.1.
The license texts are in `LICENZE.txt` of each build.

Bugs and suggestions: [issues](https://github.com/jeymarino/winmail-webviewer/issues) or contact@joram.it.
