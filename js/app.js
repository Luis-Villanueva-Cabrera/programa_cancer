/* ============================================================
   APP — Observatorio del Cáncer (Bolivia)
   ============================================================ */

const state = {
  yearFromIdx: 0,
  yearToIdx: YEARS.length - 1,
  dept: "ALL",
  sexo: "AMBOS",
  grupo: "AMBOS",   // AMBOS | NINEZ | ADULTOS
  geoMetric: "casos", // casos | fallecidos
  mortSiteGroup: "NINEZ", // NINEZ | ADULTOS
  diagNinezView: "chart", // chart | table
  siteAdultosView: "chart", // chart | table
  caseDeptNinezView: "chart", // chart | table
  caseDeptAdultosView: "chart", // chart | table
  subsectorNinezView: "chart", // chart | table
  subsectorAdultosView: "chart", // chart | table
  deathDeptNinezView: "chart", // chart | table
  deathDeptAdultosView: "chart", // chart | table
  sexNinezView: "chart", // chart | table
  sexAdultosView: "chart" // chart | table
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

function deptYearTableHTML(dataset) {
  const yearCols = YEARS.map(y => `<th>${y}</th>`).join("");
  const colTotals = new Array(YEARS.length).fill(0);
  let grandTotal = 0;

  const rows = DEPARTMENTS.map(d => {
    const series = dataset[d] || new Array(YEARS.length).fill(0);
    const rowTotal = sum(series);
    grandTotal += rowTotal;
    series.forEach((v, i) => { colTotals[i] += v || 0; });
    const cells = series.map(v => `<td>${fmt(v || 0)}</td>`).join("");
    return `<tr><td class="row-label">${titleCase(DEPT_LABELS[d])}</td>${cells}<td class="col-total">${fmt(rowTotal)}</td></tr>`;
  }).join("");

  const footCells = colTotals.map(v => `<td>${fmt(v)}</td>`).join("");

  return `
    <table class="data-table">
      <thead>
        <tr><th>Departamento</th>${yearCols}<th class="col-total">Total</th></tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr><td>Total</td>${footCells}<td class="col-total">${fmt(grandTotal)}</td></tr>
      </tfoot>
    </table>`;
}

const SUBSECTOR_LABELS = { PUBLICO: "Público", "SEGURIDAD SOCIAL": "Seguridad social", PRIVADO: "Privado" };

function categoryYearTableHTML(dataset, labelColumnName, labelFn) {
  const toLabel = labelFn || titleCase;
  const yearCols = YEARS.map(y => `<th>${y}</th>`).join("");
  const colTotals = new Array(YEARS.length).fill(0);
  let grandTotal = 0;

  const rows = Object.entries(dataset).map(([key, series]) => {
    const rowTotal = sum(series);
    grandTotal += rowTotal;
    series.forEach((v, i) => { colTotals[i] += v || 0; });
    const cells = series.map(v => `<td>${fmt(v || 0)}</td>`).join("");
    return `<tr><td class="row-label">${toLabel(key)}</td>${cells}<td class="col-total">${fmt(rowTotal)}</td></tr>`;
  }).join("");

  const footCells = colTotals.map(v => `<td>${fmt(v)}</td>`).join("");

  return `
    <table class="data-table">
      <thead>
        <tr><th>${labelColumnName}</th>${yearCols}<th class="col-total">Total</th></tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr><td>Total</td>${footCells}<td class="col-total">${fmt(grandTotal)}</td></tr>
      </tfoot>
    </table>`;
}

function deathTableHTML(group) {
  const dataset = group === "ADULTOS" ? ADULTOS.deathDeptYear : NINEZ.deathDeptYear;
  return deptYearTableHTML(dataset);
}

function deptSexTableHTML(group, depts) {
  const dataset = group === "ADULTOS" ? ADULTOS.deptSex : NINEZ.deptSex;
  let totalF = 0, totalM = 0, totalT = 0;
  const rows = (depts || DEPARTMENTS).map(d => {
    const v = dataset[d] || { F: 0, M: 0, T: 0 };
    totalF += v.F; totalM += v.M; totalT += v.T;
    return `<tr><td class="row-label">${titleCase(DEPT_LABELS[d])}</td><td>${fmt(v.F)}</td><td>${fmt(v.M)}</td><td class="col-total">${fmt(v.T)}</td></tr>`;
  }).join("");
  return `<table class="data-table">
      <thead><tr><th>Departamento</th><th>Femenino</th><th>Masculino</th><th>Total casos</th></tr></thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr><td>Total</td><td class="col-total">${fmt(totalF)}</td><td class="col-total">${fmt(totalM)}</td><td class="col-total">${fmt(totalT)}</td></tr>
        <tr><td>%</td><td>${totalT > 0 ? (totalF / totalT * 100).toFixed(1) : "0.0"}%</td><td>${totalT > 0 ? (totalM / totalT * 100).toFixed(1) : "0.0"}%</td><td class="col-total">100.0%</td></tr>
      </tfoot>
    </table>`;
}

function casesDeptYearDataset(group) {
  const dataset = {};
  DEPARTMENTS.forEach(d => {
    if (group === "ADULTOS") {
      const dd = ADULTOS.deptYearSex[d];
      dataset[d] = dd ? dd.F.map((v, i) => (v || 0) + (dd.M[i] || 0)) : new Array(YEARS.length).fill(0);
    } else {
      dataset[d] = NINEZ.deptYear[d] || new Array(YEARS.length).fill(0);
    }
  });
  return dataset;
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

function combinedTypeTotals(yf, yt) {
  const totals = {};
  Object.entries(sumSeriesRange(NINEZ.diagYear, yf, yt)).forEach(([k, v]) => { totals[k] = (totals[k] || 0) + v; });
  Object.entries(sumSeriesRange(ADULTOS.siteYear, yf, yt)).forEach(([k, v]) => { totals[k] = (totals[k] || 0) + v; });
  return totals;
}

function sexTotals(depts, group) {
  let F = 0, M = 0;
  depts.forEach(d => {
    if (group !== "ADULTOS") { const n = NINEZ.deptSex[d]; if (n) { F += n.F || 0; M += n.M || 0; } }
    if (group !== "NINEZ") { const a = ADULTOS.deptSex[d]; if (a) { F += a.F || 0; M += a.M || 0; } }
  });
  return { F, M, T: F + M };
}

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
  const letalidad = totalCases > 0 ? (totalDeaths / totalCases * 100) : 0;

  const deptTotals = deptTotalsCases(yf, yt, sexo, grupo);
  const top = topEntry(deptTotals);

  const typeTotals = combinedTypeTotals(yf, yt);
  const topType = topEntry(typeTotals);

  const sexes = sexTotals(depts);
  const femalePct = sexes.T > 0 ? (sexes.F / sexes.T * 100) : 0;

  const totalNinez = sum(ninezArr);
  const totalAdultos = sum(adultosArr);
  const shareNinez = (totalNinez + totalAdultos) > 0 ? (totalNinez / (totalNinez + totalAdultos) * 100) : 0;

  document.getElementById("kpiResumen").innerHTML = [
    kpiCard(ICONS.cases, "Casos nuevos totales", fmt(totalCases), { primary: true, sub: `${labels[0]}–${labels[labels.length - 1]}` }),
    kpiCard(ICONS.deaths, "Fallecidos totales", fmt(totalDeaths)),
    kpiCard(ICONS.ratio, "Letalidad global", `${letalidad.toFixed(1)}%`, { sub: "fallecidos / casos nuevos" }),
    kpiCard(ICONS.trend, "Variación interanual", (variation === null ? "s/d" : (variation >= 0 ? "+" : "") + variation.toFixed(1) + "%"), { sub: "último año vs. anterior" }),
    kpiCard(ICONS.dept, "Departamento líder", titleCase(DEPT_LABELS[top.key] || "—"), { sub: `${fmt(top.value)} casos` }),
    kpiCard(ICONS.diag, "Tipo más frecuente", titleCase(topType.key || "—"), { sub: `${fmt(topType.value)} casos · nacional` }),
    kpiCard(ICONS.sex, "Distribución por sexo", `${femalePct.toFixed(0)}% F / ${(100 - femalePct).toFixed(0)}% M`, { sub: "histórico 2016–2025" }),
    kpiCard(ICONS.age, "Niñez vs. adultos", `${shareNinez.toFixed(0)}% / ${(100 - shareNinez).toFixed(0)}%`, { sub: "niñez · adultos" })
  ].join("");

  lineChart("chartTrendResumen", labels, [
    { name: "Casos nuevos", data: combinedCases, color: PALETTE.blue, area: true },
    { name: "Fallecidos", data: combinedDeaths, color: PALETTE.red }
  ]);

  const sexNinez = sexTotals(depts, "NINEZ");
  const sexAdultos = sexTotals(depts, "ADULTOS");

  donutChart("chartSexNinezResumen", [
    { label: "Femenino", value: sexNinez.F, color: PALETTE.female },
    { label: "Masculino", value: sexNinez.M, color: PALETTE.male }
  ]);

  donutChart("chartSexAdultosResumen", [
    { label: "Femenino", value: sexAdultos.F, color: PALETTE.female },
    { label: "Masculino", value: sexAdultos.M, color: PALETTE.male }
  ]);

  document.getElementById("sexNinezTableWrap").innerHTML = deptSexTableHTML("NINEZ", depts);
  document.getElementById("sexAdultosTableWrap").innerHTML = deptSexTableHTML("ADULTOS", depts);

  const rankSorted = Object.entries(deptTotals).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const rankMax = rankSorted.length ? rankSorted[0][1] : 0;
  document.getElementById("rankTop3Resumen").innerHTML = rankSorted.map(([d, v], i) => `
    <li class="rank-item">
      <span class="rank-badge">${i + 1}</span>
      <div class="rank-body">
        <div class="rank-top-row">
          <span class="rank-name">${titleCase(DEPT_LABELS[d])}</span>
          <span class="rank-value">${fmt(v)}</span>
        </div>
        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${rankMax > 0 ? (v / rankMax * 100) : 0}%"></div></div>
      </div>
    </li>`).join("");

  let peakIdx = 0;
  combinedCases.forEach((v, i) => { if (v > combinedCases[peakIdx]) peakIdx = i; });
  const peakYear = labels[peakIdx];

  const letalidadFirst = combinedCases[0] > 0 ? (combinedDeaths[0] / combinedCases[0] * 100) : null;
  const letalidadLast = combinedCases[combinedCases.length - 1] > 0 ? (combinedDeaths[combinedDeaths.length - 1] / combinedCases[combinedCases.length - 1] * 100) : null;
  const letalidadTrendUp = letalidadFirst !== null && letalidadLast !== null && letalidadLast > letalidadFirst;

  document.getElementById("insightsResumen").innerHTML = [
    `El departamento de <strong>${titleCase(DEPT_LABELS[top.key])}</strong> concentra el mayor número de casos nuevos en el período (${fmt(top.value)}).`,
    variation !== null ? `Los casos nuevos ${variation >= 0 ? "aumentaron" : "disminuyeron"} un ${Math.abs(variation).toFixed(1)}% respecto a la gestión anterior.` : `No hay suficientes años en el rango para calcular variación interanual.`,
    `Los adultos representan aproximadamente el ${(100 - shareNinez).toFixed(0)}% de los casos nuevos del período, frente a ${shareNinez.toFixed(0)}% en niñez y adolescencia.`,
    `${labels.length > 1 ? `El año con mayor número de casos nuevos registrados fue <strong>${peakYear}</strong> (${fmt(combinedCases[peakIdx])} casos).` : ""}`,
    letalidadFirst !== null && letalidadLast !== null ? `La letalidad (fallecidos/casos) ${letalidadTrendUp ? "aumentó" : "disminuyó"} de ${letalidadFirst.toFixed(1)}% en ${labels[0]} a ${letalidadLast.toFixed(1)}% en ${labels[labels.length - 1]}.` : "",
    `El sexo <strong>${femalePct >= 50 ? "femenino" : "masculino"}</strong> concentra el ${Math.max(femalePct, 100 - femalePct).toFixed(0)}% de los casos registrados en el histórico 2016–2025.`
  ].filter(Boolean).map(t => `<li>${t}</li>`).join("");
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
  const { yearFromIdx: yf, yearToIdx: yt, sexo } = state;
  const depts = selectedDepts();

  const diagTotals = sumSeriesRange(NINEZ.diagYear, yf, yt);
  const siteTotals = sumSeriesRange(ADULTOS.siteYear, yf, yt);
  const subNinez = sumSeriesRange(NINEZ.subsectorYear, yf, yt);

  const topDiag = topEntry(diagTotals);
  const topSite = topEntry(siteTotals);

  lineChart("chartTrendCompare", yearLabels(), [
    { name: "Niñez y adolescencia", data: ninezCasesByYearArr(depts, sexo, yf, yt), color: PALETTE.teal },
    { name: "Adultos", data: adultosCasesByYearArr(depts, sexo, yf, yt), color: PALETTE.blue }
  ]);

  document.getElementById("kpiTipos").innerHTML = [
    kpiCard(ICONS.diag, "Diagnóstico más frecuente (niñez)", titleCase(topDiag.key), { primary: true, sub: `${fmt(topDiag.value)} casos` }),
    kpiCard(ICONS.diag, "Sitio primario más frecuente (adultos)", titleCase(topSite.key), { sub: `${fmt(topSite.value)} casos` }),
    kpiCard(ICONS.cases, "Diagnósticos distintos (niñez)", Object.keys(diagTotals).length),
    kpiCard(ICONS.cases, "Sitios primarios distintos (adultos)", Object.keys(siteTotals).length)
  ].join("");

  hBarChart("chartDiagNinez", Object.entries(diagTotals).map(([k, v]) => ({ label: k, value: v, color: PALETTE.teal })));
  hBarChart("chartSiteAdultos", Object.entries(siteTotals).map(([k, v]) => ({ label: k, value: v, color: PALETTE.blue })));

  document.getElementById("diagNinezTableWrap").innerHTML = categoryYearTableHTML(NINEZ.diagYear, "Diagnóstico");
  document.getElementById("siteAdultosTableWrap").innerHTML = categoryYearTableHTML(ADULTOS.siteYear, "Sitio primario");

  stackedBarChart("chartSubsectorNinez", yearLabels(), [
    { name: "Público", data: NINEZ.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.teal },
    { name: "Seguridad social", data: NINEZ.subsectorYear["SEGURIDAD SOCIAL"].slice(yf, yt + 1), color: PALETTE.amber },
    { name: "Privado", data: NINEZ.subsectorYear.PRIVADO.slice(yf, yt + 1), color: PALETTE.indigo }
  ]);
  document.getElementById("subsectorNinezTableWrap").innerHTML = categoryYearTableHTML(NINEZ.subsectorYear, "Subsector", k => SUBSECTOR_LABELS[k] || titleCase(k));

  stackedBarChart("chartSubsectorAdultos", yearLabels(), [
    { name: "Público", data: ADULTOS.subsectorYear.PUBLICO.slice(yf, yt + 1), color: PALETTE.blue },
    { name: "Seguridad social", data: ADULTOS.subsectorYear["SEGURIDAD SOCIAL"].slice(yf, yt + 1), color: PALETTE.amber },
    { name: "Privado", data: ADULTOS.subsectorYear.PRIVADO.slice(yf, yt + 1), color: PALETTE.indigo }
  ]);
  document.getElementById("subsectorAdultosTableWrap").innerHTML = categoryYearTableHTML(ADULTOS.subsectorYear, "Subsector", k => SUBSECTOR_LABELS[k] || titleCase(k));

  const caseDatasetNinez = casesDeptYearDataset("NINEZ");
  hBarChart("chartCaseDeptNinez", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: sum(caseDatasetNinez[d] || []), color: PALETTE.teal
  })));
  document.getElementById("caseTableWrapNinez").innerHTML = deptYearTableHTML(caseDatasetNinez);

  const caseDatasetAdultos = casesDeptYearDataset("ADULTOS");
  hBarChart("chartCaseDeptAdultos", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: sum(caseDatasetAdultos[d] || []), color: PALETTE.blue
  })));
  document.getElementById("caseTableWrapAdultos").innerHTML = deptYearTableHTML(caseDatasetAdultos);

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

  const siteGroup = state.mortSiteGroup;
  const siteData = siteGroup === "ADULTOS" ? ADULTOS.deathSiteSex : NINEZ.deathDiagSex;
  const siteItems = Object.entries(siteData).map(([k, v]) => ({ label: k, a: v.F, b: v.M }));
  const siteTop = Object.entries(siteData).reduce((best, [k, v]) => (!best || v.T > best[1].T ? [k, v] : best), null);

  groupedHBarChart("chartSiteMortalidad", siteItems, {
    colorA: PALETTE.female, colorB: PALETTE.male,
    labelA: "Femenino", labelB: "Masculino",
    labelWidth: 210
  });

  hBarChart("chartDeathDeptNinez", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: sum(NINEZ.deathDeptYear[d] || []), color: PALETTE.teal
  })));
  document.getElementById("deathTableWrapNinez").innerHTML = deathTableHTML("NINEZ");

  hBarChart("chartDeathDeptAdultos", DEPARTMENTS.map(d => ({
    label: DEPT_LABELS[d], value: sum(ADULTOS.deathDeptYear[d] || []), color: PALETTE.red
  })));
  document.getElementById("deathTableWrapAdultos").innerHTML = deathTableHTML("ADULTOS");

  document.getElementById("insightsMortalidad").innerHTML = [
    `${titleCase(DEPT_LABELS[top.key])} registra el mayor número de fallecidos del período (${fmt(top.value)}).`,
    variation !== null ? `La mortalidad ${variation >= 0 ? "aumentó" : "disminuyó"} un ${Math.abs(variation).toFixed(1)}% respecto a la gestión anterior.` : "",
    `Los fallecidos por departamento y año no están desagregados por sexo en la fuente; esta vista no aplica el filtro de sexo.`,
    siteTop ? `En ${siteGroup === "ADULTOS" ? "adultos" : "niñez y adolescencia"}, ${titleCase(siteTop[0])} es el sitio primario con más fallecidos acumulados 2016–2025 (${fmt(siteTop[1].T)}).` : ""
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
  mortalidad: ["Mortalidad", "Fallecidos por año y departamento"],
  comparativo: ["Análisis comparativo", "Incidencia vs. mortalidad en adultos"]
};

