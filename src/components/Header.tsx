import React from 'react';
import { TransportState, TransportType } from '../types/stethonova';
import {
  Bluetooth,
  Wifi,
  Activity,
  ShieldCheck,
  Search,
  PlusCircle,
  LogIn,
  LogOut,
  Compass,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { getDeviceStatusPresentation, getToneClasses } from '../constants/deviceStatus';
import { AppAuthStatus } from '../services/authService';

interface HeaderProps {
  deviceState: TransportState;
  transportType: TransportType;
  deviceName?: string;
  authStatus?: AppAuthStatus;
  userEmail?: string | null;
  onSignInRequest?: (mode?: 'signin' | 'signup') => void;
  onSignOut?: () => void;
  onOpenDevice: () => void;
  onNewRecording: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  deviceState,
  transportType,
  authStatus = 'guest',
  userEmail,
  onSignInRequest,
  onSignOut,
  onOpenDevice,
  onNewRecording,
  searchQuery,
  onSearchChange,
}) => {
  const presentation = getDeviceStatusPresentation(deviceState, transportType);
  const toneClasses = getToneClasses(presentation.tone);
  const status = {
    color: `${toneClasses.badge} hover:opacity-90`,
    dot: deviceState === 'streaming' ? 'bg-accent-orange animate-ping' : toneClasses.dot,
    text: presentation.label,
  };

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border shadow-subtle px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4">
        {/* Mobile & Tablet Logo Brand */}
        <div className="flex items-center gap-2 lg:hidden min-w-0">
          <BrandLogo
            variant="symbol"
            surface="white"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl p-1 border border-border/80 shadow-subtle"
            imgClassName="w-full h-full"
          />
          <div className={authStatus === 'guest' ? 'hidden sm:block min-w-0' : 'min-w-0'}>
            <span className="font-extrabold text-xs sm:text-sm tracking-tight text-navy-primary block leading-none truncate">
              StethoNova AI
            </span>
            <span className="hidden sm:block text-[11px] text-navy-secondary font-medium truncate mt-1">
              Listen smarter. Care better.
            </span>
          </div>
        </div>

        {/* Laptop Search Input */}
        <div className="hidden lg:flex items-center flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-navy-muted absolute left-3.5 pointer-events-none" />
          <input
            type="search"
            placeholder="Search patients by name, ID (e.g. STN-DEMO-001), or condition..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full min-h-[44px] pl-10 pr-4 py-2 bg-background border border-border rounded-xl text-xs text-navy-primary placeholder:text-navy-muted focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
            aria-label="Search patients"
          />
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Guest Mode Indicator + Sign In Action */}
          {authStatus === 'guest' && (
            <>
              <span
                data-testid="guest-mode-badge"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-brand-50 border border-brand-200 text-[11px] font-bold text-primary shrink-0"
                title="Exploring in Guest Mode with sample data"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Guest Mode</span>
              </span>

              {onSignInRequest && (
                <button
                  type="button"
                  data-testid="header-sign-in-btn"
                  onClick={() => onSignInRequest('signin')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-primary/30 bg-white hover:bg-brand-50 text-primary text-xs font-bold transition-colors min-h-[44px] shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
              )}
            </>
          )}

          {/* Authenticated User Indicator */}
          {authStatus === 'authenticated' && (
            <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-accent-green-soft border border-accent-green/25 text-xs font-semibold text-accent-green-hover">
              <span className="truncate max-w-[140px]">{userEmail || 'Signed In'}</span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="text-navy-secondary hover:text-navy-primary p-1 rounded-lg"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Demo Mode Badge if active */}
          {transportType === 'demo' && (
            <div
              className="hidden xl:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-accent-orange-soft border border-accent-orange/35 text-xs font-semibold text-amber-900"
              title="Application is operating in self-contained synthetic Demo Mode"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-accent-orange shrink-0" />
              <span>Demo Mode</span>
            </div>
          )}

          {/* Device Connection Pill Button */}
          <button
            type="button"
            onClick={onOpenDevice}
            className={`flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all touch-target active:scale-95 ${status.color}`}
            title={`Device status: ${status.text}. Click to configure connection.`}
            aria-label={`Device Connection Status: ${status.text}`}
          >
            {transportType === 'wifi' ? (
              <Wifi className="w-4 h-4 shrink-0" />
            ) : transportType === 'demo' ? (
              <Activity className="w-4 h-4 shrink-0" />
            ) : (
              <Bluetooth className="w-4 h-4 shrink-0" />
            )}
            <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
              <span className={`inline-flex rounded-full h-2 w-2 ${status.dot}`} />
            </span>
            <span className="hidden md:inline font-mono text-[11px]">{status.text}</span>
          </button>

          {/* Quick Action: New Auscultation Recording */}
          <button
            type="button"
            onClick={onNewRecording}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-sm transition-all active:scale-95 touch-target"
            title="Start new cardiac or pulmonary auscultation recording"
          >
            <PlusCircle className="w-4 h-4 shrink-0" />
            <span>New Recording</span>
          </button>
        </div>
      </div>
    </header>
  );
};
