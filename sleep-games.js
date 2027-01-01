// PriceRadar Pro / Precios Radar Pro v1.1.0-beta.2 - Seasonal Sleep Illustration & Relax Mini-Games by Atato

function getSleepThemeConfigSafe() {
  if (typeof globalThis.__brpGetPopupThemeConfig === "function") {
    return globalThis.__brpGetPopupThemeConfig() || { mode: "dark", seasonMode: "auto" };
  }
  return { mode: "dark", seasonMode: "auto" };
}

function svgEl(tag, attrs = null, text = null) {
  const ns = "http://www.w3.org/2000/svg";
  const node = document.createElementNS(ns, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = String(text);
  return node;
}

// Escena SVG Temática (11 temporadas + laptop estilo clásica mate clicable + despertar animado)
function renderSeasonalSleepIllustration(isWaking = false) {
  const stage = document.getElementById("sleepSceneStage");
  if (!stage) return;
  const themeCfg = getSleepThemeConfigSafe();
  const season = resolveActiveSeason(themeCfg);
  const spec = resolveSeasonalLoaderSpec(themeCfg);
  const pal = typeof resolveThemePalette === "function" ? resolveThemePalette(themeCfg) : null;
  const isLightTheme = pal ? (pal.scheme === "light" || (typeof isLightColor === "function" && isLightColor(pal.bgDark))) : false;
  const accent = isLightTheme ? "var(--blue-accent)" : (spec?.trailAccent || "var(--blue-accent)");
  const snowFill = isLightTheme ? "#94a3b8" : "#ffffff";
  const batFill = isLightTheme ? "#334155" : "#e6edf3";

  stage.replaceChildren();
  const svg = svgEl("svg", { viewBox: "0 0 320 118", role: "img", "aria-label": t("powerOffTitle", "Modo descanso · Zzz") });

  // 1. Ventana con paisaje según temporada
  svg.appendChild(svgEl("rect", { x: 16, y: 11, width: 78, height: 52, rx: 7, fill: "var(--bg-panel)", stroke: "var(--border-color)", "stroke-width": 1.4 }));
  svg.appendChild(svgEl("line", { x1: 55, y1: 11, x2: 55, y2: 63, stroke: "var(--border-color)", "stroke-width": 0.9, opacity: 0.45 }));
  svg.appendChild(svgEl("line", { x1: 16, y1: 37, x2: 94, y2: 37, stroke: "var(--border-color)", "stroke-width": 0.9, opacity: 0.45 }));

  const winMotif = svgEl("g", { class: "slp-season-bob" });
  if (season === "christmas") {
    winMotif.appendChild(svgEl("polygon", { points: "55,19 44,44 66,44", fill: "#3fb950", opacity: 0.92 }));
    winMotif.appendChild(svgEl("circle", { cx: 55, cy: 18, r: 2.6, fill: "#fde047" }));
    [[30,22],[76,20],[36,48],[78,46],[68,30]].forEach(([sx, sy]) => winMotif.appendChild(svgEl("circle", { cx: sx, cy: sy, r: 1.6, fill: snowFill, opacity: 0.88 })));
  } else if (season === "newyear") {
    [[34,25,"#fbbf24"],[74,23,"#38bdf8"],[55,34,"#f472b6"]].forEach(([fx, fy, fc]) => {
      winMotif.appendChild(svgEl("circle", { cx: fx, cy: fy, r: 2.3, fill: fc }));
      winMotif.appendChild(svgEl("circle", { cx: fx, cy: fy, r: 6.5, fill: "none", stroke: fc, "stroke-width": 1, "stroke-dasharray": "2 2", opacity: 0.8 }));
    });
  } else if (season === "epiphany") {
    winMotif.appendChild(svgEl("polygon", { points: "55,18 58,28 68,28 60,34 63,44 55,38 47,44 50,34 42,28 52,28", fill: "#fbbf24" }));
  } else if (season === "valentine") {
    winMotif.appendChild(svgEl("path", { d: "M55 46 C44 37 42 28 49 25 C52 24 54 26 55 28 C56 26 58 24 61 25 C68 28 66 37 55 46 Z", fill: "#f472b6" }));
  } else if (season === "carnival") {
    [[30,26,"#fbbf24"],[44,42,"#f472b6"],[62,22,"#38bdf8"],[76,38,"#3fb950"],[52,32,"#a78bfa"]].forEach(([cx, cy, c]) => winMotif.appendChild(svgEl("rect", { x: cx, y: cy, width: 4, height: 4, rx: 1, fill: c })));
  } else if (season === "spring") {
    winMotif.appendChild(svgEl("circle", { cx: 55, cy: 36, r: 4, fill: "#fde047" }));
    [[55,28],[62,34],[59,43],[51,43],[48,34]].forEach(([px, py]) => winMotif.appendChild(svgEl("circle", { cx: px, cy: py, r: 4, fill: "#f9a8d4", opacity: 0.9 })));
  } else if (season === "easter") {
    winMotif.appendChild(svgEl("ellipse", { cx: 55, cy: 37, rx: 9, ry: 12, fill: "#a78bfa", opacity: 0.9 }));
    winMotif.appendChild(svgEl("path", { d: "M47 36 Q51 32 55 36 T63 36", fill: "none", stroke: "#fde047", "stroke-width": 2 }));
  } else if (season === "summer") {
    winMotif.appendChild(svgEl("circle", { cx: 55, cy: 34, r: 10, fill: "#fbbf24" }));
    winMotif.appendChild(svgEl("path", { d: "M22 52 Q38 47 54 52 T88 52", fill: "none", stroke: "#38bdf8", "stroke-width": 2 }));
  } else if (season === "autumn") {
    winMotif.appendChild(svgEl("path", { d: "M55 21 C64 28 66 40 55 49 C44 40 46 28 55 21 Z", fill: "#f97316" }));
    winMotif.appendChild(svgEl("line", { x1: 55, y1: 24, x2: 55, y2: 52, stroke: "#fed7aa", "stroke-width": 1.2 }));
  } else if (season === "halloween") {
    winMotif.appendChild(svgEl("circle", { cx: 68, cy: 26, r: 8, fill: "#fde047", opacity: 0.85 }));
    winMotif.appendChild(svgEl("path", { d: "M34 38 Q39 32 44 38 Q49 32 54 38 Q49 35 44 40 Q39 35 34 38 Z", fill: batFill, opacity: 0.85 }));
  } else if (season === "travel") {
    winMotif.appendChild(svgEl("path", { d: "M38 40 L72 26 L64 42 L56 38 L50 45 Z", fill: "#38bdf8" }));
  } else {
    winMotif.appendChild(svgEl("path", { d: "M58 22 A11 11 0 1 0 58 45 A8.5 8.5 0 1 1 58 22 Z", fill: accent, opacity: 0.9 }));
    winMotif.appendChild(svgEl("circle", { cx: 34, cy: 26, r: 1.8, fill: accent, opacity: 0.7 }));
    winMotif.appendChild(svgEl("circle", { cx: 74, cy: 23, r: 1.4, fill: "var(--text-muted)", opacity: 0.8 }));
  }
  svg.appendChild(winMotif);

  // 2. Escritorio
  svg.appendChild(svgEl("line", { x1: 20, y1: 98, x2: 300, y2: 98, stroke: "var(--border-color)", "stroke-width": 2.6, "stroke-linecap": "round" }));

  // 3. Silla y personaje mejorado (dormido vs despertando a trabajar)
  svg.appendChild(svgEl("path", { d: "M104 97 L110 56 Q112 48 120 48 L124 48", fill: "none", stroke: "var(--border-color)", "stroke-width": 5, "stroke-linecap": "round" }));

  const charG = svgEl("g", { class: isWaking ? "slp-wake-char" : "slp-breathe" });
  const headX = isWaking ? 148 : 138;
  const headY = isWaking ? 39 : 44;

  // Torso / sudadera estilizada
  charG.appendChild(svgEl("path", {
    d: isWaking
      ? "M122 96 C124 64 134 55 150 56 C160 57 166 68 178 82 L194 86"
      : "M120 96 C121 68 129 59 142 61 C152 62 158 75 166 86 L180 88",
    fill: "none", stroke: accent, "stroke-width": 11, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.88
  }));
  // Cabeza
  charG.appendChild(svgEl("circle", { cx: headX, cy: headY, r: 11.5, fill: "var(--bg-panel)", stroke: accent, "stroke-width": 2 }));

  // Ojos y expresión (dormido vs despierto)
  if (isWaking) {
    charG.appendChild(svgEl("circle", { cx: headX + 2, cy: headY - 1, r: 1.5, fill: "var(--text-main)" }));
    charG.appendChild(svgEl("circle", { cx: headX + 7, cy: headY - 1, r: 1.5, fill: "var(--text-main)" }));
    charG.appendChild(svgEl("path", { d: `M${headX + 2} ${headY + 4} Q${headX + 5} ${headY + 6.5} ${headX + 8} ${headY + 4}`, fill: "none", stroke: "var(--text-main)", "stroke-width": 1.3, "stroke-linecap": "round" }));
  } else {
    charG.appendChild(svgEl("path", { d: `M${headX - 3} ${headY} Q${headX - 0.5} ${headY + 2.3} ${headX + 2} ${headY} M${headX + 4} ${headY} Q${headX + 6.5} ${headY + 2.3} ${headX + 9} ${headY}`, fill: "none", stroke: "var(--text-main)", "stroke-width": 1.4, "stroke-linecap": "round" }));
  }

  // Accesorios en el personaje según la temporada
  if (season === "christmas") {
    charG.appendChild(svgEl("path", { d: `M${headX - 11} ${headY - 6} Q${headX - 2} ${headY - 22} ${headX + 13} ${headY - 10} Z`, fill: "#e11d48" }));
    charG.appendChild(svgEl("rect", { x: headX - 12, y: headY - 9, width: 22, height: 4, rx: 2, fill: "#f8fafc" }));
    charG.appendChild(svgEl("circle", { cx: headX + 14, cy: headY - 10, r: 3, fill: "#ffffff" }));
  } else if (season === "newyear") {
    charG.appendChild(svgEl("polygon", { points: `${headX - 8},${headY - 9} ${headX + 1},${headY - 24} ${headX + 9},${headY - 9}`, fill: "#fbbf24" }));
    charG.appendChild(svgEl("circle", { cx: headX + 1, cy: headY - 25, r: 2.3, fill: "#38bdf8" }));
  } else if (season === "epiphany") {
    charG.appendChild(svgEl("polygon", { points: `${headX - 9},${headY - 9} ${headX - 7},${headY - 18} ${headX - 1},${headY - 13} ${headX + 5},${headY - 18} ${headX + 8},${headY - 9}`, fill: "#fbbf24" }));
  } else if (season === "summer") {
    charG.appendChild(svgEl("rect", { x: headX - 4, y: headY - 3, width: 6, height: 4, rx: 1.5, fill: "#0f172a", stroke: "#fbbf24", "stroke-width": 1 }));
    charG.appendChild(svgEl("rect", { x: headX + 4, y: headY - 3, width: 6, height: 4, rx: 1.5, fill: "#0f172a", stroke: "#fbbf24", "stroke-width": 1 }));
  } else if (season === "halloween") {
    charG.appendChild(svgEl("path", { d: `M${headX - 13} ${headY - 8} L${headX + 13} ${headY - 8} L${headX + 1} ${headY - 24} Z`, fill: "#4c1d95", stroke: "#fb923c", "stroke-width": 1 }));
  } else if (season === "autumn") {
    charG.appendChild(svgEl("rect", { x: headX - 9, y: headY + 9, width: 19, height: 5, rx: 2.5, fill: "#f97316" }));
  } else if (season === "carnival") {
    charG.appendChild(svgEl("rect", { x: headX - 5, y: headY - 3.5, width: 15, height: 4.5, rx: 2, fill: "#ec4899" }));
  } else if (season === "travel") {
    charG.appendChild(svgEl("path", { d: `M${headX - 11} ${headY} A11 11 0 0 1 ${headX + 11} ${headY}`, fill: "none", stroke: "#38bdf8", "stroke-width": 2.4 }));
    charG.appendChild(svgEl("rect", { x: headX - 13, y: headY - 2, width: 4, height: 7, rx: 2, fill: "#38bdf8" }));
  }
  svg.appendChild(charG);

  // 4. Laptop estilo clásica mate clicable para iniciar minijuego de 30s
  const lapG = svgEl("g", {
    id: "sleepLaptopTrigger",
    class: "slp-laptop-trigger",
    role: "button",
    tabindex: "0",
    "aria-label": t("sleepLaptopTitle", "Clic en la laptop para un minijuego de descanso (30s)")
  });
  lapG.appendChild(svgEl("title", null, t("sleepLaptopTitle", "Clic en la laptop para un minijuego de descanso (30s)")));
  lapG.appendChild(svgEl("polygon", { points: "176,96 238,96 242,91 180,91", fill: "#14181e", stroke: "#3b434d", "stroke-width": 1.2 }));
  lapG.appendChild(svgEl("circle", { cx: 207, cy: 93.5, r: 1.9, fill: "#e11d48" }));
  lapG.appendChild(svgEl("polygon", { points: "194,91 238,91 248,57 204,57", fill: "#161a20", stroke: "#3b434d", "stroke-width": 1.5 }));
  lapG.appendChild(svgEl("polygon", {
    points: "206,60 244,60 236,87 198,87",
    fill: isWaking ? "#0b2447" : accent,
    opacity: isWaking ? 0.96 : 0.22,
    class: isWaking ? "slp-lap-boot" : "slp-screen-glow"
  }));
  lapG.appendChild(svgEl("circle", { cx: 243, cy: 61, r: 1.3, fill: isWaking ? "#3fb950" : "#ef4444" }));
  if (isWaking) {
    // Pantalla de la laptop encendiendo Booking.com (barra azul marino + carga + tarjetas)
    const defs = svgEl("defs");
    const clip = svgEl("clipPath", { id: "brpLapScreenClip" });
    clip.appendChild(svgEl("polygon", { points: "206,60 244,60 236,87 198,87" }));
    defs.appendChild(clip);
    svg.appendChild(defs);

    const scrG = svgEl("g", { "clip-path": "url(#brpLapScreenClip)" });
    scrG.appendChild(svgEl("rect", { x: 196, y: 59, width: 50, height: 29, fill: "#f1f5f9", class: "slp-lap-boot" }));
    scrG.appendChild(svgEl("rect", { x: 196, y: 59, width: 50, height: 8, fill: "#003580", class: "slp-bk-header" }));
    scrG.appendChild(svgEl("rect", { x: 205, y: 67.5, width: 34, height: 2, rx: 1, fill: "#0071c2", class: "slp-bk-progress" }));
    scrG.appendChild(svgEl("rect", { x: 204, y: 71, width: 32, height: 4, rx: 1, fill: "#cbd5e1", class: "slp-bk-card-1" }));
    scrG.appendChild(svgEl("rect", { x: 202, y: 76.5, width: 33, height: 4.5, rx: 1, fill: "#e0f2fe", stroke: "#00d4ff", "stroke-width": 0.9, class: "slp-bk-card-2" }));
    scrG.appendChild(svgEl("rect", { x: 200, y: 82.5, width: 31, height: 3.8, rx: 1, fill: "#cbd5e1", class: "slp-bk-card-3" }));
    lapG.appendChild(scrG);

    // Proyección nítida sobre la laptop mostrando la apertura de Booking.com y el radar activo
    const popG = svgEl("g", { class: "slp-lap-boot" });
    popG.appendChild(svgEl("line", { x1: 224, y1: 57, x2: 236, y2: 47, stroke: accent, "stroke-width": 1.1, "stroke-dasharray": "2 2", opacity: 0.75 }));
    popG.appendChild(svgEl("rect", { x: 198, y: 8, width: 102, height: 40, rx: 6, fill: "#f8fafc", stroke: "#003580", "stroke-width": 1.4 }));
    const hdrG = svgEl("g", { class: "slp-bk-header" });
    hdrG.appendChild(svgEl("path", { d: "M198 14 Q198 8 204 8 H294 Q300 8 300 14 V19 H198 Z", fill: "#003580" }));
    hdrG.appendChild(svgEl("text", { x: 204, y: 15.8, fill: "#ffffff", "font-size": "6.6", "font-weight": "800", "font-family": "system-ui, sans-serif" }, "Booking.com"));
    hdrG.appendChild(svgEl("circle", { cx: 292, cy: 13.5, r: 2.1, fill: "#febb02" }));
    popG.appendChild(hdrG);

    popG.appendChild(svgEl("rect", { x: 202, y: 20.5, width: 94, height: 2, rx: 1, fill: "#0071c2", class: "slp-bk-progress" }));

    const c1 = svgEl("g", { class: "slp-bk-card-1" });
    c1.appendChild(svgEl("rect", { x: 203, y: 24.5, width: 92, height: 6.2, rx: 2, fill: "#e2e8f0" }));
    c1.appendChild(svgEl("rect", { x: 206, y: 26.6, width: 38, height: 2.2, rx: 1, fill: "#64748b" }));
    c1.appendChild(svgEl("rect", { x: 277, y: 26, width: 14, height: 3.2, rx: 1, fill: "#94a3b8" }));
    popG.appendChild(c1);

    const c2 = svgEl("g", { class: "slp-bk-card-2" });
    c2.appendChild(svgEl("rect", { x: 203, y: 32, width: 92, height: 7.4, rx: 2, fill: "#e0f2fe", stroke: "#00d4ff", "stroke-width": 1.1 }));
    c2.appendChild(svgEl("rect", { x: 206, y: 34.5, width: 44, height: 2.4, rx: 1, fill: "#0369a1" }));
    c2.appendChild(svgEl("rect", { x: 272, y: 33.7, width: 19, height: 4, rx: 1.5, fill: "#16a34a" }));
    popG.appendChild(c2);

    const c3 = svgEl("g", { class: "slp-bk-card-3" });
    c3.appendChild(svgEl("rect", { x: 203, y: 40.8, width: 92, height: 5.2, rx: 2, fill: "#e2e8f0" }));
    c3.appendChild(svgEl("rect", { x: 206, y: 42.5, width: 32, height: 2, rx: 1, fill: "#64748b" }));
    popG.appendChild(c3);

    const okBadge = svgEl("g", { class: "slp-bk-radar-ok" });
    okBadge.appendChild(svgEl("circle", { cx: 298, cy: 46, r: 5.5, fill: "#16a34a", stroke: "#ffffff", "stroke-width": 1.2 }));
    okBadge.appendChild(svgEl("path", { d: "M295.6 46 L297.3 47.7 L300.6 44.3", fill: "none", stroke: "#ffffff", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    popG.appendChild(okBadge);

    svg.appendChild(popG);
  } else {
    lapG.appendChild(svgEl("rect", { x: 214, y: 70, width: 13, height: 8, rx: 3, fill: "none", stroke: accent, "stroke-width": 1.4 }));
    lapG.appendChild(svgEl("circle", { cx: 218, cy: 74, r: 1.1, fill: accent }));
    lapG.appendChild(svgEl("circle", { cx: 223.5, cy: 74, r: 1.1, fill: "#e11d48" }));
  }
  if (!isWaking) {
    lapG.addEventListener("click", () => handleLaptopRelaxClick());
    lapG.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.code === "Space") {
        ev.preventDefault();
        handleLaptopRelaxClick();
      }
    });
  }
  svg.appendChild(lapG);

  // 5. Objetos de escritorio por temporada
  if (season === "summer") {
    svg.appendChild(svgEl("rect", { x: 256, y: 76, width: 14, height: 20, rx: 3, fill: "rgba(56,189,248,0.28)", stroke: "#38bdf8", "stroke-width": 1.5 }));
    svg.appendChild(svgEl("line", { x1: 263, y1: 76, x2: 269, y2: 65, stroke: "#f472b6", "stroke-width": 1.6, "stroke-linecap": "round" }));
  } else {
    svg.appendChild(svgEl("rect", { x: 254, y: 80, width: 15, height: 16, rx: 3, fill: "var(--bg-panel)", stroke: "var(--text-muted)", "stroke-width": 1.5 }));
    svg.appendChild(svgEl("path", { d: "M269 83 C274 83 274 92 269 92", fill: "none", stroke: "var(--text-muted)", "stroke-width": 1.5 }));
    if (season === "valentine") {
      svg.appendChild(svgEl("circle", { cx: 261.5, cy: 88, r: 2.3, fill: "#f472b6" }));
    }
    svg.appendChild(svgEl("path", { d: "M259 75 Q257 70 260 66 M264 75 Q262 70 265 66", fill: "none", stroke: accent, "stroke-width": 1.3, "stroke-linecap": "round", class: "slp-steam" }));
  }

  if (season === "christmas") {
    svg.appendChild(svgEl("ellipse", { cx: 286, cy: 95.5, rx: 10, ry: 2.2, fill: "var(--border-color)" }));
    svg.appendChild(svgEl("circle", { cx: 286, cy: 91, r: 5.5, fill: "#d97706", stroke: "#92400e", "stroke-width": 1 }));
    [[284,89.5],[288.2,90.3],[285.8,93],[287.5,92.8]].forEach(([cx, cy]) => svg.appendChild(svgEl("circle", { cx, cy, r: 0.9, fill: "#451a03" })));
  } else if (season === "halloween") {
    svg.appendChild(svgEl("ellipse", { cx: 285, cy: 91, rx: 7, ry: 5.5, fill: "#fb923c" }));
    svg.appendChild(svgEl("rect", { x: 284, y: 83.5, width: 2.2, height: 3, rx: 0.8, fill: "#3fb950" }));
  } else if (season === "easter") {
    svg.appendChild(svgEl("ellipse", { cx: 285, cy: 90.5, rx: 4.5, ry: 6, fill: "#a78bfa", stroke: "#fde047", "stroke-width": 1 }));
  } else if (season === "spring") {
    svg.appendChild(svgEl("rect", { x: 280, y: 89, width: 10, height: 7, rx: 1.5, fill: "#b45309" }));
    svg.appendChild(svgEl("circle", { cx: 285, cy: 86, r: 4, fill: "#3fb950" }));
  } else if (season === "travel") {
    svg.appendChild(svgEl("rect", { x: 279, y: 83, width: 12, height: 13, rx: 2, fill: "#0284c7", stroke: "#38bdf8", "stroke-width": 1 }));
    svg.appendChild(svgEl("rect", { x: 282.5, y: 80, width: 5, height: 3, fill: "none", stroke: "#38bdf8", "stroke-width": 1 }));
  }

  // 6. Letras Zzz flotantes (solo cuando está dormido)
  if (!isWaking) {
    svg.appendChild(svgEl("text", { x: 158, y: 37, fill: accent, "font-size": "12", "font-weight": "800", class: "slp-zzz-1" }, "z"));
    svg.appendChild(svgEl("text", { x: 170, y: 26, fill: accent, "font-size": "15", "font-weight": "800", class: "slp-zzz-2" }, "Z"));
    svg.appendChild(svgEl("text", { x: 184, y: 17, fill: accent, "font-size": "18", "font-weight": "800", class: "slp-zzz-3" }, "Z"));
  }

  stage.appendChild(svg);
}

// ============================================================================
// 2 Minijuegos de 30s al Azar + Fuegos Artificiales + 35 Mensajes + Pomodoro (3/30 min)
// ============================================================================
const MOTIVATIONAL_MSGS = {
  es: [
    "¡Respiro recargado! Ahora toca conquistar esos precios.",
    "30 segundos bien invertidos: mente despejada y foco al 100 %.",
    "Pequeña pausa, gran impulso. ¡A por la siguiente zona!",
    "Tu mejor tarifa empieza con una mente tranquila.",
    "Excelente reflejo: la paciencia también gana reservas.",
    "¡Buen descanso! Regresa con energía renovada.",
    "Un minuto de calma ahorra diez minutos de estrés.",
    "¡Gran ronda! Listo para detectar la mejor oportunidad.",
    "Respirar un segundo mejora cada decisión del día.",
    "¡Imparable! Hasta el radar aplaude tu pausa.",
    "Descansar a tiempo es parte del trabajo inteligente.",
    "¡Bien jugado! Tu enfoque acaba de subir de nivel.",
    "Cada pausa corta te mantiene fresco toda la jornada.",
    "¡Genial! Ahora esas pestañas volarán.",
    "La constancia tranquila siempre supera a la prisa.",
    "¡Pausa completada! Tu criterio está más afilado que nunca.",
    "Un pequeño respiro hace que el día rinda el doble.",
    "¡Bravo! Equilibrio perfecto entre trabajo y descanso.",
    "Mente serena, precios certeros.",
    "¡Buen ritmo! Sigue cuidando tu energía así.",
    "Lo hiciste estupendo: vuelve cuando quieras a tu tablero.",
    "¡Recarga lista! Ninguna competencia se te escapa hoy.",
    "Desconectar 30 segundos reinicia tu creatividad.",
    "¡Estupendo! El descanso corto es el secreto de los pros.",
    "Paso a paso, reserva a reserva: vas por gran camino.",
    "¡Aplausos! Ya tienes batería nueva para la jornada.",
    "Tu tranquilidad se nota en cada buen ajuste de tarifa.",
    "¡Pausa de diez! Vuelve con calma y precisión.",
    "Un cerebro descansado ve oportunidades donde otros ven prisa.",
    "¡Súper! Ese descanso te sienta de maravilla.",
    "Pausa corta, claridad total. ¡Tú puedes con todo hoy!",
    "¡Excelente! Mantén ese ritmo sano todo el día.",
    "Respiro cumplido: ahora a brillar en la siguiente zona.",
    "¡Bien hecho! Cuidarte también es productividad.",
    "¡Energía al máximo! Tu próxima gran jornada te espera."
  ],
  en: [
    "Break recharged! Time to nail those rates.",
    "30 seconds well spent: clear head, sharp focus.",
    "Short pause, big boost. Ready for the next zone!",
    "Great pricing starts with a calm mind.",
    "Nice reflexes—patience wins bookings too.",
    "Great breather! Back to work with fresh energy.",
    "A calm moment saves ten stressful minutes.",
    "Awesome round! Ready to spot the best opportunity.",
    "Pausing briefly sharpens every decision today.",
    "Unstoppable! Even the radar applauds your break.",
    "Resting on time is part of working smart.",
    "Well played! Your focus just leveled up.",
    "Short breaks keep you sharp all day long.",
    "Nice! Those tabs will fly by now.",
    "Calm consistency always beats rushing.",
    "Break complete! Your judgment is razor sharp.",
    "A quick breather makes the whole day go smoother.",
    "Bravo! Perfect balance of focus and rest.",
    "Clear mind, confident prices.",
    "Great rhythm—keep protecting your energy!",
    "Nicely done: return to your dashboard whenever ready.",
    "Recharged! No competitor slips past you today.",
    "30 seconds offline resets your creativity.",
    "Awesome! Micro-breaks are the pro secret.",
    "Step by step, booking by booking—you've got this.",
    "Cheers! Fresh battery ready for the session.",
    "Calm focus shows in every smart rate tweak.",
    "10/10 break! Jump back in with precision.",
    "A rested mind spots opportunities others miss.",
    "Super! That mini-break suited you well.",
    "Short pause, full clarity. You've got today covered!",
    "Excellent! Keep that healthy pace going.",
    "Breather done—time to shine on the next zone.",
    "Well done! Taking care of yourself is productivity too.",
    "Full energy! Your next great session awaits."
  ]
};
const LIMIT_REST_MSGS = {
  es: [
    "¡Eh, ya te has relajado bastante! Nuestro amigo de la laptop también necesita cerrar los ojos un rato.",
    "3 de 3 partidas completadas: el personaje se ha echado una cabezadita. Déjalo descansar un Pomodoro.",
    "¡Suficiente recreo por ahora! La laptop está calentita y el personaje pide una tregua de 30 minutos.",
    "Tu compañero del escritorio dice: «¡Buenísima racha, pero ahora me toca dormir a mí!».",
    "Ya van 3 descansos seguidos. El personaje apagó la pantalla y se tapó hasta las orejas.",
    "¡Pausa de las pausas! El personaje se fue a rellenar su taza de café y vuelve en un Pomodoro.",
    "Has jugado un montón: hasta el pequeño punto rojo del teclado necesita un respiro.",
    "El personaje bosteza y te hace un guiño: «Nos vemos en 30 minutos para otra ronda».",
    "¡Récord de relax alcanzado! Dejemos que el personaje descanse la vista un rato.",
    "Tu amigo en la silla se ha quedado frito sobre el teclado. Volverá con energía tras un Pomodoro.",
    "¡Trío de partidas completo! Es hora de dejar descansar al personaje y volver al radar.",
    "El personaje puso el cartel de «No molestar»: dice que ya te relajaste de sobra por ahora.",
    "¡Alto ahí, campeón del descanso! El personaje necesita 30 minutos de siesta antes de otro reto.",
    "La laptop entró en suspensión: nuestro compañero dice que toca trabajar un Pomodoro primero.",
    "¡Ya jugaste 3 veces! El personaje apagó las luces del escritorio y se fue a soñar con reservas."
  ],
  en: [
    "Whoa, you've relaxed plenty! Our laptop buddy needs to rest their eyes for a bit too.",
    "3 out of 3 breaks done—the character just nodded off. Give them one Pomodoro to nap.",
    "Enough playtime for now! The laptop is warm and our desk buddy asked for a 30-minute breather.",
    "Your desk companion says: «Awesome streak, now it's my turn to sleep!»",
    "That's 3 breaks in a row. The character closed the lid and curled up for a nap.",
    "A break from breaks! The character went to refill their mug and will be back in one Pomodoro.",
    "You've played plenty—even that tiny red keyboard dot needs a breather.",
    "The character yawns and winks: «See you in 30 minutes for another round!»",
    "Peak relaxation reached! Let's give our laptop friend a little screen break too.",
    "Your chair buddy fell fast asleep. They'll wake up fresh after one Pomodoro.",
    "All 3 rounds complete! Time to let the character rest and head back to the radar.",
    "The character hung a «Do Not Disturb» sign—says you've chilled enough for now.",
    "Easy there, break champion! Our character needs a 30-minute power nap before round four.",
    "The laptop went to sleep: our buddy says it's time for one Pomodoro of focus first.",
    "3 games played! The character dimmed the desk lamp and drifted off to dream of bookings."
  ]
};

const MINI_GAME_DURATION_MS = 30 * 1000;
const MINI_GAME_MAX_PLAYS = 3;
const MINI_GAME_POMODORO_MS = 30 * 60 * 1000;
const MINI_GAME_QUOTA_KEY = "brpMiniGameQuota";
const MINI_GAME_SOUND_KEY = "brpMiniGameSound";

const sleepSceneWrap = document.getElementById("sleepSceneWrap");
const sleepGameWrap = document.getElementById("sleepGameWrap");
const sleepQuotaBubble = document.getElementById("sleepQuotaBubble");
const sleepQuotaText = document.getElementById("sleepQuotaText");
const sleepQuotaWait = document.getElementById("sleepQuotaWait");
const btnSleepGameSound = document.getElementById("btnSleepGameSound");
const btnSleepGameSwitch = document.getElementById("btnSleepGameSwitch");
const btnSleepGameExit = document.getElementById("btnSleepGameExit");
const btnSleepGameReplay = document.getElementById("btnSleepGameReplay");
const sleepGameTitleBadge = document.getElementById("sleepGameTitleBadge");
const sleepGameTimerEl = document.getElementById("sleepGameTimer");
const sleepGameScoreEl = document.getElementById("sleepGameScore");
const sleepGameBestEl = document.getElementById("sleepGameBest");
const sleepGameHintEl = document.getElementById("sleepGameHint");
const sleepGameCanvas = document.getElementById("sleepGameCanvas");

let relaxGameRaf = null;
let relaxGameActive = false;
let relaxFinaleActive = false;
let relaxFinaleEndAt = 0;
let relaxFinaleSparks = [];
let relaxGameKind = "dino"; // "dino" | "desk"
let relaxGameEndAt = 0;
let relaxGameScore = 0;
let relaxGameBest = { dino: 0, desk: 0 };
let relaxBeatRecordThisRound = false;
let relaxSoundEnabled = false;
let relaxAudioCtx = null;
let relaxFloatingTexts = [];
let dinoState = null;
let deskState = null;

function syncRelaxSoundBtnUI() {
  if (!btnSleepGameSound) return;
  btnSleepGameSound.textContent = relaxSoundEnabled ? "🔊" : "🔇";
  btnSleepGameSound.setAttribute("aria-pressed", relaxSoundEnabled ? "true" : "false");
}

async function loadRelaxSoundPref() {
  try {
    const st = await browser.storage.local.get(MINI_GAME_SOUND_KEY);
    relaxSoundEnabled = Boolean(st[MINI_GAME_SOUND_KEY]);
  } catch {
    relaxSoundEnabled = false;
  }
  syncRelaxSoundBtnUI();
}

function playRelaxSfx(type) {
  if (!relaxSoundEnabled) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!relaxAudioCtx) relaxAudioCtx = new AC();
    if (relaxAudioCtx.state === "suspended") relaxAudioCtx.resume().catch(() => {});
    const now = relaxAudioCtx.currentTime;
    const playTone = (freq, dur, delay = 0, vol = 0.055, wave = "triangle") => {
      const osc = relaxAudioCtx.createOscillator();
      const gain = relaxAudioCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + delay + dur);
      osc.connect(gain);
      gain.connect(relaxAudioCtx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur);
    };
    if (type === "jump") playTone(460, 0.08, 0, 0.045, "sine");
    else if (type === "point") playTone(660, 0.09, 0, 0.05, "triangle");
    else if (type === "bonus") { playTone(740, 0.08, 0, 0.055); playTone(988, 0.12, 0.06, 0.055); }
    else if (type === "hit") playTone(190, 0.14, 0, 0.06, "sawtooth");
    else if (type === "finish") { playTone(523, 0.1, 0, 0.05); playTone(659, 0.1, 0.09, 0.05); playTone(784, 0.18, 0.18, 0.06); }
  } catch {}
}

