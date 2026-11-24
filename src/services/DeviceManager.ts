import { AppSettings, DeviceConfig, DeviceInfo, TransportState, TransportType } from '../types/stethonova';
import { AudioChunkCallback, DeviceTransport, PacketMetrics, StateChangeCallback } from './transports/DeviceTransport';
import { DemoTransport } from './transports/DemoTransport';
import { WebBleTransport } from './transports/WebBleTransport';
import { NativeBleTransport } from './transports/NativeBleTransport';
import { WifiTransport } from './transports/WifiTransport';

export class DeviceManager {
  private static instance: DeviceManager | null = null;
  private currentTransport: DeviceTransport;
  private config: DeviceConfig;

  private stateSubscribers: Set<StateChangeCallback> = new Set();
  private chunkSubscribers: Set<AudioChunkCallback> = new Set();
  private unsubs: Array<() => void> = [];

  private constructor() {
    this.config = {
      transport: 'demo',
      serviceUuid: '19b10000-e8f2-537e-4f6c-d104768a1214',
      audioCharUuid: '19b10001-e8f2-537e-4f6c-d104768a1214',
      controlCharUuid: '19b10002-e8f2-537e-4f6c-d104768a1214',
      statusCharUuid: '19b10003-e8f2-537e-4f6c-d104768a1214',
      devicePrefix: 'STETHO-',
      wifiWsUrl: 'ws://192.168.4.1:8080/audio',
      sampleRate: 8000,
      bufferSize: 512,
    };
    this.currentTransport = new DemoTransport();
    this.bindTransportEvents();
  }

  public static getInstance(): DeviceManager {
    if (!DeviceManager.instance) {
      DeviceManager.instance = new DeviceManager();
    }
    return DeviceManager.instance;
  }

  public updateConfig(config: Partial<DeviceConfig>): void {
    this.config = { ...this.config, ...config };
    if (config.transport && config.transport !== this.currentTransport.type) {
      this.switchTransport(config.transport);
    }
  }

  public getConfig(): DeviceConfig {
    return { ...this.config };
  }

  public switchTransport(type: TransportType): void {
    if (this.currentTransport.type === type) return;

    // Clean up current transport
    this.cleanupCurrentTransport();
    this.config.transport = type;

    switch (type) {
      case 'web_ble':
        this.currentTransport = new WebBleTransport();
        break;
      case 'native_ble':
        this.currentTransport = new NativeBleTransport();
        break;
      case 'wifi':
        this.currentTransport = new WifiTransport();
        break;
      case 'demo':
      default:
        this.currentTransport = new DemoTransport();
        break;
    }

    this.bindTransportEvents();
    this.notifyState(this.currentTransport.getState());
  }

  private bindTransportEvents(): void {
    const unsubState = this.currentTransport.onStateChange((state, error) => {
      this.notifyState(state, error);
    });

    const unsubChunk = this.currentTransport.onAudioChunk((chunk, metrics) => {
      for (const listener of this.chunkSubscribers) {
        listener(chunk, metrics);
      }
    });

    this.unsubs.push(unsubState, unsubChunk);
  }

  private cleanupCurrentTransport(): void {
    for (const unsub of this.unsubs) unsub();
    this.unsubs = [];
    try {
      this.currentTransport.dispose();
    } catch {
      // ignore
    }
  }

  public async connect(): Promise<void> {
    await this.currentTransport.connect(this.config);
  }

  public async disconnect(): Promise<void> {
    await this.currentTransport.disconnect();
  }

  public async startStreaming(examType: 'heart' | 'lungs'): Promise<void> {
    await this.currentTransport.startStreaming(examType);
  }

  public async stopStreaming(): Promise<void> {
    await this.currentTransport.stopStreaming();
  }

  public getState(): TransportState {
    return this.currentTransport.getState();
  }

  public getDeviceInfo(): DeviceInfo {
    return this.currentTransport.getDeviceInfo();
  }

  public onStateChange(cb: StateChangeCallback): () => void {
    this.stateSubscribers.add(cb);
    cb(this.currentTransport.getState());
    return () => this.stateSubscribers.delete(cb);
  }

  public onAudioChunk(cb: AudioChunkCallback): () => void {
    this.chunkSubscribers.add(cb);
    return () => this.chunkSubscribers.delete(cb);
  }

  private notifyState(state: TransportState, error?: string): void {
    for (const listener of this.stateSubscribers) {
      listener(state, error);
    }
  }
}
