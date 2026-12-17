# winmail-webviewer

[English](README.md) · [Italiano](README.it.md) · **Español**

Abre archivos **winmail.dat** (TNEF de Outlook), mensajes **.msg** de Outlook y archivos **.eml**
directamente en el navegador: lee el correo, descarga los adjuntos uno a uno o en un zip, guarda el
mensaje como **.eml** estándar (se abre con cualquier programa de correo) o imprímelo en PDF.

**Úsala en línea: https://jeymarino.github.io/winmail-webviewer/**

## Por qué

Cuando Outlook envía un correo en formato RTF a quien no usa Outlook, pone el texto y los adjuntos en
un único archivo, `winmail.dat`, que los demás programas de correo no saben abrir. Esta página lo abre
y extrae su contenido.

## Privacidad y seguridad

- Todo ocurre en el navegador: los archivos nunca se envían a ningún sitio. La página está hecha solo
  de archivos estáticos, sin código en el servidor.
- El mensaje se limpia (DOMPurify) y se muestra en un marco aislado, sin scripts ni formularios.
- Las imágenes externas no se cargan, para que el remitente no sepa que has abierto el mensaje,
  salvo que lo pidas (solo https).

## Funciones

- winmail.dat, `.msg` y `.eml`, también uno dentro de otro (un `.eml` con un winmail.dat adjunto,
  un `.msg` dentro de un `.msg`).
- Texto de la versión HTML, del RTF comprimido (reconstruyendo el HTML original cuando Outlook lo
  encapsuló) o del texto sin formato; páginas de códigos de los mensajes no Unicode.
- Imágenes incrustadas, invitaciones a reuniones (inicio, fin, lugar), cabeceras originales.
- Interfaz en italiano, inglés y español; modo de alta legibilidad (OpenDyslexic, más espacio).

## Compilar

Node.js 22:

```sh
npm ci
npm run build        # página pública en dist/
```

`dist/` se puede publicar con cualquier servidor web estático. El flujo `.github/workflows/pages.yml`
la publica en GitHub Pages en cada push a `main`.

## Licencia

Copyright (C) 2026 Joram Marino.

Este programa es software libre: puedes redistribuirlo y/o modificarlo según los términos de la GNU
Affero General Public License publicada por la Free Software Foundation, versión 3 de la licencia o
(a tu elección) cualquier versión posterior. Se distribuye con la esperanza de que sea útil, pero SIN
NINGUNA GARANTÍA; ni siquiera la garantía implícita de COMERCIABILIDAD o IDONEIDAD PARA UN PROPÓSITO
PARTICULAR. Consulta la [GNU Affero General Public License](LICENSE).

Cada compilación incluye `sorgenti.zip`, el código fuente completo con los paquetes de terceros
incluidos, junto a la página.

Componentes de terceros: msgreader y decompressrtf de kenjiuno (Apache-2.0, BSD-2-Clause),
postal-mime (MIT-0), DOMPurify (MPL-2.0 o Apache-2.0), fflate (MIT) y sus dependencias; tipografías
Atkinson Hyperlegible (Braille Institute of America) y OpenDyslexic (Abbie Gonzalez), SIL OFL 1.1.
Los textos de las licencias están en `LICENZE.txt` de cada compilación.

Errores y sugerencias: [incidencias](https://github.com/jeymarino/winmail-webviewer/issues) o contact@joram.it.
