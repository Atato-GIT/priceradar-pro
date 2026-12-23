# Precios Radar Pro / PriceRadar Pro (`v1.1.0-beta.1`)

**Firefox Add-ons (AMO — Public `v1.0.0`):** https://addons.mozilla.org/es-ES/firefox/addon/precios-radar-pro/  
**Gecko Add-on ID:** `priceradar-pro@atato.dev`  
**Manifest:** Manifest V3 (`version: "1.0.99"`, `version_name: "1.1.0 Beta 1"`, `strict_min_version: "142.0"`)  
**License:** [GNU General Public License v3.0 (GPL-3.0-or-later)](LICENSE)  
**Privacy:** 100% local — zero telemetry, zero external requests (`connect-src 'self'`, `data_collection_permissions.required: ["none"]`). See [PRIVACY.md](PRIVACY.md).

> Independent productivity tool developed by **Atato**. Not affiliated with, sponsored by, or endorsed by Booking.com B.V. or Booking Holdings Inc.

---

## Español

**Precios Radar Pro** es una extensión **100 % local** para Firefox diseñada para coordinar búsquedas públicas en Booking.com dentro de **Grupos de Pestañas**, calcular tarifas sugeridas de forma reproducible y gestionar bóvedas cifradas sin enviar ningún dato fuera del navegador.

### Funciones principales
- **Sincronización en cascada (1N y 2N):** Actualiza fechas `checkin`/`checkout` en todas las pestañas de un Grupo de Pestañas mediante cola progresiva (máx. 2 en paralelo), guardia anti-desfase y atajos (`Alt+Shift+←/→/↑/↓`).
- **Motor de precios con Guardia `#2/#3` y tope `2N ≤ 1N`:** Reglas globales o por zona, suelos mínimos, festivos, suavizado de tarifa plana, extrapolación automática en tramos superiores sin competencia local (`📈 Est.`) y tope estricto por noche en estancias de 2N frente a 1N.
- **Protección de 3 capas fuera de zona:** Excluye resultados añadidos por Booking.com fuera del destino buscado combinando el límite del encabezado de resultados (ajustado por `offset`), separadores DOM multilingües y distancia referenciada al destino (incluyendo contracciones `"del ..."`).
- **Paridad de filtros y posibles propios:** Detecta diferencias de filtros/orden (`nflt` / `order`) respecto a la pestaña maestra con propagación en 1 clic, y alerta sobre anuncios que coincidan con tus patrones de marca propios.
- **Copiado directo para Excel / LibreOffice Calc:** Exporta columnas completas (incluyendo pestañas suspendidas) desde la interfaz, `Alt+Shift+C` o el botón directo `📋 Copiar ahora` del aviso flotante, con notificaciones nativas opcionales.
- **Resaltado visual y selector en página:** Marca alojamientos propios y frases clave (coincidencia multinodo) en `/searchresults*` y `/hotel/*`, con insignia de líder `#1/#2/#3`, distancia y comparativa 1N vs 2N.
- **Bóveda local cifrada y estadísticas:** Guarda/restaura Grupos de Pestañas en modo suspendido (0 RAM), exporta respaldos JSON con SHA-256 o cifrados con **AES-256-GCM (PBKDF2-SHA256)** y consulta estadísticas locales por fecha/zona con exportación CSV UTF-8 BOM.
- **Accesibilidad, monedas globales y bienestar (`ES/EN`):** Temas WCAG 2.1 AA, 11 temas estacionales, +115 monedas ISO con lista regional principal (LATAM completa, América del Norte, Europa/Asia/África top 3) + buscador global `🌐`, recordatorio configurable de descanso en 2 fases (`50 min` por defecto o personalizado `> 30` único → juego 30 s → pausa 15 min) con datos curiosos/motivacionales, Modo Descanso (`⏻`) y Centro de Ayuda interactivo (`guide.html`).

---

## English

**PriceRadar Pro** is a **100% local** Firefox Manifest V3 extension that synchronizes public Booking.com searches across **Firefox Tab Groups**, computes deterministic suggested rates, and stores encrypted local vaults with zero external servers or telemetry.

