/* ============================================================
   MOTOR DE GRÁFICOS — Apache ECharts + Leaflet
   ============================================================ */

const CHART_INSTANCES = {};

function fmt(n) {
  return Math.round(n).toLocaleString("es-BO");
}

function currentTextColor() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "#cbd5e1" : "#334155";
}
function currentAxisColor() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "#7e92ad" : "#94a3b8";
}
function currentGridColor() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "#1e2a40" : "#eef2f6";
}
function currentTooltipBg() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "#121b2e" : "#ffffff";
}

function getChart(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return null;
  if (!CHART_INSTANCES[containerId]) {
    CHART_INSTANCES[containerId] = echarts.init(el, null, { renderer: "svg" });
  }
  return CHART_INSTANCES[containerId];
}

function baseTooltip() {
  return {
    backgroundColor: currentTooltipBg(),
    borderColor: currentGridColor(),
    borderWidth: 1,
    textStyle: { color: currentTextColor(), fontSize: 12.5 },
    extraCssText: "box-shadow:0 6px 20px -8px rgba(15,23,42,.25); border-radius:10px; padding:10px 12px;"
  };
}

/* --------------------------- Línea multi-serie --------------------------- */
function lineChart(containerId, categories, series, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const axisColor = currentAxisColor();
  const textColor = currentTextColor();
  const gridColor = currentGridColor();

  chart.setOption({
    animationDuration: 400,
    color: series.map(s => s.color),
    grid: { left: 46, right: 18, top: series.length > 1 ? 36 : 16, bottom: 30 },
    legend: series.length > 1 ? {
      top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: textColor, fontSize: 12 }
    } : undefined,
    tooltip: { trigger: "axis", ...baseTooltip(), valueFormatter: v => fmt(v) + (opts.unit || "") },
    xAxis: {
      type: "category", data: categories, boundaryGap: false,
      axisLine: { lineStyle: { color: gridColor } },
      axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 11.5 }
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: gridColor } },
      axisLabel: { color: axisColor, fontSize: 11, formatter: v => fmt(v) }
    },
    series: series.map(s => ({
      name: s.name, data: s.data, type: "line", smooth: 0.25,
      symbol: "circle", symbolSize: 7,
      lineStyle: { width: 3, color: s.color },
      itemStyle: { color: s.color, borderWidth: 2, borderColor: "#fff" },
      areaStyle: s.area ? { opacity: 0.1, color: s.color } : undefined
    }))
  }, true);
  chart.resize();
}

/* --------------------------- Barras horizontales --------------------------- */
function hBarChart(containerId, items, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const textColor = currentTextColor();
  const gridColor = currentGridColor();
  const sorted = [...items].sort((a, b) => a.value - b.value);

  chart.setOption({
    animationDuration: 400,
    grid: { left: opts.labelWidth || 150, right: 60, top: 10, bottom: 10 },
    tooltip: { trigger: "item", ...baseTooltip(), formatter: p => `${p.name}: <b>${fmt(p.value)}${opts.unit || ""}</b>` },
    xAxis: { type: "value", show: false },
    yAxis: {
      type: "category",
      data: sorted.map(d => titleCaseLabel(d.label)),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 12, fontWeight: 600, width: (opts.labelWidth || 150) - 14, overflow: "truncate", ellipsis: "…" }
    },
    series: [{
      type: "bar", data: sorted.map(d => ({ value: d.value, itemStyle: { color: d.color || opts.color || "#04685a", borderRadius: [0, 4, 4, 0] } })),
      barWidth: "60%",
      label: { show: true, position: "right", color: textColor, fontWeight: 700, fontSize: 12, formatter: p => fmt(p.value) + (opts.unit || "") }
    }]
  }, true);
  chart.resize();
}

function titleCaseLabel(s) {
  if (!s) return s;
  if (s === s.toUpperCase() && s.length > 3) {
    return s.toLocaleLowerCase("es").split(" ").map(w => w ? w.charAt(0).toLocaleUpperCase("es") + w.slice(1) : w).join(" ");
  }
  return s;
}

/* --------------------------- Barras apiladas --------------------------- */
function stackedBarChart(containerId, categories, series, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const textColor = currentTextColor();
  const gridColor = currentGridColor();

  chart.setOption({
    animationDuration: 400,
    color: series.map(s => s.color),
    grid: { left: 46, right: 18, top: 36, bottom: 30 },
    legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: textColor, fontSize: 12 } },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...baseTooltip(), valueFormatter: v => fmt(v) },
    xAxis: {
      type: "category", data: categories,
      axisLine: { lineStyle: { color: gridColor } }, axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 11.5 }
    },
    yAxis: {
      type: "value",
      splitLine: { lineStyle: { color: gridColor } },
      axisLabel: { color: currentAxisColor(), fontSize: 11, formatter: v => fmt(v) }
    },
    series: series.map(s => ({
      name: s.name, data: s.data, type: "bar", stack: "total",
      itemStyle: { color: s.color },
      barMaxWidth: 36
    }))
  }, true);
  chart.resize();
}

