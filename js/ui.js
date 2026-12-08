import { MQTT_CONFIG, PAGE_META, TOPIC_PREFIX } from "./config.js";
import { renderBarChart, renderSemiGauge } from "./charts.js";

const dom = {
  headerTopic: document.getElementById("header-topic"),
  pageTitle: document.getElementById("page-title"),
  pageSubtitle: document.getElementById("page-subtitle"),
  globalError: document.getElementById("global-error"),
  globalErrorText: document.getElementById("global-error-text"),
  mqttBadge: document.getElementById("mqtt-badge"),
  mqttDot: document.getElementById("mqtt-dot"),
  mqttLabel: document.getElementById("mqtt-label"),
  btnPause: document.getElementById("btn-pause"),
  pauseDot: document.getElementById("pause-dot"),
  pauseLabel: document.getElementById("pause-label"),
  btnExport: document.getElementById("btn-export"),
  btnQuickLed: document.getElementById("btn-quick-led"),
  quickLedLabel: document.getElementById("quick-led-label"),
  pages: {
    home: document.getElementById("page-home"),
    led: document.getElementById("page-led"),
    monitoring: document.getElementById("page-monitoring"),
  },
  navs: {
    home: document.getElementById("nav-home"),
    led: document.getElementById("nav-led"),
    monitoring: document.getElementById("nav-monitoring"),
  },
  // KPI Home
  kpiSuhu: document.getElementById("kpi-suhu"),
  kpiSuhuBadge: document.getElementById("kpi-suhu-badge"),
  kpiSuhuSub: document.getElementById("kpi-suhu-sub"),
  kpiHum: document.getElementById("kpi-hum"),
  kpiHumBadge: document.getElementById("kpi-hum-badge"),
  kpiLed: document.getElementById("kpi-led"),
  kpiLedBadge: document.getElementById("kpi-led-badge"),
  kpiSamples: document.getElementById("kpi-samples"),
  kpiUpdated: document.getElementById("kpi-updated"),
  // Charts & Gauge
  homeBarChart: document.getElementById("home-bar-chart"),
  homeGaugeSvg: document.getElementById("home-gauge-svg"),
  homeGaugeVal: document.getElementById("home-gauge-val"),
  gaugeMaxTemp: document.getElementById("gauge-max-temp"),
  gaugeLedVal: document.getElementById("gauge-led-val"),
  // Logs
  logSearch: document.getElementById("log-search"),
  btnClearLogs: document.getElementById("btn-clear-logs"),
  logTableBody: document.getElementById("log-table-body"),
  // Halaman Kontrol LED
  ledRing: document.getElementById("led-ring"),
  ledCore: document.getElementById("led-core"),
  btnToggleLed: document.getElementById("btn-toggle-led"),
  ledStatusText: document.getElementById("led-status-text"),
  ledOfflineHint: document.getElementById("led-offline-hint"),
  ledTopicSet: document.getElementById("led-topic-set"),
  ledToggleCount: document.getElementById("led-toggle-count"),
  ledHistoryList: document.getElementById("led-history-list"),
  // Halaman Monitoring
  monSuhu: document.getElementById("mon-suhu"),
  monSuhuRange: document.getElementById("mon-suhu-range"),
  monHum: document.getElementById("mon-hum"),
  monHumRange: document.getElementById("mon-hum-range"),
  monUpdated: document.getElementById("mon-updated"),
  monBarChart: document.getElementById("mon-bar-chart"),
  monGaugeSvg: document.getElementById("mon-gauge-svg"),
  monGaugeVal: document.getElementById("mon-gauge-val"),
};

export function initStaticLabels() {
  dom.headerTopic.textContent = TOPIC_PREFIX;
  dom.ledTopicSet.textContent = MQTT_CONFIG.topics.ledSet;
}

