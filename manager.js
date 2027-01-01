// PriceRadar Pro / Precios Radar Pro v1.1.0 - Dedicated Backup, SHA-256 Integrity, Occupancy Ladder Verifier & Checkable Vault Manager by Atato

const managerAlert = document.getElementById("managerAlert");
const managerAlertText = document.getElementById("managerAlertText");
const mgrGroupCount = document.getElementById("mgrGroupCount");
const mgrTabCount = document.getElementById("mgrTabCount");
const mgrVaultGrid = document.getElementById("mgrVaultGrid");
const mgrDupGroupsPanel = document.getElementById("mgrDupGroupsPanel");
const mgrDupGroupsList = document.getElementById("mgrDupGroupsList");
const btnMgrMergeAllDups = document.getElementById("btnMgrMergeAllDups");
let cachedDuplicateGroupsInfo = { hasDuplicates: false, clusterCount: 0, totalExtraGroups: 0, totalRedundantTabs: 0, clusters: [] };

const vaultSelectBar = document.getElementById("vaultSelectBar");
const vaultSelectedCounter = document.getElementById("vaultSelectedCounter");
const btnVaultSelectAll = document.getElementById("btnVaultSelectAll");
const btnVaultDeselectAll = document.getElementById("btnVaultDeselectAll");
const btnRestoreSelectedVault = document.getElementById("btnRestoreSelectedVault");
const btnExportSelectedVault = document.getElementById("btnExportSelectedVault");
const btnDeleteSelectedVault = document.getElementById("btnDeleteSelectedVault");

const diffPanel = document.getElementById("diffPanel");
const diffSummary = document.getElementById("diffSummary");
const diffToolbar = document.getElementById("diffToolbar");
const diffSelectedCounter = document.getElementById("diffSelectedCounter");
const btnDiffSelectAll = document.getElementById("btnDiffSelectAll");
const btnDiffDeselectAll = document.getElementById("btnDiffDeselectAll");
const diffList = document.getElementById("diffList");
const btnExecuteRestore = document.getElementById("btnExecuteRestore");
const btnExecuteVaultOnly = document.getElementById("btnExecuteVaultOnly");
const storageQuotaBadge = document.getElementById("storageQuotaBadge");
const diffIntegrityNotice = document.getElementById("diffIntegrityNotice");
const diffCatalogWrap = document.getElementById("diffCatalogWrap");
const chkImportCatalogDiff = document.getElementById("chkImportCatalogDiff");
const lblImportCatalogDiff = document.getElementById("lblImportCatalogDiff");

// Modal de Edición Rápida de Grupo en Bóveda Local
const mgrEditGroupModal = document.getElementById("mgrEditGroupModal");
const editGroupNameInput = document.getElementById("editGroupNameInput");
const editGroupDestInput = document.getElementById("editGroupDestInput");
const editGroupColorGrid = document.getElementById("editGroupColorGrid");
const editGroupErrorBox = document.getElementById("editGroupErrorBox");
const btnEditGroupCancel = document.getElementById("btnEditGroupCancel");
const btnEditGroupSave = document.getElementById("btnEditGroupSave");

// Catálogo Local de Alojamientos Propios (Pax 2 = 50 €) y Palabras Clave Globales
const catalogSectionPanel = document.getElementById("catalogSectionPanel");
const catalogCountLabel = document.getElementById("catalogCountLabel");
const chkCatalogHighlightEnabled = document.getElementById("chkCatalogHighlightEnabled");
const chkMgrCrossZone = document.getElementById("chkMgrCrossZone");
const chkMgrFloorCmp = document.getElementById("chkMgrFloorCmp");
const chkMgrRanking = document.getElementById("chkMgrRanking");
const chkMgrIgnoreNew = document.getElementById("chkMgrIgnoreNew");
const chkMgrAvailAlerts = document.getElementById("chkMgrAvailAlerts");
const chkMgrCopyGreen = document.getElementById("chkMgrCopyGreen");
const chkMgrSmoothFlatComp = document.getElementById("chkMgrSmoothFlatComp");
const chkMgrUseOrigPrice = document.getElementById("chkMgrUseOrigPrice");
const chkMgrAutoCopyReady = document.getElementById("chkMgrAutoCopyReady");
const lblMgrNotifyReadyWrap = document.getElementById("lblMgrNotifyReadyWrap");
const chkMgrNotifyReady = document.getElementById("chkMgrNotifyReady");
const chkMgrRestReminderEnabled = document.getElementById("chkMgrRestReminderEnabled");
const selMgrRestMinutes = document.getElementById("selMgrRestMinutes");
const mgrRestCustomRow = document.getElementById("mgrRestCustomRow");
const inpMgrRestCustomMin = document.getElementById("inpMgrRestCustomMin");
const btnApplyMgrRestCustom = document.getElementById("btnApplyMgrRestCustom");
const mgrRestCustomErr = document.getElementById("mgrRestCustomErr");
const btnToggleMgrCurrExplorer = document.getElementById("btnToggleMgrCurrExplorer");
const btnCloseMgrCurrExplorer = document.getElementById("btnCloseMgrCurrExplorer");
const mgrCurrencyExplorer = document.getElementById("mgrCurrencyExplorer");
const mgrCurrencySearch = document.getElementById("mgrCurrencySearch");
const mgrCurrencyResults = document.getElementById("mgrCurrencyResults");
let cachedMgrAutoCopyEnabled = false;
const chkMgrNotifyCopy = document.getElementById("chkMgrNotifyCopy");
const chkMgrDesktopNotif = document.getElementById("chkMgrDesktopNotif");
const chkMgrNotifySound = document.getElementById("chkMgrNotifySound");
const chkMgrFilterPrompt = document.getElementById("chkMgrFilterPrompt");
const chkMgrSugOwnAlerts = document.getElementById("chkMgrSugOwnAlerts");
const selMgrNearbyRadius = document.getElementById("selMgrNearbyRadius");
let isMgrSyncActive = false;
const mgrCurrencySelect = document.getElementById("mgrCurrencySelect");
const chkKeywordsHighlightEnabled = document.getElementById("chkKeywordsHighlightEnabled");
const chkMgrTaggingMode = document.getElementById("chkMgrTaggingMode");
const catalogForm = document.getElementById("catalogForm");
const catalogFormWrap = document.getElementById("catalogFormWrap");
const btnToggleCatalogForm = document.getElementById("btnToggleCatalogForm");
const mgrCatalogKpiBar = document.getElementById("mgrCatalogKpiBar");
const mgrCatalogPrefsSummary = document.getElementById("mgrCatalogPrefsSummary");
const btnCloseManagerAlert = document.getElementById("btnCloseManagerAlert");
let catalogCustomRuleFilterOnly = false;

async function safeBgSendMessage(msg) {
  try {
    return await browser.runtime.sendMessage(msg);
  } catch (err) {
    return { ok: false, error: formatUserFriendlyError(err) };
  }
}

function setCatalogFormOpen(isOpen, focusInput = false) {
  if (!catalogFormWrap) return;
  catalogFormWrap.classList.toggle("hidden", !isOpen);
  if (btnToggleCatalogForm) {
    btnToggleCatalogForm.setAttribute("aria-expanded", isOpen ? "true" : "false");
    btnToggleCatalogForm.textContent = isOpen
      ? t("mgrBtnHideCatalogForm", "✕ Ocultar formulario")
      : t("mgrBtnNewCatalogItem", "➕ Nuevo alojamiento");
  }
  if (isOpen && focusInput && catNameInput) {
    catalogFormWrap.scrollIntoView({ behavior: "smooth", block: "nearest" });
    catNameInput.focus();
  }
}

function updateMgrCatalogPrefsSummary() {
  if (!mgrCatalogPrefsSummary) return;
  const curr = normalizeCurrencyCode(cachedCatalogState?.currency, DEFAULT_BASE_CURRENCY);
  const sym = (typeof getCurrencyMeta === "function" ? getCurrencyMeta(curr)?.symbol : "") || curr;
  const dec = normalizeDecimalSeparator(cachedCatalogState?.decimalSeparator);
  const decLbl = dec === "," ? "," : (dec === "." ? "." : t("langAuto", "Auto"));
  const refHex = sanitizeHighlightHex(cachedCatalogState?.refCompetitorColor || "#f97316", "#f97316");
  mgrCatalogPrefsSummary.textContent = `${curr} (${sym}) · ${decLbl} · ${refHex}`;
}

if (btnCloseManagerAlert) {
  btnCloseManagerAlert.addEventListener("click", () => {
    clearManagerAlertTimers();
    if (managerAlert) {
      managerAlert.classList.add("hidden");
      managerAlert.classList.remove("is-fading");
    }
  });
}

if (btnToggleCatalogForm) {
  btnToggleCatalogForm.addEventListener("click", () => {
    const opening = catalogFormWrap ? catalogFormWrap.classList.contains("hidden") : false;
    if (!opening && catEditIdInput && catEditIdInput.value) {
      resetCatalogForm();
    }
    setCatalogFormOpen(opening, opening);
  });
}
const catEditIdInput = document.getElementById("catEditIdInput");
const catDestIdInput = document.getElementById("catDestIdInput");
const catSlugInput = document.getElementById("catSlugInput");
const catZoneSelect = document.getElementById("catZoneSelect");
const catZoneCustomInput = document.getElementById("catZoneCustomInput");
const catNameInput = document.getElementById("catNameInput");
const catMinPax2Input = document.getElementById("catMinPax2Input");
const catMaxPaxInput = document.getElementById("catMaxPaxInput");
const mgrPax2Preview = document.getElementById("mgrPax2Preview");
const mgrCustomRatesDetails = document.getElementById("mgrCustomRatesDetails");
const catCustomRatesInput = document.getElementById("catCustomRatesInput");
const mgrLadderPreviewText = document.getElementById("mgrLadderPreviewText");
const mgrAnalyticsCount = document.getElementById("mgrAnalyticsCount");
const mgrCompRulesDetails = document.getElementById("mgrCompRulesDetails");
const catTargetRankSelect = document.getElementById("catTargetRankSelect");
const catDefaultMarginInput = document.getElementById("catDefaultMarginInput");
const catMarginMode2NSelect = document.getElementById("catMarginMode2NSelect");
const catCustomMarginsInput = document.getElementById("catCustomMarginsInput");
const mgrCompRulesPreviewText = document.getElementById("mgrCompRulesPreviewText");
const catUseCustomCompRule = document.getElementById("catUseCustomCompRule");
const btnApplyRuleToZone = document.getElementById("btnApplyRuleToZone");
const mgrZoneRuleBar = document.getElementById("mgrZoneRuleBar");
const mgrZoneRuleActiveName = document.getElementById("mgrZoneRuleActiveName");
const zoneRuleRankSelect = document.getElementById("zoneRuleRankSelect");
const zoneRuleDefaultMarginInput = document.getElementById("zoneRuleDefaultMarginInput");
const zoneRuleMarginMode2NSelect = document.getElementById("zoneRuleMarginMode2NSelect");
const zoneRuleOrigPriceSelect = document.getElementById("zoneRuleOrigPriceSelect");
const zoneRuleNearbyRadiusSelect = document.getElementById("zoneRuleNearbyRadiusSelect");
const zoneRuleCustomMarginsInput = document.getElementById("zoneRuleCustomMarginsInput");
const zoneRuleCascadeStepInput = document.getElementById("zoneRuleCascadeStepInput");
const mgrZoneRuleIgnoredRow = document.getElementById("mgrZoneRuleIgnoredRow");
const mgrLblMinPax2El = document.getElementById("mgrLblMinPax2El");
let mgrDraftZoneIgnoredPax = [];
const mgrZoneRuleSyncLockNotice = document.getElementById("mgrZoneRuleSyncLockNotice");
const mgrZoneRulePreviewText = document.getElementById("mgrZoneRulePreviewText");
const mgrZoneRuleExcBox = document.getElementById("mgrZoneRuleExcBox");
const mgrZoneRuleExcWarnText = document.getElementById("mgrZoneRuleExcWarnText");
const mgrZoneRuleClearExcChk = document.getElementById("mgrZoneRuleClearExcChk");
const mgrZoneRuleClearExcLabel = document.getElementById("mgrZoneRuleClearExcLabel");
const btnSaveZoneRule = document.getElementById("btnSaveZoneRule");
const btnClearZoneRule = document.getElementById("btnClearZoneRule");
const mgrPropColorRow = document.getElementById("mgrPropColorRow");
const btnCancelCatalogEdit = document.getElementById("btnCancelCatalogEdit");
const btnSaveCatalogItem = document.getElementById("btnSaveCatalogItem");
const catalogSearchInput = document.getElementById("catalogSearchInput");
const catalogZoneFilterSelect = document.getElementById("catalogZoneFilterSelect");
const catalogGrid = document.getElementById("catalogGrid");

// Subsección 4B: Palabras Clave Globales
const mgrKeywordsCount = document.getElementById("mgrKeywordsCount");
const mgrBrandPatternsInput = document.getElementById("mgrBrandPatternsInput");
const mgrBrandPatternsCount = document.getElementById("mgrBrandPatternsCount");
const btnMgrSaveBrandPatterns = document.getElementById("btnMgrSaveBrandPatterns");
const mgrBrandPatternsSuggestions = document.getElementById("mgrBrandPatternsSuggestions");
const mgrPatternColorRow = document.getElementById("mgrPatternColorRow");
const mgrPatternHexPreview = document.getElementById("mgrPatternHexPreview");
const mgrPatternHexInput = document.getElementById("mgrPatternHexInput");
const btnMgrApplyPatternHex = document.getElementById("btnMgrApplyPatternHex");
const btnMgrResetPatternColor = document.getElementById("btnMgrResetPatternColor");
const mgrKeywordForm = document.getElementById("mgrKeywordForm");
const mgrKwPhraseInput = document.getElementById("mgrKwPhraseInput");
const mgrKwColorRow = document.getElementById("mgrKwColorRow");
const mgrRefColorRow = document.getElementById("mgrRefColorRow");
const mgrRefHexPreview = document.getElementById("mgrRefHexPreview");
const mgrRefHexInput = document.getElementById("mgrRefHexInput");
const btnMgrApplyRefHex = document.getElementById("btnMgrApplyRefHex");
const btnMgrResetRefColor = document.getElementById("btnMgrResetRefColor");
const mgrKeywordsList = document.getElementById("mgrKeywordsList");

let editingGroupKey = null;
let editingGroupColor = "blue";
let cachedCatalogState = {
  highlightEnabled: true,
  crossZoneHighlightEnabled: true,
  compareFloorRateEnabled: true,
  rankingEnabled: true,
  ignoreLowReviewCompetitors: true,
  availabilityAlertsEnabled: true,
  keywordsHighlightEnabled: true,
  currency: DEFAULT_BASE_CURRENCY,
  taggingModeEnabled: false,
  defaultColor: DEFAULT_HIGHLIGHT_HEX,
  refCompetitorColor: DEFAULT_REF_COMP_HEX,
  zoneRules: Object.create(null),
  items: [],
  keywords: []
};
let selectedPropHighlightColor = DEFAULT_HIGHLIGHT_HEX;
let selectedKwHighlightColor = DEFAULT_KEYWORD_HEX;
let catalogSearchQuery = "";
let catalogZoneFilter = "ALL";
let pendingIncomingCatalog = null;
let pendingIncomingIsTemplate = false;
const diffHideRestoredWrap = document.getElementById("diffHideRestoredWrap");
const chkHideRestoredDiff = document.getElementById("chkHideRestoredDiff");
const lblHideRestoredDiff = document.getElementById("lblHideRestoredDiff");
const vaultFilterBar = document.getElementById("vaultFilterBar");
const vaultSearchInput = document.getElementById("vaultSearchInput");
const vaultFilterBtns = document.querySelectorAll(".vault-filter-btn");
const btnRestoreAllVault = document.getElementById("btnRestoreAllVault");
const btnDeleteAllVault = document.getElementById("btnDeleteAllVault");
const btnCopyProfilePath = document.getElementById("btnCopyProfilePath");

// Modal de Confirmación
const mgrConfirmModal = document.getElementById("mgrConfirmModal");
const mgrConfirmTitle = document.getElementById("mgrConfirmTitle");
const mgrConfirmDesc = document.getElementById("mgrConfirmDesc");
const mgrConfirmOptionWrap = document.getElementById("mgrConfirmOptionWrap");
const chkMgrConfirmOption = document.getElementById("chkMgrConfirmOption");
const lblMgrConfirmOption = document.getElementById("lblMgrConfirmOption");
const btnMgrConfirmCancel = document.getElementById("btnMgrConfirmCancel");
const btnMgrConfirmAccept = document.getElementById("btnMgrConfirmAccept");

let pendingMgrConfirmFn = null;
let currentDiffPlan = null;
let selectedVaultKeys = new Set();
let cachedVaultEntries = [];
let visibleVaultKeys = [];
let cachedLiveMap = Object.create(null);
let vaultSearchQuery = "";
let vaultActiveFilter = "all";
let hideRestoredInDiff = false;

function applyManagerTheme(themeConfig) {
  const palette = resolveThemePalette(themeConfig);
  const root = document.documentElement;
  root.style.setProperty("--bg-dark", palette.bgDark);
  root.style.setProperty("--bg-panel", palette.bgPanel);
  root.style.setProperty("--bg-card", palette.bgCard);
  root.style.setProperty("--text-main", palette.textMain);
  root.style.setProperty("--text-muted", palette.textMuted);
  root.style.setProperty("--blue-accent", palette.accent);
  root.style.setProperty("--btn-primary-bg", palette.btnBg);
  root.style.setProperty("--btn-primary-text", palette.btnText);
  root.style.setProperty("--border-color", palette.border);
  root.style.setProperty("--danger", palette.danger || "#f85149");
  root.style.setProperty("--danger-solid-bg", palette.dangerSolidBg || "#da3633");
  root.style.setProperty("--danger-bg", palette.dangerBg || "rgba(248, 81, 73, 0.15)");
  root.style.setProperty("--success", palette.success || "#2ea043");
  root.style.setProperty("--success-bg", palette.successBg || "rgba(46, 160, 67, 0.15)");
  root.style.setProperty("--warning", palette.warning || "#d29922");
  root.style.setProperty("--warning-bg", palette.warningBg || "rgba(210, 153, 34, 0.15)");
  root.style.setProperty("--success-text", palette.successText || "#3fb950");
  root.style.setProperty("--warning-text", palette.warningText || "#e3b341");
  root.style.setProperty("--warning-solid-fg", palette.warningSolidFg || "#0d1117");
  root.style.setProperty("--danger-text", palette.dangerText || "#ff6e67");
  root.style.setProperty("--vault-own-accent", palette.vaultOwnAccent || "#00d4ff");
  root.style.setProperty("color-scheme", palette.scheme);
  const seasonSpec = resolveSeasonalLoaderSpec(themeConfig);
  const animEnabled = !themeConfig || themeConfig.loaderAnimation !== false;
  root.classList.toggle("brp-no-anim", !animEnabled);
  root.style.setProperty(
    "--season-track",
    seasonSpec?.trackGradient || `linear-gradient(90deg, ${palette.btnBg}, ${palette.accent}, ${palette.btnBg})`
  );
}

if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener(async (changes, area) => {
    if (area !== "local") return;
    if (changes[UNDO_HISTORY_KEY] || changes[REDO_HISTORY_KEY]) {
      refreshUndoButtonUI();
    }
    if (changes[WORK_STATS_KEY] || changes[DAILY_ZONE_PLAN_KEY]) {
      cachedVaultSnapshot = null;
      if (changes[WORK_STATS_KEY] && typeof renderManagerWorkStats === "function") renderManagerWorkStats();
      renderVaultGrid();
    }
    if (changes.syncState) {
      applyManagerSyncRuleLock(Boolean(changes.syncState.newValue?.active));
    }
    if (changes.savedGroupsVault || changes.lastBackupExportAt || changes.backupReminderEnabled || changes.backupReminderDismissedAt) {
      if (typeof refreshManagerBackupReminder === "function") refreshManagerBackupReminder();
    }
    if (changes.themeConfig) {
      applyManagerTheme(changes.themeConfig.newValue);
    }
    if (changes.propertiesCatalog) {
      if (suppressNextLocalCatalogEvent) {
        suppressNextLocalCatalogEvent = false;
      } else {
        await renderCatalogSection();
        await renderVaultGrid();
      }
    }
    if (changes.uiLanguage) {
      await initI18nLanguage(changes.uiLanguage.newValue || "auto");
      applyI18nToDOM(document);
      syncManagerLangButtons();
      updateMgrPax2Preview();
      await renderCatalogSection();
      await renderVaultGrid();
      await renderManagerWorkStats();
    }
  });
}

let lastMgrActivityPingMs = 0;
let cachedMgrExtensionEnabled = true;
browser.storage.local.get("extensionEnabled").then(st => {
  cachedMgrExtensionEnabled = st.extensionEnabled !== false;
}).catch(() => {});
if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.extensionEnabled) {
      cachedMgrExtensionEnabled = changes.extensionEnabled.newValue !== false;
    }
  });
}
function notifyManagerUserActivity() {
  if (!cachedMgrExtensionEnabled) return;
  const now = Date.now();
  if (now - lastMgrActivityPingMs < 60000) return;
  lastMgrActivityPingMs = now;
  browser.runtime.sendMessage({ action: "pingWorkActivity", category: "config" }).catch(() => {});
}
document.addEventListener("click", notifyManagerUserActivity, { passive: true });
document.addEventListener("keydown", notifyManagerUserActivity, { passive: true });

browser.storage.local.get("themeConfig").then(st => {
  applyManagerTheme(st.themeConfig || { mode: "dark", seasonMode: "auto" });
});



const FIREFOX_PROFILE_PATHS_BY_OS = {
  win: { path: "%APPDATA%\\Mozilla\\Firefox\\Profiles", i18nKey: "mgrHelpLz4Step1Win" },
  mac: { path: "~/Library/Application Support/Firefox/Profiles/", i18nKey: "mgrHelpLz4Step1Mac" },
  linux: { path: "~/.mozilla/firefox/", i18nKey: "mgrHelpLz4Step1Linux" }
};
let selectedRecoveryOs = /Mac/i.test(navigator.platform || "") ? "mac" : (/Linux/i.test(navigator.platform || "") ? "linux" : "win");
const mgrHelpLz4Step1Box = document.getElementById("mgrHelpLz4Step1Box");
const osTabBtns = document.querySelectorAll(".os-tab-btn");

function syncRecoveryOsUI() {
  const cfg = FIREFOX_PROFILE_PATHS_BY_OS[selectedRecoveryOs] || FIREFOX_PROFILE_PATHS_BY_OS.win;
  osTabBtns.forEach(b => {
    const active = b.dataset.os === selectedRecoveryOs;
    b.classList.toggle("active", active);
    b.setAttribute("aria-selected", String(active));
    b.setAttribute("tabindex", active ? "0" : "-1");
  });
  if (mgrHelpLz4Step1Box) {
    mgrHelpLz4Step1Box.setAttribute("data-i18n", cfg.i18nKey);
    mgrHelpLz4Step1Box.textContent = t(cfg.i18nKey, cfg.path);
  }
}
osTabBtns.forEach(b => {
  b.addEventListener("click", () => {
    selectedRecoveryOs = b.dataset.os || "win";
    syncRecoveryOsUI();
  });
});
attachTablistKeyboardNav(document.getElementById("mgrLz4OsTablist"));
syncRecoveryOsUI();

if (btnCopyProfilePath) {
  btnCopyProfilePath.addEventListener("click", async () => {
    const targetPath = (FIREFOX_PROFILE_PATHS_BY_OS[selectedRecoveryOs] || FIREFOX_PROFILE_PATHS_BY_OS.win).path;
    try {
      await navigator.clipboard.writeText(targetPath);
      btnCopyProfilePath.textContent = t("mgrBtnCopiedPath");
      showAlert("success", t("mgrCopiedPathAlert", `📋 Ruta «${targetPath}» copiada al portapapeles.`, { path: targetPath }));
      setTimeout(() => {
        btnCopyProfilePath.textContent = t("mgrBtnCopyPath");
      }, 2500);
    } catch {
      showAlert("info", t("mgrCopyPathFallback", `ℹ️ Copia manualmente esta ruta: ${targetPath}`, { path: targetPath }));
    }
  });
}

const mgrConfirmFocusTrap = createModalFocusTrap(mgrConfirmModal);

function closeManagerConfirmModal() {
  mgrConfirmModal.classList.add("hidden");
  if (mgrConfirmOptionWrap) mgrConfirmOptionWrap.classList.add("hidden");
  pendingMgrConfirmFn = null;
  mgrConfirmFocusTrap.deactivate();
}

// Modal accesible de contraseña para AES-256-GCM (H6)
const mgrPassphraseModal = document.getElementById("mgrPassphraseModal");
const mgrPassModalTitle = document.getElementById("mgrPassModalTitle");
const mgrPassModalDesc = document.getElementById("mgrPassModalDesc");
const mgrPassInput = document.getElementById("mgrPassInput");
const mgrPassConfirmWrap = document.getElementById("mgrPassConfirmWrap");
const mgrPassConfirmInput = document.getElementById("mgrPassConfirmInput");
const chkMgrPassShow = document.getElementById("chkMgrPassShow");
const mgrPassErrorBox = document.getElementById("mgrPassErrorBox");
const btnMgrPassCancel = document.getElementById("btnMgrPassCancel");
const btnMgrPassAccept = document.getElementById("btnMgrPassAccept");
const mgrPassMeterBox = document.getElementById("mgrPassMeterBox");
const mgrPassMeterFill = document.getElementById("mgrPassMeterFill");
const mgrPassMeterIcon = document.getElementById("mgrPassMeterIcon");
const mgrPassMeterText = document.getElementById("mgrPassMeterText");
const mgrPassLenCounter = document.getElementById("mgrPassLenCounter");
let lastPassMeterLevel = -1;

function updatePassphraseStrengthUI() {
  if (!mgrPassMeterBox || !mgrPassMeterFill || !mgrPassMeterIcon || !mgrPassMeterText) return;
  if (currentPassMode !== "encrypt") {
    mgrPassMeterBox.classList.add("hidden");
    lastPassMeterLevel = -1;
    return;
  }
  mgrPassMeterBox.classList.remove("hidden");
  const val = String(mgrPassInput?.value || "");
  if (mgrPassLenCounter) mgrPassLenCounter.textContent = `${val.length}/${MAX_PASSPHRASE_LENGTH}`;
  const st = evaluatePassphraseStrength(val);
  mgrPassMeterFill.style.width = val.length === 0 ? "0%" : `${st.pct}%`;
  mgrPassMeterFill.style.backgroundColor = st.color;
  mgrPassMeterFill.classList.toggle("is-boss", st.level >= 5);
  mgrPassMeterIcon.textContent = st.icon;
  mgrPassMeterText.textContent = t(st.key, "");
  mgrPassMeterText.style.color = st.level <= 1 ? "var(--danger-text)" : (st.level <= 3 ? "var(--warning-text)" : "var(--success-text)");
  if (st.level !== lastPassMeterLevel) {
    lastPassMeterLevel = st.level;
    mgrPassMeterIcon.classList.remove("anim-egg", "anim-hatch", "anim-fierce");
    void mgrPassMeterIcon.offsetWidth;
    mgrPassMeterIcon.classList.add(st.level <= 1 ? "anim-egg" : (st.level <= 3 ? "anim-hatch" : "anim-fierce"));
  }
}
const mgrPassFocusTrap = mgrPassphraseModal ? createModalFocusTrap(mgrPassphraseModal) : null;
let pendingPassResolver = null;
let currentPassMode = "encrypt";

function closePassphraseModal(resultVal = null) {
  if (!mgrPassphraseModal) return;
  mgrPassphraseModal.classList.add("hidden");
  if (mgrPassInput) mgrPassInput.value = "";
  if (mgrPassConfirmInput) mgrPassConfirmInput.value = "";
  if (mgrPassErrorBox) {
    mgrPassErrorBox.textContent = "";
    mgrPassErrorBox.classList.add("hidden");
  }
  if (mgrPassFocusTrap) mgrPassFocusTrap.deactivate();
  const resolver = pendingPassResolver;
  pendingPassResolver = null;
  if (resolver) resolver(resultVal);
}

function askBackupPassphrase(mode = "encrypt") {
  return new Promise(resolve => {
    if (!mgrPassphraseModal || !mgrPassInput) {
      resolve(null);
      return;
    }
    currentPassMode = mode === "decrypt" ? "decrypt" : "encrypt";
    pendingPassResolver = resolve;
    if (mgrPassModalTitle) {
      mgrPassModalTitle.textContent = currentPassMode === "encrypt"
        ? t("mgrPassModalEncTitle", "🔒 Cifrar Respaldo .JSON (AES-256-GCM)")
        : t("mgrPassModalDecTitle", "🔓 Descifrar Respaldo Protegido (.JSON)");
    }
    if (mgrPassModalDesc) {
      mgrPassModalDesc.textContent = currentPassMode === "encrypt"
        ? t("mgrPassModalEncDesc", "Introduce una contraseña para cifrar el respaldo localmente con Web Crypto API (PBKDF2 600.000 iteraciones).")
        : t("mgrPassModalDecDesc", "Este archivo está cifrado con AES-256-GCM. Introduce la contraseña usada al exportarlo para abrirlo en Smart Diff.");
    }
    if (mgrPassConfirmWrap) {
      mgrPassConfirmWrap.classList.toggle("hidden", currentPassMode !== "encrypt");
    }
    if (mgrPassLenCounter) {
      mgrPassLenCounter.classList.toggle("hidden", currentPassMode !== "encrypt");
      mgrPassLenCounter.textContent = `0/${MAX_PASSPHRASE_LENGTH}`;
    }
    if (chkMgrPassShow) chkMgrPassShow.checked = false;
    mgrPassInput.maxLength = currentPassMode === "encrypt" ? MAX_PASSPHRASE_LENGTH : 256;
    if (mgrPassConfirmInput) mgrPassConfirmInput.maxLength = MAX_PASSPHRASE_LENGTH;
    mgrPassInput.type = "password";
    if (mgrPassConfirmInput) mgrPassConfirmInput.type = "password";
    mgrPassInput.value = "";
    if (mgrPassConfirmInput) mgrPassConfirmInput.value = "";
    lastPassMeterLevel = -1;
    updatePassphraseStrengthUI();
    if (mgrPassErrorBox) {
      mgrPassErrorBox.textContent = "";
      mgrPassErrorBox.classList.add("hidden");
    }
    mgrPassphraseModal.classList.remove("hidden");
    if (mgrPassFocusTrap) mgrPassFocusTrap.activate(mgrPassInput);
  });
}

function submitPassphraseModal() {
  const p1 = String(mgrPassInput?.value || "");
  const p2 = String(mgrPassConfirmInput?.value || "");
  if (currentPassMode === "encrypt") {
    const strength = evaluatePassphraseStrength(p1);
    if (!strength.valid) {
      if (mgrPassErrorBox) {
        mgrPassErrorBox.textContent = t(strength.reasonKey || "mgrPassErrShort", "⚠️ La contraseña no cumple los requisitos mínimos de seguridad (8–64 caracteres).");
        mgrPassErrorBox.classList.remove("hidden");
      }
      if (mgrPassMeterBox) {
        mgrPassMeterBox.classList.remove("anim-shake");
        void mgrPassMeterBox.offsetWidth;
        mgrPassMeterBox.classList.add("anim-shake");
      }
      mgrPassInput?.focus();
      return;
    }
    if (p1 !== p2) {
      if (mgrPassErrorBox) {
        mgrPassErrorBox.textContent = t("mgrPassErrMismatch", "⚠️ Las contraseñas no coinciden.");
        mgrPassErrorBox.classList.remove("hidden");
      }
      mgrPassConfirmInput?.focus();
      return;
    }
  } else if (!p1) {
    if (mgrPassErrorBox) {
      mgrPassErrorBox.textContent = t("mgrPassErrWrong", "❌ Contraseña incorrecta o archivo cifrado dañado.");
      mgrPassErrorBox.classList.remove("hidden");
    }
    mgrPassInput?.focus();
    return;
  }
  closePassphraseModal(p1);
}

if (chkMgrPassShow) {
  chkMgrPassShow.addEventListener("change", () => {
    const tType = chkMgrPassShow.checked ? "text" : "password";
    if (mgrPassInput) mgrPassInput.type = tType;
    if (mgrPassConfirmInput) mgrPassConfirmInput.type = tType;
  });
}
if (btnMgrPassCancel) btnMgrPassCancel.addEventListener("click", () => closePassphraseModal(null));
if (btnMgrPassAccept) btnMgrPassAccept.addEventListener("click", submitPassphraseModal);
if (mgrPassInput) {
  mgrPassInput.addEventListener("input", () => {
    updatePassphraseStrengthUI();
    if (mgrPassErrorBox) mgrPassErrorBox.classList.add("hidden");
  });
  mgrPassInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (currentPassMode === "encrypt" && mgrPassConfirmInput) mgrPassConfirmInput.focus();
      else submitPassphraseModal();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePassphraseModal(null);
    }
  });
}
if (mgrPassConfirmInput) {
  mgrPassConfirmInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submitPassphraseModal();
    } else if (e.key === "Escape") {
      e.preventDefault();
      closePassphraseModal(null);
    }
  });
}

// Historial reversible (↩️ Deshacer / ↪️ Rehacer — 3 snapshots)
const btnUndoVaultAction = document.getElementById("btnUndoVaultAction");
const btnRedoVaultAction = document.getElementById("btnRedoVaultAction");
const btnMgrOpenGuide = document.getElementById("btnMgrOpenGuide");
if (btnMgrOpenGuide) {
  btnMgrOpenGuide.addEventListener("click", () => {
    const activeTab = document.querySelector(".mgr-tab-btn.active")?.dataset?.mgrTab || "mgrTabPaneVault";
    const hash = activeTab === "mgrTabPaneCatalog"
      ? "#sec-pricing-rules"
      : (activeTab === "mgrTabPaneLogs" ? "#sec-trouble" : "#sec-manager-map");
    openOrFocusExtensionPage("guide.html", hash);
  });
}
document.querySelectorAll("[data-guide-hash]").forEach(btn => {
  btn.addEventListener("click", () => {
    const hash = btn.getAttribute("data-guide-hash") || "#sec-manager-map";
    openOrFocusExtensionPage("guide.html", hash);
  });
});
const chkMgrExportEncrypt = document.getElementById("chkMgrExportEncrypt");
const chkMgrExportNoRates = document.getElementById("chkMgrExportNoRates");

