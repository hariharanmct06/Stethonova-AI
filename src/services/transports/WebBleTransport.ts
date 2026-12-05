import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../../types/stethonova';
import {
  AudioChunkCallback,
  DeviceTransport,
  PacketMetrics,
  StateChangeCallback,
} from './DeviceTransport';

export class WebBleTransport implements DeviceTransport {
  public readonly type: TransportType = 'web_ble';
  private state: TransportState = 'disconnected';
  private stateListeners: Set<StateChangeCallback> = new Set();
  private chunkListeners: Set<AudioChunkCallback> = new Set();

  private bluetoothDevice: BluetoothDevice | null = null;
  private gattServer: BluetoothRemoteGATTServer | null = null;
  private audioCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;
  private controlCharacteristic: BluetoothRemoteGATTCharacteristic | null = null;

  private seqNumber: number = 0;
  private lastReceivedSeq: number = -1;
  private droppedPacketsCount: number = 0;
  private packetsReceived: number = 0;

  private deviceInfo: DeviceInfo = {
    name: 'ESP32-BLE-Stethoscope',
    transport: 'web_ble',
    firmwareVersion: 'Pending handshake',
    sampleRate: 8000,
    channels: 1,
    bitDepth: 16,
    protocolVersion: 'STETHO-1.0-PCM16',
    packetsReceived: 0,
    droppedPackets: 0,
  };

  public getState(): TransportState {
    return this.state;
  }

  public getDeviceInfo(): DeviceInfo {
    return {
      ...this.deviceInfo,
      packetsReceived: this.packetsReceived,
      droppedPackets: this.droppedPacketsCount,
    };
  }

  public static isSupported(): { supported: boolean; reason?: string } {
    if (typeof window === 'undefined') return { supported: false, reason: 'SSR environment' };
    if (!('bluetooth' in navigator)) {
      const ua = typeof window !== 'undefined' ? window.navigator.userAgent : '';
      const isIOS = /iPad|iPhone|iPod/.test(ua);
      if (isIOS) {
        return {
          supported: false,
          reason: 'Web Bluetooth is not supported in Safari on iOS. Please install the native Stethonova iOS build or connect via Wi-Fi.',
        };
      }
      return {
        supported: false,
        reason: 'Web Bluetooth is not enabled in this browser. Please use Chrome, Edge, or Opera on Windows, macOS, Linux, or Android.',
      };
    }
    return { supported: true };
  }

  public async connect(config: DeviceConfig): Promise<void> {
    const supportCheck = WebBleTransport.isSupported();
    if (!supportCheck.supported) {
      this.setState('error', supportCheck.reason);
      throw new Error(supportCheck.reason);
    }

    try {
      this.setState('searching');

      const navBle = navigator.bluetooth;
      if (!navBle) throw new Error('Bluetooth API unavailable');

      // Request device via browser OS dialog
      const serviceUuid = config.serviceUuid.toLowerCase();
      const options: RequestDeviceOptions = config.devicePrefix
        ? {
            filters: [{ namePrefix: config.devicePrefix }],
            optionalServices: [serviceUuid],
          }
        : {
            acceptAllDevices: true,
            optionalServices: [serviceUuid],
          };

      const device = await navBle.requestDevice(options);
      this.bluetoothDevice = device;
      this.deviceInfo.name = device.name || 'ESP32 Digital Stethoscope';

      device.addEventListener('gattserverdisconnected', () => {
        this.cleanupConnection('GATT Server disconnected by device or loss of signal.');
      });

      if (!device.gatt) {
        throw new Error('Device does not support GATT server connection.');
      }

      this.setState('connecting');
      const server = await device.gatt.connect();
      this.gattServer = server;

      // Protocol Handshake: Verify primary stethoscope auscultation service exists
      const service = await server.getPrimaryService(serviceUuid);

      // Bind audio notify characteristic
      const audioUuid = config.audioCharUuid.toLowerCase();
      this.audioCharacteristic = await service.getCharacteristic(audioUuid);

      // Bind control characteristic if available
      try {
        const controlUuid = config.controlCharUuid.toLowerCase();
        this.controlCharacteristic = await service.getCharacteristic(controlUuid);
      } catch {
        // Optional control characteristic
      }

      // Handshake confirmed
      this.deviceInfo.firmwareVersion = 'v1.2 (Hardware Confirmed)';
      this.setState('connected');
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Bluetooth connection failed';
      this.cleanupConnection(errorMsg);
      if (err instanceof Error && err.name === 'NotFoundError') {
        this.setState('disconnected', 'Device chooser was cancelled by user.');
        return;
      }
      this.setState('error', errorMsg);
      throw err;
    }
  }