const MODULE_RENDERERS = {
  resumen: renderResumen,
  geografia: renderGeografia,
  tipos: renderTipos,
  demografia: renderDemografia,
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

  document.getElementById("mortSiteToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#mortSiteToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.mortSiteGroup = chip.dataset.group;
    renderMortalidad();
  });

  document.getElementById("diagNinezViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#diagNinezViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.diagNinezView = chip.dataset.view;
    applyDiagNinezView();
  });

  document.getElementById("siteAdultosViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#siteAdultosViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.siteAdultosView = chip.dataset.view;
    applySiteAdultosView();
  });

  document.getElementById("caseViewToggleNinez").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#caseViewToggleNinez .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.caseDeptNinezView = chip.dataset.view;
    applyCaseDeptNinezView();
  });

  document.getElementById("caseViewToggleAdultos").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#caseViewToggleAdultos .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.caseDeptAdultosView = chip.dataset.view;
    applyCaseDeptAdultosView();
  });

  document.getElementById("subsectorNinezViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#subsectorNinezViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.subsectorNinezView = chip.dataset.view;
    applySubsectorNinezView();
  });

  document.getElementById("subsectorAdultosViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#subsectorAdultosViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.subsectorAdultosView = chip.dataset.view;
    applySubsectorAdultosView();
  });

  document.getElementById("deathDeptNinezViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#deathDeptNinezViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.deathDeptNinezView = chip.dataset.view;
    applyDeathDeptNinezView();
  });

  document.getElementById("deathDeptAdultosViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#deathDeptAdultosViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.deathDeptAdultosView = chip.dataset.view;
    applyDeathDeptAdultosView();
  });

  document.getElementById("sexNinezViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#sexNinezViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.sexNinezView = chip.dataset.view;
    applySexNinezView();
  });

  document.getElementById("sexAdultosViewToggle").addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    document.querySelectorAll("#sexAdultosViewToggle .chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    state.sexAdultosView = chip.dataset.view;
    applySexAdultosView();
  });
}

