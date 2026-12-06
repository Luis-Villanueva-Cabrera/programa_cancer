/* ============================================================
   APP — Observatorio del Cáncer (Bolivia)
   ============================================================ */

const state = {
  yearFromIdx: 0,
  yearToIdx: YEARS.length - 1,
  dept: "ALL",
  sexo: "AMBOS",
  grupo: "AMBOS",   // AMBOS | NINEZ | ADULTOS
  geoMetric: "casos" // casos | fallecidos
};

/* ------------------------------ HELPERS DE CÁLCULO ------------------------------ */

function selectedDepts() {
  return state.dept === "ALL" ? DEPARTMENTS : [state.dept];
}

function yearLabels() {
  return YEARS.slice(state.yearFromIdx, state.yearToIdx + 1);
}

function ninezSexFactor(dept, sexo) {
  if (sexo === "AMBOS") return 1;
  const d = NINEZ.deptSex[dept];
  if (!d || !d.T) return 0;
  return d[sexo] / d.T;
}

function ninezCasesByYearArr(depts, sexo, yFrom, yTo) {
  const len = yTo - yFrom + 1;
  const arr = new Array(len).fill(0);
  depts.forEach(d => {
    const factor = ninezSexFactor(d, sexo);
    const series = NINEZ.deptYear[d];
    if (!series) return;
    for (let i = 0; i < len; i++) arr[i] += (series[yFrom + i] || 0) * factor;
  });
  return arr;
}

function adultosCasesByYearArr(depts, sexo, yFrom, yTo) {
  const len = yTo - yFrom + 1;
  const arr = new Array(len).fill(0);
  depts.forEach(d => {
    const dd = ADULTOS.deptYearSex[d];
    if (!dd) return;
    for (let i = 0; i < len; i++) {
      const yi = yFrom + i;
      if (sexo === "AMBOS") arr[i] += (dd.F[yi] || 0) + (dd.M[yi] || 0);
      else arr[i] += (dd[sexo] ? (dd[sexo][yi] || 0) : 0);
    }
  });
  return arr;
}

function ninezDeathsByYearArr(depts, yFrom, yTo) {
  const len = yTo - yFrom + 1;
  const arr = new Array(len).fill(0);
  depts.forEach(d => {
    const s = NINEZ.deathDeptYear[d];
    if (!s) return;
    for (let i = 0; i < len; i++) arr[i] += s[yFrom + i] || 0;
  });
  return arr;
}

function adultosDeathsByYearArr(depts, yFrom, yTo) {
  const len = yTo - yFrom + 1;
  const arr = new Array(len).fill(0);
  depts.forEach(d => {
    const s = ADULTOS.deathDeptYear[d];
    if (!s) return;
    for (let i = 0; i < len; i++) arr[i] += s[yFrom + i] || 0;
  });
  return arr;
}

function sum(arr) { return arr.reduce((a, b) => a + b, 0); }

function deptTotalsCases(yFrom, yTo, sexo, grupo) {
  const out = {};
  DEPARTMENTS.forEach(d => {
    let v = 0;
    if (grupo !== "ADULTOS") {
      const factor = ninezSexFactor(d, sexo);
      const s = NINEZ.deptYear[d];
      if (s) for (let i = yFrom; i <= yTo; i++) v += (s[i] || 0) * factor;
    }
    if (grupo !== "NINEZ") {
      const dd = ADULTOS.deptYearSex[d];
      if (dd) for (let i = yFrom; i <= yTo; i++) {
        if (sexo === "AMBOS") v += (dd.F[i] || 0) + (dd.M[i] || 0);
        else v += (dd[sexo] ? (dd[sexo][i] || 0) : 0);
      }
    }
    out[d] = v;
  });
  return out;
}