### Key Features
- **Cascade Date Sync (1N & 2N):** Batch-updates `checkin`/`checkout` across all tabs in a Firefox Tab Group via a progressive queue (max 2 concurrent), date-desync guard, and keyboard shortcuts (`Alt+Shift+←/→/↑/↓`).
- **Pricing Engine with Rank `#2/#3` Guard & Strict `2N ≤ 1N` Cap:** Global or per-zone strategy rules, minimum floors, holiday rules, flat-rate smoothing, safe local-slope upper-tier extrapolation (`📈 Est.`), and strict per-night `2N ≤ 1N` capping.
- **3-Layer Out-of-Zone Guard:** Excludes nearby listings outside the searched town by combining the header result-count limit (with `offset` support), multilingual DOM separators, and destination-relative distance text (including Spanish `"del ..."` contractions).
- **Filter Parity & Possible-Own Alerts:** Detects `nflt` / `order` mismatches against the group's master tab with 1-click propagation and alerts when results match your own brand patterns.
- **Excel / LibreOffice Calc Export:** Copy rate columns (including suspended tabs) from the popup, `Alt+Shift+C`, or the ready HUD `📋 Copy now` button, with optional native desktop notifications.
- **On-Page Highlighting & Keyword Picker:** Highlights your catalog listings and user-chosen phrases (multi-node matching) on `/searchresults*` and `/hotel/*`, with `#1/#2/#3` leader badges, distance tags, and 1N vs 2N panels.
- **Encrypted Local Vault & Statistics:** Save/restore suspended Tab Groups (0 RAM), export/import SHA-256 JSON or **AES-256-GCM (PBKDF2-SHA256)** encrypted backups, and review local date/zone statistics with UTF-8 BOM CSV export.
- **Accessibility, Global Currencies & Wellness (`ES/EN`):** WCAG 2.1 AA themes, 11 seasonal themes, 115+ ISO currencies with regional main list (all Latin America, North America, top 3 Europe/Asia/Africa) + searchable `🌐` explorer, configurable 2-phase break reminder (`50 min` default or custom `> 30` unique → 30 s game → 15-min break) with fun facts/quotes, Power/Sleep mode (`⏻`), and interactive Help Center (`guide.html`).

---

## Permissions / Permisos

| Permission | Type | Purpose |
|---|---|---|
| `tabs`, `tabGroups` | Required | Read/sync dates in active Firefox Tab Groups, wake/discard tabs, save/restore groups. |
| `storage` | Required | Persist Local Vault, catalog, pricing rules, statistics, logs, and UI preferences locally. |
| `https://www.booking.com/*` | Host | Run content script strictly on `/searchresults*` and `/hotel/*` (never account/payment pages). |
| `clipboardWrite` | Optional | Requested on-demand only for background Auto-Copy or unfocused `Alt+Shift+C`. |
| `notifications` | Optional | Requested on-demand only if you enable native Firefox desktop alerts (off by default). |

---

## Installation & Packaging / Instalación y Empaquetado

### Load temporarily in Firefox (development)
1. Open `about:debugging#/runtime/this-firefox` in Firefox (`>= 142.0`).
2. Click **Load Temporary Add-on…** and select `manifest.json`.

### Build the `.xpi` package (20 files, zero build step / zero minification)
No bundler, transpiler, or external dependencies are used. Package the following **20 exact files** into a ZIP archive renamed to `priceradar-pro-v1.0.0.xpi` (using POSIX `/` paths):

- `manifest.json`, `LICENSE`
- `shared.js`, `background.js`, `content.js`, `content.css`
- `popup.html`, `popup.js`, `sleep-games.js`
- `manager.html`, `manager.js`
- `guide.html`, `guide.js`
- `_locales/es/messages.json`, `_locales/en/messages.json`
- `icons/icon-16.png`, `icons/icon-32.png`, `icons/icon-48.png`, `icons/icon-96.png`, `icons/icon-128.png`

---

## Privacy & Security / Privacidad y Seguridad
- Strict CSP: `script-src 'self'; object-src 'none'; base-uri 'self'; connect-src 'self'; frame-ancestors 'none'; upgrade-insecure-requests;`
- Zero third-party SDKs, zero `innerHTML`/`outerHTML`/`eval`/`new Function`, zero inline scripts/handlers.
- Full bilingual policy available in [PRIVACY.md](PRIVACY.md).

## License / Licencia
Released under the **GNU General Public License v3.0 or later** — see [LICENSE](LICENSE).