function spawnRelaxFloatingText(x, y, text, color) {
  relaxFloatingTexts.push({ x, y, text, color, alpha: 1, vy: -0.65 });
  if (relaxFloatingTexts.length > 14) relaxFloatingTexts.shift();
}

let relaxGameSessionStartMs = 0;
let relaxRoundQuotaCounted = false;
let isStartingRelaxGame = false;
let lastRelaxStartAttemptMs = 0;
let relaxLaunchedFromRestReminder = false;

function evaluateMiniGameQuotaState(rawQuota, nowMs = Date.now(), maxPlays = 3, windowMs = 30 * 60 * 1000) {
  const src = rawQuota && typeof rawQuota === "object" ? rawQuota : {};
  const q = {
    plays: Math.max(0, Math.round(Number(src.plays) || 0)),
    lockedUntilMs: Math.max(0, Number(src.lockedUntilMs) || 0),
    lastPlayAtMs: Math.max(0, Number(src.lastPlayAtMs) || 0),
    lastMotIdx: Number.isInteger(Number(src.lastMotIdx)) ? Number(src.lastMotIdx) : -1,
    lastLimitIdx: Number.isInteger(Number(src.lastLimitIdx)) ? Number(src.lastLimitIdx) : -1
  };
  let changed = false;
  if (q.lockedUntilMs > 0 && nowMs >= q.lockedUntilMs) {
    q.plays = 0;
    q.lockedUntilMs = 0;
    q.lastPlayAtMs = 0;
    changed = true;
  } else if (q.plays > 0 && q.lastPlayAtMs > 0 && (nowMs - q.lastPlayAtMs) >= windowMs) {
    q.plays = 0;
    q.lockedUntilMs = 0;
    q.lastPlayAtMs = 0;
    changed = true;
  } else if (q.plays > 0 && q.lastPlayAtMs === 0 && q.lockedUntilMs === 0) {
    // Migración segura de cuotas antiguas de v1.0.0 sin marca temporal
    q.plays = 0;
    changed = true;
  }
  const locked = q.lockedUntilMs > nowMs || q.plays >= maxPlays;
  return { quota: q, changed, locked };
}

