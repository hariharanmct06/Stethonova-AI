import React, { useState, useEffect, useRef } from 'react';
import {
  AuscultationSite,
  ExamType,
  ListeningFilter,
  Patient,
  Recording,
  TransportState,
  TransportType,
} from '../types/stethonova';
import { HEART_SITES, LUNG_SITES } from '../constants/auscultation';
import { DeviceManager } from '../services/DeviceManager';
import {
  encodeWAV,
  extractWaveformPeaks,
  assessSignalQuality,
  estimateHeartRateFromPCG,
} from '../services/audioEngine';
import { WaveformCanvas } from '../components/WaveformCanvas';
import { BodySiteSelector } from '../components/BodySiteSelector';
import { AudioPlayer } from '../components/AudioPlayer';
import { SignalQualityBadge } from '../components/SignalQualityBadge';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { getDeviceStatusPresentation } from '../constants/deviceStatus';
import {
  Heart,
  Wind,
  Square,
  Play,
  Save,
  Trash2,
  AlertCircle,
  Clock,
  ShieldCheck,
  Radio,
} from 'lucide-react';

interface RecordViewProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatientId: (id: string) => void;
  deviceState: TransportState;
  transportType: TransportType;
  onConnectDevice: () => void;
  onSaveRecording: (recording: Recording) => Promise<boolean | void>;
  onNavigateDetail: (recordingId: string) => void;
}