function deptTotalsDeaths(yFrom, yTo, grupo) {
  const out = {};
  DEPARTMENTS.forEach(d => {
    let v = 0;
    if (grupo !== "ADULTOS") { const s = NINEZ.deathDeptYear[d]; if (s) for (let i = yFrom; i <= yTo; i++) v += s[i] || 0; }
    if (grupo !== "NINEZ") { const s = ADULTOS.deathDeptYear[d]; if (s) for (let i = yFrom; i <= yTo; i++) v += s[i] || 0; }
    out[d] = v;
  });
  return out;
}

function sumSeriesRange(seriesObj, yFrom, yTo) {
  const out = {};
  Object.keys(seriesObj).forEach(k => {
    let v = 0;
    for (let i = yFrom; i <= yTo; i++) v += seriesObj[k][i] || 0;
    out[k] = v;
  });
  return out;
}

function topEntry(obj) {
  let bestK = null, bestV = -Infinity;
  Object.entries(obj).forEach(([k, v]) => { if (v > bestV) { bestV = v; bestK = k; } });
  return { key: bestK, value: bestV };
}

function pctChange(curr, prev) {
  if (!prev) return null;
  return ((curr - prev) / prev) * 100;
}

function titleCase(s) {
  if (!s) return s;
  return s.toLocaleLowerCase("es").split(" ").map(w => w ? w.charAt(0).toLocaleUpperCase("es") + w.slice(1) : w).join(" ");
}

/* ------------------------------ UI: KPI / BADGES ------------------------------ */

function trendBadgeHTML(pct) {
  if (pct === null || !isFinite(pct)) return "";
  const up = pct >= 0;
  return `<span class="trend-badge ${up ? "up" : "down"}">${up ? "▲" : "▼"} ${Math.abs(pct).toFixed(1)}%</span>`;
}

function kpiCard(icon, label, value, opts = {}) {
  return `
    <div class="kpi-card ${opts.primary ? "primary" : ""}">
      <div class="kpi-icon">${icon}</div>
      <div class="kpi-body">
        <span class="kpi-label">${label}</span>
        <span class="kpi-value">${value}</span>
        ${opts.sub ? `<span class="kpi-sub">${opts.sub} ${opts.badge || ""}</span>` : (opts.badge || "")}
      </div>
    </div>`;
}

const ICONS = {
  cases: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>`,
  deaths: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"/></svg>`,
  dept: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s7-7.58 7-12.5A7 7 0 0 0 5 9.5C5 14.42 12 22 12 22Z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  diag: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M7 16l4-6 4 3 5-7"/></svg>`,
  age: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="7" r="3"/><path d="M2 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/></svg>`,
  sex: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="5"/><path d="M12 13v8M9 18h6"/></svg>`,
  trend: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 7-9"/></svg>`,
  ratio: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20"/></svg>`
};

/* ------------------------------ MÓDULO 1: RESUMEN NACIONAL ------------------------------ */

