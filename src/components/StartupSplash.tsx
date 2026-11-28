import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';

/** Minimum duration (ms) the splash screen stays visibly displayed after paint */
export const STARTUP_MIN_VISIBLE_MS = 3550;
/** Smooth fade-out transition duration (ms) (~4.0s total with minimum visible time) */
export const STARTUP_EXIT_FADE_MS = 450;
/** Upper wait cap (ms) so slow startup requests never freeze the splash indefinitely */
export const STARTUP_MAX_WAIT_MS = 4500;

interface StartupSplashProps {
  /** Signals that initial app bootstrap has finished */
  isReady: boolean;
  /** Called once the exit fade finishes and the splash can unmount */
  onComplete: () => void;
}

/**
 * Full-screen white startup splash displaying the exact StethoNova AI logo
 * alongside a silent, lightweight animated stethoscope illustration.
 * Remains visible for at least 3.5s (~4s total including soft exit fade).
 */
export const StartupSplash: React.FC<StartupSplashProps> = ({ isReady, onComplete }) => {
  const [isExiting, setIsExiting] = useState(false);
  const [minElapsed, setMinElapsed] = useState(false);
  const [maxElapsed, setMaxElapsed] = useState(false);

  const completedRef = useRef(false);
  const exitStartedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const beginExit = useCallback(() => {
    if (exitStartedRef.current) return;
    exitStartedRef.current = true;
    setIsExiting(true);

    exitTimerRef.current = window.setTimeout(() => {
      if (!completedRef.current) {
        completedRef.current = true;
        onCompleteRef.current();
      }
    }, STARTUP_EXIT_FADE_MS);
  }, []);

  // Start visibility timers strictly after the splash screen has painted
  useEffect(() => {
    let cancelled = false;
    let minTimer: number | null = null;
    let maxTimer: number | null = null;
    let rafInner = 0;

    const rafOuter = window.requestAnimationFrame(() => {
      rafInner = window.requestAnimationFrame(() => {
        if (cancelled) return;
        minTimer = window.setTimeout(() => {
          setMinElapsed(true);
        }, STARTUP_MIN_VISIBLE_MS);

        maxTimer = window.setTimeout(() => {
          setMaxElapsed(true);
        }, STARTUP_MAX_WAIT_MS);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafOuter);
      window.cancelAnimationFrame(rafInner);
      if (minTimer !== null) window.clearTimeout(minTimer);
      if (maxTimer !== null) window.clearTimeout(maxTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  // Reveal app smoothly once minimum display duration has passed AND app is ready (or max wait reached)
  useEffect(() => {
    if ((minElapsed && isReady) || maxElapsed) {
      beginExit();
    }
  }, [minElapsed, isReady, maxElapsed, beginExit]);

  return (
    <div
      data-testid="startup-splash"
      style={{ transitionDuration: `${STARTUP_EXIT_FADE_MS}ms` }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white px-6 py-8 select-none transition-opacity ease-out ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="status"
      aria-live="polite"
      aria-label="Preparing your workspace"
    >
      <div className="w-full max-w-xs sm:max-w-sm flex flex-col items-center text-center">
        {/* Existing StethoNova AI Logo preserved exactly */}
        <BrandLogo
          variant="full"
          surface="none"
          imgClassName="h-28 sm:h-32 w-auto"
        />

        {/* Lightweight Animated Stethoscope Illustration (blue outline, green tubing flow, orange pulse, sound waves) */}
        <div className="mt-7 mb-5 flex items-center justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 132 92"
            className="w-28 h-[78px] sm:w-32 sm:h-[88px] overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Blue binaural headset & upper stem */}
            <path
              d="M30 14 C25 14 23 19 24 26 C26 42 36 52 50 52 C64 52 74 42 76 26 C77 19 75 14 70 14 M50 52 L50 64"
              stroke="#1565D8"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stn-draw-blue"
            />
            {/* Earpiece tips */}
            <circle cx="31" cy="14" r="2.6" fill="#1565D8" className="stn-chestpiece-core" />
            <circle cx="69" cy="14" r="2.6" fill="#1565D8" className="stn-chestpiece-core" />

            {/* Green lower acoustic tubing */}
            <path
              d="M50 64 C50 79 63 84 76 80 C87 77 92 67 92 56"
              stroke="#16845B"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="stn-draw-green"
            />
            {/* Flowing green accent moving along tubing */}
            <path
              d="M50 64 C50 79 63 84 76 80 C87 77 92 67 92 56"
              stroke="#34D399"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="stn-tubing-flow"
            />

            {/* Chestpiece outer ring */}
            <circle
              cx="92"
              cy="46"
              r="9.5"
              stroke="#16845B"
              strokeWidth="3"
              fill="#FFFFFF"
              className="stn-draw-green"
            />

            {/* Restrained orange pulse radiating from chestpiece */}
            <circle
              cx="92"
              cy="46"
              r="11"
              stroke="#F28C28"
              strokeWidth="2"
              fill="none"
              className="stn-chestpiece-pulse"
            />
            <circle
              cx="92"
              cy="46"
              r="4.2"
              fill="#F28C28"
              className="stn-chestpiece-core"
            />

            {/* Subtle sound-wave arcs reinforcing acoustic listening */}
            <path
              d="M107 39 C110.5 43 110.5 49 107 53"
              stroke="#1565D8"
              strokeWidth="2.2"
              strokeLinecap="round"
              className="stn-sound-wave-1"
            />
            <path
              d="M113.5 34.5 C118.5 40.5 118.5 51.5 113.5 57.5"
              stroke="#16845B"
              strokeWidth="2"
              strokeLinecap="round"
              className="stn-sound-wave-2"
            />
          </svg>
        </div>

        <p className="text-xs sm:text-sm font-medium text-navy-secondary tracking-normal">
          Preparing your workspace…
        </p>
      </div>
    </div>
  );
};
