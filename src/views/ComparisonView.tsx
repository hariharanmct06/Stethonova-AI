import React, { useState } from 'react';
import { Patient, Recording } from '../types/stethonova';
import { WaveformCanvas } from '../components/WaveformCanvas';
import { AudioPlayer } from '../components/AudioPlayer';
import { SignalQualityBadge } from '../components/SignalQualityBadge';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { GitCompare, Calendar, Heart, Wind, ArrowRight, CheckCircle2 } from 'lucide-react';

interface ComparisonViewProps {
  patients: Patient[];
  selectedPatientId: string;
  onSelectPatientId: (id: string) => void;
  onNavigateDetail: (recordingId: string) => void;
}

export const ComparisonView: React.FC<ComparisonViewProps> = ({
  patients,
  selectedPatientId,
  onSelectPatientId,
  onNavigateDetail,
}) => {
  const [examTypeFilter, setExamTypeFilter] = useState<'all' | 'heart' | 'lungs'>('all');

  const patient = patients.find((p) => p.id === selectedPatientId) || patients[0];

  // Collect all recordings for this patient
  const allRecordings: Recording[] = [];
  if (patient) {
    for (const enc of patient.encounters) {
      for (const rec of enc.recordings) {
        allRecordings.push(rec);
      }
    }
  }

  // Filter recordings
  const filteredRecordings = allRecordings.filter(
    (r) => examTypeFilter === 'all' || r.examType === examTypeFilter
  );

  // Default to first two recordings if available
  const [recAId, setRecAId] = useState<string>(filteredRecordings[0]?.id || '');
  const [recBId, setRecBId] = useState<string>(
    filteredRecordings[1]?.id || filteredRecordings[0]?.id || ''
  );

  const recA = allRecordings.find((r) => r.id === recAId) || filteredRecordings[0];
  const recB = allRecordings.find((r) => r.id === recBId) || filteredRecordings[1];

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Top Header & Patient Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-primary" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
                Auscultation Comparison
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-navy-secondary mt-0.5">
              Compare longitudinal phonocardiograms and acoustic changes over time.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <label className="text-xs font-bold text-navy-secondary">Patient:</label>
            <select
              value={selectedPatientId}
              onChange={(e) => onSelectPatientId(e.target.value)}
              className="bg-surface border border-border rounded-xl px-3 py-2 text-xs font-bold text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary shadow-subtle"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.displayId})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filter by Exam Type */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-navy-muted">Filter exam:</span>
          {(['all', 'heart', 'lungs'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setExamTypeFilter(filter)}
              className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-colors ${
                examTypeFilter === filter
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface hover:bg-slate-100 border border-border text-navy-secondary'
              }`}
            >
              {filter === 'all' ? 'All Recordings' : filter}
            </button>
          ))}
        </div>

        {/* Dual Selection & Comparison Workspace */}
        {allRecordings.length < 2 ? (
          <div className="bg-surface rounded-2xl border border-border p-12 text-center text-xs text-navy-muted shadow-card">
            This patient needs at least two recordings to perform a comparison. Use "Record PCG" to capture another encounter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Slot A: Baseline / Prior Visit */}
            <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-4">
              <div className="space-y-1.5 pb-3 border-b border-border/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Recording A (Baseline)
                </span>
                <select
                  value={recA?.id || ''}
                  onChange={(e) => setRecAId(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {filteredRecordings.map((r) => (
                    <option key={r.id} value={r.id}>
                      {new Date(r.timestamp).toLocaleDateString()} — {r.siteLabel} (
                      {r.durationSeconds}s)
                    </option>
                  ))}
                </select>
              </div>

              {recA && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-extrabold text-navy-primary block">{recA.siteLabel}</span>
                      <span className="text-navy-secondary text-[11px]">
                        {new Date(recA.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {recA.estimatedHeartRate && (
                      <span className="text-sm font-mono font-extrabold text-navy-primary bg-slate-100 px-2.5 py-1 rounded-lg">
                        {recA.estimatedHeartRate} BPM
                      </span>
                    )}
                  </div>

                  <WaveformCanvas
                    isLive={false}
                    peaks={recA.waveformPeaks}
                    durationSeconds={recA.durationSeconds}
                    height={150}
                    filterLabel={recA.appliedFilter.toUpperCase()}
                  />

                  <AudioPlayer
                    audioBlob={recA.audioBlob}
                    audioUrl={recA.audioUrl}
                    initialFilter={recA.appliedFilter}
                  />

                  <div className="pt-2 flex items-center justify-between">
                    <SignalQualityBadge quality={recA.signalQuality} />
                    <button
                      type="button"
                      onClick={() => onNavigateDetail(recA.id)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <span>Full Detail</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Slot B: Follow-up / Comparative Visit */}
            <div className="bg-surface rounded-2xl border border-border p-5 shadow-card space-y-4">
              <div className="space-y-1.5 pb-3 border-b border-border/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-accent-orange">
                  Recording B (Follow-up)
                </span>
                <select
                  value={recB?.id || ''}
                  onChange={(e) => setRecBId(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {filteredRecordings.map((r) => (
                    <option key={r.id} value={r.id}>
                      {new Date(r.timestamp).toLocaleDateString()} — {r.siteLabel} (
                      {r.durationSeconds}s)
                    </option>
                  ))}
                </select>
              </div>

              {recB && (
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-extrabold text-navy-primary block">{recB.siteLabel}</span>
                      <span className="text-navy-secondary text-[11px]">
                        {new Date(recB.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {recB.estimatedHeartRate && (
                      <span className="text-sm font-mono font-extrabold text-navy-primary bg-slate-100 px-2.5 py-1 rounded-lg">
                        {recB.estimatedHeartRate} BPM
                      </span>
                    )}
                  </div>

                  <WaveformCanvas
                    isLive={false}
                    peaks={recB.waveformPeaks}
                    durationSeconds={recB.durationSeconds}
                    height={150}
                    filterLabel={recB.appliedFilter.toUpperCase()}
                  />

                  <AudioPlayer
                    audioBlob={recB.audioBlob}
                    audioUrl={recB.audioUrl}
                    initialFilter={recB.appliedFilter}
                  />

                  <div className="pt-2 flex items-center justify-between">
                    <SignalQualityBadge quality={recB.signalQuality} />
                    <button
                      type="button"
                      onClick={() => onNavigateDetail(recB.id)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                    >
                      <span>Full Detail</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
