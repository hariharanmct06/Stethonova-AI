import { ListeningFilter, SignalQuality } from '../types/stethonova';

/**
 * Encodes Float32Array audio samples into standard Mono 16-bit PCM WAV Blob
 */
export function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  // RIFF chunk descriptor
  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, 'WAVE');

  // FMT sub-chunk
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
  view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
  view.setUint16(22, 1, true); // NumChannels (1 = mono)
  view.setUint32(24, sampleRate, true); // SampleRate
  view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * NumChannels * BitsPerSample/8)
  view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
  view.setUint16(34, 16, true); // BitsPerSample (16 bits)

  // data sub-chunk
  writeString(view, 36, 'data');
  view.setUint32(40, samples.length * 2, true);

  // Write PCM 16-bit samples with soft clamping
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeString(view: DataView, offset: number, string: string): void {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i));
  }
}

/**
 * Extracts downsampled peak array for lightweight, responsive PCG visualization
 */
export function extractWaveformPeaks(samples: Float32Array, targetPoints: number = 300): number[] {
  if (!samples || samples.length === 0) return [];
  const blockSize = Math.floor(samples.length / targetPoints);
  if (blockSize <= 1) {
    return Array.from(samples);
  }

  const peaks: number[] = new Array(targetPoints);
  for (let i = 0; i < targetPoints; i++) {
    const start = i * blockSize;
    const end = Math.min(start + blockSize, samples.length);
    let max = 0;
    for (let j = start; j < end; j++) {
      const val = Math.abs(samples[j]);
      if (val > max) max = val;
    }
    peaks[i] = Math.min(1.0, max);
  }
  return peaks;
}

/**
 * Signal Quality Evaluator
 * Assesses SNR, clipping, dropouts, and provides an objective clinical score.
 */
export function assessSignalQuality(samples: Float32Array, sampleRate: number): SignalQuality {
  if (!samples || samples.length === 0) {
    return {
      snrDb: 0,
      clippingPercentage: 0,
      hasDropouts: true,
      score: 'insufficient',
      message: 'No acoustic audio signal received.',
    };
  }

  let sumSquares = 0;
  let clippingCount = 0;
  let zeroCount = 0;
  let maxConsecutiveZeros = 0;
  let currentConsecutiveZeros = 0;

  for (let i = 0; i < samples.length; i++) {
    const absVal = Math.abs(samples[i]);
    sumSquares += absVal * absVal;

    // Clipping threshold (> 98% full-scale)
    if (absVal >= 0.98) {
      clippingCount++;
    }

    // Dropout check (exact or near-zero flatness)
    if (absVal < 0.0001) {
      zeroCount++;
      currentConsecutiveZeros++;
      if (currentConsecutiveZeros > maxConsecutiveZeros) {
        maxConsecutiveZeros = currentConsecutiveZeros;
      }
    } else {
      currentConsecutiveZeros = 0;
    }
  }

  const rms = Math.sqrt(sumSquares / samples.length);
  const clippingPercentage = (clippingCount / samples.length) * 100;
  // Dropout flagged if consecutive zeros exceed 80ms of audio
  const dropoutThresholdSamples = Math.floor(sampleRate * 0.08);
  const hasDropouts = maxConsecutiveZeros >= dropoutThresholdSamples;

  // Estimate baseline noise floor from lowest 10% blocks
  const blockSize = Math.floor(samples.length / 50);
  let noiseRms = 0.005;
  if (blockSize > 10) {
    const blockEnergies: number[] = [];
    for (let i = 0; i < 50; i++) {
      let bSum = 0;
      for (let j = 0; j < blockSize; j++) {
        const val = samples[i * blockSize + j];
        bSum += val * val;
      }
      blockEnergies.push(Math.sqrt(bSum / blockSize));
    }
    blockEnergies.sort((a, b) => a - b);
    noiseRms = Math.max(0.001, blockEnergies[Math.floor(blockEnergies.length * 0.15)]);
  }

  const snrDb = Math.max(0, Math.min(45, Math.round(20 * Math.log10(Math.max(rms, 0.001) / noiseRms))));

  let score: SignalQuality['score'] = 'good';
  let message = 'Clear clinical auscultation signal.';

  if (rms < 0.006) {
    score = 'insufficient';
    message = 'Acoustic signal too faint. Ensure firm chestpiece contact against skin.';
  } else if (clippingPercentage > 8 || (hasDropouts && clippingPercentage > 3)) {
    score = 'poor';
    message = 'Probe movement artifact or audio input clipping detected.';
  } else if (hasDropouts) {
    score = 'acceptable';
    message = 'Minor data packet dropouts observed during streaming.';
  } else if (snrDb >= 24 && clippingPercentage < 0.5) {
    score = 'excellent';
    message = 'Acoustic fidelity is excellent with minimal background interference.';
  } else if (snrDb >= 15) {
    score = 'good';
    message = 'Clear cardiac/pulmonary acoustic quality.';
  } else {
    score = 'acceptable';
    message = 'Adequate auscultation sound with modest ambient acoustic noise.';
  }

  return {
    snrDb,
    clippingPercentage: Number(clippingPercentage.toFixed(1)),
    hasDropouts,
    score,
    message,
  };
}

