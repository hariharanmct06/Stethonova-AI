# STETHONOVA AI – ESP32 Digital Stethoscope Hardware & Protocol Specification

**Document Version:** 1.0.0  
**Target Hardware:** ESP32-WROOM-32 / ESP32-S3  
**Sensor Interface:** I2S Digital MEMS Microphone (INMP441 / ICS-43434 / SPH0645) or Analog Piezo Transducer via ADC  
**Developer:** HARI BOT & BUSINESS SOLUTIONS  

---

## 1. Overview

STETHONOVA AI interfaces with ESP32-based digital stethoscopes to capture phonocardiogram (PCG) cardiac acoustics and pulmonary lung sounds in real-time. Because a bare ESP32 microcontroller alone does not define an auscultation protocol, this specification formalizes the exact firmware contract, packet framing, BLE GATT architecture, and Wi-Fi streaming socket.

---

## 2. Hardware Architecture & Pin Configuration

### 2.1 Recommended Sensor: I2S Digital MEMS Microphone (e.g. INMP441)
| ESP32 Pin (Default) | INMP441 Pin | Description |
|---|---|---|
| **GPIO 14** (BCLK) | SCK | Serial Clock / Bit Clock |
| **GPIO 15** (LRCK/WS) | WS | Word Select / Left-Right Clock |
| **GPIO 32** (DATA_IN) | SD | Serial Data Output from sensor |
| **3V3** | VDD | Power (3.3V Clean Regulated) |
| **GND** | GND / L/R | Ground (L/R tied to GND for Left Channel) |

*Note: For ESP32-S3 or custom custom PCBs, pin mappings are configurable in the firmware compile-time defines.*

### 2.2 Acoustic Coupling Recommendation
For diagnostic-quality phonocardiography, the MEMS acoustic port must be mechanically coupled to a sealed bell or diaphragm resonator (e.g., medical-grade silicone diaphragm with a 28–36 mm acoustic cavity). Avoid direct open-air exposure to prevent ambient room noise from overpowering low-frequency cardiac transients (S1: ~100 Hz, S2: ~120 Hz).

---

## 3. Acoustic Profile & Audio Format

- **Sampling Rate:** 8,000 Hz (Negotiated fallback: 4,000 Hz or 16,000 Hz)
- **Channels:** 1 (Mono)
- **Quantization:** 16-bit Signed Little-Endian PCM (`int16_t`)
- **Bandwidth:** 20 Hz to 2,000 Hz (Acoustic auscultation spectrum)
- **Packet Frame Size:** 512 samples per payload (1,024 bytes PCM payload + 4 bytes header)
- **Transmission Frequency:** ~15.6 packets per second (~64 ms interval)

---

## 4. Bluetooth Low Energy (BLE) GATT Profile

### 4.1 Service & Characteristic UUIDs

```text
Service UUID:
  19B10000-E8F2-537E-4F6C-D104768A1214   (StethoNova Auscultation Service)

Characteristics:
  19B10001-E8F2-537E-4F6C-D104768A1214   (Audio Stream - NOTIFY, READ)
  19B10002-E8F2-537E-4F6C-D104768A1214   (Control Command - WRITE, WRITE_NO_RESP)
  19B10003-E8F2-537E-4F6C-D104768A1214   (Device Telemetry - NOTIFY, READ)
```

### 4.2 Advertised Name & Filters
- **Device Prefix:** `STETHO-` (e.g., `STETHO-ESP32-01`)
- **Advertising Flags:** `ESP_BLE_ADV_FLAG_GEN_DISC | ESP_BLE_ADV_FLAG_BREDR_NOT_SPT`

### 4.3 Audio Packet Structure (Binary)
Each BLE notification contains a 4-byte header followed by Little-Endian 16-bit signed PCM audio samples:

| Byte Offset | Type | Description |
|---|---|---|
| `0..1` | `uint16_t` (Little-Endian) | **Packet Sequence Number** (`0` to `65535` with rollover) |
| `2..3` | `uint16_t` (Little-Endian) | **Timestamp Delta / Offset** in milliseconds |
| `4..N` | `int16_t[]` (Little-Endian) | **PCM16 Audio Samples** |

#### MTU Requirement:
Standard BLE 4.2 supports MTU up to 512 bytes. For BLE audio notifications, firmware should negotiate an ATT MTU of at least 256–512 bytes:
- At 256 bytes MTU: 126 samples per notification frame (252 bytes payload + 4 byte header).
- At 512 bytes MTU: 254 samples per notification frame.

### 4.4 Control Characteristic Protocol (`19b10002`)
The client app issues 2-byte commands to start or halt data acquisition:

| Command Byte 0 | Command Byte 1 | Action |
|---|---|---|
| `0x01` (START) | `0x01` (HEART) | Start continuous cardiac I2S sampling & notification |
| `0x01` (START) | `0x02` (LUNGS) | Start continuous pulmonary I2S sampling & notification |
| `0x00` (STOP) | `0x00` | Stop I2S DMA streaming, put microphone in low power sleep |
| `0x05` (CALIBRATE)| `0x00` | Trigger ADC/I2S baseline zero-offset calibration |

---

## 5. Wi-Fi WebSocket Streaming Protocol

For uninterrupted, high-throughput auscultation audio and clinical environments where BLE 2.4 GHz interference is severe, ESP32 Wi-Fi streaming is supported.

### 5.1 Endpoint Specification
- **Default URL:** `ws://192.168.4.1:8080/audio` (ESP32 AP Mode) or `ws://<device-ip>:8080/audio` (Station Mode)
- **Secure Gateway Proxy:** `wss://localhost:8443/audio` (Required when the web app is served over HTTPS)

### 5.2 Handshake Exchange

#### Step 1: Client initiates handshake
```json
{
  "cmd": "HANDSHAKE",
  "client": "STETHONOVA-AI-V1"
}
```

#### Step 2: ESP32 acknowledges
```json
{
  "cmd": "HANDSHAKE_ACK",
  "status": "OK",
  "deviceName": "STETHONOVA-ESP32-HW1",
  "firmware": "v1.4.2-idf5",
  "sampleRate": 8000,
  "channels": 1,
  "bitDepth": 16,
  "battery": 92
}
```

#### Step 3: Stream Control
```json
// Start audio stream
{ "cmd": "START", "examType": "heart" }

// Stop audio stream
{ "cmd": "STOP" }
```

### 5.3 Audio Data Framing over WebSocket
Once started, the ESP32 delivers raw binary ArrayBuffers matching the 4-byte header + PCM16 samples format described in Section 4.3.

---

## 6. Physical Hardware Verification Checklist

The following items are designated for bench testing upon flashing firmware to physical ESP32 boards:

- [ ] **I2S Clocks:** Verify BCLK = 8,000 × 16 × 2 = 256 kHz with oscilloscope or logic analyzer.
- [ ] **DC Bias Removal:** Verify highpass IIR filter (corner frequency 15 Hz) in firmware or frontend pipeline to remove microphone DC drift.
- [ ] **BLE ATT MTU Negotiation:** Confirm Android and iOS clients successfully exchange `esp_ble_gattc_send_mtu_req(..., 512)`.
- [ ] **Acoustic Seal:** Test acoustic chamber resonance against human thorax at Aortic and Mitral cardiac landmarks.
- [ ] **Battery Telemetry:** Calibrate ESP32 ADC pin voltage divider (e.g. 100k / 100k on VBAT).

---

## Mandatory Attribution
DEVELOPED BY HARI BOT & BUSINESS SOLUTIONS