async function getMiniGameQuotaState() {
  try {
    const st = await browser.storage.local.get(MINI_GAME_QUOTA_KEY);
    const evaluated = evaluateMiniGameQuotaState(st[MINI_GAME_QUOTA_KEY], Date.now(), MINI_GAME_MAX_PLAYS, MINI_GAME_POMODORO_MS);
    if (evaluated.changed) {
      await safeStorageSet({ [MINI_GAME_QUOTA_KEY]: evaluated.quota });
    }
    return evaluated.quota;
  } catch {
    return { plays: 0, lockedUntilMs: 0, lastPlayAtMs: 0, lastMotIdx: -1, lastLimitIdx: -1 };
  }
}

async function consumeOneMiniGamePlay() {
  if (relaxRoundQuotaCounted) return await getMiniGameQuotaState();
  relaxRoundQuotaCounted = true;
  const quota = await getMiniGameQuotaState();
  const now = Date.now();
  quota.plays = Math.min(MINI_GAME_MAX_PLAYS, (quota.plays || 0) + 1);
  quota.lastPlayAtMs = now;
  if (quota.plays >= MINI_GAME_MAX_PLAYS) {
    quota.lockedUntilMs = now + MINI_GAME_POMODORO_MS;
  }
  await safeStorageSet({ [MINI_GAME_QUOTA_KEY]: quota });
  return quota;
}

