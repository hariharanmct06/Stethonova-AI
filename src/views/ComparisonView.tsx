import React, { useState } from 'react';
import { Patient, Recording } from '../types/stethonova';
import { WaveformCanvas } from '../components/WaveformCanvas';
import { AudioPlayer } from '../components/AudioPlayer';
import { SignalQualityBadge } from '../components/SignalQualityBadge';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { GitCompare, ArrowRight } from 'lucide-react';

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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Top Header & Patient Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <GitCompare className="w-5 h-5 text-primary shrink-0" />
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
                Auscultation Comparison
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-navy-secondary mt-1">
              Compare longitudinal phonocardiograms and acoustic changes over time.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <label htmlFor="comparison-patient-select" className="text-xs font-bold text-navy-secondary shrink-0">
              Patient:
            </label>
            <select
              id="comparison-patient-select"
              value={selectedPatientId}
              onChange={(e) => onSelectPatientId(e.target.value)}
              className="min-h-[44px] bg-surface border border-border rounded-xl px-3.5 py-2 text-xs font-bold text-navy-primary focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary shadow-subtle"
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
        <div className="flex items-center flex-wrap gap-2" role="group" aria-label="Filter exam type">
          <span className="text-xs font-bold text-navy-secondary mr-1">Filter exam:</span>
          {(['all', 'heart', 'lungs'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setExamTypeFilter(filter)}
              aria-pressed={examTypeFilter === filter}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors ${
                examTypeFilter === filter
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface hover:bg-slate-50 border border-border text-navy-secondary'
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
            <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
              <div className="space-y-2 pb-4 border-b border-border/80">
                <label htmlFor="compare-slot-a" className="text-[11px] font-bold uppercase tracking-wider text-primary block">
                  Recording A (Baseline)
                </label>
                <select
                  id="compare-slot-a"
                  value={recA?.id || ''}
                  onChange={(e) => setRecAId(e.target.value)}
                  className="clinical-input font-bold"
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
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-navy-primary truncate">{recA.siteLabel}</span>
                        {recA.source === 'demo' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-accent-orange-soft text-amber-900 border border-accent-orange/35 shrink-0">
                            Demo
                          </span>
                        )}
                      </div>
                      <span className="text-navy-secondary text-[11px] block mt-0.5">
                        {new Date(recA.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {recA.estimatedHeartRate && (
                      <span className="text-xs sm:text-sm font-mono font-extrabold text-navy-primary bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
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

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <SignalQualityBadge quality={recA.signalQuality} />
                    <button
                      type="button"
                      onClick={() => onNavigateDetail(recA.id)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
                    >
                      <span>Full Detail</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* Slot B: Follow-up / Comparative Visit */}
            <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
              <div className="space-y-2 pb-4 border-b border-border/80">
                <label htmlFor="compare-slot-b" className="text-[11px] font-bold uppercase tracking-wider text-accent-orange block">
                  Recording B (Follow-up)
                </label>
                <select
                  id="compare-slot-b"
                  value={recB?.id || ''}
                  onChange={(e) => setRecBId(e.target.value)}
                  className="clinical-input font-bold"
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
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-extrabold text-navy-primary truncate">{recB.siteLabel}</span>
                        {recB.source === 'demo' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-accent-orange-soft text-amber-900 border border-accent-orange/35 shrink-0">
                            Demo
                          </span>
                        )}
                      </div>
                      <span className="text-navy-secondary text-[11px] block mt-0.5">
                        {new Date(recB.timestamp).toLocaleString()}
                      </span>
                    </div>
                    {recB.estimatedHeartRate && (
                      <span className="text-xs sm:text-sm font-mono font-extrabold text-navy-primary bg-slate-100 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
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

                  <div className="pt-2 flex items-center justify-between gap-2">
                    <SignalQualityBadge quality={recB.signalQuality} />
                    <button
                      type="button"
                      onClick={() => onNavigateDetail(recB.id)}
                      className="text-xs font-bold text-primary hover:underline flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
                    >
                      <span>Full Detail</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
