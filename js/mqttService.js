import { MQTT_CONFIG, SENSOR_LIMITS } from "./config.js";
import { store } from "./store.js";

let client = null;

function classifyCondition(suhu) {
  if (suhu >= 32) return "Panas";
  if (suhu <= 20) return "Sejuk";
  return "Normal";
}

function handleSensorPayload(rawPayload) {
  if (store.getState().isPaused) return;

  try {
    const parsed = JSON.parse(rawPayload);
    const suhu = Number(parsed.suhu);
    const kelembaban = Number(parsed.kelembaban);

    if (!Number.isFinite(suhu) || !Number.isFinite(kelembaban)) return;
    if (suhu < SENSOR_LIMITS.minTemp || suhu > SENSOR_LIMITS.maxTemp) return;
    if (kelembaban < SENSOR_LIMITS.minHum || kelembaban > SENSOR_LIMITS.maxHum)
      return;

    const now = new Date().toLocaleTimeString("id-ID", { hour12: false });
    const cleanSuhu = Number(suhu.toFixed(1));
    const cleanHum = Number(kelembaban.toFixed(1));

    store.setState((prev) => {
      const nextHistory = [
        ...prev.history.slice(-(SENSOR_LIMITS.chartSlots - 1)),
        { time: now, suhu: cleanSuhu, kelembaban: cleanHum },
      ];

      const logEntry = {
        time: now,
        source: "DHT22 Wokwi",
        suhu: `${cleanSuhu.toFixed(1)} °C`,
        kelembaban: `${cleanHum.toFixed(1)} %`,
        led: prev.ledOn ? "On" : "Off",
        condition: classifyCondition(cleanSuhu),
      };

      return {
        suhu: cleanSuhu,
        kelembaban: cleanHum,
        updatedAt: now,
        totalSamples: prev.totalSamples + 1,
        history: nextHistory,
        selectedBarIndex: nextHistory.length - 1,
        logs: [logEntry, ...prev.logs].slice(0, SENSOR_LIMITS.maxLogs),
      };
    });
  } catch {
    console.warn("[MQTT] Payload sensor bukan JSON valid:", rawPayload);
  }
}

export function initMqtt() {
  if (typeof window.mqtt === "undefined") {
    store.setState({
      mqttStatus: "disconnected",
      errorMessage:
        "Library mqtt.js gagal dimuat. Periksa koneksi internet Anda lalu muat ulang halaman.",
    });
    return;
  }

  const clientId = `voltshift-${Math.random().toString(16).slice(2, 10)}`;

  client = window.mqtt.connect(MQTT_CONFIG.brokerUrl, {
    clientId,
    clean: true,
    reconnectPeriod: MQTT_CONFIG.reconnectPeriod,
    connectTimeout: MQTT_CONFIG.connectTimeout,
  });

  client.on("connect", () => {
    store.setState({ mqttStatus: "connected", errorMessage: "" });
    const topics = [MQTT_CONFIG.topics.sensor, MQTT_CONFIG.topics.ledState];
    client.subscribe(topics, (err) => {
      if (err) {
        store.setState({ errorMessage: "Gagal berlangganan topik MQTT." });
      } else {
        console.log("[MQTT] Subscribe:", topics);
      }
    });
  });

  client.on("reconnect", () => store.setState({ mqttStatus: "connecting" }));
  client.on("offline", () => store.setState({ mqttStatus: "disconnected" }));
  client.on("close", () => store.setState({ mqttStatus: "disconnected" }));
  client.on("error", (err) => {
    console.error("[MQTT] Error:", err);
    store.setState({
      mqttStatus: "disconnected",
      errorMessage:
        "Koneksi ke broker MQTT terputus. Mencoba menyambungkan ulang...",
    });
  });

  client.on("message", (topic, buffer) => {
    const message = buffer.toString().trim();
    console.log("[MQTT] Masuk:", topic, message);

    if (topic === MQTT_CONFIG.topics.ledState) {
      store.setState({ ledOn: message === "ON" });
      return;
    }

    if (topic === MQTT_CONFIG.topics.sensor) {
      handleSensorPayload(message);
    }
  });
}

export function publishLedCommand(nextLedState) {
  const current = store.getState();
  if (!client || current.mqttStatus !== "connected") return;

  const now = new Date().toLocaleTimeString("id-ID", { hour12: false });
  const label = nextLedState ? "On" : "Off";

  store.setState((prev) => ({
    ledOn: nextLedState,
    ledToggleCount: prev.ledToggleCount + 1,
    logs: [
      {
        time: now,
        source: "Kontrol LED",
        suhu: prev.suhu !== null ? `${prev.suhu.toFixed(1)} °C` : "--",
        kelembaban:
          prev.kelembaban !== null ? `${prev.kelembaban.toFixed(1)} %` : "--",
        led: label,
        condition: nextLedState ? "LED Aktif" : "LED Mati",
      },
      ...prev.logs,
    ].slice(0, SENSOR_LIMITS.maxLogs),
  }));

  client.publish(MQTT_CONFIG.topics.ledSet, nextLedState ? "ON" : "OFF", {
    retain: true,
  });
}
