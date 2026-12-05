import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bluetooth,
  CheckCircle2,
  FileDown,
  GitCompare,
  Heart,
  Play,
  Radio,
  Save,
  ShieldCheck,
  Sparkles,
  Square,
  Stethoscope,
  Users,
  Wifi,
  Wind,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { MandatoryCredit } from '../components/MandatoryCredit';

export type WelcomeFinishAction = 'skip' | 'explore' | 'connect' | 'demo';

interface WelcomeViewProps {
  /** Called immediately when the user skips, selects a Slide 6 action, or finishes with Get Started */
  onComplete: (action: WelcomeFinishAction) => void;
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
    stepBadge: 'Welcome',
    title: 'Welcome to StethoNova',
    description:
      'StethoNova AI helps you connect your digital stethoscope, listen clearly to heart and lung sounds, record encounters, and follow cardiac trends over time.',
    highlights: [
      {
        label: 'What this quick tour covers',
        detail: 'How to connect your StethoNova device, listen live, save playback recordings, and view heart tracking.',
      },
      {
        label: 'Built for everyday ease',
        detail: 'Designed cleanly for both mobile phones and clinical laptops — always with a Demo mode option if hardware is not nearby.',
      },
    ],
  },
  {
    id: 'connect',
    stepBadge: 'Device Setup',
    title: 'Connect Your StethoNova',
    description:
      'Power on your StethoNova ESP32-S3 device and keep it nearby. Tap “Connect My StethoNova” on the Home screen or open the Device & IoT tab.',
    highlights: [
      {
        label: 'Supported hardware connections',
        detail: 'Pair over Web Bluetooth (Chrome/Edge for STETHO- devices), Native BLE in mobile builds, or Wi‑Fi WebSocket.',
      },
      {
        label: 'Clear connection feedback',
        detail: 'Follow Disconnected, Searching..., Connecting..., Connected, and Connection Failed states with built-in retry controls.',
      },
    ],
  },
  {
    id: 'listen',
    stepBadge: 'Hear & Listen',
    title: 'Listen to Heart and Lung Sounds',
    description:
      'Tap “Hear / Listen” on Home, “Record PCG” in the sidebar, or the center “Rec” button on mobile to open the listening studio.',
    highlights: [
      {
        label: 'Heart (Cardiac) & Lungs (Pulmonary)',
        detail: 'Switch exam modes at the top and choose anatomical spots using Guided Tour or Free Pick.',
      },
      {
        label: 'Acoustic Listening Filters',
        detail: 'Focus on specific frequency bands using Bell (heart low), Diaphragm (heart high), Pulmonary, or Extended.',
      },
    ],
  },
  {
    id: 'record-playback',
    stepBadge: 'Record & Play Back',
    title: 'Record and Play Back',
    description:
      'Capture crisp recordings directly inside Record PCG, listen back right away, and save each visit cleanly to a patient encounter.',
    highlights: [
      {
        label: 'Start & Stop Recording',
        detail: 'Pick a duration (15s, 30s, or 60s), tap “Start Auscultation Recording”, then tap “Stop & Review” anytime.',
      },
      {
        label: 'Replay, Notes & Save',
        detail: 'Play back with scrubbing and listening filters, add Clinician Auscultation Notes, and tap “Save to Encounter”.',
      },
    ],
  },
  {
    id: 'tracking-history',
    stepBadge: 'Tracking & History',
    title: 'Heart Tracking and Patient History',
    description:
      'Access your saved recordings, estimated heart rate cadence (BPM), and longitudinal comparisons anytime from Home or navigation.',
    highlights: [
      {
        label: 'Patients & Saved Recordings',
        detail: 'Review visit history, Acoustic Signal Quality, Calculated Cardiac Cadence (BPM), Run Analysis, and Export PDF Report.',
      },
      {
        label: 'Auscultation Comparison (Heart Tracking)',
        detail: 'Compare two saved recordings side by side in Comparison across All Recordings, Heart, or Lungs.',
      },
    ],
  },
  {
    id: 'ready',
    stepBadge: 'All Set',
    title: 'You’re Ready',
    description:
      'Choose how you would like to begin. You can replay this guide anytime from “Help & App Tour” on Home or in Settings.',
    highlights: [
      {
        label: 'Honest Demo Labelling',
        detail: 'Sample data and simulated hardware are always labelled “Demo” — never presented as live device readings.',
      },
    ],
  },
];

const TOTAL_SLIDES = TOUR_SLIDES.length;

