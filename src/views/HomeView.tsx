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
  GitCompare,
  HelpCircle,
  Bluetooth,
  RefreshCw,
} from 'lucide-react';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { getDeviceStatusPresentation, getToneClasses } from '../constants/deviceStatus';

interface HomeViewProps {
  patients: Patient[];
  isLoading?: boolean;
  deviceState: TransportState;
  transportType: TransportType;
  deviceName?: string;
  deviceError?: string;
  onNavigateTab: (tab: 'patients' | 'record' | 'comparison' | 'device' | 'settings') => void;
  onSelectPatient: (patientId: string) => void;
  onSelectRecording: (recordingId: string) => void;
  onAddPatientModal: () => void;
  onOpenHelpTour: () => void;
  onDisconnectDevice?: () => Promise<void>;
  onRetryConnect?: () => Promise<void>;
}

export const HomeView: React.FC<HomeViewProps> = ({
  patients,
  isLoading = false,
  deviceState,
  transportType,
  deviceName,
  deviceError,
  onNavigateTab,
  onSelectPatient,
  onSelectRecording,
  onAddPatientModal,
  onOpenHelpTour,
  onDisconnectDevice,
  onRetryConnect,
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

  recentRecordings.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
  const topRecordings = recentRecordings.slice(0, 4);
  const topPatients = patients.slice(0, 4);

  const statusInfo = getDeviceStatusPresentation(deviceState, transportType);
  const toneClasses = getToneClasses(statusInfo.tone);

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
              Connect your StethoNova stethoscope, listen live, and review patient recordings.
            </p>
          </div>

          {transportType === 'demo' && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-accent-orange-soft border border-accent-orange/35 text-xs font-semibold text-amber-900 self-start sm:self-auto">
              <ShieldCheck className="w-4 h-4 text-accent-orange shrink-0" />
              <span>Demo Mode Active (Sample Simulator)</span>
            </div>
          )}
        </div>

        {/* Prominent StethoNova Device Status & Connection Card */}
        <section
          aria-label="StethoNova Device Connection"
          className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        >
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 ${
                statusInfo.isRealHardwareConnected
                  ? 'bg-emerald-50 text-accent-green border-emerald-200'
                  : statusInfo.isDemoMode
                  ? 'bg-accent-orange-soft text-accent-orange border-accent-orange/35'
                  : deviceState === 'error'
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-primary-soft text-primary border-primary/20'
              }`}
            >
              <Bluetooth className="w-5 h-5" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-navy-primary">
                  StethoNova Device Status
                </h2>
                <span
                  data-testid="home-device-status-badge"
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${toneClasses.badge}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${toneClasses.dot}`} aria-hidden="true" />
                  <span>{statusInfo.label}</span>
                </span>
                {statusInfo.isRealHardwareConnected && deviceName && (
                  <span className="text-[11px] font-mono text-navy-secondary bg-background px-2 py-0.5 rounded-md border border-border">
                    {deviceName}
                  </span>
                )}
              </div>

              <p className="text-xs text-navy-secondary mt-1 leading-relaxed">
                {deviceState === 'error' && deviceError ? deviceError : statusInfo.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {statusInfo.isRealHardwareConnected ? (
              <>
                {onRetryConnect && (
                  <button
                    type="button"
                    onClick={() => onRetryConnect().catch(() => {})}
                    className="px-4 py-2.5 rounded-xl border border-border bg-surface hover:bg-slate-50 text-navy-primary text-xs font-bold flex items-center gap-1.5 touch-target"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reconnect</span>
                  </button>
                )}
                {onDisconnectDevice && (
                  <button
                    type="button"
                    onClick={() => onDisconnectDevice().catch(() => {})}
                    className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold touch-target"
                  >
                    Disconnect
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onNavigateTab('device')}
                  className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold touch-target"
                >
                  Device Settings
                </button>
              </>
            ) : (
              <>
                {deviceState === 'error' && onRetryConnect && (
                  <button
                    type="button"
                    onClick={() => onRetryConnect().catch(() => {})}
                    className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 touch-target"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Retry</span>
                  </button>
                )}
                <button
                  type="button"
                  data-testid="home-connect-stethonova-btn"
                  onClick={() => onNavigateTab('device')}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-extrabold shadow-sm transition-all active:scale-[0.98] flex items-center justify-center gap-2 touch-target"
                >
                  <Radio className="w-4 h-4 shrink-0" />
                  <span>Connect My StethoNova</span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* Home Screen Quick Shortcuts */}
        <section aria-label="Quick Shortcuts" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-navy-secondary">
              Quick Shortcuts
            </h2>
            <span className="text-[11px] text-navy-muted">Jump directly to any workflow</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {/* 1. Connect My StethoNova */}
            <button
              type="button"
              data-testid="shortcut-connect"
              onClick={() => onNavigateTab('device')}
              className="p-4 rounded-2xl bg-surface hover:bg-slate-50/90 border border-border hover:border-primary/40 text-left shadow-subtle transition-all active:scale-[0.99] flex flex-col justify-between gap-2 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-primary-soft text-primary flex items-center justify-center">
                <Radio className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-navy-primary block">
                  Connect My StethoNova
                </span>
                <p className="text-[11px] text-navy-secondary mt-0.5 leading-snug">
                  Pair ESP32-S3 in Device &amp; IoT
                </p>
              </div>
            </button>

            {/* 2. Hear / Listen */}
            <button
              type="button"
              data-testid="shortcut-listen"
              onClick={() => onNavigateTab('record')}
              className="p-4 rounded-2xl bg-primary hover:bg-primary-hover text-white text-left shadow-card transition-all active:scale-[0.99] flex flex-col justify-between gap-2 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-white/20 text-white flex items-center justify-center">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-extrabold block">Hear / Listen</span>
                <p className="text-[11px] text-blue-100 mt-0.5 leading-snug">
                  Open Record PCG for heart &amp; lungs
                </p>
              </div>
            </button>

            {/* 3. Recordings */}
            <button
              type="button"
              data-testid="shortcut-recordings"
              onClick={() => onNavigateTab('patients')}
              className="p-4 rounded-2xl bg-surface hover:bg-slate-50/90 border border-border hover:border-primary/40 text-left shadow-subtle transition-all active:scale-[0.99] flex flex-col justify-between gap-2 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-accent-green flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-navy-primary block">Recordings</span>
                <p className="text-[11px] text-navy-secondary mt-0.5 leading-snug">
                  View Patients, saved audio &amp; PDFs
                </p>
              </div>
            </button>

            {/* 4. Heart Tracking */}
            <button
              type="button"
              data-testid="shortcut-tracking"
              onClick={() => onNavigateTab('comparison')}
              className="p-4 rounded-2xl bg-surface hover:bg-slate-50/90 border border-border hover:border-primary/40 text-left shadow-subtle transition-all active:scale-[0.99] flex flex-col justify-between gap-2 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-accent-orange-soft text-accent-orange flex items-center justify-center">
                <GitCompare className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-navy-primary block">Heart Tracking</span>
                <p className="text-[11px] text-navy-secondary mt-0.5 leading-snug">
                  Compare BPM &amp; waveforms in Comparison
                </p>
              </div>
            </button>

            {/* 5. Help & App Tour */}
            <button
              type="button"
              data-testid="shortcut-help-tour"
              onClick={onOpenHelpTour}
              className="p-4 rounded-2xl bg-surface hover:bg-slate-50/90 border border-border hover:border-primary/40 text-left shadow-subtle transition-all active:scale-[0.99] flex flex-col justify-between gap-2 touch-target"
            >
              <div className="w-9 h-9 rounded-xl bg-slate-100 text-navy-primary flex items-center justify-center">
                <HelpCircle className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-extrabold text-navy-primary block">Help &amp; App Tour</span>
                <p className="text-[11px] text-navy-secondary mt-0.5 leading-snug">
                  Replay the 6-step walkthrough anytime
                </p>
              </div>
            </button>
          </div>
        </section>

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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onAddPatientModal}
                  className="text-xs font-semibold text-navy-secondary hover:text-primary flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Patient</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('patients')}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 min-h-[36px] px-2 rounded-lg"
                >
                  <span>View all</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5 flex-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-navy-secondary">
                  Loading patient records…
                </div>
              ) : topPatients.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-3 bg-background rounded-xl border border-dashed border-border">
                  <p className="text-xs font-semibold text-navy-secondary">
                    No patient records found yet. Add a patient profile or restore Demo fixtures in Settings.
                  </p>
                  <button
                    type="button"
                    onClick={onAddPatientModal}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold touch-target inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Patient</span>
                  </button>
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
                        {patient.isFictionalDemo && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-accent-orange-soft text-amber-900 border border-accent-orange/35 shrink-0">
                            Demo
                          </span>
                        )}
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
              <span className="text-xs text-navy-muted font-medium">Saved Recordings</span>
            </div>

            <div className="space-y-2.5 flex-1">
              {isLoading ? (
                <div className="py-8 text-center text-xs text-navy-secondary">
                  Loading auscultation recordings…
                </div>
              ) : topRecordings.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-3 bg-background rounded-xl border border-dashed border-border">
                  <p className="text-xs font-semibold text-navy-secondary">
                    No auscultation recordings captured yet. Start a recording in Hear / Listen.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigateTab('record')}
                    className="px-4 py-2 rounded-xl bg-primary text-white text-xs font-bold touch-target inline-flex items-center gap-1.5"
                  >
                    <Stethoscope className="w-3.5 h-3.5" />
                    <span>Open Hear / Listen</span>
                  </button>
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
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-navy-primary group-hover:text-primary transition-colors truncate">
                              {pat?.name || 'Patient'}
                            </span>
                            {(rec.source === 'demo' || pat?.isFictionalDemo) && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-accent-orange-soft text-amber-900 border border-accent-orange/35 shrink-0">
                                Demo
                              </span>
                            )}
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
