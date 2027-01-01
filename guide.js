// PriceRadar Pro / Precios Radar Pro v1.1.0 - Interactive Help Center (Pure DOM API, Full ARIA, 100% Feature Coverage, ES/EN) by Atato

const guideTasksGrid = document.getElementById("guideTasksGrid");
const secWizardEl = document.getElementById("sec-wizard");
const guideGlossaryStrip = document.getElementById("guideGlossaryStrip");
const secTroubleEl = document.getElementById("sec-trouble");
const secShortcutsCard = document.getElementById("sec-shortcuts-card");
const guideTocList = document.getElementById("guideTocList");
const guideMobileTocList = document.getElementById("guideMobileTocList");
const guideSectionsRoot = document.getElementById("guideSectionsRoot");
const guideSearchInput = document.getElementById("guideSearchInput");
const btnGuideClearSearch = document.getElementById("btnGuideClearSearch");
const guideSearchStatus = document.getElementById("guideSearchStatus");
const guideQuickChips = document.getElementById("guideQuickChips");
const guideEmptySearch = document.getElementById("guideEmptySearch");
const btnGuideOpenManager = document.getElementById("btnGuideOpenManager");
const btnGuidePrint = document.getElementById("btnGuidePrint");
const btnGuideExpandToggle = document.getElementById("btnGuideExpandToggle");
const btnGuideReadPct = document.getElementById("btnGuideReadPct");
const guideVersionBadge = document.getElementById("guideVersionBadge");
const guideLangBtns = document.querySelectorAll(".g-lang-btn");
const guideFontBtns = document.querySelectorAll(".g-font-btn");
const guideReadProgressFill = document.getElementById("guideReadProgressFill");
const btnGuideFloatTop = document.getElementById("btnGuideFloatTop");
const guideGlossPopover = document.getElementById("guideGlossPopover");
const glossPopTitle = document.getElementById("glossPopTitle");
const glossPopText = document.getElementById("glossPopText");
const btnCloseGloss = document.getElementById("btnCloseGloss");
// ============================================================================
// MOTOR DE 90 FRASES DINÁMICAS (2 CAMBIOS AL DÍA: 00:00 Y 12:00 · 45 DÍAS SIN REPETIR)
// Categorías intercaladas: mot (Motivadora), apr (Aprendizaje), con (Confucio), div (Divertida)
// ============================================================================
const GUIDE_QUOTE_CAT_LABELS = {
  es: { mot: "🚀 Motivación", apr: "💡 Aprendizaje", con: "🎋 Confucio", div: "😄 Humor" },
  en: { mot: "🚀 Motivation", apr: "💡 Learning", con: "🎋 Confucius", div: "😄 Fun" }
};
const GUIDE_SUBTITLE_QUOTES = [
  { cat: "mot", es: "Cada ajuste bien pensado hoy es una reserva ganada mañana.", en: "Every smart adjustment today is a booking won tomorrow." },
  { cat: "apr", es: "Medir antes de decidir evita corregir el doble después.", en: "Measuring before deciding avoids fixing twice later." },
  { cat: "con", es: "No importa lo lento que vayas mientras no te detengas.", en: "It does not matter how slowly you go as long as you do not stop." },
  { cat: "div", es: "Si tienes 40 pestañas abiertas, no es caos: es investigación de mercado.", en: "40 open tabs is not chaos: it is deep market research." },
  { cat: "mot", es: "La constancia silenciosa vence siempre a las prisas de última hora.", en: "Quiet consistency always beats last-minute rushing." },
  { cat: "apr", es: "Un buen atajo ahorra segundos; un buen hábito ahorra horas.", en: "A good shortcut saves seconds; a good habit saves hours." },
  { cat: "con", es: "Aprender sin reflexionar es malgastar la energía.", en: "Learning without thought is labor lost." },
  { cat: "div", es: "El café no cambia las tarifas, pero mejora mucho el criterio.", en: "Coffee does not change rates, yet it greatly improves judgment." },
  { cat: "mot", es: "Empieza por una zona: el ritmo llega solo tras el primer paso.", en: "Start with one zone: momentum follows right after the first step." },
  { cat: "apr", es: "Comparar siempre con la misma regla hace visibles los patrones reales.", en: "Comparing with a consistent rule reveals real market patterns." },
  { cat: "con", es: "El hombre que mueve montañas empieza cargando pequeñas piedras.", en: "The person who moves a mountain begins by carrying small stones." },
  { cat: "div", es: "Hacer copia de seguridad hoy evita discursos dramáticos mañana.", en: "Making a backup today prevents dramatic speeches tomorrow." },
  { cat: "mot", es: "Tu criterio vale más que cualquier impulso del mercado.", en: "Your judgment is worth more than any market impulse." },
  { cat: "apr", es: "Una tarifa mínima clara protege tu rentabilidad incluso en días lentos.", en: "A clear floor rate protects your margin even on slow days." },
  { cat: "con", es: "Cuando el objetivo te parezca difícil, no cambies de meta; ajusta el camino.", en: "When it is obvious the goals cannot be reached, adjust the action steps." },
  { cat: "div", es: "Si Excel se pega en verde, el día ya empezó con buen pie.", en: "When Excel pastes in green, the day is already off to a great start." },
  { cat: "mot", es: "Pequeñas mejoras diarias construyen resultados extraordinarios.", en: "Small daily improvements build extraordinary results." },
  { cat: "apr", es: "Revisar festivos con antelación convierte picos de demanda en oportunidad.", en: "Checking holidays early turns demand spikes into opportunity." },
  { cat: "con", es: "Saber lo que sabes y saber lo que no sabes: eso es verdadera sabiduría.", en: "To know what you know and what you do not know is true wisdom." },
  { cat: "div", es: "Ninguna pestaña dormida ha consumido jamás tu memoria RAM.", en: "No sleeping tab has ever eaten your RAM." },
  { cat: "mot", es: "La calma es la mejor ventaja competitiva en temporada alta.", en: "Calmness is your best competitive edge in peak season." },
  { cat: "apr", es: "Quien entiende el porqué de un precio acierta antes que quien solo copia.", en: "Understanding why a price works beats blindly copying it." },
  { cat: "con", es: "El éxito depende de la preparación previa; sin ella, el fracaso es seguro.", en: "Success depends upon previous preparation, and without it there is sure failure." },
  { cat: "div", es: "El botón Deshacer es la máquina del tiempo más infravalorada.", en: "The Undo button is the most underrated time machine ever built." },
  { cat: "mot", es: "Hoy es un gran día para trabajar con método y sin estrés.", en: "Today is a great day to work with method and zero stress." },
  { cat: "apr", es: "Descartar ruido estadístico te permite ver a tu competencia real.", en: "Filtering out noise lets you see your real competitors." },
  { cat: "con", es: "Oigo y olvido, veo y recuerdo, hago y comprendo.", en: "I hear and I forget; I see and I remember; I do and I understand." },
  { cat: "div", es: "Alt + Shift + flechas: porque el ratón también merece vacaciones.", en: "Alt + Shift + arrows: because your mouse deserves a break too." },
  { cat: "mot", es: "Ordena tu tablero y tu mente trabajará al doble de claridad.", en: "Organize your workspace and your mind will work twice as clearly." },
  { cat: "apr", es: "Dos noches bien analizadas revelan restricciones que una noche oculta.", en: "Analyzing 2-night stays reveals restrictions a 1-night search hides." },
  { cat: "con", es: "Nuestra mayor gloria no está en no caer nunca, sino en levantarnos cada vez.", en: "Our greatest glory is not in never falling, but in rising every time we fall." },
  { cat: "div", es: "Contraseña «123456»: el dragón de seguridad ni siquiera se despierta.", en: "Password '123456': the security dragon will not even wake up for that." },
  { cat: "mot", es: "La disciplina te lleva donde la motivación momentánea no alcanza.", en: "Discipline takes you where fleeting motivation cannot reach." },
  { cat: "apr", es: "Cada error documentado es una lección que no tendrás que repetir.", en: "Every documented mistake is a lesson you will not need to repeat." },
  { cat: "con", es: "El que domina su método trabaja en paz incluso en medio del ruido.", en: "The one who masters their craft works in peace even amid noise." },
  { cat: "div", es: "Recuerda parpadear: las tarifas no se van a escapar en medio segundo.", en: "Remember to blink: rates will not run away in half a second." },
  { cat: "mot", es: "Un paso preciso vale más que diez pasos apresurados.", en: "One precise step is worth more than ten hurried ones." },
  { cat: "apr", es: "Los datos locales y ordenados te dan independencia total.", en: "Clean local data gives you complete independence." },
  { cat: "con", es: "Quien busca la perfección en los detalles construye obras duraderas.", en: "He who cares for small details builds lasting work." },
  { cat: "div", es: "Modo Descanso activado: oficialmente libre de culpa por 30 segundos.", en: "Sleep Mode on: officially guilt-free for 30 seconds." },
  { cat: "mot", es: "Confía en tu proceso: la precisión se nota al final del mes.", en: "Trust your process: precision shows up at the end of the month." },
  { cat: "apr", es: "Mantener una jerarquía coherente por ocupación evita fugas de ingresos.", en: "Keeping occupancy pricing coherent prevents revenue leaks." },
  { cat: "con", es: "Estudia el pasado si quieres intuir el futuro.", en: "Study the past if you would define the future." },
  { cat: "div", es: "Un competidor sin reseñas a mitad de precio no es mercado, es anécdota.", en: "A zero-review listing at half price is not the market, it is trivia." },
  { cat: "mot", es: "Cada bloque revisado te acerca a una gestión más rentable.", en: "Every reviewed block brings you closer to smarter profitability." },
  { cat: "apr", es: "Simplificar una tarea repetitiva multiplica tu capacidad de análisis.", en: "Simplifying a repetitive task multiplies your analytical focus." },
  { cat: "con", es: "Quien pregunta una vez puede parecer curioso; quien nunca pregunta no crece.", en: "The one who asks is a learner for a minute; the one who never asks stays stuck." },
  { cat: "div", es: "Si hoy todo coincide a la primera, celébralo con un buen café.", en: "If everything matches on the first try today, celebrate with good coffee." },
  { cat: "mot", es: "Avanza con foco: lo importante primero, lo urgente después.", en: "Move with focus: what matters first, noise second." },
  { cat: "apr", es: "Revisar la vista previa antes de pegar evita sorpresas en tu hoja.", en: "Checking the preview before pasting prevents spreadsheet surprises." },
  { cat: "con", es: "El artesano que desea hacer bien su trabajo primero afila sus herramientas.", en: "The craftsman who wishes to do good work must first sharpen their tools." },
  { cat: "div", es: "Tu navegador agradece en silencio cada pestaña que mantienes en pausa.", en: "Your browser silently thanks you for every paused tab." },
  { cat: "mot", es: "No busques un día perfecto, construye un día productivo.", en: "Do not chase a perfect day; build a productive one." },
  { cat: "apr", es: "Una regla de zona bien definida ahorra decenas de ajustes manuales.", en: "One solid zone rule saves dozens of manual tweaks." },
  { cat: "con", es: "Donde hay orden en los hábitos, hay serenidad en los resultados.", en: "Where there is order in habits, there is serenity in outcomes." },
  { cat: "div", es: "Poner nombre claro a tus grupos evita jugar a las adivinanzas el lunes.", en: "Naming your tab groups clearly prevents Monday guessing games." },
  { cat: "mot", es: "Tu mejor versión profesional se entrena en las tareas de cada día.", en: "Your best professional self is trained in everyday tasks." },
  { cat: "apr", es: "Saber cuándo mantener un precio es tan valioso como saber cuándo cambiarlo.", en: "Knowing when to keep a price is as valuable as knowing when to change it." },
  { cat: "con", es: "Cometer un error y no corregirlo: a eso se le llama verdadero error.", en: "To make a mistake and not correct it is the real mistake." },
  { cat: "div", es: "Dos clics menos por grupo parecen poco… hasta que sumas todo el año.", en: "Two fewer clicks per group sounds small—until you add up the whole year." },
  { cat: "mot", es: "La claridad reduce el cansancio y eleva la calidad de cada decisión.", en: "Clarity reduces fatigue and raises the quality of every decision." },
  { cat: "apr", es: "Compartir plantillas sin tarifas permite colaborar sin exponer tu estrategia.", en: "Sharing rate-free templates lets teams collaborate without exposing strategy." },
  { cat: "con", es: "La voluntad de vencer y el deseo de mejorar son las llaves de la excelencia.", en: "The will to improve and prepare unlocks lasting excellence." },
  { cat: "div", es: "Si el precio sugerido sube, sonríe: el mercado acaba de darte la razón.", en: "When the suggested price goes up, smile: the market agrees with you." },
  { cat: "mot", es: "Haz que lo complejo parezca sencillo a base de buen orden.", en: "Make complex work look effortless through good structure." },
  { cat: "apr", es: "Revisar la divisa antes de comparar evita los errores más costosos.", en: "Checking currency before comparing prevents the most expensive mistakes." },
  { cat: "con", es: "Quien domina su impaciencia descubre oportunidades que otros pasan por alto.", en: "Patience reveals opportunities that impatience overlooks." },
  { cat: "div", es: "Cifrar tu respaldo es como poner doble cerradura y dormir tranquilo.", en: "Encrypting your backup is like double-locking the door before bed." },
  { cat: "mot", es: "Cada jornada bien cerrada te regala tranquilidad para la siguiente.", en: "Every cleanly finished day gives you peace of mind for the next." },
  { cat: "apr", es: "Un buen patrón de marca detecta nuevos alojamientos antes de que se escapen.", en: "A good brand pattern catches new listings before they slip past." },
  { cat: "con", es: "Cuando encuentres una persona hábil, aprende de su método.", en: "When you see a skilled person, study and learn from their method." },
  { cat: "div", es: "El secreto mejor guardado de la productividad: cerrar lo que ya terminaste.", en: "Productivity's best-kept secret: closing what you already finished." },
  { cat: "mot", es: "Pequeñas pausas estratégicas mantienen afilado tu criterio todo el día.", en: "Short strategic breaks keep your judgment sharp all day." },
  { cat: "apr", es: "Comprobar la capacidad máxima evita alertas falsas de disponibilidad.", en: "Setting max occupancy accurately prevents false availability alerts." },
  { cat: "con", es: "La simplicidad es el punto más alto del dominio técnico.", en: "Simplicity is the highest expression of mastery." },
  { cat: "div", es: "Hoy el radar trabaja por ti; tú solo pones el talento.", en: "Today the radar does the heavy lifting; you bring the talent." },
  { cat: "mot", es: "Un sistema fiable convierte las mañanas intensas en rutinas ligeras.", en: "A reliable system turns busy mornings into smooth routines." },
  { cat: "apr", es: "Analizar con datos frescos evita reaccionar tarde a cambios del mercado.", en: "Working with fresh data prevents reacting late to market shifts." },
  { cat: "con", es: "Quien piensa con calma antes de actuar recorre la mitad del camino.", en: "Thinking calmly before acting completes half the journey." },
  { cat: "div", es: "Si Booking se pone lento, respira: la cola de 2 en 2 cuida tu paz mental.", en: "If Booking slows down, breathe: the 2-at-a-time queue guards your sanity." },
  { cat: "mot", es: "La excelencia no es un acto aislado, es cómo haces el trabajo de hoy.", en: "Excellence is not a single act; it is how you handle today's work." },
  { cat: "apr", es: "Documentar tus zonas y destinos reduce a cero los despistes al restaurar.", en: "Keeping zones and destinations tidy eliminates restore slip-ups." },
  { cat: "con", es: "Mejor encender una pequeña vela que quejarse de la oscuridad.", en: "Better to light one small candle than to curse the darkness." },
  { cat: "div", es: "Exportar tu respaldo antes del viernes es amor propio nivel experto.", en: "Exporting your backup before Friday is expert-level self-care." },
  { cat: "mot", es: "Paso firme, vista clara y foco en lo que realmente mueve la aguja.", en: "Steady pace, clear view, and focus on what truly moves the needle." },
  { cat: "apr", es: "Usar Comprobar estado ante cualquier duda ahorra minutos de revisión manual.", en: "Running Health Check at the first doubt saves minutes of manual checking." },
  { cat: "con", es: "La constancia transforma lo difícil en fácil y lo fácil en costumbre.", en: "Persistence turns the hard into easy, and the easy into habit." },
  { cat: "div", es: "Promesa del día: menos copiar a mano, más tiempo para pensar.", en: "Today's promise: less manual copying, more time to think." },
  { cat: "mot", es: "Tienes las herramientas y el criterio: haz que hoy cuente.", en: "You have the tools and the judgment: make today count." },
  { cat: "apr", es: "Cada tarea cabe en una pantalla cuando sabes exactamente qué mirar.", en: "Every task fits on one screen when you know exactly where to look." }
];
let guideQuoteRefreshTimer = null;
let guideScrollSpyObserver = null;
let cachedGuideThemeConfig = { mode: "dark", seasonMode: "auto" };
let cachedGuideCurrency = DEFAULT_BASE_CURRENCY;

function getCurrentHalfDayQuote(lang = "es", now = new Date()) {
  const localDayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const dayIndex = Math.floor(localDayUtc / 86400000);
  const slot = now.getHours() >= 12 ? 1 : 0;
  const idx = Math.abs(dayIndex * 2 + slot) % GUIDE_SUBTITLE_QUOTES.length;
  const entry = GUIDE_SUBTITLE_QUOTES[idx] || GUIDE_SUBTITLE_QUOTES[0];
  const catMap = GUIDE_QUOTE_CAT_LABELS[lang] || GUIDE_QUOTE_CAT_LABELS.es;
  return {
    number: idx + 1,
    total: GUIDE_SUBTITLE_QUOTES.length,
    catLabel: catMap[entry.cat] || "",
    text: lang === "en" ? entry.en : entry.es
  };
}

function renderDynamicGuideSubtitle() {
  const subEl = document.getElementById("guideDynamicSubtitle");
  if (!subEl) return;
  const lang = getResolvedUiLang();
  const q = getCurrentHalfDayQuote(lang);
  subEl.textContent = q.text;
  subEl.title = `${q.catLabel} · #${q.number}/${q.total}`;

  if (guideQuoteRefreshTimer) clearTimeout(guideQuoteRefreshTimer);
  const now = new Date();
  const nextBoundary = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours() < 12 ? 12 : 24, 0, 1, 0);
  guideQuoteRefreshTimer = setTimeout(renderDynamicGuideSubtitle, Math.max(1000, nextBoundary.getTime() - now.getTime()));
}

function setupGuideScrollSpy() {
  if (guideScrollSpyObserver) {
    guideScrollSpyObserver.disconnect();
    guideScrollSpyObserver = null;
  }
  if (typeof IntersectionObserver === "undefined") return;
  const targets = [secWizardEl, secTroubleEl, ...Array.from(guideSectionsRoot.querySelectorAll("details.ref-card"))].filter(Boolean);
  const setActiveToc = (activeId) => {
    document.querySelectorAll(".toc-link").forEach(a => {
      const isMatch = a.getAttribute("href") === `#${activeId}`;
      a.classList.toggle("is-active", isMatch);
      if (isMatch) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };
  guideScrollSpyObserver = new IntersectionObserver((entries) => {
    const intersecting = entries.filter(e => e.isIntersecting);
    if (intersecting.some(e => e.target === secTroubleEl)) {
      markGuideSectionRead("sec-trouble");
    }
    const visible = intersecting.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (visible.length > 0 && visible[0].target.id) {
      setActiveToc(visible[0].target.id);
    }
  }, { rootMargin: "-15% 0px -65% 0px", threshold: 0.05 });
  targets.forEach(t => guideScrollSpyObserver.observe(t));
}


const GUIDE_PROGRESS_STORAGE_KEY = "brpGuideWizardProgress";
const GUIDE_READ_SECTIONS_KEY = "brpGuideReadSections";
const GUIDE_FONT_SCALE_KEY = "brpGuideFontScale";
let wizardCurrentStep = 0;
let wizardDoneSteps = [false, false, false];
let allExpandedState = false;
let guideReadSectionsSet = new Set();
let guideReadResetConfirmAt = 0;

function getTrackableGuideSectionIds(lang = getResolvedUiLang()) {
  const refs = getReferenceSections(lang);
  return ["sec-wizard", "sec-trouble", ...refs.map(r => r.id)];
}

function updateGuideReadPercentageUI() {
  const lang = getResolvedUiLang();
  const trackIds = getTrackableGuideSectionIds(lang);
  const total = trackIds.length;
  const readCount = trackIds.filter(id => guideReadSectionsSet.has(id)).length;
  const pct = total > 0 ? Math.min(100, Math.round((readCount / total) * 100)) : 0;
  if (btnGuideReadPct && Date.now() > guideReadResetConfirmAt) {
    btnGuideReadPct.textContent = `📖 ${pct}%`;
    const pctTitle = t(
      "guideReadPctTitle",
      `${readCount}/${total} secciones leídas (${pct}%) · clic para reiniciar progreso`,
      { read: readCount, total, pct }
    );
    btnGuideReadPct.title = pctTitle;
    btnGuideReadPct.setAttribute("aria-label", pctTitle);
  }
  document.querySelectorAll(".toc-link").forEach(a => {
    const href = a.getAttribute("href") || "";
    const id = href.startsWith("#") ? href.slice(1) : "";
    a.classList.toggle("is-read", Boolean(id && guideReadSectionsSet.has(id)));
  });
}

async function markGuideSectionRead(secId) {
  if (!secId) return;
  if (guideReadSectionsSet.has(secId)) {
    updateGuideReadPercentageUI();
    return;
  }
  guideReadSectionsSet.add(secId);
  updateGuideReadPercentageUI();
  try {
    await safeStorageSet({ [GUIDE_READ_SECTIONS_KEY]: Array.from(guideReadSectionsSet) });
  } catch {}
}

function applyGuideFontScale(scale = "md") {
  const valid = (scale === "sm" || scale === "lg") ? scale : "md";
  document.documentElement.classList.toggle("guide-font-sm", valid === "sm");
  document.documentElement.classList.toggle("guide-font-lg", valid === "lg");
  if (document.body) {
    document.body.classList.toggle("guide-font-sm", valid === "sm");
    document.body.classList.toggle("guide-font-lg", valid === "lg");
  }
  guideFontBtns.forEach(btn => {
    const active = btn.dataset.fscale === valid;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });
}

async function copyGuideTextWithFeedback(textToCopy, btnEl, copiedLabel) {
  try {
    const ok = await copyRichOrPlainToClipboard(textToCopy);
    if (ok && btnEl) {
      const prev = btnEl.textContent;
      btnEl.textContent = copiedLabel || "✓";
      btnEl.classList.add("is-copied");
      setTimeout(() => {
        btnEl.textContent = prev;
        btnEl.classList.remove("is-copied");
      }, 1400);
    }
  } catch {}
}

function updateGuideScrollMetrics() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
  const maxScroll = Math.max(1, (document.documentElement.scrollHeight || 0) - window.innerHeight);
  const pct = Math.max(0, Math.min(100, (scrollTop / maxScroll) * 100));
  if (guideReadProgressFill) guideReadProgressFill.style.width = `${pct.toFixed(1)}%`;
  if (btnGuideFloatTop) btnGuideFloatTop.classList.toggle("is-visible", scrollTop > 360);
}

if (guideVersionBadge) guideVersionBadge.textContent = APP_DISPLAY_VERSION;

function applyGuideTheme(themeConfig) {
  cachedGuideThemeConfig = themeConfig || { mode: "dark", seasonMode: "auto" };
  const palette = resolveThemePalette(cachedGuideThemeConfig);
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
  root.style.setProperty("--success-text", palette.successText || "#3fb950");
  root.style.setProperty("--warning-text", palette.warningText || "#e3b341");
  root.style.setProperty("--danger-text", palette.dangerText || "#ff6e67");
  root.style.setProperty("--vault-own-accent", palette.vaultOwnAccent || palette.accent || "#00d4ff");
  root.style.setProperty("--ref-accent", palette.scheme === "light" ? "#c2410c" : "#fb923c");
  root.style.setProperty("color-scheme", palette.scheme);
  root.classList.toggle("brp-no-anim", Boolean(themeConfig && themeConfig.loaderAnimation === false));
  const seasonSpec = resolveSeasonalLoaderSpec(themeConfig);
  root.style.setProperty(
    "--season-track",
    seasonSpec?.trackGradient || `linear-gradient(90deg, ${palette.btnBg}, ${palette.accent}, ${palette.btnBg})`
  );
}

function el(tag, attrs = null, children = null) {
  const node = document.createElement(tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "className") node.className = v;
      else if (k === "textContent") node.textContent = v;
      else node.setAttribute(k, v);
    }
  }
  if (Array.isArray(children)) {
    children.forEach(c => {
      if (c === null || c === undefined) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
  } else if (typeof children === "string") {
    node.textContent = children;
  }
  return node;
}

function makeSvgIcon(pathD, size = 16) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const p = document.createElementNS(ns, "path");
  p.setAttribute("d", pathD);
  svg.appendChild(p);
  return svg;
}