/**
 * Phonocardiogram (PCG) Heart Rate Estimator
 * Uses Shannon energy envelope extraction & adaptive peak detection.
 * Returns BPM or null if signal is non-cardiac or insufficient.
 */
export function estimateHeartRateFromPCG(
  samples: Float32Array,
  sampleRate: number,
  examType: 'heart' | 'lungs'
): { bpm: number | null; source: string } {
  if (examType !== 'heart' || !samples || samples.length < sampleRate * 3) {
    return { bpm: null, source: 'Not Applicable for Lung Auscultation' };
  }

  const quality = assessSignalQuality(samples, sampleRate);
  if (quality.score === 'insufficient' || quality.score === 'poor') {
    return { bpm: null, source: 'Signal Quality Insufficient for Reliable PCG Cadence' };
  }

  // 1. Calculate Shannon energy envelope: E = -x^2 * log(x^2 + epsilon)
  const len = samples.length;
  const envelope = new Float32Array(len);
  const eps = 1e-6;

  for (let i = 0; i < len; i++) {
    const sq = samples[i] * samples[i];
    envelope[i] = -sq * Math.log(sq + eps);
  }

  // 2. Smooth envelope with a moving average (~90ms window)
  const windowSize = Math.floor(sampleRate * 0.09);
  const smoothed = new Float32Array(len);
  let windowSum = 0;
  for (let i = 0; i < windowSize; i++) {
    windowSum += envelope[i];
  }
  for (let i = 0; i < len; i++) {
    if (i >= windowSize) {
      windowSum += envelope[i] - envelope[i - windowSize];
    }
    smoothed[i] = windowSum / windowSize;
  }

  // 3. Peak detection with refractory period (minimum 260ms between S1/S2 bursts)
  // Adaptive threshold based on mean + 0.4 standard deviation
  let sum = 0;
  for (let i = 0; i < len; i++) sum += smoothed[i];
  const mean = sum / len;
  let varSum = 0;
  for (let i = 0; i < len; i++) varSum += (smoothed[i] - mean) ** 2;
  const std = Math.sqrt(varSum / len);
  const threshold = mean + std * 0.45;

  const minPeakDistance = Math.floor(sampleRate * 0.28); // At 200 BPM, beat interval is 300ms
  const peakIndices: number[] = [];

  for (let i = 1; i < len - 1; i++) {
    if (smoothed[i] > threshold && smoothed[i] > smoothed[i - 1] && smoothed[i] >= smoothed[i + 1]) {
      if (peakIndices.length === 0 || i - peakIndices[peakIndices.length - 1] > minPeakDistance) {
        peakIndices.push(i);
      }
    }
  }

  // In PCG, each cardiac cycle has S1 and S2 peaks. S1-to-S2 is shorter (systole) than S2-to-S1 (diastole).
  // If we detected both S1 and S2, the true beat-to-beat cycle is S1-to-S1 (every 2 peaks).
  // If only dominant S1 peaks were above threshold, interval is directly between consecutive peaks.
  if (peakIndices.length < 4) {
    return { bpm: null, source: 'Too few distinct cardiac cycles detected' };
  }

  const rawIntervals: number[] = [];
  for (let i = 1; i < peakIndices.length; i++) {
    rawIntervals.push((peakIndices[i] - peakIndices[i - 1]) / sampleRate);
  }

  rawIntervals.sort((a, b) => a - b);
  const medianInterval = rawIntervals[Math.floor(rawIntervals.length / 2)];

  // If median interval corresponds to 100-240ms, it represents S1-to-S2 half-cycles (dual peaks per beat)
  let beatIntervalSec = medianInterval;
  if (medianInterval < 0.45 && rawIntervals.length >= 6) {
    // Group adjacent pairs
    const cycleIntervals: number[] = [];
    for (let i = 2; i < peakIndices.length; i += 2) {
      cycleIntervals.push((peakIndices[i] - peakIndices[i - 2]) / sampleRate);
    }
    if (cycleIntervals.length > 1) {
      cycleIntervals.sort((a, b) => a - b);
      beatIntervalSec = cycleIntervals[Math.floor(cycleIntervals.length / 2)];
    }
  }

  if (beatIntervalSec <= 0.28 || beatIntervalSec >= 1.7) {
    // Outside physiological human resting range (35 - 210 bpm)
    return { bpm: null, source: 'PCG Rhythm Envelope Detection (Signal Out of Range)' };
  }

  const calculatedBpm = Math.round(60 / beatIntervalSec);
  return {
    bpm: calculatedBpm,
    source: 'PCG Shannon Energy Envelope Detection (Experimental)',
  };
}

