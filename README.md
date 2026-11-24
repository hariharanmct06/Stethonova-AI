# STETHONOVA AI
**Smart Listening. Clearer Insights.**  
*Professional Smart-Stethoscope Clinical Companion Application*  
**Developer:** HARI BOT & BUSINESS SOLUTIONS  

---

## 1. Product Overview

**STETHONOVA AI** is an advanced digital stethoscope companion application crafted for clinicians, medical researchers, and biomedical engineers. Inspired by professional auscultation systems like Eko, STETHONOVA AI delivers an original, polished healthcare experience across laptops, tablets, and mobile devices.

### Primary Auscultation Journey
```
Open App ➔ Select Patient (e.g. Karthik S) ➔ Connect ESP32 (or Instant Demo) ➔ Select Heart / Lungs
       ➔ Live PCG Auscultation ➔ Review Waveform & Audio ➔ Request Analysis ➔ Add Clinician Notes
       ➔ Save to Visit History ➔ Export Clinical PDF Report
```

---

## 2. Visual Design System & Branding

- **Main Background:** `#F6F9FC`
- **Surface / Cards:** `#FFFFFF`
- **Primary Blue:** `#1565D8` (Primary actions, active states)
- **Soft Blue:** `#EAF3FF` (Waveform envelopes, selection backgrounds)
- **Orange Accent:** `#F28C28` (Attention, active recording pulse, playhead scrubbers)
- **Green Accent:** `#16845B` (Connected states, high signal quality)
- **Primary Text:** `#14243B` (High-contrast typography)
- **Secondary Text:** `#58677D` (Clinical metadata and subtitles)
- **Borders:** `#DDE6F0`
- **Card Corners:** ~18px radius (`rounded-card`)
- **Typography:** Inter and Manrope with clean system font fallbacks

---

## 3. Platform Deliverables

1. **Progressive Web App (PWA):**
   - Installable on Chrome, Edge, Safari, and Firefox.
   - PWA Manifest (`public/manifest.json`), original stethoscope-and-soundwave SVG brand icons, and offline Service Worker (`public/sw.js`).