export function bindUiEvents(handlers) {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.addEventListener("click", () => handlers.onNavigate(el.dataset.nav));
  });

  document.querySelectorAll("[data-metric]").forEach((btn) => {
    btn.addEventListener("click", () =>
      handlers.onMetricChange(btn.dataset.metric),
    );
  });

  dom.btnToggleLed.addEventListener("click", handlers.onToggleLed);
  dom.btnQuickLed.addEventListener("click", handlers.onToggleLed);
  dom.btnPause.addEventListener("click", handlers.onTogglePause);
  dom.btnClearLogs.addEventListener("click", handlers.onClearLogs);
  dom.btnExport.addEventListener("click", handlers.onExportCsv);
  dom.logSearch.addEventListener("input", (e) =>
    handlers.onSearch(e.target.value),
  );
}

function renderLogsTable(logs, query) {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? logs.filter((item) =>
        `${item.time} ${item.source} ${item.suhu} ${item.kelembaban} ${item.led} ${item.condition}`
          .toLowerCase()
          .includes(q),
      )
    : logs;

  dom.logTableBody.replaceChildren();

  if (filtered.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.className = "py-8 text-center text-slate-400 text-xs";
    td.textContent = q
      ? "Tidak ada log yang cocok dengan kata kunci pencarian."
      : "Belum ada data masuk. Klik Start Simulation di Wokwi untuk mulai merekam telemetri.";
    tr.appendChild(td);
    dom.logTableBody.appendChild(tr);
    return;
  }

  filtered.slice(0, 10).forEach((row) => {
    const tr = document.createElement("tr");
    tr.className = "hover:bg-slate-50/80 transition";

    const badgeTone =
      row.condition === "Panas"
        ? "bg-rose-50 text-rose-700"
        : row.condition === "LED Aktif"
          ? "bg-blue-50 text-blue-700"
          : "bg-emerald-50 text-emerald-700";

    const cells = [
      { text: row.time, cls: "font-mono text-slate-600" },
      { text: row.source, cls: "font-semibold text-slate-900" },
      { text: row.suhu, cls: "font-mono text-slate-700" },
      { text: row.kelembaban, cls: "font-mono text-slate-700" },
      { text: row.led, cls: "font-semibold text-slate-800" },
    ];

    cells.forEach(({ text, cls }) => {
      const td = document.createElement("td");
      td.className = `py-3 px-3 ${cls}`;
      td.textContent = text;
      tr.appendChild(td);
    });

    const tdCond = document.createElement("td");
    tdCond.className = "py-3 px-3";
    const badge = document.createElement("span");
    badge.className = `inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeTone}`;
    badge.textContent = row.condition;
    tdCond.appendChild(badge);
    tr.appendChild(tdCond);

    dom.logTableBody.appendChild(tr);
  });
}

function renderLedHistory(logs) {
  const ledLogs = logs
    .filter((item) => item.source === "Kontrol LED")
    .slice(0, 5);
  dom.ledHistoryList.replaceChildren();

  if (ledLogs.length === 0) {
    const li = document.createElement("li");
    li.className = "text-slate-400 py-2";
    li.textContent = "Belum ada perintah ON / OFF yang dikirim.";
    dom.ledHistoryList.appendChild(li);
    return;
  }

  ledLogs.forEach((item) => {
    const li = document.createElement("li");
    li.className =
      "flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 border border-slate-100";

    const timeSpan = document.createElement("span");
    timeSpan.className = "font-mono text-slate-500";
    timeSpan.textContent = item.time;

    const statusSpan = document.createElement("span");
    statusSpan.className =
      item.led === "On"
        ? "font-semibold text-blue-600"
        : "font-semibold text-slate-700";
    statusSpan.textContent = `LED → ${item.led}`;

    li.append(timeSpan, statusSpan);
    dom.ledHistoryList.appendChild(li);
  });
}

