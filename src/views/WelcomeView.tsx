import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  FileDown,
  GitCompare,
  Radio,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
  Wifi,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { MandatoryCredit } from '../components/MandatoryCredit';

interface WelcomeViewProps {
  /** Called immediately when the user skips the tour or clicks Get Started */
  onComplete: () => void;
}

interface TourSlide {
  id: string;
  stepBadge: string;
  title: string;
  description: string;
  highlights: { label: string; detail: string }[];
}

const TOUR_SLIDES: TourSlide[] = [
  {
    id: 'welcome',
    stepBadge: 'Overview',
    title: 'Welcome to StethoNova AI',
    description:
      'A calm, structured clinical companion built for digital ESP32 auscultation, clear phonocardiogram (PCG) listening, and organised patient records.',
    highlights: [
      {
        label: 'Digital Stethoscope Workflow',
        detail: 'Stream live acoustic audio from your ESP32 hardware or explore demo mode anytime.',
      },
      {
        label: 'PCG Waveforms & Filtering',
        detail: 'Inspect authentic acoustic waveforms with Bell, Diaphragm, Pulmonary, and Extended filters.',
      },
      {
        label: 'Organised Encounter History',
        detail: 'Track longitudinal visits per patient and export clinical PDF summaries.',
      },
    ],
  },
  {
    id: 'connect',
    stepBadge: 'Hardware & Status',
    title: 'Connect Your Stethoscope',
    description:
      'Pair your ESP32 digital stethoscope in Device & IoT, or tap the live status badge in the top header at any time to manage your connection.',
    highlights: [
      {
        label: 'Choose Your Transport',
        detail: 'Connect over Bluetooth LE, Wi‑Fi WebSocket, or switch immediately to Demo Mode.',
      },
      {
        label: 'Clear Live Status Indicators',
        detail: 'Recognise Disconnected, Connecting..., Connected, and Streaming PCG states at a glance.',
      },
    ],
  },
  {
    id: 'record',
    stepBadge: 'Capture & Playback',
    title: 'Record and Listen',
    description:
      'Open Record PCG to select an auscultation mode, place the chestpiece at an anatomical landmark, and monitor live waveforms before playback.',
    highlights: [
      {
        label: 'Cardiac & Pulmonary Landmarks',
        detail: 'Toggle between Cardiac and Pulmonary capture and tag exact chestpiece sites.',
      },
      {
        label: 'Acoustic Playback Filters',
        detail: 'Scrub saved waveforms with Bell, Diaphragm, Pulmonary, and Extended frequency filters.',
      },
    ],
  },
  {
    id: 'ai',
    stepBadge: 'Clinical Screening',
    title: 'Explore AI Insights',
    description:
      'Open any saved recording and select Run Analysis inside Acoustic Analysis & Findings to review automated observations alongside signal quality.',
    highlights: [
      {
        label: 'Signal Quality & Cadence',
        detail: 'Review Acoustic Signal Quality and calculated BPM rate side by side.',
      },
      {
        label: 'Transparent Result Labels',
        detail: 'Clearly separates Sample AI Result from live endpoints and shows AI Analysis Not Configured when offline.',
      },
    ],
  },
  {
    id: 'history',
    stepBadge: 'Records & Export',
    title: 'Keep Patient History Organised',
    description:
      'Browse existing and newly recorded patient visits inside Patients, compare sessions in Comparison, and generate shareable PDF reports.',
    highlights: [
      {
        label: 'Longitudinal Patient Encounters',
        detail: 'Review preloaded sample cases and your own recorded clinical visits chronologically.',
      },
      {
        label: 'Comparison & PDF Export',
        detail: 'Inspect side-by-side recordings in Comparison or tap Export PDF Report on any visit.',
      },
    ],
  },
];

const TOTAL_SLIDES = TOUR_SLIDES.length;

