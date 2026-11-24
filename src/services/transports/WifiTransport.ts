import { DeviceConfig, DeviceInfo, TransportState, TransportType } from '../../types/stethonova';
import {
  AudioChunkCallback,
  DeviceTransport,
  PacketMetrics,
  StateChangeCallback,
} from './DeviceTransport';

export class WifiTransport implements DeviceTransport {
  public readonly type: TransportType = 'wifi';
  private state: TransportState = 'disconnected';
  private stateListeners: Set<StateChangeCallback> = new Set();
  private chunkListeners: Set<AudioChunkCallback> = new Set();

  private ws: WebSocket | null = null;
  private seqNumber: number = 0;
  private lastReceivedSeq: number = -1;
  private droppedPacketsCount: number = 0;
  private packetsReceived: number = 0;
  private sampleRate: number = 8000;

  private deviceInfo: DeviceInfo = {
    name: 'ESP32-WiFi-Stethoscope',
    transport: 'wifi',
    firmwareVersion: 'Pending WebSocket handshake',
    sampleRate: 8000,
    channels: 1,
    bitDepth: 16,
    protocolVersion: 'STETHO-1.0-PCM16-WS',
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

  public async connect(config: DeviceConfig): Promise<void> {
    const wsUrl = config.wifiWsUrl || 'ws://192.168.4.1:8080/audio';
    this.sampleRate = config.sampleRate || 8000;

    // Check Mixed-Content restrictions in HTTPS browser environments
    if (typeof window !== 'undefined' && window.location.protocol === 'https:' && wsUrl.startsWith('ws://')) {
      const isLocalhost = wsUrl.includes('localhost') || wsUrl.includes('127.0.0.1');
      if (!isLocalhost) {
        const errorMsg =
          'Security restriction: An HTTPS web app cannot establish an insecure ws:// connection to an external device IP due to browser mixed-content policy. Please use wss:// with a valid TLS certificate, run the local gateway (gateway/gateway.js), or open the app via HTTP on your local clinical network.';
        this.setState('error', errorMsg);
        throw new Error(errorMsg);
      }
    }

    this.setState('connecting');

    return new Promise((resolve, reject) => {
      try {
        const socket = new WebSocket(wsUrl);
        socket.binaryType = 'arraybuffer';

        let connectionTimeout = window.setTimeout(() => {
          if (socket.readyState !== WebSocket.OPEN) {
            socket.close();
            const msg = `Connection to ${wsUrl} timed out after 5 seconds. Ensure the ESP32 is powered on and attached to the same network.`;
            this.setState('error', msg);
            reject(new Error(msg));
          }
        }, 5000);

        socket.onopen = () => {
          clearTimeout(connectionTimeout);
          this.ws = socket;
          // Send protocol handshake request
          socket.send(JSON.stringify({ cmd: 'HANDSHAKE', client: 'STETHONOVA-AI-V1' }));
        };

        socket.onmessage = (event) => {
          if (typeof event.data === 'string') {
            try {
              const msg = JSON.parse(event.data);
              if (msg.cmd === 'HANDSHAKE_ACK' || msg.status === 'OK') {
                this.deviceInfo.firmwareVersion = msg.firmware || 'v1.4 (ESP32-WS)';
                this.deviceInfo.name = msg.deviceName || 'ESP32 Wi-Fi Stethoscope';
                this.sampleRate = msg.sampleRate || this.sampleRate;
                this.setState('connected');
                resolve();
              }
            } catch {
              // ignore plain text
            }
          } else if (event.data instanceof ArrayBuffer) {
            this.handleBinaryPacket(event.data);
          }
        };

        socket.onerror = (e) => {
          clearTimeout(connectionTimeout);
          const msg = `WebSocket error connecting to ${wsUrl}. Verify ESP32 IP address and gateway server status.`;
          this.cleanup(msg);
          reject(new Error(msg));
        };

        socket.onclose = () => {
          clearTimeout(connectionTimeout);
          this.cleanup('WebSocket closed by device or network interruption.');
        };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Failed to create WebSocket';
        this.cleanup(msg);
        reject(err);
      }
    });
  }

  public async startStreaming(examType: 'heart' | 'lungs'): Promise<void> {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      throw new Error('Cannot start stream: Wi-Fi WebSocket not connected.');
    }

    this.ws.send(JSON.stringify({ cmd: 'START', examType }));
  }

  public async stopStreaming(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ cmd: 'STOP' }));
    }
    if (this.state === 'streaming') {
      this.setState('connected');
    }
  }

  public async disconnect(): Promise<void> {
    await this.stopStreaming();
    if (this.ws) {
      this.ws.close();
    }
    this.cleanup();
  }

  private handleBinaryPacket(buffer: ArrayBuffer): void {
    if (buffer.byteLength < 4) return;

    if (this.state !== 'streaming') {
      this.setState('streaming');
    }

    const dataView = new DataView(buffer);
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

    const payloadByteLength = buffer.byteLength - 4;
    const sampleCount = Math.floor(payloadByteLength / 2);
    const floatSamples = new Float32Array(sampleCount);

    for (let i = 0; i < sampleCount; i++) {
      const intSample = dataView.getInt16(4 + i * 2, true);
      floatSamples[i] = intSample / 32768.0;
    }

    const metrics: PacketMetrics = {
      sequenceNumber: seq,
      timestampMs: Date.now(),
      packetSize: buffer.byteLength,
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
    this.ws = null;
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
