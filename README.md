# Web Server (Tugas F1)

Aplikasi web monitoring dan kendali perangkat IoT berbasis **Single Page Application (SPA)** modular yang terhubung secara _real-time_ dua arah dengan simulator **ESP32 di Wokwi** menggunakan protokol **MQTT over WebSockets**.

Proyek ini dikembangkan untuk memenuhi spesifikasi **Tugas F1: Praktik Web Server** dengan tiga halaman utama yang terintegrasi dalam satu antarmuka modern:

1. **Halaman Utama Web IoT**: Ringkasan 4 kartu KPI (Suhu, Kelembaban, Status LED, Total Sampel), grafik batang riwayat sensor interaktif, _gauge_ semi-lingkaran kelembaban, dan tabel log telemetri.
2. **Halaman Kontrol LED**: Pengendalian aktuator LED (`GPIO 2`) dengan tombol **ON / OFF**, indikator status visual, statistik _toggle_, dan riwayat perintah.
3. **Halaman Monitoring Suhu**: Pemantauan langsung nilai **Suhu (°C)** dan **Kelembaban (%)** dari sensor **DHT22 (`GPIO 4`)**, grafik tren _real-time_, kontrol jeda (_pause_), serta ekspor data ke CSV.

---

## Arsitektur Komunikasi

```text
┌───────────────────────────┐        MQTT (TCP :1883)        ┌────────────────────────┐
│   Wokwi Simulator (ESP32) │ ─────────────────────────────► │   Public MQTT Broker   │
│  • DHT22 (GPIO 4)         │ ◄───────────────────────────── │    broker.emqx.io      │
│  • LED + 220Ω (GPIO 2)    │     Topic: .../led/set         │                        │
└───────────────────────────┘                                └───────────┬────────────┘
                                                                         │
                                                          MQTT over WebSockets (WSS :8084)
                                                                         │
                                                                         ▼
                                                             ┌────────────────────────┐
                                                             │   VoltShift Web App    │
                                                             │  • Vanilla JS Modules  │
                                                             │  • Tailwind CSS        │
                                                             │  • Browser (Localhost) │
                                                             └────────────────────────┘
```

### Daftar Topik MQTT

Semua komunikasi menggunakan _prefix_ topik `praktik-iot/praktik-7/kelompok-gaul`:

| Topik           | Arah                    | Format Payload                    | Keterangan                                       |
| :-------------- | :---------------------- | :-------------------------------- | :----------------------------------------------- |
| `.../sensor`    | Wokwi $\rightarrow$ Web | `{"suhu":27.5,"kelembaban":62.0}` | Data pembacaan DHT22 setiap 2 detik              |
| `.../led/set`   | Web $\rightarrow$ Wokwi | `ON` / `OFF`                      | Perintah menyalakan/mematikan LED (retained)     |
| `.../led/state` | Wokwi $\rightarrow$ Web | `ON` / `OFF`                      | Konfirmasi status aktual LED di ESP32 (retained) |

---

## Tech Stack

### Frontend (Web)

- **HTML5 Semantik**: Struktur 3 halaman SPA dalam satu dokumen (`index.html`).
- **Tailwind CSS (CDN)**: Styling utilitas responsif untuk tampilan mobile hingga desktop.
- **CSS3 Kustom**: Token warna, gradien kartu KPI, pola garis diagonal batang grafik, dan animasi transisi.
- **Vanilla JavaScript (ES Modules)**: Arsitektur modular tanpa _framework_ atau proses _build_ (`npm`/Vite).
- **MQTT.js (CDN)**: Klien MQTT over WebSockets (`wss://broker.emqx.io:8084/mqtt`) di sisi browser.

### Perangkat Keras / Simulator (Wokwi)

- **ESP32 DevKit C v4** (Simulator Wokwi dengan WiFi `Wokwi-GUEST`).
- **Sensor DHT22** (Suhu & Kelembaban) pada `GPIO 4`.
- **LED Hijau + Resistor 220 Ω** pada `GPIO 2`.
- **Library Arduino/C++**: `WiFi.h`, `PubSubClient`, `DHT sensor library`, `Adafruit Unified Sensor`.

---

## Struktur Direktori

```text
praktik-7/
├── index.html          # Shell utama aplikasi & 3 panel halaman SPA
├── README.md           # Dokumentasi proyek
├── style/
│   └── style.css       # Styling kustom, tema gradien, & animasi
└── js/
    ├── config.js       # Konfigurasi broker MQTT, TOPIC_PREFIX, & batas sensor
    ├── store.js        # Manajemen state terpusat (pola pub/sub ringan)
    ├── mqttService.js  # Koneksi WebSocket MQTT, validasi JSON, & publish LED
    ├── charts.js       # Renderer grafik batang + tooltip & segmented gauge SVG
    ├── ui.js           # Sinkronisasi DOM, tabel log, pencarian, & ekspor CSV
    └── main.js         # Entry point penghubung seluruh modul
```

---

## Skema Rangkaian Wokwi

| Komponen                 | Pin Komponen | Pin ESP32                   |
| :----------------------- | :----------- | :-------------------------- |
| **DHT22**                | `VCC`        | `3V3`                       |
| **DHT22**                | `SDA` (DATA) | `GPIO 4`                    |
| **DHT22**                | `GND`        | `GND`                       |
| **LED + Resistor 220 Ω** | Anoda (`A`)  | `GPIO 2` (melalui resistor) |
| **LED**                  | Katoda (`C`) | `GND`                       |