export const RecordView: React.FC<RecordViewProps> = ({
  patients,
  selectedPatientId,
  onSelectPatientId,
  deviceState,
  transportType,
  onConnectDevice,
  onSaveRecording,
  onNavigateDetail,
}) => {
  const [examType, setExamType] = useState<ExamType>('heart');
  const [workflowMode, setWorkflowMode] = useState<'guided' | 'free'>('guided');
  const [selectedSite, setSelectedSite] = useState<AuscultationSite>('mitral');
  const [targetDuration, setTargetDuration] = useState<number>(15);
  const [activeFilter, setActiveFilter] = useState<ListeningFilter>('bell');

  // Recording State Machine: 'idle' | 'recording' | 'review'
  const [recordState, setRecordState] = useState<'idle' | 'recording' | 'review'>('idle');
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [liveChunk, setLiveChunk] = useState<Float32Array | null>(null);
  const [isClippingLive, setIsClippingLive] = useState<boolean>(false);
  const [interruptedAlert, setInterruptedAlert] = useState<boolean>(false);

  // Buffer accumulator for the recording session
  const accumulatedChunksRef = useRef<Float32Array[]>([]);
  const timerIntervalRef = useRef<number | null>(null);

  // Review stage data
  const [capturedRecording, setCapturedRecording] = useState<Recording | null>(null);
  const [clinicianNotes, setClinicianNotes] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Sites completed in this session
  const [completedSites, setCompletedSites] = useState<AuscultationSite[]>([]);

  const activePatient =
    patients.find((p) => p.id === selectedPatientId) || patients[0];

  const sites = examType === 'heart' ? HEART_SITES : LUNG_SITES;
  const currentSiteInfo = sites.find((s) => s.id === selectedSite) || sites[0];

  // Subscribe to live audio chunks from DeviceManager
  useEffect(() => {
    const manager = DeviceManager.getInstance();
    const unsub = manager.onAudioChunk((chunk) => {
      setLiveChunk(chunk);

      // Check clipping in live chunk
      let hasClip = false;
      for (let i = 0; i < chunk.length; i++) {
        if (Math.abs(chunk[i]) >= 0.98) {
          hasClip = true;
          break;
        }
      }
      setIsClippingLive(hasClip);

      // If currently recording, accumulate chunk
      if (recordState === 'recording') {
        accumulatedChunksRef.current.push(new Float32Array(chunk));
      }
    });

    return () => unsub();
  }, [recordState]);

  // Handle dropped connection during active recording
  useEffect(() => {
    if (recordState === 'recording' && deviceState === 'disconnected') {
      // Preserve whatever has been captured so far!
      stopRecordingAndPrepareReview(true);
      setInterruptedAlert(true);
    }
  }, [deviceState, recordState]);

  // Handle Exam Type toggle
  const handleToggleExamType = (type: ExamType) => {
    if (recordState === 'recording') return;
    setExamType(type);
    if (type === 'heart') {
      setSelectedSite('mitral');
      setActiveFilter('bell');
    } else {
      setSelectedSite('anterior_lung_upper_r');
      setActiveFilter('pulmonary');
    }
  };

  const startRecordingSession = async () => {
    const manager = DeviceManager.getInstance();

    // If device is not connected, prompt to connect
    if (deviceState !== 'connected' && deviceState !== 'streaming') {
      try {
        await manager.connect();
      } catch {
        return;
      }
    }

    accumulatedChunksRef.current = [];
    setElapsedSeconds(0);
    setInterruptedAlert(false);
    setRecordState('recording');

    // Start streaming from device
    await manager.startStreaming(examType);

    // Start timer interval (updates every 100ms)
    const startTime = Date.now();
    timerIntervalRef.current = window.setInterval(() => {
      const elapsed = (Date.now() - startTime) / 1000;
      setElapsedSeconds(elapsed);

      // Auto-stop when target duration reached
      if (targetDuration > 0 && elapsed >= targetDuration) {
        stopRecordingAndPrepareReview(false);
      }
    }, 100);
  };

  const stopRecordingAndPrepareReview = async (isIncomplete: boolean = false) => {
    if (timerIntervalRef.current !== null) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    const manager = DeviceManager.getInstance();
    try {
      await manager.stopStreaming();
    } catch {
      // ignore
    }

    // Concatenate all accumulated chunks
    const chunks = accumulatedChunksRef.current;
    let totalSamples = 0;
    for (const c of chunks) totalSamples += c.length;

    const fullBuffer = new Float32Array(totalSamples);
    let offset = 0;
    for (const c of chunks) {
      fullBuffer.set(c, offset);
      offset += c.length;
    }

    const sampleRate = manager.getDeviceInfo().sampleRate || 8000;
    const duration = totalSamples > 0 ? totalSamples / sampleRate : elapsedSeconds;

    // Build authentic WAV Blob and extract metrics
    const wavBlob = encodeWAV(fullBuffer, sampleRate);
    const audioUrl = URL.createObjectURL(wavBlob);
    const peaks = extractWaveformPeaks(fullBuffer, 280);
    const quality = assessSignalQuality(fullBuffer, sampleRate);
    const hr = estimateHeartRateFromPCG(fullBuffer, sampleRate, examType);

    const recId = `rec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const encId = `enc-${new Date().toISOString().slice(0, 10)}`;

    const newRec: Recording = {
      id: recId,
      patientId: activePatient?.id || 'unknown',
      encounterId: encId,
      examType,
      site: selectedSite,
      siteLabel: currentSiteInfo.name,
      timestamp: new Date().toISOString(),
      durationSeconds: Number(duration.toFixed(1)),
      sampleRate,
      source: transportType,
      audioBlob: wavBlob,
      audioUrl,
      waveformPeaks: peaks,
      estimatedHeartRate: hr.bpm,
      heartRateSource: hr.source,
      signalQuality: quality,
      appliedFilter: activeFilter,
      isIncomplete,
    };

    setCapturedRecording(newRec);
    setClinicianNotes('');
    setRecordState('review');
  };

  const handleDiscard = () => {
    if (capturedRecording?.audioUrl) {
      URL.revokeObjectURL(capturedRecording.audioUrl);
    }
    setCapturedRecording(null);
    setRecordState('idle');
    setElapsedSeconds(0);
    setInterruptedAlert(false);
  };

  const handleSave = async () => {
    if (!capturedRecording) return;
    setIsSaving(true);
    try {
      const recToSave = {
        ...capturedRecording,
        notes: clinicianNotes,
      };

      const saved = await onSaveRecording(recToSave);
      if (saved === false) return;

      setCompletedSites((prev) => [...prev, capturedRecording.site]);

      // If in guided mode, automatically advance to next site
      if (workflowMode === 'guided') {
        const nextSiteIdx = sites.findIndex((s) => s.id === capturedRecording.site) + 1;
        if (nextSiteIdx < sites.length) {
          setSelectedSite(sites[nextSiteIdx].id);
        }
      }

      // Transition to Detail View
      onNavigateDetail(recToSave.id);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Top Header & Patient Selection Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-surface p-4 sm:p-5 rounded-2xl border border-border shadow-subtle">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <label htmlFor="record-patient-select" className="text-xs font-bold text-navy-secondary shrink-0">
              Active Patient:
            </label>
            <select
              id="record-patient-select"
              value={selectedPatientId}
              onChange={(e) => onSelectPatientId(e.target.value)}
              disabled={recordState === 'recording'}
              className="min-h-[44px] bg-background border border-border rounded-xl px-3.5 py-2 text-xs font-bold text-navy-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.displayId})
                </option>
              ))}
            </select>
          </div>

          {/* Exam Mode Toggle: Heart vs Lungs */}
          <div
            className="grid grid-cols-2 md:flex items-center bg-background p-1 rounded-xl border border-border w-full md:w-auto"
            role="group"
            aria-label="Auscultation exam mode"
          >
            <button
              type="button"
              onClick={() => handleToggleExamType('heart')}
              disabled={recordState === 'recording'}
              aria-pressed={examType === 'heart'}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all ${
                examType === 'heart'
                  ? 'bg-surface text-red-600 shadow-sm'
                  : 'text-navy-secondary hover:text-navy-primary'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>Heart (Cardiac)</span>
            </button>
            <button
              type="button"
              onClick={() => handleToggleExamType('lungs')}
              disabled={recordState === 'recording'}
              aria-pressed={examType === 'lungs'}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all ${
                examType === 'lungs'
                  ? 'bg-surface text-primary shadow-sm'
                  : 'text-navy-secondary hover:text-navy-primary'
              }`}
            >
              <Wind className="w-3.5 h-3.5 shrink-0" />
              <span>Lungs (Pulmonary)</span>
            </button>
          </div>
        </div>

        {/* Demo vs Hardware Status Notice */}
        {(() => {
          const statusInfo = getDeviceStatusPresentation(deviceState, transportType);
          if (transportType === 'demo') {
            return (
              <div className="bg-accent-orange-soft border border-accent-orange/35 rounded-2xl p-3.5 sm:px-5 text-xs text-amber-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-accent-orange shrink-0 mt-0.5 sm:mt-0" />
                  <div>
                    <span className="font-bold">Demo Audio Active: </span>
                    <span>Simulated heart &amp; lung signals are labelled Demo and do not come from live patient hardware.</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onConnectDevice}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-amber-50 border border-accent-orange/40 text-amber-950 font-bold text-xs shrink-0 touch-target self-start sm:self-auto"
                >
                  Connect My StethoNova
                </button>
              </div>
            );
          }
          if (!statusInfo.isRealHardwareConnected) {
            return (
              <div className="bg-primary-soft/70 border border-primary/25 rounded-2xl p-3.5 sm:px-5 text-xs text-navy-primary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start sm:items-center gap-2.5">
                  <Radio className="w-4 h-4 text-primary shrink-0 mt-0.5 sm:mt-0" />
                  <div>
                    <span className="font-bold">Device {statusInfo.label}: </span>
                    <span className="text-navy-secondary">{statusInfo.description}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onConnectDevice}
                  className="px-3.5 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs shrink-0 touch-target self-start sm:self-auto"
                >
                  Connect My StethoNova
                </button>
              </div>
            );
          }
          return null;
        })()}

        {/* Dropped Connection Alert */}
        {interruptedAlert && (
          <div className="bg-accent-orange-soft border border-accent-orange/40 rounded-2xl p-4 text-xs text-amber-950 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-accent-orange shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Hardware Connection Interrupted Mid-Auscultation</p>
              <p className="mt-1 leading-relaxed">
                The device disconnected during acquisition. Stethonova AI preserved the captured segment ({capturedRecording?.durationSeconds}s) and marked it incomplete. You may save or discard below.
              </p>
            </div>
          </div>
        )}

        {/* Main Recording Workspace Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Anatomical Body Region & Site Selector (5 cols on laptop) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between text-xs px-1">
              <span className="font-bold text-navy-secondary uppercase tracking-wider text-[11px]">
                Exam Workflow
              </span>
              <div className="flex items-center gap-1 bg-surface rounded-xl p-1 border border-border" role="group" aria-label="Workflow mode">
                <button
                  type="button"
                  onClick={() => setWorkflowMode('guided')}
                  aria-pressed={workflowMode === 'guided'}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    workflowMode === 'guided' ? 'bg-primary text-white shadow-sm' : 'text-navy-secondary hover:text-navy-primary'
                  }`}
                >
                  Guided Tour
                </button>
                <button
                  type="button"
                  onClick={() => setWorkflowMode('free')}
                  aria-pressed={workflowMode === 'free'}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                    workflowMode === 'free' ? 'bg-primary text-white shadow-sm' : 'text-navy-secondary hover:text-navy-primary'
                  }`}
                >
                  Free Pick
                </button>
              </div>
            </div>

            <BodySiteSelector
              examType={examType}
              selectedSite={selectedSite}
              onSelectSite={(site) => {
                if (recordState !== 'recording') setSelectedSite(site);
              }}
              completedSites={completedSites}
              isReadOnly={recordState === 'recording'}
            />
          </div>

          {/* Waveform & Recording Control Area (7 cols on laptop) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Live or Static Review Waveform */}
            {recordState === 'review' && capturedRecording ? (
              <div className="space-y-4">
                <div className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-primary">Recorded Phonocardiogram</span>
                      <h3 className="text-base font-extrabold text-navy-primary mt-0.5">
                        {capturedRecording.siteLabel}
                      </h3>
                    </div>
                    <SignalQualityBadge quality={capturedRecording.signalQuality} showDetails />
                  </div>

                  <WaveformCanvas
                    isLive={false}
                    peaks={capturedRecording.waveformPeaks}
                    durationSeconds={capturedRecording.durationSeconds}
                    height={160}
                    filterLabel={activeFilter.toUpperCase()}
                  />

                  {/* Web Audio Player for Immediate Replay */}
                  <AudioPlayer
                    audioBlob={capturedRecording.audioBlob}
                    audioUrl={capturedRecording.audioUrl}
                    initialFilter={activeFilter}
                    onFilterChange={(f) => setActiveFilter(f)}
                  />
                </div>

                {/* Clinician Note Entry & Save Actions */}
                <div className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card space-y-3">
                  <label htmlFor="record-clinician-notes" className="clinical-label mb-0">
                    Clinician Auscultation Notes
                  </label>
                  <textarea
                    id="record-clinician-notes"
                    rows={2}
                    value={clinicianNotes}
                    onChange={(e) => setClinicianNotes(e.target.value)}
                    placeholder="Enter immediate auscultation observations for this encounter..."
                    className="clinical-input min-h-[76px]"
                  />

                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handleDiscard}
                      className="px-4 py-2.5 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 text-xs font-bold transition-all active:scale-95 flex items-center gap-2 touch-target"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span>Discard</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={isSaving}
                      className="px-6 py-2.5 rounded-xl bg-accent-green hover:bg-accent-green-hover text-white text-xs font-bold shadow-md transition-all active:scale-95 flex items-center gap-2 touch-target"
                    >
                      <Save className="w-4 h-4 shrink-0" />
                      <span>{isSaving ? 'Saving...' : 'Save to Encounter'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Live Oscilloscope Workspace */
              <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-navy-secondary">Active Landmark</span>
                    <h3 className="text-base font-extrabold text-navy-primary mt-0.5">
                      {currentSiteInfo.name}
                    </h3>
                  </div>

                  {/* Preset Duration Selector */}
                  <div className="flex items-center gap-1 bg-background p-1 rounded-xl border border-border self-start sm:self-auto" role="group" aria-label="Recording duration">
                    <Clock className="w-3.5 h-3.5 text-navy-muted ml-1.5 mr-0.5" aria-hidden="true" />
                    {[15, 30, 60].map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setTargetDuration(dur)}
                        disabled={recordState === 'recording'}
                        aria-pressed={targetDuration === dur}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                          targetDuration === dur
                            ? 'bg-primary text-white shadow-sm'
                            : 'text-navy-secondary hover:text-navy-primary'
                        }`}
                      >
                        {dur}s
                      </button>
                    ))}
                  </div>
                </div>

                {/* Real-time Oscilloscope Canvas */}
                <WaveformCanvas
                  isLive={true}
                  liveChunk={liveChunk}
                  isClipping={isClippingLive}
                  height={180}
                  filterLabel={`${activeFilter.toUpperCase()} (Live Stream)`}
                />

                {/* Recording Progress & Action Trigger */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                  <div className="text-xs text-navy-secondary flex items-center gap-2 tabular-nums">
                    <span className="font-mono text-base font-extrabold text-navy-primary">
                      {elapsedSeconds.toFixed(1)}s
                    </span>
                    <span>/</span>
                    <span className="font-mono text-xs">{targetDuration}s</span>
                    {recordState === 'recording' && (
                      <span className="flex items-center gap-1.5 text-accent-orange font-bold text-xs ml-2">
                        <span className="w-2 h-2 rounded-full bg-accent-orange animate-ping" aria-hidden="true" />
                        RECORDING
                      </span>
                    )}
                  </div>

                  {recordState === 'recording' ? (
                    <button
                      type="button"
                      onClick={() => stopRecordingAndPrepareReview(false)}
                      className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-accent-orange hover:bg-accent-orange-hover text-white text-xs font-extrabold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 touch-target"
                    >
                      <Square className="w-4 h-4 fill-current shrink-0" />
                      <span>Stop &amp; Review</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startRecordingSession}
                      className="w-full sm:w-auto px-8 py-3.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-extrabold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 touch-target"
                    >
                      <Play className="w-4 h-4 fill-current ml-0.5 shrink-0" />
                      <span>Start Auscultation Recording</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
