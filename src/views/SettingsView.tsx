import React, { useState, useEffect } from 'react';
import { AppSettings, ListeningFilter } from '../types/stethonova';
import { LISTENING_FILTERS } from '../constants/auscultation';
import { getStorageEstimate, resetToDemoFixtures, clearAllLocalData } from '../services/db';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { BrandLogo } from '../components/BrandLogo';
import { Modal } from '../components/Modal';
import {
  Settings,
  HardDrive,
  RotateCcw,
  Trash2,
  Cpu,
  CheckCircle2,
  ShieldAlert,
  Compass,
  LogIn,
  LogOut,
  UserCheck,
} from 'lucide-react';
import { AppAuthStatus } from '../services/authService';

interface SettingsViewProps {
  settings: AppSettings;
  authStatus?: AppAuthStatus;
  userEmail?: string | null;
  onSignInRequest?: (mode?: 'signin' | 'signup') => void;
  onSignOut?: () => void;
  onUpdateSettings: (newSettings: AppSettings) => Promise<void>;
  onTriggerWelcome: () => void;
  onDataReset: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  authStatus = 'guest',
  userEmail,
  onSignInRequest,
  onSignOut,
  onUpdateSettings,
  onTriggerWelcome,
  onDataReset,
}) => {
  const [formData, setFormData] = useState<AppSettings>({ ...settings });
  const [storageInfo, setStorageInfo] = useState<{ usedMb: string; quotaMb: string }>({
    usedMb: '0.9',
    quotaMb: 'Available',
  });
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [showClearConfirm, setShowClearConfirm] = useState<boolean>(false);

  useEffect(() => {
    getStorageEstimate().then(setStorageInfo);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateSettings(formData);
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 2000);
  };

  const handleResetDemoData = async () => {
    setIsResetting(true);
    try {
      await resetToDemoFixtures();
      await onDataReset();
      const updatedStorage = await getStorageEstimate();
      setStorageInfo(updatedStorage);
      alert('Default fictional patient fixtures successfully restored!');
    } finally {
      setIsResetting(false);
    }
  };

  const handleWipeAll = async () => {
    await clearAllLocalData();
    await onDataReset();
    setShowClearConfirm(false);
    alert('All local database storage has been cleared.');
  };

  return (
    <div className="flex-1 flex flex-col min-h-full">
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
            Settings &amp; Prototype Management
          </h1>
          <p className="text-xs sm:text-sm text-navy-secondary mt-1">
            Manage account access, default auscultation parameters, external inference endpoints, and local storage.
          </p>
        </div>

        {/* Account & Guest Access Section */}
        <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                authStatus === 'authenticated'
                  ? 'bg-accent-green-soft text-accent-green'
                  : 'bg-brand-50 text-primary'
              }`}
            >
              {authStatus === 'authenticated' ? (
                <UserCheck className="w-5 h-5" />
              ) : (
                <Compass className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-navy-primary">
                {authStatus === 'authenticated' ? 'Signed In Account' : 'Guest Mode'}
              </h2>
              <p className="text-xs text-navy-secondary mt-1 leading-relaxed">
                {authStatus === 'authenticated'
                  ? `Signed in as ${userEmail || 'clinician account'}. Your recordings and patient history are accessible.`
                  : 'Exploring with labelled sample data. Sign in or create an account to save recordings and access your history.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {authStatus === 'guest' && onSignInRequest && (
              <>
                <button
                  type="button"
                  onClick={() => onSignInRequest('signin')}
                  className="px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm flex items-center gap-1.5 touch-target"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSignInRequest('signup')}
                  className="px-4 py-2.5 rounded-xl border border-border bg-white hover:bg-slate-50 text-navy-primary text-xs font-bold touch-target"
                >
                  Create Account
                </button>
              </>
            )}
            {authStatus === 'authenticated' && onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1.5 touch-target"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </section>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Recording & Auscultation Defaults */}
          <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
            <h2 className="text-sm sm:text-base font-bold text-navy-primary flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary shrink-0" />
              <span>Auscultation &amp; Recording Preferences</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label htmlFor="settings-default-duration" className="clinical-label">
                  Default Recording Duration
                </label>
                <select
                  id="settings-default-duration"
                  value={formData.defaultDurationSeconds}
                  onChange={(e) =>
                    setFormData({ ...formData, defaultDurationSeconds: Number(e.target.value) })
                  }
                  className="clinical-input font-bold"
                >
                  <option value={15}>15 Seconds (Standard Auscultation)</option>
                  <option value={30}>30 Seconds (Extended Evaluation)</option>
                  <option value={60}>60 Seconds (Long Rhythm Check)</option>
                </select>
                <p className="text-[11px] text-navy-muted mt-1.5">
                  Target timer for auto-stopping auscultation acquisition.
                </p>
              </div>

              <div>
                <label htmlFor="settings-default-filter" className="clinical-label">
                  Default Listening Acoustic Filter
                </label>
                <select
                  id="settings-default-filter"
                  value={formData.defaultFilter}
                  onChange={(e) =>
                    setFormData({ ...formData, defaultFilter: e.target.value as ListeningFilter })
                  }
                  className="clinical-input font-bold"
                >
                  {Object.values(LISTENING_FILTERS).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.band})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-navy-muted mt-1.5">
                  Acoustic filtering band applied during real-time preview and playback.
                </p>
              </div>
            </div>
          </section>

          {/* External Machine Learning Inference Server */}
          <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-navy-primary flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary shrink-0" />
                <span>External AI Inference Model Configuration</span>
              </h2>
              <p className="text-xs text-navy-secondary mt-1.5 leading-relaxed">
                Configure your organization's phonocardiogram machine learning endpoint. If left unconfigured, live recordings display <strong>"AI analysis not configured"</strong> and demo recordings display <strong>"Sample AI Result"</strong> without invented diagnostic claims.
              </p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label htmlFor="settings-model-url" className="clinical-label">
                  Model REST API Endpoint URL
                </label>
                <input
                  id="settings-model-url"
                  type="url"
                  value={formData.realModelApiEndpoint}
                  onChange={(e) =>
                    setFormData({ ...formData, realModelApiEndpoint: e.target.value })
                  }
                  placeholder="https://api.hospital-ml.internal/v1/pcg/analyze"
                  className="clinical-input font-mono"
                />
              </div>

              <div>
                <label htmlFor="settings-model-key" className="clinical-label">
                  API Authorization Bearer Key (Optional)
                </label>
                <input
                  id="settings-model-key"
                  type="password"
                  value={formData.realModelApiKey}
                  onChange={(e) => setFormData({ ...formData, realModelApiKey: e.target.value })}
                  placeholder="Bearer token or API Secret..."
                  className="clinical-input font-mono"
                />
              </div>
            </div>
          </section>

          {/* Save Settings Action Bar */}
          <div className="flex items-center justify-end gap-3">
            {saveSuccess && (
              <span className="text-xs text-accent-green font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Preferences saved successfully!</span>
              </span>
            )}
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 touch-target"
            >
              Save Preferences
            </button>
          </div>
        </form>

        {/* Local IndexedDB Prototype Storage Management */}
        <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-border/80">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-navy-primary flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-primary shrink-0" />
                <span>Local IndexedDB Prototype Storage</span>
              </h2>
              <p className="text-xs text-navy-secondary mt-1">
                All patient profiles, encounters, and audio WAV blobs are persisted client-side in IndexedDB.
              </p>
            </div>
            <div className="text-left sm:text-right text-xs shrink-0">
              <span className="text-navy-muted">Usage: </span>
              <span className="font-mono font-bold text-navy-primary tabular-nums">{storageInfo.usedMb} MB</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="text-navy-secondary leading-relaxed">
              <p>
                <strong>Reset Fixtures:</strong> Restores the 5 fictional patients (Karthik S, Meena R, Ravi K, Priya N, Arjun V) to their default states.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleResetDemoData}
                disabled={isResetting}
                className="px-4 py-2.5 rounded-xl border border-border hover:bg-slate-50 text-navy-primary font-bold transition-all active:scale-95 flex items-center gap-1.5 touch-target"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>{isResetting ? 'Resetting...' : 'Reset Demo Fixtures'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="px-4 py-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold border border-red-200 transition-all active:scale-95 flex items-center gap-1.5 touch-target"
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>Clear All Data</span>
              </button>
            </div>
          </div>
        </section>

        {/* About Stethonova AI & Developer Credits */}
        <section className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <BrandLogo
              variant="full"
              surface="white"
              className="rounded-2xl border border-border/70 p-2.5 shadow-subtle self-start sm:self-auto"
              imgClassName="h-16 sm:h-20 w-auto"
            />
            <div>
              <h2 className="sr-only">STETHONOVA AI</h2>
              <p className="text-xs sm:text-sm font-semibold text-primary">Smart Listening. Clearer Insights.</p>
              <p className="text-xs font-bold text-navy-secondary mt-1">
                Developer: HARI BOT &amp; BUSINESS SOLUTIONS
              </p>
            </div>
          </div>

          <div className="text-xs text-navy-secondary space-y-3 border-t border-border/80 pt-4 leading-relaxed">
            <p>
              STETHONOVA AI is engineered as an advanced digital stethoscope companion application. It demonstrates seamless integration with ESP32 microcontroller sensors across Web Bluetooth LE, Native Capacitor BLE, and Wi-Fi WebSockets.
            </p>
            <div className="bg-background border border-border rounded-xl p-3.5 text-xs text-navy-secondary flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-navy-secondary shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-navy-primary">Clinical Prototype Disclaimer:</span>
                <p className="mt-0.5 leading-relaxed">
                  This system is a working technical prototype designed for auscultation research and clinical workflow evaluation. It is not an FDA/CE cleared diagnostic device. All patient decisions must be made by qualified healthcare practitioners.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <div>
              <button
                type="button"
                data-testid="settings-help-app-tour"
                onClick={onTriggerWelcome}
                className="text-xs font-bold text-primary hover:underline min-h-[44px] py-1 flex items-center gap-1.5"
              >
                Help &amp; App Tour
              </button>
              <p className="text-[11px] text-navy-muted">
                Replay the 6-step guide for connecting StethoNova and listening to recordings.
              </p>
            </div>
            <span className="text-[11px] font-mono text-navy-muted">Version 1.0.0 (Clinical Build)</span>
          </div>
        </section>

        {/* Wipe Confirm Dialog */}
        <Modal
          isOpen={showClearConfirm}
          onClose={() => setShowClearConfirm(false)}
          title="Wipe All Local Data?"
          maxWidth="sm"
        >
          <div className="text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <p className="text-xs text-navy-secondary leading-relaxed">
              This will delete all local patients, visits, and audio recordings from your browser storage.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="px-4 py-2.5 rounded-xl border border-border text-navy-secondary hover:bg-slate-50 text-xs font-semibold touch-target"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleWipeAll}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm touch-target"
              >
                Confirm Wipe
              </button>
            </div>
          </div>
        </Modal>
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
