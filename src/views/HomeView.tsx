import React from 'react';
import { Patient, Recording, TransportState, TransportType } from '../types/stethonova';
import {
  Users,
  Stethoscope,
  Radio,
  Plus,
  PlayCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  ChevronRight,
  Heart,
  Wind,
} from 'lucide-react';
import { MandatoryCredit } from '../components/MandatoryCredit';

interface HomeViewProps {
  patients: Patient[];
  deviceState: TransportState;
  transportType: TransportType;
  onNavigateTab: (tab: 'patients' | 'record' | 'device' | 'settings') => void;
  onSelectPatient: (patientId: string) => void;
  onSelectRecording: (recordingId: string) => void;
  onAddPatientModal: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  patients,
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

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        {/* Clinician Greeting & Demo Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
              Clinical Workspace
            </h1>
            <p className="text-xs sm:text-sm text-navy-secondary mt-0.5">
              Welcome to STETHONOVA AI. Monitor patient auscultations and phonocardiogram telemetry.
            </p>
          </div>

          {transportType === 'demo' && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-accent-orange-soft border border-accent-orange/40 text-xs font-bold text-accent-orange self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-accent-orange shrink-0" />
              <span>Demo Mode Active (Synthetic Hardware)</span>
            </div>
          )}
        </div>

        {/* Quick Main Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <button
            type="button"
            onClick={() => onNavigateTab('record')}
            className="p-4 rounded-2xl bg-primary hover:bg-primary-hover text-white text-left shadow-card hover:shadow-modal transition-all active:scale-[0.99] flex items-center justify-between group touch-target"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-200 block">
                Auscultation
              </span>
              <span className="text-base font-extrabold mt-0.5 block">New Recording</span>
              <p className="text-xs text-blue-100 mt-1">Capture live PCG waveform</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Stethoscope className="w-5 h-5 text-white" />
            </div>
          </button>

          <button
            type="button"
            onClick={onAddPatientModal}
            className="p-4 rounded-2xl bg-surface hover:bg-slate-50 border border-border text-left shadow-card hover:shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between group touch-target"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted block">
                Clinical Directory
              </span>
              <span className="text-base font-extrabold text-navy-primary mt-0.5 block">
                Add Patient
              </span>
              <p className="text-xs text-navy-secondary mt-1">Create encounter profile</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-brand-50 text-primary flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
              <Plus className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateTab('device')}
            className="p-4 rounded-2xl bg-surface hover:bg-slate-50 border border-border text-left shadow-card hover:shadow-subtle transition-all active:scale-[0.99] flex items-center justify-between group touch-target"
          >
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted block">
                Hardware Link
              </span>
              <span className="text-base font-extrabold text-navy-primary mt-0.5 block">
                {deviceState === 'connected' || deviceState === 'streaming'
                  ? 'Device Connected'
                  : 'Connect ESP32'}
              </span>
              <p className="text-xs text-navy-secondary mt-1">
                {transportType.toUpperCase()} mode ({deviceState})
              </p>
            </div>
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform ${
                deviceState === 'connected' || deviceState === 'streaming'
                  ? 'bg-emerald-50 text-accent-green'
                  : 'bg-slate-100 text-navy-secondary'
              }`}
            >
              <Radio className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Clinical Statistics Metrics Bar */}
        <div className="grid grid-cols-3 gap-3 bg-surface p-4 rounded-2xl border border-border shadow-subtle">
          <div className="border-r border-border pr-3">
            <span className="text-xs text-navy-secondary font-medium">Patients</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-0.5">{totalPatients}</p>
          </div>
          <div className="border-r border-border px-3">
            <span className="text-xs text-navy-secondary font-medium">Encounters</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-0.5">{totalEncounters}</p>
          </div>
          <div className="pl-3">
            <span className="text-xs text-navy-secondary font-medium">Recordings</span>
            <p className="text-xl sm:text-2xl font-extrabold text-navy-primary mt-0.5">{totalRecordings}</p>
          </div>
        </div>

        {/* Dual Column Section: Recent Patients & Recent Recordings */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Patients */}
          <div className="bg-surface rounded-2xl border border-border p-5 shadow-card flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-bold text-navy-primary">Recent Patients</h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('patients')}
                className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5 flex-1">
              {topPatients.map((patient) => (
                <button
                  key={patient.id}
                  type="button"
                  onClick={() => onSelectPatient(patient.id)}
                  className="w-full p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-slate-50/70 transition-all text-left flex items-center justify-between group touch-target"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs sm:text-sm text-navy-primary group-hover:text-primary transition-colors truncate">
                        {patient.name}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-navy-secondary font-mono">
                        {patient.displayId}
                      </span>
                    </div>
                    <p className="text-xs text-navy-secondary truncate mt-0.5">
                      {patient.age} yrs • {patient.sex} • {patient.location}
                    </p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-navy-muted group-hover:text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
          </div>

          {/* Recent Auscultations */}
          <div className="bg-surface rounded-2xl border border-border p-5 shadow-card flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-4 h-4 text-primary" />
                <h2 className="text-sm font-bold text-navy-primary">Recent Auscultations</h2>
              </div>
              <span className="text-xs text-navy-muted">Phonocardiograms</span>
            </div>

            <div className="space-y-2.5 flex-1">
              {topRecordings.map((rec) => {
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
                    className="w-full p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-slate-50/70 transition-all text-left flex items-center justify-between group touch-target"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-2">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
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
                          <span className="text-[10px] text-navy-muted">• {dateStr}</span>
                        </div>
                        <p className="text-xs text-navy-secondary truncate mt-0.5">
                          {rec.siteLabel} ({rec.durationSeconds}s)
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {rec.estimatedHeartRate && (
                        <span className="font-mono text-xs font-bold text-navy-primary bg-slate-100 px-2 py-0.5 rounded">
                          {rec.estimatedHeartRate} BPM
                        </span>
                      )}
                      <PlayCircle className="w-4 h-4 text-primary group-hover:scale-110 transition-transform" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
