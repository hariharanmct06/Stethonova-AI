import React, { useState } from 'react';
import { PlayCircle, Bluetooth, Sparkles, Activity, FileText, CheckCircle2 } from 'lucide-react';
import { MandatoryCredit } from '../components/MandatoryCredit';

interface WelcomeViewProps {
  onOpenDemo: (remember: boolean) => void;
  onConnectDevice: (remember: boolean) => void;
}

export const WelcomeView: React.FC<WelcomeViewProps> = ({
  onOpenDemo,
  onConnectDevice,
}) => {
  const [dontShowAgain, setDontShowAgain] = useState<boolean>(true);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-primary/60 backdrop-blur-md animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg bg-surface rounded-3xl border border-border shadow-modal p-6 sm:p-8 flex flex-col max-h-[94vh] overflow-y-auto">
        {/* Brand Header */}
        <div className="text-center mb-6">
          <img
            src="/stethonova-logo.svg"
            alt="Stethonova Logo"
            className="w-16 h-16 rounded-2xl mx-auto shadow-card mb-3.5"
          />
          <h1 className="text-2xl font-extrabold text-navy-primary tracking-tight">
            STETHONOVA AI
          </h1>
          <p className="text-sm font-semibold text-primary mt-1">
            Smart Listening. Clearer Insights.
          </p>
          <p className="text-xs text-navy-secondary mt-2 max-w-sm mx-auto leading-relaxed">
            A polished clinical companion app for digital stethoscopes, phonocardiogram visualization, patient encounter records, and report generation.
          </p>
        </div>

        {/* Feature Highlights Grid */}
        <div className="space-y-3 mb-6 bg-background rounded-2xl p-4 border border-border/80">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-brand-100 text-primary flex items-center justify-center shrink-0 mt-0.5">
              <Activity className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-navy-primary">Real-time Phonocardiography (PCG):</span>
              <p className="text-navy-secondary mt-0.5">
                Authentic acoustic waveform rendering with Bell, Diaphragm, and Pulmonary listening filters.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-accent-green flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-navy-primary">5 Preloaded Fictional Patients:</span>
              <p className="text-navy-secondary mt-0.5">
                Explore complete longitudinal cardiac &amp; pulmonary visits, sample analyses, and audio waveforms.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-orange-50 text-accent-orange flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="font-bold text-navy-primary">Clinical PDF Reports:</span>
              <p className="text-navy-secondary mt-0.5">
                Export and share professional PDF auscultation summaries with genuine waveform snapshots.
              </p>
            </div>
          </div>
        </div>

        {/* Call to Actions */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => onOpenDemo(dontShowAgain)}
            className="w-full py-3.5 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 touch-target"
          >
            <PlayCircle className="w-4 h-4" />
            <span>Open Demo (Immediate Access)</span>
          </button>

          <button
            type="button"
            onClick={() => onConnectDevice(dontShowAgain)}
            className="w-full py-3 px-4 rounded-xl bg-surface hover:bg-slate-50 border border-border text-navy-primary text-xs font-bold transition-all active:scale-[0.98] flex items-center justify-center gap-2 touch-target"
          >
            <Bluetooth className="w-4 h-4 text-primary" />
            <span>Connect My ESP32 Device</span>
          </button>
        </div>

        {/* Remember Checkbox */}
        <div className="mt-4 flex items-center justify-center gap-2">
          <label className="flex items-center gap-2 text-xs text-navy-secondary cursor-pointer select-none">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-slate-300 text-primary focus:ring-primary h-4 w-4"
            />
            <span>Do not show this introduction on startup again</span>
          </label>
        </div>

        <MandatoryCredit className="mt-4 pt-2" />
      </div>
    </div>
  );
};
