import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../../types/stethonova';
import {
  AudioChunkCallback,
  DeviceTransport,
  PacketMetrics,
  StateChangeCallback,
} from './DeviceTransport';
import { generateSyntheticHeartSound, generateSyntheticLungSound } from '../demoFixtures';

export class DemoTransport implements DeviceTransport {
  public readonly type: TransportType = 'demo';
  private state: TransportState = 'disconnected';
  private stateListeners: Set<StateChangeCallback> = new Set();
  private chunkListeners: Set<AudioChunkCallback> = new Set();

  private streamTimer: ReturnType<typeof setInterval> | null = null;
  private seqNumber: number = 0;
  private packetsReceived: number = 0;
  private sampleRate: number = 8000;
  private bufferSize: number = 512;
  private currentExamType: 'heart' | 'lungs' = 'heart';

  // Synthetic audio source loop
  private audioBuffer: Float32Array = new Float32Array(0);
  private playheadIndex: number = 0;

  private deviceInfo: DeviceInfo = {
    name: 'STETHONOVA-DEMO-SIMULATOR',
    transport: 'demo',
    firmwareVersion: 'v2.1.4-demo',
    hardwareModel: 'ESP32-WROOM-32D (Synthetic)',
    batteryLevel: 88,
    signalRssi: -58,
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
      sampleRate: this.sampleRate,
    };
  }

  public async connect(config: DeviceConfig): Promise<void> {
    this.sampleRate = config.sampleRate || 8000;
    this.bufferSize = config.bufferSize || 512;
    this.setState('connecting');

    // Quick handshake simulation
    await new Promise((r) => setTimeout(r, 300));
    this.setState('connected');
  }

  public async disconnect(): Promise<void> {
    this.stopStreamInternal();
    this.setState('disconnected');
    this.seqNumber = 0;
    this.packetsReceived = 0;
  }

  public async startStreaming(examType: 'heart' | 'lungs'): Promise<void> {
    if (this.state !== 'connected' && this.state !== 'streaming') {
      throw new Error('Cannot start stream: Demo device not connected.');
    }

    this.currentExamType = examType;
    this.playheadIndex = 0;

    // Generate a 30-second continuous loop buffer
    if (examType === 'heart') {
      this.audioBuffer = generateSyntheticHeartSound(30, 72, false, this.sampleRate);
    } else {
      this.audioBuffer = generateSyntheticLungSound(30, 15, false, this.sampleRate);
    }

    this.setState('streaming');
    this.startStreamingLoop();
  }

  public async stopStreaming(): Promise<void> {
    this.stopStreamInternal();
    if (this.state === 'streaming') {
      this.setState('connected');
    }
  }

  private startStreamingLoop(): void {
    this.stopStreamInternal();

    // Interval time in milliseconds for bufferSize samples
    // e.g. 512 / 8000 = 64ms
    const intervalMs = Math.round((this.bufferSize / this.sampleRate) * 1000);

    this.streamTimer = setInterval(() => {
      if (this.state !== 'streaming') return;

      const chunk = new Float32Array(this.bufferSize);
      for (let i = 0; i < this.bufferSize; i++) {
        chunk[i] = this.audioBuffer[this.playheadIndex % this.audioBuffer.length];
        this.playheadIndex++;
      }

      this.seqNumber++;
      this.packetsReceived++;

      const metrics: PacketMetrics = {
        sequenceNumber: this.seqNumber,
        timestampMs: Date.now(),
        packetSize: this.bufferSize * 2, // 2 bytes per PCM16 sample
        sampleCount: this.bufferSize,
        droppedPackets: 0,
        gapDetected: false,
        rssi: -58,
      };

      this.deviceInfo.lastPacketTimestamp = metrics.timestampMs;

      for (const listener of this.chunkListeners) {
        listener(chunk, metrics);
      }
    }, intervalMs);
  }

  private stopStreamInternal(): void {
    if (this.streamTimer !== null) {
      clearInterval(this.streamTimer);
      this.streamTimer = null;
    }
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
