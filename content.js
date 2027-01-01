// PriceRadar Pro / Precios Radar Pro v1.1.0 - Per-Night Margin Scaling, 1-Click Price Copy, Zone Rules Inheritance & Distinct Ignored Cards by Atato

(() => {
  "use strict";

  // Defensa en profundidad: operar únicamente en www.booking.com en rutas de búsqueda o ficha de alojamiento
  const hostLower = String(window.location.hostname || "").toLowerCase();
  const pathLower = String(window.location.pathname || "").toLowerCase();
  const isAllowedHost = hostLower === "www.booking.com";
  const isAllowedPath = pathLower.startsWith("/searchresults") || pathLower.startsWith("/hotel/");
  if (!isAllowedHost || !isAllowedPath) {
    return;
  }

  const CARD_SELECTORS = '[data-testid="property-card"], [data-testid="property-card-container"]';
  const RIBBON_ATTR = "data-brp-top-ribbon";
  const AVAIL_BANNER_ID = "brp-availability-banner";
  const KW_MARK_CLASS = "brp-kw-mark";
  const TITLE_MARK_CLASS = "brp-own-title-mark";
  const CARD_ACCENT_CLASS = "brp-own-card-accent";
  const CARD_REF_COMP_CLASS = "brp-ref-comp-card";
  const CARD_FLAT_COMP_CLASS = "brp-flat-comp-card";
  const CARD_ALT_COMP_CLASS = "brp-alt-comp-card";
  const CARD_IGN_MANUAL_CLASS = "brp-ignored-manual-card";
  const WORKING_CURSOR_CLASS = "brp-working-cursor";
  let workingCursorSafetyTimer = null;
  let isSyncCursorActive = false;
  let lastSyncCursorPayload = null;
  let contentHudTheme = { bg: "#161b22", fg: "#e6edf3", muted: "#c9d1d9", border: "#30363d", accent: "#58a6ff" };

  let contentActiveSeasonKind = "default";
  let contentCurrentHolidayInfo = null;
  let contentActiveFlatCompInfo = null;
  let dismissedHolidayBannerSig = "";
  let activeGraceCancelGroupId = null;

  function resolveLocalSeasonCursorKind(themeCfg) {
    const active = resolveActiveSeason(themeCfg);
    return (!active || active === "none") ? "default" : active;
  }

  // G4: Pure vector SVG cursor (zero <text> emoji, 100% compatible with Firefox on Windows/macOS/Linux)
  function buildThemedWorkingCursorValue(kind = "default", accentHex = "#58a6ff") {
    const prefersReduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!contentAnimationsEnabled || prefersReduced) return "progress";
    const safeKind = String(kind || "default").toLowerCase();
    const isHol = safeKind === "holiday" || safeKind === "epiphany";
    const safeAccent = isHol
      ? "#f59e0b"
      : (/^#[0-9a-f]{3,6}$/i.test(String(accentHex || ""))
          ? String(accentHex)
          : (/^#[0-9a-f]{3,6}$/i.test(String(contentHudTheme.accent || "")) ? String(contentHudTheme.accent) : "#58a6ff"));

    const iconVectors = {
      holiday: '<polygon points="22.5,16.6 24.1,20.3 28.1,20.6 25.0,23.2 26.0,27.1 22.5,25.0 19.0,27.1 20.0,23.2 16.9,20.6 20.9,20.3" fill="#facc15"/>',
      epiphany: '<path d="M17.2 25.5 L18.2 19.5 L20.8 22.2 L22.5 18.2 L24.2 22.2 L26.8 19.5 L27.8 25.5 Z" fill="#facc15"/>',
      christmas: '<polygon points="22.5,16.5 26.8,22.2 24.6,22.2 27.2,26.2 17.8,26.2 20.4,22.2 18.2,22.2" fill="#22c55e"/><rect x="21.6" y="26.2" width="1.8" height="2" fill="#b45309"/>',
      newyear: '<path d="M22.5 16.8 V28.2 M16.8 22.5 H28.2 M18.5 18.5 L26.5 26.5 M26.5 18.5 L18.5 26.5" stroke="#facc15" stroke-width="1.8" stroke-linecap="round"/>',
      valentine: '<path d="M22.5 26.8 C22.5 26.8 17.3 23.6 17.3 20.4 C17.3 18.7 18.7 17.5 20.2 17.5 C21.2 17.5 22.0 18.1 22.5 19.0 C23.0 18.1 23.8 17.5 24.8 17.5 C26.3 17.5 27.7 18.7 27.7 20.4 C27.7 23.6 22.5 26.8 22.5 26.8 Z" fill="#fb7185"/>',
      halloween: '<ellipse cx="22.5" cy="23.2" rx="5.2" ry="4.2" fill="#f97316"/><rect x="21.9" y="17.6" width="1.2" height="2" fill="#22c55e"/>',
      summer: '<circle cx="22.5" cy="22.5" r="3.1" fill="#facc15"/><path d="M22.5 17.1 V18.5 M22.5 26.5 V27.9 M17.1 22.5 H18.5 M26.5 22.5 H27.9" stroke="#facc15" stroke-width="1.6" stroke-linecap="round"/>',
      spring: '<circle cx="22.5" cy="19.3" r="2" fill="#f472b6"/><circle cx="25.5" cy="22.5" r="2" fill="#f472b6"/><circle cx="22.5" cy="25.7" r="2" fill="#f472b6"/><circle cx="19.5" cy="22.5" r="2" fill="#f472b6"/><circle cx="22.5" cy="22.5" r="1.7" fill="#facc15"/>',
      autumn: '<path d="M22.5 17.2 C25.8 19.2 26.8 23.5 22.5 27.2 C18.2 23.5 19.2 19.2 22.5 17.2 Z" fill="#f97316"/>',
      travel: '<path d="M17.5 23.2 L26.8 19.2 L23.4 27.2 L22.2 23.8 Z" fill="#38bdf8"/>',
      carnival: '<path d="M17.6 21.5 C19.5 19.2 25.5 19.2 27.4 21.5 C27.2 24.5 25.0 26.2 22.5 24.6 C20.0 26.2 17.8 24.5 17.6 21.5 Z" fill="#c084fc"/>',
      easter: '<ellipse cx="22.5" cy="22.6" rx="3.8" ry="5.0" fill="#a78bfa"/><path d="M19.0 22.5 L20.8 21.2 L22.5 22.8 L24.2 21.2 L26.0 22.5" fill="none" stroke="#fef08a" stroke-width="1.3"/>',
      default: '<polygon points="23.4,17.0 18.8,23.2 22.0,23.2 21.2,28.0 26.2,21.5 22.9,21.5" fill="#58a6ff"/>'
    };
    const glyph = Object.hasOwn(iconVectors, safeKind) ? iconVectors[safeKind] : iconVectors.default;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><path d="M2 2 L2 21 L7.2 16.2 L11 24 L13.8 22.6 L10 15 L16.8 14.8 Z" fill="#ffffff" stroke="#0d1117" stroke-width="1.6" stroke-linejoin="round"/><circle cx="22.5" cy="22.5" r="8.2" fill="#0d1117" stroke="${safeAccent}" stroke-width="1.8"/>${glyph}</svg>`;
    return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}") 2 2, progress`;
  }

  function shouldSyncStateApplyToThisTab(syncObj) {
    if (!syncObj || !syncObj.active) return false;
    if (syncObj.groupId === undefined || syncObj.groupId === null) return true;
    if (!tabGroupContext.loaded) return false;
    return Number.isInteger(tabGroupContext.groupId) && tabGroupContext.groupId >= 0 && syncObj.groupId === tabGroupContext.groupId;
  }

  function applySyncCursorFromState(syncObj) {
    lastSyncCursorPayload = syncObj || null;
    if (shouldSyncStateApplyToThisTab(syncObj)) {
      isSyncCursorActive = true;
      setWorkingCursorState(true, syncObj.cursorKind || contentActiveSeasonKind, contentHudTheme.accent);
    } else {
      isSyncCursorActive = false;
      setWorkingCursorState(false);
    }
  }

  function setWorkingCursorState(active, cursorKind = "", accentColor = "") {
    const root = document.documentElement;
    if (!root) return;
    if (workingCursorSafetyTimer) {
      clearTimeout(workingCursorSafetyTimer);
      workingCursorSafetyTimer = null;
    }
    if (active && extensionEnabled) {
      const effectiveKind = cursorKind || (contentCurrentHolidayInfo ? "holiday" : contentActiveSeasonKind);
      const curVal = buildThemedWorkingCursorValue(effectiveKind, accentColor || contentHudTheme.accent);
      root.style.setProperty("--brp-work-cursor", curVal);
      root.classList.add(WORKING_CURSOR_CLASS);
      workingCursorSafetyTimer = setTimeout(() => {
        workingCursorSafetyTimer = null;
        root.classList.remove(WORKING_CURSOR_CLASS);
        root.style.removeProperty("--brp-work-cursor");
      }, 50000);
    } else {
      root.classList.remove(WORKING_CURSOR_CLASS);
      root.style.removeProperty("--brp-work-cursor");
    }
  }

  function createEmptyHolidayMarketInsight() {
    return {
      summaryText: "",
      gapAdviceText: "",
      card2ReasonText: "",
      fullText: "",
      gapPct: 0,
      c1: null,
      c2: null,
      c3: null,
      hasC3Confirmed: false,
      isSignificantGap: false
    };
  }

  let latestHolidayMarketInsight = createEmptyHolidayMarketInsight();

  function computeDynamicHolidayMarketInsight(pageSuggestedPrices, pageFallbackSuggested, validCompetitors, nights, cfgCurr, minFloorTotal = 0) {
    const nStay = Math.max(1, Number(nights) || 1);
    const floorMin = Number.isFinite(Number(minFloorTotal)) && Number(minFloorTotal) > 0 ? Number(minFloorTotal) : 0;
    const sortedComps = Array.isArray(validCompetitors)
      ? [...validCompetitors].filter(c => c && Number.isFinite(c.priceVal) && c.priceVal > 0 && c.priceVal >= floorMin).sort((a, b) => a.priceVal - b.priceVal)
      : [];
    const c1 = sortedComps[0] ? Math.round(sortedComps[0].priceVal / nStay) : null;
    const c2 = sortedComps[1] ? Math.round(sortedComps[1].priceVal / nStay) : null;
    const c3 = sortedComps[2] ? Math.round(sortedComps[2].priceVal / nStay) : null;
    const firstOwn = Array.isArray(pageSuggestedPrices) && pageSuggestedPrices.length > 0 ? pageSuggestedPrices[0] : null;
    const activeTargetRank = Number.isInteger(Number(firstOwn?.targetRank))
      ? Number(firstOwn.targetRank)
      : (Number.isInteger(Number(pageFallbackSuggested?.targetRank)) ? Number(pageFallbackSuggested.targetRank) : 1);
    const ownN = firstOwn && Number.isFinite(firstOwn.ownPricePerNight) ? Math.round(firstOwn.ownPricePerNight) : null;
    const sugN = firstOwn && Number.isFinite(firstOwn.targetPerNight)
      ? Math.round(firstOwn.targetPerNight)
      : (pageFallbackSuggested && Number.isFinite(pageFallbackSuggested.targetPerNight) ? Math.round(pageFallbackSuggested.targetPerNight) : null);

    const summaryParts = [];
    if (ownN !== null && sugN !== null) {
      const diff = sugN - ownN;
      const pct = ownN > 0 ? Math.round((diff / ownN) * 100) : 0;
      if (diff > 0) {
        summaryParts.push(contentUiLang === "en"
          ? `📈 +${formatMoney(diff, cfgCurr)} (+${pct}%) vs current (${formatMoney(ownN, cfgCurr)} → ${formatMoney(sugN, cfgCurr)})`
          : `📈 +${formatMoney(diff, cfgCurr)} (+${pct}%) vs actual (${formatMoney(ownN, cfgCurr)} → ${formatMoney(sugN, cfgCurr)})`);
      } else if (diff < 0) {
        summaryParts.push(contentUiLang === "en"
          ? `⚠️ Suggests ${formatMoney(diff, cfgCurr)} (${pct}%) on holiday (${formatMoney(ownN, cfgCurr)} → ${formatMoney(sugN, cfgCurr)})`
          : `⚠️ Sugiere ${formatMoney(diff, cfgCurr)} (${pct}%) en festivo (${formatMoney(ownN, cfgCurr)} → ${formatMoney(sugN, cfgCurr)})`);
      } else {
        summaryParts.push(contentUiLang === "en"
          ? `✅ Optimal at ${formatMoney(ownN, cfgCurr)}/n`
          : `✅ En tarifa óptima (${formatMoney(ownN, cfgCurr)}/n)`);
      }
    } else if (sugN !== null) {
      summaryParts.push(contentUiLang === "en"
        ? `Target ${formatMoney(sugN, cfgCurr)}/n`
        : `Sugerido ${formatMoney(sugN, cfgCurr)}/n`);
    }

    let gapPct = 0;
    let isSignificantGap = false;
    let hasC3Confirmed = false;
    let gapAdviceText = "";
    let card2ReasonText = "";

    if (c1 !== null && c2 !== null) {
      const compRange = c3 !== null
        ? `#1: ${formatMoney(c1, cfgCurr)} | #2: ${formatMoney(c2, cfgCurr)} | #3: ${formatMoney(c3, cfgCurr)}`
        : `#1: ${formatMoney(c1, cfgCurr)} | #2: ${formatMoney(c2, cfgCurr)}`;
      summaryParts.push(compRange);
      if (activeTargetRank < 2 && c1 > 0 && c2 > c1) {
        gapPct = Math.round(((c2 - c1) / c2) * 100);
        if (gapPct >= 18) {
          isSignificantGap = true;
          hasC3Confirmed = Boolean(c3 !== null && c3 >= c2);
          gapAdviceText = contentUiLang === "en"
            ? `💡 #1 is ${gapPct}% below #2 on holiday — consider «Use #2»`
            : `💡 #1 está ${gapPct}% bajo #2 en festivo — valora «Usar #2»`;
          card2ReasonText = hasC3Confirmed
            ? (contentUiLang === "en"
                ? `💡 #1 is ${gapPct}% below #2 & #3 on holiday — consider «Use #2»`
                : `💡 #1 está ${gapPct}% bajo #2 y #3 en festivo — valora «Usar #2»`)
            : gapAdviceText;
        }
      }
    } else if (c1 !== null) {
      summaryParts.push(`Comp. #1: ${formatMoney(c1, cfgCurr)}`);
    }

    const summaryText = summaryParts.join(" · ");
    const fullText = [summaryText, gapAdviceText].filter(Boolean).join(" · ");
    return {
      summaryText,
      gapAdviceText,
      card2ReasonText,
      fullText,
      gapPct,
      c1,
      c2,
      c3,
      hasC3Confirmed,
      isSignificantGap
    };
  }

  function renderPersistentHolidayBanner(holInfo, forceKeepCurrent = false) {
    const prevHolKey = contentCurrentHolidayInfo
      ? `${contentCurrentHolidayInfo.checkin || ""}|${contentCurrentHolidayInfo.label}|${contentCurrentHolidayInfo.countryCode || ""}`
      : "";
    if (!forceKeepCurrent) {
      contentCurrentHolidayInfo = (holInfo && holInfo.label) ? holInfo : null;
    }
    const info = contentCurrentHolidayInfo;
    const nextHolKey = info
      ? `${info.checkin || ""}|${info.label}|${info.countryCode || ""}`
      : "";
    const existing = document.getElementById("brp-holiday-banner");
    if (!extensionEnabled || !info) {
      if (existing) existing.remove();
      if (!forceKeepCurrent && prevHolKey !== nextHolKey) {
        scheduleScan(60);
      }
      return;
    }
    const sig = nextHolKey;
    if (dismissedHolidayBannerSig === sig) return;

    const insightObj = (latestHolidayMarketInsight && typeof latestHolidayMarketInsight === "object")
      ? latestHolidayMarketInsight
      : createEmptyHolidayMarketInsight();
    const summaryText = insightObj.summaryText || (contentUiLang === "en"
      ? "Higher demand expected — verify before lowering prices."
      : "Tarifa superior esperada — revisa antes de bajar precios.");
    const adviceText = insightObj.gapAdviceText || "";
    const insightSig = `${summaryText}|${adviceText}|${contentUiLang}`;

    if (existing && existing.dataset.sig === sig && existing.dataset.insightSig === insightSig && document.body.contains(existing)) {
      if (!forceKeepCurrent && prevHolKey !== nextHolKey) {
        scheduleScan(60);
      }
      return;
    }
    if (existing) existing.remove();

    const themeKey = String(info.themeKey || "default");
    const banner = document.createElement("div");
    banner.id = "brp-holiday-banner";
    banner.dataset.sig = sig;
    banner.dataset.insightSig = insightSig;
    if (themeKey !== "default") banner.classList.add(`brp-hol-${themeKey}`);
    if (contentHudTheme.isLight || isLightColor(contentHudTheme.bg)) banner.classList.add("is-light");
    if (!contentAnimationsEnabled) banner.classList.add("brp-no-anim");
    banner.setAttribute("role", "status");

    const leftBox = document.createElement("div");
    leftBox.className = "brp-hol-banner-left";

    const tag = document.createElement("span");
    tag.className = "brp-hol-banner-tag";
    const ccClean = (info.countryCode && String(info.countryCode).toUpperCase() !== "AUTO") ? ` (${String(info.countryCode).toUpperCase()})` : "";
    tag.textContent = contentUiLang === "en" ? `HOLIDAY${ccClean}` : `FESTIVO${ccClean}`;

    const emoSpan = document.createElement("span");
    emoSpan.className = "brp-hol-emoji";
    emoSpan.textContent = info.emoji || "🎉";

    const nameStrong = document.createElement("strong");
    const datePart = info.writtenDate ? ` · ${info.writtenDate}` : "";
    nameStrong.textContent = `${info.label}${datePart}`;

    const summarySpan = document.createElement("span");
    summarySpan.className = "brp-hol-summary-note";
    summarySpan.textContent = `— ${summaryText}`;

    leftBox.append(tag, emoSpan, nameStrong, summarySpan);

    const rightBox = document.createElement("div");
    rightBox.className = "brp-hol-banner-right";

    if (adviceText) {
      const advicePill = document.createElement("span");
      advicePill.className = "brp-hol-advice-pill";
      advicePill.textContent = adviceText;
      rightBox.appendChild(advicePill);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "brp-hol-banner-close";
    closeBtn.setAttribute("aria-label", contentUiLang === "en" ? "Close" : "Cerrar");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      dismissedHolidayBannerSig = sig;
      banner.remove();
    });
    rightBox.appendChild(closeBtn);

    banner.append(leftBox, rightBox);
    const resultsHost = document.querySelector('#search_results_table, [data-testid="property-card"]')?.parentElement;
    if (resultsHost) {
      resultsHost.prepend(banner);
    } else if (document.body) {
      document.body.prepend(banner);
    }

    if (!forceKeepCurrent && prevHolKey !== nextHolKey) {
      scheduleScan(60);
    }
  }

  function applyContentHudThemeConfig(themeCfg) {
    const cfg = themeCfg && typeof themeCfg === "object" ? themeCfg : { mode: "dark" };
    const mode = String(cfg.mode || "dark");
    const sysLight = Boolean(window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches);
    const useLight = mode === "light" || (mode === "auto" && sysLight);
    if (mode === "custom" && cfg.custom) {
      const palette = resolveThemePalette(cfg);
      const isHexLight = palette.scheme === "light";
      contentHudTheme = {
        bg: palette.bgPanel,
        fg: palette.textMain,
        muted: palette.textMuted,
        border: palette.border,
        accent: palette.accent,
        accentFg: getContrastTextHex(palette.accent),
        isLight: isHexLight
      };
    } else if (useLight) {
      contentHudTheme = { bg: "#ffffff", fg: "#1f2328", muted: "#4b5563", border: "#d0d7de", accent: "#0550ae", accentFg: "#ffffff", isLight: true };
    } else {
      contentHudTheme = { bg: "#161b22", fg: "#e6edf3", muted: "#c9d1d9", border: "#30363d", accent: "#58a6ff", accentFg: "#0f172a", isLight: false };
    }
  }
  const CARD_IGN_QUALITY_CLASS = "brp-ignored-card-quality";
  const CARD_IGN_LOSS_CLASS = "brp-ignored-card-loss";
  const DEFAULT_HL_COLOR = "#00d4ff";
  const DEFAULT_REF_COLOR = "#f97316";
  const DEFAULT_PATTERN_COLOR = "#facc15";
  const DEFAULT_CURRENCY = "EUR";

  const CURRENCY_META = SUPPORTED_CURRENCIES;
  const PALETTE = HIGHLIGHT_COLOR_PALETTE.map(p => p.hex);

  let catalogState = {
    highlightEnabled: true,
    crossZoneHighlightEnabled: true,
    compareFloorRateEnabled: true,
    rankingEnabled: true,
    ignoreLowReviewCompetitors: true,
    availabilityAlertsEnabled: true,
    copyHighlightUnchangedEnabled: true,
    keywordsHighlightEnabled: true,
    taggingModeEnabled: false,
    keywordPickerModeEnabled: false,
    notifySoundEnabled: false,
    suggestedOwnAlertsEnabled: true,
    filterParityAlertsEnabled: true,
    currency: DEFAULT_CURRENCY,
    decimalSeparator: "auto",
    defaultColor: DEFAULT_HL_COLOR,
    refCompetitorColor: DEFAULT_REF_COLOR,
    patternSuggestionColor: DEFAULT_PATTERN_COLOR,
    zoneRules: Object.create(null),
    brandPatterns: [],
    items: [],
    ignoredCompetitors: [],
    keywords: []
  };
  let contentUiLang = "es";
  let extensionEnabled = true;
  let contentAnimationsEnabled = true;

  const CONTENT_I18N = {
    es: {
      appName: "Precios Radar Pro",
      badgeOwnProperty: "PROPIO",
      badgeMinLabel: "Mín",
      badgeBelowMin: "Bajo mín.",
      badgeOnMin: "En mín.",
      badgePlusTax: "+imp.",
      badgeRefPrice: "REF. PRECIO",
      badgeTaxesShort: "imp.",
      badgePerNightUnit: "/n",
      badgeTotalStay2N: "total {nights}N",
      refSuggestedLabel: "Ref. sugerida:",
      sugJumpRefTitle: "Clic para ir al alojamiento competidor usado como referencia",
      sugCopyPriceTitle: "Clic para copiar el precio recomendado ({val}{unit})",
      sugCopiedFeedback: "📋 {val}{unit} copiado",
      sugCopiedGreenFeedback: "🟢 {val}{unit} copiado",
      maxPaxUpgradePill: "⬆️ Máx {cfg}p → {obs}p",
      maxPaxUpgradeTitle: "Este alojamiento está configurado en {cfg}p pero aparece visible en {obs}p. Clic para actualizar su capacidad máxima a {obs}p.",
      badgeLeader: "LÍDER",
      badgeOptimal: "ÓPTIMO",
      badgeProfitableLeader: "#1 RENTABLE",
      sugRecoverMin: "recuperar mín.",
      sugKeepMin: "Mantener ≥",
      sugMarketBelowMin: "mercado < mín.",
      sugFloorCap: "Tope mín.:",
      sugMatchesRank: "iguala #{refPos}",
      sugOptimalLabel: "Óptimo",
      sugIgnoredBelow: "{count} <{min} ign.",
      ignLossMin: "🛡️ Ignorado · Pérdida (< Mín. {min})",
      ignNewBooking: "🛡️ Ignorado · Nuevo en Booking.com",
      ignNoRating: "🛡️ Ignorado · Sin valoración",
      ignLowReviewsCount: "🛡️ Ignorado · {count} com. (<10)",
      ignLowReviewsGeneric: "🛡️ Ignorado · <10 com.",
      refJumpOwnSingle: "⭐ Ir a propio (#{pos})",
      refJumpOwnMulti: "⭐ Ir a propios (#{pos})",
      refJumpOwnTitle: "Clic para ir a tu alojamiento propio (si hay varios, alterna entre ellos)",
      currMismatchPill: "⚠️ Divisa {page} ≠ {cfg} (en pausa)",
      currMismatchBannerBadge: "⚠️ Divisa Booking ({page}) ≠ Configurada ({cfg})",
      currMismatchBannerDesc: "Pausamos las sugerencias y el cálculo del precio mínimo hasta que ambas monedas coincidan.",
      availMinLosBadge: "🔒 Estancia mínima de 2 noches: no aparece para 1 noche, pero sí para 2 noches",
      availAbsent1NBadge: "🚫 No visible en 1 noche (puede estar reservado o pedir mínimo 2 noches)",
      availSoldOutBadge: "🚫 Sin disponibilidad",
      availNotInTopBadge: "⚠️ No aparece entre los primeros {count}",
      availJumpRefBtn: "🎯 Ver ref. (#{pos})",
      availJumpNearbyRefBtn: "📍 Ver ref. cercana ({km} km)",
      hudHotelVerifyTitle: "🔎 Ficha verificada",
      hudHotelVerifyAvail: "🟢 Disponible para {dates} (confirmado)",
      hudHotelVerifyMinLos: "🟡 Estancia mínima de {nights} noches para {dates} (confirmado)",
      hudHotelVerifyUnavail: "🔴 No disponible para {dates} (confirmado)",
      availCloseTitle: "Ocultar aviso en esta vista",
      btnMarkOwnCard: "☆ Marcar Propio",
      btnUnmarkOwnCard: "✕ Quitar",
      flatCompPillText: "🛡️ Tarifa plana ({range} · -1{rate})",
      flatCompPillTitle: "Este competidor mantiene el mismo precio en varias capacidades. Aplicamos un pequeño ajuste (-1) para evitar una bajada excesiva.",
      ribbonNoDiscountTag: "sin dto.",
      ribbonNearbyRefLabel: "REF. CERCANA ({km} km)",
      ribbonNearbyAtypicalTitle: "Pocas opciones cercanas; precio sensiblemente superior a la referencia reciente.",
      ribbonBtnUseDiscounted: "Usar con dto. ({price})",
      ribbonBtnUseNoDiscount: "Usar sin dto. ({price})",
      ribbonBtnOrigPriceTitle: "Alterna en toda esta zona si se usa el precio original tachado o el precio con descuento de Booking.com",
      sugRankGuardSuffix: "🔒 #{rank} > #{prevRank}: {prevPrice}",
      csDomBreakageWarnTitle: "⚠️ No pudimos leer los precios en esta página",
      csDomBreakageWarnDesc: "Vemos {cards} alojamientos pero no aparecen tarifas legibles. Recarga la pestaña o revisa el estado en 🔧 Dev & Info.",
      csDomBreakageReloadBtn: "🔄 Recargar pestaña",
      hudBtnCopyNow: "📋 Copiar ahora",
      hudBtnGrantClipPerm: "🔓 Conceder permiso",
      hudCopyFailNoFocusTitle: "📋 Sin foco en Booking.com para copiar",
      hudCopyFailNoFocusDetail: "Pulsa «Copiar ahora» o permite el acceso al portapapeles para copiar automáticamente.",
      noDatesSelectedBadge: "ℹ️ Sin fechas seleccionadas",
      noDatesSelectedDesc: "Elige fecha de entrada y salida para ver precios y sugerencias.",
      sugOwnBannerBadge: "💡 Posible propio detectado ({pattern}):",
      sugOwnBannerMarkBtn: "✅ Marcar propio",
      sugOwnBannerIgnoreBtn: "✖ Ignorar",
      cap1NNotePrefix: "≤1N",
      hudRestBtnPlay: "🎮 Jugar 30s",
      hudRestBtnSnooze: "⏸️ +15 min",
      hudRestBtnDismiss: "✅ Ya descansé",
      hudRestBtnBreak15: "☕ Descanso 15 min",
      hudRestBtnContinue: "✅ Seguir",
      hudRestPlayReadyMsg: "🎮 Modo descanso activo. Abre el ícono de la extensión para jugar 30s y luego descansar 15 min."
    },
    en: {
      appName: "PriceRadar Pro",
      badgeOwnProperty: "OWN",
      badgeMinLabel: "Min",
      badgeBelowMin: "Below min",
      badgeOnMin: "At min",
      badgePlusTax: "+tax",
      badgeRefPrice: "PRICE REF.",
      badgeTaxesShort: "tax",
      badgePerNightUnit: "/n",
      badgeTotalStay2N: "total {nights}N",
      refSuggestedLabel: "Suggested ref.:",
      sugJumpRefTitle: "Click to scroll to the benchmark competitor card",
      sugCopyPriceTitle: "Click to copy recommended price ({val}{unit})",
      sugCopiedFeedback: "📋 {val}{unit} copied",
      sugCopiedGreenFeedback: "🟢 {val}{unit} copied",
      maxPaxUpgradePill: "⬆️ Max {cfg}p → {obs}p",
      maxPaxUpgradeTitle: "This property is set to {cfg}p max but appeared visible at {obs}p. Click to update its max capacity to {obs}p.",
      badgeLeader: "LEADER",
      badgeOptimal: "OPTIMAL",
      badgeProfitableLeader: "#1 PROFITABLE",
      sugRecoverMin: "recover min",
      sugKeepMin: "Keep ≥",
      sugMarketBelowMin: "market < min",
      sugFloorCap: "Min cap:",
      sugMatchesRank: "matches #{refPos}",
      sugOptimalLabel: "Optimal",
      sugIgnoredBelow: "{count} <{min} ign.",
      ignLossMin: "🛡️ Ignored · Loss (< Min {min})",
      ignNewBooking: "🛡️ Ignored · New to Booking.com",
      ignNoRating: "🛡️ Ignored · No rating",
      ignLowReviewsCount: "🛡️ Ignored · {count} rev. (<10)",
      ignLowReviewsGeneric: "🛡️ Ignored · <10 rev.",
      refJumpOwnSingle: "⭐ Go to own (#{pos})",
      refJumpOwnMulti: "⭐ Go to own (#{pos})",
      refJumpOwnTitle: "Click to scroll to your own property (cycles if multiple)",
      currMismatchPill: "⚠️ Currency {page} ≠ {cfg} (paused)",
      currMismatchBannerBadge: "⚠️ Booking currency ({page}) ≠ Configured ({cfg})",
      currMismatchBannerDesc: "Price suggestions and minimum-price checks are paused until both currencies match.",
      availMinLosBadge: "🔒 2-night minimum stay: hidden on 1 night, available on 2 nights",
      availAbsent1NBadge: "🚫 Not shown for 1 night (possibly booked or requires a 2-night minimum stay)",
      availSoldOutBadge: "🚫 Unavailable",
      availNotInTopBadge: "⚠️ Not visible in first {count}",
      availJumpRefBtn: "🎯 View ref. (#{pos})",
      availJumpNearbyRefBtn: "📍 View nearby ref. ({km} km)",
      hudHotelVerifyTitle: "🔎 Listing verified",
      hudHotelVerifyAvail: "🟢 Available for {dates} (confirmed)",
      hudHotelVerifyMinLos: "🟡 Minimum stay of {nights} nights for {dates} (confirmed)",
      hudHotelVerifyUnavail: "🔴 Unavailable for {dates} (confirmed)",
      availCloseTitle: "Dismiss banner for this view",
      btnMarkOwnCard: "☆ Mark Own",
      btnUnmarkOwnCard: "✕ Remove",
      flatCompPillText: "🛡️ Flat rate ({range} · -1{rate})",
      flatCompPillTitle: "This competitor keeps the same price across multiple guest counts. We applied a small adjustment (-1) to prevent a sharp drop.",
      ribbonNoDiscountTag: "no disc.",
      ribbonNearbyRefLabel: "NEARBY REF. ({km} km)",
      ribbonNearbyAtypicalTitle: "Few nearby options; price is noticeably above recent zone baseline.",
      ribbonBtnUseDiscounted: "Use w/ disc. ({price})",
      ribbonBtnUseNoDiscount: "Use w/o disc. ({price})",
      ribbonBtnOrigPriceTitle: "Toggle across this zone between strikethrough original price and discounted Booking.com price",
      sugRankGuardSuffix: "🔒 #{rank} > #{prevRank}: {prevPrice}",
      csDomBreakageWarnTitle: "⚠️ Couldn't read prices on this page",
      csDomBreakageWarnDesc: "We see {cards} listings but no readable prices. Reload the tab or run the health check in 🔧 Dev & Info.",
      csDomBreakageReloadBtn: "🔄 Reload tab",
      hudBtnCopyNow: "📋 Copy now",
      hudBtnGrantClipPerm: "🔓 Grant permission",
      hudCopyFailNoFocusTitle: "📋 Booking.com focus needed to copy",
      hudCopyFailNoFocusDetail: "Click «Copy now» or allow clipboard access to copy automatically.",
      noDatesSelectedBadge: "ℹ️ No dates selected",
      noDatesSelectedDesc: "Select check-in and check-out dates to analyze rates and suggestions.",
      sugOwnBannerBadge: "💡 Possible own property ({pattern}):",
      sugOwnBannerMarkBtn: "✅ Mark own",
      sugOwnBannerIgnoreBtn: "✖ Ignore",
      cap1NNotePrefix: "≤1N",
      hudRestBtnPlay: "🎮 Play 30s",
      hudRestBtnSnooze: "⏸️ +15 min",
      hudRestBtnDismiss: "✅ Already rested",
      hudRestBtnBreak15: "☕ 15 min break",
      hudRestBtnContinue: "✅ Continue",
      hudRestPlayReadyMsg: "🎮 Sleep mode active. Click the extension icon to play 30s, then take a 15-minute break."
    }
  };

  let cachedRef1nCapsForPage = null;
  let pendingHiddenHudToast = null;

  let tabGroupContext = { groupId: -1, groupTitle: "", searchDestination: "", loaded: false };
  let observer = null;
  let scanTimer = null;
  let hydrationTimers = [];
  let isMutatingDom = false;
  let brpBaseDocTitle = "";
  let brpActiveTabSignal = { flatComp: false, anomaly: false };
  let brpTitleSearchSig = "";
  let brpTitleObserver = null;
  let isMutatingTitle = false;

  function stripBrpTitleSignalPrefix(rawTitle) {
    return String(rawTitle || "").replace(/^(?:🚩🛡️|🚩|🛡️)\s+/u, "");
  }

  function buildTabSignalPrefix(sig) {
    if (!sig || !extensionEnabled) return "";
    if (sig.anomaly && sig.flatComp) return "🚩🛡️ ";
    if (sig.anomaly) return "🚩 ";
    if (sig.flatComp) return "🛡️ ";
    return "";
  }

  function syncTitleObserver() {
    const titleEl = document.querySelector("title");
    const wantSignal = Boolean(extensionEnabled && (brpActiveTabSignal.flatComp || brpActiveTabSignal.anomaly));
    if (wantSignal && titleEl && !brpTitleObserver) {
      brpTitleObserver = new MutationObserver(() => {
        if (isMutatingTitle) return;
        applyTabSignalTitlePrefix(brpActiveTabSignal, true);
      });
      brpTitleObserver.observe(titleEl, { childList: true, characterData: true, subtree: true });
    } else if (!wantSignal && brpTitleObserver) {
      brpTitleObserver.disconnect();
      brpTitleObserver = null;
    }
  }

  function applyTabSignalTitlePrefix(signal = null, fromObserver = false) {
    const curClean = stripBrpTitleSignalPrefix(document.title);
    if (!brpBaseDocTitle || (!fromObserver && curClean && curClean !== brpBaseDocTitle)) {
      brpBaseDocTitle = curClean;
    }
    if (!fromObserver) {
      brpActiveTabSignal = {
        flatComp: Boolean(signal && signal.flatComp),
        anomaly: Boolean(signal && signal.anomaly)
      };
    }
    const prefix = buildTabSignalPrefix(brpActiveTabSignal);
    const targetTitle = prefix ? `${prefix}${brpBaseDocTitle || curClean}` : (brpBaseDocTitle || curClean);
    if (targetTitle && document.title !== targetTitle) {
      isMutatingTitle = true;
      try {
        document.title = targetTitle;
      } finally {
        isMutatingTitle = false;
      }
    }
    syncTitleObserver();
  }

  function resetTabSignalTitle() {
    brpActiveTabSignal = { flatComp: false, anomaly: false };
    const curClean = stripBrpTitleSignalPrefix(document.title);
    if (curClean && document.title !== curClean) {
      isMutatingTitle = true;
      try {
        document.title = curClean;
      } finally {
        isMutatingTitle = false;
      }
    }
    syncTitleObserver();
  }
  let lastAppliedKeywordsSig = "";
  let cachedMinLosIds = [];
  let lastAvailSyncSig = "";
  let isSyncingAvail = false;
  let pendingAvailResync = false;
  let dismissedBannerSig = "";
  let contentBootTimeMs = Date.now();
  const BLANK_HYDRATION_GRACE_MS = 3000;

  function resolveContentLang(pref) {
    if (pref === "es" || pref === "en") return pref;
    try {
      const browserLang = browser?.i18n?.getUILanguage?.() || navigator.language || "es";
      return String(browserLang).toLowerCase().startsWith("en") ? "en" : "es";
    } catch {
      return "es";
    }
  }

  function getMsg(key, fallback, vars = null) {
    const dict = CONTENT_I18N[contentUiLang] || CONTENT_I18N.es;
    let out = (dict && Object.hasOwn(dict, key)) ? dict[key] : (fallback || key);
    if (vars && typeof vars === "object") {
      for (const [k, v] of Object.entries(vars)) {
        out = out.split(`{${k}}`).join(String(v ?? ""));
      }
    }
    return out;
  }

  function normalizeCurrency(code, fallback = DEFAULT_CURRENCY) {
    return normalizeCurrencyCode(code, fallback);
  }

  function roundMoney(n) {
    return Math.round(n * 100) / 100;
  }

  function roundCopyInt(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return null;
    return Math.round(num);
  }

  function formatCopyNumber(n) {
    const num = roundCopyInt(n);
    if (num === null) return "";
    return formatDecimalNumberString(num, catalogState.decimalSeparator, contentUiLang);
  }

  function formatMoney(amount, currencyCode = catalogState.currency, showSign = false) {
    setActiveDecimalSeparator(catalogState.decimalSeparator);
    return formatMoneyAmount(amount, currencyCode, showSign, contentUiLang);
  }

  function formatPerNightNote(totalAmount, nights, currencyCode) {
    if (!Number.isInteger(nights) || nights <= 1) return "";
    const perNight = roundMoney(totalAmount / nights);
    const pnUnit = getMsg("badgePerNightUnit", "/n");
    return `(${formatMoney(perNight, currencyCode)}${pnUnit} × ${nights})`;
  }

  function jumpToReferenceCard(cardEl) {
    if (!cardEl || !document.contains(cardEl)) return;
    cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
    cardEl.classList.remove("brp-ref-flash");
    void cardEl.offsetWidth;
    cardEl.classList.add("brp-ref-flash");
    setTimeout(() => {
      if (cardEl) cardEl.classList.remove("brp-ref-flash");
    }, 2000);
  }

  function jumpToOwnCard(cardEl) {
    if (!cardEl || !document.contains(cardEl)) return;
    cardEl.scrollIntoView({ behavior: "smooth", block: "center" });
    cardEl.classList.remove("brp-own-flash");
    void cardEl.offsetWidth;
    cardEl.classList.add("brp-own-flash");
    setTimeout(() => {
      if (cardEl) cardEl.classList.remove("brp-own-flash");
    }, 2000);
  }

  async function copyNumericTextToClipboard(valText, isUnchanged = false, useColorHtml = false) {
    const str = String(valText ?? "").trim();
    if (!str) return false;
    let html = "";
    if (useColorHtml) {
      const safeStr = str.replace(/[<>&"]/g, "");
      const tdStyle = isUnchanged ? "color:#008000;font-weight:700;" : "color:#000000;";
      html = `<!DOCTYPE html><html><head><meta charset="utf-8"></head><body><table><tbody><tr><td style="${tdStyle}">${safeStr}</td></tr></tbody></table></body></html>`;
    }
    return copyRichOrPlainToClipboard(str, html);
  }

  function sanitizePropertyTitle(raw) {
    return sanitizeBookingPropertyName(raw);
  }

  function normalizeFold(str) {
    return sanitizePropertyTitle(str)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  }

  function escapeRegex(str) {
    return String(str || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function sanitizeHex(hex, fallback = DEFAULT_HL_COLOR) {
    return sanitizeHighlightHex(hex, fallback);
  }

  function getContrastText(hexColor) {
    return getContrastTextHex(hexColor);
  }

  function extractSlugFromHref(href) {
    try {
      const u = new URL(href, window.location.origin);
      const m = u.pathname.match(/\/hotel\/[a-z]{2}\/([^/.]+)/i);
      return m ? normalizeFold(m[1]) : "";
    } catch {
      return "";
    }
  }

  function extractCountryCodeFromHref(href) {
    try {
      const u = new URL(href, window.location.origin);
      const m = u.pathname.match(/\/hotel\/([a-z]{2})\//i);
      return m ? m[1].toUpperCase() : "";
    } catch {
      return "";
    }
  }

  function inferCountryCodeFromTextLocal(text) {
    return inferCountryCodeFromText(text);
  }

  function inferCountryCodeFromUrlLocal(urlStr) {
    return inferCountryCodeFromBookingUrl(urlStr);
  }

  function getPageSearchParams() {
    try {
      const u = new URL(window.location.href);
      const destId = (u.searchParams.get("dest_id") || "").trim();
      const ssRaw = (u.searchParams.get("ss") || "").trim();
      const ssShort = ssRaw ? ssRaw.split(",")[0].trim() : "";
      const adults = Number(u.searchParams.get("group_adults"));
      const checkin = u.searchParams.get("checkin") || "";
      const checkout = u.searchParams.get("checkout") || "";
      const urlCurrency = (u.searchParams.get("selected_currency") || "").trim().toUpperCase();
      let nights = 1;
      if (/^\d{4}-\d{2}-\d{2}$/.test(checkin) && /^\d{4}-\d{2}-\d{2}$/.test(checkout)) {
        const [y1, m1, d1] = checkin.split("-").map(Number);
        const [y2, m2, d2] = checkout.split("-").map(Number);
        const diff = Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
        if (diff > 0) nights = diff;
      }
      const destType = (u.searchParams.get("dest_type") || "").trim().toLowerCase();
      const destKey = destId
        ? `${destType || "any"}::${destId}`
        : (ssShort ? `ss::${normalizeFold(ssShort)}` : "");
      return {
        destId,
        destKey,
        ssShort,
        checkin,
        checkout,
        urlCurrency,
        adults: Number.isInteger(adults) && adults >= 1 ? adults : null,
        nights
      };
    } catch {
      return { destId: "", destKey: "", ssShort: "", checkin: "", checkout: "", urlCurrency: "", adults: null, nights: 1 };
    }
  }

  function detectCurrencyFromText(rawText) {
    const t = String(rawText || "").replace(/\u00a0/g, " ").trim();
    if (!t) return "";
    // Símbolos compuestos o distintivos antes del fallback genérico "$" -> USD
    if (/R\$/.test(t)) return "BRL";
    if (/(?:^|\s)S\/(?:\s|\d|$)/i.test(t)) return "PEN";
    if (/\bBs\.?\s*S\b|\bBs\.(?:\s|\d|$)/i.test(t)) return "VES";
    if (/COL\$|COP\$/i.test(t)) return "COP";
    if (/CL\$|CLP\$/i.test(t)) return "CLP";
    if (/MX\$|MXN\$/i.test(t)) return "MXN";
    if (/AR\$|ARS\$/i.test(t)) return "ARS";
    if (/\$U\b/i.test(t)) return "UYU";
    if (/RD\$/i.test(t)) return "DOP";
    if (/B\/\./.test(t)) return "PAB";
    if (/CA\$|C\$(?=\s*\d)/i.test(t)) return /CA\$/i.test(t) ? "CAD" : "NIO";
    if (/AU\$|A\$/i.test(t)) return "AUD";
    if (/NZ\$/i.test(t)) return "NZD";
    if (/HK\$/i.test(t)) return "HKD";
    if (/NT\$/i.test(t)) return "TWD";
    if (/S\$(?=\s*\d)/i.test(t)) return "SGD";
    if (/US\$|\bUSD\b/i.test(t)) return "USD";
    if (/CN¥|\bRMB\b|\bCNY\b/i.test(t)) return "CNY";
    if (/€|\bEUR\b/i.test(t)) return "EUR";
    if (/£|\bGBP\b/i.test(t)) return "GBP";
    if (/E£/.test(t)) return "EGP";
    if (/₺/.test(t)) return "TRY";
    if (/₩/.test(t)) return "KRW";
    if (/₹/.test(t)) return "INR";
    if (/฿/.test(t)) return "THB";
    if (/₫/.test(t)) return "VND";
    if (/₱/.test(t)) return "PHP";
    if (/₪/.test(t)) return "ILS";
    if (/₦/.test(t)) return "NGN";
    if (/₡/.test(t)) return "CRC";
    if (/₲/.test(t)) return "PYG";
    if (/₴/.test(t)) return "UAH";
    if (/₵/.test(t)) return "GHS";
    if (/\bPLN\b|zł/i.test(t)) return "PLN";
    if (/\bCHF\b/i.test(t)) return "CHF";
    if (/\bSEK\b/i.test(t)) return "SEK";
    if (/\bDKK\b/i.test(t)) return "DKK";
    if (/\bCZK\b|Kč/i.test(t)) return "CZK";
    if (/\bHUF\b|\bFt\b/i.test(t)) return "HUF";
    if (/\bRON\b|\blei\b/i.test(t)) return "RON";
    if (/¥/.test(t)) return "JPY";
    const isoMatches = t.match(/\b([A-Z]{3})\b/g);
    if (isoMatches) {
      for (const code of isoMatches) {
        if (VALID_ISO_CURRENCIES.has(code.toUpperCase())) return code.toUpperCase();
      }
    }
    if (/\$/.test(t)) return "USD";
    return "";
  }

  function detectBookingPageCurrency(pageParams, parsedCards) {
    if (pageParams.urlCurrency && /^[A-Z]{3}$/.test(pageParams.urlCurrency)) {
      return pageParams.urlCurrency;
    }
    const headerTrigger = document.querySelector('[data-testid="header-currency-picker-trigger"]');
    if (headerTrigger) {
      const hdrCurr = detectCurrencyFromText(headerTrigger.textContent);
      if (hdrCurr) return hdrCurr;
    }
    for (const entry of parsedCards || []) {
      if (entry.priceInfo && entry.priceInfo.detectedCurrency) {
        return entry.priceInfo.detectedCurrency;
      }
    }
    return "";
  }

  function resolveCurrentZoneName(pageParams) {
    if (tabGroupContext.groupTitle) return tabGroupContext.groupTitle;
    if (pageParams.ssShort) return pageParams.ssShort;
    return "General";
  }

  function parseLocalizedPriceNumber(rawText) {
    const text = String(rawText || "").replace(/\u00a0/g, " ").trim();
    if (!text) return null;
    const match = text.match(/(\d{1,3}(?:[.\s,]\d{3})+|\d+)(?:[.,](\d{1,2}))?/);
    if (!match) return null;
    const rawMatched = match[0].replace(/\s+/g, "");

    let normalized = rawMatched;
    const hasComma = rawMatched.includes(",");
    const hasDot = rawMatched.includes(".");

    if (hasComma && hasDot) {
      if (rawMatched.lastIndexOf(",") > rawMatched.lastIndexOf(".")) {
        normalized = rawMatched.replace(/\./g, "").replace(",", ".");
      } else {
        normalized = rawMatched.replace(/,/g, "");
      }
    } else if (hasComma) {
      const parts = rawMatched.split(",");
      if (parts.length === 2 && parts[1].length <= 2) {
        normalized = `${parts[0]}.${parts[1]}`;
      } else {
        normalized = rawMatched.replace(/,/g, "");
      }
    } else if (hasDot) {
      const parts = rawMatched.split(".");
      if (parts.length === 2 && parts[1].length <= 2) {
        normalized = rawMatched;
      } else {
        normalized = rawMatched.replace(/\./g, "");
      }
    }

    const num = Number(normalized);
    return Number.isFinite(num) && num > 0 ? num : null;
  }

  function extractCardDistanceKm(card) {
    if (!card) return null;
    const distEl = card.querySelector('[data-testid="distance"]');
    if (!distEl) return null;
    const txt = String(distEl.textContent || "").replace(/\u00a0/g, " ").trim();
    if (!txt) return null;
    const mKm = txt.match(/(\d+(?:[.,]\d+)?)\s*km\b/i);
    if (mKm) {
      const n = Number(mKm[1].replace(",", "."));
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
    }
    const mMi = txt.match(/(\d+(?:[.,]\d+)?)\s*(?:miles?|millas?|mi)\b/i);
    if (mMi) {
      const n = Number(mMi[1].replace(",", "."));
      return Number.isFinite(n) && n >= 0 ? Math.round(n * 1.60934 * 100) / 100 : null;
    }
    const mMeters = txt.match(/(\d+(?:[.,]\d+)?)\s*(?:metros?|meters?|mètres?|meter|m)\b(?![a-z])/i);
    if (mMeters) {
      const n = Number(mMeters[1].replace(",", "."));
      return Number.isFinite(n) && n >= 0 ? Math.round((n / 1000) * 100) / 100 : null;
    }
    return null;
  }

  function isDistanceOutsideSearchZoneText(distanceText, searchZoneName) {
    const distNorm = String(distanceText || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    const zoneNorm = String(searchZoneName || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
    if (!distNorm || !zoneNorm || zoneNorm.length < 3) return false;
    if (/\b(?:del\s+centro|from\s+(?:center|centre|downtown)|du\s+centre|dal\s+centro|do\s+centro|vom\s+zentrum|van\s+het\s+centrum)\b/i.test(distNorm)) {
      return false;
    }
    const escapedZone = zoneNorm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const zoneRefRx = new RegExp(`(?:^|\\s)(?:de|from|von|da|van|d['’])\\s+${escapedZone}(?:\\b|$)`, "i");
    if (zoneRefRx.test(distNorm)) return true;
    if (zoneNorm.startsWith("el ")) {
      const restZone = zoneNorm.slice(3).trim();
      if (restZone.length >= 3) {
        const escapedRest = restZone.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`(?:^|\\s)del\\s+${escapedRest}(?:\\b|$)`, "i").test(distNorm)) {
          return true;
        }
      }
    }
    return false;
  }

  function extractStrikethroughOriginalBasePrice(card, priceEl, basePrice) {
    if (!card || !priceEl || !Number.isFinite(basePrice) || basePrice <= 0) return null;
    const rateContainer = priceEl.closest('[data-testid="availability-rate-information"]') || priceEl.parentElement;
    if (!rateContainer) return null;
    const searchRoot = rateContainer.parentElement || rateContainer;
    const candidates = searchRoot.querySelectorAll('del, s, [aria-hidden="true"], span, div');
    for (const el of candidates) {
      if (!el || el === priceEl || el.contains(priceEl) || priceEl.contains(el)) continue;
      if (el.childElementCount > 0) continue;
      const candText = String(el.textContent || "").replace(/\u00a0/g, " ").trim();
      if (!candText || candText.length > 40 || !/\d/.test(candText)) continue;
      if (el.closest('[data-testid="taxes-and-charges"]')) continue;
      const tag = el.tagName;
      let isStriked = tag === "DEL" || tag === "S" || (el.style && String(el.style.textDecoration || el.style.textDecorationLine || "").includes("line-through"));
      if (!isStriked && typeof getComputedStyle === "function") {
        try {
          const cs = getComputedStyle(el);
          const dec = cs.textDecorationLine || cs.textDecoration || "";
          if (dec.includes("line-through")) isStriked = true;
        } catch {}
      }
      if (!isStriked) continue;
      const parsed = parseLocalizedPriceNumber(candText);
      if (parsed !== null && parsed > basePrice && parsed <= basePrice * 3.5) {
        return parsed;
      }
    }
    return null;
  }

  function extractCardPriceInfo(card) {
    if (!card) return null;
    const priceEl =
      card.querySelector('[data-testid="price-and-discounted-price"]') ||
      card.querySelector('.prco-valign-middle-helper');
    if (!priceEl) return null;
    const priceText = String(priceEl.textContent || "").replace(/\u00a0/g, " ").trim();
    const basePrice = parseLocalizedPriceNumber(priceText);
    if (basePrice === null) return null;

    const detectedCurrency = detectCurrencyFromText(priceText);

    const taxEl = card.querySelector('[data-testid="taxes-and-charges"]');
    const taxText = taxEl ? String(taxEl.textContent || "").replace(/\u00a0/g, " ").trim() : "";
    let extraTaxesVal = 0;
    const taxMatch = taxText.match(/\+\s*(?:€|\$|£|US\$|[A-Z]{3})?\s*(\d{1,3}(?:[.\s,]\d{3})+|\d+)(?:[.,](\d{1,2}))?(?!\s*%)/i);
    if (taxMatch) {
      const parsedTax = parseLocalizedPriceNumber(taxMatch[0].replace(/^\+\s*/, ""));
      if (parsedTax !== null && parsedTax > 0) {
        extraTaxesVal = parsedTax;
      }
    }
    const hasExtraTaxes = extraTaxesVal > 0;
    const priceVal = roundMoney(basePrice + extraTaxesVal);
    const originalBasePrice = extractStrikethroughOriginalBasePrice(card, priceEl, basePrice);
    const originalPriceVal = originalBasePrice !== null ? roundMoney(originalBasePrice + extraTaxesVal) : null;
    const hasDiscount = originalPriceVal !== null && originalPriceVal > priceVal;
    return {
      basePrice,
      originalBasePrice,
      extraTaxesVal,
      priceVal,
      originalPriceVal,
      hasDiscount,
      hasExtraTaxes,
      detectedCurrency
    };
  }

  function isCardExplicitlySoldOut(card) {
    if (!card) return false;
    if (card.querySelector('[data-testid*="soldout"], [data-testid*="no-availability"]')) return true;
    const hasPriceNode = Boolean(
      card.querySelector('[data-testid="price-and-discounted-price"]') ||
      card.querySelector('.prco-valign-middle-helper')
    );
    const text = String(card.textContent || "");
    const soldOutRx = /sin disponibilidad en estas fechas|no disponible en estas fechas|se han agotado las habitaciones|we['’]re sold out|sold out on our site|no availability for your dates|non disponibile per queste date|camere esaurite|tutto esaurito|sem disponibilidade para estas datas|esgotado|niet beschikbaar voor deze data|uitverkocht|keine verfügbarkeit für diese daten|ausgebucht|aucune disponibilité pour ces dates|complet sur notre site/i;
    if (soldOutRx.test(text)) return true;
    return !hasPriceNode && Boolean(card.querySelector('[data-testid="availability-cta"]'));
  }

  function extractTotalResultsCountFromHeader() {
    const headerCandidates = document.querySelectorAll('h1, [aria-live="assertive"], [data-testid="search-results-header"]');
    for (const el of headerCandidates) {
      if (el.closest(CARD_SELECTORS)) continue;
      const txt = String(el.textContent || "").replace(/\u00a0/g, " ").trim();
      if (!txt || txt.length > 180) continue;
      const m = txt.match(/(\d{1,3}(?:[.\s,]\d{3})*|\d+)\s*(?:alojamientos?\s+encontrados?|propiedades?\s+encontradas?|properties?\s+found|hébergements?\s+trouvés?|strutture\s+trovate|propriedades?\s+encontradas?|alojamentos?\s+encontrados?|accommodaties?\s+gevonden|unterkünfte\s+gefunden)/i);
      if (m) {
        const digits = m[1].replace(/[^\d]/g, "");
        if (digits) return Number(digits);
      }
      if (/no\s+se\s+han\s+encontrado\s+alojamientos|0\s+alojamientos|no\s+properties\s+found|0\s+properties|nessuna\s+struttura\s+trovata|0\s+strutture|nenhuma\s+propriedade|0\s+accommodaties|keine\s+unterkünfte|aucun\s+hébergement/i.test(txt)) {
        return 0;
      }
    }
    return null;
  }

  function extractCardQualityInfo(card) {
    if (!card) return { isNewOnBooking: false, hasRating: false, reviewCount: null };
    const fullText = String(card.textContent || "");
    const isNewOnBooking = /nuevo en booking\.com|new to booking\.com|nouveau sur booking\.com|nuovo su booking\.com|novidade na booking\.com|nieuw op booking\.com|neu auf booking\.com/i.test(fullText);

    const reviewBlock = card.querySelector('[data-testid="review-score"]');
    if (!reviewBlock) {
      return { isNewOnBooking, hasRating: false, reviewCount: 0 };
    }

    const revText = String(reviewBlock.textContent || "").replace(/\u00a0/g, " ");
    const hasRating = /\b(?:10(?:[.,]0)?|[0-9][.,][0-9])\b/.test(revText);
    let reviewCount = null;
    const cntMatch = revText.match(/([\d.,\s]+)\s*(?:comentarios?|evaluaciones?|reseñas?|opiniones?|reviews?|avis|bewertungen|recensioni|avaliaç(?:ão|ões)|beoordelingen)/i);
    if (cntMatch) {
      const digits = cntMatch[1].replace(/[^\d]/g, "");
      if (digits) {
        reviewCount = Number(digits);
      }
    }
    return { isNewOnBooking, hasRating, reviewCount };
  }

  function findOutOfZoneSeparatorNode() {
    const candidates = document.querySelectorAll("h2, h3, h4, p, div[role='heading'], span[role='heading'], div[data-testid*='banner'], div[data-testid*='divider'], div[data-testid*='header']");
    for (const el of candidates) {
      if (el.closest(CARD_SELECTORS)) continue;
      const txt = String(el.textContent || "").replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
      if (txt.length > 0 && txt.length < 180) {
        if (/¿quieres más opciones\?|alojamientos en los alrededores|en los alrededores de|más alojamientos cerca|otros alojamientos cerca|otros alojamientos|propiedades cercanas|alojamientos cercanos|alojamientos fuera de|alojamientos cerca de|propiedades cerca de|resultados cercanos|alojamientos similares cerca|want more options\?|surrounding area|outside your search|more options near|other properties near|properties outside|properties near|nearby properties|\bnearby\b|vuoi più opzioni\?|strutture fuori|quer mais opções\?|propriedades fora|meer opties bekijken\?|accommodaties buiten|mehr optionen anzeigen\?|unterkünfte außerhalb|plus d['’]options\?|hébergements en dehors/i.test(txt)) {
          return el;
        }
      }
    }
    return null;
  }

  function isCardAfterNode(card, sepNode) {
    if (!sepNode || !card) return false;
    try {
      return Boolean(sepNode.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING);
    } catch {
      return false;
    }
  }

  function resolveTitleElement(card) {
    return (
      card.querySelector('[data-testid="title"]') ||
      card.querySelector('a[data-testid="title-link"] > div') ||
      card.querySelector('a[data-testid="title-link"]') ||
      card.querySelector("h3")
    );
  }

  function extractVisibleTitleText(titleEl) {
    if (!titleEl) return "";
    const existingMarks = titleEl.querySelectorAll(`mark.${TITLE_MARK_CLASS}`);
    if (existingMarks.length > 0) {
      const joined = Array.from(existingMarks).map(m => m.textContent || "").join(" ");
      return sanitizePropertyTitle(joined);
    }

    let acc = "";
    const walker = document.createTreeWalker(titleEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.getAttribute("aria-hidden") === "true") return NodeFilter.FILTER_REJECT;
        const cls = String(parent.className || "").toLowerCase();
        if (cls.includes("sr-only") || cls.includes("visually-hidden") || cls.includes("bui-u-sr-only")) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    let n;
    while ((n = walker.nextNode())) {
      acc += n.nodeValue || "";
    }
    return sanitizePropertyTitle(acc || titleEl.textContent || "");
  }

  function unwrapTitleMark(titleEl) {
    if (!titleEl) return;
    const marks = titleEl.querySelectorAll(`mark.${TITLE_MARK_CLASS}`);
    marks.forEach(mark => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
      parent.normalize();
    });
  }

  function applyTitleMark(titleEl, bgHex, fgHex) {
    if (!titleEl) return;
    const existingMarks = titleEl.querySelectorAll(`mark.${TITLE_MARK_CLASS}`);
    if (existingMarks.length > 0) {
      let needsColorUpdate = false;
      existingMarks.forEach(m => {
        if (m.getAttribute("data-brp-hl") !== bgHex) needsColorUpdate = true;
      });
      if (!needsColorUpdate) return;
      existingMarks.forEach(m => {
        m.setAttribute("data-brp-hl", bgHex);
        m.style.setProperty("background-color", bgHex, "important");
        m.style.setProperty("color", fgHex, "important");
      });
      return;
    }

    const textNodes = [];
    const walker = document.createTreeWalker(titleEl, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const val = node.nodeValue || "";
        if (!val.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.getAttribute("aria-hidden") === "true") return NodeFilter.FILTER_REJECT;
        const cls = String(parent.className || "").toLowerCase();
        if (cls.includes("sr-only") || cls.includes("visually-hidden") || cls.includes("bui-u-sr-only")) {
          return NodeFilter.FILTER_REJECT;
        }
        if (/se abre en una (?:nueva )?ventana|opens in (?:a )?new window/i.test(val)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let node;
    while ((node = walker.nextNode())) {
      textNodes.push(node);
    }

    for (const tn of textNodes) {
      const raw = tn.nodeValue || "";
      const leadSpace = raw.match(/^\s*/)[0];
      const trailSpace = raw.match(/\s*$/)[0];
      const coreText = raw.trim();
      if (!coreText) continue;

      const frag = document.createDocumentFragment();
      if (leadSpace) frag.appendChild(document.createTextNode(leadSpace));

      const mark = document.createElement("mark");
      mark.className = TITLE_MARK_CLASS;
      mark.setAttribute("data-brp-hl", bgHex);
      mark.style.setProperty("background-color", bgHex, "important");
      mark.style.setProperty("color", fgHex, "important");
      mark.textContent = coreText;
      frag.appendChild(mark);

      if (trailSpace) frag.appendChild(document.createTextNode(trailSpace));

      if (tn.parentNode) {
        tn.parentNode.replaceChild(frag, tn);
      }
    }
  }

  function isZoneCompatibleForItem(item, pageParams) {
    const itemDestId = String(item.destId || "").trim();
    if (itemDestId && pageParams.destId) {
      return itemDestId === pageParams.destId;
    }
    const itemZoneFold = normalizeFold(item.zone || "");
    if (!itemZoneFold || itemZoneFold === "general") {
      return true;
    }
    const candidates = [
      normalizeFold(pageParams.ssShort || ""),
      normalizeFold(tabGroupContext.groupTitle || ""),
      normalizeFold(tabGroupContext.searchDestination || "")
    ].filter(Boolean);

    if (candidates.length === 0) return true;
    return candidates.some(c => c === itemZoneFold || c.includes(itemZoneFold) || itemZoneFold.includes(c));
  }

  function isStrictlyOwnedByCurrentZone(item, pageParams) {
    const itemDestId = String(item.destId || "").trim();
    if (itemDestId && pageParams.destId) {
      return itemDestId === pageParams.destId;
    }
    const itemZoneFold = normalizeFold(item.zone || "");
    if (!itemZoneFold || itemZoneFold === "general") return false;
    const candidates = [
      normalizeFold(pageParams.ssShort || ""),
      normalizeFold(tabGroupContext.groupTitle || ""),
      normalizeFold(tabGroupContext.searchDestination || "")
    ].filter(Boolean);
    if (candidates.length === 0) return false;
    return candidates.some(c => c === itemZoneFold || c.includes(itemZoneFold) || itemZoneFold.includes(c));
  }

  function matchesWholePhrase(haystackFold, needleFold) {
    if (!haystackFold || !needleFold || needleFold.length < 4) return false;
    try {
      const rx = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(needleFold)}(?:$|[^a-z0-9])`, "i");
      return rx.test(haystackFold);
    } catch {
      return false;
    }
  }

  function findMatchedProperty(cardTitleNorm, cardSlug, pageParams) {
    const items = catalogState.items || [];

    for (const item of items) {
      if (!item || !item.name) continue;
      if (!isZoneCompatibleForItem(item, pageParams)) continue;

      const itemSlug = normalizeFold(item.slug || "");
      if (itemSlug && cardSlug && cardSlug === itemSlug) {
        return { item, isCrossZone: false };
      }
      const nameNorm = normalizeFold(item.name);
      if (nameNorm.length >= 3 && cardTitleNorm && cardTitleNorm === nameNorm) {
        return { item, isCrossZone: false };
      }
    }

    if (catalogState.crossZoneHighlightEnabled !== false) {
      for (const item of items) {
        if (!item || !item.name) continue;
        if (isZoneCompatibleForItem(item, pageParams)) continue;

        const itemSlug = normalizeFold(item.slug || "");
        if (itemSlug && cardSlug && cardSlug === itemSlug) {
          return { item, isCrossZone: true };
        }
        const nameNorm = normalizeFold(item.name);
        if (nameNorm.length >= 4 && cardTitleNorm && cardTitleNorm === nameNorm) {
          return { item, isCrossZone: true };
        }
      }
    }

    for (const item of items) {
      if (!item || !item.name) continue;
      if (!isZoneCompatibleForItem(item, pageParams)) continue;

      const nameNorm = normalizeFold(item.name);
      if (nameNorm.length >= 4 && matchesWholePhrase(cardTitleNorm, nameNorm)) {
        return { item, isCrossZone: false };
      }
    }

    return null;
  }

  function resolveCompetitionRuleForCard(item, adults) {
    return resolveCompetitionRule(item, adults, catalogState.zoneRules);
  }

  function resolveEffectiveFloorForCard(item, adults, nights) {
    return resolveEffectiveFloorRate(item, adults, nights, null);
  }

  function pickBenchmarkCompetitor(validCompetitors, minTotal, targetRank) {
    const ignoredBelowFloor = validCompetitors.filter(c => c.priceVal < minTotal);
    const eligibleCompetitors = validCompetitors.filter(c => c.priceVal >= minTotal);
    const sortedEligible = [...eligibleCompetitors].sort((a, b) => a.priceVal - b.priceVal);
    if (sortedEligible.length === 0) {
      return { bestComp: null, prevRankComp: null, effectiveRank: 1, ignoredBelowFloor, sortedEligible };
    }
    const rankIdx = Math.min(Math.max(0, targetRank - 1), sortedEligible.length - 1);
    const prevRankComp = rankIdx > 0 ? sortedEligible[rankIdx - 1] : null;
    return { bestComp: sortedEligible[rankIdx], prevRankComp, effectiveRank: rankIdx + 1, ignoredBelowFloor, sortedEligible };
  }

  function pickRobustNearbyCompetitor(nearbyCompetitors, minTotal, maxRadiusKm, recentZoneRate = null) {
    if (!Number.isFinite(maxRadiusKm) || maxRadiusKm <= 0) return null;
    const eligible = (nearbyCompetitors || [])
      .filter(c => c && c.card && Number.isFinite(c.distanceKm) && c.distanceKm <= maxRadiusKm && Number.isFinite(c.priceVal) && c.priceVal >= minTotal)
      .sort((a, b) => a.priceVal - b.priceVal || a.distanceKm - b.distanceKm);
    const n = eligible.length;
    if (n === 0) return null;
    let pickIdx = 0;
    if (n >= 5) {
      pickIdx = Math.floor((n - 1) * 0.30);
    } else if (n >= 3) {
      pickIdx = 1;
    }
    const chosen = eligible[pickIdx];
    const isAtypicalNearby = Boolean(n <= 2 && Number.isFinite(recentZoneRate) && recentZoneRate > 0 && chosen.priceVal > recentZoneRate * 1.4);
    return {
      comp: {
        ...chosen,
        isNearbyRef: true,
        nearbyDistanceKm: chosen.distanceKm,
        nearbyRadiusKm: maxRadiusKm,
        nearbyPoolSize: n,
        isAtypicalNearby
      },
      poolSize: n,
      isAtypicalNearby
    };
  }

  function computeCompetitiveInsight(entry, validCompetitors, pageParams, currencyStatus = null, isMinLos2N = false, nearbyCompetitors = [], nearbyRadiusKm = 0) {
    const cfgCurr = normalizeCurrency(catalogState.currency, DEFAULT_CURRENCY);
    const hasCurrencyMismatch = Boolean(currencyStatus && currencyStatus.mismatch);
    const adults = Number.isInteger(pageParams.adults) && pageParams.adults >= 2 ? pageParams.adults : 2;
    const nights = pageParams.nights >= 1 ? pageParams.nights : 1;
    const floor = resolveEffectiveFloorForCard(entry.matched, adults, nights);
    const compRule = resolveCompetitionRuleForCard(entry.matched, adults);
    const minTotal = floor.hardMinTotal;
    const preferredMinTotal = floor.preferredMinTotal;
    const marginPerNight = compRule.margin;
    const marginMode2N = compRule.marginMode2N || "per_night";
    const marginTotal = (nights >= 2 && marginMode2N === "per_stay")
      ? roundMoney(marginPerNight)
      : roundMoney(marginPerNight * nights);

    const ownPrice = entry.priceInfo ? entry.priceInfo.priceVal : null;
    const hasExtraTaxes = Boolean(entry.priceInfo && entry.priceInfo.hasExtraTaxes);
    const taxSuffix = hasExtraTaxes ? ` (${getMsg("badgePlusTax", "+imp.")})` : "";

    const result = {
      visiblePos: entry.isOutsideSearchZone ? null : entry.visiblePos,
      adults,
      minTotal,
      preferredMinTotal,
      validRate: floor.staticPerNight,
      nights,
      marginPerNight,
      appliedMargin: marginPerNight,
      marginMode2N,
      margin: marginTotal,
      targetRank: compRule.targetRank,
      ownPrice,
      currency: cfgCurr,
      currencyMismatch: hasCurrencyMismatch,
      pageCurrency: currencyStatus ? currencyStatus.pageCurrency : "",
      usedPrevRef: floor.usedPrevRef,
      prevAdults: floor.prevAdults,
      prevTotal: floor.prevTotal,
      isMinLos2N: Boolean(isMinLos2N && nights === 2),
      floorCmp: null,
      isLeader: false,
      leaderLabel: "",
      suggestion: null, // { kind, prefixText, targetAmount, perNightNote, suffixText }
      refBadgeText: "",
      refBadgeTitle: "",
      refCompetitor: null,
      effectiveRefPrice: null,
      rankClamped: false,
      prevRankPrice: null
    };

    if (hasCurrencyMismatch) {
      return result;
    }

    result.effectiveRefPrice = ownPrice !== null ? Math.max(ownPrice, minTotal) : minTotal;

    // 1. Comparación universal con tarifa suelo efectiva (Pax 2+)
    if (catalogState.compareFloorRateEnabled && ownPrice !== null) {
      const diffFloor = roundMoney(ownPrice - minTotal);
      if (diffFloor < 0) {
        result.floorCmp = {
          isBelowMin: true,
          diff: diffFloor,
          label: `🔻 ${formatMoney(diffFloor, cfgCurr)}${taxSuffix}`,
          tooltip: `${getMsg("badgeBelowMin", "Bajo mín.")}: ${formatMoney(diffFloor, cfgCurr)}`
        };
      } else if (diffFloor === 0) {
        result.floorCmp = {
          isBelowMin: false,
          diff: 0,
          label: `✅ ${getMsg("badgeOnMin", "En mín.")}${taxSuffix}`
        };
      } else {
        result.floorCmp = {
          isBelowMin: false,
          diff: diffFloor,
          label: `✅ ${formatMoney(diffFloor, cfgCurr, true)}${taxSuffix}`
        };
      }
    }

    if (!catalogState.rankingEnabled || entry.isOutsideSearchZone || ownPrice === null) {
      return result;
    }

    // 2. RESOLVER SIEMPRE PRIMERO EL COMPETIDOR DE REFERENCIA (incluso si somos #1 o estamos bajo mínimo)
    const { bestComp: localBestComp, prevRankComp, effectiveRank, ignoredBelowFloor } = pickBenchmarkCompetitor(validCompetitors, minTotal, compRule.targetRank);
    let bestComp = localBestComp;
    if (!bestComp && validCompetitors.length === 0 && nearbyRadiusKm > 0 && Array.isArray(nearbyCompetitors) && nearbyCompetitors.length > 0) {
      const nearbyPick = pickRobustNearbyCompetitor(nearbyCompetitors, minTotal, nearbyRadiusKm, ownPrice);
      if (nearbyPick && nearbyPick.comp) {
        bestComp = nearbyPick.comp;
      }
    }
    const usedRankNum = (!bestComp || bestComp.isNearbyRef) ? compRule.targetRank : effectiveRank;
    result.targetRank = usedRankNum;
    const rankGuard = bestComp
      ? computeRankGuardedPrice(
          bestComp.priceVal,
          (!bestComp.isNearbyRef && prevRankComp) ? prevRankComp.priceVal : null,
          marginTotal,
          nights,
          usedRankNum
        )
      : null;
    if (rankGuard && Number.isFinite(rankGuard.prevRankPrice)) {
      result.prevRankPrice = rankGuard.prevRankPrice;
    }
    if (rankGuard && rankGuard.rankClamped) {
      result.rankClamped = true;
    }
    const rankGuardSuffix = (rankGuard && rankGuard.rankClamped && Number.isFinite(rankGuard.prevRankPrice))
      ? `(${getMsg("sugRankGuardSuffix", `🔒 #${usedRankNum} > #${usedRankNum - 1}: ${formatMoney(rankGuard.prevRankPrice, cfgCurr)}`, { rank: usedRankNum, prevRank: usedRankNum - 1, prevPrice: formatMoney(rankGuard.prevRankPrice, cfgCurr) })})`
      : "";
    if (bestComp) {
      result.refCompetitor = bestComp;
      const showMarginTag = marginPerNight !== 1 || (nights > 1 && marginTotal > 1);
      const marginTag = showMarginTag ? ` (-${formatMoney(marginTotal, cfgCurr)})` : "";
      const marginDetail = nights > 1
        ? (marginMode2N === "per_stay"
            ? ` (-${formatMoney(marginTotal, cfgCurr)} ${getMsg("badgeTotalStay2N", `total ${nights}N`, { nights })})`
            : ` (-${formatMoney(marginPerNight, cfgCurr)}${getMsg("badgePerNightUnit", "/n")} × ${nights} = -${formatMoney(marginTotal, cfgCurr)})`)
        : marginTag;
      const ignTitle = ignoredBelowFloor.length > 0
        ? ` · ${getMsg("sugIgnoredBelow", `${ignoredBelowFloor.length} <${formatMoney(minTotal, cfgCurr)} ign.`, { count: ignoredBelowFloor.length, min: formatMoney(minTotal, cfgCurr) })}`
        : "";
      const posRefTxt = bestComp.isNearbyRef
        ? `📍 ${formatDecimalNumberString(bestComp.nearbyDistanceKm, catalogState.decimalSeparator, contentUiLang)} km`
        : `#${bestComp.visiblePos}`;
      result.refBadgeText = `vs ${posRefTxt}: ${formatMoney(bestComp.priceVal, cfgCurr)}${marginTag} ↗`;
      result.refBadgeTitle = `${getMsg("sugJumpRefTitle", "Clic para ir al alojamiento competidor usado como referencia")} · ${posRefTxt}: ${formatMoney(bestComp.priceVal, cfgCurr)}${marginDetail}${ignTitle}`;
    }

    // 3. Prioridad 1: Propio por debajo del mínimo efectivo
    if (result.floorCmp && result.floorCmp.isBelowMin) {
      const compIdeal = rankGuard ? rankGuard.targetPrice : null;
      // Si además somos #1 y el competidor #2 permite un objetivo superior al mínimo, aprovechar ese margen directamente
      if (bestComp && ownPrice <= bestComp.priceVal && compIdeal !== null && compIdeal > preferredMinTotal) {
        const deltaUp = roundMoney(compIdeal - ownPrice);
        result.effectiveRefPrice = compIdeal;
        result.suggestion = {
          kind: "up",
          prefixText: `📈 ${formatMoney(deltaUp, cfgCurr, true)} →`,
          targetAmount: compIdeal,
          perNightNote: formatPerNightNote(compIdeal, nights, cfgCurr),
          suffixText: rankGuardSuffix
        };
      } else {
        result.rankClamped = false;
        const recoverTarget = preferredMinTotal;
        const upNeeded = roundMoney(recoverTarget - ownPrice);
        result.effectiveRefPrice = recoverTarget;
        result.suggestion = {
          kind: "danger",
          prefixText: `⬆️ ${formatMoney(upNeeded, cfgCurr, true)} →`,
          targetAmount: recoverTarget,
          perNightNote: formatPerNightNote(recoverTarget, nights, cfgCurr),
          suffixText: `(${getMsg("sugRecoverMin", "recuperar mín.")})`
        };
      }
      return result;
    }

    // 4. Sin competidores rentables en la página
    if (!bestComp) {
      result.effectiveRefPrice = Math.max(ownPrice, preferredMinTotal);
      if (ignoredBelowFloor.length > 0) {
        result.suggestion = {
          kind: "warn",
          prefixText: `🛡️ ${getMsg("sugKeepMin", "Mantener ≥")}`,
          targetAmount: preferredMinTotal,
          perNightNote: formatPerNightNote(preferredMinTotal, nights, cfgCurr),
          suffixText: `(${getMsg("sugMarketBelowMin", "mercado < mín.")})`
        };
      } else if (result.visiblePos === 1) {
        result.isLeader = true;
        result.leaderLabel = `🏆 #1 ${getMsg("badgeLeader", "LÍDER")}`;
      }
      return result;
    }

    // 5. Caso A: Propio igual o por debajo del competidor objetivo (Líder / en posición objetivo)
    if (ownPrice <= bestComp.priceVal) {
      const rawTarget = rankGuard ? rankGuard.targetPrice : roundMoney(bestComp.priceVal - marginTotal);
      const gap = roundMoney(bestComp.priceVal - ownPrice);

      if (compRule.targetRank === 1) {
        result.isLeader = true;
        if (ignoredBelowFloor.length === 0) {
          result.leaderLabel = Math.abs(ownPrice - Math.max(rawTarget, minTotal)) <= 1
            ? `🏆 #1 ${getMsg("badgeOptimal", "ÓPTIMO")}`
            : `🏆 #1 ${getMsg("badgeLeader", "LÍDER")}`;
        } else {
          result.leaderLabel = `🏆 ${getMsg("badgeProfitableLeader", "#1 RENTABLE")}`;
        }
      }

      // A1. Propio aún está POR ENCIMA del objetivo de margen (ej. propio 120€ vs comp. 126€ con regla -10€ -> objetivo 116€)
      if (ownPrice > rawTarget) {
        if (rawTarget >= minTotal) {
          const deltaDown = roundMoney(rawTarget - ownPrice);
          result.effectiveRefPrice = rawTarget;
          result.suggestion = {
            kind: "down",
            prefixText: `📉 ${formatMoney(deltaDown, cfgCurr)} →`,
            targetAmount: rawTarget,
            perNightNote: formatPerNightNote(rawTarget, nights, cfgCurr),
            suffixText: rankGuardSuffix
          };
          return result;
        }
        if (ownPrice > minTotal) {
          const diffToFloor = roundMoney(minTotal - ownPrice);
          result.effectiveRefPrice = minTotal;
          result.suggestion = {
            kind: "warn",
            prefixText: `⚠️ ${getMsg("sugFloorCap", "Tope mín.:")}`,
            targetAmount: minTotal,
            perNightNote: formatPerNightNote(minTotal, nights, cfgCurr),
            suffixText: `(${formatMoney(diffToFloor, cfgCurr)})`
          };
          return result;
        }
        // Ya estamos exactamente en el suelo mínimo: óptimo
        result.effectiveRefPrice = ownPrice;
        result.suggestion = {
          kind: "optimal",
          prefixText: `✅ ${getMsg("sugOptimalLabel", "Óptimo")} (+${formatMoney(gap, cfgCurr)})`,
          targetAmount: null,
          perNightNote: "",
          suffixText: ""
        };
        return result;
      }

      // A2. Propio está POR DEBAJO del objetivo de margen: evaluar subida de rentabilidad
      const targetUp = roundMoney(Math.max(rawTarget, preferredMinTotal));
      if (preferredMinTotal > rawTarget) result.rankClamped = false;
      const deltaUp = roundMoney(targetUp - ownPrice);
      const isUnderPrevRank = Boolean(usedRankNum >= 2 && prevRankComp && Number.isFinite(prevRankComp.priceVal) && ownPrice <= prevRankComp.priceVal);
      const minRaiseThreshold = (marginPerNight > 1 || Boolean(rankGuard?.rankClamped) || isUnderPrevRank) ? 1 : 2;
      if (deltaUp >= minRaiseThreshold) {
        result.effectiveRefPrice = targetUp;
        result.suggestion = {
          kind: "up",
          prefixText: `📈 ${formatMoney(deltaUp, cfgCurr, true)} →`,
          targetAmount: targetUp,
          perNightNote: formatPerNightNote(targetUp, nights, cfgCurr),
          suffixText: result.rankClamped ? rankGuardSuffix : ""
        };
        return result;
      }

      // A3. Propio coincide con el objetivo de margen (o dentro del umbral mínimo)
      result.effectiveRefPrice = ownPrice;
      result.suggestion = {
        kind: "optimal",
        prefixText: `✅ ${getMsg("sugOptimalLabel", "Óptimo")} (+${formatMoney(gap, cfgCurr)})`,
        targetAmount: null,
        perNightNote: "",
        suffixText: (result.rankClamped && Math.abs(ownPrice - rawTarget) <= 0.01) ? rankGuardSuffix : ""
      };
      return result;
    }

    // 6. Caso B: Propio más caro que el competidor objetivo -> sugerir bajada respetando margen, guardia de posición y suelo mínimo
    const rawTarget = rankGuard ? rankGuard.targetPrice : roundMoney(bestComp.priceVal - marginTotal);
    if (rawTarget < minTotal) {
      result.rankClamped = false;
      const diffToFloor = roundMoney(minTotal - ownPrice);
      result.effectiveRefPrice = minTotal;
      result.suggestion = {
        kind: "warn",
        prefixText: `⚠️ ${getMsg("sugFloorCap", "Tope mín.:")}`,
        targetAmount: minTotal,
        perNightNote: formatPerNightNote(minTotal, nights, cfgCurr),
        suffixText: `(${formatMoney(diffToFloor, cfgCurr)} · ${getMsg("sugMatchesRank", `iguala #${bestComp.visiblePos}`, { refPos: bestComp.visiblePos })})`
      };
      return result;
    }

    const deltaDown = roundMoney(rawTarget - ownPrice);
    result.effectiveRefPrice = rawTarget;
    result.suggestion = {
      kind: "down",
      prefixText: `📉 ${formatMoney(deltaDown, cfgCurr)} →`,
      targetAmount: rawTarget,
      perNightNote: formatPerNightNote(rawTarget, nights, cfgCurr),
      suffixText: rankGuardSuffix
    };
    return result;
  }

  const TAGGING_FLOAT_BAR_ID = "brp-tagging-float-bar";
  const dismissedPatternCardKeys = new Set();

  function cleanExtractedLocationCandidate(rawStr) {
    let s = String(rawStr || "").replace(/\s+/g, " ").trim();
    if (!s) return "";
    // Recortar sufijos habituales de Booking ("Mostrar en el mapa", "Show on map", IT/PT/NL/DE/FR, "a 8,5 km de...", "·")
    s = s.split(/mostrar en el mapa|show on map|mostra sulla mappa|mostrar no mapa|toon op kaart|auf der karte zeigen|voir sur la carte|\ba\s+\d|·|•|\|/i)[0].trim();
    // Si tiene formato "Barrio, Ciudad" o "Ciudad, Región", quedarse con la primera localidad limpia
    const parts = s.split(",").map(p => p.trim()).filter(Boolean);
    const cand = parts.length > 0 ? parts[0] : s;
    if (cand.length < 2 || cand.length > 55) return "";
    if (/^\d+(?:[.,]\d+)?\s*(?:km|m)\b/i.test(cand)) return "";
    if (/^(?:ver disponibilidad|see availability|vedi disponibilità|ver disponibilidade|beschikbaarheid|verfügbarkeit|voir les disponibilités|recomendado|recommended|cerca de|close to|frente a|beachfront)/i.test(cand)) return "";
    return cand;
  }

  // Extractor multi-capa de la localidad real de una tarjeta (ej. debajo de "¿Quieres más opciones?")
  function extractCardLocationName(card, currentSearchZone = "") {
    if (!card) return "";
    const curNorm = normalizeFold(currentSearchZone);

    // Capa 1: Atributos data-testid directos de dirección/ubicación
    const directSelectors = [
      '[data-testid="address"]',
      '[data-testid="address-link"] [data-testid="address"]',
      '[data-testid="address-link"]',
      '[data-testid="location"]'
    ];
    for (const sel of directSelectors) {
      const el = card.querySelector(sel);
      if (!el) continue;
      const cand = cleanExtractedLocationCandidate(el.textContent);
      if (cand) return cand;
    }

    // Capa 2: Enlace o texto inmediatamente anterior a "Mostrar en el mapa" / "Show on map"
    const allLinks = Array.from(card.querySelectorAll("a, button, span"));
    for (const node of allLinks) {
      const t = String(node.textContent || "").replace(/\s+/g, " ").trim();
      if (/^(?:mostrar en el mapa|show on map|mostra sulla mappa|mostrar no mapa|toon op kaart|auf der karte zeigen|voir sur la carte)$/i.test(t)) {
        // Buscar hermano previo o primer texto del contenedor padre
        let prev = node.previousElementSibling;
        while (prev) {
          const cand = cleanExtractedLocationCandidate(prev.textContent);
          if (cand) return cand;
          prev = prev.previousElementSibling;
        }
        const parentEl = node.parentElement;
        if (parentEl) {
          const parentCand = cleanExtractedLocationCandidate(parentEl.textContent);
          if (parentCand) return parentCand;
          const grandParent = parentEl.parentElement;
          if (grandParent) {
            const gpCand = cleanExtractedLocationCandidate(grandParent.textContent);
            if (gpCand) return gpCand;
          }
        }
      }
    }

    // Capa 3: Enlaces explícitos de ciudad / destino dentro de la tarjeta
    const cityLink = card.querySelector('a[href*="/city/"], a[data-testid*="location"]');
    if (cityLink) {
      const cand = cleanExtractedLocationCandidate(cityLink.textContent);
      if (cand) return cand;
    }

    // Capa 4: Cruce inteligente con zonas ya conocidas del catálogo/reglas (excluyendo la zona actual buscada)
    const knownZones = getKnownCatalogZoneNames("", "").filter(z => normalizeFold(z) !== curNorm);
    if (knownZones.length > 0) {
      knownZones.sort((a, b) => b.length - a.length);
      const cardTextNorm = normalizeFold(String(card.innerText || "").slice(0, 600));
      for (const kz of knownZones) {
        const kn = normalizeFold(kz);
        if (kn.length >= 3 && new RegExp(`(?:^|[^a-z0-9])${kn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?:$|[^a-z0-9])`, "i").test(cardTextNorm)) {
          return kz;
        }
      }
    }

    return "";
  }

  function matchesUserBrandPattern(titleRaw) {
    const patterns = Array.isArray(catalogState.brandPatterns) ? catalogState.brandPatterns : [];
    if (patterns.length === 0 || !titleRaw) return null;
    const normTitle = normalizeFold(titleRaw);
    for (const pat of patterns) {
      const np = normalizeFold(pat);
      if (np.length >= 2 && normTitle.includes(np)) return pat;
    }
    return null;
  }

  function getKnownCatalogZoneNames(detectedLoc, currentSearchZone) {
    const seen = new Set();
    const out = [];
    const addZ = (z) => {
      const clean = String(z || "").replace(/\s+/g, " ").trim();
      if (!clean) return;
      const k = normalizeFold(clean);
      if (!k || k === "general" || seen.has(k)) return;
      seen.add(k);
      out.push(clean);
    };
    addZ(detectedLoc);
    (catalogState.items || []).forEach(it => addZ(it.zone));
    Object.values(catalogState.zoneRules || {}).forEach(zr => addZ(zr?.zone));
    addZ(currentSearchZone);
    return out;
  }

  function syncTaggingFloatingBar() {
    const existing = document.getElementById(TAGGING_FLOAT_BAR_ID);
    if (!catalogState.taggingModeEnabled) {
      if (existing) existing.remove();
      return;
    }
    if (existing) { existing.classList.toggle("brp-no-anim", !contentAnimationsEnabled); return; }
    if (!document.body) return;

    const bar = document.createElement("div");
    bar.id = TAGGING_FLOAT_BAR_ID;
    bar.classList.toggle("brp-no-anim", !contentAnimationsEnabled);
    bar.setAttribute("role", "status");

    const lbl = document.createElement("span");
    lbl.textContent = contentUiLang === "en"
      ? "🏷️ Mark my listings active"
      : "🏷️ Marcar propios activo";

    const btnDone = document.createElement("button");
    btnDone.type = "button";
    btnDone.className = "brp-tagging-finish-btn";
    btnDone.textContent = contentUiLang === "en" ? "✓ Finish" : "✓ Finalizar";
    btnDone.title = contentUiLang === "en"
      ? "Turn off Mark my listings mode without opening the popup"
      : "Desactivar Marcar propios sin abrir el Popup";
    btnDone.addEventListener("click", async (e) => {
      e.preventDefault();
      e.stopPropagation();
      btnDone.disabled = true;
      await browser.runtime.sendMessage({ action: "disableTaggingMode" }).catch(() => {});
      bar.remove();
    });

    bar.append(lbl, btnDone);
    document.body.appendChild(bar);
  }

  function mountOutsideZonePicker(container, cardInfo, pageParams, onDone) {
    container.replaceChildren();
    const pickerWrap = document.createElement("span");
    pickerWrap.className = contentAnimationsEnabled ? "brp-zone-picker-wrap" : "brp-zone-picker-wrap brp-no-anim";

    const curZone = resolveCurrentZoneName(pageParams);
    const detectedLoc = String(cardInfo.detectedLocation || "").trim();
    const zoneChoices = getKnownCatalogZoneNames(detectedLoc, curZone);

    const sel = document.createElement("select");
    sel.className = "brp-zone-picker-select";
    sel.title = contentUiLang === "en" ? "Select target zone for this property" : "Elige la zona real de este alojamiento";
    zoneChoices.forEach(z => {
      const opt = document.createElement("option");
      opt.value = z;
      opt.textContent = (detectedLoc && normalizeFold(z) === normalizeFold(detectedLoc)) ? `📍 ${z}` : z;
      sel.appendChild(opt);
    });
    const otherOpt = document.createElement("option");
    otherOpt.value = "__CUSTOM__";
    otherOpt.textContent = contentUiLang === "en" ? "+ Other zone..." : "+ Otra zona...";
    sel.appendChild(otherOpt);
    if (detectedLoc) {
      const matchedOpt = zoneChoices.find(z => normalizeFold(z) === normalizeFold(detectedLoc));
      if (matchedOpt) sel.value = matchedOpt;
    }

    const customInp = document.createElement("input");
    customInp.type = "text";
    customInp.className = "brp-zone-picker-input";
    customInp.placeholder = contentUiLang === "en" ? "Zone name..." : "Nombre zona...";
    customInp.style.display = "none";
    sel.addEventListener("change", () => {
      const isOther = sel.value === "__CUSTOM__";
      customInp.style.display = isOther ? "inline-block" : "none";
      if (isOther) customInp.focus();
    });

    const handleCancel = (ev) => {
      if (ev) {
        ev.preventDefault();
        ev.stopPropagation();
      }
      if (typeof onDone === "function") onDone();
    };

    const btnSave = document.createElement("button");
    btnSave.type = "button";
    btnSave.className = "brp-tag-btn";
    btnSave.textContent = contentUiLang === "en" ? "💾 Save" : "💾 Guardar";
    btnSave.addEventListener("click", async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const chosenZone = sel.value === "__CUSTOM__"
        ? String(customInp.value || "").trim()
        : sel.value;
      const finalZone = chosenZone || detectedLoc || curZone;
      btnSave.disabled = true;
      await browser.runtime.sendMessage({
        action: "catalogQuickUpsert",
        item: {
          zone: finalZone,
          destId: normalizeFold(finalZone) === normalizeFold(curZone) ? (pageParams.destId || "") : "",
          name: sanitizePropertyTitle(cardInfo.titleRaw),
          slug: cardInfo.slug,
          color: sanitizeHex(catalogState.defaultColor, DEFAULT_HL_COLOR),
          minRatePax2: 50,
          maxPax: (Number.isInteger(pageParams.adults) && pageParams.adults >= 1 && pageParams.adults <= 30) ? pageParams.adults : null
        }
      }).catch(() => {});
      if (typeof onDone === "function") onDone();
    });

    // Botón visible de cancelación (.brp-tag-btn.brp-tag-remove) + soporte tecla Escape
    const btnCancel = document.createElement("button");
    btnCancel.type = "button";
    btnCancel.className = "brp-tag-btn brp-tag-remove";
    btnCancel.textContent = contentUiLang === "en" ? "✖ Cancel" : "✖ Cancelar";
    btnCancel.title = contentUiLang === "en" ? "Cancel without adding (Esc)" : "Cancelar sin añadir (Esc)";
    btnCancel.addEventListener("click", handleCancel);

    [sel, customInp].forEach(el => {
      el.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape") {
          handleCancel(ev);
        } else if (ev.key === "Enter" && el === customInp) {
          ev.preventDefault();
          ev.stopPropagation();
          btnSave.click();
        }
      });
    });

    pickerWrap.append(sel, customInp, btnSave, btnCancel);
    container.appendChild(pickerWrap);
    sel.focus();
  }

  function getActiveBrandPatternForEntry(entry) {
    if (!entry || !entry.titleRaw) return null;
    const matchedPat = matchesUserBrandPattern(entry.titleRaw);
    if (!matchedPat) return null;
    const cardDismissKey = entry.slug || normalizeFold(entry.titleRaw);
    if (cardDismissKey && dismissedPatternCardKeys.has(cardDismissKey)) return null;
    return matchedPat;
  }

  function buildInlineBrandPatternControls(entry, matchedPat, pageParams, onDismissed = null) {
    const { titleRaw, slug, isOutsideSearchZone, detectedLocation } = entry;
    const cardDismissKey = slug || normalizeFold(titleRaw);
    const patHex = sanitizeHex(catalogState.patternSuggestionColor, DEFAULT_PATTERN_COLOR);
    const patFg = getContrastText(patHex);

    const wrap = document.createElement("span");
    wrap.className = "brp-inline-pat-wrap";
    wrap.style.setProperty("--brp-pat-hl", patHex);
    wrap.style.setProperty("--brp-pat-fg", patFg);

    const pill = document.createElement("span");
    pill.className = "brp-pattern-pill brp-inline-pat-pill";
    const locSuffix = (isOutsideSearchZone && detectedLocation) ? ` · 📍 ${detectedLocation}` : "";
    pill.textContent = contentUiLang === "en"
      ? `💡 Possible own (${matchedPat})${locSuffix}`
      : `💡 Posible propio (${matchedPat})${locSuffix}`;

    const actionsWrap = document.createElement("span");
    actionsWrap.className = "brp-inline-pat-actions";

    const renderBtns = () => {
      actionsWrap.replaceChildren();
      const btnAdd = document.createElement("button");
      btnAdd.type = "button";
      btnAdd.className = "brp-tag-btn brp-inline-pat-add";
      btnAdd.textContent = contentUiLang === "en" ? "☆ Add" : "☆ Añadir";
      btnAdd.title = contentUiLang === "en" ? "Add as own property" : "Añadir como alojamiento propio";
      btnAdd.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isOutsideSearchZone) {
          mountOutsideZonePicker(actionsWrap, { titleRaw, slug, isOutsideSearchZone, detectedLocation }, pageParams, renderBtns);
          return;
        }
        btnAdd.disabled = true;
        const zone = resolveCurrentZoneName(pageParams);
        await browser.runtime.sendMessage({
          action: "catalogQuickUpsert",
          item: {
            zone,
            destId: pageParams.destId || "",
            name: sanitizePropertyTitle(titleRaw),
            slug,
            color: sanitizeHex(catalogState.defaultColor, DEFAULT_HL_COLOR),
            minRatePax2: 50,
            maxPax: (Number.isInteger(pageParams.adults) && pageParams.adults >= 1 && pageParams.adults <= 30) ? pageParams.adults : null
          }
        }).catch(() => {});
      });

      const btnDismiss = document.createElement("button");
      btnDismiss.type = "button";
      btnDismiss.className = "brp-pattern-dismiss-btn brp-inline-pat-dismiss";
      btnDismiss.textContent = "✕";
      btnDismiss.title = contentUiLang === "en"
        ? "Dismiss suggestion on this view"
        : "Descartar sugerencia en esta vista";
      btnDismiss.setAttribute("aria-label", btnDismiss.title);
      btnDismiss.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (cardDismissKey) dismissedPatternCardKeys.add(cardDismissKey);
        if (typeof onDismissed === "function") onDismissed();
      });

      actionsWrap.append(btnAdd, btnDismiss);
    };
    renderBtns();

    wrap.append(pill, actionsWrap);
    return wrap;
  }

  function buildRefCompTelemetry(refComp, nights, appliedMargin, marginMode2N) {
    if (!refComp) {
      return {
        refCompKey: "",
        refCompName: "",
        refCompPriceVal: null,
        refCompPricePerNight: null,
        appliedMargin: Number.isFinite(Number(appliedMargin)) ? Number(appliedMargin) : null,
        marginMode2N: marginMode2N === "per_stay" ? "per_stay" : "per_night",
        usedOriginalPrice: false,
        isNearbyRef: false,
        nearbyDistanceKm: null,
        nearbyRadiusKm: null,
        nearbyPoolSize: 0
      };
    }
    const cleanName = sanitizePropertyTitle(refComp.titleRaw || "");
    const cleanSlug = normalizeFold(refComp.slug || "");
    const refCompKey = cleanSlug || normalizeFold(cleanName);
    const nStay = Math.max(1, Number(nights) || 1);
    const refCompPriceVal = Number.isFinite(refComp.priceVal) ? roundMoney(refComp.priceVal) : null;
    const refCompPricePerNight = refCompPriceVal !== null
      ? (nStay >= 2 ? Math.floor(refCompPriceVal / nStay) : roundCopyInt(refCompPriceVal))
      : null;
    return {
      refCompKey,
      refCompName: cleanName,
      refCompPriceVal,
      refCompPricePerNight,
      appliedMargin: Number.isFinite(Number(appliedMargin)) ? Number(appliedMargin) : null,
      marginMode2N: marginMode2N === "per_stay" ? "per_stay" : "per_night",
      usedOriginalPrice: Boolean(refComp.usedOriginalPrice),
      isNearbyRef: Boolean(refComp.isNearbyRef),
      nearbyDistanceKm: Number.isFinite(Number(refComp.nearbyDistanceKm)) ? Number(refComp.nearbyDistanceKm) : null,
      nearbyRadiusKm: Number.isFinite(Number(refComp.nearbyRadiusKm)) ? Number(refComp.nearbyRadiusKm) : null,
      nearbyPoolSize: Number.isInteger(Number(refComp.nearbyPoolSize)) ? Number(refComp.nearbyPoolSize) : 0
    };
  }

  function renderPatternSuggestionRibbon(entry, matchedPat, pageParams) {
    const { card, titleRaw, slug, isOutsideSearchZone, detectedLocation } = entry;
    const cardDismissKey = slug || normalizeFold(titleRaw);
    if (cardDismissKey && dismissedPatternCardKeys.has(cardDismissKey)) {
      const oldRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
      if (oldRibbon) oldRibbon.remove();
      return;
    }

    const patHex = sanitizeHex(catalogState.patternSuggestionColor, DEFAULT_PATTERN_COLOR);
    const patFg = getContrastText(patHex);
    const ribbonSig = `PAT|${matchedPat}|${isOutsideSearchZone ? 1 : 0}|${detectedLocation || ""}|C:${patHex}|${contentUiLang}`;
    const existingRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
    if (existingRibbon && existingRibbon.getAttribute(RIBBON_ATTR) === ribbonSig) {
      return;
    }
    if (existingRibbon) existingRibbon.remove();

    const ribbon = document.createElement("div");
    ribbon.className = "brp-top-ribbon brp-ribbon-pattern";
    ribbon.style.setProperty("--brp-pat-hl", patHex);
    ribbon.style.setProperty("--brp-pat-fg", patFg);
    ribbon.setAttribute(RIBBON_ATTR, ribbonSig);

    const leftGroup = document.createElement("div");
    leftGroup.className = "brp-ribbon-group";
    const pill = document.createElement("span");
    pill.className = "brp-pattern-pill";
    const locSuffix = (isOutsideSearchZone && detectedLocation) ? ` · 📍 ${detectedLocation}` : "";
    pill.textContent = contentUiLang === "en"
      ? `💡 Possible own (${matchedPat})${locSuffix}`
      : `💡 Posible propio (${matchedPat})${locSuffix}`;
    leftGroup.appendChild(pill);

    const rightGroup = document.createElement("div");
    rightGroup.className = "brp-ribbon-group";

    const renderAddBtn = () => {
      rightGroup.replaceChildren();
      const btnAdd = document.createElement("button");
      btnAdd.type = "button";
      btnAdd.className = "brp-tag-btn";
      btnAdd.textContent = contentUiLang === "en" ? "☆ Add to Own" : "☆ Añadir Propio";
      btnAdd.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (isOutsideSearchZone) {
          mountOutsideZonePicker(rightGroup, { titleRaw, slug, isOutsideSearchZone, detectedLocation }, pageParams, renderAddBtn);
          return;
        }
        btnAdd.disabled = true;
        const zone = resolveCurrentZoneName(pageParams);
        await browser.runtime.sendMessage({
          action: "catalogQuickUpsert",
          item: {
            zone,
            destId: pageParams.destId || "",
            name: sanitizePropertyTitle(titleRaw),
            slug,
            color: sanitizeHex(catalogState.defaultColor, DEFAULT_HL_COLOR),
            minRatePax2: 50,
            maxPax: (Number.isInteger(pageParams.adults) && pageParams.adults >= 1 && pageParams.adults <= 30) ? pageParams.adults : null
          }
        }).catch(() => {});
      });

      const btnDismiss = document.createElement("button");
      btnDismiss.type = "button";
      btnDismiss.className = "brp-pattern-dismiss-btn";
      btnDismiss.textContent = "🚫";
      btnDismiss.title = contentUiLang === "en"
        ? "Dismiss false positive on this page"
        : "Descartar falso positivo en esta vista";
      btnDismiss.setAttribute("aria-label", btnDismiss.title);
      btnDismiss.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (cardDismissKey) dismissedPatternCardKeys.add(cardDismissKey);
        ribbon.remove();
      });

      rightGroup.append(btnAdd, btnDismiss);
    };
    renderAddBtn();

    ribbon.append(leftGroup, rightGroup);
    card.insertBefore(ribbon, card.firstChild);
  }

  function findIgnoredCompetitorForCard(titleNorm, slug, pageParams) {
    const list = Array.isArray(catalogState.ignoredCompetitors) ? catalogState.ignoredCompetitors : [];
    if (list.length === 0) return null;
    const curZoneNorm = normalizeFold(resolveCurrentZoneName(pageParams));
    const cleanSlug = normalizeFold(slug || "");
    const cleanTitle = normalizeFold(titleNorm || "");
    for (const it of list) {
      if (!it) continue;
      const itemZoneNorm = normalizeFold(it.zone || "");
      if (itemZoneNorm && curZoneNorm && itemZoneNorm !== curZoneNorm) continue;
      const itSlug = normalizeFold(it.slug || "");
      const itName = normalizeFold(it.name || "");
      if (cleanSlug && itSlug && cleanSlug === itSlug) return it;
      if (cleanTitle && itName && cleanTitle === itName) return it;
    }
    return null;
  }

  function createQuickIgnoreCompetitorBtn(entry, pageParams, compactIconOnly = false) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "brp-mini-ignore-btn";
    btn.textContent = compactIconOnly
      ? "🚫"
      : (contentUiLang === "en" ? "🚫 Ignore" : "🚫 Ignorar");
    btn.title = contentUiLang === "en"
      ? "Ignore this competitor in this zone (excluded from price calculation)"
      : "Ignorar este alojamiento en esta zona (excluido del cálculo de precios)";
    btn.setAttribute("aria-label", btn.title);
    btn.addEventListener("click", async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      btn.disabled = true;
      const zone = resolveCurrentZoneName(pageParams);
      const cleanName = sanitizePropertyTitle(entry.titleRaw || "");
      const r = await browser.runtime.sendMessage({
        action: "catalogQuickToggleIgnoreCompetitor",
        item: { zone, name: cleanName, slug: entry.slug || "" }
      }).catch(() => null);
      if (r && r.ok) {
        showBookingHudToast({
          kind: "info",
          title: contentUiLang === "en" ? `🚫 Ignored in ${zone}` : `🚫 Ignorado en ${zone}`,
          detail: cleanName || entry.slug || "",
          durationMs: 3000
        });
        refreshFromStorageAndPaint(false);
      } else {
        btn.disabled = false;
      }
    });
    return btn;
  }

  function buildTagControlsNode(cardInfo, matchedItem, pageParams) {
    const wrap = document.createElement("div");
    wrap.className = "brp-tag-controls";

    if (!matchedItem) {
      const btnMark = document.createElement("button");
      btnMark.type = "button";
      btnMark.className = "brp-tag-btn";
      btnMark.textContent = getMsg("btnMarkOwnCard", "☆ Marcar Propio");
      btnMark.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (cardInfo.isOutsideSearchZone) {
          mountOutsideZonePicker(wrap, cardInfo, pageParams, () => {
            wrap.replaceChildren(btnMark);
          });
          return;
        }
        btnMark.disabled = true;
        const zone = resolveCurrentZoneName(pageParams);
        await browser.runtime.sendMessage({
          action: "catalogQuickUpsert",
          item: {
            zone,
            destId: pageParams.destId || "",
            name: sanitizePropertyTitle(cardInfo.titleRaw),
            slug: cardInfo.slug,
            color: sanitizeHex(catalogState.defaultColor, DEFAULT_HL_COLOR),
            minRatePax2: 50,
            maxPax: (Number.isInteger(pageParams.adults) && pageParams.adults >= 1 && pageParams.adults <= 30) ? pageParams.adults : null
          }
        }).catch(() => {});
      });
      wrap.appendChild(btnMark);
      if (!cardInfo.isOutsideSearchZone) {
        const btnIgn = createQuickIgnoreCompetitorBtn({ titleRaw: cardInfo.titleRaw, slug: cardInfo.slug }, pageParams, false);
        wrap.appendChild(btnIgn);
      }
    } else {
      const activeHex = sanitizeHex(matchedItem.color, DEFAULT_HL_COLOR);
      PALETTE.forEach(hex => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.className = `brp-tag-swatch ${hex === activeHex ? "brp-swatch-active" : ""}`;
        sw.style.backgroundColor = hex;
        sw.title = hex;
        sw.setAttribute("aria-label", `Color ${hex}`);
        sw.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          await browser.runtime.sendMessage({
            action: "catalogQuickUpdateColor",
            itemId: matchedItem.id,
            color: hex
          }).catch(() => {});
        });
        wrap.appendChild(sw);
      });

      const btnRemove = document.createElement("button");
      btnRemove.type = "button";
      btnRemove.className = "brp-tag-btn brp-tag-remove";
      btnRemove.textContent = getMsg("btnUnmarkOwnCard", "✕ Quitar");
      btnRemove.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        btnRemove.disabled = true;
        await browser.runtime.sendMessage({
          action: "catalogQuickRemove",
          itemId: matchedItem.id
        }).catch(() => {});
      });
      wrap.appendChild(btnRemove);
    }

    return wrap;
  }

  function renderTopRibbonOnCard(entry, insight, pageParams) {
    const { card, matched, isCrossZone, titleRaw, slug } = entry;
    const showOwn = Boolean(matched && catalogState.highlightEnabled);
    const showTag = Boolean(catalogState.taggingModeEnabled);

    if (!showOwn && !showTag) {
      const old = card.querySelector(`[${RIBBON_ATTR}]`);
      if (old) old.remove();
      return;
    }

    const bgHex = matched ? sanitizeHex(matched.color, DEFAULT_HL_COLOR) : DEFAULT_HL_COLOR;
    const fgHex = getContrastText(bgHex);
    const isBelowMin = Boolean(insight && insight.floorCmp && insight.floorCmp.isBelowMin);
    const isLeader = Boolean(insight && insight.isLeader && !isBelowMin);
    const cfgCurr = insight ? insight.currency : normalizeCurrency(catalogState.currency);

    const sugSig = insight?.suggestion
      ? `${insight.suggestion.kind}:${insight.suggestion.prefixText}:${insight.suggestion.targetAmount ?? ""}:${insight.suggestion.perNightNote}:${insight.suggestion.suffixText}`
      : "";

    const ribbonSig = [
      showOwn ? `O:${matched.id}:${bgHex}:${isCrossZone ? 1 : 0}` : "O:0",
      showTag ? "T:1" : "T:0",
      insight?.visiblePos ?? "",
      isLeader ? "L:1" : "L:0",
      insight?.minTotal ?? "",
      insight?.usedPrevRef ? `${insight.prevAdults}:${insight.prevTotal}` : "",
      insight?.currency || "",
      insight?.currencyMismatch ? `M:${insight.pageCurrency}` : "M:0",
      isBelowMin ? insight.floorCmp.label : "F:OK",
      sugSig,
      insight?.refBadgeText || "",
      (matched && Number.isInteger(matched.maxPax) && pageParams.adults > matched.maxPax) ? `MPX:${matched.maxPax}->${pageParams.adults}` : "MPX:OK",
      contentUiLang
    ].join("|");

    const existingRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
    if (existingRibbon && existingRibbon.getAttribute(RIBBON_ATTR) === ribbonSig) {
      return;
    }
    if (existingRibbon) existingRibbon.remove();

    const ribbon = document.createElement("div");
    ribbon.className = showOwn ? "brp-top-ribbon brp-ribbon-3zone" : "brp-top-ribbon brp-ribbon-tag-only";
    ribbon.style.setProperty("--brp-ribbon-border", bgHex);
    ribbon.setAttribute(RIBBON_ATTR, ribbonSig);

    const leftZone = document.createElement("div");
    leftZone.className = "brp-ribbon-zone-left";

    const centerZone = document.createElement("div");
    centerZone.className = "brp-ribbon-zone-center";

    const rightZone = document.createElement("div");
    rightZone.className = "brp-ribbon-zone-right";

    if (showOwn) {
      // ZONA IZQUIERDA: Identidad compacta (⭐ #21 o ⭐ 🏆 #1) + Mín: 159€ + alerta solo si está bajo mínimo
      const originZone = String(matched.zone || "").trim();
      const zoneTag = isCrossZone && originZone && normalizeFold(originZone) !== "general"
        ? ` (${originZone})`
        : "";

      const ownPill = document.createElement("span");
      ownPill.className = `brp-own-pill${isLeader ? " brp-own-leader-ring" : ""}`;
      ownPill.style.setProperty("background-color", bgHex, "important");
      ownPill.style.setProperty("color", fgHex, "important");

      if (insight && catalogState.rankingEnabled && insight.visiblePos !== null) {
        ownPill.textContent = isLeader
          ? `⭐ 🏆 #${insight.visiblePos}${zoneTag}`
          : `⭐ #${insight.visiblePos}${zoneTag}`;
        ownPill.title = isLeader && insight.leaderLabel
          ? `${getMsg("badgeOwnProperty", "PROPIO")}${zoneTag} · ${insight.leaderLabel}`
          : `${getMsg("badgeOwnProperty", "PROPIO")}${zoneTag} · #${insight.visiblePos}`;
      } else {
        ownPill.textContent = `⭐${zoneTag}`;
        ownPill.title = `${getMsg("badgeOwnProperty", "PROPIO")}${zoneTag}`;
      }
      leftZone.appendChild(ownPill);

      if (insight && insight.minTotal !== null) {
        const minLbl = getMsg("badgeMinLabel", "Mín");
        const metaPill = document.createElement("span");
        metaPill.className = "brp-meta-pill";
        metaPill.textContent = `${minLbl}: ${formatMoney(insight.minTotal, cfgCurr)}`;
        const refDetail = insight.usedPrevRef && insight.prevAdults
          ? ` · ≥${insight.prevAdults}p: ${formatMoney(insight.prevTotal, cfgCurr)}`
          : "";
        metaPill.title = insight.nights === 1
          ? `${minLbl} ${insight.adults}p (1N): ${formatMoney(insight.minTotal, cfgCurr)}${refDetail}`
          : `${minLbl} ${insight.adults}p (${insight.nights}N): ${formatMoney(insight.minTotal, cfgCurr)} (${formatMoney(insight.validRate, cfgCurr)}/n)${refDetail}`;
        leftZone.appendChild(metaPill);
      }

      // Mostrar píldora de suelo SOLO cuando hay alerta de pérdida (bajo mínimo); ocultar +X€ positivo para despejar la barra
      if (isBelowMin && insight.floorCmp) {
        const floorPill = document.createElement("span");
        floorPill.className = "brp-floor-pill brp-floor-low";
        floorPill.textContent = insight.floorCmp.label;
        floorPill.title = insight.floorCmp.tooltip || insight.floorCmp.label;
        leftZone.appendChild(floorPill);
      }

      if (matched && Number.isInteger(matched.maxPax) && Number.isInteger(pageParams.adults) && pageParams.adults > matched.maxPax) {
        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "brp-maxpax-upgrade-btn";
        upBtn.textContent = getMsg("maxPaxUpgradePill", `⬆️ Máx ${matched.maxPax}p → ${pageParams.adults}p`, {
          cfg: matched.maxPax,
          obs: pageParams.adults
        });
        upBtn.title = getMsg("maxPaxUpgradeTitle", `Este alojamiento está configurado en ${matched.maxPax}p pero aparece visible en ${pageParams.adults}p. Clic para actualizar su capacidad máxima a ${pageParams.adults}p.`, {
          cfg: matched.maxPax,
          obs: pageParams.adults
        });
        upBtn.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          upBtn.disabled = true;
          await browser.runtime.sendMessage({
            action: "catalogQuickUpdateMaxPax",
            id: matched.id,
            maxPax: pageParams.adults
          }).catch(() => {});
        });
        leftZone.appendChild(upBtn);
      }

      // ZONA CENTRAL: Precio objetivo focalizado (+ desglose 2N) o aviso de discrepancia de divisa
      if (insight && insight.currencyMismatch) {
        const warnPill = document.createElement("span");
        warnPill.className = "brp-curr-warn-pill";
        warnPill.textContent = getMsg("currMismatchPill", `⚠️ Divisa ${insight.pageCurrency} ≠ ${cfgCurr} (en pausa)`, {
          page: insight.pageCurrency,
          cfg: cfgCurr
        });
        centerZone.appendChild(warnPill);
      } else if (insight && insight.suggestion) {
        const sug = insight.suggestion;
        const totalForCopy = (sug.targetAmount !== null && sug.targetAmount !== undefined)
          ? Number(sug.targetAmount)
          : (Number.isFinite(insight.ownPrice) ? Number(insight.ownPrice) : null);
        const perNightCopyVal = totalForCopy !== null && totalForCopy > 0
          ? ((insight.nights || 1) >= 2
              ? Math.floor(totalForCopy / insight.nights)
              : roundCopyInt(totalForCopy))
          : null;
        const perNightCopyStr = perNightCopyVal !== null ? formatCopyNumber(perNightCopyVal) : "";
        const canCopy = perNightCopyVal !== null && perNightCopyVal > 0;
        const unitLbl = insight.nights > 1 ? getMsg("badgePerNightUnit", "/n") : "";

        const sugPill = document.createElement(canCopy ? "button" : "span");
        if (canCopy) {
          sugPill.type = "button";
        }
        sugPill.className = `brp-suggest-pill brp-sug-${sug.kind}${canCopy ? " brp-sug-copyable" : ""}`;

        const renderSugChildren = () => {
          sugPill.replaceChildren();
          if (sug.prefixText) {
            const pre = document.createElement("span");
            pre.textContent = sug.prefixText;
            sugPill.appendChild(pre);
          }
          if (sug.targetAmount !== null && sug.targetAmount !== undefined) {
            const box = document.createElement("span");
            box.className = "brp-target-price-box";
            box.textContent = formatMoney(sug.targetAmount, cfgCurr);
            sugPill.appendChild(box);
          }
          if (sug.perNightNote) {
            const pn = document.createElement("span");
            pn.className = "brp-per-night-note";
            pn.textContent = sug.perNightNote;
            sugPill.appendChild(pn);
          }
          if (insight.cap1NHintText) {
            const capTagEl = document.createElement("span");
            capTagEl.className = "brp-cap-1n-tag";
            capTagEl.textContent = insight.cap1NHintText;
            sugPill.appendChild(capTagEl);
          }
          if (sug.suffixText) {
            const suf = document.createElement("span");
            suf.style.marginLeft = "3px";
            suf.textContent = sug.suffixText;
            sugPill.appendChild(suf);
          }
        };
        renderSugChildren();

        if (canCopy) {
          const copyTitle = getMsg("sugCopyPriceTitle", `Clic para copiar el precio recomendado (${perNightCopyVal}${unitLbl})`, {
            val: perNightCopyStr,
            unit: unitLbl
          });
          sugPill.title = copyTitle;
          sugPill.setAttribute("aria-label", copyTitle);
          let copyResetTimer = null;
          sugPill.addEventListener("click", async (e) => {
            e.preventDefault();
            e.stopPropagation();
            const ownPerNightInt = Number.isFinite(insight.ownPrice)
              ? roundCopyInt(insight.ownPrice / Math.max(1, insight.nights || 1))
              : null;
            const isUnchangedRate = Boolean(ownPerNightInt !== null && perNightCopyVal === ownPerNightInt);
            const useColorHtml = catalogState.copyHighlightUnchangedEnabled !== false;
            const useGreen = Boolean(useColorHtml && isUnchangedRate);
            const ok = await copyNumericTextToClipboard(perNightCopyStr, isUnchangedRate, useColorHtml);
            if (!ok) return;
            sugPill.classList.add("brp-sug-copied");
            sugPill.textContent = useGreen
              ? getMsg("sugCopiedGreenFeedback", `🟢 ${perNightCopyStr}${unitLbl} copiado`, { val: perNightCopyStr, unit: unitLbl })
              : getMsg("sugCopiedFeedback", `📋 ${perNightCopyStr}${unitLbl} copiado`, { val: perNightCopyStr, unit: unitLbl });
            if (copyResetTimer) clearTimeout(copyResetTimer);
            copyResetTimer = setTimeout(() => {
              sugPill.classList.remove("brp-sug-copied");
              renderSugChildren();
            }, 1400);
          });
        }
        centerZone.appendChild(sugPill);
      }

      // ZONA DERECHA: Competidor de referencia clicable (vs #10: 162€ ↗)
      if (insight && !insight.currencyMismatch && insight.refCompetitor && insight.refBadgeText) {
        const refComp = insight.refCompetitor;
        const refLink = document.createElement("button");
        refLink.type = "button";
        refLink.className = "brp-ref-link-pill";
        refLink.textContent = insight.refBadgeText;
        refLink.title = insight.refBadgeTitle || getMsg("sugJumpRefTitle", "Clic para ir al alojamiento competidor usado como referencia");
        refLink.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          jumpToReferenceCard(refComp.card);
        });
        rightZone.appendChild(refLink);
      }
    }

    if (showTag) {
      rightZone.appendChild(buildTagControlsNode({ titleRaw, slug, isOutsideSearchZone: entry.isOutsideSearchZone, detectedLocation: entry.detectedLocation }, matched, pageParams));
    }

    if (leftZone.childElementCount > 0) ribbon.appendChild(leftZone);
    if (centerZone.childElementCount > 0) ribbon.appendChild(centerZone);
    if (rightZone.childElementCount > 0) ribbon.appendChild(rightZone);

    card.insertBefore(ribbon, card.firstChild);
  }

  function getMatchedFlatCompMetaForEntry(entry, pageParams) {
    const fc = contentActiveFlatCompInfo;
    if (catalogState.smoothFlatCompetitorEnabled === false) return null;
    if (!fc || !fc.applied || !fc.refCompKey || !entry) return null;
    if (fc.checkin && pageParams?.checkin && fc.checkin !== pageParams.checkin) return null;
    if (fc.nights && pageParams?.nights && Number(fc.nights) !== Number(pageParams.nights)) return null;
    const entryKey = normalizeFold(entry.slug || "") || normalizeFold(sanitizePropertyTitle(entry.titleRaw || ""));
    if (!entryKey || entryKey !== normalizeFold(fc.refCompKey)) return null;
    const adults = Number.isInteger(pageParams?.adults) ? pageParams.adults : null;
    if (adults === null || !Array.isArray(fc.paxList) || !fc.paxList.includes(adults)) return null;
    const isSmoothedOnThisPax = Boolean(Array.isArray(fc.smoothedAdults) && fc.smoothedAdults.includes(adults));
    const smoothedPerNight = (fc.smoothedPricesByPax && Object.hasOwn(fc.smoothedPricesByPax, String(adults)))
      ? Number(fc.smoothedPricesByPax[String(adults)])
      : null;
    return {
      rangeLabel: String(fc.rangeLabel || ""),
      pricePerNight: Number.isFinite(Number(fc.pricePerNight)) ? Number(fc.pricePerNight) : null,
      isSmoothedOnThisPax,
      smoothedPerNight: Number.isFinite(smoothedPerNight) ? smoothedPerNight : null
    };
  }

  function renderReferenceCompetitorRibbon(entry, refMeta, pageParams, fallbackSuggestion = null, linkedOwnCards = null, flatMeta = null) {
    const { card, titleRaw, slug } = entry;
    const showTag = Boolean(catalogState.taggingModeEnabled);
    const isNearby = Boolean(refMeta.isNearbyRef);
    const refHex = isNearby ? "#4338ca" : sanitizeHex(catalogState.refCompetitorColor, DEFAULT_REF_COLOR);
    const refFg = getContrastText(refHex);
    const cfgCurr = normalizeCurrency(catalogState.currency, DEFAULT_CURRENCY);
    const refLbl = getMsg("badgeRefPrice", "REF. PRECIO");
    const taxLbl = getMsg("badgeTaxesShort", "imp.");
    const activeBaseVal = refMeta.usedOriginalPrice && Number.isFinite(refMeta.originalBasePrice)
      ? refMeta.originalBasePrice
      : refMeta.basePrice;
    const baseBreakdown = refMeta.hasExtraTaxes
      ? `${formatMoney(refMeta.priceVal, cfgCurr)} (${formatMoney(activeBaseVal, cfgCurr)} + ${formatMoney(refMeta.extraTaxesVal, cfgCurr)} ${taxLbl})`
      : formatMoney(refMeta.priceVal, cfgCurr);
    const priceBreakdown = refMeta.usedOriginalPrice
      ? `${baseBreakdown} (${getMsg("ribbonNoDiscountTag", "sin dto.")})`
      : baseBreakdown;

    const fbSig = fallbackSuggestion
      ? `FB:${fallbackSuggestion.targetAmount}:${fallbackSuggestion.perNightNote}`
      : "FB:0";
    const ownList = Array.isArray(linkedOwnCards) ? linkedOwnCards.filter(o => o && o.card) : [];
    const ownSig = ownList.map(o => o.visiblePos ?? "?").join(",");

    card.style.setProperty("--brp-ref-hl", refHex);
    card.style.setProperty("--brp-ref-fg", refFg);

    const matchedPat = getActiveBrandPatternForEntry(entry);
    const flatSig = flatMeta
      ? `${flatMeta.rangeLabel}:${flatMeta.isSmoothedOnThisPax ? 1 : 0}:${flatMeta.smoothedPerNight ?? ""}`
      : "";
    const origSig = `${refMeta.hasDiscount ? 1 : 0}:${refMeta.usedOriginalPrice ? 1 : 0}:${refMeta.originalPriceVal ?? ""}`;
    const nearbySig = isNearby ? `NB:${refMeta.nearbyDistanceKm ?? ""}:${refMeta.nearbyPoolSize ?? 0}` : "NB:0";
    const ribbonSig = `REF|${refMeta.visiblePos}|${priceBreakdown}|${fbSig}|OWN:${ownSig}|PAT:${matchedPat || ""}|FLAT:${flatSig}|ORIG:${origSig}|${nearbySig}|C:${refHex}|T:${showTag ? 1 : 0}|${contentUiLang}`;
    const existingRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
    if (existingRibbon && existingRibbon.getAttribute(RIBBON_ATTR) === ribbonSig) {
      return;
    }
    if (existingRibbon) existingRibbon.remove();

    const ribbon = document.createElement("div");
    ribbon.className = `brp-top-ribbon brp-ribbon-ref brp-ribbon-3zone${isNearby ? " brp-ribbon-nearby" : ""}`;
    ribbon.style.setProperty("--brp-ref-hl", refHex);
    ribbon.style.setProperty("--brp-ref-fg", refFg);
    ribbon.setAttribute(RIBBON_ATTR, ribbonSig);

    // ZONA IZQUIERDA: Etiqueta 🎯 REF. PRECIO (o 📍 REF. CERCANA) + importe del competidor
    const leftZone = document.createElement("div");
    leftZone.className = "brp-ribbon-zone-left";

    const refPill = document.createElement("span");
    refPill.className = "brp-ref-pill";
    if (isNearby) {
      const kmTxt = formatDecimalNumberString(refMeta.nearbyDistanceKm ?? 0, catalogState.decimalSeparator, contentUiLang);
      refPill.textContent = `📍 ${getMsg("ribbonNearbyRefLabel", `REF. CERCANA (${kmTxt} km)`, { km: kmTxt })}`;
      if (refMeta.isAtypicalNearby) {
        refPill.title = getMsg("ribbonNearbyAtypicalTitle", "Pocas opciones cercanas; precio sensiblemente superior a la referencia reciente.");
      }
    } else {
      refPill.textContent = `🎯 ${refLbl} · #${refMeta.visiblePos}`;
    }
    leftZone.appendChild(refPill);

    const pricePill = document.createElement("span");
    pricePill.className = "brp-ref-price-pill";
    pricePill.textContent = priceBreakdown;
    leftZone.appendChild(pricePill);

    if (refMeta.hasDiscount && Number.isFinite(refMeta.originalPriceVal) && Number.isFinite(refMeta.discountedPriceVal)) {
      const toggleOrigBtn = document.createElement("button");
      toggleOrigBtn.type = "button";
      toggleOrigBtn.className = `brp-orig-price-toggle-btn${refMeta.usedOriginalPrice ? " is-active" : ""}`;
      const origFmt = formatMoney(refMeta.originalPriceVal, cfgCurr);
      const discFmt = formatMoney(refMeta.discountedPriceVal, cfgCurr);
      toggleOrigBtn.textContent = refMeta.usedOriginalPrice
        ? `🏷️ ${getMsg("ribbonBtnUseDiscounted", `Usar con dto. (${discFmt})`, { price: discFmt })}`
        : `🏷️ ${getMsg("ribbonBtnUseNoDiscount", `Usar sin dto. (${origFmt})`, { price: origFmt })}`;
      toggleOrigBtn.title = getMsg(
        "ribbonBtnOrigPriceTitle",
        "Alterna en toda esta zona si se usa el precio original tachado o el precio con descuento de Booking.com"
      );
      toggleOrigBtn.addEventListener("click", async (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        toggleOrigBtn.disabled = true;
        const zName = resolveCurrentZoneName(pageParams);
        const res = await browser.runtime.sendMessage({
          action: "catalogQuickToggleOriginalPrice",
          zoneName: zName
        }).catch(() => null);
        if (res && res.ok) {
          refreshFromStorageAndPaint(false);
        } else {
          toggleOrigBtn.disabled = false;
        }
      });
      leftZone.appendChild(toggleOrigBtn);
    }

    if (flatMeta) {
      const flatPill = document.createElement("span");
      flatPill.className = "brp-flat-comp-pill";
      const sugRateSuffix = (flatMeta.isSmoothedOnThisPax && Number.isFinite(flatMeta.smoothedPerNight))
        ? ` → ${formatMoney(flatMeta.smoothedPerNight, cfgCurr)}${getMsg("badgePerNightUnit", "/n")}`
        : "";
      flatPill.textContent = getMsg(
        "flatCompPillText",
        `🛡️ Tarifa plana (${flatMeta.rangeLabel} · -1${sugRateSuffix})`,
        { range: flatMeta.rangeLabel, rate: sugRateSuffix }
      );
      flatPill.title = getMsg(
        "flatCompPillTitle",
        "Este competidor mantiene el mismo precio en varios Pax. Se aplicó ajuste de seguridad (-1) para evitar una bajada excesiva."
      );
      leftZone.appendChild(flatPill);
    }

    // ZONA CENTRAL: Píldora interactiva Ref. sugerida centrada geométricamente (igual que tarjetas propias)
    const centerZone = document.createElement("div");
    centerZone.className = "brp-ribbon-zone-center";

    if (fallbackSuggestion && fallbackSuggestion.targetAmount !== null) {
      const nStay = Math.max(1, pageParams.nights || 1);
      const fbPerNight = nStay >= 2
        ? Math.floor(fallbackSuggestion.targetAmount / nStay)
        : roundCopyInt(fallbackSuggestion.targetAmount);
      const fbPerNightStr = fbPerNight !== null ? formatCopyNumber(fbPerNight) : "";
      const fbUnit = nStay > 1 ? getMsg("badgePerNightUnit", "/n") : "";
      const sugPill = document.createElement("button");
      sugPill.type = "button";
      sugPill.className = "brp-ref-sug-pill brp-sug-copyable";
      const renderFbChildren = () => {
        sugPill.replaceChildren();
        const lbl = document.createElement("span");
        lbl.textContent = getMsg("refSuggestedLabel", "Ref. sugerida:");
        const box = document.createElement("span");
        box.className = "brp-target-price-box";
        box.textContent = formatMoney(fallbackSuggestion.targetAmount, cfgCurr);
        sugPill.append(lbl, box);
        if (fallbackSuggestion.perNightNote) {
          const pn = document.createElement("span");
          pn.className = "brp-per-night-note";
          pn.textContent = fallbackSuggestion.perNightNote;
          sugPill.appendChild(pn);
        }
        if (fallbackSuggestion.cap1NHintText) {
          const capTagEl = document.createElement("span");
          capTagEl.className = "brp-cap-1n-tag";
          capTagEl.textContent = fallbackSuggestion.cap1NHintText;
          sugPill.appendChild(capTagEl);
        }
      };
      renderFbChildren();
      const fbTitle = getMsg("sugCopyPriceTitle", `Clic para copiar el precio recomendado (${fbPerNightStr}${fbUnit})`, {
        val: fbPerNightStr,
        unit: fbUnit
      });
      sugPill.title = fbTitle;
      sugPill.setAttribute("aria-label", fbTitle);
      let fbTimer = null;
      sugPill.addEventListener("click", async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const ok = await copyNumericTextToClipboard(fbPerNightStr, false, catalogState.copyHighlightUnchangedEnabled !== false);
        if (!ok) return;
        sugPill.classList.add("brp-sug-copied");
        sugPill.textContent = getMsg("sugCopiedFeedback", `📋 ${fbPerNightStr}${fbUnit} copiado`, {
          val: fbPerNightStr,
          unit: fbUnit
        });
        if (fbTimer) clearTimeout(fbTimer);
        fbTimer = setTimeout(() => {
          sugPill.classList.remove("brp-sug-copied");
          renderFbChildren();
        }, 1400);
      });
      centerZone.appendChild(sugPill);
    }

    // ZONA DERECHA: Botón ⭐ Ir a propio + controles de marcado (presente siempre para equilibrar el centro)
    const rightZone = document.createElement("div");
    rightZone.className = "brp-ribbon-zone-right";

    if (ownList.length > 0) {
      let cycleIdx = 0;
      const btnJumpOwn = document.createElement("button");
      btnJumpOwn.type = "button";
      btnJumpOwn.className = "brp-ref-jump-own-btn";
      const firstPos = ownList[0].visiblePos ?? "?";
      btnJumpOwn.textContent = ownList.length === 1
        ? getMsg("refJumpOwnSingle", `⭐ Ir a propio (#${firstPos})`, { pos: firstPos })
        : getMsg("refJumpOwnMulti", `⭐ Ir a propios (#${firstPos})`, { pos: firstPos });
      btnJumpOwn.title = getMsg("refJumpOwnTitle", "Clic para ir a tu alojamiento propio (si hay varios, alterna entre ellos)");
      btnJumpOwn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        const target = ownList[cycleIdx % ownList.length];
        if (target && target.card) {
          jumpToOwnCard(target.card);
        }
        cycleIdx = (cycleIdx + 1) % ownList.length;
        if (ownList.length > 1) {
          const nextPos = ownList[cycleIdx].visiblePos ?? "?";
          btnJumpOwn.textContent = getMsg("refJumpOwnMulti", `⭐ Ir a propios (#${nextPos})`, { pos: nextPos });
        }
      });
      rightZone.appendChild(btnJumpOwn);
    }

    if (matchedPat) {
      rightZone.appendChild(buildInlineBrandPatternControls(entry, matchedPat, pageParams, () => scheduleScan(10)));
    }
    if (!showTag && (!entry.isOutsideSearchZone || isNearby)) {
      rightZone.appendChild(createQuickIgnoreCompetitorBtn(entry, pageParams, false));
    }
    if (showTag) {
      rightZone.appendChild(buildTagControlsNode({ titleRaw, slug, isOutsideSearchZone: entry.isOutsideSearchZone, detectedLocation: entry.detectedLocation }, null, pageParams));
    }

    ribbon.append(leftZone, centerZone, rightZone);

    card.insertBefore(ribbon, card.firstChild);
  }

  function renderDiscardedCompetitorRibbon(entry, discardInfo, pageParams) {
    const { card, titleRaw, slug } = entry;
    const showTag = Boolean(catalogState.taggingModeEnabled);
    const ribbonSig = `IGN|${discardInfo.kind}|${discardInfo.label}|T:${showTag ? 1 : 0}|${contentUiLang}`;
    const existingRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
    if (existingRibbon && existingRibbon.getAttribute(RIBBON_ATTR) === ribbonSig) {
      return;
    }
    if (existingRibbon) existingRibbon.remove();

    const ribbon = document.createElement("div");
    ribbon.className = `brp-top-ribbon brp-ribbon-ignored ${discardInfo.kind === "loss" ? "is-loss" : "is-quality"}`;
    ribbon.setAttribute(RIBBON_ATTR, ribbonSig);

    const leftGroup = document.createElement("div");
    leftGroup.className = "brp-ribbon-group";

    const pill = document.createElement("span");
    pill.className = `brp-ignored-pill ${discardInfo.kind === "loss" ? "is-loss" : ""}`;
    pill.textContent = discardInfo.label;
    leftGroup.appendChild(pill);
    ribbon.appendChild(leftGroup);

    if (showTag) {
      const rightGroup = document.createElement("div");
      rightGroup.className = "brp-ribbon-group";
      rightGroup.appendChild(buildTagControlsNode({ titleRaw, slug }, null, pageParams));
      ribbon.appendChild(rightGroup);
    }

    card.insertBefore(ribbon, card.firstChild);
  }

  function renderAvailabilityAndCurrencyBanner(bannerData) {
    const existing = document.getElementById(AVAIL_BANNER_ID);
    const {
      currencyMismatch,
      pageCurrency,
      configuredCurrency,
      minLosNames,
      soldOutNames,
      notInTopNames,
      loadedCount,
      nights,
      jumpRefComp,
      domBreakageSuspected,
      noDatesSelected,
      suggestedOwnCandidates,
      pageParamsBanner,
      rawCardsCount
    } = bannerData;

    const showAvail = Boolean(catalogState.highlightEnabled && catalogState.availabilityAlertsEnabled);
    // En vista 2N no mostrar el banner superior por MinLOS (los alojamientos propios sí están disponibles en 2N; se muestra píldora discreta en la tarjeta)
    const bannerMinLosNames = nights === 1 ? minLosNames : [];
    const sugOwnList = (catalogState.suggestedOwnAlertsEnabled !== false && Array.isArray(suggestedOwnCandidates)) ? suggestedOwnCandidates : [];
    const hasAvailAlerts = showAvail && !domBreakageSuspected && (bannerMinLosNames.length > 0 || soldOutNames.length > 0 || notInTopNames.length > 0);
    const hasRows = Boolean(domBreakageSuspected || noDatesSelected || currencyMismatch || hasAvailAlerts || sugOwnList.length > 0);

    if (!hasRows) {
      if (existing) existing.remove();
      return;
    }

    const sig = [
      domBreakageSuspected ? `DOM:${rawCardsCount}` : "DOM:0",
      noDatesSelected ? "ND:1" : "ND:0",
      currencyMismatch ? `C:${pageCurrency}:${configuredCurrency}` : "C:0",
      showAvail ? `ML:${bannerMinLosNames.join(",")}|SO:${soldOutNames.join(",")}|T:${notInTopNames.join(",")}|L:${loadedCount}|N:${nights}` : "A:0",
      sugOwnList.length > 0 ? `SOwn:${sugOwnList.map(c => c.cleanKey).join(",")}` : "SOwn:0",
      jumpRefComp ? `JR:${jumpRefComp.visiblePos}` : "JR:0",
      contentUiLang
    ].join("|");

    if (dismissedBannerSig === sig) {
      if (existing) existing.remove();
      return;
    }
    if (existing && existing.getAttribute("data-brp-avail-sig") === sig) {
      return;
    }
    if (existing) existing.remove();

    const firstCard = document.querySelector(CARD_SELECTORS);
    const anchorParent = firstCard && firstCard.parentElement ? firstCard.parentElement : null;
    if (!anchorParent) return;

    const banner = document.createElement("div");
    banner.id = AVAIL_BANNER_ID;
    banner.className = "brp-avail-banner";
    if (domBreakageSuspected || currencyMismatch) banner.classList.add("brp-avail-has-curr");
    else if (bannerMinLosNames.length > 0) banner.classList.add("brp-avail-has-minlos");
    banner.setAttribute("role", "status");
    banner.setAttribute("data-brp-avail-sig", sig);

    const rowsWrap = document.createElement("div");
    rowsWrap.className = "brp-avail-rows";

    if (noDatesSelected && !currencyMismatch) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-nodates";
      badge.textContent = getMsg("noDatesSelectedBadge", "ℹ️ Sin fechas seleccionadas");
      const desc = document.createElement("span");
      desc.className = "brp-avail-names";
      desc.textContent = getMsg("noDatesSelectedDesc", "Elige fecha de entrada y salida para ver precios y sugerencias.");
      row.append(badge, desc);
      rowsWrap.appendChild(row);
    }

    if (domBreakageSuspected) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-curr";
      badge.textContent = getMsg("csDomBreakageWarnTitle", "⚠️ Booking.com cambió su diseño o no muestra precios");
      const desc = document.createElement("span");
      desc.className = "brp-avail-names";
      desc.textContent = getMsg(
        "csDomBreakageWarnDesc",
        `Vemos ${rawCardsCount} alojamientos en pantalla, pero 0 precios legibles. Es posible que Booking esté cargando, tenga un bloqueo o haya cambiado su diseño (no necesariamente están agotados). Recarga la pestaña o abre el diagnóstico.`,
        { cards: rawCardsCount }
      );
      const reloadBtn = document.createElement("button");
      reloadBtn.type = "button";
      reloadBtn.className = "brp-avail-jump-btn";
      reloadBtn.textContent = getMsg("csDomBreakageReloadBtn", "🔄 Recargar pestaña");
      reloadBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.location.reload();
      });
      row.append(badge, desc, reloadBtn);
      rowsWrap.appendChild(row);
    }

    if (currencyMismatch) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-curr";
      badge.textContent = getMsg("currMismatchBannerBadge", `⚠️ Divisa Booking (${pageCurrency}) ≠ Configurada (${configuredCurrency})`, {
        page: pageCurrency,
        cfg: configuredCurrency
      });
      const desc = document.createElement("span");
      desc.className = "brp-avail-names";
      desc.textContent = getMsg("currMismatchBannerDesc", "Comparador de tarifa suelo y sugerencias en pausa para evitar cálculos erróneos.");
      row.append(badge, desc);
      rowsWrap.appendChild(row);
    }

    if (showAvail && bannerMinLosNames.length > 0) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-minlos";
      badge.textContent = getMsg("availMinLosBadge", "🔒 Restricción MinLOS (2N): no reservable por 1 noche · disponible en 2N");
      const names = document.createElement("span");
      names.className = "brp-avail-names";
      names.textContent = bannerMinLosNames.join(", ");
      row.append(badge, names);
      rowsWrap.appendChild(row);
    }

    if (showAvail && soldOutNames.length > 0) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-soldout";
      badge.textContent = nights === 1
        ? getMsg("availAbsent1NBadge", "🚫 Propio no mostrado (reservado o restricción de 2 noches / MinLOS)")
        : getMsg("availSoldOutBadge", "🚫 Sin disponibilidad (Sold Out)");
      const names = document.createElement("span");
      names.className = "brp-avail-names";
      names.textContent = soldOutNames.join(", ");
      row.append(badge, names);
      rowsWrap.appendChild(row);
    }

    if (showAvail && notInTopNames.length > 0) {
      const row = document.createElement("div");
      row.className = "brp-avail-row";
      const badge = document.createElement("span");
      badge.className = "brp-avail-badge is-top25";
      badge.textContent = getMsg("availNotInTopBadge", `⚠️ No visible en Top ${Math.max(25, loadedCount)}`, {
        count: Math.max(25, loadedCount)
      });
      const names = document.createElement("span");
      names.className = "brp-avail-names";
      names.textContent = notInTopNames.join(", ");
      row.append(badge, names);
      rowsWrap.appendChild(row);
    }

    if (sugOwnList.length > 0 && pageParamsBanner) {
      sugOwnList.slice(0, 2).forEach(cand => {
        const row = document.createElement("div");
        row.className = "brp-avail-row";
        const badge = document.createElement("span");
        badge.className = "brp-avail-badge is-sugown";
        badge.textContent = getMsg("sugOwnBannerBadge", `💡 Posible propio (${cand.matchedPattern}):`, { pattern: cand.matchedPattern });
        const desc = document.createElement("span");
        desc.className = "brp-avail-names";
        const rankSuffix = Number.isInteger(cand.rank) ? ` (#${cand.rank})` : "";
        const priceSuffix = Number.isFinite(cand.pricePerNight) ? ` · ${formatMoney(cand.pricePerNight, configuredCurrency)}/n` : "";
        desc.textContent = `${cand.name}${rankSuffix}${priceSuffix}`;

        const btnMark = document.createElement("button");
        btnMark.type = "button";
        btnMark.className = "brp-avail-inline-btn";
        btnMark.textContent = getMsg("sugOwnBannerMarkBtn", "✅ Marcar propio");
        btnMark.addEventListener("click", async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          btnMark.disabled = true;
          const zName = resolveCurrentZoneName(pageParamsBanner);
          const upRes = await browser.runtime.sendMessage({
            action: "catalogQuickUpsert",
            item: {
              zone: zName,
              destId: pageParamsBanner.destId || cand.destId || "",
              name: cand.name,
              slug: cand.slug || "",
              color: sanitizeHex(catalogState.defaultColor, DEFAULT_HL_COLOR),
              minRatePax2: 50,
              maxPax: (Number.isInteger(pageParamsBanner.adults) && pageParamsBanner.adults >= 1 && pageParamsBanner.adults <= 30) ? pageParamsBanner.adults : null
            }
          }).catch(() => null);
          if (upRes && upRes.ok) {
            lastAvailSyncSig = "";
            refreshFromStorageAndPaint(false);
          } else {
            btnMark.disabled = false;
          }
        });

        const btnIgn = document.createElement("button");
        btnIgn.type = "button";
        btnIgn.className = "brp-avail-inline-btn is-dismiss";
        btnIgn.textContent = getMsg("sugOwnBannerIgnoreBtn", "✖ Ignorar");
        btnIgn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (cand.dismissKey) dismissedPatternCardKeys.add(cand.dismissKey);
          browser.runtime.sendMessage({
            action: "dismissSuggestedOwnCandidate",
            cleanKey: cand.cleanKey,
            name: cand.name,
            destKey: pageParamsBanner.destKey || ""
          }).catch(() => {});
          scheduleScan(20);
        });

        row.append(badge, desc, btnMark, btnIgn);
        rowsWrap.appendChild(row);
      });
    }

    // Botón rápido 🎯 Ver ref. (#X) cuando existe alerta de ausencia y hay competidor de referencia marcado
    if (hasAvailAlerts && !currencyMismatch && jumpRefComp && jumpRefComp.card) {
      const jumpRow = document.createElement("div");
      jumpRow.className = "brp-avail-row";
      const jumpBtn = document.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "brp-avail-jump-btn";
      if (jumpRefComp.isNearbyRef) {
        const kmStr = formatDecimalNumberString(jumpRefComp.nearbyDistanceKm ?? 0, catalogState.decimalSeparator, contentUiLang);
        jumpBtn.textContent = getMsg("availJumpNearbyRefBtn", `📍 Ver ref. cercana (${kmStr} km)`, { km: kmStr });
      } else {
        jumpBtn.textContent = getMsg("availJumpRefBtn", `🎯 Ver ref. (#${jumpRefComp.visiblePos})`, { pos: jumpRefComp.visiblePos });
      }
      jumpBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        jumpToReferenceCard(jumpRefComp.card);
      });
      jumpRow.appendChild(jumpBtn);
      rowsWrap.appendChild(jumpRow);
    }

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "brp-avail-close";
    closeBtn.textContent = "×";
    closeBtn.title = getMsg("availCloseTitle", "Ocultar aviso en esta vista");
    closeBtn.setAttribute("aria-label", getMsg("availCloseTitle", "Ocultar aviso en esta vista"));
    closeBtn.addEventListener("click", () => {
      dismissedBannerSig = sig;
      banner.remove();
    });

    banner.append(rowsWrap, closeBtn);
    anchorParent.insertBefore(banner, firstCard);
  }

  // Bloque B (Iter. 17): Detecta páginas 503/CloudFront/429 o en blanco para NO inventar tarifas suelo falsas
  function detectBookingPageError(rawCardsCount, totalResultsCount) {
    const titleStr = String(document.title || "").trim();
    const bodyText = String(document.body?.textContent || "").replace(/\s+/g, " ").trim();
    const sample = `${titleStr} ${bodyText.slice(0, 1600)}`;

    if (/503\s*error|the\s+request\s+could\s+not\s+be\s+satisfied|lambda\s+function\s+associated\s+with\s+the\s+cloudfront|generated\s+by\s+cloudfront|service\s+unavailable/i.test(sample)) {
      return { kind: "http_error", code: "503" };
    }
    if (/\b429\b|too\s+many\s+requests/i.test(sample)) {
      return { kind: "http_error", code: "429" };
    }
    if (/502\s*bad\s+gateway/i.test(sample)) {
      return { kind: "http_error", code: "502" };
    }
    if (/504\s*gateway/i.test(sample)) {
      return { kind: "http_error", code: "504" };
    }
    if (/^error[:\s]|access\s+denied/i.test(titleStr)) {
      return { kind: "http_error", code: "ERR" };
    }

    // Página en blanco / sin estructura real de resultados de Booking (exige 3 s de gracia de hidratación React)
    if (
      rawCardsCount === 0 &&
      totalResultsCount === null &&
      document.readyState === "complete" &&
      (Date.now() - contentBootTimeMs) >= BLANK_HYDRATION_GRACE_MS
    ) {
      const hasBookingShell = Boolean(
        document.querySelector('[data-testid="searchbox-layout-wide"], [data-testid="search-results-header"], form[action*="searchresults"], #searchresultsTmpl, [data-component="search/searchbox"]')
      );
      if (bodyText.length < 80 || !hasBookingShell) {
        return { kind: "blank", code: "BLANK" };
      }
    }
    return null;
  }

  function scanOwnProperties() {
    const pageParams = getPageSearchParams();
    const curTitleSearchSig = `${pageParams.destKey}|${pageParams.checkin}|${pageParams.checkout}|${pageParams.adults}`;
    if (brpTitleSearchSig && curTitleSearchSig !== brpTitleSearchSig) {
      resetTabSignalTitle();
    }
    brpTitleSearchSig = curTitleSearchSig;
    const outOfZoneSep = findOutOfZoneSeparatorNode();
    const rawCards = Array.from(document.querySelectorAll(CARD_SELECTORS)).filter(
      card => !(card.parentElement && card.parentElement.closest(CARD_SELECTORS))
    );

    if (pathLower.startsWith("/searchresults")) {
      const earlyTotalResults = extractTotalResultsCountFromHeader();
      const pageError = detectBookingPageError(rawCards.length, earlyTotalResults);
      if (pageError) {
        if (pageParams.destKey && pageParams.checkin && pageParams.adults >= 1 && !isSyncingAvail) {
          const errSig = `ERR|${pageParams.destKey}|${pageParams.checkin}|${pageParams.adults}|${pageParams.nights}|${pageError.kind}:${pageError.code}`;
          if (errSig !== lastAvailSyncSig) {
            lastAvailSyncSig = errSig;
            isSyncingAvail = true;
            browser.runtime.sendMessage({
              action: "syncPageAvailabilitySnapshot",
              destKey: pageParams.destKey,
              checkin: pageParams.checkin,
              checkout: pageParams.checkout,
              adults: pageParams.adults,
              nights: pageParams.nights,
              totalResultsCount: null,
              loadedCardsCount: 0,
              availablePropIds: [],
              soldOutPropIds: [],
              notInTopPropIds: [],
              propNamesById: {},
              suggestedPrices: [],
              fallbackSuggested: null,
              maxPaxUpgrades: [],
              pageError,
              domStats: { rawCards: rawCards.length, parsedCards: 0, pricedCards: 0, loadedInZone: 0 },
              currencyMismatch: false,
              pageCurrency: "",
              configuredCurrency: normalizeCurrency(catalogState.currency, DEFAULT_CURRENCY)
            }).then(() => {
              isSyncingAvail = false;
            }).catch(() => {
              isSyncingAvail = false;
            });
          }
        }
        return;
      }
    }

    const headerResultsCountEarly = pathLower.startsWith("/searchresults") ? extractTotalResultsCountFromHeader() : null;
    const currentSearchZoneEarly = (pageParams && pageParams.ssShort) || resolveCurrentZoneName(pageParams);
    let pageOffsetEarly = 0;
    try {
      const rawOffset = Number(new URLSearchParams(window.location.search).get("offset"));
      if (Number.isInteger(rawOffset) && rawOffset > 0) pageOffsetEarly = rawOffset;
    } catch {}
    const maxInZoneOnPage = (headerResultsCountEarly !== null && Number.isInteger(headerResultsCountEarly) && headerResultsCountEarly >= 0)
      ? Math.max(0, headerResultsCountEarly - pageOffsetEarly)
      : null;
    const parsedCards = [];
    let inZoneCounter = 0;

    for (const card of rawCards) {
      const titleEl = resolveTitleElement(card);
      const linkEl = card.querySelector('a[data-testid="title-link"], a[href*="/hotel/"]');
      const titleRaw = extractVisibleTitleText(titleEl);
      const titleNorm = normalizeFold(titleRaw);
      const hrefRaw = linkEl ? String(linkEl.getAttribute("href") || "") : "";
      const slug = extractSlugFromHref(hrefRaw);
      const cardCountryCode = extractCountryCodeFromHref(hrefRaw);

      if (!titleRaw && !slug) continue;

      const distElEarly = card.querySelector('[data-testid="distance"]');
      const distTextEarly = distElEarly ? String(distElEarly.textContent || "").replace(/\u00a0/g, " ").trim() : "";
      const exceedsHeaderCount = maxInZoneOnPage !== null && inZoneCounter >= maxInZoneOnPage;
      const isOutsideByDist = isDistanceOutsideSearchZoneText(distTextEarly, currentSearchZoneEarly);
      const isOutsideSearchZone = exceedsHeaderCount || isCardAfterNode(card, outOfZoneSep) || isOutsideByDist;
      if (!isOutsideSearchZone) {
        inZoneCounter++;
      }

      const matchRes = findMatchedProperty(titleNorm, slug, pageParams);
      const matched = matchRes ? matchRes.item : null;
      const isCrossZone = Boolean(matchRes && matchRes.isCrossZone);
      const priceInfo = extractCardPriceInfo(card);
      const qualityInfo = extractCardQualityInfo(card);
      const distanceKm = isOutsideSearchZone ? extractCardDistanceKm(card) : null;
      const explicitlySoldOut = isCardExplicitlySoldOut(card);

      const detectedLocation = isOutsideSearchZone ? extractCardLocationName(card, resolveCurrentZoneName(pageParams)) : "";
      parsedCards.push({
        card,
        titleEl,
        titleRaw,
        slug,
        countryCode: cardCountryCode,
        matched,
        isCrossZone,
        isOutsideSearchZone,
        distanceKm,
        detectedLocation,
        visiblePos: isOutsideSearchZone ? null : inZoneCounter,
        priceInfo,
        qualityInfo,
        explicitlySoldOut
      });
    }

    const configuredCurrency = normalizeCurrency(catalogState.currency, DEFAULT_CURRENCY);
    const pageCurrency = detectBookingPageCurrency(pageParams, parsedCards);
    const currencyMismatch = Boolean(pageCurrency && pageCurrency !== configuredCurrency);
    const currencyStatus = {
      configuredCurrency,
      pageCurrency,
      mismatch: currencyMismatch
    };

    const currentZoneName = resolveCurrentZoneName(pageParams);
    const zoneAnalyticsPrefs = resolveZoneAnalyticsPrefs(catalogState, currentZoneName);
    const effectiveUseOrigPrice = Boolean(zoneAnalyticsPrefs.useOriginalUndiscountedPrice);
    const effectiveNearbyRadiusKm = Number(zoneAnalyticsPrefs.nearbyFallbackRadiusKm) || 0;

    const validCompetitors = [];
    const nearbyCompetitors = [];
    const pageSuggestedOwnCandidates = [];
    let discardManualIgnoredCount = 0;
    let discardOutsideZoneCount = 0;
    let discardLowQualityCount = 0;
    for (const entry of parsedCards) {
      if (entry.matched) continue;
      entry.manualIgnoredItem = findIgnoredCompetitorForCard(normalizeFold(entry.titleRaw), entry.slug, pageParams);
      if (entry.manualIgnoredItem) {
        discardManualIgnoredCount++;
        continue;
      }

      if (!entry.isOutsideSearchZone) {
        const patMatchTop = getActiveBrandPatternForEntry(entry);
        if (patMatchTop) {
          const cleanSugName = sanitizePropertyTitle(entry.titleRaw);
          const nStaySug = Math.max(1, pageParams.nights || 1);
          const sugPVal = entry.priceInfo && Number.isFinite(entry.priceInfo.priceVal) ? roundMoney(entry.priceInfo.priceVal) : null;
          const sugPerNight = sugPVal !== null
            ? (nStaySug >= 2 ? Math.floor(sugPVal / nStaySug) : roundCopyInt(sugPVal))
            : null;
          const cardDismissKey = entry.slug || normalizeFold(entry.titleRaw);
          pageSuggestedOwnCandidates.push({
            name: cleanSugName,
            cleanKey: cardDismissKey,
            dismissKey: cardDismissKey,
            slug: entry.slug || "",
            rank: Number.isInteger(entry.visiblePos) ? entry.visiblePos : null,
            priceVal: sugPVal,
            pricePerNight: sugPerNight,
            matchedPattern: patMatchTop,
            destId: pageParams.destId || ""
          });
        }
      }

      if (entry.explicitlySoldOut) continue;
      if (!entry.priceInfo || entry.priceInfo.priceVal === null) continue;

      if (entry.isOutsideSearchZone) {
        discardOutsideZoneCount++;
      }
      if (catalogState.ignoreLowReviewCompetitors) {
        if (entry.qualityInfo.isNewOnBooking || !entry.qualityInfo.hasRating || entry.qualityInfo.reviewCount === null || entry.qualityInfo.reviewCount < 10) {
          discardLowQualityCount++;
          continue;
        }
      }

      const useOrigCand = Boolean(effectiveUseOrigPrice && entry.priceInfo.hasDiscount && Number.isFinite(entry.priceInfo.originalPriceVal));
      const candObj = {
        visiblePos: entry.visiblePos,
        titleRaw: entry.titleRaw,
        slug: entry.slug,
        priceVal: useOrigCand ? entry.priceInfo.originalPriceVal : entry.priceInfo.priceVal,
        discountedPriceVal: entry.priceInfo.priceVal,
        originalPriceVal: entry.priceInfo.originalPriceVal,
        hasDiscount: Boolean(entry.priceInfo.hasDiscount),
        usedOriginalPrice: useOrigCand,
        basePrice: entry.priceInfo.basePrice,
        originalBasePrice: entry.priceInfo.originalBasePrice,
        extraTaxesVal: entry.priceInfo.extraTaxesVal,
        hasExtraTaxes: entry.priceInfo.hasExtraTaxes,
        distanceKm: entry.distanceKm,
        isOutsideSearchZone: Boolean(entry.isOutsideSearchZone),
        card: entry.card
      };

      if (entry.isOutsideSearchZone) {
        if (entry.distanceKm !== null) {
          nearbyCompetitors.push(candObj);
        }
      } else {
        validCompetitors.push(candObj);
      }
    }

    const refCardsMap = new Map();
    const refFallbackSuggestionMap = new Map();
    const refToOwnCardsMap = new Map();
    const pageSuggestedPrices = [];
    const pageMaxPaxUpgrades = [];
    let pageFallbackSuggested = null;
    const seenAvailableOwnIds = new Set();
    const seenSoldOutOwnIds = new Set();
    const activeMinLosIdSet = new Set(cachedMinLosIds);
    let minFloorSeenOnPage = null;

    // Pasada 2A: Calcular telemetría de alojamientos propios (siempre activa para 📋 Copiar) y decorar solo si highlightEnabled está activo
    for (const entry of parsedCards) {
      const { card, titleEl, matched } = entry;
      if (!matched) continue;

      if (!entry.isOutsideSearchZone && matched.id) {
        if (entry.explicitlySoldOut || (!entry.priceInfo && isCardExplicitlySoldOut(card))) {
          seenSoldOutOwnIds.add(matched.id);
        } else {
          seenAvailableOwnIds.add(matched.id);
        }
      }

      const bgHex = sanitizeHex(matched.color, DEFAULT_HL_COLOR);
      const fgHex = getContrastText(bgHex);
      const isMinLos2N = Boolean(pageParams.nights === 2 && matched.id && activeMinLosIdSet.has(matched.id));
      const insight = computeCompetitiveInsight(
        entry,
        validCompetitors,
        pageParams,
        currencyStatus,
        isMinLos2N,
        nearbyCompetitors,
        effectiveNearbyRadiusKm
      );

      if (insight.minTotal !== null && (minFloorSeenOnPage === null || insight.minTotal < minFloorSeenOnPage)) {
        minFloorSeenOnPage = insight.minTotal;
      }

      if (!currencyMismatch && insight.refCompetitor && insight.refCompetitor.card) {
        const refCardEl = insight.refCompetitor.card;
        refCardsMap.set(refCardEl, insight.refCompetitor);
        if (!refToOwnCardsMap.has(refCardEl)) {
          refToOwnCardsMap.set(refCardEl, []);
        }
        refToOwnCardsMap.get(refCardEl).push({ card, visiblePos: entry.visiblePos, bgHex });
      }

      if (!currencyMismatch && !entry.isOutsideSearchZone && matched.id) {

        const totalSug = (insight.suggestion && insight.suggestion.targetAmount !== null && insight.suggestion.targetAmount !== undefined)
          ? Number(insight.suggestion.targetAmount)
          : (Number.isFinite(insight.ownPrice) ? Number(insight.ownPrice) : null);
        if (totalSug !== null && totalSug > 0) {
          const nStay = Math.max(1, insight.nights || 1);
          const tgtNight = nStay >= 2 ? Math.floor(totalSug / nStay) : roundCopyInt(totalSug);
          const ownNight = Number.isFinite(insight.ownPrice)
            ? (nStay >= 2 ? Math.floor(insight.ownPrice / nStay) : roundCopyInt(insight.ownPrice))
            : null;
          const floorNight = Number.isFinite(insight.minTotal)
            ? Math.ceil(insight.minTotal / nStay)
            : null;
          if (nStay === 2 && cachedRef1nCapsForPage && cachedRef1nCapsForPage.capMode !== "off" && cachedRef1nCapsForPage.day1Date === pageParams.checkin) {
            const pKeyCap = normalizeFold(matched.name);
            const capPair = (cachedRef1nCapsForPage.byProp && cachedRef1nCapsForPage.byProp[pKeyCap]) || cachedRef1nCapsForPage.fallback;
            const d1Cap = Number.isFinite(capPair?.day1) ? capPair.day1 : null;
            const d2Cap = Number.isFinite(capPair?.day2) ? capPair.day2 : null;
            if (d1Cap !== null || d2Cap !== null) {
              const effD1 = d1Cap !== null ? d1Cap : tgtNight;
              const effD2 = d2Cap !== null ? d2Cap : tgtNight;
              const sumCapTotal = effD1 + effD2;
              const capPrefix = getMsg("cap1NNotePrefix", "≤1N");
              if (tgtNight > Math.min(effD1, effD2) || totalSug > sumCapTotal) {
                insight.cap1NHintText = `${capPrefix}: ${formatMoney(effD1, configuredCurrency)}+${formatMoney(effD2, configuredCurrency)}`;
              }
            }
          }
          const refTelemetry = buildRefCompTelemetry(
            insight.refCompetitor,
            nStay,
            insight.appliedMargin,
            insight.marginMode2N
          );
          pageSuggestedPrices.push({
            propId: matched.id,
            propName: matched.name,
            targetTotal: roundMoney(totalSug),
            targetPerNight: tgtNight,
            ownPricePerNight: ownNight,
            floorMinPerNight: floorNight,
            isUnchanged: Boolean(ownNight !== null && tgtNight !== null && tgtNight === ownNight),
            isOptimal: Boolean(insight.suggestion && insight.suggestion.kind === "optimal"),
            noCompetitors: !insight.refCompetitor,
            rankClamped: Boolean(insight.rankClamped),
            prevRankPrice: Number.isFinite(insight.prevRankPrice) ? roundMoney(insight.prevRankPrice) : null,
            targetRank: insight.targetRank,
            ...refTelemetry
          });
        }
        if (Number.isInteger(matched.maxPax) && Number.isInteger(pageParams.adults) && pageParams.adults > matched.maxPax) {
          pageMaxPaxUpgrades.push({
            propId: matched.id,
            propName: matched.name,
            configuredMaxPax: matched.maxPax,
            observedAdults: pageParams.adults
          });
        }
      }

      card.classList.remove(CARD_REF_COMP_CLASS, CARD_FLAT_COMP_CLASS, CARD_ALT_COMP_CLASS, CARD_IGN_MANUAL_CLASS, CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
      card.style.removeProperty("--brp-ref-hl");
      card.style.removeProperty("--brp-ref-fg");
      if (catalogState.highlightEnabled) {
        card.classList.add(CARD_ACCENT_CLASS);
        card.style.setProperty("--brp-card-hl", bgHex);
        applyTitleMark(titleEl, bgHex, fgHex);
        renderTopRibbonOnCard(entry, insight, pageParams);
      } else {
        card.classList.remove(CARD_ACCENT_CLASS);
        card.style.removeProperty("--brp-card-hl");
        unwrapTitleMark(titleEl);
        if (catalogState.taggingModeEnabled) {
          renderTopRibbonOnCard(entry, insight, pageParams);
        } else {
          const oldRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
          if (oldRibbon) oldRibbon.remove();
        }
      }
    }

    // Alojamientos propios registrados para la zona actual (usados para Sold Out / MinLOS y referencia cuando no aparece ningún propio)
    const zoneOwnItems = (catalogState.items || []).filter(it => it && it.id && isStrictlyOwnedByCurrentZone(it, pageParams));

    // Si NINGÚN alojamiento propio apareció visible (Sold Out / MinLOS), resaltar competidor de referencia si existe y calcular siempre el respaldo para copia en columna
    if (
      pathLower.startsWith("/searchresults") &&
      !currencyMismatch &&
      catalogState.rankingEnabled &&
      pageSuggestedPrices.length === 0 &&
      seenAvailableOwnIds.size === 0 &&
      zoneOwnItems.length > 0
    ) {
      const adults = Number.isInteger(pageParams.adults) && pageParams.adults >= 2 ? pageParams.adults : 2;
      const nights = pageParams.nights >= 1 ? pageParams.nights : 1;
      const repItem = zoneOwnItems.find(it => !it.useCustomCompRule) || zoneOwnItems[0];
      const floor = resolveEffectiveFloorForCard(repItem, adults, nights);
      const compRule = resolveCompetitionRuleForCard(repItem, adults);
      minFloorSeenOnPage = floor.hardMinTotal;

      let { bestComp, prevRankComp: fbPrevRankComp, effectiveRank: fbEffRank } = pickBenchmarkCompetitor(validCompetitors, floor.hardMinTotal, compRule.targetRank);
      if (!bestComp && validCompetitors.length === 0 && effectiveNearbyRadiusKm > 0 && nearbyCompetitors.length > 0) {
        const nearbyPick = pickRobustNearbyCompetitor(nearbyCompetitors, floor.hardMinTotal, effectiveNearbyRadiusKm, null);
        if (nearbyPick && nearbyPick.comp) {
          bestComp = nearbyPick.comp;
          fbPrevRankComp = null;
          fbEffRank = compRule.targetRank;
        }
      }
      if (bestComp && bestComp.card) {
        refCardsMap.set(bestComp.card, bestComp);
        const fbMarginTotal = (nights >= 2 && compRule.marginMode2N === "per_stay")
          ? roundMoney(compRule.margin)
          : roundMoney(compRule.margin * nights);
        const fbRankNum = bestComp.isNearbyRef ? compRule.targetRank : fbEffRank;
        const fbRankGuard = computeRankGuardedPrice(
          bestComp.priceVal,
          (!bestComp.isNearbyRef && fbPrevRankComp) ? fbPrevRankComp.priceVal : null,
          fbMarginTotal,
          nights,
          fbRankNum
        );
        const suggestedTarget = Math.max(floor.hardMinTotal, fbRankGuard.targetPrice);
        const fbClampedEff = Boolean(fbRankGuard.rankClamped && fbRankGuard.targetPrice >= floor.hardMinTotal);
        let fbCap1NHintText = "";
        if (nights === 2 && cachedRef1nCapsForPage && cachedRef1nCapsForPage.capMode !== "off" && cachedRef1nCapsForPage.day1Date === pageParams.checkin) {
          const capPair = cachedRef1nCapsForPage.fallback;
          const d1Cap = Number.isFinite(capPair?.day1) ? capPair.day1 : null;
          const d2Cap = Number.isFinite(capPair?.day2) ? capPair.day2 : null;
          const avg2N = Math.floor(suggestedTarget / 2);
          if (d1Cap !== null || d2Cap !== null) {
            const effD1 = d1Cap !== null ? d1Cap : avg2N;
            const effD2 = d2Cap !== null ? d2Cap : avg2N;
            if (avg2N > Math.min(effD1, effD2) || suggestedTarget > (effD1 + effD2)) {
              const capPrefix = getMsg("cap1NNotePrefix", "≤1N");
              fbCap1NHintText = `${capPrefix}: ${formatMoney(effD1, configuredCurrency)}+${formatMoney(effD2, configuredCurrency)}`;
            }
          }
        }
        refFallbackSuggestionMap.set(bestComp.card, {
          targetAmount: suggestedTarget,
          perNightNote: formatPerNightNote(suggestedTarget, nights, configuredCurrency),
          cap1NHintText: fbCap1NHintText,
          rankClamped: fbClampedEff,
          prevRankPrice: fbRankGuard.prevRankPrice,
          targetRank: fbRankNum
        });
        pageFallbackSuggested = {
          targetTotal: roundMoney(suggestedTarget),
          targetPerNight: nights >= 2 ? Math.floor(suggestedTarget / nights) : roundCopyInt(suggestedTarget),
          floorMinPerNight: Math.ceil(floor.hardMinTotal / Math.max(1, nights)),
          rankClamped: fbClampedEff,
          prevRankPrice: fbRankGuard.prevRankPrice,
          targetRank: fbRankNum,
          ...buildRefCompTelemetry(bestComp, nights, compRule.margin, compRule.marginMode2N)
        };
      } else if (rawCards.length > 0 || extractTotalResultsCountFromHeader() !== null) {
        const floorTarget = floor.preferredMinTotal;
        pageFallbackSuggested = {
          targetTotal: roundMoney(floorTarget),
          targetPerNight: nights >= 2 ? Math.floor(floorTarget / nights) : roundCopyInt(floorTarget),
          floorMinPerNight: Math.ceil(floor.hardMinTotal / Math.max(1, nights)),
          noCompetitors: true
        };
      }
    }

    // Determinar la posición de referencia para mostrar etiquetas discretas de transparencia en competidores descartados por encima
    latestHolidayMarketInsight = computeDynamicHolidayMarketInsight(
      pageSuggestedPrices,
      pageFallbackSuggested,
      validCompetitors,
      pageParams.nights,
      configuredCurrency,
      minFloorSeenOnPage || 0
    );
    if (contentCurrentHolidayInfo) {
      renderPersistentHolidayBanner(contentCurrentHolidayInfo, true);
    }

    let maxRefVisiblePos = 0;
    let firstRefComp = null;
    for (const refMeta of refCardsMap.values()) {
      if (!firstRefComp || refMeta.visiblePos < firstRefComp.visiblePos) {
        firstRefComp = refMeta;
      }
      if (refMeta.visiblePos > maxRefVisiblePos) {
        maxRefVisiblePos = refMeta.visiblePos;
      }
    }

    // Si todavía no había piso conocido pero existen propios en la zona (p. ej. todos < mín.), calcular el suelo para etiquetar pérdida
    if (minFloorSeenOnPage === null && zoneOwnItems.length > 0) {
      const adults = Number.isInteger(pageParams.adults) && pageParams.adults >= 2 ? pageParams.adults : 2;
      const nights = pageParams.nights >= 1 ? pageParams.nights : 1;
      const repItem = zoneOwnItems.find(it => !it.useCustomCompRule) || zoneOwnItems[0];
      minFloorSeenOnPage = resolveEffectiveFloorForCard(repItem, adults, nights).hardMinTotal;
    }

    const shouldTagDiscarded = Boolean(
      !currencyMismatch &&
      catalogState.rankingEnabled &&
      (refCardsMap.size > 0 || (minFloorSeenOnPage !== null && validCompetitors.length > 0))
    );

    // T8: Identificar competidores rentables #2 y #3 (si no son ya el REF. PRECIO principal) para referencia sutil + 1-clic
    const altRankCardsMap = new Map();
    if (!currencyMismatch && catalogState.rankingEnabled && catalogState.highlightEnabled && validCompetitors.length >= 2) {
      const floorForAlt = minFloorSeenOnPage !== null ? minFloorSeenOnPage : 0;
      const eligibleAlt = validCompetitors
        .filter(c => c && c.card && Number.isFinite(c.priceVal) && c.priceVal >= floorForAlt)
        .sort((a, b) => a.priceVal - b.priceVal);
      [1, 2, 3].forEach(rankNum => {
        const cand = eligibleAlt[rankNum - 1];
        if (cand && cand.card && !refCardsMap.has(cand.card) && !altRankCardsMap.has(cand.card)) {
          altRankCardsMap.set(cand.card, { rankNum, comp: cand });
        }
      });
    }

    // Pasada 2B: Decorar tarjetas no propias (🎯 REF. PRECIO + competidores descartados + 💡 Posible propio)
    for (const entry of parsedCards) {
      const { card, titleEl, matched } = entry;
      // Jamás tratar una propiedad ya registrada en base de datos como no propia ni sugerir "Posible propio"
      if (matched) continue;

      card.classList.remove(CARD_ACCENT_CLASS);
      card.style.removeProperty("--brp-card-hl");
      unwrapTitleMark(titleEl);

      // Si el usuario desactivó "Resaltar alojamientos propios", limpiar toda decoración competitiva y sugerencias visuales
      if (!catalogState.highlightEnabled) {
        card.classList.remove(CARD_REF_COMP_CLASS, CARD_FLAT_COMP_CLASS, CARD_ALT_COMP_CLASS, CARD_IGN_MANUAL_CLASS, CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        card.style.removeProperty("--brp-ref-hl");
        card.style.removeProperty("--brp-ref-fg");
        if (catalogState.taggingModeEnabled) {
          renderTopRibbonOnCard(entry, null, pageParams);
        } else {
          const oldRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
          if (oldRibbon) oldRibbon.remove();
        }
        continue;
      }

      if (entry.manualIgnoredItem) {
        card.classList.remove(CARD_REF_COMP_CLASS, CARD_FLAT_COMP_CLASS, CARD_ALT_COMP_CLASS, CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        card.classList.add(CARD_IGN_MANUAL_CLASS);
        const zLbl = entry.manualIgnoredItem.zone || resolveCurrentZoneName(pageParams);
        const ignSig = `manual-ign:${entry.manualIgnoredItem.id}:${contentUiLang}:${zLbl}`;
        const existingRib = card.querySelector(`[${RIBBON_ATTR}]`);
        if (existingRib) {
          if (existingRib.getAttribute(RIBBON_ATTR) === ignSig) continue;
          existingRib.remove();
        }
        const bar = document.createElement("div");
        bar.setAttribute(RIBBON_ATTR, ignSig);
        bar.className = "brp-ignored-manual-bar";
        const lbl = document.createElement("span");
        lbl.textContent = contentUiLang === "en"
          ? `🚫 Ignored (${zLbl})`
          : `🚫 Ignorado (${zLbl})`;
        const unignBtn = document.createElement("button");
        unignBtn.type = "button";
        unignBtn.className = "brp-unignore-btn";
        unignBtn.textContent = contentUiLang === "en" ? "↩️ Unignore" : "↩️ Dejar de ignorar";
        unignBtn.addEventListener("click", async (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          unignBtn.disabled = true;
          const r = await browser.runtime.sendMessage({
            action: "catalogQuickToggleIgnoreCompetitor",
            itemId: entry.manualIgnoredItem.id,
            remove: true
          }).catch(() => null);
          if (r && r.ok) {
            refreshFromStorageAndPaint(false);
          } else {
            unignBtn.disabled = false;
          }
        });
        bar.append(lbl, unignBtn);
        card.prepend(bar);
        continue;
      }
      card.classList.remove(CARD_IGN_MANUAL_CLASS);

      const refMeta = !currencyMismatch ? (refCardsMap.get(card) || null) : null;
      if (refMeta && catalogState.rankingEnabled) {
        const flatMeta = getMatchedFlatCompMetaForEntry(entry, pageParams);
        card.classList.remove(CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        card.classList.add(CARD_REF_COMP_CLASS);
        card.classList.toggle(CARD_FLAT_COMP_CLASS, Boolean(flatMeta));
        const fbSug = refFallbackSuggestionMap.get(card) || null;
        const linkedOwns = (refToOwnCardsMap.get(card) || []).sort((a, b) => (a.visiblePos || 999) - (b.visiblePos || 999));
        renderReferenceCompetitorRibbon(entry, refMeta, pageParams, fbSug, linkedOwns, flatMeta);
        continue;
      }

      card.classList.remove(CARD_REF_COMP_CLASS, CARD_FLAT_COMP_CLASS);
      card.style.removeProperty("--brp-ref-hl");
      card.style.removeProperty("--brp-ref-fg");

      const altMeta = altRankCardsMap.get(card) || null;
      if (altMeta && !entry.isOutsideSearchZone) {
        card.classList.remove(CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        card.classList.add(CARD_ALT_COMP_CLASS);
        const matchedPat = getActiveBrandPatternForEntry(entry);
        const showTag = Boolean(catalogState.taggingModeEnabled);
        const medal = altMeta.rankNum === 1 ? "🥇" : (altMeta.rankNum === 2 ? "🥈" : "🥉");
        const priceTxt = formatMoney(altMeta.comp.priceVal, configuredCurrency);
        const adultsNow = Number.isInteger(pageParams.adults) && pageParams.adults >= 2 ? pageParams.adults : 2;
        const nightsNow = pageParams.nights >= 1 ? pageParams.nights : 1;

        let card2HolPriceText = "";
        let card2HolReasonText = "";
        if (altMeta.rankNum === 2 && contentCurrentHolidayInfo && latestHolidayMarketInsight && latestHolidayMarketInsight.isSignificantGap) {
          card2HolReasonText = latestHolidayMarketInsight.card2ReasonText || latestHolidayMarketInsight.gapAdviceText || "";
          if (zoneOwnItems.length > 0 && Number.isFinite(altMeta.comp.priceVal)) {
            const repItem = zoneOwnItems.find(it => !it.useCustomCompRule) || zoneOwnItems[0];
            const repFloor = resolveEffectiveFloorForCard(repItem, adultsNow, nightsNow);
            const repRule = resolveCompetitionRuleForCard(repItem, adultsNow);
            const hypoMarginTotal = (nightsNow >= 2 && repRule.marginMode2N === "per_stay")
              ? roundMoney(repRule.margin)
              : roundMoney(repRule.margin * nightsNow);
            const rank1Cand = validCompetitors
              .filter(c => c && Number.isFinite(c.priceVal) && c.priceVal >= repFloor.hardMinTotal)
              .sort((a, b) => a.priceVal - b.priceVal)[0] || null;
            const hypoGuard = computeRankGuardedPrice(
              altMeta.comp.priceVal,
              rank1Cand ? rank1Cand.priceVal : null,
              hypoMarginTotal,
              nightsNow,
              2
            );
            const hypoTotal = Math.max(repFloor.hardMinTotal, hypoGuard.targetPrice);
            const hypoPerNight = nightsNow >= 2 ? Math.floor(hypoTotal / nightsNow) : roundCopyInt(hypoTotal);
            const perNightFmt = formatMoney(hypoPerNight, configuredCurrency);
            card2HolPriceText = nightsNow >= 2
              ? (contentUiLang === "en"
                  ? `Suggested with #2: ${perNightFmt}/n (${formatMoney(hypoTotal, configuredCurrency)} · ${nightsNow}N)`
                  : `Sugerido con #2: ${perNightFmt}/n (${formatMoney(hypoTotal, configuredCurrency)} · ${nightsNow}N)`)
              : (contentUiLang === "en"
                  ? `Suggested with #2: ${perNightFmt}/n`
                  : `Sugerido con #2: ${perNightFmt}/n`);
          }
        }

        const patHex = sanitizeHex(catalogState.patternSuggestionColor, DEFAULT_PATTERN_COLOR);
        const altSig = `ALT|${altMeta.rankNum}|${altMeta.comp.priceVal}|PAT:${matchedPat || ""}|PC:${matchedPat ? patHex : ""}|T:${showTag ? 1 : 0}|H:${card2HolPriceText}:${card2HolReasonText}|${contentUiLang}`;
        const existingRib = card.querySelector(`[${RIBBON_ATTR}]`);
        if (existingRib && existingRib.getAttribute(RIBBON_ATTR) === altSig) {
          continue;
        }
        if (existingRib) existingRib.remove();

        const bar = document.createElement("div");
        bar.setAttribute(RIBBON_ATTR, altSig);
        bar.className = `brp-alt-comp-bar${matchedPat ? " is-pat-match" : ""}`;
        if (matchedPat) {
          bar.style.setProperty("--brp-pat-hl", patHex);
          bar.style.setProperty("--brp-pat-fg", getContrastText(patHex));
        }

        const topRow = document.createElement("div");
        topRow.className = "brp-alt-top-row";

        const leftInfo = document.createElement("span");
        leftInfo.className = "brp-alt-left-wrap";
        const lblSpan = document.createElement("span");
        lblSpan.textContent = `${medal} #${altMeta.rankNum} · ${priceTxt}`;
        leftInfo.appendChild(lblSpan);
        if (matchedPat) {
          leftInfo.appendChild(buildInlineBrandPatternControls(entry, matchedPat, pageParams, () => scheduleScan(10)));
        }

        const useBtn = document.createElement("button");
        useBtn.type = "button";
        useBtn.className = "brp-alt-use-btn";
        useBtn.textContent = contentUiLang === "en" ? `Use #${altMeta.rankNum}` : `Usar #${altMeta.rankNum}`;
        useBtn.title = contentUiLang === "en"
          ? `Set #${altMeta.rankNum} as reference rank for ${adultsNow}p in this zone`
          : `Fijar #${altMeta.rankNum} como referencia para ${adultsNow}p en esta zona`;
        useBtn.addEventListener("click", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const zName = resolveCurrentZoneName(pageParams);
          useBtn.disabled = true;
          browser.runtime.sendMessage({
            action: "catalogQuickSetPaxRank",
            zoneName: zName,
            adults: adultsNow,
            targetRank: altMeta.rankNum
          }).then(r => {
            if (r && r.ok) {
              showBookingHudToast({
                kind: "ok",
                title: contentUiLang === "en" ? `🎯 Reference #${altMeta.rankNum} applied (${adultsNow}p)` : `🎯 Referencia #${altMeta.rankNum} aplicada (${adultsNow}p)`,
                detail: `${zName} · ${priceTxt}`,
                durationMs: 3200
              });
              refreshFromStorageAndPaint(false);
            } else {
              useBtn.disabled = false;
            }
          }).catch(() => { useBtn.disabled = false; });
        });
        const altActions = document.createElement("span");
        altActions.className = "brp-alt-actions-wrap";
        altActions.appendChild(useBtn);
        if (showTag) {
          altActions.appendChild(buildTagControlsNode({
            titleRaw: entry.titleRaw,
            slug: entry.slug,
            isOutsideSearchZone: entry.isOutsideSearchZone,
            detectedLocation: entry.detectedLocation
          }, null, pageParams));
        } else {
          altActions.appendChild(createQuickIgnoreCompetitorBtn(entry, pageParams, true));
        }
        topRow.append(leftInfo, altActions);
        bar.appendChild(topRow);

        if (card2HolReasonText) {
          const holRow = document.createElement("div");
          holRow.className = "brp-alt-hol-advice";
          if (card2HolPriceText) {
            const holPricePill = document.createElement("span");
            holPricePill.className = "brp-alt-hol-price-pill";
            holPricePill.textContent = card2HolPriceText;
            holRow.appendChild(holPricePill);
          }
          const holReasonSpan = document.createElement("span");
          holReasonSpan.className = "brp-alt-hol-reason";
          holReasonSpan.textContent = card2HolReasonText;
          holRow.appendChild(holReasonSpan);
          bar.appendChild(holRow);
        }

        card.prepend(bar);
        continue;
      }
      card.classList.remove(CARD_ALT_COMP_CLASS);

      // Verificar si esta tarjeta fue descartada por encima de 🎯 REF. PRECIO (o por pérdida < mínimo)
      let discardInfo = null;
      if (shouldTagDiscarded && !entry.isOutsideSearchZone && !entry.explicitlySoldOut && entry.priceInfo) {
        const isAboveRef = maxRefVisiblePos > 0 ? (entry.visiblePos !== null && entry.visiblePos < maxRefVisiblePos) : true;
        if (isAboveRef) {
          if (catalogState.ignoreLowReviewCompetitors && entry.qualityInfo.isNewOnBooking) {
            discardInfo = {
              kind: "quality",
              label: getMsg("ignNewBooking", "🛡️ Ignorado · Nuevo en Booking.com")
            };
          } else if (catalogState.ignoreLowReviewCompetitors && !entry.qualityInfo.hasRating) {
            discardInfo = {
              kind: "quality",
              label: getMsg("ignNoRating", "🛡️ Ignorado · Sin valoración")
            };
          } else if (
            catalogState.ignoreLowReviewCompetitors &&
            (entry.qualityInfo.reviewCount === null || entry.qualityInfo.reviewCount < 10)
          ) {
            const revCnt = entry.qualityInfo.reviewCount;
            discardInfo = {
              kind: "quality",
              label: revCnt !== null
                ? getMsg("ignLowReviewsCount", `🛡️ Ignorado · ${revCnt} com. (<10)`, { count: revCnt })
                : getMsg("ignLowReviewsGeneric", "🛡️ Ignorado · <10 com.")
            };
          } else if (minFloorSeenOnPage !== null && entry.priceInfo.priceVal < minFloorSeenOnPage) {
            const minFmt = formatMoney(minFloorSeenOnPage, configuredCurrency);
            discardInfo = {
              kind: "loss",
              label: getMsg("ignLossMin", `🛡️ Ignorado · Pérdida (< Mín. ${minFmt})`, { min: minFmt })
            };
          }
        }
      }

      const matchedPatEarly = getActiveBrandPatternForEntry(entry);
      const hasActivePatternSuggestion = Boolean(matchedPatEarly);

      if (hasActivePatternSuggestion) {
        card.classList.remove(CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        renderPatternSuggestionRibbon(entry, matchedPatEarly, pageParams);
      } else if (discardInfo) {
        card.classList.toggle(CARD_IGN_LOSS_CLASS, discardInfo.kind === "loss");
        card.classList.toggle(CARD_IGN_QUALITY_CLASS, discardInfo.kind !== "loss");
        renderDiscardedCompetitorRibbon(entry, discardInfo, pageParams);
      } else {
        card.classList.remove(CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
        if (catalogState.taggingModeEnabled) {
          renderTopRibbonOnCard(entry, null, pageParams);
        } else {
          const oldRibbon = card.querySelector(`[${RIBBON_ATTR}]`);
          if (oldRibbon) oldRibbon.remove();
        }
      }
    }

    // Evaluación de Sold Out / Top 25 y MinLOS (solo en páginas de resultados /searchresults*)
    if (pathLower.startsWith("/searchresults")) {
      const totalResultsCount = extractTotalResultsCountFromHeader();
      const loadedInZoneCount = inZoneCounter;
      const pricedCardsCount = parsedCards.filter(pc => pc.priceInfo && pc.priceInfo.priceVal !== null).length;
      const hasCompleteDates = Boolean(pageParams.checkin && pageParams.checkout);
      const noDatesSelected = Boolean(!hasCompleteDates && rawCards.length > 0 && document.readyState === "complete");
      const domBreakageSuspected = Boolean(
        hasCompleteDates &&
        rawCards.length > 0 &&
        pricedCardsCount === 0 &&
        document.readyState === "complete" &&
        (Date.now() - contentBootTimeMs) >= BLANK_HYDRATION_GRACE_MS
      );
      const allResultsLoaded = !domBreakageSuspected && totalResultsCount !== null && (totalResultsCount <= 25 || loadedInZoneCount >= totalResultsCount);

      const propNamesById = Object.create(null);
      const availableIds = [];
      const soldOutIds = [];
      const notInTopIds = [];

      if (!domBreakageSuspected) {
        for (const it of zoneOwnItems) {
          propNamesById[it.id] = it.name;
          const exceedsConfiguredMax = Boolean(
            Number.isInteger(it.maxPax) &&
            Number.isInteger(pageParams.adults) &&
            pageParams.adults > it.maxPax
          );
          if (seenAvailableOwnIds.has(it.id)) {
            availableIds.push(it.id);
          } else if (exceedsConfiguredMax) {
            continue;
          } else if (seenSoldOutOwnIds.has(it.id) || allResultsLoaded) {
            soldOutIds.push(it.id);
          } else {
            notInTopIds.push(it.id);
          }
        }
      }

      const activeMinLosSet = new Set(cachedMinLosIds.filter(id => Object.hasOwn(propNamesById, id)));
      const minLosNames = Array.from(activeMinLosSet).map(id => propNamesById[id]);
      const soldOutNames = soldOutIds.filter(id => !activeMinLosSet.has(id)).map(id => propNamesById[id]);
      const notInTopNames = notInTopIds.filter(id => !activeMinLosSet.has(id)).map(id => propNamesById[id]);

      renderAvailabilityAndCurrencyBanner({
        currencyMismatch,
        pageCurrency,
        configuredCurrency,
        minLosNames,
        soldOutNames,
        notInTopNames,
        loadedCount: loadedInZoneCount,
        nights: pageParams.nights,
        jumpRefComp: firstRefComp,
        domBreakageSuspected,
        noDatesSelected,
        suggestedOwnCandidates: pageSuggestedOwnCandidates,
        pageParamsBanner: pageParams,
        rawCardsCount: rawCards.length
      });

      let detectedCountryCode = "";
      {
        const ccInZone = Object.create(null);
        const ccAll = Object.create(null);
        for (const entry of parsedCards) {
          if (!entry.countryCode) continue;
          ccAll[entry.countryCode] = (ccAll[entry.countryCode] || 0) + 1;
          if (!entry.isOutsideSearchZone) {
            ccInZone[entry.countryCode] = (ccInZone[entry.countryCode] || 0) + 1;
          }
        }
        const pickDominant = (mapObj) => {
          let best = "";
          let bestCnt = 0;
          for (const [k, v] of Object.entries(mapObj)) {
            if (v > bestCnt) { bestCnt = v; best = k; }
          }
          return best;
        };
        detectedCountryCode = pickDominant(ccInZone) || pickDominant(ccAll);
        if (!detectedCountryCode) {
          const bcEl = document.querySelector('[data-testid="breadcrumbs"], nav[aria-label*="breadcrumb" i], nav[aria-label*="ruta" i], ol.bui-breadcrumb');
          if (bcEl) {
            detectedCountryCode = inferCountryCodeFromTextLocal(bcEl.textContent || "");
          }
        }
        if (!detectedCountryCode) {
          detectedCountryCode = inferCountryCodeFromUrlLocal(window.location.href);
        }
      }

      const nStayInsp = Math.max(1, pageParams.nights || 1);
      const primaryRefKeyInsp = pageSuggestedPrices[0]?.refCompKey || pageFallbackSuggested?.refCompKey || "";
      const sortedValidForInsp = [...validCompetitors].sort(
        (a, b) => (a.priceVal - b.priceVal) || ((a.visiblePos ?? 999) - (b.visiblePos ?? 999))
      );
      const compEntryKey = (c) => String(c.slug || normalizeFold(c.titleRaw || ""));
      let inspPool = sortedValidForInsp.slice(0, 4).map((c, idx) => ({ c, rank: idx + 1 }));
      if (primaryRefKeyInsp) {
        const alreadyInTop = inspPool.some(item => compEntryKey(item.c) === primaryRefKeyInsp || normalizeFold(item.c.titleRaw || "") === normalizeFold(primaryRefKeyInsp));
        if (!alreadyInTop) {
          const validRefIdx = sortedValidForInsp.findIndex(c => compEntryKey(c) === primaryRefKeyInsp || normalizeFold(c.titleRaw || "") === normalizeFold(primaryRefKeyInsp));
          if (validRefIdx >= 0) {
            inspPool.push({ c: sortedValidForInsp[validRefIdx], rank: validRefIdx + 1 });
          } else {
            const nearRef = nearbyCompetitors.find(c => compEntryKey(c) === primaryRefKeyInsp || normalizeFold(c.titleRaw || "") === normalizeFold(primaryRefKeyInsp));
            if (nearRef) inspPool.push({ c: nearRef, rank: 1 });
          }
        }
      }
      if (inspPool.length === 0 && nearbyCompetitors.length > 0) {
        const nearFiltered = effectiveNearbyRadiusKm > 0
          ? nearbyCompetitors.filter(c => c.distanceKm !== null && c.distanceKm <= effectiveNearbyRadiusKm)
          : nearbyCompetitors;
        const nearSrc = nearFiltered.length > 0 ? nearFiltered : nearbyCompetitors;
        inspPool = [...nearSrc]
          .sort((a, b) => (a.priceVal - b.priceVal) || ((a.distanceKm ?? 999) - (b.distanceKm ?? 999)))
          .slice(0, 3)
          .map((c, idx) => ({ c, rank: idx + 1 }));
      }
      const pageTopCompetitors = inspPool.slice(0, 5).map(({ c, rank }) => {
        const cKey = compEntryKey(c);
        const isRefFlag = Boolean(primaryRefKeyInsp && (cKey === primaryRefKeyInsp || normalizeFold(c.titleRaw || "") === normalizeFold(primaryRefKeyInsp)));
        return {
          name: sanitizePropertyTitle(c.titleRaw).slice(0, 90),
          slug: String(c.slug || "").slice(0, 120),
          pricePerNight: nStayInsp >= 2 ? Math.floor(c.priceVal / nStayInsp) : roundCopyInt(c.priceVal),
          rank,
          isRef: isRefFlag,
          isNearby: Boolean(c.isOutsideSearchZone),
          distanceKm: Number.isFinite(Number(c.distanceKm)) ? Math.round(Number(c.distanceKm) * 10) / 10 : null,
          usedOrig: Boolean(c.usedOriginalPrice)
        };
      });
      const pageDiscardSummary = {
        outsideZone: discardOutsideZoneCount,
        manualIgnored: discardManualIgnoredCount,
        lowQuality: discardLowQualityCount,
        validPool: validCompetitors.length
      };

      const hasActiveFiltersFlag = Boolean(new URLSearchParams(window.location.search).get("nflt"));
      if (pageParams.destKey && pageParams.checkin && pageParams.adults >= 1 && !isSyncingAvail) {
        const availSig = [
          domBreakageSuspected ? "DOM:1" : "DOM:0",
          pageParams.destKey,
          detectedCountryCode || "NONE",
          pageParams.checkin,
          pageParams.adults,
          pageParams.nights,
          hasActiveFiltersFlag ? "FLT:1" : "FLT:0",
          allResultsLoaded ? "ALL:1" : "ALL:0",
          currencyMismatch ? pageCurrency : "OK",
          configuredCurrency,
          availableIds.sort().join(","),
          soldOutIds.sort().join(","),
          notInTopIds.sort().join(","),
          pageSuggestedPrices.map(sp => `${sp.propId}:${sp.targetPerNight}:${sp.isUnchanged ? 1 : 0}:${sp.noCompetitors ? 1 : 0}:${sp.marginMode2N || "per_night"}:${sp.refCompKey || ""}:${sp.refCompPricePerNight ?? ""}:${sp.appliedMargin ?? ""}:${sp.usedOriginalPrice ? 1 : 0}:${sp.isNearbyRef ? 1 : 0}:${sp.nearbyDistanceKm ?? ""}:${sp.rankClamped ? 1 : 0}:${sp.prevRankPrice ?? ""}`).sort().join(","),
          pageSuggestedOwnCandidates.map(c => `${c.cleanKey}:${c.rank ?? ""}:${c.pricePerNight ?? ""}`).sort().join(","),
          pageMaxPaxUpgrades.map(u => `${u.propId}:${u.observedAdults}`).sort().join(","),
          pageFallbackSuggested ? `FB:${pageFallbackSuggested.targetPerNight}:${pageFallbackSuggested.noCompetitors ? 1 : 0}:${pageFallbackSuggested.marginMode2N || "per_night"}:${pageFallbackSuggested.refCompKey || ""}:${pageFallbackSuggested.refCompPricePerNight ?? ""}:${pageFallbackSuggested.appliedMargin ?? ""}:${pageFallbackSuggested.usedOriginalPrice ? 1 : 0}:${pageFallbackSuggested.isNearbyRef ? 1 : 0}:${pageFallbackSuggested.nearbyDistanceKm ?? ""}:${pageFallbackSuggested.rankClamped ? 1 : 0}:${pageFallbackSuggested.prevRankPrice ?? ""}` : "FB:0",
          `INSP:${pageTopCompetitors.map(c => `${c.slug || c.name}:${c.pricePerNight}:${c.isRef ? 1 : 0}`).join(",")}|${pageDiscardSummary.outsideZone}:${pageDiscardSummary.manualIgnored}:${pageDiscardSummary.lowQuality}:${pageDiscardSummary.validPool}`
        ].join("|");

        if (availSig !== lastAvailSyncSig) {
          lastAvailSyncSig = availSig;
          isSyncingAvail = true;
          pendingAvailResync = false;
          browser.runtime.sendMessage({
            action: "syncPageAvailabilitySnapshot",
            holidayMarketInsight: latestHolidayMarketInsight ? latestHolidayMarketInsight.fullText : "",
            destKey: pageParams.destKey,
            countryCode: detectedCountryCode,
            checkin: pageParams.checkin,
            checkout: pageParams.checkout,
            adults: pageParams.adults,
            nights: pageParams.nights,
            totalResultsCount,
            loadedCardsCount: loadedInZoneCount,
            allResultsLoaded: Boolean(allResultsLoaded),
            hasActiveFilters: hasActiveFiltersFlag,
            availablePropIds: availableIds,
            soldOutPropIds: soldOutIds,
            notInTopPropIds: notInTopIds,
            propNamesById,
            suggestedPrices: pageSuggestedPrices,
            suggestedOwnCandidates: pageSuggestedOwnCandidates,
            fallbackSuggested: pageFallbackSuggested,
            topCompetitors: pageTopCompetitors,
            discardSummary: pageDiscardSummary,
            maxPaxUpgrades: pageMaxPaxUpgrades,
            domStats: {
              rawCards: rawCards.length,
              parsedCards: parsedCards.length,
              pricedCards: pricedCardsCount,
              loadedInZone: loadedInZoneCount,
              domBreakageSuspected
            },
            currencyMismatch,
            pageCurrency,
            configuredCurrency
          }).then(res => {
            isSyncingAvail = false;
            let didSchedule = false;
            if (res && res.ok) {
              if (res.ref1nCaps !== undefined) {
                const prevCapSig = JSON.stringify(cachedRef1nCapsForPage || null);
                const nextCapSig = JSON.stringify(res.ref1nCaps || null);
                if (prevCapSig !== nextCapSig) {
                  cachedRef1nCapsForPage = res.ref1nCaps || null;
                  didSchedule = true;
                  scheduleScan(80);
                }
              }
              if (Array.isArray(res.minLosPropIds)) {
                const nextStr = [...res.minLosPropIds].sort().join(",");
                const prevStr = [...cachedMinLosIds].sort().join(",");
                if (nextStr !== prevStr) {
                  cachedMinLosIds = res.minLosPropIds;
                  didSchedule = true;
                  scheduleScan(80);
                }
              }
            }
            if (pendingAvailResync) {
              pendingAvailResync = false;
              lastAvailSyncSig = "";
              if (!didSchedule) scheduleScan(60);
            }
          }).catch(() => {
            isSyncingAvail = false;
            if (pendingAvailResync) {
              pendingAvailResync = false;
              lastAvailSyncSig = "";
              scheduleScan(60);
            }
          });
        }
      }
    }
    if (rawCards.length > 0 && !isSyncCursorActive) setWorkingCursorState(false);


  }

  // ============================================================================
  // RESALTADOR INCREMENTAL DE PALABRAS CLAVE COMPATIBLE CON REACT (TreeWalker + <mark>)
  // ============================================================================
  const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "NOSCRIPT", "TEXTAREA", "INPUT", "SELECT", "OPTION", "CODE", "PRE", "SVG", "CANVAS"]);
  const SKIP_CONTAINERS_SELECTOR = [
    `.${KW_MARK_CLASS}`,
    `.${TITLE_MARK_CLASS}`,
    `[${RIBBON_ATTR}]`,
    `#${AVAIL_BANNER_ID}`,
    "#brp-hud-toast",
    "#brp-filter-sync-bar",
    "#brp-kw-picker-bar",
    "#brp-kw-sel-chip",
    '[data-brp-ui="1"]',
    '[role="dialog"]',
    '[role="listbox"]',
    '[role="menu"]',
    '[aria-live]',
    '[data-testid="searchbox-dates-container"]',
    '[data-testid="occupancy-popup"]',
    '[data-testid="price-and-discounted-price"]',
    '[data-testid="map-container"]',
    ".bui-calendar"
  ].join(", ");

  function buildFoldedWithMap(origText) {
    let folded = "";
    const origIdxMap = [];
    for (let i = 0; i < origText.length; i++) {
      const ch = origText[i];
      const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      for (let k = 0; k < base.length; k++) {
        folded += base[k];
        origIdxMap.push(i);
      }
    }
    return { folded, origIdxMap };
  }

  function unwrapAllCompositeKeywordControls() {
    document.querySelectorAll('[data-brp-kw-el="1"]').forEach(el => {
      el.removeAttribute("data-brp-kw-el");
      el.style.removeProperty("--brp-kw-bg");
      el.style.removeProperty("--brp-kw-fg");
    });
  }

  function unwrapAllKeywordMarks() {
    unwrapAllCompositeKeywordControls();
    const marks = document.querySelectorAll(`mark.${KW_MARK_CLASS}`);
    marks.forEach(mark => {
      const parent = mark.parentNode;
      if (!parent) return;
      parent.replaceChild(document.createTextNode(mark.textContent || ""), mark);
      parent.normalize();
    });
  }

  function scanCompositeKeywordControls(kwRoot, activeKeywords) {
    if (!kwRoot || !Array.isArray(activeKeywords) || activeKeywords.length === 0) return;
    const selector = [
      '[data-testid="sorters-dropdown-trigger"]',
      '[data-testid*="filter" i] label',
      '[data-testid*="pill" i]',
      'button',
      '[role="button"]',
      '[data-testid="property-card"] [data-testid*="ribbon" i]',
      '[data-testid="property-card"] [data-testid*="facility" i]'
    ].join(", ");
    const els = kwRoot.querySelectorAll(selector);
    for (const el of els) {
      if (!el || el.closest(SKIP_CONTAINERS_SELECTOR)) continue;
      if (el.hasAttribute("data-brp-kw-el")) continue;
      if (el.querySelector(`mark.${KW_MARK_CLASS}`)) continue;
      const rawTxt = String(el.textContent || "").replace(/\s+/g, " ").trim();
      if (rawTxt.length < 2 || rawTxt.length > 140) continue;
      const folded = normalizeFold(rawTxt);
      if (!folded) continue;
      for (const kw of activeKeywords) {
        if (folded.includes(kw.phraseFold)) {
          el.setAttribute("data-brp-kw-el", "1");
          el.style.setProperty("--brp-kw-bg", kw.color);
          el.style.setProperty("--brp-kw-fg", getContrastText(kw.color));
          break;
        }
      }
    }
  }

  function computeKeywordsSignature(enabled, keywordsList) {
    if (!enabled || !Array.isArray(keywordsList) || keywordsList.length === 0) return "OFF";
    return keywordsList
      .map(kw => `${normalizeFold(kw.phrase || "")}:${sanitizeHex(kw.color, "#fde047")}`)
      .filter(s => !s.startsWith(":"))
      .sort()
      .join("|");
  }

  const foldedTextCache = new WeakMap();
  const checkedNoMatchNodes = new WeakMap();

  function getCachedFoldedWithMap(textNode) {
    const orig = textNode.nodeValue || "";
    const cached = foldedTextCache.get(textNode);
    if (cached && cached.orig === orig) {
      return cached;
    }
    const built = { orig, ...buildFoldedWithMap(orig) };
    foldedTextCache.set(textNode, built);
    checkedNoMatchNodes.delete(textNode);
    return built;
  }

  function scanGlobalKeywords(forceRewrap = false) {
    const nextSig = computeKeywordsSignature(catalogState.keywordsHighlightEnabled, catalogState.keywords);

    if (forceRewrap || nextSig !== lastAppliedKeywordsSig) {
      unwrapAllKeywordMarks();
      lastAppliedKeywordsSig = nextSig;
    }

    if (nextSig === "OFF" || !document.body) {
      return;
    }

    const activeKeywords = catalogState.keywords
      .map(kw => ({
        id: kw.id || "",
        phraseFold: normalizeFold(kw.phrase || ""),
        color: sanitizeHex(kw.color, "#fde047")
      }))
      .filter(kw => kw.phraseFold.length >= 2)
      .sort((a, b) => b.phraseFold.length - a.phraseFold.length);

    if (activeKeywords.length === 0) return;

    const kwRoot = document.querySelector('#bodyconstraint, #basiclayout, [data-testid="search-page-main"], main') || document.body;
    const textNodes = [];
    const walker = document.createTreeWalker(kwRoot, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || node.nodeValue.trim().length < 2) {
          return NodeFilter.FILTER_REJECT;
        }
        if (!forceRewrap) {
          const skipRec = checkedNoMatchNodes.get(node);
          if (skipRec && skipRec.sig === nextSig && skipRec.orig === node.nodeValue) {
            return NodeFilter.FILTER_REJECT;
          }
        }
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (SKIP_TAGS.has(parent.tagName)) return NodeFilter.FILTER_REJECT;
        if (parent.closest(SKIP_CONTAINERS_SELECTOR)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    let current;
    while ((current = walker.nextNode())) {
      textNodes.push(current);
    }

    for (const textNode of textNodes) {
      const { orig, folded, origIdxMap } = getCachedFoldedWithMap(textNode);
      if (!folded) continue;

      const matches = [];
      for (const kw of activeKeywords) {
        let searchFrom = 0;
        while (searchFrom < folded.length) {
          const idx = folded.indexOf(kw.phraseFold, searchFrom);
          if (idx === -1) break;
          const endFold = idx + kw.phraseFold.length - 1;
          const origStart = origIdxMap[idx];
          const origEnd = (endFold + 1 < origIdxMap.length ? origIdxMap[endFold + 1] : orig.length);

          const overlaps = matches.some(m => !(origEnd <= m.start || origStart >= m.end));
          if (!overlaps && origEnd > origStart) {
            matches.push({ start: origStart, end: origEnd, color: kw.color, id: kw.id });
          }
          searchFrom = idx + kw.phraseFold.length;
        }
      }

      if (matches.length === 0) {
        checkedNoMatchNodes.set(textNode, { sig: nextSig, orig });
        continue;
      }
      matches.sort((a, b) => a.start - b.start);

      const frag = document.createDocumentFragment();
      let cursor = 0;
      for (const m of matches) {
        if (m.start > cursor) {
          frag.appendChild(document.createTextNode(orig.slice(cursor, m.start)));
        }
        const mark = document.createElement("mark");
        mark.className = KW_MARK_CLASS;
        mark.style.setProperty("background-color", m.color, "important");
        mark.style.setProperty("color", getContrastText(m.color), "important");
        mark.textContent = orig.slice(m.start, m.end);
        frag.appendChild(mark);
        cursor = m.end;
      }
      if (cursor < orig.length) {
        frag.appendChild(document.createTextNode(orig.slice(cursor)));
      }

      if (textNode.parentNode) {
        textNode.parentNode.replaceChild(frag, textNode);
      }
    }
    scanCompositeKeywordControls(kwRoot, activeKeywords);
  }

  function clearAllExtensionDecorationsFromDom() {
    const floatBar = document.getElementById(TAGGING_FLOAT_BAR_ID);
    if (floatBar) floatBar.remove();
    const availBanner = document.getElementById(AVAIL_BANNER_ID);
    if (availBanner) availBanner.remove();
    const hudEl = document.getElementById("brp-hud-toast");
    if (hudEl) hudEl.remove();
    const holEl = document.getElementById("brp-holiday-banner");
    if (holEl) holEl.remove();
    const filterBar = document.getElementById("brp-filter-sync-bar");
    if (filterBar) filterBar.remove();
    const pickerBar = document.getElementById("brp-kw-picker-bar");
    if (pickerBar) pickerBar.remove();
    const selChip = document.getElementById("brp-kw-sel-chip");
    if (selChip) selChip.remove();
    document.querySelectorAll('[data-brp-kw-hover="1"]').forEach(el => el.removeAttribute("data-brp-kw-hover"));
    unwrapAllCompositeKeywordControls();
    setWorkingCursorState(false);
    resetTabSignalTitle();
    document.querySelectorAll(`[${RIBBON_ATTR}]`).forEach(el => el.remove());
    document.querySelectorAll(`.${CARD_ACCENT_CLASS}, .${CARD_REF_COMP_CLASS}, .${CARD_FLAT_COMP_CLASS}, .${CARD_ALT_COMP_CLASS}, .${CARD_IGN_MANUAL_CLASS}, .${CARD_IGN_QUALITY_CLASS}, .${CARD_IGN_LOSS_CLASS}`).forEach(card => {
      card.classList.remove(CARD_ACCENT_CLASS, CARD_REF_COMP_CLASS, CARD_FLAT_COMP_CLASS, CARD_ALT_COMP_CLASS, CARD_IGN_MANUAL_CLASS, CARD_IGN_QUALITY_CLASS, CARD_IGN_LOSS_CLASS);
      card.style.removeProperty("--brp-card-hl");
      card.style.removeProperty("--brp-ref-hl");
      card.style.removeProperty("--brp-ref-fg");
    });
    document.querySelectorAll(`mark.${TITLE_MARK_CLASS}, mark.${KW_MARK_CLASS}, mark[data-brp-hl]`).forEach(mk => {
      const p = mk.parentNode;
      if (!p) return;
      p.replaceChild(document.createTextNode(mk.textContent || ""), mk);
      p.normalize();
    });
    lastAppliedKeywordsSig = "";
  }

  let lastHotelAvailSig = "";

  function scanHotelDirectAvailability() {
    if (!pathLower.startsWith("/hotel/")) return;
    if (!extensionEnabled) return;
    const slug = extractSlugFromHref(window.location.pathname);
    const cc = extractCountryCodeFromHref(window.location.pathname);
    let sp;
    try {
      sp = new URLSearchParams(window.location.search);
    } catch {
      return;
    }
    const checkin = String(sp.get("checkin") || "").trim();
    const checkout = String(sp.get("checkout") || "").trim();
    const adults = Number(sp.get("group_adults") || 2);
    if (!slug) return;
    if (checkin && checkout && checkout <= checkin) return;

    const hasBookablePrice = Boolean(
      document.querySelector('#hprt-table .hprt-price-price, #hprt-table [data-testid="price-and-discounted-price"], .hprt-table .bui-price-display__value, [data-testid="availability-table"] [data-testid="price-and-discounted-price"], select.hprt-nos-select')
    );
    const hasNoAvailBanner = Boolean(
      document.querySelector('#no_availability_msg, .hp-rt__no-availability, .hp-availability-no-rooms, .no_av_banner, [data-testid="no-availability-banner"], [data-testid*="no-availability"]')
    );
    const focusedEls = document.querySelectorAll('#hp_availability_style_changes, #availability_target, [data-testid="availability-section"], #maxotelRoomArea, #maxotel_rooms, .hprt-container, #no_availability_msg, .hp-rt__no-availability, .hp-availability-no-rooms, .no_av_banner, [data-testid="no-availability-banner"], [data-testid*="no-avail"], [data-testid*="soldout"], .bui-alert--error, .bui-alert--warning');
    let availText = "";
    focusedEls.forEach(el => {
      availText += " " + String(el.textContent || "");
    });
    let verdict = parseHotelPageAvailabilityText(availText, hasBookablePrice);
    if (!verdict || verdict.status === "unknown") {
      verdict = parseHotelPageAvailabilityText(String(document.body?.innerText || "").slice(0, 14000), hasBookablePrice);
    }
    if ((!verdict || verdict.status === "unknown") && !hasBookablePrice && hasNoAvailBanner) {
      verdict = { status: "unavailable", minNights: null };
    }
    if (!verdict || verdict.status === "unknown") return;

    const sig = `${slug}|${checkin}|${checkout}|${verdict.status}|${verdict.minNights || 0}`;
    if (sig === lastHotelAvailSig) return;
    lastHotelAvailSig = sig;

    const safeAdults = Number.isInteger(adults) && adults >= 1 && adults <= 30 ? adults : 2;
    const datesLabel = (checkin && checkout) ? `${checkin} → ${checkout}` : "";
    browser.runtime.sendMessage({
      action: "reportHotelPageAvailability",
      slug,
      countryCode: cc,
      checkin,
      checkout,
      adults: safeAdults,
      status: verdict.status,
      minNights: verdict.minNights
    }).then(res => {
      if (res && res.ok && res.fromVerifyBtn) {
        const finalDatesLabel = res.datesLabel || datesLabel;
        let kind = "ok";
        let detail = getMsg("hudHotelVerifyAvail", `🟢 Disponible para ${finalDatesLabel} (confirmado)`, { dates: finalDatesLabel });
        if (verdict.status === "minlos") {
          kind = "warn";
          detail = getMsg("hudHotelVerifyMinLos", `🟡 Estancia mínima de ${verdict.minNights || 2} noches para ${finalDatesLabel} (confirmado)`, { nights: verdict.minNights || 2, dates: finalDatesLabel });
        } else if (verdict.status === "unavailable") {
          kind = "warn";
          detail = getMsg("hudHotelVerifyUnavail", `🔴 No disponible para ${finalDatesLabel} (confirmado)`, { dates: finalDatesLabel });
        }
        showBookingHudToast({
          kind,
          title: getMsg("hudHotelVerifyTitle", "🔎 Ficha verificada"),
          detail,
          durationMs: 6500
        });
      }
    }).catch(() => {});
  }

  function runFullPass(forceKeywordRewrap = false) {
    if (isMutatingDom) return;
    isMutatingDom = true;
    if (observer) {
      observer.disconnect();
      observedTargetNode = null;
    }
    try {
      if (!extensionEnabled) {
        clearAllExtensionDecorationsFromDom();
        return;
      }
      syncTaggingFloatingBar();
      syncKeywordPickerBar();
      scanOwnProperties();
      scanHotelDirectAvailability();
      if (contentCurrentHolidayInfo) renderPersistentHolidayBanner(contentCurrentHolidayInfo, true);
      scanGlobalKeywords(forceKeywordRewrap);
    } finally {
      isMutatingDom = false;
      syncObserverState();
    }
  }

  function scheduleScan(delayMs = 300) {
    if (isMutatingDom) return;
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      scanTimer = null;
      runFullPass(false);
    }, delayMs);
  }

  function scheduleHydrationPasses() {
    hydrationTimers.forEach(t => clearTimeout(t));
    hydrationTimers = [];
    const delays = pathLower.startsWith("/hotel/") ? [500, 1600, 3500, 6500, 11000] : [500, 1600, 3500, 7000, 12000];
    delays.forEach(ms => {
      const tid = setTimeout(() => {
        runFullPass(false);
      }, ms);
      hydrationTimers.push(tid);
    });
  }

  let observedTargetNode = null;
  let lastFocusRescanMs = 0;

  function syncObserverState() {
    const needsObserver = extensionEnabled && Boolean(
      pathLower.startsWith("/hotel/") ||
      catalogState.taggingModeEnabled ||
      catalogState.keywordPickerModeEnabled ||
      (catalogState.items || []).length > 0 ||
      (catalogState.keywordsHighlightEnabled && (catalogState.keywords || []).length > 0) ||
      (catalogState.brandPatterns || []).length > 0
    );
    const targetNode = document.querySelector('#bodyconstraint, #basiclayout, [data-testid="search-page-main"], main') || document.body;
    if (needsObserver && targetNode) {
      if (!observer) {
        observer = new MutationObserver((mutations) => {
          if (isMutatingDom) return;
          let shouldFastAttrRescan = false;
          for (const m of mutations) {
            if (m.type === "childList") {
              scheduleScan(300);
              return;
            }
            if (
              m.type === "attributes" &&
              catalogState.highlightEnabled &&
              (catalogState.items || []).length > 0 &&
              m.target &&
              m.target.nodeType === 1 &&
              ((m.target.matches && m.target.matches(CARD_SELECTORS)) || (m.target.closest && m.target.closest(CARD_SELECTORS)))
            ) {
              shouldFastAttrRescan = true;
            }
          }
          if (shouldFastAttrRescan) scheduleScan(180);
        });
      }
      if (!observedTargetNode || !observedTargetNode.isConnected || observedTargetNode !== targetNode) {
        observer.disconnect();
        observer.observe(targetNode, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
        observedTargetNode = targetNode;
      }
    } else if (!needsObserver && observer) {
      observer.disconnect();
      observer = null;
      observedTargetNode = null;
    }
  }

  function applyRawCatalog(raw) {
    const obj = raw && typeof raw === "object" ? raw : {};
    catalogState = {
      highlightEnabled: obj.highlightEnabled !== false,
      crossZoneHighlightEnabled: obj.crossZoneHighlightEnabled !== false,
      compareFloorRateEnabled: obj.compareFloorRateEnabled !== false,
      rankingEnabled: obj.rankingEnabled !== false,
      ignoreLowReviewCompetitors: obj.ignoreLowReviewCompetitors !== false,
      smoothFlatCompetitorEnabled: obj.smoothFlatCompetitorEnabled !== false,
      useOriginalUndiscountedPrice: Boolean(obj.useOriginalUndiscountedPrice),
      nearbyFallbackRadiusKm: normalizeNearbyFallbackRadiusKm(obj.nearbyFallbackRadiusKm, DEFAULT_NEARBY_FALLBACK_RADIUS_KM),
      availabilityAlertsEnabled: obj.availabilityAlertsEnabled !== false,
      copyHighlightUnchangedEnabled: obj.copyHighlightUnchangedEnabled !== false,
      keywordsHighlightEnabled: obj.keywordsHighlightEnabled !== false,
      taggingModeEnabled: Boolean(obj.taggingModeEnabled),
      keywordPickerModeEnabled: Boolean(obj.keywordPickerModeEnabled),
      notifySoundEnabled: Boolean(obj.notifySoundEnabled),
      suggestedOwnAlertsEnabled: obj.suggestedOwnAlertsEnabled !== false,
      filterParityAlertsEnabled: obj.filterParityAlertsEnabled !== false,
      currency: normalizeCurrency(obj.currency, DEFAULT_CURRENCY),
      decimalSeparator: normalizeDecimalSeparator(obj.decimalSeparator),
      defaultColor: sanitizeHex(obj.defaultColor, DEFAULT_HL_COLOR),
      refCompetitorColor: sanitizeHex(obj.refCompetitorColor, DEFAULT_REF_COLOR),
      patternSuggestionColor: sanitizeHex(obj.patternSuggestionColor, DEFAULT_PATTERN_COLOR),
      zoneRules: (obj.zoneRules && typeof obj.zoneRules === "object") ? Object.assign(Object.create(null), obj.zoneRules) : Object.create(null),
      brandPatterns: Array.isArray(obj.brandPatterns) ? obj.brandPatterns : [],
      ignoredCompetitors: Array.isArray(obj.ignoredCompetitors) ? obj.ignoredCompetitors : [],
      items: Array.isArray(obj.items) ? obj.items : [],
      keywords: Array.isArray(obj.keywords) ? obj.keywords : []
    };
  }

  async function refreshFromStorageAndPaint(withHydrationPasses = false) {
    try {
      const stored = await browser.storage.local.get(["propertiesCatalog", "uiLanguage", "extensionEnabled", "themeConfig", "syncState"]);
      extensionEnabled = stored.extensionEnabled !== false;
      contentAnimationsEnabled = !stored.themeConfig || stored.themeConfig.loaderAnimation !== false;
      contentActiveSeasonKind = resolveLocalSeasonCursorKind(stored.themeConfig);
      applyContentHudThemeConfig(stored.themeConfig);
      applySyncCursorFromState(stored.syncState);
      contentUiLang = resolveContentLang(stored.uiLanguage || "auto");
      applyRawCatalog(stored.propertiesCatalog);
      syncObserverState();
      runFullPass(false);
      if (withHydrationPasses) {
        scheduleHydrationPasses();
      }
    } catch {}
  }

  function initHighlighter() {
    refreshFromStorageAndPaint(true);

    browser.runtime.sendMessage({ action: "getTabGroupContext" })
      .then(ctxRes => {
        if (ctxRes && ctxRes.ok) {
          tabGroupContext = {
            groupId: Number.isInteger(ctxRes.groupId) ? ctxRes.groupId : -1,
            groupTitle: String(ctxRes.groupTitle || "").trim(),
            searchDestination: String(ctxRes.searchDestination || "").trim(),
            loaded: true
          };
          if (lastSyncCursorPayload) applySyncCursorFromState(lastSyncCursorPayload);
          contentActiveFlatCompInfo = (catalogState.smoothFlatCompetitorEnabled !== false && ctxRes.flatCompInfo && ctxRes.flatCompInfo.applied)
            ? ctxRes.flatCompInfo
            : null;
          const pNow = getPageSearchParams();
          const sigNow = (ctxRes.tabSignalsByPax && Number.isInteger(pNow.adults))
            ? ctxRes.tabSignalsByPax[String(pNow.adults)] || null
            : null;
          applyTabSignalTitlePrefix(sigNow);
          if (ctxRes.holidayInfo) {
            renderPersistentHolidayBanner(ctxRes.holidayInfo);
          } else {
            renderPersistentHolidayBanner(null);
          }
          lastAvailSyncSig = "";
          runFullPass(false);
        }
      })
      .catch(() => {});
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        lastAvailSyncSig = "";
      refreshFromStorageAndPaint(false);
    }
  });
  window.addEventListener("focus", () => {
    if (document.hidden || !extensionEnabled) return;
    const nowMs = Date.now();
    if (nowMs - lastFocusRescanMs < 1500) return;
    lastFocusRescanMs = nowMs;
    scheduleScan(120);
  });
  window.addEventListener("pageshow", () => {
    contentBootTimeMs = Date.now();
    lastAvailSyncSig = "";
    refreshFromStorageAndPaint(true);
  });
  window.addEventListener("load", () => {
    refreshFromStorageAndPaint(true);
  });

  if (browser?.storage?.onChanged) {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes.uiLanguage) {
        contentUiLang = resolveContentLang(changes.uiLanguage.newValue || "auto");
        document.querySelectorAll(`[${RIBBON_ATTR}]`).forEach(el => el.remove());
        dismissedBannerSig = "";
        runFullPass(false);
      }
      if (area === "local" && changes.extensionEnabled) {
        extensionEnabled = changes.extensionEnabled.newValue !== false;
        lastAvailSyncSig = "";
        dismissedBannerSig = "";
        runFullPass(true);
      }
      if (area === "local" && changes.syncState) {
        applySyncCursorFromState(changes.syncState.newValue);
      }
      if (area === "local" && changes.themeConfig) {
        contentAnimationsEnabled = !changes.themeConfig.newValue || changes.themeConfig.newValue.loaderAnimation !== false;
        contentActiveSeasonKind = resolveLocalSeasonCursorKind(changes.themeConfig.newValue);
        applyContentHudThemeConfig(changes.themeConfig.newValue);
        const fb = document.getElementById(TAGGING_FLOAT_BAR_ID);
        if (fb) fb.classList.toggle("brp-no-anim", !contentAnimationsEnabled);
        const holBanner = document.getElementById("brp-holiday-banner");
        if (holBanner) {
          holBanner.classList.toggle("is-light", Boolean(contentHudTheme.isLight));
          holBanner.classList.toggle("brp-no-anim", !contentAnimationsEnabled);
        }
      }
      if (area === "local" && changes.propertiesCatalog) {
        if (changes.propertiesCatalog.newValue && changes.propertiesCatalog.newValue.smoothFlatCompetitorEnabled === false) {
          contentActiveFlatCompInfo = null;
        }
        applyRawCatalog(changes.propertiesCatalog.newValue);
        lastAvailSyncSig = "";
        dismissedBannerSig = "";
        if (isSyncingAvail) pendingAvailResync = true;
        runFullPass(false);
      }
    });
  }

  let republishRetryTimer = null;

  let brpHudHideTimer = null;
  let brpHudRemainingMs = 0;
  let brpHudTimerStartMs = 0;

  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (catalogState.keywordPickerModeEnabled) {
        browser.runtime.sendMessage({ action: "setKeywordPickerMode", enabled: false }).catch(() => {});
        const pBar = document.getElementById("brp-kw-picker-bar");
        if (pBar) pBar.remove();
        const sChip = document.getElementById("brp-kw-sel-chip");
        if (sChip) sChip.remove();
        document.querySelectorAll('[data-brp-kw-hover="1"]').forEach(el => el.removeAttribute("data-brp-kw-hover"));
      }
      if (activeGraceCancelGroupId !== null) {
        const gid = activeGraceCancelGroupId;
        activeGraceCancelGroupId = null;
        const cur = document.getElementById("brp-hud-toast");
        if (cur) cur.remove();
        browser.runtime.sendMessage({ action: "cancelPendingCascadeFromHud", groupId: gid }).catch(() => {});
      }
    }
  });

  let activeKwPickerColor = "#00d4ff";
  let kwPickerHoverEl = null;
  let kwPickerRaf = null;

  function extractCleanPhraseFromElement(el) {
    if (!el) return "";
    const selTxt = String(window.getSelection ? (window.getSelection()?.toString() || "") : "").replace(/\s+/g, " ").trim();
    if (selTxt.length >= 2 && selTxt.length <= 80) return selTxt;
    const raw = String(el.textContent || "").replace(/\s+/g, " ").trim();
    if (raw.length >= 2 && raw.length <= 80) return raw;
    return "";
  }

  function resolveKwPickerTarget(rawTarget) {
    if (!rawTarget || rawTarget.nodeType !== 1) return null;
    if (rawTarget.closest('#brp-kw-picker-bar, #brp-kw-sel-chip, #brp-hud-toast, #brp-filter-sync-bar, [data-brp-ui="1"]')) return null;
    const preferred = rawTarget.closest('button, [role="button"], [data-testid="sorters-dropdown-trigger"], [data-testid*="filter" i] label, [data-testid*="pill" i], a, span, div');
    const cand = preferred || rawTarget;
    const txt = String(cand.textContent || "").replace(/\s+/g, " ").trim();
    if (txt.length >= 2 && txt.length <= 80) return cand;
    return null;
  }

  function clearKwPickerHover() {
    if (kwPickerHoverEl) {
      kwPickerHoverEl.removeAttribute("data-brp-kw-hover");
      kwPickerHoverEl = null;
    }
  }

  function syncKeywordPickerBar() {
    const existing = document.getElementById("brp-kw-picker-bar");
    if (!catalogState.keywordPickerModeEnabled) {
      if (existing) existing.remove();
      const sChip = document.getElementById("brp-kw-sel-chip");
      if (sChip) sChip.remove();
      clearKwPickerHover();
      return;
    }
    if (existing) return;
    if (!document.body) return;

    const bar = document.createElement("div");
    bar.id = "brp-kw-picker-bar";
    bar.setAttribute("data-brp-ui", "1");
    bar.setAttribute("role", "status");

    const title = document.createElement("span");
    title.className = "brp-kw-picker-title";
    title.textContent = contentUiLang === "en"
      ? "🎯 Pick text or element to highlight"
      : "🎯 Haz clic o subraya el texto a resaltar";

    const preview = document.createElement("span");
    preview.id = "brp-kw-picker-preview";
    preview.className = "brp-kw-picker-preview";
    preview.textContent = contentUiLang === "en" ? "Hover over Booking..." : "Pasa el ratón por Booking...";

    const swatchRow = document.createElement("div");
    swatchRow.className = "brp-kw-picker-swatches";
    PALETTE.slice(0, 8).forEach(hex => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = `brp-kw-swatch-dot${hex === activeKwPickerColor ? " is-active" : ""}`;
      dot.style.backgroundColor = hex;
      dot.title = hex;
      dot.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        activeKwPickerColor = hex;
        swatchRow.querySelectorAll(".brp-kw-swatch-dot").forEach(d => d.classList.toggle("is-active", d === dot));
      });
      swatchRow.appendChild(dot);
    });

    const btnDone = document.createElement("button");
    btnDone.type = "button";
    btnDone.className = "brp-kw-picker-done";
    btnDone.textContent = contentUiLang === "en" ? "✓ Done (Esc)" : "✓ Listo (Esc)";
    btnDone.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      btnDone.disabled = true;
      browser.runtime.sendMessage({ action: "setKeywordPickerMode", enabled: false }).catch(() => {});
      bar.remove();
      clearKwPickerHover();
    });

    bar.append(title, swatchRow, preview, btnDone);
    document.body.appendChild(bar);
  }

  document.addEventListener("mousemove", (ev) => {
    if (!extensionEnabled || !catalogState.keywordPickerModeEnabled) return;
    if (kwPickerRaf) return;
    const tx = ev.clientX;
    const ty = ev.clientY;
    kwPickerRaf = requestAnimationFrame(() => {
      kwPickerRaf = null;
      if (!catalogState.keywordPickerModeEnabled) return;
      const under = document.elementFromPoint(tx, ty);
      const tgt = resolveKwPickerTarget(under);
      if (kwPickerHoverEl !== tgt) {
        clearKwPickerHover();
        if (tgt) {
          tgt.setAttribute("data-brp-kw-hover", "1");
          kwPickerHoverEl = tgt;
        }
      }
      const prevEl = document.getElementById("brp-kw-picker-preview");
      if (prevEl) {
        const txt = extractCleanPhraseFromElement(tgt);
        prevEl.textContent = txt || (contentUiLang === "en" ? "Hover over Booking..." : "Pasa el ratón por Booking...");
      }
    });
  }, { passive: true });

  document.addEventListener("click", async (ev) => {
    if (!extensionEnabled || !catalogState.keywordPickerModeEnabled) return;
    const rawTgt = ev.target;
    if (rawTgt && rawTgt.closest && rawTgt.closest('#brp-kw-picker-bar, #brp-kw-sel-chip, [data-brp-ui="1"]')) {
      return;
    }
    const tgt = resolveKwPickerTarget(rawTgt) || kwPickerHoverEl;
    const phrase = extractCleanPhraseFromElement(tgt);
    if (!phrase || phrase.length < 2) return;
    ev.preventDefault();
    ev.stopPropagation();
    const res = await browser.runtime.sendMessage({
      action: "addKeywordFromPage",
      phrase,
      color: activeKwPickerColor
    }).catch(() => null);
    if (res && res.ok) {
      showBookingHudToast({
        kind: "ok",
        title: contentUiLang === "en" ? "✅ Keyword highlighted" : "✅ Palabra clave resaltada",
        detail: `"${phrase}"`,
        durationMs: 2800
      });
      refreshFromStorageAndPaint(true);
    }
  }, true);

  document.addEventListener("mouseup", () => {
    if (!extensionEnabled || !catalogState.keywordPickerModeEnabled) return;
    const oldChip = document.getElementById("brp-kw-sel-chip");
    if (oldChip) oldChip.remove();
    const sel = window.getSelection ? window.getSelection() : null;
    const txt = String(sel ? sel.toString() : "").replace(/\s+/g, " ").trim();
    if (!sel || sel.rangeCount === 0 || txt.length < 2 || txt.length > 80) return;
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;
    const chip = document.createElement("button");
    chip.id = "brp-kw-sel-chip";
    chip.setAttribute("data-brp-ui", "1");
    chip.type = "button";
    chip.textContent = contentUiLang === "en"
      ? `✨ Highlight "${txt.slice(0, 32)}${txt.length > 32 ? "..." : ""}"`
      : `✨ Resaltar "${txt.slice(0, 32)}${txt.length > 32 ? "..." : ""}"`;
    chip.style.left = `${Math.max(10, Math.min(window.innerWidth - 240, Math.round(rect.left)))}px`;
    chip.style.top = `${Math.max(54, Math.round(rect.bottom + 8))}px`;
    chip.addEventListener("click", async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      chip.remove();
      const res = await browser.runtime.sendMessage({
        action: "addKeywordFromPage",
        phrase: txt,
        color: activeKwPickerColor
      }).catch(() => null);
      if (res && res.ok) {
        if (sel.removeAllRanges) sel.removeAllRanges();
        showBookingHudToast({
          kind: "ok",
          title: contentUiLang === "en" ? "✅ Selection highlighted" : "✅ Selección resaltada",
          detail: `"${txt}"`,
          durationMs: 2800
        });
        refreshFromStorageAndPaint(true);
      }
    });
    (document.body || document.documentElement).appendChild(chip);
  });

  function playSoftNotifySound() {
    try {
      const AudioCtor = window.AudioContext;
      if (!AudioCtor) return;
      const ctx = new AudioCtor();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.08);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      setTimeout(() => { try { ctx.close(); } catch {} }, 250);
    } catch {}
  }

  function renderFilterPropagationPromptBar(msg) {
    const oldBar = document.getElementById("brp-filter-sync-bar");
    if (oldBar) oldBar.remove();
    if (!document.body || !msg) return;

    const gid = Number(msg.groupId);
    const affectedComp = Number(msg.affectedCompetitiveCount || 0);
    const sleepingDer = Number(msg.sleepingDerivedCount || 0);
    const bar = document.createElement("div");
    bar.id = "brp-filter-sync-bar";
    bar.setAttribute("data-brp-ui", "1");
    bar.setAttribute("role", "dialog");

    const txt = document.createElement("span");
    txt.className = "brp-fs-txt";
    const summary = String(msg.diffSummary || "");
    const countLabel = affectedComp > 0
      ? (contentUiLang === "en" ? `${affectedComp} active tab(s)` : `${affectedComp} pestaña(s) activas`)
      : (contentUiLang === "en" ? `${sleepingDer} sleeping/derived tab(s)` : `${sleepingDer} pestaña(s) dormidas/derivadas`);
    txt.textContent = contentUiLang === "en"
      ? `🧩 Filter changed (${summary}) · Apply to rest of group (${countLabel})?`
      : `🧩 Cambio de filtro (${summary}) · ¿Aplicar al resto del grupo (${countLabel})?`;

    const acts = document.createElement("div");
    acts.className = "brp-fs-actions";

    const btnAll = document.createElement("button");
    btnAll.type = "button";
    btnAll.className = "brp-fs-btn is-primary";
    btnAll.textContent = contentUiLang === "en" ? "✅ Apply to group" : "✅ Aplicar al grupo";
    btnAll.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      bar.remove();
      browser.runtime.sendMessage({
        action: "propagateFiltersToGroup",
        groupId: gid,
        sourceTabId: msg.sourceTabId,
        targetFilters: msg.targetFilters
      }).catch(() => {});
    });

    const btnOnly = document.createElement("button");
    btnOnly.type = "button";
    btnOnly.className = "brp-fs-btn";
    btnOnly.textContent = contentUiLang === "en" ? "Only this tab" : "Solo esta pestaña";
    btnOnly.addEventListener("click", () => bar.remove());

    const btnMute = document.createElement("button");
    btnMute.type = "button";
    btnMute.className = "brp-fs-btn";
    btnMute.textContent = contentUiLang === "en" ? "Don't ask in group" : "No preguntar aquí";
    btnMute.addEventListener("click", () => {
      bar.remove();
      browser.runtime.sendMessage({ action: "muteFilterPromptForGroup", groupId: gid }).catch(() => {});
    });

    acts.append(btnAll, btnOnly, btnMute);
    bar.append(txt, acts);
    document.body.appendChild(bar);
    setTimeout(() => {
      const cur = document.getElementById("brp-filter-sync-bar");
      if (cur === bar) cur.remove();
    }, 18000);
  }

  function showBookingHudToast(rawToastOpts = {}) {
    const {
      kind = "ok",
      title = "",
      detail = "",
      holidayText = "",
      anomalyText = "",
      infoText = "",
      durationMs = 3400,
      sticky = false,
      noAnim = false,
      toastTag = "",
      countdownMs = 0,
      graceGroupId = null,
      holidayTheme = "",
      holidayEmoji = "",
      playSound = false,
      actions = null
    } = rawToastOpts || {};
    if (!extensionEnabled && kind !== "info") return;
    if (document.hidden && !sticky) {
      pendingHiddenHudToast = { opts: { ...rawToastOpts, playSound: false }, expiresAt: Date.now() + 30000 };
      if (playSound && catalogState.notifySoundEnabled) playSoftNotifySound();
      return;
    }
    if (playSound && catalogState.notifySoundEnabled) {
      playSoftNotifySound();
    }
    const existing = document.getElementById("brp-hud-toast");
    // In-place update for countdown ticks so mouse hover & progress bar animation never break!
    if (existing && toastTag && existing.dataset.toastTag === toastTag) {
      const tSpan = existing.querySelector(".brp-hud-title-txt");
      if (tSpan) tSpan.textContent = String(title || getMsg("appName", "Precios Radar Pro"));
      const detEl = existing.querySelector(".brp-hud-detail");
      if (detEl && detail) detEl.textContent = String(detail);
      return;
    }

    if (brpHudHideTimer) {
      clearTimeout(brpHudHideTimer);
      brpHudHideTimer = null;
    }
    if (existing) existing.remove();
    activeGraceCancelGroupId = (graceGroupId !== null && graceGroupId !== undefined) ? Number(graceGroupId) : null;

    const toast = document.createElement("div");
    toast.id = "brp-hud-toast";
    if (toastTag) toast.dataset.toastTag = toastTag;
    const kindCls = kind === "err" ? "brp-hud-err"
      : kind === "warn" ? "brp-hud-warn"
      : kind === "holiday" ? "brp-hud-holiday"
      : "brp-hud-ok";
    const holCls = holidayTheme && holidayTheme !== "default" ? ` brp-hol-${holidayTheme}` : "";
    const lightCls = contentHudTheme.isLight ? " is-light" : "";
    toast.className = ((contentAnimationsEnabled && !noAnim) ? kindCls : `${kindCls} brp-no-anim`) + holCls + lightCls;
    toast.style.setProperty("--brp-hud-bg", contentHudTheme.bg);
    if (holidayTheme && holidayTheme !== "default") {
      toast.style.removeProperty("--brp-hud-fg");
      toast.style.removeProperty("--brp-hud-muted");
    } else {
      toast.style.setProperty("--brp-hud-fg", contentHudTheme.fg);
      toast.style.setProperty("--brp-hud-muted", contentHudTheme.muted);
    }
    toast.style.setProperty("--brp-hud-border", contentHudTheme.border);
    toast.style.setProperty("--brp-hud-accent", contentHudTheme.accent);
    toast.style.setProperty("--brp-hud-accent-fg", contentHudTheme.accentFg || "#ffffff");
    toast.setAttribute("role", kind === "err" || kind === "warn" ? "alert" : "status");
    toast.setAttribute("aria-live", "polite");

    const hdr = document.createElement("div");
    hdr.className = "brp-hud-hdr";
    const titleSpan = document.createElement("span");
    titleSpan.className = "brp-hud-title-txt";
    if (holidayEmoji) {
      const eSpan = document.createElement("span");
      eSpan.className = "brp-hol-emoji";
      eSpan.style.marginRight = "4px";
      eSpan.textContent = String(holidayEmoji);
      const tTxt = document.createElement("span");
      tTxt.textContent = String(title || getMsg("appName", "Precios Radar Pro"));
      titleSpan.append(eSpan, tTxt);
    } else {
      titleSpan.textContent = String(title || getMsg("appName", "Precios Radar Pro"));
    }
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "brp-hud-close";
    closeBtn.setAttribute("aria-label", contentUiLang === "en" ? "Close" : "Cerrar");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", () => {
      if (brpHudHideTimer) { clearTimeout(brpHudHideTimer); brpHudHideTimer = null; }
      if (activeGraceCancelGroupId !== null) {
        const gResId = activeGraceCancelGroupId;
        activeGraceCancelGroupId = null;
        browser.runtime.sendMessage({ action: "resumePending2NGrace", groupId: gResId }).catch(() => {});
      }
      toast.remove();
    });
    hdr.append(titleSpan, closeBtn);
    toast.appendChild(hdr);

    if (detail) {
      const det = document.createElement("div");
      det.className = "brp-hud-detail";
      det.textContent = String(detail);
      toast.appendChild(det);
    }
    if (holidayText) {
      const hEl = document.createElement("div");
      hEl.className = "brp-hud-sub is-holiday";
      hEl.textContent = String(holidayText);
      toast.appendChild(hEl);
    }
    if (anomalyText) {
      const aEl = document.createElement("div");
      aEl.className = "brp-hud-sub is-anomaly";
      aEl.textContent = String(anomalyText);
      toast.appendChild(aEl);
    }
    if (infoText) {
      const iEl = document.createElement("div");
      iEl.className = "brp-hud-sub is-info";
      iEl.textContent = String(infoText);
      toast.appendChild(iEl);
    }

    if (Number(countdownMs) > 0) {
      const track = document.createElement("div");
      track.className = "brp-hud-prog-track";
      const fill = document.createElement("div");
      fill.className = "brp-hud-prog-fill";
      fill.style.animationDuration = `${Number(countdownMs)}ms`;
      track.appendChild(fill);
      toast.appendChild(track);
    }

    if (Array.isArray(actions) && actions.length > 0) {
      const actRow = document.createElement("div");
      actRow.className = "brp-hud-actions";
      actions.forEach(act => {
        if (!act || !act.label) return;
        const b = document.createElement("button");
        b.type = "button";
        b.className = `brp-hud-btn${act.primary ? " is-primary" : ""}${act.extraClass ? ` ${act.extraClass}` : ""}`;
        b.textContent = String(act.label);
        b.addEventListener("click", () => {
          activeGraceCancelGroupId = null;
          if (typeof act.onClick === "function") act.onClick(toast);
        });
        actRow.appendChild(b);
      });
      toast.appendChild(actRow);
    }

    const isImportant = Boolean(anomalyText || holidayText || kind === "warn" || kind === "err");
    const baseMs = Math.max(2000, Number(durationMs) || 3400);
    brpHudRemainingMs = isImportant ? (baseMs + 1000) : baseMs;

    const armTimer = (ms) => {
      if (brpHudHideTimer) clearTimeout(brpHudHideTimer);
      brpHudTimerStartMs = Date.now();
      brpHudHideTimer = setTimeout(() => {
        brpHudHideTimer = null;
        activeGraceCancelGroupId = null;
        const cur = document.getElementById("brp-hud-toast");
        if (cur === toast) cur.remove();
      }, ms);
    };

    toast.addEventListener("mouseenter", () => {
      if (activeGraceCancelGroupId !== null) {
        browser.runtime.sendMessage({ action: "pausePending2NGrace", groupId: activeGraceCancelGroupId }).catch(() => {});
      }
      if (brpHudHideTimer) {
        clearTimeout(brpHudHideTimer);
        brpHudHideTimer = null;
        const elapsed = Date.now() - brpHudTimerStartMs;
        brpHudRemainingMs = Math.max(1500, brpHudRemainingMs - elapsed);
      }
    });
    toast.addEventListener("mouseleave", () => {
      if (activeGraceCancelGroupId !== null) {
        browser.runtime.sendMessage({ action: "resumePending2NGrace", groupId: activeGraceCancelGroupId }).catch(() => {});
      }
      if (!sticky && !brpHudHideTimer && document.body.contains(toast)) {
        armTimer(Math.max(1500, brpHudRemainingMs));
      }
    });

    (document.body || document.documentElement).appendChild(toast);
    if (!sticky) {
      armTimer(brpHudRemainingMs);
    } else {
      armTimer(16000);
    }
  }

  async function writeRichRatesToPageClipboard(plainText, htmlText) {
    return copyRichOrPlainToClipboard(plainText, htmlText);
  }

  const flushPendingGracePauseOnLeave = () => {
    if (activeGraceCancelGroupId !== null) {
      const gResId = activeGraceCancelGroupId;
      browser.runtime.sendMessage({ action: "resumePending2NGrace", groupId: gResId }).catch(() => {});
    }
  };
  window.addEventListener("pagehide", flushPendingGracePauseOnLeave);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      flushPendingGracePauseOnLeave();
    } else if (pendingHiddenHudToast) {
      const item = pendingHiddenHudToast;
      pendingHiddenHudToast = null;
      if (Date.now() <= item.expiresAt) {
        showBookingHudToast(item.opts);
      }
    }
  });

  if (browser?.runtime?.onMessage) {
    browser.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (!sender || sender.id !== browser.runtime.id || sender.tab) return false;
      if (msg && msg.action === "showFilterPropagationPrompt") {
        renderFilterPropagationPromptBar(msg);
        sendResponse({ ok: true });
        return false;
      }
      if (msg && msg.action === "setWorkingCursor") {
        setWorkingCursorState(Boolean(msg.active), msg.cursorKind || "", msg.accentColor || "");
        sendResponse({ ok: true });
        return false;
      }
      if (msg && msg.action === "showHolidayBanner") {
        renderPersistentHolidayBanner(msg.holidayInfo || null);
        sendResponse({ ok: true });
        return false;
      }
      if (msg && msg.action === "setFlatCompHighlight") {
        contentActiveFlatCompInfo = (msg.flatCompInfo && msg.flatCompInfo.applied)
          ? msg.flatCompInfo
          : null;
        const pNow = getPageSearchParams();
        const sigNow = (msg.tabSignalsByPax && Number.isInteger(pNow.adults))
          ? msg.tabSignalsByPax[String(pNow.adults)] || null
          : null;
        applyTabSignalTitlePrefix(sigNow);
        scheduleScan(40);
        sendResponse({ ok: true });
        return false;
      }
      if (msg && msg.action === "showBookingHudToast") {
        const actions = [];
        if (msg.switchBack2N && msg.switchBack2N.groupId !== undefined) {
          actions.push({
            label: msg.switchBack2N.btnLabel || "↩️ Avanzar en 2N",
            primary: true,
            onClick: (toastEl) => {
              toastEl.remove();
              browser.runtime.sendMessage({
                action: "switchBackTo2NFromHud",
                groupId: msg.switchBack2N.groupId,
                direction: msg.switchBack2N.direction || "next",
                originCheckin: msg.switchBack2N.originCheckin || ""
              }).catch(() => {});
            }
          });
        }
        if (msg.cancelGraceCascade && msg.cancelGraceCascade.groupId !== undefined) {
          actions.push({
            label: msg.cancelGraceCascade.btnLabel || "✕ Cancelar",
            primary: false,
            onClick: (toastEl) => {
              toastEl.remove();
              browser.runtime.sendMessage({
                action: "cancelPendingCascadeFromHud",
                groupId: msg.cancelGraceCascade.groupId
              }).catch(() => {});
            }
          });
        }
        if (msg.cancelAutoCopy) {
          actions.push({
            label: msg.cancelAutoCopy.btnLabel || "✕ Cancelar",
            primary: false,
            onClick: (toastEl) => {
              toastEl.remove();
              browser.runtime.sendMessage({ action: "cancelPendingAutoCopy" }).catch(() => {});
            }
          });
        }
        if (Array.isArray(msg.inspectButtons)) {
          msg.inspectButtons.forEach(ib => {
            if (!ib || !ib.dateIso || !ib.label) return;
            actions.push({
              label: ib.label,
              primary: Boolean(ib.primary),
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({
                  action: "jumpToDateFromHud",
                  groupId: ib.groupId,
                  dateIso: ib.dateIso,
                  nights: Number(ib.nights) === 2 ? 2 : 1
                }).catch(() => {});
              }
            });
          });
        }
        if (Array.isArray(msg.focusButtons)) {
          msg.focusButtons.forEach(fb => {
            if (!fb || !fb.label || !Number.isInteger(Number(fb.adults))) return;
            actions.push({
              label: fb.label,
              primary: false,
              extraClass: "is-focus",
              onClick: () => {
                browser.runtime.sendMessage({
                  action: "focusGroupPaxTabFromHud",
                  groupId: fb.groupId,
                  adults: Number(fb.adults)
                }).catch(() => {});
              }
            });
          });
        }
        if (msg.copyReadyAction && Number.isInteger(Number(msg.copyReadyAction.groupId))) {
          const actGid = Number(msg.copyReadyAction.groupId);
          const actText = String(msg.copyReadyAction.clipboardText || "");
          const actHtml = String(msg.copyReadyAction.clipboardHtml || "");
          actions.push({
            label: msg.copyReadyAction.label || getMsg("hudBtnCopyNow", "📋 Copiar ahora"),
            primary: true,
            onClick: (toastEl) => {
              toastEl.remove();
              if (actText) {
                writeRichRatesToPageClipboard(actText, actHtml).then((okLocal) => {
                  browser.runtime.sendMessage({
                    action: "copyGroupPricesFromHud",
                    groupId: actGid,
                    alreadyCopied: Boolean(okLocal)
                  }).catch(() => {});
                }).catch(() => {
                  browser.runtime.sendMessage({
                    action: "copyGroupPricesFromHud",
                    groupId: actGid,
                    alreadyCopied: false
                  }).catch(() => {});
                });
              } else {
                browser.runtime.sendMessage({
                  action: "copyGroupPricesFromHud",
                  groupId: actGid,
                  alreadyCopied: false
                }).catch(() => {});
              }
            }
          });
        }
        if (msg.restReminderAction && typeof msg.restReminderAction === "object") {
          const rPhase = Number(msg.restReminderAction.phase) === 2 ? 2 : 1;
          if (rPhase === 1) {
            actions.push({
              label: getMsg("hudRestBtnPlay", "🎮 Jugar 30s"),
              primary: true,
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "play_now" }).catch(() => {});
                showBookingHudToast({
                  kind: "ok",
                  title: getMsg("hudRestBtnPlay", "🎮 Jugar 30s"),
                  detail: getMsg("hudRestPlayReadyMsg", "🎮 Modo descanso activo. Abre el ícono de la extensión para jugar 30s y luego descansar 15 min."),
                  durationMs: 6500
                });
              }
            });
            actions.push({
              label: getMsg("hudRestBtnSnooze", "⏸️ +15 min"),
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "snooze_15" }).catch(() => {});
              }
            });
            actions.push({
              label: getMsg("hudRestBtnDismiss", "✅ Ya descansé"),
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "dismiss" }).catch(() => {});
              }
            });
          } else {
            actions.push({
              label: getMsg("hudRestBtnBreak15", "☕ Descanso 15 min"),
              primary: true,
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "start_break_15" }).catch(() => {});
              }
            });
            actions.push({
              label: getMsg("hudRestBtnContinue", "✅ Seguir"),
              onClick: (toastEl) => {
                toastEl.remove();
                browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "dismiss" }).catch(() => {});
              }
            });
          }
        }
        showBookingHudToast({ ...msg, actions });
        sendResponse({ ok: true });
        return false;
      }
      if (msg && msg.action === "performClipboardCopyAndToast") {
        if (!msg.ok) {
          showBookingHudToast({
            kind: msg.kind || "warn",
            title: msg.title || "",
            detail: msg.detail || "",
            holidayText: msg.holidayText || "",
            anomalyText: msg.anomalyText || "",
            infoText: msg.infoText || "",
            durationMs: msg.durationMs || 4800
          });
          sendResponse({ ok: false, copied: false });
          return false;
        }
        writeRichRatesToPageClipboard(msg.clipboardText, msg.clipboardHtml).then((copied) => {
          if (copied) {
            const okActions = [];
            if (Array.isArray(msg.inspectButtons)) {
              msg.inspectButtons.forEach(ib => {
                if (!ib || !ib.dateIso || !ib.label) return;
                okActions.push({
                  label: ib.label,
                  primary: Boolean(ib.primary),
                  onClick: (toastEl) => {
                    toastEl.remove();
                    browser.runtime.sendMessage({
                      action: "jumpToDateFromHud",
                      groupId: ib.groupId,
                      dateIso: ib.dateIso,
                      nights: Number(ib.nights) === 2 ? 2 : 1
                    }).catch(() => {});
                  }
                });
              });
            }
            if (Array.isArray(msg.focusButtons)) {
              msg.focusButtons.forEach(fb => {
                if (!fb || !fb.label || !Number.isInteger(Number(fb.adults))) return;
                okActions.push({
                  label: fb.label,
                  primary: false,
                  extraClass: "is-focus",
                  onClick: () => {
                    browser.runtime.sendMessage({
                      action: "focusGroupPaxTabFromHud",
                      groupId: fb.groupId,
                      adults: Number(fb.adults)
                    }).catch(() => {});
                  }
                });
              });
            }
            showBookingHudToast({
              kind: msg.anomalyText ? "warn" : (msg.holidayText ? "holiday" : "ok"),
              title: msg.title || "",
              detail: msg.detail || "",
              holidayText: msg.holidayText || "",
              anomalyText: msg.anomalyText || "",
              infoText: msg.infoText || "",
              holidayTheme: msg.holidayTheme || "",
              holidayEmoji: msg.holidayEmoji || "",
              durationMs: msg.durationMs || (msg.anomalyText || msg.holidayText ? 5400 : 3400),
              actions: okActions
            });
          } else {
            const fallbackActions = [
              {
                label: msg.copyNowBtnLabel || getMsg("hudBtnCopyNow", "📋 Copiar ahora"),
                primary: true,
                onClick: () => {
                  writeRichRatesToPageClipboard(msg.clipboardText, msg.clipboardHtml).then(okNow => {
                    if (okNow) {
                      showBookingHudToast({
                        kind: msg.anomalyText ? "warn" : (msg.holidayText ? "holiday" : "ok"),
                        title: msg.title || "",
                        detail: msg.detail || "",
                        holidayText: msg.holidayText || "",
                        anomalyText: msg.anomalyText || "",
                        infoText: msg.infoText || "",
                        durationMs: 3600
                      });
                    }
                  }).catch(() => {});
                }
              }
            ];
            if (!msg.hasClipboardPerm) {
              fallbackActions.push({
                label: msg.grantPermBtnLabel || getMsg("hudBtnGrantClipPerm", "🔓 Conceder permiso"),
                primary: false,
                onClick: (tEl) => {
                  tEl.remove();
                  browser.runtime.sendMessage({ action: "openClipboardPermSettings" }).catch(() => {});
                }
              });
            }
            showBookingHudToast({
              kind: "warn",
              title: msg.copyFailTitle || getMsg("hudCopyFailNoFocusTitle", "📋 Sin foco en Booking.com para copiar"),
              detail: msg.copyFailDetail || getMsg("hudCopyFailNoFocusDetail", "Pulsa «Copiar ahora» o concede el permiso de portapapeles para evitar este aviso."),
              holidayText: msg.holidayText || "",
              anomalyText: msg.anomalyText || "",
              infoText: msg.infoText || "",
              durationMs: 8000,
              actions: fallbackActions
            });
          }
          sendResponse({ ok: copied, copied });
        }).catch(() => {
          sendResponse({ ok: false, copied: false });
        });
        return true;
      }
      if (msg && msg.action === "republishTelemetry") {
        if (!extensionEnabled) { sendResponse({ ok: false, disabled: true }); return false; }
        if (republishRetryTimer) {
          clearTimeout(republishRetryTimer);
          republishRetryTimer = null;
        }
        lastAvailSyncSig = "";
        runFullPass(false);
        // Si Booking.com aún está hidratando las tarjetas en segundo plano, reintentar 1 vez a los 900 ms (0 peticiones HTTP)
        const cardsNow = document.querySelectorAll(CARD_SELECTORS).length;
        if (pathLower.startsWith("/searchresults") && cardsNow === 0) {
          republishRetryTimer = setTimeout(() => {
            republishRetryTimer = null;
            lastAvailSyncSig = "";
            runFullPass(false);
          }, 900);
        }
        sendResponse({ ok: true, cardsNow });
        return false;
      }
      return false;
    });
  }

  initHighlighter();
})();