function applyDiagNinezView() {
  const isTable = state.diagNinezView === "table";
  document.getElementById("chartDiagNinez").hidden = isTable;
  document.getElementById("diagNinezTableWrap").hidden = !isTable;
  document.getElementById("diagNinezNote").textContent = isTable
    ? "Datos completos de la fuente 2016–2025, independiente del filtro de período."
    : "Casos nuevos del período seleccionado.";
  if (!isTable && CHART_INSTANCES.chartDiagNinez) CHART_INSTANCES.chartDiagNinez.resize();
}

function applySiteAdultosView() {
  const isTable = state.siteAdultosView === "table";
  document.getElementById("chartSiteAdultos").hidden = isTable;
  document.getElementById("siteAdultosTableWrap").hidden = !isTable;
  document.getElementById("siteAdultosNote").textContent = isTable
    ? "Datos completos de la fuente 2016–2025, independiente del filtro de período."
    : "Casos nuevos del período seleccionado.";
  if (!isTable && CHART_INSTANCES.chartSiteAdultos) CHART_INSTANCES.chartSiteAdultos.resize();
}

function applyCaseDeptNinezView() {
  const isTable = state.caseDeptNinezView === "table";
  document.getElementById("chartCaseDeptNinez").hidden = isTable;
  document.getElementById("caseTableWrapNinez").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartCaseDeptNinez) CHART_INSTANCES.chartCaseDeptNinez.resize();
}

