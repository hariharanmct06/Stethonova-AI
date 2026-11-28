import React from 'react';
import { TransportState, TransportType } from '../types/stethonova';
import { Bluetooth, Wifi, Activity, ShieldCheck, Search, PlusCircle } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface HeaderProps {
  deviceState: TransportState;
  transportType: TransportType;
  deviceName?: string;
  onOpenDevice: () => void;
  onNewRecording: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  deviceState,
  transportType,
  onOpenDevice,
  onNewRecording,
  searchQuery,
  onSearchChange,
}) => {
  const getStatusBadge = () => {
    switch (deviceState) {
      case 'connected':
        return {
          color: 'bg-emerald-50 text-accent-green border-emerald-200 hover:bg-emerald-100/70',
          dot: 'bg-accent-green',
          text: 'Connected',
        };
      case 'streaming':
        return {
          color: 'bg-accent-orange-soft text-accent-orange border-accent-orange/40 hover:bg-amber-100/70',
          dot: 'bg-accent-orange animate-ping',
          text: 'Streaming PCG',
        };
      case 'connecting':
        return {
          color: 'bg-primary-soft text-primary border-primary/30',
          dot: 'bg-primary animate-pulse',
          text: 'Connecting...',
        };
      case 'error':
        return {
          color: 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100/60',
          dot: 'bg-red-600',
          text: 'Device Attention',
        };
      case 'permission_needed':
        return {
          color: 'bg-amber-50 text-amber-800 border-amber-300',
          dot: 'bg-amber-500',
          text: 'Perms Required',
        };
      case 'disconnected':
      default:
        return {
          color: 'bg-slate-100 text-navy-secondary border-border hover:bg-slate-200/70',
          dot: 'bg-slate-400',
          text: 'Disconnected',
        };
    }
  };

  const status = getStatusBadge();

  return (
    <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border shadow-subtle px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 sm:gap-4">
        {/* Mobile & Tablet Logo Brand */}
        <div className="flex items-center gap-2.5 lg:hidden min-w-0">
          <BrandLogo
            variant="symbol"
            surface="white"
            className="w-10 h-10 rounded-xl p-1 border border-border/80 shadow-subtle"
            imgClassName="w-full h-full"
          />
          <div className="min-w-0">
            <span className="font-extrabold text-sm tracking-tight text-navy-primary block leading-none truncate">
              StethoNova AI
            </span>
            <span className="text-[11px] text-navy-secondary font-medium block truncate mt-1">
              Smart Listening. Clearer Insights.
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
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Demo Mode Badge if active */}
          {transportType === 'demo' && (
            <div
              className="hidden md:inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-accent-orange-soft border border-accent-orange/35 text-xs font-semibold text-amber-900"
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
            className={`flex items-center gap-2 px-3 sm:px-3.5 py-2 rounded-xl border text-xs font-semibold transition-all touch-target active:scale-95 ${status.color}`}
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
            <span className="hidden sm:inline font-mono text-[11px]">{status.text}</span>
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