async function refreshUndoButtonUI() {
  if (btnUndoVaultAction) {
    const stack = await getLocalUndoSnapshots();
    if (stack.length === 0) {
      btnUndoVaultAction.disabled = true;
      btnUndoVaultAction.textContent = t("mgrBtnUndoEmpty", "↩️ Deshacer");
      btnUndoVaultAction.title = t("mgrBtnUndoEmptyTitle", "Sin snapshots reversibles aún (se guardan automáticamente antes de borrar, podar o importar)");
    } else {
      const latest = stack[0];
      let timeStr = "";
      try {
        timeStr = new Date(latest.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
      } catch {}
      btnUndoVaultAction.disabled = false;
      const undoReasonTxt = resolveUndoReasonText(latest);
      btnUndoVaultAction.textContent = t("mgrBtnUndo", `↩️ Deshacer (${stack.length})`, { count: stack.length });
      btnUndoVaultAction.title = t("mgrBtnUndoTitle", `Restaura el estado previo guardado automáticamente (${undoReasonTxt} · ${timeStr})`, {
        reason: undoReasonTxt,
        time: timeStr
      });
    }
  }
  if (btnRedoVaultAction) {
    const redoStack = await getLocalRedoSnapshots();
    if (redoStack.length === 0) {
      btnRedoVaultAction.disabled = true;
      btnRedoVaultAction.textContent = t("mgrBtnRedoEmpty", "↪️ Rehacer");
      btnRedoVaultAction.title = t("mgrBtnRedoEmptyTitle", "Sin cambios deshechos para rehacer");
    } else {
      const latestR = redoStack[0];
      const redoReasonTxt = resolveUndoReasonText(latestR);
      btnRedoVaultAction.disabled = false;
      btnRedoVaultAction.textContent = t("mgrBtnRedo", `↪️ Rehacer (${redoStack.length})`, { count: redoStack.length });
      btnRedoVaultAction.title = t("mgrBtnRedoTitle", `Rehacer: ${redoReasonTxt}`, { reason: redoReasonTxt });
    }
  }
}

function describeUndoSnapshotDelta(snapshot, currentVaultObj, currentCatalogObj) {
  const snapVault = Object.assign(Object.create(null), snapshot?.savedGroupsVault || {});
  const curVault = Object.assign(Object.create(null), currentVaultObj || {});
  const snapCat = normalizePropertiesCatalog(snapshot?.propertiesCatalog);
  const curCat = normalizePropertiesCatalog(currentCatalogObj);

  const restoredGroups = [];
  const removedGroups = [];
  let modifiedGroupsCount = 0;

  for (const [k, g] of Object.entries(snapVault)) {
    if (!Object.hasOwn(curVault, k)) {
      restoredGroups.push(String(g?.title || k).trim());
    } else {
      const sTabs = Array.isArray(g?.tabs) ? g.tabs.length : 0;
      const cTabs = Array.isArray(curVault[k]?.tabs) ? curVault[k].tabs.length : 0;
      if (sTabs !== cTabs || String(g?.title || "") !== String(curVault[k]?.title || "")) {
        modifiedGroupsCount++;
      }
    }
  }
  for (const [k, g] of Object.entries(curVault)) {
    if (!Object.hasOwn(snapVault, k)) {
      removedGroups.push(String(g?.title || k).trim());
    }
  }

  const propKey = (it) => `${normalizeTextAscii(it?.zone)}::${normalizeTextAscii(it?.name)}`;
  const snapPropsMap = Object.create(null);
  const curPropsMap = Object.create(null);
  (snapCat.items || []).forEach(it => { snapPropsMap[propKey(it)] = it; });
  (curCat.items || []).forEach(it => { curPropsMap[propKey(it)] = it; });

  const restoredProps = [];
  const removedProps = [];
  for (const [k, it] of Object.entries(snapPropsMap)) {
    if (!Object.hasOwn(curPropsMap, k)) restoredProps.push(String(it.name || "").trim());
  }
  for (const [k, it] of Object.entries(curPropsMap)) {
    if (!Object.hasOwn(snapPropsMap, k)) removedProps.push(String(it.name || "").trim());
  }

  if (restoredGroups.length === 1 && removedGroups.length === 0 && modifiedGroupsCount === 0 && restoredProps.length === 0 && removedProps.length === 0) {
    return {
      actionSentence: t("undoOneGroup", `Se restaurará el grupo «${restoredGroups[0]}» en la bóveda local.`, { name: restoredGroups[0] }),
      shortDone: t("undoOneGroupDone", `Grupo «${restoredGroups[0]}» restaurado en la bóveda.`, { name: restoredGroups[0] })
    };
  }
  if (restoredProps.length === 1 && removedProps.length === 0 && restoredGroups.length === 0 && removedGroups.length === 0 && modifiedGroupsCount === 0) {
    return {
      actionSentence: t("undoOneProp", `Se restaurará el alojamiento «${restoredProps[0]}» en el catálogo.`, { name: restoredProps[0] }),
      shortDone: t("undoOnePropDone", `Alojamiento «${restoredProps[0]}» restaurado en el catálogo.`, { name: restoredProps[0] })
    };
  }
  if (restoredGroups.length > 1 && removedGroups.length === 0 && restoredProps.length === 0 && removedProps.length === 0) {
    const previewNames = restoredGroups.slice(0, 3).join(", ") + (restoredGroups.length > 3 ? "…" : "");
    return {
      actionSentence: t("undoManyGroups", `Se restaurarán ${restoredGroups.length} grupo(s) en la bóveda local (${previewNames}).`, { count: restoredGroups.length, names: previewNames }),
      shortDone: t("undoManyGroupsDone", `${restoredGroups.length} grupo(s) restaurado(s) en la bóveda.`, { count: restoredGroups.length })
    };
  }

  const parts = [];
  if (restoredGroups.length > 0) parts.push(t("undoDeltaRestoredGrps", `+${restoredGroups.length} grupo(s) restaurado(s)`, { count: restoredGroups.length }));
  if (removedGroups.length > 0) parts.push(t("undoDeltaRemovedGrps", `-${removedGroups.length} grupo(s) revertido(s)`, { count: removedGroups.length }));
  if (modifiedGroupsCount > 0) parts.push(t("undoDeltaModGrps", `${modifiedGroupsCount} grupo(s) restaurado(s) a su estado previo`, { count: modifiedGroupsCount }));
  if (restoredProps.length > 0) parts.push(t("undoDeltaRestoredProps", `+${restoredProps.length} propiedad(es) restaurada(s)`, { count: restoredProps.length }));
  if (removedProps.length > 0) parts.push(t("undoDeltaRemovedProps", `-${removedProps.length} propiedad(es) revertida(s)`, { count: removedProps.length }));

  if (parts.length === 0) {
    return {
      actionSentence: t("undoFallbackAction", "Se restaurarán los ajustes previos de bóveda y catálogo a ese punto."),
      shortDone: t("undoFallbackDone", "Estado anterior restaurado correctamente.")
    };
  }
  const joined = parts.join(" · ");
  return {
    actionSentence: t("undoChangesPrefix", `Cambios a aplicar: ${joined}.`, { parts: joined }),
    shortDone: t("undoChangesDone", `Deshacer aplicado: ${joined}.`, { parts: joined })
  };
}

if (btnUndoVaultAction) {
  btnUndoVaultAction.addEventListener("click", async () => {
    const stack = await getLocalUndoSnapshots();
    if (stack.length === 0) return;
    const latest = stack[0];
    const currentLocal = await browser.storage.local.get(["savedGroupsVault", "propertiesCatalog"]);
    const delta = describeUndoSnapshotDelta(latest, currentLocal.savedGroupsVault, currentLocal.propertiesCatalog);

    let timeStr = "";
    try {
      timeStr = new Date(latest.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    } catch {}
    const cleanReasonDisplay = resolveUndoReasonText(latest).replace(/[«»"]/g, "").trim();
    askManagerConfirmation(
      t("undoTitle", "↩️ Deshacer última operación"),
      t("undoConfirmPrompt", `¿Desea deshacer «${cleanReasonDisplay}» (${timeStr})? ${delta.actionSentence}`, {
        reason: cleanReasonDisplay,
        time: timeStr,
        action: delta.actionSentence
      }),
      async () => {
        const res = await safeBgSendMessage({ action: "runUndoRedoSerialized", direction: "undo" });
        if (!res.ok) {
          showAlert("error", t("undoRestoreErr", `❌ ${res.error || formatUserFriendlyError(null)}`, { err: res.error || "" }));
          return;
        }
        selectedVaultKeys.clear();
        await renderCatalogSection();
        await renderVaultGrid();
        await refreshUndoButtonUI();
        showAlert("success", `↩️ ${delta.shortDone}`);
      },
      { variant: "info" }
    );
  });
}

if (btnRedoVaultAction) {
  btnRedoVaultAction.addEventListener("click", async () => {
    const res = await safeBgSendMessage({ action: "runUndoRedoSerialized", direction: "redo" });
    if (!res || !res.ok) {
      if (res && res.error) showAlert("error", `❌ ${res.error}`);
      return;
    }
    selectedVaultKeys.clear();
    await renderCatalogSection();
    await renderVaultGrid();
    await refreshUndoButtonUI();
    showAlert("success", t("redoRestoredPopupMsg", `↪️ Rehecho: ${res.restoredReason || ""}`, { reason: res.restoredReason || "" }));
  });
}

function askManagerConfirmation(title, desc, onConfirm, options = null) {
  const isInfo = Boolean(options && options.variant === "info");
  const cardEl = mgrConfirmModal ? mgrConfirmModal.querySelector(".mgr-confirm-card") : null;
  if (cardEl) cardEl.classList.toggle("is-info", isInfo);
  if (mgrConfirmTitle) mgrConfirmTitle.classList.toggle("is-info", isInfo);
  if (btnMgrConfirmAccept) {
    btnMgrConfirmAccept.classList.toggle("primary", isInfo);
    btnMgrConfirmAccept.classList.toggle("danger-solid", !isInfo);
  }
  mgrConfirmTitle.textContent = title;
  mgrConfirmDesc.textContent = desc;
  if (mgrConfirmOptionWrap && chkMgrConfirmOption && lblMgrConfirmOption) {
    if (options && options.checkboxLabel) {
      lblMgrConfirmOption.textContent = options.checkboxLabel;
      chkMgrConfirmOption.checked = Boolean(options.checkboxChecked);
      mgrConfirmOptionWrap.classList.remove("hidden");
    } else {
      mgrConfirmOptionWrap.classList.add("hidden");
      chkMgrConfirmOption.checked = false;
    }
  }
  pendingMgrConfirmFn = onConfirm;
  mgrConfirmModal.classList.remove("hidden");
  mgrConfirmFocusTrap.activate(btnMgrConfirmCancel);
}

btnMgrConfirmCancel.addEventListener("click", closeManagerConfirmModal);

btnMgrConfirmAccept.addEventListener("click", async () => {
  const fn = pendingMgrConfirmFn;
  const optChecked = Boolean(chkMgrConfirmOption && !mgrConfirmOptionWrap?.classList.contains("hidden") && chkMgrConfirmOption.checked);
  closeManagerConfirmModal();
  if (typeof fn === "function") {
    await fn(optChecked);
  }
});

let managerAlertHideTimer = null;
let managerAlertFadeTimer = null;
let managerAlertAutoType = "";

function clearManagerAlertTimers() {
  if (managerAlertHideTimer) { clearTimeout(managerAlertHideTimer); managerAlertHideTimer = null; }
  if (managerAlertFadeTimer) { clearTimeout(managerAlertFadeTimer); managerAlertFadeTimer = null; }
}

function scheduleManagerAlertAutoHide() {
  clearManagerAlertTimers();
  if (managerAlertAutoType !== "info" && managerAlertAutoType !== "success") return;
  managerAlertHideTimer = setTimeout(() => {
    managerAlertHideTimer = null;
    if (!managerAlert || managerAlert.classList.contains("hidden")) return;
    managerAlert.classList.add("is-fading");
    managerAlertFadeTimer = setTimeout(() => {
      managerAlertFadeTimer = null;
      managerAlert.classList.add("hidden");
      managerAlert.classList.remove("is-fading");
    }, 280);
  }, 6000);
}

if (managerAlert) {
  managerAlert.addEventListener("mouseenter", () => {
    clearManagerAlertTimers();
    managerAlert.classList.remove("is-fading");
  });
  managerAlert.addEventListener("mouseleave", () => {
    if (!managerAlert.classList.contains("hidden")) {
      scheduleManagerAlertAutoHide();
    }
  });
}

function showAlert(type, message) {
  clearManagerAlertTimers();
  managerAlertAutoType = type;
  managerAlert.setAttribute("role", type === "error" ? "alert" : "status");
  managerAlert.className = `alert-banner ${type}`;
  managerAlertText.textContent = `[${getTimeHHMMSS()}] ${message}`;
  managerAlert.classList.remove("hidden", "is-fading");
  scheduleManagerAlertAutoHide();
}

function createEmptyVaultNotice(reason = "initial") {
  const box = document.createElement("div");
  box.style.gridColumn = "1 / -1";
  box.style.textAlign = "center";
  box.style.padding = "22px";
  box.style.color = "var(--text-muted)";
  box.style.fontSize = "13px";
  box.textContent = reason === "cleared" ? t("mgrVaultEmptyCleared") : t("mgrVaultEmptyInitial");
  return box;
}

function updateVaultSelectionToolbar() {
  const validSelected = [...selectedVaultKeys].filter(k => cachedVaultEntries.some(([ek]) => ek === k));
  selectedVaultKeys = new Set(validSelected);

  const selCount = validSelected.length;
  vaultSelectedCounter.textContent = t("mgrSelectedCounter", "", { sel: selCount, total: cachedVaultEntries.length });
  if (vaultSelectBar) {
    vaultSelectBar.classList.toggle("hidden", selCount === 0);
  }

  let pendingSelectedCount = 0;
  validSelected.forEach(k => {
    const found = cachedVaultEntries.find(([ek]) => ek === k);
    if (found) {
      const grp = found[1];
      const tabs = grp.tabs || [];
      const liveInfo = Object.hasOwn(cachedLiveMap, k) ? cachedLiveMap[k] : null;
      const liveFps = new Set(liveInfo?.fingerprints || []);
      const missing = liveInfo ? tabs.filter(t => !liveFps.has(t.fingerprint || getTabFingerprint(t.url))).length : tabs.length;
      if (!liveInfo || missing > 0) pendingSelectedCount++;
    }
  });

  if (btnExportSelectedVault) {
    btnExportSelectedVault.disabled = selCount === 0;
    btnExportSelectedVault.textContent = t("mgrBtnExportSelCount", `💾 Exportar (${selCount})`, { count: selCount });
  }
  btnDeleteSelectedVault.disabled = selCount === 0;
  btnDeleteSelectedVault.textContent = t("mgrBtnDeleteSelCount", "", { count: selCount });

  btnRestoreSelectedVault.disabled = pendingSelectedCount === 0;
  btnRestoreSelectedVault.textContent = t("mgrBtnRestoreSelCount", "", { count: pendingSelectedCount });
}


async function updateStorageQuotaUI() {
  if (!storageQuotaBadge) return;
  const stats = await getStorageUsageStats();
  if (!stats.ok) return;
  storageQuotaBadge.className = "quota-pill";
  if (stats.level === "danger") {
    storageQuotaBadge.classList.add("quota-danger");
  } else if (stats.level === "warn") {
    storageQuotaBadge.classList.add("quota-warn");
  }
  storageQuotaBadge.textContent = `💾 ${stats.usedKB} KB / 5 MB (${stats.pct}%)`;
  storageQuotaBadge.title = stats.level === "danger"
    ? t("mgrQuotaTitleDanger", "Almacenamiento local casi lleno (>90%). Exporta .JSON y limpia grupos antiguos o la bitácora.")
    : stats.level === "warn"
      ? t("mgrQuotaTitleWarn", "Almacenamiento local por encima del 75% de la cuota (~5 MB).")
      : t("mgrQuotaTitleOk", `Uso actual de storage.local: ${stats.usedKB} KB (${stats.pct}% de 5 MB).`, { kb: stats.usedKB, pct: stats.pct });
}


function renderManagerDuplicateGroupsPanel(dupInfo) {
  if (!mgrDupGroupsPanel || !mgrDupGroupsList) return;
  if (!dupInfo || !dupInfo.hasDuplicates || !Array.isArray(dupInfo.clusters) || dupInfo.clusters.length === 0) {
    mgrDupGroupsPanel.classList.add("hidden");
    mgrDupGroupsList.replaceChildren();
    return;
  }

  mgrDupGroupsPanel.classList.remove("hidden");
  mgrDupGroupsList.replaceChildren();

  dupInfo.clusters.forEach(cluster => {
    const row = document.createElement("div");
    row.className = "mgr-dup-row";

    const infoWrap = document.createElement("div");
    infoWrap.style.display = "flex";
    infoWrap.style.alignItems = "center";
    infoWrap.style.gap = "8px";
    infoWrap.style.flexWrap = "wrap";

    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.backgroundColor = GROUP_COLOR_MAP[normalizeFirefoxColor(cluster.color)] || "#58a6ff";

    const titleEl = document.createElement("strong");
    titleEl.textContent = `${cluster.title} (×${cluster.groupCount})`;

    const metaEl = document.createElement("span");
    metaEl.style.color = "var(--text-muted)";
    metaEl.textContent = t("mgrDupClusterMeta", `${cluster.countsSummary} → ${cluster.uniqueTotalCount}p únicas · ${cluster.redundantTabsCount} repetida(s)`, {
      counts: cluster.countsSummary,
      unique: cluster.uniqueTotalCount,
      redundant: cluster.redundantTabsCount
    });

    infoWrap.append(dot, titleEl, metaEl);

    const btnOne = document.createElement("button");
    btnOne.type = "button";
    btnOne.className = "btn-mini-fix";
    btnOne.textContent = t("btnMgrMergeOneDup", `🧹 Fusionar (${cluster.groupCount}×)`, { count: cluster.groupCount });
    btnOne.addEventListener("click", () => {
      askManagerConfirmation(
        t("mgrConfirmMergeDupTitle", "🧹 Fusionar grupo duplicado"),
        t("mgrConfirmMergeDupDesc", `Se fusionarán los ${cluster.groupCount} grupos abiertos de "${cluster.title}": se conservarán ${cluster.uniqueTotalCount} pestaña(s) única(s) ordenadas en ${cluster.title} y se cerrarán ${cluster.redundantTabsCount} copia(s) repetida(s).`, {
          groups: cluster.groupCount,
          title: cluster.title,
          unique: cluster.uniqueTotalCount,
          master: cluster.title,
          redundant: cluster.redundantTabsCount
        }),
        async () => {
          btnOne.disabled = true;
          showAlert("sync", t("bgDedupRunning", "Fusionando grupos duplicados..."));
          const r = await safeBgSendMessage({ action: "deduplicateOpenGroups", targetAsciiKey: cluster.asciiKey });
          await renderVaultGrid();
          if (r && r.ok) {
            showAlert("success", r.msg);
          } else {
            btnOne.disabled = false;
            showAlert("error", `❌ ${r?.error || formatUserFriendlyError(null)}`);
          }
        }
      );
    });

    row.append(infoWrap, btnOne);
    mgrDupGroupsList.appendChild(row);
  });
}

if (btnMgrMergeAllDups) {
  btnMgrMergeAllDups.addEventListener("click", () => {
    const d = cachedDuplicateGroupsInfo;
    if (!d || !d.hasDuplicates) return;
    askManagerConfirmation(
      t("mgrConfirmMergeAllDupsTitle", "🧹 Fusionar todos los grupos duplicados"),
      t("mgrConfirmMergeAllDupsDesc", `Se fusionarán ${d.clusterCount} grupo(s) repetido(s) (${d.totalExtraGroups} copias extra en barra), conservando todas las pestañas únicas y cerrando ${d.totalRedundantTabs} pestaña(s) duplicada(s). ¿Desea continuar?`, {
        clusters: d.clusterCount,
        extra: d.totalExtraGroups,
        redundant: d.totalRedundantTabs
      }),
      async () => {
        btnMgrMergeAllDups.disabled = true;
        showAlert("sync", t("bgDedupRunning", "Fusionando grupos duplicados..."));
        const r = await safeBgSendMessage({ action: "deduplicateOpenGroups", targetAsciiKey: "" });
        btnMgrMergeAllDups.disabled = false;
        await renderVaultGrid();
        if (r && r.ok) {
          showAlert("success", r.msg);
        } else {
          showAlert("error", `❌ ${r?.error || formatUserFriendlyError(null)}`);
        }
      }
    );
  });
}

let vaultRenderSeq = 0;
let cachedVaultSnapshot = null;

async function renderVaultGrid(opts = null) {
  const mySeq = ++vaultRenderSeq;
  const useCache = Boolean(opts && opts.useCache && cachedVaultSnapshot);
  let res;
  let currentWin;
  let allWins;
  let workStatsRaw;
  let dailyPlanRaw;

  if (useCache) {
    res = cachedVaultSnapshot.res;
    currentWin = cachedVaultSnapshot.currentWin;
    allWins = cachedVaultSnapshot.allWins;
    workStatsRaw = cachedVaultSnapshot.workStatsRaw;
    dailyPlanRaw = cachedVaultSnapshot.dailyPlanRaw;
  } else {
    let wsStored;
    [res, currentWin, allWins, wsStored] = await Promise.all([
      safeBgSendMessage({ action: "captureOpenGroupsToVault", notifyBadge: false, pruneMissing: false }),
      browser.windows && browser.windows.getCurrent ? browser.windows.getCurrent().catch(() => null) : Promise.resolve(null),
      browser.windows && browser.windows.getAll ? browser.windows.getAll({}).catch(() => []) : Promise.resolve([]),
      browser.storage.local.get([WORK_STATS_KEY, DAILY_ZONE_PLAN_KEY]).catch(() => ({}))
    ]);
    if (mySeq !== vaultRenderSeq) return;
    workStatsRaw = wsStored?.[WORK_STATS_KEY] || null;
    dailyPlanRaw = wsStored?.[DAILY_ZONE_PLAN_KEY] || null;
    cachedVaultSnapshot = { res, currentWin, allWins, workStatsRaw, dailyPlanRaw };
    await updateStorageQuotaUI();
    await refreshUndoButtonUI();
    if (mySeq !== vaultRenderSeq) return;
  }
  const vault = Object.assign(Object.create(null), res?.vault || {});
  const todayChecklist = computeTodayZonesChecklist(vault, workStatsRaw, Date.now(), "", dailyPlanRaw);
  lastMgrDailyChecklist = todayChecklist;
  const btnMgrPlanAll = document.getElementById("btnMgrPlanAll");
  const btnMgrPlanClear = document.getElementById("btnMgrPlanClear");
  const btnMgrPlanPrev = document.getElementById("btnMgrPlanPrev");
  if (btnMgrPlanAll) btnMgrPlanAll.classList.toggle("hidden", todayChecklist.freeCount === 0);
  if (btnMgrPlanClear) btnMgrPlanClear.classList.toggle("hidden", todayChecklist.pendingCount === 0);
  if (btnMgrPlanPrev) btnMgrPlanPrev.classList.toggle("hidden", !(todayChecklist.hasPrevPlan && todayChecklist.plannedTotal === 0));
  const btnMgrCopyDailyReport = document.getElementById("btnMgrCopyDailyReport");
  if (btnMgrCopyDailyReport) {
    if (todayChecklist.workedCount > 0) {
      btnMgrCopyDailyReport.classList.remove("hidden");
      btnMgrCopyDailyReport.textContent = t("btnMgrCopyDailyReport", `📄 Informe hoy (${todayChecklist.workedCount})`, { count: todayChecklist.workedCount });
      btnMgrCopyDailyReport.title = t("btnCopyDailyReportIconTitle", `Copiar informe diario de zonas trabajadas hoy (${todayChecklist.workedCount})`, { count: todayChecklist.workedCount });
    } else {
      btnMgrCopyDailyReport.classList.add("hidden");
    }
  }
  const btnMgrJumpNextZone = document.getElementById("btnMgrJumpNextZone");
  if (btnMgrJumpNextZone) {
    if (todayChecklist.nextPending) {
      btnMgrJumpNextZone.classList.remove("hidden");
      btnMgrJumpNextZone.textContent = t(
        "mgrBtnJumpNextZone",
        `⏭️ Siguiente pendiente: ${todayChecklist.nextPending.title}`,
        { zone: todayChecklist.nextPending.title }
      );
      btnMgrJumpNextZone.dataset.key = todayChecklist.nextPending.key;
      btnMgrJumpNextZone.dataset.title = todayChecklist.nextPending.title;
      btnMgrJumpNextZone.title = t(
        "dailyChecklistNextSimpleTitle",
        `Abrir y enfocar la siguiente zona pendiente hoy («${todayChecklist.nextPending.title}»)`,
        { zone: todayChecklist.nextPending.title }
      );
    } else {
      btnMgrJumpNextZone.classList.add("hidden");
    }
  }
  const liveMap = Object.assign(Object.create(null), res?.liveMap || {});
  cachedLiveMap = liveMap;
  cachedDuplicateGroupsInfo = res?.duplicateGroups || { hasDuplicates: false, clusterCount: 0, totalExtraGroups: 0, totalRedundantTabs: 0, clusters: [] };
  renderManagerDuplicateGroupsPanel(cachedDuplicateGroupsInfo);

  const currentWindowId = currentWin ? currentWin.id : null;
  const sortedWinIds = (allWins || []).map(w => w.id).sort((a, b) => a - b);
  const getWindowOrdinal = (winId) => {
    const idx = sortedWinIds.indexOf(winId);
    return idx >= 0 ? idx + 1 : 2;
  };

  const entries = Object.entries(vault).sort((a, b) =>
    String(a[1].title || "").localeCompare(String(b[1].title || ""), "es", { sensitivity: "base" })
  );
  cachedVaultEntries = entries;

  let totalTabs = 0;
  let pendingGroupsCount = 0;
  let restoredGroupsCount = 0;
  let gapsGroupsCount = 0;
  let mismatchGroupsCount = 0;
  mgrVaultGrid.replaceChildren();

  if (entries.length === 0) {
    visibleVaultKeys = [];
    selectedVaultKeys.clear();
    if (vaultFilterBar) vaultFilterBar.classList.add("hidden");
    vaultSelectBar.classList.add("hidden");
    mgrGroupCount.textContent = "0";
    mgrTabCount.textContent = "0";
    if (mgrTabCountVault) mgrTabCountVault.textContent = "0";
    btnDeleteAllVault.disabled = true;
    btnRestoreAllVault.disabled = true;
    btnRestoreAllVault.className = "btn";
    btnRestoreAllVault.textContent = t("mgrBtnRestoreAll");
    mgrVaultGrid.appendChild(createEmptyVaultNotice("initial"));
    return;
  }

  if (vaultFilterBar) vaultFilterBar.classList.remove("hidden");
  btnDeleteAllVault.disabled = false;

  const searchNorm = vaultSearchQuery.trim().toLowerCase();
  let renderedCardsCount = 0;
  visibleVaultKeys = [];

  entries.forEach(([key, grp]) => {
    const tabs = grp.tabs || [];
    const count = tabs.length;
    totalTabs += count;
    const safeColor = normalizeFirefoxColor(grp.color);
    const dotColor = GROUP_COLOR_MAP[safeColor] || "#58a6ff";

    const liveInfo = Object.hasOwn(liveMap, key) ? liveMap[key] : null;
    const liveFps = new Set(liveInfo?.fingerprints || []);
    const missingCount = liveInfo
      ? tabs.filter(t => !liveFps.has(t.fingerprint || getTabFingerprint(t.url))).length
      : count;
    const isRestored = Boolean(liveInfo && missingCount === 0);
    const isChecked = selectedVaultKeys.has(key);
    const ladder = analyzeOccupancyLadder(tabs);
    const effectiveDest = getEffectiveGroupDestination(grp);
    const zoneCheck = analyzeDestinationConsistency(tabs, effectiveDest);

    if (!isRestored) {
      pendingGroupsCount++;
    } else {
      restoredGroupsCount++;
    }
    const liveOccCheck = liveInfo?.occupancyHealth || null;
    const liveMissingOrdCheck = Array.isArray(liveOccCheck?.missingOrdered) ? liveOccCheck.missingOrdered : [];
    const hasGapIssue = (ladder.hasLadder && ladder.missing.length > 0) || Boolean(liveOccCheck?.hasDuplicates) || liveMissingOrdCheck.length > 0 || Boolean(liveOccCheck?.isMisordered);
    if (hasGapIssue) gapsGroupsCount++;
    if (zoneCheck.hasMismatch) mismatchGroupsCount++;

    // Aplicar buscador y filtro rápido de la Bóveda Local (UX 1 + Zone Guard)
    if (searchNorm && !String(grp.title || "").toLowerCase().includes(searchNorm)) {
      return;
    }
    if (vaultActiveFilter === "pending" && isRestored) return;
    if (vaultActiveFilter === "restored" && !isRestored) return;
    const todayInfo = Object.hasOwn(todayChecklist.byKey, key) ? todayChecklist.byKey[key] : null;
    const dailyStatus = todayInfo ? todayInfo.dailyStatus : "free";
    const isWorkedToday = dailyStatus === "done";
    if (vaultActiveFilter === "todo_today" && dailyStatus !== "pending") return;
    if (vaultActiveFilter === "done_today" && dailyStatus !== "done") return;
    if (vaultActiveFilter === "free_today" && dailyStatus !== "free") return;
    const liveOcc = liveInfo?.occupancyHealth || null;
    const liveMissingOrdered = Array.isArray(liveOcc?.missingOrdered) ? liveOcc.missingOrdered : [];
    if (vaultActiveFilter === "gaps" && (!ladder.hasLadder || ladder.missing.length === 0) && !liveOcc?.hasDuplicates && liveMissingOrdered.length === 0 && !liveOcc?.isMisordered) return;
    if (vaultActiveFilter === "mismatch" && !zoneCheck.hasMismatch) return;

    renderedCardsCount++;
    visibleVaultKeys.push(key);

    const card = document.createElement("div");
    card.className = `vault-card ${isRestored ? "is-restored" : "is-pending"} ${isChecked ? "is-selected" : ""}`;

    const topDiv = document.createElement("div");
    topDiv.className = "vault-card-top";

    const titleWrap = document.createElement("div");
    titleWrap.className = "vault-card-title";

    const chk = document.createElement("input");
    chk.type = "checkbox";
    chk.className = "vault-check-input";
    chk.dataset.key = key;
    chk.checked = isChecked;
    chk.title = t("mgrSelectGroupTitle", `Seleccionar grupo "${grp.title}"`, { title: grp.title });
    chk.setAttribute("aria-label", t("mgrSelectGroupAria", `Seleccionar grupo ${grp.title}`, { title: grp.title }));
    chk.addEventListener("change", (e) => {
      if (e.target.checked) {
        selectedVaultKeys.add(key);
        card.classList.add("is-selected");
      } else {
        selectedVaultKeys.delete(key);
        card.classList.remove("is-selected");
      }
      updateVaultSelectionToolbar();
    });

    const dotSpan = document.createElement("span");
    dotSpan.className = "dot";
    dotSpan.style.backgroundColor = dotColor;

    const nameSpan = document.createElement("span");
    nameSpan.textContent = grp.title;

    titleWrap.append(chk, dotSpan, nameSpan);

    const pillSpan = document.createElement("span");
    pillSpan.className = "tab-pill";
    pillSpan.textContent = `${count} ${t("mgrTabsUnit")}`;
    pillSpan.title = t(
      "vaultTabCountTitle",
      `${count} pestaña(s) de Booking.com guardada(s) en el grupo «${grp.title}»`,
      { count, zone: grp.title }
    );

    topDiv.append(titleWrap, pillSpan);

    // Fila de verificación y autocompletador de escalera de ocupación (2p -> 10p)
    const ladderRow = document.createElement("div");
    ladderRow.className = "vault-diag-row";
    if (ladder.hasLadder) {
      const ladderBadge = document.createElement("span");
      ladderBadge.className = `ladder-pill ${ladder.missing.length > 0 ? "has-gap" : ""}`;
      ladderBadge.textContent = ladder.label;
      ladderBadge.title = ladder.missing.length > 0
        ? t("mgrLadderMissingTitle", `Faltan escalones intermedios de huéspedes: ${ladder.missing.join(", ")} adultos`, { missing: ladder.missing.join(", ") })
        : t("mgrLadderCompleteTitle", `Escalera completa de ocupación (${ladder.values.join(", ")} adultos)`, { values: ladder.values.join(", ") });
      ladderRow.appendChild(ladderBadge);

      if (ladder.missing.length > 0) {
        const btnCompleteLadder = document.createElement("button");
        btnCompleteLadder.type = "button";
        btnCompleteLadder.className = "btn-mini-fix";
        btnCompleteLadder.textContent = t("mgrBtnCompleteLadder");
        btnCompleteLadder.title = t("mgrCompleteLadderBtnTitle", `Crear en modo 0 RAM los escalones faltantes (${ladder.missing.map(m => `${m}p`).join(", ")})`, { missing: ladder.missing.map(m => `${m}p`).join(", ") });
        btnCompleteLadder.addEventListener("click", () => {
          const missingText = ladder.missing.map(m => `${m} adultos`).join(", ");
          const targetDest = zoneCheck.majority?.displayName || grp.title;
          const wakeOpts = liveInfo
            ? { checkboxLabel: t("chkWakeNewTabs", "⚡ Despertar las pestañas recién creadas (escalonado 350 ms)"), checkboxChecked: !liveInfo.collapsed }
            : null;
          askManagerConfirmation(
            t("mgrConfirmCompleteLiveTitle", "✨ Completar escalera de ocupación"),
            t("mgrConfirmCompleteLadderDesc", `¿Desea generar automáticamente las pestañas faltantes (${missingText}) para «${grp.title}» usando el destino «${targetDest}»?`, { missing: missingText, title: grp.title, dest: targetDest }),
            async (shouldWake) => {
              btnCompleteLadder.disabled = true;
              btnCompleteLadder.textContent = "⏳ ...";
              showAlert("sync", shouldWake ? t("bgOccCompletingAwake", "Completando y despertando escalera...") : t("bgOccCompleting", "Completando escalera en vivo (0 RAM)..."));
              const r = await safeBgSendMessage({ action: "completeOccupancyLadder", groupKey: key, wakeTabs: Boolean(shouldWake) });
              await renderVaultGrid();
              if (r && r.ok) {
                showAlert("success", r.msg);
              } else {
                showAlert("error", t("mgrErrCompleteLadder", `❌ Error al completar escalera: ${r?.error || formatUserFriendlyError(null)}`, { error: r?.error || formatUserFriendlyError(null) }));
              }
            },
            wakeOpts
          );
        });
        ladderRow.appendChild(btnCompleteLadder);
      }
    }

    // Fila de Zone Consistency Guard (detector y corrector de incongruencias de destino)
    const zoneRow = document.createElement("div");
    zoneRow.className = "vault-diag-row";
    if (zoneCheck.hasMismatch && zoneCheck.majority) {
      const zoneBadge = document.createElement("span");
      zoneBadge.className = "zone-mismatch-pill";
      zoneBadge.textContent = `📍 ${zoneCheck.summaryText}`;
      zoneBadge.title = t("mgrZoneMismatchBadgeTitle", `Destino mayoritario: ${zoneCheck.majority.displayName} (${zoneCheck.majority.count} pestañas). Detectadas ${zoneCheck.mismatchedTabs.length} pestaña(s) en otro destino.`, { dest: zoneCheck.majority.displayName, count: zoneCheck.majority.count, mismatched: zoneCheck.mismatchedTabs.length });
      zoneRow.appendChild(zoneBadge);

      const btnUnifyZone = document.createElement("button");
      btnUnifyZone.type = "button";
      btnUnifyZone.className = "btn-mini-fix danger-fix";
      btnUnifyZone.textContent = t("mgrBtnUnifyDest");
      btnUnifyZone.title = t("mgrUnifyZoneBtnTitle", `Corregir pestañas desviadas al destino mayoritario "${zoneCheck.majority.displayName}"`, { dest: zoneCheck.majority.displayName });
      btnUnifyZone.addEventListener("click", () => {
        const affectedDesc = zoneCheck.mismatchedTabs
          .map(m => `"${m.destName}"${m.adults ? ` (${m.adults}p)` : ""}`)
          .join(", ");
        askManagerConfirmation(
          t("mgrConfirmUnifyTitle", "🔧 Unificar destino del grupo"),
          t("mgrConfirmUnifyDesc", `Se detectaron pestañas en otro destino (${affectedDesc}) dentro de «${grp.title}». ¿Desea unificarlas hacia «${zoneCheck.majority.displayName}» conservando fechas y adultos?`, { affected: affectedDesc, title: grp.title, dest: zoneCheck.majority.displayName }),
          async () => {
            btnUnifyZone.disabled = true;
            btnUnifyZone.textContent = t("mgrUnifyingShort", "⏳ Unificando...");
            showAlert("sync", t("mgrUnifyingDest", `⏳ Unificando destino en «${grp.title}» hacia «${zoneCheck.majority.displayName}»...`, { title: grp.title, dest: zoneCheck.majority.displayName }));
            const r = await safeBgSendMessage({ action: "unifyVaultGroupDestination", groupKey: key });
            await renderVaultGrid();
            if (r && r.ok) {
              showAlert("success", r.msg);
            } else {
              showAlert("error", t("mgrErrUnifyDest", `❌ Error al unificar destino: ${r?.error || formatUserFriendlyError(null)}`, { err: r?.error || "—" }));
            }
          }
        );
      });
      zoneRow.appendChild(btnUnifyZone);
    }

    const bottomDiv = document.createElement("div");
    bottomDiv.style.display = "flex";
    bottomDiv.style.gap = "6px";
    bottomDiv.style.marginTop = "4px";

    const statusPill = document.createElement("span");
    statusPill.className = `mgr-status-pill ${isRestored ? "is-ok" : "is-pend"}`;
    statusPill.textContent = isRestored ? t("vaultStatusRestored", "Restaurado") : t("vaultStatusPending", "Pendiente");
    bottomDiv.style.alignItems = "center";
    bottomDiv.appendChild(statusPill);

    if (!isRestored) {
      const restBtn = document.createElement("button");
      restBtn.type = "button";
      restBtn.className = "btn primary btn-restore-grp";
      restBtn.dataset.key = key;
      restBtn.style.flex = "1";
      restBtn.style.padding = "6px";
      restBtn.style.fontSize = "11.5px";
      restBtn.textContent = t("mgrBtnRestoreMissing", `Restaurar (${missingCount})`, { count: missingCount });
      restBtn.title = (liveInfo && missingCount < count)
        ? t("vaultRestorePartialTitle", `Respaldo parcial en Firefox: faltan ${missingCount} de ${count} pestaña(s). Clic para completar en modo 0 RAM.`, { missing: missingCount, total: count })
        : t("vaultRestorePendingTitle", `Pendiente de restaurar en Firefox (0/${count} pestañas). Clic para restaurar contraído en modo 0 RAM.`, { total: count });
      restBtn.addEventListener("click", async () => {
        restBtn.disabled = true;
        restBtn.textContent = t("mgrBtnRestoring");
        showAlert("sync", t("mgrRestoringCollapsed", "⏳ Restaurando grupo contraído en Firefox (0 RAM)..."));
        const r = await safeBgSendMessage({ action: "restoreSingleVaultGroup", groupKey: key });
        await renderVaultGrid();
        if (r && r.ok) {
          showAlert("success", r.msg);
        } else {
          showAlert("error", t("mgrErrRestoreGroup", `❌ Error al restaurar grupo: ${r?.error || formatUserFriendlyError(null)}`, { error: r?.error || formatUserFriendlyError(null) }));
        }
      });
      bottomDiv.appendChild(restBtn);
    } else {
      const spacer = document.createElement("span");
      spacer.style.flex = "1";
      bottomDiv.appendChild(spacer);
    }

    const moreMenu = document.createElement("details");
    moreMenu.className = "mgr-more-menu";
    const moreSum = document.createElement("summary");
    moreSum.textContent = "⋯";
    const moreTitle = t(
      "vaultRowMoreDetailedTitle",
      `Más acciones para «${grp.title}»: abrir y desplegar en Firefox o eliminar de la bóveda`,
      { zone: grp.title }
    );
    moreSum.title = moreTitle;
    moreSum.setAttribute("aria-label", moreTitle);
    const morePop = document.createElement("div");
    morePop.className = "mgr-more-pop";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn-open-grp";
    openBtn.dataset.key = key;
    openBtn.title = t("mgrOpenGroupTitle", "Abrir y desplegar este grupo en Firefox");
    openBtn.textContent = t("btnOpenShort");
    openBtn.addEventListener("click", async () => {
      moreMenu.open = false;
      showAlert("sync", t("mgrOpeningGroup", "⏳ Abriendo y desplegando grupo en Firefox..."));
      const r = await safeBgSendMessage({ action: "openSingleVaultGroup", groupKey: key });
      await renderVaultGrid();
      if (r && r.ok) {
        showAlert("success", r.msg);
      } else {
        showAlert("error", t("mgrErrOpenGroup", `❌ Error al abrir grupo: ${r?.error || formatUserFriendlyError(null)}`, { error: r?.error || formatUserFriendlyError(null) }));
      }
    });

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "btn-edit-grp";
    editBtn.title = t("mgrEditGroupTitle", "Editar nombre, destino o color del grupo en la bóveda");
    editBtn.setAttribute("aria-label", `${t("btnEditShort", "✏️ Editar")}: ${grp.title}`);
    editBtn.textContent = t("btnEditShort", "✏️ Editar");
    editBtn.addEventListener("click", () => {
      moreMenu.open = false;
      openEditGroupModal(key, grp.title, safeColor, grp.searchDestination || "");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "is-danger btn-del-grp";
    delBtn.dataset.key = key;
    delBtn.dataset.title = grp.title;
    delBtn.title = t("mgrDeleteGroupTitle", "Eliminar grupo de la bóveda");
    delBtn.setAttribute("aria-label", `${t("btnDeleteShort", "🗑️ Eliminar")}: ${grp.title}`);
    delBtn.textContent = t("btnDeleteShort", "🗑️ Eliminar");
    delBtn.addEventListener("click", () => {
      moreMenu.open = false;
      const gTitle = grp.title || key;
      askManagerConfirmation(
        t("mgrConfirmDeleteGroupTitle", "🗑️ Eliminar grupo de la bóveda"),
        t("mgrConfirmDeleteGroupDesc", `¿Desea eliminar el grupo «${gTitle}» de la bóveda local?`, { title: gTitle }),
        async () => {
          const wr = await safeBgSendMessage({
            action: "vaultMutateBatch",
            op: "deleteKey",
            groupKey: key,
            undoSpec: { key: "undoReasonDeleteGroup", vars: { title: gTitle }, fallback: `Eliminar grupo "${gTitle}"` }
          });
          if (!wr || !wr.ok) {
            showAlert("error", t("mgrErrSaveVault", `❌ Error al guardar la bóveda: ${wr?.error || formatUserFriendlyError(null)}`, { err: wr?.error || formatUserFriendlyError(null) }));
            return;
          }
          selectedVaultKeys.delete(key);
          await renderVaultGrid();
          showAlert("success", t("mgrGroupDeletedMsg", `🗑️ Grupo «${gTitle}» eliminado de la bóveda local.`, { title: gTitle }));
        }
      );
    });

    morePop.append(openBtn, editBtn, delBtn);
    moreMenu.append(moreSum, morePop);
    bottomDiv.appendChild(moreMenu);
    const zoneOwnCount = (cachedCatalogState.items || []).filter(
      it => normalizeTextAscii(it.zone) === normalizeTextAscii(grp.title)
    ).length;

    const metaBadgesRow = document.createElement("div");
    metaBadgesRow.className = "vault-diag-row";

    const todayPill = document.createElement("button");
    todayPill.type = "button";
    if (dailyStatus === "done") {
      todayPill.className = "vault-today-pill is-done";
      todayPill.disabled = true;
      todayPill.textContent = t(
        "mgrTodayCardDone",
        `✅ Hoy (${todayInfo.searches}🔍 · ${todayInfo.copies}📋)`,
        { searches: todayInfo.searches, copies: todayInfo.copies }
      );
      todayPill.title = t(
        "vaultTodayDoneTitle",
        `Trabajada hoy: ${todayInfo.searches} búsquedas · ${todayInfo.copies} copias · ${todayInfo.datesCount} fecha(s)`,
        { searches: todayInfo.searches, copies: todayInfo.copies, dates: todayInfo.datesCount }
      );
    } else {
      const isPend = dailyStatus === "pending";
      todayPill.className = `vault-today-pill ${isPend ? "is-pending" : "is-free"}`;
      todayPill.textContent = isPend
        ? t("mgrTodayCardPending", "⏳ Pendiente hoy")
        : t("mgrTodayCardFree", "➖ Libre hoy");
      todayPill.title = isPend
        ? t("vaultTodayToggleToFreeTitle", "En tu cola de hoy (Pendiente). Clic para marcar como Libre hoy")
        : t("vaultTodayToggleToPendingTitle", "Libre hoy (fuera de tu cola). Clic para marcar como Pendiente hoy");
      todayPill.addEventListener("click", async () => {
        const stPlan = await browser.storage.local.get(DAILY_ZONE_PLAN_KEY).catch(() => ({}));
        const nextPlan = toggleZoneInDailyPlan(stPlan?.[DAILY_ZONE_PLAN_KEY], key, getLocalDateKeyFromMs());
        await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
        cachedVaultSnapshot = null;
        await renderVaultGrid();
      });
    }
    metaBadgesRow.appendChild(todayPill);

    if (grp.searchDestination && normalizeTextAscii(grp.searchDestination) !== normalizeTextAscii(grp.title)) {
      const destPill = document.createElement("span");
      destPill.className = "vault-dest-pill";
      destPill.textContent = t("mgrDestLabel", "", { dest: grp.searchDestination });
      metaBadgesRow.appendChild(destPill);
    }

    const ownPill = document.createElement("button");
    ownPill.type = "button";
    ownPill.className = `vault-own-pill ${zoneOwnCount === 0 ? "is-zero" : ""}`;
    ownPill.textContent = t("mgrOwnPill", "", { count: zoneOwnCount });
    ownPill.title = zoneOwnCount > 0
      ? t("mgrOwnPillHasTitle", `Ver los ${zoneOwnCount} alojamiento(s) propio(s) registrados en "${grp.title}"`, { count: zoneOwnCount, title: grp.title })
      : t("mgrOwnPillZeroTitle", `Sin alojamientos propios registrados en "${grp.title}". Clic para añadir en el catálogo.`, { title: grp.title });
    ownPill.addEventListener("click", () => {
      if (zoneOwnCount > 0) {
        catalogZoneFilter = grp.title;
        if (catalogZoneFilterSelect) catalogZoneFilterSelect.value = grp.title;
        renderCatalogSection();
      } else if (catZoneSelect) {
        refreshCatalogZonesDatalist();
        const hasOpt = Array.from(catZoneSelect.options).some(o => o.value === grp.title);
        if (hasOpt) {
          catZoneSelect.value = grp.title;
          if (catZoneCustomInput) catZoneCustomInput.classList.add("hidden");
        }
        setCatalogFormOpen(true, true);
      }
      activateManagerTab("mgrTabPaneCatalog");
    });
    metaBadgesRow.appendChild(ownPill);

    if (liveInfo && liveInfo.windowId !== null && liveInfo.windowId !== undefined && currentWindowId !== null && liveInfo.windowId !== currentWindowId) {
      const winNum = getWindowOrdinal(liveInfo.windowId);
      const winPill = document.createElement("span");
      winPill.className = "vault-win-pill";
      winPill.textContent = t("mgrOtherWindowPill", `🪟 Ventana #${winNum}`, { num: winNum });
      winPill.title = t("mgrOtherWindowTitle", "Este grupo está abierto en otra ventana de Firefox. Pulsa 📂 Abrir para enfocarla automáticamente.");
      metaBadgesRow.appendChild(winPill);
    }

    // Fila de Occupancy & Duplicate Guard en vivo (si el grupo abierto tiene pestañas duplicadas en Firefox)
    const dupRow = document.createElement("div");
    dupRow.className = "vault-diag-row";
    if (liveInfo && liveOcc && liveOcc.hasDuplicates) {
      const dupBadge = document.createElement("span");
      dupBadge.className = "ladder-pill has-gap";
      dupBadge.textContent = t("mgrDupBadge", `⚠️ Dup: ${liveOcc.duplicateAdultsSummary}`, { dups: liveOcc.duplicateAdultsSummary });
      dupBadge.title = t("mgrDupTitle", "Se detectaron pestañas abiertas con la misma ocupación y filtros en Firefox");
      dupRow.appendChild(dupBadge);

      const hasReassign = Array.isArray(liveOcc.reassignments) && liveOcc.reassignments.length > 0;
      const fixBtn = document.createElement("button");
      fixBtn.type = "button";
      fixBtn.className = hasReassign ? "btn-mini-fix" : "btn-mini-fix danger-fix";
      fixBtn.textContent = hasReassign
        ? (liveOcc.reassignments.length === 1
            ? t("btnOccConvertOne", `🛠️ Ajustar a ${liveOcc.reassignments[0].toAdults}p`, { target: liveOcc.reassignments[0].toAdults })
            : t("btnOccConvertMany", `🛠️ Ajustar (${liveOcc.reassignments.length})`, { count: liveOcc.reassignments.length }))
        : t("btnOccCloseDup", "🧹 Cerrar dup.");
      fixBtn.addEventListener("click", () => {
        const mode = hasReassign ? "convert" : "close";
        const targetsStr = (liveOcc.reassignments || []).map(r => `${r.toAdults}p`).join(", ");
        askManagerConfirmation(
          hasReassign
            ? t("mgrConfirmConvertDupTitle", "🛠️ Ajustar ocupación duplicada")
            : t("mgrConfirmCloseDupTitle", "🧹 Cerrar pestañas duplicadas"),
          hasReassign
            ? t("mgrConfirmConvertDupDesc", `¿Desea convertir la copia duplicada en "${grp.title}" a ${targetsStr}?`, {
                dups: liveOcc.duplicateAdultsSummary,
                title: grp.title,
                targets: targetsStr
              })
            : t("mgrConfirmCloseDupDesc", `¿Desea cerrar ${liveOcc.duplicateCount} pestaña(s) duplicada(s) en "${grp.title}"?`, {
                count: liveOcc.duplicateCount,
                dups: liveOcc.duplicateAdultsSummary,
                title: grp.title
              }),
          async () => {
            fixBtn.disabled = true;
            showAlert("sync", `⏳ ${t("bgOccFixing", "Corrigiendo ocupación duplicada...")}`);
            const r = await safeBgSendMessage({
              action: "fixLiveGroupDuplicates",
              groupId: liveInfo.groupId,
              mode,
              waitResult: true
            });
            await renderVaultGrid();
            if (r && r.ok) {
              showAlert("success", r.msg);
            } else {
              showAlert("error", `❌ ${r?.error || r?.msg || t("errGenericAction", "No se pudo completar la acción.")}`);
            }
          }
        );
      });
      dupRow.appendChild(fixBtn);
    } else if (liveInfo && liveOcc && !liveOcc.hasDuplicates && liveMissingOrdered.length > 0) {
      const missingStr = liveMissingOrdered.map(m => `${m}p`).join(", ");
      const gapBadge = document.createElement("span");
      gapBadge.className = "ladder-pill has-gap";
      gapBadge.textContent = t("mgrLiveGapBadge", `👥 En barra faltan: ${missingStr}`, { missing: missingStr });
      gapBadge.title = t("mgrLiveGapTitle", "En las pestañas abiertas de Firefox faltan escalones de ocupación respecto al rango activo");
      dupRow.appendChild(gapBadge);

      const compLiveBtn = document.createElement("button");
      compLiveBtn.type = "button";
      compLiveBtn.className = "btn-mini-fix";
      compLiveBtn.textContent = t("btnOccCompleteLive", `✨ Completar (${liveMissingOrdered.length})`, { count: liveMissingOrdered.length });
      compLiveBtn.addEventListener("click", () => {
        askManagerConfirmation(
          t("mgrConfirmCompleteLiveTitle", "✨ Completar escalera en barra"),
          t("mgrConfirmCompleteLiveDesc", `Faltan ${liveMissingOrdered.length} escalón(es) abiertos (${missingStr}) en "${grp.title}". ¿Desea inyectarlos en orden heredando las fechas y el destino del grupo?`, {
            count: liveMissingOrdered.length,
            missing: missingStr,
            title: grp.title
          }),
          async (shouldWake) => {
            compLiveBtn.disabled = true;
            showAlert("sync", `⏳ ${shouldWake ? t("bgOccCompletingAwake", "Completando y despertando escalera...") : t("bgOccCompleting", "Completando escalera en vivo (0 RAM)...")}`);
            const r = await safeBgSendMessage({
              action: "completeLiveGroupLadder",
              groupId: liveInfo.groupId,
              wakeTabs: Boolean(shouldWake),
              waitResult: true
            });
            await renderVaultGrid();
            if (r && r.ok) {
              showAlert("success", r.msg);
            } else {
              showAlert("error", `❌ ${r?.error || r?.msg || t("errGenericAction", "No se pudo completar la acción.")}`);
            }
          },
          {
            checkboxLabel: t("chkWakeNewTabs", "⚡ Despertar las pestañas recién creadas (escalonado 350 ms)"),
            checkboxChecked: !liveInfo.collapsed
          }
        );
      });
      dupRow.appendChild(compLiveBtn);
    } else if (liveInfo && liveOcc && liveOcc.isMisordered) {
      const ord = liveOcc.orderLabel || "10p→2p";
      const ordBadge = document.createElement("span");
      ordBadge.className = "ladder-pill has-gap";
      ordBadge.textContent = t("mgrMisorderedBadge", `⚠️ Orden invertido/desordenado (${ord})`, { order: ord });
      dupRow.appendChild(ordBadge);

      const reorderBtn = document.createElement("button");
      reorderBtn.type = "button";
      reorderBtn.className = "btn-mini-fix";
      reorderBtn.textContent = t("btnOccReorder", `🔃 Ordenar ${ord}`, { order: ord });
      reorderBtn.addEventListener("click", () => {
        askManagerConfirmation(
          t("mgrConfirmReorderTitle", `🔃 Reordenar escalera (${ord})`, { order: ord }),
          t("mgrConfirmReorderDesc", `Las pestañas abiertas de "${grp.title}" no siguen el orden descendente (${ord}). ¿Desea reordenarlas automáticamente?`, { title: grp.title, order: ord }),
          async () => {
            reorderBtn.disabled = true;
            showAlert("sync", `⏳ ${t("bgOccReordering", `Reordenando escalera (${ord})...`, { order: ord })}`);
            const r = await safeBgSendMessage({
              action: "reorderLiveGroupLadder",
              groupId: liveInfo.groupId,
              waitResult: true
            });
            await renderVaultGrid();
            if (r && r.ok) {
              showAlert("success", r.msg);
            } else {
              showAlert("error", `❌ ${r?.error || r?.msg || t("errGenericAction", "No se pudo completar la acción.")}`);
            }
          }
        );
      });
      dupRow.appendChild(reorderBtn);
    }

    const cardNodes = [topDiv];
    if (metaBadgesRow.childElementCount > 0) cardNodes.push(metaBadgesRow);
    if (ladder.hasLadder) cardNodes.push(ladderRow);
    if (dupRow.childElementCount > 0) cardNodes.push(dupRow);
    if (zoneCheck.hasMismatch) cardNodes.push(zoneRow);
    cardNodes.push(bottomDiv);
    card.append(...cardNodes);
    mgrVaultGrid.appendChild(card);
  });

  if (renderedCardsCount === 0) {
    const noMatch = document.createElement("div");
    noMatch.style.gridColumn = "1 / -1";
    noMatch.style.textAlign = "center";
    noMatch.style.padding = "20px";
    noMatch.style.color = "var(--text-muted)";
    noMatch.textContent = t("mgrNoMatchFilter");
    mgrVaultGrid.appendChild(noMatch);
  }

  mgrGroupCount.textContent = String(entries.length);
  mgrTabCount.textContent = String(totalTabs);
  if (mgrTabCountVault) mgrTabCountVault.textContent = String(entries.length);

  const filterCountMap = {
    all: entries.length,
    pending: pendingGroupsCount,
    restored: restoredGroupsCount,
    todo_today: todayChecklist.pendingCount,
    done_today: todayChecklist.workedCount,
    free_today: todayChecklist.freeCount,
    gaps: gapsGroupsCount,
    mismatch: mismatchGroupsCount
  };
  document.querySelectorAll(".vault-filter-btn[data-vfilter]").forEach(btn => {
    const fKey = btn.dataset.vfilter;
    const i18nKey = btn.getAttribute("data-i18n");
    const baseTxt = i18nKey ? t(i18nKey, btn.textContent) : btn.textContent;
    const cnt = Object.hasOwn(filterCountMap, fKey) ? filterCountMap[fKey] : null;
    btn.textContent = cnt !== null ? `${baseTxt} (${cnt})` : baseTxt;
  });

  if (pendingGroupsCount === 0) {
    btnRestoreAllVault.disabled = true;
    btnRestoreAllVault.className = "btn locked-ok";
    btnRestoreAllVault.textContent = t("mgrBtnAllRestored");
  } else {
    btnRestoreAllVault.disabled = false;
    btnRestoreAllVault.className = "btn primary";
    btnRestoreAllVault.textContent = t("mgrBtnInjectPending", "", { count: pendingGroupsCount });
  }

  updateVaultSelectionToolbar();
  refreshCatalogZonesDatalist();
}

btnVaultSelectAll.addEventListener("click", () => {
  cachedVaultEntries.forEach(([k]) => selectedVaultKeys.add(k));
  renderVaultGrid();
});

const btnMgrPlanAllRef = document.getElementById("btnMgrPlanAll");
const btnMgrPlanClearRef = document.getElementById("btnMgrPlanClear");
const btnMgrPlanPrevRef = document.getElementById("btnMgrPlanPrev");
if (btnMgrPlanAllRef) {
  btnMgrPlanAllRef.addEventListener("click", async () => {
    const st = await browser.storage.local.get(["savedGroupsVault", DAILY_ZONE_PLAN_KEY]).catch(() => ({}));
    const nextPlan = setAllZonesInDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], Object.keys(st?.savedGroupsVault || {}), true, getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    cachedVaultSnapshot = null;
    await renderVaultGrid();
  });
}
if (btnMgrPlanClearRef) {
  btnMgrPlanClearRef.addEventListener("click", async () => {
    const st = await browser.storage.local.get(DAILY_ZONE_PLAN_KEY).catch(() => ({}));
    const nextPlan = setAllZonesInDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], [], false, getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    cachedVaultSnapshot = null;
    await renderVaultGrid();
  });
}
if (btnMgrPlanPrevRef) {
  btnMgrPlanPrevRef.addEventListener("click", async () => {
    const st = await browser.storage.local.get(["savedGroupsVault", DAILY_ZONE_PLAN_KEY]).catch(() => ({}));
    const nextPlan = repeatPreviousDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], Object.keys(st?.savedGroupsVault || {}), getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    cachedVaultSnapshot = null;
    await renderVaultGrid();
  });
}

let lastMgrDailyChecklist = null;
const btnMgrCopyDailyReportRef = document.getElementById("btnMgrCopyDailyReport");
if (btnMgrCopyDailyReportRef) {
  btnMgrCopyDailyReportRef.addEventListener("click", async () => {
    const text = buildDailyZonesReportText(lastMgrDailyChecklist, Date.now());
    if (!text) {
      showAlert("info", t("msgDailyReportEmpty", "ℹ️ Aún no hay zonas trabajadas hoy para generar el informe."));
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      const cnt = lastMgrDailyChecklist?.workedCount || 0;
      const pendCnt = Number(lastMgrDailyChecklist?.pendingCount) || 0;
      showAlert(
        "success",
        pendCnt > 0
          ? t("msgDailyReportCopiedWithPending", `✅ Informe diario copiado (${cnt} actualizadas, ${pendCnt} pendientes).`, { done: cnt, pending: pendCnt })
          : t("msgDailyReportCopied", `✅ Informe diario copiado (${cnt} zonas en orden alfabético).`, { count: cnt })
      );
      recordPerfLog("INFO", "UI_CLICK", pendCnt > 0
        ? `Informe diario copiado desde Gestor (${cnt} actualizadas, ${pendCnt} pendientes).`
        : `Informe diario copiado desde Gestor (${cnt} zonas trabajadas hoy).`);
    } catch {
      showAlert("error", t("errDailyReportCopy", "❌ No se pudo copiar el informe al portapapeles."));
    }
  });
}

const btnMgrJumpNextZoneRef = document.getElementById("btnMgrJumpNextZone");
if (btnMgrJumpNextZoneRef) {
  btnMgrJumpNextZoneRef.addEventListener("click", async () => {
    const gKey = btnMgrJumpNextZoneRef.dataset.key || "";
    const gTitle = btnMgrJumpNextZoneRef.dataset.title || gKey;
    if (!gKey) return;
    btnMgrJumpNextZoneRef.disabled = true;
    showAlert("sync", t("bannerJumpingNextZone", `⏳ Abriendo siguiente zona pendiente («${gTitle}»)...`, { zone: gTitle }));
    try {
      const r = await safeBgSendMessage({ action: "jumpToVaultGroup", groupKey: gKey });
      cachedVaultSnapshot = null;
      await renderVaultGrid();
      if (r && r.ok) {
        showAlert("success", r.msg);
      } else {
        showAlert("error", t("mgrErrOpenGroup", `❌ Error al abrir grupo: ${r?.error || formatUserFriendlyError(null)}`, { error: r?.error || formatUserFriendlyError(null) }));
      }
    } finally {
      btnMgrJumpNextZoneRef.disabled = false;
    }
  });
}

const btnVaultQuickSelectAll = document.getElementById("btnVaultQuickSelectAll");
if (btnVaultQuickSelectAll) {
  btnVaultQuickSelectAll.addEventListener("click", () => {
    const targetKeys = visibleVaultKeys.length > 0 ? visibleVaultKeys : [];
    if (targetKeys.length === 0) return;
    const allVisibleSelected = targetKeys.every(k => selectedVaultKeys.has(k));
    if (allVisibleSelected) {
      targetKeys.forEach(k => selectedVaultKeys.delete(k));
    } else {
      targetKeys.forEach(k => selectedVaultKeys.add(k));
    }
    renderVaultGrid();
  });
}

btnVaultDeselectAll.addEventListener("click", () => {
  selectedVaultKeys.clear();
  renderVaultGrid();
});

btnRestoreSelectedVault.addEventListener("click", async () => {
  const keys = [...selectedVaultKeys];
  if (keys.length === 0) return;

  const s = await browser.storage.local.get("savedGroupsVault");
  const v = Object.assign(Object.create(null), s.savedGroupsVault || {});
  const selectedGroups = keys.map(k => (Object.hasOwn(v, k) ? v[k] : null)).filter(Boolean);

  const plan = await buildSmartDiffPlan(selectedGroups);
  const pendingItems = plan.items.filter(it => it.kind === "new" || it.kind === "update");

  if (pendingItems.length === 0) {
    showAlert("success", t("mgrSelAlreadyRestored", "ℹ️ Los grupos seleccionados ya están restaurados en Firefox."));
    return;
  }

  const newGroups = pendingItems.filter(it => it.kind === "new").map(it => ({
    title: it.title,
    color: it.color,
    tabs: it.tabs
  }));

  const updatedGroups = pendingItems.filter(it => it.kind === "update").map(it => ({
    title: it.title,
    color: it.color,
    existingGroupId: it.existingGroupId,
    prevCount: it.prevCount,
    newCount: it.newCount,
    missingTabs: it.missingTabs,
    allTabs: it.allTabs
  }));

  btnRestoreSelectedVault.disabled = true;
  btnRestoreSelectedVault.textContent = t("mgrBtnRestoring", "⏳ Restaurando...");
  showAlert("sync", t("mgrRestoringSelected", `⏳ Restaurando ${pendingItems.length} grupos seleccionados en modo 0 RAM...`, { count: pendingItems.length }));

  const res = await safeBgSendMessage({
    action: "applyDifferentialRestore",
    plan: { newGroups, updatedGroups, allIncoming: selectedGroups }
  });

  await renderVaultGrid();
  if (res && res.ok) {
    showAlert("success", res.msg);
  } else {
    showAlert("error", t("mgrErrRestoreSel", `❌ Error al restaurar seleccionados: ${res?.error || "Error"}`, { err: res?.error || "Error" }));
  }
});

btnDeleteSelectedVault.addEventListener("click", () => {
  const keys = [...selectedVaultKeys];
  if (keys.length === 0) return;

  askManagerConfirmation(
    t("mgrConfirmDelSelTitle", "🗑️ Eliminar grupos seleccionados"),
    t("mgrConfirmDelSelDesc", `¿Desea eliminar los ${keys.length} grupos seleccionados de la bóveda local?`, { count: keys.length }),
    async () => {
      const wr = await safeBgSendMessage({
        action: "vaultMutateBatch",
        op: "deleteKeys",
        groupKeys: keys,
        undoSpec: { key: "undoReasonDeleteSelGroups", vars: { count: keys.length }, fallback: `Eliminar ${keys.length} grupo(s) seleccionado(s)` }
      });
      if (!wr || !wr.ok) {
        showAlert("error", t("mgrErrSaveVault", `❌ Error al guardar la bóveda: ${wr?.error || formatUserFriendlyError(null)}`, { err: wr?.error || formatUserFriendlyError(null) }));
        return;
      }
      keys.forEach(k => selectedVaultKeys.delete(k));
      await renderVaultGrid();
      showAlert("success", t("mgrVaultDeletedSel", `🗑️ Se eliminaron ${keys.length} grupos seleccionados de la bóveda local.`, { count: keys.length }));
    }
  );
});

btnDeleteAllVault.addEventListener("click", async () => {
  const s = await browser.storage.local.get("savedGroupsVault");
  const v = Object.assign(Object.create(null), s.savedGroupsVault || {});
  const keys = Object.keys(v);
  if (keys.length === 0) return;

  let totalTabs = 0;
  keys.forEach(k => { totalTabs += (v[k].tabs || []).length; });

  askManagerConfirmation(
    t("mgrConfirmDelAllTitle", "🗑️ Eliminar toda la bóveda local"),
    t("mgrConfirmDelAllDesc", `¿Desea eliminar todos los ${keys.length} grupos (${totalTabs} pestañas) almacenados en la bóveda local? (Tus grupos abiertos en Firefox no se cerrarán).`, { groups: keys.length, tabs: totalTabs }),
    async () => {
      const wr = await safeBgSendMessage({
        action: "vaultMutateBatch",
        op: "clearVault",
        undoSpec: { key: "undoReasonDeleteAllVault", vars: { count: keys.length }, fallback: `Eliminar toda la bóveda (${keys.length} grupos)` }
      });
      if (!wr || !wr.ok) {
        showAlert("error", t("mgrErrSaveVault", `❌ Error al guardar la bóveda: ${wr?.error || formatUserFriendlyError(null)}`, { err: wr?.error || formatUserFriendlyError(null) }));
        return;
      }
      selectedVaultKeys.clear();
      await updateStorageQuotaUI();
      await refreshUndoButtonUI();
      await refreshManagerBackupReminder();
      if (vaultFilterBar) vaultFilterBar.classList.add("hidden");
      vaultSelectBar.classList.add("hidden");
      mgrGroupCount.textContent = "0";
      mgrTabCount.textContent = "0";
      if (mgrTabCountVault) mgrTabCountVault.textContent = "0";
      btnDeleteAllVault.disabled = true;
      btnRestoreAllVault.disabled = true;
      btnRestoreAllVault.className = "btn";
      btnRestoreAllVault.textContent = t("mgrBtnRestoreAll", "📥 Restaurar Todos los Pendientes");
      mgrVaultGrid.replaceChildren(createEmptyVaultNotice("cleared"));
      showAlert("success", t("mgrVaultDeletedAll", `🗑️ Se eliminaron los ${keys.length} grupos de la bóveda local.`, { count: keys.length }));
    }
  );
});

// 1. Capturar grupos abiertos en orden alfabético (sincronización exacta incluyendo cierres intencionales)
document.getElementById("btnSyncOpen").addEventListener("click", async () => {
  showAlert("sync", t("mgrSyncingVault", "⏳ Sincronizando grupos abiertos con la bóveda local..."));
  const res = await safeBgSendMessage({ action: "captureOpenGroupsToVault", notifyBadge: true, pruneMissing: true });
  await renderVaultGrid();
  if (res && res.ok) {
    const count = Object.keys(res.vault || {}).length;
    const dur = formatDurationMs(res.durationMs || 0);
    const prunedTag = res.prunedTabsCount > 0
      ? t("mgrSyncPrunedPart", ` | ${res.prunedTabsCount} cierre(s) sincronizados`, { count: res.prunedTabsCount })
      : "";
    const collTag = Array.isArray(res.caseCollisions) && res.caseCollisions.length > 0
      ? t("mgrSyncCollPart", ` | ⚠️ Colisión de mayúsculas protegida (${res.caseCollisions.join(", ")})`, { items: res.caseCollisions.join(", ") })
      : "";
    showAlert(
      collTag ? "info" : "success",
      t("mgrSyncExactDone", `✅ Respaldo exacto completado en ${dur} (orden A → Z): ${count} grupos en bóveda${prunedTag}${collTag}.`, {
        dur, count, pruned: prunedTag, coll: collTag
      })
    );
  } else {
    showAlert("error", t("mgrErrCaptureOpen", `❌ Error al capturar grupos abiertos: ${res?.error || "Fallo interno"}`, { err: res?.error || "Error" }));
  }
});

// 2. Exportar a archivo .JSON en orden alfabético (A -> Z) con suma de comprobación de integridad SHA-256
async function exportVaultGroupsToJson(selectedKeysSet = null, triggerBtn = null) {
  const t0 = performance.now();
  const isSelective = Boolean(selectedKeysSet && selectedKeysSet.size > 0);
  const origBtnText = triggerBtn ? triggerBtn.textContent : "";
  try {
    showAlert("sync", t("mgrExportSyncing", "⏳ Generando archivo .JSON con huella de integridad SHA-256 en orden alfabético..."));
    const stored = await browser.storage.local.get(["savedGroupsVault", "propertiesCatalog"]);
    const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    const rawValues = isSelective
      ? Array.from(selectedKeysSet).filter(k => Object.hasOwn(vault, k)).map(k => vault[k])
      : Object.values(vault);

    const groupsArray = sortGroupsAlphabetically(rawValues).map(g => ({
      ...g,
      color: normalizeFirefoxColor(g.color),
      tabs: (g.tabs || []).map(tb => ({
        title: tb.title || "Booking.com",
        url: cleanBookingUrlParams(tb.url),
        fingerprint: tb.fingerprint || getTabFingerprint(tb.url)
      }))
    }));

    const rawCatalogObj = normalizePropertiesCatalog(stored.propertiesCatalog);
    const isTemplateOnly = Boolean(chkMgrExportNoRates && chkMgrExportNoRates.checked);
    const wantsEncryption = Boolean(chkMgrExportEncrypt && chkMgrExportEncrypt.checked);

    let scopedCatalog = rawCatalogObj;
    if (isSelective) {
      const selZones = new Set(groupsArray.map(g => normalizeZoneRuleKey(g.title)).filter(Boolean));
      const filteredItems = (rawCatalogObj.items || []).filter(it => selZones.has(normalizeZoneRuleKey(it.zone)));
      const filteredRules = Object.create(null);
      for (const [zk, zr] of Object.entries(rawCatalogObj.zoneRules || {})) {
        if (selZones.has(zk)) filteredRules[zk] = zr;
      }
      scopedCatalog = normalizePropertiesCatalog({
        ...rawCatalogObj,
        items: filteredItems,
        zoneRules: filteredRules
      });
    }
    const catalogObj = isTemplateOnly ? stripRatesFromCatalogForTemplate(scopedCatalog) : scopedCatalog;

    if (groupsArray.length === 0 && (isSelective || (catalogObj.items.length === 0 && catalogObj.keywords.length === 0))) {
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      showAlert("error", isSelective
        ? t("mgrExportSelEmptyErr", "❌ Selecciona al menos un grupo de la bóveda para exportar.")
        : t("mgrExportEmptyErr", "❌ No hay grupos ni alojamientos en catálogo para exportar."));
      return;
    }

    let passphrase = "";
    if (wantsEncryption) {
      passphrase = await askBackupPassphrase("encrypt");
      if (!passphrase) {
        showAlert("info", t("mgrExportCancelled", "ℹ️ Exportación cifrada cancelada por el usuario."));
        return;
      }
    }

    if (triggerBtn) {
      triggerBtn.disabled = true;
      if (wantsEncryption) {
        triggerBtn.textContent = t("mgrBtnEncrypting", "🔐 Cifrando...");
        showAlert("sync", t("mgrExportEncrypting", "🔐 Cifrando respaldo con AES-256-GCM + PBKDF2 (600k iteraciones)..."));
      }
    }

    const basePayload = {
      app: "PriceRadar Pro",
      version: APP_DISPLAY_VERSION.replace(/^v/, ""),
      author: "Atato",
      exportedAt: new Date().toISOString(),
      templateMode: isTemplateOnly,
      groups: groupsArray,
      catalog: catalogObj
    };
    const sha256Hash = await computeFullPayloadSha256(basePayload);
    const plainPayload = {
      ...basePayload,
      integrity: sha256Hash ? { algorithm: "SHA-256", scope: BACKUP_INTEGRITY_SCOPE_V2, hash: sha256Hash } : undefined
    };

    const finalOutput = wantsEncryption
      ? await encryptBackupPayloadAesGcm(plainPayload, passphrase)
      : plainPayload;

    if (wantsEncryption) {
      recordPerfLog("INFO", "CRYPTO", `Respaldo cifrado con AES-256-GCM + PBKDF2 (${PBKDF2_DEFAULT_ITERATIONS} iteraciones${isTemplateOnly ? ", plantilla sin tarifas" : ""}${isSelective ? ", selectivo" : ""}).`);
    }

    const fileTag = `${isSelective ? "-seleccion" : ""}${isTemplateOnly ? "-plantilla" : ""}${wantsEncryption ? "-cifrado" : ""}`;
    const blob = new Blob([JSON.stringify(finalOutput, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `priceradar-pro-grupos${fileTag}-${getTodayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);

    const durationMs = performance.now() - t0;
    await safeStorageSet({ lastBackupExportAt: Date.now() });
    await refreshManagerBackupReminder();
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "OK" }).catch(() => {});
    recordPerfLog("PERF", "JSON_EXPORT", `Exportados ${groupsArray.length} grupos${isSelective ? " (selección)" : ""} con suma de comprobación SHA-256 v2.`, durationMs);

    const catTag = catalogObj.items.length > 0 ? ` + ${catalogObj.items.length} propios` : "";
    const encTag = wantsEncryption ? " · AES-256-GCM" : "";
    showAlert("success", isSelective
      ? t("mgrExportSelSuccess", `✅ Exportados ${groupsArray.length} grupo(s) seleccionado(s)${encTag} con integridad SHA-256 v2.`, { count: groupsArray.length, encTag })
      : t("mgrExportSuccess", `✅ Respaldo exportado con éxito (${groupsArray.length} grupos${catTag}${encTag}, SHA-256 v2 incluido).`, { groups: groupsArray.length, catTag, encTag }));
  } catch (err) {
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" }).catch(() => {});
    recordPerfLog("ERR", "JSON_EXPORT", `Error al exportar: ${err.message}`);
    showAlert("error", `❌ ${formatUserFriendlyError(err, "errExportJsonShort", "No se pudo exportar la copia de seguridad.")}`);
  } finally {
    if (triggerBtn) {
      triggerBtn.textContent = origBtnText;
      triggerBtn.disabled = isSelective ? selectedVaultKeys.size === 0 : false;
    }
  }
}

const btnDownloadJsonEl = document.getElementById("btnDownloadJson");
if (btnDownloadJsonEl) {
  btnDownloadJsonEl.addEventListener("click", () => exportVaultGroupsToJson(null, btnDownloadJsonEl));
}
if (btnExportSelectedVault) {
  btnExportSelectedVault.addEventListener("click", () => exportVaultGroupsToJson(new Set(selectedVaultKeys), btnExportSelectedVault));
}

// 3. Extraer grupos cerrados desde recovery.jsonlz4 en orden alfabético (límite 25 MB, protección de prototipos y profiling)
document.getElementById("fileLz4Input").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > MAX_LZ4_FILE_BYTES) {
    e.target.value = "";
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
    recordPerfLog("WARN", "LZ4_IMPORT", `Archivo "${file.name}" rechazado por exceder el límite de 25 MB (${(file.size / 1048576).toFixed(2)} MB).`);
    showAlert("error", t("mgrErrLz4TooBig", "❌ El archivo supera el límite de seguridad de 25 MB para sesiones recovery.jsonlz4."));
    return;
  }

  const t0 = performance.now();
  try {
    showAlert("sync", t("mgrDecompressingLz4", `⏳ Descomprimiendo y analizando ${file.name}...`, { file: file.name }));
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "SYNC" });

    const buf = new Uint8Array(await file.arrayBuffer());
    const jsonStr = decompressMozLz4(buf);
    const sessionData = safeJsonParseExternal(jsonStr);

    const extractedGroups = Object.create(null);

    function addTabEntry(gTitle, gColor, tabEntry) {
      const cleanTitle = sanitizeTruncatedText(gTitle || "", MAX_GROUP_TITLE_LEN);
      if (!cleanTitle || isPhantomGroupTitle(cleanTitle)) return;
      if (!tabEntry?.url || !isValidBookingUrl(tabEntry.url)) return;

      const key = normalizeGroupKey(cleanTitle);
      if (!Object.hasOwn(extractedGroups, key)) {
        extractedGroups[key] = {
          title: cleanTitle,
          color: normalizeFirefoxColor(gColor),
          updatedAt: new Date().toISOString(),
          tabs: []
        };
      }
      const sanitizedUrl = cleanBookingUrlParams(tabEntry.url);
      const fp = getTabFingerprint(sanitizedUrl);
      if (!extractedGroups[key].tabs.some(t => t.fingerprint === fp)) {
        extractedGroups[key].tabs.push({
          title: tabEntry.title || "Booking.com",
          url: sanitizedUrl,
          fingerprint: fp
        });
      }
    }

    if (Array.isArray(sessionData.savedGroups)) {
      sessionData.savedGroups.forEach(sg => {
        const gTitle = sg.name || sg.title || "";
        const gColor = normalizeFirefoxColor(sg.color);
        (sg.tabs || []).forEach(t => {
          const entries = t.entries || (t.state && t.state.entries) || [];
          const lastEntry = entries[entries.length - 1];
          if (lastEntry) addTabEntry(gTitle, gColor, lastEntry);
        });
      });
    }

    if (Array.isArray(sessionData.windows)) {
      sessionData.windows.forEach(win => {
        const groupMap = Object.create(null);
        (win.groups || []).forEach(g => {
          groupMap[String(g.id)] = { title: g.name || g.title || "", color: normalizeFirefoxColor(g.color) };
        });
        (win.tabs || []).forEach(t => {
          const gid = String(t.groupId || "");
          if (gid && Object.hasOwn(groupMap, gid)) {
            const entries = t.entries || [];
            const lastEntry = entries[entries.length - 1];
            if (lastEntry) {
              addTabEntry(groupMap[gid].title, groupMap[gid].color, lastEntry);
            }
          }
        });
      });
    }

    const sanitizedLz4 = sanitizeImportGroupsWithLimits(Object.values(extractedGroups));
    if (sanitizedLz4.groups.length === 0) {
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      recordPerfLog("WARN", "LZ4_IMPORT", `Sin pestañas válidas de Booking en "${file.name}".`, performance.now() - t0);
      showAlert("error", t("mgrErrLz4NoGroups", `⚠️ No se encontraron grupos con pestañas válidas de Booking.com dentro de ${file.name}.`, { file: file.name }));
      return;
    }

    await pushLocalUndoSnapshot({ key: "undoReasonExtractLz4", vars: { file: file.name }, fallback: `Extracción Firefox (${file.name})` });

    const stored = await browser.storage.local.get("savedGroupsVault");
    const rawVault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
    let importedGroups = 0;
    let importedTabs = 0;

    for (const grp of sanitizedLz4.groups) {
      if (!grp.tabs || grp.tabs.length === 0) continue;
      const key = normalizeGroupKey(grp.title);
      if (!Object.hasOwn(rawVault, key)) {
        if (Object.keys(rawVault).length >= MAX_IMPORT_GROUPS) continue;
        importedGroups++;
        rawVault[key] = grp;
        importedTabs += grp.tabs.length;
      } else {
        importedGroups++;
        rawVault[key].color = normalizeFirefoxColor(grp.color);
        grp.tabs.forEach(tb => {
          if (rawVault[key].tabs.length < MAX_IMPORT_TABS_PER_GROUP && !rawVault[key].tabs.some(et => et.fingerprint === tb.fingerprint)) {
            rawVault[key].tabs.push(tb);
            importedTabs++;
          }
        });
      }
    }

    const durationMs = performance.now() - t0;
    const durLabel = formatDurationMs(durationMs);

    if (importedGroups === 0) {
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      recordPerfLog("WARN", "LZ4_IMPORT", `Sin pestañas válidas de Booking en "${file.name}".`, durationMs);
      showAlert("error", t("mgrErrLz4NoGroups", `⚠️ No se encontraron grupos con pestañas válidas de Booking.com dentro de ${file.name}.`, { file: file.name }));
      return;
    }

    const sortedVault = buildSortedVaultPreservingCase(rawVault);
    const saveRes = await safeStorageSet({ savedGroupsVault: sortedVault });
    if (!saveRes.ok) {
      throw new Error(saveRes.error || "Cuota de almacenamiento local excedida al guardar grupos de LZ4.");
    }
    await renderVaultGrid();
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "OK" });
    recordPerfLog("PERF", "LZ4_IMPORT", `Extraídos ${importedGroups} grupos (+${importedTabs} pestañas) desde "${file.name}".`, durationMs);
    showAlert("success", t("mgrLz4ExtractOk", `✅ Extracción exitosa en ${durLabel} desde ${file.name}: ${importedGroups} grupos detectados (+${importedTabs} pestañas añadidas a la bóveda).`, { dur: durLabel, file: file.name, groups: importedGroups, tabs: importedTabs }));
  } catch (err) {
    const durationMs = performance.now() - t0;
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" }).catch(() => {});
    recordPerfLog("ERR", "LZ4_IMPORT", `Fallo al leer "${file.name}": ${err.message}`, durationMs);
    showAlert("error", t("mgrErrLz4ReadFriendly", `❌ No se pudo leer ${file.name}. Recuerda copiar primero recovery.jsonlz4 al Escritorio si Firefox lo está usando.`, { file: file.name }));
  } finally {
    e.target.value = "";
  }
});

// 4. Analizar archivo .JSON con validación anti-redundancia, límite 4 MB y verificación SHA-256
async function buildSmartDiffPlan(incomingGroups) {
  const sanitizedImport = sanitizeImportGroupsWithLimits(incomingGroups || []);
  const sortedIncoming = sanitizedImport.groups;
  if (sanitizedImport.limitsHit) {
    recordPerfLog("WARN", "IMPORT_LIMITS", `Topes H3 aplicados al importar: ${sanitizedImport.truncatedGroups} grupo(s) y ${sanitizedImport.truncatedTabs} pestaña(s) recortadas.`);
    showAlert("error", t("importLimitsWarn", `⚠️ Límites de seguridad aplicados al importar (máx. ${MAX_IMPORT_GROUPS} grupos, ${MAX_IMPORT_TABS_PER_GROUP} pestañas/grupo, ${MAX_GROUP_TITLE_LEN} caracteres).`, {
      maxGroups: MAX_IMPORT_GROUPS,
      maxTabs: MAX_IMPORT_TABS_PER_GROUP,
      maxLen: MAX_GROUP_TITLE_LEN
    }));
  }
  const [openGroups, allTabs] = await Promise.all([
    browser.tabGroups.query({}),
    browser.tabs.query({})
  ]);
  const openMap = Object.create(null);

  for (const og of openGroups) {
    if (!og.title || isPhantomGroupTitle(og.title)) continue;
    const cleanOgTitle = og.title.trim();
    const baseK = normalizeGroupKey(cleanOgTitle);
    const k = Object.hasOwn(openMap, baseK) && openMap[baseK].title !== cleanOgTitle
      ? `${baseK}::${cleanOgTitle}`
      : baseK;
    const gTabs = allTabs.filter(t => t.groupId === og.id);
    const bTabs = gTabs.filter(t => t.url && isValidBookingUrl(t.url));
    openMap[k] = {
      groupId: og.id,
      title: cleanOgTitle,
      color: normalizeFirefoxColor(og.color),
      fingerprints: new Set(bTabs.map(t => getTabFingerprint(t.url))),
      count: bTabs.length
    };
  }

  const stored = await browser.storage.local.get("savedGroupsVault");
  const vaultMap = Object.assign(Object.create(null), stored.savedGroupsVault || {});

  const allItems = [];
  let unchangedCount = 0;

  sortedIncoming.forEach(inc => {
    if (!inc.title || isPhantomGroupTitle(inc.title) || !Array.isArray(inc.tabs)) return;
    const cleanTitle = String(inc.title).trim();
    const key = normalizeGroupKey(cleanTitle);
    const safeColor = normalizeFirefoxColor(inc.color);
    const cleanSearchDest = String(inc.searchDestination || "").trim();

    const seenFps = new Set();
    const validIncTabs = [];
    for (const t of inc.tabs) {
      if (!t?.url || !isValidBookingUrl(t.url)) continue;
      const sanitizedUrl = cleanBookingUrlParams(t.url);
      const fp = t.fingerprint || getTabFingerprint(sanitizedUrl);
      if (!seenFps.has(fp)) {
        seenFps.add(fp);
        validIncTabs.push({
          title: t.title || "Booking.com",
          url: sanitizedUrl,
          fingerprint: fp
        });
      }
    }

    if (validIncTabs.length === 0) return;

    const openMatch = findVaultEntryForGroupTitle(openMap, cleanTitle);
    const vaultMatch = findVaultEntryForGroupTitle(vaultMap, cleanTitle);
    const openInfo = openMatch ? openMatch.group : null;
    const vaultInfo = vaultMatch ? vaultMatch.group : null;

    if (openInfo) {
      const existingFps = openInfo.fingerprints;
      const prevCount = existingFps.size;
      const missingTabs = validIncTabs.filter(t => !existingFps.has(t.fingerprint));

      if (missingTabs.length > 0) {
        allItems.push({
          key,
          kind: "update",
          selected: true,
          title: cleanTitle,
          searchDestination: cleanSearchDest,
          color: safeColor,
          existingGroupId: openInfo.groupId,
          prevCount,
          newCount: prevCount + missingTabs.length,
          missingTabs,
          allTabs: validIncTabs
        });
      } else {
        unchangedCount++;
        allItems.push({
          key,
          kind: "restored",
          selected: false,
          title: cleanTitle,
          searchDestination: cleanSearchDest,
          color: safeColor,
          tabs: validIncTabs
        });
      }
    } else if (vaultInfo) {
      const vaultFps = new Set((vaultInfo.tabs || []).map(t => t.fingerprint || getTabFingerprint(t.url)));
      const missingFromVault = validIncTabs.filter(t => !vaultFps.has(t.fingerprint));

      if (missingFromVault.length > 0) {
        allItems.push({
          key,
          kind: "new",
          selected: true,
          title: cleanTitle,
          searchDestination: cleanSearchDest,
          color: safeColor,
          tabs: validIncTabs,
          note: `Modificado (+${missingFromVault.length} pestañas nuevas)`
        });
      } else {
        unchangedCount++;
        allItems.push({
          key,
          kind: "restored",
          selected: false,
          title: cleanTitle,
          searchDestination: cleanSearchDest,
          color: safeColor,
          tabs: validIncTabs
        });
      }
    } else {
      allItems.push({
        key,
        kind: "new",
        selected: true,
        title: cleanTitle,
        searchDestination: cleanSearchDest,
        color: safeColor,
        tabs: validIncTabs
      });
    }
  });

  return {
    items: allItems,
    unchangedCount,
    allIncoming: sortedIncoming
  };
}

function renderSelectableDiffList() {
  if (!currentDiffPlan) return;
  const items = currentDiffPlan.items || [];
  const actionableItems = items.filter(it => it.kind === "new" || it.kind === "update");
  const restoredItems = items.filter(it => it.kind === "restored");

  diffList.replaceChildren();

  // UX 4: Control del interruptor "Ocultar ya restaurados (N)"
  if (diffHideRestoredWrap && lblHideRestoredDiff && chkHideRestoredDiff) {
    if (restoredItems.length > 0 && actionableItems.length > 0) {
      diffHideRestoredWrap.classList.remove("hidden");
      lblHideRestoredDiff.textContent = t("diffHideRestored", "", { count: restoredItems.length });
      chkHideRestoredDiff.checked = hideRestoredInDiff;
    } else {
      diffHideRestoredWrap.classList.add("hidden");
      hideRestoredInDiff = false;
      chkHideRestoredDiff.checked = false;
    }
  }

  const hasIncomingCat = Boolean(pendingIncomingCatalog && (pendingIncomingCatalog.items.length > 0 || pendingIncomingCatalog.keywords.length > 0));
  if (diffCatalogWrap && lblImportCatalogDiff && chkImportCatalogDiff) {
    if (hasIncomingCat) {
      diffCatalogWrap.classList.remove("hidden");
      lblImportCatalogDiff.textContent = t("diffIncludeCatalog", "", { props: pendingIncomingCatalog.items.length, kws: pendingIncomingCatalog.keywords.length });
    } else {
      diffCatalogWrap.classList.add("hidden");
    }
  }

  if (actionableItems.length === 0) {
    diffToolbar.classList.add("hidden");
    const catParts = [];
    if (hasIncomingCat) {
      if (pendingIncomingCatalog.items.length > 0) catParts.push(t("diffCatOwnCount", `${pendingIncomingCatalog.items.length} propio(s)`, { count: pendingIncomingCatalog.items.length }));
      if (pendingIncomingCatalog.keywords.length > 0) catParts.push(t("diffCatKwCount", `${pendingIncomingCatalog.keywords.length} palabra(s) clave`, { count: pendingIncomingCatalog.keywords.length }));
    }
    const catSummaryLabel = catParts.join(t("diffJoinAnd", " y "));

    diffSummary.textContent = hasIncomingCat
      ? t("diffAllRestoredWithCat", "", { count: restoredItems.length, summary: catSummaryLabel })
      : t("diffAllRestored", "", { count: restoredItems.length });
    btnExecuteRestore.classList.remove("hidden");
    if (hasIncomingCat && chkImportCatalogDiff && chkImportCatalogDiff.checked) {
      btnExecuteRestore.disabled = false;
      btnExecuteRestore.className = "btn primary";
      btnExecuteRestore.textContent = t("diffBtnImportCatOnly", "", { summary: catSummaryLabel });
    } else {
      btnExecuteRestore.disabled = true;
      btnExecuteRestore.className = "btn locked-ok";
      btnExecuteRestore.textContent = t("diffBtnAllRestored");
    }
    if (btnExecuteVaultOnly) btnExecuteVaultOnly.classList.add("hidden");
  } else {
    diffToolbar.classList.remove("hidden");
    if (btnExecuteVaultOnly) btnExecuteVaultOnly.classList.remove("hidden");
    const selectedItems = actionableItems.filter(it => it.selected);
    const newCount = actionableItems.filter(it => it.kind === "new").length;
    const updCount = actionableItems.filter(it => it.kind === "update").length;

    diffSummary.textContent = t("diffSummaryLine", "", { newCount, updCount, restCount: restoredItems.length });
    diffSelectedCounter.textContent = t("diffSelCounter", "", { sel: selectedItems.length, avail: actionableItems.length });

    if (selectedItems.length === 0) {
      btnExecuteRestore.disabled = true;
      btnExecuteRestore.className = "btn";
      btnExecuteRestore.textContent = t("diffSelectAtLeastOne");
      if (btnExecuteVaultOnly) {
        btnExecuteVaultOnly.disabled = true;
        btnExecuteVaultOnly.textContent = t("diffBtnVaultOnlyDefault", "📥 Guardar Seleccionados Solo en Bóveda Local");
      }
    } else {
      btnExecuteRestore.disabled = false;
      btnExecuteRestore.className = "btn primary";
      btnExecuteRestore.textContent = t("diffBtnRestoreN", "", { sel: selectedItems.length, avail: actionableItems.length });
      if (btnExecuteVaultOnly) {
        btnExecuteVaultOnly.disabled = false;
        btnExecuteVaultOnly.textContent = t("diffBtnVaultOnlyN", "", { sel: selectedItems.length });
      }
    }
  }

  // UX 4: Mostrar primero los nuevos/modificados y después los ya restaurados
  const orderedEntries = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => !(hideRestoredInDiff && item.kind === "restored"))
    .sort((a, b) => {
      const aRest = a.item.kind === "restored" ? 1 : 0;
      const bRest = b.item.kind === "restored" ? 1 : 0;
      if (aRest !== bRest) return aRest - bRest;
      return a.idx - b.idx;
    });

  orderedEntries.forEach(({ item, idx }) => {
    const li = document.createElement("li");
    const dotColor = GROUP_COLOR_MAP[item.color] || "#58a6ff";

    const labelEl = document.createElement("label");
    labelEl.className = "diff-item-label";

    const chk = document.createElement("input");
    chk.type = "checkbox";

    const dotSpan = document.createElement("span");
    dotSpan.className = "dot";
    dotSpan.style.backgroundColor = dotColor;

    const textWrap = document.createElement("span");
    const boldTitle = document.createElement("b");
    boldTitle.textContent = item.title;

    const mutedNote = document.createElement("span");
    mutedNote.style.color = "var(--text-muted)";

    if (item.kind === "restored") {
      li.className = "diff-item-row already-restored";
      labelEl.style.cursor = "default";
      chk.disabled = true;
      mutedNote.textContent = ` (${t("diffRestoredTabsCount", `${item.tabs.length} pestañas`, { count: item.tabs.length })})`;
      textWrap.append(boldTitle, mutedNote);
      labelEl.append(chk, dotSpan, textWrap);

      const restoredBadge = document.createElement("span");
      restoredBadge.className = "diff-badge-restored";
      restoredBadge.textContent = t("diffBadgeRestored", "✅ Ya restaurado");

      li.append(labelEl, restoredBadge);
    } else {
      li.className = `diff-item-row ${item.selected ? "" : "unchecked"}`;
      chk.className = "diff-check-input";
      chk.dataset.idx = String(idx);
      chk.checked = Boolean(item.selected);
      chk.addEventListener("change", (e) => {
        if (currentDiffPlan && currentDiffPlan.items[idx] && currentDiffPlan.items[idx].kind !== "restored") {
          currentDiffPlan.items[idx].selected = e.target.checked;
          renderSelectableDiffList();
        }
      });

      const prefix = item.kind === "new" ? "➕ " : "🔄 ";
      mutedNote.textContent = item.kind === "new"
        ? ` (${item.note || t("diffNewTabsNote", `${item.tabs.length} pestañas nuevas`, { count: item.tabs.length })})`
        : ` (${t("diffModTabsNote", `modificado: de ${item.prevCount} a ${item.newCount} pestañas, +${item.missingTabs.length}`, { prev: item.prevCount, next: item.newCount, missing: item.missingTabs.length })})`;

      textWrap.append(document.createTextNode(prefix), boldTitle, mutedNote);
      labelEl.append(chk, dotSpan, textWrap);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn-remove-diff-item";
      removeBtn.dataset.idx = String(idx);
      removeBtn.title = t("diffBtnRemoveTitle", "Quitar este grupo de la lista de restauración");
      removeBtn.textContent = t("diffBtnRemove", "🗑️ Quitar");
      removeBtn.addEventListener("click", () => {
        const targetItem = currentDiffPlan?.items?.[idx];
        if (!targetItem || targetItem.kind === "restored") return;

        askManagerConfirmation(
          t("mgrConfirmRemoveDiffTitle", "🗑️ Quitar grupo de la lista a restaurar"),
          t("mgrConfirmRemoveDiffDesc", `¿Desea quitar el grupo «${targetItem.title}» de la lista de restauración?`, { title: targetItem.title }),
          () => {
            currentDiffPlan.items.splice(idx, 1);
            renderSelectableDiffList();
          }
        );
      });

      li.append(labelEl, removeBtn);
    }

    diffList.appendChild(li);
  });
}

btnDiffSelectAll.addEventListener("click", () => {
  if (!currentDiffPlan) return;
  currentDiffPlan.items.forEach(it => {
    if (it.kind === "new" || it.kind === "update") it.selected = true;
  });
  renderSelectableDiffList();
});

btnDiffDeselectAll.addEventListener("click", () => {
  if (!currentDiffPlan) return;
  currentDiffPlan.items.forEach(it => {
    if (it.kind === "new" || it.kind === "update") it.selected = false;
  });
  renderSelectableDiffList();
});

document.getElementById("fileRestoreJsonInput").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  if (file.size > MAX_JSON_FILE_BYTES) {
    e.target.value = "";
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
    recordPerfLog("WARN", "JSON_IMPORT", `Archivo "${file.name}" rechazado por exceder el límite de 4 MB (${(file.size / 1048576).toFixed(2)} MB).`);
    showAlert("error", t("mgrErrJsonTooBig", "❌ El archivo .JSON supera el límite de seguridad permitido de 4 MB."));
    return;
  }

  const t0 = performance.now();
  try {
    showAlert("sync", t("mgrImportValidating", `⏳ Validando archivo e integridad SHA-256 de ${file.name}...`, { file: file.name }));
    const text = await file.text();
    let data;
    try {
      data = safeJsonParseExternal(text);
    } catch (parseErr) {
      e.target.value = "";
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      recordPerfLog("ERR", "JSON_DIFF", `Estructura JSON dañada en "${file.name}": ${parseErr.message}`);
      showAlert("error", t("shaJsonSyntaxErr", "❌ Archivo corrupto o editado manualmente (estructura JSON dañada)."));
      return;
    }

    let wasEncrypted = false;
    if (isAnyEncryptedBackupObject(data)) {
      const envCheck = await verifyEncryptedEnvelopeIntegrity(data);
      if (!envCheck.valid) {
        e.target.value = "";
        await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
        const msg = envCheck.reason === "legacy_or_invalid_envelope"
          ? t("shaLegacyOrMissingErr", "❌ Respaldo sin firma válida o de formato obsoleto. Genera un respaldo nuevo desde esta versión.")
          : t("shaEncTamperedErr", "❌ Archivo cifrado modificado o corrupto (integridad del sobre rota). Importación bloqueada.");
        recordPerfLog("ERR", "CRYPTO", `Integridad del sobre cifrado fallida en "${file.name}" (${envCheck.reason}).`);
        showAlert("error", msg);
        return;
      }

      const pass = await askBackupPassphrase("decrypt");
      if (!pass) {
        e.target.value = "";
        showAlert("info", t("mgrImportCancelled", "ℹ️ Importación de respaldo cifrado cancelada."));
        return;
      }
      try {
        showAlert("sync", t("mgrImportDecrypting", "🔓 Descifrando respaldo con AES-256-GCM (PBKDF2 600k)..."));
        data = await decryptBackupPayloadAesGcm(data, pass);
        wasEncrypted = true;
        recordPerfLog("INFO", "CRYPTO", `Respaldo cifrado "${file.name}" descifrado correctamente con AES-256-GCM.`);
      } catch {
        e.target.value = "";
        await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
        recordPerfLog("ERR", "CRYPTO", `Contraseña incorrecta al descifrar "${file.name}" (sobre íntegro ✓).`);
        showAlert("error", t("mgrPassErrWrongStrict", "❌ Contraseña incorrecta."));
        return;
      }
    }

    // Validación estricta v2 sobre el 100 % del payload (metadatos + groups + catalog)
    const sigCheck = await verifyStrictBackupPayload(data);
    if (!sigCheck.valid) {
      e.target.value = "";
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      const errMsg = sigCheck.reason === "tampered_hash"
        ? t("shaTamperedPlainErr", "❌ Archivo modificado o corrupto: la firma SHA-256 no coincide. Importación bloqueada.")
        : t("shaLegacyOrMissingErr", "❌ Respaldo sin firma válida o de formato obsoleto. Genera un respaldo nuevo desde esta versión.");
      recordPerfLog("ERR", "SHA256", `Validación estricta SHA-256 v2 rechazada en "${file.name}" (${sigCheck.reason}).`);
      showAlert("error", errMsg);
      return;
    }

    const incomingGroups = Array.isArray(data.groups) ? data.groups : [];
    const incomingCatalog = data.catalog && typeof data.catalog === "object"
      ? normalizePropertiesCatalog(data.catalog)
      : null;
    pendingIncomingCatalog = incomingCatalog && (incomingCatalog.items.length > 0 || incomingCatalog.keywords.length > 0 || (incomingCatalog.brandPatterns || []).length > 0)
      ? incomingCatalog
      : null;
    pendingIncomingIsTemplate = Boolean(data.templateMode);

    if (incomingGroups.length === 0 && !pendingIncomingCatalog) {
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      showAlert("error", t("mgrImportEmptyErr", "❌ El archivo .JSON seleccionado no contiene grupos ni catálogo propio válido."));
      return;
    }

    if (diffIntegrityNotice) {
      diffIntegrityNotice.classList.remove("hidden", "int-ok", "int-warn");
      diffIntegrityNotice.classList.add("int-ok");
      diffIntegrityNotice.textContent = wasEncrypted
        ? `🔐 AES-256-GCM + ${t("shaOkNotice")}`
        : t("shaOkNotice");
    }

    currentDiffPlan = await buildSmartDiffPlan(incomingGroups);
    renderSelectableDiffList();

    const durationMs = performance.now() - t0;
    const durLabel = formatDurationMs(durationMs);
    const actionableCount = currentDiffPlan.items.filter(it => it.kind !== "restored").length;
    const restoredCount = currentDiffPlan.items.filter(it => it.kind === "restored").length;
    const sigTag = wasEncrypted ? " | AES-256-GCM + SHA-256 v2 ✓" : " | SHA-256 v2 ✓";

    recordPerfLog("PERF", "JSON_DIFF", `Análisis Smart Diff de "${file.name}": ${actionableCount} pendientes, ${restoredCount} ya restaurados${sigTag}.`, durationMs);

    const bannerLevel = "success";
    if (actionableCount === 0) {
      showAlert(bannerLevel, t("diffValidNoPending", `ℹ️ Validación completada en ${durLabel}${sigTag}: los ${restoredCount} grupos de ${file.name} ya están restaurados sin cambios.`, { dur: durLabel, sig: sigTag, restored: restoredCount, file: file.name }));
    } else {
      showAlert(bannerLevel, t("diffValidPending", `✅ Validación completada en ${durLabel}${sigTag}: ${actionableCount} grupos nuevos/modificados listos y ${restoredCount} ya restaurados.`, { dur: durLabel, sig: sigTag, pending: actionableCount, restored: restoredCount }));
    }

    diffPanel.classList.remove("hidden");
  } catch (err) {
    const durationMs = performance.now() - t0;
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" }).catch(() => {});
    recordPerfLog("ERR", "JSON_DIFF", `Error al validar "${file.name}": ${err.message}`, durationMs);
    showAlert("error", `❌ ${formatUserFriendlyError(err, "mgrErrJsonReadFriendly", "No se pudo leer el archivo .JSON. Verifica que sea una copia válida.")}`);
  } finally {
    e.target.value = "";
  }
});

async function maybeMergePendingCatalog() {
  if (!pendingIncomingCatalog || !chkImportCatalogDiff || !chkImportCatalogDiff.checked) {
    return null;
  }
  const stored = await browser.storage.local.get("propertiesCatalog");
  const { catalog, added, updated, addedKeywords } = mergePropertiesCatalogs(stored.propertiesCatalog, pendingIncomingCatalog, pendingIncomingIsTemplate);
  suppressNextLocalCatalogEvent = true;
  const wr = await safeStorageSet({ propertiesCatalog: catalog });
  if (!wr.ok) {
    suppressNextLocalCatalogEvent = false;
    throw new Error(wr.error || "No se pudo guardar el catálogo importado.");
  }
  pendingIncomingCatalog = null;
  pendingIncomingIsTemplate = false;
  await renderCatalogSection();
  await updateStorageQuotaUI();
  const kwLog = addedKeywords > 0 ? `, +${addedKeywords} palabras clave` : "";
  recordPerfLog("PERF", "CATALOG", `Catálogo importado desde .JSON (+${added} nuevos, ${updated} actualizados${kwLog}).`);
  return { added, updated, addedKeywords };
}

function formatCatalogMergeTag(catRes) {
  if (!catRes) return "";
  const parts = [];
  if (catRes.added > 0 || catRes.updated > 0) {
    parts.push(t("diffCatMergeTagProps", `+${catRes.added} propios nuevos, ${catRes.updated} actualizados`, { added: catRes.added, updated: catRes.updated }));
  }
  if (catRes.addedKeywords > 0) {
    parts.push(t("diffCatMergeTagKw", `+${catRes.addedKeywords} palabras clave`, { count: catRes.addedKeywords }));
  }
  return parts.length > 0 ? parts.join(" · ") : t("diffCatMergeNoChanges", "sin cambios nuevos");
}

btnExecuteRestore.addEventListener("click", async () => {
  if (!currentDiffPlan) return;
  const selectedItems = (currentDiffPlan.items || []).filter(it => it.selected && it.kind !== "restored");
  const shouldImportCat = Boolean(pendingIncomingCatalog && chkImportCatalogDiff && chkImportCatalogDiff.checked);
  if (selectedItems.length === 0 && !shouldImportCat) return;

  if (selectedItems.length === 0 && shouldImportCat) {
    try {
      await pushLocalUndoSnapshot({ key: "mgrUndoCatImportReason", vars: {}, fallback: "Importar catálogo desde .JSON" });
      const catRes = await maybeMergePendingCatalog();
      renderSelectableDiffList();
      await refreshUndoButtonUI();
      showAlert("success", t("diffCatOnlySuccess", `⭐ Catálogo fusionado con éxito (${formatCatalogMergeTag(catRes)}).`, { tag: formatCatalogMergeTag(catRes) }));
    } catch (err) {
      recordPerfLog("ERR", "CATALOG", `Error al importar catálogo desde JSON: ${err.message}`);
      showAlert("error", `❌ ${formatUserFriendlyError(err, "diffCatOnlyErrFriendly", "No se pudo importar el catálogo.")}`);
    }
    return;
  }

  const newGroups = selectedItems.filter(it => it.kind === "new").map(it => ({
    title: it.title,
    searchDestination: it.searchDestination || "",
    color: it.color,
    tabs: it.tabs
  }));

  const updatedGroups = selectedItems.filter(it => it.kind === "update").map(it => ({
    title: it.title,
    searchDestination: it.searchDestination || "",
    color: it.color,
    existingGroupId: it.existingGroupId,
    prevCount: it.prevCount,
    newCount: it.newCount,
    missingTabs: it.missingTabs,
    allTabs: it.allTabs
  }));

  const selectedAllIncoming = selectedItems.map(it => ({
    title: it.title,
    searchDestination: it.searchDestination || "",
    color: it.color,
    tabs: it.kind === "new" ? it.tabs : it.allTabs
  }));

  btnExecuteRestore.disabled = true;
  btnExecuteRestore.textContent = t("mgrRestoringSelectedBtn", "⏳ Inyectando grupos seleccionados en Firefox (0 RAM)...");
  showAlert("sync", t("mgrRestoringDiff", `⏳ Restaurando ${selectedItems.length} grupos nuevos/modificados en orden A → Z (0 RAM)...`, { count: selectedItems.length }));

  try {
    const res = await safeBgSendMessage({
      action: "applyDifferentialRestore",
      plan: {
        newGroups,
        updatedGroups,
        allIncoming: selectedAllIncoming
      }
    });

    await renderVaultGrid();

    if (res && res.ok) {
      currentDiffPlan.items.forEach(it => {
        if (it.selected && it.kind !== "restored") {
          it.kind = "restored";
          it.selected = false;
        }
      });
      const catRes = await maybeMergePendingCatalog();
      renderSelectableDiffList();
      const catTag = catRes ? ` | ⭐ ${t("mgrCatalogMergeTag", `Catálogo: ${formatCatalogMergeTag(catRes)}`, { tag: formatCatalogMergeTag(catRes) })}` : "";
      showAlert("success", `${res.msg}${catTag}`);
    } else {
      renderSelectableDiffList();
      showAlert("error", t("mgrErrDuringRestore", `❌ Error durante la restauración: ${res?.error || formatUserFriendlyError(null)}`, { err: res?.error || "Error" }));
    }
  } catch (err) {
    renderSelectableDiffList();
    showAlert("error", `❌ ${formatUserFriendlyError(err, "mgrErrDuringRestoreShort", "No se pudo completar la restauración seleccionada.")}`);
  }
});

btnRestoreAllVault.addEventListener("click", async () => {
  const stored = await browser.storage.local.get("savedGroupsVault");
  const vault = Object.assign(Object.create(null), stored.savedGroupsVault || {});
  const allGroups = sortGroupsAlphabetically(
    Object.values(vault).filter(g => g && g.title && !isPhantomGroupTitle(g.title))
  );

  if (allGroups.length === 0) {
    showAlert("error", t("mgrErrVaultEmpty", "⚠️ La bóveda está vacía. Importa un archivo .JSON o extrae recovery.jsonlz4 primero."));
    return;
  }

  const [openGroups, allTabs] = await Promise.all([
    browser.tabGroups.query({}),
    browser.tabs.query({})
  ]);
  const openMap = Object.create(null);
  for (const og of openGroups) {
    if (!og.title || isPhantomGroupTitle(og.title)) continue;
    const cleanOgTitle = og.title.trim();
    const baseK = normalizeGroupKey(cleanOgTitle);
    const k = Object.hasOwn(openMap, baseK) && openMap[baseK].title !== cleanOgTitle
      ? `${baseK}::${cleanOgTitle}`
      : baseK;
    const gTabs = allTabs.filter(t => t.groupId === og.id);
    const bTabs = gTabs.filter(t => t.url && isValidBookingUrl(t.url));
    openMap[k] = {
      groupId: og.id,
      title: cleanOgTitle,
      fingerprints: new Set(bTabs.map(t => getTabFingerprint(t.url)))
    };
  }

  const newGroups = [];
  const updatedGroups = [];

  for (const grp of allGroups) {
    const liveMatch = findVaultEntryForGroupTitle(openMap, grp.title);
    const liveInfo = liveMatch ? liveMatch.group : null;
    if (!liveInfo) {
      newGroups.push({ title: grp.title, color: grp.color, tabs: grp.tabs });
    } else {
      const missing = (grp.tabs || []).filter(t => !liveInfo.fingerprints.has(t.fingerprint || getTabFingerprint(t.url)));
      if (missing.length > 0) {
        updatedGroups.push({
          title: grp.title,
          color: grp.color,
          existingGroupId: liveInfo.groupId,
          missingTabs: missing,
          allTabs: grp.tabs
        });
      }
    }
  }

  if (newGroups.length === 0 && updatedGroups.length === 0) {
    await renderVaultGrid();
    showAlert("success", t("mgrAllVaultRestored", "ℹ️ Todos los grupos de la bóveda ya están restaurados en Firefox."));
    return;
  }

  btnRestoreAllVault.disabled = true;
  btnRestoreAllVault.textContent = t("mgrRestoringPendingBtn", "⏳ Restaurando pendientes (0 RAM)...");
  showAlert("sync", t("mgrInjectingAll", "⏳ Inyectando grupos pendientes de la bóveda en orden A → Z (0 RAM)..."));
  const res = await safeBgSendMessage({
    action: "applyDifferentialRestore",
    plan: {
      newGroups,
      updatedGroups,
      allIncoming: allGroups
    }
  });

  await renderVaultGrid();

  if (res && res.ok) {
    showAlert("success", res.msg);
  } else {
    showAlert("error", t("mgrErrInjectGroups", `❌ Error al inyectar grupos: ${res?.error || formatUserFriendlyError(null)}`, { err: res?.error || "Error" }));
  }
});

// ============================================================================
// 5. CONSOLA DE AUDITORÍA DE RENDIMIENTO, FILTROS UX Y LOGS EN GESTOR
// ============================================================================
let vaultSearchDebounceTimer = null;
if (vaultSearchInput) {
  vaultSearchInput.addEventListener("input", (e) => {
    vaultSearchQuery = e.target.value || "";
    if (vaultSearchDebounceTimer) clearTimeout(vaultSearchDebounceTimer);
    vaultSearchDebounceTimer = setTimeout(() => {
      vaultSearchDebounceTimer = null;
      renderVaultGrid({ useCache: true });
    }, 150);
  });
}

vaultFilterBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    vaultActiveFilter = btn.dataset.vfilter || "all";
    vaultFilterBtns.forEach(b => b.classList.toggle("active", b === btn));
    renderVaultGrid({ useCache: true });
  });
});

if (chkHideRestoredDiff) {
  chkHideRestoredDiff.addEventListener("change", (e) => {
    hideRestoredInDiff = Boolean(e.target.checked);
    renderSelectableDiffList();
  });
}

if (btnExecuteVaultOnly) {
  btnExecuteVaultOnly.addEventListener("click", async () => {
    if (!currentDiffPlan) return;
    const selectedItems = (currentDiffPlan.items || []).filter(it => it.selected && it.kind !== "restored");
    if (selectedItems.length === 0) return;

    const selectedAllIncoming = selectedItems.map(it => ({
      title: it.title,
      searchDestination: it.searchDestination || "",
      color: it.color,
      tabs: it.kind === "new" ? it.tabs : it.allTabs
    }));

    btnExecuteVaultOnly.disabled = true;
    btnExecuteRestore.disabled = true;
    btnExecuteVaultOnly.textContent = t("diffBtnVaultOnlySaving", "⏳ Guardando en Bóveda Local...");
    showAlert("sync", t("mgrSavingVaultOnly", `⏳ Guardando ${selectedItems.length} grupos en la Bóveda Local...`, { count: selectedItems.length }));

    try {
      const res = await safeBgSendMessage({
        action: "applyDifferentialRestore",
        plan: {
          vaultOnly: true,
          newGroups: [],
          updatedGroups: [],
          allIncoming: selectedAllIncoming
        }
      });

      await renderVaultGrid();

      if (res && res.ok) {
        currentDiffPlan.items.forEach(it => {
          if (it.selected && it.kind !== "restored") {
            it.kind = "restored";
            it.selected = false;
          }
        });
        const catRes = await maybeMergePendingCatalog();
        renderSelectableDiffList();
        const catTag = catRes ? ` | ⭐ Catálogo: ${formatCatalogMergeTag(catRes)}` : "";
        showAlert("success", `${res.msg}${catTag}`);
      } else {
        renderSelectableDiffList();
        showAlert("error", t("mgrErrSaveVault", `❌ Error al guardar en bóveda: ${res?.error || formatUserFriendlyError(null)}`, { err: res?.error || formatUserFriendlyError(null) }));
      }
    } catch (err) {
      renderSelectableDiffList();
      recordPerfLog("ERR", "VAULT", `Excepción al guardar en bóveda: ${err.message}`);
      showAlert("error", `❌ ${formatUserFriendlyError(err, "mgrErrSaveVaultExcFriendly", "No se pudo guardar los grupos en tus grupos guardados.")}`);
    }
  });
}

const mgrLogsPanel = document.getElementById("mgrLogsPanel");
const mgrLogFilter = document.getElementById("mgrLogFilter");
const mgrLogsContainer = document.getElementById("mgrLogsContainer");
const btnMgrRefreshLogs = document.getElementById("btnMgrRefreshLogs");
const btnMgrCopyLogs = document.getElementById("btnMgrCopyLogs");
const btnMgrDownloadLogs = document.getElementById("btnMgrDownloadLogs");
const btnMgrClearLogs = document.getElementById("btnMgrClearLogs");

async function renderManagerDebugLogs() {
  const allLogs = await getPerfLogs();
  if (mgrTabCountLogs) mgrTabCountLogs.textContent = String(allLogs.length);
  const cat = mgrLogFilter ? mgrLogFilter.value : "ALL";
  const logs = filterPerfLogs(allLogs, cat);
  mgrLogsContainer.replaceChildren();

  if (logs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "mgr-log-line";
    empty.textContent = t("logsEmpty");
    mgrLogsContainer.appendChild(empty);
    return;
  }

  groupConsecutivePerfLogs([...logs].reverse()).forEach(({ entry, count }) => {
    const line = document.createElement("div");
    line.className = "mgr-log-line";
    if (entry.level === "ERR" || entry.level === "ERROR") line.classList.add("lvl-err");
    else if (entry.level === "WARN") line.classList.add("lvl-warn");
    else if (entry.level === "PERF") line.classList.add("lvl-perf");
    line.appendChild(document.createTextNode(formatLogLine(entry)));
    if (count > 1) {
      const pill = document.createElement("span");
      pill.className = "log-repeat-pill";
      pill.textContent = `×${count}`;
      pill.title = t("mgrLogGroupedTitle", `Repetido ${count} veces consecutivas (último: ${entry.ts})`, { count, ts: entry.ts });
      line.appendChild(pill);
    }
    mgrLogsContainer.appendChild(line);
  });
}

if (mgrLogFilter) {
  mgrLogFilter.addEventListener("change", () => renderManagerDebugLogs());
}

if (btnMgrRefreshLogs) {
  btnMgrRefreshLogs.addEventListener("click", () => renderManagerDebugLogs());
}

if (btnMgrCopyLogs) {
  btnMgrCopyLogs.addEventListener("click", async () => {
    const allLogs = await getPerfLogs();
    const cat = mgrLogFilter ? mgrLogFilter.value : "ALL";
    const text = filterPerfLogs(allLogs, cat).map(formatLogLine).join("\n");
    try {
      await navigator.clipboard.writeText(text || t("logEmptyFallback", "Sin registros."));
      btnMgrCopyLogs.textContent = t("btnLogCopied");
      setTimeout(() => { btnMgrCopyLogs.textContent = t("btnLogCopy"); }, 2000);
    } catch {}
  });
}

if (btnMgrDownloadLogs) {
  btnMgrDownloadLogs.addEventListener("click", async () => {
    const allLogs = await getPerfLogs();
    const cat = mgrLogFilter ? mgrLogFilter.value : "ALL";
    downloadPerfLogsFile(allLogs, cat);
  });
}

const btnMgrDownloadAnonLogs = document.getElementById("btnMgrDownloadAnonLogs");
if (btnMgrDownloadAnonLogs) {
  btnMgrDownloadAnonLogs.addEventListener("click", async () => {
    const allLogs = await getPerfLogs();
    const cat = mgrLogFilter ? mgrLogFilter.value : "ALL";
    downloadAnonymizedPerfLogsFile(allLogs, cat);
    showAlert("success", t("mgrAnonLogDownloaded", "🧹 Bitácora anonimizada descargada (.LOG) sin nombres de zonas ni alojamientos."));
  });
}

const mgrVerBadgeEl = document.getElementById("mgrVersionBadge");
if (mgrVerBadgeEl) mgrVerBadgeEl.textContent = APP_DISPLAY_VERSION;

if (btnMgrClearLogs) {
  btnMgrClearLogs.addEventListener("click", async () => {
    await clearPerfLogs();
    await renderManagerDebugLogs();
    await updateStorageQuotaUI();
  });
}

// ============================================================================
// 6. EDICIÓN RÁPIDA DE GRUPOS EN BÓVEDA LOCAL (NOMBRE, DESTINO OPCIONAL Y COLOR)
// ============================================================================
const mgrEditFocusTrap = createModalFocusTrap(mgrEditGroupModal);
const FIREFOX_COLOR_LIST = ["blue", "cyan", "green", "yellow", "orange", "red", "pink", "purple", "grey"];

function renderEditColorPills(selectedColor) {
  if (!editGroupColorGrid) return;
  editGroupColorGrid.replaceChildren();
  FIREFOX_COLOR_LIST.forEach(cName => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `edit-color-pill ${cName === selectedColor ? "selected" : ""}`;
    btn.style.backgroundColor = GROUP_COLOR_MAP[cName] || "#58a6ff";
    btn.title = cName;
    btn.setAttribute("aria-label", `Color ${cName}`);
    btn.setAttribute("aria-pressed", String(cName === selectedColor));
    btn.addEventListener("click", () => {
      editingGroupColor = cName;
      renderEditColorPills(cName);
    });
    editGroupColorGrid.appendChild(btn);
  });
}

function openEditGroupModal(groupKey, currentTitle, currentColor, currentSearchDest = "") {
  editingGroupKey = groupKey;
  editingGroupColor = normalizeFirefoxColor(currentColor);
  editGroupNameInput.value = currentTitle || "";
  if (editGroupDestInput) {
    editGroupDestInput.value = currentSearchDest || "";
  }
  if (editGroupErrorBox) {
    editGroupErrorBox.textContent = "";
    editGroupErrorBox.classList.add("hidden");
  }
  renderEditColorPills(editingGroupColor);
  mgrEditGroupModal.classList.remove("hidden");
  mgrEditFocusTrap.activate(editGroupNameInput);
  editGroupNameInput.select();
}

function closeEditGroupModal() {
  mgrEditGroupModal.classList.add("hidden");
  editingGroupKey = null;
  mgrEditFocusTrap.deactivate();
}

if (btnEditGroupCancel) {
  btnEditGroupCancel.addEventListener("click", closeEditGroupModal);
}

if (btnEditGroupSave) {
  btnEditGroupSave.addEventListener("click", async () => {
    if (!editingGroupKey) return;
    const newTitle = editGroupNameInput.value.trim();
    const newSearchDestination = editGroupDestInput ? editGroupDestInput.value.trim() : "";
    if (!newTitle || isPhantomGroupTitle(newTitle)) {
      editGroupErrorBox.textContent = t("mgrErrInvalidGroupName", "⚠️ Ingresa un nombre válido para el grupo.");
      editGroupErrorBox.classList.remove("hidden");
      editGroupNameInput.focus();
      return;
    }

    btnEditGroupSave.disabled = true;
    const res = await safeBgSendMessage({
      action: "editVaultGroupMeta",
      groupKey: editingGroupKey,
      newTitle,
      newColor: editingGroupColor,
      newSearchDestination
    });
    btnEditGroupSave.disabled = false;

    if (res && res.ok) {
      if (selectedVaultKeys.has(editingGroupKey)) {
        selectedVaultKeys.delete(editingGroupKey);
        if (res.newKey) selectedVaultKeys.add(res.newKey);
      }
      closeEditGroupModal();
      await renderCatalogSection();
      await renderVaultGrid();
      showAlert("success", res.msg);
    } else {
      editGroupErrorBox.textContent = `❌ ${res?.error || t("mgrErrSaveChanges", "No se pudo guardar el cambio.")}`;
      editGroupErrorBox.classList.remove("hidden");
    }
  });
}

if (editGroupNameInput) {
  editGroupNameInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (btnEditGroupSave) btnEditGroupSave.click();
    }
  });
}
if (editGroupDestInput) {
  editGroupDestInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (btnEditGroupSave) btnEditGroupSave.click();
    }
  });
}

// ============================================================================
// 7. CATÁLOGO SIMPLIFICADO (PAX 2 = 50 €, COLORES HIGHLIGHT THIS!) Y KEYWORDS GLOBALES
// ============================================================================
function updateHighlightSwatchesVisual(container, activeHex) {
  if (!container) return;
  container.querySelectorAll(".hl-swatch-btn").forEach(btn => {
    const isSel = btn.dataset.hex === activeHex;
    btn.classList.toggle("selected", isSel);
    btn.setAttribute("aria-pressed", String(isSel));
  });
}

function renderHighlightSwatches(container, activeHex, onSelect) {
  if (!container) return;
  container.replaceChildren();
  HIGHLIGHT_COLOR_PALETTE.forEach(entry => {
    const colorLbl = getHighlightColorLabel(entry);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hl-swatch-btn ${entry.hex === activeHex ? "selected" : ""}`;
    btn.dataset.hex = entry.hex;
    btn.style.backgroundColor = entry.hex;
    btn.title = `${colorLbl} (${entry.hex})`;
    btn.setAttribute("aria-label", `${t("lblColorPrefix", "Color")} ${colorLbl}`);
    btn.setAttribute("aria-pressed", String(entry.hex === activeHex));
    btn.addEventListener("click", () => {
      updateHighlightSwatchesVisual(container, entry.hex);
      onSelect(entry.hex);
    });
    container.appendChild(btn);
  });
}

function updateMgrPax2Preview() {
  if (!mgrPax2Preview || !catMinPax2Input) return;
  const curr = normalizeCurrencyCode(cachedCatalogState.currency, DEFAULT_BASE_CURRENCY);
  const r = parsePositiveRate(catMinPax2Input.value, DEFAULT_PAX2_MIN_RATE);
  if (mgrLblMinPax2El) {
    const sym = getCurrencyMeta(curr).symbol;
    mgrLblMinPax2El.textContent = t("mgrLblMinPax2Dyn", `Mín. Pax 2 (${sym}/n)`, { sym });
  }
  const mgrSec4DescEl = document.getElementById("mgrSec4CatalogDescEl");
  if (mgrSec4DescEl) {
    const def50Fmt = formatMoneyAmount(50, curr, false);
    mgrSec4DescEl.textContent = t("mgrSec4CatalogDesc", `Vincula tus alojamientos a cada grupo/zona (Pax 2: ${def50Fmt} por defecto) y añade palabras clave globales para resaltar en Booking.com.`, { rate50: def50Fmt });
  }
  const mgrCustomRatesHintEl = document.getElementById("mgrCustomRatesHintEl");
  if (mgrCustomRatesHintEl) {
    const def1Fmt = formatMoneyAmount(1, curr, false);
    mgrCustomRatesHintEl.textContent = t("mgrCustomRatesHint", `Si queda vacío, aplica +${def1Fmt}/adulto hasta Pax 6 y hereda el piso en Pax 7+. Ningún escalón puede bajar del Pax anterior.`, { step1: def1Fmt });
  }
  mgrPax2Preview.textContent = `1N: ${formatMoneyAmount(r, curr)} · 2N: ${formatMoneyAmount(r * 2, curr)}`;
  if (mgrLadderPreviewText) {
    const parsedCustom = parseCustomMinRatesInput(catCustomRatesInput ? catCustomRatesInput.value : "");
    mgrLadderPreviewText.textContent = formatEffectiveLadderPreview(r, parsedCustom, curr);
  }
  // Iteración 14: Campos siempre habilitados para escritura directa (auto-activan personalización individual al editar)
  const isCustomRuleOn = Boolean(catUseCustomCompRule && catUseCustomCompRule.checked);

  if (mgrCompRulesPreviewText) {
    if (isCustomRuleOn) {
      const rankVal = normalizeTargetRank(catTargetRankSelect ? catTargetRankSelect.value : 1);
      const defM = normalizeMarginMagnitude(catDefaultMarginInput ? catDefaultMarginInput.value : 1, DEFAULT_COMP_MARGIN);
      const parsedComp = parseCustomCompRulesInput(catCustomMarginsInput ? catCustomMarginsInput.value : "");
      const mode2NVal = normalizeMarginMode2N(catMarginMode2NSelect ? catMarginMode2NSelect.value : "per_night");
      mgrCompRulesPreviewText.textContent = `${t("mgrRuleChipCustom", "Propio:")} ${formatCompetitionRulesPreview(rankVal, defM, parsedComp.customMargins, curr, mode2NVal, parsedComp.customRanks)}`;
    } else {
      const selectedZone = catZoneSelect && catZoneSelect.value !== "__custom__"
        ? catZoneSelect.value.trim()
        : String(catZoneCustomInput?.value || "").trim();
      const zKey = normalizeZoneRuleKey(selectedZone);
      const zRule = zKey && cachedCatalogState.zoneRules && Object.hasOwn(cachedCatalogState.zoneRules, zKey)
        ? cachedCatalogState.zoneRules[zKey]
        : null;
      if (zRule) {
        mgrCompRulesPreviewText.textContent = `${t("mgrRuleChipZone", "Zona:")} ${formatCompetitionRulesPreview(zRule.targetRank, zRule.defaultMargin, zRule.customMargins, curr, zRule.marginMode2N, zRule.customRanks, zRule.ignoredPax, zRule.cascadeStep)}`;
      } else {
        mgrCompRulesPreviewText.textContent = t("mgrRuleInheritHint", "Hereda la regla general de su zona (o #1 y -1/n si la zona no tiene regla).");
      }
    }
  }
  const selZoneForCat = catZoneSelect && catZoneSelect.value !== "__custom__"
    ? catZoneSelect.value.trim()
    : String(catZoneCustomInput?.value || "").trim();
  const formMaxPax = normalizeMaxPax(catMaxPaxInput?.value);
  const catZoneMaxPax = formMaxPax || resolveEffectiveZoneMaxPax(getVaultAdultsListForZone(selZoneForCat), cachedCatalogState, selZoneForCat, 6);
  renderManagerRulePresetChips(mgrCatRulePresetsRow, catCustomMarginsInput, catZoneMaxPax, () => {
    if (catUseCustomCompRule) catUseCustomCompRule.checked = true;
    updateMgrPax2Preview();
  });
}


const mgrZoneRulePresetsRow = document.getElementById("mgrZoneRulePresetsRow");
const mgrZoneRuleStepsChips = document.getElementById("mgrZoneRuleStepsChips");
const mgrCatRulePresetsRow = document.getElementById("mgrCatRulePresetsRow");

function getVaultAdultsListForZone(zoneName) {
  const zKey = normalizeZoneRuleKey(zoneName);
  if (!zKey || zKey === "general") return [];
  const found = (cachedVaultEntries || []).find(([, grp]) => normalizeZoneRuleKey(grp?.title) === zKey);
  if (!found || !Array.isArray(found[1]?.tabs)) return [];
  const set = new Set();
  for (const tb of found[1].tabs) {
    try {
      const a = Number(new URL(tb.url).searchParams.get("group_adults"));
      if (Number.isInteger(a) && a >= 2 && a <= 30) set.add(a);
    } catch {}
  }
  return Array.from(set).sort((a, b) => b - a);
}

function renderManagerRulePresetChips(containerEl, inputEl, maxPax, onApplied) {
  if (!containerEl || !inputEl) return;
  const presets = buildDynamicRulePresets(maxPax);
  if (presets[0]) {
    inputEl.placeholder = `${t("ruleExamplePrefix", "Ej.")} ${presets[0].rule}`;
  }
  containerEl.replaceChildren();
  const lbl = document.createElement("span");
  lbl.className = "rule-presets-lbl";
  lbl.textContent = t("rulePresetsLabel", `Ejemplos (≤${maxPax}p):`, { max: maxPax });
  containerEl.appendChild(lbl);
  presets.forEach(pr => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "rule-preset-chip";
    chip.textContent = pr.rule;
    chip.title = t("rulePresetClickHint", "Clic para cargar esta regla en el campo y poder editarla");
    chip.addEventListener("click", () => {
      pushMgrInputUndo(inputEl);
      inputEl.value = pr.rule;
      pushMgrInputUndo(inputEl);
      inputEl.focus();
      if (typeof onApplied === "function") onApplied();
    });
    containerEl.appendChild(chip);
  });
}

function renderManagerZoneRuleStepChips(zoneName, rankVal, defM, parsedComp, curr, cascadeStepVal = DEFAULT_CASCADE_STEP) {
  if (!mgrZoneRuleStepsChips || !zoneRuleCustomMarginsInput) return;
  const adultsList = getVaultAdultsListForZone(zoneName);
  const maxPax = resolveEffectiveZoneMaxPax(adultsList, cachedCatalogState, zoneName, 6);
  const steps = adultsList.length > 0
    ? adultsList
    : Array.from({ length: Math.max(1, maxPax - 1) }, (_, idx) => maxPax - idx);
  const minComp = getMinCompetitivePax({ customMargins: parsedComp.customMargins, customRanks: parsedComp.customRanks });
  const hasAnyCustomRank = Object.keys(parsedComp.customRanks).length > 0;
  const ignoredSet = new Set(normalizeIgnoredPax(mgrDraftZoneIgnoredPax));
  const hasActiveAtOrAboveMin = steps.some(s => !ignoredSet.has(s) && s >= minComp);
  const activeStepsDesc = steps.filter(s => !ignoredSet.has(s));
  const stepNum = normalizeCascadeStep(cascadeStepVal, DEFAULT_CASCADE_STEP);

  mgrZoneRuleStepsChips.replaceChildren();
  steps.forEach(a => {
    const k = String(a);
    const isIgnored = ignoredSet.has(a);
    const isDerived = !isIgnored && hasActiveAtOrAboveMin && a < minComp;
    const m = Object.hasOwn(parsedComp.customMargins, k) ? parsedComp.customMargins[k] : defM;
    const r = Object.hasOwn(parsedComp.customRanks, k) ? parsedComp.customRanks[k] : rankVal;
    const isExplicit = !isIgnored && (Object.hasOwn(parsedComp.customMargins, k) || Object.hasOwn(parsedComp.customRanks, k));
    const prevActivePax = activeStepsDesc.filter(s => s > a).slice(-1)[0] || (a + 1);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `rule-step-btn${isIgnored ? " is-ignored" : (isExplicit ? " is-active" : (isDerived ? " is-derived" : ""))}`;
    btn.setAttribute("aria-pressed", String(isExplicit));
    btn.textContent = isIgnored
      ? `${a}p: 🚫`
      : (isDerived
          ? `${a}p: ${prevActivePax}p-${stepNum}`
          : `${a}p: -${formatMoneyAmount(m, curr)}${hasAnyCustomRank ? ` #${r}` : ""}`);
    btn.title = isIgnored
      ? t("popupRuleChipIgnoredHint", `Ignorado al buscar y copiar — clic para reactivar ${a}p`, { pax: a })
      : (isExplicit
          ? t("ruleStepRemoveHint", `Activo en regla — clic para quitar ${a}p y pasarlo a inactivo`, { pax: a })
          : t("ruleStepClickHint", `Clic para añadir o editar ${a}p en el campo de reglas`, { pax: a }));
    btn.addEventListener("click", () => {
      if (isIgnored) {
        mgrDraftZoneIgnoredPax = normalizeIgnoredPax(mgrDraftZoneIgnoredPax.filter(n => n !== a));
        updateZoneRuleBarPreview();
        return;
      }
      pushMgrInputUndo(zoneRuleCustomMarginsInput);
      zoneRuleCustomMarginsInput.value = isExplicit
        ? removePaxStepFromCompRulesInput(zoneRuleCustomMarginsInput.value, a)
        : upsertPaxStepInCompRulesInput(zoneRuleCustomMarginsInput.value, a, m, r);
      pushMgrInputUndo(zoneRuleCustomMarginsInput);
      zoneRuleCustomMarginsInput.focus();
      updateZoneRuleBarPreview();
    });
    mgrZoneRuleStepsChips.appendChild(btn);
  });

  // H11: Fila de gestión de Ignorar Pax en el Gestor (paridad 1:1 con Popup)
  if (mgrZoneRuleIgnoredRow) {
    mgrZoneRuleIgnoredRow.replaceChildren();
    const lblIgn = document.createElement("span");
    lblIgn.className = "rule-presets-lbl";
    lblIgn.textContent = t("mgrZoneRuleIgnorePaxLbl", "Ignorar Pax:");
    mgrZoneRuleIgnoredRow.appendChild(lblIgn);
    const activeRemaining = steps.filter(s => !ignoredSet.has(s)).length;
    steps.forEach(a => {
      const isIgn = ignoredSet.has(a);
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `rule-preset-chip${isIgn ? " is-ignored" : ""}`;
      chip.setAttribute("aria-pressed", String(isIgn));
      chip.textContent = isIgn ? `🚫 ${a}p` : `${a}p`;
      const isLastActiveGuard = !isIgn && activeRemaining <= 1;
      if (isLastActiveGuard) chip.dataset.lastActivePax = "1";
      chip.disabled = isMgrSyncActive || isLastActiveGuard;
      chip.title = isIgn
        ? t("popupRuleChipRestorePax", `✅ Activar ${a}p`, { pax: a })
        : t("popupRuleChipIgnorePax", `🚫 Ignorar ${a}p`, { pax: a });
      chip.addEventListener("click", () => {
        if (isIgn) {
          mgrDraftZoneIgnoredPax = normalizeIgnoredPax(mgrDraftZoneIgnoredPax.filter(n => n !== a));
        } else {
          const nextIgn = normalizeIgnoredPax([...mgrDraftZoneIgnoredPax, a]);
          if (steps.some(s => !nextIgn.includes(s))) {
            mgrDraftZoneIgnoredPax = nextIgn;
          }
        }
        updateZoneRuleBarPreview();
      });
      mgrZoneRuleIgnoredRow.appendChild(chip);
    });
    if (ignoredSet.size > 0) {
      const btnAll = document.createElement("button");
      btnAll.type = "button";
      btnAll.className = "rule-preset-chip";
      btnAll.textContent = t("popupRuleChipRestoreAll", "↺ Todos");
      btnAll.disabled = isMgrSyncActive;
      btnAll.addEventListener("click", () => {
        mgrDraftZoneIgnoredPax = [];
        updateZoneRuleBarPreview();
      });
      mgrZoneRuleIgnoredRow.appendChild(btnAll);
    }
  }
}

function updateZoneRuleBarPreview() {
  if (!mgrZoneRulePreviewText) return;
  const curr = normalizeCurrencyCode(cachedCatalogState.currency, DEFAULT_BASE_CURRENCY);
  const rankVal = normalizeTargetRank(zoneRuleRankSelect ? zoneRuleRankSelect.value : 1);
  const defM = normalizeMarginMagnitude(zoneRuleDefaultMarginInput ? zoneRuleDefaultMarginInput.value : 1, DEFAULT_COMP_MARGIN);
  const parsedComp = parseCustomCompRulesInput(zoneRuleCustomMarginsInput ? zoneRuleCustomMarginsInput.value : "");
  const mode2NVal = normalizeMarginMode2N(zoneRuleMarginMode2NSelect ? zoneRuleMarginMode2NSelect.value : "per_night");
  const cascadeStepVal = normalizeCascadeStep(zoneRuleCascadeStepInput ? zoneRuleCascadeStepInput.value : DEFAULT_CASCADE_STEP, DEFAULT_CASCADE_STEP);
  mgrZoneRulePreviewText.textContent = formatCompetitionRulesPreview(
    rankVal,
    defM,
    parsedComp.customMargins,
    curr,
    mode2NVal,
    parsedComp.customRanks,
    mgrDraftZoneIgnoredPax,
    cascadeStepVal
  );
  const zName = String(catalogZoneFilter || "").trim();
  const zMaxPax = resolveEffectiveZoneMaxPax(getVaultAdultsListForZone(zName), cachedCatalogState, zName, 6);
  renderManagerRulePresetChips(mgrZoneRulePresetsRow, zoneRuleCustomMarginsInput, zMaxPax, updateZoneRuleBarPreview);
  renderManagerZoneRuleStepChips(zName, rankVal, defM, parsedComp, curr, cascadeStepVal);
}

function renderZoneRuleBannerForFilter() {
  if (!mgrZoneRuleBar) return;
  if (!catalogZoneFilter || catalogZoneFilter === "ALL" || normalizeZoneRuleKey(catalogZoneFilter) === "general") {
    mgrZoneRuleBar.classList.add("hidden");
    return;
  }
  mgrZoneRuleBar.classList.remove("hidden");
  if (mgrZoneRuleActiveName) mgrZoneRuleActiveName.textContent = catalogZoneFilter;
  const zKey = normalizeZoneRuleKey(catalogZoneFilter);
  const existingRule = zKey && cachedCatalogState.zoneRules && Object.hasOwn(cachedCatalogState.zoneRules, zKey)
    ? cachedCatalogState.zoneRules[zKey]
    : null;

  if (zoneRuleRankSelect) zoneRuleRankSelect.value = String(existingRule ? existingRule.targetRank : 1);
  if (zoneRuleDefaultMarginInput) zoneRuleDefaultMarginInput.value = String(existingRule ? existingRule.defaultMargin : DEFAULT_COMP_MARGIN);
  if (zoneRuleMarginMode2NSelect) zoneRuleMarginMode2NSelect.value = normalizeMarginMode2N(existingRule?.marginMode2N);
  if (zoneRuleOrigPriceSelect) {
    zoneRuleOrigPriceSelect.value = existingRule?.useOriginalUndiscountedPrice === true
      ? "true"
      : (existingRule?.useOriginalUndiscountedPrice === false ? "false" : "inherit");
  }
  if (zoneRuleNearbyRadiusSelect) {
    zoneRuleNearbyRadiusSelect.value = (existingRule?.nearbyFallbackRadiusKm !== null && existingRule?.nearbyFallbackRadiusKm !== undefined)
      ? String(existingRule.nearbyFallbackRadiusKm)
      : "inherit";
  }
  if (zoneRuleCustomMarginsInput) zoneRuleCustomMarginsInput.value = existingRule ? formatCustomCompRulesText(existingRule.customMargins, existingRule.customRanks) : "";
  if (zoneRuleCascadeStepInput) zoneRuleCascadeStepInput.value = String(normalizeCascadeStep(existingRule?.cascadeStep, DEFAULT_CASCADE_STEP));
  mgrDraftZoneIgnoredPax = normalizeIgnoredPax(existingRule?.ignoredPax);
  if (btnClearZoneRule) btnClearZoneRule.classList.toggle("hidden", !existingRule);
  if (mgrZoneRuleExcBox) {
    const customExcCount = zKey
      ? (cachedCatalogState.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length
      : 0;
    mgrZoneRuleExcBox.classList.toggle("hidden", customExcCount <= 0);
    if (mgrZoneRuleClearExcChk) mgrZoneRuleClearExcChk.checked = false;
    if (customExcCount > 0) {
      if (mgrZoneRuleExcWarnText) {
        mgrZoneRuleExcWarnText.textContent = t(
          "zoneRuleExcWarn",
          `⚠️ ${customExcCount} alojamiento(s) tienen regla propia e ignoran esta regla de zona.`,
          { count: customExcCount }
        );
      }
      if (mgrZoneRuleClearExcLabel) {
        mgrZoneRuleClearExcLabel.textContent = t(
          "zoneRuleClearExcLbl",
          `Aplicar también a esos ${customExcCount} alojamientos (quitar excepciones)`,
          { count: customExcCount }
        );
      }
    }
  }
  updateZoneRuleBarPreview();
}

function refreshCatalogZonesDatalist() {
  const zonesSet = new Set();
  cachedVaultEntries.forEach(([, grp]) => {
    if (grp && grp.title) zonesSet.add(grp.title.trim());
  });
  (cachedCatalogState.items || []).forEach(it => {
    if (it && it.zone) zonesSet.add(it.zone.trim());
  });

  const sortedZones = Array.from(zonesSet).sort((a, b) => a.localeCompare(b, "es", { sensitivity: "base" }));

  // Actualizar selector <select id="catZoneSelect"> del formulario de alta
  if (catZoneSelect) {
    const prevVal = catZoneSelect.value;
    catZoneSelect.replaceChildren();

    if (sortedZones.length === 0) {
      const optCustomOnly = document.createElement("option");
      optCustomOnly.value = "__custom__";
      optCustomOnly.textContent = t("mgrWriteNewZoneOpt");
      catZoneSelect.appendChild(optCustomOnly);
      if (catZoneCustomInput) catZoneCustomInput.classList.remove("hidden");
    } else {
      sortedZones.forEach(z => {
        const opt = document.createElement("option");
        opt.value = z;
        opt.textContent = z;
        catZoneSelect.appendChild(opt);
      });
      const optCustom = document.createElement("option");
      optCustom.value = "__custom__";
      optCustom.textContent = t("mgrCustomZoneOpt");
      catZoneSelect.appendChild(optCustom);

      if (prevVal && (sortedZones.includes(prevVal) || prevVal === "__custom__")) {
        catZoneSelect.value = prevVal;
      } else {
        catZoneSelect.value = sortedZones[0];
      }
      if (catZoneCustomInput) {
        catZoneCustomInput.classList.toggle("hidden", catZoneSelect.value !== "__custom__");
      }
    }
  }

  // Actualizar filtro por zona del catálogo (#catalogZoneFilterSelect)
  if (catalogZoneFilterSelect) {
    const prevFilter = catalogZoneFilter;
    catalogZoneFilterSelect.replaceChildren();
    const optAll = document.createElement("option");
    optAll.value = "ALL";
    optAll.textContent = t("mgrAllZonesCount", "", { count: sortedZones.length });
    catalogZoneFilterSelect.appendChild(optAll);

    sortedZones.forEach(z => {
      const opt = document.createElement("option");
      opt.value = z;
      opt.textContent = `📍 ${z}`;
      catalogZoneFilterSelect.appendChild(opt);
    });

    if (prevFilter === "ALL" || sortedZones.includes(prevFilter)) {
      catalogZoneFilterSelect.value = prevFilter;
    } else {
      catalogZoneFilter = "ALL";
      catalogZoneFilterSelect.value = "ALL";
    }
  }
}

if (catZoneSelect) {
  catZoneSelect.addEventListener("change", () => {
    if (!catZoneCustomInput) return;
    const isCustom = catZoneSelect.value === "__custom__";
    catZoneCustomInput.classList.toggle("hidden", !isCustom);
    if (isCustom) catZoneCustomInput.focus();
  });
}

if (catMinPax2Input) {
  catMinPax2Input.addEventListener("input", updateMgrPax2Preview);
}
if (catCustomRatesInput) {
  catCustomRatesInput.addEventListener("input", updateMgrPax2Preview);
}
function autoEnableCustomCompRuleOnEdit() {
  if (catUseCustomCompRule && !catUseCustomCompRule.checked) {
    catUseCustomCompRule.checked = true;
  }
  updateMgrPax2Preview();
}
if (catTargetRankSelect) {
  catTargetRankSelect.addEventListener("change", autoEnableCustomCompRuleOnEdit);
}
if (catDefaultMarginInput) {
  catDefaultMarginInput.addEventListener("input", autoEnableCustomCompRuleOnEdit);
}
if (catMarginMode2NSelect) {
  catMarginMode2NSelect.addEventListener("change", autoEnableCustomCompRuleOnEdit);
}
if (catCustomMarginsInput) {
  catCustomMarginsInput.addEventListener("input", autoEnableCustomCompRuleOnEdit);
}
if (catUseCustomCompRule) {
  catUseCustomCompRule.addEventListener("change", updateMgrPax2Preview);
}
if (catZoneSelect) {
  catZoneSelect.addEventListener("change", updateMgrPax2Preview);
}
if (catZoneCustomInput) {
  catZoneCustomInput.addEventListener("input", updateMgrPax2Preview);
}
if (zoneRuleRankSelect) {
  zoneRuleRankSelect.addEventListener("change", updateZoneRuleBarPreview);
}
if (zoneRuleDefaultMarginInput) {
  zoneRuleDefaultMarginInput.addEventListener("input", updateZoneRuleBarPreview);
}
if (zoneRuleMarginMode2NSelect) {
  zoneRuleMarginMode2NSelect.addEventListener("change", updateZoneRuleBarPreview);
}
if (zoneRuleCustomMarginsInput) {
  zoneRuleCustomMarginsInput.addEventListener("input", updateZoneRuleBarPreview);
}
if (zoneRuleCascadeStepInput) {
  zoneRuleCascadeStepInput.addEventListener("input", updateZoneRuleBarPreview);
  zoneRuleCascadeStepInput.addEventListener("change", updateZoneRuleBarPreview);
}

function applyManagerSyncRuleLock(active) {
  isMgrSyncActive = Boolean(active);
  if (mgrZoneRuleSyncLockNotice) {
    mgrZoneRuleSyncLockNotice.classList.toggle("hidden", !isMgrSyncActive);
  }
  [
    btnSaveZoneRule,
    btnClearZoneRule,
    btnApplyRuleToZone,
    zoneRuleRankSelect,
    zoneRuleDefaultMarginInput,
    zoneRuleMarginMode2NSelect,
    zoneRuleOrigPriceSelect,
    zoneRuleNearbyRadiusSelect,
    zoneRuleCustomMarginsInput,
    zoneRuleCascadeStepInput,
    mgrZoneRuleClearExcChk
  ].forEach(el => {
    if (el) el.disabled = isMgrSyncActive;
  });
  if (mgrZoneRuleBar) {
    mgrZoneRuleBar.querySelectorAll("button").forEach(btn => {
      btn.disabled = isMgrSyncActive || (!isMgrSyncActive && btn.dataset.lastActivePax === "1");
    });
  }
}

browser.storage.local.get("syncState").then(st => {
  applyManagerSyncRuleLock(Boolean(st.syncState?.active));
}).catch(() => {});

if (btnSaveZoneRule) {
  btnSaveZoneRule.addEventListener("click", async () => {
    if (isMgrSyncActive) return;
    const zoneName = String(catalogZoneFilter || "").trim();
    const zKey = normalizeZoneRuleKey(zoneName);
    if (!zKey || zoneName === "ALL" || zKey === "general") return;

    const targetRank = normalizeTargetRank(zoneRuleRankSelect ? zoneRuleRankSelect.value : 1);
    const defaultMargin = normalizeMarginMagnitude(zoneRuleDefaultMarginInput ? zoneRuleDefaultMarginInput.value : 1, DEFAULT_COMP_MARGIN);
    const parsedComp = parseCustomCompRulesInput(zoneRuleCustomMarginsInput ? zoneRuleCustomMarginsInput.value : "");
    const customMargins = normalizeCustomMargins(parsedComp.customMargins);
    const customRanks = normalizeCustomRanks(parsedComp.customRanks);

    const nextZoneRules = Object.assign(Object.create(null), cachedCatalogState.zoneRules || {});
    const marginMode2N = normalizeMarginMode2N(zoneRuleMarginMode2NSelect ? zoneRuleMarginMode2NSelect.value : "per_night");
    const useOriginalUndiscountedPrice = normalizeOptionalBoolOverride(zoneRuleOrigPriceSelect ? zoneRuleOrigPriceSelect.value : "inherit");
    const nearbyFallbackRadiusKm = normalizeOptionalNearbyRadiusOverride(zoneRuleNearbyRadiusSelect ? zoneRuleNearbyRadiusSelect.value : "inherit");
    const cascadeStep = normalizeCascadeStep(zoneRuleCascadeStepInput ? zoneRuleCascadeStepInput.value : DEFAULT_CASCADE_STEP, DEFAULT_CASCADE_STEP);
    const cleanRule = normalizeZoneCompetitionRule({
      zone: zoneName,
      targetRank,
      defaultMargin,
      customMargins,
      customRanks,
      marginMode2N,
      useOriginalUndiscountedPrice,
      nearbyFallbackRadiusKm,
      ignoredPax: normalizeIgnoredPax(mgrDraftZoneIgnoredPax),
      cascadeStep,
      updatedAt: new Date().toISOString()
    }, zoneName);

    if (cleanRule) {
      nextZoneRules[zKey] = cleanRule;
    } else {
      delete nextZoneRules[zKey];
    }

    const zoneCustomCount = (cachedCatalogState.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length;
    const clearExceptions = Boolean(mgrZoneRuleClearExcChk && mgrZoneRuleClearExcChk.checked && zoneCustomCount > 0);
    const nextItems = clearExceptions
      ? (cachedCatalogState.items || []).map(it => (normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule
          ? { ...it, useCustomCompRule: false, targetRank: 1, defaultMargin: DEFAULT_COMP_MARGIN, marginMode2N: "per_night", customMargins: {}, customRanks: {} }
          : it))
      : cachedCatalogState.items;
    if (mgrZoneRuleClearExcChk) mgrZoneRuleClearExcChk.checked = false;

    await pushLocalUndoSnapshot({ key: "undoReasonEditZoneRule", vars: { zone: zoneName }, fallback: `Editar regla de zona "${zoneName}"` });
    const ok = await saveCatalogState(
      { ...cachedCatalogState, zoneRules: nextZoneRules, items: nextItems },
      clearExceptions
        ? `Regla general de competencia actualizada para toda la zona "${zoneName}" (${zoneCustomCount} excepciones unificadas).`
        : `Regla general de competencia actualizada para la zona "${zoneName}".`
    );
    if (ok) {
      if (clearExceptions) {
        showAlert("success", t("mgrZoneRuleSavedClearedExcOk", `🎯 Regla general de "${zoneName}" guardada y aplicada a toda la zona (${zoneCustomCount} excepciones unificadas).`, { zone: zoneName, count: zoneCustomCount }));
      } else if (zoneCustomCount > 0) {
        showAlert("success", t("mgrZoneRuleSavedWithExcWarnOk", `🎯 Regla general de "${zoneName}" guardada · ⚠️ ${zoneCustomCount} alojamiento(s) mantienen su regla propia.`, { zone: zoneName, count: zoneCustomCount }));
      } else {
        showAlert("success", cleanRule
          ? t("mgrZoneRuleSavedOk", `🎯 Regla general guardada para toda la zona "${zoneName}".`, { zone: zoneName })
          : t("mgrZoneRuleResetOk", `ℹ️ Regla de "${zoneName}" restablecida al valor estándar (#1 · -1/n).`, { zone: zoneName }));
      }
    }
  });
}

if (btnClearZoneRule) {
  btnClearZoneRule.addEventListener("click", async () => {
    if (isMgrSyncActive) return;
    const zoneName = String(catalogZoneFilter || "").trim();
    const zKey = normalizeZoneRuleKey(zoneName);
    if (!zKey || zoneName === "ALL") return;

    const nextZoneRules = Object.assign(Object.create(null), cachedCatalogState.zoneRules || {});
    delete nextZoneRules[zKey];
    mgrDraftZoneIgnoredPax = [];
    if (zoneRuleCascadeStepInput) zoneRuleCascadeStepInput.value = String(DEFAULT_CASCADE_STEP);

    const zoneCustomCount = (cachedCatalogState.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length;
    const clearExceptions = Boolean(mgrZoneRuleClearExcChk && mgrZoneRuleClearExcChk.checked && zoneCustomCount > 0);
    const nextItems = clearExceptions
      ? (cachedCatalogState.items || []).map(it => (normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule
          ? { ...it, useCustomCompRule: false, targetRank: 1, defaultMargin: DEFAULT_COMP_MARGIN, marginMode2N: "per_night", customMargins: {}, customRanks: {} }
          : it))
      : cachedCatalogState.items;
    if (mgrZoneRuleClearExcChk) mgrZoneRuleClearExcChk.checked = false;

    await pushLocalUndoSnapshot({ key: "undoReasonDeleteZoneRule", vars: { zone: zoneName }, fallback: `Eliminar regla de zona "${zoneName}"` });
    const ok = await saveCatalogState(
      { ...cachedCatalogState, zoneRules: nextZoneRules, items: nextItems },
      clearExceptions
        ? `Regla general de competencia eliminada en toda la zona "${zoneName}" (${zoneCustomCount} excepciones unificadas).`
        : `Regla general de competencia eliminada para la zona "${zoneName}".`
    );
    if (ok) {
      if (clearExceptions) {
        showAlert("success", t("mgrZoneRuleDeletedClearedExcOk", `🗑️ Regla general de "${zoneName}" eliminada y excepciones unificadas (${zoneCustomCount} alojamientos).`, { zone: zoneName, count: zoneCustomCount }));
      } else if (zoneCustomCount > 0) {
        showAlert("success", t("mgrZoneRuleDeletedWithExcWarnOk", `🗑️ Regla general de "${zoneName}" eliminada · ⚠️ ${zoneCustomCount} alojamiento(s) mantienen su regla propia.`, { zone: zoneName, count: zoneCustomCount }));
      } else {
        showAlert("success", t("mgrZoneRuleDeletedOk", `🗑️ Regla general de "${zoneName}" eliminada.`, { zone: zoneName }));
      }
    }
  });
}

if (btnApplyRuleToZone) {
  btnApplyRuleToZone.addEventListener("click", async () => {
    if (isMgrSyncActive) return;
    const zoneName = catZoneSelect && catZoneSelect.value !== "__custom__"
      ? catZoneSelect.value.trim()
      : String(catZoneCustomInput?.value || "").trim();
    const zKey = normalizeZoneRuleKey(zoneName);
    if (!zKey || zKey === "general") {
      showAlert("error", t("mgrErrPickZoneRule", "⚠️ Selecciona primero una Zona/Grupo válida para aplicar la regla a toda la zona."));
      return;
    }

    const targetRank = normalizeTargetRank(catTargetRankSelect ? catTargetRankSelect.value : 1);
    const defaultMargin = normalizeMarginMagnitude(catDefaultMarginInput ? catDefaultMarginInput.value : 1, DEFAULT_COMP_MARGIN);
    const parsedComp = parseCustomCompRulesInput(catCustomMarginsInput ? catCustomMarginsInput.value : "");
    const customMargins = normalizeCustomMargins(parsedComp.customMargins);
    const customRanks = normalizeCustomRanks(parsedComp.customRanks);

    const marginMode2N = normalizeMarginMode2N(catMarginMode2NSelect ? catMarginMode2NSelect.value : "per_night");
    // H11: Preservar ignoredPax, cascadeStep y overrides existentes de la zona al aplicar una regla desde alojamiento
    const prevZoneRule = cachedCatalogState.zoneRules && Object.hasOwn(cachedCatalogState.zoneRules, zKey)
      ? cachedCatalogState.zoneRules[zKey]
      : null;
    const cleanRule = normalizeZoneCompetitionRule({
      zone: zoneName,
      targetRank,
      defaultMargin,
      customMargins,
      customRanks,
      marginMode2N,
      useOriginalUndiscountedPrice: prevZoneRule?.useOriginalUndiscountedPrice ?? null,
      nearbyFallbackRadiusKm: prevZoneRule?.nearbyFallbackRadiusKm ?? null,
      ignoredPax: normalizeIgnoredPax(prevZoneRule?.ignoredPax),
      cascadeStep: normalizeCascadeStep(prevZoneRule?.cascadeStep, DEFAULT_CASCADE_STEP),
      updatedAt: new Date().toISOString()
    }, zoneName);

    const nextZoneRules = Object.assign(Object.create(null), cachedCatalogState.zoneRules || {});
    if (cleanRule) {
      nextZoneRules[zKey] = cleanRule;
    } else {
      delete nextZoneRules[zKey];
    }

    const editId = catEditIdInput ? catEditIdInput.value.trim() : "";
    const nextItems = editId
      ? cachedCatalogState.items.map(it => (it.id === editId
          ? { ...it, useCustomCompRule: false, targetRank: 1, defaultMargin: DEFAULT_COMP_MARGIN, marginMode2N: "per_night", customMargins: {}, customRanks: {} }
          : it))
      : cachedCatalogState.items;
    if (catUseCustomCompRule) catUseCustomCompRule.checked = false;

    await pushLocalUndoSnapshot({ key: "undoReasonApplyZoneRule", vars: { zone: zoneName }, fallback: `Aplicar regla a zona "${zoneName}"` });
    const ok = await saveCatalogState(
      { ...cachedCatalogState, zoneRules: nextZoneRules, items: nextItems },
      `Regla aplicada a toda la zona "${zoneName}".`
    );
    if (ok) {
      showAlert("success", t("mgrRuleAppliedZoneOk", `📋 Regla aplicada a toda la zona "${zoneName}".`, { zone: zoneName }));
    }
  });
}

function findDestIdForZoneTitle(zoneName) {
  const norm = normalizeTextAscii(zoneName);
  if (!norm) return "";
  for (const [, grp] of cachedVaultEntries) {
    if (normalizeTextAscii(grp?.title) === norm && Array.isArray(grp.tabs) && grp.tabs.length > 0) {
      const check = analyzeDestinationConsistency(grp.tabs, getEffectiveGroupDestination(grp));
      if (check.majority && check.majority.destId) {
        return check.majority.destId;
      }
    }
  }
  return "";
}

let suppressNextLocalCatalogEvent = false;

function resetCatalogForm() {
  if (!catalogForm) return;
  catalogForm.reset();
  catEditIdInput.value = "";
  catDestIdInput.value = "";
  if (catSlugInput) catSlugInput.value = "";
  if (catMinPax2Input) catMinPax2Input.value = String(DEFAULT_PAX2_MIN_RATE);
  if (catMaxPaxInput) catMaxPaxInput.value = "";
  if (catCustomRatesInput) catCustomRatesInput.value = "";
  if (mgrCustomRatesDetails) mgrCustomRatesDetails.open = false;
  if (catUseCustomCompRule) catUseCustomCompRule.checked = false;
  if (catTargetRankSelect) catTargetRankSelect.value = "1";
  if (catDefaultMarginInput) catDefaultMarginInput.value = String(DEFAULT_COMP_MARGIN);
  if (catMarginMode2NSelect) catMarginMode2NSelect.value = "per_night";
  if (catCustomMarginsInput) catCustomMarginsInput.value = "";
  if (mgrCompRulesDetails) mgrCompRulesDetails.open = false;
  selectedPropHighlightColor = cachedCatalogState.defaultColor || DEFAULT_HIGHLIGHT_HEX;
  renderHighlightSwatches(mgrPropColorRow, selectedPropHighlightColor, (hex) => {
    selectedPropHighlightColor = hex;
    renderCatalogSection();
  });
  updateMgrPax2Preview();
  if (btnCancelCatalogEdit) btnCancelCatalogEdit.classList.add("hidden");
  if (btnSaveCatalogItem) btnSaveCatalogItem.textContent = t("mgrCatalogBtnSave", "💾 Guardar");
  refreshCatalogZonesDatalist();
  setCatalogFormOpen(false, false);
}

async function saveCatalogState(nextCatalog, logMessage = "") {
  const normalized = normalizePropertiesCatalog(nextCatalog);
  suppressNextLocalCatalogEvent = true;
  const res = await safeBgSendMessage({
    action: "catalogSaveState",
    catalog: normalized,
    logMsg: logMessage
  });
  if (!res || !res.ok) {
    suppressNextLocalCatalogEvent = false;
    showAlert("error", `❌ ${res?.error || formatUserFriendlyError(null, "mgrErrSaveCatalog", "No se pudo guardar el catálogo.")}`);
    return false;
  }
  cachedCatalogState = res.catalog ? normalizePropertiesCatalog(res.catalog) : normalized;
  await renderCatalogSection();
  await updateStorageQuotaUI();
  return true;
}


function renderMgrRefCompetitorColorControls() {
  const curRefHex = sanitizeHighlightHex(cachedCatalogState.refCompetitorColor, DEFAULT_REF_COMP_HEX);
  if (mgrRefHexPreview) mgrRefHexPreview.style.backgroundColor = curRefHex;
  if (mgrRefHexInput) mgrRefHexInput.value = curRefHex;
  if (!mgrRefColorRow) return;

  const refPalette = [DEFAULT_REF_COMP_HEX, "#fde047", "#f472b6", "#a78bfa", "#34d399", "#60a5fa", "#f87171", "#00d4ff"];
  mgrRefColorRow.replaceChildren();
  refPalette.forEach(hex => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hl-swatch-btn ${hex.toLowerCase() === curRefHex.toLowerCase() ? "selected" : ""}`;
    btn.style.backgroundColor = hex;
    btn.title = hex;
    btn.setAttribute("aria-label", `Color ${hex}`);
    btn.addEventListener("click", async () => {
      await saveCatalogState(
        { ...cachedCatalogState, refCompetitorColor: hex },
        `Color de competidor de referencia cambiado a ${hex}.`
      );
    });
    mgrRefColorRow.appendChild(btn);
  });
}

function renderMgrKeywordsSection() {
  if (!mgrKeywordsList) return;
  const keywords = cachedCatalogState.keywords || [];
  if (mgrKeywordsCount) mgrKeywordsCount.textContent = String(keywords.length);

  renderHighlightSwatches(mgrKwColorRow, selectedKwHighlightColor, (hex) => {
    selectedKwHighlightColor = hex;
    renderMgrKeywordsSection();
  });

  mgrKeywordsList.replaceChildren();
  if (keywords.length === 0) {
    const empty = document.createElement("span");
    empty.style.fontSize = "12px";
    empty.style.color = "var(--text-muted)";
    empty.textContent = t("mgrKwEmpty");
    mgrKeywordsList.appendChild(empty);
    return;
  }

  keywords.forEach(kw => {
    const pill = document.createElement("span");
    pill.className = "mgr-kw-pill";
    pill.style.backgroundColor = kw.color;
    pill.style.color = getContrastTextHex(kw.color);
    pill.title = t("mgrKwRotateTitle", "Clic para rotar color de resaltado");

    const lbl = document.createElement("button");
    lbl.type = "button";
    lbl.className = "mgr-kw-rotate-btn";
    lbl.textContent = kw.phrase;
    lbl.title = t("mgrKwRotateTitle", "Clic para rotar color de resaltado");
    lbl.setAttribute("aria-label", `${t("mgrKwRotateAria", "Rotar color de")} ${kw.phrase}`);
    lbl.addEventListener("click", async () => {
      const curIdx = HIGHLIGHT_COLOR_PALETTE.findIndex(p => p.hex === kw.color);
      const nextHex = HIGHLIGHT_COLOR_PALETTE[(curIdx + 1) % HIGHLIGHT_COLOR_PALETTE.length].hex;
      const nextKws = cachedCatalogState.keywords.map(k => k.id === kw.id ? { ...k, color: nextHex } : k);
      await saveCatalogState({ ...cachedCatalogState, keywords: nextKws }, `Color de palabra clave "${kw.phrase}" → ${nextHex}.`);
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "mgr-kw-del";
    del.textContent = "×";
    del.title = t("mgrKwDeleteTitle", `Eliminar "${kw.phrase}"`, { phrase: kw.phrase });
    del.setAttribute("aria-label", t("mgrKwDeleteAria", `Eliminar palabra clave ${kw.phrase}`, { phrase: kw.phrase }));
    del.addEventListener("click", async () => {
      const nextKws = cachedCatalogState.keywords.filter(k => k.id !== kw.id);
      await saveCatalogState({ ...cachedCatalogState, keywords: nextKws }, `Palabra clave global eliminada: "${kw.phrase}".`);
    });

    pill.append(lbl, del);
    mgrKeywordsList.appendChild(pill);
  });
}

let cachedObservedMaxPaxMap = null;
async function renderCatalogSection(refreshObserved = true) {
  if (!catalogGrid) return;
  const stored = await browser.storage.local.get("propertiesCatalog");
  cachedCatalogState = normalizePropertiesCatalog(stored.propertiesCatalog);
  if (mgrBrandPatternsInput) mgrBrandPatternsInput.value = (cachedCatalogState.brandPatterns || []).join(", ");
  if (mgrBrandPatternsCount) mgrBrandPatternsCount.textContent = String((cachedCatalogState.brandPatterns || []).length);
  const mgrIgnoredCompList = document.getElementById("mgrIgnoredCompList");
  const mgrIgnoredCompCount = document.getElementById("mgrIgnoredCompCount");
  const allMgrIgn = Array.isArray(cachedCatalogState.ignoredCompetitors) ? cachedCatalogState.ignoredCompetitors : [];
  const filteredMgrIgn = (catalogZoneFilter && catalogZoneFilter !== "ALL")
    ? allMgrIgn.filter(it => normalizeTextAscii(it.zone) === normalizeTextAscii(catalogZoneFilter))
    : allMgrIgn;
  if (mgrIgnoredCompCount) mgrIgnoredCompCount.textContent = String(filteredMgrIgn.length);
  if (mgrIgnoredCompList) {
    mgrIgnoredCompList.replaceChildren();
    if (filteredMgrIgn.length === 0) {
      const em = document.createElement("span");
      em.style.fontSize = "12px";
      em.style.color = "var(--text-muted)";
      em.textContent = t("ignoredCompEmpty", "Sin competidores ignorados en esta zona.");
      mgrIgnoredCompList.appendChild(em);
    } else {
      filteredMgrIgn.forEach(it => {
        const pill = document.createElement("span");
        pill.className = "mgr-kw-pill";
        pill.style.borderColor = "#64748b";
        pill.style.background = "rgba(148, 163, 184, 0.14)";
        const zTag = it.zone ? ` · ${it.zone}` : "";
        const txt = document.createElement("span");
        txt.textContent = `🚫 ${it.name}${zTag}`;
        const del = document.createElement("button");
        del.type = "button";
        del.className = "mgr-kw-del";
        del.textContent = "↩️";
        del.title = t("btnUnignoreTitle", "Dejar de ignorar este competidor");
        del.addEventListener("click", async () => {
          const r = await safeBgSendMessage({
            action: "catalogQuickToggleIgnoreCompetitor",
            itemId: it.id,
            remove: true
          });
          if (r && r.ok) {
            await renderCatalogSection();
            await refreshUndoButtonUI();
            showAlert("success", t("msgUnignoredComp", `↩️ «${it.name}» volvió a estar activo en el cálculo.`, { name: it.name }));
          }
        });
        pill.append(txt, del);
        mgrIgnoredCompList.appendChild(pill);
      });
    }
  }

  if (chkCatalogHighlightEnabled) chkCatalogHighlightEnabled.checked = cachedCatalogState.highlightEnabled !== false;
  if (chkMgrCrossZone) chkMgrCrossZone.checked = cachedCatalogState.crossZoneHighlightEnabled !== false;
  if (chkMgrFloorCmp) chkMgrFloorCmp.checked = cachedCatalogState.compareFloorRateEnabled !== false;
  if (chkMgrRanking) chkMgrRanking.checked = cachedCatalogState.rankingEnabled !== false;
  if (chkMgrIgnoreNew) chkMgrIgnoreNew.checked = cachedCatalogState.ignoreLowReviewCompetitors !== false;
  if (chkMgrAvailAlerts) chkMgrAvailAlerts.checked = cachedCatalogState.availabilityAlertsEnabled !== false;
  if (chkMgrCopyGreen) chkMgrCopyGreen.checked = cachedCatalogState.copyHighlightUnchangedEnabled !== false;
  if (chkMgrSmoothFlatComp) chkMgrSmoothFlatComp.checked = cachedCatalogState.smoothFlatCompetitorEnabled !== false;
  if (chkMgrUseOrigPrice) chkMgrUseOrigPrice.checked = Boolean(cachedCatalogState.useOriginalUndiscountedPrice);
  try {
    const stAc = await browser.storage.local.get("autoCopyAfterCascade");
    cachedMgrAutoCopyEnabled = stAc?.autoCopyAfterCascade === true;
  } catch {}
  syncMgrAutoCopyNotifyMutualExclusionUI(cachedMgrAutoCopyEnabled);
  if (chkMgrNotifyReady) chkMgrNotifyReady.checked = cachedCatalogState.notifyOnPricesReady !== false;
  renderMgrRestReminderUI(cachedCatalogState);
  if (chkMgrNotifyCopy) chkMgrNotifyCopy.checked = cachedCatalogState.notifyOnCopy !== false;
  if (chkMgrDesktopNotif) chkMgrDesktopNotif.checked = Boolean(cachedCatalogState.desktopNotificationsEnabled);
  if (chkMgrNotifySound) chkMgrNotifySound.checked = Boolean(cachedCatalogState.notifySoundEnabled);
  if (chkMgrFilterPrompt) chkMgrFilterPrompt.checked = cachedCatalogState.filterPropagationPromptEnabled !== false;
  if (chkMgrSugOwnAlerts) chkMgrSugOwnAlerts.checked = cachedCatalogState.suggestedOwnAlertsEnabled !== false;
  if (selMgrNearbyRadius) selMgrNearbyRadius.value = String(normalizeNearbyFallbackRadiusKm(cachedCatalogState.nearbyFallbackRadiusKm, DEFAULT_NEARBY_FALLBACK_RADIUS_KM));
  if (mgrAnalyticsCount) {
    const cnt = [
      cachedCatalogState.crossZoneHighlightEnabled !== false,
      cachedCatalogState.compareFloorRateEnabled !== false,
      cachedCatalogState.rankingEnabled !== false,
      cachedCatalogState.ignoreLowReviewCompetitors !== false,
      cachedCatalogState.availabilityAlertsEnabled !== false,
      cachedCatalogState.copyHighlightUnchangedEnabled !== false,
      cachedCatalogState.smoothFlatCompetitorEnabled !== false,
      Boolean(cachedCatalogState.useOriginalUndiscountedPrice),
      Boolean(cachedMgrAutoCopyEnabled),
      cachedCatalogState.notifyOnPricesReady !== false,
      cachedCatalogState.notifyOnCopy !== false,
      Boolean(cachedCatalogState.desktopNotificationsEnabled),
      Boolean(cachedCatalogState.notifySoundEnabled),
      cachedCatalogState.filterPropagationPromptEnabled !== false,
      cachedCatalogState.suggestedOwnAlertsEnabled !== false
    ].filter(Boolean).length;
    mgrAnalyticsCount.textContent = `(${cnt}/15)`;
  }
  let observedMaxPaxByPropId = cachedObservedMaxPaxMap || Object.create(null);
  if (refreshObserved || !cachedObservedMaxPaxMap) {
    try {
      const upRes = await safeBgSendMessage({ action: "getObservedMaxPaxUpgrades" });
      if (upRes && upRes.ok && upRes.upgradesByPropId) {
        observedMaxPaxByPropId = upRes.upgradesByPropId;
        cachedObservedMaxPaxMap = upRes.upgradesByPropId;
      }
    } catch {}
  }
  const mgrDecimalSepSelect = document.getElementById("mgrDecimalSepSelect");
  if (mgrCurrencySelect) populateCurrencySelect(mgrCurrencySelect, normalizeCurrencyCode(cachedCatalogState.currency, DEFAULT_BASE_CURRENCY), getResolvedUiLang());
  const cleanDecSep = normalizeDecimalSeparator(cachedCatalogState.decimalSeparator);
  setActiveDecimalSeparator(cleanDecSep);
  if (mgrDecimalSepSelect) mgrDecimalSepSelect.value = cleanDecSep;
  if (chkKeywordsHighlightEnabled) chkKeywordsHighlightEnabled.checked = cachedCatalogState.keywordsHighlightEnabled !== false;
  renderMgrRefCompetitorColorControls();
  renderMgrPatternColorControls();
  renderMgrBrandPatternSuggestions();
  updateMgrCatalogPrefsSummary();
  updateMgrPax2Preview();
  renderZoneRuleBannerForFilter();
  if (chkMgrTaggingMode) chkMgrTaggingMode.checked = Boolean(cachedCatalogState.taggingModeEnabled);
  if (catalogCountLabel) catalogCountLabel.textContent = String(cachedCatalogState.items.length);
  if (mgrTabCountCatalog) mgrTabCountCatalog.textContent = String(cachedCatalogState.items.length + (cachedCatalogState.keywords || []).length);

  if (mgrCatalogKpiBar) {
    mgrCatalogKpiBar.replaceChildren();
    const uniqueZones = new Set(cachedCatalogState.items.map(it => normalizeTextAscii(it.zone || "General")));
    const customRuleCount = cachedCatalogState.items.filter(it => Boolean(it.useCustomCompRule)).length;
    const catKpis = [
      {
        key: "all",
        active: !catalogCustomRuleFilterOnly && catalogZoneFilter === "ALL" && !catalogSearchQuery.trim(),
        cls: "",
        text: t("mgrKpiCatTotal", `🏠 ${cachedCatalogState.items.length} alojamientos`, { count: cachedCatalogState.items.length }),
        onClick: () => {
          catalogCustomRuleFilterOnly = false;
          catalogZoneFilter = "ALL";
          catalogSearchQuery = "";
          if (catalogZoneFilterSelect) catalogZoneFilterSelect.value = "ALL";
          if (catalogSearchInput) catalogSearchInput.value = "";
          renderCatalogSection();
        }
      },
      {
        key: "zones",
        active: false,
        cls: "",
        text: t("mgrKpiCatZones", `📍 ${uniqueZones.size} zonas`, { count: uniqueZones.size }),
        onClick: () => {
          if (catalogZoneFilterSelect) catalogZoneFilterSelect.focus();
        }
      },
      {
        key: "custom",
        active: catalogCustomRuleFilterOnly,
        cls: customRuleCount > 0 ? "is-warn" : "",
        text: t("mgrKpiCatCustom", `🎯 ${customRuleCount} con regla propia`, { count: customRuleCount }),
        onClick: () => {
          catalogCustomRuleFilterOnly = !catalogCustomRuleFilterOnly;
          renderCatalogSection();
        }
      }
    ];
    catKpis.forEach(def => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `mgr-kpi-chip ${def.cls} ${def.active ? "is-active" : ""}`.trim();
      chip.textContent = def.text;
      chip.addEventListener("click", def.onClick);
      mgrCatalogKpiBar.appendChild(chip);
    });
  }

  renderHighlightSwatches(mgrPropColorRow, selectedPropHighlightColor, (hex) => {
    selectedPropHighlightColor = hex;
  });
  updateMgrPax2Preview();
  refreshCatalogZonesDatalist();
  renderMgrKeywordsSection();

  catalogGrid.replaceChildren();

  const q = catalogSearchQuery.trim().toLowerCase();
  const filtered = cachedCatalogState.items.filter(it => {
    if (catalogCustomRuleFilterOnly && !it.useCustomCompRule) return false;
    if (catalogZoneFilter !== "ALL" && normalizeTextAscii(it.zone) !== normalizeTextAscii(catalogZoneFilter)) {
      return false;
    }
    if (!q) return true;
    return `${it.zone} ${it.name}`.toLowerCase().includes(q);
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.style.gridColumn = "1 / -1";
    empty.style.textAlign = "center";
    empty.style.padding = "18px";
    empty.style.color = "var(--text-muted)";
    empty.style.fontSize = "12.5px";
    empty.textContent = cachedCatalogState.items.length === 0
      ? t("mgrEmptyCatalog")
      : t("mgrEmptyCatalogFilter");
    catalogGrid.appendChild(empty);
    return;
  }

  filtered.forEach(item => {
    const card = document.createElement("div");
    card.className = "catalog-card";
    card.style.borderLeft = `4px solid ${item.color}`;

    const top = document.createElement("div");
    top.className = "catalog-card-top";

    const nameEl = document.createElement("span");
    nameEl.className = "catalog-prop-title-hl";
    nameEl.style.backgroundColor = item.color;
    nameEl.style.color = getContrastTextHex(item.color);
    nameEl.textContent = item.name;

    const zoneEl = document.createElement("span");
    zoneEl.className = "catalog-zone-pill";
    zoneEl.textContent = item.zone || "General";

    top.append(nameEl, zoneEl);

    const ratesRow = document.createElement("div");
    ratesRow.className = "catalog-rates-row";
    const pax2 = item.minRatePax2 || DEFAULT_PAX2_MIN_RATE;
    const total2N = Math.round(pax2 * 2 * 100) / 100;

    const curCurr = normalizeCurrencyCode(cachedCatalogState.currency, DEFAULT_BASE_CURRENCY);
    const r1 = document.createElement("span");
    r1.className = "catalog-rate-chip";
    r1.textContent = `Pax 2 · 1N: ${formatMoneyAmount(pax2, curCurr)}`;

    const r2 = document.createElement("span");
    r2.className = "catalog-rate-chip";
    r2.textContent = `Pax 2 · 2N: ${formatMoneyAmount(total2N, curCurr)}`;

    const p6 = resolveEffectiveFloorRate(item, 6, 1).staticPerNight;
    const rLadder = document.createElement("span");
    rLadder.className = "catalog-rate-chip";
    rLadder.textContent = `2–6p: ${formatMoneyAmount(pax2, curCurr)}→${formatMoneyAmount(p6, curCurr)}`;

    ratesRow.append(r1, r2, rLadder);
    if (Number.isInteger(item.maxPax) && item.maxPax >= 1) {
      const rMax = document.createElement("span");
      rMax.className = "catalog-rate-chip";
      rMax.style.borderColor = "#3fb950";
      rMax.textContent = t("mgrMaxPaxChip", `👥 Máx. ${item.maxPax}p`, { max: item.maxPax });
      ratesRow.appendChild(rMax);

      const obsUp = Object.hasOwn(observedMaxPaxByPropId, item.id) ? observedMaxPaxByPropId[item.id] : null;
      if (obsUp && obsUp.observedAdults > item.maxPax) {
        const btnUp = document.createElement("button");
        btnUp.type = "button";
        btnUp.className = "btn-mini-fix";
        btnUp.style.fontSize = "10.5px";
        btnUp.textContent = t("mgrMaxPaxSuggestBtn", `⬆️ Subir a ${obsUp.observedAdults}p`, { obs: obsUp.observedAdults });
        btnUp.title = t("mgrMaxPaxSuggestTitle", `Detectado visible en Booking.com hasta ${obsUp.observedAdults}p (configurado en ${item.maxPax}p). Clic para actualizar capacidad máxima sin borrar registros de precio.`, {
          obs: obsUp.observedAdults,
          cfg: item.maxPax
        });
        btnUp.addEventListener("click", async () => {
          btnUp.disabled = true;
          const r = await safeBgSendMessage({
            action: "catalogQuickUpdateMaxPax",
            id: item.id,
            maxPax: obsUp.observedAdults
          });
          if (r && r.ok) {
            showAlert("success", t("mgrMaxPaxUpdatedOk", `✅ Capacidad máxima de "${item.name}" actualizada a ${obsUp.observedAdults}p.`, { name: item.name, pax: obsUp.observedAdults }));
            await renderCatalogSection();
          } else {
            btnUp.disabled = false;
          }
        });
        ratesRow.appendChild(btnUp);
      }
    }

    const customStr = formatCustomMinRatesText(item.customMinRates);
    if (customStr) {
      const rCust = document.createElement("span");
      rCust.className = "catalog-rate-chip";
      rCust.style.borderColor = "var(--blue-accent)";
      rCust.textContent = `${t("mgrCustomRatesCardPrefix", "Custom:")} ${customStr}`;
      ratesRow.appendChild(rCust);
    }
    const zRuleKey = normalizeZoneRuleKey(item.zone);
    const inheritedZoneRule = zRuleKey && cachedCatalogState.zoneRules && Object.hasOwn(cachedCatalogState.zoneRules, zRuleKey)
      ? cachedCatalogState.zoneRules[zRuleKey]
      : null;
    if (item.useCustomCompRule) {
      const itemRank = normalizeTargetRank(item.targetRank);
      const itemDefM = normalizeMarginMagnitude(item.defaultMargin, DEFAULT_COMP_MARGIN);
      const rComp = document.createElement("span");
      rComp.className = "catalog-rate-chip";
      rComp.style.borderColor = "#f97316";
      rComp.textContent = `🎯 ${t("mgrRuleChipCustom", "Propio:")} ${formatCompetitionRulesPreview(itemRank, itemDefM, item.customMargins, curCurr, item.marginMode2N, item.customRanks)}`;
      ratesRow.appendChild(rComp);
    } else if (inheritedZoneRule) {
      const rZone = document.createElement("span");
      rZone.className = "catalog-rate-chip";
      rZone.style.borderColor = "var(--blue-accent)";
      rZone.textContent = `🎯 ${t("mgrRuleChipZone", "Zona:")} ${formatCompetitionRulesPreview(inheritedZoneRule.targetRank, inheritedZoneRule.defaultMargin, inheritedZoneRule.customMargins, curCurr, inheritedZoneRule.marginMode2N, inheritedZoneRule.customRanks, inheritedZoneRule.ignoredPax, inheritedZoneRule.cascadeStep)}`;
      ratesRow.appendChild(rZone);
    }

    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "6px";
    actions.style.marginTop = "4px";
    actions.style.justifyContent = "flex-end";

    const btnEdit = document.createElement("button");
    btnEdit.type = "button";
    btnEdit.className = "btn";
    btnEdit.style.padding = "5px 9px";
    btnEdit.style.fontSize = "11px";
    btnEdit.textContent = t("mgrBtnEdit");
    btnEdit.addEventListener("click", () => {
      catEditIdInput.value = item.id;
      catDestIdInput.value = item.destId || "";
      if (catSlugInput) catSlugInput.value = item.slug || "";
      refreshCatalogZonesDatalist();
      if (catZoneSelect) {
        const hasOpt = Array.from(catZoneSelect.options).some(o => o.value === item.zone);
        if (hasOpt) {
          catZoneSelect.value = item.zone;
          if (catZoneCustomInput) catZoneCustomInput.classList.add("hidden");
        } else {
          catZoneSelect.value = "__custom__";
          if (catZoneCustomInput) {
            catZoneCustomInput.classList.remove("hidden");
            catZoneCustomInput.value = item.zone || "";
          }
        }
      }
      catNameInput.value = item.name || "";
      if (catMinPax2Input) catMinPax2Input.value = String(pax2);
      if (catMaxPaxInput) catMaxPaxInput.value = item.maxPax ? String(item.maxPax) : "";
      if (catCustomRatesInput) {
        const cTxt = formatCustomMinRatesText(item.customMinRates);
        catCustomRatesInput.value = cTxt;
        if (mgrCustomRatesDetails) mgrCustomRatesDetails.open = Boolean(cTxt);
      }
      const edCustom = Boolean(item.useCustomCompRule);
      const edZKey = normalizeZoneRuleKey(item.zone);
      const edZoneRule = edZKey && cachedCatalogState.zoneRules && Object.hasOwn(cachedCatalogState.zoneRules, edZKey)
        ? cachedCatalogState.zoneRules[edZKey]
        : null;
      const srcRule = edCustom ? item : (edZoneRule || item);
      const edRank = normalizeTargetRank(srcRule.targetRank);
      const edDefM = normalizeMarginMagnitude(srcRule.defaultMargin, DEFAULT_COMP_MARGIN);
      const edMarginsTxt = formatCustomCompRulesText(srcRule.customMargins, srcRule.customRanks);
      if (catUseCustomCompRule) catUseCustomCompRule.checked = edCustom;
      if (catTargetRankSelect) catTargetRankSelect.value = String(edRank);
      if (catDefaultMarginInput) catDefaultMarginInput.value = String(edDefM);
      if (catMarginMode2NSelect) catMarginMode2NSelect.value = normalizeMarginMode2N(srcRule.marginMode2N);
      if (catCustomMarginsInput) catCustomMarginsInput.value = edMarginsTxt;
      if (mgrCompRulesDetails) mgrCompRulesDetails.open = Boolean(edCustom || edZoneRule);
      selectedPropHighlightColor = item.color || DEFAULT_HIGHLIGHT_HEX;
      renderHighlightSwatches(mgrPropColorRow, selectedPropHighlightColor, (hex) => {
        selectedPropHighlightColor = hex;
      });
      updateMgrPax2Preview();
      if (btnCancelCatalogEdit) btnCancelCatalogEdit.classList.remove("hidden");
      if (btnSaveCatalogItem) btnSaveCatalogItem.textContent = t("mgrCatalogBtnUpdate");
      setCatalogFormOpen(true, true);
    });

    const btnDel = document.createElement("button");
    btnDel.type = "button";
    btnDel.className = "btn danger-outline";
    btnDel.style.padding = "5px 9px";
    btnDel.style.fontSize = "11px";
    btnDel.textContent = "🗑️";
    btnDel.title = t("mgrCatalogDeleteBtnTitle", "Eliminar alojamiento del catálogo");
    btnDel.setAttribute("aria-label", t("mgrCatalogDeleteBtnAria", `Eliminar alojamiento ${item.name}`, { name: item.name }));
    btnDel.addEventListener("click", () => {
      askManagerConfirmation(
        t("mgrConfirmDelPropTitle", "🗑️ Eliminar alojamiento del catálogo"),
        t("mgrConfirmDelPropDesc", `¿Desea eliminar «${item.name}» (${item.zone || "General"}) del catálogo local?`, { name: item.name, zone: item.zone || "General" }),
        async () => {
          await pushLocalUndoSnapshot({ key: "undoReasonDeleteProp", vars: { name: item.name }, fallback: `Eliminar alojamiento "${item.name}"` });
          const nextItems = cachedCatalogState.items.filter(x => x.id !== item.id);
          const ok = await saveCatalogState(
            { ...cachedCatalogState, items: nextItems },
            `Alojamiento eliminado del catálogo: "${item.name}".`
          );
          if (ok) {
            if (catEditIdInput.value === item.id) resetCatalogForm();
            await renderVaultGrid();
            showAlert("success", t("mgrPropDeletedMsg", `🗑️ Alojamiento «${item.name}» eliminado del catálogo local.`, { name: item.name }));
          }
        }
      );
    });

    actions.append(btnEdit, btnDel);
    card.append(top, ratesRow, actions);
    catalogGrid.appendChild(card);
  });
}

if (chkCatalogHighlightEnabled) {
  chkCatalogHighlightEnabled.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, highlightEnabled: enabled },
      `Resaltado de alojamientos propios ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrCrossZone) {
  chkMgrCrossZone.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, crossZoneHighlightEnabled: enabled },
      `Resaltado en zonas cercanas ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrFloorCmp) {
  chkMgrFloorCmp.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, compareFloorRateEnabled: enabled },
      `Comparador visual de tarifa mínima Pax 2 ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrRanking) {
  chkMgrRanking.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, rankingEnabled: enabled },
      `Ranking competitivo y tarifa sugerida ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrIgnoreNew) {
  chkMgrIgnoreNew.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, ignoreLowReviewCompetitors: enabled },
      `Filtro de competidores nuevos o con <10 comentarios ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (btnMgrApplyRefHex && mgrRefHexInput) {
  btnMgrApplyRefHex.addEventListener("click", async () => {
    const raw = String(mgrRefHexInput.value || "").trim();
    const withHash = raw.startsWith("#") ? raw : `#${raw}`;
    if (!/^#[0-9a-fA-F]{6}$/.test(withHash)) {
      showAlert("error", t("mgrErrInvalidHex1", "⚠️ Código HEX inválido. Usa formato #RRGGBB (ej. #f97316)."));
      return;
    }
    const cleanHex = withHash.toLowerCase();
    await saveCatalogState(
      { ...cachedCatalogState, refCompetitorColor: cleanHex },
      `Color de competidor de referencia personalizado a ${cleanHex}.`
    );
  });
}

if (btnMgrResetRefColor) {
  btnMgrResetRefColor.addEventListener("click", async () => {
    await saveCatalogState(
      { ...cachedCatalogState, refCompetitorColor: DEFAULT_REF_COMP_HEX },
      `Color de competidor de referencia restablecido a ${DEFAULT_REF_COMP_HEX}.`
    );
  });
}

function renderMgrPatternColorControls() {
  const curPatHex = sanitizeHighlightHex(cachedCatalogState.patternSuggestionColor, DEFAULT_PATTERN_HEX);
  if (mgrPatternHexPreview) mgrPatternHexPreview.style.backgroundColor = curPatHex;
  if (mgrPatternHexInput) mgrPatternHexInput.value = curPatHex;
  if (!mgrPatternColorRow) return;

  const patPalette = [DEFAULT_PATTERN_HEX, "#fb923c", "#34d399", "#00d4ff", "#60a5fa", "#a78bfa", "#f472b6", "#f87171"];
  mgrPatternColorRow.replaceChildren();
  patPalette.forEach(hex => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hl-swatch-btn ${hex.toLowerCase() === curPatHex.toLowerCase() ? "selected" : ""}`;
    btn.style.backgroundColor = hex;
    btn.title = hex;
    btn.setAttribute("aria-label", `Color ${hex}`);
    btn.addEventListener("click", async () => {
      await saveCatalogState(
        { ...cachedCatalogState, patternSuggestionColor: hex },
        `Color de tarjeta "Posible propio" cambiado a ${hex}.`
      );
    });
    mgrPatternColorRow.appendChild(btn);
  });
}

function renderMgrBrandPatternSuggestions() {
  if (!mgrBrandPatternsSuggestions) return;
  const suggestions = detectSuggestedBrandPatterns(cachedCatalogState, 5);
  mgrBrandPatternsSuggestions.replaceChildren();
  if (suggestions.length === 0) {
    mgrBrandPatternsSuggestions.classList.add("hidden");
    return;
  }
  mgrBrandPatternsSuggestions.classList.remove("hidden");
  const lbl = document.createElement("span");
  lbl.textContent = t("lblDetectedBrandPatterns", "💡 Detectados en tu catálogo:");
  mgrBrandPatternsSuggestions.appendChild(lbl);
  suggestions.forEach(sug => {
    const chip = document.createElement("span");
    chip.className = "pat-suggest-chip";
    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "pat-suggest-add";
    addBtn.textContent = `+ ${sug.pattern} (${sug.count})`;
    addBtn.title = t("btnAddDetectedPatternTitle", `Añadir «${sug.pattern}» a tus patrones de marca propia`, { pattern: sug.pattern });
    addBtn.addEventListener("click", async () => {
      const nextPats = parseBrandPatternsInput([...(cachedCatalogState.brandPatterns || []), sug.pattern].join(","));
      const ok = await saveCatalogState(
        { ...cachedCatalogState, brandPatterns: nextPats },
        `Patrón de marca sugerido añadido: "${sug.pattern}".`
      );
      if (ok) showAlert("success", t("mgrPatternAddedOk", `🏷️ Patrón «${sug.pattern}» añadido a la detección automática.`, { pattern: sug.pattern }));
    });
    const disBtn = document.createElement("button");
    disBtn.type = "button";
    disBtn.className = "pat-suggest-dismiss";
    disBtn.textContent = "×";
    disBtn.title = t("btnDismissDetectedPatternTitle", `Descartar «${sug.pattern}» para no volver a sugerirlo`, { pattern: sug.pattern });
    disBtn.addEventListener("click", async () => {
      const nextDis = parseBrandPatternsInput([...(cachedCatalogState.dismissedBrandPatterns || []), sug.pattern].join(","));
      await saveCatalogState(
        { ...cachedCatalogState, dismissedBrandPatterns: nextDis },
        `Sugerencia de patrón descartada: "${sug.pattern}".`
      );
    });
    chip.append(addBtn, disBtn);
    mgrBrandPatternsSuggestions.appendChild(chip);
  });
}

if (btnMgrApplyPatternHex && mgrPatternHexInput) {
  btnMgrApplyPatternHex.addEventListener("click", async () => {
    const raw = String(mgrPatternHexInput.value || "").trim();
    const withHash = raw.startsWith("#") ? raw : `#${raw}`;
    if (!/^#[0-9A-Fa-f]{6}$/.test(withHash)) {
      showAlert("error", t("mgrErrInvalidHex2", "❌ Introduce un color HEX válido de 6 dígitos (ej. #facc15)."));
      return;
    }
    const cleanHex = withHash.toLowerCase();
    await saveCatalogState(
      { ...cachedCatalogState, patternSuggestionColor: cleanHex },
      `Color de tarjeta "Posible propio" personalizado a ${cleanHex}.`
    );
  });
}

if (btnMgrResetPatternColor) {
  btnMgrResetPatternColor.addEventListener("click", async () => {
    await saveCatalogState(
      { ...cachedCatalogState, patternSuggestionColor: DEFAULT_PATTERN_HEX },
      `Color de tarjeta "Posible propio" restablecido a ${DEFAULT_PATTERN_HEX}.`
    );
  });
}

if (chkMgrAvailAlerts) {
  chkMgrAvailAlerts.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, availabilityAlertsEnabled: enabled },
      `Alertas Sold Out / Top 25 y MinLOS ${enabled ? "activadas" : "desactivadas"}.`
    );
  });
}

if (chkMgrCopyGreen) {
  chkMgrCopyGreen.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, copyHighlightUnchangedEnabled: enabled },
      `Pegado en verde para precios sin cambio ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrSmoothFlatComp) {
  chkMgrSmoothFlatComp.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, smoothFlatCompetitorEnabled: enabled },
      `Suavizado de competidor tarifa plana (-1) ${enabled ? "activado" : "desactivado"}.`
    );
  });
}
if (chkMgrUseOrigPrice) {
  chkMgrUseOrigPrice.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, useOriginalUndiscountedPrice: enabled },
      `Uso de precio original sin descuento (tachado) ${enabled ? "activado" : "desactivado"}.`
    );
  });
}
function syncMgrAutoCopyNotifyMutualExclusionUI(autoOn) {
  cachedMgrAutoCopyEnabled = Boolean(autoOn);
  if (chkMgrAutoCopyReady) chkMgrAutoCopyReady.checked = cachedMgrAutoCopyEnabled;
  if (chkMgrNotifyReady) chkMgrNotifyReady.disabled = cachedMgrAutoCopyEnabled;
  if (lblMgrNotifyReadyWrap) {
    lblMgrNotifyReadyWrap.classList.toggle("is-muted-disabled", cachedMgrAutoCopyEnabled);
    lblMgrNotifyReadyWrap.title = cachedMgrAutoCopyEnabled
      ? t("helpTipNotifyReadyDisabledByAuto", "Desactivado porque Auto-copiar ya copia automáticamente y avisa al copiar.")
      : t("helpTipNotifyReady", "Avisa cuando todas las pestañas tienen precios listos para copiar (solo disponible si Auto-copiar está desactivado).");
  }
}

function renderMgrRestReminderUI(catalog) {
  const enabled = catalog?.restReminderEnabled !== false;
  const mins = normalizeRestReminderMinutes(catalog?.restReminderMinutes, DEFAULT_REST_REMINDER_MINUTES);
  if (chkMgrRestReminderEnabled) chkMgrRestReminderEnabled.checked = enabled;
  if (selMgrRestMinutes) {
    selMgrRestMinutes.disabled = !enabled;
    const isPreset = REST_REMINDER_PRESET_MINUTES.includes(mins);
    selMgrRestMinutes.value = isPreset ? String(mins) : "custom";
    if (mgrRestCustomRow) mgrRestCustomRow.classList.toggle("hidden", isPreset || !enabled);
    if (!isPreset && inpMgrRestCustomMin && document.activeElement !== inpMgrRestCustomMin) {
      inpMgrRestCustomMin.value = String(mins);
    }
  }
}

function renderMgrCurrencyExplorerList(queryText) {
  if (!mgrCurrencyResults) return;
  const curCode = normalizeCurrencyCode(cachedCatalogState?.currency, DEFAULT_BASE_CURRENCY);
  const hits = searchExtendedCurrencies(queryText, getResolvedUiLang());
  mgrCurrencyResults.replaceChildren();
  if (hits.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "11px";
    empty.style.color = "var(--text-muted)";
    empty.textContent = t("currSearchEmpty", "No se encontraron monedas.");
    mgrCurrencyResults.appendChild(empty);
    return;
  }
  hits.forEach(meta => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `curr-explorer-item${meta.code === curCode ? " is-selected" : ""}`;
    const left = document.createElement("span");
    left.textContent = getResolvedUiLang() === "en" ? (meta.nameEn || meta.label) : (meta.nameEs || meta.label);
    const right = document.createElement("strong");
    right.textContent = `${meta.code}`;
    btn.append(left, right);
    btn.addEventListener("click", async () => {
      if (mgrCurrencyExplorer) mgrCurrencyExplorer.classList.add("hidden");
      const ok = await saveCatalogState({ ...cachedCatalogState, currency: meta.code }, `Divisa base del catálogo cambiada a ${meta.code}.`);
      if (ok) showAlert("success", t("mgrCurrencyUpdatedOk", `💱 Divisa base actualizada a ${meta.code}.`, { curr: meta.code }));
    });
    mgrCurrencyResults.appendChild(btn);
  });
}

if (chkMgrAutoCopyReady) {
  chkMgrAutoCopyReady.addEventListener("change", async (e) => {
    const nextOn = Boolean(e.target.checked);
    if (nextOn && browser?.permissions?.request) {
      await browser.permissions.request({ permissions: ["clipboardWrite"] }).catch(() => false);
    }
    await safeStorageSet({ autoCopyAfterCascade: nextOn });
    syncMgrAutoCopyNotifyMutualExclusionUI(nextOn);
    showAlert("success", nextOn
      ? t("msgAutoCopyEnabled", "⚡ Auto-copiado activado: copiará al estar listo (se omite el aviso de 'Precios listos').")
      : t("msgAutoCopyDisabled", "⚡ Auto-copiado desactivado. Ya puedes usar el aviso de 'Precios listos'."));
  });
}
if (chkMgrNotifyReady) {
  chkMgrNotifyReady.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, notifyOnPricesReady: enabled },
      `Notificación de precios listos ${enabled ? "activada" : "desactivada"}.`
    );
  });
}
if (chkMgrRestReminderEnabled) {
  chkMgrRestReminderEnabled.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, restReminderEnabled: enabled },
      `Recordatorio de descanso ${enabled ? "activado" : "desactivado"}.`
    );
    renderMgrRestReminderUI(cachedCatalogState);
  });
}
if (selMgrRestMinutes) {
  selMgrRestMinutes.addEventListener("change", async (e) => {
    const val = String(e.target.value);
    if (mgrRestCustomErr) mgrRestCustomErr.classList.add("hidden");
    if (val === "custom") {
      if (mgrRestCustomRow) mgrRestCustomRow.classList.remove("hidden");
      if (inpMgrRestCustomMin) inpMgrRestCustomMin.focus();
      return;
    }
    if (mgrRestCustomRow) mgrRestCustomRow.classList.add("hidden");
    const mins = normalizeRestReminderMinutes(val, DEFAULT_REST_REMINDER_MINUTES);
    await saveCatalogState({ ...cachedCatalogState, restReminderMinutes: mins }, `Intervalo de descanso cambiado a ${mins} min.`);
  });
}
if (btnApplyMgrRestCustom && inpMgrRestCustomMin) {
  btnApplyMgrRestCustom.addEventListener("click", async () => {
    const str = String(inpMgrRestCustomMin.value || "").trim();
    const check = validateCustomRestReminderMinutes(str);
    if (!check.ok) {
      if (mgrRestCustomErr) {
        mgrRestCustomErr.textContent = check.reason === "too_low"
          ? t("errRestMinTooLow", "Debe ser mayor a 30 minutos (mínimo 31).")
          : check.reason === "too_high"
            ? t("errRestMinTooHigh", "El máximo permitido es 240 minutos.")
            : check.reason === "is_preset"
              ? t("errRestMinIsPreset", "Elige un valor distinto a 30, 45, 50, 60 o 90 min.")
              : t("errRestMinInvalid", "Ingresa un número entero válido (> 30 min).");
        mgrRestCustomErr.classList.remove("hidden");
      }
      return;
    }
    if (mgrRestCustomErr) mgrRestCustomErr.classList.add("hidden");
    const ok = await saveCatalogState({ ...cachedCatalogState, restReminderMinutes: check.value }, `Intervalo de descanso personalizado fijado en ${check.value} min.`);
    if (ok) showAlert("success", t("msgRestCustomSaved", `⏱️ Recordatorio de descanso configurado cada ${check.value} min.`, { mins: check.value }));
  });
}
if (btnToggleMgrCurrExplorer && mgrCurrencyExplorer) {
  btnToggleMgrCurrExplorer.addEventListener("click", () => {
    if (mgrCurrencyExplorer.classList.contains("hidden")) {
      mgrCurrencyExplorer.classList.remove("hidden");
      renderMgrCurrencyExplorerList(mgrCurrencySearch ? mgrCurrencySearch.value : "");
      if (mgrCurrencySearch) mgrCurrencySearch.focus();
    } else {
      mgrCurrencyExplorer.classList.add("hidden");
    }
  });
}
if (btnCloseMgrCurrExplorer && mgrCurrencyExplorer) {
  btnCloseMgrCurrExplorer.addEventListener("click", () => mgrCurrencyExplorer.classList.add("hidden"));
}
if (mgrCurrencySearch) {
  mgrCurrencySearch.addEventListener("input", () => renderMgrCurrencyExplorerList(mgrCurrencySearch.value));
}
if (chkMgrNotifyCopy) {
  chkMgrNotifyCopy.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, notifyOnCopy: enabled },
      `Notificación al copiar ${enabled ? "activada" : "desactivada"}.`
    );
  });
}
if (chkMgrDesktopNotif) {
  chkMgrDesktopNotif.addEventListener("change", async (e) => {
    const wantEnable = Boolean(e.target.checked);
    if (wantEnable && browser?.permissions?.request) {
      const granted = await browser.permissions.request({ permissions: ["notifications"] }).catch(() => false);
      if (!granted) {
        chkMgrDesktopNotif.checked = false;
        showAlert("error", t("errDesktopNotifPermDenied", "⚠️ Permiso de notificaciones del sistema no concedido."));
        return;
      }
    }
    await saveCatalogState(
      { ...cachedCatalogState, desktopNotificationsEnabled: wantEnable },
      `Notificaciones de escritorio ${wantEnable ? "activadas" : "desactivadas"}.`
    );
  });
}
if (chkMgrNotifySound) {
  chkMgrNotifySound.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, notifySoundEnabled: enabled },
      `Sonido suave de notificación ${enabled ? "activado" : "desactivado"}.`
    );
  });
}
if (chkMgrFilterPrompt) {
  chkMgrFilterPrompt.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, filterPropagationPromptEnabled: enabled },
      `Aviso de propagación de filtros ${enabled ? "activado" : "desactivado"}.`
    );
  });
}
if (chkMgrSugOwnAlerts) {
  chkMgrSugOwnAlerts.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, suggestedOwnAlertsEnabled: enabled },
      `Alertas de posibles propios ${enabled ? "activadas" : "desactivadas"}.`
    );
  });
}
if (selMgrNearbyRadius) {
  selMgrNearbyRadius.addEventListener("change", async (e) => {
    const radiusVal = normalizeNearbyFallbackRadiusKm(e.target.value, DEFAULT_NEARBY_FALLBACK_RADIUS_KM);
    await saveCatalogState(
      { ...cachedCatalogState, nearbyFallbackRadiusKm: radiusVal },
      `Radio de búsqueda sin competencia local cambiado a ${radiusVal === 0 ? "Desactivado" : `${radiusVal} km`}.`
    );
  });
}

if (mgrCurrencySelect) {
  mgrCurrencySelect.addEventListener("change", async (e) => {
    if (e.target.value === CURRENCY_EXPLORE_OPTION_VALUE) {
      populateCurrencySelect(mgrCurrencySelect, normalizeCurrencyCode(cachedCatalogState?.currency, DEFAULT_BASE_CURRENCY), getResolvedUiLang());
      if (mgrCurrencyExplorer) {
        mgrCurrencyExplorer.classList.remove("hidden");
        renderMgrCurrencyExplorerList(mgrCurrencySearch ? mgrCurrencySearch.value : "");
        if (mgrCurrencySearch) mgrCurrencySearch.focus();
      }
      return;
    }
    const cleanCurr = normalizeCurrencyCode(e.target.value, DEFAULT_BASE_CURRENCY);
    const ok = await saveCatalogState(
      { ...cachedCatalogState, currency: cleanCurr },
      `Divisa base del catálogo cambiada a ${cleanCurr}.`
    );
    if (ok) {
      showAlert("success", t("mgrCurrencyUpdatedOk", `💱 Divisa base actualizada a ${cleanCurr}.`, { curr: cleanCurr }));
    }
  });
}

const mgrDecimalSepSelectEl = document.getElementById("mgrDecimalSepSelect");
if (mgrDecimalSepSelectEl) {
  mgrDecimalSepSelectEl.addEventListener("change", async (e) => {
    const cleanSep = normalizeDecimalSeparator(e.target.value);
    setActiveDecimalSeparator(cleanSep);
    const ok = await saveCatalogState(
      { ...cachedCatalogState, decimalSeparator: cleanSep },
      `Separador decimal cambiado a "${cleanSep}".`
    );
    if (ok) {
      showAlert("success", t("decimalSepUpdatedOk", `🔢 Separador decimal actualizado (${cleanSep === "auto" ? "Auto" : cleanSep}).`, { sep: cleanSep === "auto" ? "Auto" : cleanSep }));
    }
  });
}

if (chkKeywordsHighlightEnabled) {
  chkKeywordsHighlightEnabled.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    await saveCatalogState(
      { ...cachedCatalogState, keywordsHighlightEnabled: enabled },
      `Resaltado de palabras clave globales ${enabled ? "activado" : "desactivado"}.`
    );
  });
}

if (chkMgrTaggingMode) {
  chkMgrTaggingMode.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    const ok = await saveCatalogState(
      {
        ...cachedCatalogState,
        taggingModeEnabled: enabled,
        keywordPickerModeEnabled: enabled ? false : cachedCatalogState.keywordPickerModeEnabled
      },
      `Modo Marcado 1-Clic ${enabled ? "activado" : "desactivado"} desde Gestor.`
    );
    if (ok) {
      showAlert("success", enabled
        ? t("mgrTaggingOnOk", "🏷️ Modo Marcado 1-Clic activado.")
        : t("mgrTaggingOffOk", "🏷️ Modo Marcado 1-Clic desactivado."));
    }
  });
}

if (btnCancelCatalogEdit) {
  btnCancelCatalogEdit.addEventListener("click", resetCatalogForm);
}

let catalogSearchDebounceTimer = null;
if (catalogSearchInput) {
  catalogSearchInput.addEventListener("input", (e) => {
    catalogSearchQuery = e.target.value || "";
    if (catalogSearchDebounceTimer) clearTimeout(catalogSearchDebounceTimer);
    catalogSearchDebounceTimer = setTimeout(() => {
      catalogSearchDebounceTimer = null;
      renderCatalogSection(false);
    }, 150);
  });
}

if (catalogZoneFilterSelect) {
  catalogZoneFilterSelect.addEventListener("change", (e) => {
    catalogZoneFilter = e.target.value || "ALL";
    renderCatalogSection();
  });
}

if (chkImportCatalogDiff) {
  chkImportCatalogDiff.addEventListener("change", () => renderSelectableDiffList());
}

if (catalogForm) {
  catalogForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const zone = catZoneSelect && catZoneSelect.value !== "__custom__"
      ? catZoneSelect.value.trim()
      : String(catZoneCustomInput?.value || "").trim();
    const name = catNameInput.value.trim();

    if (!zone || !name) {
      showAlert("error", t("mgrErrPropFieldsReq", "⚠️ Selecciona la Zona/Grupo y escribe el Nombre del alojamiento en Booking.com."));
      return;
    }

    const editId = catEditIdInput.value.trim();
    const existingItem = editId ? cachedCatalogState.items.find(it => it.id === editId) : null;
    const isDuplicate = cachedCatalogState.items.some(it =>
      it.id !== editId &&
      normalizeZoneRuleKey(it.zone) === normalizeZoneRuleKey(zone) &&
      normalizeTextAscii(it.name) === normalizeTextAscii(name)
    );
    if (isDuplicate) {
      showAlert("error", t("errPropNameDuplicate", "⚠️ Ya existe otro alojamiento con ese nombre en esta zona."));
      if (catNameInput) catNameInput.focus();
      return;
    }

    const resolvedDestId = catDestIdInput.value.trim() || findDestIdForZoneTitle(zone);
    const slug = catSlugInput ? catSlugInput.value.trim() : "";
    const nameChanged = Boolean(existingItem && normalizeTextAscii(name) !== normalizeTextAscii(existingItem.name));
    const effectiveSlug = (nameChanged && slug === (existingItem.slug || "")) ? "" : slug;
    const minRatePax2 = parsePositiveRate(catMinPax2Input?.value, DEFAULT_PAX2_MIN_RATE);
    const maxPax = normalizeMaxPax(catMaxPaxInput ? catMaxPaxInput.value : "");
    const parsedCustomRates = parseCustomMinRatesInput(catCustomRatesInput ? catCustomRatesInput.value : "");
    const customMinRates = normalizeCustomMinRates(parsedCustomRates, minRatePax2);
    const useCustomCompRule = Boolean(catUseCustomCompRule && catUseCustomCompRule.checked);
    const targetRank = useCustomCompRule ? normalizeTargetRank(catTargetRankSelect ? catTargetRankSelect.value : 1) : DEFAULT_TARGET_RANK;
    const defaultMargin = useCustomCompRule ? normalizeMarginMagnitude(catDefaultMarginInput ? catDefaultMarginInput.value : 1, DEFAULT_COMP_MARGIN) : DEFAULT_COMP_MARGIN;
    const parsedComp = useCustomCompRule ? parseCustomCompRulesInput(catCustomMarginsInput ? catCustomMarginsInput.value : "") : { customMargins: Object.create(null), customRanks: Object.create(null) };
    const customMargins = normalizeCustomMargins(parsedComp.customMargins);
    const customRanks = normalizeCustomRanks(parsedComp.customRanks);
    const marginMode2N = useCustomCompRule ? normalizeMarginMode2N(catMarginMode2NSelect ? catMarginMode2NSelect.value : "per_night") : "per_night";

    const entry = normalizeCatalogItem({
      id: editId || undefined,
      zone,
      destId: resolvedDestId,
      name,
      slug: effectiveSlug,
      color: selectedPropHighlightColor,
      minRatePax2,
      maxPax,
      customMinRates,
      useCustomCompRule,
      targetRank,
      defaultMargin,
      customMargins,
      customRanks,
      marginMode2N,
      updatedAt: new Date().toISOString()
    });

    if (existingItem) {
      await pushLocalUndoSnapshot({
        key: "undoReasonEditProp",
        vars: { name },
        fallback: `Editar alojamiento «${name}»`
      });
    }

    const nextItems = editId
      ? cachedCatalogState.items.map(it => (it.id === editId ? entry : it))
      : [...cachedCatalogState.items, entry];

    const curCurr = normalizeCurrencyCode(cachedCatalogState.currency, DEFAULT_BASE_CURRENCY);
    const pax2Fmt = formatMoneyAmount(minRatePax2, curCurr);
    const pax2TwoNFmt = formatMoneyAmount(Math.round(minRatePax2 * 2 * 100) / 100, curCurr);
    const ok = await saveCatalogState(
      { ...cachedCatalogState, defaultColor: selectedPropHighlightColor, items: nextItems },
      `${editId ? "Alojamiento actualizado" : "Alojamiento añadido"} en catálogo: "${name}" (${zone}, Pax2: ${pax2Fmt}, ${selectedPropHighlightColor}).`
    );
    if (ok) {
      resetCatalogForm();
      await renderVaultGrid();
      await refreshUndoButtonUI();
      showAlert("success", t("mgrPropSavedOk", `⭐ Alojamiento "${name}" (${zone}) guardado (Pax 2: ${pax2Fmt} / 2N: ${pax2TwoNFmt}).`, { name, zone, p2: pax2Fmt, p2n: pax2TwoNFmt }));
    }
  });
}

if (btnMgrSaveBrandPatterns && mgrBrandPatternsInput) {
  btnMgrSaveBrandPatterns.addEventListener("click", async () => {
    const patterns = parseBrandPatternsInput(mgrBrandPatternsInput.value);
    const ok = await saveCatalogState(
      { ...cachedCatalogState, brandPatterns: patterns },
      `Patrones de marca actualizados (${patterns.length}).`
    );
    if (ok) {
      mgrBrandPatternsInput.value = patterns.join(", ");
      showAlert("success", patterns.length > 0
        ? t("mgrPatternsSavedOk", `🏷️ Patrones de marca guardados (${patterns.join(", ")}).`, { list: patterns.join(", ") })
        : t("mgrPatternsClearedOk", "🏷️ Patrones de marca limpiados."));
    }
  });
}

if (mgrKeywordForm) {
  mgrKeywordForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const phrase = String(mgrKwPhraseInput?.value || "").trim();
    if (phrase.length < 2) return;
    const kwEntry = normalizeKeywordItem({ phrase, color: selectedKwHighlightColor });
    const ok = await saveCatalogState(
      { ...cachedCatalogState, keywords: [...(cachedCatalogState.keywords || []), kwEntry] },
      `Palabra clave global añadida: "${phrase}" (${selectedKwHighlightColor}).`
    );
    if (ok) {
      mgrKwPhraseInput.value = "";
      showAlert("success", t("mgrKeywordAddedOk", `🖍️ Palabra clave "${phrase}" añadida al resaltador global de Booking.com.`, { phrase }));
    }
  });
}

// Sincronización en vivo solo ante cambios externos (Marcado 1-clic en Booking.com o Popup), evitando doble render local
// (El soporte global de Escape / Ctrl+Z / Ctrl+Y / '/' está unificado al final de manager.js)

const mgrHostPermBanner = document.getElementById("mgrHostPermBanner");
const btnMgrGrantBookingPerm = document.getElementById("btnMgrGrantBookingPerm");

async function syncMgrBookingHostPermBanner() {
  if (!mgrHostPermBanner) return;
  const granted = await hasBookingHostPermission();
  mgrHostPermBanner.classList.toggle("hidden", granted);
}

if (btnMgrGrantBookingPerm) {
  btnMgrGrantBookingPerm.addEventListener("click", async () => {
    const granted = await requestBookingHostPermission();
    await syncMgrBookingHostPermBanner();
    if (granted) {
      recordPerfLog("INFO", "SYSTEM", "Permiso permanente en Booking.com concedido desde Gestor (resaltado automático al cargar).");
      showAlert("success", t("permGrantedMgrMsg"));
    } else {
      showAlert("error", t("permDeniedMgrMsg"));
    }
  });
}

if (browser?.permissions?.onAdded) {
  browser.permissions.onAdded.addListener(() => syncMgrBookingHostPermBanner());
}
if (browser?.permissions?.onAdded) {
  browser.permissions.onAdded.addListener(() => {
    syncMgrBookingHostPermBanner();
    refreshMgrClipPermUI();
  });
}
if (browser?.permissions?.onRemoved) {
  browser.permissions.onRemoved.addListener(() => {
    syncMgrBookingHostPermBanner();
    refreshMgrClipPermUI();
  });
}

const mgrLangBtns = document.querySelectorAll(".mgr-lang-btn");

function syncManagerLangButtons() {
  const pref = getUiLanguagePref();
  mgrLangBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === pref);
  });
  document.title = t("mgrPageTitle", `${t("appName", "Precios Radar Pro")} ${APP_DISPLAY_VERSION}`);
}

async function applyLanguageChangeInManager(nextPref) {
  await setUiLanguagePreference(nextPref);
  applyI18nToDOM(document);
  syncManagerLangButtons();
  updateMgrPax2Preview();
  await refreshMgrClipPermUI();
  await renderCatalogSection();
  await renderVaultGrid();
  await renderManagerWorkStats();
  if (currentDiffPlan) {
    renderSelectableDiffList();
  }
  if (mgrLogsPanel && !mgrLogsPanel.classList.contains("hidden")) {
    await renderManagerDebugLogs();
  }
}

mgrLangBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const nextPref = btn.dataset.lang || "auto";
    recordPerfLog("INFO", "UI_CLICK", `Idioma de interfaz cambiado en Gestor a "${nextPref}".`);
    applyLanguageChangeInManager(nextPref);
  });
});



// ============================================================================
// 8. NAVEGACIÓN POR PESTAÑAS INTERNAS FIJAS DEL GESTOR (v0.8.2 + EN 301 549)
// ============================================================================
const mgrMainTablist = document.getElementById("mgrMainTablist");
const mgrTabBtns = document.querySelectorAll(".mgr-tab-btn");
const mgrTabPanes = document.querySelectorAll(".mgr-tab-pane");
const mgrTabCountVault = document.getElementById("mgrTabCountVault");
const mgrTabCountCatalog = document.getElementById("mgrTabCountCatalog");
const mgrTabCountLogs = document.getElementById("mgrTabCountLogs");

function activateManagerTab(paneId, persist = true) {
  const validPane = Array.from(mgrTabPanes).some(p => p.id === paneId) ? paneId : "mgrTabPaneVault";

  mgrTabBtns.forEach(btn => {
    const isSel = btn.dataset.mgrTab === validPane;
    btn.classList.toggle("active", isSel);
    btn.setAttribute("aria-selected", String(isSel));
    btn.setAttribute("tabindex", isSel ? "0" : "-1");
  });

  mgrTabPanes.forEach(pane => {
    pane.classList.toggle("hidden", pane.id !== validPane);
  });

  if (persist) {
    try {
      sessionStorage.setItem("brp_mgr_active_tab", validPane);
    } catch {}
    if (window.scrollY > 0) {
      try { window.scrollTo({ top: 0, behavior: "instant" }); } catch { window.scrollTo(0, 0); }
    }
  }

  // Al entrar en la pestaña Auditoría y Logs, desplegar y refrescar automáticamente la consola
  if (validPane === "mgrTabPaneLogs" && mgrLogsPanel) {
    mgrLogsPanel.classList.remove("hidden");
    renderManagerDebugLogs();
  }
  if (validPane === "mgrTabPaneStats") {
    renderManagerWorkStats();
  }
}

const mgrTabCountStats = document.getElementById("mgrTabCountStats");
const statKpiHours = document.getElementById("statKpiHours");
const statKpiHoursSub = document.getElementById("statKpiHoursSub");
const statKpiAvgDur = document.getElementById("statKpiAvgDur");
const statKpiAvgDurSub = document.getElementById("statKpiAvgDurSub");
const statKpiSearches = document.getElementById("statKpiSearches");
const statKpiZones = document.getElementById("statKpiZones");
const statKpiDays = document.getElementById("statKpiDays");
const statKpiCopies = document.getElementById("statKpiCopies");
const statKpiCopiesSub = document.getElementById("statKpiCopiesSub");
const statKpiRest = document.getElementById("statKpiRest");
const statKpiRestSub = document.getElementById("statKpiRestSub");
const mgrStatsSummaryCard = document.getElementById("mgrStatsSummaryCard");
const mgrStatsHealthBadge = document.getElementById("mgrStatsHealthBadge");
const mgrStatsSummaryBody = document.getElementById("mgrStatsSummaryBody");
const btnMgrCopyStatsReport = document.getElementById("btnMgrCopyStatsReport");
const mgrStatsZonesBody = document.getElementById("mgrStatsZonesBody");
const mgrStatsDaysBody = document.getElementById("mgrStatsDaysBody");
const btnMgrExportStatsCsv = document.getElementById("btnMgrExportStatsCsv");
const btnMgrResetWorkStats = document.getElementById("btnMgrResetWorkStats");
const mgrStatsPeriodBtns = document.querySelectorAll(".mgr-stats-period-btn");
const mgrStatsDateFrom = document.getElementById("mgrStatsDateFrom");
const mgrStatsDateTo = document.getElementById("mgrStatsDateTo");
const mgrStatsRangeError = document.getElementById("mgrStatsRangeError");
const btnMgrStatsCalToggle = document.getElementById("btnMgrStatsCalToggle");
const mgrStatsCalPanel = document.getElementById("mgrStatsCalPanel");
const btnMgrStatsCalPrev = document.getElementById("btnMgrStatsCalPrev");
const btnMgrStatsCalNext = document.getElementById("btnMgrStatsCalNext");
const mgrStatsCalMonthLabel = document.getElementById("mgrStatsCalMonthLabel");
const mgrStatsCalWeekdays = document.getElementById("mgrStatsCalWeekdays");
const mgrStatsCalGrid = document.getElementById("mgrStatsCalGrid");
const mgrStatsCalHint = document.getElementById("mgrStatsCalHint");
const btnMgrStatsDateToday = document.getElementById("btnMgrStatsDateToday");
const btnMgrStatsDateYesterday = document.getElementById("btnMgrStatsDateYesterday");
const btnMgrStatsDateClear = document.getElementById("btnMgrStatsDateClear");
const mgrStatsZoneSelect = document.getElementById("mgrStatsZoneSelect");
const mgrStatsZoneSearch = document.getElementById("mgrStatsZoneSearch");
const mgrStatsActiveFiltersBar = document.getElementById("mgrStatsActiveFiltersBar");

let activeMgrStatsPeriod = "today";
let activeMgrStatsDateFrom = "";
let activeMgrStatsDateTo = "";
let activeMgrStatsZoneKey = "ALL";
let activeMgrStatsZoneQuery = "";
let statsCalViewYear = new Date().getFullYear();
let statsCalViewMonth = new Date().getMonth();
let statsCalPendingStart = "";
let lastStatsActivityByDate = Object.create(null);

function appendEmptyStatsRow(tbody, colSpan, msgText) {
  if (!tbody) return;
  const tr = document.createElement("tr");
  const td = document.createElement("td");
  td.colSpan = colSpan;
  td.style.padding = "10px 4px";
  td.style.color = "var(--text-muted)";
  td.style.textAlign = "center";
  td.textContent = msgText;
  tr.appendChild(td);
  tbody.appendChild(tr);
}

function appendAlignedCell(tr, text, isRight = false, isBold = false) {
  const td = document.createElement("td");
  td.style.padding = "6px 4px";
  if (isRight) td.style.textAlign = "right";
  if (isBold) td.style.fontWeight = "700";
  td.textContent = String(text ?? "");
  tr.appendChild(td);
}

function getYesterdayLocalDateIso() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKeyFromMs(d.getTime());
}

function setStatsRangeFeedback(message = "", isError = false) {
  if (!mgrStatsRangeError) return;
  if (!message) {
    mgrStatsRangeError.textContent = "";
    mgrStatsRangeError.classList.add("hidden");
    mgrStatsRangeError.classList.remove("is-error");
    return;
  }
  mgrStatsRangeError.textContent = message;
  mgrStatsRangeError.classList.remove("hidden");
  mgrStatsRangeError.classList.toggle("is-error", Boolean(isError));
}

function renderStatsActivityCalendar(activityByDate, lang = getResolvedUiLang()) {
  if (!mgrStatsCalPanel || !mgrStatsCalGrid || !mgrStatsCalMonthLabel || !mgrStatsCalWeekdays) return;
  const isEn = lang === "en";
  const monthDate = new Date(statsCalViewYear, statsCalViewMonth, 1);
  try {
    mgrStatsCalMonthLabel.textContent = new Intl.DateTimeFormat(isEn ? "en-US" : "es-ES", { month: "long", year: "numeric" }).format(monthDate);
  } catch {
    mgrStatsCalMonthLabel.textContent = `${statsCalViewYear}-${String(statsCalViewMonth + 1).padStart(2, "0")}`;
  }
  const weekdays = isEn ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] : ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"];
  mgrStatsCalWeekdays.replaceChildren();
  for (const w of weekdays) {
    const s = document.createElement("span");
    s.textContent = w;
    mgrStatsCalWeekdays.appendChild(s);
  }
  mgrStatsCalGrid.replaceChildren();
  const firstDayJs = new Date(statsCalViewYear, statsCalViewMonth, 1).getDay();
  const leadingBlanks = (firstDayJs + 6) % 7;
  const daysInMonth = new Date(statsCalViewYear, statsCalViewMonth + 1, 0).getDate();
  for (let i = 0; i < leadingBlanks; i++) {
    const blank = document.createElement("span");
    blank.className = "mgr-stats-cal-day is-empty";
    mgrStatsCalGrid.appendChild(blank);
  }
  const actMap = activityByDate || {};
  const todayIso = getLocalDateKeyFromMs();
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${statsCalViewYear}-${String(statsCalViewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const info = actMap[iso] || null;
    const isActiveDay = Boolean(info && iso <= todayIso);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = String(d);
    const classes = ["mgr-stats-cal-day"];
    if (isActiveDay) {
      classes.push("is-has-activity");
      const durTxt = formatDurationShort(info.activeSec || 0, lang);
      btn.title = `${formatIsoDateDisplay(iso, lang)} · ${info.searches || 0} ${isEn ? "searches" : "búsquedas"} · ${durTxt}`;
      if (activeMgrStatsDateFrom && activeMgrStatsDateTo) {
        if (iso === activeMgrStatsDateFrom || iso === activeMgrStatsDateTo) classes.push("is-range-edge");
        else if (iso > activeMgrStatsDateFrom && iso < activeMgrStatsDateTo) classes.push("is-in-range");
      }
      btn.addEventListener("click", () => {
        if (!statsCalPendingStart) {
          statsCalPendingStart = iso;
          activeMgrStatsDateFrom = iso;
          activeMgrStatsDateTo = iso;
        } else {
          const [startIso, endIso] = statsCalPendingStart <= iso ? [statsCalPendingStart, iso] : [iso, statsCalPendingStart];
          activeMgrStatsDateFrom = startIso;
          activeMgrStatsDateTo = endIso;
          statsCalPendingStart = "";
        }
        setStatsRangeFeedback("");
        renderManagerWorkStats();
      });
    } else {
      classes.push("is-no-activity");
      btn.disabled = true;
      btn.title = isEn ? `${formatIsoDateDisplay(iso, lang)} · No activity` : `${formatIsoDateDisplay(iso, lang)} · Sin actividad`;
    }
    btn.className = classes.join(" ");
    mgrStatsCalGrid.appendChild(btn);
  }
  if (mgrStatsCalHint) {
    mgrStatsCalHint.textContent = statsCalPendingStart
      ? t("statsCalRangeHint", `Inicio: ${formatIsoDateDisplay(statsCalPendingStart, lang)} · elige otro día con actividad para cerrar el rango.`, { date: formatIsoDateDisplay(statsCalPendingStart, lang) })
      : t("statsCalLegendActive", "🟢 Días con actividad (los vacíos no se pueden elegir). Clic en 1 día o en 2 para crear un rango.");
  }
}

function buildCurrentStatsFilterOpts() {
  return {
    period: activeMgrStatsPeriod || "today",
    dateFrom: activeMgrStatsDateFrom || "",
    dateTo: activeMgrStatsDateTo || "",
    zoneKey: activeMgrStatsZoneKey || "ALL"
  };
}

function renderActiveStatsFilterChips(agg, lang) {
  if (!mgrStatsActiveFiltersBar) return;
  mgrStatsActiveFiltersBar.replaceChildren();
  const chips = [];
  if (agg.dateFrom && agg.dateTo) {
    const lbl = agg.dateFrom === agg.dateTo
      ? `📅 ${formatIsoDateDisplay(agg.dateFrom, lang)} ✕`
      : `📅 ${formatIsoDateDisplay(agg.dateFrom, lang)} → ${formatIsoDateDisplay(agg.dateTo, lang)} ✕`;
    chips.push({
      label: lbl,
      onRemove: () => {
        activeMgrStatsDateFrom = "";
        activeMgrStatsDateTo = "";
        statsCalPendingStart = "";
        setStatsRangeFeedback("");
        renderManagerWorkStats();
      }
    });
  }
  if (agg.zoneKey) {
    chips.push({
      label: `📍 ${agg.zoneLabel || agg.zoneKey} ✕`,
      onRemove: () => {
        activeMgrStatsZoneKey = "ALL";
        renderManagerWorkStats();
      }
    });
  }
  if (activeMgrStatsZoneQuery.trim()) {
    chips.push({
      label: `🔍 "${activeMgrStatsZoneQuery.trim()}" ✕`,
      onRemove: () => {
        activeMgrStatsZoneQuery = "";
        if (mgrStatsZoneSearch) mgrStatsZoneSearch.value = "";
        renderManagerWorkStats();
      }
    });
  }

  mgrStatsActiveFiltersBar.classList.toggle("hidden", chips.length === 0);
  for (const ch of chips) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mgr-filter-chip";
    btn.textContent = ch.label;
    btn.addEventListener("click", ch.onRemove);
    mgrStatsActiveFiltersBar.appendChild(btn);
  }
  if (chips.length > 1) {
    const clrBtn = document.createElement("button");
    clrBtn.type = "button";
    clrBtn.className = "mini-link-btn";
    clrBtn.style.padding = "3px 8px";
    clrBtn.textContent = t("statsBtnClearFilters", "Limpiar filtros");
    clrBtn.addEventListener("click", () => {
      activeMgrStatsDateFrom = "";
      activeMgrStatsDateTo = "";
      statsCalPendingStart = "";
      activeMgrStatsZoneKey = "ALL";
      activeMgrStatsZoneQuery = "";
      if (mgrStatsZoneSearch) mgrStatsZoneSearch.value = "";
      setStatsRangeFeedback("");
      renderManagerWorkStats("today");
    });
    mgrStatsActiveFiltersBar.appendChild(clrBtn);
  }
}

async function renderManagerWorkStats(periodOverride = undefined) {
  if (typeof periodOverride === "string" && periodOverride) {
    activeMgrStatsPeriod = periodOverride;
  }
  const hasRange = Boolean(activeMgrStatsDateFrom && activeMgrStatsDateTo);
  mgrStatsPeriodBtns.forEach(b => {
    const isAct = !hasRange && b.dataset.period === activeMgrStatsPeriod;
    b.classList.toggle("active", isAct);
    b.setAttribute("aria-pressed", String(isAct));
  });
  const todayIsoNow = getLocalDateKeyFromMs();
  if (mgrStatsDateFrom) {
    mgrStatsDateFrom.value = activeMgrStatsDateFrom || "";
    mgrStatsDateFrom.max = todayIsoNow;
  }
  if (mgrStatsDateTo) {
    mgrStatsDateTo.value = activeMgrStatsDateTo || "";
    mgrStatsDateTo.max = todayIsoNow;
  }
  if (btnMgrStatsDateClear) {
    btnMgrStatsDateClear.classList.toggle("hidden", !hasRange);
  }

  try {
    const st = await browser.storage.local.get(WORK_STATS_KEY);
    const lang = getResolvedUiLang();
    const rawState = st[WORK_STATS_KEY];
    const todayAgg = aggregateWorkStatsForPeriod(rawState, "today");
    if (mgrTabCountStats) {
      mgrTabCountStats.textContent = String(todayAgg.totalSearches || 0);
    }

    const filterOpts = buildCurrentStatsFilterOpts();
    const agg = aggregateWorkStatsForPeriod(rawState, filterOpts);
    lastStatsActivityByDate = agg.activityByDate || Object.create(null);

    if (Array.isArray(agg.availableDates) && agg.availableDates.length > 0) {
      const oldestIso = agg.availableDates[agg.availableDates.length - 1];
      if (mgrStatsDateFrom) mgrStatsDateFrom.min = oldestIso;
      if (mgrStatsDateTo) mgrStatsDateTo.min = oldestIso;
    }
    if (hasRange && agg.activeDaysCount === 0) {
      setStatsRangeFeedback(
        t("statsRangeWarnNoActivity", "ℹ️ No hay días con actividad en ese rango. Abre el calendario para ver los días marcados en verde."),
        false
      );
    } else if (mgrStatsRangeError && !mgrStatsRangeError.classList.contains("is-error")) {
      setStatsRangeFeedback("");
    }
    if (mgrStatsCalPanel && !mgrStatsCalPanel.classList.contains("hidden")) {
      renderStatsActivityCalendar(lastStatsActivityByDate, lang);
    }

    if (mgrStatsZoneSelect) {
      const prevVal = activeMgrStatsZoneKey || "ALL";
      mgrStatsZoneSelect.replaceChildren();
      const allOpt = document.createElement("option");
      allOpt.value = "ALL";
      const zoneCount = (agg.availableZones || []).length;
      allOpt.textContent = t("statsAllZonesOptCount", `Todas las zonas (${zoneCount})`, { count: zoneCount });
      mgrStatsZoneSelect.appendChild(allOpt);
      for (const zOpt of (agg.availableZones || [])) {
        const opt = document.createElement("option");
        opt.value = zOpt.key;
        opt.textContent = zOpt.label;
        mgrStatsZoneSelect.appendChild(opt);
      }
      const hasPrev = prevVal === "ALL" || (agg.availableZones || []).some(z => z.key === prevVal);
      activeMgrStatsZoneKey = hasPrev ? prevVal : "ALL";
      mgrStatsZoneSelect.value = activeMgrStatsZoneKey;
    }

    if (statKpiHours) statKpiHours.textContent = formatDurationShort(agg.totalActiveSec, lang);
    if (statKpiHoursSub) {
      if (agg.zoneKey && agg.periodTotalActiveSec > 0) {
        statKpiHoursSub.textContent = t("statsKpiZoneShareSub", `${agg.activeSharePct}% del tiempo del rango`, { pct: agg.activeSharePct });
      } else if ((agg.totalSearchSec || 0) > 0 || (agg.totalConfigSec || 0) > 0) {
        const sDur = formatDurationShort(agg.totalSearchSec || 0, lang);
        const cDur = formatDurationShort(agg.totalConfigSec || 0, lang);
        statKpiHoursSub.textContent = t("statsKpiHoursBreakdown", `🔍 ${sDur} · ⚙️ ${cDur}`, { search: sDur, config: cDur });
      } else {
        statKpiHoursSub.textContent = "";
      }
    }
    const getHealthBadgeInfo = (level) => {
      if (level === "fast") return { cls: "is-fast", dot: "🟢", label: t("statsHealthFast", "Booking fluido") };
      if (level === "moderate") return { cls: "is-moderate", dot: "🟡", label: t("statsHealthModerate", "Booking algo pesado") };
      if (level === "slow") return { cls: "is-slow", dot: "🔴", label: t("statsHealthSlow", "Booking o red lenta") };
      return { cls: "", dot: "", label: "" };
    };
    if (statKpiAvgDur) statKpiAvgDur.textContent = formatDurationMsCompact(agg.avgSearchDurationMs);
    if (statKpiAvgDurSub) {
      if (agg.avgPerTabMs > 0) {
        const hi = getHealthBadgeInfo(agg.bookingHealth?.level);
        const perTabTxt = t("statsPerTabShort", `${formatDurationMsCompact(agg.avgPerTabMs)}/p`, { sec: formatDurationMsCompact(agg.avgPerTabMs) });
        statKpiAvgDurSub.textContent = `${hi.dot ? `${hi.dot} ` : ""}${perTabTxt} · ${formatDurationMsCompact(agg.minSearchDurationMs)}–${formatDurationMsCompact(agg.maxSearchDurationMs)}`;
      } else {
        statKpiAvgDurSub.textContent = agg.timedSearches > 0
          ? `${formatDurationMsCompact(agg.minSearchDurationMs)} · ${formatDurationMsCompact(agg.maxSearchDurationMs)}`
          : "";
      }
    }
    if (statKpiSearches) statKpiSearches.textContent = String(agg.totalSearches || 0);
    if (statKpiZones) statKpiZones.textContent = String(agg.distinctZonesCount || 0);
    if (statKpiDays) statKpiDays.textContent = String(agg.distinctCalendarDaysCount || 0);
    if (statKpiCopies) statKpiCopies.textContent = String(agg.totalCopies || 0);
    if (statKpiCopiesSub) {
      const paceVal = Number(agg.copiesPerHour) || 0;
      const paceFmt = lang === "en" ? String(paceVal) : String(paceVal).replace(".", ",");
      statKpiCopiesSub.textContent = paceVal > 0
        ? t("statsKpiCopiesPaceSub", `⚡ ${paceFmt} cols/h`, { pace: paceFmt })
        : "";
    }
    if (statKpiRest) statKpiRest.textContent = formatDurationShort(agg.totalRestSec || 0, lang);
    if (statKpiRestSub) {
      const gCnt = Number(agg.totalGamesPlayed) || 0;
      statKpiRestSub.textContent = gCnt > 0
        ? t("statsKpiRestGamesSub", `${gCnt} partida(s)`, { count: gCnt })
        : "";
    }

    if (mgrStatsSummaryCard && mgrStatsSummaryBody) {
      const report = buildWorkStatsNaturalReport(agg, lang);
      if (mgrStatsHealthBadge) {
        const hi = getHealthBadgeInfo(report.healthLevel);
        mgrStatsHealthBadge.className = `mgr-stats-health-badge${hi.cls ? ` ${hi.cls}` : ""}${hi.label ? "" : " hidden"}`;
        mgrStatsHealthBadge.textContent = hi.label ? `${hi.dot} ${hi.label}` : "";
      }
      mgrStatsSummaryBody.replaceChildren();
      for (const pText of (report.paragraphs || [])) {
        const p = document.createElement("p");
        p.textContent = pText;
        mgrStatsSummaryBody.appendChild(p);
      }
      if (btnMgrCopyStatsReport) {
        btnMgrCopyStatsReport.disabled = !report.hasData;
      }
    }

    renderActiveStatsFilterChips(agg, lang);

    const zQueryFold = normalizeTextAscii(activeMgrStatsZoneQuery || "");
    const visibleZones = (agg.zonesBreakdown || []).filter(z => !zQueryFold || normalizeTextAscii(z.label).includes(zQueryFold));

    if (mgrStatsZonesBody) {
      mgrStatsZonesBody.replaceChildren();
      if (visibleZones.length === 0) {
        appendEmptyStatsRow(mgrStatsZonesBody, 8, t("statsNoZoneData", "Sin actividad registrada en este periodo."));
      } else {
        for (const z of visibleZones) {
          const tr = document.createElement("tr");
          tr.style.borderBottom = "1px dashed var(--border-color)";

          const tdZone = document.createElement("td");
          tdZone.style.padding = "6px 4px";
          const zBtn = document.createElement("button");
          zBtn.type = "button";
          zBtn.className = `stats-row-link${activeMgrStatsZoneKey === z.key ? " is-active" : ""}`;
          zBtn.textContent = z.label;
          zBtn.title = activeMgrStatsZoneKey === z.key
            ? t("statsZoneClickClear", "Clic para mostrar todas las zonas")
            : t("statsZoneClickFilter", "Clic para filtrar por esta zona");
          zBtn.addEventListener("click", () => {
            activeMgrStatsZoneKey = activeMgrStatsZoneKey === z.key ? "ALL" : z.key;
            renderManagerWorkStats();
          });
          tdZone.appendChild(zBtn);
          tr.appendChild(tdZone);

          const tdTime = document.createElement("td");
          tdTime.style.padding = "6px 4px";
          tdTime.style.textAlign = "right";
          const timeWrap = document.createElement("div");
          timeWrap.className = "stats-time-cell";
          const timeTxt = document.createElement("span");
          timeTxt.style.fontWeight = "700";
          timeTxt.textContent = z.activeSec > 0 ? formatDurationShort(z.activeSec, lang) : "—";
          const track = document.createElement("span");
          track.className = "stats-share-track";
          track.setAttribute("aria-hidden", "true");
          const fill = document.createElement("span");
          fill.className = "stats-share-fill";
          fill.style.width = `${Math.max(z.activeSec > 0 ? 4 : 0, Math.min(100, z.activeSharePct || 0))}%`;
          track.appendChild(fill);
          timeWrap.append(timeTxt, track);
          tdTime.appendChild(timeWrap);
          tr.appendChild(tdTime);

          const tdAvgZ = document.createElement("td");
          tdAvgZ.style.padding = "6px 4px";
          tdAvgZ.style.textAlign = "right";
          const avgMain = document.createElement("span");
          avgMain.textContent = formatDurationMsCompact(z.avgSearchDurationMs);
          tdAvgZ.appendChild(avgMain);
          if (z.avgPerTabMs > 0) {
            const zHi = getHealthBadgeInfo(z.bookingHealth?.level);
            const zSub = document.createElement("span");
            zSub.className = "stats-per-tab-sub";
            const zPtTxt = t("statsPerTabShort", `${formatDurationMsCompact(z.avgPerTabMs)}/p`, { sec: formatDurationMsCompact(z.avgPerTabMs) });
            zSub.textContent = `${zHi.dot ? `${zHi.dot} ` : ""}${zPtTxt}`;
            tdAvgZ.appendChild(zSub);
          }
          tr.appendChild(tdAvgZ);
          const minMaxTxt = z.timedSearches > 0
            ? `${formatDurationMsCompact(z.minSearchDurationMs)} / ${formatDurationMsCompact(z.maxSearchDurationMs)}`
            : "—";
          appendAlignedCell(tr, minMaxTxt, true, false);
          appendAlignedCell(tr, z.searches, true, false);
          appendAlignedCell(tr, z.copies, true, false);
          appendAlignedCell(tr, z.days1NCount, true, false);
          appendAlignedCell(tr, z.days2NCount, true, false);
          mgrStatsZonesBody.appendChild(tr);
        }
      }
    }

    if (mgrStatsDaysBody) {
      mgrStatsDaysBody.replaceChildren();
      if (!agg.dailyRows || agg.dailyRows.length === 0) {
        appendEmptyStatsRow(mgrStatsDaysBody, 8, t("statsNoDayData", "Sin jornadas registradas aún."));
      } else {
        for (const d of agg.dailyRows) {
          const tr = document.createElement("tr");
          tr.style.borderBottom = "1px dashed var(--border-color)";

          const tdDate = document.createElement("td");
          tdDate.style.padding = "6px 4px";
          const dBtn = document.createElement("button");
          dBtn.type = "button";
          const isSingleDayActive = activeMgrStatsDateFrom === d.dateKey && activeMgrStatsDateTo === d.dateKey;
          dBtn.className = `stats-row-link${isSingleDayActive ? " is-active" : ""}`;
          dBtn.textContent = formatIsoDateDisplay(d.dateKey, lang);
          dBtn.title = isSingleDayActive
            ? t("statsDateClickClear", "Clic para volver al periodo")
            : t("statsDateClickFilter", "Clic para ver solo este día");
          dBtn.addEventListener("click", () => {
            if (isSingleDayActive) {
              activeMgrStatsDateFrom = "";
              activeMgrStatsDateTo = "";
            } else {
              activeMgrStatsDateFrom = d.dateKey;
              activeMgrStatsDateTo = d.dateKey;
            }
            statsCalPendingStart = "";
            setStatsRangeFeedback("");
            renderManagerWorkStats();
          });
          tdDate.appendChild(dBtn);
          tr.appendChild(tdDate);

          appendAlignedCell(tr, formatDurationShort(d.activeSec, lang), true, false);
          appendAlignedCell(tr, formatDurationMsCompact(d.avgSearchDurationMs), true, false);
          appendAlignedCell(tr, d.zonesCount, true, false);
          appendAlignedCell(tr, d.searches, true, false);
          appendAlignedCell(tr, `${d.days1NCount} / ${d.days2NCount}`, true, false);
          appendAlignedCell(tr, d.copies, true, false);
          appendAlignedCell(tr, (d.restSec || 0) > 0 ? formatDurationShort(d.restSec, lang) : "—", true, false);
          mgrStatsDaysBody.appendChild(tr);
        }
      }
    }
  } catch {}
}

mgrStatsPeriodBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    activeMgrStatsDateFrom = "";
    activeMgrStatsDateTo = "";
    statsCalPendingStart = "";
    setStatsRangeFeedback("");
    renderManagerWorkStats(btn.dataset.period || "today");
  });
});

function handleStatsRangeInputChange() {
  const fromVal = String(mgrStatsDateFrom?.value || "").trim();
  const toVal = String(mgrStatsDateTo?.value || "").trim();
  const check = validateStatsDateRange(fromVal, toVal, getLocalDateKeyFromMs());
  if (!check.ok) {
    if (check.errorCode === "future_date") {
      setStatsRangeFeedback(t("statsRangeErrFuture", "⚠️ No puedes elegir fechas futuras."), true);
    } else if (check.errorCode === "inverted_range") {
      setStatsRangeFeedback(t("statsRangeErrInverted", "⚠️ La fecha inicial no puede ser posterior a la fecha final."), true);
    } else {
      setStatsRangeFeedback(t("statsRangeErrInvalid", "⚠️ Revisa el formato de las fechas introducidas."), true);
    }
    return;
  }
  activeMgrStatsDateFrom = check.dateFrom;
  activeMgrStatsDateTo = check.dateTo;
  statsCalPendingStart = "";
  setStatsRangeFeedback("");
  if (activeMgrStatsDateFrom) {
    const [yy, mm] = activeMgrStatsDateFrom.split("-").map(Number);
    if (yy && mm) {
      statsCalViewYear = yy;
      statsCalViewMonth = mm - 1;
    }
  }
  renderManagerWorkStats();
}

if (mgrStatsDateFrom) mgrStatsDateFrom.addEventListener("change", handleStatsRangeInputChange);
if (mgrStatsDateTo) mgrStatsDateTo.addEventListener("change", handleStatsRangeInputChange);

if (btnMgrStatsCalToggle && mgrStatsCalPanel) {
  btnMgrStatsCalToggle.addEventListener("click", () => {
    const willOpen = mgrStatsCalPanel.classList.contains("hidden");
    mgrStatsCalPanel.classList.toggle("hidden", !willOpen);
    btnMgrStatsCalToggle.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) {
      const anchorIso = activeMgrStatsDateTo || activeMgrStatsDateFrom || getLocalDateKeyFromMs();
      const [yy, mm] = anchorIso.split("-").map(Number);
      if (yy && mm) {
        statsCalViewYear = yy;
        statsCalViewMonth = mm - 1;
      }
      renderStatsActivityCalendar(lastStatsActivityByDate, getResolvedUiLang());
    }
  });
}

if (btnMgrStatsCalPrev) {
  btnMgrStatsCalPrev.addEventListener("click", () => {
    statsCalViewMonth -= 1;
    if (statsCalViewMonth < 0) { statsCalViewMonth = 11; statsCalViewYear -= 1; }
    renderStatsActivityCalendar(lastStatsActivityByDate, getResolvedUiLang());
  });
}

if (btnMgrStatsCalNext) {
  btnMgrStatsCalNext.addEventListener("click", () => {
    statsCalViewMonth += 1;
    if (statsCalViewMonth > 11) { statsCalViewMonth = 0; statsCalViewYear += 1; }
    renderStatsActivityCalendar(lastStatsActivityByDate, getResolvedUiLang());
  });
}

if (btnMgrStatsDateToday) {
  btnMgrStatsDateToday.addEventListener("click", () => {
    const td = getLocalDateKeyFromMs();
    activeMgrStatsDateFrom = td;
    activeMgrStatsDateTo = td;
    statsCalPendingStart = "";
    setStatsRangeFeedback("");
    renderManagerWorkStats();
  });
}

if (btnMgrStatsDateYesterday) {
  btnMgrStatsDateYesterday.addEventListener("click", () => {
    const yd = getYesterdayLocalDateIso();
    activeMgrStatsDateFrom = yd;
    activeMgrStatsDateTo = yd;
    statsCalPendingStart = "";
    setStatsRangeFeedback("");
    renderManagerWorkStats();
  });
}

if (btnMgrStatsDateClear) {
  btnMgrStatsDateClear.addEventListener("click", () => {
    activeMgrStatsDateFrom = "";
    activeMgrStatsDateTo = "";
    statsCalPendingStart = "";
    setStatsRangeFeedback("");
    renderManagerWorkStats();
  });
}

if (mgrStatsZoneSelect) {
  mgrStatsZoneSelect.addEventListener("change", () => {
    activeMgrStatsZoneKey = mgrStatsZoneSelect.value || "ALL";
    renderManagerWorkStats();
  });
}

if (mgrStatsZoneSearch) {
  mgrStatsZoneSearch.addEventListener("input", () => {
    activeMgrStatsZoneQuery = mgrStatsZoneSearch.value || "";
    renderManagerWorkStats();
  });
}

if (btnMgrCopyStatsReport) {
  btnMgrCopyStatsReport.addEventListener("click", async () => {
    btnMgrCopyStatsReport.disabled = true;
    try {
      const st = await browser.storage.local.get(WORK_STATS_KEY);
      const lang = getResolvedUiLang();
      const agg = aggregateWorkStatsForPeriod(st[WORK_STATS_KEY], buildCurrentStatsFilterOpts());
      const report = buildWorkStatsNaturalReport(agg, lang);
      if (report.hasData) {
        const ok = await copyRichOrPlainToClipboard(report.fullText);
        if (ok) showAlert("success", t("mgrStatsReportCopied", "📋 Informe estadístico copiado al portapapeles."));
      }
    } catch (err) {
      showAlert("error", formatUserFriendlyError(err));
    } finally {
      btnMgrCopyStatsReport.disabled = false;
    }
  });
}

if (btnMgrExportStatsCsv) {
  btnMgrExportStatsCsv.addEventListener("click", async () => {
    btnMgrExportStatsCsv.disabled = true;
    try {
      const st = await browser.storage.local.get(WORK_STATS_KEY);
      const lang = getResolvedUiLang();
      const filterOpts = buildCurrentStatsFilterOpts();
      const agg = aggregateWorkStatsForPeriod(st[WORK_STATS_KEY], filterOpts);
      const csvText = buildWorkStatsCsv(agg, lang);
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const dateSlug = (activeMgrStatsDateFrom && activeMgrStatsDateTo)
        ? (activeMgrStatsDateFrom === activeMgrStatsDateTo ? activeMgrStatsDateFrom : `${activeMgrStatsDateFrom}_a_${activeMgrStatsDateTo}`)
        : `${getLocalDateKeyFromMs()}-${activeMgrStatsPeriod}`;
      const zSlug = agg.zoneKey ? `-${agg.zoneKey.replace(/[^a-z0-9_-]+/gi, "-")}` : "";
      a.download = `priceradar-pro-stats-${dateSlug}${zSlug}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      showAlert("success", t("mgrStatsExportOk", "📥 Reporte CSV exportado correctamente."));
    } catch (err) {
      showAlert("error", formatUserFriendlyError(err));
    } finally {
      btnMgrExportStatsCsv.disabled = false;
    }
  });
}