function pickNonRepeatingIdx(total, lastIdx) {
  if (total <= 1) return 0;
  let idx = Math.floor(Math.random() * total);
  if (idx === lastIdx) idx = (idx + 1) % total;
  return idx;
}

async function showPomodoroRestBubble(quota) {
  const lang = getResolvedUiLang();
  const list = LIMIT_REST_MSGS[lang] || LIMIT_REST_MSGS.es;
  const idx = pickNonRepeatingIdx(list.length, Number(quota.lastLimitIdx ?? -1));
  quota.lastLimitIdx = idx;
  await safeStorageSet({ [MINI_GAME_QUOTA_KEY]: quota });
  const minsLeft = Math.max(1, Math.ceil((quota.lockedUntilMs - Date.now()) / 60000));
  if (sleepQuotaText) sleepQuotaText.textContent = list[idx];
  if (sleepQuotaWait) {
    sleepQuotaWait.textContent = t("gameQuotaWait", `⏳ Nuevo descanso disponible en ${minsLeft} min (1 Pomodoro).`, { mins: minsLeft });
  }
  if (sleepQuotaBubble) sleepQuotaBubble.classList.remove("hidden");
}

function hideRestPhase2Box() {
  const phase2Box = document.getElementById("sleepRestPhase2Box");
  if (phase2Box) phase2Box.classList.add("hidden");
}