function renderResumen() {
  const { yearFromIdx: yf, yearToIdx: yt, sexo, grupo } = state;
  const depts = selectedDepts();
  const labels = yearLabels();

  const ninezArr = ninezCasesByYearArr(depts, sexo, yf, yt);
  const adultosArr = adultosCasesByYearArr(depts, sexo, yf, yt);
  const ninezDeathsArr = ninezDeathsByYearArr(depts, yf, yt);
  const adultosDeathsArr = adultosDeathsByYearArr(depts, yf, yt);

  const combinedCases = grupo === "NINEZ" ? ninezArr : grupo === "ADULTOS" ? adultosArr : ninezArr.map((v, i) => v + adultosArr[i]);
  const combinedDeaths = grupo === "NINEZ" ? ninezDeathsArr : grupo === "ADULTOS" ? adultosDeathsArr : ninezDeathsArr.map((v, i) => v + adultosDeathsArr[i]);

  const totalCases = sum(combinedCases);
  const totalDeaths = sum(combinedDeaths);
  const lastYearVal = combinedCases[combinedCases.length - 1];
  const prevYearVal = combinedCases[combinedCases.length - 2];
  const variation = pctChange(lastYearVal, prevYearVal);

  const deptTotals = deptTotalsCases(yf, yt, sexo, grupo);
  const top = topEntry(deptTotals);

  document.getElementById("kpiResumen").innerHTML = [
    kpiCard(ICONS.cases, "Casos nuevos totales", fmt(totalCases), { primary: true, sub: `${labels[0]}–${labels[labels.length - 1]}` }),
    kpiCard(ICONS.deaths, "Fallecidos totales", fmt(totalDeaths)),
    kpiCard(ICONS.trend, "Variación interanual", (variation === null ? "s/d" : (variation >= 0 ? "+" : "") + variation.toFixed(1) + "%"), { sub: "último año vs. anterior" }),
    kpiCard(ICONS.dept, "Departamento líder", titleCase(DEPT_LABELS[top.key] || "—"), { sub: `${fmt(top.value)} casos` })
  ].join("");

  lineChart("chartTrendResumen", labels, [
    { name: "Casos nuevos", data: combinedCases, color: PALETTE.blue, area: true },
    { name: "Fallecidos", data: combinedDeaths, color: PALETTE.red }
  ]);

  donutChart("chartShareResumen", [
    { label: "Niñez y adolescencia", value: sum(ninezArr), color: PALETTE.teal },
    { label: "Adultos", value: sum(adultosArr), color: PALETTE.blue }
  ]);

  const shareNinez = (sum(ninezArr) + sum(adultosArr)) > 0 ? (sum(ninezArr) / (sum(ninezArr) + sum(adultosArr)) * 100) : 0;
  document.getElementById("insightsResumen").innerHTML = [
    `El <strong>${titleCase(DEPT_LABELS[top.key])}</strong> concentra el mayor número de casos nuevos en el período (${fmt(top.value)}).`,
    variation !== null ? `Los casos nuevos ${variation >= 0 ? "aumentaron" : "disminuyeron"} un ${Math.abs(variation).toFixed(1)}% respecto a la gestión anterior.` : `No hay suficientes años en el rango para calcular variación interanual.`,
    `Los adultos representan aproximadamente el ${(100 - shareNinez).toFixed(0)}% de los casos nuevos del período, frente a ${shareNinez.toFixed(0)}% en niñez y adolescencia.`
  ].map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 2: DISTRIBUCIÓN GEOGRÁFICA ------------------------------ */

function renderGeografia() {
  const { yearFromIdx: yf, yearToIdx: yt, sexo, grupo, geoMetric } = state;

  const casesTotals = deptTotalsCases(yf, yt, sexo, grupo);
  const deathTotals = deptTotalsDeaths(yf, yt, grupo);
  const activeTotals = geoMetric === "fallecidos" ? deathTotals : casesTotals;

  const top = topEntry(activeTotals);
  const grandTotal = sum(Object.values(activeTotals));
  const nDepts = DEPARTMENTS.length;
  const avg = grandTotal / nDepts;

  document.getElementById("kpiGeografia").innerHTML = [
    kpiCard(ICONS.dept, "Departamento con más casos", titleCase(DEPT_LABELS[top.key]), { primary: true, sub: `${fmt(top.value)} ${geoMetric === "fallecidos" ? "fallecidos" : "casos"}` }),
    kpiCard(ICONS.cases, "Total nacional", fmt(grandTotal)),
    kpiCard(ICONS.ratio, "Promedio por departamento", fmt(avg)),
    kpiCard(ICONS.trend, "Concentración en el líder", `${((top.value / grandTotal) * 100 || 0).toFixed(1)}%`, { sub: "del total nacional" })
  ].join("");

  hBarChart("chartRankGeografia", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: activeTotals[d], color: PALETTE.blue
  })));

  const sorted = Object.entries(activeTotals).sort((a, b) => b[1] - a[1]);
  const bottom = sorted[sorted.length - 1];
  document.getElementById("insightsGeografia").innerHTML = [
    `${titleCase(DEPT_LABELS[top.key])} concentra el ${((top.value / grandTotal) * 100 || 0).toFixed(1)}% del total nacional de ${geoMetric === "fallecidos" ? "fallecidos" : "casos nuevos"}.`,
    `${titleCase(DEPT_LABELS[bottom[0]])} es el departamento con menor volumen registrado (${fmt(bottom[1])}).`,
    `Los tres primeros departamentos concentran el ${(((sorted[0][1] + sorted[1][1] + sorted[2][1]) / grandTotal) * 100 || 0).toFixed(0)}% del total.`
  ].map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 3: TIPOS DE CÁNCER ------------------------------ */

