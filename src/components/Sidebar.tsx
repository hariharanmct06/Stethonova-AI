import React from 'react';
import { LayoutDashboard, Users, Stethoscope, GitCompare, Radio, Settings, ShieldAlert } from 'lucide-react';
import { TransportState, TransportType } from '../types/stethonova';

export type ActiveTab = 'home' | 'patients' | 'record' | 'comparison' | 'device' | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  deviceState: TransportState;
  transportType: TransportType;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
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

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-surface border-r border-border h-screen sticky top-0 shrink-0 select-none z-20">
      {/* Brand Header */}
      <div className="p-5 border-b border-border/80 flex items-center gap-3">
        <img
          src="/stethonova-logo.svg"
          alt="Stethonova Logo"
          className="w-10 h-10 rounded-xl shadow-card shrink-0"
        />
        <div>
          <h1 className="font-extrabold text-base tracking-tight text-navy-primary leading-tight">
            STETHONOVA AI
          </h1>
          <p className="text-[11px] text-navy-secondary font-medium tracking-normal">
            Smart Listening. Clearer Insights.
          </p>
        </div>
      </div>

      {/* Navigation List */}
      <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto" aria-label="Main Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
                isActive
                  ? 'bg-primary text-white shadow-sm'
                  : 'text-navy-secondary hover:bg-slate-100 hover:text-navy-primary'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-navy-muted'}`} />
              <span>{item.label}</span>
              {item.id === 'record' && (
                <span
                  className={`ml-auto text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                    isActive ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-700'
                  }`}
                >
                  LIVE
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Transport Status Card */}
      <div className="p-3.5 m-3 bg-background border border-border rounded-xl">
        <div className="flex items-center justify-between text-[11px] font-bold text-navy-primary mb-1">
          <span className="flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-primary" />
            <span>Active Transport</span>
          </span>
          <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-700 font-mono">
            {transportType.replace('_', ' ')}
          </span>
        </div>
        <p className="text-[11px] text-navy-secondary">
          Status:{' '}
          <span
            className={`font-semibold capitalize ${
              deviceState === 'connected'
                ? 'text-accent-green'
                : deviceState === 'streaming'
                ? 'text-accent-orange'
                : 'text-navy-secondary'
            }`}
          >
            {deviceState}
          </span>
        </p>

        <div className="mt-2.5 pt-2 border-t border-border/80 flex items-center justify-between text-[10px] text-navy-muted">
          <span>HARI BOT SOLUTIONS</span>
          <span>v1.0-clinical</span>
        </div>
      </div>
    </aside>
  );
};