if (btnMgrResetWorkStats) {
  btnMgrResetWorkStats.addEventListener("click", () => {
    askManagerConfirmation(
      t("confirmResetStatsTitle", "🗑️ Reiniciar estadísticas de trabajo"),
      t("confirmResetStatsDesc", "Se borrarán todas las horas activas y contadores diarios/por zona acumulados hasta ahora. ¿Continuar?"),
      async () => {
        const res = await safeBgSendMessage({ action: "clearWorkStats" });
        if (res && res.ok) {
          activeMgrStatsDateFrom = "";
          activeMgrStatsDateTo = "";
          statsCalPendingStart = "";
          setStatsRangeFeedback("");
          activeMgrStatsZoneKey = "ALL";
          activeMgrStatsZoneQuery = "";
          if (mgrStatsZoneSearch) mgrStatsZoneSearch.value = "";
          await renderManagerWorkStats("today");
          await updateStorageQuotaUI();
          showAlert("info", t("mgrStatsResetOk", "🧹 Estadísticas de trabajo reiniciadas."));
        } else {
          showAlert("error", t("mgrStatsResetErr", "❌ No se pudieron reiniciar las estadísticas de trabajo."));
        }
      }
    );
  });
}

renderManagerWorkStats("today");

mgrTabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    activateManagerTab(btn.dataset.mgrTab, true);
  });
});

