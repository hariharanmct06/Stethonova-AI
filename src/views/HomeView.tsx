import React from 'react';
import { Patient, Recording, TransportState, TransportType } from '../types/stethonova';
import {
  Users,
  Stethoscope,
  Radio,
  Plus,
  PlayCircle,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Heart,
  Wind,
} from 'lucide-react';
import { MandatoryCredit } from '../components/MandatoryCredit';

interface HomeViewProps {
  patients: Patient[];
  isLoading?: boolean;
  deviceState: TransportState;
  transportType: TransportType;
  onNavigateTab: (tab: 'patients' | 'record' | 'device' | 'settings') => void;
  onSelectPatient: (patientId: string) => void;
  onSelectRecording: (recordingId: string) => void;
  onAddPatientModal: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  patients,
  isLoading = false,
  deviceState,
  transportType,
  onNavigateTab,
  onSelectPatient,
  onSelectRecording,
  onAddPatientModal,
}) => {
  // Compute total counts
  const totalPatients = patients.length;
  let totalEncounters = 0;
  let totalRecordings = 0;
  const recentRecordings: Recording[] = [];

  for (const p of patients) {
    totalEncounters += p.encounters.length;
    for (const enc of p.encounters) {
      totalRecordings += enc.recordings.length;
      for (const rec of enc.recordings) {
        recentRecordings.push(rec);
      }
    }
  }

  // Sort recordings newest first, take top 4
  recentRecordings.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  const topRecordings = recentRecordings.slice(0, 4);
  const topPatients = patients.slice(0, 4);

  const isDeviceReady = deviceState === 'connected' || deviceState === 'streaming';

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Clinician Greeting & Demo Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
              Clinical Workspace
            </h1>
            <p className="text-xs sm:text-sm text-navy-secondary mt-1">
              Welcome to STETHONOVA AI. Monitor patient auscultations and phonocardiogram telemetry.
            </p>
          </div>

          {transportType === 'demo' && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-accent-orange-soft border border-accent-orange/35 text-xs font-semibold text-amber-900 self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-accent-orange shrink-0" />
              <span>Demo Mode Active (Synthetic Hardware)</span>
            </div>
          )}
        </div>

        {/* Quick Main Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onNavigateTab('record')}
            className="p-5 rounded-2xl bg-primary hover:bg-primary-hover text-white text-left shadow-card hover:shadow-modal transition-all active:scale-[0.99] flex items-center justify-between gap-4 group touch-target"
          >
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-100 block">
                Auscultation
              </span>
              <span className="text-base font-extrabold mt-1 block">New Recording</span>
              <p className="text-xs text-blue-100/95 mt-1">Capture live PCG waveform</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
          </button>

          <button
            type="button"
            onClick={onAddPatientModal}
            className="p-5 rounded-2xl bg-surface hover:bg-slate-50/80 border border-border hover:border-border-strong text-left shadow-card hover:shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between gap-4 group touch-target"
          >
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted block">
                Clinical Directory
              </span>
              <span className="text-base font-extrabold text-navy-primary mt-1 block">
                Add Patient
              </span>
              <p className="text-xs text-navy-secondary mt-1">Create encounter profile</p>
            </div>
            <div className="w-11 h-11 rounded-xl bg-brand-50 text-primary flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
              <Plus className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('device')}
            className="p-5 rounded-2xl bg-surface hover:bg-slate-50/80 border border-border hover:border-border-strong text-left shadow-card hover:shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between gap-4 group touch-target"
          >
            <div className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted block">
                Hardware Link
              </span>
              <span className="text-base font-extrabold text-navy-primary mt-1 block">
                {isDeviceReady ? 'Device Connected' : 'Connect ESP32'}
              </span>
              <p className="text-xs text-navy-secondary mt-1 truncate">
                {transportType.toUpperCase()} mode ({deviceState})
              </p>
            </div>
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform ${
                isDeviceReady
                  ? 'bg-emerald-50 text-accent-green'
                  : 'bg-slate-100 text-navy-secondary'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Clinical Statistics Metrics Bar */}
        <div className="grid grid-cols-3 bg-surface rounded-2xl border border-border shadow-subtle divide-x divide-border">
          <div className="p-4 sm:px-6">
            <span className="text-xs text-navy-secondary font-medium block">Patients</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-1 tabular-nums">
              {isLoading ? '--' : totalPatients}
            </p>
          </div>
          <div className="p-4 sm:px-6">
            <span className="text-xs text-navy-secondary font-medium block">Encounters</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-1 tabular-nums">
              {isLoading ? '--' : totalEncounters}
            </p>
          </div>
          <div className="p-4 sm:px-6">
            <span className="text-xs text-navy-secondary font-medium block">Recordings</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-1 tabular-nums">
              {isLoading ? '--' : totalRecordings}
            </p>
          </div>
        </div>

        {/* Dual Column Section: Recent Patients & Recent Recordings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Patients */}
          <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border/70">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-primary shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-navy-primary">Recent Patients</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('patients')}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-navy-secondary">
                  Loading patient records…
                </div>
              ) : topPatients.length === 0 ? (
                <div className="py-8 text-center text-xs text-navy-muted">
                  No patient records found yet.
                </div>
              ) : (
                topPatients.map((patient) => (
                  <button
                    key={patient.id}
                    type="button"
                    onClick={() => onSelectPatient(patient.id)}
                    className="w-full p-3.5 rounded-xl border border-border hover:border-primary/50 hover:bg-slate-50/80 transition-all text-left flex items-center justify-between gap-3 group touch-target"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-xs sm:text-sm text-navy-primary group-hover:text-primary transition-colors truncate">
                          {patient.name}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-100 text-navy-secondary font-mono shrink-0">
                          {patient.displayId}
                        </span>
                      </div>
                      <p className="text-xs text-navy-secondary truncate mt-1">
                        {patient.age} yrs • {patient.sex} • {patient.location}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-navy-muted group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </button>
                ))
              )}
            </div>
          </section>

          {/* Recent Auscultations */}
          <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-border/70">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-primary shrink-0" />
                <h2 className="text-sm sm:text-base font-bold text-navy-primary">Recent Auscultations</h2>
              </div>
              <span className="text-xs text-navy-muted font-medium">Phonocardiograms</span>
            </div>

            <div className="space-y-2.5 flex-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-navy-secondary">
                  Loading auscultation recordings…
                </div>
              ) : topRecordings.length === 0 ? (
                <div className="py-8 text-center text-xs text-navy-muted">
                  No auscultation recordings captured yet.
                </div>
              ) : (
                topRecordings.map((rec) => {
                  const pat = patients.find((p) => p.id === rec.patientId);
                  const isHeart = rec.examType === 'heart';
                  const dateStr = new Date(rec.timestamp).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });

                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => onSelectRecording(rec.id)}
                      className="w-full p-3.5 rounded-xl border border-border hover:border-primary/50 hover:bg-slate-50/80 transition-all text-left flex items-center justify-between gap-3 group touch-target"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isHeart ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-primary'
                          }`}
                        >
                          {isHeart ? <Heart className="w-4 h-4 fill-current" /> : <Wind className="w-4 h-4" />}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs sm:text-sm text-navy-primary group-hover:text-primary transition-colors truncate">
                              {pat?.name || 'Patient'}
                            </span>
                            <span className="text-[11px] text-navy-muted shrink-0">• {dateStr}</span>
                          </div>
                          <p className="text-xs text-navy-secondary truncate mt-1">
                            {rec.siteLabel} ({rec.durationSeconds}s)
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {rec.estimatedHeartRate && (
                          <span className="font-mono text-xs font-bold text-navy-primary bg-slate-100 px-2 py-1 rounded-lg tabular-nums">
                            {rec.estimatedHeartRate} BPM
                          </span>
                        )}
                        <PlayCircle className="w-4 h-4 text-primary group-hover:scale-105 transition-transform" />
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>
        </div>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
