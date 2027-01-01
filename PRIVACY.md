# Privacy Policy / Política de Privacidad — PriceRadar Pro (Precios Radar Pro)

**Last updated / Última actualización:** January 2027 / Enero 2027  
**Developer / Desarrollador:** Atato  
**Gecko Add-on ID:** `priceradar-pro@atato.dev`  
**Version / Versión:** 1.1.0

---

## English

### 1. Zero Data Collection & Local-First Architecture
**PriceRadar Pro** is a 100% local Firefox extension. We do **not** collect, transmit, sell, share, or store any personal data, browsing history, credentials, cookies, analytics, crash reports, or telemetry on external servers.

All operations execute locally inside your Firefox browser. The extension performs **no external network requests** (`connect-src 'self'` in `manifest.json`) and contains zero third-party SDKs, trackers, or analytics scripts.

### 2. Data Stored Locally in Firefox (`browser.storage.local`)
To provide its productivity features, the extension stores only user-configured and local workspace data inside Firefox's local storage (`browser.storage.local`):
- Saved Tab Group snapshots and URLs from public Booking.com search pages (`searchresults*.html`) that you explicitly save into your Local Vault (`savedGroupsVault`).
- Your custom list of properties (name, URL slug, optional nearby-radius preference in km, break-reminder preference `restReminderEnabled`/`restReminderMinutes`, and user-defined pricing floor rules/holidays in `propertiesCatalog`).
- Local work productivity statistics (`brpWorkStatsDaily`: daily and per-zone active work time, search/copy counters, and cascade load durations) and your daily zone selection plan (`brpDailyZonePlan`: which zones are marked Pending vs Free today and the previous workday's selection).
- Monthly welcome state (`brpMonthlyWelcomeState`: stores only the `YYYY-MM` key, timestamp, and activity bucket of the last once-per-month local welcome greeting shown).
- Reversible local Undo/Redo snapshots (`brpUndoSnapshots`, `brpRedoSnapshots`) and optional local mini-game scores for Sleep Mode (`brpMiniGame*`).
- UI & workspace preferences (`uiLanguage`, `themeConfig`, `extensionEnabled`, `extensionMeta`, `pendingUpdateNotice`, `selectedGroupId`, `syncState`, `autoCopyAfterCascade`, `copy1NCapMode`, `keptExcessPaxMap`, `zoneCountryCache`, `lastBackupExportAt`, `backupReminderDismissedAt`, `backupReminderEnabled`, Help Center progress, and `brpNotifHistory`).
- Local diagnostic and performance audit log (`perfLogs`), with optional one-click anonymized export (replacing zone, property, and file names with generic tokens).
- **Volatile RAM-Only Session State (`browser.storage.session`):** Transient navigation and comparison caches (`brpSessionAvailCache` — including on-demand `/hotel/*` availability verdicts under `hotelCheck|*`, `brpSessionTabTelemetry` — including compact top-5 competitor summaries for the local preview inspector, `brpSessionRef1NCache`, `brpSessionDatePriceHistory`, `brpSessionLastHudNotice`, `brpSessionNight1Copy`, `brpSessionRateGuard`, `brpSessionPostLoadGuards`, `brpSessionAutoCopy`, `brpSessionTabLoadSince`, `brpSessionGroupMasterFilters`, `brpSessionFilterAndOwnMemory`, `brpSessionRestReminder`) exist strictly in Firefox volatile memory, never touch disk, and are wiped automatically when the browser closes.

You can inspect, export (plain SHA-256 verified JSON or encrypted AES-256-GCM with PBKDF2-SHA256 passphrase protection), or permanently delete all stored data at any time from the extension's Vault & Catalog Manager (`manager.html`) or by uninstalling the extension.

### 3. Permissions Justification
- **`tabs` & `tabGroups`:** Required to read open tabs in your active Firefox Tab Group, synchronize check-in/check-out dates across grouped search tabs, wake/suspend tabs to optimize RAM, and save/restore tab groups.
- **`storage`:** Required to persist your Local Vault, property catalog, pricing rules, local work statistics, and UI preferences locally in Firefox.
- **`clipboardWrite` (optional):** Requested on-demand only when you enable background Auto-Copy or explicitly grant clipboard permission for background `Alt+Shift+C` execution without tab focus (interactive UI Copy buttons use standard user-gesture clipboard access).
- **`notifications` (optional):** Requested on-demand only if you explicitly enable native Firefox desktop notifications (off by default) to alert when rates are ready, copied, or when filter-parity / possible-own-listing warnings trigger. Notifications are generated 100% locally and never transmit data.
- **`https://www.booking.com/*` (host permission):** Strictly limited to Booking.com public search result pages (`/searchresults*`) to highlight your saved properties, synchronize search dates cleanly, and display local rate-comparison overlays, plus public property pages (`/hotel/*`) for local user-keyword highlighting. No data is ever read from Booking.com user account, checkout, or payment pages.

### 4. Non-Affiliation Disclaimer
PriceRadar Pro is an independent browser tool developed by Atato. It is **not** affiliated with, sponsored by, or endorsed by Booking.com B.V. or Booking Holdings Inc.

### 5. Contact
For privacy questions or support regarding PriceRadar Pro, contact the developer through the official Firefox Add-ons (AMO) listing page.

---

## Español

### 1. Cero Recolección de Datos y Arquitectura 100 % Local
**Precios Radar Pro** es una extensión 100 % local para Firefox. **No** recopilamos, transmitimos, vendemos, compartimos ni almacenamos datos personales, historial de navegación, credenciales, cookies, analítica, informes de fallos ni telemetría en servidores externos.

Todas las operaciones se ejecutan localmente dentro de tu navegador Firefox. La extensión **no realiza peticiones de red externas** (`connect-src 'self'` en `manifest.json`) y no incluye SDKs de terceros, rastreadores ni scripts de analítica.

### 2. Datos Almacenados Localmente en Firefox (`browser.storage.local`)
Para ofrecer sus funciones de productividad, la extensión guarda únicamente datos de trabajo locales dentro del almacenamiento local de Firefox (`browser.storage.local`):
- Instantáneas y URLs de Grupos de Pestañas procedentes de búsquedas públicas de Booking.com (`searchresults*.html`) que guardes explícitamente en tu Bóveda Local (`savedGroupsVault`).
- Tu catálogo de alojamientos propios (nombre, identificador de URL, preferencia opcional de radio cercano en km, recordatorio de descanso `restReminderEnabled`/`restReminderMinutes` y reglas de precio suelo / festivos definidos por ti en `propertiesCatalog`).
- Estadísticas locales de trabajo (`brpWorkStatsDaily`: tiempo activo diario y por zona, contadores de búsquedas/copias y duración de cargas en cascada) y plan diario de zonas (`brpDailyZonePlan`: zonas marcadas como Pendiente o Libre hoy y selección de la jornada anterior).
- Estado de bienvenida mensual (`brpMonthlyWelcomeState`: guarda únicamente el mes `YYYY-MM`, fecha y tipo de actividad del último saludo local mostrado una vez al mes).
- Instantáneas locales reversibles de Deshacer/Rehacer (`brpUndoSnapshots`, `brpRedoSnapshots`) y puntuaciones opcionales locales de los minijuegos en Modo Descanso (`brpMiniGame*`).
- Preferencias de interfaz y espacio de trabajo (`uiLanguage`, `themeConfig`, `extensionEnabled`, `extensionMeta`, `pendingUpdateNotice`, `selectedGroupId`, `syncState`, `autoCopyAfterCascade`, `copy1NCapMode`, `keptExcessPaxMap`, `zoneCountryCache`, `lastBackupExportAt`, `backupReminderDismissedAt`, `backupReminderEnabled`, progreso del Centro de Ayuda y `brpNotifHistory`).
- Bitácora local de diagnóstico y rendimiento (`perfLogs`), con exportación anonimizada opcional en 1 clic (sustituyendo nombres de zonas, alojamientos y archivos por tokens genéricos).
- **Estado volátil en RAM (`browser.storage.session`):** Las cachés temporales de comparación, historial de precios por fecha, filtros maestros, memoria de alertas, recordatorio de descanso y estado de cascada (`brpSessionAvailCache` —incluyendo verificaciones puntuales de disponibilidad en fichas `/hotel/*` bajo `hotelCheck|*`—, `brpSessionTabTelemetry` —incluyendo resúmenes compactos de los 5 principales competidores para el inspector local de vista previa—, `brpSessionRef1NCache`, `brpSessionDatePriceHistory`, `brpSessionLastHudNotice`, `brpSessionNight1Copy`, `brpSessionRateGuard`, `brpSessionPostLoadGuards`, `brpSessionAutoCopy`, `brpSessionTabLoadSince`, `brpSessionGroupMasterFilters`, `brpSessionFilterAndOwnMemory`, `brpSessionRestReminder`) residen únicamente en memoria RAM volátil de Firefox, nunca se escriben en disco y se eliminan automáticamente al cerrar el navegador.

Puedes consultar, exportar (en JSON con firma SHA-256 o cifrado AES-256-GCM con clave protegida mediante PBKDF2-SHA256) o eliminar permanentemente todos los datos en cualquier momento desde el Gestor de Bóveda y Catálogo (`manager.html`), o al desinstalar la extensión.

### 3. Justificación de Permisos
- **`tabs` y `tabGroups`:** Necesarios para leer las pestañas abiertas del Grupo de Pestañas activo en Firefox, sincronizar fechas de entrada/salida entre pestañas agrupadas, despertar/suspender pestañas para ahorrar RAM y guardar/restaurar grupos.
- **`storage`:** Necesario para conservar tu Bóveda Local, catálogo propio, reglas de precios, estadísticas locales de trabajo y preferencias de interfaz localmente en Firefox.
- **`clipboardWrite` (opcional):** Se solicita bajo demanda únicamente cuando activas el Auto-Copiado tras cascada o concedes permiso de escritura en segundo plano para `Alt+Shift+C` sin foco de pestaña (los botones de copia en la interfaz usan la acción directa del usuario).
- **`notifications` (opcional):** Se solicita bajo demanda únicamente si activas explícitamente las notificaciones nativas de escritorio de Firefox (desactivadas por defecto) para avisar cuando los precios están listos, copiados o ante alertas de paridad de filtros y posibles alojamientos propios. Se generan 100 % en local sin transmitir datos.
- **`https://www.booking.com/*` (permiso de sitio):** Limitado estrictamente a las páginas públicas de resultados de búsqueda de Booking.com (`/searchresults*`) para resaltar tus alojamientos guardados, sincronizar fechas y mostrar paneles locales de comparación, y a páginas públicas de alojamiento (`/hotel/*`) para el resaltado local de tus palabras clave. Nunca se leen páginas de cuenta, reservas personales ni pagos.

### 4. Aviso de No Afiliación
Precios Radar Pro es una herramienta independiente desarrollada por Atato. **No** está afiliada, patrocinada ni respaldada por Booking.com B.V. ni Booking Holdings Inc.

### 5. Contacto
Para consultas sobre privacidad o soporte técnico, puedes contactar a través de la ficha oficial del complemento en Firefox Add-ons (AMO).