/**
 * Web Audio Playback Player with real-time acoustic filtering
 */
export class StethoscopeAudioPlayer {
  private audioCtx: AudioContext | null = null;
  private sourceNode: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private highpassFilter: BiquadFilterNode | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private audioBuffer: AudioBuffer | null = null;

  private startTime: number = 0;
  private pauseOffset: number = 0;
  private isPlayingState: boolean = false;
  private playbackRate: number = 1.0;
  private volume: number = 1.0;
  private currentFilter: ListeningFilter = 'bell';

  private timeUpdateInterval: number | null = null;
  public onTimeUpdate?: (currentTime: number, duration: number) => void;
  public onEnded?: () => void;

  constructor() {
    // Lazy AudioContext initialization on user gesture
  }

  private initContext(): AudioContext {
    if (!this.audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtxClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  public async loadAudio(blobOrUrl: Blob | string): Promise<AudioBuffer> {
    this.stop();
    const ctx = this.initContext();

    let arrayBuffer: ArrayBuffer;
    if (typeof blobOrUrl === 'string') {
      const response = await fetch(blobOrUrl);
      arrayBuffer = await response.arrayBuffer();
    } else {
      arrayBuffer = await blobOrUrl.arrayBuffer();
    }

    this.audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    this.pauseOffset = 0;
    return this.audioBuffer;
  }

  public setFilter(filter: ListeningFilter): void {
    this.currentFilter = filter;
    this.updateFilterNodes();
  }

  private updateFilterNodes(): void {
    if (!this.highpassFilter || !this.lowpassFilter || !this.audioCtx) return;

    const now = this.audioCtx.currentTime;
    switch (this.currentFilter) {
      case 'bell':
        // 20 Hz - 200 Hz
        this.highpassFilter.type = 'highpass';
        this.highpassFilter.frequency.setValueAtTime(20, now);
        this.highpassFilter.Q.setValueAtTime(0.7, now);

        this.lowpassFilter.type = 'lowpass';
        this.lowpassFilter.frequency.setValueAtTime(200, now);
        this.lowpassFilter.Q.setValueAtTime(0.8, now);
        break;

      case 'diaphragm':
        // 100 Hz - 500 Hz
        this.highpassFilter.type = 'highpass';
        this.highpassFilter.frequency.setValueAtTime(100, now);
        this.highpassFilter.Q.setValueAtTime(0.7, now);

        this.lowpassFilter.type = 'lowpass';
        this.lowpassFilter.frequency.setValueAtTime(500, now);
        this.lowpassFilter.Q.setValueAtTime(0.8, now);
        break;

      case 'pulmonary':
        // 100 Hz - 1000 Hz
        this.highpassFilter.type = 'highpass';
        this.highpassFilter.frequency.setValueAtTime(100, now);
        this.highpassFilter.Q.setValueAtTime(0.7, now);

        this.lowpassFilter.type = 'lowpass';
        this.lowpassFilter.frequency.setValueAtTime(1000, now);
        this.lowpassFilter.Q.setValueAtTime(0.7, now);
        break;

      case 'extended':
      default:
        // 20 Hz - 1200 Hz
        this.highpassFilter.type = 'highpass';
        this.highpassFilter.frequency.setValueAtTime(20, now);
        this.highpassFilter.Q.setValueAtTime(0.5, now);

        this.lowpassFilter.type = 'lowpass';
        this.lowpassFilter.frequency.setValueAtTime(1200, now);
        this.lowpassFilter.Q.setValueAtTime(0.5, now);
        break;
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(2, vol));
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
    }
  }

  public play(): void {
    if (this.isPlayingState || !this.audioBuffer) return;
    const ctx = this.initContext();

    this.sourceNode = ctx.createBufferSource();
    this.sourceNode.buffer = this.audioBuffer;
    this.sourceNode.playbackRate.value = this.playbackRate;

    this.gainNode = ctx.createGain();
    this.gainNode.gain.value = this.volume;

    this.highpassFilter = ctx.createBiquadFilter();
    this.lowpassFilter = ctx.createBiquadFilter();
    this.updateFilterNodes();

    // Route: source -> highpass -> lowpass -> gain -> destination
    this.sourceNode.connect(this.highpassFilter);
    this.highpassFilter.connect(this.lowpassFilter);
    this.lowpassFilter.connect(this.gainNode);
    this.gainNode.connect(ctx.destination);

    const offset = this.pauseOffset % this.audioBuffer.duration;
    this.sourceNode.start(0, offset);
    this.startTime = ctx.currentTime - offset;
    this.isPlayingState = true;

    this.sourceNode.onended = () => {
      if (this.isPlayingState && this.getCurrentTime() >= (this.audioBuffer?.duration || 0) - 0.05) {
        this.isPlayingState = false;
        this.pauseOffset = 0;
        this.stopTimer();
        if (this.onEnded) this.onEnded();
        if (this.onTimeUpdate && this.audioBuffer) {
          this.onTimeUpdate(0, this.audioBuffer.duration);
        }
      }
    };

    this.startTimer();
  }

  public pause(): void {
    if (!this.isPlayingState) return;
    this.pauseOffset = this.getCurrentTime();
    this.stopSource();
    this.isPlayingState = false;
    this.stopTimer();
  }

  public stop(): void {
    this.pauseOffset = 0;
    this.stopSource();
    this.isPlayingState = false;
    this.stopTimer();
  }

  public seek(targetSec: number): void {
    const wasPlaying = this.isPlayingState;
    if (wasPlaying) {
      this.pause();
    }
    const maxDuration = this.audioBuffer?.duration || 0;
    this.pauseOffset = Math.max(0, Math.min(targetSec, maxDuration));
    if (this.onTimeUpdate && this.audioBuffer) {
      this.onTimeUpdate(this.pauseOffset, this.audioBuffer.duration);
    }
    if (wasPlaying) {
      this.play();
    }
  }

  public getCurrentTime(): number {
    if (!this.isPlayingState || !this.audioCtx) {
      return this.pauseOffset;
    }
    return Math.min(this.audioBuffer?.duration || 0, this.audioCtx.currentTime - this.startTime);
  }

  public getDuration(): number {
    return this.audioBuffer?.duration || 0;
  }

  public isPlaying(): boolean {
    return this.isPlayingState;
  }

  private stopSource(): void {
    if (this.sourceNode) {
      try {
        this.sourceNode.stop();
        this.sourceNode.disconnect();
      } catch {
        // ignore already stopped
      }
      this.sourceNode = null;
    }
  }

  private startTimer(): void {
    this.stopTimer();
    this.timeUpdateInterval = window.setInterval(() => {
      if (this.onTimeUpdate && this.audioBuffer) {
        this.onTimeUpdate(this.getCurrentTime(), this.audioBuffer.duration);
      }
    }, 50);
  }

  private stopTimer(): void {
    if (this.timeUpdateInterval !== null) {
      clearInterval(this.timeUpdateInterval);
      this.timeUpdateInterval = null;
    }
  }

  public destroy(): void {
    this.stop();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      try {
        this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
    }
  }
}
