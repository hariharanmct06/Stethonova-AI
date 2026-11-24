import React, { useState } from 'react';
import { AppSettings, Patient, Recording } from '../types/stethonova';
import { WaveformCanvas } from '../components/WaveformCanvas';
import { AudioPlayer } from '../components/AudioPlayer';
import { SignalQualityBadge } from '../components/SignalQualityBadge';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { exportOrShareReportPdf } from '../services/reportGenerator';
import { getAnalysisService } from '../services/analysisService';
import {
  Heart,
  Wind,
  FileDown,
  Sparkles,
  ArrowLeft,
  Calendar,
  Clock,
  ShieldAlert,
  Info,
  Activity,
  AlertCircle,
  Share2,
} from 'lucide-react';

interface RecordingDetailViewProps {
  recording: Recording;
  patient: Patient;
  settings: AppSettings;
  onBack: () => void;
  onUpdateRecording: (updated: Recording) => Promise<void>;
}

export const RecordingDetailView: React.FC<RecordingDetailViewProps> = ({
  recording,
  patient,
  settings,
  onBack,
  onUpdateRecording,
}) => {
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [notes, setNotes] = useState<string>(recording.notes || '');
  const [isSavingNotes, setIsSavingNotes] = useState<boolean>(false);

  const isHeart = recording.examType === 'heart';
  const encounter =
    patient.encounters.find((e) => e.id === recording.encounterId) ||
    patient.encounters[0] || {
      id: recording.encounterId,
      patientId: patient.id,
      date: recording.timestamp,
      title: 'Clinical Auscultation',
      clinicianNotes: recording.notes || '',
      recordings: [recording],
      status: 'completed' as const,
    };

  const handleRequestAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const isDemo = recording.source === 'demo';
      const service = getAnalysisService(
        isDemo,
        settings.realModelApiEndpoint,
        settings.realModelApiKey
      );
      const analysisResult = await service.analyzeRecording(recording);

      const updated = {
        ...recording,
        analysis: analysisResult,
      };
      await onUpdateRecording(updated);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveNotes = async () => {
    setIsSavingNotes(true);
    try {
      const updated = { ...recording, notes };
      await onUpdateRecording(updated);
    } finally {
      setIsSavingNotes(false);
    }
  };

  const handleExportPdf = async () => {
    setIsExportingPdf(true);
    try {
      await exportOrShareReportPdf({
        patient,
        encounter,
        recording,
      });
    } catch {
      // Handled inside reportGenerator
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Back and Title Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="p-2 rounded-xl hover:bg-slate-100 text-navy-secondary touch-target flex items-center justify-center transition-colors"
              title="Return to patient encounters"
              aria-label="Back"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
                  {recording.siteLabel}
                </h1>
                <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-brand-100 text-brand-700">
                  {isHeart ? 'PCG Cardiac' : 'Pulmonary'}
                </span>
              </div>
              <p className="text-xs text-navy-secondary mt-0.5">
                Patient: <span className="font-bold text-navy-primary">{patient.name}</span> (
                {patient.displayId}) • {new Date(recording.timestamp).toLocaleString()}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={isExportingPdf}
            className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-md transition-all active:scale-95 flex items-center justify-center gap-2 self-start sm:self-auto touch-target"
          >
            <FileDown className="w-4 h-4" />
            <span>{isExportingPdf ? 'Generating PDF...' : 'Export PDF Report'}</span>
          </button>
        </div>

        {/* Incomplete / Interrupted Banner */}
        {recording.isIncomplete && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs text-red-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Incomplete Recording (Preserved):</span>
              <p className="mt-0.5">
                The connection dropped during audio acquisition. The initial {recording.durationSeconds}s segment was preserved for clinician review.
              </p>
            </div>
          </div>
        )}

        {/* Waveform Inspection Card */}
        <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-navy-secondary">Phonocardiogram (PCG) Tracing</span>
              <h3 className="text-sm font-extrabold text-navy-primary mt-0.5">
                Acoustic Inspection &amp; Audio Scrubbing
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-navy-muted">Data Source:</span>
              <span className="text-xs font-mono font-bold uppercase px-2 py-0.5 rounded bg-slate-100 text-navy-secondary">
                {recording.source}
              </span>
            </div>
          </div>

          <WaveformCanvas
            isLive={false}
            peaks={recording.waveformPeaks}
            durationSeconds={recording.durationSeconds}
            currentTime={currentTime}
            onSeek={(s) => setCurrentTime(s)}
            height={180}
            filterLabel={recording.appliedFilter.toUpperCase()}
          />

          <AudioPlayer
            audioBlob={recording.audioBlob}
            audioUrl={recording.audioUrl}
            initialFilter={recording.appliedFilter}
            onTimeUpdate={(cur) => setCurrentTime(cur)}
            seekTime={currentTime}
          />
        </div>

        {/* Vitals, Metrics & Signal Quality Card */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Signal Quality Card (Separate from clinical findings) */}
          <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-secondary">
              Acoustic Signal Quality
            </h3>
            <SignalQualityBadge quality={recording.signalQuality} showDetails />
          </div>

          {/* Vitals & Cadence (Real PCG Heart Rate or --) */}
          <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-navy-secondary">
              Calculated Cardiac Cadence
            </h3>
            <div className="space-y-2">
              <div className="flex items-baseline gap-3">
                <span className="text-3xl font-extrabold font-mono text-navy-primary">
                  {recording.estimatedHeartRate ? recording.estimatedHeartRate : '--'}
                </span>
                <span className="text-xs font-bold text-navy-secondary">
                  {recording.estimatedHeartRate ? 'BPM (Estimated Ventricular Rate)' : 'BPM Unavailable'}
                </span>
              </div>
              <p className="text-[11px] text-navy-muted leading-relaxed">
                Source: {recording.heartRateSource || 'PCG Shannon Energy Envelope Detection'}
              </p>
              <p className="text-[10px] text-navy-muted italic border-t border-border/80 pt-2">
                * Note: SpO2, ECG, and blood pressure sensors are not attached to this audio hardware configuration.
              </p>
            </div>
          </div>
        </div>

        {/* AI Analysis & Clinician Review Section */}
        <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/80">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-sm sm:text-base font-extrabold text-navy-primary">
                  Acoustic Analysis &amp; Findings
                </h3>
              </div>
              <p className="text-xs text-navy-secondary mt-0.5">
                Automated acoustic feature detection and pattern extraction.
              </p>
            </div>

            <button
              type="button"
              onClick={handleRequestAnalysis}
              disabled={isAnalyzing}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center justify-center gap-1.5 self-start sm:self-auto touch-target"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isAnalyzing ? 'Analyzing PCG Audio...' : 'Run Analysis'}</span>
            </button>
          </div>

          {recording.analysis ? (
            <div className="space-y-3.5">
              <div className="flex items-center gap-2">
                <span
                  className={`text-xs font-bold px-2.5 py-0.5 rounded-md ${
                    recording.analysis.status === 'sample_demo'
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : recording.analysis.status === 'not_configured'
                      ? 'bg-slate-100 text-navy-secondary'
                      : 'bg-emerald-100 text-accent-green'
                  }`}
                >
                  {recording.analysis.status === 'sample_demo'
                    ? 'Sample AI Result'
                    : recording.analysis.status === 'not_configured'
                    ? 'AI Analysis Not Configured'
                    : 'Live Observation'}
                </span>
                <span className="text-xs font-bold text-navy-primary">
                  {recording.analysis.headline}
                </span>
              </div>

              {recording.analysis.observations.length > 0 ? (
                <div className="space-y-2">
                  {recording.analysis.observations.map((obs, i) => (
                    <div
                      key={i}
                      className="p-3 bg-background rounded-xl border border-border/80 text-xs"
                    >
                      <span className="font-bold text-navy-primary block">{obs.title}</span>
                      <p className="text-navy-secondary mt-0.5 leading-relaxed">{obs.detail}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-navy-secondary">
                  AI analysis not configured. Please configure an analysis inference endpoint in Settings to process real patient audio.
                </div>
              )}

              {recording.analysis.cadenceDescription && (
                <p className="text-xs text-navy-secondary">
                  <strong>Cadence:</strong> {recording.analysis.cadenceDescription}
                </p>
              )}

              {/* Mandatory Clinical Disclaimer */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-navy-muted flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-navy-secondary shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-navy-primary">
                    Prototype – clinician review required
                  </span>
                  <p className="mt-0.5">
                    {recording.analysis.clinicianDisclaimer}. STETHONOVA AI is a software prototype and does not make definitive medical diagnoses without clinician evaluation.
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-navy-muted bg-slate-50/50 rounded-xl border border-border/80">
              No analysis has been requested for this recording yet. Click "Run Analysis" to generate acoustic observations.
            </div>
          )}
        </div>

        {/* Clinician Notes Editor */}
        <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-3">
          <label className="block text-xs font-bold text-navy-primary">
            Clinician Encounter Notes
          </label>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Add clinical findings, heart sound interpretations, or follow-up recommendations..."
            className="w-full p-3 bg-background border border-border rounded-xl text-xs text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleSaveNotes}
              disabled={isSavingNotes}
              className="px-4 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95"
            >
              {isSavingNotes ? 'Saving...' : 'Save Notes'}
            </button>
          </div>
        </div>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