function applyCaseDeptAdultosView() {
  const isTable = state.caseDeptAdultosView === "table";
  document.getElementById("chartCaseDeptAdultos").hidden = isTable;
  document.getElementById("caseTableWrapAdultos").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartCaseDeptAdultos) CHART_INSTANCES.chartCaseDeptAdultos.resize();
}

function applySubsectorNinezView() {
  const isTable = state.subsectorNinezView === "table";
  document.getElementById("chartSubsectorNinez").hidden = isTable;
  document.getElementById("subsectorNinezTableWrap").hidden = !isTable;
  document.getElementById("subsectorNinezNote").textContent = isTable
    ? "Datos completos de la fuente 2016–2025, independiente del filtro de período."
    : "Casos nuevos del período seleccionado.";
  if (!isTable && CHART_INSTANCES.chartSubsectorNinez) CHART_INSTANCES.chartSubsectorNinez.resize();
}

function applySubsectorAdultosView() {
  const isTable = state.subsectorAdultosView === "table";
  document.getElementById("chartSubsectorAdultos").hidden = isTable;
  document.getElementById("subsectorAdultosTableWrap").hidden = !isTable;
  document.getElementById("subsectorAdultosNote").textContent = isTable
    ? "Datos completos de la fuente 2016–2025, independiente del filtro de período."
    : "Casos nuevos del período seleccionado.";
  if (!isTable && CHART_INSTANCES.chartSubsectorAdultos) CHART_INSTANCES.chartSubsectorAdultos.resize();
}