attachTablistKeyboardNav(mgrMainTablist);

async function syncManagerLogsCounterOnly() {
  try {
    const allLogs = await getPerfLogs();
    if (mgrTabCountLogs) mgrTabCountLogs.textContent = String(allLogs.length);
  } catch {}
}

async function refreshManagerBackupReminder() {
  const bar = document.getElementById("mgrBackupReminderBar");
  const txt = document.getElementById("mgrBackupReminderText");
  const chk = document.getElementById("chkMgrBackupReminder");
  try {
    const st = await browser.storage.local.get(["savedGroupsVault", "lastBackupExportAt", "backupReminderDismissedAt", "backupReminderEnabled"]);
    const enabled = st.backupReminderEnabled !== false;
    if (chk) chk.checked = enabled;
    if (!bar || !txt) return;
    if (!enabled) {
      bar.classList.add("hidden");
      return;
    }
    const grpCount = Object.keys(st.savedGroupsVault || {}).length;
    if (grpCount === 0) {
      bar.classList.add("hidden");
      return;
    }
    const now = Date.now();
    const FOURTEEN_DAYS_MS = 14 * 24 * 60 * 60 * 1000;
    const THREE_DAYS_MS = 3 * 24 * 60 * 60 * 1000;
    const dismissedAt = Number(st.backupReminderDismissedAt || 0);
    if (dismissedAt && now - dismissedAt < THREE_DAYS_MS) {
      bar.classList.add("hidden");
      return;
    }
    const lastExp = Number(st.lastBackupExportAt || 0);
    if (!lastExp) {
      txt.textContent = t("popupBackupReminderNeverTitle", "💾 Aún no has exportado una copia de seguridad .JSON de tus grupos");
      bar.classList.remove("hidden");
      return;
    }
    const elapsedDays = Math.floor((now - lastExp) / (24 * 60 * 60 * 1000));
    if (now - lastExp >= FOURTEEN_DAYS_MS) {
      txt.textContent = t("popupBackupReminderTitle", `💾 Hace ${elapsedDays} días desde tu última copia de seguridad .JSON`, { days: elapsedDays });
      bar.classList.remove("hidden");
    } else {
      bar.classList.add("hidden");
    }
  } catch {
    if (bar) bar.classList.add("hidden");
  }
}