function renderTipos() {
  const { yearFromIdx: yf, yearToIdx: yt } = state;

  const diagTotals = sumSeriesRange(NINEZ.diagYear, yf, yt);
  const siteTotals = sumSeriesRange(ADULTOS.siteYear, yf, yt);
  const subNinez = sumSeriesRange(NINEZ.subsectorYear, yf, yt);

  const topDiag = topEntry(diagTotals);
  const topSite = topEntry(siteTotals);

  document.getElementById("kpiTipos").innerHTML = [
    kpiCard(ICONS.diag, "Diagnóstico más frecuente (niñez)", titleCase(topDiag.key), { primary: true, sub: `${fmt(topDiag.value)} casos` }),
    kpiCard(ICONS.diag, "Sitio primario más frecuente (adultos)", titleCase(topSite.key), { sub: `${fmt(topSite.value)} casos` }),
    kpiCard(ICONS.cases, "Diagnósticos distintos (niñez)", Object.keys(diagTotals).length),
    kpiCard(ICONS.cases, "Sitios primarios distintos (adultos)", Object.keys(siteTotals).length)
  ].join("");

  hBarChart("chartDiagNinez", Object.entries(diagTotals).map(([k, v]) => ({ label: k, value: v, color: PALETTE.teal })));
  hBarChart("chartSiteAdultos", Object.entries(siteTotals).map(([k, v]) => ({ label: k, value: v, color: PALETTE.blue })));

  stackedBarChart("chartSubsectorTipos", yearLabels(), [
    { name: "Niñez · Público", data: NINEZ.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.teal },
    { name: "Adultos · Público", data: ADULTOS.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.blue },
    { name: "Seguridad social", data: ADULTOS.subsectorYear["SEGURIDAD SOCIAL"].slice(yf, yt + 1).map((v, i) => v + NINEZ.subsectorYear["SEGURIDAD SOCIAL"][yf + i]), color: PALETTE.amber },
    { name: "Privado", data: ADULTOS.subsectorYear.PRIVADO.slice(yf, yt + 1).map((v, i) => v + NINEZ.subsectorYear.PRIVADO[yf + i]), color: PALETTE.indigo }
  ]);

  const subNinezTotal = sum(Object.values(subNinez));
  document.getElementById("insightsTipos").innerHTML = [
    `En niñez y adolescencia, <strong>${titleCase(topDiag.key)}</strong> es el diagnóstico más frecuente del período (${fmt(topDiag.value)} casos).`,
    `En adultos, <strong>${titleCase(topSite.key)}</strong> es el sitio primario más frecuente (${fmt(topSite.value)} casos).`,
    `El subsector público concentra ${subNinezTotal > 0 ? (subNinez.PUBLICO / subNinezTotal * 100).toFixed(0) : 0}% de la atención en niñez durante el período.`
  ].map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 4: CARACTERIZACIÓN DEMOGRÁFICA ------------------------------ */

function renderDemografia() {
  const ninezAges = Object.keys(NINEZ.ageSex);
  const adultosAges = Object.keys(ADULTOS.ageSex);

  pyramidChart("chartPyramidNinez", ninezAges, ninezAges.map(a => NINEZ.ageSex[a].F), ninezAges.map(a => NINEZ.ageSex[a].M));
  pyramidChart("chartPyramidAdultos", adultosAges, adultosAges.map(a => ADULTOS.ageSex[a].F), adultosAges.map(a => ADULTOS.ageSex[a].M));

  const ninezTotal = Object.values(NINEZ.ageSex).reduce((a, b) => a + b.T, 0);
  const adultosTotal = Object.values(ADULTOS.ageSex).reduce((a, b) => a + b.T, 0);
  const topNinezAge = topEntry(Object.fromEntries(ninezAges.map(a => [a, NINEZ.ageSex[a].T])));
  const topAdultosAge = topEntry(Object.fromEntries(adultosAges.map(a => [a, ADULTOS.ageSex[a].T])));
  const femNinez = Object.values(NINEZ.ageSex).reduce((a, b) => a + b.F, 0);
  const femAdultos = Object.values(ADULTOS.ageSex).reduce((a, b) => a + b.F, 0);

  document.getElementById("kpiDemografia").innerHTML = [
    kpiCard(ICONS.age, "Grupo etario predominante (niñez)", topNinezAge.key, { primary: true, sub: `${fmt(topNinezAge.value)} casos` }),
    kpiCard(ICONS.age, "Grupo etario predominante (adultos)", topAdultosAge.key, { sub: `${fmt(topAdultosAge.value)} casos` }),
    kpiCard(ICONS.sex, "% femenino (niñez)", `${(femNinez / ninezTotal * 100).toFixed(1)}%`),
    kpiCard(ICONS.sex, "% femenino (adultos)", `${(femAdultos / adultosTotal * 100).toFixed(1)}%`)
  ].join("");

  document.getElementById("insightsDemografia").innerHTML = [
    `En niñez y adolescencia, el grupo "${topNinezAge.key}" concentra la mayor cantidad de casos del período (${fmt(topNinezAge.value)}).`,
    `En adultos, el grupo "${topAdultosAge.key}" es el más afectado (${fmt(topAdultosAge.value)} casos), consistente con el perfil de cáncer de mayor edad.`,
    `La proporción femenina es ${femAdultos / adultosTotal > femNinez / ninezTotal ? "mayor en adultos" : "mayor en niñez"} que en el otro grupo poblacional.`
  ].map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 5: EVOLUCIÓN TEMPORAL ------------------------------ */

function renderTemporal() {
  const { yearFromIdx: yf, yearToIdx: yt, sexo } = state;
  const depts = selectedDepts();
  const labels = yearLabels();

  const ninezArr = ninezCasesByYearArr(depts, sexo, yf, yt);
  const adultosArr = adultosCasesByYearArr(depts, sexo, yf, yt);

  lineChart("chartTrendCompare", labels, [
    { name: "Niñez y adolescencia", data: ninezArr, color: PALETTE.teal },
    { name: "Adultos", data: adultosArr, color: PALETTE.blue }
  ]);

  stackedBarChart("chartSubsectorNinezTemporal", labels, [
    { name: "Público", data: NINEZ.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.teal },
    { name: "Seguridad social", data: NINEZ.subsectorYear["SEGURIDAD SOCIAL"].slice(yf, yt + 1), color: PALETTE.amber },
    { name: "Privado", data: NINEZ.subsectorYear.PRIVADO.slice(yf, yt + 1), color: PALETTE.indigo }
  ]);

  stackedBarChart("chartSubsectorAdultosTemporal", labels, [
    { name: "Público", data: ADULTOS.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.blue },
    { name: "Seguridad social", data: ADULTOS.subsectorYear["SEGURIDAD SOCIAL"].slice(yf, yt + 1), color: PALETTE.amber },
    { name: "Privado", data: ADULTOS.subsectorYear.PRIVADO.slice(yf, yt + 1), color: PALETTE.indigo }
  ]);

  const growthNinez = pctChange(ninezArr[ninezArr.length - 1], ninezArr[0]);
  const growthAdultos = pctChange(adultosArr[adultosArr.length - 1], adultosArr[0]);

  document.getElementById("kpiTemporal").innerHTML = [
    kpiCard(ICONS.trend, "Crecimiento niñez (período)", growthNinez === null ? "s/d" : `${growthNinez >= 0 ? "+" : ""}${growthNinez.toFixed(1)}%`, { primary: true, sub: `${labels[0]} → ${labels[labels.length - 1]}` }),
    kpiCard(ICONS.trend, "Crecimiento adultos (período)", growthAdultos === null ? "s/d" : `${growthAdultos >= 0 ? "+" : ""}${growthAdultos.toFixed(1)}%`, { sub: `${labels[0]} → ${labels[labels.length - 1]}` }),
    kpiCard(ICONS.cases, "Promedio anual niñez", fmt(sum(ninezArr) / ninezArr.length)),
    kpiCard(ICONS.cases, "Promedio anual adultos", fmt(sum(adultosArr) / adultosArr.length))
  ].join("");

  document.getElementById("insightsTemporal").innerHTML = [
    growthNinez !== null ? `Los casos en niñez y adolescencia ${growthNinez >= 0 ? "crecieron" : "se redujeron"} un ${Math.abs(growthNinez).toFixed(1)}% entre ${labels[0]} y ${labels[labels.length - 1]}.` : "",
    growthAdultos !== null ? `Los casos en adultos ${growthAdultos >= 0 ? "crecieron" : "se redujeron"} un ${Math.abs(growthAdultos).toFixed(1)}% en el mismo período.` : "",
    `El subsector público es la principal fuente de atención registrada en ambos grupos poblacionales durante todo el período.`
  ].filter(Boolean).map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 6: MORTALIDAD ------------------------------ */

function renderMortalidad() {
  const { yearFromIdx: yf, yearToIdx: yt, grupo } = state;
  const depts = selectedDepts();
  const labels = yearLabels();

  const ninezArr = ninezDeathsByYearArr(depts, yf, yt);
  const adultosArr = adultosDeathsByYearArr(depts, yf, yt);
  const combined = grupo === "NINEZ" ? ninezArr : grupo === "ADULTOS" ? adultosArr : ninezArr.map((v, i) => v + adultosArr[i]);

  const totalDeaths = sum(combined);
  const lastVal = combined[combined.length - 1];
  const prevVal = combined[combined.length - 2];
  const variation = pctChange(lastVal, prevVal);

  const deathTotals = deptTotalsDeaths(yf, yt, grupo);
  const top = topEntry(deathTotals);

  document.getElementById("kpiMortalidad").innerHTML = [
    kpiCard(ICONS.deaths, "Fallecidos totales", fmt(totalDeaths), { primary: true, sub: `${labels[0]}–${labels[labels.length - 1]}` }),
    kpiCard(ICONS.trend, "Variación interanual", variation === null ? "s/d" : `${variation >= 0 ? "+" : ""}${variation.toFixed(1)}%`),
    kpiCard(ICONS.dept, "Departamento con más fallecidos", titleCase(DEPT_LABELS[top.key]), { sub: `${fmt(top.value)} fallecidos` }),
    kpiCard(ICONS.ratio, "Promedio anual", fmt(totalDeaths / combined.length))
  ].join("");

  lineChart("chartTrendMortalidad", labels, [
    { name: "Niñez y adolescencia", data: ninezArr, color: PALETTE.teal },
    { name: "Adultos", data: adultosArr, color: PALETTE.red }
  ]);

  hBarChart("chartRankMortalidad", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: deathTotals[d], color: PALETTE.red
  })));

  document.getElementById("insightsMortalidad").innerHTML = [
    `${titleCase(DEPT_LABELS[top.key])} registra el mayor número de fallecidos del período (${fmt(top.value)}).`,
    variation !== null ? `La mortalidad ${variation >= 0 ? "aumentó" : "disminuyó"} un ${Math.abs(variation).toFixed(1)}% respecto a la gestión anterior.` : "",
    `Los fallecidos por departamento y año no están desagregados por sexo en la fuente; esta vista no aplica el filtro de sexo.`
  ].filter(Boolean).map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ MÓDULO 7: ANÁLISIS COMPARATIVO ------------------------------ */

function renderComparativo() {
  const { yearFromIdx: yf, yearToIdx: yt } = state;
  const incidencia = sumSeriesRange(ADULTOS.siteYear, yf, yt);
  const mortalidad = Object.fromEntries(Object.entries(ADULTOS.deathSiteSex).map(([k, v]) => [k, v.T]));

  const items = Object.keys(incidencia).map(k => ({
    label: k, a: incidencia[k], b: mortalidad[k] || 0
  }));

  groupedHBarChart("chartCompareMortalidad", items, { labelA: "Casos nuevos (período)", labelB: "Fallecidos (2016–2025)", colorA: PALETTE.blue, colorB: PALETTE.red });

  const totalInc = sum(Object.values(incidencia));
  const totalMort = sum(Object.values(mortalidad));
  const letalidad = totalInc > 0 ? (totalMort / totalInc * 100) : 0;
  const topGapEntry = [...items].sort((a, b) => (b.b / (b.a || 1)) - (a.b / (a.a || 1)))[0];

  document.getElementById("kpiComparativo").innerHTML = [
    kpiCard(ICONS.ratio, "Relación fallecidos / casos (adultos)", `${letalidad.toFixed(1)}%`, { primary: true, sub: "Nota: no es una tasa de letalidad clínica real" }),
    kpiCard(ICONS.diag, "Mayor relación fallecidos/casos", titleCase(topGapEntry.label)),
    kpiCard(ICONS.cases, "Total casos nuevos (adultos, período)", fmt(totalInc)),
    kpiCard(ICONS.deaths, "Total fallecidos (adultos, 2016–2025)", fmt(totalMort))
  ].join("");

  document.getElementById("insightsComparativo").innerHTML = [
    `<strong>${titleCase(topGapEntry.label)}</strong> presenta la mayor relación entre fallecidos acumulados y casos nuevos del período seleccionado.`,
    `Esta comparación mezcla dos ventanas temporales distintas (incidencia filtrada vs. mortalidad total del período 2016–2025) porque la fuente no desagrega la mortalidad por sitio y año; se debe leer como una referencia, no como letalidad clínica.`
  ].map(t => `<li>${t}</li>`).join("");
}

/* ------------------------------ NAVEGACIÓN ENTRE MÓDULOS ------------------------------ */

const MODULE_TITLES = {
  resumen: ["Resumen epidemiológico nacional", "Panel ejecutivo · Gestiones 2016 – 2025"],
  geografia: ["Distribución geográfica", "Casos y fallecidos por departamento"],
  tipos: ["Tipos de cáncer", "Diagnósticos y sitios primarios más frecuentes"],
  demografia: ["Caracterización demográfica", "Perfil por edad y sexo · Total del período"],
  temporal: ["Evolución temporal", "Tendencias multianuales por grupo poblacional"],
  mortalidad: ["Mortalidad", "Fallecidos por año y departamento"],
  comparativo: ["Análisis comparativo", "Incidencia vs. mortalidad en adultos"]
};

const MODULE_RENDERERS = {
  resumen: renderResumen,
  geografia: renderGeografia,
  tipos: renderTipos,
  demografia: renderDemografia,
  temporal: renderTemporal,
  mortalidad: renderMortalidad,
  comparativo: renderComparativo
};

function showModule(name) {
  document.querySelectorAll(".module").forEach(m => m.classList.remove("active"));
  document.getElementById("mod-" + name).classList.add("active");
  document.querySelectorAll(".side-link").forEach(b => b.classList.toggle("active", b.dataset.module === name));
  const [title, subtitle] = MODULE_TITLES[name];
  document.getElementById("moduleTitle").textContent = title;
  document.getElementById("moduleSubtitle").textContent = subtitle;

  closeSidebarMobile();
  MODULE_RENDERERS[name]();
  requestAnimationFrame(resizeAllCharts);
}

function renderAll() {
  const active = document.querySelector(".side-link.active");
  const name = active ? active.dataset.module : "resumen";
  if (MODULE_RENDERERS[name]) MODULE_RENDERERS[name]();
  requestAnimationFrame(resizeAllCharts);
}

function initNav() {
  document.querySelectorAll(".side-link").forEach(btn => {
    btn.addEventListener("click", () => showModule(btn.dataset.module));
  });
}

function closeSidebarMobile() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarOverlay").classList.remove("open");
}

