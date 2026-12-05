import { Capacitor } from '@capacitor/core';
import { BleClient, numbersToDataView } from '@capacitor-community/bluetooth-le';
import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../../types/stethonova';
import {
  AudioChunkCallback,
  DeviceTransport,
  PacketMetrics,
  StateChangeCallback,
} from './DeviceTransport';

export class NativeBleTransport implements DeviceTransport {
  public readonly type: TransportType = 'native_ble';
  private state: TransportState = 'disconnected';
  private stateListeners: Set<StateChangeCallback> = new Set();
  private chunkListeners: Set<AudioChunkCallback> = new Set();

  private connectedDeviceId: string | null = null;
  private isClientInitialized: boolean = false;
  private lastConfig: DeviceConfig | null = null;
  private seqNumber: number = 0;
  private lastReceivedSeq: number = -1;
  private droppedPacketsCount: number = 0;
  private packetsReceived: number = 0;

  private deviceInfo: DeviceInfo = {
    name: 'Native-BLE-Stethoscope',
    transport: 'native_ble',
    firmwareVersion: 'Pending Native BLE Handshake',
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
    if (!Capacitor.isNativePlatform()) {
      return {
        supported: false,
        reason:
          'Native BLE Transport requires the Stethonova Android or iOS app shell. In standard web browsers, please use Web Bluetooth or Wi-Fi mode.',
      };
    }
    return { supported: true };
  }

  public async connect(config: DeviceConfig): Promise<void> {
    const supportCheck = NativeBleTransport.isSupported();
    if (!supportCheck.supported) {
      this.setState('error', supportCheck.reason);
      throw new Error(supportCheck.reason);
    }

    try {
      this.lastConfig = config;
      this.setState('searching');
      if (!this.isClientInitialized) {
        await BleClient.initialize();
        this.isClientInitialized = true;
      }

      // Scan for matching stethoscope device
      const serviceUuid = config.serviceUuid.toLowerCase();
      const device = await BleClient.requestDevice({
        services: [serviceUuid],
        namePrefix: config.devicePrefix || undefined,
      });

      this.connectedDeviceId = device.deviceId;
      this.deviceInfo.name = device.name || 'ESP32 Digital Stethoscope';

      this.setState('connecting');
      await BleClient.connect(device.deviceId, (disconnectedDeviceId) => {
        if (disconnectedDeviceId === this.connectedDeviceId) {
          this.cleanup('Native BLE peripheral disconnected.');
        }
      });

      this.deviceInfo.firmwareVersion = 'v1.4 (Capacitor Native)';
      this.setState('connected');
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'Native BLE connection failed';
      this.cleanup(errorMsg);
      this.setState('error', errorMsg);
      throw err;
    }
  }

  public async startStreaming(examType: 'heart' | 'lungs'): Promise<void> {
    if (!this.connectedDeviceId || this.state !== 'connected') {
      throw new Error('Cannot start stream: Native BLE device not connected.');
    }

    const serviceUuid = (this.lastConfig?.serviceUuid || '19b10000-e8f2-537e-4f6c-d104768a1214').toLowerCase();
    const audioUuid = (this.lastConfig?.audioCharUuid || '19b10001-e8f2-537e-4f6c-d104768a1214').toLowerCase();
    const controlUuid = (this.lastConfig?.controlCharUuid || '19b10002-e8f2-537e-4f6c-d104768a1214').toLowerCase();

    try {
      const cmdData = numbersToDataView([0x01, examType === 'heart' ? 0x01 : 0x02]);
      await BleClient.write(this.connectedDeviceId, serviceUuid, controlUuid, cmdData);
    } catch {
      // Non-fatal if firmware auto-streams upon notification subscribe
    }

    await BleClient.startNotifications(
      this.connectedDeviceId,
      serviceUuid,
      audioUuid,
      (value: DataView) => {
        this.handlePacket(value);
      }
    );
  }

  public async stopStreaming(): Promise<void> {
    if (this.connectedDeviceId) {
      const serviceUuid = (this.lastConfig?.serviceUuid || '19b10000-e8f2-537e-4f6c-d104768a1214').toLowerCase();
      const audioUuid = (this.lastConfig?.audioCharUuid || '19b10001-e8f2-537e-4f6c-d104768a1214').toLowerCase();
      try {
        await BleClient.stopNotifications(this.connectedDeviceId, serviceUuid, audioUuid);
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
    if (this.connectedDeviceId) {
      try {
        await BleClient.disconnect(this.connectedDeviceId);
      } catch {
        // ignore
      }
    }
    this.cleanup();
  }

  private handlePacket(dataView: DataView): void {
    if (!dataView || dataView.byteLength < 4) return;

    if (this.state !== 'streaming') {
      this.setState('streaming');
    }

    const seq = dataView.getUint16(0, true);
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
  }

  private cleanup(reason?: string): void {
    this.connectedDeviceId = null;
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