const chkMgrBackupReminder = document.getElementById("chkMgrBackupReminder");
const btnMgrReminderExport = document.getElementById("btnMgrReminderExport");
const btnMgrReminderSnooze = document.getElementById("btnMgrReminderSnooze");
if (chkMgrBackupReminder) {
  chkMgrBackupReminder.addEventListener("change", async () => {
    await safeStorageSet({ backupReminderEnabled: Boolean(chkMgrBackupReminder.checked) });
    await refreshManagerBackupReminder();
  });
}
if (btnMgrReminderExport) {
  btnMgrReminderExport.addEventListener("click", () => {
    const btnDl = document.getElementById("btnDownloadJson");
    if (btnDl) btnDl.click();
  });
}
if (btnMgrReminderSnooze) {
  btnMgrReminderSnooze.addEventListener("click", async () => {
    await safeStorageSet({ backupReminderDismissedAt: Date.now() });
    const bar = document.getElementById("mgrBackupReminderBar");
    if (bar) bar.classList.add("hidden");
  });
}

async function maybeShowManagerMonthlyWelcome() {
  try {
    const banner = document.getElementById("mgrMonthlyWelcomeBanner");
    if (!banner) return;
    const st = await browser.storage.local.get(["extensionEnabled", MONTHLY_WELCOME_KEY, WORK_STATS_KEY, NOTIF_HISTORY_KEY]);
    if (st.extensionEnabled === false) return;
    if (!shouldShowMonthlyWelcome(st[MONTHLY_WELCOME_KEY])) return;
    const msg = pickMonthlyWelcomeMessage(st[WORK_STATS_KEY], getResolvedUiLang());
    const nextHist = appendNotificationHistoryEntry(st[NOTIF_HISTORY_KEY], {
      kind: "info",
      title: msg.title,
      detail: msg.body,
      zone: ""
    });
    await safeStorageSet({
      [MONTHLY_WELCOME_KEY]: {
        lastShownMonth: msg.monthKey,
        shownAt: Date.now(),
        bucket: msg.bucket
      },
      [NOTIF_HISTORY_KEY]: nextHist
    });
    const titleEl = document.getElementById("mgrMonthlyWelcomeTitle");
    const bodyEl = document.getElementById("mgrMonthlyWelcomeBody");
    if (titleEl) titleEl.textContent = msg.title;
    if (bodyEl) bodyEl.textContent = msg.body;
    banner.classList.remove("hidden");
  } catch {}
}

