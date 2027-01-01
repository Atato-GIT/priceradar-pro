// PriceRadar Pro / Precios Radar Pro v1.1.0 - Popup Controller (DOM Calendar, Active Block Highlight, Sync Health Equalizer, Seasonal Icon & SHA-256) by Atato

const groupSelect = document.getElementById("groupSelect");
const statusDiv = document.getElementById("status");
const currentDateLabel = document.getElementById("currentDateLabel");
const tabCountLabel = document.getElementById("tabCountLabel");
const liveGroupStateBadge = document.getElementById("liveGroupStateBadge");
const btnWakeGroup = document.getElementById("btnWakeGroup");
const btnRefreshGroup = document.getElementById("btnRefreshGroup");
const mainActionButtons = document.querySelectorAll("#controlActiveBody .action-btn");
const blockModeButtons = document.querySelectorAll('[data-mode^="block-"]');

const syncHealthBar = document.getElementById("syncHealthBar");
const syncHealthText = document.getElementById("syncHealthText");
const btnEqualizeTabs = document.getElementById("btnEqualizeTabs");
const zoneMismatchBar = document.getElementById("zoneMismatchBar");
const zoneMismatchText = document.getElementById("zoneMismatchText");
const btnUnifyDestination = document.getElementById("btnUnifyDestination");
const occupancyHealthBar = document.getElementById("occupancyHealthBar");
const occupancyHealthText = document.getElementById("occupancyHealthText");
const btnFixOccupancyComplete = document.getElementById("btnFixOccupancyComplete");
const btnFixOccupancyConvert = document.getElementById("btnFixOccupancyConvert");
const btnFixOccupancyClose = document.getElementById("btnFixOccupancyClose");
const alertDeckWrap = document.getElementById("alertDeckWrap");
const pastDateAlertBar = document.getElementById("pastDateAlertBar");
const pastDateAlertText = document.getElementById("pastDateAlertText");
const btnGoToday = document.getElementById("btnGoToday");
const btnAddZonePropShortcut = document.getElementById("btnAddZonePropShortcut");
const btnAlertDeckNext = document.getElementById("btnAlertDeckNext");
const dupGroupsAlertBar = document.getElementById("dupGroupsAlertBar");
const dupGroupsAlertText = document.getElementById("dupGroupsAlertText");
const btnMergeDupGroups = document.getElementById("btnMergeDupGroups");
const excessPaxAlertBar = document.getElementById("excessPaxAlertBar");
const excessPaxAlertText = document.getElementById("excessPaxAlertText");
const btnExcessPaxKeep = document.getElementById("btnExcessPaxKeep");
const btnExcessPaxClose = document.getElementById("btnExcessPaxClose");
const maxPaxUpgradeAlertBar = document.getElementById("maxPaxUpgradeAlertBar");
const maxPaxUpgradeAlertText = document.getElementById("maxPaxUpgradeAlertText");
const btnPopupMaxPaxUpgrade = document.getElementById("btnPopupMaxPaxUpgrade");
const zoneRuleSummaryBar = document.getElementById("zoneRuleSummaryBar");
const zoneRuleSummaryText = document.getElementById("zoneRuleSummaryText");
const btnTogglePopupZoneRule = document.getElementById("btnTogglePopupZoneRule");
const btnLoadDerivedTabs = document.getElementById("btnLoadDerivedTabs");
let lastDerivedTabsCount = 0;
let lastDerivedAdultsList = [];
let lastIgnoredTabsCount = 0;
const popupZoneRuleEditor = document.getElementById("popupZoneRuleEditor");
const popupZoneRuleSyncLockNotice = document.getElementById("popupZoneRuleSyncLockNotice");
const popupZoneRuleExamplesRow = document.getElementById("popupZoneRuleExamplesRow");
const popupZoneRuleChipPopover = document.getElementById("popupZoneRuleChipPopover");
const popupZoneRuleNaturalSummary = document.getElementById("popupZoneRuleNaturalSummary");
const popupZoneRuleSavedTabsPill = document.getElementById("popupZoneRuleSavedTabsPill");
const popupZoneRuleAdvDetails = document.getElementById("popupZoneRuleAdvDetails");
const popupZoneRankSelect = document.getElementById("popupZoneRankSelect");
const popupZoneMarginInput = document.getElementById("popupZoneMarginInput");
const popupZoneMarginMode2NSelect = document.getElementById("popupZoneMarginMode2NSelect");
const popupZoneOrigPriceSelect = document.getElementById("popupZoneOrigPriceSelect");
const popupZoneNearbyRadiusSelect = document.getElementById("popupZoneNearbyRadiusSelect");
const popupZoneCustomMarginsInput = document.getElementById("popupZoneCustomMarginsInput");
const popupZoneCascadeStepInput = document.getElementById("popupZoneCascadeStepInput");
const popupZoneRuleStepsPreview = document.getElementById("popupZoneRuleStepsPreview");
const popupZoneRuleExcBox = document.getElementById("popupZoneRuleExcBox");
const popupZoneRuleExcWarnText = document.getElementById("popupZoneRuleExcWarnText");
const popupZoneRuleClearExcChk = document.getElementById("popupZoneRuleClearExcChk");
const popupZoneRuleClearExcLabel = document.getElementById("popupZoneRuleClearExcLabel");
const btnPopupZoneRuleSave = document.getElementById("btnPopupZoneRuleSave");
const btnPopupZoneRuleReset = document.getElementById("btnPopupZoneRuleReset");
const chkPopupCopyGreen = document.getElementById("chkPopupCopyGreen");
const chkPopupSmoothFlatComp = document.getElementById("chkPopupSmoothFlatComp");
const chkPopupUseOrigPrice = document.getElementById("chkPopupUseOrigPrice");
const selPopupNearbyRadius = document.getElementById("selPopupNearbyRadius");
let isPopupSyncLocked = false;
let hasLoadingTabsInActiveGroup = false;
let activeChipPopoverPax = null;
let draftZoneIgnoredPax = [];
let draftZoneCascadeStep = DEFAULT_CASCADE_STEP;
let cachedAutoCopyEnabled = false;
let cachedClipPermGranted = false;
const popupPropMaxPaxInput = document.getElementById("popupPropMaxPaxInput");
let currentExcessPaxCandidate = null;
let currentMaxPaxUpgradeCandidate = null;
let lastActiveGroupAdultsList = [6, 5, 4, 3, 2];
const btnFixOccupancyReorder = document.getElementById("btnFixOccupancyReorder");
const availabilityStatusBar = document.getElementById("availabilityStatusBar");
const availabilityStatusText = document.getElementById("availabilityStatusText");
const ownAvailPanel = document.getElementById("ownAvailPanel");
const ownAvailSummary = document.getElementById("ownAvailSummary");
const ownAvailList = document.getElementById("ownAvailList");
let lastOwnAvailAllOutAutoKey = "";

function renderOwnAvailabilityPanel(ownAvail) {
  if (!ownAvailPanel || !ownAvailSummary || !ownAvailList) return;
  if (!ownAvail || !ownAvail.totalOwn || ownAvail.unknownCount === ownAvail.totalOwn || isSyncActive) {
    ownAvailPanel.classList.add("hidden");
    return;
  }
  ownAvailPanel.classList.remove("hidden", "is-ok", "is-warn", "is-danger");
  if (ownAvail.allUnavailable) {
    ownAvailPanel.classList.add("is-danger");
    if (ownAvail.allConfirmedUnavailable) {
      ownAvailSummary.textContent = ownAvail.totalOwn === 1
        ? t("ownAvailSummaryOneConfirmedOut", "🔴 Propio: No disponible (confirmado)")
        : t(
            "ownAvailSummaryAllConfirmedOut",
            `🔴 Propios: 0/${ownAvail.totalOwn} · Confirmado: No disponible`,
            { total: ownAvail.totalOwn }
          );
    } else {
      ownAvailSummary.textContent = t(
        "ownAvailSummaryAllOut",
        `🔴 Propios: 0/${ownAvail.totalOwn} · Todos sin disponibilidad (posible reserva)`,
        { total: ownAvail.totalOwn }
      );
    }
    const outKey = `${ownAvail.checkin}|${ownAvail.checkout}|${ownAvail.totalOwn}`;
    if (lastOwnAvailAllOutAutoKey !== outKey) {
      lastOwnAvailAllOutAutoKey = outKey;
      ownAvailPanel.open = true;
    }
  } else if (ownAvail.availableCount === ownAvail.totalOwn) {
    ownAvailPanel.classList.add("is-ok");
    ownAvailSummary.textContent = t(
      "ownAvailSummaryAllOk",
      `🟢 Propios: ${ownAvail.availableCount}/${ownAvail.totalOwn} disponibles`,
      { avail: ownAvail.availableCount, total: ownAvail.totalOwn }
    );
  } else {
    ownAvailPanel.classList.add("is-warn");
    const otherCnt = ownAvail.totalOwn - ownAvail.availableCount;
    if (ownAvail.unconfirmedCount === 0 && ownAvail.confirmedUnavailableCount > 0 && ownAvail.minLosCount === 0) {
      ownAvailSummary.textContent = t(
        "ownAvailSummaryMixedConfirmed",
        `⚠️ Propios: ${ownAvail.availableCount}/${ownAvail.totalOwn} disp. · ${ownAvail.confirmedUnavailableCount} no disp. (confirmado)`,
        { avail: ownAvail.availableCount, total: ownAvail.totalOwn, unavail: ownAvail.confirmedUnavailableCount }
      );
    } else {
      ownAvailSummary.textContent = t(
        "ownAvailSummaryMixed",
        `⚠️ Propios: ${ownAvail.availableCount}/${ownAvail.totalOwn} disp. · ${otherCnt} sin disp./revisar`,
        { avail: ownAvail.availableCount, total: ownAvail.totalOwn, other: otherCnt }
      );
    }
  }

  ownAvailList.replaceChildren();
  (ownAvail.items || []).forEach(it => {
    const row = document.createElement("div");
    row.className = "own-avail-row";
    const nm = document.createElement("span");
    nm.className = "own-avail-name";
    nm.textContent = it.name;
    nm.title = it.name;

    const right = document.createElement("div");
    right.className = "own-avail-right";
    const pill = document.createElement("span");
    const vSuffix = it.verifiedDirect ? t("ownAvailVerifiedSuffix", " · ficha") : "";
    if (it.status === "available") {
      pill.className = "own-avail-pill is-ok";
      const paxTxt = Array.isArray(it.availablePax) && it.availablePax.length > 0
        ? (it.availablePax.length === 1 ? `${it.availablePax[0]}p` : `${it.availablePax[0]}–${it.availablePax[it.availablePax.length - 1]}p`)
        : "";
      pill.textContent = (paxTxt
        ? t("ownAvailStatusAvailPax", `🟢 Disp. (${paxTxt})`, { pax: paxTxt })
        : t("ownAvailStatusAvail", "🟢 Disponible")) + vSuffix;
      if (it.verifiedDirect) pill.title = t("ownAvailDirectConfirmedTitle", "Confirmado directamente en la ficha de Booking.com");
    } else if (it.status === "minlos") {
      pill.className = "own-avail-pill is-minlos";
      pill.textContent = t("ownAvailStatusMinLos", `🟡 MinLOS (${it.minNights || 2}N)`, { nights: it.minNights || 2 }) + vSuffix;
      if (it.verifiedDirect) pill.title = t("ownAvailDirectConfirmedTitle", "Confirmado directamente en la ficha de Booking.com");
    } else if (it.status === "unavailable") {
      pill.className = "own-avail-pill is-unavail";
      pill.textContent = it.verifiedDirect
        ? t("ownAvailStatusUnavailConfirmed", "🔴 No disponible (confirmado)")
        : t("ownAvailStatusUnavail", "🔴 Sin disp.");
      pill.title = it.verifiedDirect
        ? t("ownAvailDirectConfirmedTitle", "Confirmado directamente en la ficha de Booking.com")
        : t("ownAvailUnavailTitle", "No aparece disponible en ningún escalón cargado (posible reserva o cierre manual)");
    } else {
      pill.className = "own-avail-pill is-unconf";
      pill.textContent = t("ownAvailStatusUnconfirmed", "⚪ Top 25 / filtros");
      pill.title = t("ownAvailUnconfirmedTitle", "No apareció en los resultados visibles (puede estar fuera del Top 25 o excluido por filtros activos)");
    }
    right.appendChild(pill);

    if ((it.status === "unavailable" || it.status === "unconfirmed") && !it.verifiedDirect) {
      if (it.canVerifyDirect) {
        const vBtn = document.createElement("button");
        vBtn.type = "button";
        vBtn.className = "mini-btn own-avail-verify-btn";
        vBtn.textContent = t("ownAvailBtnVerify", "🔎 Ficha");
        vBtn.title = t("ownAvailBtnVerifyTitle", `Abrir la ficha directa de «${it.name}» en Booking.com para confirmar disponibilidad o MinLOS`, { name: it.name });
        vBtn.addEventListener("click", () => {
          vBtn.disabled = true;
          browser.runtime.sendMessage({
            action: "verifyOwnPropertyDirect",
            slug: it.slug,
            countryCode: ownAvail.countryCode || "",
            checkin: ownAvail.checkin,
            checkout: ownAvail.checkout,
            adults: it.checkAdults || 2,
            propName: it.name,
            groupId: Number.isInteger(Number(groupSelect?.value)) ? Number(groupSelect.value) : null,
            zoneName: typeof getPopupActiveZoneName === "function" ? getPopupActiveZoneName() : ""
          }).finally(() => {
            setTimeout(() => { vBtn.disabled = false; }, 1200);
          });
        });
        right.appendChild(vBtn);
      } else {
        const infoSp = document.createElement("span");
        infoSp.style.fontSize = "10px";
        infoSp.style.color = "var(--text-muted)";
        infoSp.textContent = "ℹ️";
        infoSp.title = t("ownAvailNoSlugTitle", "Sin URL guardada: marca este alojamiento 1 vez en Booking.com para activar la verificación directa");
        right.appendChild(infoSp);
      }
    }

    row.append(nm, right);
    ownAvailList.appendChild(row);
  });
}
const filterParityAlertBar = document.getElementById("filterParityAlertBar");
const filterParityAlertText = document.getElementById("filterParityAlertText");
const btnEqualizeFilters = document.getElementById("btnEqualizeFilters");
const suggestedOwnAlertBar = document.getElementById("suggestedOwnAlertBar");
const suggestedOwnAlertText = document.getElementById("suggestedOwnAlertText");
const btnMarkSuggestedOwn = document.getElementById("btnMarkSuggestedOwn");
let currentSuggestedOwnCandidate = null;
let previewRequestSeq = 0;
let alertDeckActiveIds = [];
let alertDeckCurrentIdx = 0;

function renderPrioritizedAlertDeck() {
  const orderedSlots = [
    { id: "pastdate", el: pastDateAlertBar },
    { id: "dup", el: dupGroupsAlertBar },
    { id: "excess", el: excessPaxAlertBar },
    { id: "sync", el: syncHealthBar },
    { id: "zone", el: zoneMismatchBar },
    { id: "occ", el: occupancyHealthBar },
    { id: "filterparity", el: filterParityAlertBar },
    { id: "sugown", el: suggestedOwnAlertBar },
    { id: "maxpax", el: maxPaxUpgradeAlertBar },
    { id: "avail", el: availabilityStatusBar }
  ];
  const activeSlots = orderedSlots.filter(s => s.el && alertDeckActiveIds.includes(s.id));

  orderedSlots.forEach(s => {
    if (s.el) s.el.classList.add("hidden");
  });

  if (!alertDeckWrap || activeSlots.length === 0 || isSyncActive) {
    if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (btnAlertDeckNext) btnAlertDeckNext.classList.add("hidden");
    return;
  }

  if (alertDeckCurrentIdx >= activeSlots.length) {
    alertDeckCurrentIdx = 0;
  }
  const currentSlot = activeSlots[alertDeckCurrentIdx];
  currentSlot.el.classList.remove("hidden");
  alertDeckWrap.classList.remove("hidden");

  if (btnAlertDeckNext) {
    if (activeSlots.length > 1) {
      btnAlertDeckNext.textContent = `${alertDeckCurrentIdx + 1}/${activeSlots.length} ▸`;
      btnAlertDeckNext.classList.remove("hidden");
    } else {
      btnAlertDeckNext.classList.add("hidden");
    }
  }
}

if (btnAlertDeckNext) {
  btnAlertDeckNext.addEventListener("click", () => {
    if (alertDeckActiveIds.length <= 1) return;
    alertDeckCurrentIdx = (alertDeckCurrentIdx + 1) % alertDeckActiveIds.length;
    renderPrioritizedAlertDeck();
  });
}

if (btnMergeDupGroups) {
  btnMergeDupGroups.addEventListener("click", async () => {
    isSyncActive = true;
    alertDeckActiveIds = [];
    renderPrioritizedAlertDeck();
    lockUI(true);
    statusDiv.textContent = t("bgDedupRunning", "Fusionando grupos duplicados...");
    recordPerfLog("INFO", "UI_CLICK", "Botón \"🧹 Fusionar\" grupos duplicados pulsado desde Popup.");
    try {
      const res = await browser.runtime.sendMessage({ action: "deduplicateOpenGroups", targetAsciiKey: "" });
      isSyncActive = false;
      lockUI(false);
      if (res && res.ok) {
        statusDiv.textContent = res.msg;
      } else {
        statusDiv.textContent = `❌ ${res?.error || formatUserFriendlyError(null)}`;
      }
      await initPopupGroups(false);
    } catch (err) {
      isSyncActive = false;
      lockUI(false);
      statusDiv.textContent = `❌ ${formatUserFriendlyError(err)}`;
    }
  });
}

const btnToggleDomCal = document.getElementById("btnToggleDomCal");
const selectedDateDisplay = document.getElementById("selectedDateDisplay");
const domCalendarPanel = document.getElementById("domCalendarPanel");
const domCalMonthTitle = document.getElementById("domCalMonthTitle");
const domCalDaysGrid = document.getElementById("domCalDaysGrid");
const btnCalPrevMonth = document.getElementById("btnCalPrevMonth");
const btnCalNextMonth = document.getElementById("btnCalNextMonth");
const btnCalToday = document.getElementById("btnCalToday");
const btnCalClose = document.getElementById("btnCalClose");

const progressContainer = document.getElementById("progressContainer");
const progressText = document.getElementById("progressText");
const progressPercent = document.getElementById("progressPercent");
const progressBarFill = document.getElementById("progressBarFill");
const progressSlowNetHint = document.getElementById("progressSlowNetHint");
const progressSeasonStage = document.getElementById("progressSeasonStage");
const progressSeasonMover = document.getElementById("progressSeasonMover");
const progressSeasonTarget = document.getElementById("progressSeasonTarget");
const btnStop = document.getElementById("btnStop");

const navButtons = document.querySelectorAll(".btn-nav-view");
const viewSections = document.querySelectorAll(".view-section");

let selectedCalendarISO = getTodayISO();
let calendarViewYear = new Date().getFullYear();
let calendarViewMonth = new Date().getMonth(); // 0..11
let currentLeadDates = { checkin: null, checkout: null };
let isSyncActive = false;

const popupMainTablist = document.getElementById("popupMainTablist");
const btnOpenDevInfo = document.getElementById("btnOpenDevInfo");
const btnBackFromDevInfo = document.getElementById("btnBackFromDevInfo");
let lastMainTabTarget = "mainView";

function activatePopupView(targetId) {
  const isDevInfo = targetId === "devInfoView";
  if (!isDevInfo) {
    lastMainTabTarget = targetId;
  }
  navButtons.forEach(b => {
    const isSelected = !isDevInfo && b.dataset.target === targetId;
    b.classList.toggle("active", isSelected);
    b.setAttribute("aria-selected", String(isSelected));
    b.setAttribute("tabindex", isSelected ? "0" : "-1");
  });
  if (btnOpenDevInfo) {
    btnOpenDevInfo.classList.toggle("active", isDevInfo);
    btnOpenDevInfo.setAttribute("aria-pressed", String(isDevInfo));
  }
  viewSections.forEach(sec => sec.classList.toggle("hidden", sec.id !== targetId));
  if (targetId === "backupView") {
    refreshVaultListUI(false);
    refreshPopupBackupReminder();
  } else if (targetId === "propsView") {
    renderPopupPropsView();
  }
}

navButtons.forEach(btn => {
  btn.addEventListener("click", () => {
    activatePopupView(btn.dataset.target);
  });
});

if (btnOpenDevInfo) {
  btnOpenDevInfo.addEventListener("click", () => {
    const devViewEl = document.getElementById("devInfoView");
    const isCurrentlyOpen = devViewEl && !devViewEl.classList.contains("hidden");
    activatePopupView(isCurrentlyOpen ? lastMainTabTarget : "devInfoView");
  });
}

if (btnBackFromDevInfo) {
  btnBackFromDevInfo.addEventListener("click", () => {
    activatePopupView(lastMainTabTarget || "mainView");
  });
}

attachTablistKeyboardNav(popupMainTablist);

// ==========================================
// CALENDARIO MENSUAL INTEGRADO EN EL DOM (100% AMO-SAFE, SIN RECORTES)
// ==========================================
const MONTH_NAMES_BY_LANG = {
  es: ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
};

const domCalHolidayNotice = document.getElementById("domCalHolidayNotice");
const domCalRegionBadge = document.getElementById("domCalRegionBadge");
const popupHolidayRegionSelect = document.getElementById("popupHolidayRegionSelect");
let activeDetectedCountryCode = "";
let lastRenderedCheckinISO = "";
let lastRenderedCheckoutISO = "";

function resolveEffectiveHolidayCountry() {
  const pref = normalizeHolidayRegionPref(currentThemeConfig?.holidayRegion || "auto");
  if (pref === "off") return null;
  if (pref !== "auto") return pref;
  if (activeDetectedCountryCode && Object.hasOwn(HOLIDAY_COUNTRY_LABELS, activeDetectedCountryCode)) {
    return activeDetectedCountryCode;
  }
  return "GLOBAL";
}

function updateCalendarRegionChipUI() {
  if (!domCalRegionBadge) return;
  const pref = normalizeHolidayRegionPref(currentThemeConfig?.holidayRegion || "auto");
  if (pref === "off") {
    domCalRegionBadge.classList.add("hidden");
    return;
  }
  domCalRegionBadge.classList.remove("hidden");
  const eff = resolveEffectiveHolidayCountry() || "GLOBAL";
  const label = getHolidayRegionDisplayName(eff);
  domCalRegionBadge.textContent = pref === "auto"
    ? t("calRegionAutoTag", `Auto: ${label}`, { region: label })
    : t("calRegionManualTag", label, { region: label });
}

function updateCalendarHolidayNoticeUI(isoDate) {
  if (!domCalHolidayNotice) return;
  const eff = resolveEffectiveHolidayCountry();
  if (!eff || !isoDate) {
    domCalHolidayNotice.classList.add("hidden");
    return;
  }
  const hol = getHolidayForISO(isoDate, eff);
  if (!hol) {
    domCalHolidayNotice.classList.add("hidden");
    return;
  }
  const regionLabel = getHolidayRegionDisplayName(hol.countryCode || eff);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  const dShort = m ? `${m[3]}/${m[2]}` : isoDate;
  domCalHolidayNotice.textContent = t(
    "calHolidayNotice",
    `${hol.emoji} ${hol.name} (${dShort}) · Festivo (${regionLabel}) — Ten en cuenta posible alta demanda en precios.`,
    { emoji: hol.emoji, name: hol.name, date: dShort, region: regionLabel }
  );
  domCalHolidayNotice.classList.remove("hidden");
}

function decorateCurrentStayDateWithHoliday(checkinISO, checkoutISO) {
  lastRenderedCheckinISO = checkinISO || "";
  lastRenderedCheckoutISO = checkoutISO || "";
  if (!currentDateLabel || !checkinISO) return;
  const fmtShortDmy = (iso) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ""));
    return m ? `${m[3]}/${m[2]}/${m[1]}` : String(iso || "");
  };
  const baseRange = checkoutISO ? `${fmtShortDmy(checkinISO)} → ${fmtShortDmy(checkoutISO)}` : fmtShortDmy(checkinISO);
  const eff = resolveEffectiveHolidayCountry();
  const holBannerEl = document.getElementById("popupHolidayBanner");
  if (!eff) {
    currentDateLabel.textContent = baseRange;
    currentDateLabel.title = "";
    if (holBannerEl) holBannerEl.classList.add("hidden");
    return;
  }
  const hols = getHolidaysInStayRange(checkinISO, checkoutISO, eff);
  if (hols.length === 0) {
    currentDateLabel.textContent = baseRange;
    currentDateLabel.title = "";
    if (holBannerEl) holBannerEl.classList.add("hidden");
    return;
  }
  const emojis = hols.map(h => h.emoji).join("");
  const names = hols.map(h => `${h.emoji} ${h.name}`).join(" · ");
  const regionLabel = getHolidayRegionDisplayName(eff);
  currentDateLabel.textContent = `${emojis} ${baseRange}`;
  if (holBannerEl) {
    holBannerEl.textContent = `${names} (${regionLabel})`;
    holBannerEl.classList.remove("hidden");
  }
  currentDateLabel.title = t(
    "stayHolidayTooltip",
    `Fecha festiva en la estancia (${regionLabel}): ${names} — Considera posible alta demanda al fijar precios.`,
    { region: regionLabel, names }
  );
}

if (domCalRegionBadge) {
  domCalRegionBadge.addEventListener("click", () => {
    setDomCalendarOpen(false);
    activatePopupView("themeView");
    if (popupHolidayRegionSelect) popupHolidayRegionSelect.focus();
  });
}

const btnCalApply1N = document.getElementById("btnCalApply1N");
const btnCalApply2N = document.getElementById("btnCalApply2N");

function updateCalendarQuickApplyButtons(isoDate) {
  const safeIso = isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : getTodayISO();
  const nextIso = addDaysToIsoPopup(safeIso, 2) || safeIso;
  const d1 = `${safeIso.slice(8, 10)}/${safeIso.slice(5, 7)}`;
  const d2 = `${nextIso.slice(8, 10)}/${nextIso.slice(5, 7)}`;
  if (btnCalApply1N) {
    btnCalApply1N.textContent = t("calQuickApply1N", `⚡ 1N (${d1})`, { d1 });
  }
  if (btnCalApply2N) {
    btnCalApply2N.textContent = t("calQuickApply2N", `⚡ 2N (${d1}→${d2})`, { d1, d2 });
  }
}

function setSelectedCalendarDate(isoDate) {
  const today = getTodayISO();
  const safeIso = isoDate && isoDate >= today ? isoDate : today;
  selectedCalendarISO = safeIso;
  const [y, m] = safeIso.split("-").map(Number);
  calendarViewYear = y;
  calendarViewMonth = m - 1;
  const effHol = resolveEffectiveHolidayCountry();
  const selHol = effHol ? getHolidayForISO(safeIso, effHol) : null;
  selectedDateDisplay.textContent = selHol
    ? `${selHol.emoji} ${formatIsoToShortES(safeIso)}`
    : `📅 ${formatIsoToShortES(safeIso)}`;
  updateCalendarQuickApplyButtons(safeIso);
  renderDomCalendar();
  updateCalendarHolidayNoticeUI(safeIso);
}

let calInteractiveAnchorIso = "";
let calInteractiveLastClickMs = 0;

function addDaysToIsoPopup(isoStr, deltaDays) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoStr || ""));
  if (!m) return "";
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + Number(deltaDays)));
  const p2 = n => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}-${p2(dt.getUTCMonth() + 1)}-${p2(dt.getUTCDate())}`;
}

let cachedCalendarScanHistory = Object.create(null);

function createCalendarScanSvg(status) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 12 12");
  svg.setAttribute("width", "9");
  svg.setAttribute("height", "9");
  svg.setAttribute("aria-hidden", "true");
  if (status === "1n") {
    const c = document.createElementNS(ns, "circle");
    c.setAttribute("cx", "6");
    c.setAttribute("cy", "6");
    c.setAttribute("r", "2.6");
    c.setAttribute("fill", "var(--cal-sun, #fbbf24)");
    const rays = document.createElementNS(ns, "path");
    rays.setAttribute("d", "M6 0.8v1.6M6 9.6v1.6M0.8 6h1.6M9.6 6h1.6M2.3 2.3l1.1 1.1M8.6 8.6l1.1 1.1M9.7 2.3L8.6 3.4M3.4 8.6L2.3 9.7");
    rays.setAttribute("stroke", "var(--cal-sun, #fbbf24)");
    rays.setAttribute("stroke-width", "1.2");
    rays.setAttribute("stroke-linecap", "round");
    svg.append(c, rays);
  } else if (status === "2n") {
    const moon = document.createElementNS(ns, "path");
    moon.setAttribute("d", "M8.8 8.3A4.1 4.1 0 0 1 4.1 2a4.3 4.3 0 1 0 5.4 6.1 4 4 0 0 1-.7.2z");
    moon.setAttribute("fill", "var(--cal-moon, #7dd3fc)");
    svg.appendChild(moon);
  } else {
    const halo = document.createElementNS(ns, "circle");
    halo.setAttribute("cx", "6");
    halo.setAttribute("cy", "6");
    halo.setAttribute("r", "4.3");
    halo.setAttribute("fill", "none");
    halo.setAttribute("stroke", "var(--cal-sun, #fbbf24)");
    halo.setAttribute("stroke-width", "1.3");
    halo.setAttribute("stroke-dasharray", "2 1");
    const moon = document.createElementNS(ns, "path");
    moon.setAttribute("d", "M7.9 7.6A3.2 3.2 0 0 1 4.4 2.8a3.4 3.4 0 1 0 4.2 4.7 3 3 0 0 1-.7.1z");
    moon.setAttribute("fill", "var(--cal-moon, #7dd3fc)");
    svg.append(halo, moon);
  }
  return svg;
}

function renderDomCalendar() {
  const todayISO = getTodayISO();
  const mNames = MONTH_NAMES_BY_LANG[getResolvedUiLang()] || MONTH_NAMES_BY_LANG.es;
  domCalMonthTitle.textContent = `${mNames[calendarViewMonth]} ${calendarViewYear}`;
  domCalDaysGrid.replaceChildren();

  const firstDayUtc = new Date(Date.UTC(calendarViewYear, calendarViewMonth, 1));
  // Convertir domingo (0) -> 6, lunes (1) -> 0 ... sábado (6) -> 5
  const startOffset = (firstDayUtc.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(calendarViewYear, calendarViewMonth + 1, 0)).getUTCDate();

  for (let i = 0; i < startOffset; i++) {
    const emptyBtn = document.createElement("button");
    emptyBtn.type = "button";
    emptyBtn.className = "dom-cal-day empty";
    emptyBtn.disabled = true;
    emptyBtn.textContent = "";
    domCalDaysGrid.appendChild(emptyBtn);
  }

  const effHolidayCountry = resolveEffectiveHolidayCountry();
  const activeCalZone = typeof getPopupActiveZoneName === "function" ? getPopupActiveZoneName() : "";
  updateCalendarRegionChipUI();

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${calendarViewYear}-${String(calendarViewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const dayBtn = document.createElement("button");
    dayBtn.type = "button";
    dayBtn.className = "dom-cal-day";
    dayBtn.textContent = String(day);

    const ariaParts = [formatIsoToShortES(iso)];
    const scanSt = getZoneCalendarScanStatus(cachedCalendarScanHistory, activeCalZone, iso);
    if (scanSt) {
      const scanSpan = document.createElement("span");
      scanSpan.className = "cal-scan-icon";
      scanSpan.setAttribute("aria-hidden", "true");
      scanSpan.appendChild(createCalendarScanSvg(scanSt));
      dayBtn.appendChild(scanSpan);
      const scanLbl = scanSt === "both"
        ? t("calScanStatusBoth", "Escaneado hoy (24h): 1N + 2N (Eclipse)")
        : (scanSt === "2n"
            ? t("calScanStatus2N", "Escaneado hoy (24h): 2N (Luna)")
            : t("calScanStatus1N", "Escaneado hoy (24h): 1N (Sol)"));
      dayBtn.title = scanLbl;
      ariaParts.push(scanLbl);
    }

    const hol = effHolidayCountry ? getHolidayForISO(iso, effHolidayCountry) : null;
    if (hol) {
      dayBtn.classList.add("is-holiday");
      const badgeSpan = document.createElement("span");
      badgeSpan.className = "cal-hol-icon";
      badgeSpan.setAttribute("aria-hidden", "true");
      badgeSpan.textContent = hol.emoji;
      dayBtn.appendChild(badgeSpan);
      const regionLbl = getHolidayRegionDisplayName(hol.countryCode || effHolidayCountry);
      const holTip = `${hol.emoji} ${hol.name} (${regionLbl})`;
      dayBtn.title = dayBtn.title ? `${holTip} · ${dayBtn.title}` : holTip;
      ariaParts.push(`${hol.name} (${regionLbl})`);
    }
    if (hol || scanSt) {
      dayBtn.setAttribute("aria-label", ariaParts.join(" — "));
    }

    if (iso === todayISO) dayBtn.classList.add("today");
    if (iso === selectedCalendarISO) dayBtn.classList.add("selected");
    if (calInteractiveAnchorIso && iso === addDaysToIsoPopup(calInteractiveAnchorIso, 1)) {
      dayBtn.classList.add("is-next-2n-hint");
    }
    if (iso < todayISO) {
      dayBtn.disabled = true;
    } else {
      dayBtn.addEventListener("click", () => {
        const nowMs = Date.now();
        // Caso 1: Doble clic sobre el mismo día -> cargar automáticamente en modo 1N
        if (calInteractiveAnchorIso === iso && (nowMs - calInteractiveLastClickMs) < 900) {
          calInteractiveAnchorIso = "";
          calInteractiveLastClickMs = 0;
          setSelectedCalendarDate(iso);
          setDomCalendarOpen(false);
          sendProcessRequest("customDate", iso);
          return;
        }
        // Caso 2: Clic en el día inmediatamente siguiente (ej. Lun 28 -> Mar 29) -> cargar automáticamente en modo 2N
        if (calInteractiveAnchorIso && iso === addDaysToIsoPopup(calInteractiveAnchorIso, 1)) {
          const startIso = calInteractiveAnchorIso;
          calInteractiveAnchorIso = "";
          calInteractiveLastClickMs = 0;
          setSelectedCalendarDate(startIso);
          setDomCalendarOpen(false);
          sendProcessRequest("customDate2N", startIso);
          return;
        }
        // Caso 3: Primera selección o rango > 2 noches / fecha anterior -> reinicia selección y espera fecha válida (nunca 3N+)
        calInteractiveAnchorIso = iso;
        calInteractiveLastClickMs = nowMs;
        setSelectedCalendarDate(iso);
      });
    }
    domCalDaysGrid.appendChild(dayBtn);
  }
  let hintEl = domCalendarPanel.querySelector(".dom-cal-interactive-hint");
  if (!hintEl) {
    hintEl = document.createElement("div");
    hintEl.className = "dom-cal-interactive-hint";
    domCalDaysGrid.after(hintEl);
  }
  hintEl.textContent = calInteractiveAnchorIso
    ? t("calHintStep2", "Doble clic o ⚡ 1N = 1 noche · Día siguiente o ⚡ 2N = 2 noches")
    : t("calHintStep1", "Clic en un día + ⚡ 1N/2N · o doble clic = 1N · 2 seguidos = 2N");

  let legendEl = domCalendarPanel.querySelector(".dom-cal-scan-legend");
  if (!legendEl) {
    legendEl = document.createElement("div");
    legendEl.className = "dom-cal-scan-legend";
    hintEl.after(legendEl);
  }
  legendEl.replaceChildren();
  const legendEntries = [
    ["1n", t("calLegend1N", "1N")],
    ["2n", t("calLegend2N", "2N")],
    ["both", t("calLegendBoth", "1N+2N (24h)")]
  ];
  for (const [stKey, stLbl] of legendEntries) {
    const itSpan = document.createElement("span");
    itSpan.className = "dom-cal-scan-legend-item";
    const lblSpan = document.createElement("span");
    lblSpan.textContent = stLbl;
    itSpan.append(createCalendarScanSvg(stKey), lblSpan);
    legendEl.appendChild(itSpan);
  }

  updateCalendarQuickApplyButtons(selectedCalendarISO);
  updateCalendarHolidayNoticeUI(selectedCalendarISO);
}

function setDomCalendarOpen(isOpen) {
  if (!isOpen) {
    calInteractiveAnchorIso = "";
    calInteractiveLastClickMs = 0;
  } else {
    renderDomCalendar();
  }
  domCalendarPanel.classList.toggle("hidden", !isOpen);
  btnToggleDomCal.setAttribute("aria-expanded", String(isOpen));

  // Colapso automático de barras secundarias mientras el calendario mensual está desplegado
  const collapsibleIds = ["popupHolidayBanner", "quickHlBar", "copyPricesBar", "copyPricesPreviewBox", "zoneRuleSummaryBar", "popupZoneRuleEditor", "alertDeckWrap", "hostPermBanner"];
  collapsibleIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("cal-open-collapsed", Boolean(isOpen));
  });
  if (isOpen && domCalendarPanel && typeof domCalendarPanel.scrollIntoView === "function") {
    domCalendarPanel.scrollIntoView({ block: "nearest" });
  }
}

btnToggleDomCal.addEventListener("click", () => {
  const willOpen = domCalendarPanel.classList.contains("hidden");
  setDomCalendarOpen(willOpen);
});

btnCalPrevMonth.addEventListener("click", () => {
  calendarViewMonth--;
  if (calendarViewMonth < 0) {
    calendarViewMonth = 11;
    calendarViewYear--;
  }
  renderDomCalendar();
});

btnCalNextMonth.addEventListener("click", () => {
  calendarViewMonth++;
  if (calendarViewMonth > 11) {
    calendarViewMonth = 0;
    calendarViewYear++;
  }
  renderDomCalendar();
});

btnCalToday.addEventListener("click", () => {
  setSelectedCalendarDate(getTodayISO());
  setDomCalendarOpen(false);
});

btnCalClose.addEventListener("click", () => {
  setDomCalendarOpen(false);
});

if (btnCalApply1N) {
  btnCalApply1N.addEventListener("click", () => {
    const targetIso = selectedCalendarISO || getTodayISO();
    setDomCalendarOpen(false);
    sendProcessRequest("customDate", targetIso);
  });
}

if (btnCalApply2N) {
  btnCalApply2N.addEventListener("click", () => {
    const targetIso = selectedCalendarISO || getTodayISO();
    setDomCalendarOpen(false);
    sendProcessRequest("customDate2N", targetIso);
  });
}

if (domCalendarPanel) {
  domCalendarPanel.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      ev.preventDefault();
      ev.stopPropagation();
      setDomCalendarOpen(false);
      if (btnToggleDomCal) btnToggleDomCal.focus();
    } else if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      const targetIso = selectedCalendarISO || getTodayISO();
      setDomCalendarOpen(false);
      sendProcessRequest("customDate", targetIso);
    }
  });
}

// Modal de confirmación reutilizable en Popup
const confirmModal = document.getElementById("confirmModal");
const confirmTitle = document.getElementById("confirmTitle");
const confirmDesc = document.getElementById("confirmDesc");
const btnConfirmCancel = document.getElementById("btnConfirmCancel");
const btnConfirmAccept = document.getElementById("btnConfirmAccept");
let pendingConfirmAction = null;

const confirmFocusTrap = createModalFocusTrap(confirmModal);

function closePopupConfirmModal() {
  confirmModal.classList.add("hidden");
  pendingConfirmAction = null;
  confirmFocusTrap.deactivate();
}

function askPopupConfirmation(title, desc, onConfirm) {
  confirmTitle.textContent = title;
  confirmDesc.textContent = desc;
  pendingConfirmAction = onConfirm;
  confirmModal.classList.remove("hidden");
  confirmFocusTrap.activate(btnConfirmCancel);
}

btnConfirmCancel.addEventListener("click", closePopupConfirmModal);

btnConfirmAccept.addEventListener("click", async () => {
  const fn = pendingConfirmAction;
  closePopupConfirmModal();
  if (typeof fn === "function") {
    await fn();
  }
});

// ==========================================
// 1. ONBOARDING INTERACTIVO (100% DOM SAFE)
// ==========================================
const onboardingModal = document.getElementById("onboardingModal");
const obStepBadge = document.getElementById("obStepBadge");
const obTitle = document.getElementById("obTitle");
const obDesc = document.getElementById("obDesc");
const obDots = document.querySelectorAll(".ob-dot");
const btnObSkip = document.getElementById("btnObSkip");
const btnObPrev = document.getElementById("btnObPrev");
const btnObNext = document.getElementById("btnObNext");
const btnOpenOnboarding = document.getElementById("btnOpenOnboarding");

function getLocalizedOnboardingSteps() {
  return [
    { step: t("ob1Step"), title: t("ob1Title"), desc: t("ob1Desc") },
    { step: t("ob2Step"), title: t("ob2Title"), desc: t("ob2Desc") },
    { step: t("ob3Step"), title: t("ob3Title"), desc: t("ob3Desc") }
  ];
}

let currentObStep = 0;

function renderOnboardingStep(idx) {
  const steps = getLocalizedOnboardingSteps();
  currentObStep = Math.max(0, Math.min(steps.length - 1, idx));
  const item = steps[currentObStep];
  obStepBadge.textContent = item.step;
  obTitle.textContent = item.title;
  obDesc.textContent = item.desc;
  const obCurrBox = document.getElementById("obCurrencyBox");
  if (obCurrBox) {
    obCurrBox.classList.toggle("hidden", currentObStep !== 0);
  }
  const obPermsBox = document.getElementById("obPermsBox");
  if (obPermsBox) {
    obPermsBox.classList.toggle("hidden", currentObStep !== 2);
    if (currentObStep === 2) {
      refreshPopupPermissionsUI();
    }
  }
  obDots.forEach((d, i) => {
    const isCur = i === currentObStep;
    d.classList.toggle("active", isCur);
    d.setAttribute("aria-selected", String(isCur));
    d.setAttribute("tabindex", isCur ? "0" : "-1");
  });
  if (btnObPrev) {
    btnObPrev.disabled = currentObStep === 0;
  }
  btnObNext.textContent = currentObStep === steps.length - 1
    ? t("btnObFinish", "¡Empezar!")
    : t("btnObNext", "Siguiente ►");
}

const onboardingFocusTrap = createModalFocusTrap(onboardingModal);
attachTablistKeyboardNav(document.querySelector(".onboarding-dots"));

async function closeOnboarding() {
  onboardingModal.classList.add("hidden");
  onboardingFocusTrap.deactivate();
  await safeStorageSet({ hasSeenOnboarding: true });
}

btnObSkip.addEventListener("click", closeOnboarding);
if (btnObPrev) {
  btnObPrev.addEventListener("click", () => {
    if (currentObStep > 0) {
      renderOnboardingStep(currentObStep - 1);
    }
  });
}
btnObNext.addEventListener("click", () => {
  if (currentObStep < getLocalizedOnboardingSteps().length - 1) {
    renderOnboardingStep(currentObStep + 1);
  } else {
    closeOnboarding();
  }
});
obDots.forEach((dot, idx) => {
  dot.addEventListener("click", () => renderOnboardingStep(idx));
});

btnOpenOnboarding.addEventListener("click", () => {
  renderOnboardingStep(0);
  onboardingModal.classList.remove("hidden");
  onboardingFocusTrap.activate(btnObNext);
});

// ==========================================
// 2. MOTOR DE TEMAS E ICONOS DE TEMPORADA
// ==========================================
const SWATCH_PALETTES = {
  bgDark: [
    "#0d1117", "#090d16", "#101820", "#0a1914", "#151026", "#1c160b",
    "#1f0e13", "#18202c", "#22272e", "#f6f8fa", "#eef2f6", "#fff8f0"
  ],
  bgPanel: [
    "#161b22", "#131a26", "#182430", "#112920", "#20183b", "#292010",
    "#2e151d", "#222d3d", "#2d333b", "#ffffff", "#f8fafc", "#fdf6ec"
  ],
  accent: [
    "#58a6ff", "#1f6feb", "#39c5cf", "#3fb950", "#2ea043", "#a371f7",
    "#d2a8ff", "#e3b341", "#f0883e", "#ff7b72", "#f778ba", "#0969da"
  ]
};

const themeModeBtns = document.querySelectorAll(".theme-mode-btn");
const densityModeBtns = document.querySelectorAll(".density-mode-btn");
const customColorsPanel = document.getElementById("customColorsPanel");
const targetTabBtns = document.querySelectorAll(".target-tab-btn");
const presetBaseBtns = document.querySelectorAll(".preset-base-btn");
const swatchGrid = document.getElementById("swatchGrid");
const hexPreviewBox = document.getElementById("hexPreviewBox");
const hexCustomInput = document.getElementById("hexCustomInput");
const btnApplyHex = document.getElementById("btnApplyHex");
const btnResetCustomColors = document.getElementById("btnResetCustomColors");
const customContrastWarning = document.getElementById("customContrastWarning");
const popupSeasonSelect = document.getElementById("popupSeasonSelect");
const chkPopupSeasonalLoader = document.getElementById("chkPopupSeasonalLoader");
const themeLoaderPreviewLabel = document.getElementById("themeLoaderPreviewLabel");
const btnTestSeasonalLoader = document.getElementById("btnTestSeasonalLoader");
const previewSeasonStage = document.getElementById("previewSeasonStage");
const previewSeasonMover = document.getElementById("previewSeasonMover");
const previewSeasonTarget = document.getElementById("previewSeasonTarget");
const previewBarFill = document.getElementById("previewBarFill");
let previewLoaderTimer = null;
let lastProgressPct = 0;

let activeColorProp = "bgDark";
let activePresetBase = "dark";
let lastPresetBaseOverride = null;
let lastSelectedPresetKey = "";
let currentThemeConfig = {
  mode: "dark",
  seasonMode: "auto",
  loaderAnimation: true,
  custom: {
    bgDark: "#0d1117",
    bgPanel: "#161b22",
    accent: "#58a6ff"
  }
};
globalThis.__brpGetPopupThemeConfig = () => currentThemeConfig;

function renderSwatchesForProp(prop) {
  activeColorProp = prop;
  targetTabBtns.forEach(b => b.classList.toggle("active", b.dataset.targetProp === prop));
  swatchGrid.replaceChildren();

  const currentVal = currentThemeConfig.custom?.[prop] || "#58a6ff";
  hexPreviewBox.style.backgroundColor = currentVal;
  hexCustomInput.value = currentVal;

  const list = SWATCH_PALETTES[prop] || SWATCH_PALETTES.accent;
  list.forEach(hex => {
    const div = document.createElement("button");
    div.type = "button";
    div.className = "color-swatch";
    div.style.backgroundColor = hex;
    div.title = hex;
    div.setAttribute("aria-label", `Color ${hex}`);
    if (hex.toLowerCase() === currentVal.toLowerCase()) {
      div.style.borderColor = "#ffffff";
    }
    div.addEventListener("click", () => {
      currentThemeConfig.custom[activeColorProp] = hex;
      saveAndApplyTheme("custom");
      renderSwatchesForProp(activeColorProp);
    });
    swatchGrid.appendChild(div);
  });
}

function applyThemeToDOM(themeConfig) {
  currentThemeConfig = {
    mode: themeConfig?.mode || "dark",
    seasonMode: themeConfig?.seasonMode || "auto",
    holidayRegion: normalizeHolidayRegionPref(themeConfig?.holidayRegion || "auto"),
    density: themeConfig?.density === "compact" ? "compact" : "standard",
    loaderAnimation: themeConfig?.loaderAnimation !== false,
    custom: themeConfig?.custom || { bgDark: "#0d1117", bgPanel: "#161b22", accent: "#58a6ff" }
  };
  if (popupHolidayRegionSelect) popupHolidayRegionSelect.value = currentThemeConfig.holidayRegion;
  if (chkPopupSeasonalLoader) {
    chkPopupSeasonalLoader.checked = currentThemeConfig.loaderAnimation !== false;
  }
  const mode = currentThemeConfig.mode;
  const seasonMode = currentThemeConfig.seasonMode;
  const root = document.documentElement;

  if (mode === "custom" && lastPresetBaseOverride === null) {
    activePresetBase = isLightColor(currentThemeConfig.custom?.bgDark || "#0d1117") ? "light" : "dark";
  }
  lastPresetBaseOverride = null;
  syncPresetBaseUI();

  themeModeBtns.forEach(btn => {
    btn.classList.toggle("primary", btn.dataset.theme === mode);
  });
  densityModeBtns.forEach(btn => {
    btn.classList.toggle("primary", btn.dataset.density === currentThemeConfig.density);
  });
  root.classList.toggle("brp-compact", currentThemeConfig.density === "compact");
  if (popupSeasonSelect) popupSeasonSelect.value = seasonMode;
  customColorsPanel.classList.toggle("hidden", mode !== "custom");

  const palette = resolveThemePalette(currentThemeConfig);
  if (mode === "custom") {
    renderSwatchesForProp(activeColorProp);
  }

  root.style.setProperty("--bg-dark", palette.bgDark);
  root.style.setProperty("--bg-panel", palette.bgPanel);
  root.style.setProperty("--bg-card", palette.bgCard);
  root.style.setProperty("--text-main", palette.textMain);
  root.style.setProperty("--text-muted", palette.textMuted);
  root.style.setProperty("--blue-accent", palette.accent);
  root.style.setProperty("--blue-hover", palette.hover);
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
  root.style.setProperty("--vault-own-accent", palette.vaultOwnAccent || palette.accent || "#00d4ff");
  const isLightScheme = palette.scheme === "light";
  const isDarkBtnTxt = /^#([0-5][0-9a-f]|000)/i.test(String(palette.btnText || ""));
  root.style.setProperty("--cal-sun", isLightScheme ? "#b45309" : "#fbbf24");
  root.style.setProperty("--cal-moon", isLightScheme ? "#1d4ed8" : "#7dd3fc");
  root.style.setProperty("--cal-sun-selected", isDarkBtnTxt ? "#92400e" : "#fde047");
  root.style.setProperty("--cal-moon-selected", isDarkBtnTxt ? "#1e3a8a" : "#ffffff");
  root.style.setProperty("color-scheme", palette.scheme);
  const seasonSpecForCss = resolveSeasonalLoaderSpec(currentThemeConfig);
  const animEnabled = currentThemeConfig.loaderAnimation !== false;
  root.classList.toggle("brp-no-anim", !animEnabled);
  root.style.setProperty("--season-accent", seasonSpecForCss?.trailAccent || palette.accent);
  root.style.setProperty(
    "--season-track",
    seasonSpecForCss?.trackGradient || `linear-gradient(90deg, ${palette.btnBg}, ${palette.accent}, ${palette.btnBg})`
  );
  updateSeasonalLoaderVisuals(lastProgressPct);
  updateThemeLoaderPreviewUI(42);
  if (!currentExtensionEnabled) renderSeasonalSleepIllustration();
  if (selectedCalendarISO) { setSelectedCalendarDate(selectedCalendarISO); }
  if (lastRenderedCheckinISO) { decorateCurrentStayDateWithHoliday(lastRenderedCheckinISO, lastRenderedCheckoutISO); }
  if (customContrastWarning) {
    const wcag = evaluateThemeContrastWCAG(currentThemeConfig);
    const lowContrast = wcag.isCustom && !wcag.pass;
    customContrastWarning.classList.toggle("hidden", !lowContrast);
    if (lowContrast) {
      const shownRatio = wcag.worstRatio.toFixed(2);
      customContrastWarning.textContent = wcag.mixedPolarity
        ? t(
            "lblCustomMixedWarn",
            `⚠️ Tema mixto (fondo oscuro con tarjetas claras o viceversa): reduce el contraste fuera de las tarjetas (${shownRatio}:1). Ajusta los colores en 🎨 Tema.`,
            { ratio: shownRatio }
          )
        : t(
            "lblCustomContrastWarn",
            `⚠️ Bajo contraste WCAG AA (${shownRatio}:1 < 4.5:1) en texto/acento. Ajusta el fondo o el acento para mejor legibilidad.`,
            { ratio: shownRatio }
          );
    }
  }
}

function positionSeasonalMover(stageEl, moverEl, targetEl, fillEl, pct, spec) {
  if (!stageEl || !moverEl || !targetEl || !fillEl) return;
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  if (!spec) {
    stageEl.classList.add("hidden");
    fillEl.style.background = "";
    fillEl.classList.remove("has-seasonal-trail");
    targetEl.classList.remove("is-arrived");
    return;
  }
  stageEl.classList.remove("hidden");

  // Renderizado direccional seguro: companion (sin giro) + glyph principal con flipX opcional (mira hacia la derecha)
  const renderSig = `${spec.id}|${spec.companion || ""}|${spec.mover}|${spec.flipX ? 1 : 0}`;
  if (moverEl.dataset.seasonSig !== renderSig) {
    moverEl.dataset.seasonSig = renderSig;
    moverEl.replaceChildren();
    if (spec.companion) {
      const compSpan = document.createElement("span");
      compSpan.className = "progress-season-companion";
      compSpan.textContent = spec.companion;
      moverEl.appendChild(compSpan);
    }
    const glyphSpan = document.createElement("span");
    glyphSpan.className = spec.flipX ? "progress-season-glyph is-flipped" : "progress-season-glyph";
    glyphSpan.textContent = spec.mover;
    moverEl.appendChild(glyphSpan);
  }

  targetEl.textContent = spec.target;
  // Limita el desplazamiento visual a 0%..84% para detenerse exactamente junto al destino fijo en el borde derecho
  const leftPct = Math.round((clamped * 0.84) * 10) / 10;
  moverEl.style.left = `${leftPct}%`;
  fillEl.style.background = spec.trackGradient || "";
  fillEl.classList.toggle("has-seasonal-trail", Boolean(spec.trackGradient));
  targetEl.classList.toggle("is-arrived", clamped >= 100);
}

function updateSeasonalLoaderVisuals(pct) {
  lastProgressPct = Math.max(0, Math.min(100, Number(pct) || 0));
  const spec = resolveSeasonalLoaderSpec(currentThemeConfig);
  positionSeasonalMover(progressSeasonStage, progressSeasonMover, progressSeasonTarget, progressBarFill, lastProgressPct, spec);
}

function updateThemeLoaderPreviewUI(pct = 42) {
  const spec = resolveSeasonalLoaderSpec(currentThemeConfig);
  if (previewBarFill) {
    previewBarFill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  }
  positionSeasonalMover(previewSeasonStage, previewSeasonMover, previewSeasonTarget, previewBarFill, pct, spec);
  if (themeLoaderPreviewLabel) {
    if (spec) {
      const uiLang = (document.documentElement.lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
      themeLoaderPreviewLabel.textContent = uiLang === "en" ? spec.labelEn : spec.labelEs;
    } else {
      themeLoaderPreviewLabel.textContent = t("seasonalLoaderClassic", "Barra clásica (sin animación de temporada)");
    }
  }
}

if (chkPopupSeasonalLoader) {
  chkPopupSeasonalLoader.addEventListener("change", async () => {
    currentThemeConfig.loaderAnimation = Boolean(chkPopupSeasonalLoader.checked);
    await safeStorageSet({ themeConfig: currentThemeConfig });
    applyThemeToDOM(currentThemeConfig);
  });
}

if (btnTestSeasonalLoader) {
  btnTestSeasonalLoader.addEventListener("click", () => {
    if (previewLoaderTimer) {
      clearInterval(previewLoaderTimer);
      previewLoaderTimer = null;
    }
    let simPct = 0;
    updateThemeLoaderPreviewUI(simPct);
    previewLoaderTimer = setInterval(() => {
      simPct += 10;
      if (simPct > 100) {
        clearInterval(previewLoaderTimer);
        previewLoaderTimer = null;
        return;
      }
      updateThemeLoaderPreviewUI(simPct);
    }, 170);
  });
}

async function saveAndApplyTheme(mode) {
  currentThemeConfig.mode = mode;
  await safeStorageSet({ themeConfig: currentThemeConfig });
  applyThemeToDOM(currentThemeConfig);
}

themeModeBtns.forEach(btn => {
  btn.addEventListener("click", () => saveAndApplyTheme(btn.dataset.theme));
});

densityModeBtns.forEach(btn => {
  btn.addEventListener("click", async () => {
    currentThemeConfig.density = btn.dataset.density === "compact" ? "compact" : "standard";
    await safeStorageSet({ themeConfig: currentThemeConfig });
    applyThemeToDOM(currentThemeConfig);
  });
});

if (popupHolidayRegionSelect) {
  popupHolidayRegionSelect.addEventListener("change", async () => {
    currentThemeConfig.holidayRegion = normalizeHolidayRegionPref(popupHolidayRegionSelect.value);
    await safeStorageSet({ themeConfig: currentThemeConfig });
    applyThemeToDOM(currentThemeConfig);
  });
}

if (popupSeasonSelect) {
  popupSeasonSelect.addEventListener("change", async () => {
    currentThemeConfig.seasonMode = popupSeasonSelect.value || "auto";
    await safeStorageSet({ themeConfig: currentThemeConfig });
    applyThemeToDOM(currentThemeConfig);
  });
}

function detectMatchingPresetKey(customCfg) {
  if (!customCfg || typeof CUSTOM_QUICK_PRESETS === "undefined") return "";
  const d = String(customCfg.bgDark || "").toLowerCase();
  const p = String(customCfg.bgPanel || "").toLowerCase();
  const a = String(customCfg.accent || "").toLowerCase();
  for (const baseName of ["dark", "light"]) {
    const group = CUSTOM_QUICK_PRESETS[baseName] || {};
    for (const [k, pal] of Object.entries(group)) {
      if (pal.bgDark.toLowerCase() === d && pal.bgPanel.toLowerCase() === p && pal.accent.toLowerCase() === a) {
        return k;
      }
    }
  }
  return "";
}

function syncPresetBaseUI() {
  presetBaseBtns.forEach(btn => {
    const isAct = btn.dataset.presetBase === activePresetBase;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-pressed", String(isAct));
  });
}

targetTabBtns.forEach(btn => {
  btn.addEventListener("click", () => renderSwatchesForProp(btn.dataset.targetProp));
});

presetBaseBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const nextBase = btn.dataset.presetBase === "light" ? "light" : "dark";
    activePresetBase = nextBase;
    syncPresetBaseUI();
    const matchedKey = detectMatchingPresetKey(currentThemeConfig.custom) || lastSelectedPresetKey;
    if (matchedKey && typeof CUSTOM_QUICK_PRESETS !== "undefined" && CUSTOM_QUICK_PRESETS[nextBase]?.[matchedKey]) {
      lastSelectedPresetKey = matchedKey;
      lastPresetBaseOverride = nextBase;
      currentThemeConfig.custom = Object.assign({}, CUSTOM_QUICK_PRESETS[nextBase][matchedKey]);
      saveAndApplyTheme("custom");
    }
  });
});

document.querySelectorAll(".preset-chip").forEach(chip => {
  chip.addEventListener("click", () => {
    const pKey = chip.dataset.presetKey || "radar";
    lastSelectedPresetKey = pKey;
    const presetObj = (typeof CUSTOM_QUICK_PRESETS !== "undefined" && CUSTOM_QUICK_PRESETS[activePresetBase]?.[pKey])
      ? CUSTOM_QUICK_PRESETS[activePresetBase][pKey]
      : { bgDark: chip.dataset.pdark, bgPanel: chip.dataset.ppanel, accent: chip.dataset.paccent };
    lastPresetBaseOverride = activePresetBase;
    currentThemeConfig.custom = Object.assign({}, presetObj);
    saveAndApplyTheme("custom");
  });
});

btnApplyHex.addEventListener("click", () => {
  const val = hexCustomInput.value.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
    currentThemeConfig.custom[activeColorProp] = val;
    saveAndApplyTheme("custom");
  }
});

btnResetCustomColors.addEventListener("click", () => {
  const radarFallback = (typeof CUSTOM_QUICK_PRESETS !== "undefined" && CUSTOM_QUICK_PRESETS[activePresetBase]?.radar)
    ? CUSTOM_QUICK_PRESETS[activePresetBase].radar
    : { bgDark: "#0d1117", bgPanel: "#161b22", accent: "#58a6ff" };
  lastSelectedPresetKey = "radar";
  lastPresetBaseOverride = activePresetBase;
  currentThemeConfig.custom = Object.assign({}, radarFallback);
  saveAndApplyTheme("custom");
});

// ==========================================
// 3. BÓVEDA LOCAL Y EXPORTACIÓN CON HUELLA DE INTEGRIDAD SHA-256
// ==========================================
const backupBanner = document.getElementById("backupBanner");
const backupBannerText = document.getElementById("backupBannerText");
const btnCloseBackupBanner = document.getElementById("btnCloseBackupBanner");
const vaultGroupCount = document.getElementById("vaultGroupCount");
const vaultTabCount = document.getElementById("vaultTabCount");
const vaultListContainer = document.getElementById("vaultListContainer");
let backupBannerHideTimer = null;

if (btnCloseBackupBanner) {
  btnCloseBackupBanner.addEventListener("click", () => {
    if (backupBannerHideTimer) {
      clearTimeout(backupBannerHideTimer);
      backupBannerHideTimer = null;
    }
    backupBanner.classList.add("hidden");
  });
}

const btnPopupQuickUndoVault = document.getElementById("btnPopupQuickUndoVault");
const propsUndoBanner = document.getElementById("propsUndoBanner");
const propsUndoBannerText = document.getElementById("propsUndoBannerText");
const btnPopupQuickUndoProp = document.getElementById("btnPopupQuickUndoProp");
let propsUndoHideTimer = null;

function showBackupBanner(type, text, showUndo = false) {
  if (backupBannerHideTimer) {
    clearTimeout(backupBannerHideTimer);
    backupBannerHideTimer = null;
  }
  backupBanner.className = `notify-banner ${type}`;
  if (backupBannerText) {
    backupBannerText.textContent = text;
  } else {
    backupBanner.textContent = text;
  }
  if (btnPopupQuickUndoVault) {
    btnPopupQuickUndoVault.classList.toggle("hidden", !showUndo);
  }
  backupBanner.classList.remove("hidden");
  if (type === "success") {
    backupBannerHideTimer = setTimeout(() => {
      backupBannerHideTimer = null;
      backupBanner.classList.add("hidden");
      if (btnPopupQuickUndoVault) btnPopupQuickUndoVault.classList.add("hidden");
    }, showUndo ? 8000 : 6000);
  }
}

function showPropsUndoBanner(propName) {
  if (!propsUndoBanner || !propsUndoBannerText) return;
  if (propsUndoHideTimer) {
    clearTimeout(propsUndoHideTimer);
    propsUndoHideTimer = null;
  }
  propsUndoBannerText.textContent = t("popupPropDeletedUndo", `🗑️ «${propName}» eliminado.`, { name: propName });
  if (btnPopupQuickUndoProp) btnPopupQuickUndoProp.classList.remove("hidden");
  propsUndoBanner.classList.remove("hidden");
  propsUndoHideTimer = setTimeout(() => {
    propsUndoHideTimer = null;
    propsUndoBanner.classList.add("hidden");
  }, 8000);
}

async function runPopupQuickUndo(origin) {
  const res = await browser.runtime.sendMessage({ action: "runUndoRedoSerialized", direction: "undo" })
    .catch(() => popAndRestoreLatestUndoSnapshot());
  if (!res || !res.ok) return;
  if (propsUndoBanner) propsUndoBanner.classList.add("hidden");
  if (btnPopupQuickUndoVault) btnPopupQuickUndoVault.classList.add("hidden");
  await refreshVaultListUI(false);
  await renderPopupPropsView();
  if (origin === "vault") {
    showBackupBanner("success", t("popupUndoRestored", "↩️ Acción revertida con éxito."), false);
  } else if (propsUndoBanner && propsUndoBannerText) {
    propsUndoBannerText.textContent = t("popupUndoRestored", "↩️ Acción revertida con éxito.");
    propsUndoBanner.classList.remove("hidden");
    if (btnPopupQuickUndoProp) btnPopupQuickUndoProp.classList.add("hidden");
    propsUndoHideTimer = setTimeout(() => {
      propsUndoBanner.classList.add("hidden");
      if (btnPopupQuickUndoProp) btnPopupQuickUndoProp.classList.remove("hidden");
    }, 3500);
  }
}

if (btnPopupQuickUndoVault) {
  btnPopupQuickUndoVault.addEventListener("click", () => runPopupQuickUndo("vault"));
}
if (btnPopupQuickUndoProp) {
  btnPopupQuickUndoProp.addEventListener("click", () => runPopupQuickUndo("prop"));
}

const dailyChecklistBar = document.getElementById("dailyChecklistBar");
const btnChecklistOpenGroups = document.getElementById("btnChecklistOpenGroups");
const btnControlJumpNextZone = document.getElementById("btnControlJumpNextZone");
const btnControlCopyDailyReport = document.getElementById("btnControlCopyDailyReport");
const dailyChecklistDonePill = document.getElementById("dailyChecklistDonePill");
const vaultTodayBar = document.getElementById("vaultTodayBar");
const vaultTodaySummaryTxt = document.getElementById("vaultTodaySummaryTxt");
const btnVaultJumpNextZone = document.getElementById("btnVaultJumpNextZone");
const btnVaultCopyDailyReport = document.getElementById("btnVaultCopyDailyReport");
let popupVaultTodayFilter = "all";
let cachedDailyChecklist = null;
let isJumpingNextZone = false;
const expandedInspectorPaxSet = new Set();

async function copyDailyZonesReport(triggerBtn = null, showInVaultBanner = false) {
  let cl = cachedDailyChecklist;
  if (!cl) {
    cl = await refreshDailyChecklistUI();
  }
  const text = buildDailyZonesReportText(cl, Date.now());
  if (!text) {
    if (showInVaultBanner) {
      showBackupBanner("info", t("msgDailyReportEmpty", "ℹ️ Aún no hay zonas trabajadas hoy para generar el informe."));
    }
    return;
  }
  try {
    await navigator.clipboard.writeText(text);
    if (triggerBtn) {
      const prevTxt = triggerBtn.textContent;
      triggerBtn.textContent = "✅";
      setTimeout(() => { triggerBtn.textContent = prevTxt; }, 1600);
    }
    const pendCnt = Number(cl?.pendingCount) || 0;
    if (showInVaultBanner) {
      showBackupBanner(
        "success",
        pendCnt > 0
          ? t("msgDailyReportCopiedWithPending", `✅ Informe diario copiado (${cl.workedCount} actualizadas, ${pendCnt} pendientes).`, { done: cl.workedCount, pending: pendCnt })
          : t("msgDailyReportCopied", `✅ Informe diario copiado (${cl.workedCount} zonas en orden alfabético).`, { count: cl.workedCount })
      );
    }
    recordPerfLog("INFO", "UI_CLICK", pendCnt > 0
      ? `Informe diario copiado (${cl.workedCount} actualizadas, ${pendCnt} pendientes).`
      : `Informe diario copiado (${cl.workedCount} zonas trabajadas hoy).`);
  } catch {
    if (showInVaultBanner) {
      showBackupBanner("error", t("errDailyReportCopy", "❌ No se pudo copiar el informe al portapapeles."));
    }
  }
}

async function refreshDailyChecklistUI(vaultOverride = null, statsOverride = null, planOverride = null) {
  let vault = vaultOverride;
  let stats = statsOverride;
  let plan = planOverride;
  if (vault === null || stats === null || plan === null) {
    const st = await browser.storage.local.get(["savedGroupsVault", WORK_STATS_KEY, DAILY_ZONE_PLAN_KEY]).catch(() => ({}));
    if (vault === null) vault = st?.savedGroupsVault || {};
    if (stats === null) stats = st?.[WORK_STATS_KEY] || null;
    if (plan === null) plan = st?.[DAILY_ZONE_PLAN_KEY] || null;
  }
  const activeZone = typeof getPopupActiveZoneName === "function" ? getPopupActiveZoneName() : "";
  const cl = computeTodayZonesChecklist(vault || {}, stats, Date.now(), activeZone, plan);
  cachedDailyChecklist = cl;

  if (dailyChecklistBar) {
    dailyChecklistBar.classList.toggle("hidden", cl.totalZones === 0);
  }
  if (btnChecklistOpenGroups) {
    if (cl.noPlanYet) {
      btnChecklistOpenGroups.textContent = t("dailyChecklistNoPlan", "📋 Hoy: sin plan");
      btnChecklistOpenGroups.title = t("dailyChecklistChooseTodayTitle", "Selecciona en Grupos qué zonas vas a trabajar hoy");
      btnChecklistOpenGroups.classList.remove("is-all-done");
    } else {
      btnChecklistOpenGroups.textContent = t(
        "dailyChecklistStat",
        `📋 Hoy: ${cl.workedCount}/${cl.plannedTotal}`,
        { done: cl.workedCount, total: cl.plannedTotal }
      );
      btnChecklistOpenGroups.title = t(
        "dailyChecklistStatTitle",
        `Progreso de zonas trabajadas hoy (${cl.workedCount} de ${cl.plannedTotal}). Clic para ver el checklist en Grupos.`,
        { done: cl.workedCount, total: cl.plannedTotal }
      );
      btnChecklistOpenGroups.classList.toggle("is-all-done", cl.allPlannedDone);
    }
  }
  const repTitle = t("btnCopyDailyReportIconTitle", `Copiar informe diario de zonas trabajadas hoy (${cl.workedCount})`, { count: cl.workedCount });
  if (btnControlCopyDailyReport) {
    btnControlCopyDailyReport.classList.toggle("hidden", cl.workedCount === 0);
    btnControlCopyDailyReport.title = repTitle;
    btnControlCopyDailyReport.setAttribute("aria-label", repTitle);
  }
  if (btnVaultCopyDailyReport) {
    btnVaultCopyDailyReport.classList.toggle("hidden", cl.workedCount === 0);
    btnVaultCopyDailyReport.textContent = t("btnCopyDailyReportShort", "📄 Informe");
    btnVaultCopyDailyReport.title = repTitle;
    btnVaultCopyDailyReport.setAttribute("aria-label", repTitle);
  }

  const curGid = Number(groupSelect?.value);
  const hasActiveOpen = Number.isInteger(curGid) && curGid >= 0 && !groupSelect?.disabled;
  if (btnControlJumpNextZone) {
    if (cl.nextPending) {
      btnControlJumpNextZone.classList.remove("hidden");
      btnControlJumpNextZone.textContent = t("dailyChecklistNextBtn", `⏭️ Sig: ${cl.nextPending.title}`, { zone: cl.nextPending.title });
      btnControlJumpNextZone.title = hasActiveOpen
        ? t("dailyChecklistNextTitle", `Abrir y enfocar la siguiente zona pendiente hoy («${cl.nextPending.title}») e hibernar el grupo actual a 0 RAM`, { zone: cl.nextPending.title })
        : t("dailyChecklistNextSimpleTitle", `Abrir y enfocar la siguiente zona pendiente hoy («${cl.nextPending.title}»)`, { zone: cl.nextPending.title });
      btnControlJumpNextZone.disabled = isSyncActive || isJumpingNextZone;
    } else if (cl.noPlanYet) {
      btnControlJumpNextZone.classList.remove("hidden");
      btnControlJumpNextZone.textContent = t("dailyChecklistChooseToday", "📋 Elegir hoy");
      btnControlJumpNextZone.title = t("dailyChecklistChooseTodayTitle", "Selecciona en Grupos qué zonas vas a trabajar hoy");
      btnControlJumpNextZone.disabled = isSyncActive || isJumpingNextZone;
    } else {
      btnControlJumpNextZone.classList.add("hidden");
    }
  }
  if (dailyChecklistDonePill) {
    if (cl.allPlannedDone) {
      dailyChecklistDonePill.classList.remove("hidden");
      dailyChecklistDonePill.textContent = t("dailyChecklistAllDone", "✅ 100% hoy");
      dailyChecklistDonePill.title = t("dailyChecklistAllDoneTitle", "Todas las zonas planificadas ya tienen actividad registrada hoy");
    } else if (cl.onlyActivePending) {
      dailyChecklistDonePill.classList.remove("hidden");
      dailyChecklistDonePill.textContent = t("dailyChecklistOnlyActive", "🎯 Última pendiente");
      dailyChecklistDonePill.title = t("dailyChecklistOnlyActiveTitle", "Esta es la única zona pendiente de revisar hoy");
    } else {
      dailyChecklistDonePill.classList.add("hidden");
    }
  }
  const emptyJumpBtn = document.getElementById("btnEmptyJumpNextZone");
  if (emptyJumpBtn) {
    if (cl.nextPending) {
      emptyJumpBtn.classList.remove("hidden");
      emptyJumpBtn.textContent = t(
        "btnEmptyJumpNextZone",
        `⏭️ Abrir pendiente: ${cl.nextPending.title} (${cl.workedCount}/${cl.plannedTotal})`,
        { zone: cl.nextPending.title, done: cl.workedCount, total: cl.plannedTotal }
      );
      emptyJumpBtn.title = t("dailyChecklistNextSimpleTitle", `Abrir y enfocar la siguiente zona pendiente hoy («${cl.nextPending.title}»)`, { zone: cl.nextPending.title });
      emptyJumpBtn.disabled = isSyncActive || isJumpingNextZone;
    } else if (cl.noPlanYet) {
      emptyJumpBtn.classList.remove("hidden");
      emptyJumpBtn.textContent = t(
        "btnEmptyChooseTodayZones",
        `📋 Elegir zonas de hoy (0/${cl.totalZones})`,
        { total: cl.totalZones }
      );
      emptyJumpBtn.title = t("dailyChecklistChooseTodayTitle", "Selecciona en Grupos qué zonas vas a trabajar hoy");
      emptyJumpBtn.disabled = isSyncActive || isJumpingNextZone;
    } else {
      emptyJumpBtn.classList.add("hidden");
    }
  }
  return cl;
}

async function runJumpToNextPendingZone(source = "control") {
  if (isSyncActive || isJumpingNextZone) return;
  let cl = cachedDailyChecklist;
  if (!cl) {
    cl = await refreshDailyChecklistUI();
  }
  if (!cl || !cl.nextPending) {
    if (cl && cl.noPlanYet) {
      activatePopupView("backupView");
      refreshVaultListUI(false);
    }
    return;
  }
  const next = cl.nextPending;
  const curGid = Number(groupSelect?.value);
  const hibernateGroupId = (source !== "empty" && Number.isInteger(curGid) && curGid >= 0 && !groupSelect?.disabled)
    ? curGid
    : null;

  isJumpingNextZone = true;
  if (btnControlJumpNextZone) btnControlJumpNextZone.disabled = true;
  if (btnVaultJumpNextZone) btnVaultJumpNextZone.disabled = true;
  const emptyJumpBtn = document.getElementById("btnEmptyJumpNextZone");
  if (emptyJumpBtn) emptyJumpBtn.disabled = true;

  if (source === "vault") {
    showBackupBanner("sync", t("bannerJumpingNextZone", `⏳ Abriendo siguiente zona pendiente («${next.title}»)...`, { zone: next.title }));
  }

  try {
    const r = await browser.runtime.sendMessage({
      action: "jumpToVaultGroup",
      groupKey: next.key,
      hibernateGroupId
    });
    if (r && r.ok) {
      await initPopupGroups(false);
      await refreshDailyChecklistUI();
      if (source === "vault") {
        await refreshVaultListUI(false);
        showBackupBanner("success", r.msg);
        activatePopupView("mainView");
      }
    } else {
      showBackupBanner("error", `❌ ${r?.error || formatUserFriendlyError(null)}`);
      if (source === "control" || source === "empty") {
        activatePopupView("backupView");
      }
    }
  } catch (err) {
    showBackupBanner("error", `❌ ${formatUserFriendlyError(err)}`);
  } finally {
    isJumpingNextZone = false;
    if (btnControlJumpNextZone) btnControlJumpNextZone.disabled = isSyncActive;
    if (btnVaultJumpNextZone) btnVaultJumpNextZone.disabled = isSyncActive;
    if (emptyJumpBtn) emptyJumpBtn.disabled = isSyncActive;
  }
}

if (btnChecklistOpenGroups) {
  btnChecklistOpenGroups.addEventListener("click", () => {
    activatePopupView("backupView");
    refreshVaultListUI(false);
  });
}
if (btnControlJumpNextZone) {
  btnControlJumpNextZone.addEventListener("click", () => runJumpToNextPendingZone("control"));
}
if (btnControlCopyDailyReport) {
  btnControlCopyDailyReport.addEventListener("click", () => copyDailyZonesReport(btnControlCopyDailyReport, false));
}
if (btnVaultJumpNextZone) {
  btnVaultJumpNextZone.addEventListener("click", () => runJumpToNextPendingZone("vault"));
}
if (btnVaultCopyDailyReport) {
  btnVaultCopyDailyReport.addEventListener("click", () => copyDailyZonesReport(btnVaultCopyDailyReport, true));
}
const btnVaultPlanAll = document.getElementById("btnVaultPlanAll");
const btnVaultPlanClear = document.getElementById("btnVaultPlanClear");
const btnVaultPlanPrev = document.getElementById("btnVaultPlanPrev");
let popupVaultRenderSeq = 0;
let isRefreshingPopupVault = false;
let cachedPopupVaultLiveMap = Object.create(null);

if (btnVaultPlanAll) {
  btnVaultPlanAll.addEventListener("click", async () => {
    const st = await browser.storage.local.get(["savedGroupsVault", DAILY_ZONE_PLAN_KEY]).catch(() => ({}));
    const allKeys = Object.keys(st?.savedGroupsVault || {});
    const nextPlan = setAllZonesInDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], allKeys, true, getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    await renderVaultListFromStorageCache();
  });
}
if (btnVaultPlanClear) {
  btnVaultPlanClear.addEventListener("click", async () => {
    const st = await browser.storage.local.get(DAILY_ZONE_PLAN_KEY).catch(() => ({}));
    const nextPlan = setAllZonesInDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], [], false, getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    await renderVaultListFromStorageCache();
  });
}
if (btnVaultPlanPrev) {
  btnVaultPlanPrev.addEventListener("click", async () => {
    const st = await browser.storage.local.get(["savedGroupsVault", DAILY_ZONE_PLAN_KEY]).catch(() => ({}));
    const allKeys = Object.keys(st?.savedGroupsVault || {});
    const nextPlan = repeatPreviousDailyPlan(st?.[DAILY_ZONE_PLAN_KEY], allKeys, getLocalDateKeyFromMs());
    await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
    await renderVaultListFromStorageCache();
  });
}
document.querySelectorAll(".vault-today-fbtn").forEach(btn => {
  btn.addEventListener("click", () => {
    popupVaultTodayFilter = btn.dataset.pvf || "all";
    document.querySelectorAll(".vault-today-fbtn").forEach(b => b.classList.toggle("active", b === btn));
    renderVaultListFromStorageCache();
  });
});

async function renderVaultListFromStorageCache() {
  const mySeq = ++popupVaultRenderSeq;
  const st = await browser.storage.local.get([
    "savedGroupsVault",
    "propertiesCatalog",
    WORK_STATS_KEY,
    DAILY_ZONE_PLAN_KEY
  ]).catch(() => ({}));
  if (mySeq !== popupVaultRenderSeq) return;
  const vault = st?.savedGroupsVault || {};
  const catalogItems = normalizePropertiesCatalog(st?.propertiesCatalog).items || [];
  const todayChecklist = await refreshDailyChecklistUI(
    vault,
    st?.[WORK_STATS_KEY] || null,
    st?.[DAILY_ZONE_PLAN_KEY] || null
  );
  if (mySeq !== popupVaultRenderSeq) return;
  renderPopupVaultRows(vault, cachedPopupVaultLiveMap, catalogItems, todayChecklist, false);
}

async function refreshVaultListUI(notifyUser = false) {
  const mySeq = ++popupVaultRenderSeq;
  isRefreshingPopupVault = true;
  if (notifyUser) {
    showBackupBanner("sync", t("bannerSyncingVault"));
  }

  try {
    const [res, catStored] = await Promise.all([
      browser.runtime.sendMessage({
        action: "captureOpenGroupsToVault",
        notifyBadge: notifyUser,
        pruneMissing: Boolean(notifyUser)
      }),
      browser.storage.local.get(["propertiesCatalog", WORK_STATS_KEY, DAILY_ZONE_PLAN_KEY])
    ]);
    if (mySeq !== popupVaultRenderSeq) return;

    if (!res || !res.ok) {
      const errMsg = res?.error || t("unknownError", "Desconocido");
      showBackupBanner("error", t("errVaultSync", `❌ Error al sincronizar bóveda: ${errMsg}`, { error: errMsg }));
      return;
    }

    const vault = res.vault || {};
    cachedPopupVaultLiveMap = res.liveMap || Object.create(null);
    const catalogItems = normalizePropertiesCatalog(catStored?.propertiesCatalog).items || [];
    const todayChecklist = await refreshDailyChecklistUI(
      vault,
      catStored?.[WORK_STATS_KEY] || null,
      catStored?.[DAILY_ZONE_PLAN_KEY] || null
    );
    if (mySeq !== popupVaultRenderSeq) return;
    renderPopupVaultRows(vault, cachedPopupVaultLiveMap, catalogItems, todayChecklist, notifyUser);
  } finally {
    if (mySeq === popupVaultRenderSeq) {
      isRefreshingPopupVault = false;
    }
  }
}

function renderPopupVaultRows(vault, liveMap, catalogItems, todayChecklist, notifyUser = false) {
  const entries = Object.entries(vault).sort((a, b) =>
    String(a[1].title || "").localeCompare(String(b[1].title || ""), "es", { sensitivity: "base" })
  );
  let totalTabs = 0;

  vaultListContainer.replaceChildren();

  if (entries.length === 0) {
    if (vaultTodayBar) vaultTodayBar.classList.add("hidden");
    vaultGroupCount.textContent = "0";
    vaultTabCount.textContent = "0";

    const emptyDiv = document.createElement("div");
    emptyDiv.className = "muted-note";
    emptyDiv.style.textAlign = "center";
    emptyDiv.style.padding = "12px";
    emptyDiv.textContent = t("vaultEmptyPopup");
    vaultListContainer.appendChild(emptyDiv);

    if (notifyUser) {
      showBackupBanner("error", t("bannerNoOpenBooking"));
    }
    return;
  }

  if (vaultTodayBar) {
    vaultTodayBar.classList.remove("hidden");
    if (vaultTodaySummaryTxt) {
      vaultTodaySummaryTxt.textContent = todayChecklist.noPlanYet
        ? t("dailyChecklistNoPlan", "📋 Hoy: sin plan")
        : t(
            "dailyChecklistStat",
            `📋 Hoy: ${todayChecklist.workedCount}/${todayChecklist.plannedTotal}`,
            { done: todayChecklist.workedCount, total: todayChecklist.plannedTotal }
          );
    }
    if (btnVaultPlanAll) btnVaultPlanAll.classList.toggle("hidden", todayChecklist.freeCount === 0);
    if (btnVaultPlanClear) btnVaultPlanClear.classList.toggle("hidden", todayChecklist.pendingCount === 0);
    if (btnVaultPlanPrev) btnVaultPlanPrev.classList.toggle("hidden", !(todayChecklist.hasPrevPlan && todayChecklist.plannedTotal === 0));
    const fCounts = {
      all: todayChecklist.totalZones,
      todo: todayChecklist.pendingCount,
      done: todayChecklist.workedCount,
      free: todayChecklist.freeCount
    };
    document.querySelectorAll(".vault-today-fbtn").forEach(btn => {
      const fKey = btn.dataset.pvf || "all";
      const i18nKey = btn.getAttribute("data-i18n");
      const baseTxt = i18nKey ? t(i18nKey, btn.textContent) : btn.textContent;
      btn.textContent = `${baseTxt} (${Object.hasOwn(fCounts, fKey) ? fCounts[fKey] : 0})`;
      btn.classList.toggle("active", fKey === popupVaultTodayFilter);
    });
    if (btnVaultJumpNextZone) {
      if (todayChecklist.nextPending) {
        btnVaultJumpNextZone.classList.remove("hidden");
        btnVaultJumpNextZone.textContent = t("vaultTodayJumpNextShort", "⏭️ Sig.");
        const curGid = Number(groupSelect?.value);
        const hasActiveOpen = Number.isInteger(curGid) && curGid >= 0 && !groupSelect?.disabled;
        btnVaultJumpNextZone.title = hasActiveOpen
          ? t("dailyChecklistNextTitle", `Abrir y enfocar la siguiente zona pendiente hoy («${todayChecklist.nextPending.title}») e hibernar el grupo actual a 0 RAM`, { zone: todayChecklist.nextPending.title })
          : t("dailyChecklistNextSimpleTitle", `Abrir y enfocar la siguiente zona pendiente hoy («${todayChecklist.nextPending.title}»)`, { zone: todayChecklist.nextPending.title });
        btnVaultJumpNextZone.disabled = isSyncActive || isJumpingNextZone;
      } else {
        btnVaultJumpNextZone.classList.add("hidden");
      }
    }
  }

  let renderedVaultRows = 0;

  entries.forEach(([key, grp]) => {
    const tabs = grp.tabs || [];
    const count = tabs.length;
    totalTabs += count;
    const todayInfo = Object.hasOwn(todayChecklist.byKey, key) ? todayChecklist.byKey[key] : null;
    const dailyStatus = todayInfo ? todayInfo.dailyStatus : "free";
    const isWorkedToday = dailyStatus === "done";
    if (popupVaultTodayFilter === "todo" && dailyStatus !== "pending") return;
    if (popupVaultTodayFilter === "done" && dailyStatus !== "done") return;
    if (popupVaultTodayFilter === "free" && dailyStatus !== "free") return;
    renderedVaultRows++;
    const dotColor = GROUP_COLOR_MAP[normalizeFirefoxColor(grp.color)] || "#58a6ff";

    const liveInfo = liveMap[key];
    const liveFps = new Set(liveInfo?.fingerprints || []);
    const missingCount = liveInfo
      ? tabs.filter(t => !liveFps.has(t.fingerprint || getTabFingerprint(t.url))).length
      : count;
    const isRestored = Boolean(liveInfo && missingCount === 0);
    const isPartial = Boolean(liveInfo && missingCount > 0);

    const row = document.createElement("div");
    row.className = "vault-item";

    const leftDiv = document.createElement("div");
    leftDiv.className = "vault-item-left";

    const dotSpan = document.createElement("span");
    dotSpan.className = "color-dot";
    dotSpan.style.backgroundColor = dotColor;

    const titleSpan = document.createElement("span");
    titleSpan.className = "vault-item-title";
    titleSpan.title = grp.title;
    titleSpan.textContent = grp.title;

    const countSpan = document.createElement("span");
    countSpan.className = "vault-item-count";
    countSpan.textContent = `${count}p`;
    countSpan.title = t(
      "vaultTabCountTitle",
      `${count} pestaña(s) de Booking.com guardada(s) en el grupo «${grp.title}»`,
      { count, zone: grp.title }
    );

    const ownCount = catalogItems.filter(
      it => normalizeTextAscii(it.zone) === normalizeTextAscii(grp.title)
    ).length;
    const ownSpan = document.createElement("span");
    ownSpan.className = `vault-item-own ${ownCount > 0 ? "has-own" : ""}`;
    ownSpan.textContent = `⭐ ${ownCount}`;
    ownSpan.title = ownCount > 0
      ? t(
          "vaultOwnPropsCountTitle",
          `${ownCount} alojamiento(s) propio(s) registrado(s) en «${grp.title}» (usados para comparar y copiar tarifas)`,
          { count: ownCount, zone: grp.title }
        )
      : t(
          "vaultOwnPropsZeroTitle",
          `0 alojamientos propios registrados en «${grp.title}». Agrégalos en ⭐ Propios para calcular tarifas.`,
          { zone: grp.title }
        );

    leftDiv.append(dotSpan, titleSpan, countSpan, ownSpan);

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "vault-item-actions";

    const todayBtn = document.createElement("button");
    todayBtn.type = "button";
    if (dailyStatus === "done") {
      todayBtn.className = "vault-today-pill is-done";
      todayBtn.textContent = t("vaultTodayBadgeDone", "✅ Hoy");
      todayBtn.title = t(
        "vaultTodayDoneTitle",
        `Trabajada hoy: ${todayInfo.searches} búsquedas · ${todayInfo.copies} copias · ${todayInfo.datesCount} fecha(s)`,
        { searches: todayInfo.searches, copies: todayInfo.copies, dates: todayInfo.datesCount }
      );
      todayBtn.disabled = true;
    } else {
      const isPend = dailyStatus === "pending";
      todayBtn.className = `vault-today-pill ${isPend ? "is-pending" : "is-free"}`;
      todayBtn.textContent = isPend
        ? t("vaultTodayBadgePending", "⏳ Pendiente")
        : t("vaultTodayBadgeFree", "➖ Libre");
      todayBtn.title = isPend
        ? t("vaultTodayToggleToFreeTitle", "Se trabajará hoy (en tu cola de pendientes). Haz clic para pasarla a «Libre».")
        : t("vaultTodayToggleToPendingTitle", "Libre hoy (no está en tu cola). Haz clic para marcarla como «Pendiente» y trabajarla hoy.");
      todayBtn.addEventListener("click", async () => {
        if (todayBtn.disabled) return;
        todayBtn.disabled = true;
        try {
          const stPlan = await browser.storage.local.get(DAILY_ZONE_PLAN_KEY).catch(() => ({}));
          const nextPlan = toggleZoneInDailyPlan(stPlan?.[DAILY_ZONE_PLAN_KEY], key, getLocalDateKeyFromMs());
          await safeStorageSet({ [DAILY_ZONE_PLAN_KEY]: nextPlan });
          await renderVaultListFromStorageCache();
        } finally {
          todayBtn.disabled = false;
        }
      });
    }
    actionsDiv.appendChild(todayBtn);

    const restBtn = document.createElement("button");
    restBtn.type = "button";
    if (isRestored) {
      restBtn.className = "mini-btn is-restored-btn";
      restBtn.textContent = t("vaultRestoreStatusOkBtn", "✓ Restaurado");
      restBtn.title = t("vaultRestoreDoneTitle", `Grupo completo en tu barra de Firefox (${count} pestañas). Haz clic para ver detalle o usa ⋯ → 📂 Abrir para desplegarlo.`, { total: count });
      restBtn.addEventListener("click", () => {
        showBackupBanner(
          "success",
          t("bannerVaultAlreadyRestoredInfo", `✅ Respaldo restaurado en Firefox: «${grp.title}» (${count} pestañas listas). Usa ⋯ → 📂 Abrir para desplegarlo.`, { title: grp.title, count })
        );
      });
    } else {
      restBtn.className = isPartial ? "mini-btn is-partial-rest btn-restore-one" : "mini-btn primary-rest btn-restore-one";
      restBtn.dataset.key = key;
      restBtn.textContent = isPartial
        ? t("vaultRestorePartialShort", `Restaurar +${missingCount}`, { count: missingCount })
        : t("btnRestoreShort", "Restaurar");
      restBtn.title = isPartial
        ? t("vaultRestorePartialTitle", `Faltan ${missingCount} de ${count} pestañas en tu grupo de Firefox. Haz clic para añadirlas en modo dormido (0 RAM).`, { missing: missingCount, total: count })
        : t("vaultRestorePendingTitle", `Crea este grupo (${count} pestañas) en la barra de Firefox en modo dormido (0 RAM), sin cargar páginas todavía.`, { total: count });
      restBtn.addEventListener("click", async () => {
        showBackupBanner("sync", t("bannerRestoringGroup"));
        const r = await browser.runtime.sendMessage({ action: "restoreSingleVaultGroup", groupKey: key });
        if (r && r.ok) {
          showBackupBanner("success", r.msg);
          await refreshVaultListUI(false);
          await initPopupGroups();
        } else {
          showBackupBanner("error", `❌ ${r?.error || formatUserFriendlyError(null)}`);
        }
      });
    }
    actionsDiv.appendChild(restBtn);

    const moreMenu = document.createElement("details");
    moreMenu.className = "row-more-menu";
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
    morePop.className = "row-more-pop";

    const openBtn = document.createElement("button");
    openBtn.type = "button";
    openBtn.className = "btn-open-one";
    openBtn.dataset.key = key;
    openBtn.title = t("titleOpenGroup");
    openBtn.textContent = t("btnOpenShort");
    openBtn.addEventListener("click", async () => {
      moreMenu.open = false;
      showBackupBanner("sync", t("bannerOpeningGroup"));
      const r = await browser.runtime.sendMessage({ action: "openSingleVaultGroup", groupKey: key });
      if (r && r.ok) {
        showBackupBanner("success", r.msg);
        await refreshVaultListUI(false);
        await initPopupGroups();
      } else {
        showBackupBanner("error", `❌ ${r?.error || formatUserFriendlyError(null)}`);
      }
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "is-danger btn-del-one";
    delBtn.dataset.key = key;
    delBtn.dataset.title = grp.title;
    delBtn.title = t("titleDeleteGroup");
    delBtn.setAttribute("aria-label", `${t("titleDeleteGroup")}: ${grp.title}`);
    delBtn.textContent = t("btnDeleteShort", "🗑️ Eliminar");
    delBtn.addEventListener("click", () => {
      moreMenu.open = false;
      const gTitle = grp.title || key;
      askPopupConfirmation(
        t("confirmDeleteTitle"),
        t("confirmDeleteGroupDesc", "", { title: gTitle }),
        async () => {
          const wr = await browser.runtime.sendMessage({
            action: "vaultMutateBatch",
            op: "deleteKey",
            groupKey: key,
            undoSpec: { key: "undoReasonDeleteGroup", vars: { title: gTitle }, fallback: `Eliminar grupo "${gTitle}"` }
          }).catch(() => null);
          if (!wr || !wr.ok) {
            showBackupBanner("error", `❌ ${wr?.error || formatUserFriendlyError(null)}`);
            return;
          }
          await refreshVaultListUI(false);
          showBackupBanner("success", t("msgGroupDeleted", "", { title: gTitle }), true);
        }
      );
    });

    morePop.append(openBtn, delBtn);
    moreMenu.append(moreSum, morePop);
    actionsDiv.appendChild(moreMenu);
    row.append(leftDiv, actionsDiv);
    vaultListContainer.appendChild(row);
  });

  if (renderedVaultRows === 0) {
    const noMatchDiv = document.createElement("div");
    noMatchDiv.className = "muted-note";
    noMatchDiv.style.textAlign = "center";
    noMatchDiv.style.padding = "12px";
    noMatchDiv.textContent = t("vaultTodayFilterEmpty", "No hay zonas en esta vista del checklist diario.");
    vaultListContainer.appendChild(noMatchDiv);
  }

  vaultGroupCount.textContent = String(entries.length);
  vaultTabCount.textContent = String(totalTabs);

  if (notifyUser) {
    showBackupBanner(
      "success",
      t("bannerVaultUpdated", "", { count: entries.length, tabs: totalTabs, time: getTimeHHMMSS() })
    );
  }
}

document.getElementById("btnOpenFullManager").addEventListener("click", () => {
  openOrFocusExtensionPage("manager.html").finally(() => window.close());
});

document.getElementById("btnCaptureOpen").addEventListener("click", () => {
  refreshVaultListUI(true);
});

document.getElementById("btnExportJson").addEventListener("click", async () => {
  try {
    showBackupBanner("sync", t("bannerExportingJson"));
    await refreshVaultListUI(false);
    const stored = await browser.storage.local.get(["savedGroupsVault", "propertiesCatalog"]);
    const vault = stored.savedGroupsVault || {};
    const groupsArray = sortGroupsAlphabetically(Object.values(vault)).map(g => ({
      ...g,
      color: normalizeFirefoxColor(g.color),
      tabs: Array.isArray(g.tabs)
        ? g.tabs.map(tab => ({ ...tab, url: cleanBookingUrlParams(tab?.url || "") })).filter(tab => Boolean(tab.url))
        : []
    }));
    const chkPopupNoRates = document.getElementById("chkPopupExportNoRates");
    const isTemplateOnly = Boolean(chkPopupNoRates && chkPopupNoRates.checked);
    const rawCatalogObj = normalizePropertiesCatalog(stored.propertiesCatalog);
    const catalogObj = isTemplateOnly ? stripRatesFromCatalogForTemplate(rawCatalogObj) : rawCatalogObj;

    if (groupsArray.length === 0 && catalogObj.items.length === 0 && catalogObj.keywords.length === 0) {
      await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" });
      showBackupBanner("error", t("bannerExportEmpty"));
      return;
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
    const payload = {
      ...basePayload,
      integrity: sha256Hash ? { algorithm: "SHA-256", scope: BACKUP_INTEGRITY_SCOPE_V2, hash: sha256Hash } : undefined
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `priceradar-pro-grupos${isTemplateOnly ? "-plantilla" : ""}-${getTodayISO()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    await safeStorageSet({ lastBackupExportAt: Date.now() });
    await refreshPopupBackupReminder();

    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "OK" });
    showBackupBanner(
      "success",
      t("bannerExportDone", "", { count: groupsArray.length, time: getTimeHHMMSS() })
    );
  } catch (err) {
    await browser.runtime.sendMessage({ action: "notifyBadgeStatus", statusType: "ERR" }).catch(() => {});
    recordPerfLog("ERR", "JSON_EXPORT", `Error al exportar .JSON (Popup): ${err.message}`);
    showBackupBanner("error", `❌ ${formatUserFriendlyError(err, "errExportJsonShort", "No se pudo exportar la copia de seguridad.")}`);
  }
});

// ==========================================
// 4. CONTROL PRINCIPAL, RESALTADO DE BLOQUE ACTIVO E IGUALADOR
// ==========================================
function updateZoneRuleEditorLockState() {
  const blocked = Boolean(isPopupSyncLocked || hasLoadingTabsInActiveGroup);
  if (btnTogglePopupZoneRule) {
    btnTogglePopupZoneRule.disabled = blocked;
    btnTogglePopupZoneRule.title = blocked
      ? t("popupRuleLockedCascadeNotice", "⏳ Espera a que terminen de cargar las pestañas para modificar las reglas.")
      : t("popupZoneRuleEditTitle", "Editar regla global de competencia de esta zona sin salir del Popup");
  }
  if (popupZoneRuleSyncLockNotice) {
    popupZoneRuleSyncLockNotice.classList.toggle("hidden", !blocked);
  }
  const controls = [
    btnPopupZoneRuleSave,
    btnPopupZoneRuleReset,
    popupZoneRankSelect,
    popupZoneMarginInput,
    popupZoneMarginMode2NSelect,
    popupZoneOrigPriceSelect,
    popupZoneNearbyRadiusSelect,
    popupZoneCustomMarginsInput,
    popupZoneCascadeStepInput,
    popupZoneRuleClearExcChk
  ];
  controls.forEach(el => {
    if (el) el.disabled = blocked;
  });
  if (popupZoneRuleEditor) {
    popupZoneRuleEditor.querySelectorAll("button").forEach(btn => {
      btn.disabled = blocked;
    });
  }
}

function lockUI(isLocked) {
  isPopupSyncLocked = Boolean(isLocked);
  if (isLocked && domCalendarPanel && !domCalendarPanel.classList.contains("hidden")) {
    setDomCalendarOpen(false);
  }
  mainActionButtons.forEach(btn => btn.disabled = isLocked);
  groupSelect.disabled = isLocked;
  btnToggleDomCal.disabled = isLocked;
  btnEqualizeTabs.disabled = isLocked;
  if (btnUnifyDestination) btnUnifyDestination.disabled = isLocked;
  if (btnFixOccupancyReorder) btnFixOccupancyReorder.disabled = isLocked;
  if (btnFixOccupancyComplete) btnFixOccupancyComplete.disabled = isLocked;
  if (btnFixOccupancyConvert) btnFixOccupancyConvert.disabled = isLocked;
  if (btnFixOccupancyClose) btnFixOccupancyClose.disabled = isLocked;
  if (btnWakeGroup) btnWakeGroup.disabled = isLocked;
  if (document.body) document.body.classList.toggle("is-syncing", Boolean(isLocked));
  if (btnRefreshGroup) {
    btnRefreshGroup.disabled = isLocked;
    const prevLocked = btnRefreshGroup.dataset.wasLocked === "1";
    const nextLocked = Boolean(isLocked);
    btnRefreshGroup.dataset.wasLocked = nextLocked ? "1" : "0";
    if (nextLocked && !prevLocked) {
      btnRefreshGroup.classList.remove("is-spin-end", "is-spin-start");
      void btnRefreshGroup.offsetWidth;
      btnRefreshGroup.classList.add("is-spin-start");
      setTimeout(() => btnRefreshGroup.classList.remove("is-spin-start"), 520);
    } else if (!nextLocked && prevLocked) {
      btnRefreshGroup.classList.remove("is-spin-start", "is-spin-end");
      void btnRefreshGroup.offsetWidth;
      btnRefreshGroup.classList.add("is-spin-end");
      setTimeout(() => btnRefreshGroup.classList.remove("is-spin-end"), 420);
    }
  }
  if (btnLoadDerivedTabs) btnLoadDerivedTabs.disabled = isLocked;
  if (btnCopyGroupPrices) btnCopyGroupPrices.disabled = isLocked || !copyPricesReadyState;
  if (btnCopyGroupPricesDay2) btnCopyGroupPricesDay2.disabled = isLocked || !copyPricesReadyState;
  if (btnReloadPendingTabs) btnReloadPendingTabs.disabled = isLocked;
  if (btnGoToday) btnGoToday.disabled = isLocked;
  if (btnAddZonePropShortcut) btnAddZonePropShortcut.disabled = isLocked;
  if (btnMergeDupGroups) btnMergeDupGroups.disabled = isLocked;
  if (btnExcessPaxClose) btnExcessPaxClose.disabled = isLocked;
  if (btnPopupMaxPaxUpgrade) btnPopupMaxPaxUpgrade.disabled = isLocked;
  if (btnEqualizeFilters) btnEqualizeFilters.disabled = isLocked;
  if (btnMarkSuggestedOwn) btnMarkSuggestedOwn.disabled = isLocked;
  if (btnControlJumpNextZone) btnControlJumpNextZone.disabled = isLocked || isJumpingNextZone;
  if (btnVaultJumpNextZone) btnVaultJumpNextZone.disabled = isLocked || isJumpingNextZone;
  updateZoneRuleEditorLockState();
}

function updateActiveBlockHighlight(checkinIso, checkoutIso) {
  blockModeButtons.forEach(btn => {
    btn.classList.remove("active-block", "is-block-inactive");
    btn.setAttribute("aria-pressed", "false");
  });
  const btn1N = document.getElementById("btnJumpDate");
  const btn2N = document.getElementById("btnJumpDate2N");
  if (!checkinIso || !checkoutIso) {
    if (btn1N) { btn1N.classList.add("primary"); btn1N.classList.remove("is-stay-inactive"); btn1N.setAttribute("aria-pressed", "true"); }
    if (btn2N) { btn2N.classList.remove("primary", "is-stay-inactive"); btn2N.setAttribute("aria-pressed", "false"); }
    return;
  }

  const [y1, m1, d1] = checkinIso.split("-").map(Number);
  const [y2, m2, d2] = checkoutIso.split("-").map(Number);
  const diffDays = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);

  if (btn1N && btn2N) {
    const is2N = diffDays === 2;
    btn1N.classList.toggle("primary", !is2N);
    btn1N.classList.toggle("is-stay-inactive", is2N);
    btn1N.setAttribute("aria-pressed", String(!is2N));
    btn2N.classList.toggle("primary", is2N);
    btn2N.classList.toggle("is-stay-inactive", !is2N);
    btn2N.setAttribute("aria-pressed", String(is2N));
  }

  if (diffDays === 2) {
    const dayOfWeek = new Date(Date.UTC(y1, m1 - 1, d1)).getUTCDay();
    const activeBtn = document.querySelector(`[data-mode="block-${dayOfWeek}"]`);
    if (activeBtn) {
      activeBtn.classList.add("active-block");
      activeBtn.setAttribute("aria-pressed", "true");
      blockModeButtons.forEach(btn => {
        if (btn !== activeBtn) btn.classList.add("is-block-inactive");
      });
    }
  }
}

let syncStateWatchdogTimer = null;
let latestSyncStateSnapshot = null;
let progressCreepTimer = null;
let syncTargetProgressPct = 0;
let syncCreepCapPct = 0;
let visualProgressPct = 0;
let lastRenderedSyncStartedAt = 0;
let isSyncPhaseCooldown = false;
const progressBarBgEl = progressContainer ? progressContainer.querySelector(".progress-bar-bg") : null;

function isPopupMotionReduced() {
  const noAnim = Boolean(document.documentElement && document.documentElement.classList.contains("brp-no-anim"));
  const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  return noAnim || reduced;
}

function clearProgressCreep() {
  if (progressCreepTimer) {
    clearInterval(progressCreepTimer);
    progressCreepTimer = null;
  }
}

function clearSyncWatchdog() {
  if (syncStateWatchdogTimer) {
    clearTimeout(syncStateWatchdogTimer);
    syncStateWatchdogTimer = null;
  }
}

function scheduleSyncWatchdog() {
  clearSyncWatchdog();
  syncStateWatchdogTimer = setTimeout(async () => {
    syncStateWatchdogTimer = null;
    if (!isSyncActive) return;
    const st = await browser.runtime.sendMessage({ action: "getLiveOperationStatus" }).catch(() => null);
    if (st && st.ok && !st.locked) {
      // Background ya finalizó pero el Popup perdió el evento: auto-rescate inmediato
      const res = await browser.runtime.sendMessage({ action: "stopProcess" }).catch(() => null);
      renderProgressState({ active: false, current: 0, total: 0, msg: res?.msg || t("statusReady", "Listo para sincronizar") });
    } else if (isSyncActive) {
      scheduleSyncWatchdog();
    }
  }, 4500);
}

window.addEventListener("pagehide", () => {
  clearSyncWatchdog();
  clearProgressCreep();
  if (typeof previewLoaderTimer !== "undefined" && previewLoaderTimer) {
    clearInterval(previewLoaderTimer);
    previewLoaderTimer = null;
  }
});

function renderProgressState(syncState) {
  if (!syncState) return;
  latestSyncStateSnapshot = syncState;

  if (syncState.active) {
    const wasSyncActive = isSyncActive;
    isSyncActive = true;
    if (statusDiv) statusDiv.classList.remove("is-booting");
    if (currentExtensionEnabled) {
      if (emptyControlPanel) emptyControlPanel.classList.add("hidden");
      if (controlActiveBody) controlActiveBody.classList.remove("hidden");
    }
    syncHealthBar.classList.add("hidden");
    if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
    if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    lockUI(true);
    if (copyPricesBar) copyPricesBar.classList.add("hidden");
    if (copyPricesPreviewBox) copyPricesPreviewBox.classList.add("hidden");
    progressContainer.classList.remove("hidden");
    if (!wasSyncActive) {
      const ctlBody = document.getElementById("controlActiveBody");
      if (ctlBody) ctlBody.scrollTop = 0;
    }
    statusDiv.classList.add("hidden");

    const current = syncState.current || 0;
    const total = syncState.total || 1;
    const startedAtVal = Number(syncState.startedAt || 0);
    const serverPct = typeof syncState.pct === "number"
      ? Math.max(0, Math.min(96, Math.round(syncState.pct)))
      : Math.min(96, Math.round((current / total) * 100));
    const isFreshStart = (startedAtVal > 0 && startedAtVal !== lastRenderedSyncStartedAt) ||
      (!wasSyncActive) ||
      (current === 0 && serverPct === 0 && syncTargetProgressPct > 0 && syncState.phase === "loading");
    if (isFreshStart) {
      lastRenderedSyncStartedAt = startedAtVal;
      syncTargetProgressPct = 0;
      syncCreepCapPct = 0;
      visualProgressPct = 0;
    }

    isSyncPhaseCooldown = syncState.phase === "cooldown";
    syncTargetProgressPct = Math.max(syncTargetProgressPct, serverPct);
    syncCreepCapPct = isSyncPhaseCooldown
      ? syncTargetProgressPct
      : Math.min(95, Math.max(syncTargetProgressPct, syncTargetProgressPct + Math.round((100 / Math.max(1, total)) * 0.55)));
    if (visualProgressPct < syncTargetProgressPct || isPopupMotionReduced()) {
      visualProgressPct = syncTargetProgressPct;
    }

    const etaTag = typeof syncState.etaSec === "number" && syncState.etaSec > 0 ? ` (~${syncState.etaSec} s)` : "";
    if (isSyncPhaseCooldown && syncState.msg) {
      progressText.textContent = `${syncState.msg}${etaTag}`;
    } else {
      progressText.textContent = syncState.opLabel
        ? t("progressUpdatingNamed", `${syncState.opLabel} (${current}/${total})${etaTag}`, { op: syncState.opLabel, current, total, eta: etaTag })
        : t("progressUpdating", `⏳ ${current}/${total}${etaTag}`, { current, total, eta: etaTag });
    }
    const roundedPct = Math.round(visualProgressPct);
    progressPercent.textContent = `${roundedPct}%`;
    if (progressBarBgEl) progressBarBgEl.setAttribute("aria-valuenow", String(roundedPct));
    if (progressSlowNetHint) progressSlowNetHint.classList.toggle("hidden", !Boolean(syncState.slowNet));
    scheduleSyncWatchdog();
    progressBarFill.classList.toggle("is-active-sync", !isSyncPhaseCooldown);
    progressBarFill.style.width = `${visualProgressPct}%`;
    updateSeasonalLoaderVisuals(visualProgressPct);

    if (isPopupMotionReduced() || isSyncPhaseCooldown) {
      clearProgressCreep();
    } else if (!progressCreepTimer) {
      progressCreepTimer = setInterval(() => {
        if (!isSyncActive || isSyncPhaseCooldown || isPopupMotionReduced()) {
          clearProgressCreep();
          return;
        }
        if (visualProgressPct < syncCreepCapPct) {
          visualProgressPct = Math.min(syncCreepCapPct, Math.round((visualProgressPct + 0.5) * 10) / 10);
          const curRounded = Math.round(visualProgressPct);
          progressPercent.textContent = `${curRounded}%`;
          if (progressBarBgEl) progressBarBgEl.setAttribute("aria-valuenow", String(curRounded));
          progressBarFill.style.width = `${visualProgressPct}%`;
          updateSeasonalLoaderVisuals(visualProgressPct);
        }
      }, 400);
    }
  } else {
    clearSyncWatchdog();
    clearProgressCreep();
    lastRenderedSyncStartedAt = 0;
    isSyncPhaseCooldown = false;
    syncTargetProgressPct = 0;
    syncCreepCapPct = 0;
    visualProgressPct = 0;
    progressBarFill.classList.remove("is-active-sync");
    if (progressSlowNetHint) progressSlowNetHint.classList.add("hidden");
    if (progressBarBgEl) progressBarBgEl.setAttribute("aria-valuenow", "0");
    isSyncActive = false;
    lockUI(false);
    progressContainer.classList.add("hidden");
    statusDiv.classList.remove("is-booting");
    statusDiv.classList.remove("hidden");
    if (syncState.msg) {
      statusDiv.textContent = syncState.msg;
    }
    if (!Number.isNaN(Number(groupSelect.value))) {
      if (copyPricesBar) copyPricesBar.classList.remove("hidden");
      syncGroupDatePreview(Number(groupSelect.value));
    }
  }
}

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.syncState) {
    renderProgressState(changes.syncState.newValue);
  }
  if (area === "local" && changes.propertiesCatalog) {
    renderPopupPropsView();
    const bView = document.getElementById("backupView");
    if (bView && !bView.classList.contains("hidden") && !isRefreshingPopupVault && !document.querySelector("details.row-more-menu[open]")) {
      renderVaultListFromStorageCache();
    }
  }
  if (area === "local" && (changes[WORK_STATS_KEY] || changes.savedGroupsVault || changes[DAILY_ZONE_PLAN_KEY])) {
    refreshDailyChecklistUI();
    const bView = document.getElementById("backupView");
    if (bView && !bView.classList.contains("hidden") && !isRefreshingPopupVault && !document.querySelector("details.row-more-menu[open]")) {
      renderVaultListFromStorageCache();
    }
  }
  if (area === "session" && changes.brpSessionTabTelemetry) {
    if (sessionCopyRefreshTimer) clearTimeout(sessionCopyRefreshTimer);
    sessionCopyRefreshTimer = setTimeout(() => {
      const gid = Number(groupSelect.value);
      if (!Number.isNaN(gid) && !isSyncActive) {
        refreshCopyPricesButtonState(gid);
      }
    }, 180);
  }
  if (area === "session" && changes.brpSessionAvailCache) {
    if (sessionCopyRefreshTimer) clearTimeout(sessionCopyRefreshTimer);
    sessionCopyRefreshTimer = setTimeout(() => {
      const gid = Number(groupSelect.value);
      if (!Number.isNaN(gid) && !isSyncActive) {
        syncGroupDatePreview(gid);
      }
    }, 220);
  }
});

function updateLiveTabStateUI(bookingTabs, derivedSkippedCount = 0, ignoredSkippedCount = 0) {
  const total = bookingTabs.length;
  const suspendedCount = bookingTabs.filter(t => t.discarded).length;
  const loadingCount = bookingTabs.filter(t => !t.discarded && t.status === "loading").length;
  const readyCount = Math.max(0, total - suspendedCount - loadingCount);

  if (liveGroupStateBadge) {
    liveGroupStateBadge.className = "live-state-pill";
    if (total === 0) {
      liveGroupStateBadge.textContent = t("stateNoTabs");
    } else if (loadingCount > 0) {
      liveGroupStateBadge.classList.add("st-loading");
      liveGroupStateBadge.textContent = t("stateLoading", "", { loading: loadingCount, total });
    } else if (suspendedCount > 0) {
      liveGroupStateBadge.textContent = t("stateSuspended", "", { count: suspendedCount });
    } else {
      liveGroupStateBadge.classList.add("st-ready");
      if (derivedSkippedCount > 0 && ignoredSkippedCount > 0) {
        liveGroupStateBadge.textContent = t(
          "stateReadyDerivedIgnored",
          `✅ ${readyCount} listas (+${derivedSkippedCount} calc. · 🚫 ${ignoredSkippedCount})`,
          { ready: readyCount, derived: derivedSkippedCount, ignored: ignoredSkippedCount }
        );
      } else if (derivedSkippedCount > 0) {
        liveGroupStateBadge.textContent = t("stateReadyDerived", `✅ ${readyCount} listas (+${derivedSkippedCount} calc.)`, { ready: readyCount, derived: derivedSkippedCount });
      } else if (ignoredSkippedCount > 0) {
        liveGroupStateBadge.textContent = t("stateReadyIgnored", `✅ ${readyCount} listas (🚫 ${ignoredSkippedCount} ign.)`, { ready: readyCount, ignored: ignoredSkippedCount });
      } else {
        liveGroupStateBadge.textContent = readyCount === 1
          ? t("stateReadySingle", "✅ 1 lista", { count: readyCount })
          : t("stateReady", "", { count: readyCount });
      }
    }
  }

  if (btnWakeGroup) {
    btnWakeGroup.classList.toggle("hidden", suspendedCount === 0);
    btnWakeGroup.textContent = t("btnWake", "", { count: suspendedCount });
  }
  if (btnRefreshGroup) {
    btnRefreshGroup.classList.toggle("hidden", total === 0);
  }
  hasLoadingTabsInActiveGroup = loadingCount > 0;
  updateZoneRuleEditorLockState();

  return { total, suspendedCount, loadingCount, readyCount };
}

let cachedDupGroupsInfo = null;
let cachedDupGroupsInfoMs = 0;

async function syncGroupDatePreview(groupId) {
  if (Number.isNaN(groupId)) return null;
  const mySeq = ++previewRequestSeq;

  safeStorageSet({ selectedGroupId: groupId }).catch(() => {});
  browser.runtime.sendMessage({ action: "refreshBadge", groupId }).catch(() => {});

  const needDupCheck = Boolean(dupGroupsAlertBar && dupGroupsAlertText && !isSyncActive);
  const nowMsDup = Date.now();
  const useDupCache = needDupCheck && cachedDupGroupsInfo && (nowMsDup - cachedDupGroupsInfoMs < 4000);
  const needLiveSummary = Boolean(availabilityStatusBar && availabilityStatusText && !isSyncActive);
  const queryPromise = (() => {
    const tQuery0 = performance.now();
    return browser.tabs.query({ groupId })
      .then(res => ({ ok: true, tabs: res, ms: performance.now() - tQuery0 }))
      .catch(() => ({ ok: false, tabs: [], ms: performance.now() - tQuery0 }));
  })();
  const [queryRes, batchedStore, prefetchedDupRes, prefetchedLiveSummary] = await Promise.all([
    queryPromise,
    browser.storage.local.get(["propertiesCatalog", "zoneCountryCache", "savedGroupsVault", "keptExcessPaxMap"]).catch(() => ({})),
    needDupCheck
      ? (useDupCache
          ? Promise.resolve(cachedDupGroupsInfo)
          : browser.runtime.sendMessage({ action: "getDuplicateOpenGroupsInfo" }).then(r => {
              if (r && r.ok) {
                cachedDupGroupsInfo = r;
                cachedDupGroupsInfoMs = Date.now();
              }
              return r;
            }).catch(() => null))
      : Promise.resolve(null),
    needLiveSummary ? browser.runtime.sendMessage({ action: "getGroupLiveStatusSummary", groupId }).catch(() => null) : Promise.resolve(null)
  ]);
  if (mySeq !== previewRequestSeq) return null;
  const tabs = Array.isArray(queryRes?.tabs) ? queryRes.tabs : [];
  if (queryRes && queryRes.ms > 600) {
    recordPerfLog("WARN", "IPC_WARN", `Firefox demoró ${Math.round(queryRes.ms)} ms en consultar pestañas del grupo #${groupId} (alta carga en navegador).`, queryRes.ms);
  }

  tabs.sort((a, b) => a.index - b.index);

  const bookingTabs = tabs.filter(t => t.url && isValidBookingUrl(t.url));
  tabCountLabel.textContent = bookingTabs.length;

  const earlyCat = normalizePropertiesCatalog(batchedStore?.propertiesCatalog);
  const activeZoneNow = getPopupActiveZoneName();
  const activeMinCompPax = resolveZoneMinCompetitivePax(earlyCat, activeZoneNow);
  const activeIgnoredPaxSet = new Set(resolveZoneIgnoredPax(earlyCat, activeZoneNow));

  // H10: Particionar pestañas activas, derivadas (< minCompPax) e ignoradas por separado
  const activeBookingTabs = [];
  const derivedBookingTabs = [];
  const ignoredBookingTabs = [];
  for (const t of bookingTabs) {
    let a = NaN;
    try {
      a = Number(new URL(t.url).searchParams.get("group_adults"));
    } catch {}
    if (Number.isInteger(a) && activeIgnoredPaxSet.has(a)) {
      ignoredBookingTabs.push(t);
    } else if (activeMinCompPax > 2 && Number.isInteger(a) && a < activeMinCompPax) {
      derivedBookingTabs.push(t);
    } else {
      activeBookingTabs.push(t);
    }
  }
  const hasExplicitActive = activeBookingTabs.length > 0;
  const effectiveActiveTabs = hasExplicitActive
    ? activeBookingTabs
    : (derivedBookingTabs.length > 0 ? derivedBookingTabs : bookingTabs);
  const effectiveDerivedTabs = hasExplicitActive ? derivedBookingTabs : [];
  const derivedAdultsSet = new Set();
  for (const dt of effectiveDerivedTabs) {
    try {
      const da = Number(new URL(dt.url).searchParams.get("group_adults"));
      if (Number.isInteger(da) && da >= 2 && da <= 30) derivedAdultsSet.add(da);
    } catch {}
  }
  lastDerivedAdultsList = Array.from(derivedAdultsSet).sort((a, b) => b - a);
  lastDerivedTabsCount = effectiveDerivedTabs.length;
  lastIgnoredTabsCount = (hasExplicitActive || derivedBookingTabs.length > 0) ? ignoredBookingTabs.length : 0;

  const stateBreakdown = updateLiveTabStateUI(effectiveActiveTabs, lastDerivedTabsCount, lastIgnoredTabsCount);

  if (effectiveActiveTabs.length > 0) {
    const leadUrl = new URL(effectiveActiveTabs[0].url);
    const checkin = leadUrl.searchParams.get("checkin");
    const checkout = leadUrl.searchParams.get("checkout");
    currentLeadDates = { checkin, checkout };

    if (checkin) {
      let urlDetectedCc = "";
      try {
        const zc = batchedStore?.zoneCountryCache && typeof batchedStore.zoneCountryCache === "object" ? batchedStore.zoneCountryCache : {};
        for (const bt of bookingTabs) {
          const dKey = buildDestKeyFromBookingUrl(bt.url);
          if (dKey && zc[dKey]) { urlDetectedCc = zc[dKey]; break; }
        }
        if (!urlDetectedCc) {
          const zKey = `zone:${normalizeTextAscii(activeZoneNow)}`;
          if (zc[zKey]) urlDetectedCc = zc[zKey];
        }
      } catch {}
      if (!urlDetectedCc) {
        for (const bt of bookingTabs) {
          const cc = inferCountryCodeFromBookingUrl(bt.url);
          if (cc) { urlDetectedCc = cc; break; }
        }
      }
      activeDetectedCountryCode = urlDetectedCc;
      decorateCurrentStayDateWithHoliday(checkin, checkout);
      setSelectedCalendarDate(checkin);
      updateActiveBlockHighlight(checkin, checkout);

      let outOfSyncCount = 0;
      for (let i = 0; i < effectiveActiveTabs.length; i++) {
        try {
          if (!isSearchResultsBookingUrl(effectiveActiveTabs[i].url)) {
            outOfSyncCount++;
            continue;
          }
          const u = new URL(effectiveActiveTabs[i].url);
          if (u.searchParams.get("checkin") !== checkin || u.searchParams.get("checkout") !== checkout) {
            outOfSyncCount++;
          }
        } catch {}
      }

      const nextDeckAlerts = [];

      // -1. Alerta de fecha pasada (checkin < hoy) + realce visual en currentDateLabel
      const todayIsoNow = getTodayISO();
      const isPastDateNow = Boolean(checkin && checkin < todayIsoNow);
      if (currentDateLabel) {
        currentDateLabel.style.color = isPastDateNow ? "var(--danger-text)" : "var(--blue-accent)";
      }
      if (pastDateAlertBar && pastDateAlertText && !isSyncActive && isPastDateNow) {
        pastDateAlertText.textContent = t("pastDateAlertText", `📅 Fecha pasada (${checkin} < hoy)`, { checkin });
        nextDeckAlerts.push("pastdate");
      }

      // 0. Alerta de grupos abiertos duplicados en Firefox (Prioridad 0)
      if (!isSyncActive && needDupCheck && prefetchedDupRes && prefetchedDupRes.ok && prefetchedDupRes.hasDuplicates) {
        dupGroupsAlertText.textContent = t("popupDupGroupsWarn", `⚠️ ${prefetchedDupRes.clusterCount} grupo(s) duplicado(s) en barra: ${prefetchedDupRes.summaryNames}`, {
          count: prefetchedDupRes.clusterCount,
          names: prefetchedDupRes.summaryNames
        });
        nextDeckAlerts.push("dup");
      }

      // 1. Alerta de desfase de fechas (Prioridad 1)
      if (!isSyncActive && stateBreakdown.loadingCount === 0 && outOfSyncCount > 0) {
        syncHealthText.textContent = t("syncHealthWarn", "", { count: outOfSyncCount });
        nextDeckAlerts.push("sync");
      }

      // 2. Zone Consistency Guard: detectar pestañas desviadas usando el destino efectivo (Prioridad 2)
      const selectedGroupTitle = groupSelect.options[groupSelect.selectedIndex]?.textContent || "";
      let effectiveGroupDest = selectedGroupTitle;
      try {
        const vMatch = findVaultEntryForGroupTitle(batchedStore?.savedGroupsVault || {}, selectedGroupTitle);
        effectiveGroupDest = getEffectiveGroupDestination(vMatch?.group || { title: selectedGroupTitle });
      } catch {}
      const zoneCheck = analyzeDestinationConsistency(bookingTabs, effectiveGroupDest);
      if (zoneMismatchBar && zoneMismatchText && !isSyncActive && stateBreakdown.loadingCount === 0 && zoneCheck.hasMismatch) {
        zoneMismatchText.textContent = `📍 ${zoneCheck.summaryText}`;
        nextDeckAlerts.push("zone");
      }

      // 3. Occupancy, Duplicate & Order Guard (Prioridad 3): Duplicados, Faltantes o Escalera Invertida/Desordenada (10p→2p)
      const occHealth = analyzeOccupancyHealth(bookingTabs, 2);
      if (occupancyHealthBar && occupancyHealthText && !isSyncActive && stateBreakdown.loadingCount === 0 && occHealth.hasIssue) {
        if (btnFixOccupancyReorder) btnFixOccupancyReorder.classList.add("hidden");
        if (btnFixOccupancyComplete) btnFixOccupancyComplete.classList.add("hidden");
        if (btnFixOccupancyConvert) btnFixOccupancyConvert.classList.add("hidden");
        if (btnFixOccupancyClose) btnFixOccupancyClose.classList.add("hidden");

        if (occHealth.hasDuplicates) {
          if (btnFixOccupancyClose) btnFixOccupancyClose.classList.remove("hidden");
          const hasReassign = occHealth.reassignments.length > 0;
          if (hasReassign) {
            const missingStr = occHealth.missingOrdered.map(m => `${m}p`).join(", ");
            occupancyHealthText.textContent = t("occDupWithMissing", `⚠️ Duplicado: ${occHealth.duplicateAdultsSummary} · Falta: ${missingStr}`, {
              dups: occHealth.duplicateAdultsSummary,
              missing: missingStr
            });
            if (btnFixOccupancyConvert) {
              btnFixOccupancyConvert.classList.remove("hidden");
              btnFixOccupancyConvert.textContent = occHealth.reassignments.length === 1
                ? t("btnOccConvertOne", `🛠️ Ajustar a ${occHealth.reassignments[0].toAdults}p`, { target: occHealth.reassignments[0].toAdults })
                : t("btnOccConvertMany", `🛠️ Ajustar (${occHealth.reassignments.length})`, { count: occHealth.reassignments.length });
            }
            if (btnFixOccupancyClose) {
              btnFixOccupancyClose.textContent = "✖️";
              btnFixOccupancyClose.setAttribute("aria-label", t("btnOccCloseDup", "Cerrar duplicadas"));
            }
          } else {
            occupancyHealthText.textContent = t("occDupOnly", `⚠️ ${occHealth.duplicateCount} pestaña(s) duplicada(s): ${occHealth.duplicateAdultsSummary}`, {
              count: occHealth.duplicateCount,
              dups: occHealth.duplicateAdultsSummary
            });
            if (btnFixOccupancyClose) {
              btnFixOccupancyClose.textContent = t("btnOccCloseDup", "🧹 Cerrar dup.");
              btnFixOccupancyClose.setAttribute("aria-label", t("btnOccCloseDup", "Cerrar duplicadas"));
            }
          }
          nextDeckAlerts.push("occ");
        } else if (occHealth.missingOrdered.length > 0) {
          const missingStr = occHealth.missingOrdered.map(m => `${m}p`).join(", ");
          occupancyHealthText.textContent = t("occMissingOnly", `👥 Faltan ${occHealth.missingOrdered.length} (${occHealth.rangeText}): ${missingStr}`, {
            count: occHealth.missingOrdered.length,
            range: occHealth.rangeText,
            missing: missingStr
          });
          if (btnFixOccupancyComplete) {
            btnFixOccupancyComplete.classList.remove("hidden");
            btnFixOccupancyComplete.textContent = t("btnOccCompleteLive", `✨ Completar (${occHealth.missingOrdered.length})`, {
              count: occHealth.missingOrdered.length
            });
          }
          nextDeckAlerts.push("occ");
        } else if (occHealth.isMisordered) {
          const ord = occHealth.orderLabel || "10p→2p";
          occupancyHealthText.textContent = t("occMisordered", `⚠️ Orden de escalera desordenado/invertido (esperado ${ord})`, { order: ord });
          if (btnFixOccupancyReorder) {
            btnFixOccupancyReorder.classList.remove("hidden");
            btnFixOccupancyReorder.textContent = t("btnOccReorder", `🔃 Ordenar ${ord}`, { order: ord });
          }
          nextDeckAlerts.push("occ");
        }
      }

      const openAdultsSet = new Set();
      bookingTabs.forEach(bt => {
        try {
          const a = Number(new URL(bt.url).searchParams.get("group_adults"));
          if (Number.isInteger(a) && a >= 2 && a <= 30) openAdultsSet.add(a);
        } catch {}
      });
      if (openAdultsSet.size > 0) {
        lastActiveGroupAdultsList = Array.from(openAdultsSet).sort((a, b) => b - a);
      }

      // 0B. Validar pestaña excedente por encima del maxPax más alto configurado en esta zona (ej. 11p > 10p)
      currentExcessPaxCandidate = null;
      currentMaxPaxUpgradeCandidate = null;
      currentSuggestedOwnCandidate = null;
      const activeZoneForRule = getPopupActiveZoneName();
      const normActiveZone = normalizeTextAscii(activeZoneForRule);
      try {
        const catObj = earlyCat;
        const keptMap = (batchedStore?.keptExcessPaxMap && typeof batchedStore.keptExcessPaxMap === "object")
          ? batchedStore.keptExcessPaxMap
          : {};
        const zoneItemsForMax = normActiveZone
          ? catObj.items.filter(it => normalizeTextAscii(it.zone) === normActiveZone)
          : [];
        const configuredMaxList = zoneItemsForMax.map(it => it.maxPax).filter(n => Number.isInteger(n) && n >= 1);
        if (configuredMaxList.length > 0 && !isSyncActive && excessPaxAlertBar && excessPaxAlertText) {
          const zoneMaxPax = Math.max(...configuredMaxList);
          const excessAdultsList = Array.from(openAdultsSet).filter(a => a > zoneMaxPax).sort((a, b) => b - a);
          const unconfirmedExcess = excessAdultsList.find(a => !keptMap[`${normActiveZone}::${a}`]);
          if (unconfirmedExcess !== undefined) {
            currentExcessPaxCandidate = {
              groupId,
              zoneName: activeZoneForRule,
              normZone: normActiveZone,
              adults: unconfirmedExcess,
              zoneMaxPax
            };
            excessPaxAlertText.textContent = t("popupExcessPaxWarn", `⚠️ Pestaña ${unconfirmedExcess}p supera máx. de zona (${zoneMaxPax}p). ¿Existe alojamiento ${unconfirmedExcess}p aquí?`, {
              adults: unconfirmedExcess,
              zoneMax: zoneMaxPax
            });
            if (btnExcessPaxKeep) {
              btnExcessPaxKeep.title = t("btnExcessPaxKeepTitle", `Confirma conservar esta pestaña de ${unconfirmedExcess}p en esta zona`, { adults: unconfirmedExcess });
            }
            if (btnExcessPaxClose) {
              btnExcessPaxClose.textContent = t("btnExcessPaxClose", `🗑️ Cerrar ${unconfirmedExcess}p`, { adults: unconfirmedExcess });
              btnExcessPaxClose.title = t("btnExcessPaxCloseTitle", `Cierra la(s) pestaña(s) de ${unconfirmedExcess}p que superan la capacidad máxima de la zona`, { adults: unconfirmedExcess });
            }
            nextDeckAlerts.push("excess");
          }
        }
        renderPopupZoneRuleBar(catObj, activeZoneForRule, lastActiveGroupAdultsList);
      } catch {}

      // 4. Alerta de Divisa / Restricción MinLOS (2N) / Sold Out / Sugerencia maxPax (Prioridad 4)
      if (!isSyncActive && needLiveSummary) {
        try {
          const liveSummary = prefetchedLiveSummary;
          if (liveSummary && liveSummary.ok && liveSummary.countryCode && liveSummary.countryCode !== activeDetectedCountryCode) {
            activeDetectedCountryCode = liveSummary.countryCode;
            if (lastRenderedCheckinISO) decorateCurrentStayDateWithHoliday(lastRenderedCheckinISO, lastRenderedCheckoutISO);
            if (selectedCalendarISO) setSelectedCalendarDate(selectedCalendarISO);
          }
          if (liveSummary && liveSummary.ok && liveSummary.filterParity && liveSummary.filterParity.hasMismatch && filterParityAlertBar && filterParityAlertText) {
            const fpCnt = Number(liveSummary.filterParity.mismatchCount || 1);
            const fpSum = liveSummary.filterParity.summaryText ? ` (${liveSummary.filterParity.summaryText})` : "";
            filterParityAlertText.textContent = t(
              "popupFilterParityWarn",
              `🧩 ${fpCnt} pestaña(s) con filtros/orden distintos a la 1.ª${fpSum}.`,
              { count: fpCnt, detail: fpSum }
            );
            nextDeckAlerts.push("filterparity");
          }
          if (liveSummary && liveSummary.ok && Array.isArray(liveSummary.suggestedOwnCandidates) && liveSummary.suggestedOwnCandidates.length > 0 && suggestedOwnAlertBar && suggestedOwnAlertText) {
            const topSugOwn = liveSummary.suggestedOwnCandidates[0];
            currentSuggestedOwnCandidate = { ...topSugOwn, zoneName: activeZoneForRule || "General" };
            const rkTag = Number.isInteger(topSugOwn.rank) ? ` (#${topSugOwn.rank})` : "";
            suggestedOwnAlertText.textContent = t(
              "popupSuggestedOwnWarn",
              `🏠 Posible propio sin marcar: «${topSugOwn.name}»${rkTag}.`,
              { name: topSugOwn.name, rank: rkTag }
            );
            nextDeckAlerts.push("sugown");
          }
          if (liveSummary && liveSummary.ok && Array.isArray(liveSummary.maxPaxUpgrades) && liveSummary.maxPaxUpgrades.length > 0 && maxPaxUpgradeAlertBar && maxPaxUpgradeAlertText) {
            const firstUp = liveSummary.maxPaxUpgrades[0];
            currentMaxPaxUpgradeCandidate = firstUp;
            maxPaxUpgradeAlertText.textContent = t("popupMaxPaxUpgradeWarn", `💡 "${firstUp.propName}" (cfg. ${firstUp.configuredMaxPax}p) apareció visible en ${firstUp.observedAdults}p.`, {
              name: firstUp.propName,
              cfg: firstUp.configuredMaxPax,
              obs: firstUp.observedAdults
            });
            if (btnPopupMaxPaxUpgrade) {
              btnPopupMaxPaxUpgrade.textContent = t("btnPopupMaxPaxUpgrade", `⬆️ Subir a ${firstUp.observedAdults}p`, { obs: firstUp.observedAdults });
            }
            nextDeckAlerts.push("maxpax");
          }
          const parts = [];
          let isWarn = false;
          if (liveSummary && liveSummary.ok) {
            const errTabs = Array.isArray(liveSummary.errorTabs) ? liveSummary.errorTabs : [];
            if (errTabs.length > 0) {
              isWarn = true;
              const errAdultsList = Array.from(new Set(errTabs.map(e => e.adults).filter(Number.isInteger))).sort((a, b) => b - a);
              const errListLbl = errAdultsList.length > 0 ? errAdultsList.map(a => `${a}p`).join(", ") : `${errTabs.length}p`;
              const errCodes = Array.from(new Set(errTabs.map(e => e.code || "ERR"))).join("/");
              parts.push(t("popupPageErrorAlert", `⚠️ Error de servidor/página (${errCodes}) en ${errListLbl} — no se puede copiar hasta recargar.`, {
                code: errCodes,
                list: errListLbl
              }));
              if (liveGroupStateBadge && stateBreakdown && stateBreakdown.loadingCount === 0 && stateBreakdown.suspendedCount === 0) {
                const healthyCnt = Math.max(0, stateBreakdown.total - errTabs.length);
                liveGroupStateBadge.className = "live-state-pill st-error";
                liveGroupStateBadge.textContent = t("stateErrors", `⚠️ ${healthyCnt} listas · ${errTabs.length} error (${errListLbl})`, {
                  ready: healthyCnt,
                  errors: errTabs.length,
                  list: errListLbl
                });
              }
            }
            if (liveSummary.currencyAlert) {
              isWarn = true;
              parts.push(t("popupCurrMismatchWarn", `💱 Divisa Booking (${liveSummary.currencyAlert.pageCurrency}) ≠ Configurada (${liveSummary.currencyAlert.configuredCurrency}) — comparador en pausa`, {
                page: liveSummary.currencyAlert.pageCurrency,
                cfg: liveSummary.currencyAlert.configuredCurrency
              }));
            }
            // v0.7.6: Los avisos de Sold Out / MinLOS / Top 25 se muestran directamente en Booking.com para evitar redundancia y ahorrar espacio en el Popup; aquí se conserva únicamente la alerta de divisa.
          }
          if (parts.length > 0) {
            const availSummary = parts.join(" · ");
            availabilityStatusText.textContent = availSummary;
            availabilityStatusBar.setAttribute("aria-label", availSummary);
            availabilityStatusBar.classList.toggle("is-warn", isWarn);
            nextDeckAlerts.push("avail");
          }
          renderOwnAvailabilityPanel(liveSummary?.ownAvailability || null);
        } catch {}
      }

      const prevSig = alertDeckActiveIds.join(",");
      const nextSig = nextDeckAlerts.join(",");
      alertDeckActiveIds = nextDeckAlerts;
      if (prevSig !== nextSig) {
        alertDeckCurrentIdx = 0;
      }
      renderPrioritizedAlertDeck();

      if (copyPricesBar && btnCopyGroupPrices) {
        if (bookingTabs.length > 0 && !isSyncActive) {
          copyPricesBar.classList.remove("hidden");
          refreshCopyPricesButtonState(groupId, occHealth.orderLabel || "", mySeq).catch(() => {});
        } else {
          copyPricesReadyState = false;
          copyPricesBar.classList.add("hidden");
        }
      }

      renderPopupPropsView(batchedStore?.propertiesCatalog || null);
      return stateBreakdown;
    }
  }

  activeDetectedCountryCode = "";
  currentLeadDates = { checkin: null, checkout: null };
  currentDateLabel.textContent = t("noPrevDate");
  updateActiveBlockHighlight(null, null);
  syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
  if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    if (ownAvailPanel) ownAvailPanel.classList.add("hidden");
  return stateBreakdown;
}

if (btnGoToday) {
  btnGoToday.addEventListener("click", () => {
    const todayIso = getTodayISO();
    let mode = "customDate";
    if (currentLeadDates.checkin && currentLeadDates.checkout) {
      const diffNights = Math.round((Date.parse(`${currentLeadDates.checkout}T00:00:00Z`) - Date.parse(`${currentLeadDates.checkin}T00:00:00Z`)) / 86400000);
      if (diffNights >= 2) mode = "customDate2N";
    }
    setSelectedCalendarDate(todayIso);
    sendProcessRequest(mode, todayIso);
  });
}

if (btnAddZonePropShortcut) {
  btnAddZonePropShortcut.addEventListener("click", () => {
    activatePopupView("propsView");
    const nameInp = document.getElementById("popupPropNameInput");
    if (nameInp) nameInp.focus();
  });
}

btnEqualizeTabs.addEventListener("click", () => {
  const groupId = Number(groupSelect.value);
  if (Number.isNaN(groupId) || !currentLeadDates.checkin || !currentLeadDates.checkout) return;

  isSyncActive = true;
  syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
  if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
  recordPerfLog("INFO", "UI_CLICK", `Botón "🔄 Igualar" pulsado (${currentLeadDates.checkin} → ${currentLeadDates.checkout}).`);
  browser.runtime.sendMessage({
    action: "equalizeGroupTabs",
    groupId,
    targetIn: currentLeadDates.checkin,
    targetOut: currentLeadDates.checkout
  }).then(res => {
    if (res && res.busy) {
      isSyncActive = false;
      statusDiv.textContent = res.msg || t("warnOpBusy", "⚠️ Hay otra operación en curso.", { busyBy: "" });
    }
  }).catch(() => { isSyncActive = false; });
});

if (btnUnifyDestination) {
  btnUnifyDestination.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;

    isSyncActive = true;
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    zoneMismatchBar.classList.add("hidden");
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón "🔧 Unificar" destino pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({
      action: "unifyLiveGroupDestination",
      groupId
    }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}

function triggerLiveOccupancyFix(mode) {
  const groupId = Number(groupSelect.value);
  if (Number.isNaN(groupId)) return;

  isSyncActive = true;
  alertDeckActiveIds = [];
  alertDeckCurrentIdx = 0;
  renderPrioritizedAlertDeck();
  if (copyPricesBar) copyPricesBar.classList.add("hidden");
  if (zoneRuleSummaryBar) zoneRuleSummaryBar.classList.add("hidden");
  setPopupZoneRuleEditorOpen(false);
  const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
  recordPerfLog("INFO", "UI_CLICK", `Botón Occupancy Guard ("${mode}") pulsado en grupo "${gName}".`);
  browser.runtime.sendMessage({
    action: "fixLiveGroupDuplicates",
    groupId,
    mode
  }).then(res => {
    if (res && res.busy) {
      isSyncActive = false;
      statusDiv.textContent = res.msg || t("warnOpBusy", "⚠️ Hay otra operación en curso.", { busyBy: "" });
    }
  }).catch(() => { isSyncActive = false; });
}

if (btnFixOccupancyConvert) {
  btnFixOccupancyConvert.addEventListener("click", () => triggerLiveOccupancyFix("convert"));
}
if (btnFixOccupancyClose) {
  btnFixOccupancyClose.addEventListener("click", () => triggerLiveOccupancyFix("close"));
}
if (btnFixOccupancyComplete) {
  btnFixOccupancyComplete.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;

    isSyncActive = true;
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón "✨ Completar" escalera en vivo pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({
      action: "completeLiveGroupLadder",
      groupId,
      wakeTabs: true
    }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}
if (btnFixOccupancyReorder) {
  btnFixOccupancyReorder.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;

    isSyncActive = true;
    alertDeckActiveIds = [];
    renderPrioritizedAlertDeck();
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón "🔃 Ordenar" escalera pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({
      action: "reorderLiveGroupLadder",
      groupId
    }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}

async function initPopupGroups(logOpenEvent = false, preloaded = null) {
  const t0 = performance.now();
  const rawGroups = Array.isArray(preloaded?.groups)
    ? preloaded.groups
    : await browser.tabGroups.query({});
  const groups = rawGroups.filter(g => g.title && !isPhantomGroupTitle(g.title));
  groupSelect.replaceChildren();

  if (emptyControlPanel && controlActiveBody) {
    const isEmpty = groups.length === 0;
    emptyControlPanel.classList.toggle("hidden", !isEmpty || !currentExtensionEnabled);
    controlActiveBody.classList.toggle("hidden", isEmpty || !currentExtensionEnabled);
  }
  if (groups.length === 0) {
    if (statusDiv) statusDiv.classList.remove("is-booting");
    groupSelect.classList.remove("hidden");
    const sgr = document.getElementById("singleGroupReadout");
    if (sgr) sgr.classList.add("hidden");
    const emptyOpt = document.createElement("option");
    emptyOpt.disabled = true;
    emptyOpt.selected = true;
    emptyOpt.textContent = t("noActiveGroups");
    groupSelect.appendChild(emptyOpt);
    tabCountLabel.textContent = "0";
    updateLiveTabStateUI([]);
    lockUI(true);
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    updateActiveBlockHighlight(null, null);
    browser.runtime.sendMessage({ action: "refreshBadge", groupId: -1 }).catch(() => {});
    refreshDailyChecklistUI().catch(() => {});
    if (logOpenEvent) {
      recordPerfLog("INFO", "POPUP_OPEN", "Popup abierto sin grupos activos en barra.", performance.now() - t0);
    }
    return;
  }

  lockUI(false);
  const nameTotals = Object.create(null);
  const nameSeenIdx = Object.create(null);
  let hasDupNames = false;
  groups.forEach(g => {
    const ak = normalizeTextAscii(g.title || "");
    nameTotals[ak] = (nameTotals[ak] || 0) + 1;
    if (nameTotals[ak] > 1) hasDupNames = true;
  });

  const [stored, activeTabsRes, allOpenTabsForSelect] = await Promise.all([
    preloaded?.stored
      ? Promise.resolve(preloaded.stored)
      : browser.storage.local.get(["selectedGroupId", "syncState"]).catch(() => ({})),
    Array.isArray(preloaded?.activeTabs)
      ? Promise.resolve(preloaded.activeTabs)
      : browser.tabs.query({ active: true, currentWindow: true }).catch(() => []),
    hasDupNames ? browser.tabs.query({}).catch(() => []) : Promise.resolve([])
  ]);
  isSyncActive = Boolean(stored.syncState && stored.syncState.active);
  const activeTab = Array.isArray(activeTabsRes) ? activeTabsRes[0] : null;

  let defaultGroupId = groups[0].id;
  if (activeTab && activeTab.groupId && activeTab.groupId !== -1) {
    defaultGroupId = activeTab.groupId;
  } else if (stored.selectedGroupId && groups.some(g => g.id === stored.selectedGroupId)) {
    defaultGroupId = stored.selectedGroupId;
  }

  let selectedTitle = "";
  groups.forEach((group) => {
    const opt = document.createElement("option");
    opt.value = group.id;
    const rawTitle = group.title || `Grupo #${group.id}`;
    opt.dataset.rawTitle = rawTitle;
    const ak = normalizeTextAscii(rawTitle);
    if (nameTotals[ak] > 1) {
      nameSeenIdx[ak] = (nameSeenIdx[ak] || 0) + 1;
      const gTabCnt = allOpenTabsForSelect.filter(t => t.groupId === group.id && t.url && isValidBookingUrl(t.url)).length;
      opt.textContent = `${rawTitle} (#${nameSeenIdx[ak]} · ${gTabCnt}p)`;
    } else {
      opt.textContent = rawTitle;
    }
    if (group.id === defaultGroupId) {
      opt.selected = true;
      selectedTitle = rawTitle;
    }
    groupSelect.appendChild(opt);
  });

  const singleGroupReadout = document.getElementById("singleGroupReadout");
  const singleGroupDot = document.getElementById("singleGroupDot");
  const singleGroupName = document.getElementById("singleGroupName");
  const isSingleGroup = groups.length === 1;
  groupSelect.classList.toggle("hidden", isSingleGroup);
  if (singleGroupReadout) {
    singleGroupReadout.classList.toggle("hidden", !isSingleGroup);
    if (isSingleGroup) {
      const onlyGrp = groups[0];
      if (singleGroupName) singleGroupName.textContent = selectedTitle || onlyGrp.title || `Grupo #${onlyGrp.id}`;
      if (singleGroupDot) {
        const safeGrpColor = normalizeFirefoxColor(onlyGrp.color);
        const dotHex = (typeof GROUP_COLOR_MAP === "object" && GROUP_COLOR_MAP[safeGrpColor])
          ? GROUP_COLOR_MAP[safeGrpColor]
          : "var(--blue-accent)";
        singleGroupDot.style.backgroundColor = dotHex;
      }
    }
  }

  if (stored.syncState && stored.syncState.active) {
    renderProgressState(stored.syncState);
  }

  const breakdown = await syncGroupDatePreview(Number(groupSelect.value));

  if (stored.syncState && stored.syncState.active && latestSyncStateSnapshot?.active) {
    renderProgressState(latestSyncStateSnapshot);
  }
  if (statusDiv) statusDiv.classList.remove("is-booting");
  refreshDailyChecklistUI().catch(() => {});

  if (logOpenEvent && breakdown) {
    const readyWord = breakdown.readyCount === 1 ? "lista" : "listas";
    recordPerfLog(
      "INFO",
      "POPUP_OPEN",
      `Grupo "${selectedTitle}" activo (${breakdown.total}p: ${breakdown.readyCount} ${readyWord}, ${breakdown.loadingCount} cargando, ${breakdown.suspendedCount} susp.).`,
      performance.now() - t0
    );
  }
  return Boolean(breakdown);
}

let popupLiveTabTimer = null;
browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status || changeInfo.discarded !== undefined) {
    const gid = Number(groupSelect.value);
    if (Number.isNaN(gid)) return;
    if (tab && Number.isInteger(tab.groupId) && tab.groupId !== gid) return;
    if (popupLiveTabTimer) clearTimeout(popupLiveTabTimer);
    const debounceMs = isSyncActive ? 850 : 450;
    popupLiveTabTimer = setTimeout(() => {
      const curGid = Number(groupSelect.value);
      if (!Number.isNaN(curGid)) {
        syncGroupDatePreview(curGid);
      }
    }, debounceMs);
  }
});


const btnToggleExtensionPower = document.getElementById("btnToggleExtensionPower");
const powerOffPanel = document.getElementById("powerOffPanel");
const emptyControlPanel = document.getElementById("emptyControlPanel");
const btnEmptyOpenVault = document.getElementById("btnEmptyOpenVault");
const btnEmptyStartGuide = document.getElementById("btnEmptyStartGuide");
const controlActiveBody = document.getElementById("controlActiveBody");
const btnToggleCopyPreview = document.getElementById("btnToggleCopyPreview");
const copyPricesPreviewBox = document.getElementById("copyPricesPreviewBox");
const popupToast = document.getElementById("popupToast");
let currentExtensionEnabled = true;
let lastCopyPreviewPayload = null;
let popupToastTimer = null;

let popupToastRemainingMs = 4200;
let popupToastStartedAt = 0;

function schedulePopupToastHide(delayMs) {
  if (popupToastTimer) clearTimeout(popupToastTimer);
  popupToastRemainingMs = delayMs;
  popupToastStartedAt = Date.now();
  popupToastTimer = setTimeout(() => {
    popupToastTimer = null;
    if (popupToast) popupToast.classList.add("hidden");
  }, delayMs);
}

if (popupToast) {
  popupToast.addEventListener("mouseenter", () => {
    if (popupToastTimer) {
      clearTimeout(popupToastTimer);
      popupToastTimer = null;
      popupToastRemainingMs = Math.max(1200, popupToastRemainingMs - (Date.now() - popupToastStartedAt));
    }
  });
  popupToast.addEventListener("mouseleave", () => {
    if (!popupToast.classList.contains("hidden") && !popupToastTimer) {
      schedulePopupToastHide(popupToastRemainingMs);
    }
  });
}

function showPopupToast(msg, durationMs = 4200) {
  if (!popupToast || !msg) return;
  popupToast.textContent = String(msg);
  popupToast.classList.remove("hidden");
  schedulePopupToastHide(Math.max(2500, Number(durationMs) || 4200));
}

function applyPopupPowerState(enabled, notify = false) {
  currentExtensionEnabled = Boolean(enabled);
  if (!currentExtensionEnabled && typeof closeHeaderPopovers === "function") {
    closeHeaderPopovers(false);
  }
  if (btnToggleExtensionPower) {
    btnToggleExtensionPower.classList.toggle("is-on", currentExtensionEnabled);
    btnToggleExtensionPower.setAttribute("aria-pressed", String(currentExtensionEnabled));
    btnToggleExtensionPower.title = currentExtensionEnabled
      ? t("btnPowerTitleOn", "Precios Radar Pro ENCENDIDO — Pulsa para apagar y pausar la extensión")
      : t("btnPowerTitleOff", "Precios Radar Pro APAGADO — Pulsa para encender y reanudar");
  }
  if (powerOffPanel) powerOffPanel.classList.toggle("hidden", currentExtensionEnabled);
  const hasGroups = groupSelect && groupSelect.options.length > 0 && !groupSelect.options[0].disabled;
  if (emptyControlPanel) emptyControlPanel.classList.toggle("hidden", !currentExtensionEnabled || hasGroups);
  if (controlActiveBody) controlActiveBody.classList.toggle("hidden", !currentExtensionEnabled || !hasGroups);
  if (currentExtensionEnabled) {
    stopRelaxMiniGame(true);
  } else {
    renderSeasonalSleepIllustration();
  }
  if (notify) {
    if (btnToggleExtensionPower) {
      btnToggleExtensionPower.classList.remove("is-pop");
      void btnToggleExtensionPower.offsetWidth;
      btnToggleExtensionPower.classList.add("is-pop");
      setTimeout(() => btnToggleExtensionPower.classList.remove("is-pop"), 320);
    }
    showPopupToast(currentExtensionEnabled
      ? t("toastPowerOn", "⏻ Precios Radar Pro encendido.")
      : t("toastPowerOff", "⏻ Precios Radar Pro apagado."));
  }
}

let isPowerTransitioning = false;

function spawnPowerOffFireworks() {
  if (!btnToggleExtensionPower || document.documentElement.classList.contains("brp-no-anim")) return;
  if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const rect = btnToggleExtensionPower.getBoundingClientRect();
  if (!rect.width) return;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const layer = document.createElement("div");
  layer.className = "pwr-fw-layer";
  const spec = resolveSeasonalLoaderSpec(currentThemeConfig);
  const colors = [spec?.trailAccent || "#58a6ff", "#3fb950", "#fbbf24", "#f472b6", "#38bdf8", "#a78bfa"];
  const count = 12;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.25 - 0.12);
    const dist = 24 + Math.random() * 18;
    const sp = document.createElement("span");
    sp.className = "pwr-fw-spark";
    sp.style.left = `${cx}px`;
    sp.style.top = `${cy}px`;
    sp.style.backgroundColor = colors[i % colors.length];
    sp.style.setProperty("--fx", `${(Math.cos(angle) * dist).toFixed(1)}px`);
    sp.style.setProperty("--fy", `${(Math.sin(angle) * dist).toFixed(1)}px`);
    layer.appendChild(sp);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 740);
}

async function toggleExtensionPower(forceValue = null) {
  if (isPowerTransitioning) return;
  const nextVal = forceValue !== null ? Boolean(forceValue) : !currentExtensionEnabled;
  const animAllowed = !document.documentElement.classList.contains("brp-no-anim") &&
    !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  if (!nextVal) {
    // Apagando: celebrar descanso con fuegos artificiales discretos
    await safeStorageSet({ extensionEnabled: false });
    applyPopupPowerState(false, true);
    spawnPowerOffFireworks();
    return;
  }

  // Encendiendo desde modo descanso: despertar primero al personaje de la laptop y luego habilitar suavemente
  const wasSleeping = !currentExtensionEnabled && powerOffPanel && !powerOffPanel.classList.contains("hidden");
  await safeStorageSet({ extensionEnabled: true });

  if (wasSleeping && animAllowed) {
    isPowerTransitioning = true;
    stopRelaxMiniGame(true);
    const qBub = document.getElementById("sleepQuotaBubble");
    if (qBub) qBub.classList.add("hidden");
    const titleEl = document.getElementById("powerOffTitleEl");
    const descEl = document.getElementById("powerOffDescEl");
    const stageEl = document.getElementById("sleepSceneStage");
    if (titleEl) titleEl.textContent = t("powerWakingTitle", "Encendiendo Precios Radar Pro…");
    if (descEl) descEl.textContent = t("powerWakingDesc", "Abriendo Booking.com en tu laptop… (clic en la escena para continuar ya)");
    renderSeasonalSleepIllustration(true); // Despierta: abre ojos, se incorpora, abre Booking.com en la laptop
    powerOffPanel.classList.add("is-waking");
    if (btnToggleExtensionPower) {
      btnToggleExtensionPower.classList.add("is-on");
      btnToggleExtensionPower.setAttribute("aria-pressed", "true");
    }
    let finishedWake = false;
    let fadeTimer = null;
    let doneTimer = null;
    const finishWakeSequence = async () => {
      if (finishedWake) return;
      finishedWake = true;
      if (fadeTimer) clearTimeout(fadeTimer);
      if (doneTimer) clearTimeout(doneTimer);
      if (stageEl) stageEl.removeEventListener("click", onSkipWakeClick);
      if (titleEl) titleEl.textContent = t("powerOffTitle", "Modo descanso · Zzz");
      if (descEl) descEl.textContent = t("powerOffDesc", "Booking.com limpio (0 CPU) y atajos en pausa. Pulsa la laptop para un descanso de 30s o ⏻ para encender.");
      if (powerOffPanel) powerOffPanel.classList.remove("is-waking", "is-waking-fade");
      applyPopupPowerState(true, true);
      isPowerTransitioning = false;
      await initPopupGroups(false);
    };
    const onSkipWakeClick = () => { finishWakeSequence(); };
    if (stageEl) stageEl.addEventListener("click", onSkipWakeClick, { once: true });
    fadeTimer = setTimeout(() => {
      if (powerOffPanel && !finishedWake) powerOffPanel.classList.add("is-waking-fade");
    }, 2340);
    doneTimer = setTimeout(finishWakeSequence, 2560);
    return;
  }

  applyPopupPowerState(true, true);
  await initPopupGroups(false);
}

if (btnToggleExtensionPower) btnToggleExtensionPower.addEventListener("click", () => toggleExtensionPower());
if (btnEmptyOpenVault) btnEmptyOpenVault.addEventListener("click", () => activatePopupView("backupView"));
const btnEmptyJumpNextZone = document.getElementById("btnEmptyJumpNextZone");
if (btnEmptyJumpNextZone) btnEmptyJumpNextZone.addEventListener("click", () => runJumpToNextPendingZone("empty"));
if (btnEmptyStartGuide) btnEmptyStartGuide.addEventListener("click", () => openFullWebGuideTab("#sec-wizard"));

function renderZoneRuleChips(parts) {
  if (!zoneRuleSummaryText) return;
  zoneRuleSummaryText.replaceChildren();
  const wrap = document.createElement("span");
  wrap.className = "rule-chips-wrap";
  (parts || []).map(p => String(p || "").trim()).filter(Boolean).forEach((part, idx) => {
    const chip = document.createElement("span");
    chip.className = idx === 0 ? "rule-chip accent" : "rule-chip";
    chip.textContent = part;
    wrap.appendChild(chip);
  });
  zoneRuleSummaryText.appendChild(wrap);
}

function renderCopyPreviewDrawer() {
  if (!copyPricesPreviewBox || !lastCopyPreviewPayload) return;
  const payload = lastCopyPreviewPayload;
  const isDual2N = payload.nights === 2 && payload.hasDifferentDayRates && Array.isArray(payload.day1Rows) && Array.isArray(payload.day2Rows) && payload.day2Rows.length > 0;
  const rows = isDual2N ? payload.day1Rows : (Array.isArray(payload.rows) ? payload.rows : []);
  copyPricesPreviewBox.replaceChildren();
  if (rows.length === 0) return;

  if (payload.ownAvailability && payload.ownAvailability.allUnavailable) {
    const outDiv = document.createElement("div");
    outDiv.className = "copy-prev-anomaly-bar";
    outDiv.textContent = t(
      "ownAvailAllOutPreviewNote",
      "🔴 Ninguno de tus alojamientos propios aparece disponible para esta fecha — revisa si ya están reservados antes de copiar tarifas."
    );
    copyPricesPreviewBox.appendChild(outDiv);
  }

  if (payload.priceAnomaly && payload.priceAnomaly.message) {
    const anomDiv = document.createElement("div");
    anomDiv.className = "copy-prev-anomaly-bar";
    anomDiv.style.display = "flex";
    anomDiv.style.justifyContent = "space-between";
    anomDiv.style.alignItems = "center";
    anomDiv.style.gap = "6px";
    const msgSp = document.createElement("span");
    msgSp.textContent = payload.priceAnomaly.message;
    anomDiv.appendChild(msgSp);
    if (payload.priceAnomaly.inspectDateIso) {
      const btnInsp = document.createElement("button");
      btnInsp.type = "button";
      btnInsp.className = "copy-prev-cap-toggle";
      const is2N = Number(payload.priceAnomaly.inspectNights) === 2;
      const shD = formatShortWeekdayDay(payload.priceAnomaly.inspectDateIso, getResolvedUiLang());
      btnInsp.textContent = is2N ? `🔎 ${shD} (2N)` : `🔎 ${shD} (1N)`;
      btnInsp.addEventListener("click", () => {
        sendProcessRequest(is2N ? "customDate2N" : "customDate", payload.priceAnomaly.inspectDateIso);
      });
      anomDiv.appendChild(btnInsp);
    }
    copyPricesPreviewBox.appendChild(anomDiv);
  }

  const prevCurr = normalizeCurrencyCode(payload.currency, DEFAULT_BASE_CURRENCY);

  if (payload.nights === 2) {
    const capMode = normalizeCopy1NCapMode(payload.copy1NCapMode, Boolean(payload.strict1NCap));
    const metaBar = document.createElement("div");
    metaBar.className = "copy-prev-meta-bar";
    const infoSpan = document.createElement("span");
    const ci = payload.capInfo;
    if (ci && Number.isFinite(ci.raw2NTotal) && Number.isFinite(ci.sum1N)) {
      const sum1nFmt = formatMoneyAmount(ci.sum1N, prevCurr);
      const raw2nFmt = formatMoneyAmount(ci.raw2NTotal, prevCurr);
      const pctVal = Number(ci.excessPct || 0);
      const capScope = ci.capScope || "none";
      if (ci.capReason === "auto_capped" || ci.capReason === "strict_capped" || ci.isStrictApplied) {
        if (capScope === "night1" || capScope === "night2") {
          const nightNum = capScope === "night1" ? "1" : "2";
          const capNightFmt = formatMoneyAmount(ci.cappedNightRate || 0, prevCurr);
          infoSpan.className = "copy-prev-cap-badge";
          infoSpan.textContent = t(
            "copyPreviewCapNightRebalanceBadge",
            `✅ 2N ${raw2nFmt} ≤ 1N ${sum1nFmt} · Noche ${nightNum}: ${capNightFmt}`,
            { raw2n: raw2nFmt, sum1n: sum1nFmt, night: nightNum, capRate: capNightFmt }
          );
        } else if (ci.capReason === "strict_capped" || ci.isStrictApplied) {
          infoSpan.className = "copy-prev-cap-badge is-strict";
          infoSpan.textContent = t("copyPreviewCapStrictBadge", `🔒 1N: ${sum1nFmt} vs 2N ${raw2nFmt}`, { sum1n: sum1nFmt, raw2n: raw2nFmt });
        } else {
          infoSpan.className = "copy-prev-cap-badge is-strict";
          infoSpan.textContent = t("copyPreviewCapAutoBadge", `🔒 Ajustado a 1N: ${sum1nFmt} vs 2N ${raw2nFmt}`, { sum1n: sum1nFmt, raw2n: raw2nFmt });
        }
      } else if (ci.capReason === "anomaly_bypassed") {
        infoSpan.className = "copy-prev-cap-badge";
        infoSpan.textContent = t("copyPreviewCapAnomalyBadge", `⚠️ 2N ${raw2nFmt} (+${pctVal}%) vs 1N ${sum1nFmt}`, { sum1n: sum1nFmt, raw2n: raw2nFmt, pct: pctVal });
      } else if (ci.capReason === "within_1n") {
        infoSpan.className = "copy-prev-cap-badge";
        infoSpan.textContent = t("copyPreviewCapWithin1NBadge", `✅ 2N ${raw2nFmt} ≤ 1N ${sum1nFmt}`, { sum1n: sum1nFmt, raw2n: raw2nFmt });
      } else {
        infoSpan.className = "copy-prev-cap-badge";
        infoSpan.textContent = t("copyPreviewCapWarnBadge", `⚠️ 2N ${raw2nFmt} vs 1N ${sum1nFmt}`, { sum1n: sum1nFmt, raw2n: raw2nFmt });
      }
    } else {
      const cov = payload.ref1NCoverage;
      if (cov && cov.coveredDays === 2) {
        infoSpan.className = "copy-prev-cap-badge is-strict";
        infoSpan.textContent = t("copyPreviewRef1NFull", "🛡️ Ref 1N: 2/2");
      } else if (cov && cov.coveredDays === 1) {
        infoSpan.className = "copy-prev-cap-badge";
        infoSpan.textContent = t("copyPreviewRef1NPartial", "⚠️ Ref 1N: 1/2");
      } else if (payload.missing1NBaseline) {
        infoSpan.className = "copy-prev-cap-badge";
        infoSpan.textContent = t("copyPreviewRef1NNone", "⚠️ Sin Ref 1N");
      } else {
        infoSpan.style.color = "var(--text-muted)";
        infoSpan.textContent = t("copyPreview2NModeLbl", "Estancia 2N");
      }
    }
    const capToggleBtn = document.createElement("button");
    capToggleBtn.type = "button";
    const isActiveCap = capMode === "auto" || capMode === "strict";
    capToggleBtn.className = `copy-prev-cap-toggle${isActiveCap ? " is-on" : ""}`;
    capToggleBtn.textContent = capMode === "auto"
      ? t("copyPreviewCapModeAuto", "🛡️ Tope 1N: Auto")
      : (capMode === "strict"
          ? t("copyPreviewCapModeStrict", "🔒 Tope 1N: Estricto")
          : t("copyPreviewCapModeOff", "Tope 1N: OFF"));
    capToggleBtn.title = t("copyPreviewCapToggleTitle", "Alterna el tope de bloques 2N frente a precios 1N cacheados (Auto / Estricto / OFF)");
    const nextModeMap = { auto: "strict", strict: "off", off: "auto" };
    const nextCapMode = nextModeMap[capMode] || "auto";
    capToggleBtn.addEventListener("click", async () => {
      await safeStorageSet({
        copy1NCapMode: nextCapMode
      });
      const curGid = Number(groupSelect.value);
      if (!Number.isNaN(curGid)) {
        await refreshCopyPricesButtonState(curGid);
      }
    });
    metaBar.append(infoSpan, capToggleBtn);
    copyPricesPreviewBox.appendChild(metaBar);

    if (ci && (ci.capReason === "anomaly_bypassed" || ci.capReason === "off_bypassed")) {
      const capWarnDiv = document.createElement("div");
      capWarnDiv.className = "copy-prev-info-bar";
      capWarnDiv.textContent = ci.capReason === "anomaly_bypassed"
        ? t("copyPreviewCapAnomalyNote", `⚠️ 2N supera +${Number(ci.excessPct || 0)}% a 1N: recorte omitido por posible anomalía en 1N. Pulsa «Estricto» si quieres forzar el tope.`, { pct: Number(ci.excessPct || 0) })
        : t("copyPreviewCapOffWarnNote", "⚠️ Tope 1N desactivado: la tarifa 2N supera a la referencia 1N en caché.");
      copyPricesPreviewBox.appendChild(capWarnDiv);
    }
  }

  if (payload.flatCompInfo && payload.flatCompInfo.detected) {
    const fc = payload.flatCompInfo;
    const flatBar = document.createElement("div");
    flatBar.className = "copy-prev-meta-bar";
    const flatInfoSpan = document.createElement("span");
    const fcPriceFmt = formatMoneyAmount(fc.pricePerNight, prevCurr);
    flatInfoSpan.className = `copy-prev-cap-badge${fc.applied ? " is-strict" : ""}`;
    flatInfoSpan.textContent = t(
      "copyPreviewFlatCompBadge",
      `🛡️ Tarifa plana: ${fc.name} · ${fcPriceFmt} (${fc.rangeLabel})`,
      { name: fc.name, price: fcPriceFmt, range: fc.rangeLabel }
    );
    const flatToggleBtn = document.createElement("button");
    flatToggleBtn.type = "button";
    const isFlatOn = payload.smoothFlatCompetitorEnabled !== false;
    flatToggleBtn.className = `copy-prev-cap-toggle${isFlatOn ? " is-on" : ""}`;
    flatToggleBtn.textContent = isFlatOn
      ? t("copyPreviewFlatToggleOn", "🛡️ Suavizar -1: ON")
      : t("copyPreviewFlatToggleOff", "Suavizar -1: OFF");
    flatToggleBtn.title = t(
      "copyPreviewFlatToggleTitle",
      "Aplica margen -1 cuando un mismo competidor mantiene el mismo precio en varios escalones Pax"
    );
    flatToggleBtn.addEventListener("click", async () => {
      await toggleCatalogFlag("smoothFlatCompetitorEnabled", !isFlatOn);
      const curGid = Number(groupSelect.value);
      if (!Number.isNaN(curGid)) {
        await refreshCopyPricesButtonState(curGid);
      }
    });
    flatBar.append(flatInfoSpan, flatToggleBtn);
    copyPricesPreviewBox.appendChild(flatBar);
  }

  if (payload.noCompGapInfo && payload.noCompGapInfo.rangeLabel) {
    const gapDiv = document.createElement("div");
    gapDiv.className = "copy-prev-info-bar";
    gapDiv.textContent = t(
      "copyPreviewNoCompGapNote",
      `ℹ️ Sin competencia en ${payload.noCompGapInfo.rangeLabel} — tarifa derivada sin hundir escalones inferiores.`,
      { range: payload.noCompGapInfo.rangeLabel }
    );
    copyPricesPreviewBox.appendChild(gapDiv);
  }

  if (payload.missing1NBaseline) {
    const infoDiv = document.createElement("div");
    infoDiv.className = "copy-prev-info-bar";
    const txtSp = document.createElement("div");
    txtSp.textContent = t("popupNo1NBaselineInfo", "ℹ️ Búsqueda 2N sin referencia previa de 1N: los precios se calculan en 2N puro sin validación de límite 1N.");
    infoDiv.appendChild(txtSp);
    if (Array.isArray(payload.missing1NDates) && payload.missing1NDates.length > 0) {
      const btnRow = document.createElement("div");
      btnRow.style.display = "flex";
      btnRow.style.gap = "5px";
      btnRow.style.marginTop = "4px";
      payload.missing1NDates.forEach(isoD => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "copy-prev-cap-toggle";
        const shD = formatShortWeekdayDay(isoD, getResolvedUiLang());
        b.textContent = t("hudBtnValidate1N", `🔎 Validar ${shD} (1N)`, { date: shD });
        b.addEventListener("click", () => { sendProcessRequest("customDate", isoD); });
        btnRow.appendChild(b);
      });
      infoDiv.appendChild(btnRow);
    }
    copyPricesPreviewBox.appendChild(infoDiv);
  }
  if (payload.nights === 2 && !payload.hasDifferentDayRates) {
    const sameDiv = document.createElement("div");
    sameDiv.className = "copy-prev-info-bar";
    sameDiv.textContent = t("hud2NSameRatesNote", "ℹ️ Noche 1 y Noche 2 tienen el mismo precio — no hace falta copiar 2 veces.");
    copyPricesPreviewBox.appendChild(sameDiv);
  }
  if (Number(payload.ignoredTabCount || 0) > 0 && payload.ignoredRangeLabel) {
    const ignDiv = document.createElement("div");
    ignDiv.className = "copy-prev-info-bar";
    ignDiv.textContent = t(
      "copyPreviewIgnoredPaxNote",
      `🚫 Escalones ignorados (no cargados ni copiados): ${payload.ignoredRangeLabel}`,
      { range: payload.ignoredRangeLabel }
    );
    copyPricesPreviewBox.appendChild(ignDiv);
  }

  const tbl = document.createElement("table");
  tbl.className = "copy-prev-table";
  const thead = document.createElement("thead");
  const htr = document.createElement("tr");
  const headers = isDual2N
    ? [
        t("copyPreviewColPax", "Pax"),
        payload.day1Label || t("copyPreviewColDay1", "Día 1"),
        payload.day2Label || t("copyPreviewColDay2", "Día 2"),
        t("copyPreviewColState", "Estado")
      ]
    : [t("copyPreviewColPax", "Pax"), t("copyPreviewColRate", "Tarifa"), t("copyPreviewColState", "Estado")];
  headers.forEach(lbl => {
    const th = document.createElement("th");
    th.textContent = lbl;
    htr.appendChild(th);
  });
  thead.appendChild(htr);
  tbl.appendChild(thead);
  const tbody = document.createElement("tbody");
  const day2ByPax = new Map(isDual2N ? payload.day2Rows.map(d2 => [d2.adults, d2]) : []);
  rows.forEach(r => {
    const tr = document.createElement("tr");
    const tdP = document.createElement("td");
    const r2 = isDual2N ? day2ByPax.get(r.adults) : null;
    const isFlatRow = Boolean(r.flatCompSmoothed || r2?.flatCompSmoothed);
    const isAnomRow = Boolean(r.hasAnomaly || r2?.hasAnomaly);
    const isNearbyRow = Boolean(r.isNearbyRef || r2?.isNearbyRef);
    const nearbyKm = Number.isFinite(Number(r.nearbyDistanceKm))
      ? Number(r.nearbyDistanceKm)
      : (Number.isFinite(Number(r2?.nearbyDistanceKm)) ? Number(r2.nearbyDistanceKm) : null);
    const isOrigRow = Boolean(r.usedOriginalPrice || r2?.usedOriginalPrice);
    const isExtrapolatedRow = Boolean(r.liftedFromLowerMarket || r2?.liftedFromLowerMarket);
    const isRankGuardedRow = Boolean(r.rankClamped || r2?.rankClamped);
    const rankGuardRank = Number.isInteger(Number(r.targetRank)) && Number(r.targetRank) >= 2
      ? Number(r.targetRank)
      : (Number.isInteger(Number(r2?.targetRank)) && Number(r2.targetRank) >= 2 ? Number(r2.targetRank) : 2);
    const rankGuardPrevPrice = Number.isFinite(Number(r.prevRankPrice))
      ? Number(r.prevRankPrice)
      : (Number.isFinite(Number(r2?.prevRankPrice)) ? Number(r2.prevRankPrice) : null);

    const paxBtn = document.createElement(Number.isInteger(Number(r.tabId)) ? "button" : "span");
    if (paxBtn.tagName === "BUTTON") {
      paxBtn.type = "button";
      paxBtn.className = "preview-pax-focus-btn";
      paxBtn.title = t("previewFocusPaxTabTitle", `Ir a la pestaña de ${r.adults}p en Booking.com`, { pax: r.adults });
      paxBtn.addEventListener("click", () => {
        browser.runtime.sendMessage({ action: "focusGroupTab", tabId: Number(r.tabId) }).catch(() => {});
      });
    } else {
      paxBtn.style.display = "inline-flex";
      paxBtn.style.alignItems = "center";
      paxBtn.style.gap = "3px";
      paxBtn.style.flexWrap = "wrap";
    }

    const paxNumSpan = document.createElement("span");
    paxNumSpan.textContent = `${r.adults}p`;
    paxBtn.appendChild(paxNumSpan);

    if (isFlatRow) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge";
      b.textContent = "🛡️";
      b.title = t("copyPreviewRowFlatSmoothedTitle", "Margen suavizado a -1 por competidor con tarifa plana en varios Pax");
      paxBtn.appendChild(b);
    }
    if (isAnomRow) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge is-anom";
      b.textContent = "🚩";
      b.title = t("previewRowAnomalyBadgeTitle", "Anomalía de precio detectada en este escalón");
      paxBtn.appendChild(b);
    }
    if (isRankGuardedRow) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge is-rank-guard";
      b.textContent = `🔒 #${rankGuardRank}`;
      const prevFmt = rankGuardPrevPrice !== null ? formatMoneyAmount(rankGuardPrevPrice, prevCurr) : "";
      b.title = t(
        "previewRowRankGuardBadgeTitle",
        `Precio acotado para mantener #${rankGuardRank} sin adelantar al #${rankGuardRank - 1} (${prevFmt})`,
        { rank: rankGuardRank, prevRank: rankGuardRank - 1, prevPrice: prevFmt }
      );
      paxBtn.appendChild(b);
    }
    if (isNearbyRow && nearbyKm !== null) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge is-nearby";
      b.textContent = `📍 ${formatDecimalNumberString(nearbyKm)} km`;
      b.title = t("previewRowNearbyBadgeTitle", "Referencia cercana fuera de zona dentro del radio configurado");
      paxBtn.appendChild(b);
    }
    if (isOrigRow) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge";
      b.textContent = "🏷️";
      b.title = t("previewRowOrigPriceBadgeTitle", "Calculado usando precio original sin descuento");
      paxBtn.appendChild(b);
    }
    if (isExtrapolatedRow) {
      const b = document.createElement("span");
      b.className = "preview-pax-badge";
      b.textContent = "📈 Est.";
      b.title = t("previewRowExtrapolatedBadgeTitle", "Sin competencia local directa: estimado desde los escalones locales inferiores");
      paxBtn.appendChild(b);
    }
    const insp = (payload.inspectorByPax && Object.hasOwn(payload.inspectorByPax, String(r.adults)))
      ? payload.inspectorByPax[String(r.adults)]
      : null;
    const isInspExpanded = Boolean(insp && expandedInspectorPaxSet.has(r.adults));
    if (insp) {
      const inspToggleBtn = document.createElement("button");
      inspToggleBtn.type = "button";
      inspToggleBtn.className = "preview-insp-toggle";
      inspToggleBtn.textContent = isInspExpanded ? "▾" : "▸";
      inspToggleBtn.setAttribute("aria-expanded", String(isInspExpanded));
      inspToggleBtn.title = t("inspToggleTitle", "Inspeccionar competidores y motivo del precio");
      inspToggleBtn.setAttribute("aria-label", t("inspToggleAria", `Inspeccionar competidores de ${r.adults} adultos`, { pax: r.adults }));
      inspToggleBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (expandedInspectorPaxSet.has(r.adults)) {
          expandedInspectorPaxSet.delete(r.adults);
        } else {
          expandedInspectorPaxSet.add(r.adults);
        }
        renderCopyPreviewDrawer();
      });
      tdP.appendChild(inspToggleBtn);
    }
    tdP.appendChild(paxBtn);

    const tdV = document.createElement("td");
    tdV.textContent = formatDecimalNumberString(r.value);
    tdV.className = r.isUnchanged ? "copy-prev-state-keep" : "copy-prev-state-upd";
    if (isDual2N) {
      const tdV2 = document.createElement("td");
      tdV2.textContent = r2 ? formatDecimalNumberString(r2.value) : "—";
      tdV2.className = (r2 && r2.isUnchanged) ? "copy-prev-state-keep" : "copy-prev-state-upd";
      const bothKeep = Boolean(r.isUnchanged && (!r2 || r2.isUnchanged));
      const tdS = document.createElement("td");
      tdS.textContent = bothKeep ? t("copyPreviewStateKeep", "Mantener") : t("copyPreviewStateUpdate", "Actualizar");
      tdS.className = bothKeep ? "copy-prev-state-keep" : "copy-prev-state-upd";
      tr.append(tdP, tdV, tdV2, tdS);
    } else {
      const tdS = document.createElement("td");
      tdS.textContent = r.isUnchanged ? t("copyPreviewStateKeep", "Mantener") : t("copyPreviewStateUpdate", "Actualizar");
      tdS.className = r.isUnchanged ? "copy-prev-state-keep" : "copy-prev-state-upd";
      tr.append(tdP, tdV, tdS);
    }
    tbody.appendChild(tr);

    if (isInspExpanded && insp) {
      const inspTr = document.createElement("tr");
      inspTr.className = "preview-insp-row";
      const inspTd = document.createElement("td");
      inspTd.colSpan = isDual2N ? 4 : 3;
      const box = document.createElement("div");
      box.className = "preview-insp-box";

      const reasonsDiv = document.createElement("div");
      reasonsDiv.className = "preview-insp-reasons";
      const addReasonChip = (txt) => {
        const ch = document.createElement("span");
        ch.className = "preview-insp-chip";
        ch.textContent = txt;
        reasonsDiv.appendChild(ch);
      };
      if (insp.refCompName && Number.isFinite(insp.refCompPricePerNight)) {
        const refFmt = formatMoneyAmount(insp.refCompPricePerNight, prevCurr);
        let refTxt = t("inspReasonRef", `🎯 Ref: ${insp.refCompName} (${refFmt})`, { name: insp.refCompName, price: refFmt });
        if (Number.isFinite(insp.appliedMargin) && insp.appliedMargin !== 0) {
          const mSign = insp.appliedMargin > 0 ? `+${insp.appliedMargin}` : `${insp.appliedMargin}`;
          refTxt += ` · ${t("inspReasonMargin", `margen ${mSign}`, { margin: mSign })}`;
        }
        addReasonChip(refTxt);
      }
      if (insp.hitFloor && Number.isFinite(insp.floorMin)) {
        addReasonChip(t("inspReasonFloor", `🧱 Suelo mínimo (${formatMoneyAmount(insp.floorMin, prevCurr)})`, { price: formatMoneyAmount(insp.floorMin, prevCurr) }));
      }
      if (insp.rankClamped) {
        const pFmt = Number.isFinite(insp.prevRankPrice) ? formatMoneyAmount(insp.prevRankPrice, prevCurr) : "—";
        addReasonChip(t("inspReasonRankGuard", `🔒 Guardia #${insp.targetRank} (evitó #${Math.max(1, insp.targetRank - 1)} a ${pFmt})`, { rank: insp.targetRank, prevRank: Math.max(1, insp.targetRank - 1), price: pFmt }));
      }
      if (insp.flatCompSmoothed) addReasonChip(t("inspReasonFlat", "🛡️ Tarifa plana (-1)"));
      if (insp.cappedBy1N) addReasonChip(t("inspReasonCap1N", "🔒 Acotado por 1N"));
      if (insp.liftedFromLowerMarket) addReasonChip(t("inspReasonExtrapolated", "📈 Estimado desde Pax inferior"));
      if (insp.hierarchyAdjusted) addReasonChip(t("inspReasonHierarchy", "⛓️ Ajustado por jerarquía Pax"));
      if (insp.isNearbyRef && Number.isFinite(insp.nearbyDistanceKm)) {
        addReasonChip(t("inspReasonNearby", `📍 Ref. cercana (${formatDecimalNumberString(insp.nearbyDistanceKm)} km)`, { km: formatDecimalNumberString(insp.nearbyDistanceKm) }));
      }
      if (reasonsDiv.childElementCount > 0) box.appendChild(reasonsDiv);

      if (insp.isDerived) {
        const dNote = document.createElement("div");
        dNote.className = "preview-insp-discards";
        dNote.textContent = t("inspDerivedNote", "Escalón derivado en cascada (pestaña no cargada por regla de ocupación).");
        box.appendChild(dNote);
      } else if (Array.isArray(insp.topCompetitors) && insp.topCompetitors.length > 0) {
        const listDiv = document.createElement("div");
        listDiv.className = "preview-insp-comp-list";
        const zoneForIgnore = String(payload.zoneName || "").trim();
        insp.topCompetitors.forEach(c => {
          const itemDiv = document.createElement("div");
          itemDiv.className = `preview-insp-comp-item${c.isRef ? " is-ref" : ""}`;
          const leftSp = document.createElement("div");
          leftSp.className = "preview-insp-comp-left";
          const rkSp = document.createElement("span");
          rkSp.style.color = "var(--text-muted)";
          rkSp.textContent = `#${c.rank}`;
          const nmSp = document.createElement("span");
          nmSp.className = "preview-insp-comp-name";
          nmSp.textContent = c.name;
          nmSp.title = c.name;
          leftSp.append(rkSp, nmSp);
          if (c.isRef) {
            const rl = document.createElement("span");
            rl.className = "preview-insp-role is-ref";
            rl.textContent = t("inspRoleRef", "Ref");
            leftSp.appendChild(rl);
          } else if (insp.rankClamped && c.rank < insp.targetRank) {
            const rl = document.createElement("span");
            rl.className = "preview-insp-role is-avoided";
            rl.textContent = t("inspRoleAvoided", "Evitado");
            leftSp.appendChild(rl);
          }
          const rightSp = document.createElement("div");
          rightSp.className = "preview-insp-comp-right";
          if (c.isNearby && Number.isFinite(c.distanceKm)) {
            const kmSp = document.createElement("span");
            kmSp.style.color = "var(--text-muted)";
            kmSp.style.fontSize = "9.5px";
            kmSp.textContent = `📍${formatDecimalNumberString(c.distanceKm)}`;
            rightSp.appendChild(kmSp);
          }
          const prSp = document.createElement("strong");
          prSp.textContent = formatMoneyAmount(c.pricePerNight, prevCurr);
          rightSp.appendChild(prSp);

          const ignBtn = document.createElement("button");
          ignBtn.type = "button";
          ignBtn.className = "mini-btn preview-insp-ign-btn";
          ignBtn.textContent = "🚫";
          ignBtn.title = t("inspBtnIgnoreTitle", `Ignorar «${c.name}» en «${zoneForIgnore}» y recalcular al instante`, { name: c.name, zone: zoneForIgnore });
          ignBtn.setAttribute("aria-label", t("inspBtnIgnoreAria", `Ignorar competidor ${c.name}`, { name: c.name }));
          ignBtn.addEventListener("click", async () => {
            ignBtn.disabled = true;
            try {
              const resIgn = await browser.runtime.sendMessage({
                action: "catalogQuickToggleIgnoreCompetitor",
                item: { name: c.name, slug: c.slug || "", zone: zoneForIgnore }
              });
              if (resIgn && resIgn.ok) {
                if (Number.isInteger(Number(insp.tabId))) {
                  await browser.tabs.sendMessage(Number(insp.tabId), { action: "republishTelemetry" }).catch(() => {});
                }
                await new Promise(resolve => setTimeout(resolve, 260));
                const curGid = Number(groupSelect.value);
                if (!Number.isNaN(curGid)) {
                  await refreshCopyPricesButtonState(curGid);
                }
              } else {
                ignBtn.disabled = false;
              }
            } catch {
              ignBtn.disabled = false;
            }
          });
          rightSp.appendChild(ignBtn);

          itemDiv.append(leftSp, rightSp);
          listDiv.appendChild(itemDiv);
        });
        box.appendChild(listDiv);
      } else {
        const emptyNote = document.createElement("div");
        emptyNote.className = "preview-insp-discards";
        emptyNote.textContent = t("inspEmptyNote", "Sin competidores válidos en esta pestaña (o recarga la pestaña si acabas de abrir Firefox).");
        box.appendChild(emptyNote);
      }

      if (insp.discardSummary) {
        const ds = insp.discardSummary;
        const dParts = [];
        if (ds.outsideZone > 0) dParts.push(t("inspDiscardOutside", `${ds.outsideZone} fuera de zona`, { count: ds.outsideZone }));
        if (ds.manualIgnored > 0) dParts.push(t("inspDiscardManual", `${ds.manualIgnored} ignorado(s)`, { count: ds.manualIgnored }));
        if (ds.lowQuality > 0) dParts.push(t("inspDiscardQuality", `${ds.lowQuality} baja calidad`, { count: ds.lowQuality }));
        if (dParts.length > 0) {
          const dLine = document.createElement("div");
          dLine.className = "preview-insp-discards";
          dLine.textContent = t("inspDiscardsLine", `Descartados: ${dParts.join(" · ")}`, { parts: dParts.join(" · ") });
          box.appendChild(dLine);
        }
      }

      inspTd.appendChild(box);
      inspTr.appendChild(inspTd);
      tbody.appendChild(inspTr);
    }
  });
  tbl.appendChild(tbody);
  copyPricesPreviewBox.appendChild(tbl);
}

if (btnToggleCopyPreview) {
  btnToggleCopyPreview.addEventListener("click", () => {
    if (!copyPricesPreviewBox) return;
    const willOpen = copyPricesPreviewBox.classList.contains("hidden");
    copyPricesPreviewBox.classList.toggle("hidden", !willOpen);
    btnToggleCopyPreview.setAttribute("aria-expanded", String(willOpen));
    if (willOpen) renderCopyPreviewDrawer();
  });
}

async function refreshPopupBackupReminder() {
  const bar = document.getElementById("popupBackupReminderBar");
  const txt = document.getElementById("popupBackupReminderText");
  if (!bar || !txt) return;
  try {
    const st = await browser.storage.local.get(["savedGroupsVault", "lastBackupExportAt", "backupReminderDismissedAt", "backupReminderEnabled"]);
    if (st.backupReminderEnabled === false) {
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
    bar.classList.add("hidden");
  }
}

const btnPopupReminderExport = document.getElementById("btnPopupReminderExport");
const btnPopupReminderDismiss = document.getElementById("btnPopupReminderDismiss");
const btnPopupReminderDisable = document.getElementById("btnPopupReminderDisable");
if (btnPopupReminderExport) {
  btnPopupReminderExport.addEventListener("click", () => {
    const exportBtn = document.getElementById("btnExportJson");
    if (exportBtn) {
      activatePopupView("backupView");
      exportBtn.click();
    } else {
      openOrFocusExtensionPage("manager.html").finally(() => window.close());
    }
  });
}
if (btnPopupReminderDismiss) {
  btnPopupReminderDismiss.addEventListener("click", async () => {
    await safeStorageSet({ backupReminderDismissedAt: Date.now() });
    const bar = document.getElementById("popupBackupReminderBar");
    if (bar) bar.classList.add("hidden");
  });
}
if (btnPopupReminderDisable) {
  btnPopupReminderDisable.addEventListener("click", async () => {
    await safeStorageSet({ backupReminderEnabled: false });
    const bar = document.getElementById("popupBackupReminderBar");
    if (bar) bar.classList.add("hidden");
  });
}


const updateNoticeBanner = document.getElementById("updateNoticeBanner");
const updateNoticeTitle = document.getElementById("updateNoticeTitle");
const btnUpdateNoticeClose = document.getElementById("btnUpdateNoticeClose");
const btnUpdateNoticeDismiss = document.getElementById("btnUpdateNoticeDismiss");
const btnUpdateNoticeGuide = document.getElementById("btnUpdateNoticeGuide");
const btnPreviewUpdateNotice = document.getElementById("btnPreviewUpdateNotice");
const monthlyWelcomeBanner = document.getElementById("monthlyWelcomeBanner");
const monthlyWelcomeTitle = document.getElementById("monthlyWelcomeTitle");
const monthlyWelcomeBody = document.getElementById("monthlyWelcomeBody");
const btnMonthlyWelcomeClose = document.getElementById("btnMonthlyWelcomeClose");
const btnMonthlyWelcomeDismiss = document.getElementById("btnMonthlyWelcomeDismiss");
const popupZoneRulePresetsRow = document.getElementById("popupZoneRulePresetsRow");

function dismissMonthlyWelcomeCard() {
  if (monthlyWelcomeBanner) monthlyWelcomeBanner.classList.add("hidden");
}
if (btnMonthlyWelcomeClose) btnMonthlyWelcomeClose.addEventListener("click", dismissMonthlyWelcomeCard);
if (btnMonthlyWelcomeDismiss) btnMonthlyWelcomeDismiss.addEventListener("click", dismissMonthlyWelcomeCard);

async function maybeShowMonthlyWelcome(stored) {
  try {
    if (!monthlyWelcomeBanner || !stored || stored.extensionEnabled === false || !stored.hasSeenOnboarding) return;
    const st = await browser.storage.local.get([MONTHLY_WELCOME_KEY, WORK_STATS_KEY, NOTIF_HISTORY_KEY]);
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
    if (monthlyWelcomeTitle) monthlyWelcomeTitle.textContent = msg.title;
    if (monthlyWelcomeBody) monthlyWelcomeBody.textContent = msg.body;
    monthlyWelcomeBanner.classList.remove("hidden");
    if (typeof refreshPopupNotifBadge === "function") refreshPopupNotifBadge();
  } catch {}
}

function showUpdateNoticeCard(noticeObj, isPreview = false) {
  if (!updateNoticeBanner) return;
  const ver = String(noticeObj?.version || APP_DISPLAY_VERSION);
  const prev = String(noticeObj?.prevVersion || "").trim();
  if (updateNoticeTitle) {
    const showFrom = prev && prev !== ver;
    updateNoticeTitle.textContent = showFrom
      ? t("updateNoticeTitleFrom", `✨ Actualizado a ${ver} (desde ${prev})`, { ver, prev })
      : t("updateNoticeTitleSimple", `✨ Novedades en ${ver}`, { ver });
  }
  updateNoticeBanner.dataset.isPreview = isPreview ? "1" : "0";
  // Reinicia la animación de entrada limpiamente
  updateNoticeBanner.classList.add("hidden");
  void updateNoticeBanner.offsetWidth;
  updateNoticeBanner.classList.remove("hidden");
}

async function dismissUpdateNoticeCard() {
  if (!updateNoticeBanner) return;
  const wasPreview = updateNoticeBanner.dataset.isPreview === "1";
  updateNoticeBanner.classList.add("hidden");
  if (!wasPreview) {
    try {
      const st = await browser.storage.local.get("pendingUpdateNotice");
      if (st.pendingUpdateNotice && typeof st.pendingUpdateNotice === "object") {
        await safeStorageSet({ pendingUpdateNotice: { ...st.pendingUpdateNotice, seen: true } });
      }
    } catch {}
  }
}

if (btnUpdateNoticeClose) btnUpdateNoticeClose.addEventListener("click", dismissUpdateNoticeCard);
if (btnUpdateNoticeDismiss) btnUpdateNoticeDismiss.addEventListener("click", dismissUpdateNoticeCard);
if (btnUpdateNoticeGuide) {
  btnUpdateNoticeGuide.addEventListener("click", async () => {
    await dismissUpdateNoticeCard();
    await openOrFocusExtensionPage("guide.html", "#sec-popup-map");
    window.close();
  });
}
if (btnPreviewUpdateNotice) {
  btnPreviewUpdateNotice.addEventListener("click", async () => {
    const st = await browser.storage.local.get("extensionMeta");
    activatePopupView("mainView");
    showUpdateNoticeCard({
      version: APP_DISPLAY_VERSION,
      prevVersion: st.extensionMeta?.previousVersion || ""
    }, true);
  });
}

function renderZoneRuleChipPopover(pax, catalogObj, zoneName, adultsList) {
  if (!popupZoneRuleChipPopover) return;
  if (!Number.isInteger(pax) || pax < 2 || pax > 30) {
    activeChipPopoverPax = null;
    popupZoneRuleChipPopover.classList.add("hidden");
    popupZoneRuleChipPopover.replaceChildren();
    return;
  }
  activeChipPopoverPax = pax;
  popupZoneRuleChipPopover.classList.remove("hidden");
  popupZoneRuleChipPopover.replaceChildren();

  const curr = normalizeCurrencyCode(catalogObj?.currency, DEFAULT_BASE_CURRENCY);
  const rankBase = normalizeTargetRank(popupZoneRankSelect?.value || 1);
  const defM = normalizeMarginMagnitude(popupZoneMarginInput?.value, DEFAULT_COMP_MARGIN);
  const curCascadeStep = normalizeCascadeStep(popupZoneCascadeStepInput?.value ?? draftZoneCascadeStep, DEFAULT_CASCADE_STEP);
  draftZoneCascadeStep = curCascadeStep;
  const parsed = parseCustomCompRulesInput(popupZoneCustomMarginsInput?.value || "");
  const steps = Array.isArray(adultsList) && adultsList.length > 0
    ? [...new Set(adultsList.filter(n => Number.isInteger(n) && n >= 2 && n <= 30))].sort((a, b) => b - a)
    : [6, 5, 4, 3, 2];
  const maxStep = steps[0] || 6;
  const k = String(pax);
  const ignoredSet = new Set(normalizeIgnoredPax(draftZoneIgnoredPax));
  const isIgnored = ignoredSet.has(pax);
  const minComp = getMinCompetitivePax({ customMargins: parsed.customMargins, customRanks: parsed.customRanks });
  const hasActiveAtOrAboveMin = steps.some(s => !ignoredSet.has(s) && s >= minComp);
  const isDerived = !isIgnored && hasActiveAtOrAboveMin && pax < minComp;
  const curMargin = Object.hasOwn(parsed.customMargins, k) ? parsed.customMargins[k] : defM;
  const curRank = Object.hasOwn(parsed.customRanks, k) ? parsed.customRanks[k] : rankBase;

  const titleEl = document.createElement("span");
  titleEl.style.fontWeight = "700";
  titleEl.style.fontSize = "10.5px";
  titleEl.style.color = "var(--blue-accent)";
  titleEl.textContent = `${pax}p:`;
  popupZoneRuleChipPopover.appendChild(titleEl);

  const applyCustomStep = (nextMargin, nextRank) => {
    if (!popupZoneCustomMarginsInput) return;
    draftZoneIgnoredPax = normalizeIgnoredPax(draftZoneIgnoredPax.filter(n => n !== pax));
    pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
    const curParsed = parseCustomCompRulesInput(popupZoneCustomMarginsInput.value || "");
    curParsed.customMargins[String(pax)] = normalizeMarginMagnitude(nextMargin, defM);
    curParsed.customRanks[String(pax)] = normalizeTargetRank(nextRank);
    // Ensure competitive floor reaches at least pax if user explicitly picks a price offset
    for (const st of steps) {
      if (st > pax && !Object.hasOwn(curParsed.customMargins, String(st))) {
        curParsed.customMargins[String(st)] = defM;
      }
    }
    popupZoneCustomMarginsInput.value = formatCustomCompRulesText(curParsed.customMargins, curParsed.customRanks);
    pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
    updatePopupZoneRuleEditorPreview();
  };

  [1, 5, 10].forEach(mVal => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `popup-chip-opt-btn${!isIgnored && !isDerived && curMargin === mVal ? " is-active" : ""}`;
    b.textContent = `-${formatMoneyAmount(mVal, curr)}`;
    b.addEventListener("click", () => applyCustomStep(mVal, curRank));
    popupZoneRuleChipPopover.appendChild(b);
  });

  if (pax < maxStep) {
    const bCas = document.createElement("button");
    bCas.type = "button";
    bCas.className = `popup-chip-opt-btn${isDerived ? " is-active" : ""}`;
    bCas.textContent = t("popupRuleChipAutoCascadeStep", `Cascada -${curCascadeStep}`, { step: curCascadeStep });
    bCas.title = t("popupRuleChipAutoCascadeStepTitle", `Calcular ${pax}p e inferiores automáticamente en cascada (-${curCascadeStep} por escalón) sin abrir sus pestañas`, { pax, step: curCascadeStep });
    bCas.addEventListener("click", () => {
      if (!popupZoneCustomMarginsInput) return;
      draftZoneIgnoredPax = normalizeIgnoredPax(draftZoneIgnoredPax.filter(n => n !== pax));
      pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
      const curParsed = parseCustomCompRulesInput(popupZoneCustomMarginsInput.value || "");
      for (const s of steps) {
        if (s <= pax) {
          delete curParsed.customMargins[String(s)];
          delete curParsed.customRanks[String(s)];
        } else if (!Object.hasOwn(curParsed.customMargins, String(s))) {
          curParsed.customMargins[String(s)] = defM;
        }
      }
      popupZoneCustomMarginsInput.value = formatCustomCompRulesText(curParsed.customMargins, curParsed.customRanks);
      pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
      updatePopupZoneRuleEditorPreview();
    });
    popupZoneRuleChipPopover.appendChild(bCas);

    // Opción A: Chips rápidos de paso de cascada (-1 / -2 / -5) visibles al configurar un escalón derivado
    if (isDerived) {
      [1, 2, 5].forEach(stepOpt => {
        const bs = document.createElement("button");
        bs.type = "button";
        bs.className = `popup-chip-opt-btn${curCascadeStep === stepOpt ? " is-active" : ""}`;
        bs.textContent = `↓-${stepOpt}`;
        bs.title = t("popupRuleChipCascadeStepOptTitle", `Restar ${stepOpt} en cada escalón derivado`, { step: stepOpt });
        bs.addEventListener("click", () => {
          draftZoneCascadeStep = stepOpt;
          if (popupZoneCascadeStepInput) popupZoneCascadeStepInput.value = String(stepOpt);
          updatePopupZoneRuleEditorPreview();
        });
        popupZoneRuleChipPopover.appendChild(bs);
      });
    }
  }

  [1, 2, 3].forEach(rVal => {
    const br = document.createElement("button");
    br.type = "button";
    br.className = `popup-chip-opt-btn${!isIgnored && !isDerived && curRank === rVal ? " is-active" : ""}`;
    br.textContent = `#${rVal}`;
    br.addEventListener("click", () => applyCustomStep(curMargin, rVal));
    popupZoneRuleChipPopover.appendChild(br);
  });

  // Ignorar escalón individual o modo 1-clic "Solo {pax}p" (siempre conserva al menos 1 Pax activo)
  const activeRemainingCount = steps.filter(s => !ignoredSet.has(s)).length;
  if (isIgnored || activeRemainingCount > 1) {
    const bIgn = document.createElement("button");
    bIgn.type = "button";
    bIgn.className = `popup-chip-opt-btn${isIgnored ? " is-active" : ""}`;
    bIgn.textContent = isIgnored
      ? t("popupRuleChipRestorePax", `✅ Activar ${pax}p`, { pax })
      : t("popupRuleChipIgnorePax", `🚫 Ignorar ${pax}p`, { pax });
    bIgn.addEventListener("click", () => {
      if (isIgnored) {
        draftZoneIgnoredPax = normalizeIgnoredPax(draftZoneIgnoredPax.filter(n => n !== pax));
      } else {
        const nextIgn = normalizeIgnoredPax([...draftZoneIgnoredPax, pax]);
        if (steps.some(s => !nextIgn.includes(s))) {
          draftZoneIgnoredPax = nextIgn;
        }
      }
      updatePopupZoneRuleEditorPreview();
    });
    popupZoneRuleChipPopover.appendChild(bIgn);
  }

  if (steps.length > 1) {
    const isOnlyThisPax = !isIgnored && steps.every(s => s === pax || ignoredSet.has(s));
    const bOnly = document.createElement("button");
    bOnly.type = "button";
    bOnly.className = `popup-chip-opt-btn${isOnlyThisPax ? " is-active" : ""}`;
    bOnly.textContent = t("popupRuleChipOnlyPax", `🎯 Solo ${pax}p`, { pax });
    bOnly.title = t("popupRuleChipOnlyPaxTitle", `Ignora el resto de escalones para buscar y copiar únicamente ${pax}p`, { pax });
    bOnly.addEventListener("click", () => {
      // H5: Cubrir todo el rango 2..Math.max(maxStep, pax) para evitar filas derivadas fantasma
      const fullRange = [];
      const topLimit = Math.max(maxStep, pax);
      for (let n = 2; n <= topLimit; n++) {
        if (n !== pax) fullRange.push(n);
      }
      draftZoneIgnoredPax = normalizeIgnoredPax(fullRange);
      updatePopupZoneRuleEditorPreview();
    });
    popupZoneRuleChipPopover.appendChild(bOnly);
  }

  if (ignoredSet.size > 0) {
    const bAll = document.createElement("button");
    bAll.type = "button";
    bAll.className = "popup-chip-opt-btn";
    bAll.textContent = t("popupRuleChipRestoreAll", "↺ Todos");
    bAll.addEventListener("click", () => {
      draftZoneIgnoredPax = [];
      updatePopupZoneRuleEditorPreview();
    });
    popupZoneRuleChipPopover.appendChild(bAll);
  }

  const bClose = document.createElement("button");
  bClose.type = "button";
  bClose.className = "popup-chip-opt-btn";
  bClose.style.marginLeft = "auto";
  bClose.textContent = "✕";
  bClose.title = t("btnCalClose", "Cerrar");
  bClose.addEventListener("click", () => {
    renderZoneRuleChipPopover(null, catalogObj, zoneName, adultsList);
  });
  popupZoneRuleChipPopover.appendChild(bClose);
}

function renderInteractiveZoneRuleStepsAndPresets(catalogObj, zoneName, adultsList) {
  const curr = normalizeCurrencyCode(catalogObj?.currency, DEFAULT_BASE_CURRENCY);
  const rank = normalizeTargetRank(popupZoneRankSelect?.value || 1);
  const defM = normalizeMarginMagnitude(popupZoneMarginInput?.value, DEFAULT_COMP_MARGIN);
  const curCascadeStep = normalizeCascadeStep(popupZoneCascadeStepInput?.value ?? draftZoneCascadeStep, DEFAULT_CASCADE_STEP);
  draftZoneCascadeStep = curCascadeStep;
  const parsedComp = parseCustomCompRulesInput(popupZoneCustomMarginsInput?.value || "");
  const mode2N = normalizeMarginMode2N(popupZoneMarginMode2NSelect?.value);
  const maxPax = resolveEffectiveZoneMaxPax(adultsList, catalogObj, zoneName, 6);
  const presets = buildDynamicRulePresets(maxPax);

  // Placeholder dinámico adaptado al Pax máximo real de la zona
  if (popupZoneCustomMarginsInput && presets[0]) {
    popupZoneCustomMarginsInput.placeholder = `${t("ruleExamplePrefix", "Ej.")} ${presets[0].rule}`;
  }

  // Nivel básico: 3 estrategias rápidas claras
  if (popupZoneRulePresetsRow) {
    popupZoneRulePresetsRow.replaceChildren();
    const lbl = document.createElement("span");
    lbl.className = "rule-presets-lbl";
    lbl.textContent = t("popupRuleQuickStrategiesLbl", "Estrategia:");
    popupZoneRulePresetsRow.appendChild(lbl);

    const strategies = [
      {
        id: "std",
        label: t("popupRulePresetStd", "Estándar (-1)"),
        rank: 1,
        margin: 1,
        custom: "",
        title: t("popupRulePresetStdTitle", "Supera al competidor #1 por 1 en todas las capacidades")
      },
      {
        id: "tiered",
        label: t("popupRulePresetTiered", "Escalonada"),
        rank: 1,
        margin: 1,
        custom: presets[1]?.rule || "",
        title: t("popupRulePresetTieredTitle", "Mayor descuento en grupos grandes y ajuste fino en grupos pequeños")
      },
      {
        id: "cons",
        label: t("popupRulePresetCons", "Conservadora (#2)"),
        rank: 2,
        margin: 1,
        custom: "",
        title: t("popupRulePresetConsTitle", "Toma al 2.º competidor como referencia para proteger margen")
      }
    ];
    strategies.forEach(st => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "rule-preset-chip";
      btn.textContent = st.label;
      btn.title = st.title;
      btn.addEventListener("click", () => {
        if (popupZoneRankSelect) popupZoneRankSelect.value = String(st.rank);
        if (popupZoneMarginInput) popupZoneMarginInput.value = String(st.margin);
        if (st.id === "std") {
          draftZoneIgnoredPax = [];
          draftZoneCascadeStep = DEFAULT_CASCADE_STEP;
          if (popupZoneCascadeStepInput) popupZoneCascadeStepInput.value = String(DEFAULT_CASCADE_STEP);
        }
        if (popupZoneCustomMarginsInput) {
          pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
          popupZoneCustomMarginsInput.value = st.custom;
          pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
        }
        renderZoneRuleChipPopover(null, catalogObj, zoneName, adultsList);
        updatePopupZoneRuleEditorPreview();
      });
      popupZoneRulePresetsRow.appendChild(btn);
    });
  }

  // Ejemplos sintácticos en acordeón Avanzado
  if (popupZoneRuleExamplesRow) {
    popupZoneRuleExamplesRow.replaceChildren();
    const lblEx = document.createElement("span");
    lblEx.className = "rule-presets-lbl";
    lblEx.textContent = t("rulePresetsLabel", `Ejemplos (≤${maxPax}p):`, { max: maxPax });
    popupZoneRuleExamplesRow.appendChild(lblEx);
    presets.forEach(pr => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "rule-preset-chip";
      chip.textContent = pr.rule;
      chip.title = t("rulePresetClickHint", "Clic para cargar esta regla en el campo y poder editarla");
      chip.addEventListener("click", () => {
        if (!popupZoneCustomMarginsInput) return;
        pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
        popupZoneCustomMarginsInput.value = pr.rule;
        pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value);
        popupZoneCustomMarginsInput.focus();
        updatePopupZoneRuleEditorPreview();
      });
      popupZoneRuleExamplesRow.appendChild(chip);
    });
  }

  // Chips interactivos por capacidad (abre micro-selector inline sin editar texto manualmente)
  if (popupZoneRuleStepsPreview) {
    popupZoneRuleStepsPreview.replaceChildren();
    const steps = Array.isArray(adultsList) && adultsList.length > 0
      ? [...new Set(adultsList.filter(n => Number.isInteger(n) && n >= 2 && n <= 30))].sort((a, b) => b - a)
      : Array.from({ length: Math.max(1, maxPax - 1) }, (_, idx) => maxPax - idx);
    const minComp = getMinCompetitivePax({ customMargins: parsedComp.customMargins, customRanks: parsedComp.customRanks });
    const hasAnyCustomRank = Object.keys(parsedComp.customRanks).length > 0;

    if (!hasAnyCustomRank) {
      const refTag = document.createElement("span");
      refTag.style.marginRight = "4px";
      refTag.style.fontWeight = "700";
      refTag.textContent = `Ref #${rank} ·`;
      popupZoneRuleStepsPreview.appendChild(refTag);
    }

    const ignoredSet = new Set(normalizeIgnoredPax(draftZoneIgnoredPax));
    const hasActiveAtOrAboveMin = steps.some(s => !ignoredSet.has(s) && s >= minComp);
    const activeStepsDesc = steps.filter(s => !ignoredSet.has(s));
    steps.forEach(a => {
      const k = String(a);
      const isIgnored = ignoredSet.has(a);
      const isDerived = !isIgnored && hasActiveAtOrAboveMin && a < minComp;
      const m = Object.hasOwn(parsedComp.customMargins, k) ? parsedComp.customMargins[k] : defM;
      const r = Object.hasOwn(parsedComp.customRanks, k) ? parsedComp.customRanks[k] : rank;
      const isExplicit = !isIgnored && (Object.hasOwn(parsedComp.customMargins, k) || Object.hasOwn(parsedComp.customRanks, k));
      const isSelected = activeChipPopoverPax === a;
      const prevActivePax = activeStepsDesc.filter(s => s > a).slice(-1)[0] || (a + 1);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.pax = String(a);
      btn.className = `rule-step-btn${isIgnored ? " is-ignored" : (isExplicit ? " is-active" : (isDerived ? " is-derived" : ""))}`;
      btn.setAttribute("aria-pressed", String(isSelected));
      btn.textContent = isIgnored
        ? `${a}p: 🚫`
        : (isDerived
            ? `${a}p: ${prevActivePax}p-${curCascadeStep}`
            : `${a}p: -${formatMoneyAmount(m, curr)}${hasAnyCustomRank ? ` #${r}` : ""}`);
      btn.title = isIgnored
        ? t("popupRuleChipIgnoredHint", `Ignorado al buscar y copiar — clic para reactivar ${a}p`, { pax: a })
        : t("popupRuleChipEditHint", `Clic para ajustar ${a}p rápidamente`, { pax: a });
      btn.addEventListener("click", () => {
        if (activeChipPopoverPax === a) {
          renderZoneRuleChipPopover(null, catalogObj, zoneName, adultsList);
        } else {
          renderZoneRuleChipPopover(a, catalogObj, zoneName, adultsList);
        }
        renderInteractiveZoneRuleStepsAndPresets(catalogObj, zoneName, adultsList);
      });
      popupZoneRuleStepsPreview.appendChild(btn);
    });

    const modeSpan = document.createElement("span");
    modeSpan.style.marginLeft = "4px";
    modeSpan.style.color = "var(--text-muted)";
    modeSpan.textContent = mode2N === "per_stay" ? "(2N: ×1)" : "(2N: ×2)";
    popupZoneRuleStepsPreview.appendChild(modeSpan);
  }

  // Resumen en lenguaje natural + píldora de pestañas ahorradas (derivadas + ignoradas)
  const draftRule = {
    targetRank: rank,
    defaultMargin: defM,
    customMargins: parsedComp.customMargins,
    customRanks: parsedComp.customRanks,
    marginMode2N: mode2N,
    ignoredPax: normalizeIgnoredPax(draftZoneIgnoredPax),
    cascadeStep: curCascadeStep
  };
  const natRes = formatZoneRuleNaturalSummary(draftRule, adultsList, curr, getResolvedUiLang());
  if (popupZoneRuleNaturalSummary) {
    popupZoneRuleNaturalSummary.textContent = natRes.summaryText;
  }
  if (popupZoneRuleSavedTabsPill) {
    const savedTotal = Number(natRes.savedTabsCount ?? natRes.derivedCount ?? 0);
    const showPill = savedTotal > 0;
    popupZoneRuleSavedTabsPill.classList.toggle("hidden", !showPill);
    if (showPill) {
      if (natRes.ignoredCount > 0) {
        popupZoneRuleSavedTabsPill.textContent = t(
          "popupRuleSavedTabsCombinedBadge",
          `⚡ ${savedTotal} pestaña(s) omitida(s) (${natRes.savedTabsRangeText})`,
          { count: savedTotal, range: natRes.savedTabsRangeText }
        );
      } else {
        popupZoneRuleSavedTabsPill.textContent = t(
          "popupRuleSavedTabsBadge",
          `⚡ ${natRes.derivedCount} pestaña(s) ahorrada(s) (${natRes.derivedRangeText} en cascada)`,
          { count: natRes.derivedCount, range: natRes.derivedRangeText }
        );
      }
    }
  }
  if (activeChipPopoverPax !== null) {
    renderZoneRuleChipPopover(activeChipPopoverPax, catalogObj, zoneName, adultsList);
  } else if (popupZoneRuleChipPopover) {
    popupZoneRuleChipPopover.classList.add("hidden");
  }
  updateZoneRuleEditorLockState();
}

async function initPopup() {
  const rmVer = document.getElementById("popupRoadmapCurVer");
  if (rmVer) rmVer.textContent = APP_DISPLAY_VERSION;

  // Stage 0 Fast-Path: leer estado crítico y pestañas en paralelo ANTES de cargar diccionarios i18n
  const earlyStoragePromise = browser.storage.local.get([
    "syncState",
    "uiLanguage",
    "selectedGroupId",
    "extensionEnabled",
    "extensionMeta",
    "pendingUpdateNotice",
    "themeConfig",
    "hasSeenOnboarding",
    "propertiesCatalog",
    "autoCopyAfterCascade",
    CALENDAR_SCAN_HISTORY_KEY
  ]).catch(() => ({}));
  const earlyGroupsPromise = browser.tabGroups.query({}).catch(() => []);
  const earlyActiveTabPromise = browser.tabs.query({ active: true, currentWindow: true }).catch(() => []);

  const stored = await earlyStoragePromise;
  const fallbackTheme = {
    mode: "dark",
    seasonMode: "auto",
    custom: { bgDark: "#0d1117", bgPanel: "#161b22", accent: "#58a6ff" }
  };
  applyThemeToDOM(stored.themeConfig || fallbackTheme);
  applyPopupPowerState(stored.extensionEnabled !== false, false);
  renderAutoCopyToggleUI(stored.autoCopyAfterCascade === true);
  if (stored.extensionEnabled !== false && stored.syncState && stored.syncState.active) {
    renderProgressState(stored.syncState);
  }
  if (statusDiv) statusDiv.classList.remove("is-booting");

  await initI18nLanguage(stored.uiLanguage || "auto");
  applyI18nToDOM(document);

  renderLastUpdatedMetaUI(stored.extensionMeta);
  applyPopupPowerState(stored.extensionEnabled !== false, false);
  renderAutoCopyToggleUI(stored.autoCopyAfterCascade === true);
  if (latestSyncStateSnapshot && latestSyncStateSnapshot.active && stored.extensionEnabled !== false) {
    renderProgressState(latestSyncStateSnapshot);
  }
  if (stored.extensionEnabled === false) {
    browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "consume_pending_game" }).then((rr) => {
      if (rr && rr.ok && rr.pendingGameLaunch && typeof globalThis.__brpLaunchRelaxFromRest === "function") {
        setTimeout(() => { globalThis.__brpLaunchRelaxFromRest(); }, 180);
      }
    }).catch(() => {});
  }
  syncLanguageUIButtons();
  cachedCalendarScanHistory = pruneCalendarScanHistoryMap(stored[CALENDAR_SCAN_HISTORY_KEY]);
  browser.runtime.sendMessage({ action: "pingWorkActivity", category: "config" }).catch(() => {});
  setSelectedCalendarDate(getTodayISO());
  setActiveDecimalSeparator(normalizeDecimalSeparator(stored.propertiesCatalog?.decimalSeparator));
  applyThemeToDOM(stored.themeConfig || fallbackTheme);

  if (!stored.hasSeenOnboarding) {
    renderOnboardingStep(0);
    onboardingModal.classList.remove("hidden");
    onboardingFocusTrap.activate(btnObNext);
  } else if (stored.extensionEnabled !== false && stored.pendingUpdateNotice && !stored.pendingUpdateNotice.seen) {
    showUpdateNoticeCard(stored.pendingUpdateNotice, false);
  }

  // Apertura instantánea paralela: permisos, deshacer y campana NO bloquean la carga de grupos ni la animación
  const [preGroups, preActiveTabs] = await Promise.all([earlyGroupsPromise, earlyActiveTabPromise]);
  const [didRenderFromGroups] = await Promise.all([
    initPopupGroups(true, { groups: preGroups, stored, activeTabs: preActiveTabs }),
    refreshPopupPermissionsUI(),
    refreshPopupHeaderUndoUI(),
    syncBookingHostPermissionBanner(),
    typeof refreshPopupNotifBadge === "function" ? refreshPopupNotifBadge() : Promise.resolve(),
    maybeShowMonthlyWelcome(stored)
  ]);
  if (!didRenderFromGroups) {
    await renderPopupPropsView(stored.propertiesCatalog || null);
  }
}

groupSelect.addEventListener("change", () => {
  setDomCalendarOpen(false);
  const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || groupSelect.value;
  recordPerfLog("INFO", "UI_CLICK", `Cambio manual de grupo seleccionado a "${gName}".`);
  syncGroupDatePreview(Number(groupSelect.value));
});

if (btnRefreshGroup) {
  btnRefreshGroup.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;
    isSyncActive = true;
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón "🔄 Refrescar" pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({ action: "refreshGroupTabs", groupId }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}

if (btnLoadDerivedTabs) {
  btnLoadDerivedTabs.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;
    isSyncActive = true;
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón manual "${btnLoadDerivedTabs.textContent}" pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({ action: "loadDerivedGroupTabs", groupId }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}

if (btnWakeGroup) {
  btnWakeGroup.addEventListener("click", () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;
    isSyncActive = true;
    syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
    if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
    const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
    recordPerfLog("INFO", "UI_CLICK", `Botón "⚡ Despertar" pulsado en grupo "${gName}".`);
    browser.runtime.sendMessage({ action: "wakeUpGroupTabs", groupId }).then(res => {
      if (res && res.busy) {
        isSyncActive = false;
        statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
      }
    }).catch(() => { isSyncActive = false; });
  });
}

function sendProcessRequest(mode, customDate = null) {
  const groupId = Number(groupSelect.value);
  if (Number.isNaN(groupId)) return;

  if (mode === "customDate" || mode === "customDate2N") {
    if (!customDate) {
      statusDiv.textContent = t("warnSelectDate");
      return;
    }
    if (customDate < getTodayISO()) {
      statusDiv.textContent = t("warnNoPastDate");
      return;
    }
  }

  isSyncActive = true;
  syncHealthBar.classList.add("hidden");
  if (pastDateAlertBar) pastDateAlertBar.classList.add("hidden");
  if (alertDeckWrap) alertDeckWrap.classList.add("hidden");
  if (zoneMismatchBar) zoneMismatchBar.classList.add("hidden");
    if (occupancyHealthBar) occupancyHealthBar.classList.add("hidden");
    if (filterParityAlertBar) filterParityAlertBar.classList.add("hidden");
    if (suggestedOwnAlertBar) suggestedOwnAlertBar.classList.add("hidden");
    if (availabilityStatusBar) availabilityStatusBar.classList.add("hidden");
  const gName = groupSelect.options[groupSelect.selectedIndex]?.textContent || String(groupId);
  recordPerfLog("INFO", "UI_CLICK", `Acción "${mode}"${customDate ? ` (${customDate})` : ""} solicitada sobre grupo "${gName}".`);
  browser.runtime.sendMessage({ action: "processTabs", groupId, mode, customDate }).then(res => {
    if (res && res.busy) {
      isSyncActive = false;
      statusDiv.textContent = res.msg || t("warnOpBusy", "⚠️ Hay otra operación en curso.", { busyBy: "" });
    }
  }).catch(() => { isSyncActive = false; });
}

btnStop.addEventListener("click", () => {
  btnStop.disabled = true;
  btnStop.textContent = t("btnStopping");
  recordPerfLog("WARN", "UI_CLICK", "Botón 'Detener actualización' pulsado en popup.");
  browser.runtime.sendMessage({ action: "stopProcess" }).then(res => {
    if (res && res.forcedReset) {
      renderProgressState({ active: false, current: 0, total: 0, msg: res.msg || t("statusReady", "Listo para sincronizar") });
    }
  }).catch(() => {}).finally(() => {
    btnStop.disabled = false;
    btnStop.textContent = t("btnStopSync");
  });
});

function openFullWebGuideTab(sectionHash = "") {
  const ctxHash = sectionHash || (
    lastMainTabTarget === "propsView" ? "#sec-own-props"
    : lastMainTabTarget === "backupView" ? "#sec-vault-backups"
    : lastMainTabTarget === "themeView" ? "#sec-themes"
    : "#sec-wizard"
  );
  openOrFocusExtensionPage("guide.html", ctxHash).finally(() => window.close());
}

const btnObOpenFullGuide = document.getElementById("btnObOpenFullGuide");
const btnDevOpenFullGuide = document.getElementById("btnDevOpenFullGuide");
if (btnObOpenFullGuide) btnObOpenFullGuide.addEventListener("click", () => openFullWebGuideTab());
if (btnDevOpenFullGuide) btnDevOpenFullGuide.addEventListener("click", () => openFullWebGuideTab("#sec-trouble"));

document.getElementById("btnPrevDay").addEventListener("click", () => sendProcessRequest("prevDay"));
document.getElementById("btnNextDay").addEventListener("click", () => sendProcessRequest("nextDay"));
document.getElementById("btnPrevBlock").addEventListener("click", () => sendProcessRequest("prevBlock"));
document.getElementById("btnNextBlock").addEventListener("click", () => sendProcessRequest("nextBlock"));

document.getElementById("btnJumpDate").addEventListener("click", () => {
  setDomCalendarOpen(false);
  sendProcessRequest("customDate", selectedCalendarISO);
});

document.getElementById("btnJumpDate2N").addEventListener("click", () => {
  setDomCalendarOpen(false);
  sendProcessRequest("customDate2N", selectedCalendarISO);
});

document.querySelectorAll("[data-mode]").forEach(btn => {
  btn.addEventListener("click", (e) => sendProcessRequest(e.currentTarget.dataset.mode));
});

// ==========================================
// 5. BITÁCORA INTEGRAL DE EVENTOS (500 LOGS + FILTROS + DESCARGA .LOG)
// ==========================================
const btnTogglePopupLogs = document.getElementById("btnTogglePopupLogs");
const popupLogsPanel = document.getElementById("popupLogsPanel");
const popupLogFilter = document.getElementById("popupLogFilter");
const popupLogsContainer = document.getElementById("popupLogsContainer");
const btnRefreshPopupLogs = document.getElementById("btnRefreshPopupLogs");
const btnCopyPopupLogs = document.getElementById("btnCopyPopupLogs");
const btnDownloadPopupLogs = document.getElementById("btnDownloadPopupLogs");
const btnClearPopupLogs = document.getElementById("btnClearPopupLogs");

async function renderPopupDebugLogs() {
  const allLogs = await getPerfLogs();
  const cat = popupLogFilter ? popupLogFilter.value : "ALL";
  const logs = filterPerfLogs(allLogs, cat);
  popupLogsContainer.replaceChildren();

  if (logs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "debug-log-line";
    empty.textContent = t("logsEmpty");
    popupLogsContainer.appendChild(empty);
    return;
  }

  groupConsecutivePerfLogs([...logs].reverse()).forEach(({ entry, count }) => {
    const line = document.createElement("div");
    line.className = "debug-log-line";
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
    popupLogsContainer.appendChild(line);
  });
}

if (btnTogglePopupLogs) {
  btnTogglePopupLogs.addEventListener("click", async () => {
    const willShow = popupLogsPanel.classList.contains("hidden");
    popupLogsPanel.classList.toggle("hidden", !willShow);
    btnTogglePopupLogs.textContent = willShow ? t("btnHideLogs") : t("btnShowLogs");
    if (willShow) {
      await renderPopupDebugLogs();
    }
  });
}

if (popupLogFilter) {
  popupLogFilter.addEventListener("change", () => renderPopupDebugLogs());
}

if (btnRefreshPopupLogs) {
  btnRefreshPopupLogs.addEventListener("click", () => renderPopupDebugLogs());
}

if (btnCopyPopupLogs) {
  btnCopyPopupLogs.addEventListener("click", async () => {
    const allLogs = await getPerfLogs();
    const cat = popupLogFilter ? popupLogFilter.value : "ALL";
    const text = filterPerfLogs(allLogs, cat).map(formatLogLine).join("\n");
    try {
      await navigator.clipboard.writeText(text || t("logsEmpty", "Sin registros."));
      btnCopyPopupLogs.textContent = t("btnLogCopied");
      setTimeout(() => { btnCopyPopupLogs.textContent = t("btnLogCopy"); }, 2000);
    } catch {}
  });
}

if (btnDownloadPopupLogs) {
  btnDownloadPopupLogs.addEventListener("click", async () => {
    const allLogs = await getPerfLogs();
    const cat = popupLogFilter ? popupLogFilter.value : "ALL";
    downloadPerfLogsFile(allLogs, cat);
  });
}

if (btnClearPopupLogs) {
  btnClearPopupLogs.addEventListener("click", async () => {
    await clearPerfLogs();
    await renderPopupDebugLogs();
  });
}


// Soporte de teclado WCAG 2.1 AA: cerrar menús, diálogos y calendario con tecla Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if ((hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden")) || (hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden"))) {
      e.preventDefault();
      closeHeaderPopovers(true);
    } else if (!confirmModal.classList.contains("hidden")) {
      e.preventDefault();
      closePopupConfirmModal();
    } else if (!onboardingModal.classList.contains("hidden")) {
      e.preventDefault();
      closeOnboarding();
    } else if (document.querySelector("details.row-more-menu[open]")) {
      e.preventDefault();
      let focusSummary = null;
      document.querySelectorAll("details.row-more-menu[open]").forEach(m => {
        m.open = false;
        if (!focusSummary) focusSummary = m.querySelector("summary");
      });
      if (focusSummary) focusSummary.focus();
    } else if (popupZoneRuleEditor && !popupZoneRuleEditor.classList.contains("hidden")) {
      e.preventDefault();
      if (activeChipPopoverPax !== null) {
        const closedPax = activeChipPopoverPax;
        activeChipPopoverPax = null;
        if (popupZoneRuleChipPopover) {
          popupZoneRuleChipPopover.classList.add("hidden");
          popupZoneRuleChipPopover.replaceChildren();
        }
        updatePopupZoneRuleEditorPreview();
        const originChip = popupZoneRuleStepsPreview?.querySelector(`.rule-step-btn[data-pax="${closedPax}"]`);
        if (originChip) originChip.focus();
      } else {
        setPopupZoneRuleEditorOpen(false);
        if (btnTogglePopupZoneRule) btnTogglePopupZoneRule.focus();
      }
    } else if (!domCalendarPanel.classList.contains("hidden")) {
      e.preventDefault();
      setDomCalendarOpen(false);
      btnToggleDomCal.focus();
    }
  }
});



// ==========================================
// 6. ALOJAMIENTOS PROPIOS POR ZONA, MODO MARCADO 1-CLIC Y PALABRAS CLAVE
// ==========================================
const btnQuickTaggingToggle = document.getElementById("btnQuickTaggingToggle");
const btnGoToPropsView = document.getElementById("btnGoToPropsView");
const copyPricesBar = document.getElementById("copyPricesBar");
const copyPricesPropSelect = document.getElementById("copyPricesPropSelect");
const btnCopyGroupPrices = document.getElementById("btnCopyGroupPrices");
const btnCopyGroupPricesDay2 = document.getElementById("btnCopyGroupPricesDay2");
let copyPricesResetTimerDay2 = null;
const btnReloadPendingTabs = document.getElementById("btnReloadPendingTabs");
let pendingCopyTabIds = [];
let copyPricesResetTimer = null;
let copyPricesReadyState = false;

let sessionCopyRefreshTimer = null;
let stuckLoadingPollTimer = null;
const popupPropsActiveZone = document.getElementById("popupPropsActiveZone");
const popupPropsCountChip = document.getElementById("popupPropsCountChip");
const chkPopupTaggingMode = document.getElementById("chkPopupTaggingMode");
const chkPopupHighlightOwn = document.getElementById("chkPopupHighlightOwn");
const chkPopupCrossZone = document.getElementById("chkPopupCrossZone");
const chkPopupFloorCmp = document.getElementById("chkPopupFloorCmp");
const chkPopupRanking = document.getElementById("chkPopupRanking");
const chkPopupIgnoreNew = document.getElementById("chkPopupIgnoreNew");
const chkPopupAvailAlerts = document.getElementById("chkPopupAvailAlerts");
const popupAnalyticsCount = document.getElementById("popupAnalyticsCount");
const popupPropSavedToast = document.getElementById("popupPropSavedToast");
const popupKwSavedToast = document.getElementById("popupKwSavedToast");
const popupCurrencySelect = document.getElementById("popupCurrencySelect");
const popupDecimalSepSelect = document.getElementById("popupDecimalSepSelect");
const obCurrencySelect = document.getElementById("obCurrencySelect");
let popupActiveCurrency = DEFAULT_BASE_CURRENCY;
const chkPopupHighlightKw = document.getElementById("chkPopupHighlightKw");
const btnPopupKwPicker = document.getElementById("btnPopupKwPicker");
const chkPopupAutoCopyReady = document.getElementById("chkPopupAutoCopyReady");
const lblPopupNotifyReadyWrap = document.getElementById("lblPopupNotifyReadyWrap");
const chkPopupNotifyReady = document.getElementById("chkPopupNotifyReady");
const chkPopupRestReminderEnabled = document.getElementById("chkPopupRestReminderEnabled");
const selPopupRestMinutes = document.getElementById("selPopupRestMinutes");
const popupRestCustomRow = document.getElementById("popupRestCustomRow");
const inpPopupRestCustomMin = document.getElementById("inpPopupRestCustomMin");
const btnApplyPopupRestCustom = document.getElementById("btnApplyPopupRestCustom");
const popupRestCustomErr = document.getElementById("popupRestCustomErr");
const chkPopupNotifyCopy = document.getElementById("chkPopupNotifyCopy");
const chkPopupDesktopNotif = document.getElementById("chkPopupDesktopNotif");
const chkPopupNotifySound = document.getElementById("chkPopupNotifySound");
const chkPopupFilterPrompt = document.getElementById("chkPopupFilterPrompt");
const chkPopupSugOwnAlerts = document.getElementById("chkPopupSugOwnAlerts");
const popupPropNameInput = document.getElementById("popupPropNameInput");
const popupPropPax2Input = document.getElementById("popupPropPax2Input");
const popupPax2Preview = document.getElementById("popupPax2Preview");
const btnPopupAddProp = document.getElementById("btnPopupAddProp");
const popupPropColorRow = document.getElementById("popupPropColorRow");
const popupPropsList = document.getElementById("popupPropsList");
const popupKwInput = document.getElementById("popupKwInput");
const btnPopupAddKw = document.getElementById("btnPopupAddKw");
const popupKwColorRow = document.getElementById("popupKwColorRow");
const popupRefColorRow = document.getElementById("popupRefColorRow");
const btnPopupResetRefColor = document.getElementById("btnPopupResetRefColor");
const popupPatternColorRow = document.getElementById("popupPatternColorRow");
const btnPopupResetPatternColor = document.getElementById("btnPopupResetPatternColor");
const popupKwList = document.getElementById("popupKwList");

let popupSelectedPropColor = DEFAULT_HIGHLIGHT_HEX;
let popupSelectedKwColor = DEFAULT_KEYWORD_HEX;

function getPopupActiveZoneName() {
  const opt = groupSelect && groupSelect.options[groupSelect.selectedIndex];
  if (!opt || opt.disabled) return "";
  return String(opt.dataset.rawTitle || opt.textContent || "").trim();
}

function renderPopupSwatchRow(container, selectedHex, onPick) {
  if (!container) return;
  container.replaceChildren();
  HIGHLIGHT_COLOR_PALETTE.forEach(entry => {
    const colorLbl = getHighlightColorLabel(entry);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `hl-swatch-btn ${entry.hex === selectedHex ? "selected" : ""}`;
    btn.style.backgroundColor = entry.hex;
    btn.title = colorLbl;
    btn.setAttribute("aria-label", t("ariaColorHex", `Color ${colorLbl}`, { hex: colorLbl }));
    btn.addEventListener("click", () => onPick(entry.hex));
    container.appendChild(btn);
  });
}

function updatePopupPax2Preview() {
  const lblPopupPropPax2 = document.getElementById("lblPopupPropPax2");
  if (lblPopupPropPax2) {
    const sym = getCurrencyMeta(popupActiveCurrency).symbol;
    lblPopupPropPax2.textContent = t("lblQuickPropBaseRate", `Base ${sym}/n`, { curr: sym });
  }
  if (!popupPax2Preview || !popupPropPax2Input) return;
  const r = parsePositiveRate(popupPropPax2Input.value, DEFAULT_PAX2_MIN_RATE);
  popupPax2Preview.textContent = `1N: ${formatMoneyAmount(r, popupActiveCurrency)} · 2N: ${formatMoneyAmount(r * 2, popupActiveCurrency)}`;
}

async function savePopupCatalog(nextCatalog, logMsg = "", undoSpec = null) {
  const clean = normalizePropertiesCatalog(nextCatalog);
  const res = await browser.runtime.sendMessage({
    action: "catalogSaveState",
    catalog: clean,
    logMsg,
    undoSpec
  }).catch(() => null);
  if (!res || !res.ok) {
    if (undoSpec) await pushLocalUndoSnapshot(undoSpec);
    const wr = await safeStorageSet({ propertiesCatalog: clean });
    if (wr.ok && logMsg) {
      recordPerfLog("INFO", "CATALOG", logMsg);
    }
  }
  await renderPopupPropsView();
}

async function renderPopupPropsView(catalogOverride = null) {
  const rawCatalog = catalogOverride
    ? catalogOverride
    : (await browser.storage.local.get("propertiesCatalog")).propertiesCatalog;
  const catalog = normalizePropertiesCatalog(rawCatalog);
  const activeZone = getPopupActiveZoneName();
  const normZone = normalizeTextAscii(activeZone);

  const zoneItems = activeZone
    ? catalog.items.filter(it => normalizeTextAscii(it.zone) === normZone)
    : catalog.items;

  if (btnQuickTaggingToggle) {
    btnQuickTaggingToggle.classList.toggle("is-on", catalog.taggingModeEnabled);
    btnQuickTaggingToggle.textContent = catalog.taggingModeEnabled
      ? t("tagModeOn")
      : t("tagModeOff");
  }

  if (btnGoToPropsView) {
    btnGoToPropsView.textContent = activeZone
      ? t("propsPillCount", "", { count: zoneItems.length })
      : t("propsPillCount", "", { count: catalog.items.length });
  }

  if (popupPropsActiveZone) {
    popupPropsActiveZone.textContent = activeZone || t("allZonesLabel");
  }
  if (popupPropsCountChip) {
    popupPropsCountChip.textContent = t("propsZoneCountChip", "", { zoneCount: zoneItems.length, totalCount: catalog.items.length });
  }
  if (chkPopupTaggingMode) chkPopupTaggingMode.checked = catalog.taggingModeEnabled;
  if (chkPopupHighlightOwn) chkPopupHighlightOwn.checked = catalog.highlightEnabled;
  if (chkPopupCrossZone) chkPopupCrossZone.checked = catalog.crossZoneHighlightEnabled !== false;
  if (chkPopupFloorCmp) chkPopupFloorCmp.checked = catalog.compareFloorRateEnabled !== false;
  if (chkPopupRanking) chkPopupRanking.checked = catalog.rankingEnabled !== false;
  if (chkPopupIgnoreNew) chkPopupIgnoreNew.checked = catalog.ignoreLowReviewCompetitors !== false;
  if (chkPopupAvailAlerts) chkPopupAvailAlerts.checked = catalog.availabilityAlertsEnabled !== false;
  if (chkPopupCopyGreen) chkPopupCopyGreen.checked = catalog.copyHighlightUnchangedEnabled !== false;
  if (chkPopupSmoothFlatComp) chkPopupSmoothFlatComp.checked = catalog.smoothFlatCompetitorEnabled !== false;
  if (chkPopupUseOrigPrice) chkPopupUseOrigPrice.checked = Boolean(catalog.useOriginalUndiscountedPrice);
  if (chkPopupAutoCopyReady) chkPopupAutoCopyReady.checked = Boolean(cachedAutoCopyEnabled);
  if (chkPopupNotifyReady) chkPopupNotifyReady.checked = catalog.notifyOnPricesReady !== false;
  syncPopupAutoCopyNotifyMutualExclusionUI(cachedAutoCopyEnabled);
  renderPopupRestReminderUI(catalog);
  if (chkPopupNotifyCopy) chkPopupNotifyCopy.checked = catalog.notifyOnCopy !== false;
  if (chkPopupDesktopNotif) chkPopupDesktopNotif.checked = Boolean(catalog.desktopNotificationsEnabled);
  if (chkPopupNotifySound) chkPopupNotifySound.checked = Boolean(catalog.notifySoundEnabled);
  if (chkPopupFilterPrompt) chkPopupFilterPrompt.checked = catalog.filterPropagationPromptEnabled !== false;
  if (chkPopupSugOwnAlerts) chkPopupSugOwnAlerts.checked = catalog.suggestedOwnAlertsEnabled !== false;
  if (btnPopupKwPicker) {
    btnPopupKwPicker.classList.toggle("is-on", Boolean(catalog.keywordPickerModeEnabled));
    btnPopupKwPicker.textContent = catalog.keywordPickerModeEnabled
      ? t("btnKwPickerOn", "🎯 Elegir en Booking: ON")
      : t("btnKwPickerOff", "🎯 Elegir en Booking: OFF");
  }
  if (selPopupNearbyRadius) selPopupNearbyRadius.value = String(normalizeNearbyFallbackRadiusKm(catalog.nearbyFallbackRadiusKm, DEFAULT_NEARBY_FALLBACK_RADIUS_KM));
  const bpInp = document.getElementById("popupBrandPatternsInput");
  const bpCntEl = document.getElementById("popupBrandPatternsCount");
  if (bpCntEl) bpCntEl.textContent = String((catalog.brandPatterns || []).length);

  const popupIgnoredCompList = document.getElementById("popupIgnoredCompList");
  const popupIgnoredCompCount = document.getElementById("popupIgnoredCompCount");
  const allIgn = Array.isArray(catalog.ignoredCompetitors) ? catalog.ignoredCompetitors : [];
  const scopedIgn = activeZone
    ? allIgn.filter(it => !it.zone || normalizeTextAscii(it.zone) === normZone)
    : allIgn;
  if (popupIgnoredCompCount) popupIgnoredCompCount.textContent = String(scopedIgn.length);
  if (popupIgnoredCompList) {
    popupIgnoredCompList.replaceChildren();
    if (scopedIgn.length === 0) {
      const empty = document.createElement("div");
      empty.style.fontSize = "10px";
      empty.style.color = "var(--text-muted)";
      empty.textContent = t("ignoredCompEmpty", "Sin competidores ignorados en esta zona.");
      popupIgnoredCompList.appendChild(empty);
    } else {
      scopedIgn.forEach(it => {
        const pill = document.createElement("span");
        pill.className = "popup-kw-pill";
        pill.style.borderColor = "#64748b";
        pill.style.background = "rgba(148, 163, 184, 0.14)";
        const zSuffix = (!activeZone && it.zone) ? ` (${it.zone})` : "";
        const txt = document.createElement("span");
        txt.textContent = `🚫 ${it.name}${zSuffix}`;
        const btnDel = document.createElement("button");
        btnDel.type = "button";
        btnDel.className = "popup-kw-del";
        btnDel.textContent = "↩️";
        btnDel.title = t("btnUnignoreTitle", "Dejar de ignorar este competidor");
        btnDel.addEventListener("click", async () => {
          const r = await browser.runtime.sendMessage({
            action: "catalogQuickToggleIgnoreCompetitor",
            itemId: it.id,
            remove: true
          }).catch(() => null);
          if (r && r.ok) {
            await renderPopupPropsView();
            await refreshPopupHeaderUndoUI();
            const curGid = Number(groupSelect.value);
            if (!Number.isNaN(curGid)) await syncGroupDatePreview(curGid);
          }
        });
        pill.append(txt, btnDel);
        popupIgnoredCompList.appendChild(pill);
      });
    }
  }
  const kwCntEl = document.getElementById("popupKwCount");
  if (kwCntEl) kwCntEl.textContent = String((catalog.keywords || []).length);
  const cleanPill = document.getElementById("cleanModePill");
  if (cleanPill) cleanPill.classList.toggle("hidden", catalog.highlightEnabled !== false);
  if (bpInp && document.activeElement !== bpInp) bpInp.value = (catalog.brandPatterns || []).join(", ");
  const bpSugWrap = document.getElementById("popupBrandPatternsSuggestions");
  if (bpSugWrap) {
    const suggestions = detectSuggestedBrandPatterns(catalog, 4);
    bpSugWrap.replaceChildren();
    if (suggestions.length === 0) {
      bpSugWrap.classList.add("hidden");
    } else {
      bpSugWrap.classList.remove("hidden");
      const lbl = document.createElement("span");
      lbl.textContent = t("lblDetectedBrandPatterns", "💡 Detectados en tu catálogo:");
      bpSugWrap.appendChild(lbl);
      suggestions.forEach(sug => {
        const chip = document.createElement("span");
        chip.className = "pat-suggest-chip";
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "pat-suggest-add";
        addBtn.textContent = `+ ${sug.pattern} (${sug.count})`;
        addBtn.title = t("btnAddDetectedPatternTitle", `Añadir «${sug.pattern}» a tus patrones de marca propia`, { pattern: sug.pattern });
        addBtn.addEventListener("click", async () => {
          const st = await browser.storage.local.get("propertiesCatalog");
          const curCat = normalizePropertiesCatalog(st.propertiesCatalog);
          const nextPats = parseBrandPatternsInput([...(curCat.brandPatterns || []), sug.pattern].join(","));
          await savePopupCatalog({ ...curCat, brandPatterns: nextPats }, `Patrón sugerido añadido: "${sug.pattern}".`);
        });
        const disBtn = document.createElement("button");
        disBtn.type = "button";
        disBtn.className = "pat-suggest-dismiss";
        disBtn.textContent = "×";
        disBtn.title = t("btnDismissDetectedPatternTitle", `Descartar «${sug.pattern}» para no volver a sugerirlo`, { pattern: sug.pattern });
        disBtn.addEventListener("click", async () => {
          const st = await browser.storage.local.get("propertiesCatalog");
          const curCat = normalizePropertiesCatalog(st.propertiesCatalog);
          const nextDis = parseBrandPatternsInput([...(curCat.dismissedBrandPatterns || []), sug.pattern].join(","));
          await savePopupCatalog({ ...curCat, dismissedBrandPatterns: nextDis }, `Sugerencia de patrón descartada: "${sug.pattern}".`);
        });
        chip.append(addBtn, disBtn);
        bpSugWrap.appendChild(chip);
      });
    }
  }
  if (popupAnalyticsCount) {
    const activeCount = [
      catalog.crossZoneHighlightEnabled !== false,
      catalog.compareFloorRateEnabled !== false,
      catalog.rankingEnabled !== false,
      catalog.ignoreLowReviewCompetitors !== false,
      catalog.availabilityAlertsEnabled !== false,
      catalog.copyHighlightUnchangedEnabled !== false,
      catalog.smoothFlatCompetitorEnabled !== false,
      Boolean(catalog.useOriginalUndiscountedPrice),
      Boolean(cachedAutoCopyEnabled),
      catalog.notifyOnPricesReady !== false,
      catalog.notifyOnCopy !== false,
      Boolean(catalog.desktopNotificationsEnabled),
      Boolean(catalog.notifySoundEnabled),
      catalog.filterPropagationPromptEnabled !== false,
      catalog.suggestedOwnAlertsEnabled !== false
    ].filter(Boolean).length;
    popupAnalyticsCount.textContent = `(${activeCount}/15)`;
  }
  if (activeZone) {
    renderPopupZoneRuleBar(catalog, activeZone, lastActiveGroupAdultsList);
  }
  popupActiveCurrency = normalizeCurrencyCode(catalog.currency, DEFAULT_BASE_CURRENCY);
  if (popupCurrencySelect) populateCurrencySelect(popupCurrencySelect, popupActiveCurrency, getResolvedUiLang());
  if (obCurrencySelect) populateCurrencySelect(obCurrencySelect, popupActiveCurrency, getResolvedUiLang());
  const cleanDecSep = normalizeDecimalSeparator(catalog.decimalSeparator);
  setActiveDecimalSeparator(cleanDecSep);
  if (popupDecimalSepSelect) popupDecimalSepSelect.value = cleanDecSep;
  if (chkPopupHighlightKw) chkPopupHighlightKw.checked = catalog.keywordsHighlightEnabled;

  renderPopupSwatchRow(popupPropColorRow, popupSelectedPropColor, (hex) => {
    popupSelectedPropColor = hex;
    renderPopupPropsView();
  });

  renderPopupSwatchRow(popupKwColorRow, popupSelectedKwColor, (hex) => {
    popupSelectedKwColor = hex;
    renderPopupPropsView();
  });

  const curRefColor = sanitizeHighlightHex(catalog.refCompetitorColor, DEFAULT_REF_COMP_HEX);
  const refPalette = [DEFAULT_REF_COMP_HEX, "#fde047", "#f472b6", "#a78bfa", "#34d399", "#60a5fa", "#f87171", "#00d4ff"];
  if (popupRefColorRow) {
    popupRefColorRow.replaceChildren();
    refPalette.forEach(hex => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hl-swatch-btn ${hex.toLowerCase() === curRefColor.toLowerCase() ? "selected" : ""}`;
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.setAttribute("aria-label", `Color ${hex}`);
      btn.addEventListener("click", async () => {
        const storedCat = await browser.storage.local.get("propertiesCatalog");
        const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
        nextCat.refCompetitorColor = hex;
        await savePopupCatalog(nextCat, `Color de competidor de referencia cambiado a ${hex}.`);
      });
      popupRefColorRow.appendChild(btn);
    });
  }

  const curPatColor = sanitizeHighlightHex(catalog.patternSuggestionColor, DEFAULT_PATTERN_HEX);
  const patPalette = [DEFAULT_PATTERN_HEX, "#fb923c", "#34d399", "#00d4ff", "#60a5fa", "#a78bfa", "#f472b6", "#f87171"];
  if (popupPatternColorRow) {
    popupPatternColorRow.replaceChildren();
    patPalette.forEach(hex => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `hl-swatch-btn ${hex.toLowerCase() === curPatColor.toLowerCase() ? "selected" : ""}`;
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.setAttribute("aria-label", `Color ${hex}`);
      btn.addEventListener("click", async () => {
        const storedCat = await browser.storage.local.get("propertiesCatalog");
        const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
        nextCat.patternSuggestionColor = hex;
        await savePopupCatalog(nextCat, `Color de sugerencia "Posible propio" cambiado a ${hex}.`);
      });
      popupPatternColorRow.appendChild(btn);
    });
  }

  updatePopupPax2Preview();

  if (popupPropsList) {
    popupPropsList.replaceChildren();
    if (zoneItems.length === 0) {
      const empty = document.createElement("div");
      empty.style.fontSize = "10.5px";
      empty.style.color = "var(--text-muted)";
      empty.style.textAlign = "center";
      empty.style.padding = "6px 0";
      empty.textContent = activeZone
        ? t("emptyPropsInZone", "", { zone: activeZone })
        : t("emptyPropsGlobal");
      popupPropsList.appendChild(empty);
    } else {
      zoneItems.forEach(item => {
        const row = document.createElement("div");
        row.className = "popup-prop-item";

        const left = document.createElement("div");
        left.style.display = "flex";
        left.style.alignItems = "center";
        left.style.gap = "6px";
        left.style.minWidth = "0";
        left.style.flex = "1";

        const colorDot = document.createElement("button");
        colorDot.type = "button";
        colorDot.className = "popup-prop-color-dot";
        colorDot.style.backgroundColor = item.color;
        colorDot.title = t("titleRotateColor");
        colorDot.addEventListener("click", async () => {
          const curIdx = HIGHLIGHT_COLOR_PALETTE.findIndex(p => p.hex === item.color);
          const nextHex = HIGHLIGHT_COLOR_PALETTE[(curIdx + 1) % HIGHLIGHT_COLOR_PALETTE.length].hex;
          const nextItems = catalog.items.map(x => x.id === item.id ? { ...x, color: nextHex } : x);
          await savePopupCatalog({ ...catalog, defaultColor: nextHex, items: nextItems }, `Color cambiado para "${item.name}" → ${nextHex}.`);
        });

        const txtWrap = document.createElement("div");
        txtWrap.style.minWidth = "0";
        const nameEl = document.createElement("div");
        nameEl.style.fontWeight = "700";
        nameEl.style.whiteSpace = "nowrap";
        nameEl.style.overflow = "hidden";
        nameEl.style.textOverflow = "ellipsis";
        nameEl.textContent = item.name;
        nameEl.title = item.name;

        const rateEl = document.createElement("div");
        rateEl.style.fontSize = "9.8px";
        rateEl.style.color = "var(--text-muted)";
        const r = item.minRatePax2 || DEFAULT_PAX2_MIN_RATE;
        const maxTag = Number.isInteger(item.maxPax) ? ` · 👥${item.maxPax}p` : "";
        rateEl.textContent = `Pax2: ${formatMoneyAmount(r, popupActiveCurrency)} (1N) · ${formatMoneyAmount(Math.round(r * 2 * 100) / 100, popupActiveCurrency)} (2N)${maxTag}`;

        txtWrap.append(nameEl, rateEl);
        left.append(colorDot, txtWrap);

        const actionsWrap = document.createElement("div");
        actionsWrap.style.display = "flex";
        actionsWrap.style.alignItems = "center";
        actionsWrap.style.gap = "4px";
        actionsWrap.style.flexShrink = "0";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "mini-btn";
        editBtn.textContent = "✏️";
        editBtn.title = t("titleEditPropQuick", "Editar tarifa Pax 2 y Pax máx. sin abrir el Gestor");
        editBtn.setAttribute("aria-label", t("ariaEditPropName", `Editar ${item.name}`, { name: item.name }));

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "mini-btn del";
        delBtn.textContent = "🗑️";
        delBtn.title = t("titleRemoveProp");
        delBtn.setAttribute("aria-label", t("ariaRemovePropName", `Quitar alojamiento ${item.name}`, { name: item.name }));
        delBtn.addEventListener("click", async () => {
          const nextItems = catalog.items.filter(x => x.id !== item.id);
          await savePopupCatalog(
            { ...catalog, items: nextItems },
            `Alojamiento eliminado desde Popup: "${item.name}".`,
            { key: "undoReasonDeleteProp", vars: { name: item.name }, fallback: `Eliminar alojamiento "${item.name}"` }
          );
          showPropsUndoBanner(item.name);
        });

        actionsWrap.append(editBtn, delBtn);

        const topRow = document.createElement("div");
        topRow.style.display = "flex";
        topRow.style.alignItems = "center";
        topRow.style.justifyContent = "space-between";
        topRow.style.gap = "6px";
        topRow.style.width = "100%";
        topRow.append(left, actionsWrap);

        const inlineEditor = document.createElement("div");
        inlineEditor.className = "popup-prop-inline-edit hidden";

        const rowName = document.createElement("div");
        rowName.className = "popup-inline-row";
        const inpName = document.createElement("input");
        inpName.type = "text";
        inpName.className = "popup-inline-name-input";
        inpName.maxLength = 140;
        inpName.value = item.name || "";
        inpName.placeholder = t("phInlinePropName", "Nombre del alojamiento");
        inpName.setAttribute("aria-label", t("propNameAria", "Booking.com property name"));
        rowName.appendChild(inpName);

        const rowNums = document.createElement("div");
        rowNums.className = "popup-inline-row";

        const lblP2 = document.createElement("span");
        lblP2.style.fontSize = "10px";
        lblP2.style.color = "var(--text-muted)";
        lblP2.textContent = t("lblInlinePax2", "Pax 2:");
        const inpP2 = document.createElement("input");
        inpP2.type = "number";
        inpP2.min = "1";
        inpP2.step = "any";
        inpP2.value = String(r);
        inpP2.setAttribute("aria-label", t("pax2RateAria", "Pax 2 min rate"));

        const lblMx = document.createElement("span");
        lblMx.style.fontSize = "10px";
        lblMx.style.color = "var(--text-muted)";
        lblMx.textContent = t("lblInlineMaxPax", "Máx:");
        const inpMx = document.createElement("input");
        inpMx.type = "number";
        inpMx.min = "1";
        inpMx.max = "30";
        inpMx.step = "1";
        inpMx.placeholder = "—";
        inpMx.value = Number.isInteger(item.maxPax) ? String(item.maxPax) : "";
        inpMx.setAttribute("aria-label", t("maxPaxAria", "Max Pax capacity"));

        const btnSaveInline = document.createElement("button");
        btnSaveInline.type = "button";
        btnSaveInline.className = "mini-btn";
        btnSaveInline.style.marginLeft = "auto";
        btnSaveInline.style.borderColor = "var(--success-text)";
        btnSaveInline.style.color = "var(--success-text)";
        btnSaveInline.textContent = "💾";
        btnSaveInline.title = t("btnSaveInlineProp", "Guardar");

        const btnCancelInline = document.createElement("button");
        btnCancelInline.type = "button";
        btnCancelInline.className = "mini-btn";
        btnCancelInline.textContent = "✖";
        btnCancelInline.title = t("btnCancelInlineProp", "Cancelar");

        const errDiv = document.createElement("div");
        errDiv.className = "popup-inline-err hidden";
        errDiv.setAttribute("role", "alert");

        const showInlineErr = (msgText) => {
          errDiv.textContent = msgText;
          errDiv.classList.remove("hidden");
        };

        const commitInlineEdit = async () => {
          errDiv.classList.add("hidden");
          errDiv.textContent = "";
          const newName = sanitizeTruncatedText(sanitizeBookingPropertyName(inpName.value), 140);
          if (!newName) {
            showInlineErr(t("errPropNameEmpty", "⚠️ El nombre no puede estar vacío."));
            inpName.focus();
            return;
          }
          const isDup = catalog.items.some(x =>
            x.id !== item.id &&
            normalizeZoneRuleKey(x.zone) === normalizeZoneRuleKey(item.zone) &&
            normalizeTextAscii(x.name) === normalizeTextAscii(newName)
          );
          if (isDup) {
            showInlineErr(t("errPropNameDuplicate", "⚠️ Ya existe otro alojamiento con ese nombre en esta zona."));
            inpName.focus();
            return;
          }
          const newRate = parsePositiveRate(inpP2.value, r);
          const rawMaxStr = String(inpMx.value || "").trim();
          const newMaxPax = rawMaxStr ? normalizeMaxPax(rawMaxStr) : null;
          const nameChanged = normalizeTextAscii(newName) !== normalizeTextAscii(item.name);
          const nextItems = catalog.items.map(x => x.id === item.id ? {
            ...x,
            name: newName,
            slug: nameChanged ? "" : x.slug,
            minRatePax2: newRate,
            maxPax: newMaxPax,
            updatedAt: new Date().toISOString()
          } : x);
          await savePopupCatalog(
            { ...catalog, items: nextItems },
            `Edición rápida "${item.name}" → "${newName}": Pax2=${formatMoneyAmount(newRate, popupActiveCurrency)}${newMaxPax ? `, Max=${newMaxPax}p` : ""}.`,
            { key: "undoReasonEditProp", vars: { name: newName }, fallback: `Editar alojamiento «${newName}»` }
          );
          await refreshPopupHeaderUndoUI();
          showPopupSavedToast(popupPropSavedToast, "prop");
        };

        btnSaveInline.addEventListener("click", commitInlineEdit);
        btnCancelInline.addEventListener("click", () => {
          errDiv.classList.add("hidden");
          inlineEditor.classList.add("hidden");
        });
        [inpName, inpP2, inpMx].forEach(inp => {
          inp.addEventListener("keydown", (ev) => {
            if (ev.key === "Enter") { ev.preventDefault(); commitInlineEdit(); }
            else if (ev.key === "Escape") {
              ev.preventDefault();
              errDiv.classList.add("hidden");
              inlineEditor.classList.add("hidden");
            }
          });
        });

        editBtn.addEventListener("click", () => {
          const willOpen = inlineEditor.classList.contains("hidden");
          inlineEditor.classList.toggle("hidden", !willOpen);
          if (willOpen) {
            errDiv.classList.add("hidden");
            errDiv.textContent = "";
            inpName.value = item.name || "";
            inpP2.value = String(item.minRatePax2 || DEFAULT_PAX2_MIN_RATE);
            inpMx.value = Number.isInteger(item.maxPax) ? String(item.maxPax) : "";
            inpName.focus();
            inpName.select();
          }
        });

        rowNums.append(lblP2, inpP2, lblMx, inpMx, btnSaveInline, btnCancelInline);
        inlineEditor.append(rowName, rowNums, errDiv);
        row.style.flexDirection = "column";
        row.style.alignItems = "stretch";
        row.append(topRow, inlineEditor);
        popupPropsList.appendChild(row);
      });
    }
  }

  if (popupKwList) {
    popupKwList.replaceChildren();
    if (catalog.keywords.length === 0) {
      const emptyKw = document.createElement("div");
      emptyKw.style.fontSize = "10.5px";
      emptyKw.style.color = "var(--text-muted)";
      emptyKw.textContent = t("emptyKeywords");
      popupKwList.appendChild(emptyKw);
    } else {
      catalog.keywords.forEach(kw => {
        const pill = document.createElement("span");
        pill.className = "popup-kw-pill";
        pill.style.backgroundColor = kw.color;
        pill.style.color = getContrastTextHex(kw.color);

        const lbl = document.createElement("span");
        lbl.textContent = kw.phrase;

        const rm = document.createElement("button");
        rm.type = "button";
        rm.className = "popup-kw-del";
        rm.textContent = "×";
        rm.title = t("btnRemoveKwTitle", `Quitar "${kw.phrase}"`, { phrase: kw.phrase });
        rm.setAttribute("aria-label", t("btnRemoveKwAria", `Quitar palabra clave ${kw.phrase}`, { phrase: kw.phrase }));
        rm.addEventListener("click", async () => {
          const nextKws = catalog.keywords.filter(x => x.id !== kw.id);
          await savePopupCatalog({ ...catalog, keywords: nextKws }, `Palabra clave eliminada: "${kw.phrase}".`);
        });

        pill.append(lbl, rm);
        popupKwList.appendChild(pill);
      });
    }
  }
}

async function toggleCatalogFlag(flagKey, explicitValue = null) {
  const stored = await browser.storage.local.get("propertiesCatalog");
  const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
  const nextVal = explicitValue !== null ? Boolean(explicitValue) : !catalog[flagKey];
  catalog[flagKey] = nextVal;
  if (flagKey === "taggingModeEnabled" && nextVal) {
    catalog.keywordPickerModeEnabled = false;
  } else if (flagKey === "keywordPickerModeEnabled" && nextVal) {
    catalog.taggingModeEnabled = false;
  }
  await savePopupCatalog(catalog, `Opción "${flagKey}" ${nextVal ? "activada" : "desactivada"} desde Popup.`);
}

if (btnQuickTaggingToggle) {
  btnQuickTaggingToggle.addEventListener("click", () => toggleCatalogFlag("taggingModeEnabled"));
}

if (btnGoToPropsView) {
  btnGoToPropsView.addEventListener("click", () => {
    const propsTab = document.querySelector('.btn-nav-view[data-target="propsView"]');
    if (propsTab) propsTab.click();
  });
}


async function refreshCopyPricesButtonState(groupId, fallbackOrderLabel = "", expectedSeq = null) {
  if (!copyPricesBar || !btnCopyGroupPrices || Number.isNaN(groupId)) return;

  if (btnReloadPendingTabs) {
    btnReloadPendingTabs.classList.add("hidden");
  }
  if (btnAddZonePropShortcut) {
    btnAddZonePropShortcut.classList.add("hidden");
  }
  pendingCopyTabIds = [];

  if (isSyncActive) {
    copyPricesReadyState = false;
    copyPricesBar.classList.add("hidden");
    btnCopyGroupPrices.disabled = true;
    btnCopyGroupPrices.classList.add("is-waiting-shimmer");
    if (btnToggleCopyPreview) btnToggleCopyPreview.classList.add("hidden");
    if (copyPricesPreviewBox) copyPricesPreviewBox.classList.add("hidden");
    btnCopyGroupPrices.textContent = t("btnCopyPricesWaitingOp", "⏳ Proceso en curso...");
    btnCopyGroupPrices.title = t("copyPricesOpRunning", "⏳ Hay un proceso en curso. Espera a que finalice antes de copiar la columna.");
    return;
  }

  copyPricesBar.classList.remove("hidden");

  try {
    const res = await browser.runtime.sendMessage({
      action: "getGroupSuggestedPricesForCopy",
      groupId,
      selectedPropName: (copyPricesPropSelect && !copyPricesPropSelect.classList.contains("hidden")) ? copyPricesPropSelect.value : ""
    });
    if (expectedSeq !== null && expectedSeq !== previewRequestSeq) return;

    if (copyPricesPropSelect) {
      const propsList = Array.isArray(res?.availableProps) ? res.availableProps : [];
      const shouldShowSelector = res?.showPropSelector !== undefined
        ? Boolean(res.showPropSelector && propsList.length > 1)
        : (propsList.length > 1);
      if (shouldShowSelector) {
        const prevVal = copyPricesPropSelect.value;
        copyPricesPropSelect.replaceChildren();
        propsList.forEach(pName => {
          const opt = document.createElement("option");
          opt.value = pName;
          opt.textContent = pName;
          copyPricesPropSelect.appendChild(opt);
        });
        copyPricesPropSelect.value = propsList.includes(prevVal) ? prevVal : propsList[0];
        copyPricesPropSelect.classList.remove("hidden");
      } else {
        copyPricesPropSelect.replaceChildren();
        copyPricesPropSelect.classList.add("hidden");
      }
    }

    if (res && res.ok) {
      if (stuckLoadingPollTimer) { clearTimeout(stuckLoadingPollTimer); stuckLoadingPollTimer = null; }
      const wasWaitingShimmer = btnCopyGroupPrices.classList.contains("is-waiting-shimmer");
      btnCopyGroupPrices.classList.remove("is-waiting-shimmer");
      if (wasWaitingShimmer) {
        btnCopyGroupPrices.classList.remove("is-ready-flash");
        void btnCopyGroupPrices.offsetWidth;
        btnCopyGroupPrices.classList.add("is-ready-flash");
        setTimeout(() => btnCopyGroupPrices.classList.remove("is-ready-flash"), 450);
      }
      copyPricesReadyState = true;
      lastCopyPreviewPayload = res;
      if (btnToggleCopyPreview) {
        btnToggleCopyPreview.classList.remove("hidden");
        const hasFlag = Boolean(res.priceAnomaly || res.capInfo);
        btnToggleCopyPreview.style.borderColor = res.priceAnomaly ? "var(--danger-text)" : (res.capInfo ? "var(--warning-text)" : "");
        btnToggleCopyPreview.textContent = hasFlag ? `${t("btnCopyPreviewLabel", "👁️ Ver")} !` : t("btnCopyPreviewLabel", "👁️ Ver");
        if (copyPricesPreviewBox && !copyPricesPreviewBox.classList.contains("hidden")) {
          renderCopyPreviewDrawer();
        }
      }
      btnCopyGroupPrices.disabled = isSyncActive;
      const rng = res.rangeLabel || fallbackOrderLabel || "";
      const hasDerived = Number(res.derivedCount || 0) > 0;
      const compCnt = Number(res.competitiveCount || res.filledCount);
      const derCnt = Number(res.derivedCount || 0);
      if (res.nights === 2 && btnCopyGroupPricesDay2 && res.day1Label && res.day2Label) {
        btnCopyGroupPrices.textContent = hasDerived
          ? t("btnCopyPricesDayDerived", `📋 ${res.day1Label} (${compCnt}+${derCnt}c)`, { day: res.day1Label, comp: compCnt, derived: derCnt })
          : t("btnCopyPricesDay", `📋 ${res.day1Label} (${res.filledCount}/${res.totalRows})`, { day: res.day1Label, ready: res.filledCount, total: res.totalRows });
        const d1PrevSuffix = res.day1Preview ? `\n${res.day1Preview}` : "";
        const d2PrevSuffix = res.day2Preview ? `\n${res.day2Preview}` : "";
        btnCopyGroupPrices.title = `${t("btnCopyPricesDayTitle", `Copia en columna vertical (${rng}) los precios para ${res.day1Label} (negro nuevos / verde mantenidos)`, {
          range: rng,
          day: res.day1Label
        })}${d1PrevSuffix}`;
        btnCopyGroupPricesDay2.textContent = hasDerived
          ? t("btnCopyPricesDayDerived", `📋 ${res.day2Label} (${compCnt}+${derCnt}c)`, { day: res.day2Label, comp: compCnt, derived: derCnt })
          : t("btnCopyPricesDay", `📋 ${res.day2Label} (${res.filledCount}/${res.totalRows})`, { day: res.day2Label, ready: res.filledCount, total: res.totalRows });
        btnCopyGroupPricesDay2.title = `${t("btnCopyPricesDayTitle", `Copia en columna vertical (${rng}) los precios para ${res.day2Label} (negro nuevos / verde mantenidos)`, {
          range: rng,
          day: res.day2Label
        })}${d2PrevSuffix}`;
        const dayDiffNote = res.hasDifferentDayRates
          ? t("copyDayDiffNote", " (Día 1 y Día 2 tienen precios distintos)")
          : t("copyDaySameNote", " (Día 1 y Día 2 tienen precios idénticos)");
        btnCopyGroupPrices.title += dayDiffNote;
        btnCopyGroupPricesDay2.title += dayDiffNote;
        btnCopyGroupPricesDay2.disabled = isSyncActive;
        btnCopyGroupPricesDay2.classList.remove("hidden");
        btnCopyGroupPricesDay2.disabled = isSyncActive || !copyPricesReadyState;
      } else {
        if (btnCopyGroupPricesDay2) btnCopyGroupPricesDay2.classList.add("hidden");
        btnCopyGroupPrices.textContent = rng
          ? (hasDerived
              ? t("btnCopyPricesReadyDerived", `📋 Copiar (${rng} · ${compCnt}+${derCnt} calc.)`, { range: rng, comp: compCnt, derived: derCnt })
              : t("btnCopyPricesReady", `📋 Copiar (${rng} · ${res.filledCount}/${res.totalRows})`, { range: rng, ready: res.filledCount, total: res.totalRows }))
          : t("btnCopyPrices", "📋 Copiar precios");
        const prevSuffix = res.day1Preview ? `\n${res.day1Preview}` : "";
        btnCopyGroupPrices.title = `${t("btnCopyPricesTitle", "Copia en columna vertical (Pax Máx → Pax 2) los precios recomendados por noche listos para pegar en Excel o Calc")}${prevSuffix}`;
      }
      return;
    }

    copyPricesReadyState = false;
    lastCopyPreviewPayload = null;
    if (btnToggleCopyPreview) btnToggleCopyPreview.classList.add("hidden");
    if (copyPricesPreviewBox) copyPricesPreviewBox.classList.add("hidden");
    btnCopyGroupPrices.disabled = true;
    btnCopyGroupPrices.classList.toggle("is-waiting-shimmer", Boolean(
      res?.reason === "incomplete_prices" ||
      res?.reason === "no_data" ||
      (res?.reason === "tabs_not_ready" && Number(res?.loadingCount || 0) > 0) ||
      res?.reason === "op_in_progress"
    ));
    if (btnCopyGroupPricesDay2) {
      btnCopyGroupPricesDay2.disabled = true;
      btnCopyGroupPricesDay2.classList.add("hidden");
    }

    if (res?.reason === "no_zone_properties") {
      btnCopyGroupPrices.textContent = t("btnCopyNoZoneProps", "ℹ️ Sin propios en esta zona");
      btnCopyGroupPrices.title = t("btnCopyNoZonePropsTitle", "No tienes alojamientos propios registrados para esta zona. Añade al menos uno en «⭐ Propios» para evaluar precios.");
      if (btnAddZonePropShortcut) btnAddZonePropShortcut.classList.remove("hidden");
    } else if (res?.reason === "page_error") {
      const errIds = Array.isArray(res.errorTabIds) ? res.errorTabIds : [];
      const errList = Array.isArray(res.errorAdults) && res.errorAdults.length > 0
        ? res.errorAdults.map(a => `${a}p`).join(", ")
        : `${res.errorCount || 1}p`;
      const errCode = res.errorCode || "503";
      btnCopyGroupPrices.textContent = t("btnCopyPricesPageError", `⚠️ Error en ${errList} (${errCode})`, {
        list: errList,
        code: errCode
      });
      btnCopyGroupPrices.title = t("copyPricesPageError", `⚠️ Error de carga (${errCode}) en ${res.errorCount || 1} pestaña(s) (${errList}). Pulsa «🔄 Recargar» antes de copiar.`, {
        code: errCode,
        count: res.errorCount || 1,
        list: errList
      });
      if (btnReloadPendingTabs && errIds.length > 0) {
        pendingCopyTabIds = errIds;
        btnReloadPendingTabs.textContent = t("btnReloadPendingTabs", `🔄 Recargar (${errList})`, { list: errList });
        btnReloadPendingTabs.title = t("btnReloadErrorTabsTitle", `Recarga escalonadamente (1 a 1) la(s) pestaña(s) con error o en blanco (${errList})`, { list: errList });
        btnReloadPendingTabs.classList.remove("hidden");
      }
      if (liveGroupStateBadge) {
        const healthyCnt = res.readyCount ?? 0;
        liveGroupStateBadge.className = "live-state-pill st-error";
        liveGroupStateBadge.textContent = t("stateErrors", `⚠️ ${healthyCnt} listas · ${res.errorCount || 1} error (${errList})`, {
          ready: healthyCnt,
          errors: res.errorCount || 1,
          list: errList
        });
      }
    } else if (res?.reason === "op_in_progress") {
      btnCopyGroupPrices.textContent = t("btnCopyPricesWaitingOp", "⏳ Proceso en curso...");
      btnCopyGroupPrices.title = t("copyPricesOpRunning", "⏳ Hay un proceso en curso. Espera a que finalice antes de copiar la columna.");
    } else if (res?.reason === "tabs_not_ready") {
      const rdy = res.readyCount ?? 0;
      const tot = res.totalTabs ?? (rdy + (res.notReadyCount || 1));
      btnCopyGroupPrices.textContent = t("btnCopyPricesWaitingLoad", `⏳ Cargando pestañas (${rdy}/${tot})...`, { ready: rdy, total: tot });
      btnCopyGroupPrices.title = t("copyPricesNeedWake", `⚠️ Hay ${res.notReadyCount || 1} pestaña(s) dormida(s)/cargando. Despierta el grupo antes de copiar.`, {
        count: res.notReadyCount || 1
      });
      const stuckIds = Array.isArray(res.stuckTabIds) ? res.stuckTabIds : [];
      if (btnReloadPendingTabs && stuckIds.length > 0) {
        pendingCopyTabIds = stuckIds;
        const stuckList = Array.isArray(res.stuckAdults) && res.stuckAdults.length > 0
          ? res.stuckAdults.map(a => `${a}p`).join(", ")
          : `${stuckIds.length}p`;
        btnReloadPendingTabs.textContent = t("btnReloadPendingTabs", `🔄 Recargar (${stuckList})`, { list: stuckList });
        btnReloadPendingTabs.title = t("btnReloadStuckTabsTitle", `Recarga únicamente la(s) pestaña(s) atascada(s) cargando >20s (${stuckList}) sin repetir la cascada completa`, { list: stuckList });
        btnReloadPendingTabs.classList.remove("hidden");
      } else if ((res.loadingCount || 0) > 0) {
        // Sondeo ligero cada 5s mientras el Popup siga abierto para mostrar 🔄 Recargar al superar 20s
        if (stuckLoadingPollTimer) clearTimeout(stuckLoadingPollTimer);
        stuckLoadingPollTimer = setTimeout(() => {
          stuckLoadingPollTimer = null;
          const gid = Number(groupSelect.value);
          if (!Number.isNaN(gid) && !isSyncActive) {
            refreshCopyPricesButtonState(gid, fallbackOrderLabel);
          }
        }, 5000);
      }
    } else if (res?.reason === "incomplete_prices" || res?.reason === "no_data") {
      const rdy = res.filledCount ?? 0;
      const tot = res.totalRows ?? 0;
      const missList = Array.isArray(res.missingAdults) && res.missingAdults.length > 0
        ? res.missingAdults.map(a => `${a}p`).join(", ")
        : "—";
      pendingCopyTabIds = Array.isArray(res.missingTabIds) ? res.missingTabIds : [];
      btnCopyGroupPrices.textContent = tot > 0
        ? t("btnCopyPricesWaiting", `⏳ Esperando precios (${rdy}/${tot})...`, { ready: rdy, total: tot })
        : t("btnCopyPricesWaiting", "⏳ Esperando precios (0/0)...", { ready: 0, total: 0 });
      btnCopyGroupPrices.title = tot > 0
        ? t("copyPricesMissingTooltip", `Pendientes de analizar: ${missList}. El botón se activará al completarse ${tot}/${tot}.`, { missingList: missList, total: tot })
        : t("copyPricesNoData", "⚠️ Sin precios analizados aún. Abre o recarga las pestañas del grupo primero.");
      if (btnReloadPendingTabs && pendingCopyTabIds.length > 0) {
        btnReloadPendingTabs.textContent = t("btnReloadPendingTabs", `🔄 Recargar (${missList})`, { list: missList });
        btnReloadPendingTabs.title = t("btnReloadPendingTabsTitle", `Recarga la(s) pestaña(s) pendiente(s) de analizar (${missList}) para completar los precios de la columna`, { list: missList });
        btnReloadPendingTabs.classList.remove("hidden");
      }
    } else if (res?.reason === "date_mismatch") {
      btnCopyGroupPrices.textContent = t("btnCopyPricesWaiting", "⏳ Igualar fechas...", { ready: 0, total: 0 });
      btnCopyGroupPrices.title = t("copyPricesDateMismatch", `⚠️ Hay ${res.outOfSyncCount || 1} pestaña(s) con fecha distinta. Pulsa «Igualar» antes de copiar.`, {
        count: res.outOfSyncCount || 1
      });
    } else {
      btnCopyGroupPrices.textContent = t("btnCopyPricesWaiting", "⏳ Esperando precios...", { ready: 0, total: 0 });
      btnCopyGroupPrices.title = t("copyPricesNoData", "⚠️ Sin precios analizados aún. Abre o recarga las pestañas del grupo primero.");
    }
  } catch {
    copyPricesReadyState = false;
    btnCopyGroupPrices.disabled = true;
  }
}

if (copyPricesPropSelect) {
  copyPricesPropSelect.addEventListener("change", () => {
    const gid = Number(groupSelect.value);
    if (!Number.isNaN(gid)) {
      refreshCopyPricesButtonState(gid);
    }
  });
}


if (btnReloadPendingTabs) {
  btnReloadPendingTabs.addEventListener("click", async () => {
    const groupId = Number(groupSelect.value);
    if (Number.isNaN(groupId)) return;
    isSyncActive = true;
    lockUI(true);
    btnReloadPendingTabs.classList.add("hidden");
  if (btnAddZonePropShortcut) btnAddZonePropShortcut.classList.add("hidden");
    try {
      const r = await browser.runtime.sendMessage({
        action: "reloadPendingGroupTabs",
        groupId,
        tabIds: pendingCopyTabIds
      });
      isSyncActive = false;
      lockUI(false);
      if (r && r.ok) {
        statusDiv.textContent = r.msg;
      }
      await syncGroupDatePreview(groupId);
    } catch (err) {
      isSyncActive = false;
      lockUI(false);
      recordPerfLog("ERR", "TAB_WAKE", `Error recargando pendientes desde Popup: ${err.message}`);
      statusDiv.textContent = `❌ ${formatUserFriendlyError(err)}`;
    }
  });
}

async function executeGroupColumnCopy(copyDayIndex = 0, triggerBtn = btnCopyGroupPrices) {
  const groupId = Number(groupSelect.value);
  if (Number.isNaN(groupId)) return;

  browser.runtime.sendMessage({ action: "cancelPendingAutoCopy", groupId }).catch(() => {});

  const chosenProp = (copyPricesPropSelect && !copyPricesPropSelect.classList.contains("hidden"))
    ? copyPricesPropSelect.value
    : "";

  const res = await browser.runtime.sendMessage({
    action: "getGroupSuggestedPricesForCopy",
    groupId,
    selectedPropName: chosenProp,
    copyDayIndex
  }).catch(() => null);

  if (!res || !res.ok) {
    await refreshCopyPricesButtonState(groupId);
    if (res?.reason === "page_error") {
      const errList = Array.isArray(res.errorAdults) && res.errorAdults.length > 0
        ? res.errorAdults.map(a => `${a}p`).join(", ")
        : `${res.errorCount || 1}p`;
      statusDiv.textContent = t("copyPricesPageError", `⚠️ Error de carga (${res.errorCode || "503"}) en ${res.errorCount || 1} pestaña(s) (${errList}). Pulsa «🔄 Recargar» antes de copiar.`, {
        code: res.errorCode || "503",
        count: res.errorCount || 1,
        list: errList
      });
    } else if (res?.reason === "op_in_progress") {
      statusDiv.textContent = t("copyPricesOpRunning", "⏳ Hay un proceso en curso. Espera a que finalice antes de copiar la columna.");
    } else if (res?.reason === "incomplete_prices") {
      const missList = (res.missingAdults || []).map(a => `${a}p`).join(", ");
      statusDiv.textContent = t("copyPricesIncomplete", `⏳ Faltan precios en ${(res.missingAdults || []).length} escalón(es) (${missList}). Espera a que terminen de analizarse antes de copiar.`, {
        missingCount: (res.missingAdults || []).length,
        missingList: missList
      });
    } else if (res?.reason === "tabs_not_ready") {
      statusDiv.textContent = t("copyPricesNeedWake", `⚠️ Hay ${res.notReadyCount || 1} pestaña(s) dormida(s)/cargando. Despierta el grupo antes de copiar.`, {
        count: res.notReadyCount || 1
      });
    } else if (res?.reason === "date_mismatch") {
      statusDiv.textContent = t("copyPricesDateMismatch", `⚠️ Hay ${res.outOfSyncCount || 1} pestaña(s) con fecha distinta. Pulsa «Igualar» antes de copiar.`, {
        count: res.outOfSyncCount || 1
      });
    } else if (res?.reason === "currency_mismatch") {
      statusDiv.textContent = t("popupCurrMismatchWarn", "💱 Divisa de Booking ≠ Configurada — revisa antes de copiar.", { page: "?", cfg: "?" });
    } else {
      statusDiv.textContent = t("copyPricesNoData", "⚠️ Sin precios analizados aún. Abre o recarga las pestañas del grupo primero.");
    }
    return;
  }

  const copied = await copyRichOrPlainToClipboard(res.clipboardText, res.clipboardHtml || "");

  if (!copied) {
    statusDiv.textContent = t("errCopyClipboard", "❌ No se pudo copiar al portapapeles. Comprueba el permiso en Dev & Info.");
    return;
  }

  const dayLbl = res.nights === 2 ? (copyDayIndex === 1 ? res.day2Label : res.day1Label) : "";
  const unitTag = res.nights > 1 ? " · /n" : "";
  const greenNote = (res.highlightGreen && res.unchangedCount > 0)
    ? t("copyPricesStatusGreenNote", ` · ${res.unchangedCount} en verde (sin cambio)`, { green: res.unchangedCount })
    : "";
  const flatCopyNote = (res.flatCompInfo && res.flatCompInfo.applied)
    ? ` · ${t("popupCopyFlatCompTag", "🛡️ Tarifa plana (-1)")}`
    : "";
  const isSingleCopy = res.filledCount === 1;
  statusDiv.textContent = dayLbl
    ? `${t(
        isSingleCopy ? "copyPricesStatusOkDaySingle" : "copyPricesStatusOkDay",
        isSingleCopy
          ? `📋 1 precio de ${dayLbl} (${res.rangeLabel}) copiado para Excel/Calc.`
          : `📋 ${res.filledCount} precios de ${dayLbl} (${res.rangeLabel}) copiados para Excel/Calc.`,
        { count: res.filledCount, day: dayLbl, range: res.rangeLabel }
      )}${greenNote}${flatCopyNote}`
    : `${t(
        isSingleCopy ? "copyPricesStatusOkSingle" : "copyPricesStatusOk",
        isSingleCopy
          ? `📋 1 precio (${res.rangeLabel}${unitTag}) copiado en columna para Excel/Calc.`
          : `📋 ${res.filledCount} precios (${res.rangeLabel}${unitTag}) copiados en columna para Excel/Calc.`,
        { count: res.filledCount, range: res.rangeLabel, unit: unitTag }
      )}${greenNote}${flatCopyNote}`;

  if (triggerBtn) {
    const prevBtnTxt = triggerBtn.textContent;
    triggerBtn.classList.add("is-copied");
    const sameRateExtra = (res.nights === 2 && copyDayIndex === 0 && !res.hasDifferentDayRates)
      ? ` · ${t("hud2NSameRatesNote", "Mismo precio en ambas noches: basta copiar una vez.")}`
      : "";
    const toastMsg = dayLbl
      ? `✅ ${dayLbl} (${res.filledCount})${sameRateExtra}${flatCopyNote}`
      : `${t("btnCopyPricesDone", `✅ Copiados (${res.filledCount})`, { count: res.filledCount })}${sameRateExtra}${flatCopyNote}`;
    showPopupToast(toastMsg, (sameRateExtra || flatCopyNote) ? 5200 : 4200);
    triggerBtn.textContent = dayLbl
      ? `✅ ${dayLbl} (${res.filledCount})`
      : t("btnCopyPricesDone", `✅ Copiados (${res.filledCount})`, { count: res.filledCount });
    if (copyDayIndex === 1) {
      if (copyPricesResetTimerDay2) clearTimeout(copyPricesResetTimerDay2);
      copyPricesResetTimerDay2 = setTimeout(() => {
        triggerBtn.classList.remove("is-copied");
        triggerBtn.textContent = prevBtnTxt;
      }, 2200);
    } else {
      if (copyPricesResetTimer) clearTimeout(copyPricesResetTimer);
      copyPricesResetTimer = setTimeout(() => {
        triggerBtn.classList.remove("is-copied");
        triggerBtn.textContent = prevBtnTxt;
      }, 2200);
    }
  }
  if (res.nights === 2) {
    if (copyDayIndex === 0) {
      browser.runtime.sendMessage({ action: "markNight1Copied", groupId, checkin: res.checkin }).catch(() => {});
    } else {
      browser.runtime.sendMessage({ action: "resetNight2CopyState" }).catch(() => {});
    }
  }
  const copiedIso = res.nights === 2 ? (copyDayIndex === 1 ? res.day2Date : res.day1Date) : res.checkin;
  const allCopyDates = res.nights === 2 ? [res.day1Date, res.day2Date].filter(Boolean) : [copiedIso];
  browser.runtime.sendMessage({
    action: "recordManualCopyEvent",
    groupId,
    zoneName: res.zoneName || "",
    dateIso: copiedIso,
    allDates: allCopyDates,
    nights: res.nights
  }).catch(() => {});
  const writtenCopiedDate = formatFullWrittenDate(copiedIso, getResolvedUiLang());
  const stayTag = res.nights === 2
    ? (copyDayIndex === 1 ? t("stayTag2NNight2", "2N · Noche 2") : t("stayTag2NNight1", "2N · Noche 1"))
    : "1N";
  const notifTitle = writtenCopiedDate
    ? t(
        isSingleCopy ? "hudCopyOkWrittenTitleSingle" : "hudCopyOkWrittenTitle",
        isSingleCopy
          ? `✅ ${writtenCopiedDate} (${stayTag}) · 1 precio copiado`
          : `✅ ${writtenCopiedDate} (${stayTag}) · ${res.filledCount} precios copiados`,
        { date: `${writtenCopiedDate} (${stayTag})`, count: res.filledCount }
      )
    : t("btnCopyPricesDone", `✅ Copiados (${res.filledCount})`, { count: res.filledCount });
  if (writtenCopiedDate) {
    statusDiv.textContent = `${notifTitle}${greenNote}${flatCopyNote}`;
  }
  const extraInfos = [];
  if (res.filterParity && res.filterParity.hasMismatch) {
    extraInfos.push(t("hudFilterParityShortWarn", `⚠️ ${res.filterParity.mismatchCount} pestaña(s) con filtros/orden distintos`, { count: res.filterParity.mismatchCount }));
  }
  if (Array.isArray(res.suggestedOwnCandidates) && res.suggestedOwnCandidates.length > 0) {
    extraInfos.push(t("hudSuggestedOwnShortWarn", `💡 Posible propio detectado: ${res.suggestedOwnCandidates[0].name}`, { name: res.suggestedOwnCandidates[0].name }));
  }
  browser.runtime.sendMessage({
    action: "notifyPopupColumnCopied",
    groupId,
    kind: extraInfos.length > 0 ? "warn" : "ok",
    title: notifTitle,
    detail: `${res.rangeLabel}${unitTag}${greenNote}${flatCopyNote}`,
    infoText: extraInfos.join(" · ")
  }).catch(() => {});
  const dayLogTag = dayLbl ? ` [${dayLbl}]` : "";
  const copyPriceWord = isSingleCopy ? "precio" : "precios";
  recordPerfLog("INFO", "UI_CLICK", `Columna de ${res.filledCount} ${copyPriceWord} (${res.rangeLabel}${unitTag}${dayLogTag}) copiada para Excel/Calc.${res.copyLogTag || ""}`);
}

if (btnCopyGroupPrices) {
  btnCopyGroupPrices.addEventListener("click", () => executeGroupColumnCopy(0, btnCopyGroupPrices));
}
if (btnCopyGroupPricesDay2) {
  btnCopyGroupPricesDay2.addEventListener("click", () => executeGroupColumnCopy(1, btnCopyGroupPricesDay2));
}

if (chkPopupTaggingMode) {
  chkPopupTaggingMode.addEventListener("change", (e) => toggleCatalogFlag("taggingModeEnabled", e.target.checked));
}
if (chkPopupHighlightOwn) {
  chkPopupHighlightOwn.addEventListener("change", (e) => toggleCatalogFlag("highlightEnabled", e.target.checked));
}
if (chkPopupCrossZone) {
  chkPopupCrossZone.addEventListener("change", (e) => toggleCatalogFlag("crossZoneHighlightEnabled", e.target.checked));
}
if (chkPopupFloorCmp) {
  chkPopupFloorCmp.addEventListener("change", (e) => toggleCatalogFlag("compareFloorRateEnabled", e.target.checked));
}
if (chkPopupRanking) {
  chkPopupRanking.addEventListener("change", (e) => toggleCatalogFlag("rankingEnabled", e.target.checked));
}
if (chkPopupIgnoreNew) {
  chkPopupIgnoreNew.addEventListener("change", (e) => toggleCatalogFlag("ignoreLowReviewCompetitors", e.target.checked));
}
if (btnPopupResetRefColor) {
  btnPopupResetRefColor.addEventListener("click", async () => {
    const storedCat = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
    nextCat.refCompetitorColor = DEFAULT_REF_COMP_HEX;
    await savePopupCatalog(nextCat, `Color de competidor de referencia restablecido a ${DEFAULT_REF_COMP_HEX}.`);
  });
}

if (btnPopupResetPatternColor) {
  btnPopupResetPatternColor.addEventListener("click", async () => {
    const storedCat = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
    nextCat.patternSuggestionColor = DEFAULT_PATTERN_HEX;
    await savePopupCatalog(nextCat, `Color de sugerencia "Posible propio" restablecido a ${DEFAULT_PATTERN_HEX}.`);
  });
}

if (chkPopupAvailAlerts) {
  chkPopupAvailAlerts.addEventListener("change", (e) => toggleCatalogFlag("availabilityAlertsEnabled", e.target.checked));
}
if (chkPopupCopyGreen) {
  chkPopupCopyGreen.addEventListener("change", (e) => toggleCatalogFlag("copyHighlightUnchangedEnabled", e.target.checked));
}
if (chkPopupSmoothFlatComp) {
  chkPopupSmoothFlatComp.addEventListener("change", async (e) => {
    await toggleCatalogFlag("smoothFlatCompetitorEnabled", e.target.checked);
    const curGid = Number(groupSelect.value);
    if (!Number.isNaN(curGid)) {
      await refreshCopyPricesButtonState(curGid);
    }
  });
}
if (chkPopupUseOrigPrice) {
  chkPopupUseOrigPrice.addEventListener("change", async (e) => {
    await toggleCatalogFlag("useOriginalUndiscountedPrice", e.target.checked);
    const curGid = Number(groupSelect.value);
    if (!Number.isNaN(curGid)) {
      await refreshCopyPricesButtonState(curGid);
    }
  });
}
if (selPopupNearbyRadius) {
  selPopupNearbyRadius.addEventListener("change", async (e) => {
    const radiusVal = normalizeNearbyFallbackRadiusKm(e.target.value, DEFAULT_NEARBY_FALLBACK_RADIUS_KM);
    const storedCat = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
    nextCat.nearbyFallbackRadiusKm = radiusVal;
    await savePopupCatalog(nextCat, `Radio sin competencia local cambiado a ${radiusVal === 0 ? "Desactivado" : `${radiusVal} km`}.`);
  });
}

function renderCurrencyExplorerResults(listEl, queryText, activeCode, onPick) {
  if (!listEl) return;
  const results = searchExtendedCurrencies(queryText, getResolvedUiLang());
  listEl.replaceChildren();
  if (results.length === 0) {
    const empty = document.createElement("div");
    empty.style.fontSize = "10.5px";
    empty.style.color = "var(--text-muted)";
    empty.style.padding = "4px";
    empty.textContent = t("currSearchEmpty", "No se encontraron monedas.");
    listEl.appendChild(empty);
    return;
  }
  results.forEach(meta => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `curr-explorer-item${meta.code === activeCode ? " is-selected" : ""}`;
    const left = document.createElement("span");
    left.textContent = getResolvedUiLang() === "en" ? (meta.nameEn || meta.label) : (meta.nameEs || meta.label);
    const right = document.createElement("strong");
    right.textContent = `${meta.code} · ${meta.symbol}`;
    btn.append(left, right);
    btn.addEventListener("click", () => onPick(meta.code));
    listEl.appendChild(btn);
  });
}

function openPopupCurrExplorer(prefix) {
  const isOb = prefix === "ob";
  const box = document.getElementById(isOb ? "obCurrencyExplorer" : "popupCurrencyExplorer");
  const inp = document.getElementById(isOb ? "obCurrencySearch" : "popupCurrencySearch");
  const listEl = document.getElementById(isOb ? "obCurrencyResults" : "popupCurrencyResults");
  if (!box || !listEl) return;
  box.classList.remove("hidden");
  renderCurrencyExplorerResults(listEl, inp ? inp.value : "", popupActiveCurrency, async (code) => {
    box.classList.add("hidden");
    await handlePopupCurrencyChange(code, isOb ? "Guía Inicial" : "Popup Tema");
  });
  if (inp) inp.focus();
}

function renderPopupRestReminderUI(catalog) {
  const enabled = catalog?.restReminderEnabled !== false;
  const mins = normalizeRestReminderMinutes(catalog?.restReminderMinutes, DEFAULT_REST_REMINDER_MINUTES);
  if (chkPopupRestReminderEnabled) chkPopupRestReminderEnabled.checked = enabled;
  if (selPopupRestMinutes) {
    selPopupRestMinutes.disabled = !enabled;
    const isPreset = REST_REMINDER_PRESET_MINUTES.includes(mins);
    selPopupRestMinutes.value = isPreset ? String(mins) : "custom";
    if (popupRestCustomRow) popupRestCustomRow.classList.toggle("hidden", isPreset || !enabled);
    if (!isPreset && inpPopupRestCustomMin && document.activeElement !== inpPopupRestCustomMin) {
      inpPopupRestCustomMin.value = String(mins);
    }
  }
}

function formatRestValidationError(reason) {
  if (reason === "too_low") return t("errRestMinTooLow", "Debe ser mayor a 30 minutos (mínimo 31).");
  if (reason === "too_high") return t("errRestMinTooHigh", "El máximo permitido es 240 minutos.");
  if (reason === "is_preset") return t("errRestMinIsPreset", "Elige un valor distinto a 30, 45, 50, 60 o 90 min.");
  return t("errRestMinInvalid", "Ingresa un número entero válido (> 30 min).");
}

function syncPopupAutoCopyNotifyMutualExclusionUI(autoOn) {
  if (chkPopupAutoCopyReady) chkPopupAutoCopyReady.checked = Boolean(autoOn);
  if (chkPopupNotifyReady) {
    chkPopupNotifyReady.disabled = Boolean(autoOn);
  }
  if (lblPopupNotifyReadyWrap) {
    lblPopupNotifyReadyWrap.classList.toggle("is-muted-disabled", Boolean(autoOn));
    lblPopupNotifyReadyWrap.title = autoOn
      ? t("helpTipNotifyReadyDisabledByAuto", "Desactivado porque Auto-copiar ya copia automáticamente y avisa al copiar.")
      : t("helpTipNotifyReady", "Avisa cuando todas las pestañas tienen precios listos para copiar (solo disponible si Auto-copiar está desactivado).");
  }
}

async function setPopupAutoCopyEnabled(nextOn) {
  if (nextOn && !cachedClipPermGranted && browser?.permissions?.request) {
    const granted = await browser.permissions.request({ permissions: ["clipboardWrite"] }).catch(() => false);
    if (granted) cachedClipPermGranted = true;
    refreshPopupPermissionsUI();
  }
  await safeStorageSet({ autoCopyAfterCascade: Boolean(nextOn) });
  renderAutoCopyToggleUI(Boolean(nextOn));
  showPopupToast(nextOn
    ? t("msgAutoCopyEnabled", "⚡ Auto-copiado activado: copiará al estar listo (se omite el aviso de 'Precios listos').")
    : t("msgAutoCopyDisabled", "⚡ Auto-copiado desactivado. Ya puedes usar el aviso de 'Precios listos'."));
}

async function handlePopupCurrencyChange(nextCurrRaw, sourceLabel) {
  if (nextCurrRaw === CURRENCY_EXPLORE_OPTION_VALUE) {
    if (popupCurrencySelect) popupCurrencySelect.value = popupActiveCurrency;
    if (obCurrencySelect) obCurrencySelect.value = popupActiveCurrency;
    openPopupCurrExplorer(sourceLabel === "Guía Inicial" ? "ob" : "popup");
    return;
  }
  const cleanCurr = normalizeCurrencyCode(nextCurrRaw, DEFAULT_BASE_CURRENCY);
  popupActiveCurrency = cleanCurr;
  if (popupCurrencySelect) populateCurrencySelect(popupCurrencySelect, cleanCurr, getResolvedUiLang());
  if (obCurrencySelect) populateCurrencySelect(obCurrencySelect, cleanCurr, getResolvedUiLang());
  const storedCat = await browser.storage.local.get("propertiesCatalog");
  const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
  nextCat.currency = cleanCurr;
  await savePopupCatalog(nextCat, `Divisa base cambiada a ${cleanCurr} desde ${sourceLabel}.`);
  updatePopupPax2Preview();
  const gid = Number(groupSelect.value);
  if (!Number.isNaN(gid)) {
    await syncGroupDatePreview(gid);
  }
}

const btnTogglePopupCurrExplorer = document.getElementById("btnTogglePopupCurrExplorer");
const btnClosePopupCurrExplorer = document.getElementById("btnClosePopupCurrExplorer");
const popupCurrencySearch = document.getElementById("popupCurrencySearch");
const popupCurrencyExplorer = document.getElementById("popupCurrencyExplorer");
const popupCurrencyResults = document.getElementById("popupCurrencyResults");
if (btnTogglePopupCurrExplorer) {
  btnTogglePopupCurrExplorer.addEventListener("click", () => {
    if (!popupCurrencyExplorer) return;
    if (popupCurrencyExplorer.classList.contains("hidden")) openPopupCurrExplorer("popup");
    else popupCurrencyExplorer.classList.add("hidden");
  });
}
if (btnClosePopupCurrExplorer && popupCurrencyExplorer) {
  btnClosePopupCurrExplorer.addEventListener("click", () => popupCurrencyExplorer.classList.add("hidden"));
}
if (popupCurrencySearch && popupCurrencyResults) {
  popupCurrencySearch.addEventListener("input", () => {
    renderCurrencyExplorerResults(popupCurrencyResults, popupCurrencySearch.value, popupActiveCurrency, async (code) => {
      if (popupCurrencyExplorer) popupCurrencyExplorer.classList.add("hidden");
      await handlePopupCurrencyChange(code, "Explorador");
    });
  });
}
const btnCloseObCurrExplorer = document.getElementById("btnCloseObCurrExplorer");
const obCurrencySearch = document.getElementById("obCurrencySearch");
const obCurrencyExplorer = document.getElementById("obCurrencyExplorer");
const obCurrencyResults = document.getElementById("obCurrencyResults");
if (btnCloseObCurrExplorer && obCurrencyExplorer) {
  btnCloseObCurrExplorer.addEventListener("click", () => obCurrencyExplorer.classList.add("hidden"));
}
if (obCurrencySearch && obCurrencyResults) {
  obCurrencySearch.addEventListener("input", () => {
    renderCurrencyExplorerResults(obCurrencyResults, obCurrencySearch.value, popupActiveCurrency, async (code) => {
      if (obCurrencyExplorer) obCurrencyExplorer.classList.add("hidden");
      await handlePopupCurrencyChange(code, "Guía Inicial");
    });
  });
}

if (chkPopupRestReminderEnabled) {
  chkPopupRestReminderEnabled.addEventListener("change", async (e) => {
    const enabled = Boolean(e.target.checked);
    const st = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(st.propertiesCatalog);
    nextCat.restReminderEnabled = enabled;
    await savePopupCatalog(nextCat, `Recordatorio de descanso ${enabled ? "activado" : "desactivado"}.`);
    renderPopupRestReminderUI(nextCat);
  });
}
if (selPopupRestMinutes) {
  selPopupRestMinutes.addEventListener("change", async (e) => {
    const val = String(e.target.value);
    if (popupRestCustomErr) popupRestCustomErr.classList.add("hidden");
    if (val === "custom") {
      if (popupRestCustomRow) popupRestCustomRow.classList.remove("hidden");
      if (inpPopupRestCustomMin) inpPopupRestCustomMin.focus();
      return;
    }
    if (popupRestCustomRow) popupRestCustomRow.classList.add("hidden");
    const mins = normalizeRestReminderMinutes(val, DEFAULT_REST_REMINDER_MINUTES);
    const st = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(st.propertiesCatalog);
    nextCat.restReminderMinutes = mins;
    await savePopupCatalog(nextCat, `Intervalo de descanso cambiado a ${mins} min.`);
  });
}
if (btnApplyPopupRestCustom && inpPopupRestCustomMin) {
  btnApplyPopupRestCustom.addEventListener("click", async () => {
    const check = validateCustomRestReminderMinutes(inpPopupRestCustomMin.value);
    if (!check.ok) {
      if (popupRestCustomErr) {
        popupRestCustomErr.textContent = formatRestValidationError(check.reason);
        popupRestCustomErr.classList.remove("hidden");
      }
      return;
    }
    if (popupRestCustomErr) popupRestCustomErr.classList.add("hidden");
    const st = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(st.propertiesCatalog);
    nextCat.restReminderMinutes = check.value;
    await savePopupCatalog(nextCat, `Intervalo de descanso personalizado fijado en ${check.value} min.`);
    showPopupToast(t("msgRestCustomSaved", `⏱️ Recordatorio de descanso configurado cada ${check.value} min.`, { mins: check.value }));
  });
}

if (popupCurrencySelect) {
  popupCurrencySelect.addEventListener("change", (e) => handlePopupCurrencyChange(e.target.value, "Popup Tema"));
}
if (popupDecimalSepSelect) {
  popupDecimalSepSelect.addEventListener("change", async (e) => {
    const cleanSep = normalizeDecimalSeparator(e.target.value);
    setActiveDecimalSeparator(cleanSep);
    const storedCat = await browser.storage.local.get("propertiesCatalog");
    const nextCat = normalizePropertiesCatalog(storedCat.propertiesCatalog);
    nextCat.decimalSeparator = cleanSep;
    await savePopupCatalog(nextCat, `Separador decimal cambiado a "${cleanSep}" desde Popup Tema.`);
    updatePopupPax2Preview();
    if (copyPricesPreviewBox && !copyPricesPreviewBox.classList.contains("hidden")) {
      renderCopyPreviewDrawer();
    }
    const gid = Number(groupSelect.value);
    if (!Number.isNaN(gid)) {
      await syncGroupDatePreview(gid);
    }
  });
}
if (obCurrencySelect) {
  obCurrencySelect.addEventListener("change", (e) => handlePopupCurrencyChange(e.target.value, "Guía Inicial"));
}
if (chkPopupHighlightKw) {
  chkPopupHighlightKw.addEventListener("change", (e) => toggleCatalogFlag("keywordsHighlightEnabled", e.target.checked));
}
if (btnPopupKwPicker) {
  btnPopupKwPicker.addEventListener("click", () => toggleCatalogFlag("keywordPickerModeEnabled"));
}
if (chkPopupAutoCopyReady) {
  chkPopupAutoCopyReady.addEventListener("change", (e) => setPopupAutoCopyEnabled(Boolean(e.target.checked)));
}
if (chkPopupNotifyReady) {
  chkPopupNotifyReady.addEventListener("change", (e) => toggleCatalogFlag("notifyOnPricesReady", e.target.checked));
}
if (chkPopupNotifyCopy) {
  chkPopupNotifyCopy.addEventListener("change", (e) => toggleCatalogFlag("notifyOnCopy", e.target.checked));
}
if (chkPopupDesktopNotif) {
  chkPopupDesktopNotif.addEventListener("change", async (e) => {
    const wantEnable = Boolean(e.target.checked);
    if (wantEnable && browser?.permissions?.request) {
      const granted = await browser.permissions.request({ permissions: ["notifications"] }).catch(() => false);
      if (!granted) {
        chkPopupDesktopNotif.checked = false;
        statusDiv.textContent = t("errDesktopNotifPermDenied", "⚠️ Permiso de notificaciones del sistema no concedido.");
        return;
      }
    }
    await toggleCatalogFlag("desktopNotificationsEnabled", wantEnable);
  });
}
if (chkPopupNotifySound) {
  chkPopupNotifySound.addEventListener("change", (e) => toggleCatalogFlag("notifySoundEnabled", e.target.checked));
}
if (chkPopupFilterPrompt) {
  chkPopupFilterPrompt.addEventListener("change", (e) => toggleCatalogFlag("filterPropagationPromptEnabled", e.target.checked));
}
if (chkPopupSugOwnAlerts) {
  chkPopupSugOwnAlerts.addEventListener("change", (e) => toggleCatalogFlag("suggestedOwnAlertsEnabled", e.target.checked));
}
if (btnEqualizeFilters) {
  btnEqualizeFilters.addEventListener("click", async () => {
    const gid = Number(groupSelect.value);
    if (Number.isNaN(gid)) return;
    btnEqualizeFilters.disabled = true;
    const res = await browser.runtime.sendMessage({ action: "propagateFiltersToGroup", groupId: gid }).catch(() => null);
    btnEqualizeFilters.disabled = false;
    if (res && res.busy) {
      statusDiv.textContent = res.msg || "⚠️ Hay otra operación en curso.";
    } else if (res && res.started) {
      statusDiv.textContent = t("popupFilterSyncStarted", "🧩 Sincronizando filtros del grupo...");
    }
  });
}
if (btnMarkSuggestedOwn) {
  btnMarkSuggestedOwn.addEventListener("click", async () => {
    const cand = currentSuggestedOwnCandidate;
    if (!cand) return;
    btnMarkSuggestedOwn.disabled = true;
    const res = await browser.runtime.sendMessage({
      action: "catalogQuickUpsert",
      item: {
        zone: cand.zoneName || getPopupActiveZoneName() || "General",
        destId: cand.destId || "",
        name: cand.name,
        slug: cand.slug || "",
        color: popupSelectedPropColor || DEFAULT_HIGHLIGHT_HEX,
        minRatePax2: DEFAULT_PAX2_MIN_RATE,
        maxPax: Number.isInteger(cand.adults) ? cand.adults : null
      }
    }).catch(() => null);
    btnMarkSuggestedOwn.disabled = false;
    if (res && res.ok) {
      statusDiv.textContent = t("popupSuggestedOwnMarkedMsg", `✅ "${cand.name}" marcado como propio.`, { name: cand.name });
      await renderPopupPropsView();
      const gid = Number(groupSelect.value);
      if (!Number.isNaN(gid)) await syncGroupDatePreview(gid);
    }
  });
}
if (popupPropPax2Input) {
  popupPropPax2Input.addEventListener("input", updatePopupPax2Preview);
}

const popupPropForm = document.getElementById("popupPropForm");
let propToastTimer = null;
let kwToastTimer = null;
function showPopupSavedToast(el, kind) {
  if (!el) return;
  el.textContent = t("popupSavedToast", "✅ Guardado");
  el.classList.remove("hidden");
  if (kind === "prop") {
    if (propToastTimer) clearTimeout(propToastTimer);
    propToastTimer = setTimeout(() => el.classList.add("hidden"), 2000);
  } else {
    if (kwToastTimer) clearTimeout(kwToastTimer);
    kwToastTimer = setTimeout(() => el.classList.add("hidden"), 2000);
  }
}

if (popupPropForm) {
  popupPropForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = String(popupPropNameInput?.value || "").trim();
    if (!name) return;
    const zone = getPopupActiveZoneName() || "General";
    const minRatePax2 = parsePositiveRate(popupPropPax2Input?.value, DEFAULT_PAX2_MIN_RATE);
    const maxPax = normalizeMaxPax(popupPropMaxPaxInput?.value);

    let destId = "";
    try {
      const gid = Number(groupSelect.value);
      if (!Number.isNaN(gid)) {
        const gTabs = await browser.tabs.query({ groupId: gid });
        const zCheck = analyzeDestinationConsistency(gTabs, zone);
        destId = zCheck.majority?.destId || "";
      }
    } catch {}

    const stored = await browser.storage.local.get("propertiesCatalog");
    const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
    const entry = normalizeCatalogItem({
      zone,
      destId,
      name,
      color: popupSelectedPropColor,
      minRatePax2,
      maxPax
    });
    catalog.items.push(entry);
    catalog.defaultColor = popupSelectedPropColor;
    await savePopupCatalog(catalog, `Alojamiento añadido desde Popup: "${name}" (${zone}, Pax2: ${formatMoneyAmount(minRatePax2, catalog.currency)}).`);
    popupPropNameInput.value = "";
    if (popupPropMaxPaxInput) popupPropMaxPaxInput.value = "";
    popupPropPax2Input.value = String(DEFAULT_PAX2_MIN_RATE);
    updatePopupPax2Preview();
    showPopupSavedToast(popupPropSavedToast, "prop");
  });
}

const popupKwForm = document.getElementById("popupKwForm");
if (popupKwForm) {
  popupKwForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const phrase = String(popupKwInput?.value || "").trim();
    if (phrase.length < 2) return;
    const stored = await browser.storage.local.get("propertiesCatalog");
    const catalog = normalizePropertiesCatalog(stored.propertiesCatalog);
    catalog.keywords.push(normalizeKeywordItem({ phrase, color: popupSelectedKwColor }));
    await savePopupCatalog(catalog, `Palabra clave añadida desde Popup: "${phrase}" (${popupSelectedKwColor}).`);
    popupKwInput.value = "";
    showPopupSavedToast(popupKwSavedToast, "kw");
  });
}


// ==========================================
// 7. VERIFICACIÓN Y ACTIVACIÓN DE PERMISO PERMANENTE EN BOOKING.COM (MV3)
// ==========================================
const hostPermBanner = document.getElementById("hostPermBanner");
const btnGrantBookingPerm = document.getElementById("btnGrantBookingPerm");

async function syncBookingHostPermissionBanner() {
  if (!hostPermBanner) return;
  const granted = await hasBookingHostPermission();
  hostPermBanner.classList.toggle("hidden", granted);
}

if (btnGrantBookingPerm) {
  btnGrantBookingPerm.addEventListener("click", async () => {
    const granted = await requestBookingHostPermission();
    await syncBookingHostPermissionBanner();
    if (granted) {
      recordPerfLog("INFO", "SYSTEM", "Permiso permanente en Booking.com concedido desde Popup (resaltado automático al cargar).");
      statusDiv.textContent = t("permGrantedPopupMsg");
    } else {
      recordPerfLog("WARN", "SYSTEM", "Permiso permanente en Booking.com no concedido todavía.");
    }
  });
}

if (browser?.permissions?.onAdded) {
  browser.permissions.onAdded.addListener(() => syncBookingHostPermissionBanner());
}
if (browser?.permissions?.onRemoved) {
  browser.permissions.onRemoved.addListener(() => syncBookingHostPermissionBanner());
}



// ==========================================
// 8. SELECTOR MANUAL DE IDIOMA (Auto / ES / EN) EN CABECERA Y PESTAÑA TEMA
// ==========================================
const langModeBtns = document.querySelectorAll(".lang-mode-btn");

function syncLanguageUIButtons() {
  const pref = getUiLanguagePref();
  langModeBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === pref);
  });
}

async function applyLanguageChangeInPopup(nextPref) {
  await setUiLanguagePreference(nextPref);
  applyI18nToDOM(document);
  syncLanguageUIButtons();
  await refreshPopupPermissionsUI();
  await refreshPopupHeaderUndoUI();
  await refreshPopupNotifBadge();
  if (hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden")) {
    await renderHeaderUndoDropdown();
  }
  if (hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden")) {
    await renderHeaderNotifDropdown(false);
  }
  if (updateNoticeBanner && !updateNoticeBanner.classList.contains("hidden")) {
    showUpdateNoticeCard({ version: APP_DISPLAY_VERSION }, updateNoticeBanner.dataset.isPreview === "1");
  }
  setSelectedCalendarDate(selectedCalendarISO);
  if (onboardingModal && !onboardingModal.classList.contains("hidden")) {
    renderOnboardingStep(currentObStep);
  }
  const gid = Number(groupSelect.value);
  if (!Number.isNaN(gid)) {
    await syncGroupDatePreview(gid);
  }
  await renderPopupPropsView();
  const bView = document.getElementById("backupView");
  if (bView && !bView.classList.contains("hidden")) {
    await refreshVaultListUI(false);
  }
  if (popupLogsPanel && !popupLogsPanel.classList.contains("hidden")) {
    await renderPopupDebugLogs();
  }
}

langModeBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const nextPref = btn.dataset.lang || "auto";
    recordPerfLog("INFO", "UI_CLICK", `Idioma de interfaz cambiado a "${nextPref}".`);
    applyLanguageChangeInPopup(nextPref);
  });
});

if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener(async (changes, area) => {
    if (area === "local" && changes.propertiesCatalog) {
      const catSync = normalizePropertiesCatalog(changes.propertiesCatalog.newValue);
      const decSync = normalizeDecimalSeparator(catSync.decimalSeparator);
      setActiveDecimalSeparator(decSync);
      if (popupDecimalSepSelect) popupDecimalSepSelect.value = decSync;
      popupActiveCurrency = normalizeCurrencyCode(catSync.currency, DEFAULT_BASE_CURRENCY);
      if (popupCurrencySelect) popupCurrencySelect.value = popupActiveCurrency;
      if (obCurrencySelect) obCurrencySelect.value = popupActiveCurrency;
      updatePopupPax2Preview();
      if (copyPricesPreviewBox && !copyPricesPreviewBox.classList.contains("hidden")) {
        renderCopyPreviewDrawer();
      }
    }
    if (area === "local" && changes.uiLanguage) {
      await initI18nLanguage(changes.uiLanguage.newValue || "auto");
      applyI18nToDOM(document);
      syncLanguageUIButtons();
      await refreshPopupHeaderUndoUI();
      await refreshPopupNotifBadge();
      if (hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden")) {
        await renderHeaderUndoDropdown();
      }
      if (hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden")) {
        await renderHeaderNotifDropdown(false);
      }
      if (updateNoticeBanner && !updateNoticeBanner.classList.contains("hidden")) {
        showUpdateNoticeCard({ version: APP_DISPLAY_VERSION }, updateNoticeBanner.dataset.isPreview === "1");
      }
      setSelectedCalendarDate(selectedCalendarISO);
      await renderPopupPropsView();
      if (copyPricesPreviewBox && !copyPricesPreviewBox.classList.contains("hidden")) {
        renderCopyPreviewDrawer();
      }
    }
  });
}


// Inicializar popup tras declarar todos los módulos (sin riesgo TDZ)
if (window.matchMedia) {
  try {
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      if (currentThemeConfig && currentThemeConfig.mode === "auto") {
        applyThemeToDOM(currentThemeConfig);
      }
    });
  } catch {}
}


function updatePopupZoneRuleEditorPreview() {
  if (!popupZoneRuleStepsPreview && !popupZoneRulePresetsRow) return;
  browser.storage.local.get("propertiesCatalog").then(st => {
    const cat = normalizePropertiesCatalog(st.propertiesCatalog);
    renderInteractiveZoneRuleStepsAndPresets(cat, getPopupActiveZoneName(), lastActiveGroupAdultsList);
  }).catch(() => {});
}

function updatePopupZoneRuleExcNotice(catalogObj, zoneName) {
  if (!popupZoneRuleExcBox) return 0;
  const zKey = normalizeZoneRuleKey(zoneName || "");
  const customExcCount = zKey
    ? (catalogObj?.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length
    : 0;
  popupZoneRuleExcBox.classList.toggle("hidden", customExcCount <= 0);
  if (popupZoneRuleClearExcChk) popupZoneRuleClearExcChk.checked = false;
  if (customExcCount > 0) {
    if (popupZoneRuleExcWarnText) {
      popupZoneRuleExcWarnText.textContent = t(
        "zoneRuleExcWarn",
        `⚠️ ${customExcCount} alojamiento(s) tienen regla propia e ignoran esta regla de zona.`,
        { count: customExcCount }
      );
    }
    if (popupZoneRuleClearExcLabel) {
      popupZoneRuleClearExcLabel.textContent = t(
        "zoneRuleClearExcLbl",
        `Aplicar también a esos ${customExcCount} alojamientos (quitar excepciones)`,
        { count: customExcCount }
      );
    }
  }
  return customExcCount;
}

function renderPopupZoneRuleBar(catalogObj, zoneName, adultsList) {
  if (!zoneRuleSummaryBar || !zoneRuleSummaryText) return;
  const cleanZone = String(zoneName || "").trim();
  const zKey = normalizeZoneRuleKey(cleanZone);
  if (!zKey || zKey === "general") {
    zoneRuleSummaryBar.classList.add("hidden");
    setPopupZoneRuleEditorOpen(false);
    return;
  }

  zoneRuleSummaryBar.classList.remove("hidden");
  const curr = normalizeCurrencyCode(catalogObj?.currency, DEFAULT_BASE_CURRENCY);
  const zRule = (catalogObj?.zoneRules && Object.hasOwn(catalogObj.zoneRules, zKey))
    ? catalogObj.zoneRules[zKey]
    : null;

  const zoneProps = (catalogObj?.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey);
  const customExcCount = zoneProps.filter(it => it.useCustomCompRule).length;
  const excSuffix = customExcCount > 0
    ? ` ${t("popupZoneRuleExcTag", `(${customExcCount} exc.)`, { count: customExcCount })}`
    : "";

  const groupedSummary = zRule
    ? formatCompetitionRulesPreview(
        zRule.targetRank,
        zRule.defaultMargin,
        zRule.customMargins,
        curr,
        zRule.marginMode2N,
        zRule.customRanks,
        zRule.ignoredPax,
        zRule.cascadeStep
      )
    : t("popupZoneRuleDefault", "Ref #1 · -1/n (estándar)");

  // M4: Chip conciso "🎯 Solo Xp" en la barra resumen cuando solo queda 1 capacidad activa
  const ruleChipParts = String(`${groupedSummary}${excSuffix}`).split("·");
  if (zRule && Array.isArray(zRule.ignoredPax) && zRule.ignoredPax.length > 0) {
    const ignSetBar = new Set(zRule.ignoredPax);
    const barSteps = Array.isArray(adultsList) && adultsList.length > 0 ? adultsList : [6, 5, 4, 3, 2];
    const remainingBarSteps = barSteps.filter(a => !ignSetBar.has(a));
    if (remainingBarSteps.length === 1) {
      const onlyP = remainingBarSteps[0];
      const filteredParts = ruleChipParts.filter(p => !String(p || "").includes("🚫"));
      filteredParts.push(t("popupRuleChipOnlyPax", `🎯 Solo ${onlyP}p`, { pax: onlyP }));
      renderZoneRuleChips([t("popupZoneRulePrefix", "🎯 Regla:"), ...filteredParts]);
    } else {
      renderZoneRuleChips([t("popupZoneRulePrefix", "🎯 Regla:"), ...ruleChipParts]);
    }
  } else {
    renderZoneRuleChips([t("popupZoneRulePrefix", "🎯 Regla:"), ...ruleChipParts]);
  }

  const breakdown = formatZoneRuleStepBreakdown(zRule || { defaultMargin: DEFAULT_COMP_MARGIN, customMargins: {} }, adultsList, curr);
  const maxList = zoneProps.map(it => it.maxPax).filter(n => Number.isInteger(n) && n >= 1);
  const maxSetStr = Array.from(new Set(maxList)).sort((a, b) => b - a).map(n => `${n}p`).join("/");
  const capSummary = maxList.length > 0
    ? t("popupZoneRuleMaxPaxTag", ` | 👥 Pax máx.: ${maxSetStr}`, { caps: maxSetStr })
    : "";
  zoneRuleSummaryBar.title = `${cleanZone} — ${groupedSummary}\n${breakdown}${capSummary}`;

  if (btnLoadDerivedTabs) {
    const zMinComp = resolveZoneMinCompetitivePax(catalogObj, cleanZone);
    // H10: Mostrar únicamente si existen pestañas derivadas reales (nunca solo ignoradas)
    const showManualDerived = zMinComp > 2 && Array.isArray(lastDerivedAdultsList) && lastDerivedAdultsList.length > 0;
    btnLoadDerivedTabs.classList.toggle("hidden", !showManualDerived);
    if (showManualDerived) {
      const derRange = formatPaxListCompact(lastDerivedAdultsList);
      btnLoadDerivedTabs.textContent = t("btnLoadDerivedShort", `🔎 ${derRange}`, { range: derRange });
      btnLoadDerivedTabs.title = t("btnLoadDerivedTitle", `Carga manualmente (de 2 en 2) las pestañas omitidas por regla (${derRange}) igualándolas a la fecha actual`, { range: derRange });
    }
  }

  if (popupZoneRuleEditor && popupZoneRuleEditor.classList.contains("hidden")) {
    if (popupZoneRankSelect) popupZoneRankSelect.value = String(zRule ? zRule.targetRank : 1);
    if (popupZoneMarginInput) popupZoneMarginInput.value = String(zRule ? zRule.defaultMargin : DEFAULT_COMP_MARGIN);
    if (popupZoneCustomMarginsInput) popupZoneCustomMarginsInput.value = zRule ? formatCustomCompRulesText(zRule.customMargins, zRule.customRanks) : "";
    if (popupZoneMarginMode2NSelect) popupZoneMarginMode2NSelect.value = normalizeMarginMode2N(zRule?.marginMode2N);
    if (popupZoneOrigPriceSelect) {
      popupZoneOrigPriceSelect.value = zRule?.useOriginalUndiscountedPrice === true
        ? "true"
        : (zRule?.useOriginalUndiscountedPrice === false ? "false" : "inherit");
    }
    if (popupZoneNearbyRadiusSelect) {
      popupZoneNearbyRadiusSelect.value = (zRule?.nearbyFallbackRadiusKm !== null && zRule?.nearbyFallbackRadiusKm !== undefined)
        ? String(zRule.nearbyFallbackRadiusKm)
        : "inherit";
    }
    draftZoneIgnoredPax = normalizeIgnoredPax(zRule?.ignoredPax);
    draftZoneCascadeStep = normalizeCascadeStep(zRule?.cascadeStep, DEFAULT_CASCADE_STEP);
    if (popupZoneCascadeStepInput) popupZoneCascadeStepInput.value = String(draftZoneCascadeStep);
    updatePopupZoneRuleExcNotice(catalogObj, cleanZone);
    renderInteractiveZoneRuleStepsAndPresets(catalogObj, cleanZone, adultsList);
  }
}

function setPopupZoneRuleEditorOpen(isOpen) {
  if (!popupZoneRuleEditor) return;
  if (!isOpen) activeChipPopoverPax = null;
  popupZoneRuleEditor.classList.toggle("hidden", !isOpen);
  if (btnTogglePopupZoneRule) {
    btnTogglePopupZoneRule.setAttribute("aria-expanded", String(Boolean(isOpen)));
  }
  ["quickHlBar", "copyPricesBar"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.toggle("rule-editor-collapsed", Boolean(isOpen));
  });
  updateZoneRuleEditorLockState();
}

if (btnTogglePopupZoneRule && popupZoneRuleEditor) {
  btnTogglePopupZoneRule.addEventListener("click", async () => {
    if (isPopupSyncLocked || hasLoadingTabsInActiveGroup) return;
    const willOpen = popupZoneRuleEditor.classList.contains("hidden");
    setPopupZoneRuleEditorOpen(willOpen);
    if (willOpen) {
      const st = await browser.storage.local.get("propertiesCatalog");
      const cat = normalizePropertiesCatalog(st.propertiesCatalog);
      const zName = getPopupActiveZoneName();
      const zKey = normalizeZoneRuleKey(zName);
      const zRule = (cat.zoneRules && Object.hasOwn(cat.zoneRules, zKey)) ? cat.zoneRules[zKey] : null;
      if (popupZoneRankSelect) popupZoneRankSelect.value = String(zRule ? zRule.targetRank : 1);
      if (popupZoneMarginInput) popupZoneMarginInput.value = String(zRule ? zRule.defaultMargin : DEFAULT_COMP_MARGIN);
      const initRuleTxt = zRule ? formatCustomCompRulesText(zRule.customMargins, zRule.customRanks) : "";
      if (popupZoneCustomMarginsInput) popupZoneCustomMarginsInput.value = initRuleTxt;
      popupRuleUndoStack.length = 0;
      popupRuleUndoStack.push(initRuleTxt);
      popupRuleUndoIdx = 0;
      if (popupZoneMarginMode2NSelect) popupZoneMarginMode2NSelect.value = normalizeMarginMode2N(zRule?.marginMode2N);
      if (popupZoneOrigPriceSelect) {
        popupZoneOrigPriceSelect.value = zRule?.useOriginalUndiscountedPrice === true
          ? "true"
          : (zRule?.useOriginalUndiscountedPrice === false ? "false" : "inherit");
      }
      if (popupZoneNearbyRadiusSelect) {
        popupZoneNearbyRadiusSelect.value = (zRule?.nearbyFallbackRadiusKm !== null && zRule?.nearbyFallbackRadiusKm !== undefined)
          ? String(zRule.nearbyFallbackRadiusKm)
          : "inherit";
      }
      draftZoneIgnoredPax = normalizeIgnoredPax(zRule?.ignoredPax);
      draftZoneCascadeStep = normalizeCascadeStep(zRule?.cascadeStep, DEFAULT_CASCADE_STEP);
      if (popupZoneCascadeStepInput) popupZoneCascadeStepInput.value = String(draftZoneCascadeStep);
      activeChipPopoverPax = null;
      updatePopupZoneRuleExcNotice(cat, zName);
      updatePopupZoneRuleEditorPreview();
    }
  });
}

if (popupZoneRankSelect) popupZoneRankSelect.addEventListener("change", updatePopupZoneRuleEditorPreview);
if (popupZoneMarginInput) popupZoneMarginInput.addEventListener("input", updatePopupZoneRuleEditorPreview);
if (popupZoneCustomMarginsInput) popupZoneCustomMarginsInput.addEventListener("input", updatePopupZoneRuleEditorPreview);
if (popupZoneCascadeStepInput) {
  const onCascadeStepChange = () => {
    draftZoneCascadeStep = normalizeCascadeStep(popupZoneCascadeStepInput.value, DEFAULT_CASCADE_STEP);
    updatePopupZoneRuleEditorPreview();
  };
  popupZoneCascadeStepInput.addEventListener("input", onCascadeStepChange);
  popupZoneCascadeStepInput.addEventListener("change", onCascadeStepChange);
}
if (popupZoneMarginMode2NSelect) popupZoneMarginMode2NSelect.addEventListener("change", updatePopupZoneRuleEditorPreview);
if (popupZoneOrigPriceSelect) popupZoneOrigPriceSelect.addEventListener("change", updatePopupZoneRuleEditorPreview);
if (popupZoneNearbyRadiusSelect) popupZoneNearbyRadiusSelect.addEventListener("change", updatePopupZoneRuleEditorPreview);

if (btnPopupZoneRuleSave) {
  btnPopupZoneRuleSave.addEventListener("click", async () => {
    if (isPopupSyncLocked || hasLoadingTabsInActiveGroup) return;
    const zoneName = getPopupActiveZoneName();
    const zKey = normalizeZoneRuleKey(zoneName);
    if (!zKey || zKey === "general") return;
    const st = await browser.storage.local.get("propertiesCatalog");
    const cat = normalizePropertiesCatalog(st.propertiesCatalog);
    const targetRank = normalizeTargetRank(popupZoneRankSelect?.value || 1);
    const defaultMargin = normalizeMarginMagnitude(popupZoneMarginInput?.value, DEFAULT_COMP_MARGIN);
    const parsedComp = parseCustomCompRulesInput(popupZoneCustomMarginsInput?.value || "");
    const customMargins = normalizeCustomMargins(parsedComp.customMargins);
    const customRanks = normalizeCustomRanks(parsedComp.customRanks);

    const nextZoneRules = Object.assign(Object.create(null), cat.zoneRules || {});
    const marginMode2N = normalizeMarginMode2N(popupZoneMarginMode2NSelect?.value);
    const useOriginalUndiscountedPrice = normalizeOptionalBoolOverride(popupZoneOrigPriceSelect?.value);
    const nearbyFallbackRadiusKm = normalizeOptionalNearbyRadiusOverride(popupZoneNearbyRadiusSelect?.value);
    const cascadeStep = normalizeCascadeStep(popupZoneCascadeStepInput?.value ?? draftZoneCascadeStep, DEFAULT_CASCADE_STEP);
    const cleanRule = normalizeZoneCompetitionRule({
      zone: zoneName,
      targetRank,
      defaultMargin,
      customMargins,
      customRanks,
      marginMode2N,
      useOriginalUndiscountedPrice,
      nearbyFallbackRadiusKm,
      ignoredPax: normalizeIgnoredPax(draftZoneIgnoredPax),
      cascadeStep,
      updatedAt: new Date().toISOString()
    }, zoneName);
    if (cleanRule) {
      nextZoneRules[zKey] = cleanRule;
    } else {
      delete nextZoneRules[zKey];
    }

    const zoneCustomCount = (cat.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length;
    const clearExceptions = Boolean(popupZoneRuleClearExcChk && popupZoneRuleClearExcChk.checked && zoneCustomCount > 0);
    const nextItems = clearExceptions
      ? (cat.items || []).map(it => (normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule
          ? { ...it, useCustomCompRule: false, targetRank: 1, defaultMargin: DEFAULT_COMP_MARGIN, marginMode2N: "per_night", customMargins: {}, customRanks: {} }
          : it))
      : cat.items;
    if (popupZoneRuleClearExcChk) popupZoneRuleClearExcChk.checked = false;

    const updated = normalizePropertiesCatalog({ ...cat, zoneRules: nextZoneRules, items: nextItems });
    await savePopupCatalog(
      updated,
      clearExceptions
        ? `Regla global de zona "${zoneName}" aplicada a toda la zona (${zoneCustomCount} excepciones unificadas).`
        : `Regla global de zona "${zoneName}" editada desde Popup.`,
      { key: "undoReasonEditZoneRule", vars: { zone: zoneName }, fallback: `Editar regla de zona "${zoneName}"` }
    );
    showQuickRuleUndoButton();
    setPopupZoneRuleEditorOpen(false);
    renderPopupZoneRuleBar(updated, zoneName, lastActiveGroupAdultsList);
    if (clearExceptions) {
      statusDiv.textContent = t(
        "popupZoneRuleSavedClearedExcMsg",
        `🎯 Regla global de "${zoneName}" aplicada a toda la zona (${zoneCustomCount} excepciones unificadas).`,
        { zone: zoneName, count: zoneCustomCount }
      );
    } else if (zoneCustomCount > 0) {
      statusDiv.textContent = t(
        "popupZoneRuleSavedWithExcWarnMsg",
        `🎯 Regla de "${zoneName}" guardada · ⚠️ ${zoneCustomCount} alojamiento(s) mantienen su regla propia y no aplicaron este cambio.`,
        { zone: zoneName, count: zoneCustomCount }
      );
    } else {
      statusDiv.textContent = t("popupZoneRuleSavedMsg", `🎯 Regla global de "${zoneName}" actualizada y aplicada en vivo.`, { zone: zoneName });
    }
    const curGid = Number(groupSelect.value);
    const prevMinComp = resolveZoneMinCompetitivePax(cat, zoneName);
    const nextMinComp = resolveZoneMinCompetitivePax(updated, zoneName);
    const prevIgnSet = new Set(resolveZoneIgnoredPax(cat, zoneName));
    const nextIgnSet = new Set(resolveZoneIgnoredPax(updated, zoneName));
    const reenabledIgnoredPax = Array.from(prevIgnSet).some(a => !nextIgnSet.has(a));
    if (!Number.isNaN(curGid)) {
      if ((nextMinComp < prevMinComp || reenabledIgnoredPax) && currentLeadDates?.checkin && currentLeadDates?.checkout) {
        browser.runtime.sendMessage({
          action: "equalizeGroupTabs",
          groupId: curGid,
          targetIn: currentLeadDates.checkin,
          targetOut: currentLeadDates.checkout
        }).catch(() => {});
      }
      await syncGroupDatePreview(curGid);
    }
  });
}

if (btnPopupZoneRuleReset) {
  btnPopupZoneRuleReset.addEventListener("click", async () => {
    if (isPopupSyncLocked || hasLoadingTabsInActiveGroup) return;
    const zoneName = getPopupActiveZoneName();
    const zKey = normalizeZoneRuleKey(zoneName);
    if (!zKey || zKey === "general") return;
    const st = await browser.storage.local.get("propertiesCatalog");
    const cat = normalizePropertiesCatalog(st.propertiesCatalog);
    const nextZoneRules = Object.assign(Object.create(null), cat.zoneRules || {});
    delete nextZoneRules[zKey];
    draftZoneIgnoredPax = [];
    draftZoneCascadeStep = DEFAULT_CASCADE_STEP;
    if (popupZoneCascadeStepInput) popupZoneCascadeStepInput.value = String(DEFAULT_CASCADE_STEP);

    const zoneCustomCount = (cat.items || []).filter(it => normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule).length;
    const clearExceptions = Boolean(popupZoneRuleClearExcChk && popupZoneRuleClearExcChk.checked && zoneCustomCount > 0);
    const nextItems = clearExceptions
      ? (cat.items || []).map(it => (normalizeZoneRuleKey(it.zone) === zKey && it.useCustomCompRule
          ? { ...it, useCustomCompRule: false, targetRank: 1, defaultMargin: DEFAULT_COMP_MARGIN, marginMode2N: "per_night", customMargins: {}, customRanks: {} }
          : it))
      : cat.items;
    if (popupZoneRuleClearExcChk) popupZoneRuleClearExcChk.checked = false;

    const updated = normalizePropertiesCatalog({ ...cat, zoneRules: nextZoneRules, items: nextItems });
    await savePopupCatalog(
      updated,
      clearExceptions
        ? `Regla global de zona "${zoneName}" restablecida en toda la zona (${zoneCustomCount} excepciones unificadas).`
        : `Regla global de zona "${zoneName}" restablecida desde Popup.`,
      { key: "undoReasonResetZoneRule", vars: { zone: zoneName }, fallback: `Restablecer regla de zona "${zoneName}"` }
    );
    showQuickRuleUndoButton();
    setPopupZoneRuleEditorOpen(false);
    renderPopupZoneRuleBar(updated, zoneName, lastActiveGroupAdultsList);
    if (clearExceptions) {
      statusDiv.textContent = t(
        "popupZoneRuleSavedClearedExcMsg",
        `🎯 Regla global de "${zoneName}" aplicada a toda la zona (${zoneCustomCount} excepciones unificadas).`,
        { zone: zoneName, count: zoneCustomCount }
      );
    } else if (zoneCustomCount > 0) {
      statusDiv.textContent = t(
        "popupZoneRuleSavedWithExcWarnMsg",
        `🎯 Regla de "${zoneName}" guardada · ⚠️ ${zoneCustomCount} alojamiento(s) mantienen su regla propia y no aplicaron este cambio.`,
        { zone: zoneName, count: zoneCustomCount }
      );
    } else {
      statusDiv.textContent = t("popupZoneRuleResetMsg", `🗑️ Regla global de "${zoneName}" restablecida al valor estándar (#1 · -1/n).`, { zone: zoneName });
    }
    const curGid = Number(groupSelect.value);
    const prevMinComp = resolveZoneMinCompetitivePax(cat, zoneName);
    const nextMinComp = resolveZoneMinCompetitivePax(updated, zoneName);
    const prevIgnSet = new Set(resolveZoneIgnoredPax(cat, zoneName));
    const nextIgnSet = new Set(resolveZoneIgnoredPax(updated, zoneName));
    const reenabledIgnoredPax = Array.from(prevIgnSet).some(a => !nextIgnSet.has(a));
    if (!Number.isNaN(curGid)) {
      if ((nextMinComp < prevMinComp || reenabledIgnoredPax) && currentLeadDates?.checkin && currentLeadDates?.checkout) {
        browser.runtime.sendMessage({
          action: "equalizeGroupTabs",
          groupId: curGid,
          targetIn: currentLeadDates.checkin,
          targetOut: currentLeadDates.checkout
        }).catch(() => {});
      }
      await syncGroupDatePreview(curGid);
    }
  });
}

if (btnExcessPaxKeep) {
  btnExcessPaxKeep.addEventListener("click", async () => {
    const cand = currentExcessPaxCandidate;
    if (!cand) return;
    const st = await browser.storage.local.get("keptExcessPaxMap");
    const keptMap = Object.assign(Object.create(null), st.keptExcessPaxMap || {});
    keptMap[`${cand.normZone}::${cand.adults}`] = true;
    await safeStorageSet({ keptExcessPaxMap: keptMap });
    statusDiv.textContent = t("popupExcessPaxKeptMsg", `✅ Pestaña(s) de ${cand.adults}p conservada(s) en "${cand.zoneName}".`, {
      adults: cand.adults,
      zone: cand.zoneName
    });
    await syncGroupDatePreview(cand.groupId);
  });
}

if (btnExcessPaxClose) {
  btnExcessPaxClose.addEventListener("click", () => {
    const cand = currentExcessPaxCandidate;
    if (!cand) return;
    askPopupConfirmation(
      t("confirmExcessPaxTitle", `🗑️ Cerrar pestañas de ${cand.adults} huéspedes`, { adults: cand.adults }),
      t("confirmExcessPaxDesc", `Se cerrarán las pestañas abiertas de ${cand.adults} huéspedes en «${cand.zoneName}». Esta acción cierra pestañas de Firefox y no se puede deshacer.`, {
        adults: cand.adults,
        zone: cand.zoneName
      }),
      async () => {
        isSyncActive = true;
        lockUI(true);
        try {
          const r = await browser.runtime.sendMessage({
            action: "closeExcessPaxTabs",
            groupId: cand.groupId,
            adults: cand.adults
          });
          isSyncActive = false;
          lockUI(false);
          if (r && r.ok) {
            statusDiv.textContent = t("popupExcessPaxClosedMsg", `🗑️ Cerrada(s) ${r.closedCount || 1} pestaña(s) excedente(s) (${cand.adults}p).`, {
              count: r.closedCount || 1,
              adults: cand.adults
            });
          } else if (r && r.error) {
            statusDiv.textContent = `❌ ${r.error}`;
          }
          await initPopupGroups(false);
        } catch (err) {
          isSyncActive = false;
          lockUI(false);
          recordPerfLog("ERR", "OCCUPANCY_GUARD", `Error cerrando pestañas excedentes desde Popup: ${err.message}`);
          statusDiv.textContent = `❌ ${formatUserFriendlyError(err)}`;
        }
      }
    );
  });
}

if (btnPopupMaxPaxUpgrade) {
  btnPopupMaxPaxUpgrade.addEventListener("click", async () => {
    const cand = currentMaxPaxUpgradeCandidate;
    if (!cand) return;
    btnPopupMaxPaxUpgrade.disabled = true;
    const r = await browser.runtime.sendMessage({
      action: "catalogQuickUpdateMaxPax",
      id: cand.propId,
      maxPax: cand.observedAdults
    }).catch(() => null);
    btnPopupMaxPaxUpgrade.disabled = false;
    if (r && r.ok) {
      statusDiv.textContent = t("popupMaxPaxUpgradedMsg", `✅ Capacidad de "${cand.propName}" actualizada a ${cand.observedAdults}p.`, {
        name: cand.propName,
        obs: cand.observedAdults
      });
      const gid = Number(groupSelect.value);
      if (!Number.isNaN(gid)) await syncGroupDatePreview(gid);
    }
  });
}

// v0.7.0: Autotest Local (Salud MV3) en 🛠️ Diagnóstico
const btnRunLocalSelfTest = document.getElementById("btnRunLocalSelfTest");
const btnCopySelfTestReport = document.getElementById("btnCopySelfTestReport");
const selfTestSummaryLine = document.getElementById("selfTestSummaryLine");
const selfTestResultsBox = document.getElementById("selfTestResultsBox");
let lastSelfTestReportText = "";

if (btnRunLocalSelfTest) {
  btnRunLocalSelfTest.addEventListener("click", async () => {
    btnRunLocalSelfTest.disabled = true;
    if (selfTestSummaryLine) {
      selfTestSummaryLine.classList.remove("hidden");
      selfTestSummaryLine.style.color = "var(--blue-accent)";
      selfTestSummaryLine.textContent = t("selfTestRunning", "⏳ Ejecutando diagnóstico local...");
    }
    if (selfTestResultsBox) {
      selfTestResultsBox.replaceChildren();
      selfTestResultsBox.classList.add("hidden");
    }
    if (btnCopySelfTestReport) btnCopySelfTestReport.classList.add("hidden");

    try {
      const res = await browser.runtime.sendMessage({ action: "runLocalSelfTest" });
      if (!res || !res.ok) {
        if (selfTestSummaryLine) {
          selfTestSummaryLine.style.color = "var(--danger-text)";
          selfTestSummaryLine.textContent = `❌ ${res?.error || t("selfTestRunErr", "Error al ejecutar autotest.")}`;
        }
        return;
      }
      lastSelfTestReportText = res.reportText || "";
      const devDot = document.getElementById("devInfoWarnDot");
      if (devDot) devDot.classList.toggle("hidden", res.overallStatus === "ok");
      if (selfTestSummaryLine) {
        if (res.overallStatus === "err") {
          selfTestSummaryLine.style.color = "var(--danger-text)";
          selfTestSummaryLine.textContent = t("selfTestSummaryErr", `❌ ${res.errCount} fallo(s) crítico(s) (${res.okCount}/${res.total} OK · ${res.durationMs} ms)`, {
            err: res.errCount, ok: res.okCount, total: res.total, ms: res.durationMs
          });
        } else if (res.overallStatus === "warn") {
          selfTestSummaryLine.style.color = "var(--warning-text)";
          selfTestSummaryLine.textContent = t("selfTestSummaryWarn", `⚠️ ${res.warnCount} aviso(s) detectado(s) (${res.okCount}/${res.total} OK · ${res.durationMs} ms)`, {
            warn: res.warnCount, ok: res.okCount, total: res.total, ms: res.durationMs
          });
        } else {
          selfTestSummaryLine.style.color = "var(--success-text)";
          selfTestSummaryLine.textContent = t("selfTestSummaryOk", `✅ Todo saludable (${res.okCount}/${res.total} pruebas · ${res.durationMs} ms)`, {
            ok: res.okCount, total: res.total, ms: res.durationMs
          });
        }
      }
      if (selfTestResultsBox && Array.isArray(res.checks)) {
        res.checks.forEach(chk => {
          const item = document.createElement("div");
          item.className = `selftest-row st-${chk.status || "ok"}`;
          const icon = chk.status === "err" ? "❌" : (chk.status === "warn" ? "⚠️" : "✅");
          const strong = document.createElement("strong");
          strong.textContent = `${icon} ${chk.title}: `;
          const detail = document.createElement("span");
          detail.style.color = "var(--text-muted)";
          detail.textContent = chk.detail || "";
          item.append(strong, detail);

          if (chk.fixAction && (chk.status === "warn" || chk.status === "err")) {
            const fixRow = document.createElement("div");
            fixRow.className = "selftest-fix-row";

            if (chk.fixAction === "reset_custom_theme") {
              const btnReset = document.createElement("button");
              btnReset.type = "button";
              btnReset.className = "mini-btn";
              btnReset.style.borderColor = "var(--blue-accent)";
              btnReset.style.color = "var(--blue-accent)";
              btnReset.textContent = t("selfTestFixResetColors", "🎨 Restablecer colores");
              btnReset.addEventListener("click", async () => {
                currentThemeConfig.custom = { bgDark: "#0d1117", bgPanel: "#161b22", accent: "#58a6ff" };
                await saveAndApplyTheme("dark");
                btnRunLocalSelfTest.click();
              });
              const btnGoTheme = document.createElement("button");
              btnGoTheme.type = "button";
              btnGoTheme.className = "mini-btn";
              btnGoTheme.textContent = t("selfTestFixGoTheme", "🎨 Ir a Tema");
              btnGoTheme.addEventListener("click", () => activatePopupView("themeView"));
              fixRow.append(btnReset, btnGoTheme);
            } else if (chk.fixAction === "request_host_perm") {
              const btnPerm = document.createElement("button");
              btnPerm.type = "button";
              btnPerm.className = "mini-btn";
              btnPerm.style.borderColor = "var(--blue-accent)";
              btnPerm.style.color = "var(--blue-accent)";
              btnPerm.textContent = t("selfTestFixGrantPerm", "🔓 Conceder permiso");
              btnPerm.addEventListener("click", async () => {
                try {
                  await browser.permissions.request({ origins: ["https://www.booking.com/*"] });
                } catch {}
                btnRunLocalSelfTest.click();
              });
              fixRow.appendChild(btnPerm);
            } else if (chk.fixAction === "open_manager") {
              const btnMgr = document.createElement("button");
              btnMgr.type = "button";
              btnMgr.className = "mini-btn";
              btnMgr.textContent = t("selfTestFixOpenMgr", "🗂️ Abrir Gestor");
              btnMgr.addEventListener("click", async () => {
                await openOrFocusExtensionPage("manager.html");
                window.close();
              });
              fixRow.appendChild(btnMgr);
            } else if (chk.fixAction === "release_stuck_lock") {
              const btnUnlock = document.createElement("button");
              btnUnlock.type = "button";
              btnUnlock.className = "mini-btn";
              btnUnlock.style.borderColor = "var(--warning-text)";
              btnUnlock.style.color = "var(--warning-text)";
              btnUnlock.textContent = t("selfTestFixReleaseLock", "🧹 Liberar bloqueo");
              btnUnlock.addEventListener("click", async () => {
                await browser.runtime.sendMessage({ action: "forceResetStuckSyncState" }).catch(() => {});
                btnRunLocalSelfTest.click();
              });
              fixRow.appendChild(btnUnlock);
            }

            if (fixRow.childElementCount > 0) item.appendChild(fixRow);
          }

          selfTestResultsBox.appendChild(item);
        });
        selfTestResultsBox.classList.remove("hidden");
      }
      if (btnCopySelfTestReport && lastSelfTestReportText) {
        btnCopySelfTestReport.classList.remove("hidden");
      }
    } catch (err) {
      if (selfTestSummaryLine) {
        selfTestSummaryLine.style.color = "var(--danger-text)";
        recordPerfLog("ERR", "SELFTEST", `Error ejecutando autotest local: ${err.message}`);
        selfTestSummaryLine.textContent = `❌ ${formatUserFriendlyError(err)}`;
      }
    } finally {
      btnRunLocalSelfTest.disabled = false;
    }
  });
}

if (btnCopySelfTestReport) {
  btnCopySelfTestReport.addEventListener("click", async () => {
    if (!lastSelfTestReportText) return;
    try {
      await navigator.clipboard.writeText(lastSelfTestReportText);
      const prev = btnCopySelfTestReport.textContent;
      btnCopySelfTestReport.textContent = t("selfTestCopied", "✅ Informe copiado");
      setTimeout(() => { btnCopySelfTestReport.textContent = prev; }, 1600);
    } catch {}
  });
}

const btnPopupSaveBrandPatterns = document.getElementById("btnPopupSaveBrandPatterns");
const popupBrandPatternsInput = document.getElementById("popupBrandPatternsInput");
if (btnPopupSaveBrandPatterns && popupBrandPatternsInput) {
  btnPopupSaveBrandPatterns.addEventListener("click", async () => {
    const st = await browser.storage.local.get("propertiesCatalog");
    const cat = normalizePropertiesCatalog(st.propertiesCatalog);
    const patterns = parseBrandPatternsInput(popupBrandPatternsInput.value);
    await savePopupCatalog({ ...cat, brandPatterns: patterns }, `Patrones de marca actualizados (${patterns.length}).`);
  });
}


// ============================================================================
// v0.7.8 It.4: Última actualización, Botón ⏻ Dinámico (Atrae en ON / Evade en OFF),
// Escena clásica mate 11 Temporadas, Despertar Animado y 2 Minijuegos 30s + Pomodoro
// ============================================================================
function renderLastUpdatedMetaUI(metaObj) {
  const lineEl = document.getElementById("devInfoLastUpdatedLine");
  const footEl = document.getElementById("popupFooterCenter");
  let formatted = "";
  if (metaObj && metaObj.updatedAtIso) {
    const dt = new Date(metaObj.updatedAtIso);
    if (!Number.isNaN(dt.getTime())) {
      const p2 = (n) => String(n).padStart(2, "0");
      formatted = `${p2(dt.getDate())}/${p2(dt.getMonth() + 1)}/${dt.getFullYear()} · ${p2(dt.getHours())}:${p2(dt.getMinutes())}`;
    }
  }
  const text = formatted
    ? t("devLastUpdatedLabel", `Última actualización: ${formatted} (${APP_DISPLAY_VERSION})`, { date: formatted, version: APP_DISPLAY_VERSION })
    : t("devLastUpdatedUnknown", `Última actualización: sesión actual (${APP_DISPLAY_VERSION})`, { version: APP_DISPLAY_VERSION });
  if (lineEl) lineEl.textContent = text;
  if (footEl) footEl.title = text;
}

// Botón ⏻ reactivo: cuando está ON busca el cursor (atrae); cuando está OFF lo evita sutilmente (cede en hover/focus)
(function initMagneticPowerButton() {
  if (!btnToggleExtensionPower) return;
  let rafId = null;
  let lastClientX = -9999;
  let lastClientY = -9999;
  let isHoveringBtn = false;
  const RADIUS_ON = 140;  // Alcance equilibrado y accesible (WCAG 2.5.8) en ON
  const RADIUS_OFF = 120; // Alcance sutil en OFF con desplazamiento limitado a <= 2px

  function resetPowerVars() {
    btnToggleExtensionPower.style.setProperty("--pwr-prox", "0");
    btnToggleExtensionPower.style.setProperty("--pwr-mx", "0px");
    btnToggleExtensionPower.style.setProperty("--pwr-my", "0px");
    btnToggleExtensionPower.style.setProperty("--pwr-rot", "0deg");
  }

  function applyProximity() {
    rafId = null;
    const prefersReduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (document.documentElement.classList.contains("brp-no-anim") || prefersReduced) {
      resetPowerVars();
      return;
    }
    const rect = btnToggleExtensionPower.getBoundingClientRect();
    if (!rect.width) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = lastClientX - cx;
    const dy = lastClientY - cy;
    const dist = Math.hypot(dx, dy);

    if (currentExtensionEnabled) {
      // ON: atracción magnética sutil acotada (<= 3px) para mantener precisión con movilidad reducida
      const prox = Math.max(0, 1 - dist / RADIUS_ON);
      const pull = prox * prox * 3.0;
      const mx = dist > 1 ? Math.max(-3, Math.min(3, (dx / dist) * pull)).toFixed(2) : "0";
      const my = dist > 1 ? Math.max(-3, Math.min(3, (dy / dist) * pull)).toFixed(2) : "0";
      const rot = dist > 1 ? ((dx / RADIUS_ON) * prox * 8).toFixed(1) : "0";
      btnToggleExtensionPower.style.setProperty("--pwr-prox", prox.toFixed(3));
      btnToggleExtensionPower.style.setProperty("--pwr-mx", `${mx}px`);
      btnToggleExtensionPower.style.setProperty("--pwr-my", `${my}px`);
      btnToggleExtensionPower.style.setProperty("--pwr-rot", `${rot}deg`);
    } else {
      // OFF: evasión muy sutil acotada a <= 2px y cede completamente al acercarse (<= 22px) o al enfocar
      const prox = Math.max(0, 1 - dist / RADIUS_OFF);
      if (isHoveringBtn || dist <= 22 || document.activeElement === btnToggleExtensionPower) {
        btnToggleExtensionPower.style.setProperty("--pwr-prox", "0.35");
        btnToggleExtensionPower.style.setProperty("--pwr-mx", "0px");
        btnToggleExtensionPower.style.setProperty("--pwr-my", "0px");
        btnToggleExtensionPower.style.setProperty("--pwr-rot", "0deg");
      } else {
        const evade = prox * prox * 2.0;
        const mx = dist > 1 ? Math.max(-2, Math.min(2, -(dx / dist) * evade)).toFixed(2) : "0";
        const my = dist > 1 ? Math.max(-2, Math.min(2, -(dy / dist) * evade)).toFixed(2) : "0";
        const rot = dist > 1 ? (-(dx / RADIUS_OFF) * prox * 6).toFixed(1) : "0";
        btnToggleExtensionPower.style.setProperty("--pwr-prox", (prox * 0.4).toFixed(3));
        btnToggleExtensionPower.style.setProperty("--pwr-mx", `${mx}px`);
        btnToggleExtensionPower.style.setProperty("--pwr-my", `${my}px`);
        btnToggleExtensionPower.style.setProperty("--pwr-rot", `${rot}deg`);
      }
    }
  }

  btnToggleExtensionPower.addEventListener("mouseenter", () => {
    isHoveringBtn = true;
    if (!rafId) rafId = requestAnimationFrame(applyProximity);
  });
  btnToggleExtensionPower.addEventListener("mouseleave", () => {
    isHoveringBtn = false;
    if (!rafId) rafId = requestAnimationFrame(applyProximity);
  });
  document.addEventListener("mousemove", (ev) => {
    lastClientX = ev.clientX;
    lastClientY = ev.clientY;
    if (!rafId) rafId = requestAnimationFrame(applyProximity);
  }, { passive: true });
  document.addEventListener("mouseleave", () => {
    isHoveringBtn = false;
    lastClientX = -9999;
    lastClientY = -9999;
    if (!rafId) rafId = requestAnimationFrame(applyProximity);
  }, { passive: true });
})();


// P4: Autocierre exclusivo de menús ⋯ en Popup Grupos al abrir otro o pulsar fuera
document.addEventListener("click", (ev) => {
  const clickedMenu = ev.target && ev.target.closest ? ev.target.closest("details.row-more-menu") : null;
  document.querySelectorAll("details.row-more-menu[open]").forEach(m => {
    if (m !== clickedMenu) m.open = false;
  });
});

// N2: Sincroniza el color del punto de #status::before con avisos, errores o proceso activo
(function initStatusDotColorObserver() {
  if (!statusDiv || typeof MutationObserver === "undefined") return;
  const syncStatusDotClass = () => {
    const txt = String(statusDiv.textContent || "").trim();
    const isErr = txt.startsWith("❌") || /\berror\b/i.test(txt);
    const isWarn = !isErr && (txt.startsWith("⚠️") || txt.startsWith("💱") || txt.startsWith("⏹️"));
    const isDoneSuccess = /✅|igualad|unificad|despertad|refrescad|equalized|unified|woken|refreshed|completed|completad/i.test(txt);
    const isSync = !isErr && !isWarn && !isDoneSuccess && (txt.startsWith("⏳") || txt.startsWith("🔄") || txt.startsWith("⚡"));
    statusDiv.classList.toggle("is-err", isErr);
    statusDiv.classList.toggle("is-warn", isWarn);
    statusDiv.classList.toggle("is-sync", isSync);
  };
  syncStatusDotClass();
  new MutationObserver(syncStatusDotClass).observe(statusDiv, { childList: true, characterData: true, subtree: true });
})();


// F8: Pila Ctrl+Z / Ctrl+Y para el campo de reglas + Deshacer global Ctrl+Z en Popup
const btnQuickUndoRule = document.getElementById("btnQuickUndoRule");
let quickRuleUndoTimer = null;
const popupRuleUndoStack = [""];
let popupRuleUndoIdx = 0;

function pushPopupRuleInputHistory(val) {
  const s = String(val ?? "");
  if (popupRuleUndoStack[popupRuleUndoIdx] === s) return;
  popupRuleUndoStack.splice(popupRuleUndoIdx + 1);
  popupRuleUndoStack.push(s);
  if (popupRuleUndoStack.length > 35) popupRuleUndoStack.shift();
  popupRuleUndoIdx = popupRuleUndoStack.length - 1;
}

function showQuickRuleUndoButton() {
  if (!btnQuickUndoRule) return;
  if (quickRuleUndoTimer) clearTimeout(quickRuleUndoTimer);
  btnQuickUndoRule.classList.remove("hidden");
  quickRuleUndoTimer = setTimeout(() => {
    quickRuleUndoTimer = null;
    btnQuickUndoRule.classList.add("hidden");
  }, 10000);
}

async function performPopupGlobalUndo(targetIndex = 0) {
  const idx = Number.isInteger(targetIndex) ? targetIndex : 0;
  const res = await browser.runtime.sendMessage({ action: "runUndoRedoSerialized", direction: "undo", index: idx })
    .catch(() => popAndRestoreUndoAtIndex(idx));
  if (!res || !res.ok) return false;
  if (btnQuickUndoRule) btnQuickUndoRule.classList.add("hidden");
  const restoredMsg = res.stepsUndone && res.stepsUndone > 1
    ? t("undoRestoredMultiPopupMsg", `↩️ Deshechos ${res.stepsUndone} pasos hasta: ${res.restoredReason || ""}`, { steps: res.stepsUndone, reason: res.restoredReason || "" })
    : t("undoRestoredPopupMsg", `↩️ Deshecho: ${res.restoredReason || ""}`, { reason: res.restoredReason || "" });
  statusDiv.textContent = restoredMsg;
  showPopupToast(restoredMsg);
  await refreshVaultListUI(false);
  await renderPopupPropsView();
  await refreshPopupHeaderUndoUI();
  const curGid = Number(groupSelect.value);
  if (!Number.isNaN(curGid)) await syncGroupDatePreview(curGid);
  return true;
}

if (btnQuickUndoRule) {
  btnQuickUndoRule.addEventListener("click", () => { performPopupGlobalUndo(); });
}

if (popupZoneCustomMarginsInput) {
  let ruleHistDeb = null;
  popupZoneCustomMarginsInput.addEventListener("input", () => {
    if (ruleHistDeb) clearTimeout(ruleHistDeb);
    ruleHistDeb = setTimeout(() => pushPopupRuleInputHistory(popupZoneCustomMarginsInput.value), 260);
  });
  popupZoneCustomMarginsInput.addEventListener("keydown", (ev) => {
    const isMod = ev.ctrlKey || ev.metaKey;
    if (!isMod) return;
    const key = String(ev.key || "").toLowerCase();
    if (key === "z" && !ev.shiftKey) {
      if (popupRuleUndoIdx > 0) {
        ev.preventDefault();
        popupRuleUndoIdx--;
        popupZoneCustomMarginsInput.value = popupRuleUndoStack[popupRuleUndoIdx];
        updatePopupZoneRuleEditorPreview();
      }
    } else if (key === "y" || (key === "z" && ev.shiftKey)) {
      if (popupRuleUndoIdx < popupRuleUndoStack.length - 1) {
        ev.preventDefault();
        popupRuleUndoIdx++;
        popupZoneCustomMarginsInput.value = popupRuleUndoStack[popupRuleUndoIdx];
        updatePopupZoneRuleEditorPreview();
      }
    }
  });
}

async function performPopupGlobalRedo() {
  const res = await browser.runtime.sendMessage({ action: "runUndoRedoSerialized", direction: "redo" })
    .catch(() => popAndRestoreLatestRedoSnapshot());
  if (!res || !res.ok) return false;
  const msg = t("redoRestoredPopupMsg", `↪️ Rehecho: ${res.restoredReason || ""}`, { reason: res.restoredReason || "" });
  statusDiv.textContent = msg;
  showPopupToast(msg);
  await refreshVaultListUI(false);
  await renderPopupPropsView();
  await refreshPopupHeaderUndoUI();
  const curGid = Number(groupSelect.value);
  if (!Number.isNaN(curGid)) await syncGroupDatePreview(curGid);
  return true;
}

document.addEventListener("keydown", (ev) => {
  const isMod = ev.ctrlKey || ev.metaKey;
  if (!isMod) return;
  const tag = ev.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || ev.target?.isContentEditable) return;
  const key = String(ev.key || "").toLowerCase();
  if (key === "z" && !ev.shiftKey) {
    ev.preventDefault();
    performPopupGlobalUndo();
  } else if (key === "y" || (key === "z" && ev.shiftKey)) {
    ev.preventDefault();
    performPopupGlobalRedo();
  }
});


const btnToggleClipPermPopup = document.getElementById("btnToggleClipPermPopup");
const popupClipPermStatus = document.getElementById("popupClipPermStatus");
const btnToggleHostPermPopup = document.getElementById("btnToggleHostPermPopup");
const popupHostPermStatus = document.getElementById("popupHostPermStatus");
const btnToggleNotifPermPopup = document.getElementById("btnToggleNotifPermPopup");
const popupNotifPermStatus = document.getElementById("popupNotifPermStatus");

async function refreshPopupPermissionsUI() {
  if (!browser?.permissions?.contains) return;
  try {
    const [clipGranted, hostGranted, notifGranted] = await Promise.all([
      browser.permissions.contains({ permissions: ["clipboardWrite"] }).catch(() => false),
      browser.permissions.contains({ origins: ["https://www.booking.com/*"] }).catch(() => false),
      browser.permissions.contains({ permissions: ["notifications"] }).catch(() => false)
    ]);
    cachedClipPermGranted = Boolean(clipGranted);
    if (popupClipPermStatus) {
      popupClipPermStatus.textContent = clipGranted
        ? t("lblClipPermOn", "Activo · Alt+Shift+C copia incluso sin foco en Booking.com")
        : t("lblClipPermOff", "Opcional · permite copiar sin foco en Booking.com");
      popupClipPermStatus.style.color = clipGranted ? "var(--success-text)" : "var(--text-muted)";
    }
    if (btnToggleClipPermPopup) {
      btnToggleClipPermPopup.textContent = clipGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnToggleClipPermPopup.classList.toggle("primary-rest", !clipGranted);
      btnToggleClipPermPopup.dataset.granted = clipGranted ? "1" : "0";
    }

    if (popupHostPermStatus) {
      popupHostPermStatus.textContent = hostGranted
        ? t("lblHostPermOn", "Activo · lectura y resaltado en www.booking.com")
        : t("lblHostPermHint", "Necesario para leer precios y resaltar tarjetas");
      popupHostPermStatus.style.color = hostGranted ? "var(--success-text)" : "var(--warning-text)";
    }
    if (btnToggleHostPermPopup) {
      btnToggleHostPermPopup.textContent = hostGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnToggleHostPermPopup.classList.toggle("primary-rest", !hostGranted);
      btnToggleHostPermPopup.dataset.granted = hostGranted ? "1" : "0";
    }

    if (popupNotifPermStatus) {
      popupNotifPermStatus.textContent = notifGranted
        ? t("lblNotifPermOn", "Activo · avisos nativos de Firefox habilitados")
        : t("lblNotifPermOff", "Opcional · avisos del sistema al estar listos o copiados los precios");
      popupNotifPermStatus.style.color = notifGranted ? "var(--success-text)" : "var(--text-muted)";
    }
    if (btnToggleNotifPermPopup) {
      btnToggleNotifPermPopup.textContent = notifGranted
        ? t("btnRevokePerm", "🚫 Revocar")
        : t("btnGrantClipPerm", "🔓 Conceder");
      btnToggleNotifPermPopup.classList.toggle("primary-rest", !notifGranted);
      btnToggleNotifPermPopup.dataset.granted = notifGranted ? "1" : "0";
    }
    if (!notifGranted && chkPopupDesktopNotif && chkPopupDesktopNotif.checked) {
      chkPopupDesktopNotif.checked = false;
    }

    const obHostStatus = document.getElementById("obHostPermStatus");
    const obClipStatus = document.getElementById("obClipPermStatus");
    const btnObHost = document.getElementById("btnObGrantHostPerm");
    const btnObClip = document.getElementById("btnObGrantClipPerm");
    if (obHostStatus) {
      obHostStatus.textContent = hostGranted
        ? t("lblHostPermOn", "Activo · lectura y resaltado en www.booking.com")
        : t("lblHostPermHint", "Necesario para leer precios y resaltar tarjetas");
      obHostStatus.style.color = hostGranted ? "var(--success-text)" : "var(--warning-text)";
    }
    if (btnObHost) {
      btnObHost.textContent = hostGranted
        ? t("obPermGrantedBadge", "✅ Activo")
        : t("obBtnGrantHost", "✨ Conceder");
      btnObHost.disabled = Boolean(hostGranted);
      btnObHost.classList.toggle("primary-rest", !hostGranted);
    }
    if (obClipStatus) {
      obClipStatus.textContent = clipGranted
        ? t("lblClipPermOn", "Activo · Alt+Shift+C copia incluso sin foco en Booking.com")
        : t("lblClipPermOff", "Opcional · permite copiar sin foco en Booking.com");
      obClipStatus.style.color = clipGranted ? "var(--success-text)" : "var(--text-muted)";
    }
    if (btnObClip) {
      btnObClip.textContent = clipGranted
        ? t("obPermGrantedBadge", "✅ Activo")
        : t("obBtnGrantClip", "📋 Conceder");
      btnObClip.disabled = Boolean(clipGranted);
    }
  } catch {}
}

let lastPopupConfigPingMs = Date.now();
function notifyPopupConfigActivity() {
  if (!currentExtensionEnabled) return;
  if (typeof relaxGameActive !== "undefined" && relaxGameActive) return;
  const now = Date.now();
  if ((now - lastPopupConfigPingMs) < 45000) return;
  lastPopupConfigPingMs = now;
  browser.runtime.sendMessage({ action: "pingWorkActivity", category: "config" }).catch(() => {});
}
document.addEventListener("click", notifyPopupConfigActivity, { passive: true });
document.addEventListener("change", notifyPopupConfigActivity, { passive: true });

const btnObGrantHostPerm = document.getElementById("btnObGrantHostPerm");
if (btnObGrantHostPerm) {
  btnObGrantHostPerm.addEventListener("click", async () => {
    try {
      const ok = await browser.permissions.request({ origins: ["https://www.booking.com/*"] });
      if (ok) showPopupToast(t("permGrantedPopupMsg", "✅ Permiso en Booking.com concedido."));
      await refreshPopupPermissionsUI();
      await syncBookingHostPermissionBanner();
    } catch {}
  });
}

const btnObGrantClipPerm = document.getElementById("btnObGrantClipPerm");
if (btnObGrantClipPerm) {
  btnObGrantClipPerm.addEventListener("click", async () => {
    try {
      const ok = await browser.permissions.request({ permissions: ["clipboardWrite"] });
      if (ok) showPopupToast(t("msgClipPermGranted", "✅ Permiso de portapapeles concedido para Alt+Shift+C."));
      await refreshPopupPermissionsUI();
    } catch {}
  });
}

if (btnToggleClipPermPopup) {
  btnToggleClipPermPopup.addEventListener("click", async () => {
    try {
      const isGranted = btnToggleClipPermPopup.dataset.granted === "1";
      if (isGranted) {
        const removed = await browser.permissions.remove({ permissions: ["clipboardWrite"] });
        if (removed) showPopupToast(t("msgClipPermRevoked", "🔒 Permiso de portapapeles revocado."));
      } else {
        const ok = await browser.permissions.request({ permissions: ["clipboardWrite"] });
        if (ok) showPopupToast(t("msgClipPermGranted", "✅ Permiso de portapapeles concedido para Alt+Shift+C."));
      }
      await refreshPopupPermissionsUI();
    } catch {}
  });
}

if (btnToggleHostPermPopup) {
  btnToggleHostPermPopup.addEventListener("click", async () => {
    try {
      const isGranted = btnToggleHostPermPopup.dataset.granted === "1";
      if (isGranted) {
        askPopupConfirmation(
          t("confirmRevokeHostTitle", "🔒 Revocar acceso a Booking.com"),
          t("confirmRevokeHostDesc", "Si revocas el acceso a www.booking.com, el radar no podrá leer precios ni resaltar alojamientos hasta concederlo de nuevo. ¿Continuar?"),
          async () => {
            const removed = await browser.permissions.remove({ origins: ["https://www.booking.com/*"] });
            if (removed) showPopupToast(t("msgHostPermRevoked", "🔒 Permiso de www.booking.com revocado."));
            await refreshPopupPermissionsUI();
          }
        );
        return;
      } else {
        const ok = await browser.permissions.request({ origins: ["https://www.booking.com/*"] });
        if (ok) showPopupToast(t("permGrantedPopupMsg", "✅ Permiso en Booking.com concedido."));
      }
      await refreshPopupPermissionsUI();
    } catch {}
  });
}

if (btnToggleNotifPermPopup) {
  btnToggleNotifPermPopup.addEventListener("click", async () => {
    try {
      const isGranted = btnToggleNotifPermPopup.dataset.granted === "1";
      if (isGranted) {
        const removed = await browser.permissions.remove({ permissions: ["notifications"] });
        if (removed) {
          showPopupToast(t("msgNotifPermRevoked", "🔒 Permiso de notificaciones de escritorio revocado."));
          if (cachedCatalog?.desktopNotificationsEnabled) {
            await toggleCatalogFlag("desktopNotificationsEnabled", false);
          }
        }
      } else {
        const ok = await browser.permissions.request({ permissions: ["notifications"] });
        if (ok) showPopupToast(t("msgNotifPermGranted", "✅ Permiso de notificaciones de escritorio concedido."));
      }
      await refreshPopupPermissionsUI();
    } catch {}
  });
}

const btnQuickAutoCopyToggle = document.getElementById("btnQuickAutoCopyToggle");

function renderAutoCopyToggleUI(enabled) {
  cachedAutoCopyEnabled = Boolean(enabled);
  syncPopupAutoCopyNotifyMutualExclusionUI(cachedAutoCopyEnabled);
  if (!btnQuickAutoCopyToggle) return;
  const on = cachedAutoCopyEnabled;
  btnQuickAutoCopyToggle.classList.toggle("is-autocopy-on", on);
  btnQuickAutoCopyToggle.setAttribute("aria-pressed", String(on));
  btnQuickAutoCopyToggle.textContent = on
    ? t("btnAutoCopyOn", "⚡ Auto: ON")
    : t("btnAutoCopyOff", "⚡ Auto: OFF");
}

if (btnQuickAutoCopyToggle) {
  btnQuickAutoCopyToggle.addEventListener("click", async () => {
    try {
      await setPopupAutoCopyEnabled(!cachedAutoCopyEnabled);
    } catch {}
  });
}

const hdrUndoSplitWrap = document.getElementById("hdrUndoSplitWrap");
const btnHeaderQuickUndo = document.getElementById("btnHeaderQuickUndo");
const hdrUndoCountBadge = document.getElementById("hdrUndoCountBadge");
const btnHeaderUndoMenu = document.getElementById("btnHeaderUndoMenu");
const hdrUndoDropdown = document.getElementById("hdrUndoDropdown");
const hdrUndoList = document.getElementById("hdrUndoList");
const hdrUndoHoverHint = document.getElementById("hdrUndoHoverHint");
const btnHdrUndoDropRedo = document.getElementById("btnHdrUndoDropRedo");
const btnHdrUndoDropClear = document.getElementById("btnHdrUndoDropClear");
const btnHeaderQuickRedo = document.getElementById("btnHeaderQuickRedo");
const hdrRedoCountBadge = document.getElementById("hdrRedoCountBadge");

const btnHeaderNotifHistory = document.getElementById("btnHeaderNotifHistory");
const hdrNotifUnreadBadge = document.getElementById("hdrNotifUnreadBadge");
const hdrNotifDropdown = document.getElementById("hdrNotifDropdown");
const hdrNotifList = document.getElementById("hdrNotifList");
const btnHdrNotifFilterAll = document.getElementById("btnHdrNotifFilterAll");
const btnHdrNotifFilterAlerts = document.getElementById("btnHdrNotifFilterAlerts");
const btnHdrNotifClear = document.getElementById("btnHdrNotifClear");
const btnHdrNotifOpenLogs = document.getElementById("btnHdrNotifOpenLogs");
let notifHistoryFilter = "all";

function closeHeaderPopovers(restoreFocus = false) {
  const undoWasOpen = Boolean(hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden"));
  const notifWasOpen = Boolean(hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden"));
  if (hdrUndoDropdown) hdrUndoDropdown.classList.add("hidden");
  if (hdrNotifDropdown) hdrNotifDropdown.classList.add("hidden");
  if (btnHeaderUndoMenu) btnHeaderUndoMenu.setAttribute("aria-expanded", "false");
  if (btnHeaderNotifHistory) btnHeaderNotifHistory.setAttribute("aria-expanded", "false");
  if (restoreFocus) {
    if (undoWasOpen && btnHeaderUndoMenu) btnHeaderUndoMenu.focus();
    else if (notifWasOpen && btnHeaderNotifHistory) btnHeaderNotifHistory.focus();
  }
}

function formatRelativeAgeShort(tsInput) {
  const ts = typeof tsInput === "number" ? tsInput : Date.parse(String(tsInput || ""));
  if (!Number.isFinite(ts) || ts <= 0) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  const lang = getResolvedUiLang();
  if (diffSec < 60) return "<1m";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return lang === "en" ? `${mins}m ago` : `hace ${mins}m`;
  const hrs = Math.floor(mins / 60);
  return lang === "en" ? `${hrs}h ago` : `hace ${hrs}h`;
}

function resetHeaderUndoBatchHighlight() {
  if (!hdrUndoList) return;
  hdrUndoList.querySelectorAll(".hdr-undo-item.is-batch-hover").forEach(rb => rb.classList.remove("is-batch-hover"));
  if (hdrUndoHoverHint) {
    hdrUndoHoverHint.textContent = t("hdrUndoHoverHintDefault", "Clic para deshacer hasta esa acción");
  }
}

if (hdrUndoDropdown) {
  hdrUndoDropdown.addEventListener("focusout", (ev) => {
    if (!ev.relatedTarget || !hdrUndoDropdown.contains(ev.relatedTarget)) {
      resetHeaderUndoBatchHighlight();
    }
  });
}

async function renderHeaderUndoDropdown() {
  if (!hdrUndoList) return;
  try {
    const [snaps, redoSnaps] = await Promise.all([getLocalUndoSnapshots(), getLocalRedoSnapshots()]);
    hdrUndoList.replaceChildren();
    if (!snaps || snaps.length === 0) {
      const emptyDiv = document.createElement("div");
      emptyDiv.style.padding = "10px";
      emptyDiv.style.textAlign = "center";
      emptyDiv.style.fontSize = "11px";
      emptyDiv.style.color = "var(--text-muted)";
      emptyDiv.textContent = t("hdrUndoEmptyMsg", "Sin acciones recientes en las últimas 24h.");
      hdrUndoList.appendChild(emptyDiv);
    } else {
      const rowBtns = [];
      const highlightBatch = (idx) => {
        rowBtns.forEach((rb, j) => rb.classList.toggle("is-batch-hover", j <= idx));
        if (hdrUndoHoverHint) {
          hdrUndoHoverHint.textContent = t("hdrUndoHoverCount", `Deshacer ${idx + 1} acción(es)`, { count: idx + 1 });
        }
      };
      snaps.slice(0, MAX_UNDO_SNAPSHOTS).forEach((snap, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hdr-undo-item";
        btn.setAttribute("role", "menuitem");
        const reasonSpan = document.createElement("span");
        reasonSpan.className = "hdr-undo-item-reason";
        reasonSpan.textContent = `${idx + 1}. ${resolveUndoReasonText(snap) || "Snapshot"}`;
        const ageSpan = document.createElement("span");
        ageSpan.className = "hdr-undo-item-age";
        ageSpan.textContent = formatRelativeAgeShort(snap.timestamp);
        btn.append(reasonSpan, ageSpan);
        btn.addEventListener("mouseenter", () => highlightBatch(idx));
        btn.addEventListener("focus", () => highlightBatch(idx));
        btn.addEventListener("keydown", (ev) => {
          if (ev.key === "ArrowDown") {
            ev.preventDefault();
            const nextBtn = rowBtns[(idx + 1) % rowBtns.length];
            if (nextBtn) nextBtn.focus();
          } else if (ev.key === "ArrowUp") {
            ev.preventDefault();
            const prevBtn = rowBtns[(idx - 1 + rowBtns.length) % rowBtns.length];
            if (prevBtn) prevBtn.focus();
          } else if (ev.key === "Home") {
            ev.preventDefault();
            if (rowBtns[0]) rowBtns[0].focus();
          } else if (ev.key === "End") {
            ev.preventDefault();
            if (rowBtns[rowBtns.length - 1]) rowBtns[rowBtns.length - 1].focus();
          }
        });
        btn.addEventListener("click", () => {
          closeHeaderPopovers(false);
          performPopupGlobalUndo(idx);
        });
        rowBtns.push(btn);
        hdrUndoList.appendChild(btn);
      });
      hdrUndoList.onmouseleave = resetHeaderUndoBatchHighlight;
    }
    const rCount = Array.isArray(redoSnaps) ? redoSnaps.length : 0;
    if (btnHdrUndoDropRedo) {
      btnHdrUndoDropRedo.disabled = rCount === 0;
      btnHdrUndoDropRedo.textContent = t("hdrUndoMenuRedoBtn", `↪ Rehacer (${rCount})`, { count: rCount });
    }
    if (hdrUndoHoverHint) {
      hdrUndoHoverHint.textContent = t("hdrUndoHoverHintDefault", "Clic para deshacer hasta esa acción");
    }
  } catch {}
}

async function refreshPopupNotifBadge() {
  try {
    const st = await browser.storage.local.get(NOTIF_HISTORY_KEY);
    const items = pruneNotificationHistory(st[NOTIF_HISTORY_KEY]);
    const unreadCount = items.filter(it => !it.read).length;
    if (hdrNotifUnreadBadge) {
      hdrNotifUnreadBadge.classList.toggle("hidden", unreadCount <= 0);
      hdrNotifUnreadBadge.textContent = String(Math.min(99, unreadCount));
    }
  } catch {}
}

async function renderHeaderNotifDropdown(markRead = false) {
  if (!hdrNotifList) return;
  try {
    const resp = await browser.runtime.sendMessage({ action: markRead ? "markNotifHistoryRead" : "getNotifHistory" }).catch(() => null);
    let items = Array.isArray(resp?.items) ? resp.items : null;
    if (!items) {
      const st = await browser.storage.local.get(NOTIF_HISTORY_KEY);
      items = pruneNotificationHistory(st[NOTIF_HISTORY_KEY]);
    }
    const filtered = notifHistoryFilter === "alerts"
      ? items.filter(it => it.kind === "warn" || it.kind === "err")
      : items;
    if (btnHdrNotifFilterAll) btnHdrNotifFilterAll.classList.toggle("active", notifHistoryFilter === "all");
    if (btnHdrNotifFilterAlerts) btnHdrNotifFilterAlerts.classList.toggle("active", notifHistoryFilter === "alerts");

    hdrNotifList.replaceChildren();
    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.style.padding = "12px";
      empty.style.textAlign = "center";
      empty.style.fontSize = "11px";
      empty.style.color = "var(--text-muted)";
      empty.textContent = t("hdrNotifEmptyMsg", "Sin notificaciones recientes (24h).");
      hdrNotifList.appendChild(empty);
    } else {
      for (const ntf of filtered) {
        const row = document.createElement("div");
        const kindCls = ntf.kind === "warn" || ntf.kind === "err"
          ? "is-warn"
          : (ntf.kind === "holiday" ? "is-holiday" : "is-ok");
        row.className = `hdr-notif-row ${kindCls}`;
        const top = document.createElement("div");
        top.className = "hdr-notif-top";
        const ttl = document.createElement("span");
        ttl.textContent = ntf.title || "";
        const age = document.createElement("span");
        age.style.fontSize = "9px";
        age.style.fontWeight = "500";
        age.style.color = "var(--text-muted)";
        age.style.flexShrink = "0";
        age.textContent = formatRelativeAgeShort(ntf.timestamp);
        top.append(ttl, age);
        row.appendChild(top);
        const detParts = [ntf.zone ? `📍 ${ntf.zone}` : "", ntf.detail || ""].filter(Boolean);
        if (detParts.length > 0) {
          const detDiv = document.createElement("div");
          detDiv.className = "hdr-notif-det";
          detDiv.textContent = detParts.join(" · ");
          row.appendChild(detDiv);
        }
        hdrNotifList.appendChild(row);
      }
    }
    if (markRead && hdrNotifUnreadBadge) {
      hdrNotifUnreadBadge.classList.add("hidden");
      hdrNotifUnreadBadge.textContent = "0";
    }
  } catch {}
}

async function refreshPopupHeaderUndoUI() {
  try {
    const [snaps, redoSnaps] = await Promise.all([getLocalUndoSnapshots(), getLocalRedoSnapshots()]);
    const count = Array.isArray(snaps) ? snaps.length : 0;
    const rCount = Array.isArray(redoSnaps) ? redoSnaps.length : 0;
    if (hdrUndoSplitWrap) {
      hdrUndoSplitWrap.classList.toggle("hidden", count === 0);
    }
    if (btnHeaderQuickUndo) {
      btnHeaderQuickUndo.disabled = count === 0;
      if (hdrUndoCountBadge) {
        hdrUndoCountBadge.classList.toggle("hidden", count === 0);
        hdrUndoCountBadge.textContent = String(count);
      }
      if (count > 0) {
        const latest = snaps[0];
        const reason = resolveUndoReasonText(latest);
        btnHeaderQuickUndo.title = t("btnHeaderUndoTooltip", `Deshacer: ${reason} (Ctrl+Z)`, { reason });
      } else {
        btnHeaderQuickUndo.title = t("mgrBtnUndoEmptyTitle", "No hay cambios recientes para deshacer");
      }
    }
    if (btnHeaderQuickRedo) {
      btnHeaderQuickRedo.classList.toggle("hidden", rCount === 0);
      if (hdrRedoCountBadge) hdrRedoCountBadge.textContent = String(rCount);
      if (rCount > 0) {
        const latestR = redoSnaps[0];
        const rReason = resolveUndoReasonText(latestR);
        btnHeaderQuickRedo.title = t("btnHeaderRedoTooltip", `Rehacer: ${rReason} (Ctrl+Y)`, { reason: rReason });
      }
    }
    if (btnHdrUndoDropRedo) {
      btnHdrUndoDropRedo.disabled = rCount === 0;
      btnHdrUndoDropRedo.textContent = t("hdrUndoMenuRedoBtn", `↪ Rehacer (${rCount})`, { count: rCount });
    }
    if (hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden")) {
      await renderHeaderUndoDropdown();
    }
  } catch {}
}

if (btnHeaderQuickUndo) {
  btnHeaderQuickUndo.addEventListener("click", () => {
    closeHeaderPopovers();
    performPopupGlobalUndo(0);
  });
}
if (btnHeaderUndoMenu && hdrUndoDropdown) {
  btnHeaderUndoMenu.addEventListener("click", async (ev) => {
    ev.stopPropagation();
    const willOpen = hdrUndoDropdown.classList.contains("hidden");
    closeHeaderPopovers();
    if (willOpen) {
      await renderHeaderUndoDropdown();
      hdrUndoDropdown.classList.remove("hidden");
      btnHeaderUndoMenu.setAttribute("aria-expanded", "true");
      const firstUndoBtn = hdrUndoDropdown.querySelector(".hdr-undo-item") || btnHdrUndoDropRedo;
      if (firstUndoBtn) firstUndoBtn.focus();
    }
  });
}
if (btnHdrUndoDropRedo) {
  btnHdrUndoDropRedo.addEventListener("click", () => {
    closeHeaderPopovers();
    performPopupGlobalRedo();
  });
}
if (btnHdrUndoDropClear) {
  btnHdrUndoDropClear.addEventListener("click", async () => {
    await browser.runtime.sendMessage({ action: "runUndoRedoSerialized", direction: "clear" })
      .catch(() => clearLocalUndoRedoHistory());
    closeHeaderPopovers();
    await refreshPopupHeaderUndoUI();
  });
}
if (btnHeaderQuickRedo) {
  btnHeaderQuickRedo.addEventListener("click", () => {
    closeHeaderPopovers();
    performPopupGlobalRedo();
  });
}

if (btnHeaderNotifHistory && hdrNotifDropdown) {
  btnHeaderNotifHistory.addEventListener("click", async (ev) => {
    ev.stopPropagation();
    const willOpen = hdrNotifDropdown.classList.contains("hidden");
    closeHeaderPopovers();
    if (willOpen) {
      await renderHeaderNotifDropdown(true);
      hdrNotifDropdown.classList.remove("hidden");
      btnHeaderNotifHistory.setAttribute("aria-expanded", "true");
      if (btnHdrNotifFilterAll) btnHdrNotifFilterAll.focus();
    }
  });
}
if (btnHdrNotifFilterAll) {
  btnHdrNotifFilterAll.addEventListener("click", () => {
    notifHistoryFilter = "all";
    renderHeaderNotifDropdown(false);
  });
}
if (btnHdrNotifFilterAlerts) {
  btnHdrNotifFilterAlerts.addEventListener("click", () => {
    notifHistoryFilter = "alerts";
    renderHeaderNotifDropdown(false);
  });
}
if (btnHdrNotifClear) {
  btnHdrNotifClear.addEventListener("click", async () => {
    await browser.runtime.sendMessage({ action: "clearNotifHistory" }).catch(() => {});
    await renderHeaderNotifDropdown(false);
    await refreshPopupNotifBadge();
  });
}
if (btnHdrNotifOpenLogs) {
  btnHdrNotifOpenLogs.addEventListener("click", () => {
    closeHeaderPopovers();
    openOrFocusExtensionPage("manager.html", "#logs").finally(() => window.close());
  });
}

document.addEventListener("click", (ev) => {
  const tNode = ev.target;
  if (hdrUndoDropdown && !hdrUndoDropdown.classList.contains("hidden")) {
    if (!hdrUndoDropdown.contains(tNode) && !(hdrUndoSplitWrap && hdrUndoSplitWrap.contains(tNode))) {
      closeHeaderPopovers(false);
    }
  }
  if (hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden")) {
    if (!hdrNotifDropdown.contains(tNode) && !(btnHeaderNotifHistory && btnHeaderNotifHistory.contains(tNode))) {
      closeHeaderPopovers(false);
    }
  }
});

if (browser?.permissions?.onAdded) {
  browser.permissions.onAdded.addListener(() => refreshPopupPermissionsUI());
}
if (browser?.permissions?.onRemoved) {
  browser.permissions.onRemoved.addListener(() => refreshPopupPermissionsUI());
}
if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes[UNDO_HISTORY_KEY] || changes[REDO_HISTORY_KEY])) {
      refreshPopupHeaderUndoUI();
    }
    if (area === "local" && changes[NOTIF_HISTORY_KEY]) {
      refreshPopupNotifBadge();
      if (hdrNotifDropdown && !hdrNotifDropdown.classList.contains("hidden")) {
        renderHeaderNotifDropdown(false);
      }
    }
    if (area === "local" && changes[CALENDAR_SCAN_HISTORY_KEY]) {
      cachedCalendarScanHistory = pruneCalendarScanHistoryMap(changes[CALENDAR_SCAN_HISTORY_KEY].newValue);
      if (domCalendarPanel && !domCalendarPanel.classList.contains("hidden")) {
        renderDomCalendar();
      }
    }
    if (area === "local" && (changes.savedGroupsVault || changes.lastBackupExportAt || changes.backupReminderEnabled || changes.backupReminderDismissedAt)) {
      refreshPopupBackupReminder();
    }
  });
}

initPopup();
