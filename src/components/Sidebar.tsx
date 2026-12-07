import React from 'react';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  GitCompare,
  Radio,
  Settings,
  HelpCircle,
  LogIn,
  LogOut,
  Compass,
} from 'lucide-react';
import { TransportState, TransportType } from '../types/stethonova';
import { BrandLogo } from './BrandLogo';
import { getDeviceStatusPresentation, getToneClasses } from '../constants/deviceStatus';
import { AppAuthStatus } from '../services/authService';

export type ActiveTab = 'home' | 'patients' | 'record' | 'comparison' | 'device' | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenHelpTour?: () => void;
  authStatus?: AppAuthStatus;
  userEmail?: string | null;
  onSignInRequest?: (mode?: 'signin' | 'signup') => void;
  onSignOut?: () => void;
  deviceState: TransportState;
  transportType: TransportType;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  onOpenHelpTour,
  authStatus = 'guest',
  userEmail,
  onSignInRequest,
  onSignOut,
  deviceState,
  transportType,
}) => {
  const navItems = [
    { id: 'home' as ActiveTab, label: 'Home', icon: LayoutDashboard },
    { id: 'patients' as ActiveTab, label: 'Patients', icon: Users },
    { id: 'record' as ActiveTab, label: 'Record PCG', icon: Stethoscope },
    { id: 'comparison' as ActiveTab, label: 'Comparison', icon: GitCompare },
    { id: 'device' as ActiveTab, label: 'Device & IoT', icon: Radio },
    { id: 'settings' as ActiveTab, label: 'Settings & Info', icon: Settings },
  ];

  const statusInfo = getDeviceStatusPresentation(deviceState, transportType);
  const toneClasses = getToneClasses(statusInfo.tone);

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-surface border-r border-border h-screen sticky top-0 shrink-0 select-none z-20">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3.5 border-b border-border/80 flex flex-col items-center text-center bg-white">
        <BrandLogo
          variant="full"
          surface="white"
          className="rounded-2xl px-2 py-1"
          imgClassName="h-24 w-auto"
        />
        <h1 className="sr-only">STETHONOVA AI</h1>
        <p className="text-[11px] text-navy-secondary font-medium tracking-normal mt-1.5">
          Listen smarter. Care better.
        </p>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto" aria-label="Main Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                isActive
                  ? 'bg-primary text-white shadow-sm font-bold'
                  : 'text-navy-secondary hover:bg-slate-100/80 hover:text-navy-primary'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-navy-muted'}`} />
              <span>{item.label}</span>
              {item.id === 'record' && (
                <span
                  className={`ml-auto text-[10px] px-2 py-0.5 rounded-md font-mono font-bold ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : transportType === 'demo'
                      ? 'bg-accent-orange-soft text-amber-900'
                      : 'bg-brand-100 text-brand-700'
                  }`}
                >
                  {transportType === 'demo' ? 'DEMO' : 'LIVE'}
                </span>
              )}
            </button>
          );
        })}

        {onOpenHelpTour && (
          <button
            type="button"
            onClick={onOpenHelpTour}
            className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-navy-secondary hover:bg-slate-100/80 hover:text-navy-primary transition-all text-left"
          >
            <HelpCircle className="w-4 h-4 shrink-0 text-primary" />
            <span>Help &amp; App Tour</span>
          </button>
        )}
      </nav>

      {/* Bottom Account + Transport Status Card */}
      <div className="p-3.5 m-3.5 bg-background border border-border rounded-2xl space-y-3">
        {authStatus === 'guest' && onSignInRequest && (
          <div className="pb-2.5 border-b border-border/80 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-primary">
              <span className="inline-flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Guest Mode</span>
              </span>
              <span className="text-[10px] font-medium text-navy-muted">Sample data</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onSignInRequest('signin')}
                className="min-h-[36px] px-2 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-colors"
              >
                <LogIn className="w-3 h-3" aria-hidden="true" />
                <span>Sign In</span>
              </button>
              <button
                type="button"
                onClick={() => onSignInRequest('signup')}
                className="min-h-[36px] px-2 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-border text-navy-primary text-[11px] font-semibold transition-colors"
              >
                Create Account
              </button>
            </div>
          </div>
        )}

        {authStatus === 'authenticated' && (
          <div className="pb-2.5 border-b border-border/80 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-accent-green truncate">
              {userEmail || 'Signed In'}
            </span>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="text-navy-secondary hover:text-navy-primary font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between text-[11px] font-bold text-navy-primary mb-1.5">
            <span className="flex items-center gap-1.5">
              <Radio className="w-3.5 h-3.5 text-primary" />
              <span>Active Transport</span>
            </span>
            <span className="uppercase text-[10px] px-2 py-0.5 rounded-md bg-brand-100 text-brand-700 font-mono">
              {transportType.replace('_', ' ')}
            </span>
          </div>
          <p className="text-[11px] text-navy-secondary flex items-center gap-1.5">
            <span
              className={`inline-block w-2 h-2 rounded-full shrink-0 ${toneClasses.dot}`}
              aria-hidden="true"
            />
            <span>Status:</span>
            <span className="font-semibold text-navy-primary">{statusInfo.label}</span>
          </p>
        </div>

        <div className="pt-2 border-t border-border/80 flex items-center justify-between text-[10px] text-navy-muted font-medium">
          <span>HARI BOT SOLUTIONS</span>
          <span>v1.0-clinical</span>
        </div>
      </div>
    </aside>
  );
};