/* --------------------------- Barras agrupadas (comparativo) --------------------------- */
function groupedHBarChart(containerId, items, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const textColor = currentTextColor();
  const gridColor = currentGridColor();
  const sorted = [...items].sort((a, b) => a.a - b.a);

  chart.setOption({
    animationDuration: 400,
    color: [opts.colorA || "#04685a", opts.colorB || "#dc2626"],
    grid: { left: opts.labelWidth || 150, right: 60, top: 36, bottom: 10 },
    legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: textColor, fontSize: 12 }, data: [opts.labelA || "A", opts.labelB || "B"] },
    tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, ...baseTooltip(), valueFormatter: v => fmt(v) },
    xAxis: { type: "value", axisLabel: { color: currentAxisColor(), fontSize: 11, formatter: v => fmt(v) }, splitLine: { lineStyle: { color: gridColor } } },
    yAxis: {
      type: "category", data: sorted.map(d => titleCaseLabel(d.label)),
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 12, fontWeight: 600, width: (opts.labelWidth || 150) - 14, overflow: "truncate", ellipsis: "…" }
    },
    series: [
      { name: opts.labelA || "A", type: "bar", data: sorted.map(d => d.a), barMaxWidth: 14 },
      { name: opts.labelB || "B", type: "bar", data: sorted.map(d => d.b), barMaxWidth: 14 }
    ]
  }, true);
  chart.resize();
}

/* --------------------------- Pirámide poblacional --------------------------- */
function pyramidChart(containerId, ageLabels, femaleValues, maleValues, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const textColor = currentTextColor();
  const gridColor = currentGridColor();
  const maxVal = Math.max(...femaleValues, ...maleValues);

  chart.setOption({
    animationDuration: 400,
    color: ["#ec4899", "#0ea5e9"],
    grid: { left: 90, right: 90, top: 36, bottom: 24 },
    legend: { top: 0, right: 0, itemWidth: 10, itemHeight: 10, textStyle: { color: textColor, fontSize: 12 }, data: ["Femenino", "Masculino"] },
    tooltip: {
      trigger: "axis", axisPointer: { type: "shadow" }, ...baseTooltip(),
      formatter: params => {
        const age = params[0].name;
        const rows = params.map(p => `${p.marker} ${p.seriesName}: <b>${fmt(Math.abs(p.value))}</b>`).join("<br>");
        return `${age}<br>${rows}`;
      }
    },
    xAxis: {
      type: "value",
      axisLabel: { color: currentAxisColor(), fontSize: 11, formatter: v => fmt(Math.abs(v)) },
      splitLine: { lineStyle: { color: gridColor } },
      min: -maxVal * 1.05, max: maxVal * 1.05
    },
    yAxis: {
      type: "category", data: ageLabels,
      axisLine: { show: false }, axisTick: { show: false },
      axisLabel: { color: textColor, fontSize: 12, fontWeight: 600 }
    },
    series: [
      { name: "Femenino", type: "bar", stack: "p", data: femaleValues.map(v => -v), barMaxWidth: 22 },
      { name: "Masculino", type: "bar", stack: "p", data: maleValues, barMaxWidth: 22 }
    ]
  }, true);
  chart.resize();
}

/* --------------------------- Dona de participación --------------------------- */
function donutChart(containerId, items, opts = {}) {
  const chart = getChart(containerId);
  if (!chart) return;
  const textColor = currentTextColor();
  const total = items.reduce((a, b) => a + b.value, 0);

  chart.setOption({
    animationDuration: 400,
    color: items.map(d => d.color),
    tooltip: { trigger: "item", ...baseTooltip(), formatter: p => `${p.name}: <b>${fmt(p.value)}</b> (${p.percent}%)` },
    legend: { bottom: 0, left: "center", textStyle: { color: textColor, fontSize: 12 } },
    series: [{
      type: "pie", radius: ["48%", "72%"], center: ["50%", "44%"],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: currentTooltipBg(), borderWidth: 2 },
      label: {
        show: true, position: "center",
        formatter: () => `{a|${fmt(total)}}\n{b|total}`,
        rich: { a: { fontSize: 22, fontWeight: 800, color: textColor, lineHeight: 26 }, b: { fontSize: 11.5, color: currentAxisColor() } }
      },
      data: items.map(d => ({ name: titleCaseLabel(d.label), value: d.value }))
    }]
  }, true);
  chart.resize();
}

function resizeAllCharts() {
  Object.values(CHART_INSTANCES).forEach(c => c && c.resize());
}

window.addEventListener("resize", () => resizeAllCharts());
