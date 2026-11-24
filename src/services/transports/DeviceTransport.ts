import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../../types/stethonova';

export interface PacketMetrics {
  sequenceNumber: number;
  timestampMs: number;
  packetSize: number;
  sampleCount: number;
  droppedPackets: number;
  gapDetected: boolean;
  rssi?: number;
}

export type StateChangeCallback = (state: TransportState, errorDetails?: string) => void;
export type AudioChunkCallback = (chunk: Float32Array, metrics: PacketMetrics) => void;

export interface DeviceTransport {
  readonly type: TransportType;
  getState(): TransportState;
  getDeviceInfo(): DeviceInfo;
  connect(config: DeviceConfig): Promise<void>;
  disconnect(): Promise<void>;
  startStreaming(examType: 'heart' | 'lungs'): Promise<void>;
  stopStreaming(): Promise<void>;
  onStateChange(cb: StateChangeCallback): () => void;
  onAudioChunk(cb: AudioChunkCallback): () => void;
  dispose(): void;
}