const SVG_PATHS = {
  rocket: "M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09zM12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z",
  calendar: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  wrench: "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z",
  sliders: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  alert: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01"
};

const GLOSSARY_BY_LANG = {
  es: {
    pax: ["Ocupación (Pax)", "Cuántos adultos entran en la búsqueda de Booking.com. Por ejemplo, si tu alojamiento admite hasta 7 personas, revisas 2, 3, 4, 5, 6 y 7 huéspedes (Pax 2 a 7)."],
    minlos: ["Estancia mínima (2N)", "Regla del alojamiento que pide reservar al menos 2 noches; por eso no aparece al buscar 1 sola noche."],
    suelo: ["Precio mínimo (Suelo)", "El precio más bajo por noche que aceptas (para 2 personas o más). La extensión nunca te sugerirá cobrar menos de ahí."],
    ref: ["Competidor de referencia", "El anuncio válido que se usa como guía para calcular tu precio sugerido según si buscas el 1.º, 2.º o 3.º puesto y cuánto quieres bajar."],
    smartdiff: ["Comparar cambios", "Al cargar una copia .JSON en el Gestor, revisa qué grupos o pestañas son nuevos respecto a Firefox para añadir solo lo que falta sin duplicar nada."],
    huecos: ["Huecos", "Capacidades de huéspedes que faltan en un grupo (por ejemplo, tienes 6p y 4p pero falta 5p). Se crean en 1 clic con «Completar»."],
    destino: ["Mismo destino", "Comprueba que todas las pestañas de un grupo busquen la misma ciudad o zona; si alguna se desvió, la corrige en 1 clic con «Unificar»."],
    escalera: ["Secuencia de capacidades", "Orden de tus pestañas de mayor a menor número de huéspedes (ej. 7p → 6p → … → 2p) para pegar columnas limpias en Excel."],
    cascada: ["Actualización segura (de 2 en 2)", "Cambia las fechas de tus pestañas poco a poco (máximo 2 a la vez) para ir rápido sin saturar Booking.com."],
    zeroram: ["Pestañas en pausa (ahorro de RAM)", "Pestañas guardadas en pausa dentro de tu grupo: las ves en la barra pero evitan un consumo excesivo de memoria RAM hasta que las abres o pulsas «Despertar»."],
    boveda: ["Bóveda Local", "Espacio privado dentro de tu Firefox donde se guardan tus grupos y zonas para abrirlos, editarlos o llevarlos a otro equipo cuando quieras."],
    rankguard: ["Mantener tu puesto (#2 / #3)", "Protección automática para no pasarte bajando el precio: si #1 = 95, #2 = 97 y pides −5 contra el #2, te deja en 96 para quedar 2.º sin adelantar al #1."],
    cap1n: ["Tope 1N (2N ≤ 1N)", "Evita que el precio por noche de una estancia de 2 noches supere al que cobrarías por 1 noche (Apagado / Inteligente / Estricto)."],
    ignorepax: ["Omitir capacidades / 🎯 Solo Xp", "Elige qué capacidades no quieres cargar ni copiar (🚫), o quédate con una sola capacidad en 1 clic."]
  },
  en: {
    pax: ["Occupancy (Pax)", "How many adults are in a Booking.com search tab. For example, if your listing sleeps up to 7 guests, you compare 2, 3, 4, 5, 6, and 7 guests (Pax 2 to 7)."],
    minlos: ["Minimum Stay (2N)", "A listing rule requiring at least 2 nights, which hides the property from 1-night searches."],
    suelo: ["Minimum Price (Floor)", "The lowest nightly rate you accept (for 2 guests or more). Suggestions never go below this price."],
    ref: ["Benchmark Competitor", "The valid competitor listing used to calculate your suggested price based on your target spot (#1, #2, or #3) and how much lower you want to be."],
    smartdiff: ["Compare Changes", "When opening a .JSON backup in the Manager, checks which groups or tabs are new compared to Firefox so only missing items are added."],
    huecos: ["Gaps", "Missing guest-count tabs inside a group (for example, you have 6p and 4p, missing 5p). Fixed in 1 click with «Complete»."],
    destino: ["Same destination", "Checks that every tab in a group searches the same city or area; fixes drifted tabs in 1 click with «Unify»."],
    escalera: ["Guest-count order", "Tabs ordered from highest to lowest guest count (e.g. 7p → 6p → … → 2p) so copied columns paste cleanly into Excel."],
    cascada: ["Safe updates (2 tabs at a time)", "Updates your group's dates smoothly (max 2 tabs at once) so everything stays fast without overloading Booking.com."],
    zeroram: ["Paused tabs (saves RAM)", "Tabs kept paused inside your group: visible in the tab bar while avoiding excessive RAM usage until you open them or click «Wake»."],
    boveda: ["Local Vault", "Private storage inside Firefox where your tab groups and zones stay saved to reopen, edit, or export anytime."],
    rankguard: ["Keep your spot (#2 / #3)", "Safeguard that keeps you from undercutting #1 by mistake: if #1 = 95, #2 = 97, and you set −5 vs #2, it keeps you at 96 in 2nd place."],
    cap1n: ["1N Cap (2N ≤ 1N)", "Prevents a 2-night per-night price from exceeding your equivalent 1-night price (Off / Smart / Strict)."],
    ignorepax: ["Skip guest counts / 🎯 Only Xp", "Choose which guest counts to skip when updating or copying (🚫), or focus on a single capacity in 1 click."]
  }
};

let lastGlossTriggerEl = null;

function closeGlossaryPopover(restoreFocus = true) {
  if (!guideGlossPopover || guideGlossPopover.classList.contains("hidden")) return;
  guideGlossPopover.classList.add("hidden");
  if (restoreFocus && lastGlossTriggerEl && document.contains(lastGlossTriggerEl) && typeof lastGlossTriggerEl.focus === "function") {
    try { lastGlossTriggerEl.focus(); } catch {}
  }
  lastGlossTriggerEl = null;
}

function showGlossaryPopover(termKey, triggerEl = null) {
  const lang = getResolvedUiLang();
  const dict = GLOSSARY_BY_LANG[lang] || GLOSSARY_BY_LANG.es;
  const entry = dict[termKey];
  if (!entry || !guideGlossPopover) return;
  lastGlossTriggerEl = triggerEl instanceof HTMLElement ? triggerEl : (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  glossPopTitle.textContent = entry[0];
  glossPopText.textContent = entry[1];
  guideGlossPopover.classList.remove("hidden");
  if (btnCloseGloss && typeof btnCloseGloss.focus === "function") {
    btnCloseGloss.focus();
  }
}

function makeGlossBtn(label, termKey) {
  const b = el("button", { type: "button", className: "gloss-term", textContent: label });
  b.addEventListener("click", () => showGlossaryPopover(termKey, b));
  return b;
}

function buildFlow1N2NDiagram(lang) {
  const isEn = lang === "en";
  return el("div", { className: "guide-diagram-card", role: "region", "aria-label": isEn ? "1-night and 2-night workflow" : "Cómo trabajar 1 noche y 2 noches paso a paso" }, [
    el("div", { className: "guide-diagram-hdr" }, [
      el("span", null, isEn ? "How to check 1-night and 2-night stays step by step" : "Cómo trabajar 1 noche y 2 noches paso a paso"),
      el("span", { className: "diagram-caption" }, isEn ? "3.5 s pause before switching 2N → 1N (Esc cancels) · Day 2 unlocks after 2 s" : "Pausa de 3,5 s al volver de 2N a 1N (Esc cancela) · Día 2 tras 2 s")
    ]),
    el("div", { className: "flow-2n-diagram" }, [
      el("div", { className: "flow-node" }, [
        el("div", { className: "flow-node-title" }, isEn ? "1. Check 1 night (1N)" : "1. Revisa 1 noche (1N)"),
        el("div", { className: "flow-node-meta" }, isEn
          ? `Use Alt+Shift+←/→ so each night is remembered (e.g. Fri ${formatMoneyAmount(95, cachedGuideCurrency)} + Sat ${formatMoneyAmount(95, cachedGuideCurrency)} = ${formatMoneyAmount(190, cachedGuideCurrency)}).`
          : `Usa Alt+Shift+←/→ para que se recuerde cada noche (ej. Vie ${formatMoneyAmount(95, cachedGuideCurrency)} + Sáb ${formatMoneyAmount(95, cachedGuideCurrency)} = ${formatMoneyAmount(190, cachedGuideCurrency)}).`)
      ]),
      el("div", { className: "flow-arrow", "aria-hidden": "true" }, "→"),
      el("div", { className: "flow-node is-warn" }, [
        el("div", { className: "flow-node-title" }, isEn ? "2. Check 2 nights (2N)" : "2. Revisa 2 noches (2N)"),
        el("div", { className: "flow-node-meta" }, isEn
          ? "Compares your 2N total against the 1N sum. In 👁️ View you can switch 1N Cap (Off / Smart / Strict); returning from 2N to 1N pauses 3.5 s (Esc cancels)."
          : "Compara el precio de 2 noches con la suma de 1 noche. En 👁️ Ver puedes ajustar Tope 1N (Apagado / Inteligente / Estricto); volver de 2N a 1N espera 3,5 s.")
      ]),
      el("div", { className: "flow-arrow", "aria-hidden": "true" }, "→"),
      el("div", { className: "flow-node is-ok" }, [
        el("div", { className: "flow-node-title" }, isEn ? "3. Copy to Excel (Day 1 & Day 2)" : "3. Copia a Excel (Día 1 y Día 2)"),
        el("div", { className: "flow-node-meta" }, isEn
          ? "Press Alt+Shift+C (or turn on Auto-copy) to copy Night 1—even from sleeping tabs already read; 2 s later Night 2 is ready for 90 s."
          : "Pulsa Alt+Shift+C (o activa Auto-copiar) para copiar Día 1 incluso desde pestañas dormidas ya leídas; a los 2 s se habilita Día 2 (90 s).")
      ])
    ])
  ]);
}

function buildBookingCardAnatomyDiagram(lang) {
  const isEn = lang === "en";
  return el("div", { className: "guide-diagram-card", role: "region", "aria-label": isEn ? "What each label on Booking.com means" : "Qué significa cada etiqueta sobre Booking.com" }, [
    el("div", { className: "guide-diagram-hdr" }, [
      el("span", null, isEn ? "What each label on Booking.com means" : "Qué significa cada etiqueta sobre Booking.com"),
      el("span", { className: "diagram-caption" }, isEn ? "Clean Mode hides labels while keeping Copy ready" : "Modo limpio oculta etiquetas y mantiene Copiar activo")
    ]),
    el("div", { className: "card-anatomy-grid" }, [
      el("div", { className: "diagram-zone-box is-own" }, [
        el("div", { style: "display: flex; flex-wrap: wrap; gap: 5px;" }, [
          el("span", { className: "diagram-tag is-own" }, isEn ? "Own #1 · Min 60" : "Propio #1 · Mín 60"),
          el("span", { className: "diagram-tag is-sug" }, isEn ? "+9 → 109 📋 · 🔒 #2" : "+9 → 109 📋 · 🔒 #2"),
          el("span", { className: "diagram-tag" }, isEn ? "vs #2 110 ↗" : "vs #2 110 ↗")
        ]),
        el("ul", { className: "diagram-callouts" }, [
          el("li", null, isEn ? "Click the green suggested price to copy just that night; 🔒 #2/#3 appears when you are kept in 2nd or 3rd place without overtaking #1." : "Pulsa el precio sugerido verde para copiar solo esa tarifa; 🔒 #2/#3 aparece cuando te mantiene en 2.º o 3.º puesto sin adelantar al #1."),
          el("li", null, isEn ? "Click «vs #X ↗» to scroll straight to that competitor; on holidays, a neat top bar summarizes your price vs. the market." : "Pulsa «vs #X ↗» para ir directo a ese competidor; en días festivos verás una barra superior con el resumen del mercado.")
        ])
      ]),
      el("div", { className: "diagram-zone-box is-comp" }, [
        el("div", { style: "display: flex; flex-wrap: wrap; gap: 5px;" }, [
          el("span", { className: "diagram-tag is-ref" }, isEn ? "🎯 REF. PRICE · 🥇 #1 · 🏷️ Orig." : "🎯 REF. PRECIO · 🥇 #1 · 🏷️ Sin dto."),
          el("span", { className: "diagram-tag" }, isEn ? "🥈 #2 [Use #2]" : "🥈 #2 [Usar #2]"),
          el("span", { className: "diagram-tag is-ign" }, isEn ? "🚫 Ignored [↩️ Restore]" : "🚫 Ignorado [↩️ Restaurar]")
        ]),
        el("ul", { className: "diagram-callouts" }, [
          el("li", null, isEn ? "Pick a different benchmark in 1 click («Use #1 / #2 / #3») or switch to the original crossed-out price (🏷️)." : "Cambia tu guía en 1 clic («Usar #1 / #2 / #3») o usa el precio original tachado sin descuento (🏷️)."),
          el("li", null, isEn ? "Ignore hostels or tents in that zone with 🚫 and bring them back anytime." : "Ignora campings o albergues en esa zona con 🚫 y restáuralos cuando quieras.")
        ])
      ])
    ])
  ]);
}

function buildInteractiveRuleSimulator(lang) {
  const isEn = lang === "en";
  const curCode = normalizeCurrencyCode(cachedGuideCurrency, DEFAULT_BASE_CURRENCY);
  const curSym = getCurrencyMeta(curCode).symbol;
  const box = el("div", { className: "rule-sim-box", role: "region", "aria-label": isEn ? "Interactive Pricing Rule Simulator" : "Simulador interactivo de reglas de precios" });

  const hdr = el("div", { className: "rule-sim-hdr" }, [
    el("strong", null, isEn ? "Try your rules with an example (8 to 2 guests)" : "Prueba tus reglas con un ejemplo (8 a 2 personas)"),
    el("span", { className: "diagram-caption" }, isEn ? "Uses the exact same calculation as PriceRadar Pro" : "Usa el mismo cálculo real de Precios Radar Pro")
  ]);
  box.appendChild(hdr);

  const presetsRow = el("div", { className: "rule-sim-presets" });
  const presetDefs = [
    {
      label: isEn ? "Simple (#1 · -1)" : "Simple (#1 · -1)",
      rank: "1", margin: "1", mode2n: "per_night", nights: "1", cascadeStep: "1",
      customRules: "", ignoredPax: "", pax2Floor: "55", customFloors: "", marketBase: "78"
    },
    {
      label: isEn ? "Keep 2nd spot (-5 on 6–7p)" : "Mantener #2 (8p: -5 #1, 6-7p: -5 #2)",
      rank: "1", margin: "1", mode2n: "per_night", nights: "1", cascadeStep: "1",
      customRules: "8p: -5 #1, 6-7p: -5 #2", ignoredPax: "", pax2Floor: "55", customFloors: "3p: 58, 6p: 72", marketBase: "75"
    },
    {
      label: isEn ? "Auto-step -2 (5–8p: -6 #1)" : "Bajada auto -2 (5–8p: -6 #1)",
      rank: "1", margin: "1", mode2n: "per_stay", nights: "2", cascadeStep: "2",
      customRules: "5-8p: -6 #1", ignoredPax: "", pax2Floor: "52", customFloors: "6p: 68", marketBase: "70"
    },
    {
      label: isEn ? "🎯 Only 3p (skip others)" : "🎯 Solo 3p (omitir el resto)",
      rank: "1", margin: "3", mode2n: "per_night", nights: "1", cascadeStep: "1",
      customRules: "", ignoredPax: "2, 4-8", pax2Floor: "55", customFloors: "3p: 58", marketBase: "75"
    }
  ];

  const rankSel = el("select", { "aria-label": isEn ? "Target rank" : "Posición objetivo" }, [
    el("option", { value: "1" }, "#1"),
    el("option", { value: "2" }, "#2"),
    el("option", { value: "3" }, "#3")
  ]);
  const marginInp = el("input", { type: "number", min: "0", max: "200", step: "0.5", value: "1" });
  const mode2nSel = el("select", null, [
    el("option", { value: "per_night" }, isEn ? "×2 (per night)" : "×2 (/noche)"),
    el("option", { value: "per_stay" }, isEn ? "×1 (2N total)" : "×1 (total 2N)")
  ]);
  const nightsSel = el("select", null, [
    el("option", { value: "1" }, "1N"),
    el("option", { value: "2" }, "2N")
  ]);
  const cascadeStepInp = el("input", { type: "number", min: "0.5", max: "500", step: "0.5", value: "1" });
  const customRulesInp = el("input", { type: "text", value: "8p: -5 #1, 6-7p: -5 #2", placeholder: "8p: -5 #1, 6-7p: -5 #2" });
  const ignoredPaxInp = el("input", { type: "text", value: "", placeholder: "2, 4-5" });
  const floorPax2Inp = el("input", { type: "number", min: "10", max: "500", step: "1", value: "55" });
  const customFloorsInp = el("input", { type: "text", value: "3p: 58, 6p: 72", placeholder: "3p: 58, 6p: 72" });
  const marketBaseInp = el("input", { type: "number", min: "20", max: "800", step: "1", value: "75" });

  const previewBar = el("div", { className: "rule-sim-preview-bar", "aria-live": "polite" });
  const tableWrap = el("div", { className: "info-table-wrap" });

  function parseIgnoredPaxText(rawText) {
    const out = [];
    String(rawText || "").split(/[,;\s]+/).forEach(tok => {
      const clean = tok.replace(/p$/i, "").trim();
      if (!clean) return;
      const rangeM = clean.match(/^(\d+)\s*[-–]\s*(\d+)$/);
      if (rangeM) {
        const a = Math.min(Number(rangeM[1]), Number(rangeM[2]));
        const b = Math.max(Number(rangeM[1]), Number(rangeM[2]));
        for (let n = a; n <= b; n++) out.push(n);
      } else {
        const num = Number(clean);
        if (Number.isInteger(num)) out.push(num);
      }
    });
    return normalizeIgnoredPax(out);
  }

  function updateSimulator() {
    const activeCurr = normalizeCurrencyCode(cachedGuideCurrency, DEFAULT_BASE_CURRENCY);
    const baseRank = Number(rankSel.value) || 1;
    const defMargin = Math.max(0, Number(marginInp.value) || 0);
    const mode2n = normalizeMarginMode2N(mode2nSel.value);
    const nights = Number(nightsSel.value) === 2 ? 2 : 1;
    const cascadeStep = normalizeCascadeStep(cascadeStepInp.value, DEFAULT_CASCADE_STEP);
    const parsedRules = parseCustomCompRulesInput(customRulesInp.value);
    const ignoredList = parseIgnoredPaxText(ignoredPaxInp.value);
    const ignoredSet = new Set(ignoredList);
    const parsedFloors = parseCustomMinRatesInput(customFloorsInp.value);
    const baseFloor = Math.max(10, Number(floorPax2Inp.value) || 55);
    const mktBase = Math.max(20, Number(marketBaseInp.value) || 75);

    const simZoneRule = {
      targetRank: baseRank,
      defaultMargin: defMargin,
      marginMode2N: mode2n,
      customMargins: parsedRules.customMargins,
      customRanks: parsedRules.customRanks,
      ignoredPax: ignoredList,
      cascadeStep
    };
    const simProp = {
      zone: "sim-zone",
      useCustomCompRule: false,
      minRatePax2: baseFloor,
      customMinRates: parsedFloors
    };
    const zoneRulesMap = { "sim-zone": simZoneRule };
    const rawMinComp = getMinCompetitivePax(simZoneRule);
    const simSteps = [8, 7, 6, 5, 4, 3, 2];
    const hasActiveAtOrAboveMin = simSteps.some(p => !ignoredSet.has(p) && p >= rawMinComp);
    const effectiveMinComp = hasActiveAtOrAboveMin ? rawMinComp : 2;

    previewBar.textContent = formatCompetitionRulesPreview(
      baseRank,
      defMargin,
      parsedRules.customMargins,
      activeCurr,
      mode2n,
      parsedRules.customRanks,
      ignoredList,
      cascadeStep
    );

    const fmtVal = (totalVal) => {
      if (nights === 2) {
        const pn = Math.floor(totalVal / 2);
        return `${formatMoneyAmount(totalVal, activeCurr)} (${formatMoneyAmount(pn, activeCurr)}/n)`;
      }
      return formatMoneyAmount(totalVal, activeCurr);
    };

    const rows = [];
    let prevActiveTotal = null;
    let prevActivePax = null;
    for (const pax of simSteps) {
      const floorRes = resolveEffectiveFloorRate(simProp, pax, nights, null);
      const floorVal = floorRes.hardMinTotal;

      if (ignoredSet.has(pax)) {
        rows.push([
          `${pax}p`,
          el("span", { className: "sim-badge-ignored" }, isEn ? "Ignored" : "Ignorado"),
          "—",
          formatMoneyAmount(floorVal, activeCurr),
          "—",
          el("span", { className: "sim-badge-ignored" }, isEn ? "🚫 Skipped" : "🚫 Omitido")
        ]);
        continue;
      }

      const isDerived = pax < effectiveMinComp && prevActiveTotal !== null;
      const baseNightP1 = mktBase + (pax - 2) * 8;
      const compMap = {
        1: baseNightP1 * nights,
        2: (baseNightP1 + 4) * nights,
        3: (baseNightP1 + 9) * nights
      };

      const rule = resolveCompetitionRule(simProp, pax, zoneRulesMap);
      let suggested;
      let statusNode;
      let ruleTxt;
      let refColTxt;

      if (isDerived) {
        const stepTotal = Math.round(cascadeStep * nights * 100) / 100;
        const rawDer = Math.round((prevActiveTotal - stepTotal) * 100) / 100;
        const clamped = Math.max(floorVal, rawDer);
        suggested = clamped;
        ruleTxt = isEn
          ? `Auto (${prevActivePax}p − ${formatMoneyAmount(cascadeStep, activeCurr)}/n)`
          : `Auto (${prevActivePax}p − ${formatMoneyAmount(cascadeStep, activeCurr)}/n)`;
        refColTxt = "—";
        const stepBadgeFmt = formatMoneyAmount(cascadeStep, activeCurr);
        statusNode = clamped > rawDer
          ? el("span", { className: "sim-badge-floor" }, isEn ? "🛡️ Minimum kept" : "🛡️ Mínimo protegido")
          : el("span", { className: "sim-badge-derived" }, isEn ? `📉 Auto -${stepBadgeFmt}/n` : `📉 Ajuste auto -${stepBadgeFmt}/n`);
      } else {
        const compPrice = compMap[rule.targetRank] || compMap[1];
        const prevRankPrice = rule.targetRank > 1 ? compMap[rule.targetRank - 1] : null;
        const subtract = nights === 2 && rule.marginMode2N === "per_night" ? rule.margin * 2 : rule.margin;
        const guard = computeRankGuardedPrice(compPrice, prevRankPrice, subtract, nights, rule.targetRank);
        const rawTarget = guard.targetPrice;
        let candTotal = Math.max(floorVal, rawTarget);
        let hierarchyAdj = false;
        if (prevActiveTotal !== null && candTotal >= prevActiveTotal) {
          candTotal = Math.max(floorVal, prevActiveTotal - nights);
          hierarchyAdj = true;
        }
        suggested = candTotal;
        ruleTxt = `#${rule.targetRank} · −${formatMoneyAmount(subtract, activeCurr)}${nights === 2 && rule.marginMode2N === "per_night" ? " (2N:×2)" : ""}`;
        refColTxt = prevRankPrice !== null
          ? `${formatMoneyAmount(compPrice, activeCurr)} (#${rule.targetRank} · #${rule.targetRank - 1}=${formatMoneyAmount(prevRankPrice, activeCurr)})`
          : `${formatMoneyAmount(compPrice, activeCurr)} (#${rule.targetRank})`;
        if (candTotal > rawTarget || (hierarchyAdj && candTotal === floorVal && prevActiveTotal !== null && candTotal > (prevActiveTotal - nights))) {
          statusNode = el("span", { className: "sim-badge-floor" }, isEn ? "🛡️ Minimum kept" : "🛡️ Mínimo protegido");
        } else if (hierarchyAdj) {
          statusNode = el("span", { className: "sim-badge-derived" }, isEn ? "📉 Adjusted -1" : "📉 Ajuste automático");
        } else if (guard.rankClamped) {
          statusNode = el("span", { className: "sim-badge-guard" }, isEn ? `🔒 Keeps #${rule.targetRank} behind #${rule.targetRank - 1}` : `🔒 Mantiene puesto #${rule.targetRank}`);
        } else {
          statusNode = el("span", { className: "sim-badge-ok" }, isEn ? "✅ Ready price" : "✅ Precio listo");
        }
      }

      prevActiveTotal = suggested;
      prevActivePax = pax;
      rows.push([
        `${pax}p`,
        ruleTxt,
        refColTxt,
        formatMoneyAmount(floorVal, activeCurr),
        fmtVal(suggested),
        statusNode
      ]);
    }

    const tbl = buildTable(
      isEn
        ? ["Guests", "Rule used", "Competitor", "Min. price", "Suggested", "Result"]
        : ["Pers.", "Regla aplicada", "Competidor", "Mínimo", "Sugerido", "Resultado"],
      rows,
      true
    );
    tbl.classList.add("rule-sim-table");
    tableWrap.replaceChildren(tbl);
  }

  presetDefs.forEach(p => {
    const btn = el("button", { type: "button", className: "rule-sim-chip", textContent: p.label });
    btn.addEventListener("click", () => {
      rankSel.value = p.rank;
      marginInp.value = p.margin;
      mode2nSel.value = p.mode2n;
      nightsSel.value = p.nights;
      cascadeStepInp.value = p.cascadeStep || "1";
      customRulesInp.value = p.customRules;
      ignoredPaxInp.value = p.ignoredPax || "";
      floorPax2Inp.value = p.pax2Floor;
      customFloorsInp.value = p.customFloors;
      marketBaseInp.value = p.marketBase;
      updateSimulator();
    });
    presetsRow.appendChild(btn);
  });

  const controls = el("div", { className: "rule-sim-grid" }, [
    el("label", { className: "rule-sim-field" }, [isEn ? "Spot you want" : "Posición que buscas", rankSel]),
    el("label", { className: "rule-sim-field" }, [isEn ? `How much lower (-${curSym}/n)` : `Cuánto bajar al competidor (-${curSym}/n)`, marginInp]),
    el("label", { className: "rule-sim-field" }, [isEn ? "Discount in 2 nights" : "Descuento en 2 noches", mode2nSel]),
    el("label", { className: "rule-sim-field" }, [isEn ? "Stay length" : "Noches", nightsSel]),
    el("label", { className: "rule-sim-field" }, [isEn ? `Auto-step (-${curSym}/guest)` : `Bajada entre capacidades (-${curSym}/p)`, cascadeStepInp]),
    el("label", { className: "rule-sim-field" }, [isEn ? "Custom rule by guests" : "Regla por personas (opc.)", customRulesInp]),
    el("label", { className: "rule-sim-field" }, [isEn ? "Skip guests (e.g. 2, 4-8)" : "Omitir personas (ej. 2, 4-8)", ignoredPaxInp]),
    el("label", { className: "rule-sim-field" }, [isEn ? `Min. price (2 guests, ${curSym}/n)` : `Precio mínimo (2 pers., ${curSym}/n)`, floorPax2Inp]),
    el("label", { className: "rule-sim-field" }, [isEn ? "Extra minimums (3+ guests)" : "Mínimos extra (3+ pers.)", customFloorsInp]),
    el("label", { className: "rule-sim-field" }, [isEn ? `Example #1 price (2p, ${curSym}/n)` : `Precio ejemplo del #1 (2p, ${curSym}/n)`, marketBaseInp])
  ]);

  [rankSel, marginInp, mode2nSel, nightsSel, cascadeStepInp, customRulesInp, ignoredPaxInp, floorPax2Inp, customFloorsInp, marketBaseInp].forEach(ctrl => {
    ctrl.addEventListener("input", updateSimulator);
    ctrl.addEventListener("change", updateSimulator);
  });

  updateSimulator();
  box.append(presetsRow, controls, previewBar, tableWrap);
  return box;
}

function renderGlossaryStrip(lang) {
  if (!guideGlossaryStrip) return;
  const isEn = lang === "en";
  const dict = GLOSSARY_BY_LANG[lang] || GLOSSARY_BY_LANG.es;
  guideGlossaryStrip.replaceChildren();
  guideGlossaryStrip.appendChild(el("strong", { style: "color: var(--text-muted); margin-right: 4px;" }, t("guideGlossLabel", isEn ? "Glossary (click to define):" : "Glosario (clic para definir):")));
  Object.entries(dict).forEach(([key, [title]]) => {
    const shortTitle = title.split("(")[0].trim();
    const chip = el("button", { type: "button", className: "gloss-chip", textContent: shortTitle, title });
    chip.addEventListener("click", () => showGlossaryPopover(key, chip));
    guideGlossaryStrip.appendChild(chip);
  });
}

if (btnCloseGloss) {
  btnCloseGloss.addEventListener("click", () => closeGlossaryPopover(true));
}
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && guideGlossPopover && !guideGlossPopover.classList.contains("hidden")) {
    closeGlossaryPopover(true);
  }
});
document.addEventListener("click", (ev) => {
  if (!guideGlossPopover || guideGlossPopover.classList.contains("hidden")) return;
  const target = ev.target;
  if (target && target.closest && (target.closest("#guideGlossPopover") || target.closest(".gloss-term") || target.closest(".gloss-chip"))) return;
  closeGlossaryPopover(false);
});