function showRestPhase2Recommendation() {
  const phase2Box = document.getElementById("sleepRestPhase2Box");
  const phase2Text = document.getElementById("sleepRestPhase2Text");
  const phase2Btn = document.getElementById("btnSleepStartBreak15");
  if (!phase2Box) return;
  const lang = getResolvedUiLang();
  const wellMsg = typeof pickWellnessMessage === "function"
    ? pickWellnessMessage(lang, -1, "any")
    : { text: "" };
  const baseText = t("restPhase2Desc", "Buen juego. Ahora te recomendamos un descanso real de 15 minutos lejos de la pantalla antes de retomar.");
  if (phase2Text) {
    phase2Text.textContent = wellMsg.text ? `${baseText} ${wellMsg.text}` : baseText;
  }
  if (phase2Btn) {
    phase2Btn.disabled = false;
    phase2Btn.textContent = t("btnStartBreak15", "☕ Iniciar pausa de 15 min");
    if (!phase2Btn.dataset.boundBreak15) {
      phase2Btn.dataset.boundBreak15 = "1";
      phase2Btn.addEventListener("click", async () => {
        phase2Btn.disabled = true;
        if (typeof browser !== "undefined" && browser?.runtime?.sendMessage) {
          await browser.runtime.sendMessage({ action: "handleRestReminderAction", subAction: "start_break_15" }).catch(() => {});
        }
        phase2Btn.textContent = t("msgBreak15Started", "✅ Pausa de 15 min activa");
      });
    }
  }
  phase2Box.classList.remove("hidden");
}

async function handleLaptopRelaxClick(fromRestReminder = false) {
  const nowAttempt = Date.now();
  if (isStartingRelaxGame || (nowAttempt - lastRelaxStartAttemptMs) < 600) return;
  lastRelaxStartAttemptMs = nowAttempt;
  isStartingRelaxGame = true;
  try {
    const quota = await getMiniGameQuotaState();
    const now = Date.now();
    if (quota.lockedUntilMs > now || quota.plays >= MINI_GAME_MAX_PLAYS) {
      if (!quota.lockedUntilMs) {
        quota.lockedUntilMs = now + MINI_GAME_POMODORO_MS;
        quota.lastPlayAtMs = now;
        await safeStorageSet({ [MINI_GAME_QUOTA_KEY]: quota });
      }
      await showPomodoroRestBubble(quota);
      return;
    }
    if (sleepQuotaBubble) sleepQuotaBubble.classList.add("hidden");
    hideRestPhase2Box();
    relaxLaunchedFromRestReminder = Boolean(fromRestReminder);
    await startRelaxMiniGame(null, true);
  } finally {
    isStartingRelaxGame = false;
  }
}

if (typeof globalThis !== "undefined") {
  globalThis.__brpLaunchRelaxFromRest = () => handleLaptopRelaxClick(true);
}

async function loadRelaxBestScores() {
  try {
    const st = await browser.storage.local.get(["brpMiniGameBestDino", "brpMiniGameBestDesk"]);
    relaxGameBest.dino = Number(st.brpMiniGameBestDino || 0);
    relaxGameBest.desk = Number(st.brpMiniGameBestDesk || 0);
  } catch {}
}

function saveRelaxBestScore(kind, val) {
  if (val <= (relaxGameBest[kind] || 0)) return;
  relaxGameBest[kind] = val;
  relaxBeatRecordThisRound = true;
  const key = kind === "dino" ? "brpMiniGameBestDino" : "brpMiniGameBestDesk";
  safeStorageSet({ [key]: val });
}

function flushRelaxGameRestStats(completedRound = false, countQuota = true) {
  if (!relaxGameSessionStartMs) return;
  const elapsedSec = Math.round((Date.now() - relaxGameSessionStartMs) / 1000);
  relaxGameSessionStartMs = 0;
  if (elapsedSec < 2) return;
  const cappedSec = Math.min(600, Math.max(2, elapsedSec));
  const gamesDelta = (completedRound || (countQuota && elapsedSec >= 8)) ? 1 : 0;
  if (countQuota && gamesDelta > 0 && !relaxRoundQuotaCounted) {
    consumeOneMiniGamePlay().catch(() => {});
  }
  if (typeof browser !== "undefined" && browser?.runtime?.sendMessage) {
    browser.runtime.sendMessage({
      action: "recordRestActivity",
      durationSec: cappedSec,
      gamesDelta
    }).catch(() => {});
  }
}

function stopRelaxMiniGame(returnToScene = true, countQuota = true) {
  flushRelaxGameRestStats(false, countQuota);
  relaxGameActive = false;
  relaxFinaleActive = false;
  if (relaxGameRaf) {
    cancelAnimationFrame(relaxGameRaf);
    relaxGameRaf = null;
  }
  if (returnToScene) {
    if (sleepGameWrap) sleepGameWrap.classList.add("hidden");
    if (sleepSceneWrap) sleepSceneWrap.classList.remove("hidden");
  }
}

