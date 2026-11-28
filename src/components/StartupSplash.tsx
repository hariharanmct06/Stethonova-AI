import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BrandLogo } from './BrandLogo';

export const STARTUP_MAX_TOTAL_MS = 3000;
export const STARTUP_EXIT_FADE_MS = 260;
// Trigger exit fade before the 3s ceiling so the entire splash + fade finishes <= 3000ms
const STARTUP_DEADLINE_MS = STARTUP_MAX_TOTAL_MS - STARTUP_EXIT_FADE_MS - 40;

interface StartupSplashProps {
  /** Signals that initial app bootstrap has finished */
  isReady: boolean;
  /** Called once the exit fade finishes and the splash can unmount */
  onComplete: () => void;
}

/**
 * Animated startup loading screen shown once on initial mount / full reload.
 * Guaranteed to dismiss (including its exit fade) within 3 seconds maximum.
 */
export const StartupSplash: React.FC<StartupSplashProps> = ({ isReady, onComplete }) => {
  const [isExiting, setIsExiting] = useState(false);
  const completedRef = useRef(false);
  const exitStartedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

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

  // Enforce strict <= 3s ceiling even if initialization stalls
  useEffect(() => {
    const deadlineTimer = window.setTimeout(() => {
      beginExit();
    }, STARTUP_DEADLINE_MS);

    return () => {
      window.clearTimeout(deadlineTimer);
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [beginExit]);

  // Dismiss immediately when application is ready (no artificial minimum delay)
  useEffect(() => {
    if (isReady) {
      beginExit();
    }
  }, [isReady, beginExit]);

  return (
    <div
      className={`fixed inset-0 z-[70] flex flex-col items-center justify-center bg-white px-6 py-8 select-none transition-opacity duration-[260ms] ease-out ${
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

        {/* Minimal Animated Stethoscope Illustration */}
        <div className="mt-6 mb-4 flex items-center justify-center" aria-hidden="true">
          <svg
            viewBox="0 0 120 92"
            className="w-24 h-[74px] sm:w-28 sm:h-[86px] overflow-visible"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Blue binaural headset & upper stem */}
            <path
              d="M32 14 C27 14 25 19 26 26 C28 42 38 52 52 52 C66 52 76 42 78 26 C79 19 77 14 72 14 M52 52 L52 64"
              stroke="#1565D8"
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="stn-draw-blue"
            />
            {/* Earpiece tips */}
            <circle cx="33" cy="14" r="2.6" fill="#1565D8" className="stn-chestpiece-core" />
            <circle cx="71" cy="14" r="2.6" fill="#1565D8" className="stn-chestpiece-core" />

            {/* Green lower acoustic tubing & chestpiece outer ring */}
            <path
              d="M52 64 C52 79 65 84 78 80 C89 77 94 67 94 56"
              stroke="#16845B"
              strokeWidth="3.2"
              strokeLinecap="round"
              className="stn-draw-green"
            />
            <circle
              cx="94"
              cy="46"
              r="9.5"
              stroke="#16845B"
              strokeWidth="3"
              fill="#FFFFFF"
              className="stn-draw-green"
            />

            {/* Subtle orange pulse around chestpiece */}
            <circle
              cx="94"
              cy="46"
              r="11"
              stroke="#F28C28"
              strokeWidth="2"
              fill="none"
              className="stn-chestpiece-pulse"
            />
            <circle
              cx="94"
              cy="46"
              r="4.2"
              fill="#F28C28"
              className="stn-chestpiece-core"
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