const btnMgrMonthlyWelcomeClose = document.getElementById("btnMgrMonthlyWelcomeClose");
const btnMgrMonthlyWelcomeDismiss = document.getElementById("btnMgrMonthlyWelcomeDismiss");
const hideMgrMonthlyWelcome = () => {
  const b = document.getElementById("mgrMonthlyWelcomeBanner");
  if (b) b.classList.add("hidden");
};
if (btnMgrMonthlyWelcomeClose) btnMgrMonthlyWelcomeClose.addEventListener("click", hideMgrMonthlyWelcome);
if (btnMgrMonthlyWelcomeDismiss) btnMgrMonthlyWelcomeDismiss.addEventListener("click", hideMgrMonthlyWelcome);

(async () => {
  await initI18nLanguage();
  applyI18nToDOM(document);
  syncManagerLangButtons();
  syncMgrBookingHostPermBanner();
  await refreshMgrClipPermUI();
  recordPerfLog("INFO", "MANAGER_OPEN", "Gestor en Pestaña Fija inicializado.");

  let savedTab = "mgrTabPaneVault";
  try {
    const st = sessionStorage.getItem("brp_mgr_active_tab");
    if (st) savedTab = st;
  } catch {}
  activateManagerTab(savedTab, false);

  await renderCatalogSection();
  await renderVaultGrid();
  await refreshUndoButtonUI();
  await refreshManagerBackupReminder();
  await syncManagerLogsCounterOnly();
  await maybeShowManagerMonthlyWelcome();
})();

