export const TOPIC_PREFIX = "praktik-iot/praktik-7/kelompok-gaul";

export const MQTT_CONFIG = {
  brokerUrl: "wss://broker.emqx.io:8084/mqtt",
  reconnectPeriod: 3000,
  connectTimeout: 10000,
  topics: {
    sensor: `${TOPIC_PREFIX}/sensor`,
    ledSet: `${TOPIC_PREFIX}/led/set`,
    ledState: `${TOPIC_PREFIX}/led/state`,
  },
};

export const PAGE_META = {
  home: {
    title: "Halaman Utama Web IoT",
    subtitle:
      "Ringkasan kendali LED dan pemantauan sensor ESP32 Wokwi secara real-time",
  },
  led: {
    title: "Halaman Kontrol LED",
    subtitle:
      "Kendalikan aktuator LED pada GPIO 2 secara langsung melalui broker MQTT",
  },
  monitoring: {
    title: "Halaman Monitoring Suhu",
    subtitle:
      "Pemantauan nilai suhu (°C) dan kelembaban (%) dari sensor DHT22 Wokwi",
  },
};

export const SENSOR_LIMITS = {
  minTemp: -40,
  maxTemp: 100,
  minHum: 0,
  maxHum: 100,
  chartSlots: 8,
  maxLogs: 25,
};