function initSidebarToggle() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  document.getElementById("menuBtn").addEventListener("click", () => {
    sidebar.classList.add("open");
    overlay.classList.add("open");
  });
  document.getElementById("sidebarClose").addEventListener("click", closeSidebarMobile);
  overlay.addEventListener("click", closeSidebarMobile);
}

/* ------------------------------ FILTROS ------------------------------ */

function initFilters() {
  const yearFromSel = document.getElementById("yearFrom");
  const yearToSel = document.getElementById("yearTo");
  const deptSelect = document.getElementById("deptSelect");
  const sexoSelect = document.getElementById("sexoFilter");
  const grupoSelect = document.getElementById("grupoFilter");

  YEARS.forEach(y => {
    yearFromSel.add(new Option(y, y));
    yearToSel.add(new Option(y, y));
  });
  yearFromSel.value = YEARS[0];
  yearToSel.value = YEARS[YEARS.length - 1];

  deptSelect.add(new Option("Todos los departamentos", "ALL"));
  DEPARTMENTS.forEach(d => deptSelect.add(new Option(DEPT_LABELS[d], d)));
  deptSelect.value = "ALL";

  yearFromSel.addEventListener("change", () => {
    let idx = YEARS.indexOf(Number(yearFromSel.value));
    if (idx > state.yearToIdx) { state.yearToIdx = idx; yearToSel.value = YEARS[idx]; }
    state.yearFromIdx = idx;
    renderAll();
  });
  yearToSel.addEventListener("change", () => {
    let idx = YEARS.indexOf(Number(yearToSel.value));
    if (idx < state.yearFromIdx) { state.yearFromIdx = idx; yearFromSel.value = YEARS[idx]; }
    state.yearToIdx = idx;
    renderAll();
  });
  deptSelect.addEventListener("change", () => { state.dept = deptSelect.value; renderAll(); });
  sexoSelect.addEventListener("change", () => { state.sexo = sexoSelect.value; renderAll(); });
  grupoSelect.addEventListener("change", () => { state.grupo = grupoSelect.value; renderAll(); });

  document.getElementById("resetFilters").addEventListener("click", () => {
    state.yearFromIdx = 0;
    state.yearToIdx = YEARS.length - 1;
    state.dept = "ALL";
    state.sexo = "AMBOS";
    state.grupo = "AMBOS";
    yearFromSel.value = YEARS[0];
    yearToSel.value = YEARS[YEARS.length - 1];
    deptSelect.value = "ALL";
    sexoSelect.value = "AMBOS";
    grupoSelect.value = "AMBOS";
    renderAll();
  });

  document.getElementById("geoMetricToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#geoMetricToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.geoMetric = chip.dataset.metric;
    renderGeografia();
  });
}

/* ------------------------------ TEMA CLARO / OSCURO ------------------------------ */

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const btn = document.getElementById("themeToggle");
  if (btn) btn.setAttribute("aria-label", theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
  renderAll();
}

function initTheme() {
  const btn = document.getElementById("themeToggle");
  if (!btn) return;
  const stored = localStorage.getItem("dashboardTheme");
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", stored || (prefersDark ? "dark" : "light"));

  btn.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem("dashboardTheme", next);
    applyTheme(next);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initFilters();
  initNav();
  initSidebarToggle();
  renderAll();
});