if (window.matchMedia) {
  try {
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", async () => {
      const st = await browser.storage.local.get("themeConfig");
      if (st.themeConfig && st.themeConfig.mode === "auto" && typeof applyManagerTheme === "function") {
        applyManagerTheme(st.themeConfig);
      }
    });
  } catch {}
}

// P4: Autocierre exclusivo de menús ⋯ en Bóveda del Gestor al abrir otro o pulsar fuera
document.addEventListener("click", (ev) => {
  const clickedMenu = ev.target && ev.target.closest ? ev.target.closest("details.mgr-more-menu") : null;
  document.querySelectorAll("details.mgr-more-menu[open]").forEach(m => {
    if (m !== clickedMenu) m.open = false;
  });
});

// F8: Pila Ctrl+Z / Ctrl+Y en inputs de reglas del Gestor
const mgrInputUndoMap = new WeakMap();
function ensureMgrInputUndoState(inputEl) {
  let st = mgrInputUndoMap.get(inputEl);
  if (!st) {
    st = { stack: [String(inputEl?.value || "")], idx: 0 };
    mgrInputUndoMap.set(inputEl, st);
  }
  return st;
}
function pushMgrInputUndo(inputEl) {
  if (!inputEl) return;
  const st = ensureMgrInputUndoState(inputEl);
  const val = String(inputEl.value || "");
  if (st.stack[st.idx] === val) return;
  st.stack.splice(st.idx + 1);
  st.stack.push(val);
  if (st.stack.length > 35) st.stack.shift();
  st.idx = st.stack.length - 1;
}
function bindMgrRuleInputUndo(inputEl, onRefresh) {
  if (!inputEl) return;
  ensureMgrInputUndoState(inputEl);
  let deb = null;
  inputEl.addEventListener("input", () => {
    if (deb) clearTimeout(deb);
    deb = setTimeout(() => pushMgrInputUndo(inputEl), 260);
  });
  inputEl.addEventListener("keydown", (ev) => {
    const isMod = ev.ctrlKey || ev.metaKey;
    if (!isMod) return;
    const key = String(ev.key || "").toLowerCase();
    const st = ensureMgrInputUndoState(inputEl);
    if (key === "z" && !ev.shiftKey && st.idx > 0) {
      ev.preventDefault();
      st.idx--;
      inputEl.value = st.stack[st.idx];
      if (typeof onRefresh === "function") onRefresh();
    } else if ((key === "y" || (key === "z" && ev.shiftKey)) && st.idx < st.stack.length - 1) {
      ev.preventDefault();
      st.idx++;
      inputEl.value = st.stack[st.idx];
      if (typeof onRefresh === "function") onRefresh();
    }
  });
}
bindMgrRuleInputUndo(zoneRuleCustomMarginsInput, updateZoneRuleBarPreview);
bindMgrRuleInputUndo(catCustomMarginsInput, updateMgrPax2Preview);