/** Static read-only preview visuals illustrating each screen without mutating app state */
const SlidePreviewPanel: React.FC<{ slideIndex: number }> = ({ slideIndex }) => {
  switch (slideIndex) {
    case 0:
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-3.5 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle">
          <BrandLogo
            variant="full"
            surface="white"
            className="rounded-xl px-2 py-1"
            imgClassName="h-16 sm:h-24 lg:h-28 w-auto mx-auto"
          />
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm font-bold text-primary">
            Smart Listening. Clearer Insights.
          </p>
          <div className="mt-3 sm:mt-5 grid grid-cols-3 gap-2 w-full">
            <div className="rounded-xl bg-primary-soft/60 border border-primary/15 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <Radio className="w-4 h-4 text-primary" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">ESP32 Ready</span>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <Activity className="w-4 h-4 text-accent-green" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">PCG Audio</span>
            </div>
            <div className="rounded-xl bg-accent-orange-soft border border-accent-orange/25 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <Users className="w-4 h-4 text-accent-orange" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">History Log</span>
            </div>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/80">
            <span className="text-xs font-bold text-navy-secondary uppercase tracking-wider">
              Connection Status
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-accent-green border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-accent-green" />
              Connected
            </span>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between p-3 rounded-xl bg-primary-soft/50 border border-primary/20">
              <div className="flex items-center gap-2.5">
                <Bluetooth className="w-4 h-4 text-primary shrink-0" />
                <div>
                  <p className="text-xs font-bold text-navy-primary">Bluetooth LE</p>
                  <p className="text-[11px] text-navy-secondary">ESP32 Direct Pairing</p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-primary">BLE</span>
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl bg-background border border-border">
              <div className="flex items-center gap-2.5">
                <Wifi className="w-4 h-4 text-accent-green shrink-0" />
                <div>
                  <p className="text-xs font-bold text-navy-primary">Wi‑Fi WebSocket</p>
                  <p className="text-[11px] text-navy-secondary">Local Stream Socket</p>
                </div>
              </div>
              <span className="text-[11px] font-semibold text-navy-muted">WS</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-accent-orange-soft text-amber-900 border border-accent-orange/35">
              <span className="w-2 h-2 rounded-full bg-accent-orange" />
              Streaming PCG
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-navy-secondary border border-border">
              <span className="w-2 h-2 rounded-full bg-slate-400" />
              Disconnected
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 text-primary border border-blue-200">
              Demo Mode
            </span>
          </div>
        </div>
      );

    case 2:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-primary">
              <Stethoscope className="w-4 h-4 text-primary" />
              <span>Record PCG Preview</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-md bg-primary text-white">Cardiac</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-navy-secondary">Pulmonary</span>
            </div>
          </div>

          {/* Static read-only PCG waveform illustration */}
          <div className="rounded-xl bg-[#F8FAFC] border border-border p-3">
            <svg viewBox="0 0 260 64" className="w-full h-16" fill="none" aria-hidden="true">
              <line x1="0" y1="32" x2="260" y2="32" stroke="#DCE5F1" strokeWidth="1" strokeDasharray="3 3" />
              <path
                d="M4 32 H34 L39 14 L43 52 L48 22 L52 36 L58 32 H74 L78 22 L82 43 L86 28 L90 32 H122 L127 12 L131 54 L136 20 L140 37 L146 32 H164 L168 23 L172 42 L176 29 L180 32 H212 L217 15 L221 50 L226 23 L230 35 L236 32 H256"
                stroke="#1565D8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-navy-muted">
              <span>Mitral Area</span>
              <span>S1 – S2 Cadence</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-navy-secondary uppercase tracking-wider block">
              Listening Filters
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['Bell', 'Diaphragm', 'Pulmonary', 'Extended'].map((filter, idx) => (
                <span
                  key={filter}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                    idx === 0
                      ? 'bg-primary-soft text-primary border-primary/30'
                      : 'bg-slate-50 text-navy-secondary border-border'
                  }`}
                >
                  {filter}
                </span>
              ))}
            </div>
          </div>
        </div>
      );

    case 3:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-navy-primary">Acoustic Analysis &amp; Findings</span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold">
              Run Analysis
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-xl bg-background border border-border p-3">
              <span className="text-[11px] font-semibold text-navy-muted block">Acoustic Signal Quality</span>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-accent-green">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Good Signal
              </span>
            </div>
            <div className="rounded-xl bg-background border border-border p-3">
              <span className="text-[11px] font-semibold text-navy-muted block">Calculated Cadence</span>
              <span className="mt-1 inline-block text-sm font-extrabold font-mono text-navy-primary">
                72 BPM
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-background border border-border p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-accent-orange-soft text-amber-900 border border-accent-orange/35">
                Sample AI Result
              </span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-navy-secondary border border-border">
                AI Analysis Not Configured
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-900">
              <ShieldCheck className="w-3.5 h-3.5 text-accent-orange shrink-0" />
              <span>Prototype – clinician review required</span>
            </div>
          </div>
        </div>
      );

    case 4:
    default:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/80">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-navy-primary">Patient History &amp; Visits</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary">
              <GitCompare className="w-3.5 h-3.5" />
              Comparison
            </span>
          </div>

          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-background border border-border flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-navy-primary">Longitudinal Visit Timeline</p>
                <p className="text-[11px] text-navy-secondary mt-0.5">
                  Aortic &amp; Mitral auscultations • BPM &amp; notes saved
                </p>
              </div>
              <span className="text-[11px] font-mono font-bold text-accent-green bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md shrink-0">
                Synced
              </span>
            </div>

            <div className="p-3 rounded-xl bg-primary-soft/45 border border-primary/20 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-navy-primary">Clinical Summary PDF</p>
                <p className="text-[11px] text-navy-secondary mt-0.5">
                  Includes waveform snapshot &amp; acoustic observations
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold shrink-0">
                <FileDown className="w-3.5 h-3.5" />
                Export PDF Report
              </span>
            </div>
          </div>
        </div>
      );
  }
};

export const WelcomeView: React.FC<WelcomeViewProps> = ({ onComplete }) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const slideHeadingRef = useRef<HTMLHeadingElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isFirstSlide = slideIndex === 0;
  const isLastSlide = slideIndex === TOTAL_SLIDES - 1;
  const currentSlide = TOUR_SLIDES[slideIndex];

  const handleCloseTour = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const goToNext = useCallback(() => {
    setSlideIndex((prev) => (prev < TOTAL_SLIDES - 1 ? prev + 1 : prev));
  }, []);

  const goToPrev = useCallback(() => {
    setSlideIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  // Capture trigger focus on mount and restore it when the tour closes
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    return () => {
      const target = previousFocusRef.current;
      if (target && target.isConnected) {
        window.requestAnimationFrame(() => {
          target.focus();
        });
      }
    };
  }, []);

  // Move focus cleanly to the active slide heading whenever slide changes (and on open)
  useEffect(() => {
    slideHeadingRef.current?.focus();
  }, [slideIndex]);

  // Keyboard navigation (ArrowLeft, ArrowRight, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseTour();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleCloseTour, goToNext, goToPrev]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.changedTouches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Require clear horizontal swipe intent so vertical scrolling is unaffected
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      if (dx < 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }
  };

  return (
    <div
      data-testid="welcome-tour-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 lg:p-6 bg-navy-primary/50 backdrop-blur-sm animate-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`tour-slide-heading-${currentSlide.id}`}
    >
      <div
        ref={dialogRef}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-4xl bg-surface sm:rounded-3xl sm:border sm:border-border shadow-modal flex flex-col overflow-hidden animate-slide-up"
      >
        {/* Top Header Bar: Step Progress + Visible Skip Tour */}
        <header className="px-4 sm:px-7 py-3.5 border-b border-border bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BrandLogo
              variant="symbol"
              surface="white"
              imgClassName="h-8 w-8 rounded-lg"
            />
            <div className="flex items-center gap-2">
              <span
                data-testid="tour-progress-label"
                className="text-xs font-bold text-navy-primary bg-primary-soft px-2.5 py-1 rounded-full"
              >
                {slideIndex + 1} of {TOTAL_SLIDES}
              </span>
              <span className="hidden sm:inline text-xs font-semibold text-navy-muted">
                {currentSlide.stepBadge}
              </span>
            </div>
          </div>

          <button
            type="button"
            data-testid="tour-skip-button"
            onClick={handleCloseTour}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-navy-secondary hover:text-navy-primary hover:bg-slate-100 border border-transparent hover:border-border transition-colors touch-target shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Skip Tour
          </button>
        </header>

        {/* Progress Bar Track */}
        <div className="h-1 w-full bg-slate-100 shrink-0" aria-hidden="true">
          <div
            className="h-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${((slideIndex + 1) / TOTAL_SLIDES) * 100}%` }}
          />
        </div>

        {/* Slide Content Area */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-3.5 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-5 lg:gap-7 items-center min-h-full">
            {/* Copy Column */}
            <div className="lg:col-span-6 space-y-2.5 sm:space-y-4">
              <span className="hidden lg:inline-block text-[11px] font-bold uppercase tracking-wider text-primary bg-primary-soft/75 px-2.5 py-1 rounded-md">
                {currentSlide.stepBadge}
              </span>

              <h2
                id={`tour-slide-heading-${currentSlide.id}`}
                ref={slideHeadingRef}
                tabIndex={-1}
                className="text-lg sm:text-2xl font-extrabold text-navy-primary tracking-tight focus:outline-none"
              >
                {currentSlide.title}
              </h2>

              <p className="text-xs sm:text-sm text-navy-secondary leading-relaxed">
                {currentSlide.description}
              </p>

              <ul className="space-y-2 sm:space-y-2.5 pt-0.5">
                {currentSlide.highlights.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-start gap-2.5 p-2.5 sm:p-3 rounded-xl bg-background border border-border/80"
                  >
                    <CheckCircle2 className="w-4 h-4 text-accent-green shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <span className="font-bold text-navy-primary block">{item.label}</span>
                      <span className="text-navy-secondary">{item.detail}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Visual Preview Panel (shown at top on mobile, right column on desktop) */}
            <div className="order-first lg:order-last lg:col-span-6 bg-background rounded-2xl p-2.5 sm:p-4 border border-border/80">
              <SlidePreviewPanel slideIndex={slideIndex} />
            </div>
          </div>
        </div>

        {/* Footer Controls + Step Dots + Mandatory Credit */}
        <footer className="px-4 sm:px-7 pt-3.5 pb-3 border-t border-border bg-white shrink-0 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              data-testid="tour-back-button"
              onClick={goToPrev}
              disabled={isFirstSlide}
              aria-label="Previous slide"
              className={`px-4 py-2.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                isFirstSlide
                  ? 'border-border/60 text-slate-300 bg-slate-50 cursor-not-allowed'
                  : 'border-border text-navy-primary bg-surface hover:bg-slate-50 active:scale-[0.98]'
              }`}
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>Back</span>
            </button>

            {/* Step Dots Indicator */}
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Tour slides">
              {TOUR_SLIDES.map((slide, idx) => {
                const isActive = idx === slideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1} of ${TOTAL_SLIDES}: ${slide.title}`}
                    onClick={() => setSlideIndex(idx)}
                    className="p-1.5 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span
                      className={`block h-2 rounded-full transition-all duration-200 ${
                        isActive ? 'w-6 bg-primary' : 'w-2 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            {isLastSlide ? (
              <button
                type="button"
                data-testid="tour-get-started-button"
                onClick={handleCloseTour}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.98] flex items-center gap-1.5 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="tour-next-button"
                onClick={goToNext}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.98] flex items-center gap-1.5 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span>Next</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>

          <MandatoryCredit className="pt-1 border-t border-border/60" />
        </footer>
      </div>
    </div>
  );
};
