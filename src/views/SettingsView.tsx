import React, { useState, useEffect } from 'react';
import { AppSettings, ListeningFilter } from '../types/stethonova';
import { LISTENING_FILTERS } from '../constants/auscultation';
import { getStorageEstimate, resetToDemoFixtures, clearAllLocalData } from '../services/db';
import { MandatoryCredit } from '../components/MandatoryCredit';
import { BrandLogo } from '../components/BrandLogo';
import {
  Settings,
  HardDrive,
  RotateCcw,
  Trash2,
  Cpu,
  Info,
  CheckCircle2,
  Sparkles,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => Promise<void>;
  onTriggerWelcome: () => void;
  onDataReset: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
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
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-primary tracking-tight">
            Settings &amp; Prototype Management
          </h1>
          <p className="text-xs sm:text-sm text-navy-secondary mt-0.5">
            Configure default auscultation parameters, external inference endpoints, and local storage.
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* Recording & Auscultation Defaults */}
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
            <h2 className="text-sm font-bold text-navy-primary flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" />
              <span>Auscultation &amp; Recording Preferences</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-navy-primary mb-1">
                  Default Recording Duration
                </label>
                <select
                  value={formData.defaultDurationSeconds}
                  onChange={(e) =>
                    setFormData({ ...formData, defaultDurationSeconds: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value={15}>15 Seconds (Standard Auscultation)</option>
                  <option value={30}>30 Seconds (Extended Evaluation)</option>
                  <option value={60}>60 Seconds (Long Rhythm Check)</option>
                </select>
                <p className="text-[11px] text-navy-muted mt-1">
                  Target timer for auto-stopping auscultation acquisition.
                </p>
              </div>

              <div>
                <label className="block font-bold text-navy-primary mb-1">
                  Default Listening Acoustic Filter
                </label>
                <select
                  value={formData.defaultFilter}
                  onChange={(e) =>
                    setFormData({ ...formData, defaultFilter: e.target.value as ListeningFilter })
                  }
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl font-bold text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {Object.values(LISTENING_FILTERS).map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.band})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-navy-muted mt-1">
                  Acoustic filtering band applied during real-time preview and playback.
                </p>
              </div>
            </div>
          </div>

          {/* External Machine Learning Inference Server */}
          <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
            <div>
              <h2 className="text-sm font-bold text-navy-primary flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary" />
                <span>External AI Inference Model Configuration</span>
              </h2>
              <p className="text-xs text-navy-secondary mt-1 leading-relaxed">
                Configure your organization's phonocardiogram machine learning endpoint. If left unconfigured, live recordings display <strong>"AI analysis not configured"</strong> and demo recordings display <strong>"Sample AI Result"</strong> without invented diagnostic claims.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-navy-primary mb-1">
                  Model REST API Endpoint URL
                </label>
                <input
                  type="url"
                  value={formData.realModelApiEndpoint}
                  onChange={(e) =>
                    setFormData({ ...formData, realModelApiEndpoint: e.target.value })
                  }
                  placeholder="https://api.hospital-ml.internal/v1/pcg/analyze"
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block font-bold text-navy-primary mb-1">
                  API Authorization Bearer Key (Optional)
                </label>
                <input
                  type="password"
                  value={formData.realModelApiKey}
                  onChange={(e) => setFormData({ ...formData, realModelApiKey: e.target.value })}
                  placeholder="Bearer token or API Secret..."
                  className="w-full px-3 py-2 bg-background border border-border rounded-xl font-mono text-navy-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>
            </div>
          </div>

          {/* Save Settings Action Bar */}
          <div className="flex items-center justify-end gap-3">
            {saveSuccess && (
              <span className="text-xs text-accent-green font-bold flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                <span>Preferences saved successfully!</span>
              </span>
            )}
            <button
              type="submit"
              className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition-all active:scale-95"
            >
              Save Preferences
            </button>
          </div>
        </form>

        {/* Local IndexedDB Prototype Storage Management */}
        <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border/80">
            <div>
              <h2 className="text-sm font-bold text-navy-primary flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-primary" />
                <span>Local IndexedDB Prototype Storage</span>
              </h2>
              <p className="text-xs text-navy-secondary mt-0.5">
                All patient profiles, encounters, and audio WAV blobs are persisted client-side in IndexedDB.
              </p>
            </div>
            <div className="text-right text-xs">
              <span className="text-navy-muted">Usage: </span>
              <span className="font-mono font-bold text-navy-primary">{storageInfo.usedMb} MB</span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <div className="text-navy-secondary">
              <p>
                <strong>Reset Fixtures:</strong> Restores the 5 fictional patients (Karthik S, Meena R, Ravi K, Priya N, Arjun V) to their default states.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResetDemoData}
                disabled={isResetting}
                className="px-4 py-2 rounded-xl border border-border hover:bg-slate-100 text-navy-primary font-bold transition-all active:scale-95 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isResetting ? 'Resetting...' : 'Reset Demo Fixtures'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 font-bold border border-red-200 transition-all active:scale-95 flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Data</span>
              </button>
            </div>
          </div>
        </div>

        {/* About Stethonova AI & Developer Credits */}
        <div className="bg-surface rounded-2xl border border-border p-5 sm:p-6 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-4">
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

          <div className="text-xs text-navy-secondary space-y-2 border-t border-border/80 pt-3 leading-relaxed">
            <p>
              STETHONOVA AI is engineered as an advanced digital stethoscope companion application. It demonstrates seamless integration with ESP32 microcontroller sensors across Web Bluetooth LE, Native Capacitor BLE, and Wi-Fi WebSockets.
            </p>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-navy-muted flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 text-navy-secondary shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-navy-primary">Clinical Prototype Disclaimer:</span>
                <p className="mt-0.5">
                  This system is a working technical prototype designed for auscultation research and clinical workflow evaluation. It is not an FDA/CE cleared diagnostic device. All patient decisions must be made by qualified healthcare practitioners.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between">
            <button
              type="button"
              onClick={onTriggerWelcome}
              className="text-xs font-bold text-primary hover:underline"
            >
              Reopen Welcome Introduction Modal
            </button>
            <span className="text-[11px] font-mono text-navy-muted">Version 1.0.0 (Clinical Build)</span>
          </div>
        </div>

        {/* Wipe Confirm Dialog */}
        {showClearConfirm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-primary/50 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
          >
            <div className="relative w-full max-w-sm bg-surface rounded-2xl border border-border shadow-modal p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-navy-primary">Wipe All Local Data?</h3>
              <p className="text-xs text-navy-secondary mt-1.5 leading-relaxed">
                This will delete all local patients, visits, and audio recordings from your browser storage.
              </p>
              <div className="mt-5 flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="px-4 py-2 rounded-xl border border-border text-navy-secondary hover:bg-slate-100 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleWipeAll}
                  className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-sm"
                >
                  Confirm Wipe
                </button>
              </div>
            </div>
          </div>
        )}
      </main>

      <MandatoryCredit className="mt-8 mb-20 lg:mb-4" />
    </div>
  );
};