function getGameThemeColors() {
  const cs = getComputedStyle(document.documentElement);
  const bg = cs.getPropertyValue("--bg-dark").trim() || "#0d1117";
  const isLight = typeof isLightColor === "function" ? isLightColor(bg) : false;
  const rawSeasonAccent = cs.getPropertyValue("--season-accent").trim();
  const blueAccent = cs.getPropertyValue("--blue-accent").trim() || (isLight ? "#0969da" : "#58a6ff");
  const safeAccent = isLight
    ? ((rawSeasonAccent && typeof getContrastRatioHex === "function" && /^#([0-9a-f]{6})$/i.test(rawSeasonAccent) && /^#([0-9a-f]{6})$/i.test(bg) && getContrastRatioHex(rawSeasonAccent, bg) >= 4.5)
        ? rawSeasonAccent
        : blueAccent)
    : (rawSeasonAccent || blueAccent);
  return {
    bg,
    isLight,
    panel: cs.getPropertyValue("--bg-panel").trim() || (isLight ? "#f6f8fa" : "#161b22"),
    accent: safeAccent,
    text: cs.getPropertyValue("--text-main").trim() || (isLight ? "#1f2328" : "#e6edf3"),
    muted: cs.getPropertyValue("--text-muted").trim() || (isLight ? "#57606a" : "#8b949e"),
    warn: cs.getPropertyValue("--warning-text").trim() || (isLight ? "#9a6700" : "#e3b341"),
    ok: cs.getPropertyValue("--success-text").trim() || (isLight ? "#1a7f37" : "#3fb950"),
    danger: cs.getPropertyValue("--danger-text").trim() || (isLight ? "#cf222e" : "#f85149")
  };
}

function initDinoState() {
  dinoState = { y: 0, vy: 0, obstacles: [], bonuses: [], spawnIn: 38, bonusIn: 145, speed: 3.3, hitFlash: 0, frame: 0, streak: 0 };
}

function buildDeskRound() {
  const season = resolveActiveSeason(getSleepThemeConfigSafe());
  const snackEmoji = season === "christmas" ? "🍪"
    : season === "halloween" ? "🎃"
    : season === "summer" ? "🥤"
    : season === "valentine" ? "💝"
    : season === "easter" ? "🥚"
    : "🥐";
  const isLightMode = getGameThemeColors().isLight;
  const catalog = [
    { id: "mug", icon: "☕", color: isLightMode ? "#b45309" : "#fbbf24" },
    { id: "snack", icon: snackEmoji, color: isLightMode ? "#c2410c" : "#fb923c" },
    { id: "note", icon: "📓", color: isLightMode ? "#0369a1" : "#58a6ff" },
    { id: "phone", icon: "🎧", color: isLightMode ? "#15803d" : "#3fb950" }
  ];
  const slotXs = [56, 130, 206, 280];
  const shuffledTargets = [...catalog].sort(() => Math.random() - 0.5);
  const targets = shuffledTargets.map((item, i) => ({
    id: item.id,
    icon: item.icon,
    color: item.color,
    x: slotXs[i],
    y: 88,
    filled: false
  }));
  const spawnXs = [48, 126, 210, 286].sort(() => Math.random() - 0.5);
  const items = catalog.map((item, i) => ({
    id: item.id,
    icon: item.icon,
    color: item.color,
    x: spawnXs[i] + (Math.random() * 14 - 7),
    y: 26 + (i % 2) * 18,
    r: 14,
    placed: false
  }));
  return { targets, items, dragging: null, kbdIdx: 0, kbdMode: false, ripples: [], resetDelay: 0, roundClears: 0 };
}

function getNextUnplacedDeskIdx(curIdx = -1) {
  if (!deskState || !Array.isArray(deskState.items) || deskState.items.length === 0) return -1;
  const total = deskState.items.length;
  for (let offset = 1; offset <= total; offset++) {
    const idx = (curIdx + offset + total) % total;
    if (!deskState.items[idx].placed) return idx;
  }
  return -1;
}

function initDeskState() {
  deskState = buildDeskRound();
}

function triggerDinoJump() {
  if (!relaxGameActive || relaxGameKind !== "dino" || !dinoState) return;
  if (dinoState.y <= 1) {
    dinoState.vy = 8.4;
    playRelaxSfx("jump");
  }
}

function getCanvasPoint(clientX, clientY) {
  const rect = sleepGameCanvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * sleepGameCanvas.width,
    y: ((clientY - rect.top) / rect.height) * sleepGameCanvas.height
  };
}

function tryPlaceDeskItem(item) {
  if (!deskState || !item || item.placed) return false;
  const target = deskState.targets.find(tg => tg.id === item.id && !tg.filled);
  if (!target) return false;
  if (Math.hypot(item.x - target.x, item.y - target.y) <= 24) {
    item.x = target.x;
    item.y = target.y;
    item.placed = true;
    target.filled = true;
    relaxGameScore += 1;
    saveRelaxBestScore("desk", relaxGameScore);
    playRelaxSfx("point");
    spawnRelaxFloatingText(target.x, target.y - 16, "+1", target.color);
    deskState.ripples.push({ x: target.x, y: target.y, r: 8, alpha: 0.95, color: target.color });
    if (deskState.targets.every(tg => tg.filled)) {
      deskState.roundClears = (deskState.roundClears || 0) + 1;
      const bonus = deskState.roundClears >= 2 ? 4 : 3;
      relaxGameScore += bonus;
      saveRelaxBestScore("desk", relaxGameScore);
      playRelaxSfx("bonus");
      const bonusOkColor = getGameThemeColors().ok;
      spawnRelaxFloatingText(168, 44, deskState.roundClears >= 2 ? `🔥 +${bonus} x${deskState.roundClears}` : `✨ +${bonus}`, bonusOkColor);
      deskState.resetDelay = 20;
    } else if (deskState.kbdMode) {
      const nxt = getNextUnplacedDeskIdx(deskState.items.indexOf(item));
      if (nxt >= 0) deskState.kbdIdx = nxt;
    }
    return true;
  }
  return false;
}

function spawnCanvasFireworksBurst(W, H) {
  const isLightMode = getGameThemeColors().isLight;
  const colors = isLightMode
    ? ["#15803d", "#0369a1", "#b45309", "#be185d", "#0e7490", "#6d28d9"]
    : ["#3fb950", "#58a6ff", "#fbbf24", "#f472b6", "#38bdf8", "#a78bfa"];
  relaxFinaleSparks = [];
  const centers = [
    [W * 0.25, H * 0.42],
    [W * 0.52, H * 0.32],
    [W * 0.78, H * 0.45]
  ];
  centers.forEach(([cx, cy], cIdx) => {
    for (let i = 0; i < 18; i++) {
      const a = (Math.PI * 2 * i) / 18 + Math.random() * 0.2;
      const spd = 1.1 + Math.random() * 2.2;
      relaxFinaleSparks.push({
        x: cx, y: cy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.5,
        color: colors[(i + cIdx * 2) % colors.length],
        alpha: 1,
        r: 1.8 + Math.random() * 1.4,
        delay: cIdx * 8
      });
    }
  });
}

