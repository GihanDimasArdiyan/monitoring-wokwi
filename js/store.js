const initialState = {
  page: "home", // 'home' | 'led' | 'monitoring'
  chartMetric: "suhu", // 'suhu' | 'kelembaban'
  selectedBarIndex: null,
  searchQuery: "",
  mqttStatus: "connecting", // 'connecting' | 'connected' | 'disconnected'
  errorMessage: "",
  isPaused: false,
  ledOn: false,
  ledToggleCount: 0,
  suhu: null,
  kelembaban: null,
  updatedAt: "--:--:--",
  totalSamples: 0,
  history: [], // 8 sampel terakhir untuk grafik batang
  logs: [], // Riwayat tabel log aktivitas & sensor
};

let state = { ...initialState };
const listeners = new Set();

export const store = {
  getState() {
    return state;
  },

  setState(updater) {
    const patch = typeof updater === "function" ? updater(state) : updater;
    state = { ...state, ...patch };
    listeners.forEach((fn) => fn(state));
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