function applyDeathDeptNinezView() {
  const isTable = state.deathDeptNinezView === "table";
  document.getElementById("chartDeathDeptNinez").hidden = isTable;
  document.getElementById("deathTableWrapNinez").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartDeathDeptNinez) CHART_INSTANCES.chartDeathDeptNinez.resize();
}

function applyDeathDeptAdultosView() {
  const isTable = state.deathDeptAdultosView === "table";
  document.getElementById("chartDeathDeptAdultos").hidden = isTable;
  document.getElementById("deathTableWrapAdultos").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartDeathDeptAdultos) CHART_INSTANCES.chartDeathDeptAdultos.resize();
}

function applySexNinezView() {
  const isTable = state.sexNinezView === "table";
  document.getElementById("chartSexNinezResumen").hidden = isTable;
  document.getElementById("sexNinezTableWrap").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartSexNinezResumen) CHART_INSTANCES.chartSexNinezResumen.resize();
}

function applySexAdultosView() {
  const isTable = state.sexAdultosView === "table";
  document.getElementById("chartSexAdultosResumen").hidden = isTable;
  document.getElementById("sexAdultosTableWrap").hidden = !isTable;
  if (!isTable && CHART_INSTANCES.chartSexAdultosResumen) CHART_INSTANCES.chartSexAdultosResumen.resize();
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