function stepFinaleFireworksFrame() {
  if (!relaxFinaleActive || !sleepGameCanvas) return;
  const ctx = sleepGameCanvas.getContext("2d");
  if (!ctx) return;
  const W = sleepGameCanvas.width;
  const H = sleepGameCanvas.height;
  const C = getGameThemeColors();
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  let alive = 0;
  relaxFinaleSparks.forEach(sp => {
    if (sp.delay > 0) { sp.delay--; alive++; return; }
    if (sp.alpha <= 0) return;
    sp.x += sp.vx;
    sp.y += sp.vy;
    sp.vy += 0.045;
    sp.alpha -= 0.018;
    if (sp.alpha > 0) {
      alive++;
      ctx.globalAlpha = Math.max(0, sp.alpha);
      ctx.fillStyle = sp.color;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.text;
  ctx.font = "bold 13px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(
    relaxBeatRecordThisRound
      ? `🏆 ${t("gameNewRecordLbl", "Nuevo récord")}: ${relaxGameScore} ${t("gamePtsLbl", "Pts")}!`
      : `🎆 ${relaxGameScore} ${t("gamePtsLbl", "Pts")} · ${t("gameBestLbl", "Récord")}: ${relaxGameBest[relaxGameKind] || 0}`,
    W / 2,
    H / 2
  );

  if (alive > 0 && Date.now() < relaxFinaleEndAt) {
    relaxGameRaf = requestAnimationFrame(stepFinaleFireworksFrame);
  } else {
    relaxFinaleActive = false;
    relaxGameRaf = null;
  }
}

async function finishRelaxRound() {
  const quota = await consumeOneMiniGamePlay();
  flushRelaxGameRestStats(true);
  relaxGameActive = false;
  relaxGameRaf = null;
  const lang = getResolvedUiLang();
  const list = MOTIVATIONAL_MSGS[lang] || MOTIVATIONAL_MSGS.es;
  const idx = pickNonRepeatingIdx(list.length, Number(quota.lastMotIdx ?? -1));
  quota.lastMotIdx = idx;
  await safeStorageSet({ [MINI_GAME_QUOTA_KEY]: quota });

  if (sleepGameHintEl) {
    sleepGameHintEl.textContent = t("gameDoneMsg", `🎆 ${list[idx]} (${relaxGameScore} pts · Récord: ${relaxGameBest[relaxGameKind] || 0})`, {
      msg: list[idx],
      score: relaxGameScore,
      best: relaxGameBest[relaxGameKind] || 0
    });
  }
  if (sleepGameTitleBadge) {
    const gName = relaxGameKind === "dino"
      ? t("gameNameDino", "Salta el Calendario")
      : t("gameNameDesk", "Ordena el Escritorio");
    sleepGameTitleBadge.textContent = `${gName} · ${Math.min(MINI_GAME_MAX_PLAYS, quota.plays)}/${MINI_GAME_MAX_PLAYS}`;
  }
  const canPlayMore = !(quota.lockedUntilMs > Date.now() || quota.plays >= MINI_GAME_MAX_PLAYS);
  if (btnSleepGameReplay) {
    btnSleepGameReplay.classList.toggle("hidden", !canPlayMore);
  }
  if (relaxLaunchedFromRestReminder || !canPlayMore) {
    relaxLaunchedFromRestReminder = false;
    showRestPhase2Recommendation();
  }
  if (sleepGameCanvas) {
    playRelaxSfx("finish");
    const reduceAnim = Boolean(document.documentElement?.classList?.contains("brp-no-anim")) ||
      Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (!reduceAnim) {
      spawnCanvasFireworksBurst(sleepGameCanvas.width, sleepGameCanvas.height);
      relaxFinaleActive = true;
      relaxFinaleEndAt = Date.now() + 1900;
      relaxGameRaf = requestAnimationFrame(stepFinaleFireworksFrame);
    }
  }
}

let relaxLastFrameMs = 0;

function stepRelaxGameFrame(nowTs = performance.now()) {
  if (!relaxGameActive || !sleepGameCanvas) return;
  const dt = relaxLastFrameMs > 0 ? Math.max(0.25, Math.min(2.5, (nowTs - relaxLastFrameMs) / 16.6667)) : 1;
  relaxLastFrameMs = nowTs;
  const ctx = sleepGameCanvas.getContext("2d");
  if (!ctx) return;
  const W = sleepGameCanvas.width;
  const H = sleepGameCanvas.height;
  const C = getGameThemeColors();

  const remMs = Math.max(0, relaxGameEndAt - Date.now());
  const remSec = Math.ceil(remMs / 1000);
  if (sleepGameTimerEl) sleepGameTimerEl.textContent = `${remSec}s`;
  if (sleepGameScoreEl) sleepGameScoreEl.textContent = `${t("gamePtsLbl", "Pts")}: ${relaxGameScore}`;
  if (sleepGameBestEl) sleepGameBestEl.textContent = `${t("gameBestLbl", "Récord")}: ${relaxGameBest[relaxGameKind] || 0}`;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // J4: Barra visual de tiempo restante en el borde superior del Canvas
  const timeRatio = Math.max(0, Math.min(1, remMs / MINI_GAME_DURATION_MS));
  ctx.fillStyle = remSec <= 5 ? C.warn : C.accent;
  ctx.fillRect(0, 0, Math.round(W * timeRatio), 2.5);

  if (relaxGameKind === "dino" && dinoState) {
    const groundY = H - 20;
    dinoState.frame += dt;
    dinoState.speed = Math.min(5.4, 3.3 + dinoState.frame * 0.0011);
    if (dinoState.y > 0 || dinoState.vy > 0) {
      dinoState.y += dinoState.vy * dt;
      dinoState.vy -= 0.52 * dt;
      if (dinoState.y < 0) { dinoState.y = 0; dinoState.vy = 0; }
    }
    dinoState.spawnIn -= dt;
    if (dinoState.spawnIn <= 0) {
      const h = 15 + Math.floor(Math.random() * 11);
      dinoState.obstacles.push({ x: W + 12, w: 15, h, passed: false, isCal: Math.random() > 0.4 });
      dinoState.spawnIn = 48 + Math.floor(Math.random() * 38);
    }
    // J2: Estrella bonus ocasional (+2 pts)
    dinoState.bonusIn -= dt;
    if (dinoState.bonusIn <= 0) {
      dinoState.bonuses.push({ x: W + 14, y: groundY - 46 - Math.floor(Math.random() * 14), r: 8 });
      dinoState.bonusIn = 150 + Math.floor(Math.random() * 90);
    }

    ctx.strokeStyle = C.muted;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(10, groundY);
    ctx.lineTo(W - 10, groundY);
    ctx.stroke();
    ctx.globalAlpha = 1;

    const px = 42;
    const py = groundY - 18 - dinoState.y;
    ctx.fillStyle = dinoState.hitFlash > 0 ? C.danger : C.accent;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(px, py, 18, 18, 5) : ctx.fillRect(px, py, 18, 18);
    ctx.fill();
    ctx.fillStyle = C.bg;
    ctx.fillRect(px + 11, py + 5, 3, 3);
    if (dinoState.hitFlash > 0) dinoState.hitFlash = Math.max(0, dinoState.hitFlash - dt);

    for (let i = dinoState.bonuses.length - 1; i >= 0; i--) {
      const bn = dinoState.bonuses[i];
      bn.x -= (dinoState.speed * 0.92) * dt;
      ctx.font = "13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⭐", bn.x, bn.y);
      const caught = Math.hypot((px + 9) - bn.x, (py + 9) - bn.y) <= 17;
      if (caught) {
        relaxGameScore += 2;
        saveRelaxBestScore("dino", relaxGameScore);
        playRelaxSfx("bonus");
        spawnRelaxFloatingText(bn.x, bn.y - 8, "⭐ +2", C.warn);
        dinoState.bonuses.splice(i, 1);
        continue;
      }
      if (bn.x < -14) dinoState.bonuses.splice(i, 1);
    }

    for (let i = dinoState.obstacles.length - 1; i >= 0; i--) {
      const ob = dinoState.obstacles[i];
      ob.x -= dinoState.speed * dt;
      const oy = groundY - ob.h;
      ctx.fillStyle = ob.isCal ? C.warn : C.muted;
      ctx.fillRect(ob.x, oy, ob.w, ob.h);
      ctx.fillStyle = C.bg;
      ctx.fillRect(ob.x + 3, oy + 3, ob.w - 6, 3);

      const hit = px + 15 > ob.x && px + 3 < ob.x + ob.w && py + 16 > oy;
      if (hit) {
        relaxGameScore = 0;
        dinoState.streak = 0;
        dinoState.hitFlash = 18;
        playRelaxSfx("hit");
        spawnRelaxFloatingText(px + 9, py - 6, "0", C.danger);
        dinoState.obstacles.splice(i, 1);
        if (sleepGameHintEl) sleepGameHintEl.textContent = t("gameHitReset", "¡Choque! Puntos a 0 (Récord intacto)");
        continue;
      }
      if (!ob.passed && ob.x + ob.w < px) {
        ob.passed = true;
        dinoState.streak = (dinoState.streak || 0) + 1;
        const pts = dinoState.streak > 0 && dinoState.streak % 5 === 0 ? 2 : 1;
        relaxGameScore += pts;
        saveRelaxBestScore("dino", relaxGameScore);
        playRelaxSfx(pts > 1 ? "bonus" : "point");
        spawnRelaxFloatingText(px + 10, py - 6, pts > 1 ? `🔥 +${pts} x${dinoState.streak}` : "+1", pts > 1 ? C.ok : C.accent);
      }
      if (ob.x + ob.w < -10) dinoState.obstacles.splice(i, 1);
    }
  } else if (relaxGameKind === "desk" && deskState) {
    if (deskState.resetDelay > 0) {
      deskState.resetDelay = Math.max(0, deskState.resetDelay - dt);
      if (deskState.resetDelay <= 0) {
        const prevClears = deskState.roundClears || 0;
        deskState = buildDeskRound();
        deskState.roundClears = prevClears;
      }
    }
    ctx.fillStyle = C.panel;
    ctx.fillRect(10, 68, W - 20, 40);
    ctx.strokeStyle = C.muted;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(10, 68);
    ctx.lineTo(W - 10, 68);
    ctx.stroke();
    ctx.globalAlpha = 1;

    deskState.targets.forEach(tg => {
      const isMagnetNear = Boolean(
        deskState.dragging &&
        deskState.dragging.id === tg.id &&
        !tg.filled &&
        Math.hypot(deskState.dragging.x - tg.x, deskState.dragging.y - tg.y) <= 38
      );
      ctx.save();
      ctx.setLineDash(tg.filled || isMagnetNear ? [] : [3, 3]);
      ctx.strokeStyle = tg.filled ? C.ok : (isMagnetNear ? C.accent : C.muted);
      ctx.lineWidth = isMagnetNear ? 2.2 : 1.4;
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, isMagnetNear ? 17.5 : 15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (!tg.filled) {
        ctx.globalAlpha = isMagnetNear ? 0.55 : 0.28;
        ctx.font = "14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(tg.icon, tg.x, tg.y + 1);
        ctx.globalAlpha = 1;
      }
    });

    for (let i = deskState.ripples.length - 1; i >= 0; i--) {
      const rp = deskState.ripples[i];
      rp.r += 1.3 * dt;
      rp.alpha -= 0.06 * dt;
      if (rp.alpha <= 0) { deskState.ripples.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = Math.max(0, rp.alpha);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    deskState.items.forEach((it, idx) => {
      const isDrag = deskState.dragging === it;
      const isKbdSel = Boolean(deskState.kbdMode && !it.placed && idx === deskState.kbdIdx);
      if (isKbdSel) {
        ctx.save();
        ctx.setLineDash([3, 2]);
        ctx.strokeStyle = C.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r + 4.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(it.x, it.y, isDrag ? it.r + 2 : it.r, 0, Math.PI * 2);
      ctx.fillStyle = it.placed ? "rgba(63, 185, 80, 0.18)" : ((isDrag || isKbdSel) ? "rgba(88, 166, 255, 0.28)" : C.panel);
      ctx.fill();
      ctx.strokeStyle = it.placed ? C.ok : ((isDrag || isKbdSel) ? C.accent : it.color);
      ctx.lineWidth = (isDrag || isKbdSel) ? 2 : 1.4;
      ctx.stroke();
      ctx.font = "15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(it.icon, it.x, it.y + 1);
    });
  }

  // J1: Textos flotantes de combo / puntuación
  for (let i = relaxFloatingTexts.length - 1; i >= 0; i--) {
    const ft = relaxFloatingTexts[i];
    ft.y += ft.vy * dt;
    ft.alpha -= 0.028 * dt;
    if (ft.alpha <= 0) { relaxFloatingTexts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, ft.alpha);
    ctx.fillStyle = ft.color || C.text;
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  if (remMs <= 0) {
    finishRelaxRound();
    return;
  }
  relaxGameRaf = requestAnimationFrame(stepRelaxGameFrame);
}

async function startRelaxMiniGame(explicitKind = null, checkQuota = true) {
  await loadRelaxBestScores();
  await loadRelaxSoundPref();
  const quota = await getMiniGameQuotaState();
  if (checkQuota) {
    if (quota.lockedUntilMs > Date.now() || quota.plays >= MINI_GAME_MAX_PLAYS) {
      stopRelaxMiniGame(true);
      await showPomodoroRestBubble(quota);
      return;
    }
  }

  const preservedEndAt = (!checkQuota && relaxGameActive && relaxGameEndAt > Date.now()) ? relaxGameEndAt : 0;
  stopRelaxMiniGame(false, checkQuota);
  if (checkQuota) {
    relaxRoundQuotaCounted = false;
  }
  hideRestPhase2Box();
  relaxGameKind = explicitKind || (Math.random() < 0.5 ? "dino" : "desk");
  relaxGameScore = 0;
  relaxBeatRecordThisRound = false;
  relaxFloatingTexts = [];
  relaxGameEndAt = preservedEndAt || (Date.now() + MINI_GAME_DURATION_MS);
  relaxLastFrameMs = 0;
  relaxGameActive = true;
  relaxGameSessionStartMs = Date.now();
  if (relaxGameKind === "dino") initDinoState();
  else initDeskState();

  if (sleepSceneWrap) sleepSceneWrap.classList.add("hidden");
  if (sleepGameWrap) sleepGameWrap.classList.remove("hidden");
  if (btnSleepGameReplay) btnSleepGameReplay.classList.add("hidden");
  if (sleepGameTitleBadge) {
    const gName = relaxGameKind === "dino"
      ? t("gameNameDino", "Salta el Calendario")
      : t("gameNameDesk", "Ordena el Escritorio");
    const displayRound = Math.min(MINI_GAME_MAX_PLAYS, (quota.plays || 0) + 1);
    sleepGameTitleBadge.textContent = `${gName} · ${displayRound}/${MINI_GAME_MAX_PLAYS}`;
  }
  if (sleepGameHintEl) {
    sleepGameHintEl.textContent = relaxGameKind === "dino"
      ? t("gameHintDino", "Clic o Espacio para saltar")
      : t("gameHintDesk", "Arrastra cada objeto a su silueta");
  }
  if (sleepGameCanvas) sleepGameCanvas.focus();
  relaxGameRaf = requestAnimationFrame(stepRelaxGameFrame);
}

if (btnSleepGameSound) {
  btnSleepGameSound.addEventListener("click", async () => {
    relaxSoundEnabled = !relaxSoundEnabled;
    syncRelaxSoundBtnUI();
    await safeStorageSet({ [MINI_GAME_SOUND_KEY]: relaxSoundEnabled });
    if (relaxSoundEnabled) playRelaxSfx("point");
  });
}
if (btnSleepGameSwitch) {
  btnSleepGameSwitch.addEventListener("click", () => startRelaxMiniGame(relaxGameKind === "dino" ? "desk" : "dino", false));
}
if (btnSleepGameExit) {
  btnSleepGameExit.addEventListener("click", () => stopRelaxMiniGame(true));
}
if (btnSleepGameReplay) {
  btnSleepGameReplay.addEventListener("click", () => handleLaptopRelaxClick(false));
}
if (sleepGameCanvas) {
  sleepGameCanvas.addEventListener("pointerdown", (ev) => {
    if (!relaxGameActive) return;
    if (relaxGameKind === "dino") {
      triggerDinoJump();
    } else if (relaxGameKind === "desk" && deskState) {
      deskState.kbdMode = false;
      const pt = getCanvasPoint(ev.clientX, ev.clientY);
      for (let i = deskState.items.length - 1; i >= 0; i--) {
        const it = deskState.items[i];
        if (!it.placed && Math.hypot(pt.x - it.x, pt.y - it.y) <= it.r + 7) {
          deskState.dragging = it;
          deskState.kbdIdx = i;
          try { sleepGameCanvas.setPointerCapture(ev.pointerId); } catch {}
          break;
        }
      }
    }
  });
  sleepGameCanvas.addEventListener("pointermove", (ev) => {
    if (!relaxGameActive || relaxGameKind !== "desk" || !deskState || !deskState.dragging) return;
    const pt = getCanvasPoint(ev.clientX, ev.clientY);
    deskState.dragging.x = Math.max(16, Math.min(sleepGameCanvas.width - 16, pt.x));
    deskState.dragging.y = Math.max(16, Math.min(sleepGameCanvas.height - 16, pt.y));
    if (tryPlaceDeskItem(deskState.dragging)) {
      deskState.dragging = null;
    }
  });
  const releaseDeskDrag = (ev) => {
    if (deskState && deskState.dragging) {
      tryPlaceDeskItem(deskState.dragging);
      deskState.dragging = null;
    }
    if (ev && ev.pointerId !== undefined) {
      try { sleepGameCanvas.releasePointerCapture(ev.pointerId); } catch {}
    }
  };
  sleepGameCanvas.addEventListener("pointerup", releaseDeskDrag);
  sleepGameCanvas.addEventListener("pointercancel", releaseDeskDrag);
  sleepGameCanvas.addEventListener("keydown", (ev) => {
    if (!relaxGameActive) return;
    if (relaxGameKind === "dino" && (ev.code === "Space" || ev.key === "ArrowUp")) {
      ev.preventDefault();
      triggerDinoJump();
      return;
    }
    if (relaxGameKind === "desk" && deskState && Array.isArray(deskState.items)) {
      let cur = deskState.items[deskState.kbdIdx];
      if (!cur || cur.placed) {
        const nxt = getNextUnplacedDeskIdx(deskState.kbdIdx);
        if (nxt >= 0) { deskState.kbdIdx = nxt; cur = deskState.items[nxt]; }
      }
      if (!cur || cur.placed) return;
      if (ev.code === "Space" || ev.key === "Enter") {
        ev.preventDefault();
        deskState.kbdMode = true;
        const nxt = getNextUnplacedDeskIdx(deskState.kbdIdx);
        if (nxt >= 0) deskState.kbdIdx = nxt;
        return;
      }
      if (/^[1-4]$/.test(ev.key)) {
        const pick = Number(ev.key) - 1;
        if (deskState.items[pick] && !deskState.items[pick].placed) {
          deskState.kbdIdx = pick;
          deskState.kbdMode = true;
        }
        return;
      }
      const step = ev.shiftKey ? 22 : 13;
      let moved = false;
      if (ev.key === "ArrowLeft") { cur.x -= step; moved = true; }
      else if (ev.key === "ArrowRight") { cur.x += step; moved = true; }
      else if (ev.key === "ArrowUp") { cur.y -= step; moved = true; }
      else if (ev.key === "ArrowDown") { cur.y += step; moved = true; }
      if (moved) {
        ev.preventDefault();
        deskState.kbdMode = true;
        cur.x = Math.max(16, Math.min(sleepGameCanvas.width - 16, cur.x));
        cur.y = Math.max(16, Math.min(sleepGameCanvas.height - 16, cur.y));
        tryPlaceDeskItem(cur);
      }
    }
  });
}
loadRelaxSoundPref();
window.addEventListener("pagehide", () => stopRelaxMiniGame(false));
