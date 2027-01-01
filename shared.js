// PriceRadar Pro / Precios Radar Pro v1.1.0 - Shared Security, URL Sanitizer, Seasonal Icons, SHA-256, WCAG 2.1 AA & Centralized IPC Logger by Atato

const APP_DISPLAY_VERSION = (() => {
  try {
    const m = typeof browser !== "undefined" && browser?.runtime?.getManifest ? browser.runtime.getManifest() : null;
    const raw = m && (m.version_name || m.version) ? String(m.version_name || m.version).trim() : "";
    return raw ? (/^v/i.test(raw) ? raw : `v${raw}`) : "v1.1.0";
  } catch {
    return "v1.1.0";
  }
})();
const MAX_JSON_FILE_BYTES = 4 * 1024 * 1024;   // Límite seguro de 4 MB para respaldos .json
const MAX_LZ4_FILE_BYTES = 25 * 1024 * 1024;   // Límite seguro de 25 MB para sesiones recovery.jsonlz4
const MAX_PERF_LOGS = 500;
const MAX_IMPORT_GROUPS = 200;        // Tope de seguridad H3: máx. grupos por importación/restauración
const MAX_IMPORT_TABS_PER_GROUP = 60;
const MAX_CATALOG_ITEMS = 500; // Tope de seguridad H3: máx. pestañas por grupo
const MAX_GROUP_TITLE_LEN = 120;      // Tope de seguridad H3: longitud máx. de título/destino

const VALID_TAB_GROUP_COLORS = new Set([
  "grey", "blue", "red", "yellow", "green", "pink", "purple", "cyan", "orange"
]);

const GROUP_COLOR_MAP = {
  blue: "#58a6ff",
  cyan: "#39c5cf",
  green: "#3fb950",
  yellow: "#e3b341",
  orange: "#f0883e",
  red: "#f85149",
  pink: "#f778ba",
  purple: "#a371f7",
  grey: "#8b949e",
  gray: "#8b949e"
};

const DEFAULT_THEMES = {
  dark: {
    bgDark: "#0d1117",
    bgPanel: "#161b22",
    bgCard: "#21262d",
    textMain: "#c9d1d9",
    textMuted: "#9ca3af",
    accent: "#58a6ff",
    hover: "#1f6feb",
    btnBg: "#1f6feb",
    btnText: "#ffffff",
    border: "#30363d",
    danger: "#f85149",
    dangerSolidBg: "#da3633",
    dangerBg: "rgba(248, 81, 73, 0.15)",
    success: "#2ea043",
    successBg: "rgba(46, 160, 67, 0.15)",
    warning: "#d29922",
    warningBg: "rgba(210, 153, 34, 0.15)",
    successText: "#3fb950",
    warningText: "#e3b341",
    warningSolidFg: "#0d1117",
    dangerText: "#ff6e67",
    vaultOwnAccent: "#00d4ff",
    scheme: "dark"
  },
  light: {
    bgDark: "#f6f8fa",
    bgPanel: "#ffffff",
    bgCard: "#eaeef2",
    textMain: "#1f2328",
    textMuted: "#57606a",
    accent: "#0550ae",
    hover: "#033d8b",
    btnBg: "#0550ae",
    btnText: "#ffffff",
    border: "#d0d7de",
    danger: "#b91c1c",
    dangerSolidBg: "#b91c1c",
    dangerBg: "rgba(185, 28, 28, 0.10)",
    success: "#116329",
    successBg: "rgba(17, 99, 41, 0.10)",
    warning: "#7d5200",
    warningBg: "rgba(154, 103, 0, 0.12)",
    successText: "#116329",
    warningText: "#7d5200",
    warningSolidFg: "#ffffff",
    dangerText: "#b91c1c",
    vaultOwnAccent: "#075985",
    scheme: "light"
  }
};

const CUSTOM_QUICK_PRESETS = {
  dark: {
    radar: { bgDark: "#0d1117", bgPanel: "#161b22", accent: "#58a6ff" },
    emerald: { bgDark: "#0a1914", bgPanel: "#112920", accent: "#3fb950" },
    purple: { bgDark: "#151026", bgPanel: "#20183b", accent: "#a371f7" },
    amber: { bgDark: "#1c160b", bgPanel: "#292010", accent: "#e3b341" },
    ruby: { bgDark: "#1f0e13", bgPanel: "#2e151d", accent: "#ff7b72" },
    cyan: { bgDark: "#18202c", bgPanel: "#222d3d", accent: "#39c5cf" }
  },
  light: {
    radar: { bgDark: "#f0f6fc", bgPanel: "#ffffff", accent: "#0969da" },
    emerald: { bgDark: "#ecfdf5", bgPanel: "#ffffff", accent: "#047857" },
    purple: { bgDark: "#f5f3ff", bgPanel: "#ffffff", accent: "#6d28d9" },
    amber: { bgDark: "#fffbeb", bgPanel: "#ffffff", accent: "#b45309" },
    ruby: { bgDark: "#fff1f2", bgPanel: "#ffffff", accent: "#be123c" },
    cyan: { bgDark: "#ecfeff", bgPanel: "#ffffff", accent: "#0e7490" }
  }
};


const STORAGE_QUOTA_BYTES = 5 * 1024 * 1024; // Cuota de referencia Firefox storage.local (~5 MB)

function isQuotaExceededError(err) {
  if (!err) return false;
  const name = String(err.name || "");
  const msg = String(err.message || err || "");
  return name === "QuotaExceededError" || /quota|storage.*full|exceeded/i.test(msg);
}

// Escritura segura en browser.storage.local con recuperación escalonada ante QuotaExceededError
async function safeStorageSet(payload) {
  try {
    await browser.storage.local.set(payload);
    return { ok: true, prunedLogs: false };
  } catch (err) {
    if (!isQuotaExceededError(err)) {
      return { ok: false, quotaExceeded: false, error: err?.message || String(err) };
    }

    const keysInPayload = new Set(Object.keys(payload || {}));
    const retryPayload = async (reclaimObj) => {
      try {
        if (reclaimObj && Object.keys(reclaimObj).length > 0) {
          await browser.storage.local.set(reclaimObj);
        }
        await browser.storage.local.set(payload);
        return true;
      } catch {
        return false;
      }
    };

    // Nivel 1: recortar o vaciar perfLogs antiguos
    if (!keysInPayload.has("perfLogs")) {
      try {
        const stored = await browser.storage.local.get("perfLogs");
        const logs = Array.isArray(stored.perfLogs) ? stored.perfLogs : [];
        if (logs.length > 20 && await retryPayload({ perfLogs: logs.slice(Math.floor(logs.length / 2)) })) {
          return { ok: true, prunedLogs: true };
        }
        if (logs.length > 0 && await retryPayload({ perfLogs: [] })) {
          return { ok: true, prunedLogs: true };
        }
      } catch {}
    }

    // Nivel 2: limpiar cachés descartables (calendario 24h e historial de notificaciones)
    const tier2 = {};
    if (!keysInPayload.has(CALENDAR_SCAN_HISTORY_KEY)) tier2[CALENDAR_SCAN_HISTORY_KEY] = {};
    if (!keysInPayload.has(NOTIF_HISTORY_KEY)) tier2[NOTIF_HISTORY_KEY] = [];
    if (Object.keys(tier2).length > 0 && await retryPayload(tier2)) {
      return { ok: true, prunedLogs: true };
    }

    // Nivel 3: limpiar pila Rehacer y reducir Deshacer al snapshot más reciente
    const tier3 = {};
    if (!keysInPayload.has(REDO_HISTORY_KEY)) tier3[REDO_HISTORY_KEY] = [];
    if (!keysInPayload.has(UNDO_HISTORY_KEY)) {
      try {
        const stU = await browser.storage.local.get(UNDO_HISTORY_KEY);
        const curU = Array.isArray(stU[UNDO_HISTORY_KEY]) ? stU[UNDO_HISTORY_KEY] : [];
        if (curU.length > 1) tier3[UNDO_HISTORY_KEY] = curU.slice(0, 1);
      } catch {}
    }
    if (Object.keys(tier3).length > 0 && await retryPayload(tier3)) {
      return { ok: true, prunedLogs: true };
    }

    // Nivel 4: recortar el 50 % más antiguo de estadísticas diarias
    if (!keysInPayload.has(WORK_STATS_KEY)) {
      try {
        const stW = await browser.storage.local.get(WORK_STATS_KEY);
        const curW = normalizeWorkStatsState(stW[WORK_STATS_KEY]);
        const dKeys = Object.keys(curW.days).sort();
        if (dKeys.length > 1) {
          const dropCount = Math.max(1, Math.floor(dKeys.length / 2));
          for (const dk of dKeys.slice(0, dropCount)) delete curW.days[dk];
          if (await retryPayload({ [WORK_STATS_KEY]: curW })) {
            return { ok: true, prunedLogs: true };
          }
        }
      } catch {}
    }

    return {
      ok: false,
      quotaExceeded: true,
      error: t("errStorageQuotaExceeded", "El almacenamiento local superó el límite disponible. Limpia los registros o reduce grupos guardados.")
    };
  }
}

async function getStorageUsageStats() {
  try {
    const allData = await browser.storage.local.get(null);
    const jsonStr = JSON.stringify(allData || {});
    const usedBytes = new TextEncoder().encode(jsonStr).length;
    const usedKB = Math.max(1, Math.round(usedBytes / 1024));
    const pct = Math.min(100, Math.round((usedBytes / STORAGE_QUOTA_BYTES) * 100));
    const level = pct >= 90 ? "danger" : pct >= 75 ? "warn" : "ok";
    return { ok: true, usedBytes, quotaBytes: STORAGE_QUOTA_BYTES, usedKB, pct, level };
  } catch (err) {
    return { ok: false, usedBytes: 0, quotaBytes: STORAGE_QUOTA_BYTES, usedKB: 0, pct: 0, level: "ok", error: err?.message };
  }
}

// Ordena la bóveda preservando claves desambiguadas ante colisiones de mayúsculas/minúsculas (ej. "Costa Sol" vs "COSTA SOL")
function buildSortedVaultPreservingCase(rawVault) {
  const entries = Object.entries(rawVault || {}).filter(([, item]) => item && item.title && !isPhantomGroupTitle(item.title));
  entries.sort((a, b) =>
    String(a[1].title || "").localeCompare(String(b[1].title || ""), "es", { sensitivity: "base" }) ||
    String(a[1].title || "").localeCompare(String(b[1].title || ""), "es")
  );
  const sortedVault = Object.create(null);
  for (const [, item] of entries) {
    const cleanTitle = String(item.title).trim();
    const baseKey = normalizeGroupKey(cleanTitle);
    let finalKey = baseKey;
    if (Object.hasOwn(sortedVault, finalKey) && sortedVault[finalKey].title !== cleanTitle) {
      finalKey = `${baseKey}::${cleanTitle}`;
    }
    sortedVault[finalKey] = {
      ...item,
      title: cleanTitle,
      color: normalizeFirefoxColor(item.color)
    };
  }
  return sortedVault;
}


// Busca un grupo en la bóveda local soportando claves desambiguadas por mayúsculas/minúsculas (baseKey::Title)
function findVaultEntryForGroupTitle(vaultObj, title) {
  if (!vaultObj || typeof vaultObj !== "object") return null;
  const cleanTitle = String(title || "").trim();
  if (!cleanTitle) return null;
  const baseKey = normalizeGroupKey(cleanTitle);
  const disambigKey = `${baseKey}::${cleanTitle}`;

  if (Object.hasOwn(vaultObj, disambigKey)) {
    return { key: disambigKey, group: vaultObj[disambigKey] };
  }
  if (Object.hasOwn(vaultObj, baseKey) && String(vaultObj[baseKey]?.title || "").trim() === cleanTitle) {
    return { key: baseKey, group: vaultObj[baseKey] };
  }
  for (const [k, g] of Object.entries(vaultObj)) {
    if (String(g?.title || "").trim() === cleanTitle) {
      return { key: k, group: g };
    }
  }
  if (Object.hasOwn(vaultObj, baseKey)) {
    return { key: baseKey, group: vaultObj[baseKey] };
  }
  return null;
}

// Empareja una entrada de la bóveda con su grupo abierto en Firefox respetando claves desambiguadas (baseKey::Title)
function findOpenGroupForVaultEntry(openGroups, grp, groupKey = "") {
  const list = Array.isArray(openGroups) ? openGroups : [];
  const targetTitle = String(grp?.title || "").trim();
  if (targetTitle) {
    const exact = list.find(og => String(og?.title || "").trim() === targetTitle);
    if (exact) return exact;
  }
  const baseKey = targetTitle
    ? normalizeGroupKey(targetTitle)
    : String(groupKey || "").split("::")[0];
  const asciiTarget = normalizeTextAscii(targetTitle || baseKey);
  if (!baseKey && !asciiTarget) return null;

  const exactCaseInsensitive = list.filter(og => normalizeGroupKey(og?.title) === baseKey);
  if (exactCaseInsensitive.length >= 1) return exactCaseInsensitive[0];

  if (asciiTarget) {
    const asciiMatches = list.filter(og => normalizeTextAscii(og?.title) === asciiTarget);
    if (asciiMatches.length >= 1) return asciiMatches[0];
  }
  return null;
}

function normalizeFirefoxColor(rawColor) {
  if (!rawColor) return "blue";
  const c = String(rawColor).trim().toLowerCase();
  if (c === "gray") return "grey";
  return VALID_TAB_GROUP_COLORS.has(c) ? c : "blue";
}

function normalizeGroupKey(title) {
  return String(title || "sin-titulo").trim().toLowerCase();
}

function isPhantomGroupTitle(title) {
  const t = String(title || "").trim();
  const low = t.toLowerCase();
  if (!t || low === "sin-titulo" || low === "untitled") return true;
  return /^(?:grupo|group)\s*#?\d+$/i.test(t);
}

// Validación estricta OWASP/AMO: solo permite protocolo HTTPS, sin credenciales ni puertos custom, y dominio oficial booking.com / www.booking.com
function isValidBookingUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return (
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      !u.port &&
      (u.hostname === "www.booking.com" || u.hostname === "booking.com")
    );
  } catch {
    return false;
  }
}

// Verifica que la URL pertenezca a resultados de búsqueda (/searchresults*) y no a páginas degradadas (/city/, /region/, etc.)
function isSearchResultsBookingUrl(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) return false;
    const u = new URL(rawUrl);
    return u.pathname.toLowerCase().startsWith("/searchresults");
  } catch {
    return false;
  }
}

// ============================================================================
// PARSEO, COMPARACIÓN Y PROPAGACIÓN DE FILTROS DE BOOKING (nflt + order)
// ============================================================================
function parseBookingFiltersFromUrl(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) {
      return { valid: false, nfltTokens: [], nfltKey: "", order: "" };
    }
    const u = new URL(rawUrl);
    const rawNflt = u.searchParams.get("nflt") || "";
    const tokenSet = new Set();
    for (const part of rawNflt.split(";")) {
      const clean = String(part || "").replace(/\s+/g, " ").trim();
      if (clean) tokenSet.add(clean);
    }
    const nfltTokens = Array.from(tokenSet).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" }));
    const nfltKey = nfltTokens.join(";");
    const order = String(u.searchParams.get("order") || "").trim().toLowerCase();
    return { valid: true, nfltTokens, nfltKey, order };
  } catch {
    return { valid: false, nfltTokens: [], nfltKey: "", order: "" };
  }
}

function computeBookingFilterDiff(masterFilters, targetFilters) {
  const mTokens = Array.isArray(masterFilters?.nfltTokens) ? masterFilters.nfltTokens : [];
  const tTokens = Array.isArray(targetFilters?.nfltTokens) ? targetFilters.nfltTokens : [];
  const mSet = new Set(mTokens);
  const tSet = new Set(tTokens);
  const missingNflt = mTokens.filter(tok => !tSet.has(tok));
  const extraNflt = tTokens.filter(tok => !mSet.has(tok));
  const masterOrder = String(masterFilters?.order || "").trim().toLowerCase();
  const targetOrder = String(targetFilters?.order || "").trim().toLowerCase();
  const orderDiff = masterOrder !== targetOrder;
  return {
    matches: missingNflt.length === 0 && extraNflt.length === 0 && !orderDiff,
    missingNflt,
    extraNflt,
    orderDiff,
    masterOrder,
    targetOrder
  };
}

function applyBookingFiltersToUrl(rawUrl, targetFilters) {
  try {
    if (!isValidBookingUrl(rawUrl)) return null;
    const u = new URL(rawUrl);
    const tokens = Array.isArray(targetFilters?.nfltTokens)
      ? Array.from(new Set(targetFilters.nfltTokens.map(s => String(s || "").trim()).filter(Boolean)))
      : [];
    if (tokens.length > 0) {
      u.searchParams.set("nflt", tokens.join(";"));
    } else {
      u.searchParams.delete("nflt");
    }
    const order = String(targetFilters?.order || "").trim().toLowerCase();
    if (order) {
      u.searchParams.set("order", order);
    } else {
      u.searchParams.delete("order");
    }
    const out = u.toString();
    return isValidBookingUrl(out) ? out : null;
  } catch {
    return null;
  }
}

function formatBookingOrderLabel(orderRaw, lang = "es") {
  const o = String(orderRaw || "").trim().toLowerCase();
  const isEn = String(lang || "es").toLowerCase().startsWith("en");
  if (!o) return isEn ? "Top picks (default)" : "Destacados (predeterminado)";
  const mapEs = {
    price: "Precio (más bajo primero)",
    price_from_high_to_low: "Precio (más alto primero)",
    popularity: "Destacados / Popularidad",
    review_score_and_price: "Mejor valorados y menor precio",
    bayesian_review_score: "Puntuación de clientes",
    distance_from_search: "Distancia al centro",
    class: "Categoría (estrellas, mayor)",
    class_asc: "Categoría (estrellas, menor)",
    closest_beach_distance: "Distancia a la playa"
  };
  const mapEn = {
    price: "Price (lowest first)",
    price_from_high_to_low: "Price (highest first)",
    popularity: "Our top picks",
    review_score_and_price: "Top reviewed & lowest price",
    bayesian_review_score: "Guest review score",
    distance_from_search: "Distance from center",
    class: "Stars (highest first)",
    class_asc: "Stars (lowest first)",
    closest_beach_distance: "Beachfront distance"
  };
  const dict = isEn ? mapEn : mapEs;
  return dict[o] || o;
}

function formatBookingFilterTokenLabel(tokenRaw, lang = "es") {
  const tok = String(tokenRaw || "").trim();
  if (!tok) return "";
  const isEn = String(lang || "es").toLowerCase().startsWith("en");
  const mapEs = {
    "privacy_type=3": "Casas y apartamentos enteros",
    "ht_id=201": "Apartamentos",
    "ht_id=204": "Hoteles",
    "ht_id=220": "Casas y chalets",
    "ht_id=213": "Villas",
    "fc=2": "Cancelación gratis",
    "fc=1": "Sin pago por adelantado",
    "mealplan=1": "Desayuno incluido",
    "hotelfacility=93": "Piscina",
    "hotelfacility=2": "Parking",
    "hotelfacility=107": "WiFi gratis",
    "roomfacility=11": "Aire acondicionado",
    "roomfacility=999": "Cocina",
    "review_score=90": "Fantástico: 9+",
    "review_score=80": "Muy bien: 8+",
    "review_score=70": "Bien: 7+"
  };
  const mapEn = {
    "privacy_type=3": "Entire homes & apartments",
    "ht_id=201": "Apartments",
    "ht_id=204": "Hotels",
    "ht_id=220": "Holiday homes",
    "ht_id=213": "Villas",
    "fc=2": "Free cancellation",
    "fc=1": "No prepayment",
    "mealplan=1": "Breakfast included",
    "hotelfacility=93": "Swimming pool",
    "hotelfacility=2": "Parking",
    "hotelfacility=107": "Free WiFi",
    "roomfacility=11": "Air conditioning",
    "roomfacility=999": "Kitchen",
    "review_score=90": "Wonderful: 9+",
    "review_score=80": "Very good: 8+",
    "review_score=70": "Good: 7+"
  };
  const dict = isEn ? mapEn : mapEs;
  return dict[tok] || tok;
}

function sanitizeTruncatedText(rawStr, maxLen = MAX_GROUP_TITLE_LEN) {
  return String(rawStr || "").replace(/\s+/g, " ").trim().slice(0, maxLen);
}

// N3: Valida marcas de tiempo ISO importadas para evitar cadenas arbitrarias o sobredimensionadas
function sanitizeIsoTimestamp(rawVal) {
  const s = String(rawVal || "").trim();
  if (s.length >= 10 && s.length <= 40) {
    const ts = Date.parse(s);
    if (Number.isFinite(ts) && ts > 0) {
      return new Date(ts).toISOString();
    }
  }
  return new Date().toISOString();
}

// H3: Valida y acota grupos, pestañas por grupo y longitud de textos en cualquier importación (.JSON / .jsonlz4)
function sanitizeImportGroupsWithLimits(rawGroups) {
  const input = Array.isArray(rawGroups) ? rawGroups : [];
  let truncatedGroups = 0;
  let truncatedTabs = 0;
  const dedupByAscii = Object.create(null);

  const validRaw = input.filter(g => g && g.title && !isPhantomGroupTitle(g.title));
  if (validRaw.length > MAX_IMPORT_GROUPS) {
    truncatedGroups = validRaw.length - MAX_IMPORT_GROUPS;
  }
  const slicedGroups = validRaw.slice(0, MAX_IMPORT_GROUPS);

  for (const g of slicedGroups) {
    const cleanTitle = sanitizeTruncatedText(g.title, MAX_GROUP_TITLE_LEN);
    if (!cleanTitle || isPhantomGroupTitle(cleanTitle)) continue;
    const cleanDest = sanitizeTruncatedText(g.searchDestination || "", MAX_GROUP_TITLE_LEN);
    const safeColor = normalizeFirefoxColor(g.color);

    const rawTabs = Array.isArray(g.tabs) ? g.tabs : [];
    const seenFps = new Set();
    const cleanTabs = [];

    for (const t of rawTabs) {
      if (!t?.url || !isValidBookingUrl(t.url)) continue;
      if (cleanTabs.length >= MAX_IMPORT_TABS_PER_GROUP) {
        truncatedTabs++;
        continue;
      }
      const sanitizedUrl = cleanBookingUrlParams(t.url);
      const fp = getTabFingerprint(sanitizedUrl);
      if (seenFps.has(fp)) continue;
      seenFps.add(fp);
      cleanTabs.push({
        title: sanitizeTruncatedText(t.title || cleanTitle, MAX_GROUP_TITLE_LEN),
        url: sanitizedUrl,
        fingerprint: fp
      });
    }

    if (cleanTabs.length === 0) continue;

    // Anti-duplicados preventivo durante importación: fusiona grupos que compartan nombre normalizado
    const asciiKey = normalizeTextAscii(cleanTitle);
    if (!Object.hasOwn(dedupByAscii, asciiKey)) {
      dedupByAscii[asciiKey] = {
        title: cleanTitle,
        searchDestination: cleanDest,
        color: safeColor,
        updatedAt: sanitizeIsoTimestamp(g.updatedAt),
        tabs: cleanTabs
      };
    } else {
      const target = dedupByAscii[asciiKey];
      const existingFps = new Set(target.tabs.map(t => t.fingerprint));
      for (const ct of cleanTabs) {
        if (target.tabs.length >= MAX_IMPORT_TABS_PER_GROUP) {
          truncatedTabs++;
          break;
        }
        if (!existingFps.has(ct.fingerprint)) {
          existingFps.add(ct.fingerprint);
          target.tabs.push(ct);
        }
      }
      if (!target.searchDestination && cleanDest) {
        target.searchDestination = cleanDest;
      }
    }
  }

  return {
    groups: sortGroupsAlphabetically(Object.values(dedupByAscii)),
    truncatedGroups,
    truncatedTabs,
    limitsHit: truncatedGroups > 0 || truncatedTabs > 0
  };
}

// Detector de grupos abiertos duplicados en Firefox (agrupados por nombre sin distinguir mayúsculas ni acentos)
function analyzeDuplicateGroups(openGroups, allTabs) {
  const buckets = Object.create(null);
  const groupsList = Array.isArray(openGroups) ? openGroups : [];
  const tabsList = Array.isArray(allTabs) ? allTabs : [];

  for (const og of groupsList) {
    const cleanTitle = String(og?.title || "").trim();
    if (!cleanTitle || isPhantomGroupTitle(cleanTitle)) continue;
    const asciiKey = normalizeTextAscii(cleanTitle);
    if (!asciiKey) continue;

    const gTabs = tabsList.filter(t => t.groupId === og.id).sort((a, b) => a.index - b.index);
    const bookingTabs = gTabs.filter(t => t.url && isValidBookingUrl(t.url));
    const searchTabs = bookingTabs.filter(t => isSearchResultsBookingUrl(t.url));
    const firstIndex = gTabs.length > 0 ? gTabs[0].index : Number.MAX_SAFE_INTEGER;
    const winId = og.windowId ?? (gTabs[0]?.windowId ?? null);

    if (!Object.hasOwn(buckets, asciiKey)) {
      buckets[asciiKey] = [];
    }
    buckets[asciiKey].push({
      groupId: og.id,
      windowId: winId,
      title: cleanTitle,
      color: normalizeFirefoxColor(og.color),
      collapsed: Boolean(og.collapsed),
      tabs: gTabs,
      bookingTabs,
      searchCount: searchTabs.length,
      bookingCount: bookingTabs.length,
      totalCount: gTabs.length,
      firstIndex
    });
  }

  const clusters = [];
  let totalExtraGroups = 0;
  let totalRedundantTabs = 0;

  for (const [asciiKey, members] of Object.entries(buckets)) {
    if (members.length < 2) continue;

    // Elegir grupo maestro: prioriza el que tenga más pestañas sanas /searchresults, luego más Booking, luego posición más a la izquierda
    const sortedMembers = [...members].sort((a, b) =>
      (b.searchCount - a.searchCount) ||
      (b.bookingCount - a.bookingCount) ||
      (b.totalCount - a.totalCount) ||
      (a.firstIndex - b.firstIndex)
    );

    const master = sortedMembers[0];
    const extras = sortedMembers.slice(1);
    const seenFps = new Set(master.bookingTabs.map(t => getTabFingerprint(t.url)));
    let uniqueToMigrateCount = 0;
    let redundantTabsCount = 0;

    for (const ex of extras) {
      for (const t of ex.tabs) {
        if (!t.url || !isValidBookingUrl(t.url)) {
          // N2: Preservar pestañas no-Booking moviéndolas intactas al grupo maestro (nunca cerrar)
          uniqueToMigrateCount++;
          continue;
        }
        const fp = getTabFingerprint(t.url);
        if (isSearchResultsBookingUrl(t.url) && !seenFps.has(fp)) {
          seenFps.add(fp);
          uniqueToMigrateCount++;
        } else if (!isSearchResultsBookingUrl(t.url) && master.searchCount === 0 && !seenFps.has(fp)) {
          seenFps.add(fp);
          uniqueToMigrateCount++;
        } else {
          redundantTabsCount++;
        }
      }
    }

    totalExtraGroups += extras.length;
    totalRedundantTabs += redundantTabsCount;

    clusters.push({
      asciiKey,
      title: master.title,
      color: master.color,
      groupCount: sortedMembers.length,
      masterGroupId: master.groupId,
      masterWindowId: master.windowId,
      masterTabCount: master.bookingCount,
      extraGroupIds: extras.map(e => e.groupId),
      uniqueTotalCount: seenFps.size,
      uniqueToMigrateCount,
      redundantTabsCount,
      countsSummary: sortedMembers.map(m => `${m.bookingCount}p`).join(" + ")
    });
  }

  clusters.sort((a, b) => a.title.localeCompare(b.title, "es", { sensitivity: "base" }));
  const summaryNames = clusters.map(c => `${c.title} (×${c.groupCount})`).join(", ");

  return {
    hasDuplicates: clusters.length > 0,
    clusterCount: clusters.length,
    totalExtraGroups,
    totalRedundantTabs,
    summaryNames,
    clusters
  };
}

// Saneamiento automático de URLs (Clean Vault URLs):
// Elimina parámetros parásitos de sesión/referer/desafíos y rastreadores publicitarios (label)
const PARASITIC_BOOKING_PARAMS = [
  "force_referer",
  "chal_t",
  "sid",
  "search_pageview_id",
  "ac_meta",
  "sb_dates_epoch",
  "srpvid",
  "als_id",
  "label"
];

function cleanBookingUrlParams(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) return String(rawUrl || "");
    const u = new URL(rawUrl);
    PARASITIC_BOOKING_PARAMS.forEach(p => u.searchParams.delete(p));
    return u.toString();
  } catch {
    return String(rawUrl || "");
  }
}

function getTabFingerprint(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) return String(rawUrl || "");
    const u = new URL(cleanBookingUrlParams(rawUrl));
    const dateVolatileParams = ["checkin", "checkout", "aid", "label"];
    dateVolatileParams.forEach(p => u.searchParams.delete(p));
    u.searchParams.sort();
    return `${u.origin}${u.pathname}?${u.searchParams.toString()}`;
  } catch {
    return String(rawUrl || "");
  }
}

// Verificador de Escalera de Ocupación (base estándar 2p -> max) para tarjetas en Bóveda Local y Popup
function analyzeOccupancyLadder(tabs, baseAdults = 2) {
  const adultsSet = new Set();
  for (const tab of tabs || []) {
    if (!tab?.url || !isValidBookingUrl(tab.url)) continue;
    try {
      const u = new URL(tab.url);
      const val = Number(u.searchParams.get("group_adults"));
      if (Number.isInteger(val) && val >= 1 && val <= 30) {
        adultsSet.add(val);
      }
    } catch {}
  }

  const sorted = Array.from(adultsSet).sort((a, b) => a - b);
  if (sorted.length === 0) {
    return { hasLadder: false, min: 0, max: 0, values: [], missing: [], label: "" };
  }

  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const floorStart = max >= baseAdults ? Math.min(min, baseAdults) : min;
  const missing = [];
  for (let n = floorStart; n <= max; n++) {
    if (!adultsSet.has(n)) {
      missing.push(n);
    }
  }

  const rangeText = min === max ? `${min}p` : `${min}–${max}p`;
  const label = missing.length > 0
    ? `👥 ${rangeText} (${t("ladderMissing", "falta:")} ${missing.map(m => `${m}p`).join(", ")})`
    : `👥 ${rangeText}`;

  return {
    hasLadder: true,
    min,
    max,
    values: sorted,
    missing,
    label
  };
}

// Guardián de Ocupación y Duplicados (Occupancy & Duplicate Guard):
// Detecta pestañas con ocupación idéntica (dest_id + adultos + niños + habitaciones) y genera plan de reparación
function analyzeOccupancyHealth(tabs, baseAdults = 2) {
  const ladder = analyzeOccupancyLadder(tabs, baseAdults);
  const buckets = Object.create(null);
  const parsedAdultsSeq = [];

  (tabs || []).forEach((tab, idx) => {
    if (!tab?.url || !isValidBookingUrl(tab.url)) return;
    try {
      const u = new URL(tab.url);
      const adults = Number(u.searchParams.get("group_adults"));
      if (!Number.isInteger(adults) || adults < 1 || adults > 30) return;

      const children = Number(u.searchParams.get("group_children") || 0);
      const rooms = Number(u.searchParams.get("no_rooms") || 1);
      const destInfo = extractDestinationInfo(tab.url);
      const destKey = destInfo ? destInfo.destKey : "";
      const sig = `${destKey}|a:${adults}|c:${Number.isFinite(children) ? children : 0}|r:${Number.isFinite(rooms) ? rooms : 1}`;

      parsedAdultsSeq.push(adults);

      if (!Object.hasOwn(buckets, sig)) {
        buckets[sig] = {
          signature: sig,
          adults,
          children: Number.isFinite(children) ? children : 0,
          rooms: Number.isFinite(rooms) ? rooms : 1,
          destKey,
          tabs: []
        };
      }
      buckets[sig].tabs.push({
        tabId: tab.id ?? null,
        index: tab.index ?? idx,
        adults,
        url: tab.url
      });
    } catch {}
  });

  const duplicateBuckets = [];
  const duplicateTabs = [];

  for (const b of Object.values(buckets)) {
    if (b.tabs.length > 1) {
      duplicateBuckets.push({
        adults: b.adults,
        count: b.tabs.length,
        children: b.children,
        rooms: b.rooms,
        extraTabs: b.tabs.slice(1)
      });
      // Conserva la primera pestaña en orden de barra y señala las repeticiones posteriores como duplicadas
      for (let i = 1; i < b.tabs.length; i++) {
        duplicateTabs.push(b.tabs[i]);
      }
    }
  }

  // Estándar operativo de PriceRadar Pro: orden descendente (Max -> 2p, ej. 10p -> 2p) incluso partiendo de 1 sola pestaña
  const isDescending = true;
  let isMisordered = false;
  if (parsedAdultsSeq.length >= 2) {
    for (let i = 0; i < parsedAdultsSeq.length - 1; i++) {
      if (parsedAdultsSeq[i] < parsedAdultsSeq[i + 1]) {
        isMisordered = true;
        break;
      }
    }
  }
  const missingOrdered = [...ladder.missing].sort((a, b) => b - a);

  // Emparejar duplicados con escalones faltantes (ej. 6, 5, 4, 3, 3 -> convertir el 2do 3p en 2p)
  const reassignments = [];
  const extraDuplicateTabIds = [];
  const allDuplicateTabIds = duplicateTabs.map(d => d.tabId).filter(id => id !== null);

  duplicateTabs.forEach((dup, idx) => {
    if (idx < missingOrdered.length) {
      reassignments.push({
        tabId: dup.tabId,
        fromAdults: dup.adults,
        toAdults: missingOrdered[idx],
        url: dup.url
      });
    } else if (dup.tabId !== null) {
      extraDuplicateTabIds.push(dup.tabId);
    }
  });

  const duplicateAdultsSummary = duplicateBuckets
    .sort((a, b) => b.adults - a.adults)
    .map(b => `${b.adults}p (×${b.count})`)
    .join(", ");

  const minShown = ladder.hasLadder ? Math.min(ladder.min, baseAdults) : baseAdults;
  const maxShown = ladder.hasLadder ? ladder.max : (parsedAdultsSeq.length > 0 ? Math.max(...parsedAdultsSeq) : baseAdults);
  const rangeText = ladder.hasLadder ? `${maxShown}–${minShown}p` : "";
  const orderLabel = parsedAdultsSeq.length >= 2
    ? `${Math.max(...parsedAdultsSeq)}p→${Math.min(...parsedAdultsSeq)}p`
    : (ladder.hasLadder ? `${maxShown}p→${minShown}p` : "10p→2p");

  return {
    hasDuplicates: duplicateTabs.length > 0,
    duplicateCount: duplicateTabs.length,
    duplicateAdultsSummary,
    duplicateTabs,
    allDuplicateTabIds,
    missing: ladder.missing,
    missingOrdered,
    isDescending,
    isMisordered,
    orderLabel,
    rangeText,
    reassignments,
    extraDuplicateTabIds,
    ladder,
    hasIssue: duplicateTabs.length > 0 || ladder.missing.length > 0 || isMisordered
  };
}


// Normaliza texto sin tildes para comparaciones suaves de nombre de destino
function normalizeTextAscii(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// ============================================================================
// DETECTOR Y CORRECTOR DE INCONGRUENCIAS DE DESTINO (ZONE CONSISTENCY GUARD)
// ============================================================================
function extractDestinationInfo(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) return null;
    const u = new URL(rawUrl);
    const destId = (u.searchParams.get("dest_id") || "").trim();
    const destType = (u.searchParams.get("dest_type") || "").trim().toLowerCase();
    const ss = (u.searchParams.get("ss") || "").trim();
    const adults = (u.searchParams.get("group_adults") || "").trim();

    let destKey = "";
    if (destId) {
      destKey = `${destType || "any"}::${destId}`;
    } else if (ss) {
      destKey = `ss::${normalizeTextAscii(ss.split(",")[0])}`;
    } else {
      return null;
    }

    const shortSs = ss ? ss.split(",")[0].trim() : "";
    const displayName = shortSs || ss || (destId ? `ID ${destId}` : "Destino");

    return {
      destKey,
      destId,
      destType,
      ss,
      displayName,
      adults
    };
  } catch {
    return null;
  }
}

function analyzeDestinationConsistency(tabs, groupTitle = "") {
  const counts = Object.create(null);
  const parsedList = [];

  (tabs || []).forEach((tab, index) => {
    if (!tab?.url || !isValidBookingUrl(tab.url)) return;
    const info = extractDestinationInfo(tab.url);
    if (!info || !info.destKey) return;

    parsedList.push({ tab, index, info });

    if (!Object.hasOwn(counts, info.destKey)) {
      counts[info.destKey] = {
        destKey: info.destKey,
        destId: info.destId,
        destType: info.destType,
        ss: info.ss,
        displayName: info.displayName,
        templateUrl: cleanBookingUrlParams(tab.url),
        count: 0,
        firstIndex: index
      };
    }
    counts[info.destKey].count++;
  });

  const buckets = Object.values(counts);
  if (buckets.length <= 1) {
    const only = buckets[0] || null;
    return {
      hasMismatch: false,
      majority: only,
      mismatchedTabs: [],
      summaryText: ""
    };
  }

  const normGroupTitle = normalizeTextAscii(groupTitle);
  buckets.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    if (normGroupTitle) {
      const aNorm = normalizeTextAscii(a.displayName);
      const bNorm = normalizeTextAscii(b.displayName);
      const aMatch = aNorm && (normGroupTitle.includes(aNorm) || aNorm.includes(normGroupTitle)) ? 1 : 0;
      const bMatch = bNorm && (normGroupTitle.includes(bNorm) || bNorm.includes(normGroupTitle)) ? 1 : 0;
      if (bMatch !== aMatch) return bMatch - aMatch;
    }
    return a.firstIndex - b.firstIndex;
  });

  const majority = buckets[0];
  const mismatchedTabs = [];

  for (const item of parsedList) {
    if (item.info.destKey !== majority.destKey) {
      mismatchedTabs.push({
        tab: item.tab,
        tabId: item.tab.id ?? null,
        index: item.index,
        url: item.tab.url,
        destName: item.info.displayName,
        adults: item.info.adults,
        destKey: item.info.destKey
      });
    }
  }

  let summaryText = "";
  if (mismatchedTabs.length === 1) {
    const m = mismatchedTabs[0];
    const adTag = m.adults ? ` (${m.adults}p)` : "";
    summaryText = t("zoneMismatchOne", `1 pestaña en "${m.destName}"${adTag} ≠ "${majority.displayName}"`, {
      dest: m.destName,
      adTag,
      maj: majority.displayName
    });
  } else if (mismatchedTabs.length > 1) {
    const distinctNames = Array.from(new Set(mismatchedTabs.map(m => m.destName))).slice(0, 2);
    const namesStr = distinctNames.join(", ");
    summaryText = t("zoneMismatchMany", `${mismatchedTabs.length} pestañas en "${namesStr}" ≠ "${majority.displayName}"`, {
      count: mismatchedTabs.length,
      names: namesStr,
      maj: majority.displayName
    });
  }

  return {
    hasMismatch: mismatchedTabs.length > 0,
    majority,
    mismatchedTabs,
    summaryText
  };
}

// Reconstruye la URL de una pestaña desviada usando el destino mayoritario,
// preservando ocupación (group_adults, children, rooms) y fechas (checkin/checkout)
function buildUnifiedDestinationUrl(templateUrl, targetTabUrl) {
  try {
    if (!isValidBookingUrl(templateUrl) || !isValidBookingUrl(targetTabUrl)) return null;
    const base = new URL(cleanBookingUrlParams(templateUrl));
    const target = new URL(cleanBookingUrlParams(targetTabUrl));

    // Limpiar parámetros residuales de autocompletado de la plantilla
    const autocompleteNoise = [
      "ac_position", "ac_click_type", "ac_langcode",
      "ac_suggestion_list_length", "search_selected"
    ];
    autocompleteNoise.forEach(p => base.searchParams.delete(p));

    // Alinear ssne / ssne_untouched con el destino mayoritario
    const majSs = base.searchParams.get("ss");
    if (majSs) {
      base.searchParams.set("ssne", majSs);
      base.searchParams.set("ssne_untouched", majSs);
    }

    // Preservar los parámetros propios de la pestaña corregida
    const preserveSingle = ["checkin", "checkout", "group_adults", "no_rooms", "group_children", "req_adults", "req_children"];
    preserveSingle.forEach(p => {
      const val = target.searchParams.get(p);
      if (val !== null && val !== "") {
        base.searchParams.set(p, val);
      }
    });

    // Preservar edades de niños si existen
    const targetAges = target.searchParams.getAll("age");
    base.searchParams.delete("age");
    targetAges.forEach(a => base.searchParams.append("age", a));

    const resultUrl = base.toString();
    return isValidBookingUrl(resultUrl) ? resultUrl : null;
  } catch {
    return null;
  }
}

// Genera una URL limpia de Booking.com clonando la plantilla del destino mayoritario para un número específico de adultos
function buildLadderTabUrl(templateUrl, targetAdults) {
  try {
    if (!isValidBookingUrl(templateUrl)) return null;
    const adultsNum = Number(targetAdults);
    if (!Number.isInteger(adultsNum) || adultsNum < 1 || adultsNum > 30) return null;

    const u = new URL(cleanBookingUrlParams(templateUrl));
    const autocompleteNoise = [
      "ac_position", "ac_click_type", "ac_langcode",
      "ac_suggestion_list_length", "search_selected"
    ];
    autocompleteNoise.forEach(p => u.searchParams.delete(p));

    const majSs = u.searchParams.get("ss");
    if (majSs) {
      u.searchParams.set("ssne", majSs);
      u.searchParams.set("ssne_untouched", majSs);
    }

    u.searchParams.set("group_adults", String(adultsNum));
    if (u.searchParams.has("req_adults")) {
      u.searchParams.set("req_adults", String(adultsNum));
    }

    const resultUrl = u.toString();
    return isValidBookingUrl(resultUrl) ? resultUrl : null;
  } catch {
    return null;
  }
}



// ============================================================================
// PERMISO PERMANENTE EN BOOKING.COM (FIREFOX MANIFEST V3 HOST PERMISSIONS)
// ============================================================================
const BOOKING_HOST_ORIGINS = [
  "https://www.booking.com/*"
];

async function hasBookingHostPermission() {
  try {
    if (typeof browser === "undefined" || !browser.permissions || !browser.permissions.contains) {
      return true;
    }
    return await browser.permissions.contains({ origins: BOOKING_HOST_ORIGINS });
  } catch {
    return true;
  }
}

async function requestBookingHostPermission() {
  try {
    if (typeof browser === "undefined" || !browser.permissions || !browser.permissions.request) {
      return false;
    }
    return await browser.permissions.request({ origins: BOOKING_HOST_ORIGINS });
  } catch {
    return false;
  }
}

// ============================================================================
// INTERNACIONALIZACIÓN NATIVA + SELECTOR MANUAL (Auto / ES / EN, 100% DOM-SAFE)
// ============================================================================
let currentUiLanguagePref = "auto";
let resolvedUiLang = "es";
let activeLocaleDict = Object.create(null);
let i18nInitPromise = null;
let i18nLoadedOnce = false;

function detectBrowserUiLang() {
  try {
    const raw = (typeof browser !== "undefined" && browser.i18n && typeof browser.i18n.getUILanguage === "function")
      ? browser.i18n.getUILanguage()
      : (typeof navigator !== "undefined" ? navigator.language : "es");
    return String(raw || "es").toLowerCase().startsWith("en") ? "en" : "es";
  } catch {
    return "es";
  }
}

function getResolvedUiLang() {
  return resolvedUiLang;
}

function getUiLanguagePref() {
  return currentUiLanguagePref;
}

async function initI18nLanguage(explicitPref = null) {
  try {
    let pref = explicitPref;
    if (pref === null) {
      const stored = await browser.storage.local.get("uiLanguage");
      pref = stored.uiLanguage || "auto";
    }
    pref = ["auto", "es", "en"].includes(pref) ? pref : "auto";
    currentUiLanguagePref = pref;
    resolvedUiLang = pref === "auto" ? detectBrowserUiLang() : pref;

    const url = (typeof browser !== "undefined" && browser.runtime && browser.runtime.getURL)
      ? browser.runtime.getURL(`_locales/${resolvedUiLang}/messages.json`)
      : null;

    if (url) {
      const resp = await fetch(url);
      if (resp && resp.ok) {
        const json = await resp.json();
        activeLocaleDict = Object.assign(Object.create(null), json || {});
      }
    }

    if (typeof document !== "undefined" && document.documentElement) {
      document.documentElement.lang = resolvedUiLang;
    }
    i18nLoadedOnce = true;
  } catch {}
  return { pref: currentUiLanguagePref, lang: resolvedUiLang };
}

function ensureI18nReady() {
  if (i18nLoadedOnce) return Promise.resolve({ pref: currentUiLanguagePref, lang: resolvedUiLang });
  if (!i18nInitPromise) {
    i18nInitPromise = initI18nLanguage().finally(() => {
      i18nInitPromise = null;
    });
  }
  return i18nInitPromise;
}

async function setUiLanguagePreference(pref) {
  const safePref = ["auto", "es", "en"].includes(pref) ? pref : "auto";
  await safeStorageSet({ uiLanguage: safePref });
  return initI18nLanguage(safePref);
}

function t(key, fallback = "", vars = null) {
  let msg = "";
  if (Object.hasOwn(activeLocaleDict, key) && activeLocaleDict[key] && typeof activeLocaleDict[key].message === "string") {
    msg = activeLocaleDict[key].message;
  } else {
    try {
      if (typeof browser !== "undefined" && browser.i18n && typeof browser.i18n.getMessage === "function") {
        msg = browser.i18n.getMessage(key) || "";
      }
    } catch {}
  }

  let out = msg || fallback || key;
  if (vars && typeof vars === "object") {
    for (const [vk, vv] of Object.entries(vars)) {
      out = out.split(`{${vk}}`).join(String(vv ?? ""));
    }
  }
  return out;
}

function applyI18nToDOM(root = document) {
  if (!root || typeof root.querySelectorAll !== "function") return;
  root.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (!key) return;
    const translated = t(key, "");
    if (translated) el.textContent = translated;
  });
  root.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
    const key = el.getAttribute("data-i18n-placeholder");
    if (!key) return;
    const translated = t(key, "");
    if (translated) el.setAttribute("placeholder", translated);
  });
  root.querySelectorAll("[data-i18n-title]").forEach(el => {
    const key = el.getAttribute("data-i18n-title");
    if (!key) return;
    const translated = t(key, "");
    if (translated) el.setAttribute("title", translated);
  });
  root.querySelectorAll("[data-i18n-aria-label]").forEach(el => {
    const key = el.getAttribute("data-i18n-aria-label");
    if (!key) return;
    const translated = t(key, "");
    if (translated) el.setAttribute("aria-label", translated);
  });
}

// ============================================================================
// CATÁLOGO LOCAL DE ALOJAMIENTOS PROPIOS (PAX 2 = 50 €), PALABRAS CLAVE Y COLORES
// ============================================================================
const HIGHLIGHT_COLOR_PALETTE = [
  { hex: "#00d4ff", name: "Cian", nameKey: "colorCian" },
  { hex: "#34d399", name: "Esmeralda", nameKey: "colorEmerald" },
  { hex: "#fde047", name: "Amarillo", nameKey: "colorYellow" },
  { hex: "#fb923c", name: "Naranja", nameKey: "colorOrange" },
  { hex: "#f472b6", name: "Fucsia", nameKey: "colorFuchsia" },
  { hex: "#a78bfa", name: "Violeta", nameKey: "colorViolet" },
  { hex: "#60a5fa", name: "Azul", nameKey: "colorBlue" },
  { hex: "#f87171", name: "Rojo", nameKey: "colorRed" }
];

function getHighlightColorLabel(item) {
  if (!item) return "";
  return item.nameKey ? t(item.nameKey, item.name || item.hex || "") : (item.name || item.hex || "");
}

const DEFAULT_HIGHLIGHT_HEX = "#00d4ff";
const DEFAULT_KEYWORD_HEX = "#fde047";
const DEFAULT_REF_COMP_HEX = "#f97316";
const DEFAULT_PATTERN_HEX = "#facc15";

const DEFAULT_BASE_CURRENCY = "EUR";
const CURRENCY_EXPLORE_OPTION_VALUE = "__EXPLORE_MORE__";
const CURRENCY_MAIN_GROUPS = [
  { key: "latam", labelEs: "🌎 Latinoamérica", labelEn: "🌎 Latin America" },
  { key: "north_america", labelEs: "🌎 América del Norte", labelEn: "🌎 North America" },
  { key: "europe", labelEs: "🌍 Europa (principales)", labelEn: "🌍 Europe (top)" },
  { key: "asia", labelEs: "🌏 Asia (principales)", labelEn: "🌏 Asia (top)" },
  { key: "africa", labelEs: "🌍 África (principales)", labelEn: "🌍 Africa (top)" }
];
const SUPPORTED_CURRENCIES = {
  // --- Latinoamérica (todas — 18) ---
  COP: { code: "COP", symbol: "COL$", position: "prefix", label: "COP (COL$ · Colombia)", mainGroup: "latam", region: "latam", nameEs: "Peso colombiano (Colombia)", nameEn: "Colombian Peso (Colombia)" },
  BRL: { code: "BRL", symbol: "R$", position: "prefix", label: "BRL (R$ · Brasil)", mainGroup: "latam", region: "latam", nameEs: "Real brasileño (Brasil)", nameEn: "Brazilian Real (Brazil)" },
  VES: { code: "VES", symbol: "Bs.", position: "prefix", label: "VES (Bs. · Venezuela)", mainGroup: "latam", region: "latam", nameEs: "Bolívar venezolano (Venezuela)", nameEn: "Venezuelan Bolívar (Venezuela)" },
  PEN: { code: "PEN", symbol: "S/", position: "prefix", label: "PEN (S/ · Perú)", mainGroup: "latam", region: "latam", nameEs: "Sol peruano (Perú)", nameEn: "Peruvian Sol (Peru)" },
  CLP: { code: "CLP", symbol: "CL$", position: "prefix", label: "CLP (CL$ · Chile)", mainGroup: "latam", region: "latam", nameEs: "Peso chileno (Chile)", nameEn: "Chilean Peso (Chile)" },
  MXN: { code: "MXN", symbol: "MX$", position: "prefix", label: "MXN (MX$ · México)", mainGroup: "latam", region: "latam", nameEs: "Peso mexicano (México)", nameEn: "Mexican Peso (Mexico)" },
  ARS: { code: "ARS", symbol: "AR$", position: "prefix", label: "ARS (AR$ · Argentina)", mainGroup: "latam", region: "latam", nameEs: "Peso argentino (Argentina)", nameEn: "Argentine Peso (Argentina)" },
  UYU: { code: "UYU", symbol: "$U", position: "prefix", label: "UYU ($U · Uruguay)", mainGroup: "latam", region: "latam", nameEs: "Peso uruguayo (Uruguay)", nameEn: "Uruguayan Peso (Uruguay)" },
  DOP: { code: "DOP", symbol: "RD$", position: "prefix", label: "DOP (RD$ · Rep. Dominicana)", mainGroup: "latam", region: "latam", nameEs: "Peso dominicano (Rep. Dominicana)", nameEn: "Dominican Peso (Dominican Republic)" },
  CRC: { code: "CRC", symbol: "₡", position: "prefix", label: "CRC (₡ · Costa Rica)", mainGroup: "latam", region: "latam", nameEs: "Colón costarricense (Costa Rica)", nameEn: "Costa Rican Colón (Costa Rica)" },
  PYG: { code: "PYG", symbol: "₲", position: "prefix", label: "PYG (₲ · Paraguay)", mainGroup: "latam", region: "latam", nameEs: "Guaraní paraguayo (Paraguay)", nameEn: "Paraguayan Guaraní (Paraguay)" },
  BOB: { code: "BOB", symbol: "Bs", position: "prefix", label: "BOB (Bs · Bolivia)", mainGroup: "latam", region: "latam", nameEs: "Boliviano (Bolivia)", nameEn: "Bolivian Boliviano (Bolivia)" },
  GTQ: { code: "GTQ", symbol: "Q", position: "prefix", label: "GTQ (Q · Guatemala)", mainGroup: "latam", region: "latam", nameEs: "Quetzal guatemalteco (Guatemala)", nameEn: "Guatemalan Quetzal (Guatemala)" },
  HNL: { code: "HNL", symbol: "L", position: "prefix", label: "HNL (L · Honduras)", mainGroup: "latam", region: "latam", nameEs: "Lempira hondureño (Honduras)", nameEn: "Honduran Lempira (Honduras)" },
  NIO: { code: "NIO", symbol: "C$", position: "prefix", label: "NIO (C$ · Nicaragua)", mainGroup: "latam", region: "latam", nameEs: "Córdoba nicaragüense (Nicaragua)", nameEn: "Nicaraguan Córdoba (Nicaragua)" },
  PAB: { code: "PAB", symbol: "B/.", position: "prefix", label: "PAB (B/. · Panamá)", mainGroup: "latam", region: "latam", nameEs: "Balboa panameño (Panamá)", nameEn: "Panamanian Balboa (Panama)" },
  CUP: { code: "CUP", symbol: "CUP", position: "suffix_space", label: "CUP (Cuba)", mainGroup: "latam", region: "latam", nameEs: "Peso cubano (Cuba)", nameEn: "Cuban Peso (Cuba)" },
  HTG: { code: "HTG", symbol: "HTG", position: "suffix_space", label: "HTG (Haití)", mainGroup: "latam", region: "latam", nameEs: "Gourde haitiano (Haití)", nameEn: "Haitian Gourde (Haiti)" },

  // --- América del Norte (2) ---
  USD: { code: "USD", symbol: "$", position: "prefix", label: "USD ($ · EE. UU. / Ecuador / El Salvador)", mainGroup: "north_america", region: "north_america", nameEs: "Dólar estadounidense (EE. UU., Ecuador, El Salvador)", nameEn: "US Dollar (USA, Ecuador, El Salvador)" },
  CAD: { code: "CAD", symbol: "CA$", position: "prefix", label: "CAD (CA$ · Canadá)", mainGroup: "north_america", region: "north_america", nameEs: "Dólar canadiense (Canadá)", nameEn: "Canadian Dollar (Canada)" },

  // --- Europa (Euro + 2 más populares — 3) ---
  EUR: { code: "EUR", symbol: "€", position: "suffix", label: "EUR (€ · Euro)", mainGroup: "europe", region: "europe", nameEs: "Euro (Zona Euro / España)", nameEn: "Euro (Eurozone / Spain)" },
  GBP: { code: "GBP", symbol: "£", position: "prefix", label: "GBP (£ · Reino Unido)", mainGroup: "europe", region: "europe", nameEs: "Libra esterlina (Reino Unido)", nameEn: "British Pound (United Kingdom)" },
  CHF: { code: "CHF", symbol: "CHF", position: "suffix_space", label: "CHF (Suiza)", mainGroup: "europe", region: "europe", nameEs: "Franco suizo (Suiza)", nameEn: "Swiss Franc (Switzerland)" },

  // --- Asia (3 más populares — 3) ---
  JPY: { code: "JPY", symbol: "¥", position: "prefix", label: "JPY (¥ · Japón)", mainGroup: "asia", region: "asia", nameEs: "Yen japonés (Japón)", nameEn: "Japanese Yen (Japan)" },
  CNY: { code: "CNY", symbol: "CN¥", position: "prefix", label: "CNY (CN¥ · China)", mainGroup: "asia", region: "asia", nameEs: "Yuan chino (China)", nameEn: "Chinese Yuan (China)" },
  INR: { code: "INR", symbol: "₹", position: "prefix", label: "INR (₹ · India)", mainGroup: "asia", region: "asia", nameEs: "Rupia india (India)", nameEn: "Indian Rupee (India)" },

  // --- África (3 más populares — 3) ---
  ZAR: { code: "ZAR", symbol: "R", position: "prefix", label: "ZAR (R · Sudáfrica)", mainGroup: "africa", region: "africa", nameEs: "Rand sudafricano (Sudáfrica)", nameEn: "South African Rand (South Africa)" },
  MAD: { code: "MAD", symbol: "MAD", position: "suffix_space", label: "MAD (Marruecos)", mainGroup: "africa", region: "africa", nameEs: "Dírham marroquí (Marruecos)", nameEn: "Moroccan Dirham (Morocco)" },
  EGP: { code: "EGP", symbol: "E£", position: "prefix", label: "EGP (E£ · Egipto)", mainGroup: "africa", region: "africa", nameEs: "Libra egipcia (Egipto)", nameEn: "Egyptian Pound (Egypt)" },

  // --- Resto del mundo (accesible desde "Explorar más monedas" + retrocompatibilidad v1.0.0) ---
  // Europa extendida
  PLN: { code: "PLN", symbol: "PLN", position: "suffix_space", label: "PLN (zł · Polonia)", mainGroup: null, region: "europe", nameEs: "Esloti polaco (Polonia)", nameEn: "Polish Zloty (Poland)" },
  SEK: { code: "SEK", symbol: "SEK", position: "suffix_space", label: "SEK (kr · Suecia)", mainGroup: null, region: "europe", nameEs: "Corona sueca (Suecia)", nameEn: "Swedish Krona (Sweden)" },
  DKK: { code: "DKK", symbol: "DKK", position: "suffix_space", label: "DKK (kr · Dinamarca)", mainGroup: null, region: "europe", nameEs: "Corona danesa (Dinamarca)", nameEn: "Danish Krone (Denmark)" },
  CZK: { code: "CZK", symbol: "CZK", position: "suffix_space", label: "CZK (Kč · Chequia)", mainGroup: null, region: "europe", nameEs: "Corona checa (Rep. Checa)", nameEn: "Czech Koruna (Czechia)" },
  HUF: { code: "HUF", symbol: "HUF", position: "suffix_space", label: "HUF (Ft · Hungría)", mainGroup: null, region: "europe", nameEs: "Forinto húngaro (Hungría)", nameEn: "Hungarian Forint (Hungary)" },
  RON: { code: "RON", symbol: "RON", position: "suffix_space", label: "RON (lei · Rumanía)", mainGroup: null, region: "europe", nameEs: "Leu rumano (Rumanía)", nameEn: "Romanian Leu (Romania)" },
  NOK: { code: "NOK", symbol: "NOK", position: "suffix_space", label: "NOK (kr · Noruega)", mainGroup: null, region: "europe", nameEs: "Corona noruega (Noruega)", nameEn: "Norwegian Krone (Norway)" },
  ISK: { code: "ISK", symbol: "ISK", position: "suffix_space", label: "ISK (kr · Islandia)", mainGroup: null, region: "europe", nameEs: "Corona islandesa (Islandia)", nameEn: "Icelandic Króna (Iceland)" },
  TRY: { code: "TRY", symbol: "₺", position: "prefix", label: "TRY (₺ · Turquía)", mainGroup: null, region: "europe", nameEs: "Lira turca (Turquía)", nameEn: "Turkish Lira (Turkey)" },
  BGN: { code: "BGN", symbol: "BGN", position: "suffix_space", label: "BGN (лв · Bulgaria)", mainGroup: null, region: "europe", nameEs: "Lev búlgaro (Bulgaria)", nameEn: "Bulgarian Lev (Bulgaria)" },
  UAH: { code: "UAH", symbol: "₴", position: "prefix", label: "UAH (₴ · Ucrania)", mainGroup: null, region: "europe", nameEs: "Grivna ucraniana (Ucrania)", nameEn: "Ukrainian Hryvnia (Ukraine)" },
  RSD: { code: "RSD", symbol: "RSD", position: "suffix_space", label: "RSD (Serbia)", mainGroup: null, region: "europe", nameEs: "Dinar serbio (Serbia)", nameEn: "Serbian Dinar (Serbia)" },
  BAM: { code: "BAM", symbol: "BAM", position: "suffix_space", label: "BAM (Bosnia)", mainGroup: null, region: "europe", nameEs: "Marco convertible (Bosnia)", nameEn: "Convertible Mark (Bosnia)" },
  MKD: { code: "MKD", symbol: "MKD", position: "suffix_space", label: "MKD (Macedonia del Norte)", mainGroup: null, region: "europe", nameEs: "Denar macedonio (Macedonia)", nameEn: "Macedonian Denar (North Macedonia)" },
  ALL: { code: "ALL", symbol: "ALL", position: "suffix_space", label: "ALL (Albania)", mainGroup: null, region: "europe", nameEs: "Lek albanés (Albania)", nameEn: "Albanian Lek (Albania)" },
  MDL: { code: "MDL", symbol: "MDL", position: "suffix_space", label: "MDL (Moldavia)", mainGroup: null, region: "europe", nameEs: "Leu moldavo (Moldavia)", nameEn: "Moldovan Leu (Moldova)" },
  GEL: { code: "GEL", symbol: "GEL", position: "suffix_space", label: "GEL (Georgia)", mainGroup: null, region: "europe", nameEs: "Lari georgiano (Georgia)", nameEn: "Georgian Lari (Georgia)" },
  AMD: { code: "AMD", symbol: "AMD", position: "suffix_space", label: "AMD (Armenia)", mainGroup: null, region: "europe", nameEs: "Dram armenio (Armenia)", nameEn: "Armenian Dram (Armenia)" },
  AZN: { code: "AZN", symbol: "AZN", position: "suffix_space", label: "AZN (Azerbaiyán)", mainGroup: null, region: "europe", nameEs: "Manat azerí (Azerbaiyán)", nameEn: "Azerbaijani Manat (Azerbaijan)" },
  HRK: { code: "HRK", symbol: "HRK", position: "suffix_space", label: "HRK (Croacia hist.)", mainGroup: null, region: "europe", nameEs: "Kuna croata (hist.)", nameEn: "Croatian Kuna (legacy)" },

  // Asia y Oceanía extendida
  AUD: { code: "AUD", symbol: "AU$", position: "prefix", label: "AUD (AU$ · Australia)", mainGroup: null, region: "oceania", nameEs: "Dólar australiano (Australia)", nameEn: "Australian Dollar (Australia)" },
  NZD: { code: "NZD", symbol: "NZ$", position: "prefix", label: "NZD (NZ$ · Nueva Zelanda)", mainGroup: null, region: "oceania", nameEs: "Dólar neozelandés (Nueva Zelanda)", nameEn: "New Zealand Dollar (New Zealand)" },
  FJD: { code: "FJD", symbol: "FJ$", position: "prefix", label: "FJD (FJ$ · Fiyi)", mainGroup: null, region: "oceania", nameEs: "Dólar fiyiano (Fiyi)", nameEn: "Fijian Dollar (Fiji)" },
  XPF: { code: "XPF", symbol: "XPF", position: "suffix_space", label: "XPF (Polinesia Fr.)", mainGroup: null, region: "oceania", nameEs: "Franco CFP (Polinesia Francesa)", nameEn: "CFP Franc (French Polynesia)" },
  KRW: { code: "KRW", symbol: "₩", position: "prefix", label: "KRW (₩ · Corea del Sur)", mainGroup: null, region: "asia", nameEs: "Won surcoreano (Corea del Sur)", nameEn: "South Korean Won (South Korea)" },
  SGD: { code: "SGD", symbol: "S$", position: "prefix", label: "SGD (S$ · Singapur)", mainGroup: null, region: "asia", nameEs: "Dólar de Singapur (Singapur)", nameEn: "Singapore Dollar (Singapore)" },
  HKD: { code: "HKD", symbol: "HK$", position: "prefix", label: "HKD (HK$ · Hong Kong)", mainGroup: null, region: "asia", nameEs: "Dólar de Hong Kong (Hong Kong)", nameEn: "Hong Kong Dollar (Hong Kong)" },
  TWD: { code: "TWD", symbol: "NT$", position: "prefix", label: "TWD (NT$ · Taiwán)", mainGroup: null, region: "asia", nameEs: "Nuevo dólar taiwanés (Taiwán)", nameEn: "New Taiwan Dollar (Taiwan)" },
  THB: { code: "THB", symbol: "฿", position: "prefix", label: "THB (฿ · Tailandia)", mainGroup: null, region: "asia", nameEs: "Baht tailandés (Tailandia)", nameEn: "Thai Baht (Thailand)" },
  MYR: { code: "MYR", symbol: "RM", position: "prefix", label: "MYR (RM · Malasia)", mainGroup: null, region: "asia", nameEs: "Ringgit malayo (Malasia)", nameEn: "Malaysian Ringgit (Malaysia)" },
  IDR: { code: "IDR", symbol: "Rp", position: "prefix", label: "IDR (Rp · Indonesia)", mainGroup: null, region: "asia", nameEs: "Rupia indonesia (Indonesia)", nameEn: "Indonesian Rupiah (Indonesia)" },
  PHP: { code: "PHP", symbol: "₱", position: "prefix", label: "PHP (₱ · Filipinas)", mainGroup: null, region: "asia", nameEs: "Peso filipino (Filipinas)", nameEn: "Philippine Peso (Philippines)" },
  VND: { code: "VND", symbol: "₫", position: "suffix", label: "VND (₫ · Vietnam)", mainGroup: null, region: "asia", nameEs: "Dong vietnamita (Vietnam)", nameEn: "Vietnamese Dong (Vietnam)" },
  PKR: { code: "PKR", symbol: "PKR", position: "suffix_space", label: "PKR (Pakistán)", mainGroup: null, region: "asia", nameEs: "Rupia pakistaní (Pakistán)", nameEn: "Pakistani Rupee (Pakistan)" },
  BDT: { code: "BDT", symbol: "BDT", position: "suffix_space", label: "BDT (Bangladés)", mainGroup: null, region: "asia", nameEs: "Taka bangladesí (Bangladés)", nameEn: "Bangladeshi Taka (Bangladesh)" },
  LKR: { code: "LKR", symbol: "LKR", position: "suffix_space", label: "LKR (Sri Lanka)", mainGroup: null, region: "asia", nameEs: "Rupia esrilanquesa (Sri Lanka)", nameEn: "Sri Lankan Rupee (Sri Lanka)" },
  NPR: { code: "NPR", symbol: "NPR", position: "suffix_space", label: "NPR (Nepal)", mainGroup: null, region: "asia", nameEs: "Rupia nepalí (Nepal)", nameEn: "Nepalese Rupee (Nepal)" },
  MVR: { code: "MVR", symbol: "MVR", position: "suffix_space", label: "MVR (Maldivas)", mainGroup: null, region: "asia", nameEs: "Rufiyaa maldiva (Maldivas)", nameEn: "Maldivian Rufiyaa (Maldives)" },
  KHR: { code: "KHR", symbol: "KHR", position: "suffix_space", label: "KHR (Camboya)", mainGroup: null, region: "asia", nameEs: "Riel camboyano (Camboya)", nameEn: "Cambodian Riel (Cambodia)" },
  LAK: { code: "LAK", symbol: "LAK", position: "suffix_space", label: "LAK (Laos)", mainGroup: null, region: "asia", nameEs: "Kip laosiano (Laos)", nameEn: "Lao Kip (Laos)" },
  MMK: { code: "MMK", symbol: "MMK", position: "suffix_space", label: "MMK (Myanmar)", mainGroup: null, region: "asia", nameEs: "Kyat birmano (Myanmar)", nameEn: "Myanmar Kyat (Myanmar)" },
  MNT: { code: "MNT", symbol: "MNT", position: "suffix_space", label: "MNT (Mongolia)", mainGroup: null, region: "asia", nameEs: "Tugrik mongol (Mongolia)", nameEn: "Mongolian Tugrik (Mongolia)" },
  KZT: { code: "KZT", symbol: "KZT", position: "suffix_space", label: "KZT (Kazajistán)", mainGroup: null, region: "asia", nameEs: "Tenge kazajo (Kazajistán)", nameEn: "Kazakhstani Tenge (Kazakhstan)" },
  UZS: { code: "UZS", symbol: "UZS", position: "suffix_space", label: "UZS (Uzbekistán)", mainGroup: null, region: "asia", nameEs: "Som uzbeko (Uzbekistán)", nameEn: "Uzbekistani Som (Uzbekistan)" },
  MOP: { code: "MOP", symbol: "MOP", position: "suffix_space", label: "MOP (Macao)", mainGroup: null, region: "asia", nameEs: "Pataca macaense (Macao)", nameEn: "Macanese Pataca (Macau)" },
  BND: { code: "BND", symbol: "BND", position: "suffix_space", label: "BND (Brunéi)", mainGroup: null, region: "asia", nameEs: "Dólar de Brunéi (Brunéi)", nameEn: "Brunei Dollar (Brunei)" },

  // Oriente Medio
  AED: { code: "AED", symbol: "AED", position: "suffix_space", label: "AED (Emiratos Árabes)", mainGroup: null, region: "middle_east", nameEs: "Dírham de Emiratos (EAU)", nameEn: "UAE Dirham (UAE)" },
  SAR: { code: "SAR", symbol: "SAR", position: "suffix_space", label: "SAR (Arabia Saudita)", mainGroup: null, region: "middle_east", nameEs: "Riyal saudí (Arabia Saudita)", nameEn: "Saudi Riyal (Saudi Arabia)" },
  QAR: { code: "QAR", symbol: "QAR", position: "suffix_space", label: "QAR (Catar)", mainGroup: null, region: "middle_east", nameEs: "Riyal catarí (Catar)", nameEn: "Qatari Riyal (Qatar)" },
  KWD: { code: "KWD", symbol: "KWD", position: "suffix_space", label: "KWD (Kuwait)", mainGroup: null, region: "middle_east", nameEs: "Dinar kuwaití (Kuwait)", nameEn: "Kuwaiti Dinar (Kuwait)" },
  OMR: { code: "OMR", symbol: "OMR", position: "suffix_space", label: "OMR (Omán)", mainGroup: null, region: "middle_east", nameEs: "Rial omaní (Omán)", nameEn: "Omani Rial (Oman)" },
  BHD: { code: "BHD", symbol: "BHD", position: "suffix_space", label: "BHD (Baréin)", mainGroup: null, region: "middle_east", nameEs: "Dinar bareiní (Baréin)", nameEn: "Bahraini Dinar (Bahrain)" },
  ILS: { code: "ILS", symbol: "₪", position: "prefix", label: "ILS (₪ · Israel)", mainGroup: null, region: "middle_east", nameEs: "Séquel israelí (Israel)", nameEn: "Israeli New Shekel (Israel)" },
  JOD: { code: "JOD", symbol: "JOD", position: "suffix_space", label: "JOD (Jordania)", mainGroup: null, region: "middle_east", nameEs: "Dinar jordano (Jordania)", nameEn: "Jordanian Dinar (Jordan)" },
  LBP: { code: "LBP", symbol: "LBP", position: "suffix_space", label: "LBP (Líbano)", mainGroup: null, region: "middle_east", nameEs: "Libra libanesa (Líbano)", nameEn: "Lebanese Pound (Lebanon)" },
  IQD: { code: "IQD", symbol: "IQD", position: "suffix_space", label: "IQD (Irak)", mainGroup: null, region: "middle_east", nameEs: "Dinar iraquí (Irak)", nameEn: "Iraqi Dinar (Iraq)" },

  // África extendida
  NGN: { code: "NGN", symbol: "₦", position: "prefix", label: "NGN (₦ · Nigeria)", mainGroup: null, region: "africa", nameEs: "Naira nigeriana (Nigeria)", nameEn: "Nigerian Naira (Nigeria)" },
  KES: { code: "KES", symbol: "KES", position: "suffix_space", label: "KES (Kenia)", mainGroup: null, region: "africa", nameEs: "Chelín keniano (Kenia)", nameEn: "Kenyan Shilling (Kenya)" },
  GHS: { code: "GHS", symbol: "₵", position: "prefix", label: "GHS (₵ · Ghana)", mainGroup: null, region: "africa", nameEs: "Cedi ghanés (Ghana)", nameEn: "Ghanaian Cedi (Ghana)" },
  TND: { code: "TND", symbol: "TND", position: "suffix_space", label: "TND (Túnez)", mainGroup: null, region: "africa", nameEs: "Dinar tunecino (Túnez)", nameEn: "Tunisian Dinar (Tunisia)" },
  DZD: { code: "DZD", symbol: "DZD", position: "suffix_space", label: "DZD (Argelia)", mainGroup: null, region: "africa", nameEs: "Dinar argelino (Argelia)", nameEn: "Algerian Dinar (Algeria)" },
  TZS: { code: "TZS", symbol: "TZS", position: "suffix_space", label: "TZS (Tanzania)", mainGroup: null, region: "africa", nameEs: "Chelín tanzano (Tanzania)", nameEn: "Tanzanian Shilling (Tanzania)" },
  UGX: { code: "UGX", symbol: "UGX", position: "suffix_space", label: "UGX (Uganda)", mainGroup: null, region: "africa", nameEs: "Chelín ugandés (Uganda)", nameEn: "Ugandan Shilling (Uganda)" },
  ETB: { code: "ETB", symbol: "ETB", position: "suffix_space", label: "ETB (Etiopía)", mainGroup: null, region: "africa", nameEs: "Birr etíope (Etiopía)", nameEn: "Ethiopian Birr (Ethiopia)" },
  MUR: { code: "MUR", symbol: "MUR", position: "suffix_space", label: "MUR (Mauricio)", mainGroup: null, region: "africa", nameEs: "Rupia mauriciana (Mauricio)", nameEn: "Mauritian Rupee (Mauritius)" },
  NAD: { code: "NAD", symbol: "NAD", position: "suffix_space", label: "NAD (Namibia)", mainGroup: null, region: "africa", nameEs: "Dólar namibio (Namibia)", nameEn: "Namibian Dollar (Namibia)" },
  BWP: { code: "BWP", symbol: "BWP", position: "suffix_space", label: "BWP (Botsuana)", mainGroup: null, region: "africa", nameEs: "Pula botsuanesa (Botsuana)", nameEn: "Botswana Pula (Botswana)" },
  RWF: { code: "RWF", symbol: "RWF", position: "suffix_space", label: "RWF (Ruanda)", mainGroup: null, region: "africa", nameEs: "Franco ruandés (Ruanda)", nameEn: "Rwandan Franc (Rwanda)" },
  ZMW: { code: "ZMW", symbol: "ZMW", position: "suffix_space", label: "ZMW (Zambia)", mainGroup: null, region: "africa", nameEs: "Kwacha zambiano (Zambia)", nameEn: "Zambian Kwacha (Zambia)" },
  AOA: { code: "AOA", symbol: "AOA", position: "suffix_space", label: "AOA (Angola)", mainGroup: null, region: "africa", nameEs: "Kwanza angoleño (Angola)", nameEn: "Angolan Kwanza (Angola)" },
  MZN: { code: "MZN", symbol: "MZN", position: "suffix_space", label: "MZN (Mozambique)", mainGroup: null, region: "africa", nameEs: "Metical mozambiqueño (Mozambique)", nameEn: "Mozambican Metical (Mozambique)" },
  XOF: { code: "XOF", symbol: "XOF", position: "suffix_space", label: "XOF (África Occ.)", mainGroup: null, region: "africa", nameEs: "Franco CFA BCEAO (África Occ.)", nameEn: "West African CFA Franc" },
  XAF: { code: "XAF", symbol: "XAF", position: "suffix_space", label: "XAF (África Cent.)", mainGroup: null, region: "africa", nameEs: "Franco CFA BEAC (África Cent.)", nameEn: "Central African CFA Franc" },
  SCR: { code: "SCR", symbol: "SCR", position: "suffix_space", label: "SCR (Seychelles)", mainGroup: null, region: "africa", nameEs: "Rupia de Seychelles", nameEn: "Seychellois Rupee (Seychelles)" },
  CVE: { code: "CVE", symbol: "CVE", position: "suffix_space", label: "CVE (Cabo Verde)", mainGroup: null, region: "africa", nameEs: "Escudo caboverdiano", nameEn: "Cape Verdean Escudo" },

  // Caribe y otros América
  JMD: { code: "JMD", symbol: "J$", position: "prefix", label: "JMD (J$ · Jamaica)", mainGroup: null, region: "caribbean", nameEs: "Dólar jamaiquino (Jamaica)", nameEn: "Jamaican Dollar (Jamaica)" },
  TTD: { code: "TTD", symbol: "TT$", position: "prefix", label: "TTD (TT$ · Trinidad y Tobago)", mainGroup: null, region: "caribbean", nameEs: "Dólar de Trinidad y Tobago", nameEn: "Trinidad & Tobago Dollar" },
  BSD: { code: "BSD", symbol: "B$", position: "prefix", label: "BSD (B$ · Bahamas)", mainGroup: null, region: "caribbean", nameEs: "Dólar bahameño (Bahamas)", nameEn: "Bahamian Dollar (Bahamas)" },
  BBD: { code: "BBD", symbol: "Bds$", position: "prefix", label: "BBD (Bds$ · Barbados)", mainGroup: null, region: "caribbean", nameEs: "Dólar barbadense (Barbados)", nameEn: "Barbadian Dollar (Barbados)" },
  BZD: { code: "BZD", symbol: "BZ$", position: "prefix", label: "BZD (BZ$ · Belice)", mainGroup: null, region: "caribbean", nameEs: "Dólar beliceño (Belice)", nameEn: "Belize Dollar (Belize)" },
  GYD: { code: "GYD", symbol: "GY$", position: "prefix", label: "GYD (GY$ · Guyana)", mainGroup: null, region: "caribbean", nameEs: "Dólar guyanés (Guyana)", nameEn: "Guyanese Dollar (Guyana)" },
  SRD: { code: "SRD", symbol: "SRD", position: "suffix_space", label: "SRD (Surinam)", mainGroup: null, region: "caribbean", nameEs: "Dólar surinamés (Surinam)", nameEn: "Surinamese Dollar (Suriname)" },
  AWG: { code: "AWG", symbol: "AWG", position: "suffix_space", label: "AWG (Aruba)", mainGroup: null, region: "caribbean", nameEs: "Florín arubeño (Aruba)", nameEn: "Aruban Florin (Aruba)" },
  ANG: { code: "ANG", symbol: "ANG", position: "suffix_space", label: "ANG (Curazao/S. Martín)", mainGroup: null, region: "caribbean", nameEs: "Florín antillano (Curazao)", nameEn: "Netherlands Antillean Guilder" },
  XCD: { code: "XCD", symbol: "EC$", position: "prefix", label: "XCD (EC$ · Caribe Oriental)", mainGroup: null, region: "caribbean", nameEs: "Dólar del Caribe Oriental", nameEn: "East Caribbean Dollar" },
  KYD: { code: "KYD", symbol: "CI$", position: "prefix", label: "KYD (CI$ · Islas Caimán)", mainGroup: null, region: "caribbean", nameEs: "Dólar de Islas Caimán", nameEn: "Cayman Islands Dollar" },
  BMD: { code: "BMD", symbol: "BMD", position: "suffix_space", label: "BMD (Bermudas)", mainGroup: null, region: "caribbean", nameEs: "Dólar bermudeño (Bermudas)", nameEn: "Bermudian Dollar (Bermuda)" }
};

function getExtendedCurrenciesCount() {
  return Object.values(SUPPORTED_CURRENCIES).filter(c => !c.mainGroup).length;
}

function getCurrencyRegionLabel(regionKey, lang = resolvedUiLang) {
  const isEn = lang === "en";
  if (regionKey === "latam") return isEn ? "Latin America" : "Latinoamérica";
  if (regionKey === "north_america") return isEn ? "North America" : "América del Norte";
  if (regionKey === "europe") return isEn ? "Europe" : "Europa";
  if (regionKey === "asia") return isEn ? "Asia" : "Asia";
  if (regionKey === "oceania") return isEn ? "Oceania" : "Oceanía";
  if (regionKey === "middle_east") return isEn ? "Middle East" : "Oriente Medio";
  if (regionKey === "africa") return isEn ? "Africa" : "África";
  if (regionKey === "caribbean") return isEn ? "Caribbean" : "Caribe";
  return isEn ? "World" : "Mundo";
}

function populateCurrencySelect(selectEl, selectedCode = DEFAULT_BASE_CURRENCY, lang = resolvedUiLang) {
  if (!selectEl || typeof document === "undefined") return;
  const cleanSel = normalizeCurrencyCode(selectedCode, DEFAULT_BASE_CURRENCY);
  const isEn = lang === "en";
  selectEl.replaceChildren();

  const selMeta = SUPPORTED_CURRENCIES[cleanSel];
  if (selMeta && !selMeta.mainGroup) {
    const grpSel = document.createElement("optgroup");
    grpSel.label = isEn ? "⭐ Selected (extended)" : "⭐ Seleccionada (extendida)";
    const optSel = document.createElement("option");
    optSel.value = selMeta.code;
    optSel.textContent = selMeta.label;
    grpSel.appendChild(optSel);
    selectEl.appendChild(grpSel);
  }

  for (const grp of CURRENCY_MAIN_GROUPS) {
    const optGroup = document.createElement("optgroup");
    optGroup.label = isEn ? grp.labelEn : grp.labelEs;
    for (const meta of Object.values(SUPPORTED_CURRENCIES)) {
      if (meta.mainGroup !== grp.key) continue;
      const opt = document.createElement("option");
      opt.value = meta.code;
      opt.textContent = meta.label;
      optGroup.appendChild(opt);
    }
    selectEl.appendChild(optGroup);
  }

  const extCount = getExtendedCurrenciesCount();
  const exploreOpt = document.createElement("option");
  exploreOpt.value = CURRENCY_EXPLORE_OPTION_VALUE;
  exploreOpt.textContent = isEn
    ? `🌐 Explore more currencies (+${extCount})...`
    : `🌐 Explorar más monedas (+${extCount})...`;
  selectEl.appendChild(exploreOpt);
  selectEl.value = cleanSel;
}

function searchExtendedCurrencies(rawQuery = "", lang = resolvedUiLang) {
  const qNorm = String(rawQuery || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  const all = Object.values(SUPPORTED_CURRENCIES);
  const pool = qNorm ? all : all.filter(c => !c.mainGroup);
  const hits = pool.filter(meta => {
    if (!qNorm) return true;
    const hay = `${meta.code} ${meta.symbol} ${meta.label} ${meta.nameEs || ""} ${meta.nameEn || ""} ${getCurrencyRegionLabel(meta.region, lang)}`
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
    return hay.includes(qNorm);
  });
  return hits.sort((a, b) => a.code.localeCompare(b.code));
}

// --- Recordatorio configurable de "Hora de descansar" (2 fases + validación estricta) ---
const REST_REMINDER_PRESET_MINUTES = [30, 45, 50, 60, 90];
const DEFAULT_REST_REMINDER_MINUTES = 50;
const MAX_REST_REMINDER_MINUTES = 240;

function validateCustomRestReminderMinutes(rawVal) {
  const str = String(rawVal ?? "").trim();
  if (!str || !/^\d+$/.test(str)) {
    return { ok: false, value: null, reason: "invalid" };
  }
  const n = Number(str);
  if (!Number.isInteger(n)) return { ok: false, value: null, reason: "invalid" };
  if (n <= 30) return { ok: false, value: null, reason: "too_low" };
  if (n > MAX_REST_REMINDER_MINUTES) return { ok: false, value: null, reason: "too_high" };
  if (REST_REMINDER_PRESET_MINUTES.includes(n)) {
    return { ok: false, value: null, reason: "is_preset" };
  }
  return { ok: true, value: n, reason: "" };
}

function normalizeRestReminderMinutes(rawVal, fallback = DEFAULT_REST_REMINDER_MINUTES) {
  const n = Math.round(Number(rawVal));
  if (!Number.isInteger(n)) return fallback;
  if (REST_REMINDER_PRESET_MINUTES.includes(n)) return n;
  if (n > 30 && n <= MAX_REST_REMINDER_MINUTES) return n;
  return fallback;
}

const REST_REMINDER_NATURAL_BREAK_MS = 15 * 60 * 1000;

function advanceRestReminderStreakState(prevState, nowMs = Date.now(), naturalBreakMs = REST_REMINDER_NATURAL_BREAK_MS) {
  const safeNow = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const safeBreakMs = Math.max(60 * 1000, Number(naturalBreakMs) || REST_REMINDER_NATURAL_BREAK_MS);
  const next = {
    workStreakSec: Math.max(0, Number(prevState?.workStreakSec) || 0),
    lastWorkAtMs: Math.max(0, Number(prevState?.lastWorkAtMs) || 0),
    phase: Number(prevState?.phase) === 1 || Number(prevState?.phase) === 2 ? Number(prevState.phase) : 0,
    snoozedUntilMs: Math.max(0, Number(prevState?.snoozedUntilMs) || 0),
    pendingGameLaunch: Boolean(prevState?.pendingGameLaunch),
    breakUntilMs: Math.max(0, Number(prevState?.breakUntilMs) || 0),
    lastTipIdx: Number.isInteger(Number(prevState?.lastTipIdx)) ? Number(prevState.lastTipIdx) : -1
  };

  if (next.lastWorkAtMs > 0 && (safeNow - next.lastWorkAtMs) >= safeBreakMs) {
    next.workStreakSec = 0;
    next.phase = 0;
    next.snoozedUntilMs = 0;
    next.pendingGameLaunch = false;
  } else if (next.lastWorkAtMs > 0 && safeNow > next.lastWorkAtMs) {
    const gapMs = safeNow - next.lastWorkAtMs;
    if (gapMs < safeBreakMs) {
      next.workStreakSec += Math.round(gapMs / 1000);
    }
  }

  // Si venció el enfriamiento tras Fase 1/2 sin completar pausa de 15 min, re-habilita phase = 0
  if (next.phase !== 0 && next.snoozedUntilMs > 0 && safeNow >= next.snoozedUntilMs) {
    next.phase = 0;
    next.pendingGameLaunch = false;
  }

  next.lastWorkAtMs = safeNow;
  return next;
}

const WELLNESS_CURIOUS_FACTS = {
  es: [
    "Dato curioso: Al mirar una pantalla parpadeas hasta un 60 % menos. Cierra los ojos 10 segundos y respira hondo.",
    "Dato curioso: El cerebro recuerda mejor los patrones tras una pausa corta que durante una hora seguida sin descanso.",
    "Dato curioso: Los hoteles empezaron a usar tarifas dinámicas en los años 90 inspirados en las aerolíneas.",
    "Dato curioso: La regla 20-20-20 (mirar a 6 m durante 20 s) reduce drásticamente la fatiga visual en jornadas largas.",
    "Dato curioso: Caminar solo 3 minutos mejora la oxigenación cerebral y la precisión al tomar decisiones.",
    "Dato curioso: Japón alberga el hotel más antiguo del mundo en activo, fundado en el año 705 (Nishiyama Onsen Keiunkan).",
    "Dato curioso: Tomar agua antes de sentir sed ayuda a mantener el enfoque sin depender tanto de la cafeína.",
    "Dato curioso: Un micro-descanso cada ~50 minutos puede aumentar la productividad sostenida más que trabajar 2 horas seguidas.",
    "Dato curioso: La luz cálida al final de la jornada facilita que tu cerebro desconecte mejor al terminar.",
    "Dato curioso: Estirar hombros y cuello 30 segundos alivia hasta el 40 % de la tensión acumulada frente al monitor.",
    "Dato curioso: En Venecia hay más de 400 puentes que conectan unas 118 pequeñas islas.",
    "Dato curioso: La sonrisa —incluso breve— libera endorfinas y reduce el cortisol acumulado durante tareas repetitivas.",
    "Dato curioso: Islandia casi no tiene mosquitos gracias a sus ciclos rápidos de congelación y deshielo.",
    "Dato curioso: El color azul en las interfaces calma, pero la luz natural de una ventana recarga tu reloj biológico.",
    "Dato curioso: En Finlandia existen más saunas que automóviles: descansar allí es parte esencial de su cultura.",
    "Dato curioso: Alternar postura o ponerte de pie 2 minutos activa la circulación y despeja la mente al instante.",
    "Dato curioso: El primer sitio de reservas hoteleras online nació a mediados de los años 90; antes todo se hacía por teléfono o fax.",
    "Dato curioso: Tu mente toma mejores decisiones de precio cuando no está fatigada ni con prisa."
  ],
  en: [
    "Fun fact: You blink up to 60% less while staring at a screen. Close your eyes for 10 seconds and take a slow breath.",
    "Fun fact: Your brain spots patterns more accurately after a short pause than during a non-stop hour.",
    "Fun fact: Hotels adopted dynamic pricing in the 1990s, inspired by airline yield management.",
    "Fun fact: The 20-20-20 rule (look 20 ft away for 20 s) dramatically cuts eye strain on long sessions.",
    "Fun fact: Just a 3-minute walk boosts brain oxygenation and sharpens decision-making.",
    "Fun fact: Japan is home to the world's oldest operating hotel, founded in 705 AD (Nishiyama Onsen Keiunkan).",
    "Fun fact: Drinking water before feeling thirsty sustains focus without relying purely on caffeine.",
    "Fun fact: A micro-break every ~50 minutes beats pushing non-stop for two straight hours.",
    "Fun fact: Warm ambient light late in the session helps your brain unwind more smoothly afterward.",
    "Fun fact: Rolling your shoulders and stretching your neck for 30 s relieves desk tension fast.",
    "Fun fact: Venice has over 400 bridges linking around 118 small islands.",
    "Fun fact: Even a brief smile lowers stress hormones built up during repetitive analytical work.",
    "Fun fact: Iceland has virtually no mosquitoes thanks to its rapid freeze-thaw weather cycles.",
    "Fun fact: Natural daylight from a window resets your circadian rhythm far better than screen light.",
    "Fun fact: Finland has more saunas than cars—intentional rest is deeply woven into daily life.",
    "Fun fact: Standing up for 2 minutes boosts circulation and clears mental fog right away.",
    "Fun fact: The first online hotel booking sites appeared in the mid-90s; before that, everything used phone or fax.",
    "Fun fact: Pricing judgment is sharpest when you are calm and well-rested, never rushed."
  ]
};

const WELLNESS_MOTIVATIONAL_QUOTES = {
  es: [
    "Vas a un gran ritmo: un respiro corto ahora hará que el resto de la jornada vuele.",
    "Trabajar bien también significa parar a tiempo. ¡Cuida tu vista y tu energía!",
    "Tu foco vale oro: regálate una pausa y vuelve con la mente fresca.",
    "Gran progreso hoy. Estira los brazos, relaja los hombros y recarga baterías.",
    "Los mejores resultados llegan cuando combinas constancia con descanso inteligente.",
    "¡Pausa merecida! Relájate un momento para seguir tomando decisiones acertadas.",
    "Un descanso de 15 minutos no te atrasa: te devuelve claridad para rendir el doble.",
    "Has estado muy concentrado: es momento ideal para despejar la mente unos minutos.",
    "La calma y la precisión son tu mejor ventaja competitiva.",
    "Hiciste un trabajo excelente hasta aquí. Tómate un respiro sin culpa."
  ],
  en: [
    "Great pace so far—a quick breather now makes the rest of your session fly by.",
    "Working smart means knowing when to pause. Protect your eyes and energy!",
    "Your focus is valuable: step back briefly and come back refreshed.",
    "Strong progress today. Stretch your arms, drop your shoulders, and recharge.",
    "The best results come from blending steady consistency with smart rest.",
    "Well-earned break! Unwind for a moment to keep making sharp decisions.",
    "A 15-minute break doesn't slow you down—it gives you clarity to work twice as cleanly.",
    "You've been deeply focused: now is the perfect moment to clear your head.",
    "Calm precision is your strongest competitive edge.",
    "Awesome work so far. Take a guilt-free breather."
  ]
};

function pickWellnessMessage(lang = resolvedUiLang, lastIdx = -1, preferKind = "any") {
  const isEn = lang === "en";
  const facts = isEn ? WELLNESS_CURIOUS_FACTS.en : WELLNESS_CURIOUS_FACTS.es;
  const quotes = isEn ? WELLNESS_MOTIVATIONAL_QUOTES.en : WELLNESS_MOTIVATIONAL_QUOTES.es;
  const pool = preferKind === "fact"
    ? facts.map(text => ({ kind: "fact", text }))
    : preferKind === "quote"
      ? quotes.map(text => ({ kind: "quote", text }))
      : [
          ...facts.map(text => ({ kind: "fact", text })),
          ...quotes.map(text => ({ kind: "quote", text }))
        ];
  if (pool.length === 0) return { idx: 0, kind: "quote", text: "" };
  let idx = Math.floor(Math.random() * pool.length);
  if (pool.length > 1 && idx === lastIdx) {
    idx = (idx + 1) % pool.length;
  }
  return { idx, kind: pool[idx].kind, text: pool[idx].text };
}

function normalizeCurrencyCode(rawCode, fallback = DEFAULT_BASE_CURRENCY) {
  const clean = String(rawCode || "").trim().toUpperCase();
  if (Object.hasOwn(SUPPORTED_CURRENCIES, clean)) return clean;
  return fallback;
}

function getCurrencyMeta(code) {
  const c = normalizeCurrencyCode(code, DEFAULT_BASE_CURRENCY);
  return SUPPORTED_CURRENCIES[c] || SUPPORTED_CURRENCIES.EUR;
}

let activeDecimalSeparatorPref = "auto";

function normalizeDecimalSeparator(rawPref) {
  const clean = String(rawPref || "").trim();
  return clean === "," || clean === "." ? clean : "auto";
}

function setActiveDecimalSeparator(rawPref) {
  activeDecimalSeparatorPref = normalizeDecimalSeparator(rawPref);
}

function getEffectiveDecimalChar(decimalPref = activeDecimalSeparatorPref, lang = resolvedUiLang) {
  const p = normalizeDecimalSeparator(decimalPref);
  if (p === "," || p === ".") return p;
  return lang === "en" ? "." : ",";
}

function formatDecimalNumberString(val, decimalPref = activeDecimalSeparatorPref, lang = resolvedUiLang) {
  const raw = String(val ?? "");
  const sep = getEffectiveDecimalChar(decimalPref, lang);
  return sep === "," ? raw.replace(".", ",") : raw.replace(",", ".");
}

function formatMoneyAmount(amount, currencyCode = DEFAULT_BASE_CURRENCY, showSign = false, lang = resolvedUiLang) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return "";
  const rounded = Math.round(num * 100) / 100;
  const sign = rounded < 0 ? "-" : (showSign && rounded > 0 ? "+" : "");
  const absRaw = String(Math.abs(rounded));
  const absVal = formatDecimalNumberString(absRaw, activeDecimalSeparatorPref, lang);
  const meta = getCurrencyMeta(currencyCode);
  if (meta.position === "prefix") {
    return `${sign}${meta.symbol}${absVal}`;
  }
  if (meta.position === "suffix_space") {
    return `${sign}${absVal} ${meta.symbol}`;
  }
  return `${sign}${absVal}${meta.symbol}`;
}

const DEFAULT_PAX2_MIN_RATE = 50;
const DEFAULT_NEARBY_FALLBACK_RADIUS_KM = 10;
const ALLOWED_NEARBY_RADIUS_VALUES = [0, 5, 10, 15, 20];

function normalizeNearbyFallbackRadiusKm(rawVal, fallback = DEFAULT_NEARBY_FALLBACK_RADIUS_KM) {
  if (rawVal === null || rawVal === undefined || rawVal === "") return fallback;
  const num = Number(rawVal);
  if (!Number.isFinite(num) || num < 0) return fallback;
  if (num === 0) return 0;
  let best = ALLOWED_NEARBY_RADIUS_VALUES[1];
  let bestDiff = Infinity;
  for (const cand of ALLOWED_NEARBY_RADIUS_VALUES) {
    if (cand === 0) continue;
    const d = Math.abs(num - cand);
    if (d < bestDiff) {
      bestDiff = d;
      best = cand;
    }
  }
  return best;
}

function normalizeOptionalBoolOverride(rawVal) {
  if (rawVal === true || rawVal === "true") return true;
  if (rawVal === false || rawVal === "false") return false;
  return null;
}

function normalizeOptionalNearbyRadiusOverride(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === "" || rawVal === "inherit") return null;
  return normalizeNearbyFallbackRadiusKm(rawVal, DEFAULT_NEARBY_FALLBACK_RADIUS_KM);
}

function sanitizeHighlightHex(hex, fallback = DEFAULT_HIGHLIGHT_HEX) {
  const v = String(hex || "").trim();
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : fallback;
}

function getContrastTextHex(hexColor) {
  const c = sanitizeHighlightHex(hexColor, DEFAULT_HIGHLIGHT_HEX);
  return getContrastRatioHex("#0f172a", c) >= getContrastRatioHex("#ffffff", c)
    ? "#0f172a"
    : "#ffffff";
}

// Regla de herencia: si no se define destino personalizado, el nombre del grupo es el destino de búsqueda
function getEffectiveGroupDestination(grp) {
  const customDest = String(grp?.searchDestination || "").trim();
  if (customDest) return customDest;
  return String(grp?.title || "").trim();
}

function parsePositiveRate(val, fallback = null) {
  if (val === null || val === undefined || val === "") return fallback;
  const num = Number(String(val).replace(",", ".").trim());
  if (!Number.isFinite(num) || num <= 0 || num > 10000000) return fallback;
  return Math.round(num * 100) / 100;
}

function sanitizeBookingPropertyName(rawName) {
  let clean = String(rawName || "").replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const noisePatterns = [
    /\s*Se abre en una ventana nueva\.?$/i,
    /\s*Se abre en una nueva ventana\.?$/i,
    /\s*Opens in (?:a )?new window\.?$/i,
    /\s*Ouvre dans une nouvelle fen[êe]tre\.?$/i,
    /\s*Wird in einem neuen Fenster ge[öo]ffnet\.?$/i
  ];
  for (const rx of noisePatterns) {
    clean = clean.replace(rx, "").trim();
  }
  return clean;
}


// ============================================================================
// ESCALERA UNIVERSAL DE TARIFAS MÍNIMAS (PAX 2+): +1 €/ADULTO HASTA PAX 6, >= ANTERIOR EN PAX 7+
// ============================================================================
function parseCustomMinRatesInput(rawText) {
  const out = Object.create(null);
  const text = String(rawText || "").trim();
  if (!text) return out;
  const chunks = text.split(/[;,]+/);
  for (const chunk of chunks) {
    const part = chunk.trim();
    if (!part) continue;
    const m = part.match(/^(\d{1,2})\s*p?\s*[:=]\s*(?:€|\$|£|[A-Z]{3})?\s*([0-9]+(?:[.,][0-9]+)?)\s*(?:€|\$|£|[A-Z]{3})?$/i);
    if (!m) continue;
    const pax = Number(m[1]);
    if (!Number.isInteger(pax) || pax < 3 || pax > 30) continue;
    const rate = parsePositiveRate(m[2], null);
    if (rate !== null) {
      out[String(pax)] = rate;
    }
  }
  return out;
}

function normalizeCustomMinRates(rawMap, basePax2 = DEFAULT_PAX2_MIN_RATE) {
  const clean = Object.create(null);
  if (!rawMap || typeof rawMap !== "object") return clean;
  const base = parsePositiveRate(basePax2, DEFAULT_PAX2_MIN_RATE);

  // Recoger claves válidas (3..30) ordenadas ascendentemente
  const paxKeys = Object.keys(rawMap)
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 3 && n <= 30)
    .sort((a, b) => a - b);

  if (paxKeys.length === 0) return clean;
  const maxPax = paxKeys[paxKeys.length - 1];

  // Garantizar monotonía estricta: ningún escalón puede ser menor que el mínimo de su Pax anterior
  let prevFloor = base;
  for (let p = 3; p <= maxPax; p++) {
    const k = String(p);
    if (Object.hasOwn(rawMap, k)) {
      const parsed = parsePositiveRate(rawMap[k], null);
      if (parsed !== null) {
        const clamped = Math.max(parsed, prevFloor);
        clean[k] = clamped;
        prevFloor = clamped;
        continue;
      }
    }
    // Sin valor personalizado en p: progresión +1 hasta Pax 6, herencia en Pax 7+
    prevFloor = p <= 6 ? Math.round((prevFloor + 1) * 100) / 100 : prevFloor;
  }
  return clean;
}

function formatCustomMinRatesText(customMap) {
  if (!customMap || typeof customMap !== "object") return "";
  return Object.keys(customMap)
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 3 && n <= 30)
    .sort((a, b) => a - b)
    .map(p => `${p}p: ${customMap[String(p)]}`)
    .join(", ");
}

function resolveEffectiveFloorRate(item, adults, nights = 1, prevPaxRef = null) {
  const base = parsePositiveRate(item?.minRatePax2, DEFAULT_PAX2_MIN_RATE);
  const custom = item?.customMinRates && typeof item.customMinRates === "object" ? item.customMinRates : {};
  const targetAdults = Number.isInteger(Number(adults)) && Number(adults) >= 1 ? Number(adults) : 2;
  const safeNights = Number.isInteger(Number(nights)) && Number(nights) >= 1 ? Number(nights) : 1;

  let perNight = base;
  if (targetAdults >= 3) {
    let cur = base;
    for (let p = 3; p <= targetAdults; p++) {
      const k = String(p);
      const customVal = Object.hasOwn(custom, k) ? parsePositiveRate(custom[k], null) : null;
      if (customVal !== null) {
        cur = Math.max(customVal, cur);
      } else {
        cur = p <= 6 ? Math.round((cur + 1) * 100) / 100 : cur;
      }
    }
    perNight = cur;
  }

  const staticTotal = Math.round(perNight * safeNights * 100) / 100;
  let hardMinTotal = staticTotal;
  let preferredMinTotal = staticTotal;
  let usedPrevRef = false;
  let prevAdultsUsed = null;
  let prevTotalUsed = null;

  if (prevPaxRef && Number.isInteger(prevPaxRef.prevAdults) && prevPaxRef.prevAdults < targetAdults && Number.isFinite(prevPaxRef.prevTotal) && prevPaxRef.prevTotal > 0) {
    const prevT = Math.round(prevPaxRef.prevTotal * 100) / 100;
    const stepUpTo6 = Math.max(0, Math.min(targetAdults, 6) - Math.min(prevPaxRef.prevAdults, 6));
    const dynHard = Math.max(staticTotal, prevT);
    const dynPref = Math.max(staticTotal, Math.round((prevT + stepUpTo6 * safeNights) * 100) / 100);
    if (dynHard > staticTotal || dynPref > staticTotal) {
      hardMinTotal = dynHard;
      preferredMinTotal = dynPref;
      usedPrevRef = true;
      prevAdultsUsed = prevPaxRef.prevAdults;
      prevTotalUsed = prevT;
    }
  }

  return {
    adults: targetAdults,
    nights: safeNights,
    staticPerNight: perNight,
    staticTotal,
    hardMinTotal,
    preferredMinTotal,
    usedPrevRef,
    prevAdults: prevAdultsUsed,
    prevTotal: prevTotalUsed
  };
}

function formatEffectiveLadderPreview(basePax2, customMap, currencyCode = DEFAULT_BASE_CURRENCY) {
  const cleanCustom = normalizeCustomMinRates(customMap, basePax2);
  const mockItem = { minRatePax2: basePax2, customMinRates: cleanCustom };
  const parts = [2, 3, 4, 5, 6].map(p => `${p}p:${formatMoneyAmount(resolveEffectiveFloorRate(mockItem, p, 1).staticPerNight, currencyCode)}`);
  const p7 = resolveEffectiveFloorRate(mockItem, 7, 1).staticPerNight;
  parts.push(`7p+:≥${formatMoneyAmount(p7, currencyCode)}`);
  const extraHigh = Object.keys(cleanCustom).map(Number).filter(n => n >= 7).sort((a, b) => a - b);
  extraHigh.forEach(p => {
    parts.push(`${p}p:${formatMoneyAmount(cleanCustom[String(p)], currencyCode)}`);
  });
  return parts.join(" · ");
}


// ============================================================================
// REGLAS DE COMPETENCIA POR ALOJAMIENTO Y PAX (POSICIÓN OBJETIVO #1/#2/#3 Y MARGEN -€)
// ============================================================================
const DEFAULT_TARGET_RANK = 1;
const DEFAULT_COMP_MARGIN = 1;

function normalizeTargetRank(rawRank) {
  const n = Number(rawRank);
  if (n === 2 || n === 3) return n;
  return DEFAULT_TARGET_RANK;
}

function normalizeMarginMagnitude(rawVal, fallback = DEFAULT_COMP_MARGIN) {
  const cleaned = String(rawVal ?? "").replace(",", ".").replace(/[^\d.-]/g, "").trim();
  if (!cleaned) return fallback;
  const num = Math.abs(Number(cleaned));
  if (!Number.isFinite(num) || num < 0 || num > 10000) return fallback;
  return Math.round(num * 100) / 100;
}

function normalizeCustomRanks(rawMap) {
  const clean = Object.create(null);
  if (!rawMap || typeof rawMap !== "object") return clean;
  const keys = Object.keys(rawMap)
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 2 && n <= 30)
    .sort((a, b) => a - b);
  for (const p of keys) {
    const k = String(p);
    const r = Number(rawMap[k]);
    if (r === 1 || r === 2 || r === 3) {
      clean[k] = r;
    }
  }
  return clean;
}

// Soporta márgenes y/o posición objetivo por Pax o rango:
// "8p: -5 #1, 6-7p: -5 #2", "8p: #1 -5", "8p: #1", "7-10p: -10", "6p: -2 (#2)"
function parseCustomCompRulesInput(rawText) {
  const customMargins = Object.create(null);
  const customRanks = Object.create(null);
  const text = String(rawText || "").trim();
  if (!text) return { customMargins, customRanks };
  const chunks = text.split(/[;,]+/);
  for (const chunk of chunks) {
    const part = chunk.trim();
    if (!part) continue;
    const m = part.match(/^(\d{1,2})\s*(?:[-–a]\s*(\d{1,2}))?\s*p?\s*[:=]\s*(.+)$/i);
    if (!m) continue;
    const p1 = Number(m[1]);
    const p2 = m[2] !== undefined ? Number(m[2]) : p1;
    if (!Number.isInteger(p1) || !Number.isInteger(p2)) continue;
    const lo = Math.max(2, Math.min(p1, p2));
    const hi = Math.min(30, Math.max(p1, p2));

    let rhs = String(m[3] || "").trim();
    let stepRank = null;
    const rankMatch = rhs.match(/(?:\(\s*)?#\s*([123])(?:\s*\))?/);
    if (rankMatch) {
      stepRank = Number(rankMatch[1]);
      rhs = rhs.replace(rankMatch[0], " ").replace(/[|·/]+/g, " ").trim();
    }

    let mag = null;
    if (rhs) {
      const mVal = rhs.match(/^([-+]?[0-9]+(?:[.,][0-9]+)?)\s*(?:€|\$|£|[A-Z]{3})?$/i);
      if (mVal) {
        mag = normalizeMarginMagnitude(mVal[1], null);
      }
    }

    if (mag === null && stepRank === null) continue;
    for (let p = lo; p <= hi; p++) {
      const k = String(p);
      if (mag !== null) customMargins[k] = mag;
      if (stepRank !== null) customRanks[k] = stepRank;
    }
  }
  return { customMargins, customRanks };
}

function normalizeCustomMargins(rawMap) {
  const clean = Object.create(null);
  if (!rawMap || typeof rawMap !== "object") return clean;
  const keys = Object.keys(rawMap)
    .map(Number)
    .filter(n => Number.isInteger(n) && n >= 2 && n <= 30)
    .sort((a, b) => a - b);
  for (const p of keys) {
    const k = String(p);
    const mag = normalizeMarginMagnitude(rawMap[k], null);
    if (mag !== null) {
      clean[k] = mag;
    }
  }
  return clean;
}

function formatCustomCompRulesText(customMap, customRanksMap = null) {
  const cleanM = normalizeCustomMargins(customMap);
  const cleanR = normalizeCustomRanks(customRanksMap);
  const keySet = new Set([...Object.keys(cleanM), ...Object.keys(cleanR)]);
  const keys = Array.from(keySet).map(Number).filter(n => Number.isInteger(n)).sort((a, b) => a - b);
  if (keys.length === 0) return "";
  const ranges = [];
  const getPair = (p) => {
    const k = String(p);
    const m = Object.hasOwn(cleanM, k) ? cleanM[k] : null;
    const r = Object.hasOwn(cleanR, k) ? cleanR[k] : null;
    return { m, r, sig: `${m === null ? "" : m}|${r === null ? "" : r}` };
  };
  let start = keys[0];
  let end = keys[0];
  let cur = getPair(start);

  for (let i = 1; i < keys.length; i++) {
    const p = keys[i];
    const nxt = getPair(p);
    if (p === end + 1 && nxt.sig === cur.sig) {
      end = p;
    } else {
      ranges.push({ start, end, m: cur.m, r: cur.r });
      start = p;
      end = p;
      cur = nxt;
    }
  }
  ranges.push({ start, end, m: cur.m, r: cur.r });
  return ranges
    .map(it => {
      const paxPart = it.start === it.end ? `${it.start}p` : `${it.start}-${it.end}p`;
      const parts = [];
      if (it.m !== null) parts.push(`-${it.m}`);
      if (it.r !== null) parts.push(`#${it.r}`);
      return `${paxPart}: ${parts.join(" ")}`;
    })
    .join(", ");
}

function resolveEffectiveZoneMaxPax(adultsList, catalogObj, zoneName, fallbackMax = 6) {
  let maxP = 0;
  if (Array.isArray(adultsList)) {
    for (const n of adultsList) {
      const v = Number(n);
      if (Number.isInteger(v) && v >= 2 && v <= 30 && v > maxP) maxP = v;
    }
  }
  const zKey = normalizeZoneRuleKey(zoneName);
  if (zKey && zKey !== "general" && Array.isArray(catalogObj?.items)) {
    for (const it of catalogObj.items) {
      if (normalizeZoneRuleKey(it?.zone) !== zKey) continue;
      const mp = normalizeMaxPax(it?.maxPax);
      if (mp && mp > maxP) maxP = mp;
    }
  }
  const fb = Number.isInteger(Number(fallbackMax)) && Number(fallbackMax) >= 3 ? Number(fallbackMax) : 6;
  return Math.max(3, Math.min(30, maxP > 0 ? maxP : fb));
}

function buildDynamicRulePresets(maxPax = 6) {
  const M = Math.max(3, Math.min(30, Number.isInteger(Number(maxPax)) ? Number(maxPax) : 6));
  if (M === 3) {
    return [
      { id: "rankSplit", rule: "3p: -5 #1, 2p: -5 #2" },
      { id: "tierSplit", rule: "3p: -10, 2p: -1" },
      { id: "cascadeHigh", rule: "3p: -5" }
    ];
  }
  const topLo = Math.max(2, M - 2);
  const topHi = M - 1;
  const p1 = topLo === topHi
    ? `${M}p: -5 #1, ${topLo}p: -5 #2`
    : `${M}p: -5 #1, ${topLo}-${topHi}p: -5 #2`;
  const splitHi = Math.max(3, Math.min(M, Math.ceil(M * 0.65)));
  const highRange = splitHi === M ? `${M}p` : `${splitHi}-${M}p`;
  const lowEnd = splitHi - 1;
  const lowRange = lowEnd <= 2 ? "2p" : `2-${lowEnd}p`;
  const p2 = `${highRange}: -10, ${lowRange}: -1`;
  const p3 = `${highRange}: -5`;
  return [
    { id: "rankSplit", rule: p1 },
    { id: "tierSplit", rule: p2 },
    { id: "cascadeHigh", rule: p3 }
  ];
}

function upsertPaxStepInCompRulesInput(rawText, pax, defaultMargin = DEFAULT_COMP_MARGIN, defaultRank = DEFAULT_TARGET_RANK) {
  const p = Number(pax);
  if (!Number.isInteger(p) || p < 2 || p > 30) return String(rawText || "");
  const parsed = parseCustomCompRulesInput(rawText);
  const k = String(p);
  const safeM = normalizeMarginMagnitude(defaultMargin, DEFAULT_COMP_MARGIN);
  const safeR = normalizeTargetRank(defaultRank);
  if (!Object.hasOwn(parsed.customMargins, k)) {
    parsed.customMargins[k] = safeM;
  }
  if (!Object.hasOwn(parsed.customRanks, k)) {
    parsed.customRanks[k] = safeR;
  }
  return formatCustomCompRulesText(parsed.customMargins, parsed.customRanks);
}

function removePaxStepFromCompRulesInput(rawText, pax) {
  const p = Number(pax);
  if (!Number.isInteger(p) || p < 2 || p > 30) return String(rawText || "");
  const parsed = parseCustomCompRulesInput(rawText);
  const k = String(p);
  delete parsed.customMargins[k];
  delete parsed.customRanks[k];
  return formatCustomCompRulesText(parsed.customMargins, parsed.customRanks);
}

function normalizeZoneRuleKey(zoneName) {
  return normalizeTextAscii(String(zoneName || "").trim());
}

function normalizeMarginMode2N(rawMode) {
  const s = String(rawMode || "").trim().toLowerCase();
  return s === "per_stay" || s === "x1" || s === "1" ? "per_stay" : "per_night";
}

function normalizeCopy1NCapMode(rawMode) {
  const m = String(rawMode || "").trim().toLowerCase();
  if (m === "auto" || m === "strict" || m === "off") return m;
  return "strict";
}

const DEFAULT_CASCADE_STEP = 1;

function normalizeCascadeStep(rawVal, fallback = DEFAULT_CASCADE_STEP) {
  if (rawVal === null || rawVal === undefined || rawVal === "") return fallback;
  const num = Number(String(rawVal).replace(",", ".").trim());
  if (!Number.isFinite(num) || num <= 0 || num > 500) return fallback;
  return Math.round(num * 100) / 100;
}

// Devuelve el escalón mínimo competitivo de una regla (ej. "6-10p: -10" -> 6; "8p: -5 #1, 5-7p: #2" -> 5; estándar -> 2)
// Todos los escalones estrictamente inferiores a este mínimo se derivan automáticamente en cascada (-cascadeStep respecto al superior).
function getMinCompetitivePax(ruleObj) {
  if (!ruleObj || typeof ruleObj !== "object") return 2;
  const custom = ruleObj.customMargins && typeof ruleObj.customMargins === "object" ? ruleObj.customMargins : {};
  const marginKeys = Object.keys(custom).map(Number).filter(n => Number.isInteger(n) && n >= 2 && n <= 30);
  if (marginKeys.length === 0) return 2;
  const ranks = ruleObj.customRanks && typeof ruleObj.customRanks === "object" ? ruleObj.customRanks : {};
  const rankKeys = Object.keys(ranks).map(Number).filter(n => Number.isInteger(n) && n >= 2 && n <= 30);
  return Math.min(...marginKeys, ...rankKeys);
}

// Resuelve el mínimo Pax competitivo requerido para una zona completa (respeta excepciones individuales si alguna pide un Pax menor)
function resolveZoneMinCompetitivePax(catalogObj, zoneName) {
  const zKey = normalizeZoneRuleKey(zoneName);
  if (!zKey || zKey === "general") return 2;
  const zoneRule = (catalogObj?.zoneRules && Object.hasOwn(catalogObj.zoneRules, zKey))
    ? catalogObj.zoneRules[zKey]
    : null;
  const zoneProps = Array.isArray(catalogObj?.items)
    ? catalogObj.items.filter(it => normalizeZoneRuleKey(it.zone) === zKey)
    : [];
  if (zoneProps.length === 0) {
    return getMinCompetitivePax(zoneRule);
  }
  const mins = zoneProps.map(it => {
    const eff = it.useCustomCompRule ? it : zoneRule;
    return getMinCompetitivePax(eff);
  });
  return Math.min(...mins);
}

function normalizeIgnoredPax(rawVal) {
  const arr = Array.isArray(rawVal)
    ? rawVal
    : (typeof rawVal === "string" ? rawVal.split(/[\s,;]+/) : []);
  const set = new Set();
  for (const v of arr) {
    const n = Number(v);
    if (Number.isInteger(n) && n >= 2 && n <= 30) {
      set.add(n);
    }
  }
  return Array.from(set).sort((a, b) => b - a);
}

function formatPaxListCompact(paxList) {
  const asc = normalizeIgnoredPax(paxList).sort((a, b) => a - b);
  if (asc.length === 0) return "";
  const spans = [];
  let start = asc[0];
  let prev = asc[0];
  for (let i = 1; i < asc.length; i++) {
    if (asc[i] === prev + 1) {
      prev = asc[i];
    } else {
      spans.push(start === prev ? `${start}p` : `${start}–${prev}p`);
      start = asc[i];
      prev = asc[i];
    }
  }
  spans.push(start === prev ? `${start}p` : `${start}–${prev}p`);
  return spans.join(", ");
}

function resolveZoneIgnoredPax(catalogObj, zoneName = "") {
  const zKey = normalizeZoneRuleKey(zoneName || "");
  if (!zKey || zKey === "general" || !catalogObj || typeof catalogObj !== "object") return [];
  const zr = catalogObj.zoneRules && Object.hasOwn(catalogObj.zoneRules, zKey) ? catalogObj.zoneRules[zKey] : null;
  return zr ? normalizeIgnoredPax(zr.ignoredPax) : [];
}

// v1.0.0: Guardia de posición para reglas targetRank >= 2 (ej. #2 -5€ con #1=95€ y #2=97€ -> 96€ para no adelantar al #1)
function computeRankGuardedPrice(bestCompPrice, prevRankPrice, marginTotal, nights = 1, targetRank = 1) {
  const best = Number(bestCompPrice);
  const margin = Number.isFinite(Number(marginTotal)) ? Number(marginTotal) : 0;
  const rawTarget = Math.round((best - margin) * 100) / 100;
  const rank = normalizeTargetRank(targetRank);
  const prev = Number(prevRankPrice);
  const nStay = Number.isInteger(Number(nights)) && Number(nights) >= 1 ? Number(nights) : 1;
  if (rank >= 2 && Number.isFinite(best) && Number.isFinite(prev) && prev > 0) {
    const baseStepFloor = Math.round((prev + nStay) * 100) / 100;
    const minNightTotal = nStay >= 2 ? (Math.floor(prev / nStay) + 1) * nStay : baseStepFloor;
    const tieMinTotal = nStay >= 2 ? (Math.ceil(prev / nStay) * nStay) : prev;
    const rankFloor = Math.min(Math.max(best, tieMinTotal), Math.max(baseStepFloor, minNightTotal));
    if (rawTarget < rankFloor) {
      return {
        targetPrice: rankFloor,
        rawTarget,
        rankClamped: true,
        prevRankPrice: prev,
        rankFloor
      };
    }
  }
  return {
    targetPrice: rawTarget,
    rawTarget,
    rankClamped: false,
    prevRankPrice: Number.isFinite(prev) && prev > 0 ? prev : null,
    rankFloor: null
  };
}

// Genera una firma canónica de tarifa suelo + regla de competencia efectiva para un alojamiento (Opción 2: selector condicional)
function getPropertyPricingSignature(item, zoneRule = null) {
  const safeItem = item && typeof item === "object" ? item : {};
  const minRatePax2 = parsePositiveRate(safeItem.minRatePax2, DEFAULT_PAX2_MIN_RATE);
  const customMinRates = normalizeCustomMinRates(safeItem.customMinRates, minRatePax2);
  const effRule = safeItem.useCustomCompRule ? safeItem : (zoneRule || null);
  const targetRank = normalizeTargetRank(effRule?.targetRank);
  const defaultMargin = normalizeMarginMagnitude(effRule?.defaultMargin, DEFAULT_COMP_MARGIN);
  const customMargins = normalizeCustomMargins(effRule?.customMargins);
  const customRanks = normalizeCustomRanks(effRule?.customRanks);
  const marginMode2N = normalizeMarginMode2N(effRule?.marginMode2N);
  const cascadeStep = normalizeCascadeStep(effRule?.cascadeStep, DEFAULT_CASCADE_STEP);
  const ignoredPax = normalizeIgnoredPax(zoneRule?.ignoredPax);
  return canonicalJsonStringify({
    minRatePax2,
    customMinRates,
    targetRank,
    defaultMargin,
    customMargins,
    customRanks,
    marginMode2N,
    cascadeStep,
    ignoredPax
  });
}

// Determina si al menos 2 propiedades de la zona tienen reglas de competencia o tarifas suelo distintas entre sí
function hasDistinctPricingRulesAcrossItems(items, zoneRule = null) {
  const list = Array.isArray(items) ? items.filter(Boolean) : [];
  if (list.length <= 1) return false;
  const sigs = new Set();
  for (const it of list) {
    sigs.add(getPropertyPricingSignature(it, zoneRule));
    if (sigs.size > 1) return true;
  }
  return false;
}

function normalizeZoneCompetitionRule(rawRule, fallbackZoneName = "") {
  if (!rawRule || typeof rawRule !== "object") return null;
  const zone = String(rawRule.zone || fallbackZoneName || "").trim();
  const key = normalizeZoneRuleKey(zone);
  if (!key || key === "general") return null;
  const targetRank = normalizeTargetRank(rawRule.targetRank);
  const defaultMargin = normalizeMarginMagnitude(rawRule.defaultMargin, DEFAULT_COMP_MARGIN);
  const customMargins = normalizeCustomMargins(rawRule.customMargins);
  const customRanks = normalizeCustomRanks(rawRule.customRanks);
  const marginMode2N = normalizeMarginMode2N(rawRule.marginMode2N);
  const useOriginalUndiscountedPrice = normalizeOptionalBoolOverride(rawRule.useOriginalUndiscountedPrice);
  const nearbyFallbackRadiusKm = normalizeOptionalNearbyRadiusOverride(rawRule.nearbyFallbackRadiusKm);
  const cascadeStep = normalizeCascadeStep(rawRule.cascadeStep, DEFAULT_CASCADE_STEP);
  const ignoredPax = normalizeIgnoredPax(rawRule.ignoredPax);
  if (
    targetRank === DEFAULT_TARGET_RANK &&
    defaultMargin === DEFAULT_COMP_MARGIN &&
    Object.keys(customMargins).length === 0 &&
    Object.keys(customRanks).length === 0 &&
    marginMode2N === "per_night" &&
    useOriginalUndiscountedPrice === null &&
    nearbyFallbackRadiusKm === null &&
    cascadeStep === DEFAULT_CASCADE_STEP &&
    ignoredPax.length === 0
  ) {
    return null;
  }
  return {
    zone,
    targetRank,
    defaultMargin,
    customMargins,
    customRanks,
    marginMode2N,
    useOriginalUndiscountedPrice,
    nearbyFallbackRadiusKm,
    cascadeStep,
    ignoredPax,
    updatedAt: sanitizeIsoTimestamp(rawRule.updatedAt)
  };
}

function normalizeZoneRulesMap(rawMap) {
  const out = Object.create(null);
  if (!rawMap || typeof rawMap !== "object") return out;
  for (const [rawKey, rawVal] of Object.entries(rawMap)) {
    const clean = normalizeZoneCompetitionRule(rawVal, rawKey);
    if (!clean) continue;
    const normKey = normalizeZoneRuleKey(clean.zone);
    if (normKey) {
      out[normKey] = clean;
    }
  }
  return out;
}

function hasCustomCompetitionRuleValues(obj) {
  if (!obj || typeof obj !== "object") return false;
  const rank = normalizeTargetRank(obj.targetRank);
  const defM = normalizeMarginMagnitude(obj.defaultMargin, DEFAULT_COMP_MARGIN);
  const custom = normalizeCustomMargins(obj.customMargins);
  const customR = normalizeCustomRanks(obj.customRanks);
  const mode2N = normalizeMarginMode2N(obj.marginMode2N);
  const useOrig = normalizeOptionalBoolOverride(obj.useOriginalUndiscountedPrice);
  const nearbyKm = normalizeOptionalNearbyRadiusOverride(obj.nearbyFallbackRadiusKm);
  const cascadeStep = normalizeCascadeStep(obj.cascadeStep, DEFAULT_CASCADE_STEP);
  const ignoredPax = normalizeIgnoredPax(obj.ignoredPax);
  return (
    rank !== DEFAULT_TARGET_RANK ||
    defM !== DEFAULT_COMP_MARGIN ||
    Object.keys(custom).length > 0 ||
    Object.keys(customR).length > 0 ||
    mode2N !== "per_night" ||
    useOrig !== null ||
    nearbyKm !== null ||
    cascadeStep !== DEFAULT_CASCADE_STEP ||
    ignoredPax.length > 0
  );
}

function resolveZoneAnalyticsPrefs(catalogObj, zoneName = "", item = null) {
  const zKey = normalizeZoneRuleKey(zoneName || item?.zone || "");
  const zoneRule = (zKey && catalogObj?.zoneRules && Object.hasOwn(catalogObj.zoneRules, zKey))
    ? catalogObj.zoneRules[zKey]
    : null;
  const zOrig = normalizeOptionalBoolOverride(zoneRule?.useOriginalUndiscountedPrice);
  const zNearby = normalizeOptionalNearbyRadiusOverride(zoneRule?.nearbyFallbackRadiusKm);
  const useOriginalUndiscountedPrice = zOrig !== null
    ? zOrig
    : Boolean(catalogObj?.useOriginalUndiscountedPrice);
  const nearbyFallbackRadiusKm = zNearby !== null
    ? zNearby
    : normalizeNearbyFallbackRadiusKm(catalogObj?.nearbyFallbackRadiusKm, DEFAULT_NEARBY_FALLBACK_RADIUS_KM);
  return {
    useOriginalUndiscountedPrice,
    nearbyFallbackRadiusKm,
    zoneRuleOrigOverride: zOrig,
    zoneRuleNearbyOverride: zNearby
  };
}

function resolveCompetitionRule(item, adults, zoneRulesMap = null) {
  const useCustom = item?.useCustomCompRule !== undefined
    ? Boolean(item.useCustomCompRule)
    : hasCustomCompetitionRuleValues(item);

  let sourceObj = null;
  let source = "default";

  if (useCustom) {
    sourceObj = item;
    source = "custom";
  } else if (zoneRulesMap && typeof zoneRulesMap === "object") {
    const zKey = normalizeZoneRuleKey(item?.zone || "");
    if (zKey && Object.hasOwn(zoneRulesMap, zKey) && zoneRulesMap[zKey]) {
      sourceObj = zoneRulesMap[zKey];
      source = "zone";
    }
  }

  const baseRank = normalizeTargetRank(sourceObj?.targetRank);
  const defaultMargin = normalizeMarginMagnitude(sourceObj?.defaultMargin, DEFAULT_COMP_MARGIN);
  const marginMode2N = normalizeMarginMode2N(sourceObj?.marginMode2N);
  const custom = sourceObj?.customMargins && typeof sourceObj.customMargins === "object" ? sourceObj.customMargins : {};
  const customRanks = normalizeCustomRanks(sourceObj?.customRanks);
  const k = String(Number.isInteger(Number(adults)) && Number(adults) >= 2 ? Number(adults) : 2);
  const isCustomRank = Object.hasOwn(customRanks, k);
  const targetRank = isCustomRank ? customRanks[k] : baseRank;
  if (Object.hasOwn(custom, k)) {
    const m = normalizeMarginMagnitude(custom[k], null);
    if (m !== null) {
      return { targetRank, margin: m, marginMode2N, isCustomMargin: true, isCustomRank, source };
    }
  }
  return { targetRank, margin: defaultMargin, marginMode2N, isCustomMargin: false, isCustomRank, source };
}

function formatCompetitionRulesPreview(targetRank, defaultMargin, customMap, currencyCode = DEFAULT_BASE_CURRENCY, marginMode2N = "per_night", customRanksMap = null, ignoredPaxList = null, cascadeStepVal = DEFAULT_CASCADE_STEP) {
  const rank = normalizeTargetRank(targetRank);
  const defM = normalizeMarginMagnitude(defaultMargin, DEFAULT_COMP_MARGIN);
  const cleanM = normalizeCustomMargins(customMap);
  const cleanR = normalizeCustomRanks(customRanksMap);
  const cleanIgn = normalizeIgnoredPax(ignoredPaxList);
  const ignSet = new Set(cleanIgn);
  const stepVal = normalizeCascadeStep(cascadeStepVal, DEFAULT_CASCADE_STEP);
  const stepStr = formatDecimalNumberString(stepVal, activeDecimalSeparatorPref, getResolvedUiLang());
  const customStr = formatCustomCompRulesText(cleanM, cleanR);
  const defFmt = formatMoneyAmount(defM, currencyCode);
  const mode2N = normalizeMarginMode2N(marginMode2N);
  const modeTag = mode2N === "per_stay" ? " · 2N:×1" : "";
  const ignTag = cleanIgn.length > 0 ? ` · 🚫 ${formatPaxListCompact(cleanIgn)}` : "";
  const minComp = getMinCompetitivePax({ customMargins: cleanM, customRanks: cleanR });
  const derivedPax = [];
  for (let p = 2; p < minComp; p++) {
    if (!ignSet.has(p)) derivedPax.push(p);
  }
  let derivedTag = "";
  if (derivedPax.length === 1 && derivedPax[0] === 2 && minComp === 3) {
    derivedTag = ` · 2p=3p-${stepStr}`;
  } else if (derivedPax.length > 0) {
    const derSpan = formatPaxListCompact(derivedPax);
    derivedTag = ` · ${t("rulePreviewCascadeTag", `${derSpan}: cascada -${stepStr}`, { range: derSpan, step: stepStr })}`;
  }
  if (!customStr) {
    return `Ref #${rank} · -${defFmt}/n (Pax 2–10)${ignTag}${modeTag}`;
  }
  const hasOnlyRanks = Object.keys(cleanM).length === 0 && Object.keys(cleanR).length > 0;
  return hasOnlyRanks
    ? `Ref #${rank} · -${defFmt}/n · ${customStr}${ignTag}${modeTag}`
    : `Ref #${rank} · ${customStr}${derivedTag}${ignTag}${modeTag}`;
}

function normalizeMaxPax(rawVal) {
  if (rawVal === null || rawVal === undefined || rawVal === "") return null;
  const n = Number(rawVal);
  if (!Number.isInteger(n) || n < 1 || n > 30) return null;
  return n;
}

function formatZoneRuleStepBreakdown(ruleObj, adultsList = [6, 5, 4, 3, 2], currencyCode = DEFAULT_BASE_CURRENCY) {
  const steps = Array.isArray(adultsList) && adultsList.length > 0
    ? [...new Set(adultsList.filter(n => Number.isInteger(n) && n >= 2 && n <= 30))].sort((a, b) => b - a)
    : [6, 5, 4, 3, 2];
  const baseRank = normalizeTargetRank(ruleObj?.targetRank);
  const defM = normalizeMarginMagnitude(ruleObj?.defaultMargin, DEFAULT_COMP_MARGIN);
  const custom = ruleObj?.customMargins && typeof ruleObj.customMargins === "object" ? ruleObj.customMargins : {};
  const customRanks = normalizeCustomRanks(ruleObj?.customRanks);
  const ignoredSet = new Set(normalizeIgnoredPax(ruleObj?.ignoredPax));
  const stepVal = normalizeCascadeStep(ruleObj?.cascadeStep, DEFAULT_CASCADE_STEP);
  const stepStr = formatDecimalNumberString(stepVal, activeDecimalSeparatorPref, getResolvedUiLang());
  const hasAnyCustomRank = Object.keys(customRanks).length > 0;
  const rawMinComp = getMinCompetitivePax(ruleObj);
  const activeSteps = steps.filter(a => !ignoredSet.has(a));
  const hasActiveAtOrAboveMin = activeSteps.some(a => a >= rawMinComp);
  const minComp = hasActiveAtOrAboveMin ? rawMinComp : 2;
  const modeTag = normalizeMarginMode2N(ruleObj?.marginMode2N) === "per_stay" ? "2N: ×1" : "2N: ×2";
  let prevActivePax = null;
  const line = steps.map(a => {
    if (ignoredSet.has(a)) return `${a}p: 🚫`;
    if (a < minComp && prevActivePax !== null) {
      const lbl = `${a}p: ${prevActivePax}p-${stepStr}`;
      prevActivePax = a;
      return lbl;
    }
    prevActivePax = a;
    const k = String(a);
    const m = Object.hasOwn(custom, k) ? normalizeMarginMagnitude(custom[k], defM) : defM;
    const r = Object.hasOwn(customRanks, k) ? customRanks[k] : baseRank;
    const rankTag = hasAnyCustomRank ? ` #${r}` : "";
    return `${a}p: -${formatMoneyAmount(m, currencyCode)}${rankTag}`;
  }).join(" · ");
  return `${line} (${modeTag})`;
}

// Genera un resumen en lenguaje natural claro y el conteo de pestañas derivadas/ignoradas en cascada
function formatZoneRuleNaturalSummary(ruleObj, adultsList = [6, 5, 4, 3, 2], currencyCode = DEFAULT_BASE_CURRENCY, uiLang = "es") {
  const steps = Array.isArray(adultsList) && adultsList.length > 0
    ? [...new Set(adultsList.filter(n => Number.isInteger(n) && n >= 2 && n <= 30))].sort((a, b) => a - b)
    : [2, 3, 4, 5, 6];
  const baseRank = normalizeTargetRank(ruleObj?.targetRank);
  const defM = normalizeMarginMagnitude(ruleObj?.defaultMargin, DEFAULT_COMP_MARGIN);
  const custom = ruleObj?.customMargins && typeof ruleObj.customMargins === "object" ? ruleObj.customMargins : {};
  const customRanks = normalizeCustomRanks(ruleObj?.customRanks);
  const ignoredSet = new Set(normalizeIgnoredPax(ruleObj?.ignoredPax));
  const cascadeStep = normalizeCascadeStep(ruleObj?.cascadeStep, DEFAULT_CASCADE_STEP);
  const minComp = getMinCompetitivePax(ruleObj);
  const lang = uiLang === "en" ? "en" : "es";

  const ignoredSteps = steps.filter(a => ignoredSet.has(a));
  const activePool = steps.filter(a => !ignoredSet.has(a));
  const compSteps = activePool.filter(a => a >= minComp);
  const derivedSteps = compSteps.length > 0 ? activePool.filter(a => a < minComp) : [];
  const effectiveSteps = compSteps.length > 0 ? compSteps : (activePool.length > 0 ? activePool : steps);

  const groups = [];
  for (const pax of effectiveSteps) {
    const k = String(pax);
    const margin = Object.hasOwn(custom, k) ? normalizeMarginMagnitude(custom[k], defM) : defM;
    const rank = Object.hasOwn(customRanks, k) ? customRanks[k] : baseRank;
    const last = groups[groups.length - 1];
    if (last && last.margin === margin && last.rank === rank && last.to === pax - 1) {
      last.to = pax;
    } else {
      groups.push({ from: pax, to: pax, margin, rank });
    }
  }

  const fmtPaxSpan = (a, b) => (a === b ? `${a}p` : `${a}–${b}p`);
  const sameRankEverywhere = groups.every(g => g.rank === baseRank);
  const marginDetails = groups.map(g => {
    const amt = formatMoneyAmount(g.margin, currencyCode, false, lang);
    const rankPart = sameRankEverywhere ? "" : ` (#${g.rank})`;
    return lang === "en"
      ? `-${amt}${rankPart} on ${fmtPaxSpan(g.from, g.to)}`
      : `-${amt}${rankPart} en ${fmtPaxSpan(g.from, g.to)}`;
  });

  const effectiveSpanTxt = formatPaxListCompact(effectiveSteps);
  let compSentence = "";
  if (groups.length === 1) {
    const g = groups[0];
    const amt = formatMoneyAmount(g.margin, currencyCode, false, lang);
    compSentence = lang === "en"
      ? `Competes against #${g.rank} on ${effectiveSpanTxt} (-${amt}/night).`
      : `Compite contra el #${g.rank} de ${effectiveSpanTxt} (-${amt}/noche).`;
  } else {
    if (lang === "en") {
      const rankIntro = sameRankEverywhere ? `#${baseRank}` : "selected competitors";
      compSentence = `Competes against ${rankIntro} on ${effectiveSpanTxt} (${marginDetails.join(", ")}).`;
    } else {
      const rankIntro = sameRankEverywhere ? `el #${baseRank}` : "los competidores elegidos";
      compSentence = `Compite contra ${rankIntro} de ${effectiveSpanTxt} (${marginDetails.join(", ")}).`;
    }
  }

  const derivedCount = derivedSteps.length;
  let derivedSentence = "";
  let derivedRangeText = "";
  if (derivedCount > 0) {
    derivedRangeText = formatPaxListCompact(derivedSteps);
    const stepFmt = formatMoneyAmount(cascadeStep, currencyCode, false, lang);
    derivedSentence = lang === "en"
      ? ` Auto-calculated on ${derivedRangeText} (-${stepFmt} per step).`
      : ` En ${derivedRangeText} calcula automático (-${stepFmt} por escalón).`;
  }

  const ignoredCount = ignoredSteps.length;
  const ignoredRangeText = formatPaxListCompact(ignoredSteps);
  let ignoredSentence = "";
  if (ignoredCount > 0) {
    ignoredSentence = lang === "en"
      ? ` Ignored in search & copy: ${ignoredRangeText}.`
      : ` Ignorados al buscar y copiar: ${ignoredRangeText}.`;
  }

  const savedSteps = [...derivedSteps, ...ignoredSteps];
  return {
    summaryText: `${compSentence}${derivedSentence}${ignoredSentence}`.trim(),
    derivedCount,
    derivedRangeText,
    ignoredCount,
    ignoredRangeText,
    cascadeStep,
    savedTabsCount: savedSteps.length,
    savedTabsRangeText: formatPaxListCompact(savedSteps)
  };
}

// Payload HTML UTF-8 completo para Excel/Calc: texto NEGRO (#000000) para precios nuevos y VERDE (#008000) para precios mantenidos
function buildRichPriceClipboardHtml(entries) {
  const rowsHtml = (entries || []).map(e => {
    const valText = String(e?.text ?? "").replace(/[<>&"]/g, "");
    if (e && e.isUnchanged) {
      return `<tr><td style="color:#008000;font-weight:700;">${valText}</td></tr>`;
    }
    return `<tr><td style="color:#000000;">${valText}</td></tr>`;
  }).join("");
  return `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><table><tbody>${rowsHtml}</tbody></table></body></html>`;
}

function normalizeCatalogItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = sanitizeTruncatedText(sanitizeBookingPropertyName(raw.name), 140);
  if (!name) return null;

  const zone = sanitizeTruncatedText(raw.zone || "", 120);
  const destId = sanitizeTruncatedText(raw.destId || "", 40);

  // Slug automático invisible (compatibilidad con alias legados si existieran)
  let slug = sanitizeTruncatedText(raw.slug || "", 160);
  if (!slug && Array.isArray(raw.aliases) && raw.aliases.length > 0) {
    slug = sanitizeTruncatedText(raw.aliases[0] || "", 160);
  }

  const color = sanitizeHighlightHex(raw.color, DEFAULT_HIGHLIGHT_HEX);
  const minRatePax2 = parsePositiveRate(
    raw.minRatePax2 !== undefined ? raw.minRatePax2 : raw.minRate1N,
    DEFAULT_PAX2_MIN_RATE
  );

  const customMinRates = normalizeCustomMinRates(raw.customMinRates, minRatePax2);
  const maxPax = normalizeMaxPax(raw.maxPax);
  const targetRank = normalizeTargetRank(raw.targetRank);
  const defaultMargin = normalizeMarginMagnitude(raw.defaultMargin, DEFAULT_COMP_MARGIN);
  const customMargins = normalizeCustomMargins(raw.customMargins);
  const customRanks = normalizeCustomRanks(raw.customRanks);
  const marginMode2N = normalizeMarginMode2N(raw.marginMode2N);
  const cascadeStep = normalizeCascadeStep(raw.cascadeStep, DEFAULT_CASCADE_STEP);
  const hasExplicitVals = targetRank !== DEFAULT_TARGET_RANK || defaultMargin !== DEFAULT_COMP_MARGIN || Object.keys(customMargins).length > 0 || Object.keys(customRanks).length > 0 || marginMode2N !== "per_night" || cascadeStep !== DEFAULT_CASCADE_STEP;
  const useCustomCompRule = raw.useCustomCompRule !== undefined ? Boolean(raw.useCustomCompRule) : hasExplicitVals;

  return {
    id: String(raw.id || `prop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    zone,
    destId,
    name,
    slug,
    color,
    minRatePax2,
    maxPax,
    customMinRates,
    useCustomCompRule,
    targetRank,
    defaultMargin,
    customMargins,
    customRanks,
    marginMode2N,
    cascadeStep,
    updatedAt: sanitizeIsoTimestamp(raw.updatedAt)
  };
}

function normalizeKeywordItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const phrase = String(raw.phrase || "").trim();
  if (phrase.length < 2) return null;
  return {
    id: String(raw.id || `kw_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    phrase,
    color: sanitizeHighlightHex(raw.color, DEFAULT_KEYWORD_HEX),
    updatedAt: sanitizeIsoTimestamp(raw.updatedAt)
  };
}

function normalizeIgnoredCompetitorItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = sanitizeTruncatedText(sanitizeBookingPropertyName(raw.name), 140);
  const slug = sanitizeTruncatedText(raw.slug || "", 160);
  if (!name && !slug) return null;
  const zone = sanitizeTruncatedText(raw.zone || "", 120);
  return {
    id: String(raw.id || `ign_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`),
    zone,
    name: name || slug,
    slug,
    updatedAt: sanitizeIsoTimestamp(raw.updatedAt)
  };
}

function normalizePropertiesCatalog(rawCatalog) {
  const highlightEnabled = rawCatalog?.highlightEnabled !== false;
  const crossZoneHighlightEnabled = rawCatalog?.crossZoneHighlightEnabled !== false;
  const compareFloorRateEnabled = rawCatalog?.compareFloorRateEnabled !== false;
  const rankingEnabled = rawCatalog?.rankingEnabled !== false;
  const ignoreLowReviewCompetitors = rawCatalog?.ignoreLowReviewCompetitors !== false;
  const availabilityAlertsEnabled = rawCatalog?.availabilityAlertsEnabled !== false;
  const copyHighlightUnchangedEnabled = rawCatalog?.copyHighlightUnchangedEnabled !== false;
  const smoothFlatCompetitorEnabled = rawCatalog?.smoothFlatCompetitorEnabled !== false;
  const useOriginalUndiscountedPrice = Boolean(rawCatalog?.useOriginalUndiscountedPrice);
  const nearbyFallbackRadiusKm = normalizeNearbyFallbackRadiusKm(rawCatalog?.nearbyFallbackRadiusKm, DEFAULT_NEARBY_FALLBACK_RADIUS_KM);
  const keywordsHighlightEnabled = rawCatalog?.keywordsHighlightEnabled !== false;
  const notifyOnPricesReady = rawCatalog?.notifyOnPricesReady !== false;
  const notifyOnCopy = rawCatalog?.notifyOnCopy !== false;
  const desktopNotificationsEnabled = Boolean(rawCatalog?.desktopNotificationsEnabled);
  const notifySoundEnabled = Boolean(rawCatalog?.notifySoundEnabled);
  const filterParityAlertsEnabled = rawCatalog?.filterParityAlertsEnabled !== false;
  const filterPropagationPromptEnabled = rawCatalog?.filterPropagationPromptEnabled !== false;
  const suggestedOwnAlertsEnabled = rawCatalog?.suggestedOwnAlertsEnabled !== false;
  const restReminderEnabled = rawCatalog?.restReminderEnabled !== false;
  const restReminderMinutes = normalizeRestReminderMinutes(rawCatalog?.restReminderMinutes, DEFAULT_REST_REMINDER_MINUTES);
  const currency = normalizeCurrencyCode(rawCatalog?.currency, DEFAULT_BASE_CURRENCY);
  const decimalSeparator = normalizeDecimalSeparator(rawCatalog?.decimalSeparator);
  const taggingModeEnabled = Boolean(rawCatalog?.taggingModeEnabled);
  const keywordPickerModeEnabled = Boolean(rawCatalog?.keywordPickerModeEnabled);
  const defaultColor = sanitizeHighlightHex(rawCatalog?.defaultColor, DEFAULT_HIGHLIGHT_HEX);
  const refCompetitorColor = sanitizeHighlightHex(rawCatalog?.refCompetitorColor, DEFAULT_REF_COMP_HEX);
  const patternSuggestionColor = sanitizeHighlightHex(rawCatalog?.patternSuggestionColor, DEFAULT_PATTERN_HEX);

  const rawItems = Array.isArray(rawCatalog?.items) ? rawCatalog.items : [];
  const dedupMap = Object.create(null);
  let catalogCount = 0;
  for (const item of rawItems) {
    const clean = normalizeCatalogItem(item);
    if (!clean) continue;
    const dedupKey = `${normalizeTextAscii(clean.zone)}::${normalizeTextAscii(clean.name)}`;
    if (!Object.hasOwn(dedupMap, dedupKey)) {
      if (catalogCount >= MAX_CATALOG_ITEMS) continue;
      catalogCount++;
    }
    dedupMap[dedupKey] = clean;
  }
  const items = Object.values(dedupMap).sort((a, b) =>
    String(a.zone || "").localeCompare(String(b.zone || ""), "es", { sensitivity: "base" }) ||
    String(a.name || "").localeCompare(String(b.name || ""), "es", { sensitivity: "base" })
  );

  const rawKeywords = Array.isArray(rawCatalog?.keywords) ? rawCatalog.keywords : [];
  const kwDedup = Object.create(null);
  let kwCount = 0;
  for (const kw of rawKeywords) {
    const cleanKw = normalizeKeywordItem(kw);
    if (!cleanKw) continue;
    const kwKey = normalizeTextAscii(cleanKw.phrase);
    if (!Object.hasOwn(kwDedup, kwKey)) {
      if (kwCount >= 100) continue;
      kwCount++;
    }
    kwDedup[kwKey] = cleanKw;
  }
  const keywords = Object.values(kwDedup).sort((a, b) =>
    String(a.phrase || "").localeCompare(String(b.phrase || ""), "es", { sensitivity: "base" })
  );

  const zoneRules = normalizeZoneRulesMap(rawCatalog?.zoneRules);

  const rawPatterns = Array.isArray(rawCatalog?.brandPatterns) ? rawCatalog.brandPatterns : [];
  const patSeen = new Set();
  const brandPatterns = [];
  for (const rawP of rawPatterns) {
    const cleanP = sanitizeTruncatedText(rawP, 60);
    if (cleanP.length < 2) continue;
    const normP = normalizeTextAscii(cleanP);
    if (!normP || patSeen.has(normP)) continue;
    patSeen.add(normP);
    brandPatterns.push(cleanP);
    if (brandPatterns.length >= 15) break;
  }

  const rawDismissed = Array.isArray(rawCatalog?.dismissedBrandPatterns) ? rawCatalog.dismissedBrandPatterns : [];
  const disSeen = new Set();
  const dismissedBrandPatterns = [];
  for (const rawD of rawDismissed) {
    const cleanD = sanitizeTruncatedText(rawD, 60);
    if (cleanD.length < 2) continue;
    const normD = normalizeTextAscii(cleanD);
    if (!normD || disSeen.has(normD)) continue;
    disSeen.add(normD);
    dismissedBrandPatterns.push(cleanD);
    if (dismissedBrandPatterns.length >= 40) break;
  }

  const rawIgnored = Array.isArray(rawCatalog?.ignoredCompetitors) ? rawCatalog.ignoredCompetitors : [];
  const ignDedup = Object.create(null);
  let ignCount = 0;
  for (const rawIgn of rawIgnored) {
    const cleanIgn = normalizeIgnoredCompetitorItem(rawIgn);
    if (!cleanIgn) continue;
    const zPart = normalizeTextAscii(cleanIgn.zone);
    const idPart = cleanIgn.slug ? `s:${normalizeTextAscii(cleanIgn.slug)}` : `n:${normalizeTextAscii(cleanIgn.name)}`;
    const dedupKey = `${zPart}::${idPart}`;
    if (!Object.hasOwn(ignDedup, dedupKey)) {
      if (ignCount >= 200) continue;
      ignCount++;
    }
    ignDedup[dedupKey] = cleanIgn;
  }
  const ignoredCompetitors = Object.values(ignDedup).sort((a, b) =>
    String(a.zone || "").localeCompare(String(b.zone || ""), "es", { sensitivity: "base" }) ||
    String(a.name || "").localeCompare(String(b.name || ""), "es", { sensitivity: "base" })
  );

  return {
    highlightEnabled,
    crossZoneHighlightEnabled,
    compareFloorRateEnabled,
    rankingEnabled,
    ignoreLowReviewCompetitors,
    availabilityAlertsEnabled,
    copyHighlightUnchangedEnabled,
    smoothFlatCompetitorEnabled,
    useOriginalUndiscountedPrice,
    nearbyFallbackRadiusKm,
    keywordsHighlightEnabled,
    taggingModeEnabled,
    keywordPickerModeEnabled,
    notifyOnPricesReady,
    notifyOnCopy,
    desktopNotificationsEnabled,
    notifySoundEnabled,
    filterParityAlertsEnabled,
    filterPropagationPromptEnabled,
    suggestedOwnAlertsEnabled,
    restReminderEnabled,
    restReminderMinutes,
    currency,
    decimalSeparator,
    defaultColor,
    refCompetitorColor,
    patternSuggestionColor,
    zoneRules,
    brandPatterns,
    dismissedBrandPatterns,
    ignoredCompetitors,
    items,
    keywords
  };
}

function parseBrandPatternsInput(rawText) {
  const parts = String(rawText || "").split(/[,;\r\n]+/);
  const seen = new Set();
  const out = [];
  for (const part of parts) {
    const clean = sanitizeTruncatedText(part, 60);
    if (clean.length < 2) continue;
    const key = normalizeTextAscii(clean);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 15) break;
  }
  return out;
}

// Motor local de detección automática de patrones de marca propia a partir del catálogo del usuario (0 marcas fijas)
const BRAND_PATTERN_STOPWORDS = new Set([
  // Artículos / preposiciones / conectores ES & EN
  "de", "del", "la", "las", "el", "los", "un", "una", "unos", "unas", "en", "con", "sin", "por", "para", "al", "y", "e", "o", "u", "a",
  "the", "of", "in", "at", "by", "on", "to", "for", "and", "or", "with", "near", "from",
  // Términos genéricos de alojamiento y ubicación (evita falsos positivos)
  "apartamento", "apartamentos", "apartment", "apartments", "aparta", "estudio", "estudios", "studio", "studios",
  "casa", "casas", "house", "home", "homes", "villa", "villas", "chalet", "chalets", "duplex", "atico", "penthouse",
  "piso", "pisos", "flat", "suite", "suites", "hotel", "hostal", "hostel", "pension", "posada", "resort", "lodge",
  "bungalow", "bungalows", "cabana", "cabanas", "cottage", "loft", "lofts", "room", "rooms", "habitacion", "habitaciones",
  "residencial", "residential", "edificio", "building", "complejo", "complex", "urbanizacion",
  "playa", "playas", "beach", "mar", "sea", "costa", "coast", "sol", "sun", "luna", "moon", "rio", "river",
  "centro", "center", "centre", "central", "ciudad", "city", "pueblo", "town", "plaza", "paseo", "calle", "avenida",
  "piscina", "pool", "terraza", "terrace", "balcon", "balcony", "jardin", "garden", "vistas", "vista", "view", "views",
  "premium", "deluxe", "luxury", "lujo", "confort", "comfort", "moderno", "modern", "nuevo", "new", "bonito", "nice",
  "grande", "big", "pequeno", "small", "familiar", "family", "rural", "urbano", "urban", "vacacional", "holiday",
  "norte", "sur", "este", "oeste", "north", "south", "east", "west", "primera", "linea", "front", "parking", "wifi"
]);

function detectSuggestedBrandPatterns(catalogObj, maxResults = 5) {
  const clean = normalizePropertiesCatalog(catalogObj);
  const items = Array.isArray(clean.items) ? clean.items : [];
  if (items.length < 2) return [];

  const activeSet = new Set((clean.brandPatterns || []).map(p => normalizeTextAscii(p)).filter(Boolean));
  const dismissedSet = new Set((clean.dismissedBrandPatterns || []).map(p => normalizeTextAscii(p)).filter(Boolean));

  // Excluir dinámicamente palabras que formen parte de los nombres de zona del usuario
  const zoneWordSet = new Set();
  const addZoneWords = (z) => {
    const words = normalizeTextAscii(z).split(/[^a-z0-9]+/).filter(w => w.length >= 2);
    words.forEach(w => zoneWordSet.add(w));
  };
  items.forEach(it => addZoneWords(it.zone));
  Object.values(clean.zoneRules || {}).forEach(zr => addZoneWords(zr?.zone));

  const stats = Object.create(null);
  for (const it of items) {
    const rawName = String(it.name || "").trim();
    if (!rawName) continue;
    const zoneKey = normalizeZoneRuleKey(it.zone || "general");
    const rawTokens = rawName.split(/[^a-zA-Z0-9\u00C0-\u024F]+/).filter(Boolean);
    const seenInItem = new Set();

    // 1-gramas y 2-gramas (priorizando el primer token del título)
    for (let i = 0; i < rawTokens.length; i++) {
      const origW = rawTokens[i];
      const normW = normalizeTextAscii(origW);
      if (normW.length >= 3 && !/^\d+$/.test(normW) && !BRAND_PATTERN_STOPWORDS.has(normW) && !zoneWordSet.has(normW)) {
        if (!seenInItem.has(normW)) {
          seenInItem.add(normW);
          if (!stats[normW]) {
            stats[normW] = { label: origW, count: 0, prefixCount: 0, zones: new Set(), isBigram: false };
          }
          stats[normW].count++;
          if (i === 0) stats[normW].prefixCount++;
          stats[normW].zones.add(zoneKey);
        }
      }

      if (i + 1 < rawTokens.length) {
        const orig2 = `${rawTokens[i]} ${rawTokens[i + 1]}`;
        const n1 = normalizeTextAscii(rawTokens[i]);
        const n2 = normalizeTextAscii(rawTokens[i + 1]);
        const norm2 = `${n1} ${n2}`;
        const bothInvalid = (BRAND_PATTERN_STOPWORDS.has(n1) || zoneWordSet.has(n1)) && (BRAND_PATTERN_STOPWORDS.has(n2) || zoneWordSet.has(n2));
        if (n1.length >= 3 && n2.length >= 3 && !/^\d+$/.test(n1) && !/^\d+$/.test(n2) && !bothInvalid) {
          if (!seenInItem.has(norm2)) {
            seenInItem.add(norm2);
            if (!stats[norm2]) {
              stats[norm2] = { label: orig2, count: 0, prefixCount: 0, zones: new Set(), isBigram: true };
            }
            stats[norm2].count++;
            if (i === 0) stats[norm2].prefixCount++;
            stats[norm2].zones.add(zoneKey);
          }
        }
      }
    }
  }

  const candidates = [];
  for (const [normKey, info] of Object.entries(stats)) {
    if (info.count < 2) continue;
    if (activeSet.has(normKey) || dismissedSet.has(normKey)) continue;
    // Evitar sugerir sub-palabras de un patrón ya activo o viceversa
    let coveredByActive = false;
    for (const act of activeSet) {
      if (normKey.includes(act) || act.includes(normKey)) {
        coveredByActive = true;
        break;
      }
    }
    if (coveredByActive) continue;

    // Puntuación: repeticiones + bonus por ser prefijo + bonus fuerte por aparecer en varias zonas
    const zoneBonus = info.zones.size >= 2 ? info.zones.size * 4 : 0;
    const prefixBonus = info.prefixCount * 2;
    const score = info.count * 3 + prefixBonus + zoneBonus - (info.isBigram ? 1 : 0);
    candidates.push({
      pattern: info.label,
      normKey,
      count: info.count,
      zonesCount: info.zones.size,
      prefixCount: info.prefixCount,
      score
    });
  }

  candidates.sort((a, b) => (b.score - a.score) || (b.count - a.count) || a.pattern.localeCompare(b.pattern));

  // Evitar redundancia entre un 1-grama fuerte y un 2-grama que lo contiene con menor o igual frecuencia
  const filtered = [];
  for (const cand of candidates) {
    const redundant = filtered.some(kept =>
      (cand.normKey.includes(kept.normKey) && cand.count <= kept.count) ||
      (kept.normKey.includes(cand.normKey) && kept.count >= cand.count)
    );
    if (!redundant) filtered.push(cand);
    if (filtered.length >= maxResults) break;
  }
  return filtered;
}

function safeJsonParseExternal(text) {
  return JSON.parse(String(text || ""), (k, v) => (k === "__proto__" || k === "constructor" || k === "prototype" ? undefined : v));
}

function mergeDismissedBrandPatterns(baseArr, incArr) {
  const seen = new Set();
  const out = [];
  for (const raw of [...(Array.isArray(baseArr) ? baseArr : []), ...(Array.isArray(incArr) ? incArr : [])]) {
    const clean = sanitizeTruncatedText(raw, 60);
    if (clean.length < 2) continue;
    const norm = normalizeTextAscii(clean);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    out.push(clean);
    if (out.length >= 40) break;
  }
  return out;
}

function mergePropertiesCatalogs(currentCatalog, incomingCatalog, isTemplateMode = false) {
  const base = normalizePropertiesCatalog(currentCatalog);
  const inc = normalizePropertiesCatalog(incomingCatalog);

  const byPropKey = Object.create(null);
  for (const item of base.items) {
    byPropKey[`${normalizeTextAscii(item.zone)}::${normalizeTextAscii(item.name)}`] = item;
  }
  let added = 0;
  let updated = 0;
  for (const item of inc.items) {
    const k = `${normalizeTextAscii(item.zone)}::${normalizeTextAscii(item.name)}`;
    if (Object.hasOwn(byPropKey, k)) {
      if (isTemplateMode) {
        // Plantilla sin tarifas: preserva íntegros suelos y reglas locales, completando solo metadatos estructurales faltantes
        const existing = byPropKey[k];
        byPropKey[k] = {
          ...existing,
          slug: existing.slug || item.slug,
          destId: existing.destId || item.destId,
          maxPax: existing.maxPax ?? item.maxPax,
          color: existing.color || item.color
        };
      } else {
        byPropKey[k] = { ...item, id: byPropKey[k].id };
      }
      updated++;
    } else {
      byPropKey[k] = item;
      added++;
    }
  }

  const byKwKey = Object.create(null);
  for (const kw of base.keywords) {
    byKwKey[normalizeTextAscii(kw.phrase)] = kw;
  }
  let addedKeywords = 0;
  for (const kw of inc.keywords) {
    const k = normalizeTextAscii(kw.phrase);
    if (!Object.hasOwn(byKwKey, k)) {
      byKwKey[k] = kw;
      addedKeywords++;
    } else {
      byKwKey[k] = { ...kw, id: byKwKey[k].id };
    }
  }

  const byIgnKey = Object.create(null);
  let ignMergeCount = 0;
  for (const ign of (base.ignoredCompetitors || [])) {
    const k = `${normalizeTextAscii(ign.zone)}::${ign.slug ? `s:${normalizeTextAscii(ign.slug)}` : `n:${normalizeTextAscii(ign.name)}`}`;
    if (!Object.hasOwn(byIgnKey, k) && ignMergeCount < 200) {
      byIgnKey[k] = ign;
      ignMergeCount++;
    }
  }
  for (const ign of (inc.ignoredCompetitors || [])) {
    const k = `${normalizeTextAscii(ign.zone)}::${ign.slug ? `s:${normalizeTextAscii(ign.slug)}` : `n:${normalizeTextAscii(ign.name)}`}`;
    if (!Object.hasOwn(byIgnKey, k)) {
      if (ignMergeCount >= 200) continue;
      byIgnKey[k] = ign;
      ignMergeCount++;
    } else {
      byIgnKey[k] = { ...ign, id: byIgnKey[k].id };
    }
  }

  const merged = normalizePropertiesCatalog({
    highlightEnabled: base.highlightEnabled,
    crossZoneHighlightEnabled: base.crossZoneHighlightEnabled,
    compareFloorRateEnabled: base.compareFloorRateEnabled,
    rankingEnabled: base.rankingEnabled,
    ignoreLowReviewCompetitors: base.ignoreLowReviewCompetitors,
    availabilityAlertsEnabled: base.availabilityAlertsEnabled,
    copyHighlightUnchangedEnabled: base.copyHighlightUnchangedEnabled,
    smoothFlatCompetitorEnabled: base.smoothFlatCompetitorEnabled !== false,
    useOriginalUndiscountedPrice: Boolean(base.useOriginalUndiscountedPrice),
    nearbyFallbackRadiusKm: Number.isFinite(Number(base.nearbyFallbackRadiusKm)) ? Number(base.nearbyFallbackRadiusKm) : (Number.isFinite(Number(inc.nearbyFallbackRadiusKm)) ? Number(inc.nearbyFallbackRadiusKm) : 10),
    keywordsHighlightEnabled: base.keywordsHighlightEnabled,
    taggingModeEnabled: base.taggingModeEnabled,
    keywordPickerModeEnabled: base.keywordPickerModeEnabled,
    notifyOnPricesReady: base.notifyOnPricesReady,
    notifyOnCopy: base.notifyOnCopy,
    desktopNotificationsEnabled: base.desktopNotificationsEnabled,
    notifySoundEnabled: base.notifySoundEnabled,
    filterParityAlertsEnabled: base.filterParityAlertsEnabled,
    filterPropagationPromptEnabled: base.filterPropagationPromptEnabled,
    suggestedOwnAlertsEnabled: base.suggestedOwnAlertsEnabled,
    restReminderEnabled: base.restReminderEnabled !== false,
    restReminderMinutes: normalizeRestReminderMinutes(base.restReminderMinutes, DEFAULT_REST_REMINDER_MINUTES),
    currency: base.currency || inc.currency || DEFAULT_BASE_CURRENCY,
    decimalSeparator: base.decimalSeparator || inc.decimalSeparator || "auto",
    defaultColor: base.defaultColor,
    refCompetitorColor: base.refCompetitorColor,
    patternSuggestionColor: base.patternSuggestionColor,
    zoneRules: isTemplateMode ? Object.assign(Object.create(null), base.zoneRules || {}) : Object.assign(Object.create(null), base.zoneRules || {}, inc.zoneRules || {}),
    brandPatterns: parseBrandPatternsInput([...(base.brandPatterns || []), ...(inc.brandPatterns || [])].join(",")),
    dismissedBrandPatterns: mergeDismissedBrandPatterns(base.dismissedBrandPatterns, inc.dismissedBrandPatterns),
    ignoredCompetitors: Object.values(byIgnKey),
    items: Object.values(byPropKey),
    keywords: Object.values(byKwKey)
  });

  return { catalog: merged, added, updated, addedKeywords };
}

// ============================================================================
// MOTOR DE RESPALDOS ESTRICTO v1.0.0: SHA-256 COMPLETO + AES-256-GCM
// ============================================================================
const BACKUP_INTEGRITY_SCOPE_V2 = "full-payload-v2";
const ENCRYPTED_BACKUP_FORMAT = "priceradar-pro-enc-v2";
const ENCRYPTED_BACKUP_AAD_SCOPE = "header-v1";
const PBKDF2_DEFAULT_ITERATIONS = 600000;
const UNDO_HISTORY_KEY = "brpUndoSnapshots";
const REDO_HISTORY_KEY = "brpRedoSnapshots";
const MAX_UNDO_SNAPSHOTS = 5;
const UNDO_TTL_MS = 24 * 60 * 60 * 1000;
const UNDO_SAFE_QUOTA_CEILING_BYTES = Math.floor(4.5 * 1024 * 1024);

// Serialización JSON canónica recursiva con claves ordenadas (cualquier alteración de cualquier campo invalida la firma)
function canonicalJsonStringify(value) {
  if (value === null || value === undefined) return "null";
  if (typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map(v => (v === undefined ? "null" : canonicalJsonStringify(v))).join(",")}]`;
  }
  const keys = Object.keys(value).filter(k => value[k] !== undefined).sort();
  return `{${keys.map(k => `${JSON.stringify(k)}:${canonicalJsonStringify(value[k])}`).join(",")}}`;
}

async function computeSha256HexFromText(str) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) return null;
  const bytes = new TextEncoder().encode(String(str || ""));
  const hashBuf = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hashBuf)).map(b => b.toString(16).padStart(2, "0")).join("");
}

// Firma el 100 % del payload sin cifrar (metadatos + groups + catalog), excluyendo únicamente el nodo integrity
async function computeFullPayloadSha256(payloadObj) {
  if (!payloadObj || typeof payloadObj !== "object") return null;
  const clone = { ...payloadObj };
  delete clone.integrity;
  return computeSha256HexFromText(canonicalJsonStringify(clone));
}

// Verificación estricta v2: rechaza respaldos sin firma, de formato obsoleto (v1-v9) o modificados en cualquier campo
async function verifyStrictBackupPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return { valid: false, reason: "invalid_structure" };
  }
  const integ = payload.integrity;
  if (
    !integ ||
    typeof integ !== "object" ||
    integ.algorithm !== "SHA-256" ||
    integ.scope !== BACKUP_INTEGRITY_SCOPE_V2 ||
    typeof integ.hash !== "string" ||
    !/^[0-9a-f]{64}$/i.test(integ.hash.trim())
  ) {
    return { valid: false, reason: "legacy_or_missing_signature" };
  }
  const computed = await computeFullPayloadSha256(payload);
  if (!computed) {
    return { valid: false, reason: "crypto_unavailable" };
  }
  const valid = computed.toLowerCase() === integ.hash.trim().toLowerCase();
  return { valid, reason: valid ? "ok" : "tampered_hash", computedHash: computed };
}

function stripRatesFromCatalogForTemplate(catalogObj) {
  const clean = normalizePropertiesCatalog(catalogObj);
  const strippedItems = (clean.items || []).map(it => normalizeCatalogItem({
    id: it.id,
    zone: it.zone,
    destId: it.destId,
    name: it.name,
    slug: it.slug,
    color: it.color,
    minRatePax2: DEFAULT_PAX2_MIN_RATE,
    maxPax: it.maxPax,
    customMinRates: {},
    useCustomCompRule: false,
    targetRank: DEFAULT_TARGET_RANK,
    defaultMargin: DEFAULT_COMP_MARGIN,
    customMargins: {},
    marginMode2N: "per_night",
    updatedAt: it.updatedAt
  })).filter(Boolean);
  return normalizePropertiesCatalog({
    ...clean,
    zoneRules: Object.create(null),
    items: strippedItems
  });
}

function uint8ToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUint8(b64) {
  const bin = atob(String(b64 || "").trim());
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function isAnyEncryptedBackupObject(obj) {
  return Boolean(obj && typeof obj === "object" && obj.encrypted === true);
}

function isEncryptedBackupEnvelope(obj) {
  return Boolean(
    obj &&
    typeof obj === "object" &&
    obj.encrypted === true &&
    obj.format === ENCRYPTED_BACKUP_FORMAT &&
    obj.app === "PriceRadar Pro" &&
    obj.aadScope === ENCRYPTED_BACKUP_AAD_SCOPE &&
    obj.kdf?.algorithm === "PBKDF2" &&
    obj.kdf?.hash === "SHA-256" &&
    obj.cipher === "AES-256-GCM" &&
    typeof obj.salt === "string" &&
    typeof obj.iv === "string" &&
    typeof obj.ciphertext === "string" &&
    typeof obj.envelopeSha256 === "string"
  );
}

async function computeEncryptedEnvelopeSha256(envelopeObj) {
  if (!envelopeObj || typeof envelopeObj !== "object") return null;
  const clone = { ...envelopeObj };
  delete clone.envelopeSha256;
  return computeSha256HexFromText(canonicalJsonStringify(clone));
}

// Fase 1 de validación en archivos cifrados: detecta corrupción/alteración ANTES de pedir contraseña
async function verifyEncryptedEnvelopeIntegrity(envelopeObj) {
  if (!isEncryptedBackupEnvelope(envelopeObj)) {
    return { valid: false, reason: "legacy_or_invalid_envelope" };
  }
  if (!/^[0-9a-f]{64}$/i.test(envelopeObj.envelopeSha256.trim())) {
    return { valid: false, reason: "envelope_tampered" };
  }
  const computed = await computeEncryptedEnvelopeSha256(envelopeObj);
  if (!computed) return { valid: false, reason: "crypto_unavailable" };
  const valid = computed.toLowerCase() === envelopeObj.envelopeSha256.trim().toLowerCase();
  return { valid, reason: valid ? "ok" : "envelope_tampered" };
}

function normalizePassphraseNfkc(passphrase) {
  const raw = String(passphrase || "");
  return typeof raw.normalize === "function" ? raw.normalize("NFKC") : raw;
}

function buildEncryptedEnvelopeAadBytes(headerObj) {
  return new TextEncoder().encode(canonicalJsonStringify({
    app: headerObj.app,
    format: headerObj.format,
    aadScope: headerObj.aadScope,
    templateMode: Boolean(headerObj.templateMode),
    kdf: headerObj.kdf,
    cipher: headerObj.cipher,
    salt: headerObj.salt,
    iv: headerObj.iv
  }));
}

const MIN_PASSPHRASE_LENGTH = 8;
const MAX_PASSPHRASE_LENGTH = 64;
const WEAK_PASSPHRASE_DICT = new Set([
  "000000", "00000000", "012345", "0123456", "098765", "0987654321", "101010", "102030", "111111", "11111111",
  "111222", "112233", "121212", "123123", "123321", "123456", "1234567", "12345678", "123456789", "1234567890",
  "12345678a", "1234567a", "123456a", "12345a", "1234abc", "1234qwer", "123654", "135790", "13579246", "147258",
  "159753", "1990", "1995", "1998", "1999", "1a2b3c", "1a2b3c4d", "1a2b3c4d5e", "1a2b3c4d5f", "1q2w3e",
  "1q2w3e4r", "1q2w3e4r5t", "1qaz2wsx", "2000", "2020", "202020", "2021", "2022", "2023", "2024",
  "2025", "2026", "2027", "2028", "2029", "2030", "222222", "222333", "246810", "258025",
  "333333", "333444", "444444", "444555", "555555", "555666", "654321", "666666", "666777", "777777",
  "777888", "888888", "888999", "987654", "987654321", "999999", "a123456", "a1b2c3", "a1b2c3d4", "aa11bb22",
  "aaron", "ab12cd34", "abc123", "abcd1234", "abcdef", "abcdef123", "abcdefg", "abcdefgh", "abril", "abuela",
  "abuelo", "acceso", "access", "account", "adam", "adios", "admin", "admin123", "admin2026", "administrador",
  "administrator", "adrian", "agosto", "agua", "aguila", "alba", "alberto", "alegria", "alejandro", "alexander",
  "alicia", "alojamiento", "alvaro", "always", "amanda", "amarillo", "amigo", "amigos", "amor", "amorcito",
  "amy", "ana", "andrea", "andres", "andrew", "android", "anfitrion", "angel", "angel1", "angela",
  "angels", "anna", "anthony", "antonio", "anything", "apartamento", "apartment", "apple", "applepie", "april",
  "arena", "argentina", "asdf1234", "asdfgh", "asdfghjkl", "ashley", "august", "autumn", "azul", "babygirl",
  "backup", "balcon", "banana", "banking", "barbara", "barcelona", "baseball", "basketball", "batman", "beach",
  "beatriz", "benjamin", "berlin", "betty", "bienvenido", "black", "blanco", "booking", "booking123", "bosque",
  "boveda", "brandon", "brazil", "brenda", "brian", "brisa", "buenosdias", "burger", "business", "butterfly",
  "caballero", "caballo", "cabana", "cafe", "california", "cambios", "camera", "camila", "campeon", "campo",
  "canada", "carlos", "carmen", "carnaval", "carol", "carolyn", "casa", "casita", "castle", "catherine",
  "celeste", "chalet", "champion", "charles", "checkin", "checkout", "cherry", "chile", "chocolate", "chocolate1",
  "chris", "christine", "chrome", "cielo", "cinema", "claudia", "clave", "clave123", "clave1234", "clave2026",
  "claves", "cliente", "clientes", "cocina", "coffee", "colombia", "company", "computer", "config", "contrasena",
  "contraseña", "cookie", "copia", "corazon", "costa", "credit", "cristina", "crystal", "cynthia", "daniel",
  "daniela", "david", "deborah", "debra", "december", "demo", "dennis", "deporte", "descuento", "desktop",
  "diamante", "diamond", "diana", "diciembre", "diego", "director", "dollar", "dolphin", "domingo", "donna",
  "dorado", "dormitorio", "dorothy", "douglas", "dragon", "dream", "dreams", "eagle", "edificio", "eduardo",
  "edward", "ejemplo", "elena", "elizabeth", "emily", "emma", "empresa", "energia", "enero", "england",
  "entrada", "equipo", "eric", "esmeralda", "espana123", "esperanza", "estrella", "estrella1", "estrella123", "euro",
  "everyone", "export", "falcon", "familia", "febrero", "february", "felicidad", "fenix", "fernando", "fiesta",
  "finance", "finca", "firefox", "flor", "flores", "florida", "flower", "flowers", "football", "forest",
  "forever", "fortnite", "france", "francisco", "frank", "freedom", "fresa", "friday", "fuego", "fuerza",
  "futbol", "gabriel", "galleta", "garaje", "garden", "gary", "gatito", "gato", "george", "germany",
  "girasol", "golden", "google", "grace", "gracias", "green", "gregory", "grupo", "grupos", "guerrero",
  "guest", "guitar", "habitacion", "hannah", "happy", "heather", "hector", "helado", "helen", "henry",
  "hermana", "hermano", "hero", "hija", "hijo", "hockey", "hola", "hola123", "hola1234", "holiday",
  "home", "horse", "hostel", "hotel", "hotel123", "house", "huesped", "iloveyou", "import", "internet",
  "invierno", "iphone", "irene", "ironman", "isabel", "isla", "island", "italy", "ivan", "jack",
  "jacob", "james", "janet", "january", "jardin", "jason", "javier", "jeffrey", "jennifer", "jerry",
  "jessica", "john", "jonathan", "jorge", "jose", "joshua", "juan", "jueves", "julia", "julio",
  "july", "june", "junio", "justin", "karen", "katherine", "kathleen", "kevin", "killer", "kimberly",
  "kitten", "knight", "koala", "laptop", "larry", "laura", "legend", "leon", "letmein", "libertad",
  "linda", "lion", "lisa", "lisbon", "lkjhgf", "llave", "llaves", "lluvia", "lobo", "login",
  "london", "lorena", "lovely", "loveyou", "lucas", "lucia", "luis", "luna", "lunes", "madrid",
  "madrid123", "magia", "magic", "mama", "manager", "manuel", "manzana", "mar", "march", "marcos",
  "margaret", "margin", "maria", "mario", "mark", "market", "marta", "martes", "martin", "mary",
  "marzo", "master", "mateo", "matrix", "matthew", "mayo", "melissa", "mexico", "miami", "miamor",
  "michael", "michelle", "microsoft", "miercoles", "miguel", "milan", "minecraft", "mnbvcx", "monday",
  "money", "monica", "monkey", "montana", "monte", "morado", "motel", "mountain", "movie", "music",
  "musica", "nancy", "naranja", "naranja1", "natalia", "nathan", "navidad", "negocio", "negro", "network",
  "never", "newyork", "nicolas", "nicole", "ninja", "noelia", "nothing", "november", "noviembre", "nube",
  "ocean", "october", "octubre", "oferta", "ofertas", "office", "oficina", "ola", "olas", "olivia",
  "orange", "oro", "oscar", "otono", "pablo", "palace", "palmera", "pamela", "panda", "panther",
  "papa", "paris", "parking", "pascua", "pass123", "pass1234", "pass2026", "passw0rd", "passwd", "password",
  "password1", "password123", "patricia", "patrick", "paul", "paula", "peace", "pedro", "pelicula", "perrito",
  "perro", "personal", "peter", "phoenix", "photo", "piano", "pirate", "piscina", "pisos", "pizza",
  "plata", "playa", "playa123", "poiuyt", "pokemon", "porfavor", "precio", "precios", "price", "prices",
  "pricing", "primavera", "princesa", "princess", "privado", "private", "profit", "propietario", "protect", "prueba",
  "pruebas", "puerta", "puppy", "purple", "qaz123", "qazwsx", "qweasd", "qwerty", "qwerty123", "qwertyuiop",
  "rabbit", "rachel", "radar", "radar123", "rafael", "rainbow", "raquel", "rates", "raul", "raymond",
  "rebecca", "reina", "reserva", "reservas", "residencial", "resort", "respaldo", "revenue", "rey", "rfvtgb",
  "ricardo", "richard", "river", "roberto", "roblox", "rojo", "rome", "ronald", "root", "rosa",
  "rosa1", "rosas", "router", "ruben", "rubi", "ruth", "ryan", "sabado", "safety", "samantha",
  "samsung", "samuel", "sandra", "sara", "sarah", "saturday", "scott", "secret", "secreto", "secure",
  "security", "seguridad", "september", "septiembre", "sergio", "server", "shadow", "shark", "sharon", "shirley",
  "sierra", "signin", "silver", "silvia", "smile", "soccer", "sofia", "sol", "sombra", "someone",
  "something", "sonrisa", "spain", "spiderman", "spring", "starwars", "stephanie", "stephen", "steven", "studio",
  "sueno", "suenos", "suite", "summer", "sunday", "sunshine", "superman", "susan", "sweetheart", "system",
  "tarifa", "tarifas", "teamo", "temporal", "tennis", "tequiero", "tequila", "teresa", "terraza", "tesoro",
  "test", "testing", "texas", "thomas", "thursday", "tierra", "tiger", "tigre", "timothy", "tokyo",
  "toor", "trabajo", "travel", "trustno1", "tuesday", "turismo", "turista", "turquesa", "turtle", "tyler",
  "user", "usuario", "vacaciones", "vacation", "valeria", "valle", "vanilla", "verano", "verano2026", "verde",
  "veronica", "viaje", "viajes", "victor", "victory", "viento", "viernes", "viking", "villa", "vodka",
  "walter", "warrior", "wednesday", "welcome", "welcome1", "whale", "whiskey", "white", "wifi", "william",
  "windows", "winner", "winter", "wizard", "wonder", "wsxedc", "xx1122", "yellow", "yhnujm", "zachary",
  "zafiro", "zaq12wsx", "zorro", "zxcv1234", "zxcvbn", "zxcvbnm"
]);
const KEYBOARD_ROWS_LC = ["1234567890", "qwertyuiop", "asdfghjklñ", "asdfghjkl", "zxcvbnm", "qazwsxedcrfvtgbyhnujmikolp"];

function deLeetText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s");
}

function hasLinearSequence(str, minRun = 4) {
  const s = String(str || "").toLowerCase();
  if (s.length < minRun) return false;
  let asc = 1;
  let desc = 1;
  for (let i = 1; i < s.length; i++) {
    const prev = s.charCodeAt(i - 1);
    const cur = s.charCodeAt(i);
    const bothAlpha = prev >= 97 && prev <= 122 && cur >= 97 && cur <= 122;
    const bothDigit = prev >= 48 && prev <= 57 && cur >= 48 && cur <= 57;
    if ((bothAlpha || bothDigit) && cur === prev + 1) {
      asc++;
      desc = 1;
    } else if ((bothAlpha || bothDigit) && cur === prev - 1) {
      desc++;
      asc = 1;
    } else {
      asc = 1;
      desc = 1;
    }
    if (asc >= minRun || desc >= minRun) return true;
  }
  return false;
}

function hasKeyboardWalk(str, minRun = 5) {
  const s = String(str || "").toLowerCase();
  if (s.length < minRun) return false;
  for (const row of KEYBOARD_ROWS_LC) {
    const rev = row.split("").reverse().join("");
    for (let i = 0; i <= s.length - minRun; i++) {
      const sub = s.slice(i, i + minRun);
      if (row.includes(sub) || rev.includes(sub)) return true;
    }
  }
  return false;
}

function hasInterleavedOrRepeatingPattern(str) {
  const s = String(str || "").toLowerCase();
  if (s.length < 6) return false;
  if (/^(.{1,3})\1{2,}$/.test(s) || /^(.{2,4})\1+$/.test(s)) return true;
  if (new Set(s.split("")).size <= 2) return true;
  const digitsOnly = s.replace(/[^0-9]/g, "");
  const lettersOnly = s.replace(/[^a-z]/g, "");
  if (digitsOnly.length >= 4 && lettersOnly.length >= 4 && digitsOnly.length + lettersOnly.length === s.length) {
    if (hasLinearSequence(digitsOnly, 4) && hasLinearSequence(lettersOnly, 3)) return true;
    if (hasLinearSequence(lettersOnly, 4) && hasLinearSequence(digitsOnly, 3)) return true;
  }
  return false;
}

function matchesWeakPassphraseDict(passStr) {
  const low = String(passStr || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (WEAK_PASSPHRASE_DICT.has(low)) return true;
  const deLeet = deLeetText(low);
  if (WEAK_PASSPHRASE_DICT.has(deLeet)) return true;
  const stripped = low.replace(/^[^a-z]+|[^a-z]+$/g, "");
  const strippedLeet = deLeet.replace(/[^a-z]/g, "");
  if (stripped.length >= 4 && stripped.length >= low.length * 0.55 && WEAK_PASSPHRASE_DICT.has(stripped)) return true;
  if (strippedLeet.length >= 5 && strippedLeet.length >= low.length * 0.65 && WEAK_PASSPHRASE_DICT.has(strippedLeet)) return true;
  return false;
}

function evaluatePassphraseStrength(passphrase) {
  const p = normalizePassphraseNfkc(passphrase);
  const len = p.length;
  const hasLower = /[a-z]/.test(p);
  const hasUpper = /[A-Z]/.test(p);
  const hasDigit = /\d/.test(p);
  const hasSymbol = /[^A-Za-z0-9]/.test(p);
  const variety = [hasLower, hasUpper, hasDigit, hasSymbol].filter(Boolean).length;

  if (len < MIN_PASSPHRASE_LENGTH) {
    return { level: 0, pct: Math.max(8, Math.round((len / MIN_PASSPHRASE_LENGTH) * 16)), icon: "🥚", color: "#f85149", key: "mgrPassLevel0", valid: false, reasonKey: "mgrPassErrShort" };
  }
  if (len > MAX_PASSPHRASE_LENGTH) {
    return { level: 0, pct: 100, icon: "🥚", color: "#f85149", key: "mgrPassErrTooLong", valid: false, reasonKey: "mgrPassErrTooLong" };
  }
  if (matchesWeakPassphraseDict(p)) {
    return { level: 0, pct: 16, icon: "🥚", color: "#f85149", key: "mgrPassErrCommon", valid: false, reasonKey: "mgrPassErrCommon" };
  }
  if (hasLinearSequence(p, 4) || hasKeyboardWalk(p, 5)) {
    return { level: 0, pct: 18, icon: "🥚", color: "#f85149", key: "mgrPassErrSeq", valid: false, reasonKey: "mgrPassErrSeq" };
  }
  if (hasInterleavedOrRepeatingPattern(p)) {
    return { level: 0, pct: 20, icon: "🥚", color: "#f85149", key: "mgrPassErrInterleaved", valid: false, reasonKey: "mgrPassErrInterleaved" };
  }

  const isNumericOnly = /^\d+$/.test(p);
  if (isNumericOnly) {
    return { level: 0, pct: 20, icon: "🥚", color: "#f85149", key: "mgrPassErrNumeric", valid: false, reasonKey: "mgrPassErrNumeric" };
  }
  if (len >= 14 && variety >= 4) {
    return { level: 5, pct: 100, icon: "🐉", color: "#10b981", key: "mgrPassLevel5", valid: true, reasonKey: null };
  }
  if (len >= 12 && variety >= 3) {
    return { level: 4, pct: 84, icon: "🐺", color: "#3fb950", key: "mgrPassLevel4", valid: true, reasonKey: null };
  }
  if ((len >= 9 && variety >= 2) || (len >= 8 && variety >= 3) || len >= 12) {
    return { level: 3, pct: 62, icon: "🦊", color: "#e3b341", key: "mgrPassLevel3", valid: true, reasonKey: null };
  }
  return { level: 2, pct: 42, icon: "🐣", color: "#fb923c", key: "mgrPassLevel2", valid: true, reasonKey: null };
}

async function deriveAesGcmKeyFromPassphrase(passphrase, saltBytes, iterations = PBKDF2_DEFAULT_ITERATIONS) {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error("Web Crypto API no disponible en este entorno.");
  }
  const normalized = normalizePassphraseNfkc(passphrase);
  const passBytes = new TextEncoder().encode(normalized);
  const baseKey = await globalThis.crypto.subtle.importKey(
    "raw",
    passBytes,
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: saltBytes,
      iterations,
      hash: "SHA-256"
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptBackupPayloadAesGcm(plainPayloadObj, passphrase) {
  const pass = normalizePassphraseNfkc(passphrase);
  const strength = evaluatePassphraseStrength(pass);
  if (!strength.valid) {
    throw new Error(t(strength.reasonKey || "mgrPassErrShort", "La contraseña no cumple los requisitos mínimos de seguridad (8–64 caracteres)."));
  }
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const kdfMeta = {
    algorithm: "PBKDF2",
    hash: "SHA-256",
    iterations: PBKDF2_DEFAULT_ITERATIONS
  };
  const headerForAad = {
    app: "PriceRadar Pro",
    format: ENCRYPTED_BACKUP_FORMAT,
    aadScope: ENCRYPTED_BACKUP_AAD_SCOPE,
    templateMode: Boolean(plainPayloadObj?.templateMode),
    kdf: kdfMeta,
    cipher: "AES-256-GCM",
    salt: uint8ToBase64(salt),
    iv: uint8ToBase64(iv)
  };
  const aadBytes = buildEncryptedEnvelopeAadBytes(headerForAad);
  const key = await deriveAesGcmKeyFromPassphrase(pass, salt, PBKDF2_DEFAULT_ITERATIONS);
  const plainBytes = new TextEncoder().encode(JSON.stringify(plainPayloadObj));
  const cipherBuf = await globalThis.crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aadBytes },
    key,
    plainBytes
  );
  const envelopeBase = {
    ...headerForAad,
    version: APP_DISPLAY_VERSION.replace(/^v/, ""),
    author: "Atato",
    exportedAt: new Date().toISOString(),
    ciphertext: uint8ToBase64(new Uint8Array(cipherBuf)),
    encrypted: true
  };
  const envelopeSha256 = await computeEncryptedEnvelopeSha256(envelopeBase);
  return {
    ...envelopeBase,
    envelopeSha256
  };
}

async function decryptBackupPayloadAesGcm(envelope, passphrase) {
  if (!isEncryptedBackupEnvelope(envelope)) {
    throw new Error("Formato de respaldo cifrado no válido.");
  }
  const rawPass = String(passphrase || "");
  if (!rawPass) {
    throw new Error("Contraseña vacía.");
  }
  const rawIters = Number(envelope.kdf?.iterations);
  if (!Number.isInteger(rawIters) || rawIters < PBKDF2_DEFAULT_ITERATIONS || rawIters > 1500000) {
    throw new Error("Parámetros criptográficos inválidos.");
  }
  const salt = base64ToUint8(envelope.salt);
  const iv = base64ToUint8(envelope.iv);
  const cipherBytes = base64ToUint8(envelope.ciphertext);
  if (salt.length !== 16 || iv.length !== 12 || cipherBytes.length < 16) {
    throw new Error("Parámetros criptográficos inválidos.");
  }
  const decryptOpts = {
    name: "AES-GCM",
    iv,
    additionalData: buildEncryptedEnvelopeAadBytes(envelope)
  };
  const key = await deriveAesGcmKeyFromPassphrase(rawPass, salt, rawIters);
  const plainBuf = await globalThis.crypto.subtle.decrypt(decryptOpts, key, cipherBytes);
  return safeJsonParseExternal(new TextDecoder().decode(plainBuf));
}

// ============================================================================
// HISTORIAL REVERSIBLE LOCAL (↩️ DESHACER — MÁX. 5 SNAPSHOTS, TTL 24H + REHACER)
// ============================================================================
function filterValidUndoSnapshots(list, nowMs = Date.now()) {
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const snap of list) {
    if (!snap || typeof snap !== "object") continue;
    const ts = Date.parse(snap.timestamp || "");
    if (!Number.isFinite(ts)) continue;
    if ((nowMs - ts) > UNDO_TTL_MS) continue;
    out.push(snap);
  }
  return out;
}

async function readValidSnapshotsForKey(storageKey, nowMs = Date.now()) {
  try {
    if (typeof browser === "undefined" || !browser?.storage?.local) return [];
    const st = await browser.storage.local.get(storageKey);
    const raw = Array.isArray(st[storageKey]) ? st[storageKey] : [];
    return filterValidUndoSnapshots(raw, nowMs);
  } catch {
    return [];
  }
}

async function getLocalUndoSnapshots() {
  return readValidSnapshotsForKey(UNDO_HISTORY_KEY);
}

function fitStackWithinQuota(allLocal, stackKey, candidateStack, extraBytes = 0, overrides = null) {
  const baseCopy = { ...allLocal };
  if (overrides && typeof overrides === "object") {
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined) delete baseCopy[k];
      else baseCopy[k] = v;
    }
  }
  delete baseCopy[stackKey];
  const baseBytes = new Blob([JSON.stringify(baseCopy)]).size + extraBytes;
  const trimmed = [...candidateStack].slice(0, MAX_UNDO_SNAPSHOTS);
  while (trimmed.length > 0) {
    const stackBytes = new Blob([JSON.stringify(trimmed)]).size;
    if (baseBytes + stackBytes <= UNDO_SAFE_QUOTA_CEILING_BYTES) break;
    trimmed.pop();
  }
  return { trimmed, baseBytes };
}

function resolveUndoReasonText(snap) {
  if (!snap) return "";
  if (snap.reasonI18n && snap.reasonI18n.key) {
    return t(snap.reasonI18n.key, snap.reasonI18n.fallback || snap.reason || "", snap.reasonI18n.vars || {});
  }
  return String(snap.reason || "");
}

async function pushLocalUndoSnapshot(reasonInput = "Operación masiva") {
  try {
    const allLocal = await browser.storage.local.get(null);
    const curVault = Object.assign(Object.create(null), allLocal.savedGroupsVault || {});
    const curCatalog = normalizePropertiesCatalog(allLocal.propertiesCatalog);
    const groupCount = Object.keys(curVault).length;
    const propCount = (curCatalog.items || []).length;
    const hasExtraCatalog = Object.keys(curCatalog.zoneRules || {}).length > 0
      || (curCatalog.ignoredCompetitors || []).length > 0
      || (curCatalog.brandPatterns || []).length > 0;
    if (groupCount === 0 && propCount === 0 && (curCatalog.keywords || []).length === 0 && !hasExtraCatalog) {
      return { ok: false, skipped: true };
    }

    const isObjSpec = Boolean(reasonInput && typeof reasonInput === "object" && reasonInput.key);
    const reasonI18n = isObjSpec
      ? { key: String(reasonInput.key), vars: reasonInput.vars || {}, fallback: String(reasonInput.fallback || "") }
      : null;
    const resolvedLabel = isObjSpec
      ? t(reasonI18n.key, reasonI18n.fallback, reasonI18n.vars)
      : String(reasonInput || "");

    const existing = filterValidUndoSnapshots(Array.isArray(allLocal[UNDO_HISTORY_KEY]) ? allLocal[UNDO_HISTORY_KEY] : []);
    const snap = {
      id: `undo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      reason: sanitizeTruncatedText(resolvedLabel, 80) || "Backup",
      reasonI18n,
      groupCount,
      propCount,
      savedGroupsVault: curVault,
      propertiesCatalog: curCatalog
    };

    const { trimmed: nextStack, baseBytes } = fitStackWithinQuota(allLocal, UNDO_HISTORY_KEY, [snap, ...existing], 0, {
      [REDO_HISTORY_KEY]: []
    });

    if (nextStack.length === 0) {
      recordPerfLog("WARN", "UNDO", `Snapshot omitido por cuota ajustada en storage.local (${(baseBytes / 1048576).toFixed(2)} MB ocupados).`);
      return { ok: false, quotaSkipped: true };
    }

    const wr = await safeStorageSet({ [UNDO_HISTORY_KEY]: nextStack, [REDO_HISTORY_KEY]: [] });
    if (wr.ok) {
      recordPerfLog("INFO", "UNDO", `Snapshot reversible guardado (${snap.reason} · ${groupCount} grupos, ${propCount} propios · pila ${nextStack.length}/${MAX_UNDO_SNAPSHOTS}).`);
    }
    return { ok: wr.ok, count: nextStack.length };
  } catch (err) {
    recordPerfLog("WARN", "UNDO", `No se pudo guardar snapshot reversible: ${err.message}`);
    return { ok: false, error: formatUserFriendlyError(err) };
  }
}

async function getLocalRedoSnapshots() {
  return readValidSnapshotsForKey(REDO_HISTORY_KEY);
}

async function clearLocalUndoRedoHistory() {
  const wr = await safeStorageSet({ [UNDO_HISTORY_KEY]: [], [REDO_HISTORY_KEY]: [] });
  return { ok: wr.ok };
}

async function popAndRestoreUndoAtIndex(targetIndex = 0) {
  const stack = await getLocalUndoSnapshots();
  if (stack.length === 0) {
    return { ok: false, empty: true };
  }
  const idx = Number.isInteger(targetIndex) ? targetIndex : 0;
  if (idx < 0 || idx >= stack.length) {
    return { ok: false, empty: true };
  }
  const targetSnap = stack[idx];
  const remaining = stack.slice(idx + 1);
  const allLocal = await browser.storage.local.get(null);
  const curVault = Object.assign(Object.create(null), allLocal.savedGroupsVault || {});
  const curCatalog = normalizePropertiesCatalog(allLocal.propertiesCatalog);
  const existingRedo = filterValidUndoSnapshots(Array.isArray(allLocal[REDO_HISTORY_KEY]) ? allLocal[REDO_HISTORY_KEY] : []);
  const nowIso = new Date().toISOString();

  // Construir redoSnapshots en orden inverso para que Rehacer avance cronológicamente paso a paso
  const newRedoEntries = [];
  for (let i = idx - 1; i >= 0; i--) {
    const midSnap = stack[i];
    const nextActionOwner = stack[i + 1] || targetSnap;
    const midVault = Object.assign(Object.create(null), midSnap.savedGroupsVault || {});
    const midCatalog = normalizePropertiesCatalog(midSnap.propertiesCatalog);
    newRedoEntries.push({
      id: `redo_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      timestamp: nowIso,
      reason: nextActionOwner.reason || "Backup",
      reasonI18n: nextActionOwner.reasonI18n || null,
      groupCount: Object.keys(midVault).length,
      propCount: (midCatalog.items || []).length,
      savedGroupsVault: midVault,
      propertiesCatalog: midCatalog
    });
  }
  newRedoEntries.push({
    id: `redo_${Date.now()}_cur_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowIso,
    reason: stack[0].reason || "Backup",
    reasonI18n: stack[0].reasonI18n || null,
    groupCount: Object.keys(curVault).length,
    propCount: (curCatalog.items || []).length,
    savedGroupsVault: curVault,
    propertiesCatalog: curCatalog
  });
  const cleanVault = Object.assign(Object.create(null), targetSnap.savedGroupsVault || {});
  const cleanCatalog = normalizePropertiesCatalog(targetSnap.propertiesCatalog);
  const { trimmed: nextRedoStack } = fitStackWithinQuota(allLocal, REDO_HISTORY_KEY, [...newRedoEntries, ...existingRedo], 0, {
    savedGroupsVault: cleanVault,
    propertiesCatalog: cleanCatalog,
    [UNDO_HISTORY_KEY]: remaining
  });

  const wr = await safeStorageSet({
    savedGroupsVault: cleanVault,
    propertiesCatalog: cleanCatalog,
    [UNDO_HISTORY_KEY]: remaining,
    [REDO_HISTORY_KEY]: nextRedoStack
  });
  if (!wr.ok) {
    return { ok: false, error: wr.error || t("errUndoRestore", "No se pudo deshacer el cambio.") };
  }
  const localizedReason = resolveUndoReasonText(targetSnap);
  const stepsUndone = idx + 1;
  recordPerfLog("INFO", "UNDO", `Estado restaurado (${stepsUndone} paso(s) · ${localizedReason} · ${targetSnap.groupCount} grupos, ${targetSnap.propCount} propios · quedan ${remaining.length}).`);
  return { ok: true, restored: targetSnap, restoredReason: localizedReason, restoredReasonI18n: targetSnap.reasonI18n || null, stepsUndone, remainingCount: remaining.length, redoCount: nextRedoStack.length };
}

async function popAndRestoreLatestUndoSnapshot() {
  return popAndRestoreUndoAtIndex(0);
}

async function popAndRestoreLatestRedoSnapshot() {
  const redoStack = await getLocalRedoSnapshots();
  if (redoStack.length === 0) {
    return { ok: false, empty: true };
  }
  const latest = redoStack[0];
  const remainingRedo = redoStack.slice(1);
  const allLocal = await browser.storage.local.get(null);
  const curVault = Object.assign(Object.create(null), allLocal.savedGroupsVault || {});
  const curCatalog = normalizePropertiesCatalog(allLocal.propertiesCatalog);
  const existingUndo = filterValidUndoSnapshots(Array.isArray(allLocal[UNDO_HISTORY_KEY]) ? allLocal[UNDO_HISTORY_KEY] : []);
  const undoSnap = {
    id: `undo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    reason: latest.reason || "Backup",
    reasonI18n: latest.reasonI18n || null,
    groupCount: Object.keys(curVault).length,
    propCount: (curCatalog.items || []).length,
    savedGroupsVault: curVault,
    propertiesCatalog: curCatalog
  };
  const cleanVault = Object.assign(Object.create(null), latest.savedGroupsVault || {});
  const cleanCatalog = normalizePropertiesCatalog(latest.propertiesCatalog);
  const { trimmed: nextUndoStack } = fitStackWithinQuota(allLocal, UNDO_HISTORY_KEY, [undoSnap, ...existingUndo], 0, {
    savedGroupsVault: cleanVault,
    propertiesCatalog: cleanCatalog,
    [REDO_HISTORY_KEY]: remainingRedo
  });

  const wr = await safeStorageSet({
    savedGroupsVault: cleanVault,
    propertiesCatalog: cleanCatalog,
    [UNDO_HISTORY_KEY]: nextUndoStack,
    [REDO_HISTORY_KEY]: remainingRedo
  });
  if (!wr.ok) {
    return { ok: false, error: wr.error || t("errRedoRestore", "No se pudo rehacer el cambio.") };
  }
  const localizedReason = resolveUndoReasonText(latest);
  recordPerfLog("INFO", "REDO", `Estado rehecho desde snapshot (${localizedReason} · quedan ${remainingRedo.length}).`);
  return { ok: true, restored: latest, restoredReason: localizedReason, restoredReasonI18n: latest.reasonI18n || null, remainingCount: remainingRedo.length, undoCount: nextUndoStack.length };
}

function resolveHolidayThemeKey(isoDate, emoji = "", name = "") {
  const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  const mo = m ? Number(m[1]) : 0;
  const dy = m ? Number(m[2]) : 0;
  const lowName = String(name || "").toLowerCase();
  const emo = String(emoji || "");
  if (emo.includes("🎄") || emo.includes("🎅") || lowName.includes("navidad") || lowName.includes("nochebuena") || lowName.includes("christmas") || (mo === 12 && (dy === 24 || dy === 25))) return "christmas";
  if (emo.includes("🎆") || emo.includes("🥂") || lowName.includes("año nuevo") || lowName.includes("nochevieja") || lowName.includes("new year") || (mo === 12 && dy === 31) || (mo === 1 && dy === 1)) return "newyear";
  if (emo.includes("👑") || lowName.includes("reyes") || lowName.includes("epifan") || lowName.includes("epiphany") || (mo === 1 && dy === 6)) return "epiphany";
  if (emo.includes("🎃") || lowName.includes("halloween") || (mo === 10 && dy === 31)) return "halloween";
  if (emo.includes("❤") || emo.includes("💘") || lowName.includes("valent") || (mo === 2 && dy === 14)) return "valentine";
  if (emo.includes("🐣") || lowName.includes("pascua") || lowName.includes("viernes santo") || lowName.includes("easter")) return "easter";
  if (emo.includes("🎭") || lowName.includes("carnaval") || lowName.includes("carnival")) return "carnival";
  return "default";
}

function sortGroupsAlphabetically(groupsArr) {
  return [...(groupsArr || [])].sort((a, b) =>
    String(a?.title || "").localeCompare(String(b?.title || ""), "es", { sensitivity: "base" })
  );
}

function formatFullWrittenDate(isoDate, lang = null) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || "").trim());
  if (!m) return String(isoDate || "");
  const y = Number(m[1]), mo = Number(m[2]) - 1, d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo, d));
  const useEn = (lang || getResolvedUiLang()) === "en";
  if (useEn) {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    return `${days[dt.getUTCDay()]}, ${months[mo]} ${d}`;
  }
  const daysEs = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const monthsEs = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  return `${daysEs[dt.getUTCDay()]} ${d} ${monthsEs[mo]}`;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, Math.max(0, Number(ms) || 0)));
}

function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatIsoToShortES(isoDate) {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const days = getResolvedUiLang() === "en"
    ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    : ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
  const dayName = days[dt.getUTCDay()];
  return `${dayName} ${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
}

function formatShortWeekdayDay(isoDate, uiLang = "es") {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "";
  const [y, m, d] = isoDate.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const namesEs = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const namesEn = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const lbl = (uiLang === "en" ? namesEn : namesEs)[dow] || "";
  return `${lbl} ${String(d).padStart(2, "0")}`;
}

function formatNaturalShortDate(isoDate, uiLang = "es") {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate || "";
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || m < 1 || m > 12 || d < 1 || d > 31) return isoDate;
  const monthsEs = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  const monthsEn = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const isEn = uiLang === "en";
  const mLbl = (isEn ? monthsEn : monthsEs)[m - 1] || String(m);
  return isEn ? `${mLbl} ${d}` : `${d} ${mLbl}`;
}

function getTimeHHMMSS() {
  return new Date().toTimeString().split(" ")[0];
}

function getIsoTimestampWithMs() {
  const now = new Date();
  const p2 = (n) => String(n).padStart(2, "0");
  const datePart = `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`;
  const timePart = `${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}.${String(now.getMilliseconds()).padStart(3, "0")}`;
  return `${datePart} ${timePart}`;
}

function formatDurationMs(ms) {
  const num = Number(ms);
  if (!Number.isFinite(num) || num < 0) return "0 ms";
  if (num < 1000) return `${Math.round(num)} ms`;
  return `${(num / 1000).toFixed(2)} s`;
}

function isLightColor(hex) {
  const clean = String(hex || "#0d1117").replace("#", "");
  const r = parseInt(clean.substring(0, 2), 16) || 0;
  const g = parseInt(clean.substring(2, 4), 16) || 0;
  const b = parseInt(clean.substring(4, 6), 16) || 0;
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.6;
}

// Cálculo exacto de luminancia relativa y ratio de contraste WCAG 2.1 (1.0 a 21.0)
function getRelativeLuminanceHex(hex) {
  const clean = safeHex(hex, "#0d1117").replace("#", "");
  const toLin = (ch) => {
    const s = (parseInt(ch, 16) || 0) / 255;
    return s <= 0.04045 ? (s / 12.92) : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLin(clean.substring(0, 2));
  const g = toLin(clean.substring(2, 4));
  const b = toLin(clean.substring(4, 6));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function getContrastRatioHex(hexA, hexB) {
  const l1 = getRelativeLuminanceHex(hexA);
  const l2 = getRelativeLuminanceHex(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

// Sanitiza colores HEX para evitar inyecciones CSS desde storage.local
function safeHex(val, fallback) {
  const clean = String(val || "").trim();
  return /^#[0-9A-Fa-f]{6}$/.test(clean) ? clean : fallback;
}

function resolveThemePalette(themeConfig) {
  const mode = themeConfig?.mode || "dark";
  if (mode === "custom") {
    const cDark = safeHex(themeConfig.custom?.bgDark, "#0d1117");
    const cPanel = safeHex(themeConfig.custom?.bgPanel, "#161b22");
    const cAccent = safeHex(themeConfig.custom?.accent, "#58a6ff");
    const lightBg = isLightColor(cDark);
    const lightPanel = isLightColor(cPanel);
    const cCard = lightPanel ? "#e1e4e8" : "#262c36";

    const textMain = lightPanel ? "#1f2328" : "#e6edf3";
    const textMuted = lightPanel ? "#57606a" : "#9ca3af";
    const rawAccentPanelRatio = getContrastRatioHex(cAccent, cPanel);
    const rawAccentDarkRatio = getContrastRatioHex(cAccent, cDark);
    const rawAccentCardRatio = getContrastRatioHex(cAccent, cCard);
    // Blindaje anti blanco-sobre-blanco / negro-sobre-negro: garantiza lectura de enlaces y botones siempre
    let safeAccent = cAccent;
    if (Math.min(rawAccentPanelRatio, rawAccentDarkRatio, rawAccentCardRatio) < 4.5) {
      const candidate = lightPanel ? "#0550ae" : "#58a6ff";
      safeAccent = Math.min(
        getContrastRatioHex(candidate, cPanel),
        getContrastRatioHex(candidate, cDark),
        getContrastRatioHex(candidate, cCard)
      ) >= 4.5
        ? candidate
        : textMain;
    }
    const safeBtnBg = getContrastRatioHex(cAccent, cPanel) < 1.35 ? safeAccent : cAccent;
    const safeBtnText = getContrastRatioHex("#0d1117", safeBtnBg) >= getContrastRatioHex("#ffffff", safeBtnBg)
      ? "#0d1117"
      : "#ffffff";

    return {
      bgDark: cDark,
      bgPanel: cPanel,
      bgCard: cCard,
      textMain,
      textMuted,
      accent: safeAccent,
      rawAccent: cAccent,
      hover: safeBtnBg,
      btnBg: safeBtnBg,
      btnText: safeBtnText,
      border: lightPanel ? "#c8d1d9" : "#3b434d",
      danger: lightPanel ? "#b91c1c" : "#f85149",
      dangerSolidBg: lightPanel ? "#b91c1c" : "#da3633",
      dangerBg: lightPanel ? "rgba(185, 28, 28, 0.10)" : "rgba(248, 81, 73, 0.15)",
      success: lightPanel ? "#116329" : "#2ea043",
      successBg: lightPanel ? "rgba(17, 99, 41, 0.10)" : "rgba(46, 160, 67, 0.15)",
      warning: lightPanel ? "#7d5200" : "#d29922",
      warningBg: lightPanel ? "rgba(154, 103, 0, 0.12)" : "rgba(210, 153, 34, 0.15)",
      successText: lightPanel ? "#116329" : "#3fb950",
      warningText: lightPanel ? "#7d5200" : "#e3b341",
      warningSolidFg: lightPanel ? "#ffffff" : "#0d1117",
      dangerText: lightPanel ? "#b91c1c" : "#ff857e",
      vaultOwnAccent: lightPanel ? "#075985" : "#00d4ff",
      scheme: lightBg ? "light" : "dark"
    };
  }
  if (mode === "auto") {
    try {
      if (typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-color-scheme: light)").matches) {
        return DEFAULT_THEMES.light;
      }
    } catch {}
    return DEFAULT_THEMES.dark;
  }
  return DEFAULT_THEMES[mode] || DEFAULT_THEMES.dark;
}

// ============================================================================
// MOTOR DE ICONOS DINÁMICOS POR TEMPORADA (SEASONAL ICON ENGINE)
// ============================================================================
// Cálculo automático del Domingo de Resurrección (algoritmo gregoriano anónimo) para Semana Santa móvil
function getEasterSundayUTC(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3 = Marzo, 4 = Abril
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}


// ============================================================================
// MOTOR DE FESTIVOS INTERNACIONALES Y DETECCIÓN AUTOMÁTICA DE PAÍS (100% LOCAL)
// ============================================================================
const HOLIDAY_COUNTRY_LABELS = {
  GLOBAL: { es: "Global", en: "Global", flag: "🌍" },
  ES: { es: "España", en: "Spain", flag: "🇪🇸" },
  FR: { es: "Francia", en: "France", flag: "🇫🇷" },
  IT: { es: "Italia", en: "Italy", flag: "🇮🇹" },
  PT: { es: "Portugal", en: "Portugal", flag: "🇵🇹" },
  DE: { es: "Alemania", en: "Germany", flag: "🇩🇪" },
  GB: { es: "Reino Unido", en: "United Kingdom", flag: "🇬🇧" },
  US: { es: "Estados Unidos", en: "United States", flag: "🇺🇸" },
  MX: { es: "México", en: "Mexico", flag: "🇲🇽" },
  AR: { es: "Argentina", en: "Argentina", flag: "🇦🇷" },
  CO: { es: "Colombia", en: "Colombia", flag: "🇨🇴" },
  BR: { es: "Brasil", en: "Brazil", flag: "🇧🇷" },
  CL: { es: "Chile", en: "Chile", flag: "🇨🇱" },
  VE: { es: "Venezuela", en: "Venezuela", flag: "🇻🇪" }
};

const COUNTRY_NAME_ALIASES = [
  ["ES", ["espana", "spain", "espagne", "spanien", "spagna", "espanha"]],
  ["FR", ["francia", "france", "frankreich"]],
  ["IT", ["italia", "italy", "italie", "italien"]],
  ["PT", ["portugal"]],
  ["DE", ["alemania", "germany", "deutschland", "allemagne", "germania"]],
  ["GB", ["reino unido", "united kingdom", "uk", "england", "inglaterra", "scotland", "escocia", "wales", "gales"]],
  ["US", ["estados unidos", "united states", "usa", "ee uu", "eeuu", "u s a"]],
  ["MX", ["mexico", "mejico", "mexique"]],
  ["AR", ["argentina", "argentine"]],
  ["CO", ["colombia", "colombie"]],
  ["BR", ["brasil", "brazil", "bresil"]],
  ["CL", ["chile", "chili"]],
  ["VE", ["venezuela"]]
];

function normalizeHolidayRegionPref(val) {
  const v = String(val || "auto").trim();
  if (v === "auto" || v === "off" || v === "GLOBAL") return v;
  const up = v.toUpperCase();
  return Object.hasOwn(HOLIDAY_COUNTRY_LABELS, up) ? up : "auto";
}

function getHolidayRegionDisplayName(code, lang = null) {
  const l = lang || (typeof getResolvedUiLang === "function" ? getResolvedUiLang() : "es");
  const up = String(code || "GLOBAL").toUpperCase();
  const meta = HOLIDAY_COUNTRY_LABELS[up] || HOLIDAY_COUNTRY_LABELS.GLOBAL;
  return `${meta.flag} ${l === "en" ? meta.en : meta.es}`;
}

function inferCountryCodeFromText(text) {
  const raw = String(text || "").trim();
  if (!raw) return "";
  // Normalizar quitando acentos y signos
  const parts = raw.split(",").map(p => normalizeTextAscii(p).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  // Priorizar el último segmento de "Ciudad, Región, País"
  for (let i = parts.length - 1; i >= 0; i--) {
    const seg = parts[i];
    for (const [cc, aliases] of COUNTRY_NAME_ALIASES) {
      if (aliases.includes(seg)) return cc;
    }
  }
  const full = normalizeTextAscii(raw).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  for (const [cc, aliases] of COUNTRY_NAME_ALIASES) {
    for (const a of aliases) {
      if (a.length >= 4 && (` ${full} `).includes(` ${a} `)) return cc;
    }
  }
  return "";
}

// Genera la misma clave destKey que content.js (${destType||"any"}::${destId} o ss::${ssShort}) para zoneCountryCache
function buildDestKeyFromBookingUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    const destId = (u.searchParams.get("dest_id") || "").trim();
    const destType = (u.searchParams.get("dest_type") || "").trim().toLowerCase();
    const ssRaw = (u.searchParams.get("ss") || "").trim();
    const ssShort = ssRaw.split(",")[0].trim();
    if (destId) return `${destType || "any"}::${destId}`;
    if (ssShort) return `ss::${normalizeTextAscii(ssShort)}`;
  } catch {}
  return "";
}

// Tope LRU (máx. 120 entradas) sobre zoneCountryCache para no inflar storage.local
function upsertZoneCountryCacheLru(cacheObj, key, countryCode, maxEntries = 120) {
  const cleanKey = String(key || "").trim();
  const cleanCc = String(countryCode || "").trim().toUpperCase();
  if (!cleanKey || !/^[A-Z]{2}$/.test(cleanCc)) return { changed: false, cache: cacheObj };
  const next = Object.assign(Object.create(null), cacheObj && typeof cacheObj === "object" ? cacheObj : {});
  const keys = Object.keys(next);
  const alreadyLatest = next[cleanKey] === cleanCc && keys[keys.length - 1] === cleanKey;
  if (alreadyLatest && keys.length <= maxEntries) {
    return { changed: false, cache: next };
  }
  delete next[cleanKey];
  next[cleanKey] = cleanCc;
  const allKeys = Object.keys(next);
  if (allKeys.length > maxEntries) {
    const excess = allKeys.length - maxEntries;
    for (let i = 0; i < excess; i++) {
      delete next[allKeys[i]];
    }
  }
  return { changed: true, cache: next };
}

function inferCountryCodeFromBookingUrl(urlStr) {
  try {
    const u = new URL(urlStr);
    // 1. Si es ficha /hotel/<cc>/...
    const mHotel = u.pathname.match(/\/hotel\/([a-z]{2})\//i);
    if (mHotel) return mHotel[1].toUpperCase();
    // 2. Si tiene parámetro ss= (destino de búsqueda)
    const ss = (u.searchParams.get("ss") || "").trim();
    const fromSs = inferCountryCodeFromText(ss);
    if (fromSs) return fromSs;
    // 3. Si es página /city/<cc>/... o /country/<cc>...
    const mCity = u.pathname.match(/\/(?:city|country|region)\/([a-z]{2})\b/i);
    if (mCity) return mCity[1].toUpperCase();
  } catch {}
  return "";
}

function formatUtcDateToISO(dt) {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysUtcISO(baseUtcDate, offsetDays) {
  const dt = new Date(baseUtcDate.getTime() + offsetDays * 86400000);
  return formatUtcDateToISO(dt);
}

// weekday: 0=Dom, 1=Lun, ..., 4=Jue, 5=Vie, 6=Sáb; nth > 0 (1..5) o nth === -1 (último del mes)
function getNthWeekdayOfMonthISO(year, month1To12, weekday, nth) {
  if (nth === -1) {
    const last = new Date(Date.UTC(year, month1To12, 0));
    const diff = (last.getUTCDay() - weekday + 7) % 7;
    last.setUTCDate(last.getUTCDate() - diff);
    return formatUtcDateToISO(last);
  }
  const first = new Date(Date.UTC(year, month1To12 - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  first.setUTCDate(1 + offset + (nth - 1) * 7);
  return formatUtcDateToISO(first);
}

const holidayYearMapCache = new Map();

function buildHolidayMapForYear(year, countryCode = "GLOBAL") {
  const cc = Object.hasOwn(HOLIDAY_COUNTRY_LABELS, String(countryCode || "").toUpperCase())
    ? String(countryCode).toUpperCase()
    : "GLOBAL";
  const cacheKey = `${year}:${cc}`;
  if (holidayYearMapCache.has(cacheKey)) return holidayYearMapCache.get(cacheKey);

  const map = new Map();
  const put = (iso, emoji, esName, enName, scope = "global") => {
    if (!iso) return;
    // Si ya existe un festivo nacional más específico, priorizar el nacional; si entra uno nacional sobre global, reemplazar
    const prev = map.get(iso);
    if (prev && prev.scope === "country" && scope === "global") return;
    map.set(iso, { iso, emoji, es: esName, en: enName, scope, countryCode: scope === "country" ? cc : "GLOBAL" });
  };
  const fix = (mm, dd, emoji, esName, enName, scope = "global") => {
    put(`${year}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`, emoji, esName, enName, scope);
  };

  const easter = getEasterSundayUTC(year);

  // Capa 1: Festivos globales base (alta demanda turística universal)
  fix(1, 1, "🎆", "Año Nuevo", "New Year's Day", "global");
  fix(2, 14, "💝", "San Valentín", "Valentine's Day", "global");
  put(addDaysUtcISO(easter, -2), "🕊️", "Viernes Santo", "Good Friday", "global");
  put(addDaysUtcISO(easter, 0), "🐣", "Domingo de Pascua", "Easter Sunday", "global");
  if (cc !== "US" && cc !== "GB") {
    fix(5, 1, "🛠️", "Día del Trabajo", "Labour Day", "global");
  }
  fix(10, 31, "🎃", "Halloween", "Halloween", "global");
  fix(12, 24, "🎄", "Nochebuena", "Christmas Eve", "global");
  fix(12, 25, "🎁", "Navidad", "Christmas Day", "global");
  fix(12, 31, "🥂", "Nochevieja", "New Year's Eve", "global");

  // Capa 2: Festivos nacionales según país detectado o seleccionado
  if (cc === "ES") {
    fix(1, 6, "👑", "Día de Reyes", "Epiphany", "country");
    put(addDaysUtcISO(easter, -3), "🕊️", "Jueves Santo", "Maundy Thursday", "country");
    fix(8, 15, "☀️", "Asunción de la Virgen", "Assumption Day", "country");
    fix(10, 12, "🇪🇸", "Fiesta Nacional", "National Day of Spain", "country");
    fix(11, 1, "🕯️", "Todos los Santos", "All Saints' Day", "country");
    fix(12, 6, "📜", "Día de la Constitución", "Constitution Day", "country");
    fix(12, 8, "⭐", "Inmaculada Concepción", "Immaculate Conception", "country");
  } else if (cc === "FR") {
    put(addDaysUtcISO(easter, 1), "🐣", "Lunes de Pascua", "Easter Monday", "country");
    put(addDaysUtcISO(easter, 39), "🕊️", "Ascensión", "Ascension Day", "country");
    put(addDaysUtcISO(easter, 50), "🕊️", "Lunes de Pentecostés", "Whit Monday", "country");
    fix(5, 8, "🕊️", "Día de la Victoria", "Victory in Europe Day", "country");
    fix(7, 14, "🎆", "Día de la Bastilla", "Bastille Day", "country");
    fix(8, 15, "☀️", "Asunción", "Assumption Day", "country");
    fix(11, 1, "🕯️", "Todos los Santos", "All Saints' Day", "country");
    fix(11, 11, "🌺", "Armisticio", "Armistice Day", "country");
  } else if (cc === "IT") {
    fix(1, 6, "👑", "Epifanía", "Epiphany", "country");
    put(addDaysUtcISO(easter, 1), "🐣", "Lunes de Pascua", "Easter Monday", "country");
    fix(4, 25, "🇮🇹", "Día de la Liberación", "Liberation Day", "country");
    fix(6, 2, "🇮🇹", "Fiesta de la República", "Republic Day", "country");
    fix(8, 15, "☀️", "Ferragosto", "Ferragosto", "country");
    fix(11, 1, "🕯️", "Todos los Santos", "All Saints' Day", "country");
    fix(12, 8, "⭐", "Inmaculada", "Immaculate Conception", "country");
    fix(12, 26, "🎁", "San Esteban", "St. Stephen's Day", "country");
  } else if (cc === "PT") {
    put(addDaysUtcISO(easter, -47), "🎭", "Carnaval", "Carnival", "country");
    fix(4, 25, "🌺", "Día de la Libertad", "Freedom Day", "country");
    fix(6, 10, "🇵🇹", "Día de Portugal", "Portugal Day", "country");
    put(addDaysUtcISO(easter, 60), "🕊️", "Corpus Christi", "Corpus Christi", "country");
    fix(8, 15, "☀️", "Asunción", "Assumption Day", "country");
    fix(10, 5, "🇵🇹", "Implantación República", "Republic Day", "country");
    fix(11, 1, "🕯️", "Todos los Santos", "All Saints' Day", "country");
    fix(12, 1, "🇵🇹", "Restauración Independencia", "Restoration of Independence", "country");
    fix(12, 8, "⭐", "Inmaculada", "Immaculate Conception", "country");
  } else if (cc === "DE") {
    put(addDaysUtcISO(easter, 1), "🐣", "Lunes de Pascua", "Easter Monday", "country");
    put(addDaysUtcISO(easter, 39), "🕊️", "Ascensión", "Ascension Day", "country");
    put(addDaysUtcISO(easter, 50), "🕊️", "Lunes de Pentecostés", "Whit Monday", "country");
    fix(10, 3, "🇩🇪", "Día de la Unidad Alemana", "German Unity Day", "country");
    fix(12, 26, "🎁", "San Esteban", "Boxing Day", "country");
  } else if (cc === "GB") {
    put(addDaysUtcISO(easter, 1), "🐣", "Lunes de Pascua", "Easter Monday", "country");
    put(getNthWeekdayOfMonthISO(year, 5, 1, 1), "🌸", "Early May Bank Holiday", "Early May Bank Holiday", "country");
    put(getNthWeekdayOfMonthISO(year, 5, 1, -1), "🌿", "Spring Bank Holiday", "Spring Bank Holiday", "country");
    put(getNthWeekdayOfMonthISO(year, 8, 1, -1), "☀️", "Summer Bank Holiday", "Summer Bank Holiday", "country");
    fix(12, 26, "🎁", "Boxing Day", "Boxing Day", "country");
  } else if (cc === "US") {
    put(getNthWeekdayOfMonthISO(year, 1, 1, 3), "🕊️", "Día de Martin Luther King", "MLK Jr. Day", "country");
    put(getNthWeekdayOfMonthISO(year, 2, 1, 3), "🇺🇸", "Día de los Presidentes", "Presidents' Day", "country");
    put(getNthWeekdayOfMonthISO(year, 5, 1, -1), "🇺🇸", "Memorial Day", "Memorial Day", "country");
    fix(6, 19, "⭐", "Juneteenth", "Juneteenth", "country");
    fix(7, 4, "🎆", "Día de la Independencia", "Independence Day", "country");
    put(getNthWeekdayOfMonthISO(year, 9, 1, 1), "🛠️", "Labor Day", "Labor Day", "country");
    const thx = getNthWeekdayOfMonthISO(year, 11, 4, 4);
    put(thx, "🦃", "Acción de Gracias", "Thanksgiving Day", "country");
    const thxDt = new Date(`${thx}T00:00:00Z`);
    put(addDaysUtcISO(thxDt, 1), "🛍️", "Black Friday", "Black Friday", "country");
  } else if (cc === "MX") {
    put(getNthWeekdayOfMonthISO(year, 2, 1, 1), "📜", "Día de la Constitución", "Constitution Day", "country");
    put(getNthWeekdayOfMonthISO(year, 3, 1, 3), "🇲🇽", "Natalicio Benito Juárez", "Benito Juárez Day", "country");
    put(addDaysUtcISO(easter, -3), "🕊️", "Jueves Santo", "Maundy Thursday", "country");
    fix(9, 16, "🇲🇽", "Día de la Independencia", "Independence Day", "country");
    fix(11, 2, "💀", "Día de Muertos", "Day of the Dead", "country");
    put(getNthWeekdayOfMonthISO(year, 11, 1, 3), "🇲🇽", "Revolución Mexicana", "Revolution Day", "country");
    fix(12, 12, "🌹", "Virgen de Guadalupe", "Our Lady of Guadalupe", "country");
  } else if (cc === "AR") {
    put(addDaysUtcISO(easter, -48), "🎭", "Lunes de Carnaval", "Carnival Monday", "country");
    put(addDaysUtcISO(easter, -47), "🎭", "Martes de Carnaval", "Carnival Tuesday", "country");
    fix(3, 24, "🕊️", "Día de la Memoria", "Day of Remembrance", "country");
    fix(4, 2, "🇦🇷", "Día de Malvinas", "Malvinas Day", "country");
    fix(5, 25, "🇦🇷", "Revolución de Mayo", "May Revolution", "country");
    fix(6, 20, "🇦🇷", "Día de la Bandera", "Flag Day", "country");
    fix(7, 9, "🇦🇷", "Día de la Independencia", "Independence Day", "country");
    fix(12, 8, "⭐", "Inmaculada Concepción", "Immaculate Conception", "country");
  } else if (cc === "CO") {
    fix(1, 6, "👑", "Día de Reyes", "Epiphany", "country");
    put(addDaysUtcISO(easter, -3), "🕊️", "Jueves Santo", "Maundy Thursday", "country");
    fix(7, 20, "🇨🇴", "Día de la Independencia", "Independence Day", "country");
    fix(8, 7, "🇨🇴", "Batalla de Boyacá", "Battle of Boyacá", "country");
    fix(12, 8, "⭐", "Inmaculada Concepción", "Immaculate Conception", "country");
  } else if (cc === "BR") {
    put(addDaysUtcISO(easter, -48), "🎭", "Carnaval", "Carnival", "country");
    put(addDaysUtcISO(easter, -47), "🎭", "Martes de Carnaval", "Carnival Tuesday", "country");
    fix(4, 21, "🇧🇷", "Tiradentes", "Tiradentes Day", "country");
    put(addDaysUtcISO(easter, 60), "🕊️", "Corpus Christi", "Corpus Christi", "country");
    fix(9, 7, "🇧🇷", "Día de la Independencia", "Independence Day", "country");
    fix(10, 12, "⭐", "Nossa Senhora Aparecida", "Our Lady of Aparecida", "country");
    fix(11, 2, "🕯️", "Día de los Difuntos", "All Souls' Day", "country");
    fix(11, 15, "🇧🇷", "Proclamación República", "Republic Day", "country");
    fix(11, 20, "⭐", "Conciencia Negra", "Black Awareness Day", "country");
  } else if (cc === "CL") {
    fix(5, 21, "⚓", "Glorias Navales", "Navy Day", "country");
    fix(9, 18, "🇨🇱", "Fiestas Patrias", "Independence Day", "country");
    fix(9, 19, "🇨🇱", "Glorias del Ejército", "Army Day", "country");
    fix(11, 1, "🕯️", "Todos los Santos", "All Saints' Day", "country");
    fix(12, 8, "⭐", "Inmaculada Concepción", "Immaculate Conception", "country");
  } else if (cc === "VE") {
    put(addDaysUtcISO(easter, -48), "🎭", "Lunes de Carnaval", "Carnival Monday", "country");
    put(addDaysUtcISO(easter, -47), "🎭", "Martes de Carnaval", "Carnival Tuesday", "country");
    put(addDaysUtcISO(easter, -3), "🕊️", "Jueves Santo", "Maundy Thursday", "country");
    fix(4, 19, "🇻🇪", "Declaración Independencia", "Independence Declaration", "country");
    fix(6, 24, "🇻🇪", "Batalla de Carabobo", "Battle of Carabobo", "country");
    fix(7, 5, "🇻🇪", "Día de la Independencia", "Independence Day", "country");
    fix(7, 24, "⭐", "Natalicio del Libertador", "Simón Bolívar's Birthday", "country");
    fix(10, 12, "🌎", "Resistencia Indígena", "Indigenous Resistance Day", "country");
  }

  holidayYearMapCache.set(cacheKey, map);
  return map;
}

function getHolidayForISO(isoDate, countryCode = "GLOBAL", lang = null) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ""));
  if (!m) return null;
  const year = Number(m[1]);
  const map = buildHolidayMapForYear(year, countryCode);
  const raw = map.get(isoDate);
  if (!raw) return null;
  const l = lang || (typeof getResolvedUiLang === "function" ? getResolvedUiLang() : "es");
  return {
    iso: raw.iso,
    emoji: raw.emoji,
    name: l === "en" ? raw.en : raw.es,
    scope: raw.scope,
    countryCode: raw.countryCode
  };
}

function getHolidaysInStayRange(checkinISO, checkoutISO, countryCode = "GLOBAL", lang = null) {
  const mIn = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(checkinISO || ""));
  if (!mIn) return [];
  const startDt = new Date(Date.UTC(Number(mIn[1]), Number(mIn[2]) - 1, Number(mIn[3])));
  let nights = 1;
  const mOut = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(checkoutISO || ""));
  if (mOut) {
    const endDt = new Date(Date.UTC(Number(mOut[1]), Number(mOut[2]) - 1, Number(mOut[3])));
    const diff = Math.round((endDt.getTime() - startDt.getTime()) / 86400000);
    if (diff >= 1 && diff <= 14) nights = diff;
  }
  const found = [];
  const seen = new Set();
  for (let i = 0; i < nights; i++) {
    const iso = addDaysUtcISO(startDt, i);
    const hol = getHolidayForISO(iso, countryCode, lang);
    if (hol && !seen.has(hol.iso)) {
      seen.add(hol.iso);
      found.push(hol);
    }
  }
  return found;
}

function isWithinHolyWeek(nowDate = new Date()) {
  const year = nowDate.getFullYear();
  const todayUtcMs = Date.UTC(year, nowDate.getMonth(), nowDate.getDate());
  const easterMs = getEasterSundayUTC(year).getTime();
  const diffDays = Math.round((todayUtcMs - easterMs) / 86400000);
  // Domingo de Ramos (-7) hasta Domingo de Resurrección (0)
  return diffDays >= -7 && diffDays <= 0;
}

// Diccionario declarativo extensible de animaciones por temporada para la barra de carga
// Para añadir o editar una temporada basta con modificar una entrada aquí.
const SEASONAL_LOADER_THEMES = Object.freeze({
  christmas: Object.freeze({
    id: "christmas",
    mover: "🦌",
    flipX: true,
    target: "🏠",
    trailAccent: "#ef4444",
    trackGradient: "linear-gradient(90deg, #b91c1c, #ef4444, #f8fafc, #ef4444)",
    labelEs: "🎄 Navidad (Reno → Chimenea)",
    labelEn: "🎄 Christmas (Reindeer → Chimney)"
  }),
  newyear: Object.freeze({
    id: "newyear",
    mover: "🚀",
    flipX: false,
    target: "🎆",
    trailAccent: "#facc15",
    trackGradient: "linear-gradient(90deg, #1e3a8a, #3b82f6, #facc15, #3b82f6)",
    labelEs: "🎆 Año Nuevo (Cohete → Fuegos)",
    labelEn: "🎆 New Year (Rocket → Fireworks)"
  }),
  epiphany: Object.freeze({
    id: "epiphany",
    companion: "👑",
    mover: "🐫",
    flipX: true,
    target: "⭐",
    trailAccent: "#facc15",
    trackGradient: "linear-gradient(90deg, #312e81, #6366f1, #facc15, #6366f1)",
    labelEs: "👑 Reyes Magos (Camello → Estrella)",
    labelEn: "👑 Three Kings (Camel → Star)"
  }),
  valentine: Object.freeze({
    id: "valentine",
    mover: "🕊️",
    flipX: true,
    target: "❤️",
    trailAccent: "#f43f5e",
    trackGradient: "linear-gradient(90deg, #9f1239, #f43f5e, #fda4af, #f43f5e)",
    labelEs: "💘 San Valentín (Paloma → Corazón)",
    labelEn: "💘 Valentine's (Dove → Heart)"
  }),
  carnival: Object.freeze({
    id: "carnival",
    mover: "🎭",
    flipX: false,
    target: "🎉",
    trailAccent: "#d2a8ff",
    trackGradient: "linear-gradient(90deg, #7c3aed, #ec4899, #38bdf8, #7c3aed)",
    labelEs: "🎭 Carnaval (Desfile → Fiesta)",
    labelEn: "🎭 Carnival (Parade → Party)"
  }),
  easter: Object.freeze({
    id: "easter",
    mover: "🚶",
    flipX: true,
    target: "✝️",
    trailAccent: "#a855f7",
    trackGradient: "linear-gradient(90deg, #581c87, #9333ea, #facc15, #9333ea)",
    labelEs: "✝️ Semana Santa (Camino → Cruz)",
    labelEn: "✝️ Holy Week (Path → Cross)"
  }),
  spring: Object.freeze({
    id: "spring",
    mover: "🐝",
    flipX: true,
    target: "🌸",
    trailAccent: "#4ade80",
    trackGradient: "linear-gradient(90deg, #15803d, #4ade80, #f472b6, #4ade80)",
    labelEs: "🌸 Primavera (Abeja → Flor)",
    labelEn: "🌸 Spring (Bee → Blossom)"
  }),
  summer: Object.freeze({
    id: "summer",
    mover: "⛵",
    flipX: false,
    target: "🏝️",
    trailAccent: "#38bdf8",
    trackGradient: "linear-gradient(90deg, #0284c7, #38bdf8, #facc15, #38bdf8)",
    labelEs: "☀️ Verano (Velero → Isla)",
    labelEn: "☀️ Summer (Sailboat → Island)"
  }),
  autumn: Object.freeze({
    id: "autumn",
    mover: "🦔",
    flipX: true,
    target: "🍁",
    trailAccent: "#f59e0b",
    trackGradient: "linear-gradient(90deg, #9a3412, #ea580c, #f59e0b, #ea580c)",
    labelEs: "🍂 Otoño (Erizo → Hojas)",
    labelEn: "🍂 Autumn (Hedgehog → Maple)"
  }),
  halloween: Object.freeze({
    id: "halloween",
    mover: "🎃",
    flipX: false,
    target: "🏚️",
    trailAccent: "#f97316",
    trackGradient: "linear-gradient(90deg, #7c2d12, #f97316, #a855f7, #f97316)",
    labelEs: "🎃 Halloween (Calabaza → Mansión)",
    labelEn: "🎃 Halloween (Pumpkin → Manor)"
  }),
  travel: Object.freeze({
    id: "travel",
    mover: "✈️",
    flipX: false,
    target: "🏨",
    trailAccent: "#38bdf8",
    trackGradient: "linear-gradient(90deg, #003580, #006ce4, #38bdf8, #006ce4)",
    labelEs: "✈️ Modo Viajero (Avión → Hotel)",
    labelEn: "✈️ Travel Mode (Plane → Hotel)"
  })
});

// Evalúa si los colores crudos configurados por el usuario en modo Custom cumplen WCAG 2.1 AA (alineado con resolveThemePalette)
function evaluateThemeContrastWCAG(themeConfig) {
  const mode = themeConfig?.mode || "dark";
  if (mode !== "custom") {
    return { isCustom: false, pass: true, mixedPolarity: false, minTextRatio: 14.0, minAccentRatio: 7.0, worstRatio: 7.0 };
  }
  const cDark = safeHex(themeConfig.custom?.bgDark, "#0d1117");
  const cPanel = safeHex(themeConfig.custom?.bgPanel, "#161b22");
  const cAccent = safeHex(themeConfig.custom?.accent, "#58a6ff");
  const lightBg = isLightColor(cDark);
  const lightPanel = isLightColor(cPanel);
  const mixedPolarity = lightBg !== lightPanel;
  const textMain = lightPanel ? "#1f2328" : "#e6edf3";
  const textDarkRatio = getContrastRatioHex(textMain, cDark);
  const textPanelRatio = getContrastRatioHex(textMain, cPanel);
  const accentPanelRatio = getContrastRatioHex(cAccent, cPanel);
  const accentDarkRatio = getContrastRatioHex(cAccent, cDark);
  const minTextRatio = Math.min(textDarkRatio, textPanelRatio);
  const minAccentRatio = Math.min(accentPanelRatio, accentDarkRatio);
  const pass = !mixedPolarity && minTextRatio >= 4.5 && minAccentRatio >= 4.5;
  return {
    isCustom: true,
    pass,
    mixedPolarity,
    minTextRatio,
    minAccentRatio,
    worstRatio: Math.min(minTextRatio, minAccentRatio),
    cDark,
    cPanel,
    cAccent
  };
}

function resolveActiveSeason(themeConfig = null, referenceDate = null) {
  const setting = String(themeConfig?.seasonMode || "auto").toLowerCase();
  if (setting === "off" || setting === "none") return "none";
  if (Object.hasOwn(SEASONAL_LOADER_THEMES, setting)) {
    return setting;
  }

  const now = referenceDate instanceof Date ? referenceDate : new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();

  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) return "newyear";
  if (month === 1 && day >= 3 && day <= 6) return "epiphany";
  if (month === 12 && day <= 30) return "christmas";
  if (isWithinHolyWeek(now)) return "easter";
  if (month === 2 && day >= 12 && day <= 15) return "valentine";
  if (month === 2) return "carnival";
  if ((month === 3 && day >= 20) || month === 4 || month === 5 || (month === 6 && day <= 20)) return "spring";
  if ((month === 6 && day >= 21) || month === 7 || month === 8 || (month === 9 && day <= 21)) return "summer";
  if ((month === 10 && day >= 15) || (month === 11 && day <= 2)) return "halloween";
  if ((month === 9 && day >= 22) || (month === 10 && day <= 14) || (month === 11 && day >= 3)) return "autumn";

  return "none";
}

function resolveSeasonalLoaderSpec(themeConfig = null) {
  if (themeConfig && themeConfig.loaderAnimation === false) return null;
  const season = resolveActiveSeason(themeConfig);
  if (season === "none" || !Object.hasOwn(SEASONAL_LOADER_THEMES, season)) return null;
  return SEASONAL_LOADER_THEMES[season];
}

async function openOrFocusExtensionPage(pageFile, hash = "") {
  if (typeof browser === "undefined" || !browser?.tabs || !browser?.runtime?.getURL) return null;
  const baseUrl = browser.runtime.getURL(pageFile);
  const cleanHash = hash ? (String(hash).startsWith("#") ? String(hash) : `#${hash}`) : "";
  const fullUrl = `${baseUrl}${cleanHash}`;
  try {
    const existing = await browser.tabs.query({ url: `${baseUrl}*` });
    if (existing && existing.length > 0) {
      const targetTab = existing[0];
      if (cleanHash && targetTab.url !== fullUrl) {
        await browser.tabs.update(targetTab.id, { active: true, url: fullUrl });
      } else {
        await browser.tabs.update(targetTab.id, { active: true });
      }
      if (cleanHash && browser.tabs.sendMessage) {
        browser.tabs.sendMessage(targetTab.id, { action: "focusGuideSection", hash: cleanHash }).catch(() => {});
      }
      if (browser.windows && browser.windows.update && Number.isInteger(targetTab.windowId)) {
        try { await browser.windows.update(targetTab.windowId, { focused: true }); } catch {}
      }
      return targetTab;
    }
  } catch {}
  return browser.tabs.create({ url: fullUrl });
}

function drawThemedRadarIcon(size, themeConfig = null, isEnabled = true) {
  const palette = resolveThemePalette(themeConfig);
  const season = isEnabled ? resolveActiveSeason(themeConfig) : "off";
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  const s = size / 128;

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  roundRect(6 * s, 6 * s, 116 * s, 116 * s, 26 * s);
  ctx.fillStyle = palette.bgDark;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, 7 * s);
  ctx.strokeStyle = season === "christmas" ? "#f85149"
    : season === "newyear" ? "#facc15"
    : season === "epiphany" ? "#facc15"
    : season === "valentine" ? "#f43f5e"
    : season === "easter" ? "#a855f7"
    : season === "spring" ? "#4ade80"
    : season === "autumn" ? "#ea580c"
    : season === "halloween" ? "#f0883e"
    : season === "carnival" ? "#d2a8ff"
    : season === "summer" ? "#e3b341"
    : season === "travel" ? "#38bdf8"
    : palette.accent;
  ctx.stroke();

  roundRect(24 * s, 32 * s, 80 * s, 72 * s, 12 * s);
  ctx.fillStyle = palette.bgPanel;
  ctx.fill();
  ctx.lineWidth = Math.max(1, 4 * s);
  ctx.strokeStyle = palette.border;
  ctx.stroke();

  roundRect(24 * s, 32 * s, 80 * s, 22 * s, 10 * s);
  ctx.fillStyle = season === "christmas" ? "#da3633"
    : season === "newyear" ? "#1d4ed8"
    : season === "epiphany" ? "#4338ca"
    : season === "valentine" ? "#e11d48"
    : season === "easter" ? "#7c3aed"
    : season === "spring" ? "#16a34a"
    : season === "autumn" ? "#c2410c"
    : season === "halloween" ? "#d97706"
    : season === "carnival" ? "#8957e5"
    : season === "travel" ? "#006ce4"
    : palette.btnBg;
  ctx.fill();

  ctx.fillStyle = palette.accent;
  roundRect(40 * s, 16 * s, 10 * s, 22 * s, 4 * s);
  ctx.fill();
  roundRect(78 * s, 16 * s, 10 * s, 22 * s, 4 * s);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(64 * s, 76 * s, 16 * s, Math.PI * 1.1, Math.PI * 1.85, false);
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = Math.max(1.5, 7 * s);
  ctx.lineCap = "round";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(64 * s, 76 * s, 16 * s, Math.PI * 0.1, Math.PI * 0.85, false);
  ctx.strokeStyle = palette.hover;
  ctx.lineWidth = Math.max(1.5, 7 * s);
  ctx.lineCap = "round";
  ctx.stroke();

  if (season === "christmas") {
    ctx.beginPath();
    ctx.moveTo(74 * s, 32 * s);
    ctx.quadraticCurveTo(92 * s, 4 * s, 114 * s, 24 * s);
    ctx.lineTo(106 * s, 34 * s);
    ctx.closePath();
    ctx.fillStyle = "#ef4444";
    ctx.fill();

    roundRect(72 * s, 28 * s, 38 * s, 9 * s, 4 * s);
    ctx.fillStyle = "#ffffff";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(115 * s, 25 * s, 7 * s, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
  } else if (season === "halloween") {
    ctx.beginPath();
    ctx.ellipse(98 * s, 96 * s, 18 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#f97316";
    ctx.fill();
    ctx.lineWidth = Math.max(1, 2.5 * s);
    ctx.strokeStyle = "#7c2d12";
    ctx.stroke();
    roundRect(95 * s, 77 * s, 6 * s, 7 * s, 2 * s);
    ctx.fillStyle = "#22c55e";
    ctx.fill();
  } else if (season === "carnival") {
    const dots = [
      { x: 38, y: 20, c: "#facc15" },
      { x: 64, y: 14, c: "#38bdf8" },
      { x: 92, y: 20, c: "#f472b6" },
      { x: 106, y: 38, c: "#4ade80" }
    ];
    dots.forEach(d => {
      ctx.beginPath();
      ctx.arc(d.x * s, d.y * s, 5 * s, 0, Math.PI * 2);
      ctx.fillStyle = d.c;
      ctx.fill();
    });
  } else if (season === "summer") {
    ctx.beginPath();
    ctx.arc(100 * s, 28 * s, 13 * s, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.lineWidth = Math.max(1, 3 * s);
    ctx.strokeStyle = "#f59e0b";
    ctx.stroke();
  } else if (season === "epiphany") {
    // Estrella dorada de Oriente
    ctx.save();
    ctx.translate(100 * s, 28 * s);
    ctx.beginPath();
    for (let k = 0; k < 5; k++) {
      const ang = (k * 4 * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(ang) * 14 * s;
      const py = Math.sin(ang) * 14 * s;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = "#facc15";
    ctx.fill();
    ctx.restore();
  } else if (season === "easter") {
    // Cruz dorada sobre banda púrpura
    ctx.fillStyle = "#facc15";
    roundRect(96 * s, 15 * s, 7 * s, 26 * s, 2 * s);
    ctx.fill();
    roundRect(89 * s, 22 * s, 21 * s, 6 * s, 2 * s);
    ctx.fill();
  } else if (season === "newyear") {
    // Destello dorado de Año Nuevo
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(100 * s, 26 * s, 8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(84 * s, 18 * s, 4 * s, 0, Math.PI * 2);
    ctx.arc(112 * s, 38 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (season === "valentine") {
    // Corazón rojo
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.arc(94 * s, 24 * s, 7 * s, 0, Math.PI * 2);
    ctx.arc(106 * s, 24 * s, 7 * s, 0, Math.PI * 2);
    ctx.moveTo(87 * s, 26 * s);
    ctx.lineTo(100 * s, 40 * s);
    ctx.lineTo(113 * s, 26 * s);
    ctx.closePath();
    ctx.fill();
  } else if (season === "spring") {
    // Flor de primavera
    ctx.fillStyle = "#f472b6";
    for (let k = 0; k < 5; k++) {
      const a = (k * 2 * Math.PI) / 5;
      ctx.beginPath();
      ctx.arc((100 + Math.cos(a) * 8) * s, (27 + Math.sin(a) * 8) * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(100 * s, 27 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (season === "autumn") {
    // Hoja de otoño
    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.ellipse(100 * s, 27 * s, 12 * s, 8 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#9a3412";
    ctx.lineWidth = Math.max(1, 2.5 * s);
    ctx.beginPath();
    ctx.moveTo(91 * s, 33 * s);
    ctx.lineTo(108 * s, 22 * s);
    ctx.stroke();
  } else if (season === "travel") {
    // Destello avión / brújula celeste
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(113 * s, 20 * s);
    ctx.lineTo(86 * s, 29 * s);
    ctx.lineTo(97 * s, 32 * s);
    ctx.lineTo(100 * s, 42 * s);
    ctx.closePath();
    ctx.fill();
  }

  const imgData = ctx.getImageData(0, 0, size, size);
  if (!isEnabled && imgData && imgData.data) {
    const d = imgData.data;
    for (let idx = 0; idx < d.length; idx += 4) {
      const lum = Math.round(d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114);
      const dimmed = Math.round(lum * 0.72);
      d[idx] = dimmed;
      d[idx + 1] = dimmed;
      d[idx + 2] = dimmed;
    }
  }
  return imgData;
}

// ============================================================================
// SISTEMA CENTRALIZADO DE LOGS IPC (EVITA CONDICIONES DE CARRERA ENTRE CONTEXTOS)
// ============================================================================
let logWriteChain = Promise.resolve();

function appendPerfLogEntry(entry) {
  if (!entry || typeof entry !== "object") return Promise.resolve();
  logWriteChain = logWriteChain.then(async () => {
    try {
      const stored = await browser.storage.local.get("perfLogs");
      const logs = Array.isArray(stored.perfLogs) ? stored.perfLogs : [];
      logs.push(entry);
      if (logs.length > MAX_PERF_LOGS) {
        logs.splice(0, logs.length - MAX_PERF_LOGS);
      }
      const wr = await safeStorageSet({ perfLogs: logs });
      if (!wr.ok && wr.quotaExceeded && logs.length > 30) {
        const trimmed = logs.slice(-30);
        await browser.storage.local.set({ perfLogs: trimmed });
      }
    } catch (err) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[PriceRadar Pro] Error escribiendo perfLogs:", err);
      }
    }
  });
  return logWriteChain;
}

function recordPerfLog(level, source, message, durationMs = null) {
  const entry = {
    ts: getIsoTimestampWithMs(),
    level: String(level || "INFO").toUpperCase(),
    source: String(source || "CORE"),
    message: String(message || ""),
    durationMs: durationMs !== null && Number.isFinite(Number(durationMs)) ? Math.round(Number(durationMs)) : null
  };

  if (globalThis.__IS_BACKGROUND_CONTEXT__ === true) {
    return appendPerfLogEntry(entry);
  }

  try {
    return browser.runtime.sendMessage({ action: "appendPerfLog", entry }).catch(() => appendPerfLogEntry(entry));
  } catch {
    return appendPerfLogEntry(entry);
  }
}

async function getPerfLogs() {
  try {
    const stored = await browser.storage.local.get("perfLogs");
    return Array.isArray(stored.perfLogs) ? stored.perfLogs : [];
  } catch {
    return [];
  }
}

function clearPerfLogsEntry() {
  logWriteChain = logWriteChain.then(async () => {
    try {
      await safeStorageSet({ perfLogs: [] });
    } catch (err) {
      if (typeof console !== "undefined" && console.warn) {
        console.warn("[PriceRadar Pro] Error limpiando perfLogs:", err);
      }
    }
  });
  return logWriteChain;
}

async function clearPerfLogs() {
  if (globalThis.__IS_BACKGROUND_CONTEXT__ === true) {
    return clearPerfLogsEntry();
  }
  try {
    await browser.runtime.sendMessage({ action: "clearPerfLogs" });
  } catch {
    await clearPerfLogsEntry();
  }
}

function formatLogLine(entry) {
  const durTag = entry.durationMs !== null && entry.durationMs !== undefined ? ` (${formatDurationMs(entry.durationMs)})` : "";
  return `[${entry.ts}] [${entry.level}] [${entry.source}] ${entry.message}${durTag}`;
}

function groupConsecutivePerfLogs(entries) {
  const list = Array.isArray(entries) ? entries : [];
  const grouped = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const sig = `${item.level || ""}|${item.source || ""}|${item.message || ""}`;
    const last = grouped.length > 0 ? grouped[grouped.length - 1] : null;
    if (last && last.sig === sig) {
      last.count++;
    } else {
      grouped.push({ sig, entry: item, count: 1 });
    }
  }
  return grouped;
}

function filterPerfLogs(logs, category = "ALL") {
  const list = Array.isArray(logs) ? logs : [];
  const cat = String(category || "ALL").toUpperCase();
  if (cat === "ALL") return list;

  if (cat === "WARN_ERR") {
    const warnErrSources = new Set(["IPC_WARN", "DATE_GUARD", "ZONE_GUARD", "OCCUPANCY_GUARD", "PAGE_ERROR", "QUEUE", "SECURITY", "CRYPTO"]);
    return list.filter(e => e.level === "WARN" || e.level === "ERR" || e.level === "ERROR" || warnErrSources.has(e.source));
  }
  if (cat === "CASCADE") {
    const srcSet = new Set(["CASCADE", "DATE_GUARD", "EQUALIZE", "TAB_WAKE", "TAB_REFRESH", "TAB_DERIVED", "QUEUE", "PAGE_ERROR", "ZONE_GUARD", "OCCUPANCY_GUARD", "HOTKEY"]);
    return list.filter(e => srcSet.has(e.source));
  }
  if (cat === "UI") {
    const srcSet = new Set(["POPUP_OPEN", "MANAGER_OPEN", "UI_CLICK", "IPC_WARN", "SYSTEM", "HOTKEY", "SELFTEST"]);
    return list.filter(e => srcSet.has(e.source));
  }
  if (cat === "VAULT") {
    const srcSet = new Set(["VAULT", "VAULT_EDIT", "CATALOG", "RESTORE", "RESTORE_ONE", "OPEN_GROUP", "JSON_EXPORT", "JSON_DIFF", "JSON_IMPORT", "LZ4_EXTRACT", "SHA256", "CRYPTO", "UNDO", "DEDUP_GROUPS"]);
    return list.filter(e => srcSet.has(e.source));
  }
  return list;
}

function anonymizePerfLogMessage(msg, mapRef) {
  let out = String(msg || "");
  const maskToken = (prefix, raw) => {
    const key = `${prefix}:${raw}`;
    if (!Object.hasOwn(mapRef.dict, key)) {
      mapRef.seq[prefix] = (mapRef.seq[prefix] || 0) + 1;
      mapRef.dict[key] = `[${prefix}_${mapRef.seq[prefix]}]`;
    }
    return mapRef.dict[key];
  };
  out = out.replace(/["«]([^"»]{2,80})["»]/g, (full, inner) => {
    if (/^(nextDay|prevDay|nextBlock|prevBlock|customDate|customDate2N|block-\d|auto|es|en|dark|light|custom|taggingModeEnabled|keywordPickerModeEnabled|cmd_[a-z_]+)$/i.test(inner)) {
      return full;
    }
    if (/\.json(\.lz4)?$/i.test(inner)) return `"[BACKUP_FILE]"`;
    if (/^(Detener actualización|⚡ Despertar|🔄 Refrescar|✨ Completar|🔎\s+\d+p→\d+p|Marcado 1-Clic|Posible propio)$/i.test(inner)) {
      return full;
    }
    return `"${maskToken("ITEM", inner)}"`;
  });
  out = out.replace(/#\d{6,}/g, "#[GROUP_ID]");
  out = out.replace(/dest_id=-?\d+/gi, "dest_id=[DEST_ID]");
  return out;
}

function downloadAnonymizedPerfLogsFile(logs, category = "ALL") {
  const filtered = filterPerfLogs(logs, category);
  const mapRef = { dict: Object.create(null), seq: Object.create(null) };
  const lines = filtered.map(e => {
    const ts = e.ts || "";
    const lvl = e.level || "INFO";
    const src = e.source || "SYSTEM";
    const dur = (typeof e.durationMs === "number" && Number.isFinite(e.durationMs))
      ? ` (${e.durationMs >= 1000 ? `${(e.durationMs / 1000).toFixed(2)} s` : `${Math.round(e.durationMs)} ms`})`
      : "";
    const rawMsg = e.message ?? "";
    return `[${ts}] [${lvl}] [${src}] ${anonymizePerfLogMessage(rawMsg, mapRef)}${dur}`;
  });
  const hdrTitle = t("logAnonHeaderTitle", `# Precios Radar Pro ${APP_DISPLAY_VERSION} — Bitácora Anonimizada (${getTodayISO()})`, { version: APP_DISPLAY_VERSION, date: getTodayISO() });
  const hdrNote = t("logAnonHeaderNote", "# Nombres de zonas, alojamientos y archivos han sido sustituidos por tokens genéricos.");
  const header = `${hdrTitle}\n${hdrNote}\n\n`;
  const emptyBody = t("logEmptyFilter", "Sin registros para este filtro.");
  const blob = new Blob([header + (lines.join("\n") || emptyBody)], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `priceradar-pro-log-anonimizado-${getTodayISO()}.log`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function downloadPerfLogsFile(logs, category = "ALL") {
  const filtered = filterPerfLogs(logs, category);
  const header = [
    t("logRawHeaderTitle", `# Precios Radar Pro ${APP_DISPLAY_VERSION} - Bitácora de Auditoría y Rendimiento`, { version: APP_DISPLAY_VERSION }),
    t("logRawHeaderMeta", `# Exportado: ${new Date().toISOString()} | Filtro: ${category} | Eventos: ${filtered.length}`, { date: new Date().toISOString(), category, count: filtered.length }),
    "--------------------------------------------------------------------------------"
  ].join("\n");
  const body = filtered.map(formatLogLine).join("\n") || t("logEmptyFilter", "Sin registros para este filtro.");
  const blob = new Blob([`${header}\n${body}\n`], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `priceradar-pro-bitacora-${getTodayISO()}.log`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Descompresor nativo mozLz40 blindado contra desbordamiento de enteros (>>> 0) y límite seguro de 50 MB descomprimidos
function decompressMozLz4(uint8Buffer) {
  if (!uint8Buffer || uint8Buffer.length < 12) {
    throw new Error("El archivo seleccionado es demasiado pequeño o está vacío.");
  }
  const magic = new TextDecoder("ascii").decode(uint8Buffer.slice(0, 8));
  if (magic !== "mozLz40\0") {
    throw new Error("El archivo seleccionado no tiene formato mozLz40 válido de Firefox.");
  }

  const outSize = (
    uint8Buffer[8] |
    (uint8Buffer[9] << 8) |
    (uint8Buffer[10] << 16) |
    (uint8Buffer[11] << 24)
  ) >>> 0;

  const MAX_DECOMPRESSED_BYTES = 50 * 1024 * 1024;
  if (outSize === 0 || outSize > MAX_DECOMPRESSED_BYTES) {
    throw new Error("Tamaño de sesión inválido o excede el límite seguro (50 MB descomprimidos).");
  }

  const out = new Uint8Array(outSize);
  let pos = 12;
  let outPos = 0;
  const len = uint8Buffer.length;

  while (pos < len) {
    const token = uint8Buffer[pos++];
    let litLen = token >>> 4;
    if (litLen === 15) {
      let b;
      do {
        if (pos >= len) throw new Error("Archivo mozLz4 truncado al leer longitud literal.");
        b = uint8Buffer[pos++];
        litLen += b;
      } while (b === 255);
    }

    if (pos + litLen > len || outPos + litLen > outSize) {
      throw new Error("Archivo mozLz4 corrupto (bloque literal fuera de límites).");
    }

    for (let i = 0; i < litLen; i++) {
      out[outPos++] = uint8Buffer[pos++];
    }
    if (pos >= len) break;

    if (pos + 2 > len) {
      throw new Error("Archivo mozLz4 truncado al leer desplazamiento (offset).");
    }
    const offset = uint8Buffer[pos++] | (uint8Buffer[pos++] << 8);
    if (offset === 0 || offset > outPos) {
      throw new Error("Archivo mozLz4 corrupto (desplazamiento de diccionario inválido).");
    }

    let matchLen = (token & 0x0f) + 4;
    if ((token & 0x0f) === 15) {
      let b;
      do {
        if (pos >= len) throw new Error("Archivo mozLz4 truncado al leer longitud de coincidencia.");
        b = uint8Buffer[pos++];
        matchLen += b;
      } while (b === 255);
    }

    if (outPos + matchLen > outSize) {
      throw new Error("Archivo mozLz4 corrupto (desbordamiento del búfer de salida).");
    }

    let matchPos = outPos - offset;
    for (let i = 0; i < matchLen; i++) {
      out[outPos++] = out[matchPos++];
    }
  }

  if (outPos !== outSize) {
    throw new Error(`Archivo mozLz4 incompleto (esperados ${outSize} bytes, descomprimidos ${outPos}).`);
  }
  return new TextDecoder("utf-8").decode(out);
}


// ============================================================================
// ACCESIBILIDAD EN 301 549 / WAI-ARIA (NAVEGACIÓN FLECHAS TABLIST + FOCUS TRAP)
// ============================================================================
function attachTablistKeyboardNav(tablistEl) {
  if (!tablistEl) return;
  tablistEl.addEventListener("keydown", (e) => {
    const tabs = Array.from(tablistEl.querySelectorAll('[role="tab"]:not([disabled])'));
    if (tabs.length === 0) return;
    const currentIdx = tabs.indexOf(document.activeElement);
    if (currentIdx === -1) return;

    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (currentIdx + 1) % tabs.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (currentIdx - 1 + tabs.length) % tabs.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = tabs.length - 1;
    }

    if (nextIdx !== -1) {
      e.preventDefault();
      tabs[nextIdx].focus();
      tabs[nextIdx].click();
    }
  });
}

function getFocusableElements(container) {
  if (!container) return [];
  const selector = [
    'button:not([disabled]):not(.hidden)',
    'a[href]',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(", ");
  return Array.from(container.querySelectorAll(selector)).filter(el => {
    return el.offsetParent !== null && !el.closest(".hidden");
  });
}

function createModalFocusTrap(modalOverlayEl) {
  let returnFocusEl = null;

  function onKeyDown(e) {
    if (e.key !== "Tab") return;
    if (!modalOverlayEl || modalOverlayEl.classList.contains("hidden")) return;

    const focusables = getFocusableElements(modalOverlayEl);
    if (focusables.length === 0) {
      e.preventDefault();
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (e.shiftKey) {
      if (active === first || !modalOverlayEl.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (active === last || !modalOverlayEl.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  if (modalOverlayEl) {
    modalOverlayEl.addEventListener("keydown", onKeyDown);
  }

  return {
    activate(initialFocusEl = null) {
      returnFocusEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (initialFocusEl && typeof initialFocusEl.focus === "function") {
        initialFocusEl.focus();
      } else {
        const focusables = getFocusableElements(modalOverlayEl);
        if (focusables.length > 0) focusables[0].focus();
      }
    },
    deactivate() {
      if (returnFocusEl && document.contains(returnFocusEl) && typeof returnFocusEl.focus === "function") {
        try { returnFocusEl.focus(); } catch {}
      }
      returnFocusEl = null;
    }
  };
}

const VALID_ISO_CURRENCIES = new Set(Object.keys(SUPPORTED_CURRENCIES));

async function copyRichOrPlainToClipboard(plainText, htmlText = "") {
  const cleanText = String(plainText ?? "");
  const cleanHtml = String(htmlText || "");
  if (!cleanText) return false;
  if (cleanHtml && navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem !== "undefined") {
    try {
      const clipItem = new ClipboardItem({
        "text/html": new Blob([cleanHtml], { type: "text/html" }),
        "text/plain": new Blob([cleanText], { type: "text/plain" })
      });
      await navigator.clipboard.write([clipItem]);
      return true;
    } catch {}
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    try {
      await navigator.clipboard.writeText(cleanText);
      return true;
    } catch {}
  }
  return false;
}

function formatUserFriendlyError(err, fallbackKey = "errGenericAction", fallbackEs = "No se pudo completar la acción. Inténtalo de nuevo.") {
  const raw = String(err?.message || err || "").toLowerCase();
  if (/quota|storage.*full|exceeded/.test(raw)) {
    return t("errFriendlyQuota", "El espacio de almacenamiento local está lleno. Elimina copias antiguas e inténtalo de nuevo.");
  }
  if (/permission|forbidden|not allowed|denied/.test(raw)) {
    return t("errFriendlyPerm", "Falta un permiso del navegador para completar esta acción. Revísalo en Dev & Info o Auditoría.");
  }
  if (/json|corrupt|invalid|truncated|lz4|decompress|signature|magic|hash/.test(raw)) {
    return t("errFriendlyFile", "El archivo no es válido o está incompleto. Exporta una copia nueva e inténtalo de nuevo.");
  }
  if (/decrypt|passphrase|password|auth|gcm|cipher/.test(raw)) {
    return t("errFriendlyPass", "La contraseña no coincide o el archivo cifrado está dañado.");
  }
  if (/crypto/.test(raw)) {
    return t("errFriendlyCrypto", "El cifrado del navegador no está disponible en esta ventana.");
  }
  return t(fallbackKey, fallbackEs);
}

// ============================================================================
// HISTORIAL DE FECHAS ESCANEADAS EN CALENDARIO POR ZONA (SOL / LUNA / ECLIPSE, TTL 24H)
// ============================================================================
const CALENDAR_SCAN_HISTORY_KEY = "brpCalendarScanHistory";
const CALENDAR_SCAN_TTL_MS = 24 * 60 * 60 * 1000;

function isValidIsoDateStr(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(iso || "").trim());
}

function pruneCalendarScanHistoryMap(rawMap, nowMs = Date.now()) {
  const out = Object.create(null);
  if (!rawMap || typeof rawMap !== "object") return out;
  const zoneEntries = [];
  for (const [rawZKey, rawZoneObj] of Object.entries(rawMap)) {
    const zKey = normalizeZoneRuleKey(rawZKey);
    if (!zKey || zKey === "general" || !rawZoneObj || typeof rawZoneObj !== "object") continue;
    const dateEntries = [];
    for (const [iso, rec] of Object.entries(rawZoneObj)) {
      if (!isValidIsoDateStr(iso) || !rec || typeof rec !== "object") continue;
      const n1At = Number.isFinite(Number(rec.n1At)) && (nowMs - Number(rec.n1At)) <= CALENDAR_SCAN_TTL_MS ? Number(rec.n1At) : 0;
      const n2At = Number.isFinite(Number(rec.n2At)) && (nowMs - Number(rec.n2At)) <= CALENDAR_SCAN_TTL_MS ? Number(rec.n2At) : 0;
      if (n1At > 0 || n2At > 0) {
        const cleanRec = {};
        if (n1At > 0) cleanRec.n1At = n1At;
        if (n2At > 0) cleanRec.n2At = n2At;
        dateEntries.push([iso, cleanRec, Math.max(n1At, n2At)]);
      }
    }
    if (dateEntries.length > 0) {
      dateEntries.sort((a, b) => b[2] - a[2]);
      const zoneObj = Object.create(null);
      let zoneLatestMs = 0;
      for (const [iso, cleanRec, latest] of dateEntries.slice(0, 90)) {
        zoneObj[iso] = cleanRec;
        if (latest > zoneLatestMs) zoneLatestMs = latest;
      }
      zoneEntries.push([zKey, zoneObj, zoneLatestMs]);
    }
  }
  zoneEntries.sort((a, b) => b[2] - a[2]);
  for (const [zKey, zoneObj] of zoneEntries.slice(0, 60)) {
    out[zKey] = zoneObj;
  }
  return out;
}

function recordCalendarScanEntry(rawMap, zoneName, isoDates, nights, nowMs = Date.now()) {
  const next = pruneCalendarScanHistoryMap(rawMap, nowMs);
  const zKey = normalizeZoneRuleKey(zoneName || "");
  if (!zKey || zKey === "general") return next;
  const list = Array.isArray(isoDates) ? isoDates : [isoDates];
  const nStay = Number(nights) >= 2 ? 2 : 1;
  const zoneObj = next[zKey] ? { ...next[zKey] } : Object.create(null);
  let touched = false;
  for (const rawIso of list) {
    const iso = String(rawIso || "").trim();
    if (!isValidIsoDateStr(iso)) continue;
    const prev = zoneObj[iso] && typeof zoneObj[iso] === "object" ? { ...zoneObj[iso] } : {};
    if (nStay === 1) prev.n1At = nowMs;
    else prev.n2At = nowMs;
    zoneObj[iso] = prev;
    touched = true;
  }
  if (touched) {
    next[zKey] = zoneObj;
  }
  return pruneCalendarScanHistoryMap(next, nowMs);
}

function getZoneCalendarScanStatus(rawMap, zoneName, isoDate, nowMs = Date.now()) {
  const zKey = normalizeZoneRuleKey(zoneName || "");
  if (!zKey || zKey === "general" || !rawMap || typeof rawMap !== "object") return "";
  const zoneObj = rawMap[zKey];
  if (!zoneObj || typeof zoneObj !== "object") return "";
  const rec = zoneObj[String(isoDate || "").trim()];
  if (!rec || typeof rec !== "object") return "";
  const has1N = Number.isFinite(Number(rec.n1At)) && Number(rec.n1At) > 0 && (nowMs - Number(rec.n1At)) <= CALENDAR_SCAN_TTL_MS;
  const has2N = Number.isFinite(Number(rec.n2At)) && Number(rec.n2At) > 0 && (nowMs - Number(rec.n2At)) <= CALENDAR_SCAN_TTL_MS;
  if (has1N && has2N) return "both";
  if (has1N) return "1n";
  if (has2N) return "2n";
  return "";
}

// ============================================================================
// HISTORIAL DE NOTIFICACIONES HUD (MÁX. 15 GUARDADAS / 9 VISIBLES, TTL 24H)
// ============================================================================
const NOTIF_HISTORY_KEY = "brpNotifHistory";
const MAX_NOTIF_HISTORY = 15;
const NOTIF_HISTORY_TTL_MS = 24 * 60 * 60 * 1000;

function pruneNotificationHistory(rawList, nowMs = Date.now()) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const ts = Number(item.timestamp);
    if (!Number.isFinite(ts) || ts <= 0 || (nowMs - ts) > NOTIF_HISTORY_TTL_MS) continue;
    out.push({
      id: String(item.id || `ntf_${ts}`),
      timestamp: ts,
      kind: String(item.kind || "info").slice(0, 20),
      title: sanitizeTruncatedText(item.title || "", 120),
      detail: sanitizeTruncatedText(item.detail || "", 220),
      zone: sanitizeTruncatedText(item.zone || "", 60),
      read: Boolean(item.read)
    });
    if (out.length >= MAX_NOTIF_HISTORY) break;
  }
  return out;
}

function appendNotificationHistoryEntry(rawList, entry, nowMs = Date.now()) {
  const list = pruneNotificationHistory(rawList, nowMs);
  if (!entry || typeof entry !== "object") return list;
  const kind = String(entry.kind || "info").slice(0, 20);
  const title = sanitizeTruncatedText(entry.title || "", 120);
  const detail = sanitizeTruncatedText(entry.detail || "", 220);
  const zone = sanitizeTruncatedText(entry.zone || "", 60);
  if (!title && !detail) return list;

  if (list.length > 0) {
    const head = list[0];
    if (head.kind === kind && head.title === title && head.detail === detail && (nowMs - head.timestamp) < 4000) {
      return list;
    }
  }
  const cleanEntry = {
    id: `ntf_${nowMs}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: nowMs,
    kind,
    title,
    detail,
    zone,
    read: false
  };
  return [cleanEntry, ...list].slice(0, MAX_NOTIF_HISTORY);
}

// ============================================================================
// ESTADÍSTICAS DE ACTIVIDAD Y HORAS TRABAJADAS (UMBRAL DE INACTIVIDAD: 5 MIN)
// ============================================================================
const WORK_STATS_KEY = "brpWorkStatsDaily";
const WORK_IDLE_THRESHOLD_MS = 5 * 60 * 1000;
const WORK_STATS_MAX_DAYS = 365;
const WORK_STATS_MAX_ZONES_PER_DAY = 40;
const WORK_STATS_MAX_DATES_PER_ZONE_DAY = 60;
const WORK_STATS_MAX_BYTES = 512 * 1024;
const WORK_STATS_MAX_CASCADE_DURATION_MS = 600000;

function getLocalDateKeyFromMs(tsMs = Date.now()) {
  const d = new Date(Number.isFinite(Number(tsMs)) ? Number(tsMs) : Date.now());
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function normalizeWorkZoneEventMeta(rawZone) {
  const label = sanitizeTruncatedText(rawZone || "", 80);
  if (!label || isPhantomGroupTitle(label)) return { zKey: "", label: "" };
  const zKey = normalizeZoneRuleKey(label);
  if (!zKey || zKey === "general") return { zKey: "", label: "" };
  return { zKey, label };
}

const DAILY_ZONE_PLAN_KEY = "brpDailyZonePlan";

function normalizeDailyZonePlan(rawPlan, todayKey = getLocalDateKeyFromMs()) {
  const cleanKeyList = (arr) => {
    if (!Array.isArray(arr)) return [];
    const seen = new Set();
    const out = [];
    for (const v of arr) {
      const s = String(v || "").trim();
      if (!s || seen.has(s)) continue;
      seen.add(s);
      out.push(s);
      if (out.length >= 200) break;
    }
    return out;
  };
  if (!rawPlan || typeof rawPlan !== "object") {
    return { date: todayKey, selectedKeys: [], prevDate: "", prevSelectedKeys: [] };
  }
  const rawDate = isValidIsoDateStr(rawPlan.date) ? String(rawPlan.date) : "";
  const rawSel = cleanKeyList(rawPlan.selectedKeys);
  const rawPrevDate = isValidIsoDateStr(rawPlan.prevDate) ? String(rawPlan.prevDate) : "";
  const rawPrevSel = cleanKeyList(rawPlan.prevSelectedKeys);

  if (rawDate === todayKey) {
    return {
      date: todayKey,
      selectedKeys: rawSel,
      prevDate: rawPrevDate,
      prevSelectedKeys: rawPrevSel
    };
  }
  // Opción A: al cambiar de día (00:00), todas las zonas arrancan en "Libre" y se recuerda el plan anterior
  if (rawDate && rawDate !== todayKey) {
    return {
      date: todayKey,
      selectedKeys: [],
      prevDate: rawSel.length > 0 ? rawDate : rawPrevDate,
      prevSelectedKeys: rawSel.length > 0 ? rawSel : rawPrevSel
    };
  }
  return {
    date: todayKey,
    selectedKeys: [],
    prevDate: rawPrevDate,
    prevSelectedKeys: rawPrevSel
  };
}

function toggleZoneInDailyPlan(rawPlan, groupKey, todayKey = getLocalDateKeyFromMs()) {
  const plan = normalizeDailyZonePlan(rawPlan, todayKey);
  const gk = String(groupKey || "").trim();
  if (!gk) return plan;
  const set = new Set(plan.selectedKeys);
  if (set.has(gk)) set.delete(gk);
  else set.add(gk);
  return {
    ...plan,
    date: todayKey,
    selectedKeys: Array.from(set).slice(0, 200)
  };
}

function setAllZonesInDailyPlan(rawPlan, allKeys, makePending, todayKey = getLocalDateKeyFromMs()) {
  const plan = normalizeDailyZonePlan(rawPlan, todayKey);
  if (!makePending) {
    return { ...plan, date: todayKey, selectedKeys: [] };
  }
  const seen = new Set();
  const out = [];
  for (const k of (Array.isArray(allKeys) ? allKeys : [])) {
    const s = String(k || "").trim();
    if (!s || seen.has(s)) continue;
    seen.add(s);
    out.push(s);
    if (out.length >= 200) break;
  }
  return { ...plan, date: todayKey, selectedKeys: out };
}

function repeatPreviousDailyPlan(rawPlan, validKeys, todayKey = getLocalDateKeyFromMs()) {
  const plan = normalizeDailyZonePlan(rawPlan, todayKey);
  const validSet = new Set((Array.isArray(validKeys) ? validKeys : []).map(k => String(k || "").trim()).filter(Boolean));
  const filtered = plan.prevSelectedKeys.filter(k => validSet.has(k));
  return { ...plan, date: todayKey, selectedKeys: filtered };
}

function computeTodayZonesChecklist(vaultObj, workStatsRaw, nowMs = Date.now(), activeZoneName = "", dailyPlanRaw = null) {
  const todayKey = getLocalDateKeyFromMs(nowMs);
  const plan = normalizeDailyZonePlan(dailyPlanRaw, todayKey);
  const selectedSet = new Set(plan.selectedKeys);
  const stats = normalizeWorkStatsState(workStatsRaw);
  const todayZones = (stats.days && stats.days[todayKey] && stats.days[todayKey].zones)
    ? stats.days[todayKey].zones
    : Object.create(null);

  const safeVault = (vaultObj && typeof vaultObj === "object") ? vaultObj : {};
  const entries = Object.entries(safeVault).sort((a, b) =>
    String(a[1]?.title || a[0] || "").localeCompare(String(b[1]?.title || b[0] || ""), "es", { sensitivity: "base" })
  );

  const todayByAscii = Object.create(null);
  for (const zObj of Object.values(todayZones)) {
    const ak = normalizeTextAscii(zObj?.label || "");
    if (ak && !Object.hasOwn(todayByAscii, ak)) todayByAscii[ak] = zObj;
  }

  const items = [];
  const byKey = Object.create(null);
  let workedCount = 0;
  let pendingCount = 0;
  let freeCount = 0;

  for (const [key, grp] of entries) {
    const title = String(grp?.title || key).trim();
    if (!title) continue;
    const zKey = normalizeZoneRuleKey(title);
    const zRec = (zKey && zKey !== "general" && Object.hasOwn(todayZones, zKey))
      ? todayZones[zKey]
      : (todayByAscii[normalizeTextAscii(title)] || null);
    const searches = Math.max(0, Math.round(Number(zRec?.searches) || 0));
    const copies = Math.max(0, Math.round(Number(zRec?.copies) || 0));
    const dSet = new Set();
    if (Array.isArray(zRec?.dates1N)) zRec.dates1N.forEach(d => dSet.add(d));
    if (Array.isArray(zRec?.dates2N)) zRec.dates2N.forEach(d => dSet.add(d));
    const datesCount = dSet.size;
    const activeSec = Math.max(0, Math.round(Number(zRec?.activeSec) || 0));
    const workedToday = searches > 0 || copies > 0 || datesCount > 0;
    const plannedToday = selectedSet.has(key);
    const dailyStatus = workedToday ? "done" : (plannedToday ? "pending" : "free");
    if (dailyStatus === "done") workedCount++;
    else if (dailyStatus === "pending") pendingCount++;
    else freeCount++;

    const item = { key, title, zKey, workedToday, plannedToday, dailyStatus, searches, copies, datesCount, activeSec };
    items.push(item);
    byKey[key] = item;
  }

  const totalZones = items.length;
  const plannedTotal = workedCount + pendingCount;
  const noPlanYet = totalZones > 0 && plannedTotal === 0;
  const allPlannedDone = plannedTotal > 0 && pendingCount === 0;
  const hasPrevPlan = plan.prevSelectedKeys.some(k => Object.hasOwn(byKey, k));
  const pendingItems = items.filter(it => it.dailyStatus === "pending");
  const activeKey = normalizeZoneRuleKey(activeZoneName || "");
  const activeAscii = normalizeTextAscii(activeZoneName || "");
  const activeIdx = (activeKey && activeKey !== "general")
    ? items.findIndex(it => it.zKey === activeKey || normalizeTextAscii(it.title) === activeAscii)
    : -1;

  let nextPending = null;
  let onlyActivePending = false;
  if (pendingCount > 0) {
    if (activeIdx >= 0) {
      for (let step = 1; step < items.length; step++) {
        const cand = items[(activeIdx + step) % items.length];
        if (cand.dailyStatus === "pending") {
          nextPending = cand;
          break;
        }
      }
      if (!nextPending && items[activeIdx].dailyStatus === "pending") {
        onlyActivePending = true;
      }
    } else {
      nextPending = pendingItems[0];
    }
  }

  return {
    todayKey,
    totalZones,
    workedCount,
    pendingCount,
    freeCount,
    plannedTotal,
    noPlanYet,
    allPlannedDone,
    hasPrevPlan,
    items,
    byKey,
    pendingItems,
    nextPending,
    onlyActivePending
  };
}

function buildDailyZonesReportText(checklist, nowMs = Date.now()) {
  const allItems = Array.isArray(checklist?.items) ? checklist.items : [];
  const worked = allItems
    .filter(it => it && it.workedToday && String(it.title || "").trim())
    .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "es", { sensitivity: "base" }));
  if (worked.length === 0) return "";
  const pending = allItems
    .filter(it => it && it.dailyStatus === "pending" && !it.workedToday && String(it.title || "").trim())
    .sort((a, b) => String(a.title || "").localeCompare(String(b.title || ""), "es", { sensitivity: "base" }));
  const d = new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now());
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  const dateStr = `${dd}/${mm}/${yyyy}`;
  const header = t("dailyReportHeader", `Informe Precios ${dateStr}`, { date: dateStr });
  const section = t("dailyReportSection", "Zonas actualizadas:");
  const bullets = worked.map(it => `* ${String(it.title).trim()}`).join("\n");
  let out = `${header}\n\n${section}\n${bullets}`;
  if (pending.length > 0) {
    const pendSection = t("dailyReportPendingSection", "- Pendiente:");
    const pendLines = pending.map(it => String(it.title).trim()).join("\n");
    out += `\n\n${pendSection}\n${pendLines}`;
  }
  return out;
}

function sanitizeTopCompetitorsList(rawList, maxItems = 5) {
  if (!Array.isArray(rawList)) return [];
  const cap = Math.max(1, Math.min(10, Number(maxItems) || 5));
  const out = [];
  for (const c of rawList) {
    if (out.length >= cap) break;
    if (!c || typeof c !== "object") continue;
    const name = sanitizeTruncatedText(c.name || "", 90);
    const slug = sanitizeTruncatedText(c.slug || "", 120);
    const price = Number(c.pricePerNight);
    if ((!name && !slug) || !Number.isFinite(price) || price <= 0) continue;
    const rankNum = Number(c.rank);
    const distNum = Number(c.distanceKm);
    out.push({
      name: name || slug,
      slug,
      pricePerNight: Math.round(price),
      rank: Number.isInteger(rankNum) && rankNum >= 1 ? rankNum : (out.length + 1),
      isRef: Boolean(c.isRef),
      isNearby: Boolean(c.isNearby),
      distanceKm: Number.isFinite(distNum) && distNum >= 0 ? Math.round(distNum * 10) / 10 : null,
      usedOrig: Boolean(c.usedOrig)
    });
  }
  return out;
}

function sanitizeDiscardSummary(rawObj) {
  if (!rawObj || typeof rawObj !== "object") return null;
  const toNonNegInt = (v) => {
    const n = Math.floor(Number(v));
    return Number.isFinite(n) && n > 0 ? Math.min(n, 9999) : 0;
  };
  return {
    outsideZone: toNonNegInt(rawObj.outsideZone),
    manualIgnored: toNonNegInt(rawObj.manualIgnored),
    lowQuality: toNonNegInt(rawObj.lowQuality),
    validPool: toNonNegInt(rawObj.validPool)
  };
}

function buildHotelDirectCheckUrl(slug, countryCode, checkin, checkout, adults = 2) {
  const cleanSlug = String(slug || "").trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9][a-z0-9._-]{1,120}$/.test(cleanSlug)) return "";
  const cc = /^[a-z]{2}$/i.test(String(countryCode || "").trim())
    ? String(countryCode).trim().toLowerCase()
    : "es";
  if (!isValidIsoDateStr(checkin) || !isValidIsoDateStr(checkout) || checkout <= checkin) return "";
  const aNum = Number(adults);
  const safeAdults = (Number.isInteger(aNum) && aNum >= 1 && aNum <= 30) ? aNum : 2;
  return `https://www.booking.com/hotel/${cc}/${cleanSlug}.html?checkin=${checkin}&checkout=${checkout}&group_adults=${safeAdults}&no_rooms=1&group_children=0`;
}

function parseHotelPageAvailabilityText(rawText, hasBookablePrice = false) {
  if (hasBookablePrice) {
    return { status: "available", minNights: null };
  }
  const txt = String(rawText || "").replace(/\s+/g, " ").trim();
  if (!txt) return { status: "unknown", minNights: null };

  const minLosRx = /(?:estancia\s+m[ií]nima(?:\s+de|:\s*)|m[ií]nimo\s+de?|minimum\s+stay\s+of|minimum\s+of|at\s+least|s[eé]jour\s+minimum\s+de|soggiorno\s+minimo\s+di|estadia\s+m[ií]nima\s+de|mindestaufenthalt\s+von)\s*(\d{1,2})\s*(?:noches?|nights?|nuits?|notti|noites?|n[aä]chte?n?)/i;
  const minM = txt.match(minLosRx);
  if (minM) {
    const n = Number(minM[1]);
    if (Number.isInteger(n) && n >= 2 && n <= 30) {
      return { status: "minlos", minNights: n };
    }
  }

  const unavailRx = /no tenemos disponibilidad(?:[^.\n]{0,55})?(?:en nuestra web|para estas fechas|para esas fechas|para las fechas|en estas fechas|en esas fechas|para este alojamiento|en este alojamiento)?|no tenemos habitaciones disponibles|no hay disponibilidad|sin disponibilidad|alojamiento no disponible|no disponible (?:en nuestra web|para estas fechas|para esas fechas|en estas fechas|en esas fechas|para las fechas)|lo sentimos[^.\n]{0,40}no (?:hay|tenemos) disponibilidad|este alojamiento no (?:tiene disponibilidad|se puede reservar|est[aá] disponible)|se han agotado las habitaciones|no quedan habitaciones|no se puede reservar en estas fechas|todas las habitaciones est[aá]n ocupadas|we (?:have no|don['’]t have(?: any)?) (?:rooms? )?availability(?:[^.\n]{0,55})?(?:on our site|for (?:your |these )?dates)?|no availability (?:on our site|for (?:your |these |selected )?dates)|this property has no availability|sold out(?: on our site| for (?:your |these )?dates)?|no rooms available|not available for (?:your selected |these )?dates|aucune disponibilit[eé] sur notre site|non abbiamo disponibilit[aà]|sem disponibilidade no nosso site|keine verf[uü]gbarkeit auf unserer seite|geen beschikbaarheid op onze site/i;
  if (unavailRx.test(txt)) {
    return { status: "unavailable", minNights: null };
  }

  return { status: "unknown", minNights: null };
}

function evaluateOwnPropertiesAvailability(zoneOwnItems, tabRecords, opts = {}) {
  const ownList = Array.isArray(zoneOwnItems) ? zoneOwnItems.filter(it => it && it.id) : [];
  const recs = Array.isArray(tabRecords) ? tabRecords.filter(Boolean) : [];
  const directMap = (opts?.directChecksBySlug && typeof opts.directChecksBySlug === "object")
    ? opts.directChecksBySlug
    : Object.create(null);
  const countryCode = String(opts?.countryCode || "").trim().toLowerCase();
  const checkin = String(opts?.checkin || "").trim();
  const checkout = String(opts?.checkout || "").trim();
  const defaultAdults = Number.isInteger(Number(opts?.defaultAdults)) ? Math.max(2, Number(opts.defaultAdults)) : 2;

  const items = [];
  let availableCount = 0;
  let minLosCount = 0;
  let unavailableCount = 0;
  let confirmedUnavailableCount = 0;
  let unconfirmedCount = 0;
  let unknownCount = 0;

  for (const it of ownList) {
    const eligibleTabs = recs.filter(r =>
      !r.domBreakage &&
      (!Number.isInteger(it.maxPax) || !Number.isInteger(r.adults) || r.adults <= it.maxPax)
    );
    const availablePax = [];
    const minLosPax = [];
    const soldOutPax = [];
    const notInTopPax = [];
    let anyHasFilters = false;

    for (const r of eligibleTabs) {
      if (r.hasActiveFilters) anyHasFilters = true;
      const a = Number(r.adults);
      const hasA = Number.isInteger(a) && a >= 1;
      if (Array.isArray(r.availablePropIds) && r.availablePropIds.includes(it.id)) {
        if (hasA && !availablePax.includes(a)) availablePax.push(a);
      }
      if (Array.isArray(r.minLosPropIds) && r.minLosPropIds.includes(it.id)) {
        if (hasA && !minLosPax.includes(a)) minLosPax.push(a);
      }
      if (Array.isArray(r.soldOutPropIds) && r.soldOutPropIds.includes(it.id)) {
        if (hasA && !soldOutPax.includes(a)) soldOutPax.push(a);
      }
      if (Array.isArray(r.notInTopPropIds) && r.notInTopPropIds.includes(it.id)) {
        if (hasA && !notInTopPax.includes(a)) notInTopPax.push(a);
      }
    }

    availablePax.sort((a, b) => b - a);
    minLosPax.sort((a, b) => b - a);
    soldOutPax.sort((a, b) => b - a);
    notInTopPax.sort((a, b) => b - a);

    const cleanSlug = String(it.slug || "").trim().toLowerCase();
    const direct = (cleanSlug && Object.hasOwn(directMap, cleanSlug)) ? directMap[cleanSlug] : null;
    let status = "unknown";
    let verifiedDirect = false;
    let minNights = null;

    if (direct && (direct.status === "available" || direct.status === "minlos" || direct.status === "unavailable")) {
      status = direct.status;
      verifiedDirect = true;
      minNights = direct.status === "minlos"
        ? (Number.isInteger(Number(direct.minNights)) && Number(direct.minNights) >= 2 ? Number(direct.minNights) : 2)
        : null;
    } else if (availablePax.length > 0) {
      status = "available";
    } else if (minLosPax.length > 0) {
      status = "minlos";
      minNights = 2;
    } else if (soldOutPax.length > 0 && notInTopPax.length === 0 && !anyHasFilters) {
      status = "unavailable";
    } else if (eligibleTabs.length > 0 && (notInTopPax.length > 0 || anyHasFilters || soldOutPax.length > 0)) {
      status = "unconfirmed";
    } else {
      status = "unknown";
    }

    if (status === "available") availableCount++;
    else if (status === "minlos") minLosCount++;
    else if (status === "unavailable") {
      unavailableCount++;
      if (verifiedDirect) confirmedUnavailableCount++;
    } else if (status === "unconfirmed") unconfirmedCount++;
    else unknownCount++;

    const eligibleAdults = eligibleTabs
      .map(r => Number(r.adults))
      .filter(n => Number.isInteger(n) && n >= 1)
      .sort((a, b) => a - b);
    const checkAdults = eligibleAdults.length > 0
      ? Math.max(1, eligibleAdults[0])
      : Math.max(2, Math.min(Number.isInteger(it.maxPax) ? it.maxPax : defaultAdults, defaultAdults));

    const canVerifyDirect = Boolean(buildHotelDirectCheckUrl(cleanSlug, countryCode, checkin, checkout, checkAdults));

    items.push({
      id: it.id,
      name: String(it.name || it.id),
      slug: cleanSlug,
      maxPax: Number.isInteger(it.maxPax) ? it.maxPax : null,
      status,
      verifiedDirect,
      minNights,
      availablePax,
      minLosPax,
      soldOutPax,
      notInTopPax,
      anyHasFilters,
      checkAdults,
      canVerifyDirect
    });
  }

  const totalOwn = items.length;
  return {
    items,
    totalOwn,
    availableCount,
    minLosCount,
    unavailableCount,
    confirmedUnavailableCount,
    unconfirmedCount,
    unknownCount,
    allUnavailable: totalOwn > 0 && unavailableCount === totalOwn,
    allConfirmedUnavailable: totalOwn > 0 && unavailableCount === totalOwn && confirmedUnavailableCount === totalOwn,
    checkin,
    checkout,
    countryCode
  };
}

function normalizeWorkStatsState(raw) {
  const out = { lastActivityAt: 0, lastCategory: "", lastZoneKey: "", lastZoneLabel: "", days: Object.create(null) };
  if (!raw || typeof raw !== "object") return out;
  const lastAt = Number(raw.lastActivityAt);
  out.lastActivityAt = Number.isFinite(lastAt) && lastAt > 0 ? lastAt : 0;
  out.lastCategory = ["search", "config", "rest"].includes(raw.lastCategory) ? raw.lastCategory : "";
  const lastZ = normalizeWorkZoneEventMeta(raw.lastZoneLabel || raw.lastZoneKey || "");
  out.lastZoneKey = normalizeZoneRuleKey(raw.lastZoneKey || "") || lastZ.zKey;
  if (out.lastZoneKey === "general") out.lastZoneKey = "";
  out.lastZoneLabel = lastZ.label || (out.lastZoneKey || "");
  if (raw.days && typeof raw.days === "object") {
    const dayKeys = Object.keys(raw.days).filter(isValidIsoDateStr).sort().reverse().slice(0, WORK_STATS_MAX_DAYS);
    for (const dk of dayKeys) {
      const dRec = raw.days[dk];
      if (!dRec || typeof dRec !== "object") continue;
      const cleanZones = Object.create(null);
      if (dRec.zones && typeof dRec.zones === "object") {
        const zEntries = [];
        for (const [zk, zObj] of Object.entries(dRec.zones)) {
          const cleanZk = normalizeZoneRuleKey(zk);
          if (!cleanZk || cleanZk === "general" || !zObj || typeof zObj !== "object") continue;
          const cleanLabel = sanitizeTruncatedText(zObj.label || cleanZk, 80);
          if (isPhantomGroupTitle(cleanLabel)) continue;
          const d1 = Array.isArray(zObj.dates1N)
            ? Array.from(new Set(zObj.dates1N.filter(isValidIsoDateStr))).slice(-WORK_STATS_MAX_DATES_PER_ZONE_DAY)
            : [];
          const d2 = Array.isArray(zObj.dates2N)
            ? Array.from(new Set(zObj.dates2N.filter(isValidIsoDateStr))).slice(-WORK_STATS_MAX_DATES_PER_ZONE_DAY)
            : [];
          const searches = Math.max(0, Math.round(Number(zObj.searches) || 0));
          const copies = Math.max(0, Math.round(Number(zObj.copies) || 0));
          const zActiveSec = Math.max(0, Math.round(Number(zObj.activeSec) || 0));
          const zDurMs = Math.max(0, Math.round(Number(zObj.searchDurationMs) || 0));
          const zTimed = Math.max(0, Math.round(Number(zObj.timedSearches) || 0));
          const zTabsCount = Math.max(0, Math.round(Number(zObj.tabsCount) || 0));
          const zSlowEvents = Math.max(0, Math.round(Number(zObj.slowEvents) || 0));
          const zMinMs = zTimed > 0 ? Math.max(0, Math.round(Number(zObj.minSearchDurationMs) || 0)) : 0;
          const zMaxMs = zTimed > 0 ? Math.max(zMinMs, Math.round(Number(zObj.maxSearchDurationMs) || 0)) : 0;
          zEntries.push([
            cleanZk,
            {
              label: cleanLabel || cleanZk,
              activeSec: zActiveSec,
              searches,
              copies,
              searchDurationMs: zDurMs,
              timedSearches: zTimed,
              tabsCount: zTabsCount,
              slowEvents: zSlowEvents,
              minSearchDurationMs: zMinMs,
              maxSearchDurationMs: zMaxMs,
              dates1N: d1,
              dates2N: d2
            },
            searches + copies + (zActiveSec > 0 ? 1 : 0)
          ]);
        }
        zEntries.sort((a, b) => b[2] - a[2]);
        for (const [cleanZk, zVal] of zEntries.slice(0, WORK_STATS_MAX_ZONES_PER_DAY)) {
          cleanZones[cleanZk] = zVal;
        }
      }
      const dTimed = Math.max(0, Math.round(Number(dRec.timedSearches) || 0));
      const rawAct = Math.max(0, Math.round(Number(dRec.activeSec) || 0));
      const hasSplit = dRec.searchSec !== undefined || dRec.configSec !== undefined;
      const dSearchSec = hasSplit ? Math.max(0, Math.round(Number(dRec.searchSec) || 0)) : rawAct;
      const dConfigSec = hasSplit ? Math.max(0, Math.round(Number(dRec.configSec) || 0)) : 0;
      const dRestSec = Math.max(0, Math.round(Number(dRec.restSec) || 0));
      const dGamesPlayed = Math.max(0, Math.round(Number(dRec.gamesPlayed) || 0));
      out.days[dk] = {
        activeSec: Math.max(rawAct, dSearchSec + dConfigSec),
        searchSec: dSearchSec,
        configSec: dConfigSec,
        restSec: dRestSec,
        gamesPlayed: dGamesPlayed,
        searches: Math.max(0, Math.round(Number(dRec.searches) || 0)),
        copies: Math.max(0, Math.round(Number(dRec.copies) || 0)),
        searchDurationMs: Math.max(0, Math.round(Number(dRec.searchDurationMs) || 0)),
        timedSearches: dTimed,
        tabsCount: Math.max(0, Math.round(Number(dRec.tabsCount) || 0)),
        slowEvents: Math.max(0, Math.round(Number(dRec.slowEvents) || 0)),
        zones: cleanZones
      };
    }
  }
  return out;
}

function ensureWorkStatsDayZoneRecord(dayObj, zKey, zLabel) {
  if (!dayObj.zones[zKey] && Object.keys(dayObj.zones).length >= WORK_STATS_MAX_ZONES_PER_DAY) {
    const leastKey = Object.entries(dayObj.zones)
      .sort((a, b) => ((a[1].searches + a[1].copies) - (b[1].searches + b[1].copies)) || ((a[1].activeSec || 0) - (b[1].activeSec || 0)))[0]?.[0];
    if (leastKey) delete dayObj.zones[leastKey];
  }
  let created = false;
  if (!dayObj.zones[zKey]) {
    dayObj.zones[zKey] = {
      label: zLabel || zKey,
      activeSec: 0,
      searches: 0,
      copies: 0,
      searchDurationMs: 0,
      timedSearches: 0,
      tabsCount: 0,
      slowEvents: 0,
      minSearchDurationMs: 0,
      maxSearchDurationMs: 0,
      dates1N: [],
      dates2N: []
    };
    created = true;
  } else if (zLabel) {
    dayObj.zones[zKey].label = zLabel;
  }
  return { zRec: dayObj.zones[zKey], created };
}

function applyWorkActivityEvent(rawState, event = {}, nowMs = Date.now()) {
  const state = normalizeWorkStatsState(rawState);
  const ts = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const todayKey = getLocalDateKeyFromMs(ts);
  let structGrew = false;
  if (!state.days[todayKey]) {
    state.days[todayKey] = { activeSec: 0, searchSec: 0, configSec: 0, restSec: 0, gamesPlayed: 0, searches: 0, copies: 0, searchDurationMs: 0, timedSearches: 0, tabsCount: 0, slowEvents: 0, zones: Object.create(null) };
    structGrew = true;
  }
  const day = state.days[todayKey];

  const evType = String(event?.type || "ping");
  if (evType === "rest") {
    const durSec = Math.max(0, Math.min(600, Math.round(Number(event?.durationSec) || 0)));
    const gDelta = Number(event?.gamesDelta) > 0 ? 1 : 0;
    if (durSec > 0 || gDelta > 0) {
      day.restSec += durSec;
      day.gamesPlayed += gDelta;
      structGrew = true;
    }
    state.lastCategory = "rest";
    if (ts > state.lastActivityAt) {
      state.lastActivityAt = ts;
    }
  } else {
    const evCategory = (evType === "ping" && event?.category === "config") ? "config" : "search";
    const evZoneMeta = normalizeWorkZoneEventMeta(event?.zone);
    const prevZoneKey = evZoneMeta.zKey || state.lastZoneKey || "";
    const prevZoneLabel = evZoneMeta.zKey ? evZoneMeta.label : (state.lastZoneLabel || prevZoneKey);

    if (state.lastActivityAt > 0 && ts > state.lastActivityAt && state.lastCategory !== "rest") {
      const gapMs = ts - state.lastActivityAt;
      if (gapMs <= WORK_IDLE_THRESHOLD_MS) {
        const intervalCat = state.lastCategory === "config" ? "config" : (state.lastCategory === "search" ? "search" : evCategory);
        const prevKey = getLocalDateKeyFromMs(state.lastActivityAt);
        if (prevKey !== todayKey && isValidIsoDateStr(prevKey)) {
          const dNow = new Date(ts);
          const midnightMs = new Date(dNow.getFullYear(), dNow.getMonth(), dNow.getDate()).getTime();
          const prevSec = Math.max(0, Math.round((midnightMs - state.lastActivityAt) / 1000));
          const todaySec = Math.max(0, Math.round((ts - midnightMs) / 1000));
          if (!state.days[prevKey]) {
            state.days[prevKey] = { activeSec: 0, searchSec: 0, configSec: 0, restSec: 0, gamesPlayed: 0, searches: 0, copies: 0, searchDurationMs: 0, timedSearches: 0, tabsCount: 0, slowEvents: 0, zones: Object.create(null) };
            structGrew = true;
          }
          state.days[prevKey].activeSec += prevSec;
          day.activeSec += todaySec;
          if (intervalCat === "config") {
            state.days[prevKey].configSec += prevSec;
            day.configSec += todaySec;
          } else {
            state.days[prevKey].searchSec += prevSec;
            day.searchSec += todaySec;
            if (prevZoneKey) {
              if (prevSec > 0) {
                const pRes = ensureWorkStatsDayZoneRecord(state.days[prevKey], prevZoneKey, prevZoneLabel);
                pRes.zRec.activeSec += prevSec;
                if (pRes.created) structGrew = true;
              }
              if (todaySec > 0) {
                const tRes = ensureWorkStatsDayZoneRecord(day, prevZoneKey, prevZoneLabel);
                tRes.zRec.activeSec += todaySec;
                if (tRes.created) structGrew = true;
              }
            }
          }
        } else {
          const addSec = Math.round(gapMs / 1000);
          day.activeSec += addSec;
          if (intervalCat === "config") {
            day.configSec += addSec;
          } else {
            day.searchSec += addSec;
            if (prevZoneKey && addSec > 0) {
              const zRes = ensureWorkStatsDayZoneRecord(day, prevZoneKey, prevZoneLabel);
              zRes.zRec.activeSec += addSec;
              if (zRes.created) structGrew = true;
            }
          }
        }
      }
    }
    if (ts > state.lastActivityAt) {
      state.lastActivityAt = ts;
    }
    state.lastCategory = evCategory;
    if (evZoneMeta.zKey) {
      state.lastZoneKey = evZoneMeta.zKey;
      state.lastZoneLabel = evZoneMeta.label;
    }

    if (evType === "search" || evType === "copy") {
      structGrew = true;
      if (evType === "search") day.searches += 1;
      if (evType === "copy") day.copies += 1;
      const rawDur = Number(event?.durationMs);
      const validDur = evType === "search" && Number.isFinite(rawDur) && rawDur > 0
        ? Math.max(100, Math.min(WORK_STATS_MAX_CASCADE_DURATION_MS, Math.round(rawDur)))
        : 0;
      const validTabs = validDur > 0
        ? Math.max(0, Math.min(30, Math.round(Number(event?.tabsCount) || 0)))
        : 0;
      const validSlow = validDur > 0
        ? Math.max(0, Math.min(5, Math.round(Number(event?.slowEvents) || 0)))
        : 0;
      if (validDur > 0) {
        day.searchDurationMs += validDur;
        day.timedSearches += 1;
        day.tabsCount = (day.tabsCount || 0) + validTabs;
        day.slowEvents = (day.slowEvents || 0) + validSlow;
      }
      if (evZoneMeta.zKey) {
        const { zRec } = ensureWorkStatsDayZoneRecord(day, evZoneMeta.zKey, evZoneMeta.label);
        if (evType === "search") {
          zRec.searches += 1;
          if (validDur > 0) {
            zRec.searchDurationMs += validDur;
            zRec.timedSearches += 1;
            zRec.tabsCount = (zRec.tabsCount || 0) + validTabs;
            zRec.slowEvents = (zRec.slowEvents || 0) + validSlow;
            zRec.minSearchDurationMs = zRec.minSearchDurationMs > 0 ? Math.min(zRec.minSearchDurationMs, validDur) : validDur;
            zRec.maxSearchDurationMs = Math.max(zRec.maxSearchDurationMs || 0, validDur);
          }
        }
        if (evType === "copy") zRec.copies += 1;
        const dates = Array.isArray(event?.dates) ? event.dates : [];
        const nStay = Number(event?.nights) >= 2 ? 2 : 1;
        const targetArr = nStay >= 2 ? zRec.dates2N : zRec.dates1N;
        const set = new Set(targetArr);
        for (const rawD of dates) {
          const dStr = String(rawD || "").trim();
          if (isValidIsoDateStr(dStr)) set.add(dStr);
        }
        if (nStay >= 2) zRec.dates2N = Array.from(set).slice(-WORK_STATS_MAX_DATES_PER_ZONE_DAY);
        else zRec.dates1N = Array.from(set).slice(-WORK_STATS_MAX_DATES_PER_ZONE_DAY);
      }
    }
  }

  const sortedKeys = Object.keys(state.days).sort().reverse();
  if (sortedKeys.length > WORK_STATS_MAX_DAYS) {
    for (const oldKey of sortedKeys.slice(WORK_STATS_MAX_DAYS)) {
      delete state.days[oldKey];
    }
  }

  // Guardia estricta de cuota en bytes (máx. 512 KB para brpWorkStatsDaily)
  if (structGrew) {
    let ascKeys = Object.keys(state.days).sort();
    while (ascKeys.length > 1 && new TextEncoder().encode(JSON.stringify(state)).length > WORK_STATS_MAX_BYTES) {
      const oldest = ascKeys.shift();
      if (oldest && oldest !== todayKey) {
        delete state.days[oldest];
      } else if (oldest) {
        break;
      }
    }
  }
  return state;
}

function classifyBookingNetworkHealth(avgPerTabMs, slowEvents, timedSearches, fallbackAvgCascadeMs = 0) {
  const timed = Math.max(0, Math.round(Number(timedSearches) || 0));
  if (timed <= 0) {
    return { level: "none", avgPerTabMs: 0, slowRatioPct: 0, isLegacyEstimate: false };
  }
  const slow = Math.max(0, Math.round(Number(slowEvents) || 0));
  const slowRatioPct = Math.round((slow / Math.max(1, timed)) * 100);
  const perTab = Math.round(Number(avgPerTabMs) || 0);
  if (perTab > 0) {
    const level = (perTab > 5200 || slowRatioPct >= 25)
      ? "slow"
      : ((perTab > 3500 || slowRatioPct >= 10) ? "moderate" : "fast");
    return { level, avgPerTabMs: perTab, slowRatioPct, isLegacyEstimate: false };
  }
  const fbCascade = Math.round(Number(fallbackAvgCascadeMs) || 0);
  const fbLevel = fbCascade > 42000 ? "slow" : (fbCascade > 24000 ? "moderate" : "fast");
  return { level: fbLevel, avgPerTabMs: 0, slowRatioPct, isLegacyEstimate: true };
}

function formatIsoDateDisplay(isoDate, lang = "es") {
  const s = String(isoDate || "").trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return s;
  return lang === "en" ? s : `${m[3]}/${m[2]}/${m[1]}`;
}

function isRealCalendarIsoDate(isoDate) {
  const s = String(isoDate || "").trim();
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && (dt.getUTCMonth() + 1) === mo && dt.getUTCDate() === d;
}

function validateStatsDateRange(rawFrom, rawTo, todayIso = getLocalDateKeyFromMs()) {
  const fRaw = String(rawFrom || "").trim();
  const tRaw = String(rawTo || "").trim();
  if (!fRaw && !tRaw) {
    return { ok: true, mode: "none", dateFrom: "", dateTo: "", errorCode: "" };
  }
  const f = fRaw || tRaw;
  const t = tRaw || fRaw;
  if (!isRealCalendarIsoDate(f) || !isRealCalendarIsoDate(t)) {
    return { ok: false, mode: "invalid", dateFrom: "", dateTo: "", errorCode: "invalid_date" };
  }
  const safeToday = isRealCalendarIsoDate(todayIso) ? todayIso : getLocalDateKeyFromMs();
  if (f > safeToday || t > safeToday) {
    return { ok: false, mode: "invalid", dateFrom: "", dateTo: "", errorCode: "future_date" };
  }
  if (f > t) {
    return { ok: false, mode: "invalid", dateFrom: "", dateTo: "", errorCode: "inverted_range" };
  }
  return { ok: true, mode: f === t ? "single" : "range", dateFrom: f, dateTo: t, errorCode: "" };
}

function aggregateWorkStatsForPeriod(rawState, periodOrOpts = "today", nowMs = Date.now()) {
  const state = normalizeWorkStatsState(rawState);
  const ts = Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now();
  const nowD = new Date(ts);
  const todayKey = getLocalDateKeyFromMs(ts);
  const monthPrefix = todayKey.slice(0, 7);
  const min7Key = getLocalDateKeyFromMs(new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - 6).getTime());
  const min30Key = getLocalDateKeyFromMs(new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() - 29).getTime());

  const opts = (periodOrOpts && typeof periodOrOpts === "object")
    ? periodOrOpts
    : { period: periodOrOpts };
  const validPeriod = ["today", "7d", "30d", "month", "all"].includes(opts.period) ? opts.period : "today";
  const legacySpecific = isValidIsoDateStr(String(opts.specificDate || "").trim())
    ? String(opts.specificDate).trim()
    : "";
  const rawFrom = String(opts.dateFrom || "").trim() || legacySpecific;
  const rawTo = String(opts.dateTo || "").trim() || legacySpecific;
  const rangeRes = validateStatsDateRange(rawFrom, rawTo, todayKey);
  const dateFrom = (rangeRes.ok && rangeRes.mode !== "none") ? rangeRes.dateFrom : "";
  const dateTo = (rangeRes.ok && rangeRes.mode !== "none") ? rangeRes.dateTo : "";
  const specificDate = (dateFrom && dateFrom === dateTo) ? dateFrom : "";
  const rawFilterZone = String(opts.zoneKey || "").trim();
  const filterZoneKey = (rawFilterZone && rawFilterZone.toUpperCase() !== "ALL")
    ? normalizeZoneRuleKey(rawFilterZone)
    : "";

  const availableDates = Object.keys(state.days).filter(isValidIsoDateStr).sort().reverse();
  const allZonesMap = new Map();
  const activityByDate = Object.create(null);
  for (const dk of availableDates) {
    const dRecAll = state.days[dk];
    const dZones = dRecAll?.zones || {};
    let dayActSec = 0;
    let dayActSearches = 0;
    let dayActCopies = 0;
    for (const [zk, zObj] of Object.entries(dZones)) {
      if (!allZonesMap.has(zk)) {
        allZonesMap.set(zk, zObj.label || zk);
      } else if (zObj.label) {
        allZonesMap.set(zk, zObj.label);
      }
      if (filterZoneKey && zk === filterZoneKey) {
        dayActSec += zObj.activeSec || 0;
        dayActSearches += zObj.searches || 0;
        dayActCopies += zObj.copies || 0;
      }
    }
    if (!filterZoneKey) {
      dayActSec = dRecAll?.activeSec || 0;
      dayActSearches = dRecAll?.searches || 0;
      dayActCopies = dRecAll?.copies || 0;
    }
    if (dayActSec > 0 || dayActSearches > 0 || dayActCopies > 0 || (!filterZoneKey && (dRecAll?.restSec || 0) > 0)) {
      activityByDate[dk] = {
        activeSec: dayActSec,
        searches: dayActSearches,
        copies: dayActCopies
      };
    }
  }
  const availableZones = Array.from(allZonesMap.entries())
    .map(([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "es", { sensitivity: "base" }));

  const matchedKeys = availableDates.filter(dk => {
    if (dateFrom && dateTo) return dk >= dateFrom && dk <= dateTo;
    if (validPeriod === "today") return dk === todayKey;
    if (validPeriod === "7d") return dk >= min7Key && dk <= todayKey;
    if (validPeriod === "30d") return dk >= min30Key && dk <= todayKey;
    if (validPeriod === "month") return dk.startsWith(monthPrefix);
    return true;
  });

  let periodTotalActiveSec = 0;
  let totalActiveSec = 0;
  let totalSearchSec = 0;
  let totalConfigSec = 0;
  let totalRestSec = 0;
  let totalGamesPlayed = 0;
  let totalSearches = 0;
  let totalCopies = 0;
  let totalSearchDurationMs = 0;
  let totalTimedSearches = 0;
  let totalTabsCount = 0;
  let totalSlowEvents = 0;
  let globalMinDurationMs = 0;
  let globalMaxDurationMs = 0;
  const globalDates1N = new Set();
  const globalDates2N = new Set();
  const globalDatesUnion = new Set();
  const zoneAggMap = new Map();
  const dailyRows = [];

  for (const dk of matchedKeys) {
    const dRec = state.days[dk];
    if (!dRec) continue;
    periodTotalActiveSec += dRec.activeSec || 0;

    const dZones = dRec.zones || {};
    const day1N = new Set();
    const day2N = new Set();
    let dayZoneCount = 0;
    let dayScopedActiveSec = 0;
    let dayScopedSearches = 0;
    let dayScopedCopies = 0;
    let dayScopedDurMs = 0;
    let dayScopedTimed = 0;
    let dayScopedTabs = 0;
    let dayScopedSlow = 0;

    for (const [zk, zObj] of Object.entries(dZones)) {
      if (filterZoneKey && zk !== filterZoneKey) continue;
      dayZoneCount += 1;
      dayScopedActiveSec += zObj.activeSec || 0;
      dayScopedSearches += zObj.searches || 0;
      dayScopedCopies += zObj.copies || 0;
      dayScopedDurMs += zObj.searchDurationMs || 0;
      dayScopedTimed += zObj.timedSearches || 0;
      dayScopedTabs += zObj.tabsCount || 0;
      dayScopedSlow += zObj.slowEvents || 0;

      if ((zObj.timedSearches || 0) > 0) {
        const zMin = zObj.minSearchDurationMs || 0;
        const zMax = zObj.maxSearchDurationMs || 0;
        if (zMin > 0) globalMinDurationMs = globalMinDurationMs > 0 ? Math.min(globalMinDurationMs, zMin) : zMin;
        if (zMax > 0) globalMaxDurationMs = Math.max(globalMaxDurationMs, zMax);
      }

      if (!zoneAggMap.has(zk)) {
        zoneAggMap.set(zk, {
          key: zk,
          label: zObj.label || zk,
          activeSec: 0,
          searches: 0,
          copies: 0,
          searchDurationMs: 0,
          timedSearches: 0,
          tabsCount: 0,
          slowEvents: 0,
          minSearchDurationMs: 0,
          maxSearchDurationMs: 0,
          dates1N: new Set(),
          dates2N: new Set(),
          datesUnion: new Set()
        });
      }
      const aggZ = zoneAggMap.get(zk);
      if (zObj.label) aggZ.label = zObj.label;
      aggZ.activeSec += zObj.activeSec || 0;
      aggZ.searches += zObj.searches || 0;
      aggZ.copies += zObj.copies || 0;
      aggZ.searchDurationMs += zObj.searchDurationMs || 0;
      aggZ.timedSearches += zObj.timedSearches || 0;
      aggZ.tabsCount += zObj.tabsCount || 0;
      aggZ.slowEvents += zObj.slowEvents || 0;
      if ((zObj.timedSearches || 0) > 0) {
        if ((zObj.minSearchDurationMs || 0) > 0) {
          aggZ.minSearchDurationMs = aggZ.minSearchDurationMs > 0
            ? Math.min(aggZ.minSearchDurationMs, zObj.minSearchDurationMs)
            : zObj.minSearchDurationMs;
        }
        aggZ.maxSearchDurationMs = Math.max(aggZ.maxSearchDurationMs, zObj.maxSearchDurationMs || 0);
      }
      for (const dt of (zObj.dates1N || [])) {
        aggZ.dates1N.add(dt);
        aggZ.datesUnion.add(dt);
        day1N.add(dt);
        globalDates1N.add(dt);
        globalDatesUnion.add(dt);
      }
      for (const dt of (zObj.dates2N || [])) {
        aggZ.dates2N.add(dt);
        aggZ.datesUnion.add(dt);
        day2N.add(dt);
        globalDates2N.add(dt);
        globalDatesUnion.add(dt);
      }
    }

    if (filterZoneKey) {
      if (dayZoneCount === 0) continue;
      totalActiveSec += dayScopedActiveSec;
      totalSearchSec += dayScopedActiveSec;
      totalSearches += dayScopedSearches;
      totalCopies += dayScopedCopies;
      totalSearchDurationMs += dayScopedDurMs;
      totalTimedSearches += dayScopedTimed;
      totalTabsCount += dayScopedTabs;
      totalSlowEvents += dayScopedSlow;
      dailyRows.push({
        dateKey: dk,
        activeSec: dayScopedActiveSec,
        searchSec: dayScopedActiveSec,
        configSec: 0,
        restSec: 0,
        gamesPlayed: 0,
        searches: dayScopedSearches,
        copies: dayScopedCopies,
        avgSearchDurationMs: dayScopedTimed > 0 ? Math.round(dayScopedDurMs / dayScopedTimed) : 0,
        timedSearches: dayScopedTimed,
        tabsCount: dayScopedTabs,
        slowEvents: dayScopedSlow,
        avgPerTabMs: dayScopedTabs > 0 ? Math.round(dayScopedDurMs / dayScopedTabs) : 0,
        zonesCount: dayZoneCount,
        days1NCount: day1N.size,
        days2NCount: day2N.size
      });
    } else {
      const dActive = dRec.activeSec || 0;
      const dSearch = dRec.searchSec !== undefined ? (dRec.searchSec || 0) : dActive;
      const dConfig = dRec.configSec || 0;
      const dRest = dRec.restSec || 0;
      const dGames = dRec.gamesPlayed || 0;
      const dSearches = dRec.searches || 0;
      const dCopies = dRec.copies || 0;
      const dDurMs = dRec.searchDurationMs || dayScopedDurMs;
      const dTimed = dRec.timedSearches || dayScopedTimed;
      const dTabs = dRec.tabsCount || dayScopedTabs;
      const dSlow = dRec.slowEvents || dayScopedSlow;
      totalActiveSec += dActive;
      totalSearchSec += dSearch;
      totalConfigSec += dConfig;
      totalRestSec += dRest;
      totalGamesPlayed += dGames;
      totalSearches += dSearches;
      totalCopies += dCopies;
      totalSearchDurationMs += dDurMs;
      totalTimedSearches += dTimed;
      totalTabsCount += dTabs;
      totalSlowEvents += dSlow;
      dailyRows.push({
        dateKey: dk,
        activeSec: dActive,
        searchSec: dSearch,
        configSec: dConfig,
        restSec: dRest,
        gamesPlayed: dGames,
        searches: dSearches,
        copies: dCopies,
        avgSearchDurationMs: dTimed > 0 ? Math.round(dDurMs / dTimed) : 0,
        timedSearches: dTimed,
        tabsCount: dTabs,
        slowEvents: dSlow,
        avgPerTabMs: dTabs > 0 ? Math.round(dDurMs / dTabs) : 0,
        zonesCount: dayZoneCount,
        days1NCount: day1N.size,
        days2NCount: day2N.size
      });
    }
  }

  const shareDenomSec = filterZoneKey ? periodTotalActiveSec : totalActiveSec;
  const zonesBreakdown = Array.from(zoneAggMap.values()).map(z => {
    const zAvgMs = z.timedSearches > 0 ? Math.round(z.searchDurationMs / z.timedSearches) : 0;
    const zAvgPerTabMs = z.tabsCount > 0 ? Math.round(z.searchDurationMs / z.tabsCount) : 0;
    return {
      key: z.key,
      label: z.label,
      activeSec: z.activeSec,
      activeSharePct: shareDenomSec > 0 ? Math.round((z.activeSec / shareDenomSec) * 100) : 0,
      searches: z.searches,
      copies: z.copies,
      searchDurationMs: z.searchDurationMs,
      timedSearches: z.timedSearches,
      tabsCount: z.tabsCount,
      slowEvents: z.slowEvents,
      avgSearchDurationMs: zAvgMs,
      avgPerTabMs: zAvgPerTabMs,
      bookingHealth: classifyBookingNetworkHealth(zAvgPerTabMs, z.slowEvents, z.timedSearches, zAvgMs),
      minSearchDurationMs: z.minSearchDurationMs,
      maxSearchDurationMs: z.maxSearchDurationMs,
      days1NCount: z.dates1N.size,
      days2NCount: z.dates2N.size,
      daysUniqueCount: z.datesUnion.size
    };
  }).sort((a, b) => (b.activeSec - a.activeSec) || (b.searches - a.searches) || (b.copies - a.copies) || a.label.localeCompare(b.label));

  const avgSearchDurationMs = totalTimedSearches > 0 ? Math.round(totalSearchDurationMs / totalTimedSearches) : 0;
  const avgPerTabMs = totalTabsCount > 0 ? Math.round(totalSearchDurationMs / totalTabsCount) : 0;
  const bookingHealth = classifyBookingNetworkHealth(avgPerTabMs, totalSlowEvents, totalTimedSearches, avgSearchDurationMs);
  const copiesPerHour = (totalActiveSec >= 300 && totalCopies > 0)
    ? Math.round(((totalCopies * 3600) / totalActiveSec) * 10) / 10
    : 0;
  const estimatedWaitSec = Math.round(totalSearchDurationMs / 1000);
  const estimatedSlowExtraSec = (totalTabsCount > 0 && avgPerTabMs > 3200)
    ? Math.round(((avgPerTabMs - 3000) * totalTabsCount) / 1000)
    : 0;

  return {
    period: validPeriod,
    dateFrom,
    dateTo,
    specificDate,
    zoneKey: filterZoneKey,
    zoneLabel: filterZoneKey ? (allZonesMap.get(filterZoneKey) || rawFilterZone) : "",
    availableZones,
    availableDates,
    activityByDate,
    activeDaysCount: dailyRows.length,
    periodTotalActiveSec,
    totalActiveSec,
    totalSearchSec,
    totalConfigSec,
    totalRestSec,
    totalGamesPlayed,
    activeSharePct: filterZoneKey && periodTotalActiveSec > 0 ? Math.round((totalActiveSec / periodTotalActiveSec) * 100) : (totalActiveSec > 0 ? 100 : 0),
    totalSearches,
    totalCopies,
    copiesPerHour,
    totalSearchDurationMs,
    timedSearches: totalTimedSearches,
    totalTabsCount,
    totalSlowEvents,
    avgSearchDurationMs,
    avgPerTabMs,
    bookingHealth,
    estimatedWaitSec,
    estimatedSlowExtraSec,
    minSearchDurationMs: globalMinDurationMs,
    maxSearchDurationMs: globalMaxDurationMs,
    distinctZonesCount: zonesBreakdown.length,
    distinctDates1NCount: globalDates1N.size,
    distinctDates2NCount: globalDates2N.size,
    distinctCalendarDaysCount: globalDatesUnion.size,
    zonesBreakdown,
    dailyRows
  };
}

function formatDurationMsCompact(msVal) {
  const ms = Math.round(Number(msVal) || 0);
  if (ms <= 0) return "—";
  if (ms < 1000) return `${ms} ms`;
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${totalSec.toFixed(1)} s`;
  const mins = Math.floor(totalSec / 60);
  const remSec = Math.round(totalSec % 60);
  return remSec > 0 ? `${mins}m ${remSec}s` : `${mins}m`;
}

function formatDurationShort(totalSec, lang = "es") {
  const sec = Math.max(0, Math.round(Number(totalSec) || 0));
  const totalMin = Math.floor(sec / 60);
  if (totalMin === 0 && sec > 0) return "<1m";
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs <= 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function escapeSafeCsvCell(val) {
  let s = String(val === null || val === undefined ? "" : val).replace(/[\r\n\t]+/g, " ");
  if (/^[\s\u0000-\u001F\u200B-\u200D\uFEFF]*[=+\-@|]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",;\r\n]/.test(s)) {
    return `"${s.replace(/"/g, "\"\"")}"`;
  }
  return s;
}

function formatPeriodLabelForCsv(period, isEn) {
  const mapEs = { today: "Hoy", "7d": "7 días", "30d": "30 días", month: "Este mes", all: "Todo" };
  const mapEn = { today: "Today", "7d": "7 days", "30d": "30 days", month: "This month", all: "All time" };
  const map = isEn ? mapEn : mapEs;
  return map[period] || (isEn ? "Today" : "Hoy");
}

function buildWorkStatsNaturalReport(agg, lang = "es") {
  const isEn = lang === "en";
  const periodLabel = (agg?.dateFrom && agg?.dateTo)
    ? (agg.dateFrom === agg.dateTo
      ? formatIsoDateDisplay(agg.dateFrom, lang)
      : `${formatIsoDateDisplay(agg.dateFrom, lang)} – ${formatIsoDateDisplay(agg.dateTo, lang)}`)
    : (agg?.specificDate
      ? formatIsoDateDisplay(agg.specificDate, lang)
      : formatPeriodLabelForCsv(agg?.period || "today", isEn));
  const scopeTitle = agg?.zoneLabel
    ? `${periodLabel} · ${agg.zoneLabel}`
    : periodLabel;
  const header = isEn
    ? `Activity Report — PriceRadar Pro (${scopeTitle})`
    : `Informe Estadístico — Precios Radar Pro (${scopeTitle})`;

  const totalSearches = Number(agg?.totalSearches) || 0;
  const totalCopies = Number(agg?.totalCopies) || 0;
  const totalActiveSec = Number(agg?.totalActiveSec) || 0;
  const totalSearchSec = Number(agg?.totalSearchSec) || 0;
  const totalConfigSec = Number(agg?.totalConfigSec) || 0;
  const totalRestSec = Number(agg?.totalRestSec) || 0;
  const totalGames = Number(agg?.totalGamesPlayed) || 0;
  const zonesCount = Number(agg?.distinctZonesCount) || 0;
  const daysUnique = Number(agg?.distinctCalendarDaysCount) || 0;
  const copiesPerHour = Number(agg?.copiesPerHour) || 0;
  const avgDurMs = Number(agg?.avgSearchDurationMs) || 0;
  const avgPerTabMs = Number(agg?.avgPerTabMs) || 0;
  const waitSec = Number(agg?.estimatedWaitSec) || 0;
  const extraSlowSec = Number(agg?.estimatedSlowExtraSec) || 0;
  const slowEvents = Number(agg?.totalSlowEvents) || 0;
  const health = agg?.bookingHealth || { level: "none", avgPerTabMs: 0, slowRatioPct: 0, isLegacyEstimate: false };
  const healthLevel = health.level || "none";

  const hasData = totalActiveSec > 0 || totalSearches > 0 || totalCopies > 0 || totalRestSec > 0;
  if (!hasData) {
    const emptyMsg = isEn
      ? "No activity recorded for this filter yet. As you update dates or copy rates, a plain-language summary of your pace and Booking.com loading speed will appear here."
      : "Todavía no hay actividad registrada en este filtro. A medida que cambies fechas o copies precios, aquí verás una explicación clara de tu ritmo y la velocidad de Booking.com.";
    return { hasData: false, healthLevel: "none", headline: emptyMsg, paragraphs: [emptyMsg], fullText: `${header}\n\n${emptyMsg}` };
  }

  const paragraphs = [];
  const activeStr = formatDurationShort(totalActiveSec, lang);
  const splitParts = [];
  if (totalSearchSec > 0 && totalConfigSec > 0) {
    splitParts.push(
      isEn
        ? `${formatDurationShort(totalSearchSec, lang)} searching and ${formatDurationShort(totalConfigSec, lang)} configuring`
        : `${formatDurationShort(totalSearchSec, lang)} en búsquedas y ${formatDurationShort(totalConfigSec, lang)} en configuración`
    );
  }
  const splitSuffix = splitParts.length > 0 ? ` (${splitParts[0]})` : "";
  const paceSuffix = copiesPerHour > 0
    ? (isEn ? `, at an average pace of ${copiesPerHour} columns per hour` : `, a un ritmo medio de ${String(copiesPerHour).replace(".", ",")} columnas por hora`)
    : "";
  paragraphs.push(
    isEn
      ? `Activity & pace: You stayed active for ${activeStr}${splitSuffix}, completing ${totalSearches} searches across ${zonesCount} zone(s) and ${daysUnique} calendar day(s). You copied ${totalCopies} rate column(s)${paceSuffix}.`
      : `Actividad y ritmo: Trabajaste ${activeStr}${splitSuffix}, realizando ${totalSearches} búsquedas en ${zonesCount} zona(s) y ${daysUnique} día(s) calendario. Copiaste ${totalCopies} columna(s) de precios${paceSuffix}.`
  );

  if (healthLevel !== "none") {
    const avgSecStr = formatDurationMsCompact(avgDurMs);
    const perTabSecStr = avgPerTabMs > 0 ? formatDurationMsCompact(avgPerTabMs) : "";
    const waitStr = formatDurationShort(waitSec, lang);
    if (health.isLegacyEstimate) {
      const legacyLabel = healthLevel === "slow"
        ? (isEn ? "slow/heavy" : "lento o pesado")
        : (healthLevel === "moderate" ? (isEn ? "slightly heavy" : "algo pesado") : (isEn ? "smooth" : "fluido"));
      paragraphs.push(
        isEn
          ? `Booking.com & network speed: Average load time was ${avgSecStr} per update (${legacyLabel} estimate based on total wait of ${waitStr}). Larger zones with more tabs take proportionally longer; exact per-tab speed will sharpen automatically on your next searches.`
          : `Velocidad de Booking.com y red: Cada búsqueda tardó una media de ${avgSecStr} (ritmo estimado ${legacyLabel}, sumando ${waitStr} de espera). Ten en cuenta que las zonas con más pestañas tardan proporcionalmente más; en tus próximas búsquedas verás la velocidad exacta por pestaña.`
      );
    } else {
      const speedLabel = healthLevel === "slow"
        ? (isEn ? "slow/heavy (likely Booking.com or VPN instability)" : "lento o pesado (posible carga de Booking.com o VPN inestable)")
        : (healthLevel === "moderate"
          ? (isEn ? "moderately heavy" : "algo pesado")
          : (isEn ? "smooth and fast" : "fluido y rápido"));
      const slowPart = slowEvents > 0
        ? (isEn ? ` ${slowEvents} delayed load(s) were detected without dropping tabs.` : ` Se detectaron ${slowEvents} carga(s) demorada(s) sin cortar tus pestañas.`)
        : "";
      const extraPart = extraSlowSec >= 60
        ? (isEn ? ` Slowness added roughly ${formatDurationShort(extraSlowSec, lang)} compared to a smooth ~3 s/tab pace.` : ` La lentitud externa añadió unos ${formatDurationShort(extraSlowSec, lang)} respecto a un ritmo fluido de ~3 s por pestaña.`)
        : "";
      paragraphs.push(
        isEn
          ? `Booking.com & network speed: Loading felt ${speedLabel}, averaging ${perTabSecStr} per tab (${avgSecStr} per group update, ${waitStr} total wait). Remember that zones with more tabs scale proportionally with Booking.com speed.${slowPart}${extraPart}`
          : `Velocidad de Booking.com y red: La respuesta fue ${speedLabel}, con una media de ${perTabSecStr} por pestaña (${avgSecStr} por búsqueda completa, ${waitStr} de espera acumulada). Las zonas con más pestañas dependen proporcionalmente de la rapidez de Booking.com.${slowPart}${extraPart}`
      );
    }
  }

  const zones = Array.isArray(agg?.zonesBreakdown) ? agg.zonesBreakdown : [];
  if (zones.length > 0 && !agg?.zoneKey) {
    const topZone = zones[0];
    const timedZones = zones.filter(z => (z.timedSearches || 0) > 0);
    if (timedZones.length >= 2) {
      const metricOf = (z) => (z.avgPerTabMs > 0 ? z.avgPerTabMs : z.avgSearchDurationMs);
      const sortedBySpeed = [...timedZones].sort((a, b) => metricOf(a) - metricOf(b));
      const fastest = sortedBySpeed[0];
      const slowest = sortedBySpeed[sortedBySpeed.length - 1];
      const fVal = fastest.avgPerTabMs > 0 ? `${formatDurationMsCompact(fastest.avgPerTabMs)}/p` : formatDurationMsCompact(fastest.avgSearchDurationMs);
      const sVal = slowest.avgPerTabMs > 0 ? `${formatDurationMsCompact(slowest.avgPerTabMs)}/p` : formatDurationMsCompact(slowest.avgSearchDurationMs);
      paragraphs.push(
        isEn
          ? `Zones breakdown: "${topZone.label}" took the most active time (${formatDurationShort(topZone.activeSec, lang)}, ${topZone.searches} searches). Fastest response was "${fastest.label}" (${fVal}), while "${slowest.label}" was the heaviest (${sVal}).`
          : `Desglose por zonas: «${topZone.label}» absorbió más tiempo (${formatDurationShort(topZone.activeSec, lang)}, ${topZone.searches} búsquedas). La más ágil fue «${fastest.label}» (${fVal}) y la más pesada fue «${slowest.label}» (${sVal}).`
      );
    } else {
      paragraphs.push(
        isEn
          ? `Zones breakdown: Most activity focused on "${topZone.label}" (${formatDurationShort(topZone.activeSec, lang)}, ${topZone.searches} searches, ${topZone.copies} copies).`
          : `Desglose por zonas: La mayor actividad se concentró en «${topZone.label}» (${formatDurationShort(topZone.activeSec, lang)}, ${topZone.searches} búsquedas, ${topZone.copies} copias).`
      );
    }
  }

  if (totalRestSec > 0) {
    const gamesNote = totalGames > 0
      ? (isEn ? ` (${totalGames} mini-game round(s))` : ` (${totalGames} partida(s) de minijuego)`)
      : "";
    paragraphs.push(
      isEn
        ? `Breaks & wellbeing: You logged ${formatDurationShort(totalRestSec, lang)} of rest${gamesNote}—great job pacing your session.`
        : `Descansos y bienestar: Registraste ${formatDurationShort(totalRestSec, lang)} de pausa${gamesNote}. Buen ritmo de descanso.`
    );
  } else if (totalActiveSec >= 3000) {
    paragraphs.push(
      isEn
        ? `Breaks & wellbeing: You worked ${activeStr} without logged breaks. Taking a short pause every 50 minutes helps keep pricing decisions sharp.`
        : `Descansos y bienestar: Llevas ${activeStr} sin pausas registradas. Hacer un pequeño descanso cada 50 minutos ayuda a mantener la claridad al revisar tarifas.`
    );
  }

  return {
    hasData: true,
    healthLevel,
    headline: paragraphs[0],
    paragraphs,
    fullText: `${header}\n\n${paragraphs.join("\n\n")}`
  };
}

function buildWorkStatsCsv(aggData, lang = "es") {
  const isEn = lang === "en";
  const lines = [];
  const pushRow = (cols) => lines.push(cols.map(escapeSafeCsvCell).join(";"));

  const periodOrDateLbl = (aggData?.dateFrom && aggData?.dateTo)
    ? (aggData.dateFrom === aggData.dateTo
      ? formatIsoDateDisplay(aggData.dateFrom, lang)
      : `${formatIsoDateDisplay(aggData.dateFrom, lang)} – ${formatIsoDateDisplay(aggData.dateTo, lang)}`)
    : (aggData?.specificDate
      ? formatIsoDateDisplay(aggData.specificDate, lang)
      : formatPeriodLabelForCsv(aggData?.period || "today", isEn));
  const zoneFilterLbl = aggData?.zoneLabel || (isEn ? "All zones" : "Todas las zonas");

  pushRow([
    isEn ? "Period / Date Filter" : "Filtro Periodo / Fecha",
    periodOrDateLbl,
    isEn ? "Zone Filter" : "Filtro Zona",
    zoneFilterLbl
  ]);
  pushRow([
    isEn ? "Active Time" : "Tiempo activo",
    formatDurationShort(aggData?.totalActiveSec || 0, lang),
    isEn ? "Search Time" : "Tiempo búsquedas",
    formatDurationShort(aggData?.totalSearchSec || 0, lang),
    isEn ? "Config Time" : "Tiempo configuración",
    formatDurationShort(aggData?.totalConfigSec || 0, lang),
    isEn ? "Rest / Games Time" : "Tiempo descanso / juegos",
    formatDurationShort(aggData?.totalRestSec || 0, lang),
    isEn ? "Games Played" : "Partidas jugadas",
    aggData?.totalGamesPlayed || 0,
    isEn ? "Avg Search Duration" : "Duración media búsqueda",
    formatDurationMsCompact(aggData?.avgSearchDurationMs || 0),
    isEn ? "Avg / Tab" : "Media / pestaña",
    formatDurationMsCompact(aggData?.avgPerTabMs || 0),
    isEn ? "Booking / Net" : "Booking / Red",
    aggData?.bookingHealth?.level || "none",
    isEn ? "Fastest" : "Mínima",
    formatDurationMsCompact(aggData?.minSearchDurationMs || 0),
    isEn ? "Slowest" : "Máxima",
    formatDurationMsCompact(aggData?.maxSearchDurationMs || 0),
    isEn ? "Total Searches" : "Búsquedas totales",
    aggData?.totalSearches || 0,
    isEn ? "Zones Worked" : "Zonas buscadas",
    aggData?.distinctZonesCount || 0,
    isEn ? "Unique Calendar Days" : "Días calendario consultados",
    aggData?.distinctCalendarDaysCount || 0,
    isEn ? "Copied Columns" : "Columnas copiadas",
    aggData?.totalCopies || 0
  ]);
  lines.push("");

  pushRow([
    isEn ? "Zone" : "Zona",
    isEn ? "Active Time (s)" : "Tiempo activo (s)",
    isEn ? "Active Time" : "Tiempo activo",
    isEn ? "Avg Duration (s)" : "Media (s)",
    isEn ? "Avg / Tab (s)" : "Media / pestaña (s)",
    isEn ? "Booking / Net" : "Booking / Red",
    isEn ? "Min Duration (s)" : "Mín (s)",
    isEn ? "Max Duration (s)" : "Máx (s)",
    isEn ? "Searches" : "Búsquedas",
    isEn ? "Copies" : "Copias",
    isEn ? "1N Days" : "Días 1N",
    isEn ? "2N Days" : "Días 2N"
  ]);
  for (const z of (aggData?.zonesBreakdown || [])) {
    pushRow([
      z.label,
      z.activeSec || 0,
      formatDurationShort(z.activeSec || 0, lang),
      z.avgSearchDurationMs > 0 ? (z.avgSearchDurationMs / 1000).toFixed(2) : "",
      z.avgPerTabMs > 0 ? (z.avgPerTabMs / 1000).toFixed(2) : "",
      z.bookingHealth?.level || "none",
      z.minSearchDurationMs > 0 ? (z.minSearchDurationMs / 1000).toFixed(2) : "",
      z.maxSearchDurationMs > 0 ? (z.maxSearchDurationMs / 1000).toFixed(2) : "",
      z.searches,
      z.copies,
      z.days1NCount,
      z.days2NCount
    ]);
  }
  lines.push("");

  pushRow([
    isEn ? "Date" : "Fecha",
    isEn ? "Active Time" : "Tiempo activo",
    isEn ? "Search Time" : "Búsquedas (tiempo)",
    isEn ? "Config Time" : "Configuración",
    isEn ? "Rest Time" : "Descanso",
    isEn ? "Games" : "Partidas",
    isEn ? "Avg Duration (s)" : "Media (s)",
    isEn ? "Zones" : "Zonas",
    isEn ? "Searches" : "Búsquedas",
    isEn ? "1N Days" : "Días 1N",
    isEn ? "2N Days" : "Días 2N",
    isEn ? "Copies" : "Copias"
  ]);
  for (const d of (aggData?.dailyRows || [])) {
    pushRow([
      d.dateKey,
      formatDurationShort(d.activeSec, lang),
      formatDurationShort(d.searchSec || 0, lang),
      formatDurationShort(d.configSec || 0, lang),
      formatDurationShort(d.restSec || 0, lang),
      d.gamesPlayed || 0,
      d.avgSearchDurationMs > 0 ? (d.avgSearchDurationMs / 1000).toFixed(2) : "",
      d.zonesCount,
      d.searches,
      d.days1NCount,
      d.days2NCount,
      d.copies
    ]);
  }

  return "\uFEFF" + lines.join("\r\n");
}

// ============================================================================
// BIENVENIDA DE INICIO DE MES (1 VEZ POR MES · 96 MENSAJES ES + 96 EN)
// ============================================================================
const MONTHLY_WELCOME_KEY = "brpMonthlyWelcomeState";
const MONTHLY_WELCOME_BUCKETS = ["yesterday_busy", "week_busy", "yesterday_rest", "balanced_cheerful"];

const MONTHLY_WELCOME_MONTH_NAMES = {
  es: {
    1: "Enero", 2: "Febrero", 3: "Marzo", 4: "Abril",
    5: "Mayo", 6: "Junio", 7: "Julio", 8: "Agosto",
    9: "Septiembre", 10: "Octubre", 11: "Noviembre", 12: "Diciembre"
  },
  en: {
    1: "January", 2: "February", 3: "March", 4: "April",
    5: "May", 6: "June", 7: "July", 8: "August",
    9: "September", 10: "October", 11: "November", 12: "December"
  }
};

const MONTHLY_WELCOME_TITLE_EMOJI = {
  1: "🥂", 2: "🎭", 3: "🌱", 4: "🌤️", 5: "🌼", 6: "☀️",
  7: "🏖️", 8: "🍉", 9: "🍂", 10: "🎃", 11: "🍁", 12: "🎄"
};

// 12 meses × 4 estados de actividad × 2 variaciones = 96 mensajes únicos por idioma (ES y EN)
const MONTHLY_WELCOME_MESSAGES = {
  es: {
    1: {
      yesterday_busy: [
        "🥂 ¡Feliz Año Nuevo! Ayer cerraste a todo ritmo; hoy toca empezar enero con calma, café en mano y un merecido respiro.",
        "🎉 ¡Bienvenido a enero! Con el maratón que te pegaste ayer, tus tarifas pueden esperar unos minutos mientras celebras el buen trabajo."
      ],
      week_busy: [
        "✨ ¡Feliz Año Nuevo! Vienes de una semana muy intensa y lo estás haciendo genial. Sigue así, pero recuerda brindarte pausas.",
        "🎆 ¡Arranca enero! Tu última semana fue digna de aplauso: qué constancia. Un paso a la vez este nuevo año."
      ],
      yesterday_rest: [
        "🥳 ¡Feliz Año Nuevo! Qué bueno descansar antes de iniciar enero; hoy las tarifas salen con la mente despejada.",
        "🌟 ¡Hola, enero! Desconectar ayer fue un acierto total. Empiezas el año con baterías al 100 %."
      ],
      balanced_cheerful: [
        "🥂 ¡Feliz Año Nuevo! Que enero traiga buenas reservas, pocos imprevistos y cero peleas con el Excel.",
        "🎊 ¡Estrenando enero! Primer objetivo del año: buenos precios, buen humor y café siempre caliente."
      ]
    },
    2: {
      yesterday_busy: [
        "🎭 ¡Bienvenido a febrero! Ayer le diste durísimo; hoy ve a tu ritmo y que el descanso sea parte del plan.",
        "🏖️ ¡Hola, febrero! Tras la jornada intensa de ayer, te mereces una pausa. Ojalá pronto caiga una escapada de playa o carnavales."
      ],
      week_busy: [
        "🎉 ¡Arranca febrero! Vienes de una semana muy movida y lo estás haciendo muy bien. Sigue así y date un gusto en carnavales.",
        "🌊 ¡Feliz febrero! Qué semana tan productiva te marcaste. Respira hondo, que la constancia ya está dando frutos."
      ],
      yesterday_rest: [
        "😎 ¡Bienvenido a febrero! Qué bien sienta descansar antes de abrir el mes. Mes corto, energía de sobra.",
        "🏖️ ¡Hola, febrero! Se nota ese respiro previo. ¡Ojalá puedas disfrutar de la playa o de unos buenos carnavales!"
      ],
      balanced_cheerful: [
        "🎭 ¡Llegó febrero! El mes más corto del año, así que a aprovechar sus escapadas, sus carnavales y las buenas tarifas.",
        "💛 ¡Hola, febrero! Que este mes traiga ocupación alegre, clientes simpáticos y algún ratito libre frente al mar."
      ]
    },
    3: {
      yesterday_busy: [
        "🌱 ¡Bienvenido a marzo! Ayer te dejaste la piel en las búsquedas; hoy tómatelo suave y deja que la primavera te dé aire.",
        "🌸 ¡Arranca marzo! Después del ritmo de ayer, un respiro viene de maravilla antes de revisar la nueva tanda de fechas."
      ],
      week_busy: [
        "🌼 ¡Feliz marzo! Qué semanaza llevas: lo estás haciendo muy bien, sigue así pero cuida también tus descansos.",
        "☀️ ¡Hola, marzo! Tu constancia de los últimos días es de diez. Ya se siente el buen tiempo y tu ritmo lo acompaña."
      ],
      yesterday_rest: [
        "🌿 ¡Bienvenido a marzo! Qué buena idea descansar ayer antes de empezar el mes. Así da gusto abrir el panel.",
        "🦋 ¡Arranca marzo! Con la pausa de ayer entras fresquísimo para planificar la primavera con buen ojo."
      ],
      balanced_cheerful: [
        "🌷 ¡Llegó marzo! Florecen las escapadas y ojalá florezcan también las reservas sin necesidad de trasnochar.",
        "😄 ¡Hola, marzo! Cambia la estación, suben las ganas de viajar y tú ya llevas ventaja teniendo todo ordenado."
      ]
    },
    4: {
      yesterday_busy: [
        "🌤️ ¡Bienvenido a abril! Ayer cerraste con una jornada potente; hoy respira hondo y ve sin prisas.",
        "🐣 ¡Arranca abril! Si ayer fue día de mucha faena, hoy tienes permiso oficial para estirar las piernas y tomar algo rico."
      ],
      week_busy: [
        "🌸 ¡Feliz abril! Llevas una semana muy intensa y lo estás haciendo excelente. Sigue así, y si toca Semana Santa o escapada, disfrútala.",
        "💪 ¡Hola, abril! Qué ritmo tan sólido trajiste esta última semana. Que el esfuerzo te deje pronto un buen premio y descanso."
      ],
      yesterday_rest: [
        "☁️ ¡Bienvenido a abril! Qué gusto arrancar el mes después de un día tranquilo. Mente clara, decisiones fáciles.",
        "🍵 ¡Arranca abril! Ayer tocaste pausa y hoy seguro que ves las tarifas con mucha más frescura."
      ],
      balanced_cheerful: [
        "🌦️ ¡Llegó abril! Dicen que «en abril, aguas mil», pero ojalá para tus alojamientos sean mil reservas bien pagadas.",
        "😄 ¡Hola, abril! Entre días de sol y escapadas, que este mes te salga redondo y muy entretenido."
      ]
    },
    5: {
      yesterday_busy: [
        "🌼 ¡Bienvenido a mayo! Ayer fue un día de mucho movimiento; hoy arranca despacito y cuida esa energía.",
        "☀️ ¡Arranca mayo! Gran trabajo el de ayer, aunque seguro que hoy agradeces un café largo antes de empezar."
      ],
      week_busy: [
        "🌻 ¡Feliz mayo! Vienes de una semana súper activa y lo estás haciendo muy bien. Sigue así, vas con viento a favor.",
        "🏆 ¡Hola, mayo! Qué semana tan completa te has marcado. Que los puentes y el buen tiempo te devuelvan ese esfuerzo."
      ],
      yesterday_rest: [
        "🐝 ¡Bienvenido a mayo! Qué acierto descansar antes de abrir este mes. Todo listo para aprovechar el buen tiempo.",
        "🌿 ¡Arranca mayo! Entrar descansado a un mes lleno de escapadas es jugar con ventaja."
      ],
      balanced_cheerful: [
        "🌸 ¡Llegó mayo! Días largos, terrazas abiertas y viajeros buscando sol. ¡A disfrutar del mes!",
        "😜 ¡Hola, mayo! Que suban las ganas de puente y que las tarifas se ajusten casi solas."
      ]
    },
    6: {
      yesterday_busy: [
        "☀️ ¡Bienvenido a junio! Ayer le metiste un buen empujón; hoy empieza tranquilo, que el verano es largo.",
        "🍦 ¡Arranca junio! Tras el sprint de ayer, merece la pena respirar antes de entrar en modo verano."
      ],
      week_busy: [
        "🔥 ¡Feliz junio! Qué semana tan movida sacaste adelante. Lo estás haciendo genial, sigue así sin olvidarte de descansar.",
        "🌴 ¡Hola, junio! Tu constancia de la semana pasada brilla más que el sol de mediodía. ¡Buen arranque de temporada!"
      ],
      yesterday_rest: [
        "😎 ¡Bienvenido a junio! Qué bien sentó descansar ayer antes de recibir el verano. Ahora sí, con energía renovada.",
        "🍹 ¡Arranca junio! Pausa hecha, sol asomando y calendario listo. Un plan difícil de mejorar."
      ],
      balanced_cheerful: [
        "🌞 ¡Llegó junio! Oficialmente empieza la temporada de sandalias, helados y revisar precios de verano con calma.",
        "😄 ¡Hola, junio! Ojalá este mes te deje tantos buenos ratos al aire libre como reservas confirmadas."
      ]
    },
    7: {
      yesterday_busy: [
        "🏖️ ¡Bienvenido a julio! Ayer trabajaste a tope; hoy hidrátate bien, ve con calma y date un descanso real.",
        "🧊 ¡Arranca julio! Después de la maratón de ayer, toca recordar que un buen café frío también es productividad."
      ],
      week_busy: [
        "🌊 ¡Feliz julio! Vienes de una semana muy fuerte y lo estás haciendo de diez. Sigue así, ¡menudo ritmo de temporada alta!",
        "🏆 ¡Hola, julio! Una semana entera dándolo todo merece aplauso. Recuerda bajar el ritmo cuando el cuerpo lo pida."
      ],
      yesterday_rest: [
        "🕶️ ¡Bienvenido a julio! Qué lujo empezar un mes de verano después de descansar ayer. Vas imparable y fresco.",
        "🍉 ¡Arranca julio! Desconectar ayer te vino de perlas. Hoy te esperan buenas vibras y cero agobios."
      ],
      balanced_cheerful: [
        "🏖️ ¡Llegó julio! Temporada alta, sol a tope y viajeros buscando playa: ¡que te salga un mes refrescante y rentable!",
        "😜 ¡Hola, julio! Si hoy hace calor, al menos que tus precios estén bien fresquitos frente a la competencia."
      ]
    },
    8: {
      yesterday_busy: [
        "🍉 ¡Bienvenido a agosto! Ayer estuviste súper ocupado; hoy tómate un respiro extra antes de seguir ajustando fechas.",
        "🌅 ¡Arranca agosto! Con el esfuerzo de ayer, hoy mereces un ritmo más playero y cero prisas."
      ],
      week_busy: [
        "🏝️ ¡Feliz agosto! Qué semana tan exigente has llevado y qué bien la estás sacando. Sigue así y date un buen premio al terminar.",
        "☀️ ¡Hola, agosto! En pleno verano y tú con esa constancia de campeón. ¡No olvides disfrutar también tú del mes!"
      ],
      yesterday_rest: [
        "🩴 ¡Bienvenido a agosto! Qué maravilla descansar ayer antes de encarar el mes estrella del verano.",
        "🍹 ¡Arranca agosto! Llegas con las pilas cargadas y la cabeza despejada. ¡Ojalá también te caiga un ratito de playa!"
      ],
      balanced_cheerful: [
        "🏖️ ¡Llegó agosto! Que suba la ocupación como sube el termómetro, pero sin que se nos derrita el café.",
        "😄 ¡Hola, agosto! Mitad de verano, buenas vibras y ojalá un montón de tardes libres con brisa fresca."
      ]
    },
    9: {
      yesterday_busy: [
        "🍂 ¡Bienvenido a septiembre! Ayer cerraste agosto con mucho trabajo; hoy entra suave a la nueva etapa.",
        "☕ ¡Arranca septiembre! Tras la tralla de ayer, date un margen antes de retomar la rutina de tarifas."
      ],
      week_busy: [
        "📚 ¡Feliz septiembre! Vienes de una semana intensa y lo estás haciendo muy bien. Sigue así, la constancia siempre paga.",
        "🚀 ¡Hola, septiembre! Qué manera tan sólida de llegar al nuevo curso. Mantén ese ritmo… y también tus pausas."
      ],
      yesterday_rest: [
        "🌤️ ¡Bienvenido a septiembre! Qué gusto volver con un día de descanso previo. Se nota que las ideas fluyen mejor.",
        "🎒 ¡Arranca septiembre! Energías renovadas, escritorio limpio y todo listo para un mes muy equilibrado."
      ],
      balanced_cheerful: [
        "🍁 ¡Llegó septiembre! El verdadero «año nuevo» para muchos: nuevos planes, buenas escapadas y cero drama.",
        "😄 ¡Hola, septiembre! Menos calor, viajeros tranquilos y un buen café que vuelve a apetecer calentito."
      ]
    },
    10: {
      yesterday_busy: [
        "🎃 ¡Bienvenido a octubre! Ayer fue una jornada intensa; hoy arranca sin sustos y a paso tranquilo.",
        "🍵 ¡Arranca octubre! Después del esfuerzo de ayer, hoy toca mimarse un poco y disfrutar el inicio de mes."
      ],
      week_busy: [
        "🍁 ¡Feliz octubre! Qué semanón te marcaste: lo estás haciendo genial. Sigue así y ve a por un octubre redondo.",
        "🔥 ¡Hola, octubre! Tu ritmo de estos días no da miedo, da admiración. Recuerda reservar huecos para descansar."
      ],
      yesterday_rest: [
        "🌙 ¡Bienvenido a octubre! Qué buena pausa te diste ayer. Arrancas este mes de otoño con total claridad.",
        "🧣 ¡Arranca octubre! Descansar antes de empezar siempre es buena estrategia. Hoy todo sale más fácil."
      ],
      balanced_cheerful: [
        "🎃 ¡Llegó octubre! Esperemos que los únicos sustos del mes sean por Halloween y nunca por olvidar guardar una copia.",
        "🍂 ¡Hola, octubre! Tarde fresca, puentes a la vista y buen momento para escapadas rurales."
      ]
    },
    11: {
      yesterday_busy: [
        "🍁 ¡Bienvenido a noviembre! Ayer estuviste muy atareado; hoy respira hondo y ve paso a paso.",
        "☕ ¡Arranca noviembre! Qué buen cierre de mes hiciste ayer. Hoy toca chocolate caliente, calma y buen ritmo."
      ],
      week_busy: [
        "💪 ¡Feliz noviembre! Vienes de una semana muy trabajada y lo estás haciendo fenomenal. Sigue así, la recta final del año ya se ve.",
        "⭐ ¡Hola, noviembre! Tu constancia de los últimos días habla sola. Buen momento para seguir afinando con cabeza fría."
      ],
      yesterday_rest: [
        "🌧️ ¡Bienvenido a noviembre! Qué acierto descansar ayer antes de empezar el mes. Así da gusto trabajar.",
        "🛋️ ¡Arranca noviembre! Llegas fresquito a uno de los meses más estratégicos del año. ¡A por ello!"
      ],
      balanced_cheerful: [
        "🍂 ¡Llegó noviembre! Temporada tranquila para pensar en grande, ajustar con calma y disfrutar de una buena manta.",
        "😄 ¡Hola, noviembre! Que no te despisten las nubes: un buen puente de noviembre vale oro."
      ]
    },
    12: {
      yesterday_busy: [
        "🎄 ¡Bienvenido a diciembre! Ayer diste el máximo; hoy empieza el último mes del año con calma y una sonrisa.",
        "🎁 ¡Arranca diciembre! Tras la intensidad de ayer, te ganaste un buen descanso y algo dulce para celebrar."
      ],
      week_busy: [
        "✨ ¡Feliz diciembre! Vienes de una semana muy exigente y lo estás haciendo increíble. Sigue así para cerrar el año por todo lo alto.",
        "🥂 ¡Hola, diciembre! Qué cierre de año tan constante llevas. Recuerda guardar tiempo para familia, amigos y celebrar."
      ],
      yesterday_rest: [
        "❄️ ¡Bienvenido a diciembre! Qué buena recarga hiciste ayer antes del último capítulo del año. ¡Energía al máximo!",
        "🎅 ¡Arranca diciembre! Llegas descansado a la época más alegre del calendario. Que sea un mes inolvidable."
      ],
      balanced_cheerful: [
        "🎄 ¡Llegó diciembre! Luces, sobremesas largas y cierre de año en marcha. ¡Que venga cargado de alegría y buenas reservas!",
        "😄 ¡Hola, diciembre! Prometemos no cantarte villancicos… pero sí ayudarte a cerrar el año con tus precios en orden."
      ]
    }
  },
  en: {
    1: {
      yesterday_busy: [
        "🥂 Happy New Year! You closed yesterday at full speed—start January gently with a warm cup and a well-earned breather.",
        "🎉 Welcome to January! After yesterday's sprint, your rates can wait a moment while you celebrate a strong finish."
      ],
      week_busy: [
        "✨ Happy New Year! You're coming off a very busy week and doing an awesome job. Keep it up—and remember to take breaks.",
        "🎆 Hello, January! Your consistency over the past week deserves applause. One steady step at a time this year."
      ],
      yesterday_rest: [
        "🥳 Happy New Year! Taking yesterday off before starting January was a great move—sharp mind, fresh year.",
        "🌟 Welcome to January! You kicked off the year recharged and ready to roll at 100%."
      ],
      balanced_cheerful: [
        "🥂 Happy New Year! Wishing you smooth bookings, calm days, and zero spreadsheet headaches this January.",
        "🎊 Hello, January! First resolution of the year: smart prices, good vibes, and coffee that stays hot."
      ]
    },
    2: {
      yesterday_busy: [
        "🎭 Welcome to February! You put in serious effort yesterday—ease in today and let rest be part of the plan.",
        "🏖️ Hello, February! After yesterday's busy run, you deserve a breather. Hope a beach trip or carnival break is in sight."
      ],
      week_busy: [
        "🎉 Happy February! What a busy week you've just powered through—you're doing great. Keep going and treat yourself this carnival season.",
        "🌊 Hello, February! Your consistency lately is impressive. Take a deep breath; your steady work is paying off."
      ],
      yesterday_rest: [
        "😎 Welcome to February! Resting before opening a fresh month feels so good. Shortest month, plenty of energy.",
        "🏖️ Hello, February! That breather shows. Hope you get to enjoy some beach time or carnival fun!"
      ],
      balanced_cheerful: [
        "🎭 February is here! Short, sweet, and full of getaways—may it bring happy guests and great rates.",
        "💛 Hello, February! Wishing you upbeat occupancy, kind travelers, and a relaxing moment by the sea."
      ]
    },
    3: {
      yesterday_busy: [
        "🌱 Welcome to March! You gave it your all yesterday—take today gently and let spring energy carry you.",
        "🌸 Hello, March! After yesterday's pace, a quick pause before diving into new dates will feel great."
      ],
      week_busy: [
        "🌼 Happy March! You've had a packed week and you're crushing it. Keep it up, and protect your break time too.",
        "☀️ Hello, March! Ten out of ten for consistency this past week. Spring is coming and your momentum matches it."
      ],
      yesterday_rest: [
        "🌿 Welcome to March! Resting yesterday before kicking off the month was spot on. Great way to open the panel.",
        "🦋 Hello, March! Coming in fresh makes spring planning faster and much lighter."
      ],
      balanced_cheerful: [
        "🌷 March has arrived! Trips are blooming—here's to great bookings without late nights.",
        "😄 Hello, March! The season shifts, travel picks up, and everything is already neat and ready."
      ]
    },
    4: {
      yesterday_busy: [
        "🌤️ Welcome to April! Yesterday was a big push—breathe easy and start this month at your own pace.",
        "🐣 Hello, April! After yesterday's workload, consider yourself officially approved for a proper stretch and a treat."
      ],
      week_busy: [
        "🌸 Happy April! You're coming off an intense week and doing wonderfully. Keep it up—and enjoy any spring break ahead.",
        "💪 Hello, April! Solid rhythm all week long. May all that effort turn into smooth stays and downtime soon."
      ],
      yesterday_rest: [
        "☁️ Welcome to April! Nothing beats opening a new month after a quiet day off. Clear head, easy calls.",
        "🍵 Hello, April! Pausing yesterday keeps today's pricing choices crisp and calm."
      ],
      balanced_cheerful: [
        "🌦️ April is here! Forget showers—may this month bring a steady stream of well-priced bookings.",
        "😄 Hello, April! Sunny afternoons, weekend getaways, and a smooth, cheerful month ahead."
      ]
    },
    5: {
      yesterday_busy: [
        "🌼 Welcome to May! Yesterday kept you super busy—ease in softly and save your energy for the bright days ahead.",
        "☀️ Hello, May! Great effort yesterday; a slow morning coffee sounds well deserved before you begin."
      ],
      week_busy: [
        "🌻 Happy May! You've had a super active week and you're doing great. Keep riding that momentum!",
        "🏆 Hello, May! Impressive consistency all week. May warm weather and long weekends reward your hard work."
      ],
      yesterday_rest: [
        "🐝 Welcome to May! Resting before starting the month was a smart move. Ready to enjoy the warm stretch ahead.",
        "🌿 Hello, May! Starting refreshed in a getaway-packed month is always a head start."
      ],
      balanced_cheerful: [
        "🌸 May is here! Longer days, open patios, and travelers chasing sunshine—enjoy the ride!",
        "😜 Hello, May! Here's to fun weekends and rates that practically tune themselves."
      ]
    },
    6: {
      yesterday_busy: [
        "☀️ Welcome to June! You pushed hard yesterday—start smooth, because summer is a marathon, not a sprint.",
        "🍦 Hello, June! After yesterday's busy stretch, take a moment to catch your breath before summer kicks in."
      ],
      week_busy: [
        "🔥 Happy June! You powered through a busy week and nailed it. Keep going—just don't skip your breaks.",
        "🌴 Hello, June! Your consistency this past week shines brighter than the midday sun. Great start to the season!"
      ],
      yesterday_rest: [
        "😎 Welcome to June! Resting yesterday before summer kicked off felt great. Fresh energy unlocked.",
        "🍹 Hello, June! Batteries charged, sunshine peeking through, calendar ready. Hard to beat that setup."
      ],
      balanced_cheerful: [
        "🌞 June is here! Officially sandal season, ice cream season, and calm summer pricing season.",
        "😄 Hello, June! Wishing you as many happy hours outdoors as confirmed bookings."
      ]
    },
    7: {
      yesterday_busy: [
        "🏖️ Welcome to July! You worked hard yesterday—hydrate, take it steady, and carve out a real break today.",
        "🧊 Hello, July! After yesterday's run, friendly reminder that an iced coffee counts as productivity."
      ],
      week_busy: [
        "🌊 Happy July! What a strong week—you're doing amazing. Peak-season stamina right there!",
        "🏆 Hello, July! A full week of great focus deserves a cheer. Slow down whenever you need a breather."
      ],
      yesterday_rest: [
        "🕶️ Welcome to July! Starting peak summer after a restful day yesterday is pure gold.",
        "🍉 Hello, July! Disconnecting yesterday paid off. Good vibes and calm clicks ahead."
      ],
      balanced_cheerful: [
        "🏖️ July is here! High season, bright skies, and beach-bound guests—may it be breezy and profitable!",
        "😜 Hello, July! If it's hot outside, at least your rates can stay crisp against the competition."
      ]
    },
    8: {
      yesterday_busy: [
        "🍉 Welcome to August! Yesterday was packed—give yourself an extra breather before jumping into dates.",
        "🌅 Hello, August! After yesterday's hard work, you earned a slower, beachier pace today."
      ],
      week_busy: [
        "🏝️ Happy August! You handled a demanding week like a pro. Keep going—and reward yourself when you wrap up.",
        "☀️ Hello, August! Peak summer and still showing champion-level consistency. Don't forget to enjoy the month too!"
      ],
      yesterday_rest: [
        "🩴 Welcome to August! How nice to take yesterday easy before starting summer's headline month.",
        "🍹 Hello, August! Fully charged and clear-headed—hope you sneak in some beach time too!"
      ],
      balanced_cheerful: [
        "🏖️ August is here! May occupancy rise like the temperature, without melting anyone's coffee.",
        "😄 Hello, August! Mid-summer vibes, smooth mornings, and hopefully plenty of breezy afternoons off."
      ]
    },
    9: {
      yesterday_busy: [
        "🍂 Welcome to September! You wrapped up August strong yesterday—ease gently into the new chapter.",
        "☕ Hello, September! After yesterday's push, take a quiet beat before shifting back into routine."
      ],
      week_busy: [
        "📚 Happy September! Coming off a busy week and doing awesome. Keep it up—consistency always wins.",
        "🚀 Hello, September! What a solid way to roll into the new season. Protect those breaks along the way."
      ],
      yesterday_rest: [
        "🌤️ Welcome to September! Starting after a restful day makes fresh ideas flow effortlessly.",
        "🎒 Hello, September! Rested mind, tidy workspace, and a balanced month ready to unfold."
      ],
      balanced_cheerful: [
        "🍁 September is here! The real fresh start for many—new plans, smooth getaways, and zero drama.",
        "😄 Hello, September! Cooler air, relaxed travelers, and hot coffee finally sounds great again."
      ]
    },
    10: {
      yesterday_busy: [
        "🎃 Welcome to October! Yesterday was intense—start gently today with zero scares.",
        "🍵 Hello, October! After yesterday's effort, treat yourself to a cozy start to the month."
      ],
      week_busy: [
        "🍁 Happy October! Big week behind you and you're doing great. Keep going for an awesome October!",
        "🔥 Hello, October! Your recent pace isn't spooky—it's inspiring. Save a few slots for proper rest."
      ],
      yesterday_rest: [
        "🌙 Welcome to October! Smart pause yesterday. You step into autumn crystal clear.",
        "🧣 Hello, October! Resting before starting always works. Everything feels smoother today."
      ],
      balanced_cheerful: [
        "🎃 October is here! May the only scares this month be Halloween costumes—never a forgotten backup.",
        "🍂 Hello, October! Crisp afternoons, autumn escapes, and cozy stays ahead."
      ]
    },
    11: {
      yesterday_busy: [
        "🍁 Welcome to November! Yesterday was busy—take a deep breath and roll through today step by step.",
        "☕ Hello, November! Strong finish yesterday. Hot chocolate, calm focus, and steady pace today."
      ],
      week_busy: [
        "💪 Happy November! Coming off a super productive week—you're doing brilliantly. The home stretch of the year is in sight!",
        "⭐ Hello, November! Your consistency speaks for itself. Great moment to keep fine-tuning with a cool head."
      ],
      yesterday_rest: [
        "🌧️ Welcome to November! Resting yesterday before kicking off the month was a great call.",
        "🛋️ Hello, November! Stepping fresh into one of the most strategic months of the year—let's go!"
      ],
      balanced_cheerful: [
        "🍂 November is here! A calm season to think ahead, plan smart, and enjoy a cozy blanket.",
        "😄 Hello, November! Don't mind the clouds—a good autumn long weekend is pure gold."
      ]
    },
    12: {
      yesterday_busy: [
        "🎄 Welcome to December! You gave it your best yesterday—kick off the year's final month gently with a smile.",
        "🎁 Hello, December! After yesterday's busy day, you've earned some downtime and something sweet."
      ],
      week_busy: [
        "✨ Happy December! Tough week behind you and you're shining. Keep it up and finish the year on a high note!",
        "🥂 Hello, December! What a consistent year-end run. Save plenty of room for loved ones and celebrating."
      ],
      yesterday_rest: [
        "❄️ Welcome to December! Great recharge yesterday before the final chapter of the year.",
        "🎅 Hello, December! Stepping rested into the jolliest stretch of the calendar—make it memorable!"
      ],
      balanced_cheerful: [
        "🎄 December is here! Twinkling lights, warm meals, and year-end joy—here's to great stays too!",
        "😄 Hello, December! We promise zero carols… just neat, well-tuned rates to close out the year."
      ]
    }
  }
};

function getLocalMonthKey(nowMs = Date.now()) {
  const d = new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now());
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function getLocalYesterdayIso(nowMs = Date.now()) {
  const d = new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now());
  const y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, "0")}-${String(y.getDate()).padStart(2, "0")}`;
}

function shouldShowMonthlyWelcome(welcomeState, nowMs = Date.now()) {
  const curMonth = getLocalMonthKey(nowMs);
  if (!welcomeState || typeof welcomeState !== "object") return true;
  return String(welcomeState.lastShownMonth || "") !== curMonth;
}

function classifyMonthlyWelcomeBucket(rawStats, nowMs = Date.now()) {
  const norm = normalizeWorkStatsState(rawStats);
  const daysMap = norm && norm.days && typeof norm.days === "object" ? norm.days : {};
  const recordedKeys = Object.keys(daysMap);

  const yIso = getLocalYesterdayIso(nowMs);
  const yDay = daysMap[yIso] || null;
  const yActiveSec = Number(yDay?.activeSec) || 0;
  const ySearches = Number(yDay?.searches) || 0;
  const yCopies = Number(yDay?.copies) || 0;

  if (yActiveSec >= 5400 || ySearches >= 25 || yCopies >= 40) {
    return "yesterday_busy";
  }

  const base = new Date(Number.isFinite(Number(nowMs)) ? Number(nowMs) : Date.now());
  let activeDaysCount = 0;
  let totalActiveSec = 0;
  let totalSearches = 0;
  for (let offset = 1; offset <= 7; offset++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() - offset);
    const k = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const rec = daysMap[k];
    if (!rec) continue;
    const sec = Number(rec.activeSec) || 0;
    const srch = Number(rec.searches) || 0;
    const cps = Number(rec.copies) || 0;
    if (sec > 0 || srch > 0 || cps > 0) activeDaysCount++;
    totalActiveSec += sec;
    totalSearches += srch;
  }

  if (activeDaysCount >= 5 || totalActiveSec >= 21600 || totalSearches >= 120) {
    return "week_busy";
  }

  if (yActiveSec === 0 && ySearches === 0 && yCopies === 0 && recordedKeys.length > 0) {
    return "yesterday_rest";
  }

  return "balanced_cheerful";
}

function pickMonthlyWelcomeMessage(rawStats, lang = "es", nowMs = null, randomFn = null) {
  const safeLang = String(lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  const effectiveNowMs = (nowMs !== null && Number.isFinite(Number(nowMs))) ? Number(nowMs) : Date.now();
  const d = new Date(effectiveNowMs);
  const monthNum = d.getMonth() + 1;
  const monthKey = getLocalMonthKey(effectiveNowMs);
  const bucket = classifyMonthlyWelcomeBucket(rawStats, effectiveNowMs);
  const rRaw = typeof randomFn === "function" ? Number(randomFn()) : Math.random();
  const rSafe = Number.isFinite(rRaw) ? Math.max(0, Math.min(0.999999, rRaw)) : 0;
  const variantIdx = Math.floor(rSafe * 2);

  const monthNames = MONTHLY_WELCOME_MONTH_NAMES[safeLang];
  const monthName = monthNames[monthNum] || monthNames[1];
  const emoji = MONTHLY_WELCOME_TITLE_EMOJI[monthNum] || "✨";
  const pool = MONTHLY_WELCOME_MESSAGES[safeLang][monthNum]?.[bucket]
    || MONTHLY_WELCOME_MESSAGES[safeLang][1].balanced_cheerful;
  const body = pool[variantIdx] || pool[0];

  const title = safeLang === "en"
    ? (monthNum === 1 ? `${emoji} Happy New Year — ${monthName}!` : `${emoji} Welcome to ${monthName}!`)
    : (monthNum === 1 ? `${emoji} ¡Feliz Año Nuevo — ${monthName}!` : `${emoji} ¡Bienvenido a ${monthName}!`);

  return { monthKey, monthNum, bucket, variantIdx, title, body };
}