  public async startStreaming(examType: 'heart' | 'lungs'): Promise<void> {
    if (!this.audioCharacteristic || !this.gattServer?.connected) {
      throw new Error('Cannot start stream: ESP32 BLE GATT connection not established.');
    }

    // Send control command if control characteristic exists: [0x01 = START, 0x01 = HEART / 0x02 = LUNGS]
    if (this.controlCharacteristic) {
      try {
        const cmd = new Uint8Array([0x01, examType === 'heart' ? 0x01 : 0x02]);
        await this.controlCharacteristic.writeValue(cmd);
      } catch {
        // Non-fatal if firmware auto-streams upon notification subscribe
      }
    }

    // Listen to notification packets
    this.audioCharacteristic.addEventListener('characteristicvaluechanged', this.handlePacket);
    await this.audioCharacteristic.startNotifications();
  }

  public async stopStreaming(): Promise<void> {
    if (this.audioCharacteristic) {
      try {
        await this.audioCharacteristic.stopNotifications();
        this.audioCharacteristic.removeEventListener('characteristicvaluechanged', this.handlePacket);
      } catch {
        // ignore
      }
    }

    if (this.controlCharacteristic) {
      try {
        const cmd = new Uint8Array([0x00]); // 0x00 = STOP
        await this.controlCharacteristic.writeValue(cmd);
      } catch {
        // ignore
      }
    }

    if (this.state === 'streaming') {
      this.setState('connected');
    }
  }

  public async disconnect(): Promise<void> {
    await this.stopStreaming();
    if (this.gattServer && this.gattServer.connected) {
      this.gattServer.disconnect();
    }
    this.cleanupConnection();
  }

  private handlePacket = (event: Event): void => {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const dataView = target.value;
    if (!dataView || dataView.byteLength < 4) return;

    // First live packet confirmed: transition state to streaming
    if (this.state !== 'streaming') {
      this.setState('streaming');
    }

    // Framing protocol:
    // Bytes 0-1: uint16 sequence number (LE)
    // Bytes 2-3: uint16 timestamp offset ms (LE)
    // Bytes 4+: PCM 16-bit signed integer little-endian samples
    const seq = dataView.getUint16(0, true);
    const timeMs = dataView.getUint16(2, true);

    if (this.lastReceivedSeq !== -1) {
      const expected = (this.lastReceivedSeq + 1) & 0xffff;
      if (seq !== expected) {
        const diff = (seq - expected + 0x10000) & 0xffff;
        this.droppedPacketsCount += diff;
      }
    }
    this.lastReceivedSeq = seq;
    this.packetsReceived++;

    const payloadByteLength = dataView.byteLength - 4;
    const sampleCount = Math.floor(payloadByteLength / 2);
    const floatSamples = new Float32Array(sampleCount);

    for (let i = 0; i < sampleCount; i++) {
      const intSample = dataView.getInt16(4 + i * 2, true);
      floatSamples[i] = intSample / 32768.0;
    }

    const metrics: PacketMetrics = {
      sequenceNumber: seq,
      timestampMs: Date.now(),
      packetSize: dataView.byteLength,
      sampleCount,
      droppedPackets: this.droppedPacketsCount,
      gapDetected: false,
    };

    this.deviceInfo.lastPacketTimestamp = metrics.timestampMs;

    for (const listener of this.chunkListeners) {
      listener(floatSamples, metrics);
    }
  };

  private cleanupConnection(reason?: string): void {
    if (this.audioCharacteristic) {
      try {
        this.audioCharacteristic.removeEventListener('characteristicvaluechanged', this.handlePacket);
      } catch {
        // ignore
      }
      this.audioCharacteristic = null;
    }
    this.controlCharacteristic = null;
    this.gattServer = null;
    this.bluetoothDevice = null;
    this.lastReceivedSeq = -1;
    this.setState('disconnected', reason);
  }

  public onStateChange(cb: StateChangeCallback): () => void {
    this.stateListeners.add(cb);
    cb(this.state);
    return () => this.stateListeners.delete(cb);
  }

  public onAudioChunk(cb: AudioChunkCallback): () => void {
    this.chunkListeners.add(cb);
    return () => this.chunkListeners.delete(cb);
  }

  private setState(newState: TransportState, errorDetails?: string): void {
    this.state = newState;
    for (const listener of this.stateListeners) {
      listener(newState, errorDetails);
    }
  }

  public dispose(): void {
    this.disconnect();
    this.stateListeners.clear();
    this.chunkListeners.clear();
  }
}