2. **Capacitor Android Project:**
   - Ready-to-build Android Studio project in `android/`.
   - Native Bluetooth Low Energy integration via `@capacitor-community/bluetooth-le@8.4.0`.
   - Complete permissions declared in `android/app/src/main/AndroidManifest.xml` (Android 12+ `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, fine location, and audio).
3. **Capacitor iOS Project:**
   - Native Xcode project template in `ios/`.
   - Native BLE and audio permissions configured in `ios/App/App/Info.plist` (`NSBluetoothAlwaysUsageDescription`, `NSMicrophoneUsageDescription`).
4. **Standalone Hardware WebSocket Gateway:**
   - Zero-dependency Node.js gateway in `gateway/gateway.js` for testing live streaming and hardware relay.

---

## 4. Key Features & Clinical Safety

- **Real Phonocardiogram (PCG):**
  Incoming audio is rendered in an authentic phonocardiogram oscilloscope trace (labeled **PCG**), rather than a decorative ECG trace.
- **Acoustic Listening Filters:**
  - **Bell (20–200 Hz):** Enhances low-pitch S3/S4 gallops and diastolic rumbles.
  - **Diaphragm (100–500 Hz):** Enhances S1/S2 heart valve closures, ejection clicks, and systolic murmurs.
  - **Pulmonary (100–1000 Hz):** Optimized for vesicular breathing, bronchial sounds, wheezes, and crackles.
  - **Extended (20–1000 Hz):** Full unattenuated acoustic spectrum.
- **Real PCG Heart Rate Estimator:**
  Extracts Shannon energy envelopes and calculates actual ventricular rate (BPM) from cardiac peaks. Displays explicit source as `"PCG Shannon Energy Envelope Detection (Experimental)"`. Returns `"--"` for lung sounds or faint recordings.
- **Interchangeable AI Analysis Engine:**
  - Demo findings explicitly state `Sample AI Result`.
  - When no real model is configured, live recordings explicitly state `AI analysis not configured`. Never invents fake disease predictions or fabricated confidence numbers.
  - Non-cardiac measurements (ECG, SpO2, Blood Pressure) are excluded unless matching physical hardware exists.
  - Mandatory disclaimer on all outputs: `Prototype – clinician review required`.
- **Authentic PDF Clinical Reports:**
  Exports downloadable and shareable PDF documents using jsPDF with vector PCG waveform snapshots, patient history, signal metrics, clinician notes, and the mandatory developer attribution.
- **Longitudinal Comparison:**
  Side-by-side (laptop) or stacked (mobile) comparison of prior and follow-up auscultations from the same patient with synchronized waveform scales.

---

## 5. Preloaded Fictional Patients

IndexedDB is seeded with 5 fictional demo patients labeled `Demo patient – fictional`:

1. **Karthik S (`STN-DEMO-001`):** Detailed profile (Age 42, Male, Coimbatore, Hypertension history). Contains 3 distinct clinical visits:
   - *10 Nov 2026:* Baseline auscultation, normal S1/S2 (No flag).
   - *17 Nov 2026:* Systolic ejection murmur pattern (Review required).
   - *24 Nov 2026:* Motion artifact and probe friction (Insufficient signal quality).
2. **Meena R (`STN-DEMO-002`):** Age 36, routine preventive wellness follow-up.
3. **Ravi K (`STN-DEMO-003`):** Age 61, documented hypertension history.
4. **Priya N (`STN-DEMO-004`):** Age 28, post-viral cough follow-up with musical wheezing.
5. **Arjun V (`STN-DEMO-005`):** Age 19, collegiate athletic screening visit with resting sinus bradycardia.

*All demo audio buffers are mathematically synthesized and converted to genuine WAV audio blobs stored in IndexedDB. Audio playback, waveforms, and heart rates are directly derived from these exact buffers.*

---

## 6. Real ESP32 Hardware Integration

### Supported Transports
- **Demo Mode (`DemoTransport`):** Synthetic real-time audio chunk emission for hardware-free evaluation.
- **Web Bluetooth LE (`WebBleTransport`):** Browser Web Bluetooth for Chrome/Edge with OS chooser dialog triggered on user gesture.
- **Native Bluetooth LE (`NativeBleTransport`):** High-throughput native BLE for Android and iOS builds.
- **Wi-Fi WebSocket (`WifiTransport`):** High-speed continuous audio streaming (`ws://` or `wss://`).

### Technical GATT Specifications
```text
Service UUID:
  19B10000-E8F2-537E-4F6C-D104768A1214
Characteristics:
  19B10001-E8F2-537E-4F6C-D104768A1214 (Audio Stream - NOTIFY, READ)
  19B10002-E8F2-537E-4F6C-D104768A1214 (Control Command - WRITE)
  19B10003-E8F2-537E-4F6C-D104768A1214 (Telemetry Status - NOTIFY, READ)
```

See [`docs/esp32-protocol.md`](docs/esp32-protocol.md) for full packet framing (PCM16 Little-Endian), sequence number tracking, and hardware pin mappings.

---

## 7. Run and Build Instructions

### Prerequisites
- Node.js v18+ (tested on Node v24.15)
- npm v10+

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Run Web Application in Development Mode
```bash
npm run dev
```
Open your browser at `http://localhost:5173`.

### Step 3: Run Unit Test Suite
```bash
npm test
# or
npx vitest run
```

### Step 4: Build Production Web App
```bash
npm run build
```
Web production assets are output to `dist/`.

### Step 5: Run Standalone Local WebSocket Gateway
```bash
node gateway/gateway.js
```
The gateway listens on `http://localhost:8080` and `ws://localhost:8080/audio`.

---

## 8. Mobile Native Build Instructions

### Android Build (Capacitor)
1. Sync web assets to Android platform:
   ```bash
   npx cap sync android
   ```
2. If Android Studio and Android SDK are installed:
   ```bash
   npx cap open android
   ```
   Or build debug APK via command line:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   The APK is generated at `android/app/build/outputs/apk/debug/app-debug.apk`.

### iOS Build (Capacitor)
1. Build web assets and sync:
   ```bash
   npm run build
   npx cap sync ios
   ```
2. Open in Xcode (macOS with Xcode 15+):
   ```bash
   npx cap open ios
   ```
3. Set your Apple Developer Team in Signing & Capabilities and run on your iPhone or iOS Simulator.

---

## 9. Hardware Integration Checklist (Physical Bench Testing)

The following items are designated for verification once physical ESP32 boards are connected:
- [ ] Connect INMP441 I2S microphone (SCK=GPIO14, WS=GPIO15, SD=GPIO32, VDD=3.3V, GND=GND).
- [ ] Flash firmware implementing the contract in `docs/esp32-protocol.md`.
- [ ] Verify acoustic seal between the microphone port and stethoscope chestpiece diaphragm.
- [ ] In Web Bluetooth mode, verify browser GATT connection and 512-byte ATT MTU negotiation.
- [ ] For Wi-Fi streaming over HTTPS, use the secure proxy or access the web app via `http://localhost:5173`.

---

## Mandatory Credit

At the bottom of every main screen and on every exported clinical PDF report:

```
DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS
```