// R6: Sección unificada 🔐 Permisos del navegador en Auditoría (activar / revocar Booking y clipboardWrite)
const btnGrantClipPermMgr = document.getElementById("btnGrantClipPermMgr");
const mgrClipPermStatus = document.getElementById("mgrClipPermStatus");
const btnGrantHostPermMgr = document.getElementById("btnGrantHostPermMgr");
const mgrHostPermStatus = document.getElementById("mgrHostPermStatus");
const btnGrantNotifPermMgr = document.getElementById("btnGrantNotifPermMgr");
const mgrNotifPermStatus = document.getElementById("mgrNotifPermStatus");
const mgrPermsDetails = document.getElementById("mgrPermsDetails");

async function refreshMgrClipPermUI() {
  if (!browser?.permissions?.contains) return;
  try {
    const [clipGranted, hostGranted, notifGranted] = await Promise.all([
      browser.permissions.contains({ permissions: ["clipboardWrite"] }).catch(() => false),
      browser.permissions.contains({ origins: ["https://www.booking.com/*"] }).catch(() => false),
      browser.permissions.contains({ permissions: ["notifications"] }).catch(() => false)
    ]);
    if (mgrClipPermStatus) {
      mgrClipPermStatus.textContent = clipGranted
        ? t("lblClipPermOn", "Activo · Alt+Shift+C copia incluso sin foco en Booking.com")
        : t("lblClipPermOff", "Opcional · permite copiar sin foco en Booking.com");
      mgrClipPermStatus.style.color = clipGranted ? "var(--success-text)" : "var(--text-muted)";
    }
    if (btnGrantClipPermMgr) {
      btnGrantClipPermMgr.textContent = clipGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnGrantClipPermMgr.classList.toggle("primary", !clipGranted);
      btnGrantClipPermMgr.dataset.granted = clipGranted ? "1" : "0";
    }

    if (mgrHostPermStatus) {
      mgrHostPermStatus.textContent = hostGranted
        ? t("lblHostPermOn", "Activo · lectura y resaltado en www.booking.com")
        : t("lblHostPermHint", "Necesario para leer precios y resaltar tarjetas");
      mgrHostPermStatus.style.color = hostGranted ? "var(--success-text)" : "var(--warning-text)";
    }
    if (btnGrantHostPermMgr) {
      btnGrantHostPermMgr.textContent = hostGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnGrantHostPermMgr.classList.toggle("primary", !hostGranted);
      btnGrantHostPermMgr.dataset.granted = hostGranted ? "1" : "0";
    }

    if (mgrNotifPermStatus) {
      mgrNotifPermStatus.textContent = notifGranted
        ? t("lblNotifPermOn", "Activo · avisos nativos de Firefox habilitados")
        : t("lblNotifPermOff", "Opcional · avisos del sistema al estar listos o copiados los precios");
      mgrNotifPermStatus.style.color = notifGranted ? "var(--success-text)" : "var(--text-muted)";
    }
    if (btnGrantNotifPermMgr) {
      btnGrantNotifPermMgr.textContent = notifGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnGrantNotifPermMgr.classList.toggle("primary", !notifGranted);
      btnGrantNotifPermMgr.dataset.granted = notifGranted ? "1" : "0";
    }
    if (!notifGranted && chkMgrDesktopNotif && chkMgrDesktopNotif.checked) {
      chkMgrDesktopNotif.checked = false;
    }

    if (window.location.hash === "#logs") {
      if (typeof activateManagerTab === "function") activateManagerTab("mgrTabPaneLogs");
    } else if (window.location.hash === "#stats") {
      if (typeof activateManagerTab === "function") activateManagerTab("mgrTabPaneStats");
    } else if (window.location.hash === "#clipboard-perm") {
      if (typeof activateManagerTab === "function") activateManagerTab("mgrTabPaneLogs");
      if (mgrPermsDetails) {
        mgrPermsDetails.open = true;
        mgrPermsDetails.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  } catch {}
}

if (btnGrantClipPermMgr) {
  btnGrantClipPermMgr.addEventListener("click", async () => {
    try {
      const isGranted = btnGrantClipPermMgr.dataset.granted === "1";
      if (isGranted) {
        const removed = await browser.permissions.remove({ permissions: ["clipboardWrite"] });
        if (removed) showAlert("info", t("msgClipPermRevoked", "🔒 Permiso de portapapeles revocado."));
      } else {
        const ok = await browser.permissions.request({ permissions: ["clipboardWrite"] });
        if (ok) showAlert("success", t("msgClipPermGranted", "✅ Permiso de portapapeles concedido para Alt+Shift+C."));
      }
      await refreshMgrClipPermUI();
    } catch {}
  });
}

if (btnGrantHostPermMgr) {
  btnGrantHostPermMgr.addEventListener("click", async () => {
    try {
      const isGranted = btnGrantHostPermMgr.dataset.granted === "1";
      if (isGranted) {
        askManagerConfirmation(
          t("confirmRevokeHostTitle", "🔒 Revocar acceso a Booking.com"),
          t("confirmRevokeHostDesc", "Si revocas el acceso a www.booking.com, el radar no podrá leer precios ni resaltar alojamientos hasta concederlo de nuevo. ¿Continuar?"),
          async () => {
            const removed = await browser.permissions.remove({ origins: ["https://www.booking.com/*"] });
            if (removed) showAlert("info", t("msgHostPermRevoked", "🔒 Permiso de www.booking.com revocado."));
            await refreshMgrClipPermUI();
          }
        );
        return;
      } else {
        const ok = await browser.permissions.request({ origins: ["https://www.booking.com/*"] });
        if (ok) showAlert("success", t("permGrantedPopupMsg", "✅ Permiso en Booking.com concedido."));
      }
      await refreshMgrClipPermUI();
    } catch {}
  });
}

if (btnGrantNotifPermMgr) {
  btnGrantNotifPermMgr.addEventListener("click", async () => {
    try {
      const isGranted = btnGrantNotifPermMgr.dataset.granted === "1";
      if (isGranted) {
        const removed = await browser.permissions.remove({ permissions: ["notifications"] });
        if (removed) {
          showAlert("info", t("msgNotifPermRevoked", "🔒 Permiso de notificaciones de escritorio revocado."));
          if (cachedCatalogState?.desktopNotificationsEnabled) {
            await saveCatalogState(
              { ...cachedCatalogState, desktopNotificationsEnabled: false },
              "Notificaciones de escritorio desactivadas."
            );
          }
        }
      } else {
        const ok = await browser.permissions.request({ permissions: ["notifications"] });
        if (ok) showAlert("success", t("msgNotifPermGranted", "✅ Permiso de notificaciones de escritorio concedido."));
      }
      await refreshMgrClipPermUI();
    } catch {}
  });
}
window.addEventListener("hashchange", refreshMgrClipPermUI);
refreshMgrClipPermUI();

// M2: Drag & Drop real en zonas de archivo (.jsonlz4 y .json)
function wireManagerFileDropZone(inputId, allowedExts) {
  const input = document.getElementById(inputId);
  const label = document.querySelector(`label[for="${inputId}"]`);
  if (!input || !label) return;
  const prevent = (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
  };
  ["dragenter", "dragover"].forEach(evt => {
    label.addEventListener(evt, (ev) => {
      prevent(ev);
      label.classList.add("is-dragover");
    });
  });
  ["dragleave", "dragend"].forEach(evt => {
    label.addEventListener(evt, (ev) => {
      prevent(ev);
      label.classList.remove("is-dragover");
    });
  });
  label.addEventListener("drop", (ev) => {
    prevent(ev);
    label.classList.remove("is-dragover");
    const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
    if (!file) return;
    const low = String(file.name || "").toLowerCase();
    if (Array.isArray(allowedExts) && allowedExts.length > 0 && !allowedExts.some(ext => low.endsWith(ext))) {
      showAlert("error", t("mgrDropWrongFile", `❌ Formato no compatible: «${file.name}».`, { name: file.name }));
      return;
    }
    try {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } catch {}
  });
}
wireManagerFileDropZone("fileLz4Input", [".jsonlz4", ".baklz4", ".lz4"]);
wireManagerFileDropZone("fileRestoreJsonInput", [".json"]);

// M4: Soporte Ctrl+Z / Ctrl+Y, / (enfocar buscador activo) y Escape (cerrar modales) en Gestor
document.addEventListener("keydown", async (ev) => {
  const tag = ev.target?.tagName;
  const isEditable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(ev.target?.isContentEditable);

  if (ev.key === "Escape") {
    const cancelBtns = [
      ["mgrConfirmModal", "btnMgrConfirmCancel"],
      ["mgrEditGroupModal", "btnEditGroupCancel"],
      ["mgrPassphraseModal", "btnMgrPassCancel"]
    ];
    for (const [modalId, btnId] of cancelBtns) {
      const m = document.getElementById(modalId);
      if (m && !m.classList.contains("hidden")) {
        const b = document.getElementById(btnId);
        if (b) b.click();
        return;
      }
    }
    if (document.activeElement === vaultSearchInput && vaultSearchInput) {
      if (vaultSearchInput.value) { vaultSearchInput.value = ""; vaultSearchInput.dispatchEvent(new Event("input")); }
      else vaultSearchInput.blur();
    } else if (document.activeElement === catalogSearchInput && catalogSearchInput) {
      if (catalogSearchInput.value) { catalogSearchInput.value = ""; catalogSearchInput.dispatchEvent(new Event("input")); }
      else catalogSearchInput.blur();
    }
    return;
  }

  if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !isEditable) {
    const catPane = document.getElementById("mgrTabPaneCatalog");
    const targetInput = (catPane && !catPane.classList.contains("hidden")) ? catalogSearchInput : vaultSearchInput;
    if (targetInput && !targetInput.closest(".hidden")) {
      ev.preventDefault();
      targetInput.focus();
      targetInput.select();
    }
    return;
  }

  const isMod = ev.ctrlKey || ev.metaKey;
  if (!isMod || isEditable) return;
  const key = String(ev.key || "").toLowerCase();
  if (key === "z" && !ev.shiftKey) {
    ev.preventDefault();
    const res = await safeBgSendMessage({ action: "runUndoRedoSerialized", direction: "undo" });
    if (res && res.ok) {
      await renderCatalogSection();
      await renderVaultGrid();
      await refreshUndoButtonUI();
      showAlert("success", t("undoRestoredPopupMsg", `↩️ Deshecho: ${res.restoredReason || ""}`, { reason: res.restoredReason || "" }));
    }
  } else if (key === "y" || (key === "z" && ev.shiftKey)) {
    ev.preventDefault();
    const res = await safeBgSendMessage({ action: "runUndoRedoSerialized", direction: "redo" });
    if (res && res.ok) {
      await renderCatalogSection();
      await renderVaultGrid();
      await refreshUndoButtonUI();
      showAlert("success", t("redoRestoredPopupMsg", `↪️ Rehecho: ${res.restoredReason || ""}`, { reason: res.restoredReason || "" }));
    }
  }
});