---

## Panduan Menjalankan Proyek (Langkah demi Langkah)

### 1. Persiapan Proyek Wokwi (ESP32)

1. Buka [wokwi.com](https://wokwi.com) dan buat proyek baru dengan board **ESP32**.
2. Isi tab **`diagram.json`** dengan rangkaian ESP32, DHT22 (`GPIO 4`), serta LED + Resistor 220 Ω (`GPIO 2`).
3. Tambahkan library berikut pada tab **`libraries.txt`** (atau melalui _Library Manager_):
   ```text
   DHT sensor library
   Adafruit Unified Sensor
   PubSubClient
   ```
4. Tempel kode firmware ESP32 ke tab **`sketch.ino`**, dan pastikan konfigurasi topik sesuai:
   ```cpp
   const String TOPIC_PREFIX = "praktik-iot/praktik-7/kelompok-gaul";
   ```
5. Pastikan **Private Gateway** dalam keadaan nonaktif (menggunakan _Public Gateway_ bawaan Wokwi).

### 2. Persiapan Web Modular di Komputer Lokal

1. Buka folder `praktik-7/` di **VS Code**.
2. Pastikan pemanggilan CSS di `index.html` mengarah ke folder yang benar:
   ```html
   <link rel="stylesheet" href="./style/style.css" />
   ```
3. Pastikan `TOPIC_PREFIX` di `js/config.js` sama persis dengan yang ada di `sketch.ino`:
   ```js
   export const TOPIC_PREFIX = "praktik-iot/praktik-7/kelompok-gaul";
   ```
4. Jalankan proyek menggunakan **Local Server** (ES Modules tidak dapat berjalan jika file dibuka langsung melalui protokol `file://`):
   - **Opsi A (VS Code Live Server):** Klik kanan `index.html` $\rightarrow$ pilih **Open with Live Server**.
   - **Opsi B (Terminal PHP):**
     ```bash
     php -S localhost:8000
     ```
   - **Opsi C (Terminal Python):**
     ```bash
     python -m http.server 8000
     ```
5. Buka alamat server lokal di browser (misalnya `http://localhost:8000` atau `http://127.0.0.1:5500`).

### 3. Pengujian End-to-End

1. **Cek Koneksi Web:** Pastikan _badge_ di pojok kanan atas browser berubah menjadi hijau (**MQTT Online**).
2. **Jalankan Simulasi Wokwi:** Klik tombol hijau **Start Simulation** di Wokwi. Tunggu Serial Monitor menampilkan:
   ```text
   WiFi terhubung! IP: 10.10.0.2
   Menghubungkan ke broker MQTT (wokwi-gaul-xxxx)... Terhubung!
   [KIRIM] praktik-iot/praktik-7/kelompok-gaul/sensor -> {"suhu":27.5,"kelembaban":62.0}
   ```
3. **Uji Monitoring (Wokwi $\rightarrow$ Web):** Klik komponen **DHT22** di kanvas Wokwi lalu geser _slider_ **Temperature** dan **Humidity**. Dalam 2 detik, kartu KPI, grafik batang, _gauge_ kelembaban, dan tabel log di browser akan ikut diperbarui.
4. **Uji Kontrol LED (Web $\rightarrow$ Wokwi):** Buka menu **Kontrol LED** (atau klik tombol cepat **LED: OFF** di kanan atas) lalu tekan **ON / OFF**. LED hijau di Wokwi akan langsung menyala/mati dan status di web berubah menjadi **On / Off**.
5. **Uji Fitur Tambahan:** Coba fitur **Live Stream / Jeda**, pencarian di kolom **Log Aktivitas & Telemetri**, serta tombol **Export CSV** untuk mengunduh rekaman data sensor.

---

## Troubleshooting

| Kendala                                                  | Penyebab Umum                                                                   | Solusi                                                                                                                                                                       |
| :------------------------------------------------------- | :------------------------------------------------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tampilan web polos / status macet di "Menghubungkan"** | `index.html` dibuka langsung via `file:///` atau path `style/style.css` salah   | Jalankan lewat **Live Server** / `php -S localhost:8000` dan pastikan path CSS adalah `./style/style.css`.                                                                   |
| **Wokwi `↑ ... KB ↓ 0 B Error`**                         | Sesi _Public Gateway_ macet, diblokir AdBlock/VPN, atau _Private Gateway_ aktif | Matikan _Private Gateway_ (`F1` $\rightarrow$ _Private Wokwi IoT Gateway_ $\rightarrow$ _Cancel_), _hard refresh_ (`Ctrl+Shift+R`), atau uji di mode Incognito / hotspot HP. |
| **Web `MQTT Online`, tapi angka sensor tetap `--`**      | `TOPIC_PREFIX` antara `sketch.ino` dan `js/config.js` berbeda                   | Samakan persis teks `TOPIC_PREFIX` di kedua file, lalu **Stop** dan **Start** ulang simulasi Wokwi.                                                                          |
| **Wokwi terus _reconnect_ ke broker MQTT**               | `clientId` bentrok dengan pengguna Wokwi lain                                   | Pastikan `sketch.ino` menggunakan `esp_random()` untuk membuat `clientId` unik.                                                                                              |
