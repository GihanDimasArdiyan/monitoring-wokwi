import { SENSOR_LIMITS } from "./config.js";

const SVG_NS = "http://www.w3.org/2000/svg";

function createSvgNode(tag, attrs) {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

/**
 * Render grafik batang vertikal bergaya Boltshift lengkap dengan tooltip aktif
 */
export function renderBarChart(container, state, onSelectBar) {
  if (!container) return;

  const { history, chartMetric, selectedBarIndex } = state;
  const maxVal = chartMetric === "suhu" ? 50 : 100;
  const yTicks =
    chartMetric === "suhu"
      ? ["50°", "40°", "30°", "20°", "10°", "0°"]
      : ["100%", "80%", "60%", "40%", "20%", "0%"];

  const activeIdx =
    history.length === 0
      ? -1
      : selectedBarIndex !== null && selectedBarIndex < history.length
        ? selectedBarIndex
        : history.length - 1;

  container.replaceChildren();

  // Tooltip melayang di atas grafik saat ada sampel aktif
  if (activeIdx >= 0) {
    const sample = history[activeIdx];
    const tooltip = document.createElement("div");
    tooltip.className =
      "absolute top-0 left-1/2 -translate-x-1/2 z-10 bg-white border border-slate-200/80 shadow-lg shadow-slate-900/5 rounded-2xl px-4 py-2.5 flex items-center gap-4 text-xs";

    tooltip.innerHTML = `
      <div>
        <p class="font-bold text-slate-900 font-mono">${sample.time}</p>
        <p class="text-[11px] text-slate-400">Sampel #${activeIdx + 1}</p>
      </div>
      <div class="h-7 w-px bg-slate-200"></div>
      <div class="space-y-0.5">
        <p class="flex items-center gap-1.5 text-slate-500">
          <span class="w-2 h-2 rounded-full bg-blue-600"></span>
          Suhu: <strong class="text-slate-900 font-mono">${sample.suhu.toFixed(1)} °C</strong>
        </p>
        <p class="flex items-center gap-1.5 text-slate-500">
          <span class="w-2 h-2 rounded-full bg-sky-400"></span>
          Kelembaban: <strong class="text-slate-900 font-mono">${sample.kelembaban.toFixed(1)} %</strong>
        </p>
      </div>
    `;
    container.appendChild(tooltip);
  } else {
    const emptyHint = document.createElement("div");
    emptyHint.className =
      "absolute top-1 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium whitespace-nowrap";
    emptyHint.textContent = "Jalankan Wokwi untuk mengisi grafik sensor...";
    container.appendChild(emptyHint);
  }

  // Wrapper sumbu Y + 8 kolom batang
  const chartRow = document.createElement("div");
  chartRow.className = "flex items-end gap-3 h-52";

  const yAxis = document.createElement("div");
  yAxis.className =
    "flex flex-col justify-between h-44 text-[11px] font-medium text-slate-400 pr-1 select-none pb-1";
  yTicks.forEach((tick) => {
    const span = document.createElement("span");
    span.textContent = tick;
    yAxis.appendChild(span);
  });
  chartRow.appendChild(yAxis);

  const barsGrid = document.createElement("div");
  barsGrid.className = "flex-1 grid grid-cols-8 gap-2 sm:gap-3 items-end h-52";

  for (let i = 0; i < SENSOR_LIMITS.chartSlots; i++) {
    const item = history[i] || null;
    const isActive = i === activeIdx;
    const col = document.createElement("div");
    col.className = "flex flex-col items-center gap-2 h-full justify-end";

    // Trek batang vertikal
    const trackBtn = document.createElement("button");
    trackBtn.type = "button";
    trackBtn.disabled = !item;
    trackBtn.className =
      "relative w-full h-44 rounded-xl bg-slate-100/90 flex items-end overflow-visible transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 " +
      (item ? "cursor-pointer hover:bg-slate-200/70" : "cursor-default");

    if (item) {
      const value = chartMetric === "suhu" ? item.suhu : item.kelembaban;
      const pct = Math.max(12, Math.min(100, (value / maxVal) * 100));

      const fill = document.createElement("div");
      fill.style.height = `${pct.toFixed(1)}%`;
      fill.className =
        "relative w-full rounded-xl transition-all duration-300 " +
        (isActive
          ? "bar-active-striped shadow-sm shadow-blue-500/20"
          : "bg-slate-200/90");

      if (isActive) {
        const dot = document.createElement("span");
        dot.className =
          "absolute -top-1.5 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-blue-600 border-2 border-white shadow";
        fill.appendChild(dot);
      }

      trackBtn.setAttribute("aria-label", `Sampel ${item.time}: ${value}`);
      trackBtn.addEventListener("click", () => onSelectBar(i));
      trackBtn.appendChild(fill);
    }

    const label = document.createElement("span");
    label.className =
      "text-[10px] sm:text-[11px] font-mono " +
      (isActive ? "font-bold text-slate-900" : "text-slate-400");
    label.textContent = item ? item.time.slice(3, 8) : `--:--`;

    col.appendChild(trackBtn);
    col.appendChild(label);
    barsGrid.appendChild(col);
  }

  chartRow.appendChild(barsGrid);
  container.appendChild(chartRow);
}

/**
 * Render segmented semi-circle arc gauge (14 balok biru melengkung)
 */
export function renderSemiGauge(svgEl, percentValue) {
  if (!svgEl) return;
  svgEl.replaceChildren();

  const totalSegments = 14;
  const cx = 130;
  const cy = 132;
  const radius = 96;
  const startDeg = -84;
  const endDeg = 84;
  const stepDeg = (endDeg - startDeg) / (totalSegments - 1);

  const safePercent =
    percentValue !== null && Number.isFinite(percentValue)
      ? Math.max(0, Math.min(100, percentValue))
      : 0;
  const filledCount = Math.round((safePercent / 100) * totalSegments);

  for (let i = 0; i < totalSegments; i++) {
    const deg = startDeg + i * stepDeg;
    const rad = ((deg - 90) * Math.PI) / 180;
    const x = cx + radius * Math.cos(rad);
    const y = cy + radius * Math.sin(rad);

    const isFilled = i < filledCount;
    const fill = isFilled
      ? i < filledCount - 2
        ? "#2563EB"
        : "#3B82F6"
      : "#DBEAFE";

    const rect = createSvgNode("rect", {
      x: -6.5,
      y: -17,
      width: 13,
      height: 34,
      rx: 4.5,
      fill,
      transform: `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${deg.toFixed(1)})`,
    });

    svgEl.appendChild(rect);
  }
}
