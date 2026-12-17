// Visualizza e gestisci winmail.dat e altri formati anomali — Copyright (C) 2026 Joram Marino
// SPDX-License-Identifier: AGPL-3.0-or-later
// Applica l'alta leggibilità prima che la pagina venga disegnata (la scelta resta nel browser).
try { if (localStorage.getItem("winmail-leggibile") === "1") document.documentElement.classList.add("leggibile"); } catch (e) { /* */ }