/** Static read-only preview visuals illustrating real app screens & controls */
const SlidePreviewPanel: React.FC<{
  slideIndex: number;
  onFinishAction: (action: WelcomeFinishAction) => void;
}> = ({ slideIndex, onFinishAction }) => {
  switch (slideIndex) {
    case 0:
      return (
        <div className="h-full flex flex-col items-center justify-center text-center p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle">
          <BrandLogo
            variant="full"
            surface="white"
            className="rounded-xl px-2 py-1"
            imgClassName="h-16 sm:h-24 lg:h-28 w-auto mx-auto"
          />
          <p className="mt-2 sm:mt-3 text-xs sm:text-sm font-bold text-primary">
            Smart Listening. Clearer Insights.
          </p>
          <div className="mt-3.5 sm:mt-5 grid grid-cols-3 gap-2 w-full">
            <div className="rounded-xl bg-primary-soft/65 border border-primary/20 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <Radio className="w-4 h-4 text-primary" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">Connect</span>
            </div>
            <div className="rounded-xl bg-emerald-50 border border-emerald-200/80 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <Stethoscope className="w-4 h-4 text-accent-green" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">Hear &amp; Record</span>
            </div>
            <div className="rounded-xl bg-accent-orange-soft border border-accent-orange/30 p-2 sm:p-2.5 flex flex-col items-center gap-1">
              <GitCompare className="w-4 h-4 text-accent-orange" />
              <span className="text-[11px] font-bold text-navy-primary leading-tight">Track History</span>
            </div>
          </div>
        </div>
      );

    case 1:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-border/80">
            <span className="text-xs font-bold text-navy-primary">Home &amp; Device &amp; IoT</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-primary text-white">
              <Bluetooth className="w-3 h-3" />
              Connect My StethoNova
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div className="p-2.5 rounded-xl bg-primary-soft/50 border border-primary/20 flex items-center gap-2.5">
              <Bluetooth className="w-4 h-4 text-primary shrink-0" />
              <div>
                <p className="text-xs font-bold text-navy-primary">Web / Native BLE</p>
                <p className="text-[11px] text-navy-secondary">Power on ESP32-S3 nearby</p>
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-center gap-2.5">
              <Wifi className="w-4 h-4 text-accent-green shrink-0" />
              <div>
                <p className="text-xs font-bold text-navy-primary">Wi‑Fi WebSocket</p>
                <p className="text-[11px] text-navy-secondary">Local ws:// stream</p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-navy-muted block">
              Device Status States
            </span>
            <div className="flex flex-wrap gap-1.5">
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-navy-secondary border border-border">
                Disconnected
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary-soft text-primary border border-primary/30">
                Searching...
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-primary-soft text-primary border border-primary/30">
                Connecting...
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-accent-green border border-emerald-200">
                Connected
              </span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                Connection Failed
              </span>
            </div>
          </div>
        </div>
      );

    case 2:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-primary">
              <Stethoscope className="w-4 h-4 text-primary" />
              <span>Record PCG (Hear / Listen)</span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200">
                <Heart className="w-3 h-3 fill-current" /> Heart
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-navy-secondary">
                <Wind className="w-3 h-3" /> Lungs
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-background border border-border p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-navy-primary">Guided Tour • Free Pick</span>
              <span className="font-mono text-primary font-semibold">Mitral Area</span>
            </div>
            <svg viewBox="0 0 260 48" className="w-full h-12" fill="none" aria-hidden="true">
              <line x1="0" y1="24" x2="260" y2="24" stroke="#DCE5F1" strokeWidth="1" strokeDasharray="3 3" />
              <path
                d="M4 24 H34 L39 10 L43 40 L48 16 L52 28 L58 24 H76 L80 16 L84 34 L88 21 L92 24 H126 L131 9 L135 41 L140 15 L144 29 L150 24 H170 L174 17 L178 33 L182 22 L186 24 H220 L225 11 L229 38 L234 17 L238 27 L244 24 H256"
                stroke="#1565D8"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-navy-secondary uppercase tracking-wider block">
              Acoustic Listening Filters
            </span>
            <div className="grid grid-cols-4 gap-1.5 text-center">
              {['Bell', 'Diaphragm', 'Pulmonary', 'Extended'].map((filter, idx) => (
                <span
                  key={filter}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border truncate ${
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
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/80">
            <span className="text-xs font-bold text-navy-primary">Recording Workflow</span>
            <span className="text-[11px] font-mono font-bold text-navy-secondary bg-background px-2 py-0.5 rounded-md border border-border">
              15s • 30s • 60s
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-primary-soft/55 border border-primary/20">
              <span className="font-bold text-navy-primary">1. Start Capture</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-primary text-white text-[11px] font-bold shrink-0">
                <Play className="w-3 h-3 fill-current" />
                Start Auscultation
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-accent-orange-soft/70 border border-accent-orange/30">
              <span className="font-bold text-navy-primary">2. Review Live</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-orange text-white text-[11px] font-bold shrink-0">
                <Square className="w-3 h-3 fill-current" />
                Stop &amp; Review
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="font-bold text-navy-primary">3. Replay &amp; Save</span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent-green text-white text-[11px] font-bold shrink-0">
                <Save className="w-3 h-3" />
                Save to Encounter
              </span>
            </div>
          </div>
        </div>
      );

    case 4:
      return (
        <div className="h-full flex flex-col justify-between p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-border/80">
            <div className="flex items-center gap-1.5">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-navy-primary">Patients &amp; Comparison</span>
            </div>
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-accent-orange-soft text-amber-900 border border-accent-orange/35">
              Demo Labelled
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-background border border-border p-2.5">
              <span className="text-[11px] text-navy-muted block">Cardiac Cadence</span>
              <span className="text-sm font-extrabold font-mono text-navy-primary">72 BPM</span>
            </div>
            <div className="rounded-xl bg-background border border-border p-2.5">
              <span className="text-[11px] text-navy-muted block">Signal Quality</span>
              <span className="text-xs font-bold text-accent-green flex items-center gap-1 mt-0.5">
                <CheckCircle2 className="w-3.5 h-3.5" /> Verified
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-background border border-border">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-navy-primary">
              <GitCompare className="w-3.5 h-3.5 text-primary" />
              <span>Side-by-side Heart Tracking</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary-soft text-primary text-[11px] font-bold">
                <Sparkles className="w-3 h-3" /> Run Analysis
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary text-white text-[11px] font-bold">
                <FileDown className="w-3 h-3" /> Export PDF Report
              </span>
            </div>
          </div>
        </div>
      );

    case 5:
    default:
      return (
        <div className="h-full flex flex-col justify-center p-4 sm:p-5 bg-white rounded-2xl border border-border shadow-subtle space-y-2.5">
          <p className="text-xs font-bold text-navy-secondary uppercase tracking-wider">
            Choose Your Starting Point
          </p>

          <button
            type="button"
            data-testid="tour-ready-connect"
            onClick={() => onFinishAction('connect')}
            className="w-full p-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-left flex items-center justify-between gap-3 shadow-sm transition-all active:scale-[0.99] touch-target"
          >
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-extrabold block">Connect My StethoNova</span>
              <span className="text-[11px] text-blue-100 block">Open Device &amp; IoT to pair ESP32-S3</span>
            </div>
            <Bluetooth className="w-5 h-5 shrink-0" />
          </button>

          <button
            type="button"
            data-testid="tour-ready-demo"
            onClick={() => onFinishAction('demo')}
            className="w-full p-3 rounded-xl bg-accent-orange-soft hover:bg-amber-100/80 border border-accent-orange/40 text-amber-950 text-left flex items-center justify-between gap-3 transition-all active:scale-[0.99] touch-target"
          >
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-extrabold block">Try a Demo</span>
              <span className="text-[11px] text-amber-900 block">
                Listen with labelled Demo simulator audio
              </span>
            </div>
            <Activity className="w-5 h-5 text-accent-orange shrink-0" />
          </button>

          <button
            type="button"
            data-testid="tour-ready-explore"
            onClick={() => onFinishAction('explore')}
            className="w-full p-3 rounded-xl bg-background hover:bg-slate-100 border border-border text-navy-primary text-left flex items-center justify-between gap-3 transition-all active:scale-[0.99] touch-target"
          >
            <div className="min-w-0">
              <span className="text-xs sm:text-sm font-extrabold block">Explore the App</span>
              <span className="text-[11px] text-navy-secondary block">
                Go to Home screen shortcuts and sample patients
              </span>
            </div>
            <ShieldCheck className="w-5 h-5 text-accent-green shrink-0" />
          </button>
        </div>
      );
  }
};

export const WelcomeView: React.FC<WelcomeViewProps> = ({ onComplete }) => {
  const [slideIndex, setSlideIndex] = useState(0);
  const slideHeadingRef = useRef<HTMLHeadingElement>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const isFirstSlide = slideIndex === 0;
  const isLastSlide = slideIndex === TOTAL_SLIDES - 1;
  const currentSlide = TOUR_SLIDES[slideIndex];

  const handleAction = useCallback(
    (action: WelcomeFinishAction) => {
      onComplete(action);
    },
    [onComplete]
  );

  const goToNext = useCallback(() => {
    setSlideIndex((prev) => (prev < TOTAL_SLIDES - 1 ? prev + 1 : prev));
  }, []);

  const goToPrev = useCallback(() => {
    setSlideIndex((prev) => (prev > 0 ? prev - 1 : prev));
  }, []);

  // Capture trigger focus on mount and restore it cleanly when the tour closes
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

  // Move focus to the active slide heading whenever slide changes (and on open)
  useEffect(() => {
    slideHeadingRef.current?.focus();
  }, [slideIndex]);

  // Keyboard navigation (ArrowLeft, ArrowRight, Escape)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleAction('skip');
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
  }, [handleAction, goToNext, goToPrev]);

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
      className="fixed inset-0 z-50 flex items-center justify-center sm:p-4 lg:p-6 bg-navy-primary/55 backdrop-blur-sm animate-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`tour-slide-heading-${currentSlide.id}`}
    >
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative w-full h-[100dvh] sm:h-auto sm:max-h-[92vh] sm:max-w-4xl bg-white sm:rounded-3xl sm:border sm:border-border shadow-modal flex flex-col overflow-hidden"
      >
        {/* Top Bar: Brand symbol & section badge */}
        <header className="px-4 sm:px-7 py-3 border-b border-border bg-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo
              variant="symbol"
              surface="white"
              imgClassName="h-8 w-8 rounded-lg"
            />
            <span className="text-xs font-extrabold text-navy-primary truncate">
              StethoNova AI Guide
            </span>
          </div>

          <span className="text-[11px] font-bold uppercase tracking-wider text-primary bg-primary-soft px-2.5 py-1 rounded-full shrink-0">
            {currentSlide.stepBadge}
          </span>
        </header>

        {/* Progress Bar Track */}
        <div className="h-1 w-full bg-slate-100 shrink-0" aria-hidden="true">
          <div
            className="h-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${((slideIndex + 1) / TOTAL_SLIDES) * 100}%` }}
          />
        </div>

        {/* Scrollable Slide Content Area (scrolls independently without hiding bottom controls) */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-8 py-4 sm:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 lg:gap-7 items-center min-h-full">
            {/* Copy Column */}
            <div className="lg:col-span-6 space-y-2.5 sm:space-y-4">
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

            {/* Visual Preview Panel */}
            <div className="order-first lg:order-last lg:col-span-6 bg-background rounded-2xl p-2.5 sm:p-4 border border-border/80">
              <SlidePreviewPanel slideIndex={slideIndex} onFinishAction={handleAction} />
            </div>
          </div>
        </div>

        {/* Consistent Sticky Bottom Controls Bar (always above device bottom safe area) */}
        <footer className="px-4 sm:px-7 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-border bg-white shrink-0 space-y-2">
          {/* Progress indicator: Dots + Label (e.g., "2 of 6") */}
          <div className="flex items-center justify-between gap-3">
            <span
              data-testid="tour-progress-label"
              className="text-xs font-bold text-navy-primary bg-primary-soft px-2.5 py-0.5 rounded-full"
            >
              {slideIndex + 1} of {TOTAL_SLIDES}
            </span>

            <div className="flex items-center gap-1" role="tablist" aria-label="Onboarding tour slides">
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

            <button
              type="button"
              data-testid="tour-skip-button"
              onClick={() => handleAction('skip')}
              className="px-3 py-2 rounded-xl text-xs font-bold text-navy-secondary hover:text-navy-primary hover:bg-slate-100 transition-colors min-h-[44px] flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Skip for now
            </button>
          </div>

          {/* Primary Navigation Buttons: Back (after slide 1) + Next / Get Started */}
          <div className="flex items-center justify-between gap-3">
            {!isFirstSlide ? (
              <button
                type="button"
                data-testid="tour-back-button"
                onClick={goToPrev}
                aria-label="Back to previous slide"
                className="px-4 py-2.5 rounded-xl text-xs font-bold border border-border text-navy-primary bg-surface hover:bg-slate-50 active:scale-[0.98] flex items-center gap-1.5 transition-all touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <ArrowLeft className="w-4 h-4 shrink-0" />
                <span>Back</span>
              </button>
            ) : (
              <div className="w-1" aria-hidden="true" />
            )}

            {isLastSlide ? (
              <button
                type="button"
                data-testid="tour-get-started-button"
                onClick={() => handleAction('explore')}
                className="ml-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.98] flex items-center gap-1.5 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            ) : (
              <button
                type="button"
                data-testid="tour-next-button"
                onClick={goToNext}
                className="ml-auto px-6 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-sm transition-all active:scale-[0.98] flex items-center gap-1.5 touch-target focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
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
