// PriceRadar Pro / Precios Radar Pro v1.0.0 - Background Engine, Unified Mutex Lock, Non-Destructive Vault Merge, Quota Guard & Boot Sync Recovery by Atato
globalThis.__IS_BACKGROUND_CONTEXT__ = true;

let cancelRequested = false;
let activeOperationLock = null; // Candado único centralizado: { name, startedAt, cancellable, genId } | null
let activeOperationGenId = 0;   // E3: Token monotónico para invalidar operaciones antiguas tras reinicio forzado
let catalogWriteQueuePromise = Promise.resolve(); // E4: Cola serializada para evitar carreras al escribir propertiesCatalog

function runCatalogWriteMutex(taskFn) {
  const next = catalogWriteQueuePromise.then(() => taskFn(), () => taskFn());
  catalogWriteQueuePromise = next.catch(() => {});
  return next;
}
let sessionWriteQueuePromise = Promise.resolve();
let cachedExtensionEnabled = true;

function runSessionWriteMutex(taskFn) {
  const next = sessionWriteQueuePromise.then(() => taskFn(), () => taskFn());
  sessionWriteQueuePromise = next.catch(() => {});
  return next;
}

async function isExtensionEnabledNow() {
  try {
    const st = await browser.storage.local.get("extensionEnabled");
    cachedExtensionEnabled = st.extensionEnabled !== false;
  } catch {}
  return cachedExtensionEnabled;
}
let badgeOverrideTimer = null;
let isBadgeOverridden = false;
let vaultCaptureDebounceTimer = null;
let badgeDebounceTimer = null;
let lastKnownBadgeGroupId = null;
let lastKnownBadgeCount = null;
let pendingWakeBurstStartMs = null;
const wakingTabIdsSet = new Set();
let copyHotkeyInFlight = false;
let lastCopyHotkeyAtMs = 0;
let pricesReadyWaitGen = 0;
const staleTabWaiters = new Map();
const MAX_FILTER_OWN_MEM_ENTRIES = 200;
const tabLastFilterSnap = new Map();
const mutedFilterPromptGroups = new Set();
const notifiedSuggestedOwnKeys = new Set();
const dismissedSuggestedOwnKeys = new Set();

function addBoundedSetEntry(setObj, value, maxSize = MAX_FILTER_OWN_MEM_ENTRIES) {
  if (!setObj) return;
  if (setObj.has(value)) setObj.delete(value);
  setObj.add(value);
  while (setObj.size > maxSize) {
    const oldest = setObj.values().next().value;
    setObj.delete(oldest);
  }
}

function setBoundedMapEntry(mapObj, key, val, maxSize = MAX_FILTER_OWN_MEM_ENTRIES) {
  if (!mapObj) return;
  if (mapObj.has(key)) mapObj.delete(key);
  mapObj.set(key, val);
  while (mapObj.size > maxSize) {
    const oldest = mapObj.keys().next().value;
    mapObj.delete(oldest);
  }
}

function isOperationLocked() {
  return activeOperationLock !== null;
}

function acquireOperationLock(name, cancellable = false) {
  if (activeOperationLock !== null) {
    return { ok: false, busyBy: activeOperationLock.name };
  }
  activeOperationGenId++;
  activeOperationLock = {
    name: String(name || "Operación"),
    startedAt: Date.now(),
    cancellable: Boolean(cancellable),
    genId: activeOperationGenId
  };
  return { ok: true, genId: activeOperationGenId };
}

function isOperationGenActive(genId) {
  return activeOperationLock !== null && activeOperationLock.genId === genId;
}

function releaseOperationLock(name = null, genId = null) {
  if (activeOperationLock === null) return;
  if (genId !== null && activeOperationLock.genId !== genId) return;
  if (!name || activeOperationLock.name === name) {
    activeOperationLock = null;
  }
}

async function resetStaleSyncStateOnBoot() {
  try {
    if (isOperationLocked()) return;
    const stored = await browser.storage.local.get("syncState");
    if (stored.syncState && stored.syncState.active) {
      await safeStorageSet({
        syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
      });
      recordPerfLog("WARN", "SYSTEM", "Estado syncState huérfano limpiado automáticamente al iniciar.");
    }
  } catch (err) {
    if (typeof console !== "undefined" && console.warn) {
      console.warn("[PriceRadar Pro] Error al verificar syncState inicial:", err);
    }
  }
}

browser.action.setBadgeBackgroundColor({ color: "#1f6feb" });
if (browser.action.setBadgeTextColor) {
  browser.action.setBadgeTextColor({ color: "#ffffff" });
}

// ============================================================================
// 1. ICONO DINÁMICO EN BARRA SINCRONIZADO CON TEMA Y TEMPORADA ACTIVA
// ============================================================================
async function updateToolbarIconForTheme(explicitThemeConfig = null, explicitEnabled = null) {
  try {
    let themeConfig = explicitThemeConfig;
    let enabled = explicitEnabled;
    if (!themeConfig || enabled === null) {
      const stored = await browser.storage.local.get(["themeConfig", "extensionEnabled"]);
      if (!themeConfig) themeConfig = stored.themeConfig || { mode: "dark", seasonMode: "auto" };
      if (enabled === null) enabled = stored.extensionEnabled !== false;
    }
    cachedExtensionEnabled = Boolean(enabled);
    const palette = resolveThemePalette(themeConfig);

    await browser.action.setIcon({
      imageData: {
        16: drawThemedRadarIcon(16, themeConfig, cachedExtensionEnabled),
        32: drawThemedRadarIcon(32, themeConfig, cachedExtensionEnabled),
        48: drawThemedRadarIcon(48, themeConfig, cachedExtensionEnabled)
      }
    });

    lastKnownBadgeGroupId = null;
    lastKnownBadgeCount = null;
    if (!cachedExtensionEnabled) {
      await browser.action.setBadgeText({ text: "Zzz" });
      await browser.action.setBadgeBackgroundColor({ color: "#484f58" });
      if (browser.action.setBadgeTextColor) {
        await browser.action.setBadgeTextColor({ color: "#ffffff" });
      }
    } else if (!isBadgeOverridden) {
      await browser.action.setBadgeBackgroundColor({ color: palette.btnBg || "#1f6feb" });
      if (browser.action.setBadgeTextColor) {
        await browser.action.setBadgeTextColor({ color: palette.btnText || "#ffffff" });
      }
    }
  } catch {
    try {
      await browser.action.setIcon({
        path: {
          16: "icons/icon-16.png",
          32: "icons/icon-32.png",
          48: "icons/icon-48.png",
          96: "icons/icon-96.png",
          128: "icons/icon-128.png"
        }
      });
    } catch {}
  }
}

function formatLocalDateTimeISO(dateObj = new Date()) {
  const pad2 = (n) => String(n).padStart(2, "0");
  return `${dateObj.getFullYear()}-${pad2(dateObj.getMonth() + 1)}-${pad2(dateObj.getDate())} ${pad2(dateObj.getHours())}:${pad2(dateObj.getMinutes())}:${pad2(dateObj.getSeconds())}`;
}

let installMetaPromise = null;
let bootSequenceDone = false;

async function recordExtensionInstallOrUpdateMeta(details = null) {
  if (installMetaPromise) return installMetaPromise;
  installMetaPromise = (async () => {
    try {
      const now = new Date();
      const nowIso = now.toISOString();
      const localStamp = formatLocalDateTimeISO(now);
      const reason = String(details?.reason || "update");
      const prevVer = String(details?.previousVersion || "").trim();
      const st = await browser.storage.local.get("extensionMeta");
      const existing = st.extensionMeta && typeof st.extensionMeta === "object" ? st.extensionMeta : null;
      const isExplicitEvent = Boolean(details && (reason === "install" || reason === "update"));
      const versionChanged = !existing || existing.version !== APP_DISPLAY_VERSION;

      if (isExplicitEvent || versionChanged) {
        const meta = {
          version: APP_DISPLAY_VERSION,
          previousVersion: prevVer || (existing?.version || ""),
          reason: isExplicitEvent ? reason : "init",
          updatedAtIso: nowIso,
          updatedAtLocal: localStamp
        };
        const payloadToSave = { extensionMeta: meta };
        if (reason === "update") {
          const cleanPrev = prevVer ? `v${prevVer.replace(/^v/, "")}` : (existing?.version || "");
          payloadToSave.pendingUpdateNotice = {
            version: APP_DISPLAY_VERSION,
            prevVersion: cleanPrev,
            updatedAtLocal: localStamp,
            seen: false
          };
        }
        await safeStorageSet(payloadToSave);
        if (reason === "update") {
          const fromTag = prevVer ? ` (desde v${prevVer.replace(/^v/, "")})` : "";
          recordPerfLog("INFO", "SYSTEM", `Extensión actualizada a ${APP_DISPLAY_VERSION} el ${localStamp}${fromTag}.`);
        } else if (reason === "install") {
          recordPerfLog("INFO", "SYSTEM", `Extensión instalada (${APP_DISPLAY_VERSION}) el ${localStamp}.`);
        } else {
          recordPerfLog("INFO", "SYSTEM", `Extensión inicializada (${APP_DISPLAY_VERSION}) el ${localStamp}.`);
        }
      }
    } catch {}
  })();
  try {
    return await installMetaPromise;
  } finally {
    installMetaPromise = null;
  }
}

async function runExtensionBootTasks(details = null) {
  if (bootSequenceDone && !details) return;
  bootSequenceDone = true;
  await updateToolbarIconForTheme();
  await recordExtensionInstallOrUpdateMeta(details);
  await resetStaleSyncStateOnBoot();
}

browser.runtime.onInstalled.addListener((details) => {
  runExtensionBootTasks(details);
});
if (browser.runtime.onStartup) {
  browser.runtime.onStartup.addListener(() => {
    runExtensionBootTasks(null);
  });
}

function getCatalogItemPricingDiffSig(item) {
  const it = item && typeof item === "object" ? item : {};
  return canonicalJsonStringify({
    zone: normalizeZoneRuleKey(it.zone),
    destId: String(it.destId || "").trim(),
    name: normalizeTextAscii(it.name),
    slug: normalizeTextAscii(it.slug),
    minRatePax2: parsePositiveRate(it.minRatePax2, DEFAULT_PAX2_MIN_RATE),
    customMinRates: normalizeCustomMinRates(it.customMinRates, parsePositiveRate(it.minRatePax2, DEFAULT_PAX2_MIN_RATE)),
    useCustomCompRule: Boolean(it.useCustomCompRule),
    targetRank: normalizeTargetRank(it.targetRank),
    defaultMargin: normalizeMarginMagnitude(it.defaultMargin, DEFAULT_COMP_MARGIN),
    customMargins: normalizeCustomMargins(it.customMargins),
    customRanks: normalizeCustomRanks(it.customRanks),
    cascadeStep: normalizeCascadeStep(it.cascadeStep, DEFAULT_CASCADE_STEP),
    marginMode2N: normalizeMarginMode2N(it.marginMode2N)
  });
}

function computeRef1NInvalidationPlan(oldRaw, newRaw) {
  const oldCat = normalizePropertiesCatalog(oldRaw);
  const newCat = normalizePropertiesCatalog(newRaw);

  if (
    oldCat.currency !== newCat.currency ||
    oldCat.rankingEnabled !== newCat.rankingEnabled ||
    oldCat.compareFloorRateEnabled !== newCat.compareFloorRateEnabled ||
    oldCat.ignoreLowReviewCompetitors !== newCat.ignoreLowReviewCompetitors ||
    oldCat.smoothFlatCompetitorEnabled !== newCat.smoothFlatCompetitorEnabled ||
    oldCat.useOriginalUndiscountedPrice !== newCat.useOriginalUndiscountedPrice ||
    oldCat.nearbyFallbackRadiusKm !== newCat.nearbyFallbackRadiusKm
  ) {
    return {
      mode: "all",
      changedZoneKeys: new Set(),
      changedDestIds: new Set(),
      changedPaxByZone: new Map(),
      changedPaxByDestId: new Map()
    };
  }

  const changedZoneKeys = new Set();
  const changedDestIds = new Set();
  const changedPaxByZone = new Map();
  const changedPaxByDestId = new Map();
  let forceAll = false;

  const mergePaxScope = (map, key, scope) => {
    if (!key) return;
    if (scope === "all") {
      map.set(key, "all");
      return;
    }
    if (!(scope instanceof Set) || scope.size === 0) return;
    const cur = map.get(key);
    if (cur === "all") return;
    const next = cur instanceof Set ? cur : new Set();
    for (const p of scope) next.add(p);
    map.set(key, next);
  };

  const markZoneOrAll = (zRaw, destIdRaw = "", paxScope = "all") => {
    const zKey = normalizeZoneRuleKey(zRaw);
    const did = String(destIdRaw || "").trim();
    if (did) {
      changedDestIds.add(did);
      mergePaxScope(changedPaxByDestId, did, paxScope);
    }
    if (zKey && zKey !== "general") {
      changedZoneKeys.add(zKey);
      mergePaxScope(changedPaxByZone, zKey, paxScope);
    } else if (!did) {
      forceAll = true;
    }
  };

  const getRule1NPaxSig = (rule, pax) => {
    const minComp = getMinCompetitivePax(rule);
    const isIgnored = rule ? normalizeIgnoredPax(rule.ignoredPax).includes(pax) : false;
    const isDerived = !isIgnored && minComp >= 3 && pax < minComp;
    const k = String(pax);
    const defM = normalizeMarginMagnitude(rule?.defaultMargin, DEFAULT_COMP_MARGIN);
    const baseR = normalizeTargetRank(rule?.targetRank);
    const step = normalizeCascadeStep(rule?.cascadeStep, DEFAULT_CASCADE_STEP);
    const m = isDerived ? -step : (Object.hasOwn(rule?.customMargins || {}, k) ? normalizeMarginMagnitude(rule.customMargins[k], defM) : defM);
    const r = isDerived ? 0 : (Object.hasOwn(rule?.customRanks || {}, k) ? normalizeTargetRank(rule.customRanks[k]) : baseR);
    const o = (!rule || rule.useOriginalUndiscountedPrice === null || rule.useOriginalUndiscountedPrice === undefined)
      ? "n"
      : (rule.useOriginalUndiscountedPrice ? "1" : "0");
    const km = (!rule || rule.nearbyFallbackRadiusKm === null || rule.nearbyFallbackRadiusKm === undefined)
      ? "n"
      : String(rule.nearbyFallbackRadiusKm);
    return `r:${r}|m:${m}|d:${isDerived ? 1 : 0}|i:${isIgnored ? 1 : 0}|s:${step}|o:${o}|k:${km}`;
  };

  // 1. Diff granular de zoneRules por Pax (con propagación descendente a derivados y jerarquía)
  const allZoneRuleKeys = new Set([
    ...Object.keys(oldCat.zoneRules || {}),
    ...Object.keys(newCat.zoneRules || {})
  ]);
  for (const zk of allZoneRuleKeys) {
    const oRule = oldCat.zoneRules?.[zk] || null;
    const nRule = newCat.zoneRules?.[zk] || null;
    const oldMinComp = getMinCompetitivePax(oRule);
    const newMinComp = getMinCompetitivePax(nRule);
    const oldIgnSig = normalizeIgnoredPax(oRule?.ignoredPax).join(",");
    const newIgnSig = normalizeIgnoredPax(nRule?.ignoredPax).join(",");
    const oldStep = normalizeCascadeStep(oRule?.cascadeStep, DEFAULT_CASCADE_STEP);
    const newStep = normalizeCascadeStep(nRule?.cascadeStep, DEFAULT_CASCADE_STEP);
    if (oldMinComp !== newMinComp || oldIgnSig !== newIgnSig || oldStep !== newStep) {
      markZoneOrAll(zk, "", "all");
      continue;
    }
    const diffPax = new Set();
    let maxChangedPax = 0;
    for (let pax = 2; pax <= 30; pax++) {
      if (getRule1NPaxSig(oRule, pax) !== getRule1NPaxSig(nRule, pax)) {
        diffPax.add(pax);
        if (pax > maxChangedPax) maxChangedPax = pax;
      }
    }
    if (diffPax.size > 0) {
      // H3: Propagar invalidación hacia abajo (derivados < minComp, jerarquía descendente y suavizado plano)
      for (let p = 2; p <= maxChangedPax; p++) {
        diffPax.add(p);
      }
      if (newCat.smoothFlatCompetitorEnabled !== false && maxChangedPax < 30) {
        diffPax.add(maxChangedPax + 1);
      }
      markZoneOrAll(zk, "", diffPax);
    }
  }

  // 2. Diff catalog items (ignoring visual color & updatedAt)
  const oldItemsById = new Map((oldCat.items || []).map(it => [it.id, it]));
  const newItemsById = new Map((newCat.items || []).map(it => [it.id, it]));
  const allItemIds = new Set([...oldItemsById.keys(), ...newItemsById.keys()]);
  for (const id of allItemIds) {
    const oIt = oldItemsById.get(id) || null;
    const nIt = newItemsById.get(id) || null;
    if (!oIt && nIt) {
      markZoneOrAll(nIt.zone, nIt.destId, "all");
    } else if (oIt && !nIt) {
      markZoneOrAll(oIt.zone, oIt.destId, "all");
    } else if (oIt && nIt && getCatalogItemPricingDiffSig(oIt) !== getCatalogItemPricingDiffSig(nIt)) {
      markZoneOrAll(oIt.zone, oIt.destId, "all");
      markZoneOrAll(nIt.zone, nIt.destId, "all");
    }
  }

  // 3. Diff ignoredCompetitors
  const ignSig = (ig) => ig ? `${normalizeZoneRuleKey(ig.zone)}::${normalizeTextAscii(ig.name)}::${normalizeTextAscii(ig.slug)}` : "";
  const oldIgnById = new Map((oldCat.ignoredCompetitors || []).map(ig => [ig.id, ig]));
  const newIgnById = new Map((newCat.ignoredCompetitors || []).map(ig => [ig.id, ig]));
  const allIgnIds = new Set([...oldIgnById.keys(), ...newIgnById.keys()]);
  for (const id of allIgnIds) {
    const oIg = oldIgnById.get(id) || null;
    const nIg = newIgnById.get(id) || null;
    if (ignSig(oIg) !== ignSig(nIg)) {
      if (oIg) markZoneOrAll(oIg.zone, "", "all");
      if (nIg) markZoneOrAll(nIg.zone, "", "all");
    }
  }

  if (forceAll) {
    return { mode: "all", changedZoneKeys, changedDestIds, changedPaxByZone, changedPaxByDestId };
  }

  // Propagar destIds de propiedades que pertenecen a zonas modificadas respetando el alcance granular de Pax
  for (const it of [...(oldCat.items || []), ...(newCat.items || [])]) {
    const iz = normalizeZoneRuleKey(it.zone);
    const did = String(it.destId || "").trim();
    if (did && iz && changedZoneKeys.has(iz)) {
      changedDestIds.add(did);
      const zScope = changedPaxByZone.get(iz) || "all";
      mergePaxScope(changedPaxByDestId, did, zScope);
    }
  }

  if (changedZoneKeys.size === 0 && changedDestIds.size === 0) {
    return { mode: "none", changedZoneKeys, changedDestIds, changedPaxByZone, changedPaxByDestId };
  }
  return { mode: "selective", changedZoneKeys, changedDestIds, changedPaxByZone, changedPaxByDestId };
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.extensionEnabled) {
    const nextEn = changes.extensionEnabled.newValue !== false;
    cachedExtensionEnabled = nextEn;
    if (!nextEn) {
      for (const gid of Array.from(groupFlatCompHighlightMap.keys())) {
        broadcastFlatCompHighlightToGroup(gid, null, null).catch(() => {});
      }
    }
    updateToolbarIconForTheme(null, nextEn).then(() => {
      if (nextEn) updateBadgeCounter(null, true);
    });
  }
  if (area === "local" && changes.themeConfig) {
    updateToolbarIconForTheme(changes.themeConfig.newValue);
    updateBadgeCounter(null, true);
  }
  if (area === "local" && changes.propertiesCatalog) {
    setActiveDecimalSeparator(changes.propertiesCatalog.newValue?.decimalSeparator);
    const invPlan = computeRef1NInvalidationPlan(changes.propertiesCatalog.oldValue, changes.propertiesCatalog.newValue);
    if (changes.propertiesCatalog.newValue?.smoothFlatCompetitorEnabled === false || invPlan.mode === "all") {
      for (const gid of Array.from(groupFlatCompHighlightMap.keys())) {
        broadcastFlatCompHighlightToGroup(gid, null, null).catch(() => {});
      }
    }
    // H2: Detectar también cambios de marginMode2N por zona para purgar telemetría cacheada de pestañas dormidas
    const mode2NChangedZones = new Set();
    try {
      const oldZR = normalizePropertiesCatalog(changes.propertiesCatalog.oldValue).zoneRules || {};
      const newZR = normalizePropertiesCatalog(changes.propertiesCatalog.newValue).zoneRules || {};
      for (const zk of new Set([...Object.keys(oldZR), ...Object.keys(newZR)])) {
        if (normalizeMarginMode2N(oldZR[zk]?.marginMode2N) !== normalizeMarginMode2N(newZR[zk]?.marginMode2N)) {
          mode2NChangedZones.add(zk);
        }
      }
    } catch {}
    if (invPlan.mode === "all") {
      runSessionWriteMutex(async () => {
        await writeSessionObj(SESSION_KEYS.REF1N, Object.create(null));
        await writeSessionObj(SESSION_KEYS.TABS, Object.create(null));
      }).catch(() => {});
    } else if (invPlan.mode === "selective" || mode2NChangedZones.size > 0) {
      runSessionWriteMutex(async () => {
        const curRef1n = await readSessionObj(SESSION_KEYS.REF1N);
        let removedAny = false;
        const matchesScope = (scope, entryPax) => {
          if (!scope) return false;
          if (scope === "all") return true;
          if (scope instanceof Set) {
            return entryPax === null || scope.has(entryPax);
          }
          return false;
        };
        if (invPlan.mode === "selective") {
          for (const [key, entry] of Object.entries(curRef1n)) {
            const paxMatch = /\|a:(\d+)\|/.exec(String(key));
            const entryPax = paxMatch ? Number(paxMatch[1]) : null;
            const entryDestKey = String(key).split("|")[0] || "";
            const entryDestId = (entryDestKey.includes("::") && !entryDestKey.startsWith("ss::"))
              ? entryDestKey.split("::")[1]
              : "";
            const entrySsZone = entryDestKey.startsWith("ss::")
              ? normalizeZoneRuleKey(entryDestKey.slice(4))
              : "";
            const entryZoneKey = entry && entry.zoneKey ? normalizeZoneRuleKey(entry.zoneKey) : "";
            const matchByZone = Boolean(entryZoneKey && matchesScope(invPlan.changedPaxByZone.get(entryZoneKey), entryPax));
            const matchByDestId = Boolean(entryDestId && matchesScope(invPlan.changedPaxByDestId.get(entryDestId), entryPax));
            const matchBySs = Boolean(entrySsZone && matchesScope(invPlan.changedPaxByZone.get(entrySsZone), entryPax));
            const hasUnknownScope = !entryZoneKey && !entryDestId && !entrySsZone;
            if (matchByZone || matchByDestId || matchBySs || hasUnknownScope) {
              delete curRef1n[key];
              removedAny = true;
            }
          }
          if (removedAny) {
            await writeSessionObj(SESSION_KEYS.REF1N, curRef1n);
            recordPerfLog("INFO", "CATALOG", "Caché 1N de la zona invalidado tras editar propiedades/reglas; vuelve a consultar 1N si necesitas recalcular topes 2N.");
          }
        }
        // H2: Purgar entradas afectadas en SESSION_KEYS.TABS para que pestañas dormidas nunca sirvan precios pre-edición
        const curTabsCache = await readSessionObj(SESSION_KEYS.TABS);
        let tabsRemoved = false;
        const allAffectedZones = new Set([...invPlan.changedZoneKeys, ...mode2NChangedZones]);
        for (const [tidKey, rec] of Object.entries(curTabsCache)) {
          const dk = String(rec?.destKey || "");
          const recDid = (dk.includes("::") && !dk.startsWith("ss::")) ? dk.split("::")[1] : "";
          const recSsZone = dk.startsWith("ss::") ? normalizeZoneRuleKey(dk.slice(4)) : "";
          const recZoneKey = rec?.zoneKey ? normalizeZoneRuleKey(rec.zoneKey) : "";
          const recPax = Number.isInteger(Number(rec?.adults)) ? Number(rec.adults) : null;
          const matchDid = Boolean(recDid && matchesScope(invPlan.changedPaxByDestId.get(recDid), recPax));
          const matchSs = Boolean(recSsZone && (mode2NChangedZones.has(recSsZone) || matchesScope(invPlan.changedPaxByZone.get(recSsZone), recPax)));
          const matchZone = Boolean(recZoneKey && (mode2NChangedZones.has(recZoneKey) || matchesScope(invPlan.changedPaxByZone.get(recZoneKey), recPax)));
          const matchAnyZoneFallback = Boolean(!recDid && !recSsZone && !recZoneKey && allAffectedZones.size > 0);
          const matchMode2NAll = Boolean(mode2NChangedZones.size > 0 && rec?.nights >= 2);
          if (matchDid || matchSs || matchZone || matchAnyZoneFallback || matchMode2NAll) {
            delete curTabsCache[tidKey];
            tabsRemoved = true;
          }
        }
        if (tabsRemoved) {
          await writeSessionObj(SESSION_KEYS.TABS, curTabsCache);
        }
      }).catch(() => {});
    }
  }
});

// ============================================================================
// 2. GESTIÓN DE BÓVEDA LOCAL Y ESTADO EN VIVO DE GRUPOS (0 QUERIES N+1)
// ============================================================================
async function getLiveOpenGroupsMap() {
  const openGroups = await browser.tabGroups.query({});
  const allTabs = await browser.tabs.query({});
  const liveMap = Object.create(null);

  for (const og of openGroups) {
    if (!og.title || isPhantomGroupTitle(og.title)) continue;
    const cleanTitle = og.title.trim();
    const baseKey = normalizeGroupKey(cleanTitle);
    const k = Object.hasOwn(liveMap, baseKey) && liveMap[baseKey].title !== cleanTitle
      ? `${baseKey}::${cleanTitle}`
      : baseKey;
    const gTabs = allTabs.filter(t => t.groupId === og.id).sort((a, b) => a.index - b.index);
    const bTabs = gTabs.filter(t => t.url && isValidBookingUrl(t.url));
    const searchCount = bTabs.filter(t => isSearchResultsBookingUrl(t.url)).length;
    const grpWinId = og.windowId ?? (gTabs[0]?.windowId ?? null);
    const occHealth = analyzeOccupancyHealth(bTabs, 2);

    const candidate = {
      groupId: og.id,
      windowId: grpWinId,
      title: cleanTitle,
      collapsed: Boolean(og.collapsed),
      color: normalizeFirefoxColor(og.color),
      fingerprints: Array.from(new Set(bTabs.map(t => getTabFingerprint(t.url)))),
      count: bTabs.length,
      searchCount,
      duplicateGroupCount: 1,
      occupancyHealth: {
        hasDuplicates: occHealth.hasDuplicates,
        duplicateCount: occHealth.duplicateCount,
        duplicateAdultsSummary: occHealth.duplicateAdultsSummary,
        reassignments: occHealth.reassignments.map(r => ({ fromAdults: r.fromAdults, toAdults: r.toAdults })),
        missing: occHealth.missing,
        missingOrdered: occHealth.missingOrdered,
        isMisordered: occHealth.isMisordered,
        orderLabel: occHealth.orderLabel,
        rangeText: occHealth.rangeText
      }
    };

    if (Object.hasOwn(liveMap, k)) {
      const prev = liveMap[k];
      const nextDupCount = (prev.duplicateGroupCount || 1) + 1;
      const candidateWins =
        candidate.searchCount > (prev.searchCount || 0) ||
        (candidate.searchCount === (prev.searchCount || 0) && candidate.count > prev.count);
      if (candidateWins) {
        candidate.duplicateGroupCount = nextDupCount;
        liveMap[k] = candidate;
      } else {
        prev.duplicateGroupCount = nextDupCount;
      }
    } else {
      liveMap[k] = candidate;
    }
  }
  return liveMap;
}

async function enforceSleepBadgeZzz() {
  try {
    await browser.action.setBadgeText({ text: "Zzz" });
    await browser.action.setBadgeBackgroundColor({ color: "#484f58" });
    if (browser.action.setBadgeTextColor) {
      await browser.action.setBadgeTextColor({ color: "#ffffff" });
    }
  } catch {}
}

async function setStatusBadge(type, customGroupId = null) {
  try {
    if (!(await isExtensionEnabledNow())) {
      await enforceSleepBadgeZzz();
      return;
    }
    if (badgeOverrideTimer) {
      clearTimeout(badgeOverrideTimer);
      badgeOverrideTimer = null;
    }

    if (type === "SYNC") {
      isBadgeOverridden = true;
      await browser.action.setBadgeBackgroundColor({ color: "#d29922" });
      if (browser.action.setBadgeTextColor) {
        await browser.action.setBadgeTextColor({ color: "#ffffff" });
      }
      await browser.action.setBadgeText({ text: "SYNC" });
      return;
    }

    if (type === "OK") {
      isBadgeOverridden = true;
      await browser.action.setBadgeBackgroundColor({ color: "#2ea043" });
      if (browser.action.setBadgeTextColor) {
        await browser.action.setBadgeTextColor({ color: "#ffffff" });
      }
      await browser.action.setBadgeText({ text: "OK" });
      badgeOverrideTimer = setTimeout(async () => {
        isBadgeOverridden = false;
        await updateBadgeCounter(customGroupId, true);
      }, 3500);
      return;
    }

    if (type === "ERR") {
      isBadgeOverridden = true;
      await browser.action.setBadgeBackgroundColor({ color: "#f85149" });
      if (browser.action.setBadgeTextColor) {
        await browser.action.setBadgeTextColor({ color: "#ffffff" });
      }
      await browser.action.setBadgeText({ text: "ERR" });
      badgeOverrideTimer = setTimeout(async () => {
        isBadgeOverridden = false;
        await updateBadgeCounter(customGroupId, true);
      }, 4500);
      return;
    }
  } catch {
    isBadgeOverridden = false;
  }
}

function invalidateBadgeCache() {
  lastKnownBadgeGroupId = null;
  lastKnownBadgeCount = null;
}

async function updateBadgeCounter(explicitGroupId = null, forceRefresh = false) {
  if (!(await isExtensionEnabledNow())) {
    await enforceSleepBadgeZzz();
    return;
  }
  if (isBadgeOverridden || isOperationLocked()) return;
  try {
    let targetGroupId = explicitGroupId;

    if (targetGroupId === null) {
      const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (activeTab && activeTab.groupId && activeTab.groupId !== -1) {
        targetGroupId = activeTab.groupId;
      } else {
        const stored = await browser.storage.local.get("selectedGroupId");
        targetGroupId = stored.selectedGroupId ?? -1;
      }
    }

    if (targetGroupId === -1 || targetGroupId === null) {
      if (!forceRefresh && lastKnownBadgeGroupId === -1 && lastKnownBadgeCount === 0) return;
      lastKnownBadgeGroupId = -1;
      lastKnownBadgeCount = 0;
      await browser.action.setBadgeText({ text: "" });
      return;
    }

    if (!forceRefresh && targetGroupId === lastKnownBadgeGroupId && lastKnownBadgeCount !== null) {
      return;
    }

    const tabs = await browser.tabs.query({ groupId: targetGroupId });
    const bookingCount = tabs.filter(t => t.url && isValidBookingUrl(t.url)).length;

    const storedTheme = await browser.storage.local.get("themeConfig");
    const palette = resolveThemePalette(storedTheme.themeConfig);

    lastKnownBadgeGroupId = targetGroupId;
    lastKnownBadgeCount = bookingCount;

    const appLabel = t("appName", "Precios Radar Pro");
    let badgeBgColor = palette.btnBg || "#1f6feb";
    let badgeTxtColor = palette.btnText || "#ffffff";
    let actionTitle = `${appLabel} ${APP_DISPLAY_VERSION}`;

    try {
      const holCtx = await resolveGroupHolidayContext(targetGroupId, tabs, storedTheme.themeConfig);
      if (holCtx && holCtx.isHoliday && holCtx.primaryLabel) {
        badgeBgColor = "#d97706";
        badgeTxtColor = "#111827";
        actionTitle = `${appLabel} ${APP_DISPLAY_VERSION} · 🎉 ${holCtx.primaryLabel}`;
      }
    } catch {}

    await browser.action.setBadgeBackgroundColor({ color: badgeBgColor });
    if (browser.action.setBadgeTextColor) {
      await browser.action.setBadgeTextColor({ color: badgeTxtColor });
    }
    if (browser.action && typeof browser.action.setTitle === "function") {
      await browser.action.setTitle({ title: actionTitle });
    }
    await browser.action.setBadgeText({
      text: bookingCount > 0 ? String(bookingCount) : ""
    });
  } catch {
    invalidateBadgeCache();
    try { await browser.action.setBadgeText({ text: "" }); } catch {}
  }
}

function scheduleBadgeUpdate(explicitGroupId = null, forceRefresh = false) {
  if (isOperationLocked()) return;
  if (badgeDebounceTimer) clearTimeout(badgeDebounceTimer);
  badgeDebounceTimer = setTimeout(() => {
    badgeDebounceTimer = null;
    updateBadgeCounter(explicitGroupId, forceRefresh);
  }, 250);
}

// Captura segura hacia la bóveda local:
// - pruneMissing = false (por defecto en auto-captura): FUSIÓN NO DESTRUCTIVA (nunca borra pestañas cerradas por error)
// - pruneMissing = true (solo en captura manual explícita): sincroniza exactamente las pestañas abiertas (incluyendo cierres)
// - pruneGroupKey: poda selectiva únicamente sobre el grupo indicado sin tocar otros grupos abiertos
async function captureOpenGroupsToVault(notifyBadge = false, includeLiveMap = true, pruneMissing = false, pruneGroupKey = null) {
  const t0 = performance.now();
  try {
    if (pruneMissing) {
      await pushLocalUndoSnapshot({ key: "undoReasonCaptureSync", vars: {}, fallback: "Captura con sincronización de cierres" });
    }
    if (notifyBadge) await setStatusBadge("SYNC");

    const stored = await browser.storage.local.get("savedGroupsVault");
    const rawVault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const serializeVaultForDiff = (v) => {
      const keys = Object.keys(v || {}).sort();
      const out = [];
      for (const k of keys) {
        const g = v[k];
        if (!g) continue;
        const tabs = Array.isArray(g.tabs)
          ? g.tabs.map(t => [
              String(t?.title || ""),
              String(t?.url || ""),
              String(t?.fingerprint || "")
            ])
          : [];
        out.push([
          k,
          String(g.title || ""),
          String(g.searchDestination || ""),
          String(g.color || ""),
          tabs
        ]);
      }
      return JSON.stringify(out);
    };
    const prevVaultSignature = serializeVaultForDiff(rawVault);

    for (const k of Object.keys(rawVault)) {
      const item = rawVault[k];
      if (!item || isPhantomGroupTitle(k) || isPhantomGroupTitle(item.title)) {
        delete rawVault[k];
      }
    }

    let capturedGroups = 0;
    let preservedClosedTabsCount = 0;
    let prunedTabsCount = 0;
    const caseCollisions = [];

    if (!isOperationLocked()) {
      const [groups, allTabs] = await Promise.all([
        browser.tabGroups.query({}),
        browser.tabs.query({})
      ]);

      const seenOpenBaseKeys = Object.create(null);

      for (const grp of groups) {
        const gTitle = String(grp.title || "").trim();
        if (!gTitle || isPhantomGroupTitle(gTitle)) continue;

        const tabs = allTabs.filter(t => t.groupId === grp.id);
        tabs.sort((a, b) => a.index - b.index);
        const bTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
        if (bTabs.length === 0) continue;

        const baseKey = normalizeGroupKey(gTitle);
        let key = baseKey;

        // Protección contra colisión por mayúsculas/minúsculas entre grupos abiertos simultáneamente
        if (Object.hasOwn(seenOpenBaseKeys, baseKey) && seenOpenBaseKeys[baseKey] !== gTitle) {
          key = `${baseKey}::${gTitle}`;
          caseCollisions.push(`"${seenOpenBaseKeys[baseKey]}" vs "${gTitle}"`);
        } else {
          seenOpenBaseKeys[baseKey] = gTitle;
          // Si ya existía en bóveda con distinta capitalización exacta, conservar su clave desambiguada si existe
          const exactDisambig = `${baseKey}::${gTitle}`;
          if (Object.hasOwn(rawVault, exactDisambig)) {
            key = exactDisambig;
          } else if (Object.hasOwn(rawVault, baseKey) && rawVault[baseKey].title !== gTitle) {
            caseCollisions.push(`"${rawVault[baseKey].title}" ↔ "${gTitle}"`);
          }
        }

        // Escudo contra degradación /city/: si existen pestañas sanas /searchresults (en barra o bóveda), nunca almacenar rutas /city/ degradadas
        const existingForShield = Object.hasOwn(rawVault, key) ? rawVault[key] : null;
        const hasHealthyVaultTabs = Boolean(existingForShield && Array.isArray(existingForShield.tabs) && existingForShield.tabs.some(et => isSearchResultsBookingUrl(et?.url)));
        const healthyOpenTabs = bTabs.filter(t => isSearchResultsBookingUrl(t.url));
        const effectiveOpenTabs = (healthyOpenTabs.length > 0 || hasHealthyVaultTabs) ? healthyOpenTabs : bTabs;
        if (effectiveOpenTabs.length === 0) continue;

        const seenOpenFps = new Set();
        const openTabsMap = new Map();
        const openTabsList = [];
        for (const t of effectiveOpenTabs) {
          const sanitizedUrl = cleanBookingUrlParams(t.url);
          const fp = getTabFingerprint(sanitizedUrl);
          if (!seenOpenFps.has(fp)) {
            seenOpenFps.add(fp);
            const entry = {
              title: sanitizeTruncatedText(t.title || "Booking.com", MAX_GROUP_TITLE_LEN),
              url: sanitizedUrl,
              fingerprint: fp
            };
            openTabsMap.set(fp, entry);
            openTabsList.push(entry);
          }
        }

        const existingGroup = Object.hasOwn(rawVault, key) ? rawVault[key] : null;
        let finalTabs = openTabsList;

        const shouldPruneThisGroup = Boolean(
          pruneMissing ||
          (pruneGroupKey && (key === pruneGroupKey || normalizeGroupKey(gTitle) === pruneGroupKey))
        );

        if (existingGroup && Array.isArray(existingGroup.tabs) && existingGroup.tabs.length > 0) {
          if (!shouldPruneThisGroup) {
            // Fusión no destructiva: actualiza URL/título de pestañas abiertas y conserva pestañas cerradas en la bóveda
            const merged = [];
            const addedFps = new Set();

            for (const ot of openTabsList) {
              merged.push(ot);
              addedFps.add(ot.fingerprint);
            }
            for (const et of existingGroup.tabs) {
              if (!et?.url || !isValidBookingUrl(et.url)) continue;
              const etCleanUrl = cleanBookingUrlParams(et.url);
              const etFp = et.fingerprint || getTabFingerprint(etCleanUrl);
              if (!addedFps.has(etFp)) {
                addedFps.add(etFp);
                merged.push({
                  title: et.title || "Booking.com",
                  url: etCleanUrl,
                  fingerprint: etFp
                });
                preservedClosedTabsCount++;
              }
            }
            finalTabs = merged;
          } else {
            const openCount = openTabsList.length;
            const prevCount = existingGroup.tabs.length;
            if (prevCount > openCount) {
              prunedTabsCount += (prevCount - openCount);
            }
          }
        }

        const nextGroupTitle = gTitle;
        const nextGroupDest = String(existingGroup?.searchDestination || "").trim();
        const nextGroupColor = normalizeFirefoxColor(grp.color);
        const existingTabsNorm = Array.isArray(existingGroup?.tabs)
          ? JSON.stringify(existingGroup.tabs.map(t => [String(t?.title || ""), String(t?.url || ""), String(t?.fingerprint || "")]))
          : "";
        const nextTabsNorm = JSON.stringify(finalTabs.map(t => [String(t?.title || ""), String(t?.url || ""), String(t?.fingerprint || "")]));
        const groupChanged = !existingGroup
          || String(existingGroup.title || "") !== nextGroupTitle
          || String(existingGroup.searchDestination || "").trim() !== nextGroupDest
          || normalizeFirefoxColor(existingGroup.color) !== nextGroupColor
          || existingTabsNorm !== nextTabsNorm;

        rawVault[key] = {
          title: nextGroupTitle,
          searchDestination: nextGroupDest,
          color: nextGroupColor,
          updatedAt: (!groupChanged && existingGroup.updatedAt) ? existingGroup.updatedAt : new Date().toISOString(),
          tabs: finalTabs
        };
        capturedGroups++;
      }
    }

    const sortedVault = buildSortedVaultPreservingCase(rawVault);
    const nextVaultSignature = serializeVaultForDiff(sortedVault);
    const vaultChanged = nextVaultSignature !== prevVaultSignature;
    const saveRes = vaultChanged
      ? await safeStorageSet({ savedGroupsVault: sortedVault })
      : { ok: true, prunedLogs: false };
    if (!saveRes.ok) {
      throw new Error(saveRes.error || "No se pudo guardar la bóveda en storage.local.");
    }

    const [liveMap, dupGroupsAnalysis] = includeLiveMap
      ? await Promise.all([
          getLiveOpenGroupsMap(),
          Promise.all([browser.tabGroups.query({}), browser.tabs.query({})])
            .then(([gs, ts]) => analyzeDuplicateGroups(gs, ts))
            .catch(() => ({ hasDuplicates: false, clusterCount: 0, totalExtraGroups: 0, totalRedundantTabs: 0, summaryNames: "", clusters: [] }))
        ])
      : [Object.create(null), { hasDuplicates: false, clusterCount: 0, totalExtraGroups: 0, totalRedundantTabs: 0, summaryNames: "", clusters: [] }];
    const durationMs = performance.now() - t0;

    if (caseCollisions.length > 0) {
      recordPerfLog("WARN", "VAULT", `Colisión de mayúsculas/minúsculas detectada (${Array.from(new Set(caseCollisions)).join(", ")}); pestañas protegidas sin sobreescritura.`);
    }
    if (saveRes.prunedLogs) {
      recordPerfLog("WARN", "VAULT", "Cuota de almacenamiento ajustada automáticamente recortando registros antiguos de bitácora.");
    }

    if (notifyBadge) {
      await setStatusBadge("OK");
      const modeTag = pruneMissing
        ? `sincronización exacta${prunedTabsCount > 0 ? `, ${prunedTabsCount} cierre(s) aplicados` : ""}`
        : `fusión segura${preservedClosedTabsCount > 0 ? `, ${preservedClosedTabsCount} pestaña(s) preservadas` : ""}`;
      recordPerfLog("PERF", "VAULT", `Captura completada (${capturedGroups} grupos activos, ${modeTag}).`, durationMs);
    }

    return {
      ok: true,
      vault: sortedVault,
      capturedGroups,
      preservedClosedTabsCount,
      prunedTabsCount,
      caseCollisions: Array.from(new Set(caseCollisions)),
      prunedLogsForQuota: Boolean(saveRes.prunedLogs),
      liveMap,
      duplicateGroups: dupGroupsAnalysis,
      durationMs
    };
  } catch (err) {
    const durationMs = performance.now() - t0;
    if (notifyBadge) await setStatusBadge("ERR");
    recordPerfLog("ERR", "VAULT", `Error al capturar grupos: ${err.message}`, durationMs);
    return { ok: false, error: formatUserFriendlyError(err), vault: Object.create(null), liveMap: Object.create(null), durationMs };
  }
}

// Coalescencia de [TAB_WAKE] para despertares manuales individuales (evita spam de 10 entradas seguidas)
const SINGLE_WAKE_COALESCE_MS = 12000;
let pendingSingleWakeCount = 0;
let pendingSingleWakeDurationMs = 0;
let pendingSingleWakeTimer = null;

function flushCoalescedSingleWakeLogs() {
  if (pendingSingleWakeTimer) {
    clearTimeout(pendingSingleWakeTimer);
    pendingSingleWakeTimer = null;
  }
  if (pendingSingleWakeCount <= 0) return;
  const totalCount = pendingSingleWakeCount;
  const totalDur = pendingSingleWakeDurationMs;
  pendingSingleWakeCount = 0;
  pendingSingleWakeDurationMs = 0;
  recordPerfLog(
    "INFO",
    "TAB_WAKE",
    `Ráfaga de carga finalizada: ${totalCount} pestaña(s) despertadas en barra (búfer RAM volcado tras completar carga).`,
    totalDur > 0 ? totalDur : null
  );
}

// Volcado diferido del búfer en RAM de eventos [TAB_WAKE] al finalizar la ráfaga de carga (0 escrituras en disco durante carga)
function flushPendingWakeBuffer() {
  if (wakingTabIdsSet.size === 0) return;
  const count = wakingTabIdsSet.size;
  const rawDur = pendingWakeBurstStartMs !== null ? performance.now() - pendingWakeBurstStartMs : null;
  const burstDurationMs = (Number.isFinite(rawDur) && rawDur >= 0) ? Math.min(rawDur, 60000) : null;
  wakingTabIdsSet.clear();
  pendingWakeBurstStartMs = null;
  if (count === 1) {
    pendingSingleWakeCount += 1;
    if (Number.isFinite(burstDurationMs) && burstDurationMs > 0) {
      pendingSingleWakeDurationMs += burstDurationMs;
    }
    if (pendingSingleWakeTimer) clearTimeout(pendingSingleWakeTimer);
    pendingSingleWakeTimer = setTimeout(flushCoalescedSingleWakeLogs, SINGLE_WAKE_COALESCE_MS);
    return;
  }
  if (pendingSingleWakeCount > 0) {
    flushCoalescedSingleWakeLogs();
  }
  recordPerfLog(
    "INFO",
    "TAB_WAKE",
    `Ráfaga de carga finalizada: ${count} pestaña(s) despertadas en barra (búfer RAM volcado tras completar carga).`,
    burstDurationMs
  );
}

if (browser.runtime && browser.runtime.onSuspend) {
  browser.runtime.onSuspend.addListener(() => {
    flushPendingWakeBuffer();
    flushCoalescedSingleWakeLogs();
  });
}

// Loading Guard: pospone la sincronización silenciosa de bóveda y el volcado de logs mientras haya pestañas en estado "loading"
function scheduleDeferredVaultCapture(delayMs = 1500) {
  if (!cachedExtensionEnabled) return;
  if (vaultCaptureDebounceTimer) clearTimeout(vaultCaptureDebounceTimer);
  vaultCaptureDebounceTimer = setTimeout(async () => {
    vaultCaptureDebounceTimer = null;
    if (!cachedExtensionEnabled) return;
    if (isOperationLocked()) {
      flushPendingWakeBuffer();
      return;
    }
    try {
      const loadingTabs = await browser.tabs.query({ status: "loading" });
      const loadingBookingCount = loadingTabs.filter(t => t.url && isValidBookingUrl(t.url)).length;
      if (loadingBookingCount > 0) {
        scheduleDeferredVaultCapture(1200);
        return;
      }
    } catch {}
    flushPendingWakeBuffer();
    captureOpenGroupsToVault(false, false);
  }, delayMs);
}

// Caché de grupo activo en tabs.onActivated: omite tabs.query y storage.local.get al navegar dentro del mismo grupo
browser.tabs.onActivated.addListener(async (activeInfo) => {
  try {
    const tab = await browser.tabs.get(activeInfo.tabId);
    const gid = tab && tab.groupId !== undefined && tab.groupId !== -1 ? tab.groupId : -1;
    if (cachedExtensionEnabled && tab && tab.url && isValidBookingUrl(tab.url)) {
      let activeZoneTitle = "";
      if (gid !== -1 && browser.tabGroups?.get) {
        try {
          const tg = await browser.tabGroups.get(gid).catch(() => null);
          if (tg?.title && !isPhantomGroupTitle(tg.title)) activeZoneTitle = String(tg.title).trim();
        } catch {}
      }
      recordWorkActivity({ type: "ping", zone: activeZoneTitle }).catch(() => {});
    }
    if (isOperationLocked()) return;
    if (gid !== -1 && gid === lastKnownBadgeGroupId && lastKnownBadgeCount !== null) {
      return;
    }
    scheduleBadgeUpdate(gid !== -1 ? gid : null, false);
  } catch {
    scheduleBadgeUpdate(null, false);
  }
});

const pendingPostLoadGuards = new Map();
const tabLoadingSinceMs = new Map();
const STUCK_LOADING_THRESHOLD_MS = 20000;
const MAX_CONCURRENT_LOADS = 2;
const CONCURRENCY_STEP_WAIT_MS = 22000;

function getBookingTabAdults(tab) {
  if (!tab || !tab.url) return null;
  try {
    const a = Number(new URL(tab.url).searchParams.get("group_adults"));
    return Number.isInteger(a) && a >= 1 && a <= 30 ? a : null;
  } catch {
    return null;
  }
}

function partitionTabsByMinCompPax(bookingTabs, minCompPax = 2, ignoredPaxList = []) {
  const list = Array.isArray(bookingTabs) ? bookingTabs : [];
  const minP = Number.isInteger(minCompPax) && minCompPax >= 3 ? minCompPax : 2;
  const ignoredPax = normalizeIgnoredPax(ignoredPaxList);
  const ignoredSet = new Set(ignoredPax);
  if (minP <= 2 && ignoredSet.size === 0) {
    return { activeTabs: list, derivedTabs: [], ignoredTabs: [], minCompPax: 2, ignoredPax: [] };
  }
  const activeTabs = [];
  const derivedTabs = [];
  const ignoredTabs = [];
  for (const t of list) {
    const a = getBookingTabAdults(t);
    if (a !== null && ignoredSet.has(a)) {
      ignoredTabs.push(t);
      continue;
    }
    // Conservar pestañas degradadas sin group_adults en activeTabs para que DATE_GUARD/Igualar puedan repararlas
    if (a === null || a >= minP) {
      activeTabs.push(t);
    } else {
      derivedTabs.push(t);
    }
  }
  if (activeTabs.length === 0) {
    if (derivedTabs.length > 0) {
      return { activeTabs: derivedTabs, derivedTabs: [], ignoredTabs, minCompPax: 2, ignoredPax };
    }
    return { activeTabs: list, derivedTabs: [], ignoredTabs: [], minCompPax: 2, ignoredPax: [] };
  }
  return { activeTabs, derivedTabs, ignoredTabs, minCompPax: minP, ignoredPax };
}

async function resolveGroupMinCompetitivePaxById(groupId, preloadedCatalog = null) {
  try {
    let grpTitle = "";
    if (browser.tabGroups && typeof browser.tabGroups.get === "function") {
      const g = await browser.tabGroups.get(groupId).catch(() => null);
      grpTitle = String(g?.title || "").trim();
    }
    if (!grpTitle) return { minCompPax: 2, ignoredPax: [], groupTitle: "" };
    const catObj = preloadedCatalog || normalizePropertiesCatalog((await browser.storage.local.get("propertiesCatalog")).propertiesCatalog);
    return {
      minCompPax: resolveZoneMinCompetitivePax(catObj, grpTitle),
      ignoredPax: resolveZoneIgnoredPax(catObj, grpTitle),
      groupTitle: grpTitle
    };
  } catch {
    return { minCompPax: 2, ignoredPax: [], groupTitle: "" };
  }
}

// Detecta páginas de error HTTP/CloudFront o fallo de red de Firefox desde el título de la pestaña (incluso si content.js no cargó)
function detectTabTitleError(tab) {
  const title = String(tab?.title || "").trim();
  if (!title) return null;
  if (/503\s*error|error:\s*the\s+request\s+could\s+not\s+be\s+satisfied|service\s+unavailable/i.test(title)) {
    return { kind: "http_error", code: "503" };
  }
  if (/429\b|too\s+many\s+requests/i.test(title)) {
    return { kind: "http_error", code: "429" };
  }
  if (/502\s*bad\s+gateway/i.test(title)) {
    return { kind: "http_error", code: "502" };
  }
  if (/504\s*gateway/i.test(title)) {
    return { kind: "http_error", code: "504" };
  }
  if (/^error[:\s]|access\s+denied|problem\s+loading\s+page|problema\s+al\s+cargar|server\s+not\s+found|no\s+se\s+ha\s+encontrado\s+el\s+servidor/i.test(title)) {
    return { kind: "http_error", code: "ERR" };
  }
  return null;
}

// Cola progresiva real: espera a que las pestañas activas en carga bajen por debajo de maxConcurrent antes de lanzar la siguiente
async function waitForConcurrencySlot(inFlightSet, maxConcurrent = MAX_CONCURRENT_LOADS, maxWaitMs = CONCURRENCY_STEP_WAIT_MS, onSlotReleased = null) {
  if (!inFlightSet || inFlightSet.size < maxConcurrent) return;
  const deadline = Date.now() + maxWaitMs;
  while (Date.now() < deadline && !cancelRequested) {
    const releasedIds = [];
    for (const tid of Array.from(inFlightSet)) {
      try {
        const t = await browser.tabs.get(tid);
        if (!t || t.discarded || t.status !== "loading") {
          inFlightSet.delete(tid);
          releasedIds.push(tid);
        }
      } catch {
        inFlightSet.delete(tid);
        releasedIds.push(tid);
      }
    }
    if (releasedIds.length > 0 && typeof onSlotReleased === "function") {
      try { await onSlotReleased(releasedIds, false); } catch {}
    }
    if (inFlightSet.size < maxConcurrent) return;
    await new Promise(resolve => setTimeout(resolve, 260));
  }
  // Si el usuario canceló la operación, salir sin registrar falso aviso de tope de espera (22 s)
  if (cancelRequested) return;
  // Solo si una pestaña supera el tope de seguridad (22 s) en carga real, liberar su cupo sin abortarla y registrar aviso
  if (inFlightSet.size >= maxConcurrent) {
    const oldest = inFlightSet.values().next().value;
    if (oldest !== undefined) {
      inFlightSet.delete(oldest);
      recordPerfLog("WARN", "QUEUE", `Pestaña #${oldest} superó ${Math.round(maxWaitMs / 1000)}s cargando; liberando cupo en cola sin abortar conexión.`);
      if (typeof onSlotReleased === "function") {
        try { await onSlotReleased([oldest], true); } catch {}
      }
    }
  }
}

async function drainConcurrencySet(inFlightSet, maxWaitMs = CONCURRENCY_STEP_WAIT_MS, onSlotReleased = null) {
  if (!inFlightSet || inFlightSet.size === 0) return;
  const deadline = Date.now() + maxWaitMs;
  while (inFlightSet.size > 0 && Date.now() < deadline && !cancelRequested) {
    const ids = Array.from(inFlightSet);
    const tabsRes = await Promise.all(ids.map(tid => browser.tabs.get(tid).catch(() => null)));
    const releasedIds = [];
    for (let k = 0; k < ids.length; k++) {
      const t = tabsRes[k];
      if (!t || t.discarded || t.status !== "loading") {
        inFlightSet.delete(ids[k]);
        releasedIds.push(ids[k]);
      }
    }
    if (releasedIds.length > 0 && typeof onSlotReleased === "function") {
      try { await onSlotReleased(releasedIds, false); } catch {}
    }
    if (inFlightSet.size === 0) break;
    await new Promise(resolve => setTimeout(resolve, 260));
  }
}

// Bloque C: Purga inmediata de telemetría previa en RAM al navegar, igualar, despertar o cerrar pestañas
async function purgeTabsSessionTelemetry(tabIds) {
  const ids = (Array.isArray(tabIds) ? tabIds : [tabIds]).filter(id => Number.isInteger(id));
  if (ids.length === 0) return;
  return runSessionWriteMutex(async () => {
    try {
      const tabsCache = await readSessionObj(SESSION_KEYS.TABS);
      let changed = false;
      for (const id of ids) {
        const k = String(id);
        if (Object.hasOwn(tabsCache, k)) {
          delete tabsCache[k];
          changed = true;
        }
      }
      if (changed) {
        await writeSessionObj(SESSION_KEYS.TABS, tabsCache);
      }
    } catch {}
  });
}

function isAntiBotChallengeUrl(rawUrl) {
  try {
    const loadedUrl = new URL(rawUrl);
    const lowerFullUrl = rawUrl.toLowerCase();
    const lowerPath = loadedUrl.pathname.toLowerCase();
    return (
      /captcha|challenge|cf_chl|px-captcha|aws-waf|perimeterx|\/bot\b|\/verify\b/.test(lowerPath) ||
      loadedUrl.searchParams.has("chal_t") ||
      /[?&](?:cf_chl|captcha|challenge|px_captcha)=/i.test(lowerFullUrl)
    );
  } catch {
    return false;
  }
}

async function evaluatePendingPostLoadGuard(tabId) {
  await hydratePostLoadGuardsOnce();
  const guard = pendingPostLoadGuards.get(tabId);
  if (!guard) return;
  // Eliminar de inmediato para garantizar como máximo 1 único reintento por pestaña
  pendingPostLoadGuards.delete(tabId);
  persistPostLoadGuards().catch(() => {});
  if (guard.retried || Date.now() > guard.expiresAt) return;

  await new Promise(resolve => setTimeout(resolve, 450));
  if (isOperationLocked()) return;

  try {
    const tab = await browser.tabs.get(tabId);
    if (!tab || tab.discarded || tab.status === "loading" || !tab.url || !isValidBookingUrl(tab.url)) return;

    const loadedUrl = new URL(tab.url);
    if (isAntiBotChallengeUrl(tab.url)) {
      recordPerfLog(
        "WARN",
        "DATE_GUARD",
        `Pestaña #${tabId} en desafío anti-bot/captcha (${loadedUrl.pathname}); verificación diferida omitida por seguridad.`
      );
      return;
    }

    const isDegradedPath = !isSearchResultsBookingUrl(tab.url);
    const actualIn = loadedUrl.searchParams.get("checkin");
    const actualOut = loadedUrl.searchParams.get("checkout");
    const actualAdults = loadedUrl.searchParams.get("group_adults");
    const adultsLost = Boolean(guard.expectedAdults && actualAdults !== String(guard.expectedAdults));
    const actualFilters = parseBookingFiltersFromUrl(tab.url);
    const filtersLost = Boolean(guard.expectedNfltKey && actualFilters.nfltKey !== guard.expectedNfltKey);
    const orderLost = Boolean(guard.expectedOrder && actualFilters.order !== guard.expectedOrder);

    if (isDegradedPath || actualIn !== guard.newIn || actualOut !== guard.newOut || adultsLost || filtersLost || orderLost) {
      const baseForRetry = (guard.expectedUrl && isSearchResultsBookingUrl(guard.expectedUrl))
        ? guard.expectedUrl
        : tab.url;
      let cleanRetryUrl = buildDirectTargetUrl(baseForRetry, guard.newIn, guard.newOut);
      if (cleanRetryUrl && (filtersLost || orderLost)) {
        const preservedTokens = Array.isArray(guard.expectedNfltTokens)
          ? guard.expectedNfltTokens
          : (guard.expectedNfltKey ? guard.expectedNfltKey.split(";").filter(Boolean) : actualFilters.nfltTokens);
        const preservedOrder = guard.expectedOrder || actualFilters.order || "";
        cleanRetryUrl = applyBookingFiltersToUrl(cleanRetryUrl, { nfltTokens: preservedTokens, order: preservedOrder }) || cleanRetryUrl;
      }
      if (cleanRetryUrl && cleanRetryUrl !== tab.url) {
        tabLoadingSinceMs.set(tabId, Date.now());
        await browser.tabs.update(tabId, { url: cleanRetryUrl });
        const pathTag = isDegradedPath ? ` [ruta degradada ${loadedUrl.pathname}]` : "";
        const filterTag = (filtersLost || orderLost) ? " [filtros/orden degradados]" : "";
        recordPerfLog(
          "WARN",
          "DATE_GUARD",
          `Verificación diferida post-carga: pestaña #${tabId} degradada (${actualIn}→${actualOut})${pathTag}${filterTag}; restaurada URL íntegra ${guard.newIn}→${guard.newOut} (1/1).`
        );
      }
    }
  } catch {}
}

browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Rastrear tiempos de carga incluso durante operaciones bloqueadas (cascadas / igualaciones)
  if (changeInfo.status === "loading") {
    if (!tabLoadingSinceMs.has(tabId)) {
      tabLoadingSinceMs.set(tabId, Date.now());
      if (typeof persistTabLoadingSinceState === "function") persistTabLoadingSinceState();
    }
  } else if (changeInfo.status === "complete" || changeInfo.discarded === true) {
    if (tabLoadingSinceMs.delete(tabId) && typeof persistTabLoadingSinceState === "function") {
      persistTabLoadingSinceState();
    }
    if (changeInfo.status === "complete") {
      hydratePostLoadGuardsOnce().then(() => {
        if (pendingPostLoadGuards.has(tabId)) {
          evaluatePendingPostLoadGuard(tabId);
        }
      }).catch(() => {});
    }
  }

  if (isOperationLocked()) return;

  if (changeInfo.groupId !== undefined || changeInfo.url) {
    invalidateBadgeCache();
    scheduleBadgeUpdate(null, true);
  }

  // Si una pestaña entra en carga o despierta de hibernación, acumular solo en RAM (0 escrituras storage.local durante pico)
  if (changeInfo.status === "loading" || changeInfo.discarded === false) {
    if (tab && tab.url && isValidBookingUrl(tab.url)) {
      isExtensionEnabledNow().then(enabledNow => {
        if (enabledNow) {
          if (pendingWakeBurstStartMs === null) {
            pendingWakeBurstStartMs = performance.now();
          }
          wakingTabIdsSet.add(tabId);
        }
      }).catch(() => {});
    }
    scheduleDeferredVaultCapture(1800);
    return;
  }

  if (changeInfo.status === "complete" || changeInfo.groupId !== undefined) {
    if (changeInfo.groupId !== undefined || lastKnownBadgeCount === null) {
      scheduleBadgeUpdate(null, true);
    }
    scheduleDeferredVaultCapture(1400);
    if (changeInfo.status === "complete" && tab && tab.url && isSearchResultsBookingUrl(tab.url)) {
      inspectTabFilterChangeOnUpdated(tabId, tab).catch(() => {});
    }
  }
});

browser.tabs.onRemoved.addListener((tabId) => {
  if (tabLastFilterSnap.delete(tabId)) {
    persistFilterAndOwnMemory().catch(() => {});
  }
  staleTabWaiters.delete(tabId);
  if (pending2NGrace && pending2NGrace.paused) {
    pending2NGrace.paused = false;
  }
  if (tabLoadingSinceMs.delete(tabId) && typeof persistTabLoadingSinceState === "function") {
    persistTabLoadingSinceState();
  }
  if (pendingPostLoadGuards.delete(tabId)) {
    persistPostLoadGuards().catch(() => {});
  }
  purgeTabsSessionTelemetry(tabId);
  invalidateBadgeCache();
  scheduleBadgeUpdate(null, true);
});

// ============================================================================
// 3. CÁLCULO EXACTO DE FECHAS (1 NOCHE, 2 NOCHES DIRECTO Y BLOQUES DE 2 NOCHES)
// ============================================================================
function addDays(isoDate, days) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().split("T")[0];
}

function getNightCount(inIso, outIso) {
  if (!inIso || !outIso) return 1;
  const [y1, m1, d1] = inIso.split("-").map(Number);
  const [y2, m2, d2] = outIso.split("-").map(Number);
  const diff = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  return diff > 0 ? diff : 1;
}

function sanitizeRestoredUrl(rawUrl) {
  try {
    if (!isValidBookingUrl(rawUrl)) return null;
    const u = new URL(cleanBookingUrlParams(rawUrl));
    const today = getTodayISO();
    const currentIn = u.searchParams.get("checkin");
    const currentOut = u.searchParams.get("checkout");

    if (currentIn && currentIn < today) {
      const nights = getNightCount(currentIn, currentOut);
      u.searchParams.set("checkin", today);
      u.searchParams.set("checkout", addDays(today, nights));
    }
    return u.toString();
  } catch {
    return null;
  }
}

function getDateForDayOfWeek(baseIsoDate, targetDayOfWeek, allowSameDay = false) {
  const [y, m, d] = baseIsoDate.split("-").map(Number);
  const currentDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  let daysToAdd = (targetDayOfWeek - currentDay + 7) % 7;
  if (daysToAdd === 0 && !allowSameDay) {
    daysToAdd = 7;
  }
  return addDays(baseIsoDate, daysToAdd);
}

function getPrevDateForDay(baseIsoDate, targetDayOfWeek) {
  const [y, m, d] = baseIsoDate.split("-").map(Number);
  const currentDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  let daysToSub = (currentDay - targetDayOfWeek + 7) % 7;
  if (daysToSub === 0) daysToSub = 7;
  return addDays(baseIsoDate, -daysToSub);
}

function calculateNewDates(mode, currentIn, currentOut, customDate) {
  const today = getTodayISO();
  if (!currentIn) currentIn = today;
  if (currentIn < today && mode !== "prevDay" && mode !== "prevBlock") {
    currentIn = today;
  }

  if (mode === "nextDay") {
    const newIn = addDays(currentIn, 1);
    return { newIn, newOut: addDays(newIn, 1) };
  }
  if (mode === "prevDay") {
    const newIn = addDays(currentIn, -1);
    return { newIn, newOut: addDays(newIn, 1) };
  }
  if (mode === "customDate" && customDate) {
    return { newIn: customDate, newOut: addDays(customDate, 1) };
  }
  if (mode === "customDate2N" && customDate) {
    return { newIn: customDate, newOut: addDays(customDate, 2) };
  }

  let targetCheckinDate = currentIn;

  if (mode.startsWith("block-")) {
    const targetDay = Number(mode.split("-")[1]);
    const isAlreadyTwoNights = getNightCount(currentIn, currentOut) === 2;
    targetCheckinDate = getDateForDayOfWeek(currentIn, targetDay, !isAlreadyTwoNights);
  } else if (mode === "nextBlock") {
    const [y, m, d] = currentIn.split("-").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    let nextTarget = 0;
    if (day === 0) nextTarget = 1;
    else if (day === 1 || day === 2) nextTarget = 3;
    else if (day === 3 || day === 4) nextTarget = 5;
    else if (day === 5 || day === 6) nextTarget = 0;
    targetCheckinDate = getDateForDayOfWeek(currentIn, nextTarget, false);
  } else if (mode === "prevBlock") {
    const [y, m, d] = currentIn.split("-").map(Number);
    const day = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    let prevTarget = 0;
    if (day === 0) prevTarget = 5;
    else if (day === 1) prevTarget = 0;
    else if (day === 2) prevTarget = 1;
    else if (day === 3) prevTarget = 1;
    else if (day === 4) prevTarget = 3;
    else if (day === 5) prevTarget = 3;
    else if (day === 6) prevTarget = 5;
    targetCheckinDate = getPrevDateForDay(currentIn, prevTarget);
  }

  return { newIn: targetCheckinDate, newOut: addDays(targetCheckinDate, 2) };
}

function buildUpdatedUrl(rawUrl, mode, customDate) {
  if (!isValidBookingUrl(rawUrl)) return { status: "skip" };
  const cleanBase = cleanBookingUrlParams(rawUrl);
  const url = new URL(cleanBase);
  const params = url.searchParams;

  const currentIn = params.get("checkin");
  const currentOut = params.get("checkout");
  const today = getTodayISO();

  const { newIn, newOut } = calculateNewDates(mode, currentIn, currentOut, customDate);

  if (newIn < today) {
    return { status: "past_blocked" };
  }

  params.set("checkin", newIn);
  params.set("checkout", newOut);

  return { status: "ok", url: url.toString(), newIn, newOut };
}

function buildDirectTargetUrl(rawUrl, targetIn, targetOut) {
  if (!isValidBookingUrl(rawUrl)) return null;
  const cleanBase = cleanBookingUrlParams(rawUrl);
  const url = new URL(cleanBase);
  url.searchParams.set("checkin", targetIn);
  url.searchParams.set("checkout", targetOut);
  return url.toString();
}

// Guardia de verificación post-carga: protege contra recortes de checkout y /city/ SIN abortar nunca pestañas en "loading"
async function verifyAndFixTabDates(expectedTargets, onProgress = null, metaOut = null) {
  if (!expectedTargets || expectedTargets.size === 0) return 0;

  const nowStart = Date.now();
  for (const tabId of expectedTargets.keys()) {
    pendingPostLoadGuards.delete(tabId);
    if (!tabLoadingSinceMs.has(tabId)) {
      tabLoadingSinceMs.set(tabId, nowStart);
    }
  }

  // Sondeo pasivo ampliado hasta 18 s para acompañar la carga real sin interrumpir respuestas lentas de Booking.com
  await new Promise(resolve => setTimeout(resolve, 750));
  const maxPollTime = Date.now() + 18000;
  let lastReportedDone = -1;
  const targetTabIds = Array.from(expectedTargets.keys());

  while (Date.now() < maxPollTime && !cancelRequested) {
    const tabsPoll = await Promise.all(targetTabIds.map(id => browser.tabs.get(id).catch(() => null)));
    let anyLoading = false;
    let doneCount = 0;
    for (let idx = 0; idx < tabsPoll.length; idx++) {
      const t = tabsPoll[idx];
      if (t && !t.discarded && t.status === "loading") {
        anyLoading = true;
      } else {
        doneCount++;
      }
    }
    if (typeof onProgress === "function" && doneCount !== lastReportedDone) {
      lastReportedDone = doneCount;
      try { await onProgress(doneCount, expectedTargets.size); } catch {}
    }
    if (!anyLoading) break;
    await new Promise(resolve => setTimeout(resolve, 320));
  }

  let correctedCount = 0;
  let deferredLoadingCount = 0;
  const retryInFlight = new Set();
  const entries = Array.from(expectedTargets.entries());
  for (let idx = 0; idx < entries.length; idx++) {
    if (cancelRequested) break;
    const [tabId, target] = entries[idx];
    try {
      const tab = await browser.tabs.get(tabId);
      if (!tab || tab.discarded || !tab.url || !isValidBookingUrl(tab.url)) continue;

      // Protección crítica: NUNCA abortar ni relanzar tabs.update() sobre una pestaña que sigue en "loading"
      if (tab.status === "loading") {
        if (!tabLoadingSinceMs.has(tabId)) {
          tabLoadingSinceMs.set(tabId, Date.now());
        }
        pendingPostLoadGuards.set(tabId, {
          newIn: target.newIn,
          newOut: target.newOut,
          expectedUrl: target.expectedUrl || null,
          expectedAdults: target.expectedAdults || null,
          expectedNfltKey: target.expectedNfltKey || "",
          expectedNfltTokens: Array.isArray(target.expectedNfltTokens) ? target.expectedNfltTokens : [],
          expectedOrder: target.expectedOrder || "",
          retried: false,
          expiresAt: Date.now() + 90000
        });
        persistPostLoadGuards().catch(() => {});
        deferredLoadingCount++;
        continue;
      }

      tabLoadingSinceMs.delete(tabId);
      const loadedUrl = new URL(tab.url);

      // N4: Si Booking.com presenta un desafío anti-bot/captcha, NO reintentar automáticamente
      if (isAntiBotChallengeUrl(tab.url)) {
        recordPerfLog(
          "WARN",
          "DATE_GUARD",
          `Pestaña #${tabId} en desafío anti-bot/captcha (${loadedUrl.pathname}); reintento automático omitido por seguridad.`
        );
        continue;
      }

      const isDegradedPath = !isSearchResultsBookingUrl(tab.url);
      const actualIn = loadedUrl.searchParams.get("checkin");
      const actualOut = loadedUrl.searchParams.get("checkout");
      const actualAdults = loadedUrl.searchParams.get("group_adults");
      const adultsLost = Boolean(target.expectedAdults && actualAdults !== String(target.expectedAdults));
      const actualFilters = parseBookingFiltersFromUrl(tab.url);
      const filtersLost = Boolean(target.expectedNfltKey && actualFilters.nfltKey !== target.expectedNfltKey);
      const orderLost = Boolean(target.expectedOrder && actualFilters.order !== target.expectedOrder);

      if (isDegradedPath || actualIn !== target.newIn || actualOut !== target.newOut || adultsLost || filtersLost || orderLost) {
        const baseForRetry = (target.expectedUrl && isSearchResultsBookingUrl(target.expectedUrl))
          ? target.expectedUrl
          : tab.url;
        let cleanRetryUrl = buildDirectTargetUrl(baseForRetry, target.newIn, target.newOut);
        if (cleanRetryUrl && (filtersLost || orderLost)) {
          const preservedTokens = Array.isArray(target.expectedNfltTokens)
            ? target.expectedNfltTokens
            : (target.expectedNfltKey ? target.expectedNfltKey.split(";").filter(Boolean) : actualFilters.nfltTokens);
          const preservedOrder = target.expectedOrder || actualFilters.order || "";
          cleanRetryUrl = applyBookingFiltersToUrl(cleanRetryUrl, { nfltTokens: preservedTokens, order: preservedOrder }) || cleanRetryUrl;
        }
        if (cleanRetryUrl && cleanRetryUrl !== tab.url) {
          await waitForConcurrencySlot(retryInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
          if (cancelRequested) break;
          await purgeTabsSessionTelemetry(tabId);
          tabLoadingSinceMs.set(tabId, Date.now());
          await browser.tabs.update(tabId, { url: cleanRetryUrl });
          retryInFlight.add(tabId);
          correctedCount++;
          const pathTag = isDegradedPath ? ` [ruta degradada ${loadedUrl.pathname}]` : "";
          const filterTag = (filtersLost || orderLost) ? " [filtros/orden degradados]" : "";
          recordPerfLog(
            "WARN",
            "DATE_GUARD",
            `Pestaña #${tabId} degradada por Booking (${actualIn}→${actualOut})${pathTag}${filterTag}; restaurada URL íntegra ${target.newIn}→${target.newOut} (1/1).`
          );
          if (idx < entries.length - 1) {
            const retryDelay = 780 + Math.floor(Math.random() * 260);
            await new Promise(resolve => setTimeout(resolve, retryDelay));
          }
        }
      }
    } catch {}
  }

  if (retryInFlight.size > 0 && !cancelRequested) {
    await drainConcurrencySet(retryInFlight, CONCURRENCY_STEP_WAIT_MS);
  }

  if (deferredLoadingCount > 0) {
    recordPerfLog(
      "INFO",
      "DATE_GUARD",
      `${deferredLoadingCount} pestaña(s) aún cargando tras sondeo pasivo (18s); verificación diferida al completar carga sin interrumpir conexiones.`
    );
  }
  if (metaOut && typeof metaOut === "object") {
    metaOut.deferredLoadingCount = deferredLoadingCount;
  }
  return correctedCount;
}

// ============================================================================
// 4. MOTOR DE HIBERNACIÓN 0-RAM GARANTIZADO, LOTES ANTI-CUELGUE Y COLAPSO ESTRICTO
// ============================================================================
const RESTORE_BATCH_SIZE = 12;

async function createSuspendedBookingTab(rawUrl, tabTitle, windowId = null) {
  const cleanUrl = sanitizeRestoredUrl(rawUrl);
  if (!cleanUrl) {
    throw new Error("URL rechazada por filtro de seguridad (solo se permite https://www.booking.com o https://booking.com).");
  }
  const safeTitle = String(tabTitle || "Booking.com");
  const baseOpts = {
    url: cleanUrl,
    active: false,
    discarded: true
  };
  if (Number.isInteger(windowId)) {
    baseOpts.windowId = windowId;
  }

  try {
    return await browser.tabs.create({
      ...baseOpts,
      title: safeTitle
    });
  } catch {
    return await browser.tabs.create(baseOpts);
  }
}

async function createAwakeBookingTab(rawUrl, windowId = null) {
  const cleanUrl = sanitizeRestoredUrl(rawUrl);
  if (!cleanUrl) {
    throw new Error("URL rechazada por filtro de seguridad (solo se permite https://www.booking.com o https://booking.com).");
  }
  const opts = {
    url: cleanUrl,
    active: false
  };
  if (Number.isInteger(windowId)) {
    opts.windowId = windowId;
  }
  return await browser.tabs.create(opts);
}

async function ensureActiveTabOutsideTargetGroups(targetGroupIds) {
  const groupSet = new Set(targetGroupIds);
  const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!activeTab) return null;

  if (!activeTab.groupId || !groupSet.has(activeTab.groupId)) {
    return activeTab.id;
  }

  const allWindowTabs = await browser.tabs.query({ currentWindow: true });
  const safeAnchor = allWindowTabs.find(t => !t.groupId || t.groupId === -1 || !groupSet.has(t.groupId));
  if (safeAnchor) {
    try { await browser.tabs.update(safeAnchor.id, { active: true }); } catch {}
    return safeAnchor.id;
  }
  try {
    const fallbackTab = await browser.tabs.create({ active: true });
    return fallbackTab.id;
  } catch {
    return activeTab.id;
  }
}

async function enforceGroupCollapsedAndDiscarded(groupId, title, color, tabIds = []) {
  const safeColor = normalizeFirefoxColor(color);
  await ensureActiveTabOutsideTargetGroups([groupId]);

  if (tabIds.length > 0 && browser.tabs.discard) {
    try { await browser.tabs.discard(tabIds); } catch {}
  }
  if (browser.tabGroups && browser.tabGroups.update) {
    try {
      await browser.tabGroups.update(groupId, {
        title: String(title || "").trim(),
        color: safeColor,
        collapsed: true
      });
    } catch {}
  }
}

async function runFinalZeroRamSweep(anchorTabId, groupEntries, allTabIds) {
  const targetGroupIds = groupEntries.map(ge => ge.groupId);
  const safeAnchorId = await ensureActiveTabOutsideTargetGroups(targetGroupIds);
  const finalAnchor = safeAnchorId ?? anchorTabId;

  const passes = [60, 220];
  for (const waitMs of passes) {
    await new Promise(resolve => setTimeout(resolve, waitMs));
    if (finalAnchor !== null && finalAnchor !== undefined) {
      try { await browser.tabs.update(finalAnchor, { active: true }); } catch {}
    }
    if (allTabIds.length > 0 && browser.tabs.discard) {
      try { await browser.tabs.discard(allTabIds); } catch {}
    }
    if (browser.tabGroups && browser.tabGroups.update) {
      for (const ge of groupEntries) {
        try {
          await browser.tabGroups.update(ge.groupId, {
            title: ge.title,
            color: ge.color,
            collapsed: true
          });
        } catch {}
      }
    }
  }
}

async function executeDifferentialRestore(plan) {
  await ensureI18nReady();
  const diffOpName = t("opLockDiff", "Restauración diferencial");
  const lock = acquireOperationLock(diffOpName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  try {
    await setStatusBadge("SYNC");
    await pushLocalUndoSnapshot({ key: "undoReasonSmartDiff", vars: {}, fallback: "Restauración o importación desde copia" });

    const vaultOnly = Boolean(plan?.vaultOnly);
    const [activeBefore] = await browser.tabs.query({ active: true, currentWindow: true });
    const anchorTabId = activeBefore ? activeBefore.id : null;

    const newGroupsAZ = sanitizeImportGroupsWithLimits(plan?.newGroups || []).groups;
    const newGroupsCreationOrder = [...newGroupsAZ].reverse();

    const updatedGroupsRaw = Array.isArray(plan?.updatedGroups) ? plan.updatedGroups : [];
    const updatedGroupsSanitized = [];
    for (const ug of updatedGroupsRaw) {
      if (!ug || !ug.title || isPhantomGroupTitle(ug.title)) continue;
      const missingRes = sanitizeImportGroupsWithLimits([{ title: ug.title, color: ug.color, searchDestination: ug.searchDestination || "", tabs: ug.missingTabs || [] }]);
      const allRes = sanitizeImportGroupsWithLimits([{ title: ug.title, color: ug.color, searchDestination: ug.searchDestination || "", tabs: ug.allTabs || [] }]);
      if (missingRes.groups.length === 0) continue;
      const cleanMeta = missingRes.groups[0];
      updatedGroupsSanitized.push({
        title: cleanMeta.title,
        searchDestination: cleanMeta.searchDestination || "",
        color: cleanMeta.color,
        existingGroupId: ug.existingGroupId,
        prevCount: ug.prevCount,
        newCount: ug.newCount,
        missingTabs: cleanMeta.tabs,
        allTabs: allRes.groups[0]?.tabs || cleanMeta.tabs
      });
      if (updatedGroupsSanitized.length >= MAX_IMPORT_GROUPS) break;
    }
    const updatedGroupsAZ = sortGroupsAlphabetically(updatedGroupsSanitized);
    const allIncoming = sanitizeImportGroupsWithLimits(plan?.allIncoming || []).groups;

    recordPerfLog(
      "INFO",
      "RESTORE",
      `Iniciando restauración (${newGroupsAZ.length} nuevos, ${updatedGroupsAZ.length} a ampliar${vaultOnly ? ", solo bóveda" : ""}).`
    );

    const liveMap = await getLiveOpenGroupsMap();

    let createdGroupsCount = 0;
    let expandedGroupsCount = 0;
    let addedTabsCount = 0;
    let skippedCount = 0;
    let processedInBatch = 0;
    const groupErrors = [];
    const touchedGroups = [];
    const allCreatedTabIds = [];

    if (!vaultOnly) {
      for (const ng of newGroupsCreationOrder) {
        const cleanTitle = String(ng.title).trim();
        const safeColor = normalizeFirefoxColor(ng.color);
        const cleanAscii = normalizeTextAscii(cleanTitle);
        const existingLiveMatch = findVaultEntryForGroupTitle(liveMap, cleanTitle) ||
          Object.values(liveMap).find(lm => normalizeTextAscii(lm?.title) === cleanAscii);

        if (existingLiveMatch) {
          skippedCount++;
          continue;
        }

        try {
          const seenFps = new Set();
          const createdTabIds = [];
          let newGroupId = null;

          for (const t of ng.tabs) {
            if (!t?.url || !isValidBookingUrl(t.url)) continue;
            const fp = t.fingerprint || getTabFingerprint(t.url);
            if (seenFps.has(fp)) continue;
            seenFps.add(fp);

            const newTab = await createSuspendedBookingTab(t.url, t.title || cleanTitle);
            createdTabIds.push(newTab.id);
            allCreatedTabIds.push(newTab.id);
            addedTabsCount++;
            processedInBatch++;

            if (newGroupId === null) {
              newGroupId = await browser.tabs.group({ tabIds: [newTab.id] });
              await enforceGroupCollapsedAndDiscarded(newGroupId, cleanTitle, safeColor, [newTab.id]);
            } else {
              await browser.tabs.group({ groupId: newGroupId, tabIds: [newTab.id] });
            }

            if (processedInBatch >= RESTORE_BATCH_SIZE) {
              processedInBatch = 0;
              await new Promise(r => setTimeout(r, 35));
            }
          }

          if (newGroupId !== null) {
            await enforceGroupCollapsedAndDiscarded(newGroupId, cleanTitle, safeColor, createdTabIds);
            touchedGroups.push({ groupId: newGroupId, title: cleanTitle, color: safeColor });
            createdGroupsCount++;
          }
        } catch (gErr) {
          groupErrors.push(`${cleanTitle}: ${formatUserFriendlyError(gErr)}`);
          recordPerfLog("ERR", "RESTORE", `Fallo al crear grupo "${cleanTitle}": ${gErr.message}`);
        }
      }

      for (const ug of [...updatedGroupsAZ].reverse()) {
        const cleanTitle = String(ug.title).trim();
        const cleanAscii = normalizeTextAscii(cleanTitle);
        const safeColor = normalizeFirefoxColor(ug.color);
        const liveMatch = findVaultEntryForGroupTitle(liveMap, cleanTitle);
        const liveInfo = liveMatch?.group || Object.values(liveMap).find(lm => normalizeTextAscii(lm?.title) === cleanAscii) || null;

        try {
          if (liveInfo && liveInfo.groupId !== null && liveInfo.groupId !== undefined) {
            const seenFps = new Set(liveInfo.fingerprints || []);
            const newTabIds = [];
            // N1: Aplicar tope estricto MAX_IMPORT_TABS_PER_GROUP también al ampliar grupos abiertos
            const remainingAllowed = Math.max(0, MAX_IMPORT_TABS_PER_GROUP - (liveInfo.count || 0));
            const safeMissingTabs = (Array.isArray(ug.missingTabs) ? ug.missingTabs : []).slice(0, remainingAllowed);

            for (const mt of safeMissingTabs) {
              if (!mt?.url || !isValidBookingUrl(mt.url)) continue;
              const cleanMtUrl = cleanBookingUrlParams(mt.url);
              const fp = getTabFingerprint(cleanMtUrl);
              if (seenFps.has(fp)) continue;
              seenFps.add(fp);

              const newTab = await createSuspendedBookingTab(
                cleanMtUrl,
                sanitizeTruncatedText(mt.title || cleanTitle, MAX_GROUP_TITLE_LEN)
              );
              newTabIds.push(newTab.id);
              allCreatedTabIds.push(newTab.id);
              addedTabsCount++;
              processedInBatch++;

              await browser.tabs.group({ groupId: liveInfo.groupId, tabIds: [newTab.id] });

              if (processedInBatch >= RESTORE_BATCH_SIZE) {
                processedInBatch = 0;
                await new Promise(r => setTimeout(r, 35));
              }
            }

            if (newTabIds.length > 0) {
              await enforceGroupCollapsedAndDiscarded(liveInfo.groupId, cleanTitle, safeColor, newTabIds);
              touchedGroups.push({ groupId: liveInfo.groupId, title: cleanTitle, color: safeColor });
              expandedGroupsCount++;
            } else {
              skippedCount++;
            }
          } else {
            const seenFps = new Set();
            const createdTabIds = [];
            let gId = null;

            for (const t of ug.allTabs) {
              if (!t?.url || !isValidBookingUrl(t.url)) continue;
              const fp = t.fingerprint || getTabFingerprint(t.url);
              if (seenFps.has(fp)) continue;
              seenFps.add(fp);

              const newTab = await createSuspendedBookingTab(t.url, t.title || cleanTitle);
              createdTabIds.push(newTab.id);
              allCreatedTabIds.push(newTab.id);
              addedTabsCount++;
              processedInBatch++;

              if (gId === null) {
                gId = await browser.tabs.group({ tabIds: [newTab.id] });
                await enforceGroupCollapsedAndDiscarded(gId, cleanTitle, safeColor, [newTab.id]);
              } else {
                await browser.tabs.group({ groupId: gId, tabIds: [newTab.id] });
              }

              if (processedInBatch >= RESTORE_BATCH_SIZE) {
                processedInBatch = 0;
                await new Promise(r => setTimeout(r, 35));
              }
            }

            if (gId !== null) {
              await enforceGroupCollapsedAndDiscarded(gId, cleanTitle, safeColor, createdTabIds);
              touchedGroups.push({ groupId: gId, title: cleanTitle, color: safeColor });
              createdGroupsCount++;
            }
          }
        } catch (gErr) {
          groupErrors.push(`${cleanTitle}: ${formatUserFriendlyError(gErr)}`);
          recordPerfLog("ERR", "RESTORE", `Fallo al ampliar grupo "${cleanTitle}": ${gErr.message}`);
        }
      }

      if (touchedGroups.length > 0 || allCreatedTabIds.length > 0) {
        await runFinalZeroRamSweep(anchorTabId, touchedGroups, allCreatedTabIds);
      }
    }

    const stored = await browser.storage.local.get("savedGroupsVault");
    const rawVault = Object.assign(Object.create(null), stored.savedGroupsVault || {});

    for (const k of Object.keys(rawVault)) {
      const item = rawVault[k];
      if (!item || isPhantomGroupTitle(k) || isPhantomGroupTitle(item.title)) {
        delete rawVault[k];
      }
    }

    allIncoming.forEach(inc => {
      if (!inc.title || isPhantomGroupTitle(inc.title) || !Array.isArray(inc.tabs)) return;
      const cleanTitle = String(inc.title).trim();
      const baseKey = normalizeGroupKey(cleanTitle);
      let key = baseKey;
      const disambigKey = `${baseKey}::${cleanTitle}`;
      if (Object.hasOwn(rawVault, disambigKey)) {
        key = disambigKey;
      } else if (Object.hasOwn(rawVault, baseKey) && String(rawVault[baseKey]?.title || "").trim() !== cleanTitle) {
        key = disambigKey;
      }
      const safeColor = normalizeFirefoxColor(inc.color);

      const seenFps = new Set();
      const validTabs = [];
      for (const t of inc.tabs) {
        if (!t?.url || !isValidBookingUrl(t.url)) continue;
        const sanitizedUrl = cleanBookingUrlParams(t.url);
        const fp = t.fingerprint || getTabFingerprint(sanitizedUrl);
        if (!seenFps.has(fp)) {
          seenFps.add(fp);
          validTabs.push({
            title: t.title || "Booking.com",
            url: sanitizedUrl,
            fingerprint: fp
          });
        }
      }
      if (validTabs.length === 0) return;

      const incSearchDest = String(inc.searchDestination || "").trim();
      const cleanIncSearchDest = incSearchDest && normalizeTextAscii(incSearchDest) !== normalizeTextAscii(cleanTitle)
        ? incSearchDest
        : "";

      if (!Object.hasOwn(rawVault, key)) {
        if (Object.keys(rawVault).length >= MAX_IMPORT_GROUPS) return;
        rawVault[key] = {
          title: cleanTitle,
          searchDestination: cleanIncSearchDest,
          color: safeColor,
          updatedAt: new Date().toISOString(),
          tabs: validTabs
        };
      } else {
        rawVault[key].color = safeColor;
        if (cleanIncSearchDest) {
          rawVault[key].searchDestination = cleanIncSearchDest;
        }
        validTabs.forEach(vt => {
          if (!rawVault[key].tabs.some(et => et.fingerprint === vt.fingerprint)) {
            rawVault[key].tabs.push(vt);
          }
        });
        rawVault[key].updatedAt = new Date().toISOString();
      }
    });

    const sortedVault = buildSortedVaultPreservingCase(rawVault);
    const saveRes = await safeStorageSet({ savedGroupsVault: sortedVault });
    if (!saveRes.ok) {
      throw new Error(saveRes.error || "No se pudo guardar la bóveda en almacenamiento local.");
    }
    releaseOperationLock(diffOpName, lock.genId);
    await captureOpenGroupsToVault(false, false, false);

    const durationMs = performance.now() - t0;
    const durLabel = formatDurationMs(durationMs);

    if (groupErrors.length > 0) {
      await setStatusBadge("ERR");
      recordPerfLog("WARN", "RESTORE", `Restauración parcial con ${groupErrors.length} errores.`, durationMs);
      return {
        ok: false,
        durationMs,
        error: t("bgDiffPartialErr", `Restauración parcial en ${durLabel} (${createdGroupsCount} creados, ${addedTabsCount} pestañas). Errores: ${groupErrors.join(" | ")}`, { dur: durLabel, groups: createdGroupsCount, tabs: addedTabsCount, errors: groupErrors.join(" | ") })
      };
    }

    if (!vaultOnly && createdGroupsCount === 0 && expandedGroupsCount === 0 && addedTabsCount === 0) {
      await setStatusBadge("OK");
      recordPerfLog("INFO", "RESTORE", `Sin acciones pendientes (${skippedCount} grupos ya restaurados).`, durationMs);
      return {
        ok: true,
        alreadyRestored: true,
        durationMs,
        msg: t("bgDiffAlreadyAll", `ℹ️ Todos los grupos y pestañas seleccionados ya estaban restaurados en Firefox (${skippedCount} omitidos sin duplicar) [${durLabel}].`, { skipped: skippedCount, dur: durLabel })
      };
    }

    await setStatusBadge("OK");
    recordPerfLog(
      "PERF",
      "RESTORE",
      `Completado: ${createdGroupsCount} creados, ${expandedGroupsCount} ampliados, ${addedTabsCount} pestañas hibernadas (0 RAM).`,
      durationMs
    );

    const msg = vaultOnly
      ? t("bgDiffVaultStoredOk", `✅ Respaldo almacenado en la Bóveda Local en ${durLabel} (0 pestañas creadas en barra).`, { dur: durLabel })
      : t("bgDiffRestoreFullOk", `✅ Restauración exitosa sin abrir pestañas (0 RAM, orden A → Z) en ${durLabel}: ${createdGroupsCount} grupos creados, ${expandedGroupsCount} ampliados y ${addedTabsCount} pestañas hibernadas.`, { dur: durLabel, created: createdGroupsCount, expanded: expandedGroupsCount, tabs: addedTabsCount });
    return { ok: true, msg, durationMs };
  } catch (err) {
    const durationMs = performance.now() - t0;
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "RESTORE", `Excepción crítica: ${err.message}`, durationMs);
    return { ok: false, durationMs, error: formatUserFriendlyError(err, "bgDiffRestoreErrFriendly", "No se pudieron restaurar los grupos. Inténtalo de nuevo.") };
  } finally {
    releaseOperationLock(diffOpName, lock.genId);
  }
}

async function restoreSingleGroupFromVault(groupKey) {
  await ensureI18nReady();
  const restoreOpName = t("opLockRestore", "Restauración de grupo");
  const lock = acquireOperationLock(restoreOpName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  try {
    await setStatusBadge("SYNC");
    const [activeBefore] = await browser.tabs.query({ active: true, currentWindow: true });
    const anchorTabId = activeBefore ? activeBefore.id : null;

    const stored = await browser.storage.local.get("savedGroupsVault");
    const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const grp = Object.hasOwn(vault, groupKey) ? vault[groupKey] : null;

    if (!grp || !Array.isArray(grp.tabs) || grp.tabs.length === 0) {
      await setStatusBadge("ERR");
      return { ok: false, error: t("bgVaultNoTabs", "El grupo seleccionado no contiene pestañas en la bóveda.") };
    }

    const cleanTitle = String(grp.title).trim();
    const safeColor = normalizeFirefoxColor(grp.color);
    const openGroups = await browser.tabGroups.query({});
    const existingOpen = findOpenGroupForVaultEntry(openGroups, grp, groupKey);

    if (existingOpen) {
      const gTabs = await browser.tabs.query({ groupId: existingOpen.id });
      const existingFps = new Set(gTabs.map(t => getTabFingerprint(t.url)));
      const missing = grp.tabs.filter(
        t => t?.url && isValidBookingUrl(t.url) && !existingFps.has(t.fingerprint || getTabFingerprint(t.url))
      );

      if (missing.length === 0) {
        await enforceGroupCollapsedAndDiscarded(existingOpen.id, cleanTitle, safeColor, gTabs.map(t => t.id));
        const durLabel = formatDurationMs(performance.now() - t0);
        await setStatusBadge("OK");
        return {
          ok: true,
          alreadyRestored: true,
          msg: t("bgVaultAlreadyRestored", `ℹ️ El grupo «${cleanTitle}» ya estaba restaurado en Firefox (${gTabs.length} pestañas) [${durLabel}].`, { title: cleanTitle, count: gTabs.length, dur: durLabel })
        };
      }

      const newIds = [];
      for (const mt of missing) {
        const nt = await createSuspendedBookingTab(mt.url, mt.title || cleanTitle);
        newIds.push(nt.id);
        await browser.tabs.group({ groupId: existingOpen.id, tabIds: [nt.id] });
      }
      await enforceGroupCollapsedAndDiscarded(existingOpen.id, cleanTitle, safeColor, newIds);
      await runFinalZeroRamSweep(anchorTabId, [{ groupId: existingOpen.id, title: cleanTitle, color: safeColor }], newIds);
      releaseOperationLock(restoreOpName, lock.genId);
      await captureOpenGroupsToVault(false, false, false);
      const durationMs = performance.now() - t0;
      await setStatusBadge("OK");
      recordPerfLog("PERF", "RESTORE_ONE", `Grupo "${cleanTitle}" ampliado (+${missing.length} pestañas).`, durationMs);
      return {
        ok: true,
        msg: t("bgVaultUpdatedCollapsed", `✅ Grupo «${cleanTitle}» actualizado y contraído (+${missing.length} pestañas hibernadas en modo 0 RAM) [${formatDurationMs(durationMs)}].`, { title: cleanTitle, added: missing.length, dur: formatDurationMs(durationMs) })
      };
    } else {
      const seenFps = new Set();
      const createdIds = [];
      let gId = null;

      for (const t of grp.tabs) {
        if (!t?.url || !isValidBookingUrl(t.url)) continue;
        const fp = t.fingerprint || getTabFingerprint(t.url);
        if (seenFps.has(fp)) continue;
        seenFps.add(fp);

        const nt = await createSuspendedBookingTab(t.url, t.title || cleanTitle);
        createdIds.push(nt.id);
        if (gId === null) {
          gId = await browser.tabs.group({ tabIds: [nt.id] });
          await enforceGroupCollapsedAndDiscarded(gId, cleanTitle, safeColor, [nt.id]);
        } else {
          await browser.tabs.group({ groupId: gId, tabIds: [nt.id] });
        }
      }

      if (gId !== null) {
        await enforceGroupCollapsedAndDiscarded(gId, cleanTitle, safeColor, createdIds);
        await runFinalZeroRamSweep(anchorTabId, [{ groupId: gId, title: cleanTitle, color: safeColor }], createdIds);
      }
      releaseOperationLock(restoreOpName, lock.genId);
      await captureOpenGroupsToVault(false, false, false);
      const durationMs = performance.now() - t0;
      await setStatusBadge("OK");
      recordPerfLog("PERF", "RESTORE_ONE", `Grupo "${cleanTitle}" restaurado (${createdIds.length} pestañas, 0 RAM).`, durationMs);
      return {
        ok: true,
        msg: t("bgVaultRestoredCollapsed", `✅ Grupo «${cleanTitle}» restaurado y contraído en Firefox (${createdIds.length} pestañas hibernadas, 0 RAM) [${formatDurationMs(durationMs)}].`, { title: cleanTitle, count: createdIds.length, dur: formatDurationMs(durationMs) })
      };
    }
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "RESTORE_ONE", `Error en grupo "${groupKey}": ${err.message}`, performance.now() - t0);
    return { ok: false, error: formatUserFriendlyError(err) };
  } finally {
    releaseOperationLock(restoreOpName, lock.genId);
  }
}

async function openAndActivateVaultGroup(groupKey) {
  await ensureI18nReady();
  const openOpName = t("opLockOpen", "Apertura de grupo");
  const lock = acquireOperationLock(openOpName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  try {
    await setStatusBadge("SYNC");
    const stored = await browser.storage.local.get("savedGroupsVault");
    const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const grp = Object.hasOwn(vault, groupKey) ? vault[groupKey] : null;

    if (!grp || !Array.isArray(grp.tabs) || grp.tabs.length === 0) {
      await setStatusBadge("ERR");
      return { ok: false, error: t("bgVaultNoTabs", "El grupo seleccionado no contiene pestañas en la bóveda.") };
    }

    const cleanTitle = String(grp.title).trim();
    const safeColor = normalizeFirefoxColor(grp.color);
    const openGroups = await browser.tabGroups.query({});
    const existingOpen = findOpenGroupForVaultEntry(openGroups, grp, groupKey);

    let targetGroupId = null;

    if (existingOpen) {
      targetGroupId = existingOpen.id;
      const gTabs = await browser.tabs.query({ groupId: targetGroupId });
      const existingFps = new Set(gTabs.map(t => getTabFingerprint(t.url)));
      const missing = grp.tabs.filter(
        t => t?.url && isValidBookingUrl(t.url) && !existingFps.has(t.fingerprint || getTabFingerprint(t.url))
      );

      if (missing.length > 0) {
        const newIds = [];
        for (const mt of missing) {
          const nt = await createSuspendedBookingTab(mt.url, mt.title || cleanTitle);
          newIds.push(nt.id);
        }
        await browser.tabs.group({ groupId: targetGroupId, tabIds: newIds });
      }
    } else {
      const seenFps = new Set();
      const createdIds = [];
      for (const t of grp.tabs) {
        if (!t?.url || !isValidBookingUrl(t.url)) continue;
        const fp = t.fingerprint || getTabFingerprint(t.url);
        if (seenFps.has(fp)) continue;
        seenFps.add(fp);

        const nt = await createSuspendedBookingTab(t.url, t.title || cleanTitle);
        createdIds.push(nt.id);
      }
      targetGroupId = await browser.tabs.group({ tabIds: createdIds });
    }

    if (browser.tabGroups && browser.tabGroups.update) {
      await browser.tabGroups.update(targetGroupId, {
        title: cleanTitle,
        color: safeColor,
        collapsed: false
      });
    }

    const finalTabs = await browser.tabs.query({ groupId: targetGroupId });
    finalTabs.sort((a, b) => a.index - b.index);
    if (finalTabs.length > 0) {
      await browser.tabs.update(finalTabs[0].id, { active: true });
      if (finalTabs[0].windowId !== undefined && browser.windows && browser.windows.update) {
        try {
          await browser.windows.update(finalTabs[0].windowId, { focused: true });
        } catch {}
      }
    }

    await safeStorageSet({ selectedGroupId: targetGroupId });
    releaseOperationLock(openOpName, lock.genId);
    await captureOpenGroupsToVault(false, false, false);
    const durationMs = performance.now() - t0;
    await setStatusBadge("OK", targetGroupId);
    recordPerfLog("PERF", "OPEN_GROUP", `Grupo "${cleanTitle}" abierto en barra.`, durationMs);

    return {
      ok: true,
      groupId: targetGroupId,
      msg: t("bgVaultOpenedExpanded", `📂 Grupo «${cleanTitle}» abierto y desplegado en Firefox [${formatDurationMs(durationMs)}].`, { title: cleanTitle, dur: formatDurationMs(durationMs) })
    };
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "OPEN_GROUP", `Error al abrir "${groupKey}": ${err.message}`, performance.now() - t0);
    return { ok: false, error: formatUserFriendlyError(err) };
  } finally {
    releaseOperationLock(openOpName, lock.genId);
  }
}

async function jumpToVaultGroupWithHibernate(groupKey, hibernateGroupId = null) {
  const t0 = performance.now();
  const openRes = await openAndActivateVaultGroup(groupKey);
  if (!openRes || !openRes.ok) {
    return openRes;
  }

  const prevGid = Number(hibernateGroupId);
  if (Number.isInteger(prevGid) && prevGid >= 0 && prevGid !== openRes.groupId) {
    try {
      const openGroups = await browser.tabGroups.query({}).catch(() => []);
      const prevGrp = openGroups.find(g => g.id === prevGid);
      if (prevGrp) {
        const prevTabs = await browser.tabs.query({ groupId: prevGrp.id }).catch(() => []);
        const discardIds = prevTabs.filter(tb => tb && !tb.active).map(tb => tb.id);
        await enforceGroupCollapsedAndDiscarded(
          prevGrp.id,
          prevGrp.title || "",
          normalizeFirefoxColor(prevGrp.color),
          discardIds
        );
        const durLabel = formatDurationMs(performance.now() - t0);
        const prevTitle = String(prevGrp.title || `#${prevGrp.id}`).trim();
        const nextTitleMatch = openRes.msg && String(openRes.msg).match(/«([^»]+)»/);
        const nextTitle = nextTitleMatch ? nextTitleMatch[1] : String(groupKey || "");
        recordPerfLog("INFO", "VAULT_JUMP", `Salto 1-clic a "${nextTitle}" (anterior "${prevTitle}" hibernada a 0 RAM).`);
        return {
          ...openRes,
          hibernatedPrev: true,
          hibernatedTitle: prevTitle,
          msg: t(
            "bgVaultJumpHibernated",
            `⏭️ Saltaste a «${nextTitle}» (anterior «${prevTitle}» hibernada a 0 RAM) [${durLabel}].`,
            { title: nextTitle, prev: prevTitle, dur: durLabel }
          )
        };
      }
    } catch {}
  }

  return openRes;
}


// ============================================================================
// 5. ZONE CONSISTENCY GUARD (UNIFICADOR DE DESTINO) Y AUTO-ESCALERA 0-RAM
// ============================================================================
async function unifyVaultGroupDestination(groupKey) {
  await ensureI18nReady();
  const unifyOpName = t("opLockUnify", "Unificación de destino");
  const lock = acquireOperationLock(unifyOpName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  cancelRequested = false;
  try {
    await setStatusBadge("SYNC");
    const stored = await browser.storage.local.get("savedGroupsVault");
    const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const grp = Object.hasOwn(vault, groupKey) ? vault[groupKey] : null;

    if (!grp || !Array.isArray(grp.tabs) || grp.tabs.length === 0) {
      await setStatusBadge("ERR");
      return { ok: false, error: t("bgVaultNoTabs", "El grupo seleccionado no contiene pestañas en la bóveda.") };
    }

    const analysis = analyzeDestinationConsistency(grp.tabs, getEffectiveGroupDestination(grp));
    if (!analysis.hasMismatch || !analysis.majority) {
      await setStatusBadge("OK");
      return { ok: true, fixedCount: 0, msg: t("bgUnifyAlreadyGroup", `✅ Todas las pestañas de «${grp.title}» ya comparten el mismo destino.`, { title: grp.title }) };
    }

    const majority = analysis.majority;
    const mismatchedIdxSet = new Set(analysis.mismatchedTabs.map(m => m.index));
    const seenFps = new Set();
    const updatedVaultTabs = [];
    let fixedCount = 0;

    grp.tabs.forEach((t, idx) => {
      let targetUrl = cleanBookingUrlParams(t.url);
      let targetTitle = t.title || "Booking.com";

      if (mismatchedIdxSet.has(idx)) {
        const unified = buildUnifiedDestinationUrl(majority.templateUrl, targetUrl);
        if (unified) {
          targetUrl = unified;
          const adultsTag = extractDestinationInfo(unified)?.adults;
          targetTitle = adultsTag ? `${majority.displayName} (${adultsTag} adultos) - Booking.com` : `${majority.displayName} - Booking.com`;
          fixedCount++;
        }
      }

      const fp = getTabFingerprint(targetUrl);
      if (!seenFps.has(fp)) {
        seenFps.add(fp);
        updatedVaultTabs.push({
          title: targetTitle,
          url: targetUrl,
          fingerprint: fp
        });
      }
    });

    vault[groupKey] = {
      ...grp,
      updatedAt: new Date().toISOString(),
      tabs: updatedVaultTabs
    };
    const saveRes = await safeStorageSet({ savedGroupsVault: vault });
    if (!saveRes.ok) throw new Error(saveRes.error || "Error de cuota al guardar destino unificado.");

    // Si el grupo también está abierto en Firefox, unificar también las pestañas vivas desviadas
    let liveFixedCount = 0;
    const openGroups = await browser.tabGroups.query({});
    const existingOpen = findOpenGroupForVaultEntry(openGroups, grp, groupKey);
    if (existingOpen) {
      const wasCollapsed = Boolean(existingOpen.collapsed);
      const [activeBefore] = await browser.tabs.query({ active: true, currentWindow: true });
      const anchorTabId = activeBefore ? activeBefore.id : null;

      const liveTabs = (await browser.tabs.query({ groupId: existingOpen.id }))
        .sort((a, b) => a.index - b.index)
        .filter(t => t.url && isValidBookingUrl(t.url));

      const liveAnalysis = analyzeDestinationConsistency(liveTabs, getEffectiveGroupDestination(grp));
      if (liveAnalysis.hasMismatch) {
        const touchedIds = [];
        const unifyVaultInFlight = new Set();
        for (let mIdx = 0; mIdx < liveAnalysis.mismatchedTabs.length; mIdx++) {
          const m = liveAnalysis.mismatchedTabs[mIdx];
          const unified = buildUnifiedDestinationUrl(majority.templateUrl, m.url);
          if (unified && unified !== m.url && m.tabId !== null) {
            await waitForConcurrencySlot(unifyVaultInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
            await purgeTabsSessionTelemetry(m.tabId);
            pendingPostLoadGuards.delete(m.tabId);
            tabLoadingSinceMs.set(m.tabId, Date.now());
            await browser.tabs.update(m.tabId, { url: unified });
            unifyVaultInFlight.add(m.tabId);
            touchedIds.push(m.tabId);
            liveFixedCount++;
            if (mIdx < liveAnalysis.mismatchedTabs.length - 1) {
              const uDelay = 480 + Math.floor(Math.random() * 200);
              await new Promise(resolve => setTimeout(resolve, uDelay));
            }
          }
        }
        if (wasCollapsed && touchedIds.length > 0) {
          await enforceGroupCollapsedAndDiscarded(existingOpen.id, grp.title, grp.color, touchedIds);
          await runFinalZeroRamSweep(anchorTabId, [{ groupId: existingOpen.id, title: grp.title, color: normalizeFirefoxColor(grp.color) }], touchedIds);
        }
      }
    }

    const durationMs = performance.now() - t0;
    await setStatusBadge("OK");
    recordPerfLog(
      "PERF",
      "ZONE_GUARD",
      `Destino unificado en "${grp.title}" hacia "${majority.displayName}" (${fixedCount} en bóveda${liveFixedCount > 0 ? `, ${liveFixedCount} en barra` : ""}).`,
      durationMs
    );

    return {
      ok: true,
      fixedCount,
      liveFixedCount,
      msg: t("bgUnifyGroupDone", `🔧 Destino unificado en «${grp.title}» hacia «${majority.displayName}» (${fixedCount} pestaña(s) corregida(s)) [${formatDurationMs(durationMs)}].`, { title: grp.title, dest: majority.displayName, count: fixedCount, dur: formatDurationMs(durationMs) })
    };
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "ZONE_GUARD", `Error al unificar destino en "${groupKey}": ${err.message}`, performance.now() - t0);
    return { ok: false, error: formatUserFriendlyError(err) };
  } finally {
    releaseOperationLock(unifyOpName, lock.genId);
  }
}

async function completeOccupancyLadderForVaultGroup(groupKey, wakeTabs = false) {
  await ensureI18nReady();
  const ladderOpName = t("opLockLadder", "Autocompletado de escalera");
  const lock = acquireOperationLock(ladderOpName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  cancelRequested = false;
  try {
    await setStatusBadge("SYNC");
    const [activeBefore] = await browser.tabs.query({ active: true, currentWindow: true });
    const anchorTabId = activeBefore ? activeBefore.id : null;

    const stored = await browser.storage.local.get("savedGroupsVault");
    const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const grp = Object.hasOwn(vault, groupKey) ? vault[groupKey] : null;

    if (!grp || !Array.isArray(grp.tabs) || grp.tabs.length === 0) {
      await setStatusBadge("ERR");
      return { ok: false, error: t("bgVaultNoTabs", "El grupo seleccionado no contiene pestañas en la bóveda.") };
    }

    const ladder = analyzeOccupancyLadder(grp.tabs);
    if (!ladder.hasLadder || ladder.missing.length === 0) {
      await setStatusBadge("OK");
      return { ok: true, addedCount: 0, msg: t("bgLadderAlreadyGroup", `✅ La escalera de ocupación de «${grp.title}» ya está completa.`, { title: grp.title }) };
    }

    // Elegir la URL plantilla del destino mayoritario para no clonar una pestaña desviada
    const zoneCheck = analyzeDestinationConsistency(grp.tabs, getEffectiveGroupDestination(grp));
    const templateUrl = zoneCheck.majority?.templateUrl || cleanBookingUrlParams(grp.tabs[0].url);
    const destLabel = zoneCheck.majority?.displayName || grp.title;

    if (!templateUrl || !isValidBookingUrl(templateUrl)) {
      await setStatusBadge("ERR");
      return { ok: false, error: t("bgLadderNoBaseUrl", "No se encontró una URL base válida de Booking.com en el grupo.") };
    }

    // Estándar operativo: generar y ordenar siempre en sentido descendente (ej. 10p -> 2p)
    const isDescending = true;

    const missingOrdered = isDescending ? [...ladder.missing].sort((a, b) => b - a) : [...ladder.missing].sort((a, b) => a - b);
    const seenFps = new Set(grp.tabs.map(t => t.fingerprint || getTabFingerprint(t.url)));
    const newTabEntries = [];

    for (const adults of missingOrdered) {
      const builtUrl = buildLadderTabUrl(templateUrl, adults);
      if (!builtUrl) continue;
      const fp = getTabFingerprint(builtUrl);
      if (seenFps.has(fp)) continue;
      seenFps.add(fp);
      newTabEntries.push({
        adults,
        title: `${destLabel} (${adults} adultos) - Booking.com`,
        url: builtUrl,
        fingerprint: fp
      });
    }

    if (newTabEntries.length === 0) {
      await setStatusBadge("OK");
      return { ok: true, addedCount: 0, msg: t("bgLadderNoNewSteps", `ℹ️ No hubo nuevos escalones por añadir en «${grp.title}».`, { title: grp.title }) };
    }

    // Combinar y ordenar las pestañas de la bóveda respetando el orden natural (descendente o ascendente)
    const combinedTabs = [
      ...grp.tabs,
      ...newTabEntries.map(({ title, url, fingerprint }) => ({ title, url, fingerprint }))
    ];
    combinedTabs.sort((a, b) => {
      let na = NaN;
      let nb = NaN;
      try { na = Number(new URL(a.url).searchParams.get("group_adults")); } catch {}
      try { nb = Number(new URL(b.url).searchParams.get("group_adults")); } catch {}
      if (!Number.isFinite(na) || !Number.isFinite(nb)) return 0;
      return isDescending ? nb - na : na - nb;
    });

    vault[groupKey] = {
      ...grp,
      updatedAt: new Date().toISOString(),
      tabs: combinedTabs
    };
    const saveRes = await safeStorageSet({ savedGroupsVault: vault });
    if (!saveRes.ok) throw new Error(saveRes.error || "Error de cuota al guardar destino unificado.");

    // Si el grupo está abierto en Firefox, inyectar las pestañas faltantes en modo suspendido (0 RAM)
    let injectedInLiveCount = 0;
    const openGroups = await browser.tabGroups.query({});
    const existingOpen = findOpenGroupForVaultEntry(openGroups, grp, groupKey);

    if (existingOpen) {
      const wasCollapsed = Boolean(existingOpen.collapsed);
      const safeColor = normalizeFirefoxColor(grp.color);
      const liveTabs = await browser.tabs.query({ groupId: existingOpen.id });
      liveTabs.sort((a, b) => a.index - b.index);
      const targetWinId = liveTabs[0]?.windowId ?? existingOpen.windowId ?? null;
      const liveFps = new Set(liveTabs.map(t => getTabFingerprint(t.url)));
      const createdIds = [];

      let leadIn = null;
      let leadOut = null;
      if (liveTabs.length > 0 && liveTabs[0].url) {
        try {
          const lu = new URL(liveTabs[0].url);
          leadIn = lu.searchParams.get("checkin");
          leadOut = lu.searchParams.get("checkout");
        } catch {}
      }

      const expectedTargets = new Map();
      const ladderVaultInFlight = new Set();
      const shouldWake = Boolean(wakeTabs);

      for (let i = 0; i < newTabEntries.length; i++) {
        const item = newTabEntries[i];
        if (liveFps.has(item.fingerprint)) continue;
        let finalUrl = item.url;
        if (leadIn && leadOut) {
          const dated = buildDirectTargetUrl(finalUrl, leadIn, leadOut);
          if (dated) finalUrl = dated;
        }
        if (shouldWake) {
          await waitForConcurrencySlot(ladderVaultInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
        }
        const nt = shouldWake
          ? await createAwakeBookingTab(finalUrl, targetWinId)
          : await createSuspendedBookingTab(finalUrl, item.title, targetWinId);
        if (shouldWake) {
          tabLoadingSinceMs.set(nt.id, Date.now());
          ladderVaultInFlight.add(nt.id);
        }
        createdIds.push(nt.id);
        await browser.tabs.group({ groupId: existingOpen.id, tabIds: [nt.id] });
        if (shouldWake && leadIn && leadOut) {
          expectedTargets.set(nt.id, { newIn: leadIn, newOut: leadOut, expectedUrl: finalUrl, expectedAdults: item.adults });
        }
        injectedInLiveCount++;
        if (shouldWake && i < newTabEntries.length - 1) {
          const ladderDelay = 520 + Math.floor(Math.random() * 240);
          await new Promise(resolve => setTimeout(resolve, ladderDelay));
        }
      }

      if (createdIds.length > 0) {
        try {
          const updatedGroupTabs = await browser.tabs.query({ groupId: existingOpen.id });
          updatedGroupTabs.sort((a, b) => a.index - b.index);
          const startIndex = updatedGroupTabs.length > 0 ? updatedGroupTabs[0].index : 0;
          const desiredOrder = [...updatedGroupTabs].sort((a, b) => {
            let na = NaN;
            let nb = NaN;
            try { na = Number(new URL(a.url).searchParams.get("group_adults")); } catch {}
            try { nb = Number(new URL(b.url).searchParams.get("group_adults")); } catch {}
            if (!Number.isFinite(na) && !Number.isFinite(nb)) return a.index - b.index;
            if (!Number.isFinite(na)) return 1;
            if (!Number.isFinite(nb)) return -1;
            if (na === nb) return a.index - b.index;
            return isDescending ? nb - na : na - nb;
          });
          for (let pos = 0; pos < desiredOrder.length; pos++) {
            await browser.tabs.move(desiredOrder[pos].id, { index: startIndex + pos });
          }
        } catch {}

        if (shouldWake) {
          if (wasCollapsed && browser.tabGroups && browser.tabGroups.update) {
            try { await browser.tabGroups.update(existingOpen.id, { collapsed: false }); } catch {}
          }
          if (expectedTargets.size > 0) {
            await verifyAndFixTabDates(expectedTargets);
          }
        } else {
          if (browser.tabs.discard) {
            try { await browser.tabs.discard(createdIds); } catch {}
          }
          if (wasCollapsed) {
            await enforceGroupCollapsedAndDiscarded(existingOpen.id, grp.title, safeColor, createdIds);
            await runFinalZeroRamSweep(anchorTabId, [{ groupId: existingOpen.id, title: grp.title, color: safeColor }], createdIds);
          }
        }
      }
    }

    const durationMs = performance.now() - t0;
    const addedListLabel = newTabEntries.map(e => `${e.adults}p`).join(", ");
    await setStatusBadge("OK");
    releaseOperationLock(ladderOpName, lock.genId);
    invalidateBadgeCache();
    scheduleBadgeUpdate(null, true);

    recordPerfLog(
      "PERF",
      "LADDER_BUILD",
      `Escalera completada en "${grp.title}" (+${newTabEntries.length}: ${addedListLabel}; ${injectedInLiveCount} inyectadas en Firefox 0 RAM).`,
      durationMs
    );

    return {
      ok: true,
      addedCount: newTabEntries.length,
      injectedInLiveCount,
      msg: t("bgLadderGroupDone", `✨ Escalera completada en «${grp.title}»: añadidos ${addedListLabel} (${injectedInLiveCount > 0 ? t("bgLadderLiveInjected", `${injectedInLiveCount} inyectadas en Firefox en 0 RAM`, { count: injectedInLiveCount }) : t("bgLadderVaultSaved", "guardados en bóveda")}) [${formatDurationMs(durationMs)}].`, { title: grp.title, steps: addedListLabel, liveNote: injectedInLiveCount > 0 ? t("bgLadderLiveInjected", `${injectedInLiveCount} inyectadas en Firefox en 0 RAM`, { count: injectedInLiveCount }) : t("bgLadderVaultSaved", "guardados en bóveda"), dur: formatDurationMs(durationMs) })
    };
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "LADDER_BUILD", `Error al completar escalera en "${groupKey}": ${err.message}`, performance.now() - t0);
    return { ok: false, error: formatUserFriendlyError(err) };
  } finally {
    releaseOperationLock(ladderOpName, lock.genId);
  }
}


// ============================================================================
// 6. EDICIÓN RÁPIDA DE GRUPOS EN BÓVEDA LOCAL Y ATAJOS GLOBALES (v0.5.0)
// ============================================================================
async function editVaultGroupMeta(groupKey, newTitleRaw, newColorRaw, newSearchDestRaw = "") {
  await ensureI18nReady();
  const opName = t("opLockVaultEdit", "Edición de grupo en bóveda");
  const lock = acquireOperationLock(opName, false);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }

  const t0 = performance.now();
  try {
    const newTitle = String(newTitleRaw || "").trim();
    if (!newTitle || isPhantomGroupTitle(newTitle)) {
      return { ok: false, error: t("bgInvalidGroupName", "El nombre del grupo no es válido o está vacío.") };
    }

    const cleanDestInput = String(newSearchDestRaw || "").trim();
    // Si está vacío o coincide con el título, se guarda vacío para heredar automáticamente el nombre del grupo
    const searchDestination = cleanDestInput && normalizeTextAscii(cleanDestInput) !== normalizeTextAscii(newTitle)
      ? cleanDestInput
      : "";

    const newColor = normalizeFirefoxColor(newColorRaw);
    const stored = await browser.storage.local.get(["savedGroupsVault", "propertiesCatalog"]);
    const rawVault = Object.assign(Object.create(null), stored.savedGroupsVault || {});

    if (!Object.hasOwn(rawVault, groupKey)) {
      return { ok: false, error: t("bgEditGroupMissing", "El grupo seleccionado ya no existe en la bóveda local.") };
    }

    const currentGroup = rawVault[groupKey];
    const oldTitle = String(currentGroup.title || "").trim();
    const newBaseKey = normalizeGroupKey(newTitle);

    // Validar colisión con otro grupo distinto existente en la bóveda
    for (const [existingKey, existingGrp] of Object.entries(rawVault)) {
      if (existingKey === groupKey) continue;
      if (normalizeGroupKey(existingGrp?.title) === newBaseKey) {
        return {
          ok: false,
          error: t("bgEditGroupDupName", `Ya existe otro grupo llamado «${existingGrp.title}» en la bóveda local. Elige un nombre distinto.`, { title: existingGrp.title })
        };
      }
    }

    delete rawVault[groupKey];
    rawVault[newBaseKey] = {
      ...currentGroup,
      title: newTitle,
      searchDestination,
      color: newColor,
      updatedAt: new Date().toISOString()
    };

    const sortedVault = buildSortedVaultPreservingCase(rawVault);
    const saveRes = await safeStorageSet({ savedGroupsVault: sortedVault });
    if (!saveRes.ok) {
      throw new Error(saveRes.error || "No se pudo guardar el grupo editado en storage.local.");
    }

    // Si cambió el nombre del grupo, migrar zona en alojamientos, reglas de zona y competidores ignorados bajo mutex de catálogo
    if (oldTitle && normalizeTextAscii(oldTitle) !== normalizeTextAscii(newTitle)) {
      await runCatalogWriteMutex(async () => {
        const catStore = await browser.storage.local.get("propertiesCatalog");
        if (!catStore.propertiesCatalog) return;
        const cleanCat = normalizePropertiesCatalog(catStore.propertiesCatalog);
        const nowIso = new Date().toISOString();
        const oldAscii = normalizeTextAscii(oldTitle);
        const oldZoneKey = normalizeZoneRuleKey(oldTitle);
        const newZoneKey = normalizeZoneRuleKey(newTitle);
        let touchedCat = false;

        cleanCat.items = (cleanCat.items || []).map(it => {
          if (normalizeTextAscii(it.zone) === oldAscii) {
            touchedCat = true;
            return { ...it, zone: newTitle, updatedAt: nowIso };
          }
          return it;
        });

        const nextZoneRules = Object.assign(Object.create(null), cleanCat.zoneRules || {});
        if (oldZoneKey && newZoneKey && oldZoneKey !== newZoneKey && Object.hasOwn(nextZoneRules, oldZoneKey)) {
          const oldRule = nextZoneRules[oldZoneKey];
          if (!Object.hasOwn(nextZoneRules, newZoneKey) && oldRule) {
            nextZoneRules[newZoneKey] = {
              ...oldRule,
              zone: newTitle,
              updatedAt: nowIso
            };
          }
          delete nextZoneRules[oldZoneKey];
          touchedCat = true;
        } else if (newZoneKey && Object.hasOwn(nextZoneRules, newZoneKey) && nextZoneRules[newZoneKey]) {
          if (nextZoneRules[newZoneKey].zone !== newTitle) {
            nextZoneRules[newZoneKey] = { ...nextZoneRules[newZoneKey], zone: newTitle, updatedAt: nowIso };
            touchedCat = true;
          }
        }

        const nextIgnored = (cleanCat.ignoredCompetitors || []).map(ign => {
          if (normalizeTextAscii(ign.zone) === oldAscii) {
            touchedCat = true;
            return { ...ign, zone: newTitle, updatedAt: nowIso };
          }
          return ign;
        });

        if (touchedCat) {
          const updatedCatalog = normalizePropertiesCatalog({
            ...cleanCat,
            zoneRules: nextZoneRules,
            ignoredCompetitors: nextIgnored
          });
          await safeStorageSet({ propertiesCatalog: updatedCatalog });
        }
      });
    }

    // Si el grupo está abierto actualmente en Firefox, sincronizar título y color en vivo
    let updatedLiveGroup = false;
    try {
      const openGroups = await browser.tabGroups.query({});
      const existingOpen = findOpenGroupForVaultEntry(openGroups, { title: oldTitle }, groupKey);
      if (existingOpen && browser.tabGroups && browser.tabGroups.update) {
        await browser.tabGroups.update(existingOpen.id, {
          title: newTitle,
          color: newColor
        });
        updatedLiveGroup = true;
      }
    } catch {}

    releaseOperationLock(opName, lock.genId);
    invalidateBadgeCache();
    scheduleBadgeUpdate(null, true);

    const durationMs = performance.now() - t0;
    await setStatusBadge("OK");
    recordPerfLog(
      "PERF",
      "VAULT_EDIT",
      `Grupo editado: "${oldTitle}" → "${newTitle}" (color: ${newColor}${updatedLiveGroup ? ", sincronizado en barra" : ""}).`,
      durationMs
    );

    return {
      ok: true,
      newKey: newBaseKey,
      updatedLiveGroup,
      msg: t("bgEditGroupDone", `✏️ Grupo actualizado: «${newTitle}» (${newColor})${updatedLiveGroup ? t("bgEditGroupLiveSynced", " y sincronizado en la barra de Firefox") : ""} [${formatDurationMs(durationMs)}].`, { title: newTitle, color: newColor, liveNote: updatedLiveGroup ? t("bgEditGroupLiveSynced", " y sincronizado en la barra de Firefox") : "", dur: formatDurationMs(durationMs) })
    };
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "VAULT_EDIT", `Error al editar grupo "${groupKey}": ${err.message}`, performance.now() - t0);
    return { ok: false, error: formatUserFriendlyError(err) };
  } finally {
    releaseOperationLock(opName, lock.genId);
  }
}


// ============================================================================
// v0.7.10: FRENO ADAPTATIVO ANTI-BLOQUEO (F4), CONTEXTO FERIADOS (F6) & ANOMALÍAS (F7)
// ============================================================================
const recentCascadeReqTimestamps = [];
let lastCascadeEndMs = 0;
let lastBookingPageErrorMs = 0;
let lastNight1CopyState = { groupId: -1, checkin: "", atMs: 0 };
const NIGHT2_UNLOCK_DELAY_MS = 2000;
const NIGHT2_UNLOCK_WINDOW_MS = 90000;

let pendingAutoCopy = { active: false, groupId: -1, requestedAt: 0 };
let pendingAutoCopyGen = 0;
let pending2NGrace = null;
const groupFlatCompHighlightMap = new Map();

async function broadcastFlatCompHighlightToGroup(groupId, flatCompInfo, tabSignalsByPax = null) {
  const gid = Number(groupId);
  if (!Number.isInteger(gid) || gid < 0) return;
  const activeInfo = (flatCompInfo && flatCompInfo.applied && flatCompInfo.refCompKey) ? flatCompInfo : null;
  const cleanSignals = (tabSignalsByPax && typeof tabSignalsByPax === "object") ? tabSignalsByPax : null;
  const sigFlat = activeInfo
    ? `${activeInfo.refCompKey}|${activeInfo.rangeLabel}|${activeInfo.pricePerNight}|${(activeInfo.smoothedAdults || []).join(",")}|${canonicalJsonStringify(activeInfo.smoothedPricesByPax || {})}|${activeInfo.checkin || ""}|${activeInfo.nights || ""}`
    : "";
  const sigSignals = cleanSignals ? canonicalJsonStringify(cleanSignals) : "";
  const sig = (sigFlat || sigSignals) ? `${sigFlat}||${sigSignals}` : "";
  const prev = groupFlatCompHighlightMap.get(gid);
  if ((!prev && !sig) || (prev && prev.sig === sig)) return;

  if (sig) {
    setBoundedMapEntry(groupFlatCompHighlightMap, gid, { sig, info: activeInfo, signals: cleanSignals });
  } else {
    groupFlatCompHighlightMap.delete(gid);
  }
  try {
    const gTabs = await browser.tabs.query({ groupId: gid });
    await Promise.all(
      gTabs
        .filter(tb => tb && tb.url && isValidBookingUrl(tb.url) && !tb.discarded)
        .map(tb => browser.tabs.sendMessage(tb.id, { action: "setFlatCompHighlight", flatCompInfo: activeInfo, tabSignalsByPax: cleanSignals }).catch(() => {}))
    );
  } catch {}
}

async function cancelPendingAutoCopyForGroup(groupId = null, reason = "") {
  await hydratePendingAutoCopyStateOnce();
  if (!pendingAutoCopy.active) return false;
  if (groupId !== null && groupId !== undefined && Number(pendingAutoCopy.groupId) !== Number(groupId)) {
    return false;
  }
  pendingAutoCopyGen++;
  pendingAutoCopy = { active: false, groupId: -1, requestedAt: 0 };
  await persistPendingAutoCopyState();
  if (reason) {
    recordPerfLog("INFO", "HOTKEY", reason);
  }
  return true;
}

async function resolveWorkingCursorVisual(groupId, tabsList = null, overrideCheckinIso = "") {
  try {
    const st = await browser.storage.local.get(["themeConfig", "zoneCountryCache"]);
    const themeCfg = st.themeConfig || { mode: "dark", seasonMode: "auto" };
    const palette = resolveThemePalette(themeCfg);
    const accentColor = palette?.accent || "#58a6ff";

    const holCtx = await resolveGroupHolidayContext(groupId, tabsList, themeCfg);
    if (overrideCheckinIso && holCtx.countryCode) {
      const targetHol = getHolidayForISO(overrideCheckinIso, holCtx.countryCode, getResolvedUiLang());
      if (targetHol) {
        return { cursorKind: "holiday", accentColor: "#f59e0b" };
      }
    }
    if (holCtx && holCtx.isHoliday) {
      return { cursorKind: "holiday", accentColor: "#f59e0b" };
    }

    const season = resolveActiveSeason(themeCfg);
    return { cursorKind: (season && season !== "none") ? season : "default", accentColor };
  } catch {
    return { cursorKind: "default", accentColor: "#58a6ff" };
  }
}

async function setWorkingCursorOnGroupTabs(groupId, active, overrideCheckinIso = "") {
  try {
    const tabs = await browser.tabs.query({ groupId });
    const openBooking = tabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url) && !tb.discarded);
    let cursorKind = "default";
    let accentColor = "#58a6ff";
    if (active) {
      const vis = await resolveWorkingCursorVisual(groupId, tabs, overrideCheckinIso);
      cursorKind = vis.cursorKind;
      accentColor = vis.accentColor;
    }
    if (openBooking.length > 0) {
      await Promise.all(openBooking.map(tb => browser.tabs.sendMessage(tb.id, {
        action: "setWorkingCursor",
        active: Boolean(active),
        cursorKind,
        accentColor
      }).catch(() => {})));
    }
    return { cursorKind, accentColor };
  } catch {
    return { cursorKind: "default", accentColor: "#58a6ff" };
  }
}

function getReadableRateGuardReason(reasonCode) {
  if (reasonCode === "recent_page_error") return t("rateReasonErr", "Error reciente en Booking.com");
  if (reasonCode === "high_minute_volume" || reasonCode === "moderate_minute_volume") return t("rateReasonVol", "Alto volumen de consultas en 1 min");
  return t("rateReasonRapid", "Cambios consecutivos muy rápidos");
}

async function maybeShowDesktopNotification({ title = "", message = "", idPrefix = "brp" } = {}) {
  try {
    if (!browser.notifications || typeof browser.notifications.create !== "function") return false;
    const st = await browser.storage.local.get("propertiesCatalog");
    const catCfg = normalizePropertiesCatalog(st.propertiesCatalog);
    if (!catCfg.desktopNotificationsEnabled) return false;
    if (browser.permissions && typeof browser.permissions.contains === "function") {
      const hasPerm = await browser.permissions.contains({ permissions: ["notifications"] }).catch(() => false);
      if (!hasPerm) return false;
    }
    const cleanTitle = String(title || t("appName", "PriceRadar Pro")).slice(0, 140);
    const cleanMsg = String(message || "").slice(0, 240);
    if (!cleanTitle && !cleanMsg) return false;
    const notifId = `${idPrefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    await browser.notifications.create(notifId, {
      type: "basic",
      iconUrl: browser.runtime.getURL("icons/icon-96.png"),
      title: cleanTitle,
      message: cleanMsg
    });
    return true;
  } catch {
    return false;
  }
}

function buildFilterChangeSummaryText(diff, lang = "es") {
  const isEn = String(lang || "es").toLowerCase().startsWith("en");
  const parts = [];
  if (diff && Array.isArray(diff.missingNflt) && diff.missingNflt.length > 0) {
    const labels = diff.missingNflt.slice(0, 2).map(tok => formatBookingFilterTokenLabel(tok, lang));
    parts.push(isEn ? `Added: ${labels.join(", ")}` : `Añadido: ${labels.join(", ")}`);
  }
  if (diff && Array.isArray(diff.extraNflt) && diff.extraNflt.length > 0) {
    const labels = diff.extraNflt.slice(0, 2).map(tok => formatBookingFilterTokenLabel(tok, lang));
    parts.push(isEn ? `Removed: ${labels.join(", ")}` : `Quitado: ${labels.join(", ")}`);
  }
  if (diff && diff.orderDiff) {
    parts.push(isEn
      ? `Sort: ${formatBookingOrderLabel(diff.masterOrder, lang)}`
      : `Orden: ${formatBookingOrderLabel(diff.masterOrder, lang)}`);
  }
  return parts.join(" · ");
}

function computeGroupFilterParity(tabs, minCompPax = 2, ignoredPaxSet = new Set()) {
  const { activeTabs } = partitionTabsByMinCompPax(
    (Array.isArray(tabs) ? tabs : []).filter(tb => tb && tb.url && isValidBookingUrl(tb.url)),
    minCompPax,
    ignoredPaxSet
  );
  if (activeTabs.length <= 1) {
    const solo = activeTabs[0] || null;
    return {
      ok: true,
      hasMismatch: false,
      masterTabId: solo ? solo.id : null,
      masterAdults: solo ? getBookingTabAdults(solo) : null,
      masterFilters: solo ? parseBookingFiltersFromUrl(solo.url) : { valid: false, nfltTokens: [], nfltKey: "", order: "" },
      mismatchedTabs: [],
      mismatchCount: 0,
      summaryText: ""
    };
  }
  const masterTab = activeTabs[0];
  const masterFilters = parseBookingFiltersFromUrl(masterTab.url);
  const masterAdults = getBookingTabAdults(masterTab);
  const mismatchedTabs = [];
  for (let i = 1; i < activeTabs.length; i++) {
    const tb = activeTabs[i];
    const f = parseBookingFiltersFromUrl(tb.url);
    const diff = computeBookingFilterDiff(masterFilters, f);
    if (!diff.matches) {
      mismatchedTabs.push({
        tabId: tb.id,
        adults: getBookingTabAdults(tb),
        missingNflt: diff.missingNflt,
        extraNflt: diff.extraNflt,
        orderDiff: diff.orderDiff,
        masterOrder: diff.masterOrder,
        targetOrder: diff.targetOrder
      });
    }
  }
  const uiLangNow = getResolvedUiLang();
  let summaryText = "";
  if (mismatchedTabs.length > 0) {
    const firstM = mismatchedTabs[0];
    const bits = [];
    if (firstM.missingNflt.length > 0) {
      bits.push(t("filterMismatchMissing", `falta "${formatBookingFilterTokenLabel(firstM.missingNflt[0], uiLangNow)}"`, {
        filter: formatBookingFilterTokenLabel(firstM.missingNflt[0], uiLangNow)
      }));
    }
    if (firstM.extraNflt.length > 0) {
      bits.push(t("filterMismatchExtra", `extra "${formatBookingFilterTokenLabel(firstM.extraNflt[0], uiLangNow)}"`, {
        filter: formatBookingFilterTokenLabel(firstM.extraNflt[0], uiLangNow)
      }));
    }
    if (firstM.orderDiff) {
      bits.push(t("filterMismatchOrder", `orden "${formatBookingOrderLabel(firstM.targetOrder, uiLangNow)}"`, {
        order: formatBookingOrderLabel(firstM.targetOrder, uiLangNow)
      }));
    }
    summaryText = bits.join(" · ");
  }
  return {
    ok: true,
    hasMismatch: mismatchedTabs.length > 0,
    masterTabId: masterTab.id,
    masterAdults,
    masterFilters,
    mismatchedTabs,
    mismatchCount: mismatchedTabs.length,
    summaryText
  };
}

async function inspectTabFilterChangeOnUpdated(tabId, tab) {
  try {
    if (!tab || !tab.url || !isSearchResultsBookingUrl(tab.url)) return;
    if (!(await isExtensionEnabledNow())) return;
    await hydrateFilterAndOwnMemoryOnce();
    const cur = parseBookingFiltersFromUrl(tab.url);
    if (!cur.valid) return;
    const destKey = buildDestKeyFromBookingUrl(tab.url) || "";
    const prev = tabLastFilterSnap.get(tabId);
    setBoundedMapEntry(tabLastFilterSnap, tabId, {
      ...cur,
      destKey,
      groupId: tab.groupId,
      url: tab.url,
      ts: Date.now()
    });
    persistFilterAndOwnMemory().catch(() => {});
    if (!prev || prev.groupId !== tab.groupId || prev.destKey !== destKey) return;
    if (prev.nfltKey === cur.nfltKey && prev.order === cur.order) return;
    if (!Number.isInteger(tab.groupId) || tab.groupId < 0) return;
    if (isOperationLocked() || mutedFilterPromptGroups.has(tab.groupId)) return;

    const st = await browser.storage.local.get("propertiesCatalog");
    const catCfg = normalizePropertiesCatalog(st.propertiesCatalog);
    if (!catCfg.filterPropagationPromptEnabled) return;

    const { minCompPax, ignoredPax } = await resolveGroupMinCompetitivePaxById(tab.groupId);
    const ignoredSet = new Set(ignoredPax);
    const allTabs = await browser.tabs.query({ groupId: tab.groupId });
    allTabs.sort((a, b) => a.index - b.index);
    const allBooking = allTabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url));
    const { activeTabs, derivedTabs } = partitionTabsByMinCompPax(allBooking, minCompPax, ignoredSet);
    const diff = computeBookingFilterDiff(cur, prev);
    const diffCompetitive = activeTabs.filter(tb => {
      if (tb.id === tabId || tb.discarded) return false;
      const f = parseBookingFiltersFromUrl(tb.url);
      return !computeBookingFilterDiff(cur, f).matches;
    });
    const sleepingOrDerivedDiff = [
      ...activeTabs.filter(tb => tb.id !== tabId && tb.discarded),
      ...derivedTabs
    ].filter(tb => {
      const f = parseBookingFiltersFromUrl(tb.url);
      return !computeBookingFilterDiff(cur, f).matches;
    });

    if (diffCompetitive.length === 0 && sleepingOrDerivedDiff.length === 0) return;

    const uiLangNow = (await ensureI18nReady())?.lang || getResolvedUiLang();
    const diffSummary = buildFilterChangeSummaryText(diff, uiLangNow);
    if (!diffSummary) return;

    await browser.tabs.sendMessage(tabId, {
      action: "showFilterPropagationPrompt",
      groupId: tab.groupId,
      sourceTabId: tabId,
      targetFilters: { nfltTokens: cur.nfltTokens, nfltKey: cur.nfltKey, order: cur.order },
      diffSummary,
      affectedCompetitiveCount: diffCompetitive.length,
      sleepingDerivedCount: sleepingOrDerivedDiff.length
    }).catch(() => {});
  } catch {}
}

async function propagateFiltersToGroupProcess(groupId, sourceTabId = null, explicitTargetFilters = null) {
  await ensureI18nReady();
  const gid = Number(groupId);
  if (!Number.isInteger(gid) || gid < 0) {
    return { ok: false, error: t("errInvalidGroup", "Grupo no válido.") };
  }
  const opName = t("opLockFilterSync", "Sincronizar filtros de grupo");
  const lock = acquireOperationLock(opName, true);
  if (!lock.ok) {
    return { ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) };
  }
  cancelRequested = false;
  const opGenId = lock.genId;

  (async () => {
    let syncFinalized = false;
    const t0 = performance.now();
    try {
      const allTabs = await browser.tabs.query({ groupId: gid });
      allTabs.sort((a, b) => a.index - b.index);
      const allBooking = allTabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url));
      const { minCompPax, ignoredPax } = await resolveGroupMinCompetitivePaxById(gid);
      const { activeTabs, derivedTabs } = partitionTabsByMinCompPax(allBooking, minCompPax, new Set(ignoredPax));

      let masterFilters = explicitTargetFilters && Array.isArray(explicitTargetFilters.nfltTokens)
        ? {
            valid: true,
            nfltTokens: Array.from(new Set(explicitTargetFilters.nfltTokens.map(s => String(s || "").trim()).filter(Boolean))).sort((a, b) => a.localeCompare(b, "en", { sensitivity: "base" })),
            order: String(explicitTargetFilters.order || "").trim().toLowerCase()
          }
        : null;
      if (masterFilters) {
        masterFilters.nfltKey = masterFilters.nfltTokens.join(";");
      } else {
        const masterTab = (Number.isInteger(Number(sourceTabId)) ? activeTabs.find(tb => tb.id === Number(sourceTabId)) : null) || activeTabs[0];
        if (!masterTab) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.") } });
          syncFinalized = true;
          return;
        }
        masterFilters = parseBookingFiltersFromUrl(masterTab.url);
      }

      // Persistir filtros maestros del grupo en RAM para futuras cascadas y derivadas al despertar
      await runSessionWriteMutex(async () => {
        const gm = await readSessionObj(SESSION_KEYS.GROUP_FILTERS);
        gm[String(gid)] = {
          nfltTokens: masterFilters.nfltTokens,
          nfltKey: masterFilters.nfltKey,
          order: masterFilters.order,
          updatedAt: Date.now()
        };
        await writeSessionObj(SESSION_KEYS.GROUP_FILTERS, gm);
      });

      // Decisión 3A: recargar en vivo SOLO pestañas competitivas despiertas que difieran; omitir derivadas/dormidas sin despertarlas
      const targets = activeTabs.filter(tb => {
        if (Number.isInteger(Number(sourceTabId)) && tb.id === Number(sourceTabId)) return false;
        if (tb.discarded) return false;
        const f = parseBookingFiltersFromUrl(tb.url);
        return !computeBookingFilterDiff(masterFilters, f).matches;
      });
      const deferredCount = activeTabs.filter(tb => tb.discarded).length + derivedTabs.length;

      if (targets.length === 0) {
        const msgDone = deferredCount > 0
          ? t("filterSyncSavedOnly", `✅ Filtros guardados (0 recargas en vivo; ${deferredCount} dormida(s)/derivada(s) los heredarán).`, { deferred: deferredCount })
          : t("filterSyncAlreadyOk", "✅ Todas las pestañas competitivas ya tienen los mismos filtros.");
        await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: msgDone } });
        syncFinalized = true;
        recordPerfLog("INFO", "FILTER_SYNC", `Filtros de grupo #${gid} sincronizados (0 recargas activas, ${deferredCount} dormidas/derivadas cubiertas).`);
        return;
      }

      await safeStorageSet({
        syncState: {
          active: true,
          groupId: gid,
          opLabel: t("opLockFilterSync", "Sincronizar filtros de grupo"),
          current: 0,
          total: targets.length,
          pct: 0,
          etaSec: Math.max(2, Math.ceil(targets.length * 1.1)),
          msg: t("bgFilterSyncProgress", `Aplicando filtros a ${targets.length} pestaña(s)...`, { count: targets.length })
        }
      });

      const inFlight = new Set();
      const expectedTargets = new Map();
      let updatedCount = 0;

      for (let i = 0; i < targets.length; i++) {
        if (cancelRequested || !isOperationGenActive(opGenId)) break;
        const tb = targets[i];
        const nextUrl = applyBookingFiltersToUrl(tb.url, masterFilters);
        if (!nextUrl || nextUrl === tb.url) continue;

        await waitForConcurrencySlot(inFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
        if (cancelRequested || !isOperationGenActive(opGenId)) break;

        await purgeTabsSessionTelemetry(tb.id);
        pendingPostLoadGuards.delete(tb.id);
        tabLoadingSinceMs.set(tb.id, Date.now());
        setBoundedMapEntry(tabLastFilterSnap, tb.id, {
          valid: true,
          nfltTokens: masterFilters.nfltTokens,
          nfltKey: masterFilters.nfltKey,
          order: masterFilters.order,
          destKey: buildDestKeyFromBookingUrl(nextUrl) || "",
          groupId: gid,
          url: nextUrl,
          ts: Date.now()
        });
        persistFilterAndOwnMemory().catch(() => {});

        try {
          await browser.tabs.update(tb.id, { url: nextUrl });
          inFlight.add(tb.id);
          const uNext = new URL(nextUrl);
          expectedTargets.set(tb.id, {
            newIn: uNext.searchParams.get("checkin") || "",
            newOut: uNext.searchParams.get("checkout") || "",
            expectedUrl: nextUrl,
            expectedAdults: getBookingTabAdults(tb),
            expectedNfltKey: masterFilters.nfltKey,
            expectedNfltTokens: masterFilters.nfltTokens,
            expectedOrder: masterFilters.order
          });
          updatedCount++;
        } catch {}

        await safeStorageSet({
          syncState: {
            active: true,
            groupId: gid,
            opLabel: t("opLockFilterSync", "Sincronizar filtros de grupo"),
            current: i + 1,
            total: targets.length,
            pct: Math.min(92, Math.round(((i + 1) / targets.length) * 90)),
            etaSec: Math.max(0, Math.ceil((targets.length - (i + 1)) * 1.0)),
            msg: t("bgFilterSyncProgress", `Aplicando filtros a ${targets.length} pestaña(s)...`, { count: targets.length })
          }
        });

        if (i < targets.length - 1 && !cancelRequested) {
          await sleep(540 + Math.floor(Math.random() * 200));
        }
      }

      if (expectedTargets.size > 0 && !cancelRequested) {
        await verifyAndFixTabDates(expectedTargets);
      }

      const durMs = performance.now() - t0;
      const doneMsg = t(
        "filterSyncDoneMsg",
        `✅ Filtros aplicados a ${updatedCount}/${targets.length} pestaña(s) activas${deferredCount > 0 ? ` · ${deferredCount} dormida(s)/derivada(s) protegidas` : ""}.`,
        { updated: updatedCount, total: targets.length }
      );
      await safeStorageSet({ syncState: { active: false, current: updatedCount, total: targets.length, msg: doneMsg } });
      syncFinalized = true;
      recordPerfLog("INFO", "FILTER_SYNC", `Filtros propagados en grupo #${gid}: ${updatedCount}/${targets.length} pestaña(s) activas (${deferredCount} dormidas/derivadas cubiertas).`, durMs);

      releaseOperationLock(opName, opGenId);
      if (!cancelRequested && updatedCount > 0) {
        dispatchPostLoadReadyOrAutoCopy(gid, { source: "FILTER_SYNC" }).catch(() => {});
      }
    } catch (err) {
      recordPerfLog("ERR", "FILTER_SYNC", `Error propagando filtros en grupo #${gid}: ${err.message}`);
      await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` } });
      syncFinalized = true;
    } finally {
      const stillOwned = isOperationGenActive(opGenId);
      if (stillOwned) {
        cancelRequested = false;
        releaseOperationLock(opName, opGenId);
      }
      if (!syncFinalized && stillOwned) {
        await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") } });
      }
    }
  })();

  return { started: true };
}

async function dispatchPostLoadReadyOrAutoCopy(groupId, triggerMeta = {}) {
  const gid = Number(groupId);
  if (!Number.isInteger(gid) || gid < 0) return;
  try {
    const stAc = await browser.storage.local.get("autoCopyAfterCascade");
    if (stAc && stAc.autoCopyAfterCascade === true) {
      pendingAutoCopyGen++;
      pendingAutoCopy = { active: true, groupId: gid, requestedAt: Date.now() };
      persistPendingAutoCopyState().catch(() => {});
      setTimeout(() => { if (!isOperationLocked()) triggerPendingAutoCopyIfNeeded(gid).catch(() => {}); }, 450);
      return;
    }
  } catch {}
  waitForGroupPricesReadyAndNotify(gid, triggerMeta).catch(() => {});
}

async function waitForGroupPricesReadyAndNotify(groupId, triggerMeta = {}) {
  const gid = Number(groupId);
  if (!Number.isInteger(gid) || gid < 0) return;
  const myGen = ++pricesReadyWaitGen;
  const st = await browser.storage.local.get(["propertiesCatalog", "autoCopyAfterCascade"]).catch(() => ({}));
  if (st?.autoCopyAfterCascade === true) return;
  const catCfg = normalizePropertiesCatalog(st?.propertiesCatalog);
  if (catCfg.notifyOnPricesReady === false) return;

  let readyRes = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    if (myGen !== pricesReadyWaitGen) return;
    if (pendingAutoCopy.active && pendingAutoCopy.groupId === gid) return;
    if (isOperationLocked()) {
      await sleep(500);
      continue;
    }
    const probe = await handleGetGroupSuggestedPricesForCopy(gid, "", 0);
    if (myGen !== pricesReadyWaitGen) return;
    if (probe && probe.ok) {
      readyRes = probe;
      break;
    }
    if (probe && (probe.reason === "page_error" || probe.reason === "date_mismatch" || probe.reason === "currency_mismatch" || probe.reason === "no_tabs" || probe.reason === "no_zone_properties")) {
      return;
    }
    if (probe && probe.reason === "tabs_not_ready" && Number(probe.suspendedCount || 0) > 0 && Number(probe.loadingCount || 0) === 0) {
      return;
    }
    await sleep(650);
  }
  if (!readyRes || myGen !== pricesReadyWaitGen) return;
  if (pendingAutoCopy.active && pendingAutoCopy.groupId === gid) return;

  const uiLang = (await ensureI18nReady())?.lang || getResolvedUiLang();
  const resCurr = normalizeCurrencyCode(readyRes.currency, DEFAULT_BASE_CURRENCY);
  const writtenDate = readyRes.checkin ? formatFullWrittenDate(readyRes.checkin, uiLang) : "";
  const leadRow = Array.isArray(readyRes.rows) && readyRes.rows.length > 0 ? readyRes.rows[0] : null;
  const leadFmt = leadRow && Number.isFinite(leadRow.value) ? formatMoneyAmount(leadRow.value, resCurr) : "";
  const stayLbl = readyRes.nights === 2 ? "2N" : "1N";
  const zoneLbl = readyRes.zoneName || `#${gid}`;

  const title = t("hudPricesReadyTitle", `✅ Precios listos · ${zoneLbl}`, { zone: zoneLbl });
  const detailParts = [
    writtenDate ? `${writtenDate} (${stayLbl})` : "",
    readyRes.rangeLabel || "",
    leadFmt ? t("hudPricesReadyLead", `líder ${leadFmt}`, { lead: leadFmt }) : "",
    t("hudPricesReadyShortcut", "Pulsa Alt+Shift+C para copiar")
  ].filter(Boolean);

  const infoWarnings = [];
  if (readyRes.filterParity && readyRes.filterParity.hasMismatch) {
    infoWarnings.push(t("hudFilterParityShortWarn", `⚠️ ${readyRes.filterParity.mismatchCount} pestaña(s) con filtros/orden distintos`, { count: readyRes.filterParity.mismatchCount }));
  }
  if (Array.isArray(readyRes.suggestedOwnCandidates) && readyRes.suggestedOwnCandidates.length > 0) {
    infoWarnings.push(t("hudSuggestedOwnShortWarn", `💡 Posible propio detectado: ${readyRes.suggestedOwnCandidates[0].name}`, { name: readyRes.suggestedOwnCandidates[0].name }));
  }

  const payload = {
    action: "showBookingHudToast",
    kind: infoWarnings.length > 0 ? "warn" : "ok",
    title,
    detail: detailParts.join(" · "),
    infoText: infoWarnings.join(" · "),
    holidayText: readyRes.holidayInfo ? `${readyRes.holidayInfo.emoji || "🎉"} ${readyRes.holidayInfo.label} (${readyRes.holidayInfo.countryCode})` : "",
    holidayTheme: readyRes.holidayInfo?.themeKey || "",
    holidayEmoji: readyRes.holidayInfo?.emoji || "",
    playSound: Boolean(catCfg.notifySoundEnabled),
    durationMs: infoWarnings.length > 0 ? 5400 : 4000,
    copyReadyAction: {
      groupId: gid,
      label: t("hudBtnCopyNow", "📋 Copiar ahora"),
      clipboardText: String(readyRes.clipboardText || ""),
      clipboardHtml: String(readyRes.clipboardHtml || "")
    }
  };
  await setStatusBadge("OK", gid);
  await saveLastHudNotice(payload);
  await sendHudToastToGroupActiveTab(gid, payload);
  maybeShowDesktopNotification({
    title,
    message: [payload.detail, payload.infoText].filter(Boolean).join("\n"),
    idPrefix: "brp_ready"
  }).catch(() => {});
  recordPerfLog("INFO", "NOTIFY", `Precios listos (${zoneLbl} · ${readyRes.rangeLabel}${leadFmt ? ` · líder ${leadFmt}` : ""}).`);
}

async function triggerPendingAutoCopyIfNeeded(groupId) {
  await hydratePendingAutoCopyStateOnce();
  if (!pendingAutoCopy.active || pendingAutoCopy.groupId !== Number(groupId)) return;
  const myGen = pendingAutoCopyGen;
  const ageMs = Date.now() - pendingAutoCopy.requestedAt;
  if (ageMs > 60000) {
    pendingAutoCopyGen++;
    pendingAutoCopy = { active: false, groupId: -1, requestedAt: 0 };
    await persistPendingAutoCopyState();
    return;
  }
  // Espera ampliada hasta ~19.5s (26 x 750ms) para hidratación real y recargas DATE_GUARD tras cascada
  await setWorkingCursorOnGroupTabs(groupId, true);
  let probe = null;
  for (let attempt = 0; attempt < 26; attempt++) {
    if (myGen !== pendingAutoCopyGen || !pendingAutoCopy.active || pendingAutoCopy.groupId !== Number(groupId)) {
      await setWorkingCursorOnGroupTabs(groupId, false);
      return;
    }
    probe = await handleGetGroupSuggestedPricesForCopy(groupId, "", 0);
    if (myGen !== pendingAutoCopyGen || !pendingAutoCopy.active || pendingAutoCopy.groupId !== Number(groupId)) {
      await setWorkingCursorOnGroupTabs(groupId, false);
      return;
    }
    if (probe && probe.ok) break;
    if (probe && (probe.reason === "page_error" || probe.reason === "date_mismatch" || (probe.reason === "tabs_not_ready" && Number(probe.suspendedCount || 0) > 0))) break;
    try {
      const gTabs = await browser.tabs.query({ groupId });
      await Promise.all(
        gTabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url) && !tb.discarded)
          .map(tb => browser.tabs.sendMessage(tb.id, { action: "republishTelemetry" }).catch(() => {}))
      );
    } catch {}
    await sleep(750);
  }
  await setWorkingCursorOnGroupTabs(groupId, false);
  if (myGen !== pendingAutoCopyGen || !pendingAutoCopy.active || pendingAutoCopy.groupId !== Number(groupId)) return;
  pendingAutoCopyGen++;
  pendingAutoCopy = { active: false, groupId: -1, requestedAt: 0 };
  await persistPendingAutoCopyState();
  await executeHotkeyCopyForGroup(groupId, true, probe);
}

async function executeHotkeyCopyForGroup(targetGroupId, isAutoQueued = false, precomputedProbe = null, alreadyCopiedLocal = false) {
  pricesReadyWaitGen++;
  if (!isAutoQueued) {
    await cancelPendingAutoCopyForGroup(targetGroupId, "Auto-copiado pendiente cancelado por copiado manual.");
  }
  let quickProbe = precomputedProbe || await handleGetGroupSuggestedPricesForCopy(targetGroupId, "", 0);

  // R3: Solo encolar auto-copiado si hay operación o carga real en curso (nunca esperar 5s en vano si solo hay pestañas dormidas)
  if (!isAutoQueued && quickProbe && !quickProbe.ok) {
    const hasActivelyLoadingTabs = Number(quickProbe.loadingCount || 0) > 0;
    const hasUncachedSleepingTabs = Number(quickProbe.suspendedCount || 0) > 0;
    const canQueue = quickProbe.reason === "op_in_progress"
      || quickProbe.reason === "incomplete_prices"
      || quickProbe.reason === "no_data"
      || (quickProbe.reason === "tabs_not_ready" && hasActivelyLoadingTabs && !hasUncachedSleepingTabs);
    if (canQueue) {
      pendingAutoCopyGen++;
      pendingAutoCopy = { active: true, groupId: Number(targetGroupId), requestedAt: Date.now() };
      await persistPendingAutoCopyState();
      const queuePayload = {
        action: "showBookingHudToast",
        kind: "warn",
        title: t("hudAutoCopyQueuedTitle", "⏳ Carga en curso — copiando al terminar"),
        detail: t("hudAutoCopyQueuedDetail", "Los precios se copiarán automáticamente en cuanto queden listos para pegar."),
        sticky: true,
        cancelAutoCopy: { btnLabel: t("hudBtnCancel", "✕ Cancelar") }
      };
      await sendHudToastToGroupActiveTab(targetGroupId, queuePayload);
      recordPerfLog("INFO", "HOTKEY", `Alt+Shift+C encolado para auto-copiado (${quickProbe.reason}).`);
      // Si NO hay candado de operación activo (solo hidratación DOM en curso), lanzar el vigilante ahora
      if (quickProbe.reason !== "op_in_progress") {
        triggerPendingAutoCopyIfNeeded(targetGroupId).catch(() => {});
      }
      return;
    }
  }

  if (!quickProbe || !quickProbe.ok) {
    await setStatusBadge("ERR", targetGroupId);
    const errTitle = t("hudCopyErrTitle", "⚠️ No se pudieron copiar precios");
    const errDetail = quickProbe?.reason === "op_in_progress"
      ? t("copyPricesOpRunning", "⏳ Hay un proceso en curso. Espera a que finalice.")
      : quickProbe?.reason === "page_error"
        ? t("copyPricesPageError", `⚠️ Error de carga (${quickProbe.errorCode || "503"}) en ${quickProbe.errorCount || 1} pestaña(s).`, { code: quickProbe.errorCode || "503", count: quickProbe.errorCount || 1, list: (quickProbe.errorAdults || []).map(a => `${a}p`).join(", ") })
        : quickProbe?.reason === "date_mismatch"
          ? t("copyPricesDateMismatch", "⚠️ Hay pestañas con fechas distintas. Iguala primero.", { count: quickProbe.outOfSyncCount || 1 })
          : quickProbe?.reason === "tabs_not_ready"
            ? t("copyPricesNeedWake", "⚠️ Hay pestañas dormidas o cargando.", { count: quickProbe.notReadyCount || 1 })
            : t("copyPricesNoData", "⚠️ Sin precios listos aún en Booking.com.");
    const errNotice = {
      action: "performClipboardCopyAndToast",
      ok: false,
      kind: "warn",
      title: errTitle,
      detail: errDetail,
      durationMs: 4800
    };
    await saveLastHudNotice(errNotice);
    await sendHudToastToGroupActiveTab(targetGroupId, errNotice);
    recordPerfLog("WARN", "HOTKEY", `Copiado rápido Alt+Shift+C omitido (${quickProbe?.reason || "error"}).`);
    return;
  }

  const nowMs = Date.now();
  await hydrateNight1CopyStateOnce();
  let desiredDayIdx = 0;
  if (quickProbe.nights === 2) {
    const n2St = getNight2UnlockStatus(targetGroupId, quickProbe.checkin, nowMs);
    if (n2St.day1Copied && !n2St.day2Unlocked) {
      const waitSec = Math.max(1, Math.ceil(n2St.remainingMs / 1000));
      await sendHudToastToGroupActiveTab(targetGroupId, {
        action: "showBookingHudToast",
        kind: "warn",
        title: t("hudNight2WaitTitle", `⏳ Noche 2 disponible en ${waitSec}s`, { sec: waitSec }),
        detail: t("hudNight2WaitDetail", "Pega la Noche 1 y pulsa Alt+Shift+C en 2 segundos para copiar la Noche 2."),
        durationMs: 2200,
        skipHistory: true
      });
      return;
    }
    if (n2St.day1Copied && n2St.day2Unlocked) {
      desiredDayIdx = 1;
    }
  }

  const res = desiredDayIdx === 0 ? quickProbe : await handleGetGroupSuggestedPricesForCopy(targetGroupId, "", 1);
  if (!res || !res.ok) return;

  if (res.nights === 2) {
    if (desiredDayIdx === 0) {
      await recordNight1Copied(targetGroupId, res.checkin);
    } else {
      lastNight1CopyState = { groupId: -1, checkin: "", atMs: 0 };
      persistNight1CopyState().catch(() => {});
    }
  }

  const targetDateIso = res.nights === 2 ? (desiredDayIdx === 1 ? res.day2Date : res.day1Date) : res.checkin;
  const writtenDate = formatFullWrittenDate(targetDateIso, getResolvedUiLang());
  const sameRatesNote = (res.nights === 2 && !res.hasDifferentDayRates && desiredDayIdx === 0)
    ? t("hud2NSameRatesNote", "ℹ️ Noche 1 y Noche 2 tienen el mismo precio — no hace falta copiar 2 veces.")
    : "";
  const day2Hint = (res.nights === 2 && res.hasDifferentDayRates && desiredDayIdx === 0)
    ? ` · ${t("hudCopyDay2Hint2s", "Noche 2 lista en 2s con Alt+Shift+C")}`
    : "";
  const resCurr = normalizeCurrencyCode(res.currency, DEFAULT_BASE_CURRENCY);
  let capTag = "";
  let capWarnNote = "";
  if (res.capInfo) {
    const sum1nFmt = formatMoneyAmount(res.capInfo.sum1N, resCurr);
    const raw2nFmt = formatMoneyAmount(res.capInfo.raw2NTotal, resCurr);
    const pctVal = Number(res.capInfo.excessPct || 0);
    const capScope = res.capInfo.capScope || "none";
    if (res.capInfo.capReason === "auto_capped" || res.capInfo.capReason === "strict_capped" || res.capInfo.isStrictApplied) {
      if (capScope === "night1" || capScope === "night2") {
        const nightNum = capScope === "night1" ? "1" : "2";
        const capNightFmt = formatMoneyAmount(res.capInfo.cappedNightRate || 0, resCurr);
        capTag = ` · ${t("hudCapNightRebalanceTag", `✅ 2N (${raw2nFmt}) ≤ 1N (${sum1nFmt}) · Noche ${nightNum} ajustada a ${capNightFmt}`, { raw2n: raw2nFmt, sum1n: sum1nFmt, night: nightNum, capRate: capNightFmt })}`;
      } else if (res.capInfo.capReason === "strict_capped" || res.capInfo.isStrictApplied) {
        capTag = ` · ${t("hudCapStrictTag", `🔒 Tope 1N (${sum1nFmt} vs 2N ${raw2nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt })}`;
      } else {
        capTag = ` · ${t("hudCapAutoTag", `🔒 Ajustado a 1N (${sum1nFmt} vs 2N ${raw2nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt })}`;
      }
    } else if (res.capInfo.capReason === "anomaly_bypassed") {
      capTag = ` · ${t("hudCapAnomalyTag", `⚠️ 2N (${raw2nFmt}) +${pctVal}% vs 1N (${sum1nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt, pct: pctVal })}`;
      capWarnNote = t("hudCapAnomalyNote", `⚠️ 2N supera +${pctVal}% a 1N — revisa o activa Tope estricto en 👁️ Ver.`, { pct: pctVal });
    } else if (res.capInfo.capReason === "off_bypassed") {
      capTag = ` · ${t("hudCapPureTag", `2N puro (${raw2nFmt} vs 1N ${sum1nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt })}`;
      capWarnNote = t("hudCapOffWarnNote", "⚠️ Tope 1N desactivado: la tarifa 2N supera a la referencia 1N.");
    } else if (res.capInfo.capReason === "within_1n") {
      capTag = ` · ${t("hudCapWithin1NTag", `✅ 2N (${raw2nFmt}) ≤ 1N (${sum1nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt })}`;
    } else {
      capTag = ` · ${t("hudCapPureTag", `2N puro (${raw2nFmt} vs 1N ${sum1nFmt})`, { sum1n: sum1nFmt, raw2n: raw2nFmt })}`;
    }
  }
  const holEmoji = res.holidayInfo ? (res.holidayInfo.emoji || "🎉") : "";
  const holTheme = res.holidayInfo ? (res.holidayInfo.themeKey || "default") : "";
  const holDynSuffix = res.holidayInfo?.marketInsight ? ` · ${res.holidayInfo.marketInsight}` : "";
  const holTxt = res.holidayInfo ? `${holEmoji} ${res.holidayInfo.label} (${res.holidayInfo.countryCode})${holDynSuffix}` : "";
  const anomTxt = res.priceAnomaly ? res.priceAnomaly.message : "";
  const no1NNote = res.missing1NBaseline
    ? t("hudNo1NBaselineNote", "ℹ️ Búsqueda 2N sin referencia previa de 1N (sin validación de límite 1N).")
    : "";
  const noCompGapNote = (res.noCompGapInfo && res.noCompGapInfo.rangeLabel)
    ? t(
        "hudNoCompGapNote",
        `ℹ️ Sin comp. en ${res.noCompGapInfo.rangeLabel} — derivado desde mercado activo`,
        { range: res.noCompGapInfo.rangeLabel }
      )
    : "";
  const flatCompNote = (res.flatCompInfo && res.flatCompInfo.applied)
    ? t(
        "hudFlatCompSmoothedNote",
        `🛡️ Ajuste de seguridad: «${res.flatCompInfo.name}» mantiene ${formatMoneyAmount(res.flatCompInfo.pricePerNight, resCurr)} en ${res.flatCompInfo.rangeLabel} — margen suavizado a -1 para evitar bajada excesiva.`,
        {
          name: res.flatCompInfo.name,
          price: formatMoneyAmount(res.flatCompInfo.pricePerNight, resCurr),
          range: res.flatCompInfo.rangeLabel
        }
      )
    : "";
  const copyWarnExtras = [];
  if (res.filterParity && res.filterParity.hasMismatch) {
    copyWarnExtras.push(t("hudFilterParityShortWarn", `⚠️ ${res.filterParity.mismatchCount} pestaña(s) con filtros/orden distintos`, { count: res.filterParity.mismatchCount }));
  }
  if (Array.isArray(res.suggestedOwnCandidates) && res.suggestedOwnCandidates.length > 0) {
    copyWarnExtras.push(t("hudSuggestedOwnShortWarn", `💡 Posible propio detectado: ${res.suggestedOwnCandidates[0].name}`, { name: res.suggestedOwnCandidates[0].name }));
  }
  const combinedInfo = [sameRatesNote, capWarnNote, noCompGapNote, no1NNote, flatCompNote, ...copyWarnExtras].filter(Boolean).join(" · ");

  const inspectButtons = [];
  const uiLangHud = getResolvedUiLang();
  if (res.priceAnomaly && res.priceAnomaly.inspectDateIso) {
    const is2NCheck = Number(res.priceAnomaly.inspectNights) === 2;
    const shortD = formatShortWeekdayDay(res.priceAnomaly.inspectDateIso, uiLangHud);
    inspectButtons.push({
      groupId: targetGroupId,
      dateIso: res.priceAnomaly.inspectDateIso,
      nights: is2NCheck ? 2 : 1,
      primary: true,
      label: is2NCheck
        ? t("hudBtnInspect2N", `🔎 Probar ${shortD} (2N)`, { date: shortD })
        : t("hudBtnInspect1N", `🔎 Ver ${shortD} (1N)`, { date: shortD })
    });
  }
  if (res.missing1NBaseline && Array.isArray(res.missing1NDates) && res.missing1NDates.length > 0) {
    const valIso = desiredDayIdx === 1 && res.missing1NDates[1] ? res.missing1NDates[1] : res.missing1NDates[0];
    const shortVal = formatShortWeekdayDay(valIso, uiLangHud);
    inspectButtons.push({
      groupId: targetGroupId,
      dateIso: valIso,
      nights: 1,
      primary: inspectButtons.length === 0,
      label: t("hudBtnValidate1N", `🔎 Validar ${shortVal} (1N)`, { date: shortVal })
    });
  }

  const focusButtons = [];
  const addedFocusPax = new Set();
  if (res.priceAnomaly && Number.isInteger(Number(res.priceAnomaly.affectedPax)) && Number(res.priceAnomaly.affectedPax) >= 2) {
    const aPax = Number(res.priceAnomaly.affectedPax);
    addedFocusPax.add(aPax);
    focusButtons.push({
      groupId: targetGroupId,
      adults: aPax,
      kind: "anomaly",
      label: t("hudBtnFocusPaxTab", `↗️ Ver pestaña ${aPax}p`, { pax: aPax })
    });
  }
  if (res.flatCompInfo && res.flatCompInfo.applied && Array.isArray(res.flatCompInfo.smoothedAdults)) {
    const firstFlatPax = res.flatCompInfo.smoothedAdults.find(p => Number.isInteger(Number(p)) && !addedFocusPax.has(Number(p)));
    if (firstFlatPax) {
      addedFocusPax.add(Number(firstFlatPax));
      focusButtons.push({
        groupId: targetGroupId,
        adults: Number(firstFlatPax),
        kind: "flat",
        label: t("hudBtnFocusPaxTab", `↗️ Ver pestaña ${firstFlatPax}p`, { pax: firstFlatPax })
      });
    }
  }

  const stayModeTag = res.nights === 2
    ? (desiredDayIdx === 1 ? t("stayTag2NNight2", "2N · Noche 2") : t("stayTag2NNight1", "2N · Noche 1"))
    : "1N";
  const dateWithMode = `${writtenDate} (${stayModeTag})`;
  const isSingleCount = res.filledCount === 1;
  const okTitle = isAutoQueued
    ? t(
        isSingleCount ? "hudAutoCopyReadyTitleSingle" : "hudAutoCopyReadyTitle",
        isSingleCount ? `✅ ${dateWithMode} · 1 precio listo para pegar` : `✅ ${dateWithMode} · ${res.filledCount} precios listos para pegar`,
        { date: dateWithMode, count: res.filledCount }
      )
    : t(
        isSingleCount ? "hudCopyOkWrittenTitleSingle" : "hudCopyOkWrittenTitle",
        isSingleCount ? `✅ ${dateWithMode} · 1 precio copiado` : `✅ ${dateWithMode} · ${res.filledCount} precios copiados`,
        { date: dateWithMode, count: res.filledCount }
      );
  const okDetail = `${res.rangeLabel}${capTag}${day2Hint}`;

  const catNotifySt = await browser.storage.local.get("propertiesCatalog").catch(() => ({}));
  const notifyCfg = normalizePropertiesCatalog(catNotifySt?.propertiesCatalog);
  const showCopyToast = notifyCfg.notifyOnCopy !== false;

  const useLocalCopied = Boolean(alreadyCopiedLocal && desiredDayIdx === 0);
  const bgClip = useLocalCopied
    ? { ok: true, hasPerm: true }
    : await tryWriteRichClipboardInBackground(res.clipboardText, res.clipboardHtml);
  const noticeMeta = {
    kind: anomTxt ? "warn" : (holTxt ? "holiday" : "ok"),
    title: okTitle,
    detail: okDetail,
    holidayText: holTxt,
    anomalyText: anomTxt,
    infoText: combinedInfo,
    holidayTheme: holTheme,
    holidayEmoji: holEmoji,
    inspectButtons,
    focusButtons,
    playSound: Boolean(notifyCfg.notifySoundEnabled),
    durationMs: (anomTxt || holTxt || inspectButtons.length > 0 || focusButtons.length > 0)
      ? 6200
      : ((res.flatCompInfo && res.flatCompInfo.applied) ? 5600 : 3600)
  };
  await saveLastHudNotice(noticeMeta);

  let copiedOk = bgClip.ok;
  if (bgClip.ok) {
    if (showCopyToast) {
      await sendHudToastToGroupActiveTab(targetGroupId, {
        action: "showBookingHudToast",
        ...noticeMeta
      });
    } else {
      recordNotificationToHistory(noticeMeta, targetGroupId).catch(() => {});
    }
  } else {
    const copyResp = await sendHudToastToGroupActiveTab(targetGroupId, {
      action: "performClipboardCopyAndToast",
      ok: true,
      hasClipboardPerm: bgClip.hasPerm,
      clipboardText: res.clipboardText,
      clipboardHtml: res.clipboardHtml,
      ...noticeMeta,
      copyNowBtnLabel: t("hudBtnCopyNow", "📋 Copiar ahora"),
      grantPermBtnLabel: t("hudBtnGrantClipPerm", "🔓 Conceder permiso"),
      copyFailTitle: t("hudCopyFailNoFocusTitle", "📋 Sin foco en Booking.com para copiar"),
      copyFailDetail: t("hudCopyFailNoFocusDetail", "Pulsa «Copiar ahora» o concede el permiso de portapapeles para copiar automáticamente sin clics.")
    });
    copiedOk = Boolean(copyResp && copyResp.copied);
  }

  await setStatusBadge(copiedOk ? "OK" : "ERR", targetGroupId);
  if (copiedOk) {
    const copyDates = res.nights === 2 ? [res.day1Date, res.day2Date].filter(Boolean) : [targetDateIso];
    if (res.zoneName) {
      persistCalendarScanDates(res.zoneName, copyDates, res.nights).catch(() => {});
    }
    recordWorkActivity({ type: "copy", zone: res.zoneName || `Grupo #${targetGroupId}`, nights: res.nights, dates: copyDates }).catch(() => {});
    if (showCopyToast) {
      maybeShowDesktopNotification({
        title: okTitle,
        message: [okDetail, combinedInfo].filter(Boolean).join("\n"),
        idPrefix: "brp_copy"
      }).catch(() => {});
    }
  }
  const logTraceSuffix = res.copyLogTag || "";
  const priceWord = res.filledCount === 1 ? "precio" : "precios";
  recordPerfLog("INFO", "HOTKEY", `${isAutoQueued ? "Auto-copiado" : "Atajo Alt+Shift+C"}: ${copiedOk ? `columna de ${res.filledCount} ${priceWord} (${res.rangeLabel} · ${writtenDate}) copiada.${logTraceSuffix}` : "pendiente de clic manual por falta de foco/permiso."}`);
}

async function saveLastHudNotice(noticeObj) {
  if (!noticeObj || typeof noticeObj !== "object") return;
  try {
    await runSessionWriteMutex(async () => {
      await writeSessionObj(SESSION_KEYS.LAST_HUD_NOTICE, { ...noticeObj, savedAtMs: Date.now() });
    });
  } catch {}
}

async function tryWriteRichClipboardInBackground(plainText, htmlText) {
  let hasPerm = false;
  try {
    hasPerm = await browser.permissions.contains({ permissions: ["clipboardWrite"] }).catch(() => false);
    if (!hasPerm) return { ok: false, hasPerm: false };
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof ClipboardItem !== "undefined" && htmlText) {
      const blobHtml = new Blob([String(htmlText)], { type: "text/html" });
      const blobText = new Blob([String(plainText)], { type: "text/plain" });
      await navigator.clipboard.write([new ClipboardItem({ "text/html": blobHtml, "text/plain": blobText })]);
      return { ok: true, hasPerm: true };
    }
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function" && plainText) {
      await navigator.clipboard.writeText(String(plainText));
      return { ok: true, hasPerm: true };
    }
    return { ok: false, hasPerm: true };
  } catch {
    return { ok: false, hasPerm };
  }
}

async function recordNight1Copied(groupId, checkin) {
  lastNight1CopyState = { groupId: Number(groupId), checkin: String(checkin || ""), atMs: Date.now() };
  await persistNight1CopyState();
  return { unlockAtMs: lastNight1CopyState.atMs + NIGHT2_UNLOCK_DELAY_MS };
}

function getNight2UnlockStatus(groupId, checkin, nowMs = Date.now()) {
  if (
    lastNight1CopyState.groupId !== Number(groupId) ||
    !checkin ||
    lastNight1CopyState.checkin !== String(checkin) ||
    !lastNight1CopyState.atMs
  ) {
    return { day1Copied: false, day2Unlocked: false, remainingMs: 0, unlockAtMs: 0 };
  }
  const elapsed = nowMs - lastNight1CopyState.atMs;
  if (elapsed > NIGHT2_UNLOCK_WINDOW_MS) {
    return { day1Copied: false, day2Unlocked: false, remainingMs: 0, unlockAtMs: 0 };
  }
  if (elapsed < NIGHT2_UNLOCK_DELAY_MS) {
    return {
      day1Copied: true,
      day2Unlocked: false,
      remainingMs: NIGHT2_UNLOCK_DELAY_MS - elapsed,
      unlockAtMs: lastNight1CopyState.atMs + NIGHT2_UNLOCK_DELAY_MS
    };
  }
  return { day1Copied: true, day2Unlocked: true, remainingMs: 0, unlockAtMs: lastNight1CopyState.atMs + NIGHT2_UNLOCK_DELAY_MS };
}

function recordCascadeTabRequestTimestamp(nowMs = Date.now()) {
  recentCascadeReqTimestamps.push(nowMs);
  const cutoff = nowMs - 60000;
  while (recentCascadeReqTimestamps.length > 0 && recentCascadeReqTimestamps[0] < cutoff) {
    recentCascadeReqTimestamps.shift();
  }
  persistRateGuardState().catch(() => {});
}

function computeAdaptiveAntiBlockPlan(tabCount, nowMs = Date.now()) {
  const cutoff = nowMs - 60000;
  while (recentCascadeReqTimestamps.length > 0 && recentCascadeReqTimestamps[0] < cutoff) {
    recentCascadeReqTimestamps.shift();
  }
  const recentReqCount = recentCascadeReqTimestamps.length;
  const sinceLastEndMs = lastCascadeEndMs > 0 ? (nowMs - lastCascadeEndMs) : 999999;
  const recentErrActive = lastBookingPageErrorMs > 0 && (nowMs - lastBookingPageErrorMs) < 120000;

  let cooldownMs = 0;
  let delayBoostMs = 0;
  let reason = "";

  if (recentErrActive) {
    cooldownMs = Math.max(cooldownMs, 3200);
    delayBoostMs = Math.max(delayBoostMs, 520);
    reason = "recent_page_error";
  }
  if (recentReqCount >= 18) {
    cooldownMs = Math.max(cooldownMs, 3500);
    delayBoostMs = Math.max(delayBoostMs, 480);
    reason = reason || "high_minute_volume";
  } else if (recentReqCount >= 12) {
    cooldownMs = Math.max(cooldownMs, 2000);
    delayBoostMs = Math.max(delayBoostMs, 280);
    reason = reason || "moderate_minute_volume";
  }
  if (sinceLastEndMs < 3500) {
    cooldownMs = Math.max(cooldownMs, 2200);
    delayBoostMs = Math.max(delayBoostMs, 260);
    reason = reason || "rapid_streak";
  } else if (sinceLastEndMs < 6500 && recentReqCount >= 6) {
    cooldownMs = Math.max(cooldownMs, 1500);
    delayBoostMs = Math.max(delayBoostMs, 180);
    reason = reason || "quick_streak";
  }
  return { cooldownMs, delayBoostMs, recentReqCount, reason };
}

function shiftIsoDateByDays(isoDate, deltaDays) {
  const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Number(deltaDays)));
  const p2 = n => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${p2(d.getUTCMonth() + 1)}-${p2(d.getUTCDate())}`;
}

function getIsoDayOfWeekUtc(isoDate) {
  const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return -1;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).getUTCDay();
}

async function resolveGroupHolidayContext(groupId, tabsList = null, explicitThemeCfg = null) {
  try {
    const st = await browser.storage.local.get(["themeConfig", "zoneCountryCache"]);
    const themeCfg = explicitThemeCfg || st.themeConfig || {};
    const holPref = normalizeHolidayRegionPref(themeCfg.holidayRegion);
    if (holPref === "off" || holPref === "NONE") return { isHoliday: false, countryCode: "", holidays: [], primaryLabel: "", checkin: "", checkout: "", themeKey: "default" };

    const rawTabs = Array.isArray(tabsList) ? tabsList : await browser.tabs.query({ groupId });
    const bookingTabs = rawTabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url)).sort((a, b) => a.index - b.index);
    if (bookingTabs.length === 0) return { isHoliday: false, countryCode: "", holidays: [], primaryLabel: "", checkin: "", checkout: "" };

    const u0 = new URL(bookingTabs[0].url);
    const checkin = (u0.searchParams.get("checkin") || "").trim();
    const checkout = (u0.searchParams.get("checkout") || "").trim();
    if (!checkin) return { isHoliday: false, countryCode: "", holidays: [], primaryLabel: "", checkin: "", checkout: "" };

    let cc = (holPref !== "auto" && holPref !== "AUTO" && holPref !== "GLOBAL") ? holPref : "";
    if (!cc) {
      const zc = st.zoneCountryCache && typeof st.zoneCountryCache === "object" ? st.zoneCountryCache : {};
      for (const tb of bookingTabs) {
        const dKey = buildDestKeyFromBookingUrl(tb.url);
        if (dKey && zc[dKey]) { cc = zc[dKey]; break; }
      }
      if (!cc && browser.tabGroups && browser.tabGroups.get) {
        try {
          const gObj = await browser.tabGroups.get(groupId);
          const zKey = gObj && gObj.title ? `zone:${normalizeTextAscii(gObj.title)}` : "";
          if (zKey && zc[zKey]) cc = zc[zKey];
        } catch {}
      }
      if (!cc) {
        for (const tb of bookingTabs) {
          const uCc = inferCountryCodeFromBookingUrl(tb.url);
          if (uCc) { cc = uCc; break; }
        }
      }
    }
    const effectiveCc = cc || "GLOBAL";
    const lang = getResolvedUiLang();
    const holidays = checkout
      ? getHolidaysInStayRange(checkin, checkout, effectiveCc, lang)
      : (() => { const h = getHolidayForISO(checkin, effectiveCc, lang); return h ? [{ iso: checkin, ...h }] : []; })();
    if (!holidays || holidays.length === 0) {
      return { isHoliday: false, countryCode: effectiveCc, holidays: [], primaryLabel: "", checkin, checkout };
    }
    const first = holidays[0];
    const primaryLabel = holidays.length > 1
      ? `${first.name} (+${holidays.length - 1})`
      : first.name;
    const themeKey = resolveHolidayThemeKey(first.iso || checkin, first.emoji || "", first.name || primaryLabel);
    return { isHoliday: true, countryCode: effectiveCc, holidays, primaryLabel, checkin, checkout, emoji: first.emoji || "🎉", themeKey };
  } catch {
    return { isHoliday: false, countryCode: "", holidays: [], primaryLabel: "", checkin: "", checkout: "" };
  }
}

let statsWriteQueue = Promise.resolve();
function runStatsWriteMutex(fn) {
  const run = statsWriteQueue.then(() => fn());
  statsWriteQueue = run.catch(() => {});
  return run;
}

let lastPingWorkActivityMs = 0;
let lastRestActivityMs = 0;

async function persistCalendarScanDates(zoneName, isoDates, nights) {
  const cleanZone = String(zoneName || "").trim();
  const zKey = normalizeZoneRuleKey(cleanZone);
  if (!zKey || zKey === "general") return;
  const dates = Array.isArray(isoDates) ? isoDates.filter(isValidIsoDateStr) : [];
  if (dates.length === 0) return;
  await runStatsWriteMutex(async () => {
    const st = await browser.storage.local.get(CALENDAR_SCAN_HISTORY_KEY);
    const nextMap = recordCalendarScanEntry(st[CALENDAR_SCAN_HISTORY_KEY], cleanZone, dates, nights, Date.now());
    await safeStorageSet({ [CALENDAR_SCAN_HISTORY_KEY]: nextMap });
  }).catch(() => {});
}

async function recordWorkActivity(event = {}) {
  const evType = String(event?.type || "ping");
  const nowMs = Date.now();
  if (evType === "ping" && (nowMs - lastPingWorkActivityMs) < 45000) {
    return;
  }
  if (evType === "rest") {
    if ((nowMs - lastRestActivityMs) < 2000) {
      return;
    }
    lastRestActivityMs = nowMs;
  }
  if (evType === "ping" || evType === "search" || evType === "copy") {
    lastPingWorkActivityMs = nowMs;
  }
  await runStatsWriteMutex(async () => {
    const st = await browser.storage.local.get(WORK_STATS_KEY);
    const nextState = applyWorkActivityEvent(st[WORK_STATS_KEY], event, Date.now());
    await safeStorageSet({ [WORK_STATS_KEY]: nextState });
  }).catch(() => {});
  if (evType !== "rest") {
    evaluateAndTriggerRestReminderIfDue(Date.now()).catch(() => {});
  }
}

async function recordNotificationToHistory(payload, groupId = null, zoneHint = "") {
  if (!payload || typeof payload !== "object") return;
  if (payload.sticky || payload.skipHistory || payload.kind === "working") return;
  const title = String(payload.title || "").trim();
  const detailParts = [payload.detail, payload.anomalyText, payload.holidayText, payload.infoText]
    .map(v => String(v || "").trim())
    .filter(Boolean);
  const detail = detailParts.join(" · ");
  if (!title && !detail) return;
  let zone = String(zoneHint || "").trim();
  if (!zone && Number.isInteger(groupId) && groupId >= 0 && browser.tabGroups?.get) {
    try {
      const gm = await browser.tabGroups.get(groupId);
      if (gm && gm.title) zone = String(gm.title).trim();
    } catch {}
  }
  await runStatsWriteMutex(async () => {
    const st = await browser.storage.local.get(NOTIF_HISTORY_KEY);
    const nextList = appendNotificationHistoryEntry(
      st[NOTIF_HISTORY_KEY],
      { kind: payload.kind || "info", title, detail, zone },
      Date.now()
    );
    await safeStorageSet({ [NOTIF_HISTORY_KEY]: nextList });
  }).catch(() => {});
}

async function sendHudToastToGroupActiveTab(groupId, payload) {
  try {
    const tabs = await browser.tabs.query({ groupId });
    const bookingTabs = tabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url) && !tb.discarded);
    const isHudToast = Boolean(payload && (payload.action === "showBookingHudToast" || payload.action === "performClipboardCopyAndToast"));
    const isDeferredCopyToast = Boolean(payload && payload.action === "performClipboardCopyAndToast" && payload.ok === true);
    if (bookingTabs.length === 0) {
      if (isHudToast) {
        const failTitle = payload.copyFailTitle || payload.title;
        const failDetail = payload.copyFailDetail || payload.detail;
        recordNotificationToHistory({ ...payload, kind: isDeferredCopyToast ? "warn" : payload.kind, title: failTitle, detail: failDetail }, groupId).catch(() => {});
      }
      return { ok: false, noTab: true };
    }
    if (isHudToast && !isDeferredCopyToast) {
      const recordTitle = payload.ok === false && payload.copyFailTitle ? payload.copyFailTitle : payload.title;
      const recordDetail = payload.ok === false && payload.copyFailDetail ? payload.copyFailDetail : payload.detail;
      recordNotificationToHistory({ ...payload, title: recordTitle, detail: recordDetail }, groupId).catch(() => {});
    }
    const targetTab = bookingTabs.find(tb => tb.active) || bookingTabs[0];
    const resp = await browser.tabs.sendMessage(targetTab.id, payload);
    if (isDeferredCopyToast) {
      const copiedOk = Boolean(resp && resp.copied === true);
      recordNotificationToHistory(
        copiedOk
          ? payload
          : { ...payload, kind: "warn", title: payload.copyFailTitle || payload.title, detail: payload.copyFailDetail || payload.detail },
        groupId
      ).catch(() => {});
    }
    return resp || { ok: true };
  } catch {
    if (payload && payload.action === "performClipboardCopyAndToast" && payload.ok === true) {
      recordNotificationToHistory(
        { ...payload, kind: "warn", title: payload.copyFailTitle || payload.title, detail: payload.copyFailDetail || payload.detail },
        groupId
      ).catch(() => {});
    }
    return { ok: false };
  }
}

function evaluatePriceDateAnomaly(datePricesMap, destKey, dateISO, leadRate, isHoliday, holidayName = "", curRatesByPax = null, currencyCode = DEFAULT_BASE_CURRENCY, uiLangParam = null) {
  const uiLang = uiLangParam || getResolvedUiLang();
  const fmtC = (v) => formatMoneyAmount(v, currencyCode);
  const fmtNat = (iso) => formatNaturalShortDate(iso, uiLang);
  if (!destKey || !dateISO || !Number.isFinite(leadRate) || leadRate <= 0 || !datePricesMap) return null;
  const prevIso = shiftIsoDateByDays(dateISO, -1);
  const nextIso = shiftIsoDateByDays(dateISO, 1);
  const prevRec = prevIso ? datePricesMap[`${destKey}|${prevIso}`] : null;
  const nextRec = nextIso ? datePricesMap[`${destKey}|${nextIso}`] : null;
  const prevRate = Number(prevRec?.leadRate);
  const nextRate = Number(nextRec?.leadRate);
  const hasPrev = Number.isFinite(prevRate) && prevRate > 0;
  const hasNext = Number.isFinite(nextRate) && nextRate > 0;
  if (!hasPrev && !hasNext) return null;

  const dow = getIsoDayOfWeekUtc(dateISO);
  const curMap = curRatesByPax && typeof curRatesByPax === "object" ? curRatesByPax : Object.create(null);
  const prevMap = prevRec?.ratesByPax && typeof prevRec.ratesByPax === "object" ? prevRec.ratesByPax : Object.create(null);
  const nextMap = nextRec?.ratesByPax && typeof nextRec.ratesByPax === "object" ? nextRec.ratesByPax : Object.create(null);

  // 1. Feriado: precio igual o superior es normal; si baja >= 5% en Pax líder o >= 8% en cualquier Pax competitivo -> ALERTA
  if (isHoliday) {
    const refRates = [];
    if (hasPrev && !prevRec.isHoliday) refRates.push({ iso: prevIso, rate: prevRate, map: prevMap });
    if (hasNext && !nextRec.isHoliday) refRates.push({ iso: nextIso, rate: nextRate, map: nextMap });
    if (refRates.length === 0) {
      if (hasPrev) refRates.push({ iso: prevIso, rate: prevRate, map: prevMap });
      if (hasNext) refRates.push({ iso: nextIso, rate: nextRate, map: nextMap });
    }
    const maxRef = refRates.reduce((best, cur) => (cur.rate > best.rate ? cur : best), refRates[0]);
    if (maxRef && leadRate < maxRef.rate) {
      const pctDrop = Math.round(((maxRef.rate - leadRate) / maxRef.rate) * 100);
      if (pctDrop >= 5) {
        const natRef = fmtNat(maxRef.iso);
        return {
          kind: "holiday_low",
          severity: "warn",
          affectedPax: null,
          pctDelta: -pctDrop,
          refDate: maxRef.iso,
          inspectDateIso: maxRef.iso,
          refRate: maxRef.rate,
          message: t(
            "anomalyHolidayLow",
            `🚩 El festivo está -${pctDrop}% por debajo del ${natRef} (${fmtC(maxRef.rate)}). Conviene revisarlo manualmente.`,
            { pct: pctDrop, refDate: natRef, refRate: fmtC(maxRef.rate), holiday: holidayName || "" }
          )
        };
      }
    }
    let worstHolPax = null;
    for (const [kPax, vCur] of Object.entries(curMap)) {
      const curV = Number(vCur);
      if (!Number.isFinite(curV) || curV <= 0) continue;
      for (const rr of refRates) {
        const refV = Number(rr.map?.[kPax]);
        if (!Number.isFinite(refV) || refV <= 0 || curV >= refV) continue;
        const drop = Math.round(((refV - curV) / refV) * 100);
        if (drop >= 8 && (!worstHolPax || drop > worstHolPax.drop)) {
          worstHolPax = { pax: kPax, drop, curV, refV, iso: rr.iso };
        }
      }
    }
    if (worstHolPax) {
      const natHolRef = fmtNat(worstHolPax.iso);
      return {
        kind: "holiday_pax_low",
        severity: "warn",
        affectedPax: Number(worstHolPax.pax),
        pctDelta: -worstHolPax.drop,
        refDate: worstHolPax.iso,
        inspectDateIso: worstHolPax.iso,
        refRate: worstHolPax.refV,
        message: t(
          "anomalyHolidayPaxLow",
          `🚩 En ${worstHolPax.pax} personas el festivo baja un -${worstHolPax.drop}% (${fmtC(worstHolPax.curV)}) frente al ${natHolRef} (${fmtC(worstHolPax.refV)}). Revísalo en esa pestaña.`,
          { pax: worstHolPax.pax, cur: fmtC(worstHolPax.curV), refDate: natHolRef, refRate: fmtC(worstHolPax.refV), pct: worstHolPax.drop }
        )
      };
    }
    return null;
  }

  // 2. Sábado: valle entre Viernes y Domingo o caída frente a Viernes
  if (dow === 6) {
    if (hasPrev && hasNext && leadRate < prevRate && leadRate < nextRate) {
      const avgNeighbors = (prevRate + nextRate) / 2;
      const pctDrop = Math.round(((avgNeighbors - leadRate) / avgNeighbors) * 100);
      if (pctDrop >= 10) {
        return {
          kind: "sat_valley",
          severity: "warn",
          affectedPax: null,
          pctDelta: -pctDrop,
          refDate: prevIso,
          inspectDateIso: prevIso,
          refRate: Math.round(avgNeighbors),
          message: t(
            "anomalySatValley",
            `📉 Bajada atípica en sábado (-${pctDrop}% frente a Viernes ${fmtC(prevRate)} y Domingo ${fmtC(nextRate)}). Conviene revisarlo.`,
            { pct: pctDrop, fri: fmtC(prevRate), sun: fmtC(nextRate) }
          )
        };
      }
    }
    if (hasPrev && leadRate < prevRate) {
      const pctDrop = Math.round(((prevRate - leadRate) / prevRate) * 100);
      if (pctDrop >= 12) {
        return {
          kind: "sat_drop",
          severity: "warn",
          affectedPax: null,
          pctDelta: -pctDrop,
          refDate: prevIso,
          inspectDateIso: prevIso,
          refRate: prevRate,
          message: t(
            "anomalySatDrop",
            `📉 El sábado está un ${pctDrop}% más barato que el Viernes (${fmtC(prevRate)}). Revisa si falta disponibilidad.`,
            { pct: pctDrop, fri: fmtC(prevRate) }
          )
        };
      }
    }
  }

  // 3. M5: Análisis multi-Pax entre día anterior y posterior
  let worstValley = null;
  let worstPrevDrop = null;
  for (const [kPax, vCur] of Object.entries(curMap)) {
    const curV = Number(vCur);
    if (!Number.isFinite(curV) || curV <= 0) continue;
    const pV = Number(prevMap[kPax]);
    const nV = Number(nextMap[kPax]);
    if (Number.isFinite(pV) && pV > 0 && Number.isFinite(nV) && nV > 0 && curV < pV && curV < nV) {
      const avgN = (pV + nV) / 2;
      const drop = Math.round(((avgN - curV) / avgN) * 100);
      if (drop >= 15 && (!worstValley || drop > worstValley.drop)) {
        worstValley = { pax: kPax, drop, curV, pV, nV, iso: prevIso };
      }
    } else if (dow === 6 && Number.isFinite(pV) && pV > 0 && curV < pV) {
      const drop = Math.round(((pV - curV) / pV) * 100);
      if (drop >= 18 && (!worstPrevDrop || drop > worstPrevDrop.drop)) {
        worstPrevDrop = { pax: kPax, drop, curV, pV, iso: prevIso };
      }
    }
  }
  if (worstValley) {
    return {
      kind: "pax_valley",
      severity: "warn",
      affectedPax: Number(worstValley.pax),
      pctDelta: -worstValley.drop,
      refDate: worstValley.iso,
      inspectDateIso: worstValley.iso,
      refRate: worstValley.pV,
      message: t(
        "anomalyPaxValley",
        `📉 Precio inusualmente bajo para ${worstValley.pax} personas (${fmtC(worstValley.curV)}, un -${worstValley.drop}% frente al día anterior ${fmtC(worstValley.pV)} y siguiente ${fmtC(worstValley.nV)}).`,
        { pax: worstValley.pax, cur: fmtC(worstValley.curV), prev: fmtC(worstValley.pV), next: fmtC(worstValley.nV), pct: worstValley.drop }
      )
    };
  }
  if (worstPrevDrop) {
    return {
      kind: "sat_pax_drop",
      severity: "warn",
      affectedPax: Number(worstPrevDrop.pax),
      pctDelta: -worstPrevDrop.drop,
      refDate: worstPrevDrop.iso,
      inspectDateIso: worstPrevDrop.iso,
      refRate: worstPrevDrop.pV,
      message: t(
        "anomalySatPaxDrop",
        `📉 En ${worstPrevDrop.pax} personas el sábado baja un -${worstPrevDrop.drop}% (${fmtC(worstPrevDrop.curV)} frente al Viernes ${fmtC(worstPrevDrop.pV)}). Revisa la pestaña.`,
        { pax: worstPrevDrop.pax, cur: fmtC(worstPrevDrop.curV), fri: fmtC(worstPrevDrop.pV), pct: worstPrevDrop.drop }
      )
    };
  }

  // 4. Víspera de feriado (ej. Miércoles 23 Dic más caro que Nochebuena 24 Dic)
  if (hasNext && nextRec.isHoliday && leadRate > nextRate) {
    const pctOver = Math.round(((leadRate - nextRate) / nextRate) * 100);
    if (pctOver >= 8) {
      const holRef = nextRec.holidayName || fmtNat(nextIso);
      return {
        kind: "eve_above_holiday",
        severity: "warn",
        affectedPax: null,
        pctDelta: pctOver,
        refDate: nextIso,
        inspectDateIso: nextIso,
        refRate: nextRate,
        message: t(
          "anomalyEveAboveHoliday",
          `⚠️ Supera en +${pctOver}% al festivo siguiente (${holRef}: ${fmtC(nextRate)}). Conviene revisar el festivo.`,
          { pct: pctOver, holiday: holRef, refRate: fmtC(nextRate) }
        )
      };
    }
  }

  // 5. Variación brusca en día laboral (>= 28% respecto al día adyacente no feriado)
  if (dow >= 1 && dow <= 4) {
    const compareRec = (hasPrev && !prevRec.isHoliday) ? { iso: prevIso, rate: prevRate }
      : (hasNext && !nextRec.isHoliday ? { iso: nextIso, rate: nextRate } : null);
    if (compareRec) {
      const pctDelta = Math.round(((leadRate - compareRec.rate) / compareRec.rate) * 100);
      if (Math.abs(pctDelta) >= 28) {
        const sign = pctDelta > 0 ? `+${pctDelta}%` : `${pctDelta}%`;
        const natCmp = fmtNat(compareRec.iso);
        return {
          kind: "sharp_delta",
          severity: "info",
          affectedPax: null,
          pctDelta,
          refDate: compareRec.iso,
          inspectDateIso: compareRec.iso,
          refRate: compareRec.rate,
          message: t(
            "anomalySharpDelta",
            `📊 Variación brusca (${sign} frente al ${natCmp}: ${fmtC(compareRec.rate)}) — revisa posible evento`,
            { sign, refDate: natCmp, refRate: fmtC(compareRec.rate) }
          )
        };
      }
    }
  }
  return null;
}

function runCascadeProcess(groupId, mode, customDate = null, triggerSource = "UI") {
  const opName = triggerSource === "HOTKEY" ? t("opLockHotkey", `Atajo (${mode})`, { mode }) : t("opLockCascade", "Cascada de fechas");
  const lock = acquireOperationLock(opName, true);
  if (!lock.ok) {
    return { ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) };
  }
  cancelRequested = false;

  (async () => {
    await ensureI18nReady();
    broadcastFlatCompHighlightToGroup(groupId, null).catch(() => {});
    const t0 = performance.now();
    const cascadeGenId = lock.genId;
    let syncFinalized = false;
    let updatedCount = 0;
    let cascadeCompletedNormally = false;

    try {
      let tabs = await browser.tabs.query({ groupId });
      tabs.sort((a, b) => a.index - b.index);
      const allBookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
      const { minCompPax: cascadeMinComp, ignoredPax: cascadeIgnoredPax } = await resolveGroupMinCompetitivePaxById(groupId);
      const { activeTabs: scopedTabs, derivedTabs: skippedDerivedTabs, ignoredTabs: skippedIgnoredTabs } = partitionTabsByMinCompPax(allBookingTabs, cascadeMinComp, cascadeIgnoredPax);
      tabs = scopedTabs;

      const total = tabs.length;
      if (total === 0) {
        await safeStorageSet({
          syncState: { active: false, current: 0, total: 0, msg: t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.") }
        });
        syncFinalized = true;
        if (triggerSource === "HOTKEY") await setStatusBadge("ERR");
        return;
      }

      if (triggerSource === "HOTKEY") {
        await setStatusBadge("SYNC");
      }

      // Ubicar automáticamente al usuario en la primera pestaña del grupo (tabs[0])
      try {
        await browser.tabs.update(tabs[0].id, { active: true });
        recordPerfLog("INFO", triggerSource === "HOTKEY" ? "HOTKEY" : "CASCADE", `Foco automático posicionado en la 1ra pestaña del grupo (#${tabs[0].id}).`);
      } catch {}

      await hydrateRateGuardStateOnce();
      const ratePlan = computeAdaptiveAntiBlockPlan(total, Date.now());
      const baseDelayMs = (total > 8 ? 720 : 540) + ratePlan.delayBoostMs;
      updatedCount = 0;
      let blockedPastCount = 0;
      const expectedTargets = new Map();

      const cascadeOpLabel = mode === "nextDay" ? t("opLblNextDay", "⏩ +1 Noche")
        : mode === "prevDay" ? t("opLblPrevDay", "⏪ -1 Noche")
        : mode === "nextBlock" ? t("opLblNextBlock", "⏩ Sig. Bloque (2N)")
        : mode === "prevBlock" ? t("opLblPrevBlock", "⏪ Bloque Ant. (2N)")
        : mode === "customDate" ? t("opLblCustom1N", "📅 Salto fecha (1N)")
        : mode === "customDate2N" ? t("opLblCustom2N", "📅 Salto fecha (2N)")
        : t("opLblBlock", "📆 Bloque 2N");

      // R4: Detectar antes de cargar ninguna pestaña si veníamos de 2 noches y se pidió salto de 1 noche (ventana de gracia de 2 s)
      let prevStayNights = 0;
      let prevLeadCheckin = "";
      try {
        if (tabs[0] && tabs[0].url) {
          const uPrev = new URL(tabs[0].url);
          const pIn = uPrev.searchParams.get("checkin") || "";
          const pOut = uPrev.searchParams.get("checkout") || "";
          prevLeadCheckin = pIn;
          if (pIn && pOut) {
            const [y1, m1, d1] = pIn.split("-").map(Number);
            const [y2, m2, d2] = pOut.split("-").map(Number);
            prevStayNights = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
          }
        }
      } catch {}

      let showedPreLoadHud = false;

      if (prevStayNights === 2 && (mode === "nextDay" || mode === "prevDay")) {
        const graceMs = 3500;
        const graceDir = mode === "prevDay" ? "prev" : "next";
        const localGrace = {
          groupId,
          genId: cascadeGenId,
          direction: graceDir,
          originCheckin: prevLeadCheckin,
          cancelled: false,
          switchedTo2N: false,
          paused: false,
          remainingMs: graceMs
        };
        pending2NGrace = localGrace;
        showedPreLoadHud = true;
        const graceToastTag = `grace_${cascadeGenId}`;
        const MAX_GRACE_PAUSE_MS = 20000;
        let pausedAccumMs = 0;
        let lastTickMs = Date.now();
        let lastShownSec = -1;
        while (pending2NGrace === localGrace && localGrace.remainingMs > 0) {
          if (cancelRequested || !isOperationGenActive(cascadeGenId) || localGrace.cancelled || localGrace.switchedTo2N) {
            break;
          }
          const nowTick = Date.now();
          const dtTick = Math.max(0, nowTick - lastTickMs);
          if (!localGrace.paused) {
            localGrace.remainingMs = Math.max(0, localGrace.remainingMs - dtTick);
          } else {
            pausedAccumMs += dtTick;
            if (pausedAccumMs >= MAX_GRACE_PAUSE_MS) {
              localGrace.paused = false;
            }
          }
          lastTickMs = nowTick;
          const remSec = Math.max(1, Math.ceil(localGrace.remainingMs / 1000));
          if (remSec !== lastShownSec) {
            lastShownSec = remSec;
            const gTitle = t("hudGrace2NTo1NTitle", `⚠️ Cambiando de 2N a 1N en ${remSec}s...`, { sec: remSec });
            const gDetail = t("hudGrace2NTo1NDetail", "Venías de modo 2 noches. Corrige a 2N, pasa el ratón para pausar o pulsa Esc.");
            await safeStorageSet({
              syncState: { active: true, opLabel: gTitle, current: 0, total, etaSec: remSec + 3, msg: gTitle }
            });
            if (cancelRequested || !isOperationGenActive(cascadeGenId) || pending2NGrace !== localGrace || localGrace.cancelled || localGrace.switchedTo2N) {
              break;
            }
            sendHudToastToGroupActiveTab(groupId, {
              action: "showBookingHudToast",
              kind: "warn",
              toastTag: graceToastTag,
              countdownMs: graceMs,
              graceGroupId: groupId,
              title: gTitle,
              detail: gDetail,
              sticky: true,
              switchBack2N: {
                groupId,
                direction: graceDir,
                originCheckin: prevLeadCheckin,
                btnLabel: graceDir === "prev"
                  ? t("hudBtnFix2NPrev", "↩️ Retroceder en 2N")
                  : t("hudBtnFix2N", "↩️ Avanzar en 2N")
              },
              cancelGraceCascade: {
                groupId,
                btnLabel: t("hudBtnCancel", "✕ Cancelar")
              }
            }).catch(() => {});
          }
          if (localGrace.remainingMs <= 0) break;
          await sleep(140);
        }
        const wasSwitched = Boolean(localGrace.switchedTo2N);
        const wasAborted = Boolean(cancelRequested || !isOperationGenActive(cascadeGenId) || pending2NGrace !== localGrace || localGrace.cancelled || wasSwitched);
        if (pending2NGrace === localGrace) pending2NGrace = null;
        if (wasAborted) {
          if (!wasSwitched && (isOperationGenActive(cascadeGenId) || !isOperationLocked())) {
            await safeStorageSet({
              syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
            });
            syncFinalized = true;
            await updateBadgeCounter(groupId, true);
          } else {
            syncFinalized = true;
          }
          return;
        }
      }

      // R2: Pausa adaptativa anti-bloqueo con temporizador en vivo, motivo legible y transición a "Iniciando carga..." (1 s)
      if (ratePlan.cooldownMs > 0) {
        const reasonTxt = getReadableRateGuardReason(ratePlan.reason);
        recordPerfLog("INFO", "RATE_GUARD", `Freno adaptativo aplicado (+${ratePlan.cooldownMs}ms pausa, +${ratePlan.delayBoostMs}ms delay · ${ratePlan.recentReqCount} cargas/min · ${ratePlan.reason}).`);
        showedPreLoadHud = true;
        const waitUntil = Date.now() + ratePlan.cooldownMs;
        let lastSec = -1;
        while (Date.now() < waitUntil) {
          if (cancelRequested || !isOperationGenActive(cascadeGenId)) break;
          const remSec = Math.max(1, Math.ceil((waitUntil - Date.now()) / 1000));
          if (remSec !== lastSec) {
            lastSec = remSec;
            const waitMsg = t("bgRateGuardWait", `⏳ Pausa anti-bloqueo (${remSec}s)...`, { sec: remSec });
            const detMsg = `${reasonTxt} · ${t("bgRateGuardDetail", "Ritmo suavizado automáticamente para evitar bloqueos de Booking.com.")}`;
            await safeStorageSet({
              syncState: { active: true, opLabel: waitMsg, current: 0, total, etaSec: Math.max(2, remSec + Math.ceil((total * (baseDelayMs + 650)) / 1000)), msg: waitMsg }
            });
            sendHudToastToGroupActiveTab(groupId, {
              action: "showBookingHudToast",
              kind: "warn",
              toastTag: `rg_${cascadeGenId}`,
              countdownMs: ratePlan.cooldownMs,
              title: waitMsg,
              detail: detMsg,
              sticky: true
            }).catch(() => {});
          }
          await sleep(Math.min(200, Math.max(50, waitUntil - Date.now())));
        }
        if (cancelRequested || !isOperationGenActive(cascadeGenId)) {
          sendHudToastToGroupActiveTab(groupId, {
            action: "showBookingHudToast",
            kind: "warn",
            toastTag: `rg_${cascadeGenId}`,
            title: t("bgCascadeCancelledShort", "⏹ Operación detenida"),
            durationMs: 1200,
            noAnim: true,
            skipHistory: true
          }).catch(() => {});
          return;
        }
      }

      // F2: Calcular fecha maestra única desde la pestaña líder (tabs[0]) para auto-sincronizar escalones recién activados (ej. Pax 6)
      const masterResult = tabs[0] ? buildUpdatedUrl(tabs[0].url, mode, customDate) : null;
      const cursorVis = await setWorkingCursorOnGroupTabs(groupId, true, masterResult?.newIn || "");
      const activeCursorKind = cursorVis?.cursorKind || "default";
      if (showedPreLoadHud) {
        sendHudToastToGroupActiveTab(groupId, {
          action: "showBookingHudToast",
          kind: "ok",
          title: t("hudStartingLoadTitle", "🚀 Iniciando carga..."),
          detail: cascadeOpLabel,
          durationMs: 1100,
          noAnim: true,
          skipHistory: true
        }).catch(() => {});
      }
      const hasMasterDates = Boolean(masterResult && masterResult.status === "ok" && masterResult.newIn && masterResult.newOut);

      const skippedParts = [];
      if (skippedDerivedTabs.length > 0) {
        const drvLbl = skippedDerivedTabs.length === 1 ? "derivada omitida" : "derivadas omitidas";
        skippedParts.push(`regla ≥${cascadeMinComp}p, ${skippedDerivedTabs.length} ${drvLbl}`);
      }
      if (skippedIgnoredTabs.length > 0) {
        const ignLbl = skippedIgnoredTabs.length === 1 ? "ignorada" : "ignoradas";
        skippedParts.push(`${skippedIgnoredTabs.length} ${ignLbl} (${formatPaxListCompact(cascadeIgnoredPax)})`);
      }
      const totalWord = allBookingTabs.length === 1 ? "pestaña" : "pestañas";
      const soloTotalWord = total === 1 ? "pestaña" : "pestañas";
      const scopeSummaryTxt = skippedParts.length > 0
        ? `${total}/${allBookingTabs.length} ${totalWord} · ${skippedParts.join(" · ")}`
        : `${total} ${soloTotalWord}`;
      recordPerfLog(
        "INFO",
        triggerSource === "HOTKEY" ? "HOTKEY" : "CASCADE",
        `Iniciando cascada modo "${mode}" vía ${triggerSource} (${scopeSummaryTxt}, cola progresiva máx. ${MAX_CONCURRENT_LOADS} en paralelo, delay base ${baseDelayMs}ms + jitter${hasMasterDates ? ` · fecha maestra ${masterResult.newIn}→${masterResult.newOut}` : ""}).`
      );

      const inFlightTabIds = new Set();
      const dispatchedTabIds = new Set();
      const completedTabIds = new Set();
      const timedOutTabIds = new Set();
      const cascadeStartedAt = Date.now();
      let dispatchedStepCount = 0;
      const computeCascadeWeightedPct = (dispCount, compCount, dispTotal) => {
        if (dispTotal <= 0) return 0;
        const raw = ((dispCount * 0.35 + compCount * 0.65) / dispTotal) * 100;
        return Math.max(0, Math.min(96, Math.round(raw)));
      };
      const emitLiveCascadeProgress = async (dispCount = dispatchedStepCount, etaSecVal = 1) => {
        if (cancelRequested || !isOperationGenActive(cascadeGenId)) return;
        for (const tid of dispatchedTabIds) {
          if (!inFlightTabIds.has(tid) && !timedOutTabIds.has(tid)) completedTabIds.add(tid);
        }
        const pctVal = computeCascadeWeightedPct(dispCount, completedTabIds.size, total);
        await safeStorageSet({
          syncState: {
            active: true,
            groupId,
            startedAt: cascadeStartedAt,
            cursorKind: activeCursorKind,
            opLabel: cascadeOpLabel,
            phase: "loading",
            current: dispCount,
            completed: completedTabIds.size,
            dispatched: dispCount,
            total,
            pct: pctVal,
            etaSec: etaSecVal,
            slowNet: timedOutTabIds.size > 0,
            msg: cascadeOpLabel
          }
        });
      };

      const cascadeLoadStartMs = performance.now();
      await safeStorageSet({
        syncState: {
          active: true,
          groupId,
          startedAt: cascadeStartedAt,
          cursorKind: activeCursorKind,
          opLabel: cascadeOpLabel,
          phase: "loading",
          current: 0,
          completed: 0,
          dispatched: 0,
          total,
          pct: 0,
          etaSec: Math.max(2, Math.ceil((total * (baseDelayMs + 650) + 1500) / 1000)),
          msg: cascadeOpLabel
        }
      });
      let lastCheckedErrorMs = Date.now();
      let antiBotStrikes = 0;
      let adaptiveExtraDelayMs = 0;

      const cascadeGroupFiltersMap = await readSessionObj(SESSION_KEYS.GROUP_FILTERS).catch(() => Object.create(null));
      const cascadeGroupMasterFilters = cascadeGroupFiltersMap[String(groupId)] || null;

      for (let i = 0; i < total; i++) {
        if (cancelRequested || !isOperationGenActive(cascadeGenId)) break;

        // Opción A (Resiliencia en cascada): vigilar bloqueos 429/503/Captcha en pestañas ya disparadas antes de continuar
        if (i > 0) {
          let midBlockDetected = lastBookingPageErrorMs > lastCheckedErrorMs;
          if (!midBlockDetected && expectedTargets.size > 0) {
            try {
              const gNow = await browser.tabs.query({ groupId });
              for (const gt of gNow) {
                if (!expectedTargets.has(gt.id)) continue;
                if (isAntiBotChallengeUrl(gt.url) || detectTabTitleError(gt)) {
                  midBlockDetected = true;
                  break;
                }
              }
            } catch {}
          }
          if (midBlockDetected) {
            antiBotStrikes++;
            lastBookingPageErrorMs = Date.now();
            persistRateGuardState().catch(() => {});
            if (antiBotStrikes >= 2) {
              recordPerfLog("WARN", "RATE_GUARD", `Cascada pausada preventivamente tras ${antiBotStrikes} bloqueos consecutivos en Booking (${i}/${total}).`);
              break;
            }
            const cooldownSec = 7;
            adaptiveExtraDelayMs = 950;
            await safeStorageSet({
              syncState: {
                active: true,
                groupId,
                startedAt: cascadeStartedAt,
                cursorKind: activeCursorKind,
                opLabel: cascadeOpLabel,
                phase: "cooldown",
                current: i,
                completed: completedTabIds.size,
                dispatched: i,
                total,
                pct: computeCascadeWeightedPct(i, completedTabIds.size, total),
                etaSec: Math.max(cooldownSec, Math.ceil(((total - i) * (baseDelayMs + adaptiveExtraDelayMs + 650)) / 1000) + cooldownSec),
                msg: t("csCascadeBotCooldownMsg", `🛡️ Pausa de protección anti-bloqueo (${cooldownSec}s): Booking devolvió error temporal; enfriando antes de seguir (${i}/${total}).`, { sec: cooldownSec, done: i, total })
              }
            });
            recordPerfLog("WARN", "RATE_GUARD", `Enfriamiento adaptativo mid-cascada de ${cooldownSec}s tras bloqueo temporal (${i}/${total}).`);
            await new Promise(resolve => setTimeout(resolve, cooldownSec * 1000));
            lastCheckedErrorMs = Date.now();
            if (cancelRequested || !isOperationGenActive(cascadeGenId)) break;
          }
        }

        const tab = tabs[i];
        let result;
        if (hasMasterDates) {
          const syncedUrl = buildDirectTargetUrl(tab.url, masterResult.newIn, masterResult.newOut);
          result = syncedUrl
            ? { status: "ok", url: syncedUrl, newIn: masterResult.newIn, newOut: masterResult.newOut }
            : buildUpdatedUrl(tab.url, mode, customDate);
        } else {
          result = buildUpdatedUrl(tab.url, mode, customDate);
        }
        if (result && result.status === "ok" && result.url && cascadeGroupMasterFilters && tab.discarded) {
          const syncedFilterUrl = applyBookingFiltersToUrl(result.url, cascadeGroupMasterFilters);
          if (syncedFilterUrl) result.url = syncedFilterUrl;
        }

        let didUpdateTab = false;
        if (result.status === "past_blocked") {
          blockedPastCount++;
        } else if (result.status === "ok" && result.url !== tab.url) {
          await waitForConcurrencySlot(inFlightTabIds, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS, async (releasedIds, timedOut) => {
            if (timedOut && Array.isArray(releasedIds)) {
              for (const rid of releasedIds) timedOutTabIds.add(rid);
            }
            await emitLiveCascadeProgress(dispatchedStepCount, Math.max(1, Math.ceil(((total - dispatchedStepCount) * (baseDelayMs + adaptiveExtraDelayMs + 650)) / 1000)));
          });
          if (cancelRequested || !isOperationGenActive(cascadeGenId)) break;
          await purgeTabsSessionTelemetry(tab.id);
          pendingPostLoadGuards.delete(tab.id);
          tabLoadingSinceMs.set(tab.id, Date.now());
          recordCascadeTabRequestTimestamp(Date.now());
          const targetFilterMeta = parseBookingFiltersFromUrl(result.url);
          setBoundedMapEntry(tabLastFilterSnap, tab.id, {
            ...targetFilterMeta,
            destKey: buildDestKeyFromBookingUrl(result.url) || "",
            groupId,
            url: result.url,
            ts: Date.now()
          });
          persistFilterAndOwnMemory().catch(() => {});
          try {
            await browser.tabs.update(tab.id, { url: result.url });
            inFlightTabIds.add(tab.id);
            dispatchedTabIds.add(tab.id);
            expectedTargets.set(tab.id, {
              newIn: result.newIn,
              newOut: result.newOut,
              expectedUrl: result.url,
              expectedAdults: getBookingTabAdults(tab),
              expectedNfltKey: targetFilterMeta.nfltKey,
              expectedNfltTokens: targetFilterMeta.nfltTokens,
              expectedOrder: targetFilterMeta.order
            });
            updatedCount++;
            didUpdateTab = true;
          } catch {}
        }

        dispatchedStepCount = i + 1;
        await emitLiveCascadeProgress(
          dispatchedStepCount,
          didUpdateTab ? Math.max(1, Math.ceil(((total - dispatchedStepCount) * (baseDelayMs + adaptiveExtraDelayMs + 650) + 1500) / 1000)) : 0
        );

        // Pausa anti-bot mínima entre disparos de pestañas
        if (didUpdateTab && i < total - 1 && !cancelRequested) {
          const jitter = Math.floor(Math.random() * 240) - 80;
          const stepDelay = Math.max(520, baseDelayMs + adaptiveExtraDelayMs + jitter);
          await new Promise(resolve => setTimeout(resolve, stepDelay));
        }
      }

      let guardFixedCount = 0;
      const verifyMeta = { deferredLoadingCount: 0 };
      if (expectedTargets.size > 0 && !cancelRequested) {
        guardFixedCount = await verifyAndFixTabDates(expectedTargets, async (doneCount, expTotal) => {
          if (cancelRequested || !isOperationGenActive(cascadeGenId)) return;
          const compAdjusted = Math.max(completedTabIds.size, doneCount + Math.max(0, total - expTotal));
          const pctVal = computeCascadeWeightedPct(total, Math.min(total, compAdjusted), total);
          await safeStorageSet({
            syncState: {
              active: true,
              groupId,
              startedAt: cascadeStartedAt,
              cursorKind: activeCursorKind,
              opLabel: cascadeOpLabel,
              phase: "verifying",
              current: total,
              completed: Math.min(total, compAdjusted),
              dispatched: total,
              total,
              pct: pctVal,
              etaSec: doneCount < expTotal ? Math.max(1, Math.ceil((expTotal - doneCount) * 1.2)) : 0,
              slowNet: timedOutTabIds.size > 0,
              msg: cascadeOpLabel
            }
          });
        }, verifyMeta);
      }

      const isSingleNightMode = ["nextDay", "prevDay", "customDate"].includes(mode);
      const stayLabel = isSingleNightMode ? t("bgStay1N", "1 noche") : t("bgStay2N", "bloque 2 noches");
      const durationMs = performance.now() - t0;
      const cascadeLoadDurationMs = Math.round(performance.now() - cascadeLoadStartMs);

      const guardPart = guardFixedCount > 0 ? t("bgGuardTag", ` [${guardFixedCount} blindadas]`, { count: guardFixedCount }) : "";
      let finalMsg = t("bgCascadeDone", `✅ ${updatedCount}/${total} act. (${stayLabel})${guardPart}.`, { updated: updatedCount, total, stay: stayLabel, guard: guardPart });
      if (cancelRequested) {
        finalMsg = t("bgCascadeStopped", `⏹ Detenido: ${updatedCount} de ${total} pestañas actualizadas.`, { updated: updatedCount, total });
      } else if (blockedPastCount > 0 && updatedCount === 0) {
        finalMsg = t("bgCascadePastBlockedAll", "⚠️ Tope alcanzado: no se puede retroceder al pasado.");
      } else if (blockedPastCount > 0) {
        finalMsg = t("bgCascadePastBlockedSome", `✅ ${updatedCount} act. (${blockedPastCount} omitidas por fecha pasada).`, { updated: updatedCount, blocked: blockedPastCount });
      }

      if (!isOperationGenActive(cascadeGenId)) return;
      cascadeCompletedNormally = true;
      await safeStorageSet({
        syncState: { active: false, current: total, total, msg: finalMsg }
      });
      syncFinalized = true;

      releaseOperationLock(opName, cascadeGenId);
      await captureOpenGroupsToVault(false, false, false);
      if (triggerSource === "HOTKEY") {
        await setStatusBadge(blockedPastCount > 0 && updatedCount === 0 ? "ERR" : "OK", groupId);
      } else {
        await updateBadgeCounter(groupId, true);
      }
      if (updatedCount > 0) {
        lastCascadeEndMs = Date.now();
        persistRateGuardState().catch(() => {});
      }
      if (updatedCount > 0 && !cancelRequested) {
        const firstExp = expectedTargets.values().next().value;
        const cIn = String(firstExp?.newIn || masterResult?.newIn || "").trim();
        const cOut = String(firstExp?.newOut || masterResult?.newOut || "").trim();
        if (isValidIsoDateStr(cIn)) {
          const rawDiff = isValidIsoDateStr(cOut)
            ? Math.round((Date.parse(`${cOut}T00:00:00Z`) - Date.parse(`${cIn}T00:00:00Z`)) / 86400000)
            : 0;
          const cNights = (rawDiff >= 1 && rawDiff <= 7) ? rawDiff : (isSingleNightMode ? 1 : 2);
          const cDates = cNights >= 2 ? [cIn, addDays(cIn, 1)] : [cIn];
          (browser.tabGroups?.get ? browser.tabGroups.get(groupId).catch(() => null) : Promise.resolve(null)).then(gm => {
            const rawTitle = String(gm?.title || "").trim();
            const safeTitle = (rawTitle && !isPhantomGroupTitle(rawTitle)) ? rawTitle : "";
            if (safeTitle) {
              persistCalendarScanDates(safeTitle, cDates, cNights).catch(() => {});
            }
            const cascadeSlowEvents = (timedOutTabIds.size > 0 || verifyMeta.deferredLoadingCount >= 2) ? 1 : 0;
            recordWorkActivity({ type: "search", zone: safeTitle, nights: cNights, dates: cDates, durationMs: cascadeLoadDurationMs, tabsCount: updatedCount, slowEvents: cascadeSlowEvents }).catch(() => {});
          }).catch(() => {});
        }
      }
      recordPerfLog(
        "PERF",
        triggerSource === "HOTKEY" ? "HOTKEY" : "CASCADE",
        `Cascada finalizada vía ${triggerSource} (${updatedCount}/${total} actualizadas, ${guardFixedCount} autocorregidas por guardia, modo ${mode}).`,
        durationMs
      );
      if (updatedCount > 0 && !cancelRequested) {
        resolveGroupHolidayContext(groupId).then(async holCtx => {
          const isHol = Boolean(holCtx && holCtx.isHoliday && holCtx.primaryLabel);
          const writtenDate = isHol ? formatFullWrittenDate(holCtx.checkin, getResolvedUiLang()) : "";
          const holEmoji = (isHol && holCtx.emoji) ? holCtx.emoji : "🎉";
          const holTheme = (isHol && holCtx.themeKey) ? holCtx.themeKey : "default";
          const holBannerPayload = isHol
            ? { emoji: holEmoji, themeKey: holTheme, label: holCtx.primaryLabel, countryCode: holCtx.countryCode, checkin: holCtx.checkin, writtenDate }
            : null;
          browser.tabs.query({ groupId }).then(gTabs => {
            const openB = gTabs.filter(tb => tb && tb.url && isValidBookingUrl(tb.url) && !tb.discarded);
            return Promise.all(openB.map(tb => browser.tabs.sendMessage(tb.id, { action: "showHolidayBanner", holidayInfo: holBannerPayload }).catch(() => {})));
          }).catch(() => {});

          if (isHol && !(pendingAutoCopy.active && pendingAutoCopy.groupId === groupId)) {
            const payload = {
              action: "showBookingHudToast",
              kind: "holiday",
              holidayTheme: holTheme,
              holidayEmoji: holEmoji,
              title: t("hudHolidayDirectTitle", `${holCtx.primaryLabel} (${holCtx.countryCode})`, { emoji: "", name: holCtx.primaryLabel, cc: holCtx.countryCode }).trim(),
              detail: `${writtenDate} · ${t("hudHolidayDirectSub", "Día feriado activo")}`,
              holidayText: t("hudHolidayHint", "Tarifa superior esperada — verifica antes de bajar precios."),
              durationMs: 6000
            };
            await saveLastHudNotice(payload);
            await sendHudToastToGroupActiveTab(groupId, payload);
          }
        }).catch(() => {});
      }
    } catch (err) {
      recordPerfLog("ERR", triggerSource === "HOTKEY" ? "HOTKEY" : "CASCADE", `Error inesperado en cascada (${mode}): ${err.message}`);
      await safeStorageSet({
        syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` }
      });
      syncFinalized = true;
      if (triggerSource === "HOTKEY") await setStatusBadge("ERR");
    } finally {
      const stillOwned = isOperationGenActive(cascadeGenId);
      const wasCancelledNow = Boolean(cancelRequested);
      if (stillOwned) {
        if (pending2NGrace && pending2NGrace.genId === cascadeGenId) pending2NGrace = null;
        cancelRequested = false;
        releaseOperationLock(opName, cascadeGenId);
      }
      if (stillOwned || (cascadeCompletedNormally && !isOperationLocked())) {
        setWorkingCursorOnGroupTabs(groupId, false).catch(() => {});
        if (pendingAutoCopy.active && pendingAutoCopy.groupId === Number(groupId)) {
          setTimeout(() => { if (!isOperationLocked()) triggerPendingAutoCopyIfNeeded(groupId).catch(() => {}); }, 300);
        } else if (cascadeCompletedNormally && updatedCount > 0 && !wasCancelledNow) {
          dispatchPostLoadReadyOrAutoCopy(groupId, { mode, triggerSource }).catch(() => {});
        }
      }
      if (!syncFinalized && stillOwned) {
        await safeStorageSet({
          syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
        });
      }
    }
  })();

  return { started: true };
}

async function resolveTargetGroupForHotkey() {
  try {
    const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
    if (activeTab && activeTab.groupId !== undefined && activeTab.groupId !== -1) {
      return activeTab.groupId;
    }
    const stored = await browser.storage.local.get("selectedGroupId");
    if (stored.selectedGroupId !== undefined && stored.selectedGroupId !== null && stored.selectedGroupId !== -1) {
      const openGroups = await browser.tabGroups.query({});
      if (openGroups.some(g => g.id === stored.selectedGroupId)) {
        return stored.selectedGroupId;
      }
    }
  } catch {}
  return -1;
}

if (browser.commands && browser.commands.onCommand) {
  browser.commands.onCommand.addListener(async (command) => {
    if (!(await isExtensionEnabledNow())) return;
    await ensureI18nReady();
    if (command === "cmd_show_last_notice") {
      const targetGroupId = await resolveTargetGroupForHotkey();
      if (targetGroupId === -1) return;
      const lastNotice = await readSessionObj(SESSION_KEYS.LAST_HUD_NOTICE);
      if (lastNotice && lastNotice.title) {
        await sendHudToastToGroupActiveTab(targetGroupId, {
          ...lastNotice,
          action: "showBookingHudToast",
          durationMs: Math.max(5000, Number(lastNotice.durationMs) || 5000),
          skipHistory: true
        });
      } else {
        await sendHudToastToGroupActiveTab(targetGroupId, {
          action: "showBookingHudToast",
          kind: "info",
          title: t("hudNoLastNoticeTitle", "ℹ️ Sin avisos recientes"),
          detail: t("hudNoLastNoticeDetail", "Aún no se ha mostrado ninguna notificación en esta sesión."),
          durationMs: 3000,
          skipHistory: true
        });
      }
      return;
    }

    if (command === "cmd_copy_prices") {
      const nowHotkey = Date.now();
      if (copyHotkeyInFlight || (nowHotkey - lastCopyHotkeyAtMs) < 450) {
        return;
      }
      lastCopyHotkeyAtMs = nowHotkey;
      const targetGroupId = await resolveTargetGroupForHotkey();
      if (targetGroupId === -1) {
        await setStatusBadge("ERR");
        recordPerfLog("WARN", "HOTKEY", "Atajo «cmd_copy_prices» ignorado: no hay ningún grupo de Booking activo.");
        return;
      }
      copyHotkeyInFlight = true;
      try {
        await executeHotkeyCopyForGroup(targetGroupId, false, null);
      } finally {
        copyHotkeyInFlight = false;
      }
      return;
    }

    const modeMap = {
      cmd_next_day: "nextDay",
      cmd_prev_day: "prevDay",
      cmd_next_block: "nextBlock",
      cmd_prev_block: "prevBlock"
    };
    const mode = modeMap[command];
    if (!mode) return;

    const targetGroupId = await resolveTargetGroupForHotkey();
    if (targetGroupId === -1) {
      await setStatusBadge("ERR");
      recordPerfLog("WARN", "HOTKEY", `Atajo "${command}" ignorado: no hay ningún grupo de Booking activo o seleccionado.`);
      return;
    }

    // R4: Si el usuario pulsa bloque 2N durante la ventana de gracia 2N→1N, cancelar la carga 1N y saltar directo a 2N
    if ((mode === "nextBlock" || mode === "prevBlock") && pending2NGrace && pending2NGrace.groupId === targetGroupId) {
      const gId = pending2NGrace.genId;
      pending2NGrace.switchedTo2N = true;
      cancelRequested = true;
      releaseOperationLock(null, gId);
      pending2NGrace = null;
    }
    const res = runCascadeProcess(targetGroupId, mode, null, "HOTKEY");
    if (res && res.busy) {
      recordPerfLog("WARN", "HOTKEY", `Atajo "${command}" omitido: ${res.msg}`);
    }
  });
}


// ============================================================================
// CACHÉ VOLÁTIL EN RAM (browser.storage.session — INMUNE A SUSPENSIÓN EVENT PAGES MV3)
// 100% EN MEMORIA RAM (NUNCA ESCRIBE EN DISCO):
//   1. brpSessionPaxCache: coherencia de tarifas entre escalones Pax 2 -> Pax 3 -> Pax 4...
//   2. brpSessionAvailCache: disponibilidad Sold Out / Top 25 y detección MinLOS (1N vs 2N)
//   3. brpSessionTabTelemetry: resumen rápido por tabId (divisa, MinLOS, Sold Out) para el Popup
// ============================================================================
const LIVE_SESSION_TTL_MS = 120 * 60 * 1000;
const LIVE_SESSION_MAX_KEYS = 220;
const SESSION_KEYS = {
  AVAIL: "brpSessionAvailCache",
  TABS: "brpSessionTabTelemetry",
  REF1N: "brpSessionRef1NCache",
  DATE_PRICES: "brpSessionDatePriceHistory",
  LAST_HUD_NOTICE: "brpSessionLastHudNotice",
  NIGHT1_COPY: "brpSessionNight1Copy",
  RATE_GUARD: "brpSessionRateGuard",
  POST_LOAD_GUARDS: "brpSessionPostLoadGuards",
  AUTO_COPY: "brpSessionAutoCopy",
  TAB_LOAD_SINCE: "brpSessionTabLoadSince",
  GROUP_FILTERS: "brpSessionGroupMasterFilters",
  FILTER_AND_OWN_MEMORY: "brpSessionFilterAndOwnMemory",
  REST_REMINDER: "brpSessionRestReminder"
};
const fallbackMemorySession = Object.create(null);

let night1CopyHydrated = false;
let rateGuardHydrated = false;
let postLoadGuardsHydrated = false;
let postLoadGuardsHydratePromise = null;
let autoCopyHydrated = false;
let tabLoadSinceHydrated = false;
let tabLoadSincePersistTimer = null;
let filterAndOwnMemoryHydrated = false;
let filterAndOwnMemoryHydratePromise = null;
let restReminderHydrated = false;
let restReminderState = {
  workStreakSec: 0,
  lastWorkAtMs: 0,
  phase: 0,
  snoozedUntilMs: 0,
  pendingGameLaunch: false,
  breakUntilMs: 0,
  lastTipIdx: -1
};

async function hydrateRestReminderStateOnce() {
  if (restReminderHydrated) return;
  restReminderHydrated = true;
  try {
    const saved = await readSessionObj(SESSION_KEYS.REST_REMINDER);
    if (saved && typeof saved === "object") {
      restReminderState = {
        workStreakSec: Math.max(0, Number(saved.workStreakSec) || 0),
        lastWorkAtMs: Math.max(0, Number(saved.lastWorkAtMs) || 0),
        phase: Number(saved.phase) === 1 || Number(saved.phase) === 2 ? Number(saved.phase) : 0,
        snoozedUntilMs: Math.max(0, Number(saved.snoozedUntilMs) || 0),
        pendingGameLaunch: Boolean(saved.pendingGameLaunch),
        breakUntilMs: Math.max(0, Number(saved.breakUntilMs) || 0),
        lastTipIdx: Number.isInteger(Number(saved.lastTipIdx)) ? Number(saved.lastTipIdx) : -1
      };
    }
  } catch {}
}

async function persistRestReminderState() {
  restReminderHydrated = true;
  try {
    await writeSessionObj(SESSION_KEYS.REST_REMINDER, restReminderState);
  } catch {}
}

async function evaluateAndTriggerRestReminderIfDue(nowMs = Date.now()) {
  if (!(await isExtensionEnabledNow())) return;
  await hydrateRestReminderStateOnce();
  const st = await browser.storage.local.get("propertiesCatalog").catch(() => ({}));
  const catCfg = normalizePropertiesCatalog(st?.propertiesCatalog);
  if (catCfg.restReminderEnabled === false) return;

  const limitSec = Math.max(30, normalizeRestReminderMinutes(catCfg.restReminderMinutes, DEFAULT_REST_REMINDER_MINUTES)) * 60;
  restReminderState = advanceRestReminderStreakState(restReminderState, nowMs, REST_REMINDER_NATURAL_BREAK_MS);

  if (restReminderState.workStreakSec >= limitSec && nowMs >= restReminderState.snoozedUntilMs && restReminderState.phase === 0) {
    const uiLang = (await ensureI18nReady())?.lang || getResolvedUiLang();
    const pick = pickWellnessMessage(uiLang, restReminderState.lastTipIdx, "any");
    restReminderState.lastTipIdx = pick.idx;
    restReminderState.phase = 1;
    restReminderState.snoozedUntilMs = nowMs + 15 * 60 * 1000;
    await persistRestReminderState();

    const minsWorked = Math.round(restReminderState.workStreakSec / 60);
    const title = t("hudRestReminderTitle", `⏱️ Hora de descansar (${minsWorked} min continuos)`, { mins: minsWorked });
    const detail = t("hudRestReminderDetail", "Primero juega 30s para relajarte; luego te recomendaremos una pausa de 15 min.");
    const payload = {
      action: "showBookingHudToast",
      kind: "info",
      title,
      detail,
      infoText: pick.text,
      playSound: Boolean(catCfg.notifySoundEnabled),
      durationMs: 12000,
      restReminderAction: {
        phase: 1
      }
    };
    await saveLastHudNotice(payload);
    try {
      const [activeTab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (activeTab && activeTab.id !== undefined && isValidBookingUrl(activeTab.url)) {
        await browser.tabs.sendMessage(activeTab.id, payload).catch(() => {});
      }
    } catch {}
    maybeShowDesktopNotification({
      title,
      message: [detail, pick.text].filter(Boolean).join("\n"),
      idPrefix: "brp_rest"
    }).catch(() => {});
    recordPerfLog("INFO", "WELLNESS", `Recordatorio de descanso Fase 1 activado (${minsWorked} min continuos).`);
    return;
  }
  await persistRestReminderState();
}

async function hydrateFilterAndOwnMemoryOnce() {
  if (filterAndOwnMemoryHydrated) return;
  if (!filterAndOwnMemoryHydratePromise) {
    filterAndOwnMemoryHydratePromise = (async () => {
      try {
        const saved = await readSessionObj(SESSION_KEYS.FILTER_AND_OWN_MEMORY);
        const now = Date.now();
        for (const gid of (Array.isArray(saved?.mutedGroups) ? saved.mutedGroups : [])) {
          const n = Number(gid);
          if (Number.isInteger(n) && n >= 0 && !mutedFilterPromptGroups.has(n)) {
            addBoundedSetEntry(mutedFilterPromptGroups, n);
          }
        }
        for (const sk of (Array.isArray(saved?.notifiedOwn) ? saved.notifiedOwn : [])) {
          const s = String(sk || "").trim();
          if (s && !notifiedSuggestedOwnKeys.has(s)) {
            addBoundedSetEntry(notifiedSuggestedOwnKeys, s);
          }
        }
        for (const dk of (Array.isArray(saved?.dismissedOwn) ? saved.dismissedOwn : [])) {
          const s = String(dk || "").trim();
          if (s && !dismissedSuggestedOwnKeys.has(s)) {
            addBoundedSetEntry(dismissedSuggestedOwnKeys, s);
          }
        }
        for (const pair of (Array.isArray(saved?.tabSnaps) ? saved.tabSnaps : [])) {
          if (!Array.isArray(pair) || pair.length < 2) continue;
          const tid = Number(pair[0]);
          const snap = pair[1];
          if (
            Number.isInteger(tid) && tid >= 0 &&
            snap && typeof snap === "object" &&
            Number.isFinite(Number(snap.ts)) &&
            (now - Number(snap.ts)) <= LIVE_SESSION_TTL_MS &&
            !tabLastFilterSnap.has(tid)
          ) {
            setBoundedMapEntry(tabLastFilterSnap, tid, snap);
          }
        }
      } catch {}
      filterAndOwnMemoryHydrated = true;
    })().finally(() => { filterAndOwnMemoryHydratePromise = null; });
  }
  return filterAndOwnMemoryHydratePromise;
}

async function persistFilterAndOwnMemory() {
  filterAndOwnMemoryHydrated = true;
  try {
    await runSessionWriteMutex(async () => {
      const now = Date.now();
      const validSnaps = [];
      for (const [tid, snap] of tabLastFilterSnap.entries()) {
        if (snap && Number.isFinite(Number(snap.ts)) && (now - Number(snap.ts)) <= LIVE_SESSION_TTL_MS) {
          validSnaps.push([tid, snap]);
        }
      }
      await writeSessionObj(SESSION_KEYS.FILTER_AND_OWN_MEMORY, {
        mutedGroups: Array.from(mutedFilterPromptGroups).slice(-MAX_FILTER_OWN_MEM_ENTRIES),
        notifiedOwn: Array.from(notifiedSuggestedOwnKeys).slice(-MAX_FILTER_OWN_MEM_ENTRIES),
        dismissedOwn: Array.from(dismissedSuggestedOwnKeys).slice(-MAX_FILTER_OWN_MEM_ENTRIES),
        tabSnaps: validSnaps.slice(-MAX_FILTER_OWN_MEM_ENTRIES),
        updatedAt: now
      });
    });
  } catch {}
}

async function hydratePendingAutoCopyStateOnce() {
  if (autoCopyHydrated) return;
  autoCopyHydrated = true;
  try {
    const saved = await readSessionObj(SESSION_KEYS.AUTO_COPY);
    const reqAt = Number(saved?.requestedAt || 0);
    if (saved && saved.active && Number.isInteger(Number(saved.groupId)) && Date.now() - reqAt <= 60000) {
      pendingAutoCopy = { active: true, groupId: Number(saved.groupId), requestedAt: reqAt };
    }
  } catch {}
}

async function persistPendingAutoCopyState() {
  autoCopyHydrated = true;
  try {
    await runSessionWriteMutex(async () => {
      await writeSessionObj(SESSION_KEYS.AUTO_COPY, { ...pendingAutoCopy });
    });
  } catch {}
}

async function hydrateTabLoadingSinceOnce() {
  if (tabLoadSinceHydrated) return;
  tabLoadSinceHydrated = true;
  try {
    const saved = await readSessionObj(SESSION_KEYS.TAB_LOAD_SINCE);
    const cutoff = Date.now() - 120000;
    for (const [k, ts] of Object.entries(saved || {})) {
      const tid = Number(k);
      const tVal = Number(ts);
      if (Number.isInteger(tid) && Number.isFinite(tVal) && tVal >= cutoff && !tabLoadingSinceMs.has(tid)) {
        tabLoadingSinceMs.set(tid, tVal);
      }
    }
  } catch {}
}

function persistTabLoadingSinceState() {
  tabLoadSinceHydrated = true;
  if (tabLoadSincePersistTimer) clearTimeout(tabLoadSincePersistTimer);
  tabLoadSincePersistTimer = setTimeout(() => {
    tabLoadSincePersistTimer = null;
    runSessionWriteMutex(async () => {
      const out = Object.create(null);
      const cutoff = Date.now() - 120000;
      for (const [tid, ts] of tabLoadingSinceMs.entries()) {
        if (Number.isFinite(ts) && ts >= cutoff) out[String(tid)] = ts;
      }
      await writeSessionObj(SESSION_KEYS.TAB_LOAD_SINCE, out);
    }).catch(() => {});
  }, 250);
}

async function hydrateNight1CopyStateOnce() {
  if (night1CopyHydrated) return;
  night1CopyHydrated = true;
  try {
    const saved = await readSessionObj(SESSION_KEYS.NIGHT1_COPY);
    if (saved && Number.isFinite(Number(saved.atMs)) && Number(saved.atMs) > 0) {
      lastNight1CopyState = {
        groupId: Number(saved.groupId ?? -1),
        checkin: String(saved.checkin || ""),
        atMs: Number(saved.atMs)
      };
    }
  } catch {}
}

async function persistNight1CopyState() {
  night1CopyHydrated = true;
  try {
    await runSessionWriteMutex(async () => {
      await writeSessionObj(SESSION_KEYS.NIGHT1_COPY, { ...lastNight1CopyState });
    });
  } catch {}
}

async function hydrateRateGuardStateOnce() {
  if (rateGuardHydrated) return;
  rateGuardHydrated = true;
  try {
    const saved = await readSessionObj(SESSION_KEYS.RATE_GUARD);
    if (saved) {
      const now = Date.now();
      const cutoff = now - 60000;
      const arr = Array.isArray(saved.timestamps) ? saved.timestamps.filter(ts => Number.isFinite(ts) && ts >= cutoff) : [];
      recentCascadeReqTimestamps.splice(0, recentCascadeReqTimestamps.length, ...arr);
      if (Number.isFinite(saved.lastCascadeEndMs) && saved.lastCascadeEndMs > lastCascadeEndMs) {
        lastCascadeEndMs = saved.lastCascadeEndMs;
      }
      if (Number.isFinite(saved.lastBookingPageErrorMs) && saved.lastBookingPageErrorMs > lastBookingPageErrorMs) {
        lastBookingPageErrorMs = saved.lastBookingPageErrorMs;
      }
    }
  } catch {}
}

async function persistRateGuardState() {
  rateGuardHydrated = true;
  try {
    await runSessionWriteMutex(async () => {
      await writeSessionObj(SESSION_KEYS.RATE_GUARD, {
        timestamps: recentCascadeReqTimestamps.slice(-40),
        lastCascadeEndMs,
        lastBookingPageErrorMs
      });
    });
  } catch {}
}

async function hydratePostLoadGuardsOnce() {
  if (postLoadGuardsHydrated) return;
  if (!postLoadGuardsHydratePromise) {
    postLoadGuardsHydratePromise = (async () => {
      try {
        const saved = await readSessionObj(SESSION_KEYS.POST_LOAD_GUARDS);
        const now = Date.now();
        for (const [k, v] of Object.entries(saved || {})) {
          const tid = Number(k);
          if (Number.isInteger(tid) && v && Number.isFinite(v.expiresAt) && v.expiresAt > now && !pendingPostLoadGuards.has(tid)) {
            pendingPostLoadGuards.set(tid, v);
          }
        }
      } catch {}
      postLoadGuardsHydrated = true;
    })().finally(() => { postLoadGuardsHydratePromise = null; });
  }
  return postLoadGuardsHydratePromise;
}

async function persistPostLoadGuards() {
  postLoadGuardsHydrated = true;
  try {
    await runSessionWriteMutex(async () => {
      const out = Object.create(null);
      const now = Date.now();
      for (const [tid, g] of pendingPostLoadGuards.entries()) {
        if (g && g.expiresAt > now) out[String(tid)] = g;
      }
      await writeSessionObj(SESSION_KEYS.POST_LOAD_GUARDS, out);
    });
  } catch {}
}

async function readSessionObj(storageKey) {
  try {
    if (browser.storage && browser.storage.session && typeof browser.storage.session.get === "function") {
      const res = await browser.storage.session.get(storageKey);
      const raw = res ? res[storageKey] : null;
      return raw && typeof raw === "object" ? Object.assign(Object.create(null), raw) : Object.create(null);
    }
  } catch {}
  const mem = fallbackMemorySession[storageKey];
  return mem && typeof mem === "object" ? Object.assign(Object.create(null), mem) : Object.create(null);
}

async function writeSessionObj(storageKey, obj) {
  fallbackMemorySession[storageKey] = obj;
  try {
    if (browser.storage && browser.storage.session && typeof browser.storage.session.set === "function") {
      await browser.storage.session.set({ [storageKey]: obj });
    }
  } catch {}
}

function pruneFlatSessionMap(rootObj, nowMs, maxKeys = LIVE_SESSION_MAX_KEYS) {
  const keys = Object.keys(rootObj);
  for (const k of keys) {
    const rec = rootObj[k];
    if (!rec || !rec.updatedAt || nowMs - rec.updatedAt > LIVE_SESSION_TTL_MS) {
      delete rootObj[k];
    }
  }
  const remaining = Object.keys(rootObj);
  if (remaining.length > maxKeys) {
    remaining.slice(0, remaining.length - maxKeys).forEach(k => delete rootObj[k]);
  }
}

const pendingHotelVerifyTabs = new Map();

function prunePendingHotelVerifyTabs(nowMs = Date.now()) {
  for (const [tid, meta] of pendingHotelVerifyTabs.entries()) {
    if (!meta || (nowMs - (meta.createdAt || 0)) > 10 * 60 * 1000) {
      pendingHotelVerifyTabs.delete(tid);
    }
  }
  while (pendingHotelVerifyTabs.size > 20) {
    const oldest = pendingHotelVerifyTabs.keys().next().value;
    if (oldest === undefined) break;
    pendingHotelVerifyTabs.delete(oldest);
  }
}

async function handleReportHotelPageAvailability(req, senderTabId = null, senderTab = null) {
  const urlRaw = String(senderTab?.url || "");
  if (!urlRaw || !isValidBookingUrl(urlRaw)) return { ok: false, error: "Invalid sender tab." };
  let u;
  try {
    u = new URL(urlRaw);
  } catch {
    return { ok: false, error: "Invalid URL." };
  }
  const m = u.pathname.match(/^\/hotel\/([a-z]{2})\/([^/.]+)/i);
  if (!m) return { ok: false, error: "Not a hotel listing." };
  const urlCc = m[1].toLowerCase();
  const urlSlug = String(m[2] || "").trim().toLowerCase();
  const nowMs = Date.now();
  prunePendingHotelVerifyTabs(nowMs);
  const pendingMeta = Number.isInteger(senderTabId) ? (pendingHotelVerifyTabs.get(senderTabId) || null) : null;
  const urlCheckin = String(u.searchParams.get("checkin") || "").trim();
  const urlCheckout = String(u.searchParams.get("checkout") || "").trim();
  const effectiveCheckin = isValidIsoDateStr(urlCheckin)
    ? urlCheckin
    : (isValidIsoDateStr(pendingMeta?.checkin) ? pendingMeta.checkin : "");
  const effectiveCheckout = isValidIsoDateStr(urlCheckout)
    ? urlCheckout
    : (isValidIsoDateStr(pendingMeta?.checkout) ? pendingMeta.checkout : "");
  const urlAdultsNum = Number(u.searchParams.get("group_adults") || pendingMeta?.adults || 2);
  const urlAdults = (Number.isInteger(urlAdultsNum) && urlAdultsNum >= 1 && urlAdultsNum <= 30) ? urlAdultsNum : 2;
  if (!urlSlug || !isValidIsoDateStr(effectiveCheckin) || !isValidIsoDateStr(effectiveCheckout) || effectiveCheckout <= effectiveCheckin) {
    return { ok: false, error: "Missing valid dates." };
  }
  const status = String(req?.status || "").trim();
  if (!["available", "minlos", "unavailable"].includes(status)) {
    return { ok: false, error: "Invalid status." };
  }
  const rawMin = Number(req?.minNights);
  const minNights = status === "minlos" && Number.isInteger(rawMin) && rawMin >= 2 && rawMin <= 30 ? rawMin : (status === "minlos" ? 2 : null);
  await runSessionWriteMutex(async () => {
    const availCache = await readSessionObj(SESSION_KEYS.AVAIL);
    pruneFlatSessionMap(availCache, nowMs);
    const entry = {
      status,
      minNights,
      adults: urlAdults,
      countryCode: urlCc,
      updatedAt: nowMs
    };
    availCache[`hotelCheck|${urlSlug}|${effectiveCheckin}|${effectiveCheckout}`] = entry;
    if (pendingMeta?.slug && pendingMeta.slug !== urlSlug) {
      availCache[`hotelCheck|${pendingMeta.slug}|${effectiveCheckin}|${effectiveCheckout}`] = entry;
    }
    await writeSessionObj(SESSION_KEYS.AVAIL, availCache);
  });
  const fromVerifyBtn = Boolean(pendingMeta);
  const datesLabel = `${effectiveCheckin} → ${effectiveCheckout}`;
  if (fromVerifyBtn) {
    pendingHotelVerifyTabs.delete(senderTabId);
    const propLabel = pendingMeta?.propName || urlSlug;
    let kind = "ok";
    let notifTitle = t("notifOwnAvailAvailTitle", `🟢 Disponible — ${propLabel}`, { name: propLabel });
    if (status === "unavailable") {
      kind = "warn";
      notifTitle = t("notifOwnAvailUnavailTitle", `🔴 No disponible — ${propLabel}`, { name: propLabel });
    } else if (status === "minlos") {
      kind = "warn";
      notifTitle = t("notifOwnAvailMinLosTitle", `🟡 Estancia mínima (${minNights || 2}N) — ${propLabel}`, { nights: minNights || 2, name: propLabel });
    }
    const notifDetail = t("notifOwnAvailConfirmedDetail", `Confirmado en ficha de Booking.com (${datesLabel})`, { dates: datesLabel });
    const targetGroupId = Number.isInteger(pendingMeta?.groupId) ? pendingMeta.groupId : null;
    recordNotificationToHistory(
      { kind, title: notifTitle, detail: notifDetail },
      targetGroupId,
      pendingMeta?.zoneName || ""
    ).catch(() => {});
    maybeShowDesktopNotification({
      title: notifTitle,
      message: notifDetail,
      idPrefix: "brp_avail"
    }).catch(() => {});
    recordPerfLog("INFO", "AVAIL_VERIFY", `Ficha "${propLabel}" verificada (${datesLabel}): ${status}${minNights ? ` (${minNights}N)` : ""}.`);
  }
  return { ok: true, fromVerifyBtn, status, minNights, datesLabel };
}

async function handleVerifyOwnPropertyDirect(req) {
  const url = buildHotelDirectCheckUrl(req?.slug, req?.countryCode, req?.checkin, req?.checkout, req?.adults);
  if (!url) return { ok: false, error: "Invalid listing URL or dates." };
  const tab = await browser.tabs.create({ url, active: true });
  const nowMs = Date.now();
  prunePendingHotelVerifyTabs(nowMs);
  if (tab && Number.isInteger(tab.id)) {
    pendingHotelVerifyTabs.set(tab.id, {
      slug: String(req?.slug || "").trim().toLowerCase(),
      propName: sanitizeTruncatedText(req?.propName || req?.slug || "", 90),
      checkin: String(req?.checkin || "").trim(),
      checkout: String(req?.checkout || "").trim(),
      adults: Number(req?.adults) || 2,
      groupId: (req?.groupId !== null && req?.groupId !== undefined && Number.isInteger(Number(req.groupId))) ? Number(req.groupId) : null,
      zoneName: sanitizeTruncatedText(req?.zoneName || "", 80),
      createdAt: nowMs
    });
  }
  recordPerfLog("INFO", "AVAIL_VERIFY", `Verificación directa abierta para "${sanitizeTruncatedText(req?.propName || req?.slug || "", 90)}" (${req?.checkin}→${req?.checkout}, ${req?.adults || 2}p).`);
  return { ok: true, tabId: tab?.id ?? null, url };
}

function computeGroupOwnAvailabilitySummary(groupTitle, activeTabs, tabsCache, availCache, catCfg, detectedCountryCode) {
  const itemsAll = Array.isArray(catCfg?.items) ? catCfg.items : [];
  const zKey = normalizeZoneRuleKey(groupTitle || "");
  const zAscii = normalizeTextAscii(groupTitle || "");
  const zoneOwnItems = itemsAll.filter(it => {
    if (!it || !it.id) return false;
    const itZKey = normalizeZoneRuleKey(it.zone || "");
    if (zKey && zKey !== "general" && itZKey) return itZKey === zKey;
    return zAscii && normalizeTextAscii(it.zone || "") === zAscii;
  });
  if (zoneOwnItems.length === 0) {
    return {
      items: [],
      totalOwn: 0,
      availableCount: 0,
      minLosCount: 0,
      unavailableCount: 0,
      confirmedUnavailableCount: 0,
      unconfirmedCount: 0,
      unknownCount: 0,
      allUnavailable: false,
      allConfirmedUnavailable: false,
      checkin: "",
      checkout: "",
      countryCode: String(detectedCountryCode || "").toLowerCase()
    };
  }
  let leadIn = "";
  let leadOut = "";
  for (const tab of (Array.isArray(activeTabs) ? activeTabs : [])) {
    try {
      const u = new URL(tab.url);
      const ci = String(u.searchParams.get("checkin") || "").trim();
      const co = String(u.searchParams.get("checkout") || "").trim();
      if (isValidIsoDateStr(ci) && isValidIsoDateStr(co) && co > ci) {
        leadIn = ci;
        leadOut = co;
        break;
      }
    } catch {}
  }
  const tabRecords = [];
  for (const tab of (Array.isArray(activeTabs) ? activeTabs : [])) {
    const rec = tabsCache && tabsCache[String(tab.id)];
    if (!rec || rec.pageError) continue;
    if (leadIn && rec.checkin && rec.checkin !== leadIn) continue;
    if (leadOut && rec.checkout && rec.checkout !== leadOut) continue;
    tabRecords.push({
      adults: rec.adults,
      nights: rec.nights,
      allResultsLoaded: Boolean(rec.allResultsLoaded),
      hasActiveFilters: Boolean(rec.hasActiveFilters),
      availablePropIds: Array.isArray(rec.availablePropIds) ? rec.availablePropIds : [],
      soldOutPropIds: Array.isArray(rec.soldOutPropIds) ? rec.soldOutPropIds : [],
      notInTopPropIds: Array.isArray(rec.notInTopPropIds) ? rec.notInTopPropIds : [],
      minLosPropIds: Array.isArray(rec.minLosPropIds) ? rec.minLosPropIds : [],
      domBreakage: Boolean(rec.domBreakage)
    });
  }
  const directChecksBySlug = Object.create(null);
  if (leadIn && leadOut && availCache && typeof availCache === "object") {
    for (const it of zoneOwnItems) {
      const slug = String(it.slug || "").trim().toLowerCase();
      if (!slug) continue;
      const ck = `hotelCheck|${slug}|${leadIn}|${leadOut}`;
      if (Object.hasOwn(availCache, ck) && availCache[ck]) {
        directChecksBySlug[slug] = availCache[ck];
      }
    }
  }
  return evaluateOwnPropertiesAvailability(zoneOwnItems, tabRecords, {
    directChecksBySlug,
    countryCode: detectedCountryCode || "",
    checkin: leadIn,
    checkout: leadOut,
    defaultAdults: 2
  });
}

async function handleSyncPageAvailabilitySnapshot(req, senderTabId = null, senderTab = null) {
  if (!(await isExtensionEnabledNow())) {
    return { ok: true, minLosPropIds: [] };
  }
  return runSessionWriteMutex(() => _handleSyncPageAvailabilitySnapshotLocked(req, senderTabId, senderTab));
}

async function _handleSyncPageAvailabilitySnapshotLocked(req, senderTabId = null, senderTab = null) {
  recordWorkActivity({ type: "ping" }).catch(() => {});
  const nowMs = Date.now();
  let resolvedSenderTab = senderTab;
  if (!resolvedSenderTab && Number.isInteger(senderTabId)) {
    try {
      resolvedSenderTab = await browser.tabs.get(senderTabId);
    } catch {
      resolvedSenderTab = null;
    }
  }
  let urlDestKey = "";
  let urlCheckin = "";
  let urlCheckout = "";
  let urlAdults = null;
  let urlNights = null;
  if (resolvedSenderTab?.url && isValidBookingUrl(resolvedSenderTab.url)) {
    try {
      const su = new URL(resolvedSenderTab.url);
      urlDestKey = buildDestKeyFromBookingUrl(resolvedSenderTab.url) || "";
      const uCi = String(su.searchParams.get("checkin") || "").trim();
      const uCo = String(su.searchParams.get("checkout") || "").trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(uCi)) urlCheckin = uCi;
      if (/^\d{4}-\d{2}-\d{2}$/.test(uCo)) urlCheckout = uCo;
      const uAd = Number(su.searchParams.get("group_adults"));
      if (Number.isInteger(uAd) && uAd >= 1 && uAd <= 30) urlAdults = uAd;
      if (urlCheckin && urlCheckout) urlNights = getNightCount(urlCheckin, urlCheckout);
    } catch {}
  }

  const reqDestKey = sanitizeTruncatedText(req?.destKey || "", 160);
  const destKey = urlDestKey || reqDestKey;
  const rawCi = String(req?.checkin || "").trim();
  const reqCheckin = /^\d{4}-\d{2}-\d{2}$/.test(rawCi) ? rawCi : "";
  const checkin = urlCheckin || reqCheckin;
  const rawCo = String(req?.checkout || "").trim();
  const reqCheckout = /^\d{4}-\d{2}-\d{2}$/.test(rawCo) ? rawCo : "";
  const checkout = urlCheckout || reqCheckout;
  const reqAdults = Number(req?.adults);
  const adults = Number.isInteger(urlAdults) ? urlAdults : reqAdults;
  const reqNights = Number(req?.nights);
  const nights = (Number.isInteger(urlNights) && urlNights >= 1 && urlNights <= 30) ? urlNights : reqNights;
  if (
    (urlDestKey && reqDestKey && reqDestKey !== urlDestKey) ||
    (urlCheckin && reqCheckin && reqCheckin !== urlCheckin) ||
    (urlAdults !== null && Number.isInteger(reqAdults) && reqAdults !== urlAdults)
  ) {
    return { ok: true, minLosPropIds: [] };
  }
  if (!destKey || !checkin || !Number.isInteger(adults) || adults < 1 || adults > 30 || !Number.isInteger(nights) || nights < 1 || nights > 30) {
    return { ok: true, minLosPropIds: [] };
  }

  const availCache = await readSessionObj(SESSION_KEYS.AVAIL);
  pruneFlatSessionMap(availCache, nowMs);

  const availablePropIds = Array.isArray(req?.availablePropIds) ? req.availablePropIds.slice(0, 100).map(s => String(s).slice(0, 80)) : [];
  const soldOutPropIds = Array.isArray(req?.soldOutPropIds) ? req.soldOutPropIds.slice(0, 100).map(s => String(s).slice(0, 80)) : [];
  const notInTopPropIds = Array.isArray(req?.notInTopPropIds) ? req.notInTopPropIds.slice(0, 100).map(s => String(s).slice(0, 80)) : [];
  const propNamesById = Object.create(null);
  if (req?.propNamesById && typeof req.propNamesById === "object") {
    for (const [k, v] of Object.entries(req.propNamesById).slice(0, 120)) {
      if (typeof v === "string" && k) propNamesById[String(k).slice(0, 80)] = sanitizeTruncatedText(v, 140);
    }
  }

  const snapKey = `${destKey}|${checkin}|a:${adults}|n:${nights}`;
  availCache[snapKey] = {
    availablePropIds,
    soldOutPropIds,
    notInTopPropIds,
    totalResultsCount: Number.isFinite(Number(req?.totalResultsCount)) ? Number(req.totalResultsCount) : null,
    loadedCardsCount: Number.isFinite(Number(req?.loadedCardsCount)) ? Number(req.loadedCardsCount) : 0,
    updatedAt: nowMs
  };
  await writeSessionObj(SESSION_KEYS.AVAIL, availCache);

  // Cruce automático MinLOS (1N vs 2N):
  // Si estamos en 1N, comprobar si algún propio ausente/agotado en 1N estuvo disponible en 2N para la misma fecha y ocupación.
  // Si estamos en 2N, comprobar si algún propio disponible aquí estuvo agotado en 1N.
  const minLosPropIds = [];
  if (nights === 1) {
    const snap2N = availCache[`${destKey}|${checkin}|a:${adults}|n:2`];
    if (snap2N && Array.isArray(snap2N.availablePropIds) && snap2N.availablePropIds.length > 0) {
      const avail2NSet = new Set(snap2N.availablePropIds);
      const absent1N = new Set([...soldOutPropIds, ...notInTopPropIds]);
      for (const id of absent1N) {
        if (avail2NSet.has(id)) {
          minLosPropIds.push(id);
        }
      }
    }
  } else if (nights === 2) {
    const snap1N = availCache[`${destKey}|${checkin}|a:${adults}|n:1`];
    if (snap1N) {
      const absent1N = new Set([...(snap1N.soldOutPropIds || []), ...(snap1N.notInTopPropIds || [])]);
      for (const id of availablePropIds) {
        if (absent1N.has(id)) {
          minLosPropIds.push(id);
        }
      }
    }
  }

  // Guardar telemetría volátil de la pestaña para que el Popup muestre alertas de divisa y disponibilidad
  if (Number.isInteger(senderTabId)) {
    const tabsCache = await readSessionObj(SESSION_KEYS.TABS);
    pruneFlatSessionMap(tabsCache, nowMs, 300);
    const rawSugPrices = Array.isArray(req?.suggestedPrices) ? req.suggestedPrices.slice(0, 80) : [];
    const cleanSugPrices = rawSugPrices
      .filter(sp => sp && Number.isFinite(Number(sp.targetPerNight)) && Number(sp.targetPerNight) > 0)
      .map(sp => ({
        propId: sanitizeTruncatedText(sp.propId || "", 80),
        propName: sanitizeTruncatedText(sp.propName || "", 140),
        targetTotal: Math.round(Number(sp.targetTotal) * 100) / 100,
        targetPerNight: Math.round(Number(sp.targetPerNight) * 100) / 100,
        ownPricePerNight: Number.isFinite(Number(sp.ownPricePerNight)) ? Math.round(Number(sp.ownPricePerNight)) : null,
        floorMinPerNight: Number.isFinite(Number(sp.floorMinPerNight)) ? Math.ceil(Number(sp.floorMinPerNight)) : null,
        isUnchanged: Boolean(sp.isUnchanged),
        isOptimal: Boolean(sp.isOptimal),
        noCompetitors: Boolean(sp.noCompetitors),
        rankClamped: Boolean(sp.rankClamped),
        prevRankPrice: Number.isFinite(Number(sp.prevRankPrice)) ? Math.round(Number(sp.prevRankPrice) * 100) / 100 : null,
        targetRank: Number.isInteger(Number(sp.targetRank)) ? Number(sp.targetRank) : 1,
        refCompKey: sanitizeTruncatedText(sp.refCompKey || "", 160),
        refCompName: sanitizeTruncatedText(sp.refCompName || "", 140),
        refCompPriceVal: Number.isFinite(Number(sp.refCompPriceVal)) ? Math.round(Number(sp.refCompPriceVal) * 100) / 100 : null,
        refCompPricePerNight: Number.isFinite(Number(sp.refCompPricePerNight)) ? Math.round(Number(sp.refCompPricePerNight)) : null,
        appliedMargin: Number.isFinite(Number(sp.appliedMargin)) ? Math.round(Number(sp.appliedMargin) * 100) / 100 : null,
        marginMode2N: sp.marginMode2N === "per_stay" ? "per_stay" : "per_night",
        usedOriginalPrice: Boolean(sp.usedOriginalPrice),
        isNearbyRef: Boolean(sp.isNearbyRef),
        nearbyDistanceKm: Number.isFinite(Number(sp.nearbyDistanceKm)) ? Math.round(Number(sp.nearbyDistanceKm) * 100) / 100 : null,
        nearbyRadiusKm: Number.isFinite(Number(sp.nearbyRadiusKm)) ? Number(sp.nearbyRadiusKm) : null,
        nearbyPoolSize: Number.isInteger(Number(sp.nearbyPoolSize)) ? Number(sp.nearbyPoolSize) : 0
      }));

    const rawUpgrades = Array.isArray(req?.maxPaxUpgrades) ? req.maxPaxUpgrades.slice(0, 60) : [];
    const cleanUpgrades = rawUpgrades
      .filter(u => u && u.propId && Number.isInteger(Number(u.observedAdults)) && Number(u.observedAdults) >= 2)
      .map(u => ({
        propId: sanitizeTruncatedText(u.propId, 80),
        propName: sanitizeTruncatedText(u.propName || "", 140),
        configuredMaxPax: Number.isInteger(Number(u.configuredMaxPax)) ? Number(u.configuredMaxPax) : null,
        observedAdults: Number(u.observedAdults)
      }));

    const rawFb = req?.fallbackSuggested && typeof req.fallbackSuggested === "object" ? req.fallbackSuggested : null;
    const cleanFb = rawFb && Number.isFinite(Number(rawFb.targetPerNight)) && Number(rawFb.targetPerNight) > 0
      ? {
          targetTotal: Math.round(Number(rawFb.targetTotal) * 100) / 100,
          targetPerNight: Math.round(Number(rawFb.targetPerNight) * 100) / 100,
          floorMinPerNight: Number.isFinite(Number(rawFb.floorMinPerNight)) ? Math.ceil(Number(rawFb.floorMinPerNight)) : null,
          noCompetitors: Boolean(rawFb.noCompetitors),
          rankClamped: Boolean(rawFb.rankClamped),
          prevRankPrice: Number.isFinite(Number(rawFb.prevRankPrice)) ? Math.round(Number(rawFb.prevRankPrice) * 100) / 100 : null,
          targetRank: Number.isInteger(Number(rawFb.targetRank)) ? Number(rawFb.targetRank) : 1,
          refCompKey: sanitizeTruncatedText(rawFb.refCompKey || "", 160),
          refCompName: sanitizeTruncatedText(rawFb.refCompName || "", 140),
          refCompPriceVal: Number.isFinite(Number(rawFb.refCompPriceVal)) ? Math.round(Number(rawFb.refCompPriceVal) * 100) / 100 : null,
          refCompPricePerNight: Number.isFinite(Number(rawFb.refCompPricePerNight)) ? Math.round(Number(rawFb.refCompPricePerNight)) : null,
          appliedMargin: Number.isFinite(Number(rawFb.appliedMargin)) ? Math.round(Number(rawFb.appliedMargin) * 100) / 100 : null,
          marginMode2N: rawFb.marginMode2N === "per_stay" ? "per_stay" : "per_night",
          usedOriginalPrice: Boolean(rawFb.usedOriginalPrice),
          isNearbyRef: Boolean(rawFb.isNearbyRef),
          nearbyDistanceKm: Number.isFinite(Number(rawFb.nearbyDistanceKm)) ? Math.round(Number(rawFb.nearbyDistanceKm) * 100) / 100 : null,
          nearbyRadiusKm: Number.isFinite(Number(rawFb.nearbyRadiusKm)) ? Number(rawFb.nearbyRadiusKm) : null,
          nearbyPoolSize: Number.isInteger(Number(rawFb.nearbyPoolSize)) ? Number(rawFb.nearbyPoolSize) : 0
        }
      : null;

    const rawPageErr = req?.pageError && typeof req.pageError === "object" ? req.pageError : null;
    const cleanPageError = rawPageErr && rawPageErr.kind
      ? {
          kind: String(rawPageErr.kind).slice(0, 24),
          code: String(rawPageErr.code || "ERR").slice(0, 12)
        }
      : null;

    if (cleanPageError) {
      lastBookingPageErrorMs = Date.now();
      persistRateGuardState().catch(() => {});
      recordPerfLog("WARN", "PAGE_ERROR", `Pestaña #${senderTabId} (${adults}p) reportó error de carga (${cleanPageError.code}).`);
    }

    const cleanCountryCode = /^[A-Z]{2}$/.test(String(req?.countryCode || "").trim().toUpperCase())
      ? String(req.countryCode).trim().toUpperCase()
      : "";
    if (cleanCountryCode && destKey) {
      browser.storage.local.get("zoneCountryCache").then(st => {
        const upd = upsertZoneCountryCacheLru(st.zoneCountryCache, destKey, cleanCountryCode, 120);
        if (upd.changed) safeStorageSet({ zoneCountryCache: upd.cache });
      }).catch(() => {});
    }
    let tabZoneKey = "";
    let tabZoneTitle = "";
    try {
      if (resolvedSenderTab && resolvedSenderTab.groupId !== undefined && resolvedSenderTab.groupId !== -1 && browser.tabGroups?.get) {
        const sGrp = await browser.tabGroups.get(resolvedSenderTab.groupId).catch(() => null);
        if (sGrp?.title) {
          tabZoneKey = normalizeZoneRuleKey(sGrp.title);
          if (!isPhantomGroupTitle(sGrp.title)) tabZoneTitle = String(sGrp.title).trim();
        }
      }
    } catch {}
    if (!tabZoneKey && destKey.startsWith("ss::")) {
      tabZoneKey = normalizeZoneRuleKey(destKey.slice(4));
      if (!tabZoneTitle) tabZoneTitle = sanitizeTruncatedText(destKey.slice(4), 80);
    }
    const cleanPageCurr = sanitizeTruncatedText(req?.pageCurrency || "", 12).toUpperCase();
    const cleanCfgCurr = sanitizeTruncatedText(req?.configuredCurrency || "", 12).toUpperCase();
    const rawOwnCands = Array.isArray(req?.suggestedOwnCandidates) ? req.suggestedOwnCandidates.slice(0, 40) : [];
    const cleanOwnCands = rawOwnCands
      .filter(c => c && (c.name || c.cleanKey))
      .map(c => ({
        name: sanitizeTruncatedText(c.name || "", 140),
        cleanKey: sanitizeTruncatedText(c.cleanKey || normalizeTextAscii(c.name || ""), 160),
        slug: sanitizeTruncatedText(c.slug || "", 140),
        rank: Number.isInteger(Number(c.rank)) ? Number(c.rank) : null,
        priceVal: Number.isFinite(Number(c.priceVal)) ? Math.round(Number(c.priceVal) * 100) / 100 : null,
        pricePerNight: Number.isFinite(Number(c.pricePerNight)) ? Math.round(Number(c.pricePerNight)) : null,
        matchedPattern: sanitizeTruncatedText(c.matchedPattern || "", 60),
        destId: sanitizeTruncatedText(c.destId || "", 40),
        adults
      }));
    const cleanTopComps = sanitizeTopCompetitorsList(req?.topCompetitors, 5);
    const cleanDiscardSummary = sanitizeDiscardSummary(req?.discardSummary);
    tabsCache[String(senderTabId)] = {
      destKey,
      zoneKey: tabZoneKey,
      countryCode: cleanCountryCode,
      adults,
      nights,
      checkin,
      checkout,
      currencyMismatch: Boolean(req?.currencyMismatch),
      pageCurrency: cleanPageCurr,
      configuredCurrency: cleanCfgCurr,
      pageError: cleanPageError,
      domStats: req?.domStats && typeof req.domStats === "object"
        ? {
            rawCards: Math.max(0, Number(req.domStats.rawCards || 0)),
            parsedCards: Math.max(0, Number(req.domStats.parsedCards || 0)),
            pricedCards: Math.max(0, Number(req.domStats.pricedCards || 0)),
            loadedInZone: Math.max(0, Number(req.domStats.loadedInZone || 0))
          }
        : null,
      suggestedPrices: cleanPageError ? [] : cleanSugPrices,
      fallbackSuggested: cleanPageError ? null : cleanFb,
      topCompetitors: cleanPageError ? [] : cleanTopComps,
      discardSummary: cleanPageError ? null : cleanDiscardSummary,
      suggestedOwnCandidates: cleanPageError ? [] : cleanOwnCands,
      holidayMarketInsight: String(req?.holidayMarketInsight || "").slice(0, 220),
      maxPaxUpgrades: cleanPageError ? [] : cleanUpgrades,
      minLosNames: minLosPropIds.map(id => (Object.hasOwn(propNamesById, id) ? propNamesById[id] : id)),
      soldOutNames: soldOutPropIds.filter(id => !minLosPropIds.includes(id)).map(id => (Object.hasOwn(propNamesById, id) ? propNamesById[id] : id)),
      notInTopNames: notInTopPropIds.filter(id => !minLosPropIds.includes(id)).map(id => (Object.hasOwn(propNamesById, id) ? propNamesById[id] : id)),
      availablePropIds: cleanPageError ? [] : availablePropIds,
      soldOutPropIds: cleanPageError ? [] : soldOutPropIds,
      notInTopPropIds: cleanPageError ? [] : notInTopPropIds,
      minLosPropIds: cleanPageError ? [] : minLosPropIds,
      allResultsLoaded: Boolean(req?.allResultsLoaded),
      hasActiveFilters: Boolean(req?.hasActiveFilters),
      domBreakage: Boolean(req?.domStats?.domBreakageSuspected),
      updatedAt: nowMs
    };
    await writeSessionObj(SESSION_KEYS.TABS, tabsCache);
    if (staleTabWaiters.has(senderTabId)) {
      const resolvers = staleTabWaiters.get(senderTabId) || [];
      staleTabWaiters.delete(senderTabId);
      resolvers.forEach(fn => { try { fn(); } catch {} });
    }
    if (cachedExtensionEnabled && resolvedSenderTab?.active) {
      recordWorkActivity({ type: "ping", zone: tabZoneTitle }).catch(() => {});
    }

    // Notificar activamente si hay candidatos sugeridos como propios (sin duplicar en sesión)
    if (!cleanPageError && cleanOwnCands.length > 0 && resolvedSenderTab?.groupId !== undefined && resolvedSenderTab.groupId !== -1) {
      browser.storage.local.get("propertiesCatalog").then(async stCat => {
        await hydrateFilterAndOwnMemoryOnce();
        const cfg = normalizePropertiesCatalog(stCat?.propertiesCatalog);
        if (!cfg.suggestedOwnAlertsEnabled) return;
        const freshCands = cleanOwnCands.filter(c => {
          const sk = `${destKey}|${c.cleanKey}`;
          if (dismissedSuggestedOwnKeys.has(sk) || notifiedSuggestedOwnKeys.has(sk)) return false;
          const alreadyOwn = (cfg.items || []).some(it => normalizeTextAscii(it.name) === normalizeTextAscii(c.name));
          return !alreadyOwn;
        });
        if (freshCands.length === 0) return;
        freshCands.forEach(c => addBoundedSetEntry(notifiedSuggestedOwnKeys, `${destKey}|${c.cleanKey}`));
        persistFilterAndOwnMemory().catch(() => {});
        const topCand = freshCands[0];
        const currCode = normalizeCurrencyCode(cfg.currency, DEFAULT_BASE_CURRENCY);
        const priceTag = Number.isFinite(topCand.pricePerNight) ? ` · ${formatMoneyAmount(topCand.pricePerNight, currCode)}/n` : "";
        const rankTag = Number.isInteger(topCand.rank) ? ` (#${topCand.rank})` : "";
        const title = t("hudSuggestedOwnTitle", `🏠 Posible propio detectado: ${topCand.name}`, { name: topCand.name });
        const detail = t(
          "hudSuggestedOwnDetail",
          `${adults}p${rankTag}${priceTag} · Patrón «${topCand.matchedPattern}» — marca como propio para no distorsionar referencias.`,
          { pax: adults, rank: rankTag, price: priceTag, pattern: topCand.matchedPattern }
        );
        const sugPayload = {
          action: "showBookingHudToast",
          kind: "warn",
          title,
          detail,
          playSound: Boolean(cfg.notifySoundEnabled),
          durationMs: 6000
        };
        sendHudToastToGroupActiveTab(resolvedSenderTab.groupId, sugPayload).catch(() => {});
        maybeShowDesktopNotification({ title, message: detail, idPrefix: "brp_sugown" }).catch(() => {});
        recordPerfLog("WARN", "CATALOG", `Posible alojamiento propio detectado en ${tabZoneTitle || destKey}: "${topCand.name}" (${adults}p${rankTag}${priceTag}).`);
      }).catch(() => {});
    }

    if (nights === 1 && destKey && checkin && !req?.currencyMismatch && !cleanPageError) {
      let entryZoneKey = tabZoneKey;
      let catCfgForRef1n = null;
      if (cleanSugPrices.length > 0) {
        try {
          const catStore = await browser.storage.local.get("propertiesCatalog");
          catCfgForRef1n = normalizePropertiesCatalog(catStore.propertiesCatalog);
        } catch {}
      }
      const ref1nCache = await readSessionObj(SESSION_KEYS.REF1N);
      pruneFlatSessionMap(ref1nCache, nowMs, 900);
      const canOverwriteRef1n = (refKey) => {
        const prev = ref1nCache[refKey];
        // Nunca degradar telemetría 1N coherente ya validada/copiada con telemetría cruda
        if (prev && prev.coherent === true) return false;
        return true;
      };
      for (const sp of cleanSugPrices) {
        if (sp.noCompetitors || !sp.propName || !Number.isFinite(sp.targetPerNight)) continue;
        const pKey = normalizeTextAscii(sp.propName);
        let itemZoneKey = entryZoneKey;
        if (catCfgForRef1n && Array.isArray(catCfgForRef1n.items)) {
          const matched = catCfgForRef1n.items.find(it => normalizeTextAscii(it.name) === pKey);
          if (matched && matched.zone) {
            const zK = normalizeZoneRuleKey(matched.zone);
            if (zK && zK !== "general") itemZoneKey = zK;
          }
        }
        const rk = `${destKey}|${checkin}|a:${adults}|p:${pKey}`;
        if (canOverwriteRef1n(rk)) {
          ref1nCache[rk] = {
            rate: Math.round(sp.targetPerNight),
            zoneKey: itemZoneKey,
            coherent: false,
            updatedAt: nowMs
          };
        }
      }
      if (cleanFb && !cleanFb.noCompetitors && Number.isFinite(cleanFb.targetPerNight)) {
        const fbk = `${destKey}|${checkin}|a:${adults}|fb`;
        if (canOverwriteRef1n(fbk)) {
          ref1nCache[fbk] = {
            rate: Math.round(cleanFb.targetPerNight),
            zoneKey: entryZoneKey,
            coherent: false,
            updatedAt: nowMs
          };
        }
      }
      await writeSessionObj(SESSION_KEYS.REF1N, ref1nCache);
    }
  }

  let ref1nCaps = null;
  if (nights === 2 && destKey && checkin && !req?.currencyMismatch) {
    try {
      const [ref1nNow, capSt] = await Promise.all([
        readSessionObj(SESSION_KEYS.REF1N),
        browser.storage.local.get("copy1NCapMode")
      ]);
      pruneFlatSessionMap(ref1nNow, nowMs, 900);
      const day1Date = checkin;
      const day2Date = addDays(checkin, 1);
      const capModeNow = normalizeCopy1NCapMode(capSt?.copy1NCapMode);
      const byProp = Object.create(null);
      for (const sp of (Array.isArray(req?.suggestedPrices) ? req.suggestedPrices : [])) {
        const pk = normalizeTextAscii(sp?.propName || "");
        if (!pk) continue;
        const k1 = ref1nNow[`${destKey}|${day1Date}|a:${adults}|p:${pk}`] || ref1nNow[`${destKey}|${day1Date}|a:${adults}|fb`];
        const k2 = ref1nNow[`${destKey}|${day2Date}|a:${adults}|p:${pk}`] || ref1nNow[`${destKey}|${day2Date}|a:${adults}|fb`];
        const d1 = Number.isFinite(k1?.rate) ? k1.rate : null;
        const d2 = Number.isFinite(k2?.rate) ? k2.rate : null;
        if (d1 !== null || d2 !== null) {
          byProp[pk] = { day1: d1, day2: d2 };
        }
      }
      const fb1 = ref1nNow[`${destKey}|${day1Date}|a:${adults}|fb`];
      const fb2 = ref1nNow[`${destKey}|${day2Date}|a:${adults}|fb`];
      ref1nCaps = {
        capMode: capModeNow,
        day1Date,
        day2Date,
        byProp,
        fallback: {
          day1: Number.isFinite(fb1?.rate) ? fb1.rate : null,
          day2: Number.isFinite(fb2?.rate) ? fb2.rate : null
        }
      };
    } catch {}
  }

  return { ok: true, minLosPropIds, ref1nCaps };
}

async function handleGetGroupLiveStatusSummary(groupId) {
  const nowMs = Date.now();
  try {
    await hydrateFilterAndOwnMemoryOnce();
    const rawTabs = await browser.tabs.query({ groupId });
    rawTabs.sort((a, b) => a.index - b.index);
    const { minCompPax: liveMinComp, ignoredPax: liveIgnoredPax } = await resolveGroupMinCompetitivePaxById(groupId);
    const ignoredSetLive = new Set(liveIgnoredPax);
    const { activeTabs: tabs } = partitionTabsByMinCompPax(rawTabs.filter(t => t.url && isValidBookingUrl(t.url)), liveMinComp, liveIgnoredPax);
    const [tabsCache, availCacheLive, catStLive] = await Promise.all([
      readSessionObj(SESSION_KEYS.TABS),
      readSessionObj(SESSION_KEYS.AVAIL),
      browser.storage.local.get("propertiesCatalog")
    ]);
    const catCfgLive = normalizePropertiesCatalog(catStLive?.propertiesCatalog);
    const existingOwnNames = new Set((catCfgLive.items || []).map(it => normalizeTextAscii(it.name)).filter(Boolean));
    pruneFlatSessionMap(tabsCache, nowMs, 300);

    let currencyAlert = null;
    const countryCounts = Object.create(null);
    const minLosSet = new Set();
    const soldOutSet = new Set();
    const notInTopSet = new Set();
    const upgradesByPropId = Object.create(null);
    const suggestedOwnByKey = Object.create(null);
    const errorTabs = [];
    let soldOutAdults = null;

    // Priorizar pestaña activa si pertenece al grupo para la alerta de divisa
    const ordered = [...tabs].sort((a, b) => (b.active ? 1 : 0) - (a.active ? 1 : 0));
    for (const tab of ordered) {
      const rec = tabsCache[String(tab.id)];
      const titleErr = (!tab.discarded && tab.status !== "loading") ? detectTabTitleError(tab) : null;
      const effErr = titleErr || (rec && rec.pageError ? rec.pageError : null);
      if (effErr) {
        let errAdults = null;
        try {
          const a = Number(new URL(tab.url).searchParams.get("group_adults"));
          if (Number.isInteger(a) && a >= 1) errAdults = a;
        } catch {}
        errorTabs.push({ tabId: tab.id, adults: errAdults, code: effErr.code || "ERR", kind: effErr.kind || "http_error" });
        continue;
      }
      if (!rec) continue;
      if (!currencyAlert && rec.currencyMismatch && rec.pageCurrency && rec.configuredCurrency) {
        currencyAlert = { pageCurrency: rec.pageCurrency, configuredCurrency: rec.configuredCurrency };
      }
      (rec.minLosNames || []).forEach(n => minLosSet.add(n));
      if ((rec.soldOutNames || []).length > 0) {
        if (soldOutAdults === null) soldOutAdults = rec.adults;
        rec.soldOutNames.forEach(n => soldOutSet.add(n));
      }
      (rec.notInTopNames || []).forEach(n => notInTopSet.add(n));
      if (rec.countryCode && /^[A-Z]{2}$/.test(rec.countryCode)) {
        countryCounts[rec.countryCode] = (countryCounts[rec.countryCode] || 0) + 1;
      }
      (rec.maxPaxUpgrades || []).forEach(u => {
        if (!u || !u.propId) return;
        const prev = upgradesByPropId[u.propId];
        if (!prev || u.observedAdults > prev.observedAdults) {
          upgradesByPropId[u.propId] = u;
        }
      });
      if (catCfgLive.suggestedOwnAlertsEnabled) {
        (rec.suggestedOwnCandidates || []).forEach(cand => {
          if (!cand || !cand.cleanKey) return;
          const dKey = `${rec.destKey || ""}|${cand.cleanKey}`;
          if (dismissedSuggestedOwnKeys.has(dKey) || existingOwnNames.has(normalizeTextAscii(cand.name))) return;
          const prev = suggestedOwnByKey[cand.cleanKey];
          if (!prev || (Number.isInteger(cand.rank) && (!Number.isInteger(prev.rank) || cand.rank < prev.rank))) {
            suggestedOwnByKey[cand.cleanKey] = { ...cand, destKey: rec.destKey || "", tabId: tab.id };
          }
        });
      }
    }

    let detectedCountryCode = "";
    let bestCc = 0;
    for (const [cc, cnt] of Object.entries(countryCounts)) {
      if (cnt > bestCc) { bestCc = cnt; detectedCountryCode = cc; }
    }
    let grpTitleNorm = "";
    let grpTitleRaw = "";
    try {
      if (browser.tabGroups && browser.tabGroups.get) {
        const gObj = await browser.tabGroups.get(groupId);
        grpTitleRaw = gObj && gObj.title ? String(gObj.title).trim() : "";
        grpTitleNorm = grpTitleRaw ? `zone:${normalizeTextAscii(grpTitleRaw)}` : "";
      }
    } catch {}
    if (detectedCountryCode && grpTitleNorm) {
      browser.storage.local.get("zoneCountryCache").then(st => {
        const upd = upsertZoneCountryCacheLru(st.zoneCountryCache, grpTitleNorm, detectedCountryCode, 120);
        if (upd.changed) safeStorageSet({ zoneCountryCache: upd.cache });
      }).catch(() => {});
    }
    if (!detectedCountryCode) {
      try {
        const stZc = await browser.storage.local.get("zoneCountryCache");
        const zc = stZc.zoneCountryCache && typeof stZc.zoneCountryCache === "object" ? stZc.zoneCountryCache : {};
        for (const t of rawTabs) {
          if (!t.url || !isValidBookingUrl(t.url)) continue;
          const dKey = buildDestKeyFromBookingUrl(t.url);
          if (dKey && zc[dKey]) { detectedCountryCode = zc[dKey]; break; }
        }
        if (!detectedCountryCode && grpTitleNorm && zc[grpTitleNorm]) {
          detectedCountryCode = zc[grpTitleNorm];
        }
        if (!detectedCountryCode) {
          for (const t of rawTabs) {
            if (!t.url) continue;
            const urlCc = inferCountryCodeFromBookingUrl(t.url);
            if (urlCc) { detectedCountryCode = urlCc; break; }
          }
        }
      } catch {}
    }
    const filterParity = catCfgLive.filterParityAlertsEnabled
      ? computeGroupFilterParity(rawTabs, liveMinComp, ignoredSetLive)
      : { ok: true, hasMismatch: false, mismatchedTabs: [], mismatchCount: 0, summaryText: "" };
    const suggestedOwnCandidates = Object.values(suggestedOwnByKey).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    const ownAvailability = computeGroupOwnAvailabilitySummary(grpTitleRaw, tabs, tabsCache, availCacheLive, catCfgLive, detectedCountryCode);

    return {
      ok: true,
      countryCode: detectedCountryCode,
      currencyAlert,
      minLosNames: Array.from(minLosSet),
      soldOutNames: Array.from(soldOutSet),
      soldOutAdults,
      notInTopNames: Array.from(notInTopSet),
      maxPaxUpgrades: Object.values(upgradesByPropId),
      filterParity,
      suggestedOwnCandidates,
      ownAvailability,
      errorTabs
    };
  } catch {
    return { ok: false, currencyAlert: null, minLosNames: [], soldOutNames: [], notInTopNames: [], filterParity: null, suggestedOwnCandidates: [] };
  }
}

// Resuelve las tarifas de Día 1 y Día 2 en Base 2N garantizando SIEMPRE (salvo "off") que ninguna noche supere su referencia 1N
function resolveTwoNightDayRates(rawTotal, rawPerNight, n1Day1, n1Day2, floorMin, capModeRaw = "strict") {
  const capMode = normalizeCopy1NCapMode(capModeRaw);
  const decideCap = (excessPct) => {
    if (capMode === "off") return { shouldCap: false, capReason: "off_bypassed", highExcessWarning: false };
    if (capMode === "strict") return { shouldCap: true, capReason: "strict_capped", highExcessWarning: excessPct > 20 };
    // Incluso en "auto", nunca superar 1N silenciosamente: aplicar tope duro y marcar advertencia si exceso > 20%
    return { shouldCap: true, capReason: "auto_capped", highExcessWarning: excessPct > 20 };
  };

  const hasFloor = floorMin !== null && Number.isFinite(floorMin) && floorMin > 0;
  const applyFloor = (v) => {
    if (!Number.isFinite(v)) return hasFloor ? Math.ceil(floorMin) : 0;
    return hasFloor ? Math.max(Math.ceil(floorMin), v) : v;
  };
  const fallbackNight = Number.isFinite(Number(rawPerNight)) && Number(rawPerNight) > 0 ? Number(rawPerNight) : (hasFloor ? Math.ceil(floorMin) : 0);
  const safeRawTotal = Number.isFinite(rawTotal) && rawTotal > 0 ? rawTotal : (fallbackNight * 2);
  const uniform = Math.floor(safeRawTotal / 2);
  const clampedUniform = applyFloor(uniform);
  const hasD1 = Number.isFinite(n1Day1) && n1Day1 > 0;
  const hasD2 = Number.isFinite(n1Day2) && n1Day2 > 0;
  const safeD1 = hasD1 ? applyFloor(n1Day1) : null;
  const safeD2 = hasD2 ? applyFloor(n1Day2) : null;

  if (hasD1 && hasD2) {
    const sum1N = safeD1 + safeD2;
    if (safeRawTotal > sum1N) {
      const excessPct = sum1N > 0 ? Math.round(((safeRawTotal - sum1N) / sum1N) * 100) : 0;
      const dec = decideCap(excessPct);
      if (dec.shouldCap) {
        return { day1: safeD1, day2: safeD2, cappedBy1N: true, bypassed1NCap: false, highExcessWarning: Boolean(dec.highExcessWarning), capReason: dec.capReason, capScope: "total_sum", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
      }
      return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: true, highExcessWarning: false, capReason: dec.capReason, capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
    }
    if (clampedUniform <= safeD1 && clampedUniform <= safeD2) {
      return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: false, highExcessWarning: false, capReason: "within_1n", capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct: 0, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
    }
    const overNight = clampedUniform > safeD2 ? "night2" : "night1";
    const overBase = overNight === "night2" ? safeD2 : safeD1;
    const excessPct = overBase > 0 ? Math.round(((clampedUniform - overBase) / overBase) * 100) : 0;
    const dec = decideCap(excessPct);
    if (!dec.shouldCap) {
      return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: true, highExcessWarning: false, capReason: dec.capReason, capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
    }
    if (overNight === "night2") {
      const d2 = safeD2;
      const rem = Math.floor(safeRawTotal - d2);
      const d1 = Math.min(safeD1, applyFloor(rem));
      return { day1: d1, day2: d2, cappedBy1N: true, bypassed1NCap: false, highExcessWarning: Boolean(dec.highExcessWarning), capReason: dec.capReason, capScope: "night2", cappedNightRate: d2, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
    }
    const d1 = safeD1;
    const rem = Math.floor(safeRawTotal - d1);
    const d2 = Math.min(safeD2, applyFloor(rem));
    return { day1: d1, day2: d2, cappedBy1N: true, bypassed1NCap: false, highExcessWarning: Boolean(dec.highExcessWarning), capReason: dec.capReason, capScope: "night1", cappedNightRate: d1, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(sum1N) };
  }
  if (hasD1 && clampedUniform > safeD1) {
    const excessPct = safeD1 > 0 ? Math.round(((clampedUniform - safeD1) / safeD1) * 100) : 0;
    const dec = decideCap(excessPct);
    if (dec.shouldCap) {
      return { day1: safeD1, day2: clampedUniform, cappedBy1N: true, bypassed1NCap: false, highExcessWarning: Boolean(dec.highExcessWarning), capReason: dec.capReason, capScope: "night1", cappedNightRate: safeD1, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(safeD1 + clampedUniform) };
    }
    return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: true, highExcessWarning: false, capReason: dec.capReason, capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(safeD1 + clampedUniform) };
  }
  if (hasD2 && clampedUniform > safeD2) {
    const excessPct = safeD2 > 0 ? Math.round(((clampedUniform - safeD2) / safeD2) * 100) : 0;
    const dec = decideCap(excessPct);
    if (dec.shouldCap) {
      return { day1: clampedUniform, day2: safeD2, cappedBy1N: true, bypassed1NCap: false, highExcessWarning: Boolean(dec.highExcessWarning), capReason: dec.capReason, capScope: "night2", cappedNightRate: safeD2, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(clampedUniform + safeD2) };
    }
    return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: true, highExcessWarning: false, capReason: dec.capReason, capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct, raw2NTotal: Math.round(safeRawTotal), sum1N: Math.round(clampedUniform + safeD2) };
  }
  return { day1: clampedUniform, day2: clampedUniform, cappedBy1N: false, bypassed1NCap: false, highExcessWarning: false, capReason: "none", capScope: "none", cappedNightRate: null, uniformNightRate: clampedUniform, excessPct: 0, raw2NTotal: Math.round(safeRawTotal), sum1N: null };
}

function enforce1NCeilingAfterHierarchy(rowsDesc, dayKey = "day1", minCompPax = 2, cascadeStep = DEFAULT_CASCADE_STEP, capModeRaw = "strict") {
  const capMode = normalizeCopy1NCapMode(capModeRaw);
  const out = (Array.isArray(rowsDesc) ? rowsDesc : []).map(r => ({ ...r }));
  if (capMode === "off" || out.length === 0) return out;
  const minP = Number.isInteger(minCompPax) && minCompPax >= 3 ? minCompPax : 2;
  const step = normalizeCascadeStep(cascadeStep, DEFAULT_CASCADE_STEP);

  // Pasada 1: recorte duro si Pasada 1 de jerarquía elevó un escalón por encima de su 1N
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    const capVal = dayKey === "day2" ? cur.n1Day2 : cur.n1Day1;
    if (Number.isFinite(capVal) && capVal > 0 && cur.value !== null && Number.isFinite(cur.value)) {
      const capWithFloor = (cur.floorMin !== null && Number.isFinite(cur.floorMin))
        ? Math.max(cur.floorMin, capVal)
        : capVal;
      if (cur.value > capWithFloor) {
        cur.value = capWithFloor;
        cur.cappedBy1N = true;
      }
    }
  }

  // Pasada 2: re-asegurar jerarquía descendente estricta (solo ajustando hacia abajo, nunca rebasando 1N)
  for (let i = 1; i < out.length; i++) {
    const upper = out[i - 1];
    const cur = out[i];
    if (!upper || upper.value === null || !Number.isFinite(upper.value)) continue;
    if (cur.value === null || !Number.isFinite(cur.value)) continue;
    const reqStep = cur.adults < minP ? step : 1;
    if (cur.adults < minP || cur.value >= upper.value) {
      const targetMax = cur.adults < minP
        ? Math.max(1, Math.round((upper.value - reqStep) * 100) / 100)
        : (upper.value - 1);
      if (cur.value > targetMax) {
        const floored = (cur.floorMin !== null && Number.isFinite(cur.floorMin))
          ? Math.max(cur.floorMin, targetMax)
          : targetMax;
        cur.value = floored;
        cur.hierarchyAdjusted = true;
        cur.rankClamped = false;
      }
    }
  }
  return out;
}

// Aplica jerarquía estricta descendente (Max -> 2p, máx -1€ por escalón; permite empate en suelo 50/50)
// y derivación en cascada (-cascadeStep por paso) para TODOS los escalones estrictamente inferiores a minCompPax (ej. 5-8p -> 4p=5p-step, 3p=4p-step, 2p=3p-step)
function applyHierarchyAndCascade(entriesDesc, minCompPax = 2, cascadeStep = DEFAULT_CASCADE_STEP) {
  const minP = Number.isInteger(minCompPax) && minCompPax >= 3 ? minCompPax : 2;
  const step = normalizeCascadeStep(cascadeStep, DEFAULT_CASCADE_STEP);
  const out = entriesDesc.map(e => ({ ...e }));

  const isLocalMarketAnchor = (r) => Boolean(
    r &&
    r.adults >= minP &&
    !r.isDerivedRow &&
    !r.noCompetitors &&
    !r.isNearbyRef &&
    !r.liftedFromLowerMarket &&
    !r.replacedWeakNearby &&
    r.value !== null &&
    Number.isFinite(r.value)
  );

  // Pasada 1: Protección y extrapolación ascendente para bloques superiores sin competencia local válida
  // (incluye noCompetitors y referencias externas isNearbyRef para que nunca aplasten a Pax inferiores locales)
  for (let i = out.length - 2; i >= 0; i--) {
    const cur = out[i];
    const lower = out[i + 1];
    const hasLocalAbove = out.slice(0, i).some(isLocalMarketAnchor);
    if (
      !hasLocalAbove &&
      cur && cur.adults >= minP && (cur.noCompetitors || cur.isNearbyRef) &&
      lower && lower.adults >= minP && (isLocalMarketAnchor(lower) || lower.anchoredAboveMarket) &&
      lower.value !== null && Number.isFinite(lower.value)
    ) {
      const localBelow = out.slice(i + 1).filter(isLocalMarketAnchor);
      const paxGap = Math.max(1, cur.adults - lower.adults);
      let upliftPerPax = Math.max(1, step);
      if (localBelow.length >= 2) {
        const t0 = localBelow[0];
        const t1 = localBelow[1];
        const span = Math.max(1, t0.adults - t1.adults);
        const adjStep = (t0.value - t1.value) / span;
        if (adjStep > 1) {
          const maxSafeStep = Math.max(step, Math.round(t0.value * 0.25));
          upliftPerPax = Math.min(Math.round(adjStep), maxSafeStep);
        }
      }
      let extrapolatedVal = Math.round(lower.value + (upliftPerPax * paxGap));
      if (cur.floorMin !== null && Number.isFinite(cur.floorMin)) {
        extrapolatedVal = Math.max(cur.floorMin, extrapolatedVal);
      }

      if (cur.isNearbyRef) {
        if (cur.value === null || !Number.isFinite(cur.value) || cur.value < extrapolatedVal) {
          cur.value = extrapolatedVal;
          cur.liftedFromLowerMarket = true;
          cur.extrapolatedStep = upliftPerPax;
          cur.replacedWeakNearby = true;
          cur.isNearbyRef = false;
          cur.nearbyDistanceKm = null;
        }
      } else {
        const hasAlignedOwn = Boolean(
          !cur.isFallback &&
          Number.isFinite(cur.ownPricePerNight) &&
          cur.ownPricePerNight > lower.value &&
          cur.ownPricePerNight >= Math.round(extrapolatedVal * 0.90)
        );
        if (!hasAlignedOwn && (cur.value === null || !Number.isFinite(cur.value) || cur.value < extrapolatedVal)) {
          cur.value = extrapolatedVal;
          cur.liftedFromLowerMarket = true;
          cur.extrapolatedStep = upliftPerPax;
        } else if (cur.value === null || !Number.isFinite(cur.value) || cur.value <= lower.value) {
          cur.value = extrapolatedVal;
          cur.liftedFromLowerMarket = true;
          cur.extrapolatedStep = upliftPerPax;
        }
      }
      cur.anchoredAboveMarket = true;
    }
  }

  for (let i = 0; i < out.length; i++) {
    const cur = out[i];

    // 1. Escalón derivado en cascada (adults < minCompPax): ignora competencia y resta -cascadeStep al escalón superior
    if (cur.adults < minP) {
      const upper = i > 0 ? out[i - 1] : null;
      if (upper && upper.value !== null && Number.isFinite(upper.value)) {
        const desired = Math.max(1, Math.round((upper.value - step) * 100) / 100);
        cur.value = (cur.floorMin !== null && Number.isFinite(cur.floorMin))
          ? Math.max(cur.floorMin, desired)
          : desired;
        cur.derivedByCascade = true;
        cur.rankClamped = false;
      }
      continue;
    }

    // 2. Opción A: Hueco parcial sin competencia con mercado real arriba -> derivar -1 desde el escalón superior
    // sin aplastar a los escalones inferiores que sí tienen competencia real
    const hasRealAboveCur = i > 0 && out.slice(0, i).some(isLocalMarketAnchor);
    if (hasRealAboveCur && cur.noCompetitors && !cur.liftedFromLowerMarket && i > 0) {
      const upper = out[i - 1];
      if (upper && upper.value !== null && Number.isFinite(upper.value)) {
        const desired = upper.value - 1;
        cur.value = (cur.floorMin !== null && Number.isFinite(cur.floorMin))
          ? Math.max(cur.floorMin, desired)
          : desired;
        cur.bridgedNoComp = true;
        continue;
      }
    }

    // 2B. Hueco intermedio con referencia cercana débil (isNearbyRef <= ancla local inferior):
    // evita que una referencia externa barata aplaste escalones inferiores con competencia local real
    if (hasRealAboveCur && cur.isNearbyRef && i > 0) {
      const lowerLocal = out.slice(i + 1).find(isLocalMarketAnchor);
      if (lowerLocal && cur.value !== null && Number.isFinite(cur.value) && cur.value <= lowerLocal.value) {
        const upper = out[i - 1];
        if (upper && upper.value !== null && Number.isFinite(upper.value)) {
          let bridgedVal = upper.value - 1;
          const room = upper.value - lowerLocal.value;
          if (room >= 2) {
            const spanUpDown = Math.max(1, upper.adults - lowerLocal.adults);
            const interp = Math.round(lowerLocal.value + ((room * (cur.adults - lowerLocal.adults)) / spanUpDown));
            bridgedVal = Math.max(lowerLocal.value + 1, Math.min(upper.value - 1, interp));
          }
          if (cur.floorMin !== null && Number.isFinite(cur.floorMin)) {
            bridgedVal = Math.max(cur.floorMin, bridgedVal);
          }
          cur.value = bridgedVal;
          cur.bridgedNoComp = true;
          cur.liftedFromLowerMarket = true;
          cur.replacedWeakNearby = true;
          cur.isNearbyRef = false;
          cur.nearbyDistanceKm = null;
          continue;
        }
      }
    }

    if (cur.value === null || !Number.isFinite(cur.value)) continue;

    // 3. Jerarquía descendente obligatoria: Price(N-1) <= Price(N) - 1€ (empate permitido solo en tarifa suelo mínima)
    if (i > 0) {
      const upper = out[i - 1];
      if (upper && upper.value !== null && Number.isFinite(upper.value) && cur.value >= upper.value) {
        const desired = upper.value - 1;
        cur.value = (cur.floorMin !== null && Number.isFinite(cur.floorMin))
          ? Math.max(cur.floorMin, desired)
          : desired;
        cur.hierarchyAdjusted = true;
        cur.rankClamped = false;
      }
    }
  }
  return out;
}

// Detecta bloques contiguos (>= 2 escalones competitivos >= minCompPax) donde el mismo competidor mantiene la misma tarifa (±1)
// y al menos un escalón tiene margen > 1; si smoothEnabled está activo, suaviza el margen efectivo del bloque a -1/n.
function detectAndSmoothFlatCompetitorRows(baseRows, nights = 1, smoothEnabled = true, minCompPax = 2) {
  const nStay = Math.max(1, Number(nights) || 1);
  const minP = Number.isInteger(minCompPax) && minCompPax >= 3 ? minCompPax : 2;
  const rows = (Array.isArray(baseRows) ? baseRows : []).map(r => ({ ...r, flatCompSmoothed: false }));
  const qualifyingRuns = [];

  let idx = 0;
  while (idx < rows.length) {
    const startRow = rows[idx];
    if (
      !startRow ||
      startRow.isDerivedRow ||
      (Number.isInteger(startRow.adults) && startRow.adults < minP) ||
      startRow.noCompetitors ||
      startRow.isNearbyRef ||
      !startRow.refCompKey ||
      !Number.isFinite(startRow.refCompPricePerNight)
    ) {
      idx++;
      continue;
    }

    const run = [startRow];
    let minRunP = startRow.refCompPricePerNight;
    let maxRunP = startRow.refCompPricePerNight;
    let nextIdx = idx + 1;

    while (nextIdx < rows.length) {
      const cand = rows[nextIdx];
      if (
        !cand ||
        cand.isDerivedRow ||
        (Number.isInteger(cand.adults) && cand.adults < minP) ||
        cand.noCompetitors ||
        cand.isNearbyRef ||
        cand.refCompKey !== startRow.refCompKey ||
        !Number.isFinite(cand.refCompPricePerNight)
      ) {
        break;
      }
      const nextMin = Math.min(minRunP, cand.refCompPricePerNight);
      const nextMax = Math.max(maxRunP, cand.refCompPricePerNight);
      if ((nextMax - nextMin) > 1) {
        break;
      }
      minRunP = nextMin;
      maxRunP = nextMax;
      run.push(cand);
      nextIdx++;
    }

    if (run.length >= 2 && run.some(r => Number.isFinite(r.appliedMargin) && r.appliedMargin > 1)) {
      qualifyingRuns.push(run);
    }
    idx = nextIdx;
  }

  if (qualifyingRuns.length === 0) {
    return { rows, flatCompInfo: null };
  }

  let anyRowActuallySmoothed = false;
  if (smoothEnabled) {
    for (const run of qualifyingRuns) {
      for (const r of run) {
        if (!Number.isFinite(r.appliedMargin) || r.appliedMargin <= 1 || !Number.isFinite(r.refCompPriceVal)) continue;
        const smoothedMarginTotal = (nStay >= 2 && r.marginMode2N === "per_stay") ? 1 : nStay;
        const floorTotal = (r.floorMin !== null && Number.isFinite(r.floorMin)) ? (r.floorMin * nStay) : 0;
        // C1: Respetar siempre computeRankGuardedPrice (#2/#3) para nunca adelantar al #1 durante el suavizado plano
        const smoothedGuard = computeRankGuardedPrice(
          r.refCompPriceVal,
          r.prevRankPrice,
          smoothedMarginTotal,
          nStay,
          r.targetRank || 1
        );
        const newTotal = Math.max(floorTotal, smoothedGuard.targetPrice);
        const prevTotal = Number.isFinite(r.rawTotal) ? r.rawTotal : -Infinity;
        if (newTotal <= prevTotal) {
          continue;
        }
        const rawPerNightInt = nStay >= 2 ? Math.floor(newTotal / nStay) : Math.round(newTotal);
        const clampedPerNight = (r.floorMin !== null && Number.isFinite(r.floorMin))
          ? Math.max(r.floorMin, rawPerNightInt)
          : rawPerNightInt;
        r.rawTotal = newTotal;
        r.rawPerNight = clampedPerNight;
        r.rankClamped = Boolean(smoothedGuard.rankClamped && smoothedGuard.targetPrice >= floorTotal);
        r.flatCompSmoothed = true;
        anyRowActuallySmoothed = true;
      }
    }
  }

  if (smoothEnabled && !anyRowActuallySmoothed) {
    return { rows, flatCompInfo: null };
  }

  const candidateRuns = smoothEnabled
    ? qualifyingRuns.filter(run => run.some(r => r.flatCompSmoothed))
    : qualifyingRuns;
  const primaryRun = (candidateRuns.length > 0 ? candidateRuns : qualifyingRuns)
    .reduce((best, cur) => (cur.length > best.length ? cur : best), (candidateRuns[0] || qualifyingRuns[0]));

  const runAdults = primaryRun.map(r => r.adults).filter(Number.isInteger).sort((a, b) => b - a);
  let isRunContiguous = runAdults.length > 1;
  for (let i = 1; i < runAdults.length; i++) {
    if (runAdults[i - 1] - runAdults[i] !== 1) { isRunContiguous = false; break; }
  }
  const firstP = primaryRun[0];
  const lastP = primaryRun[primaryRun.length - 1];
  const rangeLabel = firstP.adults === lastP.adults
    ? `${firstP.adults}p`
    : (isRunContiguous ? `${firstP.adults}p→${lastP.adults}p` : formatPaxListCompact(runAdults));
  const smoothedAdults = [];
  const smoothedPricesByPax = Object.create(null);
  for (const r of primaryRun) {
    if (r && r.flatCompSmoothed) {
      smoothedAdults.push(r.adults);
      if (Number.isFinite(r.rawPerNight)) {
        smoothedPricesByPax[String(r.adults)] = r.rawPerNight;
      }
    }
  }
  return {
    rows,
    flatCompInfo: {
      detected: true,
      applied: Boolean(smoothEnabled),
      refCompKey: firstP.refCompKey || "",
      name: firstP.refCompName || firstP.refCompKey,
      pricePerNight: firstP.refCompPricePerNight,
      paxList: primaryRun.map(r => r.adults),
      smoothedAdults,
      smoothedPricesByPax,
      rangeLabel
    }
  };
}

async function handleGetGroupSuggestedPricesForCopy(groupId, selectedPropName = "", copyDayIndex = 0) {
  const nowMs = Date.now();
  try {
    if (isOperationLocked()) {
      return { ok: false, reason: "op_in_progress", availableProps: [] };
    }
    await hydrateNight1CopyStateOnce();
    await hydrateFilterAndOwnMemoryOnce();
    await sessionWriteQueuePromise.catch(() => {});

    let [tabs, tabsCache, availCacheCopy, ref1nCache, datePricesMap, catStore, grpMeta] = await Promise.all([
      browser.tabs.query({ groupId }),
      readSessionObj(SESSION_KEYS.TABS),
      readSessionObj(SESSION_KEYS.AVAIL),
      readSessionObj(SESSION_KEYS.REF1N),
      readSessionObj(SESSION_KEYS.DATE_PRICES),
      browser.storage.local.get(["propertiesCatalog", "copy1NCapMode"]),
      browser.tabGroups && browser.tabGroups.get ? browser.tabGroups.get(groupId).catch(() => null) : Promise.resolve(null)
    ]);
    const copy1NCapMode = normalizeCopy1NCapMode(catStore.copy1NCapMode);
    const strict1NCap = copy1NCapMode === "strict";
    pruneFlatSessionMap(tabsCache, nowMs, 300);
    pruneFlatSessionMap(ref1nCache, nowMs, 900);

    tabs.sort((a, b) => a.index - b.index);
    const allBookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
    if (allBookingTabs.length === 0) {
      return { ok: false, reason: "no_tabs", availableProps: [] };
    }

    const catCfg = normalizePropertiesCatalog(catStore.propertiesCatalog);
    setActiveDecimalSeparator(catCfg.decimalSeparator);
    const groupTitle = String(grpMeta?.title || "").trim();
    const zoneMinCompPax = resolveZoneMinCompetitivePax(catCfg, groupTitle);
    const zoneIgnoredPax = resolveZoneIgnoredPax(catCfg, groupTitle);
    const { activeTabs: requiredTabs, derivedTabs, ignoredTabs, minCompPax, ignoredPax } = partitionTabsByMinCompPax(allBookingTabs, zoneMinCompPax, zoneIgnoredPax);
    const ignoredPaxSet = new Set(ignoredPax);
    const ignoredRangeLabel = formatPaxListCompact(ignoredPax);
    let derivedRangeLabel = minCompPax > 2
      ? (minCompPax === 3 ? "2p" : `${minCompPax - 1}p→2p`)
      : "";

    // Validar estado (URL íntegra, despiertas o con caché válida en la misma fecha, carga, errores 503/BLANK) SOLO sobre las pestañas competitivas activas
    const degradedCityCount = requiredTabs.filter(t => !isSearchResultsBookingUrl(t.url)).length;
    if (degradedCityCount > 0) {
      return { ok: false, reason: "date_mismatch", outOfSyncCount: degradedCityCount, minCompPax, derivedTabCount: derivedTabs.length, derivedRangeLabel, ignoredPax, ignoredTabCount: ignoredTabs.length, ignoredRangeLabel, availableProps: [] };
    }

    const isTabCacheUsableWhileSuspended = (t) => {
      if (!t || !t.discarded) return false;
      const rec = tabsCache[String(t.id)];
      if (!rec || rec.pageError || rec.currencyMismatch) return false;
      if (rec.configuredCurrency && rec.configuredCurrency !== catCfg.currency) return false;
      try {
        const u = new URL(t.url);
        const a = Number(u.searchParams.get("group_adults"));
        const ci = String(u.searchParams.get("checkin") || "").trim();
        const co = String(u.searchParams.get("checkout") || "").trim();
        const urlDestKey = buildDestKeyFromBookingUrl(t.url);
        const hasPrices = (Array.isArray(rec.suggestedPrices) && rec.suggestedPrices.length > 0)
          || Boolean(rec.fallbackSuggested && Number.isFinite(rec.fallbackSuggested.targetPerNight));
        return Boolean(
          hasPrices &&
          Number.isInteger(a) &&
          ci && co &&
          rec.adults === a &&
          rec.checkin === ci &&
          rec.checkout === co &&
          (!urlDestKey || !rec.destKey || rec.destKey === urlDestKey)
        );
      } catch {
        return false;
      }
    };
    const suspendedCount = requiredTabs.filter(t => t.discarded && !isTabCacheUsableWhileSuspended(t)).length;
    const loadingTabs = requiredTabs.filter(t => !t.discarded && t.status === "loading");
    const loadingCount = loadingTabs.length;
    if (suspendedCount > 0 || loadingCount > 0) {
      const stuckTabIds = [];
      const stuckAdultsSet = new Set();
      for (const lt of loadingTabs) {
        if (!tabLoadingSinceMs.has(lt.id)) {
          tabLoadingSinceMs.set(lt.id, nowMs);
        }
        const elapsedMs = nowMs - (tabLoadingSinceMs.get(lt.id) || nowMs);
        if (elapsedMs >= STUCK_LOADING_THRESHOLD_MS) {
          stuckTabIds.push(lt.id);
          const a = getBookingTabAdults(lt);
          if (a !== null) stuckAdultsSet.add(a);
        }
      }
      const stuckAdults = Array.from(stuckAdultsSet).sort((a, b) => b - a);
      return {
        ok: false,
        reason: "tabs_not_ready",
        suspendedCount,
        loadingCount,
        readyCount: Math.max(0, requiredTabs.length - suspendedCount - loadingCount),
        totalTabs: requiredTabs.length,
        notReadyCount: suspendedCount + loadingCount,
        stuckTabIds,
        stuckAdults,
        minCompPax,
        derivedTabCount: derivedTabs.length,
        derivedRangeLabel,
        availableProps: []
      };
    }

    // Verificar errores HTTP/CloudFront por título o telemetría SOLO en las pestañas competitivas
    const errorTabs = [];
    for (const tab of requiredTabs) {
      const titleErr = detectTabTitleError(tab);
      const cachedRec = tabsCache[String(tab.id)];
      const cachedErr = cachedRec && cachedRec.pageError ? cachedRec.pageError : null;
      const effErr = titleErr || cachedErr;
      if (effErr) {
        errorTabs.push({ tabId: tab.id, adults: getBookingTabAdults(tab), code: effErr.code || "ERR" });
      }
    }
    if (errorTabs.length > 0) {
      const errTabIds = errorTabs.map(e => e.tabId);
      const errAdults = Array.from(new Set(errorTabs.map(e => e.adults).filter(Number.isInteger))).sort((a, b) => b - a);
      const errCodes = Array.from(new Set(errorTabs.map(e => e.code))).join("/");
      return {
        ok: false,
        reason: "page_error",
        errorCount: errorTabs.length,
        errorTabIds: errTabIds,
        errorAdults: errAdults,
        errorCode: errCodes || "503",
        readyCount: Math.max(0, requiredTabs.length - errorTabs.length),
        totalTabs: requiredTabs.length,
        minCompPax,
        derivedTabCount: derivedTabs.length,
        derivedRangeLabel,
        availableProps: []
      };
    }

    const parsedRequired = [];
    let leadIn = "";
    let leadOut = "";
    let outOfSyncCount = 0;

    for (const tab of requiredTabs) {
      try {
        const u = new URL(tab.url);
        const adults = Number(u.searchParams.get("group_adults"));
        const checkin = String(u.searchParams.get("checkin") || "").trim();
        const checkout = String(u.searchParams.get("checkout") || "").trim();
        if (!Number.isInteger(adults) || adults < 1) continue;
        if (!leadIn && checkin) {
          leadIn = checkin;
          leadOut = checkout;
        } else if (leadIn && (checkin !== leadIn || checkout !== leadOut)) {
          outOfSyncCount++;
        }
        parsedRequired.push({
          tabId: tab.id,
          index: tab.index,
          adults,
          checkin,
          checkout,
          destKey: buildDestKeyFromBookingUrl(tab.url) || "",
          url: tab.url
        });
      } catch {}
    }

    if (outOfSyncCount > 0) {
      return { ok: false, reason: "date_mismatch", outOfSyncCount, minCompPax, derivedTabCount: derivedTabs.length, derivedRangeLabel };
    }
    if (parsedRequired.length === 0) {
      return { ok: false, reason: "no_data", minCompPax, derivedTabCount: derivedTabs.length, derivedRangeLabel };
    }

    // Mapear también las pestañas derivadas (< minCompPax) por si el usuario las cargó manualmente en la misma fecha
    const derivedTabByAdults = new Map();
    for (const dt of derivedTabs) {
      const a = getBookingTabAdults(dt);
      if (a !== null && !derivedTabByAdults.has(a)) {
        derivedTabByAdults.set(a, dt);
      }
    }

    const sortedReqDesc = [...parsedRequired].sort((a, b) => (b.adults - a.adults) || (a.index - b.index));

    // Re-ping IPC local (0 peticiones HTTP a Booking.com) si hay pestañas competitivas despiertas cuya telemetría RAM caducó
    const staleAwakeTabIds = [];
    for (const pt of sortedReqDesc) {
      const rec = tabsCache[String(pt.tabId)];
      const hasFresh = Boolean(
        rec &&
        (!rec.checkin || !pt.checkin || rec.checkin === pt.checkin) &&
        (!rec.checkout || !pt.checkout || rec.checkout === pt.checkout) &&
        (!pt.destKey || !rec.destKey || rec.destKey === pt.destKey) &&
        rec.adults === pt.adults
      );
      if (!hasFresh) {
        const liveT = requiredTabs.find(tb => tb.id === pt.tabId);
        if (liveT && !liveT.discarded && liveT.status === "complete") {
          staleAwakeTabIds.push(pt.tabId);
        }
      }
    }
    if (staleAwakeTabIds.length > 0) {
      const waitAllStalePromise = Promise.all(
        staleAwakeTabIds.map(tid => new Promise(resolve => {
          const list = staleTabWaiters.get(tid) || [];
          list.push(resolve);
          staleTabWaiters.set(tid, list);
        }))
      );
      await Promise.all(
        staleAwakeTabIds.map(tid => browser.tabs.sendMessage(tid, { action: "republishTelemetry" }).catch(() => {}))
      );
      await Promise.race([
        waitAllStalePromise,
        new Promise(resolve => setTimeout(resolve, 260))
      ]);
      for (const tid of staleAwakeTabIds) {
        staleTabWaiters.delete(tid);
      }
      await sessionWriteQueuePromise.catch(() => {});
      tabsCache = await readSessionObj(SESSION_KEYS.TABS);
      pruneFlatSessionMap(tabsCache, Date.now(), 300);
    }

    const propNamesSet = new Set();
    let anyCurrencyMismatch = false;
    let detectedNights = 1;
    let detectedDestKey = "";

    for (const pt of sortedReqDesc) {
      const rec = tabsCache[String(pt.tabId)];
      if (!rec) continue;
      if (rec.checkin && pt.checkin && rec.checkin !== pt.checkin) continue;
      if (rec.checkout && pt.checkout && rec.checkout !== pt.checkout) continue;
      if (pt.destKey && rec.destKey && rec.destKey !== pt.destKey) continue;
      if (rec.currencyMismatch) anyCurrencyMismatch = true;
      if (Number.isInteger(rec.nights) && rec.nights >= 1) detectedNights = rec.nights;
      if (!detectedDestKey && rec.destKey) detectedDestKey = String(rec.destKey);
      for (const sp of (rec.suggestedPrices || [])) {
        if (sp.propName) propNamesSet.add(sp.propName);
      }
    }

    if (anyCurrencyMismatch) {
      return { ok: false, reason: "currency_mismatch" };
    }

    const availableProps = Array.from(propNamesSet);
    const findCatalogItemByPropName = (pName) => {
      const pKey = normalizeTextAscii(pName);
      if (!pKey) return null;
      return catCfg.items.find(it => normalizeTextAscii(it.name) === pKey && (!groupTitle || normalizeZoneRuleKey(it.zone) === normalizeZoneRuleKey(groupTitle)))
        || catCfg.items.find(it => normalizeTextAscii(it.name) === pKey)
        || null;
    };

    const matchedAvailableItems = availableProps.map(findCatalogItemByPropName).filter(Boolean);
    const activeZKey = normalizeZoneRuleKey(matchedAvailableItems[0]?.zone || groupTitle);
    const activeZoneRule = (activeZKey && catCfg.zoneRules && Object.hasOwn(catCfg.zoneRules, activeZKey))
      ? catCfg.zoneRules[activeZKey]
      : null;

    // Opción 2: Mostrar el selector de alojamiento SOLO cuando haya 2+ propiedades Y difieran en regla de competencia o tarifa suelo
    const showPropSelector = availableProps.length > 1 && hasDistinctPricingRulesAcrossItems(matchedAvailableItems, activeZoneRule);
    const isGlobalZoneCopy = !showPropSelector && availableProps.length > 1;

    const chosenProp = showPropSelector
      ? ((selectedPropName && availableProps.includes(selectedPropName)) ? selectedPropName : (availableProps[0] || ""))
      : (availableProps[0] || "");
    const chosenPropKey = normalizeTextAscii(chosenProp);

    const normGrpZone = normalizeZoneRuleKey(groupTitle);
    const groupDestIds = new Set();
    for (const pt of sortedReqDesc) {
      try {
        const did = String(new URL(pt.url).searchParams.get("dest_id") || "").trim();
        if (did) groupDestIds.add(did);
      } catch {}
    }
    const zoneRegisteredProps = (catCfg.items || []).filter(it => {
      if (it.destId && groupDestIds.has(String(it.destId).trim())) return true;
      const iz = normalizeZoneRuleKey(it.zone);
      return Boolean(normGrpZone && normGrpZone !== "general" && iz && iz === normGrpZone);
    });

    const matchedCatItem = chosenProp ? findCatalogItemByPropName(chosenProp) : (matchedAvailableItems[0] || null);
    const representativeProp = matchedCatItem || zoneRegisteredProps[0] || null;
    const effectiveRuleForProp = (representativeProp && representativeProp.useCustomCompRule) ? representativeProp : (activeZoneRule || null);
    const propMinComp = getMinCompetitivePax(effectiveRuleForProp);
    // C2: Solo elevar effectiveMinCompPax si existe al menos 1 pestaña activa no ignorada en >= propMinComp
    const hasActiveAtOrAbovePropMin = sortedReqDesc.some(pt => pt.adults >= propMinComp);
    const effectiveMinCompPax = hasActiveAtOrAbovePropMin ? Math.max(minCompPax, propMinComp) : minCompPax;
    const effectiveCascadeStep = normalizeCascadeStep(effectiveRuleForProp?.cascadeStep ?? activeZoneRule?.cascadeStep, DEFAULT_CASCADE_STEP);

    const day1Date = leadIn;
    const day2Date = detectedNights >= 2 && leadIn ? addDays(leadIn, 1) : "";
    const uiLang = (await ensureI18nReady())?.lang || getResolvedUiLang();
    const day1Label = day1Date ? formatShortWeekdayDay(day1Date, uiLang) : "";
    const day2Label = day2Date ? formatShortWeekdayDay(day2Date, uiLang) : "";

    const baseRows = [];
    const seenAdults = new Set();
    let compFilledCount = 0;

    for (const pt of sortedReqDesc) {
      if (seenAdults.has(pt.adults)) continue;
      seenAdults.add(pt.adults);

      const rec = tabsCache[String(pt.tabId)];
      const validRec = rec &&
        (!rec.checkin || rec.checkin === pt.checkin) &&
        (!rec.checkout || !pt.checkout || rec.checkout === pt.checkout) &&
        (!pt.destKey || !rec.destKey || rec.destKey === pt.destKey) &&
        rec.adults === pt.adults ? rec : null;
      let rawPerNight = null;
      let rawTotal = null;
      let ownPricePerNight = null;
      let allOwnPricesPerNight = [];
      let floorMin = null;
      let isFallback = false;
      let noCompetitors = false;
      let rankClamped = false;
      let prevRankPrice = null;
      let targetRankVal = 1;
      let refCompKey = "";
      let refCompName = "";
      let refCompPriceVal = null;
      let refCompPricePerNight = null;
      let appliedMargin = null;
      let marginMode2N = "per_night";
      let usedOriginalPrice = false;
      let isNearbyRef = false;
      let nearbyDistanceKm = null;
      let nearbyRadiusKm = null;
      let nearbyPoolSize = 0;

      if (validRec) {
        const list = Array.isArray(validRec.suggestedPrices) ? validRec.suggestedPrices : [];
        allOwnPricesPerNight = list
          .filter(sp => Number.isFinite(sp.ownPricePerNight))
          .map(sp => Math.round(sp.ownPricePerNight));
        let match = null;
        if (showPropSelector) {
          match = chosenProp ? list.find(sp => sp.propName === chosenProp) : list[0];
        } else {
          // S2: Desempate determinista independiente del orden DOM (prioriza el menor targetPerNight válido en modo global)
          const validList = list.filter(sp => Number.isFinite(sp.targetPerNight) && sp.targetPerNight > 0);
          if (validList.length > 0) {
            match = validList.reduce((best, cur) => (cur.targetPerNight < best.targetPerNight ? cur : best), validList[0]);
          } else {
            match = list[0];
          }
        }
        if (!match && list.length > 0 && !showPropSelector) {
          match = list[0];
        }
        if (match && Number.isFinite(match.targetPerNight) && match.targetPerNight > 0) {
          rawPerNight = match.targetPerNight;
          rawTotal = Number.isFinite(match.targetTotal) ? match.targetTotal : (match.targetPerNight * detectedNights);
          ownPricePerNight = Number.isFinite(match.ownPricePerNight) ? Math.round(match.ownPricePerNight) : null;
          floorMin = Number.isFinite(match.floorMinPerNight) ? Math.ceil(match.floorMinPerNight) : null;
          noCompetitors = Boolean(match.noCompetitors);
          rankClamped = Boolean(match.rankClamped);
          prevRankPrice = Number.isFinite(Number(match.prevRankPrice)) ? Number(match.prevRankPrice) : null;
          targetRankVal = Number.isInteger(Number(match.targetRank)) ? Number(match.targetRank) : 1;
          refCompKey = String(match.refCompKey || "");
          refCompName = String(match.refCompName || "");
          refCompPriceVal = Number.isFinite(match.refCompPriceVal) ? match.refCompPriceVal : null;
          refCompPricePerNight = Number.isFinite(match.refCompPricePerNight) ? match.refCompPricePerNight : null;
          appliedMargin = Number.isFinite(match.appliedMargin) ? match.appliedMargin : null;
          marginMode2N = match.marginMode2N === "per_stay" ? "per_stay" : "per_night";
          usedOriginalPrice = Boolean(match.usedOriginalPrice);
          isNearbyRef = Boolean(match.isNearbyRef);
          nearbyDistanceKm = Number.isFinite(Number(match.nearbyDistanceKm)) ? Number(match.nearbyDistanceKm) : null;
          nearbyRadiusKm = Number.isFinite(Number(match.nearbyRadiusKm)) ? Number(match.nearbyRadiusKm) : null;
          nearbyPoolSize = Number.isInteger(Number(match.nearbyPoolSize)) ? Number(match.nearbyPoolSize) : 0;
        } else if (validRec.fallbackSuggested && Number.isFinite(validRec.fallbackSuggested.targetPerNight)) {
          rawPerNight = validRec.fallbackSuggested.targetPerNight;
          rawTotal = Number.isFinite(validRec.fallbackSuggested.targetTotal)
            ? validRec.fallbackSuggested.targetTotal
            : (rawPerNight * detectedNights);
          floorMin = Number.isFinite(validRec.fallbackSuggested.floorMinPerNight)
            ? Math.ceil(validRec.fallbackSuggested.floorMinPerNight)
            : null;
          isFallback = true;
          noCompetitors = Boolean(validRec.fallbackSuggested.noCompetitors);
          rankClamped = Boolean(validRec.fallbackSuggested.rankClamped);
          prevRankPrice = Number.isFinite(Number(validRec.fallbackSuggested.prevRankPrice)) ? Number(validRec.fallbackSuggested.prevRankPrice) : null;
          targetRankVal = Number.isInteger(Number(validRec.fallbackSuggested.targetRank)) ? Number(validRec.fallbackSuggested.targetRank) : 1;
          refCompKey = String(validRec.fallbackSuggested.refCompKey || "");
          refCompName = String(validRec.fallbackSuggested.refCompName || "");
          refCompPriceVal = Number.isFinite(validRec.fallbackSuggested.refCompPriceVal) ? validRec.fallbackSuggested.refCompPriceVal : null;
          refCompPricePerNight = Number.isFinite(validRec.fallbackSuggested.refCompPricePerNight) ? validRec.fallbackSuggested.refCompPricePerNight : null;
          appliedMargin = Number.isFinite(validRec.fallbackSuggested.appliedMargin) ? validRec.fallbackSuggested.appliedMargin : null;
          marginMode2N = validRec.fallbackSuggested.marginMode2N === "per_stay" ? "per_stay" : "per_night";
          usedOriginalPrice = Boolean(validRec.fallbackSuggested.usedOriginalPrice);
          isNearbyRef = Boolean(validRec.fallbackSuggested.isNearbyRef);
          nearbyDistanceKm = Number.isFinite(Number(validRec.fallbackSuggested.nearbyDistanceKm)) ? Number(validRec.fallbackSuggested.nearbyDistanceKm) : null;
          nearbyRadiusKm = Number.isFinite(Number(validRec.fallbackSuggested.nearbyRadiusKm)) ? Number(validRec.fallbackSuggested.nearbyRadiusKm) : null;
          nearbyPoolSize = Number.isInteger(Number(validRec.fallbackSuggested.nearbyPoolSize)) ? Number(validRec.fallbackSuggested.nearbyPoolSize) : 0;
        }
      }

      if (floorMin === null && representativeProp) {
        floorMin = Math.ceil(resolveEffectiveFloorRate(representativeProp, pt.adults, 1).staticPerNight);
      }

      let intVal = null;
      if (rawPerNight !== null && Number.isFinite(Number(rawPerNight))) {
        intVal = detectedNights >= 2 ? Math.floor(Number(rawTotal) / detectedNights) : Math.round(Number(rawPerNight));
        if (floorMin !== null) intVal = Math.max(floorMin, intVal);
      }

      const isDerivedNow = pt.adults < effectiveMinCompPax;
      if (!isDerivedNow && intVal !== null) compFilledCount++;

      let n1Day1 = null;
      let n1Day2 = null;
      if (detectedNights === 2 && detectedDestKey && day1Date && day2Date) {
        const k1Prop = chosenPropKey ? ref1nCache[`${detectedDestKey}|${day1Date}|a:${pt.adults}|p:${chosenPropKey}`] : null;
        const k1Fb = ref1nCache[`${detectedDestKey}|${day1Date}|a:${pt.adults}|fb`];
        const k2Prop = chosenPropKey ? ref1nCache[`${detectedDestKey}|${day2Date}|a:${pt.adults}|p:${chosenPropKey}`] : null;
        const k2Fb = ref1nCache[`${detectedDestKey}|${day2Date}|a:${pt.adults}|fb`];
        n1Day1 = Number.isFinite(k1Prop?.rate) ? k1Prop.rate : (Number.isFinite(k1Fb?.rate) ? k1Fb.rate : null);
        n1Day2 = Number.isFinite(k2Prop?.rate) ? k2Prop.rate : (Number.isFinite(k2Fb?.rate) ? k2Fb.rate : null);
      }

      baseRows.push({
        tabId: pt.tabId,
        adults: pt.adults,
        rawPerNight: intVal,
        rawTotal,
        ownPricePerNight,
        allOwnPricesPerNight,
        floorMin,
        isFallback,
        noCompetitors,
        rankClamped,
        prevRankPrice,
        targetRank: targetRankVal,
        refCompKey,
        refCompName,
        refCompPriceVal,
        refCompPricePerNight,
        appliedMargin,
        marginMode2N,
        usedOriginalPrice,
        isNearbyRef,
        nearbyDistanceKm,
        nearbyRadiusKm,
        nearbyPoolSize,
        isDerivedRow: isDerivedNow,
        n1Day1,
        n1Day2,
        topCompetitors: Array.isArray(validRec?.topCompetitors) ? validRec.topCompetitors : [],
        discardSummary: validRec?.discardSummary || null
      });
    }

    const competitiveTotal = baseRows.filter(r => !r.isDerivedRow).length;
    const missingRows = baseRows.filter(r => !r.isDerivedRow && r.rawPerNight === null);
    const missingAdults = missingRows.map(r => r.adults);
    const missingTabIds = missingRows.map(r => r.tabId).filter(id => Number.isInteger(id));

    // Añadir escalones derivados en cascada (< effectiveMinCompPax hasta 2p) sin exigir carga de esas pestañas
    let derivedCount = baseRows.filter(r => r.isDerivedRow).length;
    if (effectiveMinCompPax > 2) {
      derivedRangeLabel = effectiveMinCompPax === 3 ? "2p" : `${effectiveMinCompPax - 1}p→2p`;
      const startDerived = Math.min(effectiveMinCompPax - 1, (baseRows[baseRows.length - 1]?.adults || effectiveMinCompPax) - 1);
      for (let a = startDerived; a >= 2; a--) {
        if (seenAdults.has(a) || ignoredPaxSet.has(a)) continue;
        seenAdults.add(a);

        const dTab = derivedTabByAdults.get(a) || null;
        let ownPricePerNight = null;
        let allOwnPricesPerNight = [];
        let floorMin = representativeProp ? Math.ceil(resolveEffectiveFloorRate(representativeProp, a, 1).staticPerNight) : null;

        // Si el usuario cargó manualmente esa pestaña en la misma fecha y sin error, aprovechar sus precios publicados para el color verde
        if (dTab && !dTab.discarded && dTab.status !== "loading") {
          const dRec = tabsCache[String(dTab.id)];
          if (dRec && !dRec.pageError && dRec.checkin === leadIn && dRec.checkout === leadOut && dRec.adults === a) {
            const dList = Array.isArray(dRec.suggestedPrices) ? dRec.suggestedPrices : [];
            allOwnPricesPerNight = dList
              .filter(sp => Number.isFinite(sp.ownPricePerNight))
              .map(sp => Math.round(sp.ownPricePerNight));
            const dMatch = showPropSelector
              ? (chosenProp ? dList.find(sp => sp.propName === chosenProp) : dList[0])
              : dList[0];
            if (dMatch && Number.isFinite(dMatch.ownPricePerNight)) {
              ownPricePerNight = Math.round(dMatch.ownPricePerNight);
            }
            if (floorMin === null && dMatch && Number.isFinite(dMatch.floorMinPerNight)) {
              floorMin = Math.ceil(dMatch.floorMinPerNight);
            }
          }
        }

        let dN1Day1 = null;
        let dN1Day2 = null;
        if (detectedNights === 2 && detectedDestKey && day1Date && day2Date) {
          const dk1Prop = chosenPropKey ? ref1nCache[`${detectedDestKey}|${day1Date}|a:${a}|p:${chosenPropKey}`] : null;
          const dk1Fb = ref1nCache[`${detectedDestKey}|${day1Date}|a:${a}|fb`];
          const dk2Prop = chosenPropKey ? ref1nCache[`${detectedDestKey}|${day2Date}|a:${a}|p:${chosenPropKey}`] : null;
          const dk2Fb = ref1nCache[`${detectedDestKey}|${day2Date}|a:${a}|fb`];
          dN1Day1 = Number.isFinite(dk1Prop?.rate) ? dk1Prop.rate : (Number.isFinite(dk1Fb?.rate) ? dk1Fb.rate : null);
          dN1Day2 = Number.isFinite(dk2Prop?.rate) ? dk2Prop.rate : (Number.isFinite(dk2Fb?.rate) ? dk2Fb.rate : null);
        }

        baseRows.push({
          tabId: dTab ? dTab.id : null,
          adults: a,
          rawPerNight: null,
          rawTotal: null,
          ownPricePerNight,
          allOwnPricesPerNight,
          floorMin,
          isFallback: false,
          isDerivedRow: true,
          n1Day1: dN1Day1,
          n1Day2: dN1Day2,
          topCompetitors: [],
          discardSummary: null
        });
        derivedCount++;
      }
    }

    const maxA = baseRows[0].adults;
    const minA = baseRows[baseRows.length - 1].adults;
    const rangeLabel = maxA === minA ? `${maxA}p` : `${maxA}p→${minA}p`;

    if (zoneRegisteredProps.length === 0 && availableProps.length === 0) {
      return {
        ok: false,
        reason: "no_zone_properties",
        zoneName: groupTitle,
        rangeLabel,
        nights: detectedNights,
        availableProps: []
      };
    }

    if (compFilledCount === 0) {
      return {
        ok: false,
        reason: "no_data",
        rangeLabel,
        nights: detectedNights,
        day1Label,
        day2Label,
        filledCount: 0,
        totalRows: competitiveTotal,
        competitiveCount: competitiveTotal,
        derivedCount,
        derivedTabCount: derivedTabs.length,
        derivedRangeLabel,
        minCompPax: effectiveMinCompPax,
        missingAdults,
        missingTabIds,
        showPropSelector,
        isGlobalZoneCopy,
        availableProps
      };
    }

    if (missingAdults.length > 0) {
      return {
        ok: false,
        reason: "incomplete_prices",
        rangeLabel,
        nights: detectedNights,
        day1Label,
        day2Label,
        filledCount: compFilledCount,
        totalRows: competitiveTotal,
        competitiveCount: competitiveTotal,
        derivedCount,
        derivedTabCount: derivedTabs.length,
        derivedRangeLabel,
        minCompPax: effectiveMinCompPax,
        missingAdults,
        missingTabIds,
        selectedProp: showPropSelector ? chosenProp : "",
        showPropSelector,
        isGlobalZoneCopy,
        availableProps
      };
    }

    // Detectar y suavizar bloques de competidor con tarifa plana en múltiples Pax (Opción A)
    const smoothFlatEnabled = catCfg.smoothFlatCompetitorEnabled !== false;
    const flatRes = detectAndSmoothFlatCompetitorRows(baseRows, detectedNights, smoothFlatEnabled, effectiveMinCompPax);
    const flatCompInfo = flatRes.flatCompInfo;
    const effectiveBaseRows = flatRes.rows;

    // Construir columnas coherentes (1N o Día 1 / Día 2 para 2N) con derivación en cascada (-1€) para < effectiveMinCompPax
    let activeColumnRows;
    let day1Coherent = null;
    let day2Coherent = null;
    let hasDifferentDayRates = false;
    let capInfo = null;
    let hasAny1NCacheForStay = false;
    let day1Has1NCache = false;
    let day2Has1NCache = false;

    if (detectedNights === 2) {
      const d1Raw = [];
      const d2Raw = [];
      for (const r of effectiveBaseRows) {
        if (r.isDerivedRow || r.adults < effectiveMinCompPax) {
          d1Raw.push({ ...r, value: null, cappedBy1N: false });
          d2Raw.push({ ...r, value: null, cappedBy1N: false });
        } else {
          if (Number.isFinite(r.n1Day1) && r.n1Day1 > 0) day1Has1NCache = true;
          if (Number.isFinite(r.n1Day2) && r.n1Day2 > 0) day2Has1NCache = true;
          if (day1Has1NCache || day2Has1NCache) hasAny1NCacheForStay = true;
          const pair = resolveTwoNightDayRates(r.rawTotal, r.rawPerNight, r.n1Day1, r.n1Day2, r.floorMin, copy1NCapMode);
          const isImportantCapEvt = (pair.cappedBy1N || pair.bypassed1NCap || pair.capReason === "within_1n") && Number.isFinite(pair.sum1N);
          const capPriority = (reason) => {
            if (reason === "anomaly_bypassed") return 4;
            if (reason === "strict_capped" || reason === "auto_capped") return 3;
            if (reason === "off_bypassed") return 2;
            if (reason === "within_1n") return 1;
            return 0;
          };
          if (isImportantCapEvt && (!capInfo || capPriority(pair.capReason) > capPriority(capInfo.capReason))) {
            capInfo = {
              adults: r.adults,
              raw2NTotal: pair.raw2NTotal,
              sum1N: pair.sum1N,
              isStrictApplied: Boolean(pair.cappedBy1N),
              capMode: copy1NCapMode,
              capReason: pair.capReason || "none",
              capScope: pair.capScope || "none",
              cappedNightRate: Number.isFinite(pair.cappedNightRate) ? pair.cappedNightRate : null,
              uniformNightRate: Number.isFinite(pair.uniformNightRate) ? pair.uniformNightRate : null,
              excessPct: pair.excessPct || 0
            };
          }
          d1Raw.push({ ...r, value: pair.day1, cappedBy1N: pair.cappedBy1N, rankClamped: (pair.cappedBy1N && pair.day1 < r.rawPerNight) ? false : r.rankClamped });
          d2Raw.push({ ...r, value: pair.day2, cappedBy1N: pair.cappedBy1N, rankClamped: (pair.cappedBy1N && pair.day2 < r.rawPerNight) ? false : r.rankClamped });
        }
      }
      day1Coherent = enforce1NCeilingAfterHierarchy(
        applyHierarchyAndCascade(d1Raw, effectiveMinCompPax, effectiveCascadeStep),
        "day1",
        effectiveMinCompPax,
        effectiveCascadeStep,
        copy1NCapMode
      );
      day2Coherent = enforce1NCeilingAfterHierarchy(
        applyHierarchyAndCascade(d2Raw, effectiveMinCompPax, effectiveCascadeStep),
        "day2",
        effectiveMinCompPax,
        effectiveCascadeStep,
        copy1NCapMode
      );
      hasDifferentDayRates = day1Coherent.some((r, idx) => r.value !== day2Coherent[idx].value);
      activeColumnRows = Number(copyDayIndex) === 1 ? day2Coherent : day1Coherent;
    } else {
      const singleRaw = effectiveBaseRows.map(r => ({ ...r, value: (r.isDerivedRow || r.adults < effectiveMinCompPax) ? null : r.rawPerNight }));
      activeColumnRows = applyHierarchyAndCascade(singleRaw, effectiveMinCompPax, effectiveCascadeStep);

      // Actualizar caché 1N serializado bajo runSessionWriteMutex incluyendo todos los escalones coherentes (suelos/elevados/derivados)
      const hasRealCompFor1N = activeColumnRows.some(
        cr => cr && !cr.noCompetitors && cr.adults >= effectiveMinCompPax && cr.value !== null && Number.isFinite(cr.value)
      );
      if (detectedDestKey && day1Date && hasRealCompFor1N) {
        const refWriteZoneKey = activeZKey || normalizeZoneRuleKey(groupTitle);
        await runSessionWriteMutex(async () => {
          const freshRef1n = await readSessionObj(SESSION_KEYS.REF1N);
          pruneFlatSessionMap(freshRef1n, nowMs, 900);
          for (const cr of activeColumnRows) {
            if (cr.value === null || !Number.isFinite(cr.value)) continue;
            const entryMeta = {
              rate: cr.value,
              rawRate: Number.isFinite(cr.rawPerNight) ? cr.rawPerNight : cr.value,
              zoneKey: refWriteZoneKey,
              fromNoCompetitors: Boolean(cr.noCompetitors),
              coherent: true,
              updatedAt: nowMs
            };
            if (isGlobalZoneCopy) {
              for (const pName of availableProps) {
                const pk = normalizeTextAscii(pName);
                if (pk) {
                  freshRef1n[`${detectedDestKey}|${day1Date}|a:${cr.adults}|p:${pk}`] = { ...entryMeta };
                }
              }
            } else if (chosenPropKey) {
              freshRef1n[`${detectedDestKey}|${day1Date}|a:${cr.adults}|p:${chosenPropKey}`] = { ...entryMeta };
            }
            freshRef1n[`${detectedDestKey}|${day1Date}|a:${cr.adults}|fb`] = { ...entryMeta };
          }
          await writeSessionObj(SESSION_KEYS.REF1N, freshRef1n);
        });
      }
    }

    const highlightGreen = catCfg.copyHighlightUnchangedEnabled !== false;

    const computeRowUnchanged = (r) => {
      if (!r || r.isFallback || r.value === null || !Number.isFinite(r.value)) return false;
      if (isGlobalZoneCopy) {
        const allOwn = Array.isArray(r.allOwnPricesPerNight) ? r.allOwnPricesPerNight : [];
        return allOwn.length > 0 && allOwn.every(p => p === r.value);
      }
      return r.ownPricePerNight !== null && r.value === r.ownPricePerNight;
    };

    const finalRows = activeColumnRows.map(r => {
      const unchanged = computeRowUnchanged(r);
      return {
        tabId: r.tabId,
        adults: r.adults,
        value: r.value,
        isFallback: r.isFallback,
        isUnchanged: unchanged,
        cappedBy1N: Boolean(r.cappedBy1N),
        hierarchyAdjusted: Boolean(r.hierarchyAdjusted),
        derivedByCascade: Boolean(r.derivedByCascade),
        flatCompSmoothed: Boolean(r.flatCompSmoothed),
        usedOriginalPrice: Boolean(r.usedOriginalPrice),
        isNearbyRef: Boolean(r.isNearbyRef),
        nearbyDistanceKm: Number.isFinite(Number(r.nearbyDistanceKm)) ? Number(r.nearbyDistanceKm) : null,
        nearbyRadiusKm: Number.isFinite(Number(r.nearbyRadiusKm)) ? Number(r.nearbyRadiusKm) : null,
        nearbyPoolSize: Number.isInteger(Number(r.nearbyPoolSize)) ? Number(r.nearbyPoolSize) : 0,
        liftedFromLowerMarket: Boolean(r.liftedFromLowerMarket),
        extrapolatedStep: Number.isFinite(Number(r.extrapolatedStep)) ? Number(r.extrapolatedStep) : null,
        rankClamped: Boolean(r.rankClamped),
        prevRankPrice: Number.isFinite(Number(r.prevRankPrice)) ? Number(r.prevRankPrice) : null,
        targetRank: Number.isInteger(Number(r.targetRank)) ? Number(r.targetRank) : 1,
        hasAnomaly: false
      };
    });

    const formattedRows = finalRows.map(r => ({
      text: formatDecimalNumberString(r.value, catCfg.decimalSeparator, uiLang),
      isUnchanged: Boolean(highlightGreen && r.isUnchanged)
    }));
    const clipboardText = formattedRows.map(r => r.text).join("\n");
    const unchangedCount = formattedRows.filter(r => r.isUnchanged).length;
    const clipboardHtml = highlightGreen ? buildRichPriceClipboardHtml(formattedRows) : "";

    const formatPreviewLine = (list) => (list || [])
      .filter(r => r && r.value !== null && Number.isFinite(r.value))
      .map(r => `${r.adults}p: ${formatDecimalNumberString(r.value, catCfg.decimalSeparator, uiLang)}`)
      .join(" · ");
    const day1Preview = formatPreviewLine(detectedNights === 2 ? day1Coherent : finalRows);
    const day2Preview = detectedNights === 2 ? formatPreviewLine(day2Coherent) : "";

    const holCtx = await resolveGroupHolidayContext(groupId, allBookingTabs);
    const activeDateForCheck = detectedNights === 2 && Number(copyDayIndex) === 1 && day2Date ? day2Date : day1Date;
    const activeLeadRow = finalRows[0] || null;
    const activeLeadRate = activeLeadRow && Number.isFinite(activeLeadRow.value) ? activeLeadRow.value : null;
    const dayHolObj = activeDateForCheck && holCtx.countryCode
      ? getHolidayForISO(activeDateForCheck, holCtx.countryCode, getResolvedUiLang())
      : null;
    const isDayHoliday = Boolean(dayHolObj);

    const buildPaxRateMap = (rowsArr) => {
      const m = Object.create(null);
      (rowsArr || []).forEach(r => {
        if (r && Number.isInteger(r.adults) && r.adults >= effectiveMinCompPax && Number.isFinite(r.value) && r.value > 0) {
          m[String(r.adults)] = Math.round(r.value);
        }
      });
      return m;
    };
    const activeRatesByPax = buildPaxRateMap(activeColumnRows);
    const noCompPaxList = (activeColumnRows || []).filter(r => r && r.noCompetitors && r.adults >= effectiveMinCompPax).map(r => r.adults);
    const allNoCompFloor = noCompPaxList.length > 0 && noCompPaxList.length === (activeColumnRows || []).filter(r => r && r.adults >= effectiveMinCompPax).length;
    let noCompGapInfo = null;
    if (!allNoCompFloor && noCompPaxList.length > 0) {
      const sortedNoComp = [...new Set(noCompPaxList)].sort((a, b) => b - a);
      let isContiguous = sortedNoComp.length > 1;
      for (let idx = 1; idx < sortedNoComp.length; idx++) {
        if (sortedNoComp[idx - 1] - sortedNoComp[idx] !== 1) {
          isContiguous = false;
          break;
        }
      }
      const gapRangeLabel = sortedNoComp.length === 1
        ? `${sortedNoComp[0]}p`
        : (isContiguous
            ? `${sortedNoComp[0]}p→${sortedNoComp[sortedNoComp.length - 1]}p`
            : sortedNoComp.map(a => `${a}p`).join(", "));
      noCompGapInfo = { paxList: sortedNoComp, rangeLabel: gapRangeLabel };
    }

    let leadHolidayMarketInsight = "";
    for (const pt of sortedReqDesc) {
      const rec = tabsCache[String(pt.tabId)];
      if (rec && rec.holidayMarketInsight) {
        leadHolidayMarketInsight = rec.holidayMarketInsight;
        break;
      }
    }

    if (detectedDestKey && day1Date && activeLeadRate !== null && !allNoCompFloor) {
      const recMap = Object.assign(Object.create(null), datePricesMap || {});
      const d1RowsSrc = (detectedNights === 2 && Array.isArray(day1Coherent)) ? day1Coherent : activeColumnRows;
      const d1Val = (d1RowsSrc && d1RowsSrc[0]?.value) ? d1RowsSrc[0].value : activeLeadRate;
      const d1Hol = holCtx.countryCode ? getHolidayForISO(day1Date, holCtx.countryCode, getResolvedUiLang()) : null;
      recMap[`${detectedDestKey}|${day1Date}`] = {
        leadRate: d1Val,
        ratesByPax: buildPaxRateMap(d1RowsSrc),
        adults: activeLeadRow.adults,
        dayOfWeek: getIsoDayOfWeekUtc(day1Date),
        isHoliday: Boolean(d1Hol),
        holidayName: d1Hol ? d1Hol.name : "",
        updatedAt: nowMs
      };
      if (detectedNights === 2 && day2Date && day2Coherent && day2Coherent[0]?.value) {
        const d2Hol = holCtx.countryCode ? getHolidayForISO(day2Date, holCtx.countryCode, getResolvedUiLang()) : null;
        recMap[`${detectedDestKey}|${day2Date}`] = {
          leadRate: day2Coherent[0].value,
          ratesByPax: buildPaxRateMap(day2Coherent),
          adults: activeLeadRow.adults,
          dayOfWeek: getIsoDayOfWeekUtc(day2Date),
          isHoliday: Boolean(d2Hol),
          holidayName: d2Hol ? d2Hol.name : "",
          updatedAt: nowMs
        };
      }
      datePricesMap = recMap;
      runSessionWriteMutex(async () => {
        const freshDp = await readSessionObj(SESSION_KEYS.DATE_PRICES);
        pruneFlatSessionMap(freshDp, nowMs, 400);
        freshDp[`${detectedDestKey}|${day1Date}`] = recMap[`${detectedDestKey}|${day1Date}`];
        if (detectedNights === 2 && day2Date && recMap[`${detectedDestKey}|${day2Date}`]) {
          freshDp[`${detectedDestKey}|${day2Date}`] = recMap[`${detectedDestKey}|${day2Date}`];
        }
        await writeSessionObj(SESSION_KEYS.DATE_PRICES, freshDp);
      }).catch(() => {});
    }

    let priceAnomaly = null;
    const copyCurrency = normalizeCurrencyCode(catCfg?.currency, DEFAULT_BASE_CURRENCY);
    if (allNoCompFloor) {
      const leadFmt = formatMoneyAmount(activeLeadRate, copyCurrency);
      priceAnomaly = {
        kind: "all_floor_no_comp",
        severity: "warn",
        pctDelta: 0,
        inspectDateIso: activeDateForCheck,
        inspectNights: 2,
        message: t(
          "anomalyAllFloorNoComp",
          `🚨 Sin competidores rentables (usando tarifa suelo ${leadFmt}) — revisa disponibilidad en 2N / MinLOS`,
          { rate: leadFmt }
        )
      };
    } else {
      priceAnomaly = evaluatePriceDateAnomaly(
        datePricesMap,
        detectedDestKey,
        activeDateForCheck,
        activeLeadRate,
        isDayHoliday,
        dayHolObj ? dayHolObj.name : "",
        activeRatesByPax,
        copyCurrency,
        uiLang
      );
    }

    const anomAffectedPax = Number.isInteger(Number(priceAnomaly?.affectedPax)) ? Number(priceAnomaly.affectedPax) : null;
    for (const r of finalRows) {
      if (anomAffectedPax !== null && r.adults === anomAffectedPax) {
        r.hasAnomaly = true;
      }
    }

    const tabSignalsByPax = Object.create(null);
    for (const r of finalRows) {
      if (r.flatCompSmoothed || r.hasAnomaly) {
        tabSignalsByPax[String(r.adults)] = {
          flatComp: Boolean(r.flatCompSmoothed),
          anomaly: Boolean(r.hasAnomaly)
        };
      }
    }
    const hasAnyTabSignals = Object.keys(tabSignalsByPax).length > 0;

    let copyModeTag = "[1N]";
    if (detectedNights === 2) {
      if (capInfo && capInfo.capReason === "auto_capped") {
        copyModeTag = capInfo.capScope === "total_sum" ? "[1N:Auto-cap]" : "[2N≤1N:Ajuste noche]";
      } else if (capInfo && capInfo.capReason === "strict_capped") {
        copyModeTag = capInfo.capScope === "total_sum" ? "[1N:Estricto]" : "[2N≤1N:Ajuste noche]";
      } else if (capInfo && capInfo.capReason === "anomaly_bypassed") {
        copyModeTag = `[2N:Anomalía +${capInfo.excessPct || 0}% vs 1N]`;
      } else if (capInfo && capInfo.capReason === "off_bypassed") {
        copyModeTag = "[2N:OFF vs 1N]";
      } else if (!hasAny1NCacheForStay) {
        copyModeTag = "[2N sin ref 1N]";
      } else {
        copyModeTag = "[2N ≤ 1N]";
      }
    }
    const nearbyRows = finalRows.filter(r => r.isNearbyRef && Number.isFinite(r.nearbyDistanceKm));
    const nearbyLogSuffix = nearbyRows.length > 0
      ? ` · 📍 ref. cercana (${formatDecimalNumberString(nearbyRows[0].nearbyDistanceKm, catCfg.decimalSeparator, uiLang)} km)`
      : "";
    const copyGapLogSuffix = noCompGapInfo ? ` · sin comp. ${noCompGapInfo.rangeLabel}` : "";
    const copyFlatLogSuffix = (flatCompInfo && flatCompInfo.applied)
      ? ` · 🛡️ tarifa plana ${flatCompInfo.rangeLabel} (-1)`
      : "";
    if (flatCompInfo && flatCompInfo.applied && Array.isArray(activeColumnRows)) {
      const syncedPrices = Object.create(null);
      for (const r of activeColumnRows) {
        if (r && r.flatCompSmoothed && Number.isFinite(r.value)) {
          syncedPrices[String(r.adults)] = r.value;
        }
      }
      flatCompInfo.smoothedPricesByPax = syncedPrices;
      flatCompInfo.checkin = leadIn || "";
      flatCompInfo.checkout = leadOut || "";
      flatCompInfo.nights = detectedNights;
    }
    broadcastFlatCompHighlightToGroup(
      groupId,
      flatCompInfo && flatCompInfo.applied ? flatCompInfo : null,
      hasAnyTabSignals ? tabSignalsByPax : null
    ).catch(() => {});

    const copyLogTag = activeLeadRow && activeLeadRate !== null
      ? ` · líder ${activeLeadRow.adults}p: ${formatMoneyAmount(activeLeadRate, copyCurrency)} ${copyModeTag}${nearbyLogSuffix}${copyGapLogSuffix}${copyFlatLogSuffix}`
      : "";

    const ref1NCoverage = detectedNights === 2
      ? {
          day1: day1Has1NCache,
          day2: day2Has1NCache,
          coveredDays: (day1Has1NCache ? 1 : 0) + (day2Has1NCache ? 1 : 0),
          totalDays: 2
        }
      : null;

    const copyFilterParity = catCfg.filterParityAlertsEnabled
      ? computeGroupFilterParity(allBookingTabs, effectiveMinCompPax, ignoredPaxSet)
      : { ok: true, hasMismatch: false, mismatchedTabs: [], mismatchCount: 0, summaryText: "" };
    const existingOwnNameSet = new Set((catCfg.items || []).map(it => normalizeTextAscii(it.name)).filter(Boolean));
    const copySugOwnMap = Object.create(null);
    if (catCfg.suggestedOwnAlertsEnabled) {
      for (const pt of sortedReqDesc) {
        const rec = tabsCache[String(pt.tabId)];
        if (!rec) continue;
        (rec.suggestedOwnCandidates || []).forEach(c => {
          if (!c || !c.cleanKey) return;
          const sk = `${rec.destKey || ""}|${c.cleanKey}`;
          if (dismissedSuggestedOwnKeys.has(sk) || existingOwnNameSet.has(normalizeTextAscii(c.name))) return;
          const prev = copySugOwnMap[c.cleanKey];
          if (!prev || (Number.isInteger(c.rank) && (!Number.isInteger(prev.rank) || c.rank < prev.rank))) {
            copySugOwnMap[c.cleanKey] = { ...c, destKey: rec.destKey || "", tabId: pt.tabId };
          }
        });
      }
    }
    const copySugOwnCandidates = Object.values(copySugOwnMap).sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));

    const inspectorByPax = Object.create(null);
    for (const r of activeColumnRows) {
      if (!r || !Number.isInteger(r.adults)) continue;
      inspectorByPax[String(r.adults)] = {
        pax: r.adults,
        tabId: Number.isInteger(Number(r.tabId)) ? Number(r.tabId) : null,
        isDerived: Boolean(r.derivedByCascade || r.isDerivedRow),
        noCompetitors: Boolean(r.noCompetitors),
        liftedFromLowerMarket: Boolean(r.liftedFromLowerMarket),
        extrapolatedStep: Number.isFinite(Number(r.extrapolatedStep)) ? Number(r.extrapolatedStep) : null,
        flatCompSmoothed: Boolean(r.flatCompSmoothed),
        rankClamped: Boolean(r.rankClamped),
        targetRank: Number.isInteger(Number(r.targetRank)) ? Number(r.targetRank) : 1,
        prevRankPrice: Number.isFinite(Number(r.prevRankPrice)) ? Number(r.prevRankPrice) : null,
        cappedBy1N: Boolean(r.cappedBy1N),
        hierarchyAdjusted: Boolean(r.hierarchyAdjusted),
        usedOriginalPrice: Boolean(r.usedOriginalPrice),
        isNearbyRef: Boolean(r.isNearbyRef),
        nearbyDistanceKm: Number.isFinite(Number(r.nearbyDistanceKm)) ? Number(r.nearbyDistanceKm) : null,
        floorMin: Number.isFinite(Number(r.floorMin)) ? Number(r.floorMin) : null,
        hitFloor: Boolean(Number.isFinite(Number(r.floorMin)) && Number.isFinite(Number(r.value)) && r.value <= r.floorMin),
        appliedMargin: Number.isFinite(Number(r.appliedMargin)) ? Number(r.appliedMargin) : null,
        refCompName: String(r.refCompName || ""),
        refCompKey: String(r.refCompKey || ""),
        refCompPricePerNight: Number.isFinite(Number(r.refCompPricePerNight)) ? Number(r.refCompPricePerNight) : null,
        topCompetitors: Array.isArray(r.topCompetitors) ? r.topCompetitors : [],
        discardSummary: r.discardSummary || null
      };
    }

    const ownAvailability = computeGroupOwnAvailabilitySummary(groupTitle, allBookingTabs, tabsCache, availCacheCopy, catCfg, holCtx?.countryCode || "");

    return {
      ok: true,
      zoneName: groupTitle,
      ownAvailability,
      inspectorByPax,
      ref1NCoverage,
      filterParity: copyFilterParity,
      suggestedOwnCandidates: copySugOwnCandidates,
      currency: copyCurrency,
      decimalSeparator: catCfg.decimalSeparator || "auto",
      copy1NCapMode,
      strict1NCap,
      copyLogTag,
      noCompGapInfo,
      smoothFlatCompetitorEnabled: smoothFlatEnabled,
      flatCompInfo,
      missing1NBaseline: Boolean(detectedNights === 2 && !hasAny1NCacheForStay),
      night2Status: detectedNights === 2 ? getNight2UnlockStatus(groupId, leadIn, nowMs) : null,
      capInfo,
      holidayInfo: holCtx && holCtx.isHoliday ? { countryCode: holCtx.countryCode, label: holCtx.primaryLabel, emoji: holCtx.emoji || "🎉", themeKey: holCtx.themeKey || "default", marketInsight: leadHolidayMarketInsight } : null,
      missing1NDates: detectedNights === 2 && !hasAny1NCacheForStay ? [day1Date, day2Date].filter(Boolean) : [],
      priceAnomaly,
      rangeLabel,
      nights: detectedNights,
      checkin: leadIn,
      checkout: leadOut,
      day1Date,
      day2Date,
      day1Label,
      day2Label,
      day1Preview,
      day2Preview,
      copyDayIndex: detectedNights === 2 ? (Number(copyDayIndex) === 1 ? 1 : 0) : 0,
      hasDifferentDayRates,
      selectedProp: showPropSelector ? chosenProp : "",
      showPropSelector,
      isGlobalZoneCopy,
      availableProps,
      rows: finalRows,
      day1Rows: detectedNights === 2 && Array.isArray(day1Coherent)
        ? day1Coherent.filter(r => r && r.value !== null && Number.isFinite(r.value)).map(r => ({
            tabId: r.tabId,
            adults: r.adults,
            value: r.value,
            isUnchanged: computeRowUnchanged(r),
            cappedBy1N: Boolean(r.cappedBy1N),
            hierarchyAdjusted: Boolean(r.hierarchyAdjusted),
            derivedByCascade: Boolean(r.derivedByCascade),
            isFallback: Boolean(r.isFallback),
            flatCompSmoothed: Boolean(r.flatCompSmoothed),
            usedOriginalPrice: Boolean(r.usedOriginalPrice),
            isNearbyRef: Boolean(r.isNearbyRef),
            nearbyDistanceKm: Number.isFinite(Number(r.nearbyDistanceKm)) ? Number(r.nearbyDistanceKm) : null,
            rankClamped: Boolean(r.rankClamped),
            prevRankPrice: Number.isFinite(Number(r.prevRankPrice)) ? Number(r.prevRankPrice) : null,
            targetRank: Number.isInteger(Number(r.targetRank)) ? Number(r.targetRank) : 1,
            hasAnomaly: Boolean(anomAffectedPax !== null && r.adults === anomAffectedPax)
          }))
        : finalRows,
      day2Rows: detectedNights === 2 && Array.isArray(day2Coherent)
        ? day2Coherent.filter(r => r && r.value !== null && Number.isFinite(r.value)).map(r => ({
            tabId: r.tabId,
            adults: r.adults,
            value: r.value,
            isUnchanged: computeRowUnchanged(r),
            cappedBy1N: Boolean(r.cappedBy1N),
            hierarchyAdjusted: Boolean(r.hierarchyAdjusted),
            derivedByCascade: Boolean(r.derivedByCascade),
            isFallback: Boolean(r.isFallback),
            flatCompSmoothed: Boolean(r.flatCompSmoothed),
            usedOriginalPrice: Boolean(r.usedOriginalPrice),
            isNearbyRef: Boolean(r.isNearbyRef),
            nearbyDistanceKm: Number.isFinite(Number(r.nearbyDistanceKm)) ? Number(r.nearbyDistanceKm) : null,
            rankClamped: Boolean(r.rankClamped),
            prevRankPrice: Number.isFinite(Number(r.prevRankPrice)) ? Number(r.prevRankPrice) : null,
            targetRank: Number.isInteger(Number(r.targetRank)) ? Number(r.targetRank) : 1,
            hasAnomaly: Boolean(anomAffectedPax !== null && r.adults === anomAffectedPax)
          }))
        : [],
      filledCount: finalRows.length,
      totalRows: finalRows.length,
      competitiveCount: compFilledCount,
      derivedCount,
      derivedTabCount: derivedTabs.length,
      derivedRangeLabel,
      ignoredPax,
      ignoredTabCount: ignoredTabs.length,
      ignoredRangeLabel,
      minCompPax: effectiveMinCompPax,
      unchangedCount,
      highlightGreen,
      clipboardText,
      clipboardHtml
    };
  } catch (err) {
    recordPerfLog("ERR", "COPY_PRICES", `Error calculando precios a copiar: ${err.message}`);
    return { ok: false, reason: "error", error: formatUserFriendlyError(err) };
  }
}

// ============================================================================
// FUSIÓN Y LIMPIEZA 1-CLIC DE GRUPOS ABIERTOS DUPLICADOS EN FIREFOX (+ BÓVEDA)
// ============================================================================
async function deduplicateOpenTabGroups(targetAsciiKey = "") {
  const opName = t("opLockMergeDups", "Fusión de grupos duplicados");
  const lock = acquireOperationLock(opName, true);
  if (!lock.ok) {
    return { ok: false, busy: true, error: t("bgOpInProgress", `⚠️ Hay otra operación en curso (${lock.busyBy}). Espera a que termine.`, { busyBy: lock.busyBy }) };
  }
  const t0 = performance.now();
  try {
    await ensureI18nReady();
    await setStatusBadge("SYNC");

    const [openGroups, allTabs] = await Promise.all([
      browser.tabGroups.query({}),
      browser.tabs.query({})
    ]);
    const analysis = analyzeDuplicateGroups(openGroups, allTabs);
    const filterKey = normalizeTextAscii(targetAsciiKey || "");
    const targetClusters = filterKey
      ? analysis.clusters.filter(c => c.asciiKey === filterKey)
      : analysis.clusters;

    if (targetClusters.length === 0) {
      await setStatusBadge("OK");
      return { ok: true, mergedClusters: 0, msg: t("bgDedupNone", "✅ No se encontraron grupos abiertos duplicados.") };
    }

    await safeStorageSet({
      syncState: { active: true, current: 0, total: targetClusters.length, etaSec: 1, opLabel: t("opLblDedup", "🧹 Fusionando grupos"), msg: t("bgDedupRunning", "Fusionando grupos duplicados...") }
    });

    let mergedClusters = 0;
    let removedGroupsCount = 0;
    let movedUniqueTabs = 0;
    let closedRedundantTabs = 0;

    for (let cIdx = 0; cIdx < targetClusters.length; cIdx++) {
      const cluster = targetClusters[cIdx];
      const masterTabs = await browser.tabs.query({ groupId: cluster.masterGroupId });
      masterTabs.sort((a, b) => a.index - b.index);
      const masterWinId = cluster.masterWindowId ?? (masterTabs[0]?.windowId ?? null);
      const masterSearchCount = masterTabs.filter(t => isSearchResultsBookingUrl(t.url)).length;
      const seenFps = new Set(masterTabs.filter(t => t.url && isValidBookingUrl(t.url)).map(t => getTabFingerprint(t.url)));

      const tabsToMoveIds = [];
      const tabsToCloseIds = [];

      for (const extraGid of cluster.extraGroupIds) {
        const extraTabs = await browser.tabs.query({ groupId: extraGid });
        extraTabs.sort((a, b) => a.index - b.index);
        for (const t of extraTabs) {
          if (!t.url || !isValidBookingUrl(t.url)) {
            // N2: Nunca cerrar pestañas que no sean de Booking; trasladarlas intactas al grupo maestro
            tabsToMoveIds.push({ id: t.id, windowId: t.windowId });
            continue;
          }
          const fp = getTabFingerprint(t.url);
          const isHealthy = isSearchResultsBookingUrl(t.url);
          if ((isHealthy || masterSearchCount === 0) && !seenFps.has(fp)) {
            seenFps.add(fp);
            tabsToMoveIds.push({ id: t.id, windowId: t.windowId });
          } else {
            tabsToCloseIds.push(t.id);
          }
        }
        removedGroupsCount++;
      }

      for (const mt of tabsToMoveIds) {
        try {
          if (Number.isInteger(masterWinId) && mt.windowId !== masterWinId) {
            await browser.tabs.move(mt.id, { windowId: masterWinId, index: -1 });
          }
          await browser.tabs.group({ groupId: cluster.masterGroupId, tabIds: [mt.id] });
          movedUniqueTabs++;
        } catch {}
      }

      if (tabsToCloseIds.length > 0) {
        try {
          await browser.tabs.remove(tabsToCloseIds);
          closedRedundantTabs += tabsToCloseIds.length;
        } catch {
          for (const cid of tabsToCloseIds) {
            try {
              await browser.tabs.remove(cid);
              closedRedundantTabs++;
            } catch {}
          }
        }
      }

      try {
        const finalMasterTabs = await browser.tabs.query({ groupId: cluster.masterGroupId });
        finalMasterTabs.sort((a, b) => a.index - b.index);
        if (finalMasterTabs.length >= 2) {
          const startIdx = finalMasterTabs[0].index;
          const ordered = [...finalMasterTabs].sort((a, b) => {
            let na = NaN;
            let nb = NaN;
            try { na = Number(new URL(a.url).searchParams.get("group_adults")); } catch {}
            try { nb = Number(new URL(b.url).searchParams.get("group_adults")); } catch {}
            if (!Number.isFinite(na) && !Number.isFinite(nb)) return a.index - b.index;
            if (!Number.isFinite(na)) return 1;
            if (!Number.isFinite(nb)) return -1;
            if (na === nb) return a.index - b.index;
            return nb - na;
          });
          for (let pos = 0; pos < ordered.length; pos++) {
            await browser.tabs.move(ordered[pos].id, { index: startIdx + pos });
          }
        }
      } catch {}

      mergedClusters++;
      await safeStorageSet({
        syncState: { active: true, current: cIdx + 1, total: targetClusters.length, etaSec: 0, opLabel: t("opLblDedup", "🧹 Fusionando grupos"), msg: t("bgDedupRunning", "Fusionando grupos duplicados...") }
      });
    }

    try {
      const st = await browser.storage.local.get("savedGroupsVault");
      const rawVault = Object.assign(Object.create(null), st.savedGroupsVault || {});
      const targetAsciiSet = new Set(targetClusters.map(c => c.asciiKey));
      let vaultCleaned = false;
      for (const asciiK of targetAsciiSet) {
        const matchingKeys = Object.keys(rawVault).filter(k => normalizeTextAscii(rawVault[k]?.title || k) === asciiK);
        if (matchingKeys.length > 1) {
          const masterCluster = targetClusters.find(c => c.asciiKey === asciiK);
          const primaryKey = normalizeGroupKey(masterCluster?.title || rawVault[matchingKeys[0]].title);
          const mergedTabs = [];
          const fps = new Set();
          let bestDest = "";
          let bestColor = masterCluster?.color || "blue";
          for (const mk of matchingKeys) {
            const g = rawVault[mk];
            if (!bestDest && g?.searchDestination) bestDest = g.searchDestination;
            for (const tab of (g?.tabs || [])) {
              if (!tab?.url || !isValidBookingUrl(tab.url)) continue;
              const cleanU = cleanBookingUrlParams(tab.url);
              const fp = tab.fingerprint || getTabFingerprint(cleanU);
              if (!fps.has(fp)) {
                fps.add(fp);
                mergedTabs.push({ title: sanitizeTruncatedText(tab.title || "Booking.com", MAX_GROUP_TITLE_LEN), url: cleanU, fingerprint: fp });
              }
            }
            delete rawVault[mk];
          }
          if (mergedTabs.length > 0) {
            rawVault[primaryKey] = {
              title: sanitizeTruncatedText(masterCluster?.title || primaryKey, MAX_GROUP_TITLE_LEN),
              searchDestination: sanitizeTruncatedText(bestDest, MAX_GROUP_TITLE_LEN),
              color: normalizeFirefoxColor(bestColor),
              updatedAt: new Date().toISOString(),
              tabs: mergedTabs
            };
          }
          vaultCleaned = true;
        }
      }
      if (vaultCleaned) {
        await safeStorageSet({ savedGroupsVault: buildSortedVaultPreservingCase(rawVault) });
      }
    } catch {}

    const durationMs = performance.now() - t0;
    const msg = t("bgDedupDone", `🧹 ${mergedClusters} grupo(s) fusionado(s): ${removedGroupsCount} copia(s) eliminada(s), ${movedUniqueTabs} pestaña(s) única(s) rescatada(s) y ${closedRedundantTabs} repetida(s) cerrada(s).`, {
      clusters: mergedClusters,
      removed: removedGroupsCount,
      moved: movedUniqueTabs,
      closed: closedRedundantTabs
    });

    await safeStorageSet({ syncState: { active: false, current: mergedClusters, total: mergedClusters, msg } });
    releaseOperationLock(opName, lock.genId);
    await captureOpenGroupsToVault(false, false, false);
    await setStatusBadge("OK");
    recordPerfLog("PERF", "DEDUP_GROUPS", msg, durationMs);
    return { ok: true, mergedClusters, removedGroupsCount, movedUniqueTabs, closedRedundantTabs, msg };
  } catch (err) {
    await setStatusBadge("ERR");
    recordPerfLog("ERR", "DEDUP_GROUPS", `Error al fusionar grupos duplicados: ${err.message}`);
    const errTxt = formatUserFriendlyError(err);
    await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: `❌ ${errTxt}` } });
    return { ok: false, error: errTxt };
  } finally {
    releaseOperationLock(opName, lock.genId);
  }
}

// H2 (Auditoría de seguridad): Lista blanca estricta de acciones permitidas desde content.js (pestañas web de Booking.com)
const CONTENT_SCRIPT_ALLOWED_ACTIONS = new Set([
  "getTabGroupContext",
  "syncPageAvailabilitySnapshot",
  "catalogQuickUpsert",
  "catalogQuickUpdateColor",
  "catalogQuickUpdateMaxPax",
  "catalogQuickSetPaxRank",
  "catalogQuickToggleOriginalPrice",
  "catalogQuickToggleIgnoreCompetitor",
  "catalogQuickRemove",
  "disableTaggingMode",
  "switchBackTo2NFromHud",
  "jumpToDateFromHud",
  "focusGroupPaxTabFromHud",
  "cancelPendingCascadeFromHud",
  "pausePending2NGrace",
  "resumePending2NGrace",
  "cancelPendingAutoCopy",
  "openClipboardPermSettings",
  "propagateFiltersToGroup",
  "muteFilterPromptForGroup",
  "addKeywordFromPage",
  "setKeywordPickerMode",
  "dismissSuggestedOwnCandidate",
  "copyGroupPricesFromHud",
  "handleRestReminderAction",
  "reportHotelPageAvailability"
]);

browser.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // H2: Rechazar cualquier mensaje que no provenga de esta propia extensión
  if (!request || typeof request !== "object" || !sender || sender.id !== browser.runtime.id) {
    return false;
  }

  // H2: Si el remitente no es una página privilegiada moz-extension:// (fail-closed), aplicar lista blanca estricta + validación de URL Booking.com
  const senderUrl = String(sender.url || sender.tab?.url || "");
  const isExtensionPage = senderUrl.startsWith(browser.runtime.getURL(""));
  const isFromContentScript = !isExtensionPage;
  if (isFromContentScript) {
    if (sender?.tab && sender.frameId !== 0) {
      sendResponse({ ok: false, error: "Subframe messages are not permitted." });
      return false;
    }
    if (!CONTENT_SCRIPT_ALLOWED_ACTIONS.has(request.action)) {
      recordPerfLog("WARN", "SECURITY", `Acción privilegiada "${String(request.action || "")}" rechazada desde content script.`);
      sendResponse({ ok: false, error: "Forbidden action from content script." });
      return false;
    }
    if (!sender?.tab?.url || !isValidBookingUrl(sender.tab.url)) {
      recordPerfLog("WARN", "SECURITY", `Mensaje "${String(request.action || "")}" rechazado por origen de pestaña no válido.`);
      sendResponse({ ok: false, error: "Invalid sender tab." });
      return false;
    }
  }

  // v0.7.8: Liberación manual de bloqueo/syncState desde Autotest Local (solo páginas privilegiadas)
  if (request.action === "forceResetStuckSyncState") {
    (async () => {
      await ensureI18nReady();
      if (pending2NGrace) {
        pending2NGrace.cancelled = true;
        pending2NGrace.paused = false;
        pending2NGrace = null;
      }
      cancelRequested = false;
      activeOperationGenId++;
      activeOperationLock = null;
      pendingPostLoadGuards.clear();
      await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgResetLockDone", "🧹 Estado de cola restablecido desde Autotest.") } });
      recordPerfLog("WARN", "SELFTEST", "Bloqueo/cola MV3 restablecido manualmente desde Autotest Local.");
      sendResponse({ ok: true });
    })().catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  // v0.8.2: Autotest Local (8 verificaciones de salud + lectura en Booking.com)
  if (request.action === "runLocalSelfTest") {
    (async () => {
      const t0 = performance.now();
      await ensureI18nReady();
      const checks = [];

      // 1. Permisos sobre www.booking.com
      try {
        const hasHost = await browser.permissions.contains({ origins: ["https://www.booking.com/*"] });
        checks.push({
          id: "mv3_permissions",
          status: hasHost ? "ok" : "err",
          title: t("stCheckPermTitle", "Permiso en Booking.com"),
          detail: hasHost
            ? t("stCheckPermOk", "Acceso concedido a Booking.com")
            : t("stCheckPermErr", "Falta permiso de acceso en Booking.com"),
          fixAction: hasHost ? null : "request_host_perm"
        });
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check permisos: ${e.message}`);
        checks.push({ id: "mv3_permissions", status: "warn", title: t("stCheckPermTitle", "Permiso en Booking.com"), detail: formatUserFriendlyError(e, "stCheckPermErr", "Falta permiso de acceso en Booking.com"), fixAction: "request_host_perm" });
      }

      // 2. Espacio de almacenamiento local y límites de seguridad
      let allLocal = {};
      try {
        allLocal = await browser.storage.local.get(null);
        const bytes = new Blob([JSON.stringify(allLocal)]).size;
        const pct = Math.round((bytes / (5 * 1024 * 1024)) * 1000) / 10;
        const vaultObj = allLocal.savedGroupsVault && typeof allLocal.savedGroupsVault === "object" ? allLocal.savedGroupsVault : {};
        const catObj = normalizePropertiesCatalog(allLocal.propertiesCatalog);
        const undoArr = filterValidUndoSnapshots(Array.isArray(allLocal[UNDO_HISTORY_KEY]) ? allLocal[UNDO_HISTORY_KEY] : []);
        const grpCnt = Object.keys(vaultObj).length;
        const propCnt = catObj.items.length;
        const st = pct >= 85 ? "err" : (pct >= 65 ? "warn" : "ok");
        checks.push({
          id: "storage_local",
          status: st,
          title: t("stCheckQuotaTitle", "Espacio usado"),
          detail: t(
            "stCheckQuotaDetail",
            `Espacio usado: ${pct}% · ${grpCnt}/${MAX_IMPORT_GROUPS} grupos · ${propCnt}/${MAX_CATALOG_ITEMS} alojamientos · ${undoArr.length} pasos de deshacer`,
            {
              kb: (bytes / 1024).toFixed(1),
              pct,
              groups: grpCnt,
              maxGroups: MAX_IMPORT_GROUPS,
              props: propCnt,
              maxProps: MAX_CATALOG_ITEMS,
              undo: undoArr.length,
              maxUndo: MAX_UNDO_SNAPSHOTS
            }
          ),
          fixAction: st !== "ok" ? "open_manager" : null
        });
      } catch (e) {
        recordPerfLog("ERR", "SELFTEST", `Check almacenamiento: ${e.message}`);
        checks.push({ id: "storage_local", status: "err", title: t("stCheckQuotaTitle", "Espacio usado"), detail: formatUserFriendlyError(e), fixAction: "open_manager" });
      }

      // 3. Salud de memoria temporal de la sesión
      try {
        const hasSessionApi = Boolean(browser.storage && browser.storage.session);
        if (hasSessionApi) {
          const probeVal = String(Date.now());
          await browser.storage.session.set({ __brp_selftest__: probeVal });
          const readBack = await browser.storage.session.get("__brp_selftest__");
          await browser.storage.session.remove("__brp_selftest__");
          const probeOk = readBack.__brp_selftest__ === probeVal;
          const tabsCache = await readSessionObj(SESSION_KEYS.TABS);
          const ref1nCache = await readSessionObj(SESSION_KEYS.REF1N);
          checks.push({
            id: "storage_session",
            status: probeOk ? "ok" : "warn",
            title: t("stCheckSessionTitle", "Memoria temporal de la sesión"),
            detail: probeOk
              ? t("stCheckSessionOk", `Funcionando · ${Object.keys(tabsCache).length} pestañas leídas · ${Object.keys(ref1nCache).length} precios de 1 noche guardados`, {
                  tabs: Object.keys(tabsCache).length,
                  refs: Object.keys(ref1nCache).length
                })
              : t("stCheckSessionWarn", "La lectura temporal devolvió un dato distinto al esperado"),
            fixAction: null
          });
        } else {
          checks.push({
            id: "storage_session",
            status: "warn",
            title: t("stCheckSessionTitle", "Memoria temporal de la sesión"),
            detail: t("stCheckSessionNoApi", "Modo temporal no disponible; operando solo en esta sesión activa"),
            fixAction: null
          });
        }
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check memoria sesión: ${e.message}`);
        checks.push({ id: "storage_session", status: "warn", title: t("stCheckSessionTitle", "Memoria temporal de la sesión"), detail: formatUserFriendlyError(e), fixAction: null });
      }

      // 4. Integridad de Grupos guardados y Catálogo
      try {
        const vaultObj = allLocal.savedGroupsVault && typeof allLocal.savedGroupsVault === "object" ? allLocal.savedGroupsVault : {};
        let emptyGroups = 0;
        let degradedUrls = 0;
        let totalVaultTabs = 0;
        for (const g of Object.values(vaultObj)) {
          const gTabs = Array.isArray(g?.tabs) ? g.tabs : [];
          if (gTabs.length === 0) emptyGroups++;
          totalVaultTabs += gTabs.length;
          for (const tb of gTabs) {
            if (tb?.url && isValidBookingUrl(tb.url) && !isSearchResultsBookingUrl(tb.url)) {
              degradedUrls++;
            }
          }
        }
        const catObj = normalizePropertiesCatalog(allLocal.propertiesCatalog);
        const zRulesCount = Object.keys(catObj.zoneRules || {}).length;
        const issues = [];
        if (emptyGroups > 0) issues.push(t("stCheckVaultEmptyGrps", `${emptyGroups} grupo(s) vacío(s)`, { count: emptyGroups }));
        if (degradedUrls > 0) issues.push(t("stCheckVaultCityUrls", `${degradedUrls} enlace(s) sin fechas`, { count: degradedUrls }));
        checks.push({
          id: "vault_integrity",
          status: issues.length > 0 ? "warn" : "ok",
          title: t("stCheckVaultTitle", "Grupos guardados y Catálogo"),
          detail: issues.length > 0
            ? t("stCheckVaultWarn", `Detectado: ${issues.join(", ")} (${totalVaultTabs} pestañas · ${zRulesCount} reglas de zona)`, {
                issues: issues.join(", "),
                tabs: totalVaultTabs,
                rules: zRulesCount
              })
            : t("stCheckVaultOk", `Todo bien · ${totalVaultTabs} pestañas completas · ${catObj.items.length} alojamientos · ${zRulesCount} reglas de zona · divisa ${catObj.currency}`, {
                tabs: totalVaultTabs,
                props: catObj.items.length,
                rules: zRulesCount,
                curr: catObj.currency
              }),
          fixAction: issues.length > 0 ? "open_manager" : null
        });
      } catch (e) {
        recordPerfLog("ERR", "SELFTEST", `Check grupos/catálogo: ${e.message}`);
        checks.push({ id: "vault_integrity", status: "err", title: t("stCheckVaultTitle", "Grupos guardados y Catálogo"), detail: formatUserFriendlyError(e), fixAction: "open_manager" });
      }

      // 5. Tareas en curso y cifrado
      try {
        const lockBusy = isOperationLocked();
        const syncSt = allLocal.syncState && allLocal.syncState.active ? true : false;
        const hasCrypto = Boolean(globalThis.crypto && globalThis.crypto.subtle);
        const status = (!hasCrypto || (syncSt && !lockBusy)) ? "warn" : "ok";
        checks.push({
          id: "locks_crypto",
          status,
          title: t("stCheckLocksTitle", "Tareas en curso y cifrado"),
          detail: t("stCheckLocksDetail", `Estado: ${lockBusy ? activeOperationLock.name : t("stLockFree", "libre")} · Carga simultánea: ${MAX_CONCURRENT_LOADS} pestañas · Cifrado: ${hasCrypto ? t("stCryptoAvail", "disponible") : t("stCryptoUnavail", "no disponible")}`, {
            lock: lockBusy ? activeOperationLock.name : t("stLockFree", "libre"),
            maxLoads: MAX_CONCURRENT_LOADS,
            guards: pendingPostLoadGuards.size,
            crypto: hasCrypto ? t("stCryptoAvail", "disponible") : t("stCryptoUnavail", "no disponible")
          }),
          fixAction: (syncSt || lockBusy) ? "release_stuck_lock" : null
        });
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check colas/cifrado: ${e.message}`);
        checks.push({ id: "locks_crypto", status: "warn", title: t("stCheckLocksTitle", "Tareas en curso y cifrado"), detail: formatUserFriendlyError(e), fixAction: "release_stuck_lock" });
      }

      // 6. Versión e idioma
      try {
        const mfVer = browser.runtime.getManifest()?.version || "";
        const expectedVer = APP_DISPLAY_VERSION.replace(/^v/, "");
        const verOk = mfVer === expectedVer;
        const resolvedLangCode = typeof getResolvedUiLang === "function" ? String(getResolvedUiLang() || "es") : "es";
        const prefLangCode = typeof getUiLanguagePref === "function" ? String(getUiLanguagePref() || "auto") : "auto";
        const langTag = prefLangCode === "auto"
          ? `${resolvedLangCode.toUpperCase()} (Auto)`
          : resolvedLangCode.toUpperCase();
        checks.push({
          id: "version_i18n",
          status: verOk ? "ok" : "warn",
          title: t("stCheckVerTitle", "Versión e Idioma"),
          detail: t("stCheckVerDetail", `Versión v${mfVer} (${verOk ? t("stVerMatch", "al día") : t("stVerMismatch", `esperada v${expectedVer}`, { expected: expectedVer })}) · Idioma activo: ${langTag}`, {
            ver: mfVer,
            match: verOk ? t("stVerMatch", "al día") : t("stVerMismatch", `esperada v${expectedVer}`, { expected: expectedVer }),
            lang: langTag
          }),
          fixAction: null
        });
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check versión/idioma: ${e.message}`);
        checks.push({ id: "version_i18n", status: "warn", title: t("stCheckVerTitle", "Versión e Idioma"), detail: formatUserFriendlyError(e), fixAction: null });
      }

      // 7. Contraste visual del tema activo
      try {
        const tCfg = allLocal.themeConfig || { mode: "dark", seasonMode: "auto" };
        const wcag = evaluateThemeContrastWCAG(tCfg);
        if (!wcag.isCustom) {
          checks.push({
            id: "theme_contrast",
            status: "ok",
            title: t("stCheckWcagTitle", "Contraste y legibilidad"),
            detail: t("stCheckWcagStd", `Tema estándar «${tCfg.mode || "dark"}» — buena legibilidad garantizada`, { mode: tCfg.mode || "dark" }),
            fixAction: null
          });
        } else if (wcag.pass) {
          checks.push({
            id: "theme_contrast",
            status: "ok",
            title: t("stCheckWcagTitle", "Contraste y legibilidad"),
            detail: t("stCheckWcagOk", `Tema personalizado legible (texto ${wcag.minTextRatio.toFixed(1)}:1 · acento ${wcag.minAccentRatio.toFixed(1)}:1)`, {
              text: wcag.minTextRatio.toFixed(1),
              accent: wcag.minAccentRatio.toFixed(1)
            }),
            fixAction: null
          });
        } else if (wcag.mixedPolarity) {
          checks.push({
            id: "theme_contrast",
            status: "warn",
            title: t("stCheckWcagTitle", "Contraste y legibilidad"),
            detail: t("stCheckWcagMixed", `Tema personalizado con fondo y tarjetas mezclados (${wcag.worstRatio.toFixed(2)}:1). Corrección automática activa.`, {
              ratio: wcag.worstRatio.toFixed(2)
            }),
            fixAction: "reset_custom_theme"
          });
        } else {
          checks.push({
            id: "theme_contrast",
            status: "warn",
            title: t("stCheckWcagTitle", "Contraste y legibilidad"),
            detail: t("stCheckWcagWarn", `Tema personalizado con poco contraste (${wcag.worstRatio.toFixed(2)}:1). Corrección automática activa.`, {
              ratio: wcag.worstRatio.toFixed(2),
              bg: wcag.cDark,
              panel: wcag.cPanel,
              accent: wcag.cAccent
            }),
            fixAction: "reset_custom_theme"
          });
        }
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check contraste: ${e.message}`);
        checks.push({ id: "theme_contrast", status: "warn", title: t("stCheckWcagTitle", "Contraste y legibilidad"), detail: formatUserFriendlyError(e), fixAction: "reset_custom_theme" });
      }

      // 8. Lectura de precios en Booking.com
      try {
        const searchTabs = await browser.tabs.query({ url: "https://www.booking.com/searchresults*" });
        const loadedSearchTabs = searchTabs.filter(tb => !tb.discarded && tb.status === "complete");
        if (loadedSearchTabs.length === 0) {
          checks.push({
            id: "booking_dom_integrity",
            status: "ok",
            title: t("stCheckDomTitle", "Lectura de precios en Booking.com"),
            detail: t("stCheckDomIdle", "No hay búsquedas abiertas ahora (abre una pestaña de Booking.com para comprobar los precios)."),
            fixAction: null
          });
        } else {
          const tabsCache = await readSessionObj(SESSION_KEYS.TABS);
          let healthyTabs = 0;
          let zeroPriceTabs = 0;
          let missingTelTabs = 0;
          let totalPriced = 0;
          for (const stTab of loadedSearchTabs) {
            const snap = tabsCache[String(stTab.id)];
            if (!snap || !snap.domStats) {
              missingTelTabs++;
              continue;
            }
            const ds = snap.domStats;
            if (ds.rawCards > 0 && ds.pricedCards === 0 && !snap.pageError) {
              zeroPriceTabs++;
            } else {
              healthyTabs++;
              totalPriced += Number(ds.pricedCards || 0);
            }
          }
          if (zeroPriceTabs > 0) {
            checks.push({
              id: "booking_dom_integrity",
              status: "warn",
              title: t("stCheckDomTitle", "Lectura de precios en Booking.com"),
              detail: t(
                "stCheckDomWarnZeroPrice",
                `${zeroPriceTabs}/${loadedSearchTabs.length} pestaña(s) muestran alojamientos pero no precios — recarga la pestaña.`,
                { bad: zeroPriceTabs, total: loadedSearchTabs.length }
              ),
              fixAction: null
            });
          } else if (missingTelTabs > 0) {
            checks.push({
              id: "booking_dom_integrity",
              status: "warn",
              title: t("stCheckDomTitle", "Lectura de precios en Booking.com"),
              detail: t(
                "stCheckDomWarnMissing",
                `${missingTelTabs}/${loadedSearchTabs.length} pestaña(s) sin lectura reciente — comprueba el permiso o recarga Booking.com.`,
                { missing: missingTelTabs, total: loadedSearchTabs.length }
              ),
              fixAction: "request_host_perm"
            });
          } else {
            checks.push({
              id: "booking_dom_integrity",
              status: "ok",
              title: t("stCheckDomTitle", "Lectura de precios en Booking.com"),
              detail: t(
                "stCheckDomOk",
                `${healthyTabs}/${loadedSearchTabs.length} pestañas abiertas leídas correctamente (${totalPriced} alojamientos con precio).`,
                { ok: healthyTabs, total: loadedSearchTabs.length, priced: totalPriced }
              ),
              fixAction: null
            });
          }
        }
      } catch (e) {
        recordPerfLog("WARN", "SELFTEST", `Check lectura Booking: ${e.message}`);
        checks.push({ id: "booking_dom_integrity", status: "warn", title: t("stCheckDomTitle", "Lectura de precios en Booking.com"), detail: formatUserFriendlyError(e), fixAction: null });
      }

      const durationMs = Math.round(performance.now() - t0);
      const okCount = checks.filter(c => c.status === "ok").length;
      const warnCount = checks.filter(c => c.status === "warn").length;
      const errCount = checks.filter(c => c.status === "err").length;
      const overallStatus = errCount > 0 ? "err" : (warnCount > 0 ? "warn" : "ok");
      const summaryLines = [
        t("stHeader", `${t("appName", "Precios Radar Pro")} ${APP_DISPLAY_VERSION} — Diagnóstico (${durationMs} ms)`, { version: APP_DISPLAY_VERSION, ms: durationMs }),
        ...checks.map(c => `[${c.status === "ok" ? "OK" : c.status === "warn" ? "WARN" : "ERR"}] ${c.title}: ${c.detail}`)
      ];

      recordPerfLog(
        overallStatus === "err" ? "ERR" : (overallStatus === "warn" ? "WARN" : "PERF"),
        "SELFTEST",
        `Autotest local completado (${okCount}/${checks.length} OK, ${warnCount} avisos, ${errCount} errores).`,
        durationMs
      );

      sendResponse({
        ok: true,
        durationMs,
        overallStatus,
        okCount,
        warnCount,
        errCount,
        total: checks.length,
        checks,
        reportText: summaryLines.join("\n")
      });
    })().catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "getDuplicateOpenGroupsInfo") {
    Promise.all([browser.tabGroups.query({}), browser.tabs.query({})])
      .then(([gs, ts]) => sendResponse({ ok: true, ...analyzeDuplicateGroups(gs, ts) }))
      .catch(() => sendResponse({ ok: false, hasDuplicates: false, clusterCount: 0, clusters: [] }));
    return true;
  }

  if (request.action === "deduplicateOpenGroups") {
    deduplicateOpenTabGroups(String(request.targetAsciiKey || ""))
      .then(res => sendResponse(res))
      .catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "appendPerfLog") {
    appendPerfLogEntry(request.entry).then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "clearPerfLogs") {
    clearPerfLogsEntry().then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "refreshBadge") {
    updateBadgeCounter(request.groupId, true);
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "notifyBadgeStatus") {
    setStatusBadge(request.statusType).then(() => sendResponse({ ok: true })).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "captureOpenGroupsToVault") {
    captureOpenGroupsToVault(
      Boolean(request.notifyBadge),
      request.includeLiveMap !== false,
      Boolean(request.pruneMissing)
    ).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "restoreSingleVaultGroup") {
    restoreSingleGroupFromVault(request.groupKey).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "openSingleVaultGroup") {
    openAndActivateVaultGroup(request.groupKey).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "jumpToVaultGroup") {
    jumpToVaultGroupWithHibernate(String(request.groupKey || ""), request.hibernateGroupId)
      .then(res => sendResponse(res))
      .catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "applyDifferentialRestore") {
    executeDifferentialRestore(request.plan).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "unifyVaultGroupDestination") {
    unifyVaultGroupDestination(request.groupKey).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "completeOccupancyLadder") {
    completeOccupancyLadderForVaultGroup(request.groupKey, Boolean(request.wakeTabs)).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "editVaultGroupMeta") {
    editVaultGroupMeta(
      request.groupKey,
      request.newTitle,
      request.newColor,
      request.newSearchDestination || ""
    ).then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "syncPageAvailabilitySnapshot") {
    const senderTabId = sender && sender.tab && Number.isInteger(sender.tab.id) ? sender.tab.id : null;
    handleSyncPageAvailabilitySnapshot(request, senderTabId, sender?.tab || null)
      .then(res => sendResponse(res))
      .catch(() => sendResponse({ ok: false, minLosPropIds: [] }));
    return true;
  }

  if (request.action === "getGroupLiveStatusSummary") {
    handleGetGroupLiveStatusSummary(request.groupId)
      .then(res => sendResponse(res))
      .catch(() => sendResponse({ ok: false, currencyAlert: null, minLosNames: [], soldOutNames: [], notInTopNames: [] }));
    return true;
  }

  if (request.action === "reportHotelPageAvailability") {
    const senderTabId = sender && sender.tab && Number.isInteger(sender.tab.id) ? sender.tab.id : null;
    handleReportHotelPageAvailability(request, senderTabId, sender?.tab || null)
      .then(res => sendResponse(res))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "verifyOwnPropertyDirect") {
    handleVerifyOwnPropertyDirect(request)
      .then(res => sendResponse(res))
      .catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "getGroupSuggestedPricesForCopy") {
    handleGetGroupSuggestedPricesForCopy(request.groupId, String(request.selectedPropName || ""), Number(request.copyDayIndex || 0))
      .then(res => sendResponse(res))
      .catch(() => sendResponse({ ok: false, reason: "error" }));
    return true;
  }

  if (request.action === "markNight1Copied") {
    recordNight1Copied(request.groupId, request.checkin)
      .then(r => sendResponse({ ok: true, ...r }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "resetNight2CopyState") {
    lastNight1CopyState = { groupId: -1, checkin: "", atMs: 0 };
    persistNight1CopyState().catch(() => {});
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "openClipboardPermSettings") {
    openOrFocusExtensionPage("manager.html", "#clipboard-perm")
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "notifyPopupColumnCopied") {
    pricesReadyWaitGen++;
    (async () => {
      await ensureI18nReady();
      const gid = Number(request.groupId);
      const st = await browser.storage.local.get("propertiesCatalog").catch(() => ({}));
      const cfg = normalizePropertiesCatalog(st?.propertiesCatalog);
      const title = String(request.title || t("hudPricesReadyTitle", "✅ Precios copiados")).slice(0, 160);
      const detail = String(request.detail || "").slice(0, 220);
      const infoText = String(request.infoText || "").slice(0, 220);
      const noticePayload = {
        action: "showBookingHudToast",
        kind: request.kind === "warn" ? "warn" : "ok",
        title,
        detail,
        infoText,
        playSound: Boolean(cfg.notifySoundEnabled),
        durationMs: Number(request.durationMs) || 3800
      };
      await saveLastHudNotice(noticePayload);
      if (Number.isInteger(gid) && gid >= 0) {
        await setStatusBadge("OK", gid);
        if (cfg.notifyOnCopy !== false) {
          await sendHudToastToGroupActiveTab(gid, noticePayload);
        } else {
          await recordNotificationToHistory(noticePayload, gid);
        }
      }
      if (cfg.notifyOnCopy !== false) {
        maybeShowDesktopNotification({
          title,
          message: [detail, infoText].filter(Boolean).join("\n"),
          idPrefix: "brp_popup_copy"
        }).catch(() => {});
      }
      return { ok: true };
    })().then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "addKeywordFromPage") {
    runCatalogWriteMutex(async () => {
      try {
        await ensureI18nReady();
        const rawPhrase = sanitizeTruncatedText(request.phrase || "", 80);
        if (rawPhrase.length < 2) {
          sendResponse({ ok: false, error: t("errKwTooShort", "La frase debe tener al menos 2 caracteres.") });
          return;
        }
        const safeColor = sanitizeHighlightHex(request.color, "#00d4ff");
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        if (isFromContentScript && !catalog.keywordPickerModeEnabled) {
          sendResponse({ ok: false, error: "Forbidden: keyword picker mode is inactive." });
          return;
        }
        const normPhrase = normalizeTextAscii(rawPhrase);
        const existingIdx = (catalog.keywords || []).findIndex(kw => normalizeTextAscii(kw.phrase) === normPhrase);
        const newKw = normalizeKeywordItem({ phrase: rawPhrase, color: safeColor });
        if (!newKw) {
          sendResponse({ ok: false, error: t("errKwInvalid", "Palabra clave no válida.") });
          return;
        }
        if (existingIdx >= 0) {
          catalog.keywords[existingIdx] = { ...newKw, id: catalog.keywords[existingIdx].id };
        } else {
          catalog.keywords.push(newKw);
        }
        const normalized = normalizePropertiesCatalog(catalog);
        const wr = await safeStorageSet({ propertiesCatalog: normalized });
        if (!wr.ok) {
          sendResponse({ ok: false, error: wr.error });
          return;
        }
        recordPerfLog("INFO", "CATALOG", `Palabra clave añadida desde Booking.com: "${newKw.phrase}" (${newKw.color}).`);
        sendResponse({ ok: true, keyword: newKw, total: normalized.keywords.length });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "setKeywordPickerMode") {
    const enabled = Boolean(request.enabled);
    if (isFromContentScript && enabled) {
      sendResponse({ ok: false, error: "Forbidden: content script can only disable keyword picker mode." });
      return false;
    }
    runCatalogWriteMutex(async () => {
      try {
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        const updated = normalizePropertiesCatalog({
          ...catalog,
          keywordPickerModeEnabled: enabled,
          taggingModeEnabled: enabled ? false : catalog.taggingModeEnabled
        });
        const wr = await safeStorageSet({ propertiesCatalog: updated });
        if (wr.ok) {
          recordPerfLog("INFO", "CATALOG", `Modo "Elegir texto a resaltar" ${enabled ? "activado" : "desactivado"}.`);
        }
        sendResponse({ ok: wr.ok, enabled });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "dismissSuggestedOwnCandidate") {
    const cleanKey = sanitizeTruncatedText(request.cleanKey || normalizeTextAscii(request.name || ""), 160);
    let destKey = sanitizeTruncatedText(request.destKey || "", 160);
    if (!destKey && sender?.tab?.url && isValidBookingUrl(sender.tab.url)) {
      destKey = buildDestKeyFromBookingUrl(sender.tab.url) || "";
    }
    if (cleanKey) {
      addBoundedSetEntry(dismissedSuggestedOwnKeys, `${destKey}|${cleanKey}`);
      hydrateFilterAndOwnMemoryOnce().then(() => persistFilterAndOwnMemory()).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "cancelPendingAutoCopy") {
    if (isFromContentScript) {
      const sGid = Number(sender?.tab?.groupId);
      if (!Number.isInteger(sGid) || sGid < 0 || (pendingAutoCopy.active && pendingAutoCopy.groupId !== sGid)) {
        sendResponse({ ok: false, error: "Forbidden group scope." });
        return false;
      }
      cancelPendingAutoCopyForGroup(sGid).catch(() => {});
    } else {
      const reqGid = (request.groupId !== undefined && request.groupId !== null && request.groupId !== "")
        ? Number(request.groupId)
        : null;
      cancelPendingAutoCopyForGroup(Number.isInteger(reqGid) ? reqGid : null).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  const HUD_GROUP_SCOPED_ACTIONS = new Set([
    "pausePending2NGrace",
    "resumePending2NGrace",
    "cancelPendingCascadeFromHud",
    "jumpToDateFromHud",
    "switchBackTo2NFromHud",
    "propagateFiltersToGroup",
    "muteFilterPromptForGroup",
    "copyGroupPricesFromHud"
  ]);
  if (isFromContentScript && HUD_GROUP_SCOPED_ACTIONS.has(request.action)) {
    const senderGid = Number(sender?.tab?.groupId);
    const reqGid = Number(request.groupId);
    if (!Number.isInteger(senderGid) || senderGid < 0 || senderGid !== reqGid) {
      sendResponse({ ok: false, error: "Forbidden group scope." });
      return false;
    }
  }

  if (request.action === "copyGroupPricesFromHud") {
    const gid = Number(request.groupId);
    if (!Number.isInteger(gid) || gid < 0) {
      sendResponse({ ok: false });
      return false;
    }
    const alreadyCopiedLocal = Boolean(request.alreadyCopied);
    (async () => {
      if (isFromContentScript && !(await isExtensionEnabledNow())) {
        return { ok: false, error: "Extension paused." };
      }
      await executeHotkeyCopyForGroup(gid, false, null, alreadyCopiedLocal);
      return { ok: true };
    })().then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "propagateFiltersToGroup") {
    const gid = Number(request.groupId);
    const srcTabId = isFromContentScript
      ? (sender?.tab?.id ?? null)
      : (Number.isInteger(Number(request.sourceTabId)) ? Number(request.sourceTabId) : (sender?.tab?.id ?? null));
    (async () => {
      if (isFromContentScript && !(await isExtensionEnabledNow())) {
        return { ok: false, error: "Extension paused." };
      }
      return await propagateFiltersToGroupProcess(gid, srcTabId, request.targetFilters || null);
    })().then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "muteFilterPromptForGroup") {
    const gid = Number(request.groupId);
    if (Number.isInteger(gid) && gid >= 0) {
      addBoundedSetEntry(mutedFilterPromptGroups, gid);
      hydrateFilterAndOwnMemoryOnce().then(() => persistFilterAndOwnMemory()).catch(() => {});
    }
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "pausePending2NGrace") {
    const gid = Number(request.groupId);
    if (pending2NGrace && (Number.isNaN(gid) || pending2NGrace.groupId === gid)) {
      pending2NGrace.paused = true;
    }
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "resumePending2NGrace") {
    const gid = Number(request.groupId);
    if (pending2NGrace && (Number.isNaN(gid) || pending2NGrace.groupId === gid)) {
      pending2NGrace.paused = false;
    }
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "cancelPendingCascadeFromHud") {
    const gid = Number(request.groupId);
    if (pending2NGrace && (Number.isNaN(gid) || pending2NGrace.groupId === gid)) {
      const gId = pending2NGrace.genId;
      pending2NGrace.cancelled = true;
      pending2NGrace.paused = false;
      cancelRequested = false;
      activeOperationGenId++;
      releaseOperationLock(null, gId);
      pending2NGrace = null;
      if (!Number.isNaN(gid) && gid >= 0) {
        setWorkingCursorOnGroupTabs(gid, false).catch(() => {});
        sendHudToastToGroupActiveTab(gid, {
          action: "showBookingHudToast",
          kind: "info",
          title: t("hudGraceCancelledTitle", "⏹️ Cambio a 1N cancelado"),
          detail: t("hudGraceCancelledDetail", "0 pestañas cargadas — sigues en tu estancia actual."),
          durationMs: 2400,
          skipHistory: true
        }).catch(() => {});
      }
    }
    sendResponse({ ok: true });
    return false;
  }

  if (request.action === "jumpToDateFromHud") {
    const gid = Number(request.groupId);
    const iso = String(request.dateIso || "").trim();
    const nMode = Number(request.nights) === 2 ? "customDate2N" : "customDate";
    if (!Number.isInteger(gid) || gid < 0 || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
      sendResponse({ ok: false });
      return false;
    }
    const r = runCascadeProcess(gid, nMode, iso, "HOTKEY");
    sendResponse({ ok: !r?.busy, started: true });
    return false;
  }

  if (request.action === "switchBackTo2NFromHud") {
    const gid = Number(request.groupId);
    const dir = request.direction === "prev" ? "prev" : "next";
    const originIn = String(request.originCheckin || "");
    if (!Number.isInteger(gid) || gid < 0) {
      sendResponse({ ok: false });
      return false;
    }
    // Si estamos dentro de la ventana de gracia 2N→1N, abortar 1N antes de cargar ninguna pestaña y saltar directo a 2N
    if (pending2NGrace && pending2NGrace.groupId === gid) {
      const gId = pending2NGrace.genId;
      pending2NGrace.switchedTo2N = true;
      pending2NGrace.paused = false;
      cancelRequested = false;
      activeOperationGenId++;
      releaseOperationLock(null, gId);
      pending2NGrace = null;
    }
    let targetIso = null;
    if (originIn && /^\d{4}-\d{2}-\d{2}$/.test(originIn)) {
      const calcBlock = calculateNewDates(dir === "prev" ? "prevBlock" : "nextBlock", originIn, addDays(originIn, 2), null);
      targetIso = calcBlock?.newIn || null;
    }
    if (targetIso) {
      const r = runCascadeProcess(gid, "customDate2N", targetIso, "HOTKEY");
      sendResponse({ ok: !r?.busy, started: true });
    } else {
      const r = runCascadeProcess(gid, dir === "prev" ? "prevBlock" : "nextBlock", null, "HOTKEY");
      sendResponse({ ok: !r?.busy, started: true });
    }
    return false;
  }

  if (request.action === "catalogQuickSetPaxRank") {
    const zName = String(request.zoneName || "").trim();
    const adults = Number(request.adults);
    const rankNum = normalizeTargetRank(request.targetRank);
    const zKey = normalizeZoneRuleKey(zName);
    if (!zKey || zKey === "general" || !Number.isInteger(adults) || adults < 2 || adults > 30) {
      sendResponse({ ok: false, error: "Invalid params" });
      return false;
    }
    if (isFromContentScript && (!sender?.tab?.url || !isValidBookingUrl(sender.tab.url))) {
      sendResponse({ ok: false, error: "Invalid sender tab." });
      return false;
    }
    runCatalogWriteMutex(async () => {
      await ensureI18nReady();
      if (isFromContentScript) {
        const sGid = Number(sender?.tab?.groupId);
        if (!Number.isInteger(sGid) || sGid < 0 || !browser.tabGroups?.get) {
          return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
        }
        const tg = await browser.tabGroups.get(sGid).catch(() => null);
        const tabZoneKey = normalizeZoneRuleKey(tg?.title || "");
        if (!tabZoneKey || tabZoneKey !== zKey) {
          return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
        }
      }
      await pushLocalUndoSnapshot({ key: "undoReasonSetRefRank", vars: { rank: rankNum, adults, zone: zName }, fallback: `Fijar referencia #${rankNum} en ${adults}p (${zName})` });
      const st = await browser.storage.local.get("propertiesCatalog");
      const cat = normalizePropertiesCatalog(st.propertiesCatalog);
      const nextZoneRules = Object.assign(Object.create(null), cat.zoneRules || {});
      const curRule = nextZoneRules[zKey] || {
        zone: zName,
        targetRank: DEFAULT_TARGET_RANK,
        defaultMargin: DEFAULT_COMP_MARGIN,
        customMargins: Object.create(null),
        customRanks: Object.create(null),
        marginMode2N: "per_night"
      };
      const nextRanks = Object.assign(Object.create(null), curRule.customRanks || {});
      nextRanks[String(adults)] = rankNum;
      const cleanRule = normalizeZoneCompetitionRule({
        ...curRule,
        zone: curRule.zone || zName,
        customRanks: nextRanks,
        updatedAt: new Date().toISOString()
      }, zName);
      if (cleanRule) nextZoneRules[zKey] = cleanRule;
      const updated = normalizePropertiesCatalog({ ...cat, zoneRules: nextZoneRules });
      await safeStorageSet({ propertiesCatalog: updated });
      recordPerfLog("INFO", "CATALOG", `Referencia #${rankNum} fijada en 1 clic para ${adults}p en zona "${zName}".`);
      return { ok: true };
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "catalogQuickToggleOriginalPrice") {
    const zNameInput = String(request.zoneName || "").trim();
    if (isFromContentScript && (!sender?.tab?.url || !isValidBookingUrl(sender.tab.url))) {
      sendResponse({ ok: false, error: "Invalid sender tab." });
      return false;
    }
    runCatalogWriteMutex(async () => {
      await ensureI18nReady();
      let zName = zNameInput;
      if (isFromContentScript) {
        const sGid = Number(sender?.tab?.groupId);
        if (!Number.isInteger(sGid) || sGid < 0 || !browser.tabGroups?.get) {
          return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
        }
        const tg = await browser.tabGroups.get(sGid).catch(() => null);
        const tabZone = String(tg?.title || "").trim();
        const tabZoneKey = normalizeZoneRuleKey(tabZone);
        const reqZoneKey = normalizeZoneRuleKey(zName);
        if (!tabZoneKey || (reqZoneKey && reqZoneKey !== tabZoneKey)) {
          return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
        }
        zName = tabZone;
      } else if (Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && browser.tabGroups?.get) {
        const tg = await browser.tabGroups.get(sender.tab.groupId).catch(() => null);
        if (tg?.title) {
          const tabZone = tg.title.trim();
          const tabZoneKey = normalizeZoneRuleKey(tabZone);
          const reqZoneKey = normalizeZoneRuleKey(zName);
          if (reqZoneKey && tabZoneKey && reqZoneKey !== tabZoneKey) {
            return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
          }
          if (!zName) zName = tabZone;
        }
      }
      const zKey = normalizeZoneRuleKey(zName);
      if (!zKey || zKey === "general") {
        return { ok: false, error: "Invalid zone scope." };
      }
      const st = await browser.storage.local.get("propertiesCatalog");
      const cat = normalizePropertiesCatalog(st.propertiesCatalog);
      const nextZoneRules = Object.assign(Object.create(null), cat.zoneRules || {});
      const curRule = nextZoneRules[zKey] || {
        zone: zName,
        targetRank: DEFAULT_TARGET_RANK,
        defaultMargin: DEFAULT_COMP_MARGIN,
        customMargins: Object.create(null),
        customRanks: Object.create(null),
        marginMode2N: "per_night",
        useOriginalUndiscountedPrice: null,
        nearbyFallbackRadiusKm: null
      };
      const curEffective = curRule.useOriginalUndiscountedPrice !== null && curRule.useOriginalUndiscountedPrice !== undefined
        ? Boolean(curRule.useOriginalUndiscountedPrice)
        : Boolean(cat.useOriginalUndiscountedPrice);
      const nextVal = !curEffective;

      await pushLocalUndoSnapshot({
        key: nextVal ? "undoReasonEnableOrigPrice" : "undoReasonDisableOrigPrice",
        vars: { zone: zName },
        fallback: nextVal ? `Usar precio sin descuento en "${zName}"` : `Usar precio final con descuento en "${zName}"`
      });

      const cleanRule = normalizeZoneCompetitionRule({
        ...curRule,
        zone: curRule.zone || zName,
        useOriginalUndiscountedPrice: nextVal,
        updatedAt: new Date().toISOString()
      }, zName);
      if (cleanRule) {
        nextZoneRules[zKey] = cleanRule;
      } else {
        delete nextZoneRules[zKey];
      }
      const updated = normalizePropertiesCatalog({ ...cat, zoneRules: nextZoneRules });
      await safeStorageSet({ propertiesCatalog: updated });
      recordPerfLog("INFO", "CATALOG", `Preferencia de precio original sin descuento (${nextVal ? "ON" : "OFF"}) aplicada en 1 clic para zona "${zName}".`);
      return { ok: true, zoneKey: zKey, useOriginalUndiscountedPrice: nextVal };
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "focusGroupPaxTabFromHud") {
    const senderGid = Number(sender?.tab?.groupId);
    const reqGid = Number(request.groupId);
    const targetAdults = Number(request.adults);
    if (!Number.isInteger(senderGid) || senderGid < 0 || senderGid !== reqGid || !Number.isInteger(targetAdults) || targetAdults < 2 || targetAdults > 30) {
      sendResponse({ ok: false, error: "Forbidden or invalid group scope." });
      return false;
    }
    (async () => {
      const tabs = await browser.tabs.query({ groupId: senderGid });
      const targetTab = tabs.find(tb => {
        if (!tb?.url || !isValidBookingUrl(tb.url)) return false;
        try {
          return Number(new URL(tb.url).searchParams.get("group_adults")) === targetAdults;
        } catch {
          return false;
        }
      });
      if (!targetTab) {
        sendResponse({ ok: false, error: "Target Pax tab not found." });
        return;
      }
      await browser.tabs.update(targetTab.id, { active: true });
      if (Number.isInteger(targetTab.windowId)) {
        await browser.windows.update(targetTab.windowId, { focused: true }).catch(() => {});
      }
      sendResponse({ ok: true, tabId: targetTab.id });
    })().catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "focusGroupTab") {
    const targetTabId = Number(request.tabId);
    if (!Number.isInteger(targetTabId) || targetTabId <= 0) {
      sendResponse({ ok: false, error: "Invalid tabId." });
      return false;
    }
    (async () => {
      const tb = await browser.tabs.get(targetTabId).catch(() => null);
      if (!tb || !tb.url || !isValidBookingUrl(tb.url)) {
        sendResponse({ ok: false, error: "Tab not found." });
        return;
      }
      await browser.tabs.update(tb.id, { active: true });
      if (Number.isInteger(tb.windowId)) {
        await browser.windows.update(tb.windowId, { focused: true }).catch(() => {});
      }
      sendResponse({ ok: true, tabId: tb.id });
    })().catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "reloadPendingGroupTabs") {
    (async () => {
      await ensureI18nReady();
      const gid = Number(request.groupId);
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockReloadPending", "Recarga de pestañas pendientes");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      const opGenId = lock.genId;
      try {
        const tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const requestedIds = new Set(Array.isArray(request.tabIds) ? request.tabIds.filter(Number.isInteger) : []);
        const targets = requestedIds.size > 0
          ? tabs.filter(t => requestedIds.has(t.id))
          : tabs.filter(t => t.url && isValidBookingUrl(t.url) && t.discarded);

        if (targets.length === 0) {
          sendResponse({ ok: true, reloadedCount: 0, msg: t("bgNoPendingTabs", "✅ Sin pestañas pendientes.") });
          return;
        }

        const labels = targets.map(t => {
          try {
            const a = new URL(t.url).searchParams.get("group_adults");
            return a ? `${a}p` : `#${t.id}`;
          } catch {
            return `#${t.id}`;
          }
        }).join(", ");

        cancelRequested = false;
        const reloadOpLabel = t("opLblReloadPending", "🔄 Recargando pendientes");
        const reloadStartedAt = Date.now();
        await safeStorageSet({
          syncState: {
            active: true,
            groupId: gid,
            startedAt: reloadStartedAt,
            opLabel: reloadOpLabel,
            current: 0,
            total: targets.length,
            pct: 0,
            etaSec: Math.max(1, Math.ceil((targets.length * 750) / 1000)),
            msg: t("bgReloadingPending", `Recargando ${targets.length} pestaña(s) pendiente(s) (${labels})...`, { count: targets.length, list: labels })
          }
        });

        const reloadInFlight = new Set();
        let reloadedDone = 0;
        for (let i = 0; i < targets.length; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const tab = targets[i];
          await waitForConcurrencySlot(reloadInFlight, 1, CONCURRENCY_STEP_WAIT_MS);
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          await purgeTabsSessionTelemetry(tab.id);
          if (i === 0) {
            try { await browser.tabs.update(tab.id, { active: true }); } catch {}
          }
          pendingPostLoadGuards.delete(tab.id);
          tabLoadingSinceMs.set(tab.id, Date.now());
          try {
            await browser.tabs.reload(tab.id);
            reloadInFlight.add(tab.id);
            reloadedDone++;
          } catch {}
          if (isOperationGenActive(opGenId)) {
            await safeStorageSet({
              syncState: {
                active: true,
                groupId: gid,
                startedAt: reloadStartedAt,
                opLabel: reloadOpLabel,
                current: reloadedDone,
                total: targets.length,
                pct: Math.min(95, Math.round((reloadedDone / Math.max(1, targets.length)) * 90)),
                etaSec: Math.max(0, Math.ceil(((targets.length - reloadedDone) * 1800) / 1000)),
                msg: t("bgReloadingPending", `Recargando ${targets.length} pestaña(s) pendiente(s) (${labels})...`, { count: targets.length, list: labels })
              }
            });
          }
          if (i < targets.length - 1 && !cancelRequested && isOperationGenActive(opGenId)) {
            await new Promise(r => setTimeout(r, 700));
          }
        }
        if (reloadInFlight.size > 0 && !cancelRequested && isOperationGenActive(opGenId)) {
          await drainConcurrencySet(reloadInFlight, CONCURRENCY_STEP_WAIT_MS);
        }

        const doneMsg = cancelRequested
          ? t("bgReloadStopped", `⏹ Recarga detenida (${reloadedDone}/${targets.length} pestañas recargadas).`, { done: reloadedDone, total: targets.length })
          : t("bgReloadedPendingDone", `🔄 ${targets.length} pestaña(s) pendiente(s) recargada(s) (${labels}).`, {
              count: targets.length,
              list: labels
            });
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({ syncState: { active: false, current: reloadedDone, total: targets.length, msg: doneMsg } });
        }
        recordPerfLog(cancelRequested ? "WARN" : "INFO", "TAB_WAKE", doneMsg);
        sendResponse({ ok: true, reloadedCount: reloadedDone, stopped: cancelRequested, msg: doneMsg });
      } catch (err) {
        recordPerfLog("ERR", "TAB_WAKE", `Error al recargar pendientes: ${err.message}`);
        const errTxt = formatUserFriendlyError(err, "errReloadPending", "No se pudieron recargar las pestañas pendientes.");
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: `❌ ${errTxt}` } });
        }
        sendResponse({ ok: false, error: errTxt });
      } finally {
        if (isOperationGenActive(opGenId)) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
      }
    })();
    return true;
  }

  if (request.action === "getTabGroupContext") {
    (async () => {
      try {
        const tab = sender && sender.tab ? sender.tab : null;
        if (!tab || tab.groupId === undefined || tab.groupId === -1) {
          sendResponse({ ok: true, groupTitle: "", searchDestination: "" });
          return;
        }
        const g = await browser.tabGroups.get(tab.groupId);
        const title = String(g?.title || "").trim();
        const stored = await browser.storage.local.get("savedGroupsVault");
        const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
        const match = findVaultEntryForGroupTitle(vault, title);
        const vaultGrp = match ? match.group : null;
        const holCtx = await resolveGroupHolidayContext(tab.groupId, [tab]);
        const holInfo = (holCtx && holCtx.isHoliday && holCtx.primaryLabel)
          ? {
              emoji: holCtx.emoji || holCtx.holidays?.[0]?.emoji || "🎉",
              themeKey: holCtx.themeKey || "default",
              label: holCtx.primaryLabel,
              countryCode: holCtx.countryCode,
              checkin: holCtx.checkin,
              writtenDate: formatFullWrittenDate(holCtx.checkin, getResolvedUiLang())
            }
          : null;
        const cachedSigEntry = groupFlatCompHighlightMap.get(tab.groupId) || null;
        const activeFlatHighlight = cachedSigEntry?.info || null;
        const activeTabSignals = cachedSigEntry?.signals || null;
        sendResponse({
          ok: true,
          groupId: tab.groupId,
          groupTitle: title,
          searchDestination: getEffectiveGroupDestination(vaultGrp || { title }),
          holidayInfo: holInfo,
          flatCompInfo: activeFlatHighlight,
          tabSignalsByPax: activeTabSignals
        });
      } catch {
        sendResponse({ ok: false, groupTitle: "", searchDestination: "" });
      }
    })();
    return true;
  }

  if (request.action === "getObservedMaxPaxUpgrades") {
    (async () => {
      try {
        const tabsCache = await readSessionObj(SESSION_KEYS.TABS);
        pruneFlatSessionMap(tabsCache, Date.now(), 300);
        const byPropId = Object.create(null);
        for (const rec of Object.values(tabsCache)) {
          if (!rec || !Array.isArray(rec.maxPaxUpgrades)) continue;
          for (const u of rec.maxPaxUpgrades) {
            if (!u || !u.propId) continue;
            if (!byPropId[u.propId] || u.observedAdults > byPropId[u.propId].observedAdults) {
              byPropId[u.propId] = u;
            }
          }
        }
        sendResponse({ ok: true, upgradesByPropId: byPropId });
      } catch {
        sendResponse({ ok: false, upgradesByPropId: Object.create(null) });
      }
    })();
    return true;
  }

  if (request.action === "catalogQuickUpdateMaxPax") {
    if (isFromContentScript && (!sender?.tab?.url || !isValidBookingUrl(sender.tab.url))) {
      sendResponse({ ok: false, error: "Invalid sender tab." });
      return false;
    }
    runCatalogWriteMutex(async () => {
      try {
        await ensureI18nReady();
        const propId = String(request.id || "").trim();
        const nextMaxPax = normalizeMaxPax(request.maxPax);
        if (!propId || nextMaxPax === null) {
          sendResponse({ ok: false, error: t("errInvalidMaxPax", "Capacidad máxima no válida.") });
          return;
        }
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        const target = catalog.items.find(it => it.id === propId);
        if (!target) {
          sendResponse({ ok: false, error: t("errPropNotFound", "Alojamiento no encontrado.") });
          return;
        }
        if (isFromContentScript) {
          const tabAdults = getBookingTabAdults(sender.tab);
          if (tabAdults === null || nextMaxPax > tabAdults) {
            sendResponse({ ok: false, error: t("errInvalidMaxPax", "Capacidad máxima no válida.") });
            return;
          }
          let tabZKey = "";
          if (Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && browser.tabGroups?.get) {
            const tg = await browser.tabGroups.get(sender.tab.groupId).catch(() => null);
            tabZKey = normalizeZoneRuleKey(tg?.title || "");
          } else {
            try {
              const ssZone = String(new URL(sender.tab.url).searchParams.get("ss") || "").split(",")[0].trim();
              tabZKey = normalizeZoneRuleKey(ssZone);
            } catch {}
          }
          const targetZKey = normalizeZoneRuleKey(target.zone || "");
          if (!tabZKey || (targetZKey && targetZKey !== "general" && targetZKey !== tabZKey)) {
            sendResponse({ ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") });
            return;
          }
        }
        if (target.maxPax !== null && nextMaxPax < target.maxPax) {
          sendResponse({ ok: false, error: t("errReduceMaxPaxManual", "Usa el Catálogo para reducir la capacidad máxima.") });
          return;
        }
        if (isFromContentScript && target.maxPax !== null && nextMaxPax === target.maxPax) {
          sendResponse({ ok: true, name: target.name, maxPax: nextMaxPax });
          return;
        }
        target.maxPax = nextMaxPax;
        target.updatedAt = new Date().toISOString();
        const wr = await safeStorageSet({ propertiesCatalog: normalizePropertiesCatalog(catalog) });
        if (!wr.ok) {
          sendResponse({ ok: false, error: wr.error });
          return;
        }
        recordPerfLog("INFO", "CATALOG", `Capacidad maxPax actualizada en 1 clic: "${target.name}" → ${nextMaxPax}p.`);
        sendResponse({ ok: true, name: target.name, maxPax: nextMaxPax });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "closeExcessPaxTabs") {
    (async () => {
      await ensureI18nReady();
      const gid = Number(request.groupId);
      const targetAdults = Number(request.adults);
      if (!Number.isInteger(gid) || gid < 0 || !Number.isInteger(targetAdults) || targetAdults < 2) {
        sendResponse({ ok: false, error: t("errInvalidParams", "Parámetros no válidos.") });
        return;
      }
      const opName = t("opLockCloseExcess", "Cierre de pestañas excedentes");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, error: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      try {
        const tabs = await browser.tabs.query({ groupId: gid });
        const toClose = tabs.filter(t => {
          if (!t.url || !isValidBookingUrl(t.url)) return false;
          try {
            return Number(new URL(t.url).searchParams.get("group_adults")) === targetAdults;
          } catch {
            return false;
          }
        });
        if (toClose.length === 0) {
          sendResponse({ ok: true, closedCount: 0 });
          return;
        }
        await browser.tabs.remove(toClose.map(t => t.id));
        releaseOperationLock(opName, lock.genId);
        await captureOpenGroupsToVault(false, false, false);
        await updateBadgeCounter(gid, true);
        recordPerfLog("INFO", "OCCUPANCY_GUARD", `Cerradas ${toClose.length} pestaña(s) excedente(s) (${targetAdults}p).`);
        sendResponse({ ok: true, closedCount: toClose.length });
      } catch (err) {
        recordPerfLog("ERR", "OCCUPANCY_GUARD", `Error al cerrar pestañas excedentes: ${err.message}`);
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      } finally {
        releaseOperationLock(opName, lock.genId);
      }
    })();
    return true;
  }

  if (request.action === "disableTaggingMode") {
    runCatalogWriteMutex(async () => {
      try {
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        if (!catalog.taggingModeEnabled) {
          sendResponse({ ok: true, alreadyDisabled: true });
          return;
        }
        const updated = normalizePropertiesCatalog({ ...catalog, taggingModeEnabled: false });
        const wr = await safeStorageSet({ propertiesCatalog: updated });
        if (wr.ok) {
          recordPerfLog("INFO", "CATALOG", 'Modo "Marcado 1-Clic" finalizado desde barra flotante en Booking.com.');
        }
        sendResponse({ ok: wr.ok });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "catalogQuickUpsert") {
    runCatalogWriteMutex(async () => {
      try {
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        const cleanItem = normalizeCatalogItem(request.item);
        const matchesBrandPattern = Boolean(
          cleanItem &&
          Array.isArray(catalog.brandPatterns) &&
          catalog.brandPatterns.some(pat => {
            const np = normalizeTextAscii(pat);
            return np.length >= 2 && normalizeTextAscii(cleanItem.name).includes(np);
          })
        );
        if (isFromContentScript && !catalog.taggingModeEnabled && !matchesBrandPattern) {
          sendResponse({ ok: false, error: "Tagging mode disabled." });
          return;
        }
        if (!cleanItem) {
          await ensureI18nReady();
          sendResponse({ ok: false, error: t("errInvalidPropData", "Datos de alojamiento no válidos.") });
          return;
        }
        if (isFromContentScript) {
          let tabZone = "";
          if (Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && browser.tabGroups?.get) {
            const tg = await browser.tabGroups.get(sender.tab.groupId).catch(() => null);
            tabZone = String(tg?.title || "").trim();
          } else {
            try {
              tabZone = String(new URL(sender.tab.url).searchParams.get("ss") || "").split(",")[0].trim();
            } catch {}
          }
          const tabZKey = normalizeZoneRuleKey(tabZone);
          const itemZKey = normalizeZoneRuleKey(cleanItem.zone || "");
          if (!catalog.taggingModeEnabled) {
            // Auto-upsert por patrón de marca: exigir coincidencia estricta con zona de grupo o URL real
            if (!tabZKey) {
              await ensureI18nReady();
              sendResponse({ ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") });
              return;
            }
            if (!itemZKey || itemZKey === "general") {
              cleanItem.zone = tabZone;
            } else if (itemZKey !== tabZKey) {
              await ensureI18nReady();
              sendResponse({ ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") });
              return;
            }
          } else if (tabZKey && (!itemZKey || itemZKey === "general")) {
            cleanItem.zone = tabZone;
          }
        }
        const targetKey = `${normalizeTextAscii(cleanItem.zone)}::${normalizeTextAscii(cleanItem.name)}`;
        const idx = catalog.items.findIndex(it => `${normalizeTextAscii(it.zone)}::${normalizeTextAscii(it.name)}` === targetKey);
        if (isFromContentScript && !catalog.taggingModeEnabled && idx >= 0) {
          sendResponse({ ok: false, error: "Tagging mode disabled for overwrite." });
          return;
        }
        if (idx >= 0) {
          catalog.items[idx] = { ...cleanItem, id: catalog.items[idx].id };
        } else {
          catalog.items.push(cleanItem);
        }
        if (!isFromContentScript || catalog.taggingModeEnabled) {
          catalog.defaultColor = cleanItem.color;
        }
        const normalized = normalizePropertiesCatalog(catalog);
        const wr = await safeStorageSet({ propertiesCatalog: normalized });
        if (!wr.ok) {
          sendResponse({ ok: false, error: wr.error });
          return;
        }
        recordPerfLog("INFO", "CATALOG", `Marcado 1-clic en Booking.com: "${cleanItem.name}" (${cleanItem.zone || "General"}, Pax2: ${formatMoneyAmount(cleanItem.minRatePax2, normalized.currency)}, ${cleanItem.color}).`);
        sendResponse({ ok: true, item: cleanItem });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "catalogQuickUpdateColor") {
    runCatalogWriteMutex(async () => {
      try {
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        if (isFromContentScript && !catalog.taggingModeEnabled) {
          sendResponse({ ok: false, error: "Tagging mode disabled." });
          return;
        }
        const targetItem = catalog.items.find(it => it.id === request.itemId);
        if (!targetItem) {
          sendResponse({ ok: false, error: t("errPropNotFound", "Alojamiento no encontrado.") });
          return;
        }
        if (isFromContentScript) {
          let tabZKey = "";
          if (Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && browser.tabGroups?.get) {
            const tg = await browser.tabGroups.get(sender.tab.groupId).catch(() => null);
            tabZKey = normalizeZoneRuleKey(tg?.title || "");
          } else {
            try {
              const ssZone = String(new URL(sender.tab.url).searchParams.get("ss") || "").split(",")[0].trim();
              tabZKey = normalizeZoneRuleKey(ssZone);
            } catch {}
          }
          const itemZKey = normalizeZoneRuleKey(targetItem.zone || "");
          const crossZoneAllowed = Boolean(Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && catalog.crossZoneHighlightEnabled);
          if (!tabZKey || (!crossZoneAllowed && itemZKey && itemZKey !== "general" && itemZKey !== tabZKey)) {
            await ensureI18nReady();
            sendResponse({ ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") });
            return;
          }
        }
        const safeHex = sanitizeHighlightHex(request.color, DEFAULT_HIGHLIGHT_HEX);
        let updatedName = "";
        catalog.items = catalog.items.map(it => {
          if (it.id === request.itemId) {
            updatedName = it.name;
            return { ...it, color: safeHex, updatedAt: new Date().toISOString() };
          }
          return it;
        });
        catalog.defaultColor = safeHex;
        const wr = await safeStorageSet({ propertiesCatalog: normalizePropertiesCatalog(catalog) });
        if (updatedName) {
          recordPerfLog("INFO", "CATALOG", `Color actualizado en 1-clic para "${updatedName}" → ${safeHex}.`);
        }
        sendResponse({ ok: wr.ok, error: wr.error });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "catalogQuickToggleIgnoreCompetitor") {
    if (isFromContentScript && (!sender?.tab?.url || !isValidBookingUrl(sender.tab.url))) {
      sendResponse({ ok: false, error: "Invalid sender tab." });
      return false;
    }
    const rawItem = request.item && typeof request.item === "object" ? request.item : {};
    const targetId = String(request.itemId || "").trim();
    const forceRemove = Boolean(request.remove === true);
    let zName = String(rawItem.zone || "").trim();
    const propName = String(rawItem.name || "").trim();
    const propSlug = String(rawItem.slug || "").trim();
    if (!targetId && !propName && !propSlug) {
      sendResponse({ ok: false, error: "Missing competitor data." });
      return false;
    }
    runCatalogWriteMutex(async () => {
      await ensureI18nReady();
      if (isFromContentScript) {
        const sGid = Number(sender?.tab?.groupId);
        if (Number.isInteger(sGid) && sGid >= 0 && browser.tabGroups?.get) {
          const tg = await browser.tabGroups.get(sGid).catch(() => null);
          const tabZone = String(tg?.title || "").trim();
          if (!tabZone) {
            return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
          }
          zName = tabZone;
        } else {
          // Pestaña sin agrupar: derivar zona exclusivamente del parámetro `ss` de la URL real (nunca confiar en rawItem.zone)
          let urlZone = "";
          try {
            urlZone = String(new URL(sender.tab.url).searchParams.get("ss") || "").split(",")[0].trim();
          } catch {}
          if (!urlZone) {
            return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
          }
          zName = urlZone;
        }
      }
      const stored = await browser.storage.local.get("propertiesCatalog");
      const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
      const list = Array.isArray(catalog.ignoredCompetitors) ? [...catalog.ignoredCompetitors] : [];
      if (list.length >= 200 && !forceRemove) {
        return { ok: false, error: t("errIgnoredLimit", "Límite de competidores ignorados alcanzado (200).", { max: 200 }) };
      }
      const zNorm = normalizeTextAscii(zName);
      if (isFromContentScript && !zNorm) {
        return { ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") };
      }
      const nNorm = normalizeTextAscii(propName);
      const sNorm = normalizeTextAscii(propSlug);

      const matchIdx = list.findIndex(it => {
        // H8: Validar el ámbito de zona ANTES de comparar targetId para impedir IDOR entre zonas
        if (zNorm && normalizeTextAscii(it.zone) !== zNorm) return false;
        if (targetId && it.id === targetId) return true;
        if (sNorm && it.slug && normalizeTextAscii(it.slug) === sNorm) return true;
        if (nNorm && normalizeTextAscii(it.name) === nNorm) return true;
        return false;
      });

      if (matchIdx >= 0) {
        const removed = list[matchIdx];
        await pushLocalUndoSnapshot({ key: "undoReasonUnignoreComp", vars: { name: removed.name, zone: removed.zone || "General" }, fallback: `Dejar de ignorar "${removed.name}" (${removed.zone || "General"})` });
        list.splice(matchIdx, 1);
        const nextCat = normalizePropertiesCatalog({ ...catalog, ignoredCompetitors: list });
        await safeStorageSet({ propertiesCatalog: nextCat });
        recordPerfLog("INFO", "CATALOG", `Competidor restaurado (dejó de ignorarse): "${removed.name}" (${removed.zone || "General"}).`);
        return { ok: true, ignored: false, item: removed };
      }

      if (forceRemove) {
        return { ok: true, ignored: false };
      }

      const added = normalizeIgnoredCompetitorItem({
        zone: zName,
        name: propName || propSlug,
        slug: propSlug,
        updatedAt: new Date().toISOString()
      });
      if (!added) return { ok: false, error: t("errInvalidCompItem", "Datos del competidor no válidos.") };
      await pushLocalUndoSnapshot({ key: "undoReasonIgnoreComp", vars: { name: added.name, zone: added.zone || "General" }, fallback: `Ignorar competidor "${added.name}" (${added.zone || "General"})` });
      list.push(added);
      const nextCat = normalizePropertiesCatalog({ ...catalog, ignoredCompetitors: list });
      await safeStorageSet({ propertiesCatalog: nextCat });
      recordPerfLog("INFO", "CATALOG", `Competidor ignorado en "${added.zone || "General"}": "${added.name}".`);
      return { ok: true, ignored: true, item: added };
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "catalogQuickRemove") {
    runCatalogWriteMutex(async () => {
      try {
        const stored = await browser.storage.local.get("propertiesCatalog");
        const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
        if (isFromContentScript && !catalog.taggingModeEnabled) {
          sendResponse({ ok: false, error: "Tagging mode disabled." });
          return;
        }
        const removed = catalog.items.find(it => it.id === request.itemId);
        if (!removed) {
          sendResponse({ ok: false, error: t("errPropNotFound", "Alojamiento no encontrado.") });
          return;
        }
        if (isFromContentScript) {
          let tabZKey = "";
          if (Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && browser.tabGroups?.get) {
            const tg = await browser.tabGroups.get(sender.tab.groupId).catch(() => null);
            tabZKey = normalizeZoneRuleKey(tg?.title || "");
          } else {
            try {
              const ssZone = String(new URL(sender.tab.url).searchParams.get("ss") || "").split(",")[0].trim();
              tabZKey = normalizeZoneRuleKey(ssZone);
            } catch {}
          }
          const itemZKey = normalizeZoneRuleKey(removed.zone || "");
          const crossZoneAllowed = Boolean(Number.isInteger(sender?.tab?.groupId) && sender.tab.groupId >= 0 && catalog.crossZoneHighlightEnabled);
          if (!tabZKey || (!crossZoneAllowed && itemZKey && itemZKey !== "general" && itemZKey !== tabZKey)) {
            await ensureI18nReady();
            sendResponse({ ok: false, error: t("errForbiddenScope", "Esta pestaña no coincide con la zona indicada.") });
            return;
          }
        }
        await pushLocalUndoSnapshot({
          key: "undoReasonRemoveProp",
          vars: { name: removed.name, zone: removed.zone || "General" },
          fallback: `Quitar alojamiento "${removed.name}" (${removed.zone || "General"})`
        });
        catalog.items = catalog.items.filter(it => it.id !== request.itemId);
        const wr = await safeStorageSet({ propertiesCatalog: normalizePropertiesCatalog(catalog) });
        if (removed) {
          recordPerfLog("INFO", "CATALOG", `Alojamiento desmarcado desde Booking.com: "${removed.name}".`);
        }
        sendResponse({ ok: wr.ok, error: wr.error });
      } catch (err) {
        sendResponse({ ok: false, error: formatUserFriendlyError(err) });
      }
    });
    return true;
  }

  if (request.action === "unifyLiveGroupDestination") {
    (async () => {
      await ensureI18nReady();
      const gid = Number(request.groupId);
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockLiveUnify", "Unificación de destino en vivo");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        tabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));

        if (tabs.length === 0) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.") } });
          syncFinalized = true;
          return;
        }

        let grpTitle = "";
        try {
          const g = await browser.tabGroups.get(gid);
          grpTitle = String(g?.title || "").trim();
        } catch {}

        const storedVaultForUnify = await browser.storage.local.get("savedGroupsVault");
        const vaultMatch = findVaultEntryForGroupTitle(storedVaultForUnify.savedGroupsVault || {}, grpTitle);
        const effectiveDest = getEffectiveGroupDestination(vaultMatch?.group || { title: grpTitle });
        const targetPruneKey = vaultMatch?.key || normalizeGroupKey(grpTitle);

        const analysis = analyzeDestinationConsistency(tabs, effectiveDest);
        if (!analysis.hasMismatch || !analysis.majority) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("bgUnifyAlready", "✅ Todas las pestañas ya comparten el mismo destino.") }
          });
          syncFinalized = true;
          return;
        }

        try {
          await browser.tabs.update(tabs[0].id, { active: true });
        } catch {}

        const majority = analysis.majority;
        const targets = analysis.mismatchedTabs;
        const total = targets.length;

        recordPerfLog("INFO", "ZONE_GUARD", `Unificando ${total} pestaña(s) desviada(s) hacia "${majority.displayName}" en grupo "${grpTitle}".`);

        await safeStorageSet({
          syncState: { active: true, current: 0, total, etaSec: Math.max(1, Math.ceil((total * 450) / 1000)), opLabel: t("opLblUnify", "🔧 Unificando destino"), msg: t("bgUnifyProgress", "Unificando destino...") }
        });

        const unifyLiveInFlight = new Set();
        let fixedCount = 0;
        for (let i = 0; i < total; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const m = targets[i];
          const unifiedUrl = buildUnifiedDestinationUrl(majority.templateUrl, m.url);
          if (unifiedUrl && unifiedUrl !== m.url && m.tabId !== null) {
            await waitForConcurrencySlot(unifyLiveInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
            if (cancelRequested || !isOperationGenActive(opGenId)) break;
            await purgeTabsSessionTelemetry(m.tabId);
            pendingPostLoadGuards.delete(m.tabId);
            tabLoadingSinceMs.set(m.tabId, Date.now());
            try {
              await browser.tabs.update(m.tabId, { url: unifiedUrl });
              unifyLiveInFlight.add(m.tabId);
              fixedCount++;
            } catch {}
          }

          if (isOperationGenActive(opGenId)) {
            await safeStorageSet({
              syncState: { active: true, current: i + 1, total, etaSec: Math.max(0, Math.ceil(((total - (i + 1)) * 1100) / 1000)), opLabel: t("opLblUnify", "🔧 Unificando destino"), msg: t("bgUnifyProgress", "Unificando destino...") }
            });
          }

          if (i < total - 1 && !cancelRequested && isOperationGenActive(opGenId)) {
            const uDelay = 480 + Math.floor(Math.random() * 200);
            await new Promise(resolve => setTimeout(resolve, uDelay));
          }
        }

        const durationMs = performance.now() - t0;
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: {
              active: false,
              current: total,
              total,
              msg: t("bgUnifyDone", `🔧 ${fixedCount} pestaña(s) unificada(s) a "${majority.displayName}".`, { count: fixedCount, dest: majority.displayName })
            }
          });
          syncFinalized = true;
          releaseOperationLock(opName, opGenId);
          await captureOpenGroupsToVault(false, false, false, targetPruneKey);
          await updateBadgeCounter(gid, true);
        }
        recordPerfLog("PERF", "ZONE_GUARD", `Unificación completada: ${fixedCount}/${total} pestañas corregidas a "${majority.displayName}".`, durationMs);
      } catch (err) {
        recordPerfLog("ERR", "ZONE_GUARD", `Error al unificar destino en vivo: ${err.message}`);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err, "errUnifyGeneric", "No se pudo unificar el destino del grupo.")}` }
          });
          syncFinalized = true;
        }
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();
    return true;
  }

  if (request.action === "fixLiveGroupDuplicates") {
    const mode = request.mode === "close" ? "close" : "convert";
    const gid = Number(request.groupId);
    let lock = null;
    let opName = "";

    const workPromise = (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        const res = { ok: false, error: t("errInvalidGroup", "Grupo no válido.") };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      opName = mode === "close" ? t("opLockCloseDups", "Cierre de pestañas duplicadas") : t("opLockFixDups", "Ajuste de ocupación duplicada");
      lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        const res = { ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      if (!request.waitResult) sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        tabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));

        if (tabs.length === 0) {
          const msg = t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.");
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg } });
          syncFinalized = true;
          return { ok: false, error: msg };
        }

        let grpTitle = "";
        try {
          const g = await browser.tabGroups.get(gid);
          grpTitle = String(g?.title || "").trim();
        } catch {}

        const storedVault = await browser.storage.local.get("savedGroupsVault");
        const vaultMatch = findVaultEntryForGroupTitle(storedVault.savedGroupsVault || {}, grpTitle);
        const effectiveDest = getEffectiveGroupDestination(vaultMatch?.group || { title: grpTitle });
        const targetPruneKey = vaultMatch?.key || normalizeGroupKey(grpTitle);

        const occHealth = analyzeOccupancyHealth(tabs, 2);
        if (!occHealth.hasDuplicates) {
          const msg = t("bgOccNoDuplicates", "✅ No hay pestañas con ocupación duplicada en este grupo.");
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg } });
          syncFinalized = true;
          return { ok: true, msg };
        }

        // Plantilla mayoritaria de destino + fechas de la 1ra pestaña para evitar desfases al convertir
        const zoneAnalysis = analyzeDestinationConsistency(tabs, effectiveDest);
        const templateUrl = zoneAnalysis.majority?.templateUrl || cleanBookingUrlParams(tabs[0].url);
        let leadIn = null;
        let leadOut = null;
        try {
          const leadU = new URL(tabs[0].url);
          leadIn = leadU.searchParams.get("checkin");
          leadOut = leadU.searchParams.get("checkout");
        } catch {}

        let finalMsg = "";

        if (mode === "close") {
          const idsToClose = occHealth.allDuplicateTabIds;
          recordPerfLog("INFO", "OCCUPANCY_GUARD", `Cerrando ${idsToClose.length} pestaña(s) duplicada(s) (${occHealth.duplicateAdultsSummary}) en grupo "${grpTitle}".`);
          await safeStorageSet({
            syncState: { active: true, current: 0, total: idsToClose.length, etaSec: 1, opLabel: t("opLblOcc", "✨ Escalera ocupación"), msg: t("bgOccFixing", "Corrigiendo ocupación duplicada...") }
          });

          if (idsToClose.length > 0) {
            await browser.tabs.remove(idsToClose);
          }

          finalMsg = t("bgOccClosedDone", `🧹 ${idsToClose.length} pestaña(s) duplicada(s) cerrada(s).`, { count: idsToClose.length });
          await safeStorageSet({
            syncState: { active: false, current: idsToClose.length, total: idsToClose.length, msg: finalMsg }
          });
          syncFinalized = true;

          const durationMs = performance.now() - t0;
          releaseOperationLock(opName, lock.genId);
          await captureOpenGroupsToVault(false, false, false, targetPruneKey);
          await updateBadgeCounter(gid, true);
          recordPerfLog("PERF", "OCCUPANCY_GUARD", `Duplicadas cerradas en "${grpTitle}": ${idsToClose.length} (${occHealth.duplicateAdultsSummary}).`, durationMs);
          return { ok: true, msg: finalMsg };
        } else {
          // Modo "convert": reasignar cada duplicado a un escalón faltante (ej. 3p -> 2p) y cerrar sobrantes si quedan
          const targets = occHealth.reassignments;
          const extras = occHealth.extraDuplicateTabIds;
          const totalOps = targets.length + extras.length;

          recordPerfLog(
            "INFO",
            "OCCUPANCY_GUARD",
            `Ajustando ocupación en "${grpTitle}": ${targets.map(r => `${r.fromAdults}p→${r.toAdults}p`).join(", ")}${extras.length > 0 ? ` (+${extras.length} sobrantes a cerrar)` : ""}.`
          );

          await safeStorageSet({
            syncState: { active: true, current: 0, total: Math.max(1, totalOps), etaSec: Math.max(1, Math.ceil((targets.length * 480 + 1200) / 1000)), opLabel: t("opLblOcc", "✨ Escalera ocupación"), msg: t("bgOccFixing", "Corrigiendo ocupación duplicada...") }
          });

          const expectedTargets = new Map();
          const dupInFlight = new Set();
          const detailTags = [];
          let convertedCount = 0;

          for (let i = 0; i < targets.length; i++) {
            if (cancelRequested || !isOperationGenActive(opGenId)) break;
            const r = targets[i];
            let newUrl = buildLadderTabUrl(templateUrl, r.toAdults);
            if (newUrl && leadIn && leadOut) {
              const datedUrl = buildDirectTargetUrl(newUrl, leadIn, leadOut);
              if (datedUrl) newUrl = datedUrl;
            }
            if (newUrl && r.tabId !== null) {
              await waitForConcurrencySlot(dupInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
              if (cancelRequested || !isOperationGenActive(opGenId)) break;
              await purgeTabsSessionTelemetry(r.tabId);
              pendingPostLoadGuards.delete(r.tabId);
              tabLoadingSinceMs.set(r.tabId, Date.now());
              await browser.tabs.update(r.tabId, { url: newUrl });
              dupInFlight.add(r.tabId);
              if (leadIn && leadOut) {
                expectedTargets.set(r.tabId, { newIn: leadIn, newOut: leadOut, expectedUrl: newUrl, expectedAdults: r.toAdults });
              }
              convertedCount++;
              detailTags.push(`${r.fromAdults}p→${r.toAdults}p`);
            }

            if (isOperationGenActive(opGenId)) {
              await safeStorageSet({
                syncState: { active: true, current: i + 1, total: Math.max(1, totalOps), etaSec: Math.max(0, Math.ceil(((targets.length - (i + 1)) * 480) / 1000)), opLabel: t("opLblOcc", "✨ Escalera ocupación"), msg: t("bgOccFixing", "Corrigiendo ocupación duplicada...") }
              });
            }

            if (i < targets.length - 1 && !cancelRequested && isOperationGenActive(opGenId)) {
              await new Promise(resolve => setTimeout(resolve, 420));
            }
          }

          let closedExtraCount = 0;
          if (!cancelRequested && isOperationGenActive(opGenId) && extras.length > 0) {
            await browser.tabs.remove(extras);
            closedExtraCount = extras.length;
          }

          if (expectedTargets.size > 0 && !cancelRequested && isOperationGenActive(opGenId)) {
            await verifyAndFixTabDates(expectedTargets);
          }

          const closedPart = closedExtraCount > 0
            ? t("bgOccClosedExtraPart", ` y ${closedExtraCount} sobrante(s) cerrada(s)`, { count: closedExtraCount })
            : "";
          finalMsg = t("bgOccConvertedDone", `🛠️ ${convertedCount} duplicada(s) ajustada(s) (${detailTags.join(", ")})${closedPart}.`, {
            converted: convertedCount,
            details: detailTags.join(", "),
            closedPart
          });

          const durationMs = performance.now() - t0;
          if (isOperationGenActive(opGenId)) {
            await safeStorageSet({
              syncState: { active: false, current: totalOps, total: totalOps, msg: finalMsg }
            });
            syncFinalized = true;
            releaseOperationLock(opName, opGenId);
            await captureOpenGroupsToVault(false, false, false, targetPruneKey);
            await updateBadgeCounter(gid, true);
          }
          recordPerfLog("PERF", "OCCUPANCY_GUARD", `Ajuste completado en "${grpTitle}": ${detailTags.join(", ")}${closedPart}.`, durationMs);
          return { ok: true, msg: finalMsg };
        }
      } catch (err) {
        recordPerfLog("ERR", "OCCUPANCY_GUARD", `Error al corregir duplicados en vivo: ${err.message}`);
        const errTxt = formatUserFriendlyError(err);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: `❌ ${errTxt}` }
          });
          syncFinalized = true;
        }
        return { ok: false, error: errTxt };
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          if (lock?.ok) releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();

    if (request.waitResult) {
      workPromise.then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    } else {
      workPromise.catch(() => {});
    }
    return true;
  }

  if (request.action === "completeLiveGroupLadder") {
    const gid = Number(request.groupId);
    let lock = null;
    let opName = "";
    const workPromise = (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        const res = { ok: false, error: t("errInvalidGroup", "Grupo no válido.") };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      opName = t("opLockLiveLadder", "Autocompletado de escalera en vivo");
      lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        const res = { ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      if (!request.waitResult) sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const bookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));

        if (bookingTabs.length === 0) {
          const msg = t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.");
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg } });
          syncFinalized = true;
          return { ok: false, error: msg };
        }

        let grpTitle = "";
        let wasCollapsed = false;
        let grpColor = "blue";
        try {
          const g = await browser.tabGroups.get(gid);
          grpTitle = String(g?.title || "").trim();
          wasCollapsed = Boolean(g?.collapsed);
          grpColor = normalizeFirefoxColor(g?.color);
        } catch {}

        const storedVault = await browser.storage.local.get("savedGroupsVault");
        const vaultMatch = findVaultEntryForGroupTitle(storedVault.savedGroupsVault || {}, grpTitle);
        const effectiveDest = getEffectiveGroupDestination(vaultMatch?.group || { title: grpTitle });

        const occHealth = analyzeOccupancyHealth(bookingTabs, 2);
        const missingList = occHealth.missingOrdered || [];
        if (missingList.length === 0) {
          const msg = t("bgOccCompleteAlready", "✅ La escalera abierta de este grupo ya está completa.");
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg } });
          syncFinalized = true;
          return { ok: true, msg };
        }

        const zoneAnalysis = analyzeDestinationConsistency(bookingTabs, effectiveDest);
        const templateUrl = zoneAnalysis.majority?.templateUrl || cleanBookingUrlParams(bookingTabs[0].url);
        const destLabel = zoneAnalysis.majority?.displayName || grpTitle || "Booking.com";
        const targetWinId = bookingTabs[0].windowId;

        let leadIn = null;
        let leadOut = null;
        try {
          const leadU = new URL(bookingTabs[0].url);
          leadIn = leadU.searchParams.get("checkin");
          leadOut = leadU.searchParams.get("checkout");
        } catch {}

        const wakeTabs = Boolean(request.wakeTabs);
        const isDescending = Boolean(occHealth.isDescending);
        const progressLabel = wakeTabs
          ? t("bgOccCompletingAwake", "Completando y despertando escalera...")
          : t("bgOccCompleting", "Completando escalera en vivo (0 RAM)...");

        recordPerfLog(
          "INFO",
          "LADDER_BUILD",
          `Completando escalera en vivo en "${grpTitle}": faltan ${missingList.map(m => `${m}p`).join(", ")} (${isDescending ? "descendente" : "ascendente"}, modo ${wakeTabs ? `despiertas · cola progresiva máx. ${MAX_CONCURRENT_LOADS} en paralelo` : "0 RAM"}).`
        );

        await safeStorageSet({
          syncState: {
            active: true,
            opLabel: t("opLblOcc", "✨ Escalera ocupación"),
            current: 0,
            total: missingList.length,
            etaSec: wakeTabs ? Math.max(1, Math.ceil((missingList.length * (missingList.length > 6 ? 1020 : 900)) / 1000)) : 1,
            msg: progressLabel
          }
        });

        const createdIds = [];
        const addedLabels = [];
        const expectedTargets = new Map();
        const ladderLiveInFlight = new Set();

        for (let i = 0; i < missingList.length; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const adults = missingList[i];
          let builtUrl = buildLadderTabUrl(templateUrl, adults);
          if (builtUrl && leadIn && leadOut) {
            const dated = buildDirectTargetUrl(builtUrl, leadIn, leadOut);
            if (dated) builtUrl = dated;
          }
          if (!builtUrl) continue;

          if (wakeTabs) {
            await waitForConcurrencySlot(ladderLiveInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
            if (cancelRequested || !isOperationGenActive(opGenId)) break;
          }

          const tabTitle = `${destLabel} (${adults} adultos) - Booking.com`;
          const nt = wakeTabs
            ? await createAwakeBookingTab(builtUrl, targetWinId)
            : await createSuspendedBookingTab(builtUrl, tabTitle, targetWinId);
          if (wakeTabs) {
            tabLoadingSinceMs.set(nt.id, Date.now());
            ladderLiveInFlight.add(nt.id);
          }
          await browser.tabs.group({ groupId: gid, tabIds: [nt.id] });
          createdIds.push(nt.id);
          addedLabels.push(`${adults}p`);
          if (wakeTabs && leadIn && leadOut) {
            expectedTargets.set(nt.id, { newIn: leadIn, newOut: leadOut, expectedUrl: builtUrl, expectedAdults: adults });
          }

          const stepBaseMs = missingList.length > 6 ? 900 : 780;
          if (isOperationGenActive(opGenId)) {
            await safeStorageSet({
              syncState: {
                active: true,
                opLabel: t("opLblOcc", "✨ Escalera ocupación"),
                current: i + 1,
                total: missingList.length,
                etaSec: wakeTabs ? Math.max(0, Math.ceil(((missingList.length - (i + 1)) * (stepBaseMs + 120)) / 1000)) : 0,
                msg: progressLabel
              }
            });
          }

          if (wakeTabs && i < missingList.length - 1 && !cancelRequested && isOperationGenActive(opGenId)) {
            const ladderDelay = stepBaseMs + Math.floor(Math.random() * 240);
            await new Promise(resolve => setTimeout(resolve, ladderDelay));
          }
        }

        // Reordenar las pestañas dentro del grupo respetando el orden natural (ej. 10p → 2p o 2p → 10p)
        if (createdIds.length > 0 && isOperationGenActive(opGenId)) {
          try {
            const updatedGroupTabs = await browser.tabs.query({ groupId: gid });
            updatedGroupTabs.sort((a, b) => a.index - b.index);
            const startIndex = updatedGroupTabs.length > 0 ? updatedGroupTabs[0].index : 0;

            const desiredOrder = [...updatedGroupTabs].sort((a, b) => {
              let na = NaN;
              let nb = NaN;
              try { na = Number(new URL(a.url).searchParams.get("group_adults")); } catch {}
              try { nb = Number(new URL(b.url).searchParams.get("group_adults")); } catch {}
              if (!Number.isFinite(na) && !Number.isFinite(nb)) return a.index - b.index;
              if (!Number.isFinite(na)) return 1;
              if (!Number.isFinite(nb)) return -1;
              if (na === nb) return a.index - b.index;
              return isDescending ? nb - na : na - nb;
            });

            for (let pos = 0; pos < desiredOrder.length; pos++) {
              try { await browser.tabs.move(desiredOrder[pos].id, { index: startIndex + pos }); } catch {}
            }
          } catch {}

          if (wakeTabs) {
            if (wasCollapsed && browser.tabGroups && browser.tabGroups.update) {
              try { await browser.tabGroups.update(gid, { collapsed: false }); } catch {}
            }
            if (expectedTargets.size > 0 && !cancelRequested && isOperationGenActive(opGenId)) {
              await verifyAndFixTabDates(expectedTargets);
            }
          } else {
            if (browser.tabs.discard) {
              try { await browser.tabs.discard(createdIds); } catch {}
            }
            if (wasCollapsed) {
              await enforceGroupCollapsedAndDiscarded(gid, grpTitle, grpColor, createdIds);
            }
          }
        }

        const durationMs = performance.now() - t0;
        const listStr = addedLabels.join(", ");
        const finalMsg = wakeTabs
          ? t("bgOccCompletedLiveAwake", `✨ Escalera completada en "${grpTitle}": +${createdIds.length} pestaña(s) (${listStr}) en orden y despiertas.`, {
              title: grpTitle,
              count: createdIds.length,
              list: listStr
            })
          : t("bgOccCompletedLive", `✨ Escalera completada en "${grpTitle}": +${createdIds.length} pestaña(s) (${listStr}) en orden (0 RAM).`, {
              title: grpTitle,
              count: createdIds.length,
              list: listStr
            });

        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: missingList.length, total: missingList.length, msg: finalMsg }
          });
          syncFinalized = true;
          releaseOperationLock(opName, opGenId);
          await captureOpenGroupsToVault(false, false, false);
          await updateBadgeCounter(gid, true);
        }
        recordPerfLog("PERF", "LADDER_BUILD", `Escalera en vivo completada en "${grpTitle}": +${createdIds.length} (${listStr}) en orden (${wakeTabs ? "despiertas" : "0-RAM"}).`, durationMs);
        return { ok: true, msg: finalMsg };
      } catch (err) {
        recordPerfLog("ERR", "LADDER_BUILD", `Error al completar escalera en vivo: ${err.message}`);
        const errTxt = formatUserFriendlyError(err);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: `❌ ${errTxt}` }
          });
          syncFinalized = true;
        }
        return { ok: false, error: errTxt };
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          if (lock?.ok) releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();

    if (request.waitResult) {
      workPromise.then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    } else {
      workPromise.catch(() => {});
    }
    return true;
  }

  if (request.action === "reorderLiveGroupLadder") {
    const gid = Number(request.groupId);
    let lock = null;
    let opName = "";

    const workPromise = (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        const res = { ok: false, error: t("errInvalidGroup", "Grupo no válido.") };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      opName = t("opLockSortLadder", "Reordenamiento de escalera");
      lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        const res = { ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) };
        if (!request.waitResult) sendResponse(res);
        return res;
      }
      if (!request.waitResult) sendResponse({ started: true });

      const t0 = performance.now();
      let syncFinalized = false;
      try {
        const tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const bookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));

        if (bookingTabs.length < 2) {
          const msg = t("bgOccAlreadyOrdered", "✅ Las pestañas de este grupo ya están en orden descendente.");
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg } });
          syncFinalized = true;
          return { ok: true, msg };
        }

        let grpTitle = "";
        try {
          const g = await browser.tabGroups.get(gid);
          grpTitle = String(g?.title || "").trim();
        } catch {}

        const occHealth = analyzeOccupancyHealth(bookingTabs, 2);
        const orderLabel = occHealth.orderLabel || "10p→2p";

        await safeStorageSet({
          syncState: { active: true, current: 0, total: tabs.length, etaSec: 1, opLabel: t("opLblOcc", "✨ Escalera ocupación"), msg: t("bgOccReordering", `Reordenando escalera (${orderLabel})...`, { order: orderLabel }) }
        });

        const startIndex = tabs[0].index;
        const desiredOrder = [...tabs].sort((a, b) => {
          let na = NaN;
          let nb = NaN;
          try { na = Number(new URL(a.url).searchParams.get("group_adults")); } catch {}
          try { nb = Number(new URL(b.url).searchParams.get("group_adults")); } catch {}
          if (!Number.isFinite(na) && !Number.isFinite(nb)) return a.index - b.index;
          if (!Number.isFinite(na)) return 1;
          if (!Number.isFinite(nb)) return -1;
          if (na === nb) return a.index - b.index;
          return nb - na; // Siempre descendente: 10p -> 9p -> ... -> 2p
        });

        for (let pos = 0; pos < desiredOrder.length; pos++) {
          try { await browser.tabs.move(desiredOrder[pos].id, { index: startIndex + pos }); } catch {}
        }

        const durationMs = performance.now() - t0;
        const finalMsg = t("bgOccReordered", `🔃 Escalera reordenada en "${grpTitle}" (${orderLabel}).`, {
          title: grpTitle,
          order: orderLabel
        });

        await safeStorageSet({
          syncState: { active: false, current: tabs.length, total: tabs.length, msg: finalMsg }
        });
        syncFinalized = true;

        releaseOperationLock(opName, lock.genId);
        await captureOpenGroupsToVault(false, false, false);
        await updateBadgeCounter(gid, true);
        recordPerfLog("PERF", "LADDER_BUILD", `Escalera reordenada en "${grpTitle}" (${orderLabel}).`, durationMs);
        return { ok: true, msg: finalMsg };
      } catch (err) {
        recordPerfLog("ERR", "LADDER_BUILD", `Error al reordenar escalera: ${err.message}`);
        const errTxt = formatUserFriendlyError(err);
        await safeStorageSet({
          syncState: { active: false, current: 0, total: 0, msg: `❌ ${errTxt}` }
        });
        syncFinalized = true;
        return { ok: false, error: errTxt };
      } finally {
        if (lock?.ok) releaseOperationLock(opName, lock.genId);
        if (!syncFinalized) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();

    if (request.waitResult) {
      workPromise.then(res => sendResponse(res)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    } else {
      workPromise.catch(() => {});
    }
    return true;
  }

  if (request.action === "getLiveOperationStatus") {
    sendResponse({
      ok: true,
      locked: isOperationLocked(),
      opName: activeOperationLock ? activeOperationLock.name : "",
      cancellable: Boolean(activeOperationLock && activeOperationLock.cancellable)
    });
    return false;
  }

  if (request.action === "stopProcess") {
    (async () => {
      await ensureI18nReady();
      if (activeOperationLock && activeOperationLock.cancellable) {
        cancelRequested = true;
        recordPerfLog("WARN", "CASCADE", `Cancelación solicitada por el usuario (${activeOperationLock.name}).`);
        sendResponse({ stopped: true, forcedReset: false });
        return;
      }
      if (!activeOperationLock) {
        // Auto-rescate: si background ya estaba libre pero el Popup conservaba syncState.active === true, limpiar de inmediato
        cancelRequested = false;
        const resetMsg = t("bgStopSyncedIdle", "⏹ Estado restablecido: listo para sincronizar.");
        await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: resetMsg } });
        recordPerfLog("WARN", "SYSTEM", "Auto-rescate en stopProcess: syncState huérfano limpiado porque no había operación activa.");
        sendResponse({ stopped: true, forcedReset: true, msg: resetMsg });
        return;
      }
      sendResponse({ stopped: false, forcedReset: false });
    })().catch(() => sendResponse({ stopped: true, forcedReset: false }));
    return true;
  }

  // Carga manual progresiva (máx. 2 en paralelo) de las pestañas omitidas por regla (< minCompPax)
  if (request.action === "loadDerivedGroupTabs") {
    const gid = Number(request.groupId);
    (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockLoadDerived", "Carga manual de pestañas derivadas");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;

      try {
        const rawTabs = await browser.tabs.query({ groupId: gid });
        rawTabs.sort((a, b) => a.index - b.index);
        const allBookingTabs = rawTabs.filter(t => t.url && isValidBookingUrl(t.url));
        const { minCompPax, ignoredPax: loadDerIgnored } = await resolveGroupMinCompetitivePaxById(gid);
        const { activeTabs, derivedTabs } = partitionTabsByMinCompPax(allBookingTabs, minCompPax, loadDerIgnored);

        if (derivedTabs.length === 0) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgLoadDerivedNone", "ℹ️ No hay pestañas omitidas por regla para cargar en este grupo.") } });
          syncFinalized = true;
          return;
        }

        // Tomar fechas objetivo de la 1ra pestaña competitiva para igualar las derivadas al vuelo
        let targetIn = null;
        let targetOut = null;
        const leadRefTab = activeTabs.find(t => isSearchResultsBookingUrl(t.url)) || activeTabs[0];
        if (leadRefTab && leadRefTab.url) {
          try {
            const u = new URL(leadRefTab.url);
            targetIn = u.searchParams.get("checkin");
            targetOut = u.searchParams.get("checkout");
          } catch {}
        }

        const adultsList = derivedTabs.map(getBookingTabAdults).filter(Number.isInteger).sort((a, b) => b - a);
        const rangeLbl = adultsList.length > 1
          ? `${adultsList[0]}p→${adultsList[adultsList.length - 1]}p`
          : (adultsList.length === 1 ? `${adultsList[0]}p` : `${derivedTabs.length}p`);
        const total = derivedTabs.length;

        recordPerfLog(
          "INFO",
          "TAB_DERIVED",
          `Carga manual de ${total} pestaña(s) omitida(s) por regla (${rangeLbl}, máx. ${MAX_CONCURRENT_LOADS} en paralelo${targetIn && targetOut ? `, fechas ${targetIn}→${targetOut}` : ""}).`
        );

        await safeStorageSet({
          syncState: {
            active: true,
            current: 0,
            total,
            etaSec: Math.max(2, Math.ceil((total * 1300) / 1000)),
            opLabel: t("opLblDerived", "🔎 Cargando derivadas"), msg: t("bgLoadingDerived", `Cargando pestañas opcionales (${rangeLbl}) progresivamente (máx. 2)...`, { range: rangeLbl })
          }
        });

        const derivedInFlight = new Set();
        const expectedTargets = new Map();
        let loadedCount = 0;

        for (let i = 0; i < total; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const tab = derivedTabs[i];
          await waitForConcurrencySlot(derivedInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
          if (cancelRequested || !isOperationGenActive(opGenId)) break;

          await purgeTabsSessionTelemetry(tab.id);
          pendingPostLoadGuards.delete(tab.id);
          tabLoadingSinceMs.set(tab.id, Date.now());

          let didNavigate = false;
          if (targetIn && targetOut) {
            let curIn = null;
            let curOut = null;
            try {
              const tu = new URL(tab.url);
              curIn = tu.searchParams.get("checkin");
              curOut = tu.searchParams.get("checkout");
            } catch {}
            if (!isSearchResultsBookingUrl(tab.url) || curIn !== targetIn || curOut !== targetOut) {
              const targetUrl = buildDirectTargetUrl(tab.url, targetIn, targetOut);
              if (targetUrl) {
                try {
                  await browser.tabs.update(tab.id, { url: targetUrl });
                  expectedTargets.set(tab.id, { newIn: targetIn, newOut: targetOut, expectedUrl: targetUrl, expectedAdults: getBookingTabAdults(tab) });
                  didNavigate = true;
                } catch {}
              }
            }
          }
          if (!didNavigate) {
            try {
              await browser.tabs.reload(tab.id);
            } catch {
              try { await browser.tabs.update(tab.id, { url: tab.url }); } catch {}
            }
          }
          derivedInFlight.add(tab.id);
          loadedCount++;

          await safeStorageSet({
            syncState: {
              active: true,
              current: i + 1,
              total,
              etaSec: Math.max(0, Math.ceil(((total - (i + 1)) * 1300) / 1000)),
              opLabel: t("opLblDerived", "🔎 Cargando derivadas"), msg: t("bgLoadingDerived", `Cargando pestañas opcionales (${rangeLbl}) progresivamente (máx. 2)...`, { range: rangeLbl })
            }
          });

          if (i < total - 1 && !cancelRequested) {
            const dDelay = 520 + Math.floor(Math.random() * 220);
            await new Promise(resolve => setTimeout(resolve, dDelay));
          }
        }

        if (expectedTargets.size > 0 && !cancelRequested) {
          await verifyAndFixTabDates(expectedTargets);
        }

        const durationMs = performance.now() - t0;
        const doneMsg = cancelRequested
          ? t("bgLoadDerivedCancelled", `⏹️ Carga manual detenida (${loadedCount}/${total}).`, { done: loadedCount, total })
          : t("bgLoadDerivedDone", `🔎 ${loadedCount} pestaña(s) opcional(es) (${rangeLbl}) cargada(s) progresivamente.`, { count: loadedCount, range: rangeLbl });

        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: loadedCount, total, msg: doneMsg }
          });
          syncFinalized = true;
        }
        recordPerfLog("PERF", "TAB_DERIVED", `Carga manual opcional finalizada (${loadedCount}/${total}, ${rangeLbl}).`, durationMs);
      } catch (err) {
        recordPerfLog("ERR", "TAB_DERIVED", `Error en carga manual opcional: ${err.message}`);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` } });
          syncFinalized = true;
        }
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgDerivedInterrupted", "⚠️ Carga opcional interrumpida.") } });
        }
      }
    })();

    return true;
  }

  // Refresco manual progresivo (máx. 2 en paralelo) de todas las pestañas Booking del grupo con purga RAM
  if (request.action === "refreshGroupTabs") {
    const gid = Number(request.groupId);
    (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockRefresh", "Refresco manual de grupo");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;
      broadcastFlatCompHighlightToGroup(gid, null).catch(() => {});

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const allBookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
        const { minCompPax: refMinComp, ignoredPax: refIgnoredPax } = await resolveGroupMinCompetitivePaxById(gid);
        tabs = partitionTabsByMinCompPax(allBookingTabs, refMinComp, refIgnoredPax).activeTabs;

        const total = tabs.length;
        if (total === 0) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.") } });
          syncFinalized = true;
          return;
        }

        try {
          await browser.tabs.update(tabs[0].id, { active: true });
        } catch {}

        recordPerfLog(
          "INFO",
          "TAB_REFRESH",
          `Iniciando refresco manual progresivo de ${total} pestaña(s) (máx. ${MAX_CONCURRENT_LOADS} en paralelo, foco en #${tabs[0].id}).`
        );

        await safeStorageSet({
          syncState: {
            active: true,
            opLabel: t("opLblRefresh", "🔄 Refrescando"),
            current: 0,
            total,
            etaSec: Math.max(2, Math.ceil((total * 1200) / 1000)),
            msg: t("bgRefreshingGroup", "Refrescando pestañas progresivamente (máx. 2)...")
          }
        });

        const refreshInFlight = new Set();
        let refreshedCount = 0;

        for (let i = 0; i < total; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const tab = tabs[i];
          await waitForConcurrencySlot(refreshInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
          if (cancelRequested || !isOperationGenActive(opGenId)) break;

          await purgeTabsSessionTelemetry(tab.id);
          pendingPostLoadGuards.delete(tab.id);
          tabLoadingSinceMs.set(tab.id, Date.now());

          try {
            await browser.tabs.reload(tab.id);
            refreshInFlight.add(tab.id);
            refreshedCount++;
          } catch {
            try {
              await browser.tabs.update(tab.id, { url: tab.url });
              refreshInFlight.add(tab.id);
              refreshedCount++;
            } catch {}
          }

          await safeStorageSet({
            syncState: {
              active: true,
              groupId: gid,
              opLabel: t("opLblRefresh", "🔄 Refrescando"),
              current: i + 1,
              total,
              pct: Math.min(95, Math.round(((i + 1) / Math.max(1, total)) * 90)),
              etaSec: Math.max(0, Math.ceil(((total - (i + 1)) * 1200) / 1000)),
              msg: t("bgRefreshingGroup", "Refrescando pestañas progresivamente (máx. 2)...")
            }
          });

          if (i < total - 1 && !cancelRequested) {
            const rDelay = 480 + Math.floor(Math.random() * 200);
            await new Promise(resolve => setTimeout(resolve, rDelay));
          }
        }
        if (refreshInFlight.size > 0 && !cancelRequested && isOperationGenActive(opGenId)) {
          await drainConcurrencySet(refreshInFlight, CONCURRENCY_STEP_WAIT_MS);
        }

        const durationMs = performance.now() - t0;
        const doneMsg = cancelRequested
          ? t("bgRefreshGroupCancelled", `⏹️ Refresco detenido (${refreshedCount}/${total}).`, { done: refreshedCount, total })
          : t("bgRefreshGroupDone", `🔄 ${refreshedCount} pestaña(s) refrescada(s) progresivamente.`, { count: refreshedCount });

        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: {
              active: false,
              current: refreshedCount,
              total,
              msg: doneMsg
            }
          });
          syncFinalized = true;
        }

        recordPerfLog(
          "PERF",
          "TAB_REFRESH",
          `Refresco manual finalizado (${refreshedCount}/${total} pestañas, máx. ${MAX_CONCURRENT_LOADS} en paralelo${cancelRequested ? ", detenido por usuario" : ""}).`,
          durationMs
        );
        releaseOperationLock(opName, opGenId);
        await updateBadgeCounter(gid, true);
        if (!cancelRequested && refreshedCount > 0) {
          dispatchPostLoadReadyOrAutoCopy(gid, { source: "TAB_REFRESH" }).catch(() => {});
        }
        browser.tabGroups?.get?.(gid).then(gm => {
          const zt = gm?.title && !isPhantomGroupTitle(gm.title) ? String(gm.title).trim() : "";
          if (zt) recordWorkActivity({ type: "ping", zone: zt }).catch(() => {});
        }).catch(() => {});
      } catch (err) {
        recordPerfLog("ERR", "TAB_REFRESH", `Error durante refresco manual de grupo: ${err.message}`);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` } });
          syncFinalized = true;
        }
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgRefreshInterrupted", "⚠️ Refresco interrumpido.") } });
        }
      }
    })();

    return true;
  }

  if (request.action === "wakeUpGroupTabs") {
    const gid = Number(request.groupId);
    (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockWake", "Despertar grupo");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const allBookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
        const { minCompPax: wakeMinComp, ignoredPax: wakeIgnoredPax } = await resolveGroupMinCompetitivePaxById(gid);
        tabs = partitionTabsByMinCompPax(allBookingTabs, wakeMinComp, wakeIgnoredPax).activeTabs;

        if (tabs.length === 0) {
          await safeStorageSet({ syncState: { active: false, current: 0, total: 0, msg: t("bgNoBookingTabs", "⚠️ No hay pestañas de Booking en este grupo.") } });
          syncFinalized = true;
          return;
        }

        try {
          await browser.tabs.update(tabs[0].id, { active: true });
        } catch {}

        const suspendedTabs = tabs.filter(t => t.discarded);
        const total = suspendedTabs.length;

        if (total === 0) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("bgAllAwake", "✅ Todas las pestañas del grupo ya están despiertas.") }
          });
          syncFinalized = true;
          recordPerfLog("INFO", "TAB_WAKE", `Foco ubicado en 1ra pestaña (#${tabs[0].id}); 0 pestañas estaban suspendidas.`);
          return;
        }

        recordPerfLog("INFO", "TAB_WAKE", `Despertando ${total} pestaña(s) suspendida(s) progresivamente (máx. ${MAX_CONCURRENT_LOADS} en paralelo) y enfocando 1ra pestaña (#${tabs[0].id}).`);

        await safeStorageSet({
          syncState: { active: true, current: 0, total, etaSec: Math.max(1, Math.ceil((total * 1100) / 1000)), opLabel: t("opLblWake", "⚡ Despertando"), msg: t("bgWakingProgress", "Despertando pestañas progresivamente...") }
        });

        const wakeInFlight = new Set();
        if (tabs[0] && tabs[0].id !== undefined) {
          wakeInFlight.add(tabs[0].id);
        }

        let wokenCount = 0;
        for (let i = 0; i < total; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const st = suspendedTabs[i];
          await waitForConcurrencySlot(wakeInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          await purgeTabsSessionTelemetry(st.id);
          try {
            if (st.id !== tabs[0].id) {
              tabLoadingSinceMs.set(st.id, Date.now());
              await browser.tabs.reload(st.id);
              wakeInFlight.add(st.id);
            }
            wokenCount++;
          } catch {
            try {
              tabLoadingSinceMs.set(st.id, Date.now());
              await browser.tabs.update(st.id, { url: st.url });
              wakeInFlight.add(st.id);
              wokenCount++;
            } catch {}
          }

          await safeStorageSet({
            syncState: { active: true, groupId: gid, current: i + 1, total, pct: Math.min(95, Math.round(((i + 1) / Math.max(1, total)) * 90)), etaSec: Math.max(0, Math.ceil(((total - (i + 1)) * 1100) / 1000)), opLabel: t("opLblWake", "⚡ Despertando"), msg: t("bgWakingProgress", "Despertando pestañas progresivamente...") }
          });

          if (i < total - 1 && !cancelRequested) {
            const wDelay = 480 + Math.floor(Math.random() * 200);
            await new Promise(resolve => setTimeout(resolve, wDelay));
          }
        }
        if (wakeInFlight.size > 0 && !cancelRequested && isOperationGenActive(opGenId)) {
          await drainConcurrencySet(wakeInFlight, CONCURRENCY_STEP_WAIT_MS);
        }

        const durationMs = performance.now() - t0;
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: {
              active: false,
              current: total,
              total,
              msg: t("bgWokenDone", `⚡ ${wokenCount} pestaña(s) despertadas (foco en 1ra pestaña).`, { count: wokenCount })
            }
          });
          syncFinalized = true;
        }
        recordPerfLog("PERF", "TAB_WAKE", `Grupo despertado (${wokenCount}/${total} pestañas activadas, foco en #${tabs[0].id}).`, durationMs);
        browser.tabGroups?.get?.(gid).then(gm => {
          const zt = gm?.title && !isPhantomGroupTitle(gm.title) ? String(gm.title).trim() : "";
          if (zt) recordWorkActivity({ type: "ping", zone: zt }).catch(() => {});
        }).catch(() => {});
      } catch (err) {
        recordPerfLog("ERR", "TAB_WAKE", `Error al despertar grupo: ${err.message}`);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` }
          });
          syncFinalized = true;
        }
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();

    return true;
  }

  // Igualar pestañas desfasadas dentro de un grupo (Sync Health Alert)
  if (request.action === "equalizeGroupTabs") {
    const gid = Number(request.groupId);
    (async () => {
      await ensureI18nReady();
      if (!Number.isInteger(gid) || gid < 0) {
        sendResponse({ ok: false, error: t("errInvalidGroup", "Grupo no válido.") });
        return;
      }
      const opName = t("opLockEqualize", "Igualación de fechas");
      const lock = acquireOperationLock(opName, true);
      if (!lock.ok) {
        sendResponse({ ok: false, busy: true, msg: t("warnOpBusy", `⚠️ Hay otra operación en curso (${lock.busyBy}).`, { busyBy: lock.busyBy }) });
        return;
      }
      sendResponse({ started: true });

      const opGenId = lock.genId;
      const t0 = performance.now();
      cancelRequested = false;
      let syncFinalized = false;
      broadcastFlatCompHighlightToGroup(gid, null).catch(() => {});

      try {
        let tabs = await browser.tabs.query({ groupId: gid });
        tabs.sort((a, b) => a.index - b.index);
        const allBookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
        const { minCompPax: eqMinComp, ignoredPax: eqIgnoredPax } = await resolveGroupMinCompetitivePaxById(gid);
        tabs = partitionTabsByMinCompPax(allBookingTabs, eqMinComp, eqIgnoredPax).activeTabs;

        if (tabs.length > 0) {
          try {
            await browser.tabs.update(tabs[0].id, { active: true });
          } catch {}
        }

        const isIsoDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "").trim());
        let targetIn = isIsoDate(request.targetIn) ? String(request.targetIn).trim() : "";
        let targetOut = isIsoDate(request.targetOut) ? String(request.targetOut).trim() : "";
        if (!targetIn || !targetOut) {
          for (const candidateTab of tabs) {
            if (!isSearchResultsBookingUrl(candidateTab.url)) continue;
            try {
              const cu = new URL(candidateTab.url);
              const cIn = (cu.searchParams.get("checkin") || "").trim();
              const cOut = (cu.searchParams.get("checkout") || "").trim();
              if (isIsoDate(cIn) && isIsoDate(cOut)) {
                targetIn = cIn;
                targetOut = cOut;
                break;
              }
            } catch {}
          }
        }
        if (!targetIn || !targetOut) {
          recordPerfLog("WARN", "EQUALIZE", "Igualación omitida: ninguna pestaña del grupo contiene fechas válidas (YYYY-MM-DD).");
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("bgEqualizeNoValidDates", "⚠️ No se encontraron fechas válidas para igualar.") }
          });
          syncFinalized = true;
          return;
        }
        const mismatched = tabs.filter(t => {
          if (!isSearchResultsBookingUrl(t.url)) return true;
          const u = new URL(t.url);
          return u.searchParams.get("checkin") !== targetIn || u.searchParams.get("checkout") !== targetOut;
        });

        const total = mismatched.length;
        if (total === 0) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("bgEqualizeAlready", "✅ Todas las pestañas ya están igualadas.") }
          });
          syncFinalized = true;
          return;
        }

        const healthySearchTabs = tabs.filter(t => isSearchResultsBookingUrl(t.url));
        const leadTemplateUrl = healthySearchTabs.length > 0 ? cleanBookingUrlParams(healthySearchTabs[0].url) : "";
        const healthyOcc = analyzeOccupancyHealth(healthySearchTabs, 2);
        const repairMissingQueue = [...(healthyOcc.missingOrdered || [])];
        const eqDelayBase = total > 6 ? 860 : 680;

        await safeStorageSet({
          syncState: { active: true, current: 0, total, etaSec: Math.max(2, Math.ceil((total * eqDelayBase + 1500) / 1000)), opLabel: t("opLblEqualize", "🔄 Igualando fechas"), msg: t("bgEqualizeProgress", "Igualando pestañas desfasadas...") }
        });

        const expectedTargets = new Map();
        const eqInFlight = new Set();
        let fixedCount = 0;
        let repairedCityCount = 0;

        for (let i = 0; i < total; i++) {
          if (cancelRequested || !isOperationGenActive(opGenId)) break;
          const tab = mismatched[i];
          let cleanUrl = null;
          let expectedAdults = null;

          if (!isSearchResultsBookingUrl(tab.url) && leadTemplateUrl) {
            const assignedAdults = repairMissingQueue.length > 0 ? repairMissingQueue.shift() : 2;
            const rebuilt = buildLadderTabUrl(leadTemplateUrl, assignedAdults);
            if (rebuilt) {
              cleanUrl = buildDirectTargetUrl(rebuilt, targetIn, targetOut);
              expectedAdults = assignedAdults;
              repairedCityCount++;
            }
          } else {
            cleanUrl = buildDirectTargetUrl(tab.url, targetIn, targetOut);
          }

          if (cleanUrl && cleanUrl !== tab.url) {
            await waitForConcurrencySlot(eqInFlight, MAX_CONCURRENT_LOADS, CONCURRENCY_STEP_WAIT_MS);
            if (cancelRequested || !isOperationGenActive(opGenId)) break;
            await purgeTabsSessionTelemetry(tab.id);
            pendingPostLoadGuards.delete(tab.id);
            tabLoadingSinceMs.set(tab.id, Date.now());
            try {
              await browser.tabs.update(tab.id, { url: cleanUrl });
              eqInFlight.add(tab.id);
              expectedTargets.set(tab.id, { newIn: targetIn, newOut: targetOut, expectedUrl: cleanUrl, expectedAdults });
              fixedCount++;
            } catch {}
          }

          await safeStorageSet({
            syncState: { active: true, current: i + 1, total, etaSec: Math.max(1, Math.ceil(((total - (i + 1)) * eqDelayBase + 1500) / 1000)), opLabel: t("opLblEqualize", "🔄 Igualando fechas"), msg: t("bgEqualizeProgress", "Igualando pestañas desfasadas...") }
          });

          if (i < total - 1 && !cancelRequested) {
            const jitterDelay = Math.max(480, eqDelayBase + Math.floor(Math.random() * 260) - 100);
            await new Promise(resolve => setTimeout(resolve, jitterDelay));
          }
        }

        if (expectedTargets.size > 0 && !cancelRequested) {
          await verifyAndFixTabDates(expectedTargets);
        }

        const durationMs = performance.now() - t0;
        const cityTag = repairedCityCount > 0
          ? t("bgEqualizeCityRepaired", ` [${repairedCityCount} /city/ reparadas]`, { count: repairedCityCount })
          : "";
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: {
              active: false,
              current: total,
              total,
              msg: `${t("bgEqualizeDone", `✅ ${fixedCount} pestaña(s) desfasada(s) igualadas (${targetIn} → ${targetOut}).`, { count: fixedCount, inDate: targetIn, outDate: targetOut })}${cityTag}`
            }
          });
          syncFinalized = true;
        }

        releaseOperationLock(opName, opGenId);
        await captureOpenGroupsToVault(false, false, false);
        await updateBadgeCounter(gid, true);
        recordPerfLog("PERF", "EQUALIZE", `Igualadas ${fixedCount} pestañas desfasadas (${targetIn} → ${targetOut}).`, durationMs);
        browser.tabGroups?.get?.(gid).then(gm => {
          const zt = gm?.title && !isPhantomGroupTitle(gm.title) ? String(gm.title).trim() : "";
          if (zt) recordWorkActivity({ type: "ping", zone: zt }).catch(() => {});
        }).catch(() => {});
      } catch (err) {
        recordPerfLog("ERR", "EQUALIZE", `Error al igualar desfase: ${err.message}`);
        if (isOperationGenActive(opGenId)) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: `❌ ${formatUserFriendlyError(err)}` }
          });
          syncFinalized = true;
        }
      } finally {
        const stillOwned = isOperationGenActive(opGenId);
        if (stillOwned) {
          cancelRequested = false;
          releaseOperationLock(opName, opGenId);
        }
        if (!syncFinalized && stillOwned) {
          await safeStorageSet({
            syncState: { active: false, current: 0, total: 0, msg: t("statusReady", "Listo para sincronizar") }
          });
        }
      }
    })();

    return true;
  }

  // F2: Escrituras centralizadas y serializadas en storage.local (evita race conditions Popup/Manager/Background)
  if (request.action === "catalogSaveState") {
    runCatalogWriteMutex(async () => {
      try {
        if (request.undoSpec) {
          await pushLocalUndoSnapshot(request.undoSpec);
        }
        const normalized = normalizePropertiesCatalog(request.catalog);
        const wr = await safeStorageSet({ propertiesCatalog: normalized });
        if (!wr.ok) {
          return { ok: false, error: wr.error || formatUserFriendlyError(null) };
        }
        if (request.logMsg) {
          recordPerfLog("INFO", "CATALOG", String(request.logMsg));
        }
        return { ok: true, catalog: normalized };
      } catch (err) {
        return { ok: false, error: formatUserFriendlyError(err) };
      }
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "vaultMutateBatch") {
    runCatalogWriteMutex(async () => {
      try {
        if (request.undoSpec) {
          await pushLocalUndoSnapshot(request.undoSpec);
        }
        const op = String(request.op || "");
        const st = await browser.storage.local.get("savedGroupsVault");
        const vault = Object.assign(Object.create(null), st.savedGroupsVault || {});
        if (op === "deleteKey" && request.groupKey) {
          delete vault[String(request.groupKey)];
        } else if (op === "deleteKeys" && Array.isArray(request.groupKeys)) {
          request.groupKeys.forEach(k => { delete vault[String(k)]; });
        } else if (op === "clearVault") {
          for (const k of Object.keys(vault)) delete vault[k];
        } else {
          return { ok: false, error: t("errInvalidParams", "Parámetros no válidos.") };
        }
        const sortedVault = buildSortedVaultPreservingCase(vault);
        const wr = await safeStorageSet({ savedGroupsVault: sortedVault });
        if (!wr.ok) {
          return { ok: false, error: wr.error || formatUserFriendlyError(null) };
        }
        return { ok: true, count: Object.keys(sortedVault).length };
      } catch (err) {
        return { ok: false, error: formatUserFriendlyError(err) };
      }
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "runUndoRedoSerialized") {
    runCatalogWriteMutex(async () => {
      try {
        if (request.direction === "clear") {
          return await clearLocalUndoRedoHistory();
        }
        return request.direction === "redo"
          ? await popAndRestoreLatestRedoSnapshot()
          : await popAndRestoreUndoAtIndex(Number.isInteger(request.index) ? request.index : 0);
      } catch (err) {
        return { ok: false, error: formatUserFriendlyError(err) };
      }
    }).then(r => sendResponse(r)).catch(err => sendResponse({ ok: false, error: formatUserFriendlyError(err) }));
    return true;
  }

  if (request.action === "getNotifHistory") {
    browser.storage.local.get(NOTIF_HISTORY_KEY)
      .then(st => sendResponse({ ok: true, items: pruneNotificationHistory(st[NOTIF_HISTORY_KEY]) }))
      .catch(() => sendResponse({ ok: false, items: [] }));
    return true;
  }

  if (request.action === "markNotifHistoryRead") {
    runStatsWriteMutex(async () => {
      const st = await browser.storage.local.get(NOTIF_HISTORY_KEY);
      const list = pruneNotificationHistory(st[NOTIF_HISTORY_KEY]).map(it => ({ ...it, read: true }));
      await safeStorageSet({ [NOTIF_HISTORY_KEY]: list });
      return { ok: true, items: list };
    }).then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "clearNotifHistory") {
    runStatsWriteMutex(async () => {
      await safeStorageSet({ [NOTIF_HISTORY_KEY]: [] });
      return { ok: true };
    }).then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "pingWorkActivity") {
    const pingCat = request.category === "config" ? "config" : "search";
    recordWorkActivity({ type: "ping", category: pingCat })
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "handleRestReminderAction") {
    const sub = String(request.subAction || "").trim();
    if (sub === "consume_pending_game" && isFromContentScript) {
      sendResponse({ ok: false, error: "Forbidden action." });
      return false;
    }
    (async () => {
      await hydrateRestReminderStateOnce();
      const now = Date.now();
      if (sub === "play_now") {
        restReminderState.pendingGameLaunch = true;
        restReminderState.phase = 2;
        restReminderState.snoozedUntilMs = now + 15 * 60 * 1000;
        await persistRestReminderState();
        await safeStorageSet({ extensionEnabled: false });
        await setStatusBadge("OK");
        recordPerfLog("INFO", "WELLNESS", "Modo descanso activado para minijuego de 30s (Fase 1).");
        return { ok: true, mode: "play_now" };
      }
      if (sub === "snooze_15") {
        restReminderState.phase = 0;
        restReminderState.snoozedUntilMs = now + 15 * 60 * 1000;
        await persistRestReminderState();
        recordPerfLog("INFO", "WELLNESS", "Recordatorio de descanso pospuesto 15 min.");
        return { ok: true, mode: "snooze_15" };
      }
      if (sub === "start_break_15") {
        restReminderState.workStreakSec = 0;
        restReminderState.phase = 0;
        restReminderState.snoozedUntilMs = now + 15 * 60 * 1000;
        restReminderState.pendingGameLaunch = false;
        restReminderState.breakUntilMs = now + 15 * 60 * 1000;
        await persistRestReminderState();
        await safeStorageSet({ extensionEnabled: false });
        recordPerfLog("INFO", "WELLNESS", "Pausa recomendada de 15 min iniciada (Fase 2).");
        return { ok: true, mode: "start_break_15" };
      }
      if (sub === "consume_pending_game") {
        const shouldLaunch = Boolean(restReminderState.pendingGameLaunch);
        const curPhase = restReminderState.phase;
        if (shouldLaunch) {
          restReminderState.pendingGameLaunch = false;
          await persistRestReminderState();
        }
        return { ok: true, pendingGameLaunch: shouldLaunch, phase: curPhase };
      }
      // dismiss / reset
      restReminderState.workStreakSec = 0;
      restReminderState.phase = 0;
      restReminderState.snoozedUntilMs = 0;
      restReminderState.pendingGameLaunch = false;
      await persistRestReminderState();
      return { ok: true, mode: "dismiss" };
    })().then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "recordRestActivity") {
    const senderUrl = String(sender?.url || "");
    if (!senderUrl.startsWith(browser.runtime.getURL(""))) {
      sendResponse({ ok: false });
      return false;
    }
    recordWorkActivity({
      type: "rest",
      durationSec: Number(request.durationSec) || 0,
      gamesDelta: Number(request.gamesDelta) > 0 ? 1 : 0
    })
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "clearWorkStats") {
    lastPingWorkActivityMs = 0;
    lastRestActivityMs = 0;
    runStatsWriteMutex(async () => {
      const wr = await safeStorageSet({ [WORK_STATS_KEY]: { lastActivityAt: 0, lastCategory: "", days: {} } });
      return { ok: wr.ok };
    }).then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "recordManualCopyEvent") {
    (async () => {
      const gid = Number(request.groupId);
      const iso = String(request.dateIso || "").trim();
      const nights = Number(request.nights) >= 2 ? 2 : 1;
      let zTitle = String(request.zoneName || "").trim();
      if (!zTitle && Number.isInteger(gid) && gid >= 0 && browser.tabGroups?.get) {
        try {
          const gm = await browser.tabGroups.get(gid);
          if (gm && gm.title) zTitle = String(gm.title).trim();
        } catch {}
      }
      if (!zTitle && Number.isInteger(gid) && gid >= 0) {
        zTitle = `Grupo #${gid}`;
      }
      if (zTitle && isValidIsoDateStr(iso)) {
        const copyDates = Array.isArray(request.allDates) && request.allDates.length > 0
          ? request.allDates.filter(isValidIsoDateStr)
          : [iso];
        await persistCalendarScanDates(zTitle, copyDates, nights);
        await recordWorkActivity({ type: "copy", zone: zTitle, nights, dates: copyDates });
      }
      return { ok: true };
    })().then(r => sendResponse(r)).catch(() => sendResponse({ ok: false }));
    return true;
  }

  if (request.action === "processTabs") {
    const res = runCascadeProcess(request.groupId, request.mode, request.customDate, "UI");
    sendResponse(res);
    return false;
  }
});

if (browser?.tabGroups?.onRemoved) {
  browser.tabGroups.onRemoved.addListener((grp) => {
    const gid = Number(grp?.id);
    if (Number.isInteger(gid) && gid >= 0) {
      groupFlatCompHighlightMap.delete(gid);
      hydrateFilterAndOwnMemoryOnce().then(() => {
        if (mutedFilterPromptGroups.delete(gid)) {
          return persistFilterAndOwnMemory();
        }
      }).catch(() => {});
      runSessionWriteMutex(async () => {
        const gf = await readSessionObj(SESSION_KEYS.GROUP_FILTERS);
        if (Object.hasOwn(gf, String(gid))) {
          delete gf[String(gid)];
          await writeSessionObj(SESSION_KEYS.GROUP_FILTERS, gf);
        }
      }).catch(() => {});
    }
  });
}

if (browser?.permissions?.onRemoved) {
  browser.permissions.onRemoved.addListener((removed) => {
    if (Array.isArray(removed?.permissions) && removed.permissions.includes("notifications")) {
      runCatalogWriteMutex(async () => {
        const st = await browser.storage.local.get("propertiesCatalog").catch(() => ({}));
        const cat = normalizePropertiesCatalog(st?.propertiesCatalog);
        if (cat.desktopNotificationsEnabled) {
          await safeStorageSet({
            propertiesCatalog: normalizePropertiesCatalog({ ...cat, desktopNotificationsEnabled: false })
          });
        }
      }).catch(() => {});
    }
  });
}

if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.uiLanguage) {
      initI18nLanguage(changes.uiLanguage.newValue || "auto");
    }
  });
}

initI18nLanguage().finally(async () => {
  try {
    const stCat = await browser.storage.local.get("propertiesCatalog");
    if (stCat?.propertiesCatalog?.decimalSeparator) {
      setActiveDecimalSeparator(stCat.propertiesCatalog.decimalSeparator);
    }
  } catch {}
  await hydrateNight1CopyStateOnce();
  await hydrateRateGuardStateOnce();
  await hydratePostLoadGuardsOnce();
  await hydratePendingAutoCopyStateOnce();
  await hydrateTabLoadingSinceOnce();
  await hydrateFilterAndOwnMemoryOnce();
  await hydrateRestReminderStateOnce();
  await isExtensionEnabledNow();
  await runExtensionBootTasks(null);
  await updateBadgeCounter();
});
