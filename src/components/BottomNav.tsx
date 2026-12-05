import React from 'react';
import { LayoutDashboard, Users, Radio, Settings, Stethoscope } from 'lucide-react';
import { ActiveTab } from './Sidebar';
import { TransportState, TransportType } from '../types/stethonova';

interface BottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  deviceState: TransportState;
  transportType?: TransportType;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  deviceState,
  transportType = 'demo',
}) => {
  return (
    <nav
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur-md border-t border-border shadow-modal pb-safe"
      aria-label="Mobile Navigation"
    >
      <div className="flex items-center justify-around px-2 py-1 h-16 max-w-lg mx-auto">
        {/* 1. Home */}
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          aria-current={activeTab === 'home' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 h-full rounded-xl touch-target transition-colors ${
            activeTab === 'home' ? 'text-primary font-bold' : 'text-navy-secondary hover:text-navy-primary font-medium'
          }`}
          aria-label="Home"
        >
          <LayoutDashboard className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight leading-none">Home</span>
        </button>

        {/* 2. Patients */}
        <button
          type="button"
          onClick={() => onSelectTab('patients')}
          aria-current={activeTab === 'patients' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 h-full rounded-xl touch-target transition-colors ${
            activeTab === 'patients' ? 'text-primary font-bold' : 'text-navy-secondary hover:text-navy-primary font-medium'
          }`}
          aria-label="Patients"
        >
          <Users className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight leading-none">Patients</span>
        </button>

        {/* 3. Center Prominent RECORD Action */}
        <div className="flex-1 flex items-center justify-center -mt-4">
          <button
            type="button"
            onClick={() => onSelectTab('record')}
            aria-current={activeTab === 'record' ? 'page' : undefined}
            className={`w-14 h-14 rounded-full flex flex-col items-center justify-center shadow-lg active:scale-95 transition-all border-4 border-[#F6F9FC] ${
              activeTab === 'record'
                ? 'bg-accent-orange text-white ring-4 ring-accent-orange/25'
                : 'bg-primary hover:bg-primary-hover text-white ring-2 ring-primary/20'
            }`}
            title="Start auscultation recording"
            aria-label="Record Auscultation"
          >
            <Stethoscope className="w-5 h-5" />
            <span className="text-[9px] font-extrabold uppercase tracking-wider mt-0.5 leading-none">Rec</span>
          </button>
        </div>

        {/* 4. Device */}
        <button
          type="button"
          onClick={() => onSelectTab('device')}
          aria-current={activeTab === 'device' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 h-full rounded-xl touch-target transition-colors relative ${
            activeTab === 'device' ? 'text-primary font-bold' : 'text-navy-secondary hover:text-navy-primary font-medium'
          }`}
          aria-label="Device & IoT"
        >
          <div className="relative">
            <Radio className="w-5 h-5 mb-0.5" />
            {transportType !== 'demo' && deviceState === 'connected' && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent-green" aria-hidden="true" />
            )}
            {transportType !== 'demo' && deviceState === 'streaming' && (
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-accent-orange animate-ping" aria-hidden="true" />
            )}
          </div>
          <span className="text-[11px] tracking-tight leading-none">Device</span>
        </button>

        {/* 5. More (Settings & Info) */}
        <button
          type="button"
          onClick={() => onSelectTab('settings')}
          aria-current={activeTab === 'settings' ? 'page' : undefined}
          className={`flex flex-col items-center justify-center flex-1 h-full rounded-xl touch-target transition-colors ${
            activeTab === 'settings' ? 'text-primary font-bold' : 'text-navy-secondary hover:text-navy-primary font-medium'
          }`}
          aria-label="Settings and More"
        >
          <Settings className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] tracking-tight leading-none">More</span>
        </button>
      </div>
    </nav>
  );
};