function buildTable(headers, rows, rawTable = false) {
  const table = el("table", { className: "info-table" });
  const thead = el("thead");
  const trH = el("tr");
  headers.forEach(h => trH.appendChild(el("th", null, h)));
  thead.appendChild(trH);
  table.appendChild(thead);
  const tbody = el("tbody");
  rows.forEach(r => {
    const tr = el("tr");
    r.forEach(cell => {
      const td = el("td");
      if (Array.isArray(cell)) cell.forEach(part => td.appendChild(typeof part === "string" ? document.createTextNode(part) : part));
      else if (typeof cell === "string") td.textContent = cell;
      else if (cell) td.appendChild(cell);
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
  if (rawTable) return table;
  return el("div", { className: "info-table-wrap" }, [table]);
}

function makeJumpLink(label, targetHash) {
  const a = el("a", { className: "az-link", href: targetHash, textContent: label });
  a.addEventListener("click", (ev) => {
    ev.preventDefault();
    openSectionByHash(targetHash);
  });
  return a;
}

function renderTaskCards(lang) {
  const isEn = lang === "en";
  const tasks = isEn
    ? [
        { icon: "rocket", time: "3 min", title: "Get Started", desc: "Group your first zone in 3 quick steps.", target: "#sec-wizard", step: 0 },
        { icon: "calendar", time: "1 min", title: "Dates & Holidays", desc: "1-night & 2-night stays plus holidays.", target: "#sec-dates", step: null },
        { icon: "star", time: "4 min", title: "Own Listings & Copy", desc: "Mark yours, check 👁️ View & paste to Excel.", target: "#sec-copy-prices", step: null },
        { icon: "wrench", time: "2 min", title: "Keep Groups Tidy", desc: "Sync dates, same city, sort & fill gaps.", target: "#sec-group-health", step: null },
        { icon: "sliders", time: "3 min", title: "Pricing Rules & Filters", desc: "Rank #1/#2/#3, discounts, minimums & filters.", target: "#sec-pricing-rules", step: null },
        { icon: "shield", time: "2 min", title: "Manager & Backups", desc: "Save zones, password backups, stats & undo.", target: "#sec-manager-map", step: null }
      ]
    : [
        { icon: "rocket", time: "3 min", title: "Empezar", desc: "Configura tu primera zona en 3 pasos.", target: "#sec-wizard", step: 0 },
        { icon: "calendar", time: "1 min", title: "Fechas y festivos", desc: "1 y 2 noches, bloques y festivos auto.", target: "#sec-dates", step: null },
        { icon: "star", time: "4 min", title: "Mis alojamientos y copiar", desc: "Márcalos, revisa 👁️ Ver y pega en Excel.", target: "#sec-copy-prices", step: null },
        { icon: "wrench", time: "2 min", title: "Ordenar un grupo", desc: "Igualar fechas, destino, orden y faltantes.", target: "#sec-group-health", step: null },
        { icon: "sliders", time: "3 min", title: "Reglas y filtros", desc: "Posición #1/#2/#3, descuentos, mínimos y filtros.", target: "#sec-pricing-rules", step: null },
        { icon: "shield", time: "2 min", title: "Gestor y respaldos", desc: "Copias con contraseña, estadísticas y deshacer.", target: "#sec-manager-map", step: null }
      ];

  guideTasksGrid.replaceChildren();
  tasks.forEach(tk => {
    const card = el("button", { type: "button", className: "task-card" }, [
      el("div", { className: "task-card-top" }, [
        el("span", { className: "task-icon" }, [makeSvgIcon(SVG_PATHS[tk.icon], 16)]),
        el("span", { className: "task-time", textContent: tk.time })
      ]),
      el("h2", { textContent: tk.title }),
      el("p", { textContent: tk.desc })
    ]);
    card.addEventListener("click", () => {
      if (tk.step !== null) {
        wizardCurrentStep = tk.step;
        renderWizard(lang);
      }
      if (tk.target === "#sec-wizard") {
        markGuideSectionRead("sec-wizard");
      }
      openSectionByHash(tk.target);
    });
    guideTasksGrid.appendChild(card);
  });
}

async function saveWizardProgress() {
  try {
    await safeStorageSet({ [GUIDE_PROGRESS_STORAGE_KEY]: { step: wizardCurrentStep, done: wizardDoneSteps } });
  } catch {}
}

function renderWizard(lang, focusActiveTab = false) {
  const isEn = lang === "en";
  const steps = isEn
    ? [
        {
          short: "1. Group tabs",
          title: "Group your zone's tabs (and keep them backed up)",
          desc: "Each property has a minimum and maximum capacity, and prices change depending on how many guests book. For example, if a listing sleeps from 2 to 7 guests, open those 6 searches in Booking.com and group them in Firefox with your zone's name (like North Coast). Firefox Tab Groups are super handy, yet easy to delete by accident—PriceRadar Pro captures and backs them up locally to protect you from accidents or moving to another PC.",
          diagramCaption: "Example group in Firefox (2 to 7 guests):",
          pills: ["7p", "6p", "5p", "4p", "3p", "2p"],
          groupName: "North Coast"
        },
        {
          short: "2. Register yours",
          title: "Mark your own listings & choose your position",
          desc: "Each Booking.com zone lists many properties. Register your own listings first so the extension can compare competitors against you and suggest the best price for your desired spot (1st, 2nd, or 3rd place). Click «Always allow» once, then use «Mark my listings» directly on Booking.com—or add your company/brand words so the extension detects possible own listings automatically by zone and suggests adding them.",
          diagramCaption: "Easy ways to add your listings:",
          pills: ["Mark my listings", "or", "Brand words", "→", "Compare #1/#2/#3"],
          groupName: "Your zone"
        },
        {
          short: "3. Move dates & copy",
          title: "Change every date in 1 click & copy to Excel",
          desc: "Open PriceRadar Pro, pick your zone, and use ◀ / ▶, the calendar, or the 2-night buttons (or Alt+Shift+←/→ for 1 night and Alt+Shift+↑/↓ for 2-night blocks). All tabs update automatically, 2 at a time. Review «👁️ View» and paste straight into Excel or Calc.",
          diagramCaption: "What you do → What happens:",
          pills: ["1N / 2N in 1 click", "→", "All tabs updated", "→", "Paste in Excel"],
          groupName: "Ready"
        }
      ]
    : [
        {
          short: "1. Agrupar pestañas",
          title: "Reúne las pestañas de una zona (y respáldalas)",
          desc: "Cada alojamiento tiene un rango mínimo y máximo de capacidad y su precio varía según cuántas personas reserven. Por ejemplo, si una propiedad admite de 2 a 7 personas, abre esas 6 búsquedas en Booking.com y agrúpalas en Firefox con el nombre de tu zona (como Costa Norte). Los Grupos de Pestañas de Firefox son muy útiles, pero es fácil borrarlos por accidente: Precios Radar Pro los captura y respalda para evitar pérdidas o llevarlos a otro equipo.",
          diagramCaption: "Ejemplo de grupo en Firefox (de 2 a 7 personas):",
          pills: ["7p", "6p", "5p", "4p", "3p", "2p"],
          groupName: "Costa Norte"
        },
        {
          short: "2. Registrar propios",
          title: "Marca tus alojamientos y elige tu posición",
          desc: "En cada zona aparecen muchos alojamientos. Registra primero tu propiedad para poder comparar frente a la competencia y recibir el precio sugerido según tu estrategia (si buscas quedar en 1.er lugar, 2.º o 3.º). Pulsa «Permitir siempre» una vez y usa «Marcar propios» directamente en Booking.com, o añade las palabras de tu empresa para detectar posibles alojamientos propios automáticamente según la zona y recibir sugerencias para añadirlos.",
          diagramCaption: "Formas sencillas de registrar tus propiedades:",
          pills: ["Marcar propios", "o", "Nombre de marca", "→", "Comparar #1/#2/#3"],
          groupName: "Tu zona"
        },
        {
          short: "3. Fechas y copiar",
          title: "Cambia todas las fechas en 1 clic y copia a Excel",
          desc: "Abre Precios Radar Pro, elige tu zona y usa ◀ / ▶, el calendario o los botones de 2 noches (o Alt+Shift+←/→ para 1 noche y Alt+Shift+↑/↓ para bloques de 2 noches). Todas las pestañas se actualizan solas, de 2 en 2. Revisa «👁️ Ver» y pega directo en Excel o Calc.",
          diagramCaption: "Qué haces → Qué ocurre:",
          pills: ["1N / 2N en 1 clic", "→", "Todas al día", "→", "Pegar en Excel"],
          groupName: "Listo"
        }
      ];

  const doneCount = wizardDoneSteps.filter(Boolean).length;
  const pct = Math.round((doneCount / steps.length) * 100);
  const cur = steps[wizardCurrentStep] || steps[0];

  secWizardEl.replaceChildren();
  secWizardEl.appendChild(el("div", { className: "sec-head" }, [
    el("h2", { className: "sec-title" }, [
      makeSvgIcon(SVG_PATHS.rocket, 17),
      isEn ? `Step ${wizardCurrentStep + 1} of 3 — ${cur.title}` : `Paso ${wizardCurrentStep + 1} de 3 — ${cur.title}`
    ]),
    el("span", { className: "task-time", textContent: `${doneCount}/3` })
  ]));

  secWizardEl.appendChild(el("div", { className: "wizard-progress-bar" }, [
    el("div", { className: "wizard-progress-fill", style: `width: ${pct}%;` })
  ]));

  // Complete WAI-ARIA Tabs Pattern (role="tablist" + role="tab" + aria-selected + keyboard arrows)
  const tabsRow = el("div", { className: "wizard-step-tabs", role: "tablist", "aria-label": isEn ? "Quick start steps" : "Pasos iniciales" });
  const tabBtns = [];
  steps.forEach((st, idx) => {
    const isCur = idx === wizardCurrentStep;
    const cls = `wiz-tab-btn${isCur ? " is-current" : ""}${wizardDoneSteps[idx] ? " is-done" : ""}`;
    const btn = el("button", {
      type: "button",
      id: `wiz-tab-${idx}`,
      role: "tab",
      "aria-selected": String(isCur),
      "aria-controls": "wiz-panel-body",
      tabindex: isCur ? "0" : "-1",
      className: cls,
      textContent: `${wizardDoneSteps[idx] ? "✓ " : ""}${st.short}`
    });
    btn.addEventListener("click", () => {
      wizardCurrentStep = idx;
      saveWizardProgress();
      if (wizardCurrentStep === steps.length - 1) markGuideSectionRead("sec-wizard");
      renderWizard(lang, false);
    });
    btn.addEventListener("keydown", (ev) => {
      let nextIdx = null;
      if (ev.key === "ArrowRight") nextIdx = (idx + 1) % steps.length;
      else if (ev.key === "ArrowLeft") nextIdx = (idx - 1 + steps.length) % steps.length;
      else if (ev.key === "Home") nextIdx = 0;
      else if (ev.key === "End") nextIdx = steps.length - 1;
      if (nextIdx !== null) {
        ev.preventDefault();
        wizardCurrentStep = nextIdx;
        saveWizardProgress();
        if (wizardCurrentStep === steps.length - 1) markGuideSectionRead("sec-wizard");
        renderWizard(lang, true);
      }
    });
    tabBtns.push(btn);
    tabsRow.appendChild(btn);
  });
  secWizardEl.appendChild(tabsRow);

  const panelBody = el("div", {
    id: "wiz-panel-body",
    role: "tabpanel",
    "aria-labelledby": `wiz-tab-${wizardCurrentStep}`
  }, [
    el("p", { style: "margin: 0 0 8px 0; font-size: 0.844rem;", textContent: cur.desc }),
    el("div", { className: "wizard-diagram" }, [
      el("div", { style: "font-size: 0.719rem; color: var(--text-muted); margin-bottom: 6px; font-weight: 600;", textContent: cur.diagramCaption }),
      el("div", { className: "tab-group-mock" }, [
        el("span", { className: "tg-label", textContent: cur.groupName }),
        ...cur.pills.map(p => el("span", { className: "tg-pill", textContent: p }))
      ])
    ])
  ]);
  secWizardEl.appendChild(panelBody);

  const chk = el("input", {
    type: "checkbox",
    "aria-label": t("guideWizDoneAria", lang === "en" ? "Mark this step completed" : "Marcar este paso como completado")
  });
  chk.checked = Boolean(wizardDoneSteps[wizardCurrentStep]);
  chk.addEventListener("change", () => {
    wizardDoneSteps[wizardCurrentStep] = chk.checked;
    saveWizardProgress();
    if (chk.checked) markGuideSectionRead("sec-wizard");
    renderWizard(lang, false);
  });

  const btnPrev = el("button", { type: "button", className: "g-btn", textContent: t("guideWizardPrev", isEn ? "Previous" : "Anterior") });
  btnPrev.disabled = wizardCurrentStep === 0;
  btnPrev.addEventListener("click", () => {
    if (wizardCurrentStep > 0) {
      wizardCurrentStep--;
      saveWizardProgress();
      renderWizard(lang, false);
    }
  });

  const btnNext = el("button", { type: "button", className: "g-btn primary", textContent: t("guideWizardNext", isEn ? "Next" : "Siguiente") });
  btnNext.disabled = wizardCurrentStep >= steps.length - 1;
  btnNext.addEventListener("click", () => {
    if (wizardCurrentStep < steps.length - 1) {
      wizardCurrentStep++;
      saveWizardProgress();
      if (wizardCurrentStep === steps.length - 1) markGuideSectionRead("sec-wizard");
      renderWizard(lang, false);
    }
  });

  secWizardEl.appendChild(el("div", { className: "wizard-actions" }, [
    el("label", { className: "wiz-check-lbl" }, [chk, t("guideWizardDone", isEn ? "Mark as done" : "Marcar como hecho")]),
    el("div", { style: "display: flex; gap: 6px;" }, [btnPrev, btnNext])
  ]));

  if (focusActiveTab && tabBtns[wizardCurrentStep]) {
    tabBtns[wizardCurrentStep].focus();
  }
}

function renderSidebarPanels(lang) {
  const isEn = lang === "en";
  secTroubleEl.replaceChildren();
  secTroubleEl.appendChild(el("h2", null, [
    makeSvgIcon(SVG_PATHS.alert, 16),
    t("guideTroubleTitle", isEn ? "If something fails" : "Si algo falla")
  ]));
  const issues = isEn
    ? [
        ["Tabs are paused (saves RAM)", "If we already read prices for that exact date, Copy works right away without waking them. Otherwise click «Wake» in Control to load 2 at a time."],
        ["A highlight disappeared after a slow load", "When Booking.com or your VPN loads slowly, the page may finish rendering late. PriceRadar Pro automatically re-checks and restores highlights when loading completes or when you refocus the tab."],
        ["«Waiting for prices» takes a moment", "Give it 1–2 s to finish reading, or click «Reload» on any tab that is still blank."],
        ["The progress bar looks stuck", "Click «Stop update» (it resets automatically if already done) and run «Check extension health» inside Dev & Info."],
        ["Need a quiet break (Zzz)", "Click the ⏻ button at the bottom-right of the Popup to turn off overlays immediately."]
      ]
    : [
        ["Pestañas en pausa (evita consumo excesivo de RAM)", "Si ya leímos los precios para esa misma fecha, Copiar funciona al instante sin despertarlas. Si no, pulsa «Despertar» para cargarlas de 2 en 2."],
        ["Un resaltado no apareció tras una carga lenta", "Cuando Booking.com o tu VPN tardan en responder, la página puede terminar de dibujarse tarde. La extensión vuelve a comprobar y restaura los resaltados sola al terminar la carga o al volver a la pestaña."],
        ["«Esperando precios» tarda un poco", "Espera 1–2 s a que terminen de cargarse o pulsa «Recargar» en la pestaña que siga en blanco."],
        ["La barra no termina", "Pulsa «Detener actualización» (se reinicia sola si ya acabó) y usa «Comprobar estado de la extensión» en Dev & Info."],
        ["Pausar todo para descansar (Zzz)", "Pulsa el botón ⏻ abajo a la derecha del Popup para dejar Booking.com limpio al instante."]
      ];
  issues.forEach(([q, a]) => {
    secTroubleEl.appendChild(el("div", { className: "trouble-item" }, [
      el("strong", { textContent: q }),
      el("span", { textContent: a })
    ]));
  });

  secShortcutsCard.replaceChildren();
  secShortcutsCard.appendChild(el("h2", { className: "ref-heading", style: "margin-bottom: 8px;" }, t("guideShortcutsTitle", isEn ? "Quick shortcuts" : "Atajos rápidos")));
  const hks = isEn
    ? [
        [["Alt", "Shift", "→"], "+1 night"],
        [["Alt", "Shift", "←"], "−1 night"],
        [["Alt", "Shift", "↑"], "Next 2N block"],
        [["Alt", "Shift", "↓"], "Prev. 2N block"],
        [["Alt", "Shift", "C"], "Copy rates with notice"],
        [["Alt", "Shift", "N"], "Show last notice"],
        [["/"], "Search Guide / Manager"],
        [["Ctrl", "K"], "Search Help Center"],
        [["Ctrl", "Z / Y"], "Undo / Redo rules or Vault"]
      ]
    : [
        [["Alt", "Shift", "→"], "+1 noche"],
        [["Alt", "Shift", "←"], "−1 noche"],
        [["Alt", "Shift", "↑"], "Sig. bloque 2N"],
        [["Alt", "Shift", "↓"], "Bloque 2N ant."],
        [["Alt", "Shift", "C"], "Copiar precios con aviso"],
        [["Alt", "Shift", "N"], "Última notificación"],
        [["/"], "Buscar en Guía / Gestor"],
        [["Ctrl", "K"], "Buscar en Centro de Ayuda"],
        [["Ctrl", "Z / Y"], "Deshacer / Rehacer"]
      ];
  hks.forEach(([keys, lbl]) => {
    const row = el("div", { style: "display: flex; justify-content: space-between; align-items: center; padding: 4px 0; font-size: 0.75rem; border-bottom: 1px dashed var(--border-color);" });
    const kWrap = el("span", null, keys.flatMap((k, idx) => idx === 0 ? [el("span", { className: "kbd", textContent: k })] : [" ", el("span", { className: "kbd", textContent: k })]));
    row.append(kWrap, el("span", { style: "color: var(--text-muted); font-weight: 600;", textContent: lbl }));
    secShortcutsCard.appendChild(row);
  });
}

function getReferenceSections(lang) {
  const isEn = lang === "en";
  const L = (enVal, esVal) => (isEn ? enVal : esVal);

  const popupTabCards = [
    [
      L("Control", "Control"),
      L(
        "Compact Navigation & Blocks card, Copy Day 1 / Day 2 + 👁️ View (with Competitor Inspector), own-listing availability panel with 🔎 Listing verification, quick zone rule editor, alert carousel, Mark my listings, Auto-Copy switch and instant status bar.",
        "Tarjeta compacta Navegación y Bloques, Copiar Día 1 / Día 2 + 👁️ Ver (con Inspector de competidores), panel de disponibilidad con botón 🔎 Ficha, editor rápido de reglas, avisos, Marcar propios, Auto-copiar y barra instantánea."
      )
    ],
    [
      L("Own", "Propios"),
      L(
        "Quickly add/edit your listings for the active zone, adjust minimum prices and max guests, set competitive rules, brand names and words to highlight.",
        "Añade o edita rápido tus alojamientos de la zona, ajusta precios mínimos y capacidad máxima, define reglas, nombres de marca y palabras a resaltar."
      )
    ],
    [
      L("Groups", "Grupos"),
      L(
        "Your saved zones + Daily Plan: mark each zone Free / Pending / Today in 1 click, jump straight to the next pending zone, copy the A–Z daily report (updated + pending), restore sleeping groups or open the full Manager.",
        "Tus zonas guardadas + Plan diario: marca cada zona como Libre / Pendiente / Hoy en 1 clic, salta a la siguiente pendiente, copia el informe diario A–Z (actualizadas + pendientes), restaura grupos dormidos o abre el Gestor."
      )
    ],
    [
      L("Theme", "Tema"),
      L(
        "Language (Auto/ES/EN), compact/standard size, 115+ currencies by region, decimal separator, holiday country, quick color themes, 11 seasonal looks, animations and 2-step break reminder.",
        "Idioma (Auto/ES/EN), tamaño estándar/compacto, más de 115 monedas por región, separador decimal, festivos, temas rápidos, 11 estilos de temporada, animaciones y recordatorio de descanso."
      )
    ]
  ];

  const mgrTabCards = [
    [
      L("💾 Vault & Backup", "💾 Bóveda y Respaldo"),
      L(
        "Save open groups, compare and restore .json backups (optional password), recover closed Firefox groups (.jsonlz4), filter by Daily Plan (Pending / Free / Today), edit zones and delete safely with Undo.",
        "Guarda grupos abiertos, compara y restaura copias .json (con contraseña opcional), recupera grupos cerrados de Firefox (.jsonlz4), filtra por tu Plan diario (Pendiente / Libre / Hoy), edita zonas y borra con opción de deshacer."
      )
    ],
    [
      L("⭐ Catalog & Keywords", "⭐ Catálogo y Keywords"),
      L(
        "Full list of your properties with quick filters, add form, currency/decimal/color summary, global zone rules, brand names, highlighted phrases and all 15 competitive analysis switches.",
        "Lista completa de tus alojamientos con filtros rápidos, formulario de alta, resumen de moneda/decimal/color, reglas por zona, nombres de marca, frases a resaltar y los 15 interruptores de análisis."
      )
    ],
    [
      L("🐛 Audit & Logs", "🐛 Auditoría y Logs"),
      L(
        "Filter activity by category, review grouped logs (×N) with warnings highlighted, and download full or anonymized .LOG files (the 8/8 Health Check runs in Popup → Dev & Info).",
        "Filtra la actividad por categoría, revisa los registros agrupados (×N) con avisos destacados y descarga archivos .LOG completos o sin nombres (Comprobar estado 8/8 se ejecuta en Popup → Dev & Info)."
      )
    ],
    [
      L("📊 Activity & Stats", "📊 Estadísticas"),
      L(
        "100% local daily tracker separated into 3 categories (Searches / Configuration / Rest & mini-games, 5-min inactivity cutoff), load duration (avg/min/max) by zone, exact-date & zone filters, clickable tables and sanitized CSV export.",
        "Registro 100 % local en 3 categorías (Búsquedas / Configuración / Descanso y minijuegos, corte a 5 min de inactividad), tiempo de carga (media/mín/máx) por zona, filtros por fecha exacta y zona, tablas clicables y exportación CSV segura."
      )
    ]
  ];

  const azItems = isEn
    ? [
        ["Cascade step (-1 / -2 / -5 configurable)", "Choose the exact per-step subtraction applied to derived lower Pax (e.g. 4p = 5p − step, 3p = 4p − step, 2p = 3p − step) per zone.", "#sec-pricing-rules"],
        ["Continuous progress loader", "Animated loader bar stays moving continuously until every tab finishes waking or loading.", "#sec-dates"],
        ["Holiday static banner", "Displays a non-overlapping banner above search results on detected holidays with own vs. competitor summary.", "#sec-dates"],
        ["Cached Copy (without waking tabs)", "Copies suggested rates directly from saved session data when paused tabs match current dates, currency and rules—no waking needed.", "#sec-copy-prices"],
        ["Ignore Pax & 🎯 Only Xp", "Skip specific guest capacities (or isolate a single Pax in 1 click) during cascades, waking and rate copying.", "#sec-pricing-rules"],
        ["Navigation & Blocks (Compact 2-row card)", "Unified Control card combining ◀/calendar/▶, 1N/2N segmented switch and 4 direct 2-night block chips.", "#sec-dates"],
        ["Rank Guard (#2/#3 never undercuts #1)", "Prevents a #2 or #3 rule with a large margin from dropping below competitor #1 (shows 🔒 #2/#3 badge).", "#sec-pricing-rules"],
        ["Mark my listings", "Add or remove your own properties with 1 click directly on Booking.com cards.", "#sec-own-props"],
        ["2-Night Blocks (Sun/Mon → Fri/Sat)", "Check standard 2-night blocks in 1 click or Alt+Shift+↑/↓.", "#sec-dates"],
        ["Always Allow permission", "Grants www.booking.com host permission once for automatic scanning.", "#sec-group-health"],
        ["Browser permissions (🔐)", "Grant or revoke www.booking.com, clipboard and notifications in Dev & Info / Audit.", "#sec-popup-map"],
        ["Anti-block pacing & 2N → 1N grace window", "Automatic live countdown pause and 3.5 s preventive guard before 2N→1N.", "#sec-dates"],
        ["Auto-copy, Alt+Shift+C/N & Ready/Copied Alerts", "Hands-free rate copying, 1-click «📋 Copy now» on-screen button & optional desktop alerts, 2N flow and last-notice replay.", "#sec-copy-prices"],
        ["Ctrl+Z / Ctrl+Y (Undo/Redo · 5 actions 24h)", "Red ↩️ dropdown (5 actions · 24 h) / Green ↪️ header buttons, rule history & Toggle chips.", "#sec-pricing-rules"],
        ["Notification history (🔔 9 visible / 15 stored)", "Review recent warnings, holiday flags and copy results per zone in Popup header.", "#sec-popup-map"],
        ["Animations switch", "Enables/disables seasonal loaders and motion across all views.", "#sec-themes"],
        ["Anonymized .LOG export", "Masks zone, property and file names before sharing logs.", "#sec-vault-backups"],
        ["Apply rule to zone", "Copies a zone's competitive rule across all properties in that zone.", "#sec-manager-map"],
        ["Auto country holidays", "Detects Booking.com search country to flag national & global holidays.", "#sec-dates"],
        ["Brand Patterns", "Suggests unregistered own listings matching your brand keywords.", "#sec-own-props"],
        ["Capture open groups", "Saves open Firefox Booking.com groups into the Local Vault.", "#sec-popup-map"],
        ["Clean Mode (highlights off)", "Hides Booking.com overlays while keeping background Copy active.", "#sec-own-props"],
        ["Competitive Analysis (15 switches + radius)", "Controls nearby zones, floor alert, ranking, new/<10, availability, green copy, flat smoothing, undiscounted price, Auto-copy when ready (mutually exclusive with Ready alert), notifications, filter parity & own-brand alerts.", "#sec-pricing-rules"],
        ["Daily Zone Plan & Report (Pending / Free / Today)", "Every day starts Free at 00:00. Toggle zones in 1 click, use All / Clear / Yesterday, jump to the next pending zone (sleeping the previous one), and copy the A–Z daily report with updated (* ) and - Pending: sections.", "#sec-popup-map"],
        ["Competitor Inspector (inside 👁️ View)", "Expand any rate row to see why the price is suggested, view top valid competitors used, and exclude outliers in 1 click.", "#sec-copy-prices"],
        ["Own-listing Availability & 🔎 Listing check", "See if your listings appear available or missing for the selected dates. Click «🔎 Listing» to confirm directly on Booking.com with instant confirmation on the page, 🔔 bell, and Popup.", "#sec-own-props"],
        ["Global Currencies (+115 ISO)", "Main list shows all Latin America, North America (USD/CAD), Europe (EUR/GBP/CHF), Asia (JPY/CNY/INR), and Africa (ZAR/MAD/EGP), plus a searchable 🌐 explorer for the rest of the world.", "#sec-themes"],
        ["Break Reminder (50 min default + custom)", "Enabled by default: suggests a 30s relax game first, then a real 15-min break with rotating fun facts/quotes. Custom interval must be > 30 min and distinct from presets.", "#sec-group-health"],
        ["Complete Occupancy Ladder", "Auto-creates missing guest-count tabs (paused to avoid excessive RAM usage, or awake).", "#sec-group-health"],
        ["Copy Day 1 / Day 2 & 👁️ View", "Previews Pax/Rate/Keep/Update and copies columns to Excel/Calc.", "#sec-copy-prices"],
        ["Custom HEX & Quick Profiles", "Custom color pickers and curated presets with automatic readability contrast.", "#sec-themes"],
        ["Danger Zone (Delete All)", "Isolated vault clear control backed by automatic Undo snapshot.", "#sec-manager-map"],
        ["Density (Standard / Compact)", "Adjusts Popup vertical spacing for laptop screens.", "#sec-themes"],
        ["Dev & Info (Changelog, Specs, Legal)", "Update date, shortcuts, 8/8 Health Check, logs, roadmap & legal info.", "#sec-popup-map"],
        ["Duplicate Groups (Merge/Keep/Close)", "Resolves repeated Firefox groups for the same destination.", "#sec-group-health"],
        ["Edit Group (Name, Color, Dest)", "Renames or updates a vault group's metadata via the ⋯ menu.", "#sec-manager-map"],
        ["Encrypted .JSON Backup", "Password-protected local .JSON export/import.", "#sec-vault-backups"],
        ["Equalize", "Syncs drifted tabs in a group back to a single date.", "#sec-group-health"],
        ["Excess Pax (Adjust)", "Closes or keeps tabs above your zone's maximum guest capacity.", "#sec-group-health"],
        ["Flat-rate competitor smoothing", "Prevents sharp drops after partial no-competitor gaps and warns on ribbon & 👁️ View.", "#sec-copy-prices"],
        ["Floor Rates (Min Pax 2 / Pax 3+)", "Minimum nightly rates the pricing engine will never undercut.", "#sec-pricing-rules"],
        ["Global Keywords & Visual Picker (🎯)", "Highlights key terms across Booking.com controls/cards or lets you click/select phrases directly on Booking.com.", "#sec-own-props"],
        ["Filter Parity & 1-Click Propagation", "Detects filter or sort mismatches vs the master tab and offers 1-click propagation when filters change.", "#sec-dates"],
        ["Ignore new / < 10 reviews", "Excludes unrated or low-review competitors from REF. PRICE.", "#sec-pricing-rules"],
        ["Ignored competitors per zone (🚫)", "Exclude non-comparable listings in 1 click and restore anytime.", "#sec-pricing-rules"],
        ["Interactive calendar (Sun/Moon/Eclipse 24h)", "Quick ⚡ 1N/2N buttons, double-click 1N, 2 consecutive days 2N, and 24h per-zone scan icons.", "#sec-dates"],
        ["Keyboard Shortcuts (Alt+Shift+Arrows)", "Shift nights or 2N blocks without opening the Popup.", "#sec-dates"],
        ["Currency Mismatch Safety Pause", "Pauses floor math & suggestions automatically if Booking currency ≠ configured base currency.", "#sec-own-props"],
        ["Extension Health Check (8/8)", "Checks local storage, password protection, browser features and Booking.com reading (Popup → Dev & Info).", "#sec-popup-map"],
        ["Logs (ISO dates, filters, ×N)", "Timestamped diagnostics with consecutive grouping and WARN/ERR highlights.", "#sec-manager-map"],
        ["Manager (4 tabs)", "Full-tab Vault, Catalog, Audit & Work Stats workspace.", "#sec-manager-map"],
        ["Margins (default, 2N ×2/×1, per-Pax/range)", "Configures nightly or total-2N undercuts per guest count.", "#sec-pricing-rules"],
        ["Nearby / Outside zone picker", "Flags outside-zone own listings and assigns their real zone.", "#sec-own-props"],
        ["Past-date alert (Go to Today)", "Highlights outdated tabs in red and jumps to today in 1 click.", "#sec-dates"],
        ["Pax max", "Sets max occupancy per property with 1-click upgrade alerts.", "#sec-pricing-rules"],
        ["Power Switch ⏻ & Sleep Mode (Zzz)", "Pauses everything cleanly (0 CPU) with 11-season scene & 30 s games.", "#sec-group-health"],
        ["Recover closed groups (.jsonlz4)", "Extracts closed Firefox groups on Windows, macOS and Linux.", "#sec-manager-map"],
        ["Reference competitor color", "Changes highlight color for the 🎯 REF. PRICE card.", "#sec-pricing-rules"],
        ["Refresh & Wake", "Reloads open tabs or wakes paused tabs 2 at a time.", "#sec-group-health"],
        ["Restore / Open / Delete (⋯ menu)", "Per-group vault controls without clutter or accidental deletes.", "#sec-popup-map"],
        ["Save to Local Vault only", "Imports groups from backup without opening any tabs in Firefox.", "#sec-manager-map"],
        ["Compare Changes (Smart Diff)", "Imports only new groups or missing tabs from .JSON backups.", "#sec-manager-map"],
        ["Sold Out & Minimum Stay (2N) alerts", "Distinguishes true sold-out listings from 2-night minimum stay rules.", "#sec-own-props"],
        ["Sort (Max → 2p)", "Orders group tabs from largest to smallest guest count.", "#sec-group-health"],
        ["Date range & activity calendar", "Filter Statistics by custom From–To range (e.g. 17/12/2026 to 24/12/2026) with validation and green active-day calendar.", "#sec-manager-map"],
        ["Explained stats report & Booking speed", "Plain-language summary card with cols/h pace and smooth/heavy/slow Booking.com & network indicator.", "#sec-manager-map"],
        ["Storage Quota pill", "Displays local vault usage in KB and percentage.", "#sec-manager-map"],
        ["Target Rank (#1 / #2 / #3)", "Selects the competitor rank used for price suggestions.", "#sec-pricing-rules"],
        ["Template Without Rates", "Exports shareable zone structure without your floor rates.", "#sec-vault-backups"],
        ["Travel Mode & 10 Seasons", "Seasonal icon, loader and Sleep Scene themes.", "#sec-themes"],
        ["Undo (5 actions · 24h) & Redo", "Reverts up to 5 deletions/edits from the Popup split menu or Manager.", "#sec-vault-backups"],
        ["Price anomalies & 3-state 1N Cap", "Multi-Pax dip alerts, underpriced holiday flags & Off / Smart / Strict 1N Cap.", "#sec-copy-prices"],
        ["Unify Destination", "Fixes tabs pointing to a different city back to the majority zone.", "#sec-group-health"],
        ["Use #1 / #2 / #3 (competitors)", "Subtle Booking.com buttons to switch or recover #1 in 1 click.", "#sec-pricing-rules"],
        ["Vault filters (Pending/Restored/Gaps/Dest)", "Quickly filters and searches saved groups in the Manager.", "#sec-manager-map"]
      ]
    : [
        ["Cascada configurable (-1 / -2 / -5)", "Define cuánto restar por cada capacidad inferior calculada automáticamente (4p = 5p − paso, 3p = 4p − paso, 2p = 3p − paso) en cada zona.", "#sec-pricing-rules"],
        ["Banner festivo estático", "Muestra un banner superior sin solapamientos en fechas festivas con resumen de propios vs. competencia.", "#sec-dates"],
        ["Barra de carga continua", "Mantiene la animación de progreso activa de principio a fin mientras despiertan o cargan las pestañas.", "#sec-dates"],
        ["Copiado desde pestañas en pausa", "Copia precios sugeridos usando los datos guardados de la sesión cuando coinciden fecha, divisa y regla, sin despertar las pestañas.", "#sec-copy-prices"],
        ["Guardia de posición (#2/#3 sin adelantar al #1)", "Impide que una regla #2 o #3 con margen amplio baje por debajo del competidor #1 (insignia 🔒 #2/#3).", "#sec-pricing-rules"],
        ["Ignorar Pax y 🎯 Solo Xp", "Omite ocupaciones concretas (o aísla un único Pax en 1 clic) al navegar, despertar y copiar precios.", "#sec-pricing-rules"],
        ["Navegación y Bloques (tarjeta compacta 2 filas)", "Tarjeta unificada en Control con ◀/calendario/▶, conmutador 1N/2N y los 4 bloques 2N.", "#sec-dates"],
        ["Ajustar (Pax excedente)", "Cierra o conserva pestañas por encima del Pax máximo de la zona.", "#sec-group-health"],
        ["Alt+Shift+C, Auto-copiar y Avisos Listo/Copiado", "Copia rápida sin Popup, botón «📋 Copiar ahora» en pantalla y notificaciones opcionales de escritorio, más Alt+Shift+N.", "#sec-copy-prices"],
        ["Anomalías de precio y Tope estricto 2N ≤ 1N", "Alertas de festivos baratos y control por noche que evita que 2N supere al referente 1N.", "#sec-copy-prices"],
        ["Calendario interactivo (Sol/Luna/Eclipse 24h)", "Botones ⚡ 1N/2N, doble clic 1N, 2 días seguidos 2N e iconos por zona (24 h).", "#sec-dates"],
        ["Ctrl+Z / Ctrl+Y (5 acciones 24h) y chips Toggle", "Menú ↩️ de 5 pasos / ↪️ Rehacer en cabecera, historial y chips por Pax.", "#sec-pricing-rules"],
        ["Historial de notificaciones (🔔 9 visibles)", "Consulta últimos avisos, festivos y copiados por zona desde la cabecera.", "#sec-popup-map"],
        ["Freno anti-bloqueo y ventana 2N → 1N", "Pausa adaptativa con cuenta atrás y aviso preventivo de 3,5 s.", "#sec-dates"],
        ["Permisos del navegador (🔐)", "Activa o revoca Booking.com, portapapeles y notificaciones desde Dev & Info o Auditoría.", "#sec-popup-map"],
        ["Competidores ignorados (🚫)", "Excluye alojamientos atípicos por zona y restáuralos en 1 clic.", "#sec-pricing-rules"],
        ["Usar #1 / #2 / #3 (competidores)", "Botones discretos en Booking.com para cambiar o recuperar #1 en 1 clic.", "#sec-pricing-rules"],
        ["Alertas de agotado y estancia mínima (2N)", "Distingue alojamientos agotados de restricciones de estancia mínima 2N.", "#sec-own-props"],
        ["Análisis competitivo (15 interruptores + radio)", "Controla zonas cercanas, mín. Pax 2+, ranking, nuevos/<10, disponibilidad, pegado en verde, tarifa plana, sin dto., Auto-copiar al estar listos (excluye aviso «Precios listos»), avisos/sonido, filtros, propios sugeridos y radio cercano.", "#sec-pricing-rules"],
        ["Plan diario e Informe diario (Pendiente / Libre / Hoy)", "Cada día empieza Libre a las 00:00. Cambia el estado en 1 clic, usa Todas / Libres / Ayer, salta a la siguiente zona pendiente (durmiendo la anterior) y copia el informe diario A–Z con actualizadas (* ) y - Pendiente:.", "#sec-popup-map"],
        ["Inspector de competidores (dentro de 👁️ Ver)", "Despliega cualquier fila de precio para ver por qué se sugiere, qué competidores se usaron y excluir cualquiera en 1 clic.", "#sec-copy-prices"],
        ["Disponibilidad de propios y botón 🔎 Ficha", "Mira si tus alojamientos aparecen disponibles o sin disponibilidad en la fecha elegida. Pulsa «🔎 Ficha» para confirmarlo directamente en Booking.com con aviso en la página, campana 🔔 y Popup.", "#sec-own-props"],
        ["Monedas globales (+115 ISO)", "Lista principal: toda Latinoamérica, América del Norte (USD/CAD), Europa (EUR/GBP/CHF), Asia (JPY/CNY/INR) y África (ZAR/MAD/EGP), más buscador 🌐 para el resto del mundo.", "#sec-themes"],
        ["Recordatorio de descanso (50 min + personalizado)", "Activo por defecto: sugiere primero jugar 30s para relajarte y luego una pausa real de 15 min con datos curiosos/motivacionales. El tiempo personalizado debe ser > 30 min y distinto a los presets.", "#sec-group-health"],
        ["Animaciones sutiles", "Activa o desactiva animaciones por temporada en Popup, Gestor y Booking.com.", "#sec-themes"],
        ["Aplicar regla a la zona", "Propaga la posición objetivo y márgenes a todas las propiedades de la zona.", "#sec-manager-map"],
        ["Atajos globales (Alt+Shift+Flechas)", "Cambia noches o bloques 2N sin abrir el Popup.", "#sec-dates"],
        ["Comprobar estado de la extensión (8/8)", "Comprueba almacenamiento local, protección por contraseña, permisos y lectura de Booking.com (Popup → Dev & Info).", "#sec-popup-map"],
        ["Pausa automática por divisa distinta", "Detiene sugerencias y suelo si la divisa en Booking difiere de tu divisa base.", "#sec-own-props"],
        ["Bloques 2N (Dom/Lun → Vie/Sáb)", "Consulta bloques de 2 noches en 1 clic o con Alt+Shift+↑/↓.", "#sec-dates"],
        ["Botón ⏻ y Modo descanso (Zzz)", "Pausa Booking.com (0 CPU) con escena estacional y minijuegos de 30 s.", "#sec-group-health"],
        ["Capturar abiertos", "Guarda tus grupos abiertos de Firefox en la Bóveda Local.", "#sec-popup-map"],
        ["Color competidor de referencia", "Cambia el color visual de la tarjeta 🎯 REF. PRECIO en Booking.com.", "#sec-pricing-rules"],
        ["Colores HEX y Perfiles rápidos", "Paletas rápidas (Esmeralda, Púrpura...) y colores HEX con contraste automático para lectura cómoda.", "#sec-themes"],
        ["Completar capacidades", "Crea las capacidades de huéspedes faltantes (en pausa para evitar consumo excesivo de RAM, o despiertas).", "#sec-group-health"],
        ["Copiar Día 1 / Día 2 y 👁️ Ver", "Previsualiza Pax/Tarifa/Mantener/Actualizar y copia columnas a Excel/Calc.", "#sec-copy-prices"],
        ["Cuota de almacenamiento", "Muestra el uso real de la bóveda en KB y porcentaje.", "#sec-manager-map"],
        ["Densidad (Estándar / Compacta)", "Compacta la altura del Popup en pantallas de portátil.", "#sec-themes"],
        ["Deshacer (5 acciones · 24h) y Rehacer", "Revierte hasta 5 borrados o ediciones desde el desplegable del Popup o Gestor.", "#sec-vault-backups"],
        ["Despertar y Refrescar", "Despierta pestañas en pausa o recarga precios de 2 en 2.", "#sec-group-health"],
        ["Dev & Info (Changelog, Ficha, Legal)", "Última actualización, atajos, Comprobar estado, registros, Roadmap y aviso legal.", "#sec-popup-map"],
        ["Duplicados (Fusionar / Conservar / Cerrar)", "Resuelve grupos abiertos repetidos del mismo destino en Firefox.", "#sec-group-health"],
        ["Editar grupo (nombre, destino, color)", "Actualiza metadatos de un grupo guardado desde el menú ⋯.", "#sec-manager-map"],
        ["Fecha pasada (Ir a Hoy)", "Resalta en rojo las fechas vencidas y salta a hoy en 1 clic.", "#sec-dates"],
        ["Festivos automáticos por país", "Detecta el país en Booking.com y marca festivos globales/nacionales en calendario.", "#sec-dates"],
        ["Filtros de bóveda y búsqueda", "Filtra por Pendientes, Restaurados, Huecos o Destino y busca por nombre.", "#sec-manager-map"],
        ["Gestor en 4 pestañas", "Workspace completo: Bóveda y Respaldo, Catálogo, Auditoría y Estadísticas.", "#sec-manager-map"],
        ["Guardar solo en bóveda", "Importa grupos desde respaldo sin abrir pestañas en Firefox.", "#sec-manager-map"],
        ["Ignorar nuevos o < 10 comentarios", "Excluye competidores nuevos o con pocas reseñas de REF. PRECIO.", "#sec-pricing-rules"],
        ["Igualar fechas", "Sincroniza pestañas desfasadas de un grupo con la fecha principal.", "#sec-group-health"],
        ["Log completo o anonimizado (.LOG)", "Bitácora con fechas ISO, agrupación ×N y enmascarado de nombres.", "#sec-manager-map"],
        ["Exportar log anonimizado (.LOG)", "Enmascara nombres de zonas, alojamientos y archivos antes de compartir la bitácora.", "#sec-vault-backups"],
        ["Marcar propios", "Añade o quita alojamientos propios con un clic sobre cada tarjeta en Booking.com.", "#sec-own-props"],
        ["Rango de fechas y calendario de actividad", "Filtra Estadísticas por rango Desde–Hasta validado y calendario donde solo se eligen días con actividad.", "#sec-manager-map"],
        ["Informe explicado y semáforo Booking/Red", "Tarjeta resumen en lenguaje natural con ritmo (cols/h) y aviso de fluidez de Booking.com/red por pestaña.", "#sec-manager-map"],
        ["Márgenes (base, 2N ×2/×1, por Pax/rango)", "Configura cuánto bajar por noche o sobre el total 2N según ocupación.", "#sec-pricing-rules"],
        ["Mínimos Pax 2 y Pax 3+", "Tarifas suelo mínimas por noche que el radar nunca rebaja.", "#sec-pricing-rules"],
        ["Modo limpio (resaltado apagado)", "Oculta adornos en Booking.com manteniendo Copiar activo en segundo plano.", "#sec-own-props"],
        ["Modo Viajero y 10 Temporadas", "Icono, barra de carga y escena de descanso adaptados a cada temporada.", "#sec-themes"],
        ["Ordenar (Max → 2p)", "Ordena las pestañas del grupo de mayor a menor ocupación.", "#sec-group-health"],
        ["Palabras clave globales y Selector visual (🎯)", "Resalta frases en tarjetas/controles (como Ordenar por: Precio...) o permite elegir texto directamente en Booking.com.", "#sec-own-props"],
        ["Paridad y propagación de filtros", "Detecta diferencias de filtros u orden respecto a la pestaña maestra y ofrece aplicarlas al resto en 1 clic.", "#sec-dates"],
        ["Patrones de Marca", "Detecta anuncios propios no registrados como «Posible propio».", "#sec-own-props"],
        ["Pax máximo", "Capacidad máxima por propiedad con aviso de subida en 1 clic.", "#sec-pricing-rules"],
        ["Permiso «Permitir siempre»", "Permiso único sobre www.booking.com para operar automáticamente.", "#sec-group-health"],
        ["Plantilla sin tarifas", "Exporta estructura de zonas sin tus precios mínimos locales.", "#sec-vault-backups"],
        ["Posición objetivo (#1 / #2 / #3)", "Elige qué posición de competidor sirve de referencia.", "#sec-pricing-rules"],
        ["Recuperar cerrados (recovery.jsonlz4)", "Extrae grupos cerrados de Firefox con pasos para Windows, macOS y Linux.", "#sec-manager-map"],
        ["Respaldo .JSON cifrado", "Exporta e importa copias locales protegidas con contraseña segura (8–64 caracteres).", "#sec-vault-backups"],
        ["Restaurar / Abrir / Eliminar (menú ⋯)", "Acciones limpias por grupo en Popup y Bóveda sin borrados accidentales.", "#sec-popup-map"],
        ["Comparar cambios (Smart Diff)", "Añade solo grupos o pestañas nuevos desde un respaldo .JSON.", "#sec-manager-map"],
        ["Suavizado por hueco parcial", "Evita caídas bruscas cuando un competidor repite precio tras un hueco sin competencia.", "#sec-copy-prices"],
        ["Unificar destino", "Corrige pestañas desviadas a otra ciudad hacia el destino mayoritario.", "#sec-group-health"],
        ["Zona de peligro (Eliminar Todo)", "Vaciado global aislado y plegado con respaldo automático en Deshacer.", "#sec-manager-map"],
        ["Zonas cercanas / Fuera de zona", "Identifica propios fuera de la zona buscada con selector rápido de zona.", "#sec-own-props"]
      ];
  azItems.sort((a, b) => a[0].localeCompare(b[0], isEn ? "en" : "es", { sensitivity: "base" }));

  return [
    {
      id: "sec-popup-map",
      title: L("Popup 4-tab visual map, header & footer", "Mapa visual del Popup (4 pestañas, cabecera y pie)"),
      lead: L("Locate every tool inside the Popup, Dev & Info panel and power switch.", "Ubica cualquier herramienta del Popup, Dev & Info y el interruptor global."),
      synonyms: L("control own groups theme header footer dev info roadmap changelog specs legal notifications undo redo bell", "control propios grupos tema cabecera pie dev info roadmap changelog ficha tecnica aviso legal notificaciones campana deshacer rehacer"),
      build: () => [
        el("div", { className: "popup-map-grid" }, popupTabCards.map(([title, desc]) =>
          el("div", { className: "popup-map-tab" }, [el("h3", null, title), el("p", null, desc)])
        )),
        buildTable(
          [L("Header / Footer area", "Cabecera / Pie"), L("What it gives you", "Qué incluye")],
          isEn
            ? [
                ["Undo (↩️ 5 actions · 24h) & Redo (↪️)", "Split Word/Excel undo dropdown (up to 5 reversible steps retained for 24 h) and instant green Redo button; supports Ctrl+Z and Ctrl+Y / Ctrl+Shift+Z."],
                ["Notification bell (🔔 9 visible)", "Displays unread badge and stores recent warnings, holiday flags and copy summaries per zone (up to 9 visible / 15 stored for 24 h)."],
                ["Wrench icon (Dev & Info)", "Shows last update date, keyboard shortcuts, Health Check (8/8, with 1-click autofix & copyable report), activity log viewer (.LOG), Roadmap & Changelog, specs and legal notice."],
                ["Help button (Quick Start / Help Center)", "Opens the 3-step Quick Start onboarding or jumps straight to the matching section of this Help Center."],
                ["Browser permissions (🔐 in Dev & Info)", "Single panel to grant or revoke www.booking.com access, optional clipboard permission (for unfocused Alt+Shift+C copying), and optional desktop alerts."],
                ["Footer ⏻ power button", "Single switch to enter Sleep Mode (Zzz, 0 CPU on Booking.com) or wake the extension back up."]
              ]
            : [
                ["Deshacer (↩️ 5 acciones · 24h) y Rehacer (↪️)", "Botón dividido con desplegable estilo Word/Excel (hasta 5 pasos reversibles durante 24 h) y botón verde Rehacer al instante; soporta Ctrl+Z y Ctrl+Y / Ctrl+Shift+Z."],
                ["Campana de notificaciones (🔔 9 visibles)", "Muestra contador de no leídas y guarda últimos avisos, alertas de festivos y copiados por zona (9 visibles / 15 en memoria durante 24 h)."],
                ["Icono de herramienta (Dev & Info)", "Muestra fecha de última actualización, atajos de teclado, Comprobar estado 8/8 (con corrección en 1 clic e informe copiable), visor de registros (.LOG), Roadmap y Changelog, ficha y aviso legal."],
                ["Botón Ayuda (Inicio Rápido / Centro)", "Abre el recorrido de 3 pasos «Inicio Rápido» o salta directamente a la sección correspondiente de este Centro de Ayuda."],
                ["Permisos del navegador (🔐 en Dev & Info)", "Panel único para conceder o quitar el acceso a www.booking.com, el permiso opcional de portapapeles (para copiar con Alt+Shift+C sin abrir la ventana) y los avisos de escritorio."],
                ["Botón ⏻ del pie", "Interruptor único para pasar a Modo descanso (Zzz, 0 CPU en Booking.com) o volver a encender la extensión."]
              ]
        )
      ]
    },
    {
      id: "sec-dates",
      title: L("Change dates, 2-night blocks & automatic country holidays", "Cambiar fechas, bloques 2N y festivos automáticos por país"),
      lead: L("Change dates for 1 night (1N) or 2-night blocks (2N) safely while spotting high-demand holidays. Note: 2N stays normally cost the same or less per night than 1N—never more.", "Permite cambiar las fechas para 1 noche (1N) o bloques de 2 noches (2N) e identificar días festivos. Ten en cuenta que 2N suele costar igual o menos por noche que 1N, nunca más."),
      synonyms: L("dates calendar blocks holidays country next day previous past today hotkeys shortcuts sun moon eclipse 24h scan", "fechas calendario bloques festivos pais siguiente noche anterior pasado hoy atajos teclado sol luna eclipse 24h escaneo"),
      build: () => [
        buildTable(
          [L("Action", "Qué hago"), L("Result", "Qué ocurre")],
          isEn
            ? [
                ["What 1N and 2N mean", "1N = 1-night search. 2N = 2-night block search (for example Fri–Sun). Two-night stays are normally equal to or cheaper per night than 1 night—never more expensive."],
                ["Compact Navigation & Blocks card (2 rows)", "Row 1 combines ◀ (−1N), interactive date trigger, ▶ (+1N) and 1N/2N switch; Row 2 provides ◀/▶ block shifts and direct Sun/Mon → Fri/Sat chips."],
                ["Slow Booking.com / VPN notice", "If a tab takes longer than 22 s to load, the progress bar shows a gentle notice explaining it is waiting for Booking.com or your VPN without cutting your tabs."],
                ["Continuous progress loader bar", "Maintains fluid loading animation without freezing until all waking or updating tabs settle (respects reduced motion)."],
                ["Interactive monthly calendar (Sun/Moon/Eclipse 24h)", "Click a day and press ⚡ 1N / ⚡ 2N, double-click for 1N, or pick 2 consecutive days for 2N. Subtle icons mark dates scanned within the last 24 h per zone: Sun (1N), Moon (2N) or Eclipse (1N+2N)."],
                ["Holiday static banner, notice & toolbar badge", "Automatically detects your Booking.com search country to mark global and national holidays. On holiday dates, shows a clean top summary bar (never covers listings), on-screen notice, amber toolbar badge and holiday cursor."],
                ["Preventive 2N → 1N grace window (3.5 s)", "If you are browsing in 2-night mode and accidentally press a 1-night shortcut, waits 3.5 s before loading any tab (hover pauses countdown; Esc cancels or click «Advance in 2N»)."],
                ["Adaptive anti-block pacing", "Booking.com may block rapid browsing with a CAPTCHA or security check. At normal pace there is zero delay; when chaining searches quickly or after a page error, short automatic pauses protect your session."]
              ]
            : [
                ["Qué significan 1N y 2N", "1N = búsqueda de 1 noche. 2N = búsqueda en bloques de 2 noches (por ejemplo vie–dom). Normalmente las 2 noches cuestan igual o menos por noche que 1 noche, nunca más."],
                ["Tarjeta compacta Navegación y Bloques (2 filas)", "La fila 1 reúne ◀ (−1N), calendario interactivo, ▶ (+1N) y conmutador 1N/2N; la fila 2 agrupa ◀/▶ de bloques y los 4 chips Dom/Lun → Vie/Sáb."],
                ["Aviso de Booking.com o VPN lento", "Si una pestaña tarda más de 22 s en responder, la barra de progreso avisa con calma de que sigue esperando a Booking o a tu VPN sin cortar ninguna pestaña."],
                ["Barra de progreso continua al cargar", "Mantiene la animación de progreso fluida sin detenerse hasta que terminan de despertar o actualizarse todas las pestañas (respeta movimiento reducido)."],
                ["Calendario mensual interactivo (Sol/Luna/Eclipse 24h)", "Pulsa un día y usa ⚡ 1N / ⚡ 2N, doble clic para 1N, o 2 días consecutivos para 2N. Iconos discretos marcan fechas escaneadas en las últimas 24 h por zona: Sol (1N), Luna (2N) o Eclipse (1N+2N)."],
                ["Banner festivo, aviso e insignia dorada", "Detecta automáticamente el país de búsqueda para marcar festivos globales y nacionales. En días feriados muestra una barra superior (sin tapar tarjetas, con resumen propio vs. competencia), aviso directo en pantalla, insignia dorada y cursor festivo."],
                ["Ventana preventiva 2N → 1N (3,5 s)", "Si navegas en modo 2 noches y pulsas por error un atajo de 1 noche, espera 3,5 s antes de cargar ninguna pestaña (pasar el cursor pausa el contador; Esc cancela o pulsa «Avanzar en 2N»)."],
                ["Freno adaptativo anti-bloqueo", "Booking.com puede bloquear la navegación con un CAPTCHA o sistema de seguridad si lanzas búsquedas demasiado rápido. A ritmo normal no añade espera; si encadenas saltos seguidos o aparece un error, retrasa ligeramente las búsquedas para proteger tu sesión."]
              ]
        )
      ]
    },
    {
      id: "sec-group-health",
      title: L("Keep groups tidy (Equalize, Unify, Sort, Complete, Adjust, Merge & Sleep mode)", "Mantener el grupo ordenado (Igualar, Unificar, Ordenar, Completar, Ajustar, Fusionar y Modo descanso)"),
      lead: L("If you manually change filters, dates, or the search location on a tab, PriceRadar Pro detects it and suggests 1-click fixes so everything keeps working smoothly.", "Si al buscar de forma manual cambias los filtros, las fechas o la zona en una pestaña, el plugin detecta el cambio y te sugiere cómo corregirlo en 1 clic para que todo siga funcionando de forma fluida."),
      synonyms: L("equalize unify sort complete ladder adjust merge close keep duplicates wake refresh always allow sleep zzz 30s laptop pomodoro", "igualar unificar ordenar completar escalera ajustar fusionar conservar cerrar duplicados despertar refrescar permitir siempre dormir modo descanso zzz 30s laptop pomodoro"),
      build: () => [
        buildTable(
          [L("Control / Alert", "Control / Alerta"), L("When it appears & what it does", "Cuándo aparece y qué hace")],
          isEn
            ? [
                ["Equalize", "Appears when tabs inside a group drifted onto different dates. Synchronizes out-of-sync tabs to the main date."],
                ["Unify", "Appears when tabs point to a different city or area. Moves them back to the main destination while keeping dates and guest counts."],
                ["Sort (Max → 2p)", "Reorders your group tabs cleanly from highest guest capacity down to 2 adults so Excel columns always line up."],
                ["Complete (Guest-count order)", "If you close a tab by mistake, PriceRadar Pro spots it and offers to open the missing ones automatically—for example, if your property sleeps up to 9 guests and only the 9-guest tab is open, it suggests opening 8p through 2p (kept paused to avoid excessive RAM usage, or woken one by one)."],
                ["Adjust (Excess Pax & Duplicates)", "Appears if open tabs exceed your configured Pax max (close excess tabs) or when duplicate occupancy tabs exist (close duplicates or convert them with «🛠️ Adjust» into missing steps)."],
                ["Alert Deck pagination (1/2 ▸)", "When multiple group health alerts appear simultaneously, click 1/2 ▸ on the banner to cycle cleanly through each prioritized fix."],
                ["Merge / Keep / Close duplicates", "Detects duplicated Firefox Tab Groups with the same zone name: Merge combines unique tabs into the largest group, Close removes copies, or Keep dismisses the alert."],
                ["Wake & Refresh", "Wake loads paused tabs 2 at a time (saving memory until needed); Refresh reloads open tabs progressively to fetch fresh Booking.com prices without changing dates."],
                ["«Always allow» permission", "One-time host permission banner for www.booking.com so overlays and background rate reading work automatically."],
                ["Sleep Mode (Zzz), wake-up animation & 30 s mini-games", "Clicking ⏻ cleans Booking.com completely (0 CPU) and switches the badge to Zzz. Turning it back on plays a ~2.5 s animation opening Booking.com on the laptop (click the scene to skip). In Sleep Mode, clicking the laptop launches a 30 s mini-game («Jump the Calendar» or «Tidy the Desk» with full keyboard Arrow/Space/1–4 support, «🔇/🔊» audio toggle, «🔀» switch, max 3 rounds every 30 min)."]
              ]
            : [
                ["Igualar", "Aparece si alguna pestaña del grupo quedó en una fecha distinta. Sincroniza las pestañas desfasadas con la fecha principal."],
                ["Unificar", "Aparece si alguna pestaña busca en otra ciudad o zona. La devuelve al destino principal manteniendo sus fechas y huéspedes."],
                ["Ordenar (Max → 2p)", "Reordena las pestañas del grupo de mayor a menor ocupación para que las columnas copiadas a Excel coincidan siempre."],
                ["Completar (Capacidades faltantes)", "Si cierras una pestaña por error, el plugin lo detecta y abre las faltantes automáticamente: por ejemplo, si el alojamiento admite 9 personas y solo tienes abierta la pestaña de 9, te sugerirá abrir las restantes (8p a 2p), ahorrándote tiempo y dejándolas en pausa para evitar un consumo excesivo de RAM."],
                ["Ajustar (Pax excedente y duplicadas)", "Aparece si hay pestañas por encima de tu Pax máximo (cierra sobrantes) o si hay ocupaciones repetidas (ciérralas o conviértelas con «🛠️ Ajustar» en capacidades faltantes)."],
                ["Paginación de alertas (1/2 ▸)", "Cuando coinciden varios avisos de salud del grupo, pulsa 1/2 ▸ en el banner para recorrer cada reparación priorizada."],
                ["Fusionar / Conservar / Cerrar duplicados", "Detecta grupos duplicados con el mismo nombre en Firefox: Fusionar reúne las pestañas únicas en el grupo mayor, Cerrar dup. elimina copias y Conservar descarta el aviso."],
                ["Despertar y Refrescar", "Despertar carga las pestañas en pausa de 2 en 2 (evitando un consumo excesivo de memoria antes de usarlas); Refrescar recarga las pestañas activas progresivamente para obtener precios recientes sin cambiar la fecha."],
                ["Permiso «Permitir siempre»", "Autorización única sobre www.booking.com para que el resaltado y la lectura de tarifas funcionen automáticamente."],
                ["Modo descanso (Zzz), animación y minijuegos 30 s", "Al pulsar ⏻, Booking.com queda limpio (0 CPU) y el icono muestra Zzz. Al encenderlo verás ~2,5 s abriendo Booking.com en la laptop (clic en la escena para continuar antes). En descanso, pulsar la laptop abre un minijuego de 30 s («Salta el Calendario» u «Ordena el Escritorio», jugables también con teclado Flechas/Espacio/1–4, botón «🔇/🔊» de audio y «🔀» para cambiar, máx. 3 rondas cada 30 min)."]
              ]
        )
      ]
    },
    {
      id: "sec-copy-prices",
      title: L("Copy suggested rates to Excel / Calc (Day 1 / Day 2 & 👁️ View)", "Copiar precios sugeridos a Excel / Calc (Día 1 / Día 2 y 👁️ Ver)"),
      lead: L("Inspect the exact column with 👁️ View and paste straight into your spreadsheet.", "Revisa la columna exacta con 👁️ Ver y pégala directamente en tu hoja de cálculo."),
      synonyms: L("copy excel calc green black keep update lower price floor rate selector day 1 day 2 preview", "copiar excel calc verde negro mantener actualizar bajar precio tarifa minima selector dia 1 dia 2 vista previa"),
      build: () => [
        el("div", { className: "excel-demo", "aria-label": L("Spreadsheet paste example with text status labels", "Ejemplo de pegado en hoja de cálculo con etiquetas de texto") }, [
          el("span", { className: "ex-hdr" }, "Pax"),
          el("span", { className: "ex-hdr" }, L("Rate", "Tarifa")),
          el("span", { className: "ex-hdr" }, L("Status", "Estado")),
          el("span", null, "6p"),
          el("span", { className: "ex-black" }, "129"),
          el("span", { className: "ex-black" }, L("Update", "Actualizar")),
          el("span", null, "5p"),
          el("span", { className: "ex-green" }, "119"),
          el("span", { className: "ex-green" }, L("Keep", "Mantener")),
          el("span", null, "4p"),
          el("span", { className: "ex-black" }, "109"),
          el("span", { className: "ex-black" }, L("Update", "Actualizar"))
        ]),
        buildFlow1N2NDiagram(lang),
        buildTable(
          [L("Feature", "Función"), L("How it works", "Cómo funciona")],
          isEn
            ? [
                ["Copy (1N) · Day 1 / Day 2 (2N)", "In 1-night searches, copies the single column. In 2-night stays, shows separate Day 1 and Day 2 buttons (with tooltip noting whether both nights have identical or different rates)."],
                ["👁️ View (Column Preview & Competitor Inspector)", "Opens a compact table inside Control showing Pax, rate and text status (Keep / Update) before you paste. Click any row to expand the Competitor Inspector, see the exact reasoning tags, top competitors used, and exclude outliers in 1 click."],
                ["Black «Update» vs Bold Green «Keep»", "Regular black marks a rate to change; bold green means every visible own listing at that occupancy already matches the suggested price."],
                ["Global copy (Alt+Shift+C), 1-click badge & Auto-copy", "Copy rates without opening Popup (Night 1 → 2 s → Night 2 for 90 s in 2N), or click the suggested-price badge directly on any Booking.com card to copy that single rate. Turn on «Auto: ON» to auto-copy after every date shift, or press Alt+Shift+N to replay the last on-screen notice."],
                ["Cached Copy (without waking tabs) & Ignored Pax", "Paused tabs with fresh data for the active date, currency and zone rule are copied directly without waking them. Ignored Pax (or 🎯 Only Xp) are omitted cleanly from both updates and the copied column."],
                ["Decimal separator & 3-state 1N Cap (OFF / Smart / Strict)", "Choose Auto (ES comma / EN dot), comma or dot when copying rates. In 2N stays, toggle 1N Cap (Off / Smart / Strict) inside 👁️ View with night-level rebalancing, 🔒 #2/#3 Rank Guard badges and cross-date anomaly alerts."],
                ["Property selector & partial-gap smoothing notice", "Property selector is hidden when rules match cleanly. If a competitor charges the exact same price across a partial-competitor gap, a pill on the card ribbon and 👁️ View warns you that safety smoothing prevented an excessive drop."]
              ]
            : [
                ["Copiar (1N) · Día 1 / Día 2 (2N)", "En 1 noche copia una columna directa. En 2 noches muestra botones independientes Día 1 y Día 2 (con tooltip indicando si ambas noches tienen precios iguales o distintos)."],
                ["👁️ Ver (Vista previa e Inspector de competidores)", "Despliega una mini-tabla dentro de Control con Pax, tarifa y estado en texto (Mantener / Actualizar) antes de pegar. Pulsa cualquier fila para abrir el Inspector de competidores, ver por qué se sugiere ese precio y excluir competidores en 1 clic."],
                ["Negro «Actualizar» vs Verde negrita «Mantener»", "Negro normal indica tarifa nueva a aplicar; verde negrita confirma que todos tus alojamientos visibles en esa ocupación ya tienen ese precio exacto."],
                ["Atajo Alt+Shift+C, clic en precio, Auto-copiar y Alt+Shift+N", "Copia precios sin abrir el Popup (Noche 1 → 2 s → Noche 2 durante 90 s en 2N), o haz clic directo en el precio sugerido sobre cualquier tarjeta en Booking.com. Activa «⚡ Auto: ON» para auto-copiar tras cada salto y usa Alt+Shift+N para repetir el último aviso."],
                ["Copiado desde pestañas en pausa e Ignorar Pax", "Las pestañas en pausa con datos vigentes para la misma fecha, divisa y regla se copian al instante sin despertarlas. Las capacidades en Ignorar Pax (o 🎯 Solo Xp) se omiten tanto al navegar como en la columna copiada."],
                ["Separador decimal y Tope 1N en 3 estados (OFF / Inteligente / Estricto)", "Elige Auto (coma ES / punto EN), coma o punto al copiar tarifas. En estancias 2N alterna Tope 1N (Apagado / Inteligente / Estricto) desde 👁️ Ver con reequilibrio por noche, insignias 🔒 #2/#3 y detección de anomalías."],
                ["Selector de alojamiento y aviso por hueco parcial", "El selector se oculta cuando todos comparten reglas. Si un competidor repite tarifa exacta tras un hueco parcial sin competencia, verás un aviso en su cinta y en 👁️ Ver confirmando el ajuste de seguridad."]
              ]
        )
      ]
    },
    {
      id: "sec-own-props",
      title: L("Mark your properties, brand patterns & Booking.com indicators", "Marcar propios, patrones de marca e indicadores en Booking.com"),
      lead: L("Spot your ranking, nearby listings, Sold Out / Minimum Stay alerts and global keywords on Booking.com.", "Identifica tu posición, zonas cercanas, alertas de agotado / estancia mínima y palabras clave en Booking.com."),
      synonyms: L("mark own tagging brand patterns nearby outside zone sold out minlos keywords clean mode", "marcar propio patrones marca zonas cercanas fuera zona sold out minlos palabras clave modo limpio"),
      build: () => [
        el("div", { className: "mock-card" }, [
          el("div", { className: "mock-ribbon" }, [
            el("span", null, [el("span", { className: "mock-pill own" }, L("Own #1", "Propio #1")), " ", el("span", { className: "mock-pill min" }, `${L("Min", "Mín")}: ${formatMoneyAmount(60, cachedGuideCurrency)}`)]),
            el("span", { className: "mock-pill sug" }, `+${formatMoneyAmount(9, cachedGuideCurrency)} → ${formatMoneyAmount(109, cachedGuideCurrency)}`),
            el("span", { className: "mock-pill min" }, `vs #2: ${formatMoneyAmount(110, cachedGuideCurrency)}`)
          ]),
          el("div", { style: "display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;" }, [
            el("div", null, [
              el("strong", { style: "color: var(--blue-accent); display: block;", textContent: L("SolMar Suites Beachfront", "SolMar Suites Primera Línea") }),
              el("span", { style: "font-size: 0.75rem; color: var(--text-muted);", textContent: L("North Coast · 1 night, 4 adults", "Costa Norte · 1 noche, 4 adultos") })
            ]),
            el("strong", { style: "font-size: 1.063rem;", textContent: formatMoneyAmount(100, cachedGuideCurrency) })
          ])
        ]),
        buildBookingCardAnatomyDiagram(lang),
        el("p", { style: "font-size: 0.813rem; margin: 8px 0;" }, [
          L("Quick glossary links: ", "Accesos rápidos al glosario: "),
          makeGlossBtn("Pax", "pax"), ", ",
          makeGlossBtn(L("Floor rate (Min)", "Tarifa suelo (Mín.)"), "suelo"), ", ",
          makeGlossBtn(L("REF. PRICE", "REF. PRECIO"), "ref"), L(" and ", " y "),
          makeGlossBtn(L("Min. stay (2N)", "Estancia mín. (2N)"), "minlos"), "."
        ]),
        buildTable(
          [L("Feature", "Función"), L("What it does", "Qué hace")],
          isEn
            ? [
                ["Mark my listings", "Toggle it on in Control, click your listings directly on Booking.com to add/remove them, then click «Finish» on the floating button."],
                ["Brand Patterns & Proactive Alerts", "Save your company prefixes in Own. Unregistered listings matching them show a «Possible own» banner and trigger proactive on-page/desktop alerts with 1-click Add or Dismiss."],
                ["Nearby / Outside zone listings", "Own properties shown below Booking.com's «outside searched area» divider are tagged with a quick zone picker so you can assign them to their true zone."],
                ["Own-listing availability & 🔎 Listing check", "Checks whether your own listings show up across your open tabs (Available, Minimum stay, Unavailable, or hidden by filters). Click «🔎 Listing» to confirm directly on Booking.com and get instant confirmation («Unavailable» / «Available» / min. stay) on the page, in the 🔔 bell, and in the Popup."],
                ["1-click card jumps & Currency Mismatch Pause", "Click «vs #X ↗» to scroll straight to the benchmark card, «⭐ Go to own» to cycle own properties, or «🎯 View ref.» on the top banner. If Booking.com's currency differs from your configured base currency (115+ supported), floor math and suggestions pause automatically for safety."],
                ["Global Keywords, Visual Picker (🎯) & Clean Mode", "Highlight words or multi-node controls like «Sort by: Price (lowest first)» across Booking.com, or toggle «🎯 Pick on Booking» to capture phrases directly by hovering/clicking or selecting text. Unchecking «Highlight own» enables Clean Mode while keeping Copy active."]
              ]
            : [
                ["Marcar propios", "Actívalo en Control, pulsa tus tarjetas directamente en Booking.com para añadir o quitar propios y pulsa «Finalizar» en el botón flotante."],
                ["Patrones de Marca y Aviso Proactivo", "Guarda el nombre de tu marca en Propios. Los anuncios coincidentes aún no registrados muestran «Posible propio» y lanzan un aviso proactivo con añadir o descartar en 1 clic."],
                ["Zonas cercanas / Fuera de zona", "Los alojamientos propios bajo el separador «fuera de la zona buscada» muestran un selector rápido para asignarlos a su zona real."],
                ["Disponibilidad de propios y botón 🔎 Ficha", "Revisa si tus alojamientos aparecen en tus pestañas abiertas (Disponible, Estancia mínima, Sin disponibilidad o filtrados). Pulsa «🔎 Ficha» para confirmarlo en su página de Booking.com y recibir confirmación inmediata («No disponible», «Disponible» o estancia mínima) en la ficha, la campana 🔔 y el Popup."],
                ["Saltos rápidos y pausa por divisa distinta", "Pulsa «vs #X ↗» para ir al competidor de referencia, «⭐ Ir a propio» para alternar entre propios o «🎯 Ver ref.» en la cinta superior. Si la divisa de Booking difiere de tu divisa base configurada (+115 disponibles), las sugerencias se pausan automáticamente por seguridad."],
                ["Palabras clave, Selector visual (🎯) y Modo limpio", "Resalta términos o controles multinodo como «Ordenar por: Precio (más bajo primero)», o activa «🎯 Elegir en Booking» para capturar texto haciendo clic o subrayándolo. Al desmarcar «Resaltar propios» se activa Modo limpio manteniendo Copiar activo."]
              ]
        )
      ]
    },
    {
      id: "sec-pricing-rules",
      title: L("Pricing rules & competitive analysis options", "Reglas de precio y opciones de análisis competitivo"),
      lead: L("Fine-tune target rank, margins, floor rates, Pax limits and the 15 competitive analysis switches + nearby radius.", "Ajusta competidor de referencia, descuentos, tarifas mínimas, capacidad máxima y los 15 interruptores de análisis."),
      synonyms: L("pricing rules competitive analysis 15 options target rank margin 2n per pax range min pax 2 pax 3 max pax ignore new fewer than 10 reviews reference color currency simulator what-if flat competitor partial gap smoothing strikethrough original undiscounted nearby radius cascade lock extrapolated est", "reglas precio analisis competitivo 15 opciones competidor referencia descuento margen 2n por pax rango min pax 2 pax 3 pax maximo ignorar nuevos menos de 10 comentarios color referencia divisa simulador what-if tarifa plana huecos parciales tachado sin descuento radio cercano bloqueo cascada extrapolado est"),
      build: () => [
        buildInteractiveRuleSimulator(lang),
        buildTable(
          [L("Setting (Popup Own / Manager Catalog)", "Ajuste (Popup Propios / Gestor Catálogo)"), L("How it shapes suggested prices", "Cómo afecta al cálculo de precios")],
          isEn
            ? [
                ["Competitive Analysis (15 switches + radius)", "Toggle individually: nearby/outside-zone own properties, floor rate alert (Pax 2+), ranking & price suggestions ribbon, ignore new / < 10 reviews, availability & min-stay alerts, paste unchanged prices in green, smooth flat multi-Pax competitor rates (-1), strikethrough undiscounted price, global keywords highlight, Auto-Copy when ready, ready/copied alerts, soft sound, filter parity prompt, possible-own brand alerts, plus Nearby fallback radius (5–20 km)."],
                ["2-level Zone Rule Editor & Cascade Lock", "Pick 1-click strategy presets (Standard, Tiered, Conservative) or click any Pax chip to adjust quickly; open «⚙️ Advanced options» for syntax, 2N mode, original-price & nearby radius overrides. Rule editing locks automatically while a cascade is loading to protect cache accuracy."],
                ["Undiscounted original price (🏷️)", "When a competitor shows a crossed-out original price, click «🏷️ Use w/o disc.» on the 🎯 REF. PRICE ribbon (or toggle in Options) to benchmark against the original rate across that zone."],
                ["Nearby-radius fallback (📍 REF. CERCANA)", "When your zone has 0 valid competitors, scans outside-zone cards within your configured radius (default 10 km), sorts by price and picks a robust low median (never hostels/ignored items)."],
                ["Affected-tab signals (A / B / C)", "(A) Firefox tabs show 🛡️ (flat-rate cap) or 🚩 (anomaly) prefixes in the tab title (auto-cleared on next search), (B) the on-screen notice includes 1-click «↗️ View Xp tab» buttons, and (C) clicking any Pax row in «👁️ View» jumps straight to that tab."],
                ["Rank Guard (#2 / #3 never undercuts #1)", "If you target #2 with a wide margin (e.g. #1 = 95, #2 = 97, margin −5), Rank Guard clamps the suggestion to #1 + 1 (= 96, or per-night floor in 2N) so you hold 2nd place instead of jumping to #1 (marked 🔒 #2)."],
                ["Ignore Pax & 1-click «🎯 Only Xp»", "Click any Pax chip inside the Popup or Manager rule bar to exclude specific guest counts (🚫) or isolate a single capacity («🎯 Only 3p») so cascades, waking and Copy focus strictly on what you need."],
                ["Configurable Cascade Step (-1 / -2 / -5)", "When competing on higher occupancies (e.g. 5–8p), lower steps derive automatically (4p = 5p − step, 3p = 4p − step, 2p = 3p − step). Adjust the step per zone via quick popover chips (↓-1 / ↓-2 / ↓-5) or Advanced options."],
                ["Benchmark competitor (#1 / #2 / #3)", "Chooses which valid competitor position you benchmark against (e.g. #1 beats the cheapest valid competitor; #2 matches just under the second)."],
                ["Default margin & 2N subtraction mode", `Sets how much to undercut per night (e.g. −${formatMoneyAmount(1, cachedGuideCurrency)}) and whether 2-night stays subtract the margin per night or once from the 2-night total.`],
                ["Custom margins & target rank by Pax or range", "Override the base margin and/or target position (#1, #2 or #3) for specific guest counts or ranges (e.g. 8p: -5 #1, 6-7p: -5 #2, or 8p: #1)."],
                ["Floor rates (Min Pax 2 & Pax 3+ ladder)", "Base nightly floor for Pax 2, auto-incrementing +1/adult up to Pax 6 and flat for Pax 7+ by default—or customized with syntax like «3p: 52, 6p: 60» (monotonically non-decreasing). Suggestions never go below your floor."],
                ["Pax max", "Highest occupancy supported by each property; skips irrelevant tabs and prompts a 1-click upgrade if Booking.com shows the listing for more guests."],
                ["Reference competitor color & 1-click #1/#2/#3", "Customizes 🎯 REF. PRICE color and subtly tags alternative profitable competitors (🥇 #1, 🥈 #2, 🥉 #3) with «Use #1/#2/#3» buttons so you can switch or restore #1 in 1 click."],
                ["Ignored competitors per zone (🚫)", "Exclude non-comparable listings (e.g. tents, hostels) from price calculation in 1 click via 🚫 on #1/#2/#3 ribbons or Mark my listings; restore anytime with «↩️ Unignore» or from Own / Catalog."],
                ["Toggle chips & Ctrl+Z in rules", "Click active blue Pax chips to remove them (switching to cascade) or inactive chips to add them; press Ctrl+Z inside rule fields or globally after saving to undo."],
                ["Automatic cascade derivation (🔎 5p→2p) & 📈 Est.", `If upper occupancies lack local competitors (e.g. 8p has 0 local results), the engine extrapolates safely from your lower local Pax slope (+25% cap, tagged 📈 Est. in 👁️ View) without crushing lower tiers; steps strictly below minCompPax (5p→2p) derive automatically (−1 / −2 / −5) or load on demand via 🔎 5p→2p.`],
                ["Quick numerical example", `Competitor #1 = ${formatMoneyAmount(110, cachedGuideCurrency)} · Margin = −${formatMoneyAmount(1, cachedGuideCurrency)} · Floor = ${formatMoneyAmount(60, cachedGuideCurrency)} → Suggested rate = ${formatMoneyAmount(109, cachedGuideCurrency)} (if competitor drops to ${formatMoneyAmount(58, cachedGuideCurrency)}, the floor protects you at ${formatMoneyAmount(60, cachedGuideCurrency)}).`]
              ]
            : [
                ["Opciones de análisis competitivo (15 interruptores + radio)", "Activa por separado: propios fuera de zona, alerta tarifa suelo (Pax 2+), ranking y sugerencias, ignorar nuevos / < 10 comentarios, alertas de agotado y estancia mínima, pegar en verde, suavizar tarifa plana (-1), precio original tachado sin dto., resaltar palabras clave, Auto-copiar al estar listos (omite el aviso «Precios listos»), avisos listo/copiado, sonido suave, paridad/propagación de filtros, avisos de posibles propios y Radio cercano sin competencia local (5–20 km)."],
                ["Extrapolación superior (📈 Est.) y cálculo automático", "Si una capacidad alta (ej. 8p) no tiene competencia local, se estima de forma segura usando la diferencia de las capacidades locales menores (tope +25 %, marcado «📈 Est.» en 👁️ Ver) sin bajar de más las tarifas menores."],
                ["Editor de reglas en 2 niveles y bloqueo seguro", "Elige una estrategia rápida (Estándar, Escalonada, Conservadora) o pulsa cualquier chip Pax para ajustarlo; abre «⚙️ Opciones avanzadas» para sintaxis, modo 2N y ajustes por zona. Al cargar pestañas o en cascada se bloquea temporalmente la edición de reglas."],
                ["Precio original tachado sin descuento (🏷️)", "Si el competidor muestra oferta con precio tachado, pulsa «🏷️ Usar sin dto.» en 🎯 REF. PRECIO (o en Opciones) para calcular sobre su tarifa original en toda esa zona."],
                ["Respaldo cercano por radio (📍 REF. CERCANA)", "Si no hay competencia dentro de tu zona, analiza alojamientos cercanos dentro del radio configurado (10 km por defecto), los ordena por precio y toma una referencia robusta sin contar ignorados ni suelos <10 res."],
                ["Señalización de pestañas (A / B / C)", "(A) Las pestañas afectadas añaden 🛡️ o 🚩 en su título (se limpia al cambiar de fecha), (B) el aviso en pantalla incluye botones «↗️ Ver pestaña Xp» y (C) pulsar una fila Pax en «👁️ Ver» te lleva directo a esa pestaña."],
                ["Guardia de posición (#2 / #3 sin adelantar al #1)", "Si apuntas al #2 con margen amplio (ej. #1 = 95, #2 = 97, margen −5), la Guardia acota el precio a #1 + 1 (= 96, o mínimo por noche en 2N) para mantener el 2.º puesto sin saltar al #1 (insignia 🔒 #2)."],
                ["Ignorar Pax y «🎯 Solo Xp» en 1 clic", "Pulsa cualquier chip Pax en el Popup o en la regla de zona del Gestor para excluir ocupaciones concretas (🚫) o aislar un único Pax («🎯 Solo 3p») al cambiar fechas, despertar y copiar."],
                ["Paso de cascada configurable (-1 / -2 / -5)", "Al competir en ocupaciones altas (ej. 5–8p), las capacidades inferiores se calculan automáticamente (4p = 5p − paso, 3p = 4p − paso, 2p = 3p − paso). Ajusta el paso por zona en el menú rápido (↓-1 / ↓-2 / ↓-5) o en Opciones avanzadas."],
                ["Competidor de referencia (#1 / #2 / #3)", "Define contra qué competidor válido se compara tu tarifa (ej. #1 mejora al primero válido; #2 se sitúa justo bajo el segundo)."],
                ["Margen por noche y resta en 2N", `Configura cuánto bajar por noche (ej. −${formatMoneyAmount(1, cachedGuideCurrency)}) y si en estancias de 2 noches la resta se aplica por noche o una vez sobre el total 2N.`],
                ["Márgenes y posición por Pax o rango", "Personaliza márgenes y/o posición objetivo (#1, #2 o #3) por ocupación o rango (ej. 8p: -5 #1, 6-7p: -5 #2, o solo 8p: #1)."],
                ["Mínimos Pax 2 y escala Pax 3+", `Precio mínimo base para 2 personas con subida automática de +${formatMoneyAmount(1, cachedGuideCurrency)}/adulto hasta 6 personas y plano en 7+ por defecto, o personalizable con «3p: 52, 6p: 60» (siempre igual o mayor al anterior). Las sugerencias nunca bajan de ese mínimo.`],
                ["Pax máximo", "Capacidad máxima de cada alojamiento; evita sugerir en pestañas superiores y avisa en 1 clic si aparece visible en un Pax mayor."],
                ["Color de referencia y botones Usar #1 / #2 / #3", "Personaliza el color de 🎯 REF. PRECIO y destaca sutilmente a los competidores alternativos (🥇 #1, 🥈 #2, 🥉 #3) con botón 1-clic «Usar #1/#2/#3» para cambiar o recuperar #1 sin perder referencias."],
                ["Competidores ignorados por zona (🚫)", "Excluye alojamientos no comparables (p. ej. tiendas de campaña o campings) del cálculo de precios en 1 clic pulsando 🚫 en #1/#2/#3 o en Marcar propios; restáuralos cuando quieras con «↩️ Dejar de ignorar» o desde Propios / Catálogo."],
                ["Chips Toggle y Ctrl+Z en reglas", "Toca un chip azul activo para quitarlo de las restricciones o uno inactivo para añadirlo; usa Ctrl+Z dentro del campo o en el Popup tras guardar para deshacer."],
                ["Derivación automática en cascada (🔎 5p→2p)", `Si defines margen a partir de ocupaciones altas (ej. 6–10p: −${formatMoneyAmount(10, cachedGuideCurrency)}), las capacidades inferiores (5p→2p) se calculan automáticamente (restando −1 / −2 / −5 en cada una) sin abrir sus pestañas, o puedes cargarlas manualmente con el botón 🔎 5p→2p.`],
                ["Ejemplo numérico rápido", `Competidor #1 = ${formatMoneyAmount(110, cachedGuideCurrency)} · Margen = −${formatMoneyAmount(1, cachedGuideCurrency)} · Tarifa suelo = ${formatMoneyAmount(60, cachedGuideCurrency)} → Precio sugerido = ${formatMoneyAmount(109, cachedGuideCurrency)} (si el competidor baja a ${formatMoneyAmount(58, cachedGuideCurrency)}, la tarifa suelo te protege en ${formatMoneyAmount(60, cachedGuideCurrency)}).`]
              ]
        )
      ]
    },
    {
      id: "sec-manager-map",
      title: L("Manager in 4 tabs (Vault, Catalog, Audit & Stats)", "Gestor en 4 pestañas (Bóveda, Catálogo, Auditoría y Estadísticas)"),
      lead: L("Full-page workspace for bulk vault operations, property rules, diagnostics and local work stats.", "Espacio de pantalla completa para bóveda, reglas del catálogo, bitácora y estadísticas locales."),
      synonyms: L("manager vault smart diff recovery jsonlz4 windows macos linux pending selected save vault only filters gaps destination search quota edit group danger zone catalog apply zone rule audit logs autotest stats hours csv", "gestor boveda smart diff comparar cambios recovery jsonlz4 windows macos linux pendientes seleccionados solo boveda filtros huecos destino buscar cuota editar grupo zona peligro catalogo aplicar regla zona auditoria logs autotest estadisticas horas csv"),
      build: () => [
        el("div", { className: "mgr-map-grid" }, mgrTabCards.map(([title, desc]) =>
          el("div", { className: "popup-map-tab" }, [el("h3", null, title), el("p", null, desc)])
        )),
        buildTable(
          [L("Manager tool", "Herramienta del Gestor"), L("What it does", "Para qué sirve")],
          isEn
            ? [
                ["Restore from Backup (Compare Changes) & Drag & Drop", "Loads or drops any .JSON backup (plain or encrypted), compares against open Firefox groups, lets you check/uncheck items and either Restore paused (to avoid excessive RAM usage) or Save to Local Vault only (0 open tabs)."],
                ["Recover closed groups (recovery.jsonlz4)", "Decompresses Firefox's session backup locally (drag & drop supported) with step-by-step path copy tabs for Windows, macOS and Linux."],
                ["Vault filters with live counters & search", "Press '/' to focus search, filter by All / Pending / Restored / Gaps / Destination with live counters, check storage quota, select visible groups and restore/export/delete in bulk."],
                ["Above-the-fold Catalog («➕ New property» & KPIs)", "Keeps your property cards visible at the top behind clickable KPI chips and a collapsible «➕ New property» form + collapsible currency/decimal/reference color bar; also includes 1-click «Apply rule to zone»."],
                ["Edit group & Danger Zone", "Edit a group's name, color or search destination via the ⋯ menu (migrates zone rules & ignored competitors automatically). «Delete All» is isolated inside the folded Danger Zone at the bottom and always saves an Undo snapshot first."],
                ["Audit: Filters, ×N grouping & .LOG export", "Filters events (All, Warnings/Errors, Cascade, UI, Vault), collapses repeated consecutive entries with ×N badges and exports full or anonymized logs."],
                ["Stats: 3 Categories, Date Range, Booking Speed & Explained Report", "100% local daily tracker split across Searches, Configuration, and Rest/Mini-games (5-min inactivity cutoff) with Today / 7d / 30d / Month / All, validated From–To date range (e.g. 17/12/2026 to 24/12/2026), Activity Calendar showing only active days, zone filter, per-tab Booking.com / network speed indicator, cols/h pace, plain-language summary report (copyable), clickable rows, formula-safe CSV export, and a cheerful once-per-month welcome greeting tailored to your recent pace (96 local messages)."]
              ]
            : [
                ["Restaurar respaldo (Comparar cambios) y Drag & Drop", "Carga o arrastra archivos .JSON (normales o cifrados), compara con tus grupos abiertos y permite Restaurar en pausa (para evitar un consumo excesivo de RAM) o Guardar solo en bóveda (0 pestañas abiertas)."],
                ["Recuperar cerrados (recovery.jsonlz4)", "Descomprime localmente la sesión de Firefox (admite arrastrar el archivo) con pestañas de ruta y copiado directo para Windows, macOS y Linux."],
                ["Filtros con contador, búsqueda y cuota", "Pulsa '/' para buscar por nombre, filtra por Todos / Pendientes / Restaurados / Huecos / Destino con contadores en vivo, vigila la cuota, selecciona visibles y opera en bloque."],
                ["Catálogo visible arriba («➕ Nuevo alojamiento» y KPIs)", "Prioriza tus tarjetas arriba con chips KPI clicables, formulario colapsable «➕ Nuevo alojamiento» y barra plegable de divisa/decimal/color; además aplica regla a toda la zona en 1 clic."],
                ["Editar grupo y Zona de peligro", "Cambia nombre, destino o color desde el menú ⋯ (migra automáticamente reglas de zona e ignorados). «Eliminar Todo» está aislado en la Zona de peligro plegada y siempre crea antes una copia en Deshacer."],
                ["Auditoría: Filtros, ×N y descarga .LOG", "Filtra eventos (Todos, Avisos/Errores, Cascada, UI, Bóveda), agrupa repeticiones seguidas con ×N y descarga bitácora completa o anonimizada."],
                ["Estadísticas: 3 Categorías, Rango, Velocidad Booking e Informe", "Registro 100 % local separado en Búsquedas, Configuración y Descanso/Juegos (inactividad tras 5 min) con filtros Hoy / 7d / 30d / Mes / Todo, rango Desde–Hasta validado (ej. 17/12/2026 al 24/12/2026), Calendario de actividad (solo permite elegir días con actividad), filtro por zona, semáforo de velocidad por pestaña de Booking.com/red, ritmo (cols/h), resumen explicado en lenguaje natural (copiable), filas clicables, exportación CSV protegida y un saludo mensual único adaptado a tu ritmo reciente (96 mensajes locales)."]
              ]
        )
      ]
    },
    {
      id: "sec-vault-backups",
      title: L("Encrypted .JSON backups, templates without rates & Undo (5 actions · 24h)", "Respaldos cifrados (.JSON), plantillas sin tarifas y Deshacer (5 acciones · 24h)"),
      lead: L("Protect backups with a password, share rate-free templates and revert mistakes in 1 click.", "Protege tus zonas con contraseña, comparte plantillas seguras y revierte errores en 1 clic."),
      synonyms: L("vault backup json encrypt password strength undo redo 24h 5 actions restore selective template anonymized", "boveda respaldo json cifrar contraseña deshacer rehacer 24h 5 acciones restaurar selectivo plantilla log anonimizado"),
      build: () => [
        buildTable(
          [L("Tool", "Herramienta"), L("How it helps", "Para qué sirve")],
          isEn
            ? [
                ["Encrypted .JSON Backup", "Protect your export with a password (8–64 chars, letters/symbols required; live hybrid strength meter blocks common passwords, numeric-only keys, keyboard walks and simple sequences)."],
                ["Template Without Rates", `Share zones and property names with default ${formatMoneyAmount(50, cachedGuideCurrency)} placeholders. Importing a template never overwrites your local floor rates.`],
                ["Selective Export", "Check specific groups in the Manager vault to export only those zones."],
                ["Undo (5 actions · 24h) & Redo", "Automatically saves up to 5 reversible snapshots for 24 h in the Popup header dropdown (Word/Excel style) and Manager bar, plus 1-click Redo."],
                ["Anonymized Log", "Downloads the support log with zone names, property names and filenames automatically masked."]
              ]
            : [
                ["Respaldo .JSON cifrado", "Protege tu copia con contraseña (8 a 64 caracteres, no solo números; el medidor híbrido rechaza claves comunes, solo numéricas, teclado o secuencias simples)."],
                ["Plantilla sin tarifas", `Comparte grupos y nombres de propiedades con tarifas de referencia por defecto (${formatMoneyAmount(50, cachedGuideCurrency)}). Importarla nunca sobrescribe tus mínimos locales.`],
                ["Exportación selectiva", "Marca solo los grupos que quieras en la bóveda del Gestor para exportar esas zonas."],
                ["Deshacer (5 acciones · 24h) y Rehacer", "Guarda hasta 5 copias reversibles durante 24 h en el desplegable de la cabecera del Popup (estilo Word/Excel) y en el Gestor, junto con Rehacer."],
                ["Log anonimizado", "Descarga la bitácora enmascarando nombres de zonas, alojamientos y archivos para compartir con soporte."]
              ]
        ),
        el("details", { className: "tech-subdetails" }, [
          el("summary", null, L("Technical security details (optional)", "Detalles técnicos de seguridad (opcional)")),
          el("p", { style: "margin: 6px 0 0 0; color: var(--text-muted);" }, L(
            "Your backups are protected strictly on your own computer using Firefox's built-in modern encryption with strong password protection and an integrity check before asking for your password. Zero external network requests.",
            "Tus copias se protegen únicamente en tu propio equipo con el sistema moderno de cifrado integrado en Firefox, protección reforzada para la contraseña y comprobación de integridad antes de abrir el archivo. Cero conexiones externas."
          ))
        ])
      ]
    },
    {
      id: "sec-themes",
      title: L("Themes, quick profiles, custom HEX colors, Travel Mode, density & ⏻", "Temas, perfiles rápidos, colores HEX, Modo Viajero, densidad y ⏻"),
      lead: L("Personalize colors, seasons, motion, density and Sleep Mode from the Theme tab.", "Personaliza apariencia, temporadas, animaciones, densidad y Modo descanso desde Tema."),
      synonyms: L("theme dark light auto custom hex quick profiles emerald purple travel mode density compact animations seasons holidays power off sleep zzz", "tema oscuro claro auto custom hex perfiles rapidos esmeralda purpura modo viajero densidad compacto animaciones temporadas festivos apagado dormir zzz"),
      build: () => [
        buildTable(
          [L("Option", "Ajuste"), L("What it changes", "Qué cambia")],
          isEn
            ? [
                ["Dark / Light / Auto / Custom HEX", "Switch appearance or pick custom background/panel/accent HEX colors with automatic readability contrast protection."],
                ["Quick color profiles (Dark & Light bases)", "12 curated 1-click palettes (Radar, Emerald, Purple, Amber, Ruby, Cyan across Dark and Light bases) inside Custom mode."],
                ["11 Seasonal Themes (10 Seasons + Travel Mode) & Live Preview", "Adapts the toolbar icon, progress loader and Sleep Mode scene automatically by date or manually (including Travel Mode), with a live «▶ Preview» button directly inside the Theme tab."],
                ["Compact density & animations switch", "Compact tightens Popup spacing for 14-inch laptops; the animations toggle controls loaders, power-button motion and Booking.com overlays."],
                ["Global ⏻ button & Sleep Mode (Zzz)", "Turns PriceRadar Pro off cleanly (0 DOM/CPU on Booking.com, Zzz badge) and wakes the animated desk character when turned back on."]
              ]
            : [
                ["Oscuro / Claro / Auto / Custom HEX", "Cambia la apariencia o personaliza colores HEX de fondo, panel y acento con protección automática de contraste para lectura cómoda."],
                ["Perfiles rápidos (Base Oscura y Clara)", "12 paletas listas en 1 clic (Radar, Esmeralda, Púrpura, Ámbar, Rubí, Cian sobre base Oscura o Clara) dentro del modo personalizado."],
                ["11 Temas Estacionales (10 Temporadas + Modo Viajero) y Vista Previa", "Adapta automáticamente el icono, la barra de carga y la escena de descanso según la fecha o la temporada elegida (con botón «▶ Probar» directamente en la pestaña Tema)."],
                ["Densidad Compacta y animaciones", "Reduce márgenes en pantallas de 14\" y apaga/enciende todas las animaciones en Popup, Gestor y Booking.com."],
                ["Botón ⏻ y Modo descanso (Zzz)", "Apaga la extensión al instante (0 DOM/CPU en Booking.com, insignia Zzz) y despierta suavemente al personaje del escritorio al encender."]
              ]
        )
      ]
    },
    {
      id: "sec-faq",
      title: L("FAQ, privacy, technical specs & legal notice", "Preguntas frecuentes (FAQ), ficha técnica y aviso legal"),
      lead: L("Quick answers on privacy, Booking.com sessions and how the extension runs locally.", "Respuestas rápidas sobre privacidad, sesiones de Booking.com y arquitectura local."),
      synonyms: L("faq login account server privacy close firefox specs legal", "faq cuenta sesion servidor privacidad cerrar firefox ficha tecnica aviso legal"),
      build: () => [
        buildTable(
          [L("Question", "Pregunta"), L("Answer", "Respuesta")],
          isEn
            ? [
                ["Do I need a Booking.com account?", "No. PriceRadar Pro only reads the public search pages already open in your Firefox tabs."],
                ["Is any data sent to external servers?", "Never. 100% of your groups, floor rates, holidays, logs and password-protected backups stay locally inside Firefox (zero telemetry)."],
                ["What happens when I close Firefox?", "Saved groups remain in your Local Vault and can be restored paused (avoiding excessive RAM usage) in 1 click, or recovered from recovery.jsonlz4."],
                ["Technical specs & legal notice", "Built for Firefox 142+ (Manifest V3), collects zero data, GNU GPLv3 license, no external libraries, and strict local-only security. Independent tool by Atato—not affiliated with or endorsed by Booking.com."]
              ]
            : [
                ["¿Necesito cuenta de Booking.com?", "No. Precios Radar Pro solo lee las páginas públicas de búsqueda ya abiertas en tus pestañas de Firefox."],
                ["¿Se envía algún dato a un servidor?", "Nunca. El 100 % de tus grupos, precios, festivos, bitácoras y respaldos cifrados permanecen localmente en Firefox (sin telemetría)."],
                ["¿Qué pasa si cierro Firefox?", "Tus grupos siguen en la Bóveda Local para reabrirse en pausa (evitando un consumo excesivo de RAM) en 1 clic, o puedes extraerlos desde recovery.jsonlz4."],
                ["Ficha técnica y aviso legal", "Creada para Firefox 142+ (Manifest V3), no recopila datos, licencia GNU GPLv3, cero librerías externas y seguridad solo local. Herramienta independiente creada por Atato, no afiliada ni respaldada por Booking.com."]
              ]
        )
      ]
    },
    {
      id: "sec-index-az",
      title: L("A–Z Complete Feature Index (every control linked)", "Índice A–Z de todas las funciones (referencia completa)"),
      lead: L("Every Popup, Booking.com and Manager feature in one alphabetical table.", "Cada función del Popup, Booking.com y el Gestor en orden alfabético con enlace directo."),
      synonyms: L("index list all features a-z reference directory", "indice lista completa funciones a-z directorio referencia"),
      build: () => [
        buildTable(
          [L("Feature", "Función"), L("Summary", "Resumen"), L("Section", "Sección")],
          azItems.map(([name, desc, hash]) => [name, desc, makeJumpLink(L("Open →", "Ver →"), hash)])
        )
      ]
    }
  ];
}

function clearGuideHighlights(container) {
  container.querySelectorAll("mark.guide-hl").forEach(mk => {
    const parent = mk.parentNode;
    if (!parent) return;
    parent.replaceChild(document.createTextNode(mk.textContent || ""), mk);
    parent.normalize();
  });
}

function buildFoldMapNoTrim(str) {
  let folded = "";
  const map = [];
  for (let i = 0; i < str.length; i++) {
    const ch = str[i].normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    for (let j = 0; j < ch.length; j++) {
      folded += ch[j];
      map.push(i);
    }
  }
  return { folded, map };
}

function highlightTextMatchesDom(container, rawQuery) {
  if (!container) return;
  clearGuideHighlights(container);
  const rawTokens = String(rawQuery || "").trim().split(/\s+/).map(t =>
    t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  ).filter(t => t.length >= 2);
  if (rawTokens.length === 0) return;
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let cur;
  while ((cur = walker.nextNode())) {
    if (!cur.nodeValue || !cur.nodeValue.trim()) continue;
    const tag = cur.parentElement?.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "MARK" || tag === "OPTION" || tag === "SELECT" || tag === "TEXTAREA" || cur.parentElement?.closest(".rule-sim-box")) continue;
    nodes.push(cur);
  }
  nodes.forEach(textNode => {
    const raw = textNode.nodeValue;
    const { folded, map } = buildFoldMapNoTrim(raw);
    const rawHits = [];
    rawTokens.forEach((qTok) => {
      let pos = 0;
      while (pos <= folded.length - qTok.length) {
        const idx = folded.indexOf(qTok, pos);
        if (idx === -1) break;
        const startOrig = map[idx];
        const endOrig = map[idx + qTok.length - 1] + 1;
        rawHits.push([startOrig, endOrig]);
        pos = idx + qTok.length;
      }
    });
    if (rawHits.length === 0) return;
    rawHits.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const hits = [];
    for (const seg of rawHits) {
      if (hits.length === 0 || seg[0] >= hits[hits.length - 1][1]) {
        hits.push([seg[0], seg[1]]);
      } else if (seg[1] > hits[hits.length - 1][1]) {
        hits[hits.length - 1][1] = seg[1];
      }
    }
    const frag = document.createDocumentFragment();
    let cursor = 0;
    hits.forEach(([s, e]) => {
      if (s > cursor) frag.appendChild(document.createTextNode(raw.slice(cursor, s)));
      const mk = document.createElement("mark");
      mk.className = "guide-hl";
      mk.textContent = raw.slice(s, e);
      frag.appendChild(mk);
      cursor = e;
    });
    if (cursor < raw.length) frag.appendChild(document.createTextNode(raw.slice(cursor)));
    textNode.parentNode.replaceChild(frag, textNode);
  });
}

function setDetailsOpenSilently(det, isOpen) {
  if (!det || det.tagName !== "DETAILS") return;
  const targetOpen = Boolean(isOpen);
  if (det.open === targetOpen) return;
  det.dataset.silentToggle = "1";
  det.open = targetOpen;
  Promise.resolve().then(() => {
    if (det.dataset) delete det.dataset.silentToggle;
  });
}

function openSectionByHash(hashStr) {
  const cleanId = String(hashStr || "").replace(/^#/, "").trim();
  if (!cleanId) return;
  let target = document.getElementById(cleanId);
  if (!target) return;
  if (guideSearchInput && guideSearchInput.value.trim() && target.classList.contains("hidden")) {
    guideSearchInput.value = "";
    applyGuideSearchFilter();
    target = document.getElementById(cleanId);
    if (!target) return;
  }
  if (target.tagName === "DETAILS") {
    target.open = true;
  } else if (cleanId === "sec-wizard" || cleanId === "sec-trouble") {
    markGuideSectionRead(cleanId);
  }
  try {
    if (window.history && typeof window.history.replaceState === "function") {
      window.history.replaceState(null, "", `#${cleanId}`);
    }
  } catch {}
  target.scrollIntoView({ behavior: "smooth", block: "start" });
  target.classList.remove("is-jump-flash");
  void target.offsetWidth;
  target.classList.add("is-jump-flash");
  setTimeout(() => target.classList.remove("is-jump-flash"), 1400);
}

function renderQuickChips(lang) {
  if (!guideQuickChips) return;
  guideQuickChips.replaceChildren();
  guideQuickChips.appendChild(el("span", { className: "quick-chip-lbl" }, t("guideQuickChipsLabel", lang === "en" ? "Quick searches:" : "Búsquedas rápidas:")));
  const chips = lang === "en"
    ? ["holidays", "2 nights", "rules", "floors", "brand", "copy", "daily plan", "backups", "password", "undo"]
    : ["festivos", "2 noches", "reglas", "mínimos", "marcas", "copiar", "plan diario", "respaldos", "contraseña", "deshacer"];
  chips.forEach(word => {
    const b = el("button", { type: "button", className: "quick-chip-btn", textContent: word });
    b.addEventListener("click", () => {
      if (guideSearchInput) {
        guideSearchInput.value = word;
        applyGuideSearchFilter();
      }
    });
    guideQuickChips.appendChild(b);
  });
}

function renderAllGuide() {
  const lang = getResolvedUiLang();
  const prevOpenIds = new Set(
    Array.from(guideSectionsRoot.querySelectorAll("details.ref-card[open]")).map(d => d.id).filter(Boolean)
  );
  renderQuickChips(lang);
  renderTaskCards(lang);
  renderWizard(lang, false);
  renderGlossaryStrip(lang);
  renderSidebarPanels(lang);

  const refs = getReferenceSections(lang);
  guideTocList.replaceChildren();
  guideMobileTocList.replaceChildren();
  guideSectionsRoot.replaceChildren();

  const tocEntries = [
    ["sec-wizard", lang === "en" ? "3-Step Quick Start" : "Inicio rápido (3 pasos)"],
    ["sec-trouble", t("guideTroubleTitle", lang === "en" ? "If something fails" : "Si algo falla")],
    ...refs.map(r => [r.id, r.title])
  ];

  tocEntries.forEach(([id, label]) => {
    [guideTocList, guideMobileTocList].forEach(ul => {
      const a = el("a", { className: "toc-link", href: `#${id}`, textContent: label });
      a.addEventListener("click", (ev) => {
        ev.preventDefault();
        openSectionByHash(id);
        const mob = document.getElementById("mobileTocDetails");
        if (mob) mob.open = false;
      });
      ul.appendChild(el("li", null, [a]));
    });
  });

  refs.forEach(sec => {
    const wrap = el("div", { className: "ref-card-wrap" });
    const det = el("details", { className: "ref-card", id: sec.id });
    det.addEventListener("toggle", () => {
      if (det.dataset && det.dataset.silentToggle === "1") return;
      if (det.open) markGuideSectionRead(sec.id);
    });
    const copyLinkBtn = el("button", {
      type: "button",
      className: "btn-copy-sec-link",
      title: t("guideCopyLinkTitle", lang === "en" ? "Copy direct link to this section" : "Copiar enlace directo a esta sección"),
      "aria-label": t("guideCopyLinkTitle", lang === "en" ? "Copy direct link to this section" : "Copiar enlace directo a esta sección"),
      textContent: "🔗"
    });
    copyLinkBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const baseUrl = window.location.href.split("#")[0];
      copyGuideTextWithFeedback(`${baseUrl}#${sec.id}`, copyLinkBtn, "✓");
    });
    det.appendChild(el("summary", { textContent: sec.title }));
    det.appendChild(el("p", { className: "ref-lead", textContent: sec.lead }));
    sec.build().forEach(n => det.appendChild(n));
    if (sec.id === "sec-pricing-rules") {
      const snipBar = el("div", { className: "copy-snippets-bar" }, [
        el("strong", null, t("guideCopySyntaxLbl", lang === "en" ? "Quick copy syntax:" : "Copiar sintaxis rápida:"))
      ]);
      const snippets = [
        { label: "3p: 52, 6p: 60, 8p: 75", val: "3p: 52, 6p: 60, 8p: 75" },
        { label: "8p: -5 #1, 6-7p: -5 #2", val: "8p: -5 #1, 6-7p: -5 #2" },
        { label: "4-5p: -2 #1, 6p: -4 #2", val: "4-5p: -2 #1, 6p: -4 #2" }
      ];
      snippets.forEach(sn => {
        const b = el("button", { type: "button", className: "btn-copy-snippet", textContent: `📋 ${sn.label}` });
        b.addEventListener("click", () => copyGuideTextWithFeedback(sn.val, b, t("guideCopiedShort", lang === "en" ? "✓ Copied" : "✓ Copiado")));
        snipBar.appendChild(b);
      });
      det.appendChild(snipBar);
    }
    if (prevOpenIds.has(sec.id)) {
      setDetailsOpenSilently(det, true);
    }
    det.dataset.searchBlob = `${sec.title} ${sec.lead} ${sec.synonyms} ${(det.textContent || "")}`;
    wrap.append(det, copyLinkBtn);
    guideSectionsRoot.appendChild(wrap);
  });

  if (prevOpenIds.size === 0) {
    allExpandedState = false;
  }
  if (btnGuideExpandToggle) {
    btnGuideExpandToggle.textContent = allExpandedState
      ? t("guideCollapseAll", lang === "en" ? "Collapse all" : "Contraer todo")
      : t("guideExpandAll", lang === "en" ? "Expand all" : "Expandir todo");
    btnGuideExpandToggle.setAttribute("aria-expanded", String(allExpandedState));
  }
  renderDynamicGuideSubtitle();
  setupGuideScrollSpy();
  applyGuideSearchFilter();
  updateGuideReadPercentageUI();
}

function applyGuideSearchFilter() {
  const rawQ = String(guideSearchInput?.value || "").trim();
  const qFold = rawQ.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const qTokens = qFold.split(/\s+/).filter(Boolean);
  const matchesTokens = (text) => {
    if (qTokens.length === 0) return true;
    const hay = String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return qTokens.every(tok => hay.includes(tok));
  };
  const cards = Array.from(guideSectionsRoot.querySelectorAll("details.ref-card"));
  let cardMatches = 0;
  let extraMatches = 0;
  const matchedExtras = [];

  cards.forEach(card => {
    const matched = qTokens.length === 0 || matchesTokens(card.dataset.searchBlob || "");
    card.classList.toggle("hidden", !matched);
    if (matched) {
      cardMatches++;
      if (qTokens.length > 0) {
        setDetailsOpenSilently(card, true);
        highlightTextMatchesDom(card, rawQ);
      } else {
        setDetailsOpenSilently(card, allExpandedState);
        clearGuideHighlights(card);
      }
    } else {
      clearGuideHighlights(card);
    }
  });

  const glossEl = document.getElementById("guideGlossaryStrip");
  const extraTargets = [
    { el: secWizardEl, name: getResolvedUiLang() === "en" ? "Quick Start" : "Inicio rápido" },
    { el: glossEl, name: getResolvedUiLang() === "en" ? "Glossary" : "Glosario" },
    { el: secTroubleEl, name: getResolvedUiLang() === "en" ? "If something fails" : "Si algo falla" },
    { el: secShortcutsCard, name: getResolvedUiLang() === "en" ? "Keyboard Shortcuts" : "Atajos" }
  ];
  if (qTokens.length > 0) {
    extraTargets.forEach((item) => {
      if (!item.el) return;
      highlightTextMatchesDom(item.el, rawQ);
      if (matchesTokens(item.el.textContent || "")) {
        extraMatches++;
        matchedExtras.push(item.name);
      }
    });
  } else {
    extraTargets.forEach((item) => {
      if (item.el) clearGuideHighlights(item.el);
    });
  }

  const totalMatches = cardMatches + extraMatches;
  if (guideSearchStatus) {
    guideSearchStatus.textContent = qTokens.length > 0
      ? t("guideSearchCount", `${totalMatches} sección(es) encontrada(s)`, { count: totalMatches })
      : "";
  }
  const sidebarHintEl = document.getElementById("guideSidebarSearchHint");
  if (sidebarHintEl) {
    const showSidebarHint = qTokens.length > 0 && cardMatches === 0 && extraMatches > 0;
    sidebarHintEl.classList.toggle("hidden", !showSidebarHint);
    if (showSidebarHint) {
      sidebarHintEl.textContent = t(
        "guideSidebarSearchHint",
        `Sin tarjetas inferiores, pero encontrado en: ${matchedExtras.join(", ")}.`,
        { areas: matchedExtras.join(", ") }
      );
    }
  }
  if (guideEmptySearch) {
    guideEmptySearch.classList.toggle("hidden", totalMatches > 0);
    if (totalMatches === 0) {
      guideEmptySearch.textContent = t("guideSearchEmpty", `No hay secciones que coincidan con «${rawQ}».`, { query: rawQ });
    }
  }
}

function syncGuideLangButtons() {
  const pref = getUiLanguagePref();
  guideLangBtns.forEach(btn => {
    const isAct = btn.dataset.lang === pref;
    btn.classList.toggle("active", isAct);
    btn.setAttribute("aria-pressed", String(isAct));
  });
}

guideLangBtns.forEach(btn => {
  btn.addEventListener("click", async () => {
    await setUiLanguagePreference(btn.dataset.lang || "auto");
    applyI18nToDOM(document);
    syncGuideLangButtons();
    document.title = t("guidePageTitle", `Centro de Ayuda — Precios Radar Pro ${APP_DISPLAY_VERSION}`);
    renderAllGuide();
  });
});

if (guideSearchInput) guideSearchInput.addEventListener("input", applyGuideSearchFilter);
guideFontBtns.forEach(btn => {
  btn.addEventListener("click", async () => {
    const sc = btn.dataset.fscale || "md";
    applyGuideFontScale(sc);
    await safeStorageSet({ [GUIDE_FONT_SCALE_KEY]: sc });
  });
});
if (btnGuideFloatTop) {
  btnGuideFloatTop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}
window.addEventListener("scroll", updateGuideScrollMetrics, { passive: true });
window.addEventListener("resize", updateGuideScrollMetrics, { passive: true });
document.addEventListener("keydown", (ev) => {
  const tag = (ev.target && ev.target.tagName) ? ev.target.tagName.toUpperCase() : "";
  const isEditable = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(ev.target && ev.target.isContentEditable);
  if (((ev.key === "/" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !isEditable) || ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k")) && guideSearchInput) {
    ev.preventDefault();
    guideSearchInput.focus();
    guideSearchInput.select();
  } else if (ev.key === "Escape" && document.activeElement === guideSearchInput) {
    if (guideSearchInput.value) {
      guideSearchInput.value = "";
      applyGuideSearchFilter();
    } else {
      guideSearchInput.blur();
    }
  }
});
if (btnGuideClearSearch) {
  btnGuideClearSearch.addEventListener("click", () => {
    if (guideSearchInput) {
      guideSearchInput.value = "";
      guideSearchInput.focus();
    }
    applyGuideSearchFilter();
  });
}
if (btnGuideOpenManager) {
  btnGuideOpenManager.addEventListener("click", () => openOrFocusExtensionPage("manager.html"));
}
if (btnGuideExpandToggle) {
  btnGuideExpandToggle.addEventListener("click", () => {
    allExpandedState = !allExpandedState;
    guideSectionsRoot.querySelectorAll("details.ref-card").forEach(d => setDetailsOpenSilently(d, allExpandedState));
    btnGuideExpandToggle.setAttribute("aria-expanded", String(allExpandedState));
    btnGuideExpandToggle.textContent = allExpandedState
      ? t("guideCollapseAll", "Contraer todo")
      : t("guideExpandAll", "Expandir todo");
  });
}
if (btnGuidePrint) {
  btnGuidePrint.addEventListener("click", () => {
    allExpandedState = true;
    guideSectionsRoot.querySelectorAll("details.ref-card").forEach(d => setDetailsOpenSilently(d, true));
    if (btnGuideExpandToggle) {
      btnGuideExpandToggle.setAttribute("aria-expanded", "true");
      btnGuideExpandToggle.textContent = t("guideCollapseAll", "Contraer todo");
    }
    window.print();
  });
}
if (secTroubleEl) {
  secTroubleEl.addEventListener("click", () => {
    markGuideSectionRead("sec-trouble");
  });
}
if (window.matchMedia) {
  const guideLightMq = window.matchMedia("(prefers-color-scheme: light)");
  const onGuideSchemeChange = () => {
    if ((cachedGuideThemeConfig?.mode || "dark") === "auto") {
      applyGuideTheme(cachedGuideThemeConfig);
    }
  };
  if (guideLightMq.addEventListener) guideLightMq.addEventListener("change", onGuideSchemeChange);
  else if (guideLightMq.addListener) guideLightMq.addListener(onGuideSchemeChange);
}
window.addEventListener("beforeprint", () => {
  guideSectionsRoot.querySelectorAll("details.ref-card, details.tech-subdetails").forEach(d => setDetailsOpenSilently(d, true));
});

if (browser?.storage?.onChanged) {
  browser.storage.onChanged.addListener(async (changes, area) => {
    if (area !== "local") return;
    if (changes.themeConfig) applyGuideTheme(changes.themeConfig.newValue);
    if (changes.propertiesCatalog) {
      setActiveDecimalSeparator(changes.propertiesCatalog.newValue?.decimalSeparator);
      const nextCurr = normalizeCurrencyCode(changes.propertiesCatalog.newValue?.currency, DEFAULT_BASE_CURRENCY);
      cachedGuideCurrency = nextCurr;
      renderAllGuide();
    }
    if (changes[GUIDE_READ_SECTIONS_KEY]) {
      const nextRead = Array.isArray(changes[GUIDE_READ_SECTIONS_KEY].newValue)
        ? changes[GUIDE_READ_SECTIONS_KEY].newValue
        : [];
      guideReadSectionsSet = new Set(nextRead.filter(Boolean));
      updateGuideReadPercentageUI();
    }
    if (changes[GUIDE_FONT_SCALE_KEY]) {
      applyGuideFontScale(changes[GUIDE_FONT_SCALE_KEY].newValue || "md");
    }
    if (changes.uiLanguage) {
      await initI18nLanguage(changes.uiLanguage.newValue || "auto");
      applyI18nToDOM(document);
      syncGuideLangButtons();
      document.title = t("guidePageTitle", `Centro de Ayuda — Precios Radar Pro ${APP_DISPLAY_VERSION}`);
      renderAllGuide();
    }
  });
}

window.addEventListener("hashchange", () => openSectionByHash(window.location.hash));

if (browser?.runtime?.onMessage) {
  browser.runtime.onMessage.addListener((msg, sender) => {
    if (!sender || sender.id !== browser.runtime.id || !String(sender.url || "").startsWith(browser.runtime.getURL(""))) return;
    if (msg && msg.action === "focusGuideSection" && msg.hash) {
      openSectionByHash(msg.hash);
    }
  });
}

async function initGuidePage() {
  await initI18nLanguage();
  applyI18nToDOM(document);
  syncGuideLangButtons();
  document.title = t("guidePageTitle", `Centro de Ayuda — Precios Radar Pro ${APP_DISPLAY_VERSION}`);
  const st = await browser.storage.local.get(["themeConfig", "propertiesCatalog", GUIDE_PROGRESS_STORAGE_KEY, GUIDE_FONT_SCALE_KEY, GUIDE_READ_SECTIONS_KEY]);
  setActiveDecimalSeparator(st.propertiesCatalog?.decimalSeparator);
  cachedGuideCurrency = normalizeCurrencyCode(st.propertiesCatalog?.currency, DEFAULT_BASE_CURRENCY);
  applyGuideTheme(st.themeConfig || { mode: "dark", seasonMode: "auto" });
  applyGuideFontScale(st[GUIDE_FONT_SCALE_KEY] || "md");
  const savedWiz = st[GUIDE_PROGRESS_STORAGE_KEY];
  if (savedWiz && typeof savedWiz === "object") {
    if (Number.isInteger(savedWiz.step) && savedWiz.step >= 0 && savedWiz.step <= 2) wizardCurrentStep = savedWiz.step;
    if (Array.isArray(savedWiz.done) && savedWiz.done.length === 3) wizardDoneSteps = savedWiz.done.map(Boolean);
  }
  const savedRead = Array.isArray(st[GUIDE_READ_SECTIONS_KEY]) ? st[GUIDE_READ_SECTIONS_KEY] : [];
  guideReadSectionsSet = new Set(savedRead.filter(Boolean));
  renderAllGuide();
  updateGuideReadPercentageUI();
  updateGuideScrollMetrics();
  if (window.location.hash) {
    openSectionByHash(window.location.hash);
  }
}

if (btnGuideReadPct) {
  btnGuideReadPct.addEventListener("click", async () => {
    const now = Date.now();
    if (guideReadSectionsSet.size === 0) return;
    if (now > guideReadResetConfirmAt) {
      guideReadResetConfirmAt = now + 4500;
      btnGuideReadPct.textContent = t("guideReadResetConfirm", "↺ ¿Reiniciar?");
      setTimeout(() => updateGuideReadPercentageUI(), 4600);
      return;
    }
    guideReadResetConfirmAt = 0;
    guideReadSectionsSet.clear();
    try { await safeStorageSet({ [GUIDE_READ_SECTIONS_KEY]: [] }); } catch {}
    updateGuideReadPercentageUI();
  });
}

initGuidePage();