export function exportLogsToCsv(logs) {
  if (logs.length === 0) return;

  const header = [
    "Waktu",
    "Sumber",
    "Suhu",
    "Kelembaban",
    "Status LED",
    "Kondisi",
  ];
  const rows = logs.map((r) => [
    r.time,
    r.source,
    r.suhu,
    r.kelembaban,
    r.led,
    r.condition,
  ]);
  const csvContent = [header, ...rows]
    .map((cols) =>
      cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","),
    )
    .join("\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `log-web-iot-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function renderUi(state, onSelectBar) {
  // 1. Navigasi halaman & judul
  const meta = PAGE_META[state.page] || PAGE_META.home;
  dom.pageTitle.textContent = meta.title;
  dom.pageSubtitle.textContent = meta.subtitle;

  Object.keys(dom.pages).forEach((key) => {
    const isActive = key === state.page;
    dom.pages[key].classList.toggle("hidden", !isActive);
    dom.navs[key].classList.toggle("is-active", isActive);
    if (isActive) {
      dom.navs[key].setAttribute("aria-current", "page");
    } else {
      dom.navs[key].removeAttribute("aria-current");
    }
  });

  // Switcher metrik aktif
  document.querySelectorAll("[data-metric]").forEach((btn) => {
    btn.classList.toggle(
      "active-metric",
      btn.dataset.metric === state.chartMetric,
    );
  });

  // 2. Error banner & status MQTT
  dom.globalError.classList.toggle("hidden", !state.errorMessage);
  dom.globalErrorText.textContent = state.errorMessage;

  const connected = state.mqttStatus === "connected";
  dom.btnToggleLed.disabled = !connected;
  dom.btnQuickLed.disabled = !connected;
  dom.ledOfflineHint.classList.toggle("hidden", connected);

  if (state.mqttStatus === "connected") {
    dom.mqttBadge.className =
      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200";
    dom.mqttDot.className = "w-2 h-2 rounded-full bg-emerald-500";
    dom.mqttLabel.textContent = "MQTT Online";
  } else if (state.mqttStatus === "connecting") {
    dom.mqttBadge.className =
      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200";
    dom.mqttDot.className = "w-2 h-2 rounded-full bg-amber-500 animate-pulse";
    dom.mqttLabel.textContent = "Menghubungkan";
  } else {
    dom.mqttBadge.className =
      "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border bg-rose-50 text-rose-700 border-rose-200";
    dom.mqttDot.className = "w-2 h-2 rounded-full bg-rose-500";
    dom.mqttLabel.textContent = "Terputus";
  }

  // 3. Tombol jeda stream
  dom.pauseLabel.textContent = state.isPaused ? "Stream Dijeda" : "Live Stream";
  dom.pauseDot.className = state.isPaused
    ? "w-2 h-2 rounded-full bg-amber-500"
    : "w-2 h-2 rounded-full bg-emerald-500 animate-pulse";

  // 4. Status LED di seluruh halaman
  const ledLabel = state.ledOn ? "On" : "Off";
  dom.btnToggleLed.setAttribute("aria-pressed", String(state.ledOn));
  dom.btnQuickLed.setAttribute("aria-pressed", String(state.ledOn));
  dom.quickLedLabel.textContent = `LED: ${ledLabel.toUpperCase()}`;
  dom.kpiLed.textContent = ledLabel;
  dom.gaugeLedVal.textContent = ledLabel;
  dom.ledStatusText.textContent = ledLabel;
  dom.ledToggleCount.textContent = `${state.ledToggleCount}x`;

  dom.kpiLedBadge.textContent = state.ledOn ? "Aktif" : "Mati";
  dom.kpiLedBadge.className = state.ledOn
    ? "px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700"
    : "px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-600";

  dom.ledStatusText.className = state.ledOn
    ? "font-bold text-blue-600"
    : "font-bold text-slate-900";
  dom.ledRing.className = state.ledOn
    ? "mt-8 w-28 h-28 rounded-full flex items-center justify-center border transition-all duration-300 bg-blue-50 border-blue-200 shadow-lg shadow-blue-500/20"
    : "mt-8 w-28 h-28 rounded-full flex items-center justify-center border transition-all duration-300 bg-slate-100 border-slate-200";
  dom.ledCore.className = state.ledOn
    ? "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 bg-gradient-to-br from-[#2563EB] to-[#60A5FA] text-white ring-4 ring-blue-200"
    : "w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 bg-slate-400 text-white";
  dom.btnToggleLed.className = state.ledOn
    ? "mt-7 w-full sm:w-64 px-7 py-3.5 rounded-full font-semibold text-base tracking-wide transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 bg-gradient-to-r from-[#2563EB] to-[#3B82F6] hover:from-[#1D4ED8] hover:to-[#2563EB] text-white shadow-md shadow-blue-500/25"
    : "mt-7 w-full sm:w-64 px-7 py-3.5 rounded-full font-semibold text-base tracking-wide transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-600 bg-slate-900 hover:bg-slate-800 text-white shadow-sm";

  // 5. Pembacaan Sensor & Statistik
  const hasData = state.suhu !== null && state.kelembaban !== null;
  dom.kpiSuhu.textContent = hasData ? state.suhu.toFixed(1) : "--";
  dom.kpiHum.textContent = hasData ? state.kelembaban.toFixed(1) : "--";
  dom.kpiSamples.textContent = String(state.totalSamples);
  dom.kpiUpdated.textContent = `Update: ${state.updatedAt}`;

  dom.monSuhu.textContent = hasData ? state.suhu.toFixed(1) : "--";
  dom.monHum.textContent = hasData ? state.kelembaban.toFixed(1) : "--";
  dom.monUpdated.textContent = hasData
    ? `Pembaruan terakhir: ${state.updatedAt}`
    : "Menunggu data dari Wokwi...";

  dom.homeGaugeVal.textContent = hasData
    ? `${state.kelembaban.toFixed(1)}%`
    : "--%";
  dom.monGaugeVal.textContent = hasData
    ? `${state.kelembaban.toFixed(1)}%`
    : "--%";

  if (state.history.length > 0) {
    const temps = state.history.map((d) => d.suhu);
    const hums = state.history.map((d) => d.kelembaban);
    const avgTemp = temps.reduce((a, b) => a + b, 0) / temps.length;
    const minTemp = Math.min(...temps);
    const maxTemp = Math.max(...temps);
    const minHum = Math.min(...hums);
    const maxHum = Math.max(...hums);

    dom.kpiSuhuSub.textContent = `Rata-rata: ${avgTemp.toFixed(1)} °C`;
    dom.kpiSuhuBadge.textContent =
      state.suhu >= 32 ? "Tinggi" : state.suhu <= 20 ? "Sejuk" : "Normal";
    dom.kpiHumBadge.textContent =
      state.kelembaban >= 40 && state.kelembaban <= 70
        ? "Optimal"
        : "Perhatian";
    dom.gaugeMaxTemp.textContent = `${maxTemp.toFixed(1)}°C`;
    dom.monSuhuRange.textContent = `Min: ${minTemp.toFixed(1)} °C • Maks: ${maxTemp.toFixed(1)} °C`;
    dom.monHumRange.textContent = `Min: ${minHum.toFixed(1)} % • Maks: ${maxHum.toFixed(1)} %`;
  } else {
    dom.kpiSuhuSub.textContent = "Rata-rata: -- °C";
    dom.gaugeMaxTemp.textContent = "--°C";
    dom.monSuhuRange.textContent = "Min: -- °C • Maks: -- °C";
    dom.monHumRange.textContent = "Min: -- % • Maks: -- %";
  }

  // 6. Render Grafik & Gauge hanya untuk halaman yang sedang terbuka
  if (state.page === "home") {
    renderBarChart(dom.homeBarChart, state, onSelectBar);
    renderSemiGauge(dom.homeGaugeSvg, state.kelembaban);
    renderLogsTable(state.logs, state.searchQuery);
  } else if (state.page === "monitoring") {
    renderBarChart(dom.monBarChart, state, onSelectBar);
    renderSemiGauge(dom.monGaugeSvg, state.kelembaban);
  } else if (state.page === "led") {
    renderLedHistory(state.logs);
  }
}
