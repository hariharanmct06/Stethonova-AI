import React, { useState } from 'react';
import { AuscultationSite, ExamType } from '../types/stethonova';
import { HEART_SITES, LUNG_SITES } from '../constants/auscultation';
import { CheckCircle2, Heart, Wind, Info } from 'lucide-react';

interface BodySiteSelectorProps {
  examType: ExamType;
  selectedSite: AuscultationSite;
  onSelectSite: (site: AuscultationSite) => void;
  completedSites?: AuscultationSite[];
  isReadOnly?: boolean;
}

export const BodySiteSelector: React.FC<BodySiteSelectorProps> = ({
  examType,
  selectedSite,
  onSelectSite,
  completedSites = [],
  isReadOnly = false,
}) => {
  const [viewOrientation, setViewOrientation] = useState<'anterior' | 'posterior'>('anterior');

  const sites = examType === 'heart' ? HEART_SITES : LUNG_SITES;
  const filteredSites =
    examType === 'heart'
      ? sites
      : sites.filter((s) =>
          viewOrientation === 'anterior'
            ? s.id.includes('anterior')
            : s.id.includes('posterior')
        );

  const activeSiteInfo = sites.find((s) => s.id === selectedSite) || sites[0];

  return (
    <div className="bg-surface rounded-2xl border border-border p-4 sm:p-5 shadow-card">
      {/* Selector Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-border/80">
        <div className="flex items-center gap-2.5">
          {examType === 'heart' ? (
            <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
              <Heart className="w-4 h-4 fill-current" />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-primary flex items-center justify-center shrink-0">
              <Wind className="w-4 h-4" />
            </div>
          )}
          <div>
            <h3 className="text-sm font-bold text-navy-primary">
              {examType === 'heart' ? 'Cardiac Auscultation Sites' : 'Pulmonary Auscultation Fields'}
            </h3>
            <p className="text-xs text-navy-secondary tabular-nums">
              {completedSites.length} of {sites.length} sites captured in this visit
            </p>
          </div>
        </div>

        {examType === 'lungs' && (
          <div className="flex items-center bg-background rounded-xl p-1 border border-border self-start sm:self-auto" role="group" aria-label="Chest orientation">
            <button
              type="button"
              onClick={() => setViewOrientation('anterior')}
              aria-pressed={viewOrientation === 'anterior'}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                viewOrientation === 'anterior'
                  ? 'bg-surface text-primary shadow-sm'
                  : 'text-navy-secondary hover:text-navy-primary'
              }`}
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setViewOrientation('posterior')}
              aria-pressed={viewOrientation === 'posterior'}
              className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                viewOrientation === 'posterior'
                  ? 'bg-surface text-primary shadow-sm'
                  : 'text-navy-secondary hover:text-navy-primary'
              }`}
            >
              Posterior
            </button>
          </div>
        )}
      </div>

      {/* Anatomical Diagram with Interactive Hotspots */}
      <div className="relative w-full aspect-square sm:aspect-[4/3] max-w-md mx-auto bg-slate-50/60 rounded-xl border border-border/60 overflow-hidden flex items-center justify-center">
        {/* Stylized Anatomical Chest SVG Graphic */}
        <svg
          viewBox="0 0 400 300"
          className="w-full h-full text-slate-300 stroke-slate-300"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle Neck and Shoulder Torso Outline */}
          <path
            d="M 160 20 Q 200 45 240 20 Q 280 40 330 80 Q 320 140 310 280 L 90 280 Q 80 140 70 80 Q 120 40 160 20 Z"
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth="2.5"
          />
          {/* Clavicles */}
          <path d="M 120 65 Q 160 80 190 75" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          <path d="M 280 65 Q 240 80 210 75" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" />
          {/* Sternum / Spine Center Reference */}
          <path d="M 200 80 L 200 180" stroke="#E2E8F0" strokeWidth="2" strokeDasharray="4 4" />

          {/* Rib Contours */}
          <path d="M 140 110 Q 165 125 195 120" stroke="#F1F5F9" strokeWidth="2" />
          <path d="M 260 110 Q 235 125 205 120" stroke="#F1F5F9" strokeWidth="2" />
          <path d="M 130 150 Q 165 170 195 165" stroke="#F1F5F9" strokeWidth="2" />
          <path d="M 270 150 Q 235 170 205 165" stroke="#F1F5F9" strokeWidth="2" />

          {/* Cardiac Silhouette (Heart Mode only) */}
          {examType === 'heart' && (
            <path
              d="M 180 110 Q 220 100 240 140 Q 250 180 220 200 Q 190 210 170 170 Q 160 130 180 110 Z"
              fill="#FEE2E2"
              fillOpacity="0.35"
              stroke="#FECACA"
              strokeWidth="1.5"
            />
          )}
        </svg>

        {/* Auscultation Site Hotspot Buttons */}
        {filteredSites.map((site) => {
          const isSelected = site.id === selectedSite;
          const isCompleted = completedSites.includes(site.id);

          return (
            <button
              key={site.id}
              type="button"
              disabled={isReadOnly}
              onClick={() => onSelectSite(site.id)}
              style={{
                left: `${site.coordinates.x}%`,
                top: `${site.coordinates.y}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute touch-target flex flex-col items-center justify-center transition-all ${
                isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
              }`}
              title={`${site.name} - ${site.description}`}
              aria-label={`Select ${site.name}`}
            >
              {/* Outer pulsing ring for active site */}
              {isSelected && (
                <span className="absolute w-10 h-10 rounded-full bg-primary/20 animate-ping" />
              )}

              {/* Main Indicator Disc */}
              <div
                className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center font-bold text-[11px] sm:text-xs shadow-md transition-all ${
                  isSelected
                    ? 'bg-primary text-white ring-4 ring-primary-soft ring-opacity-80 scale-105'
                    : isCompleted
                    ? 'bg-accent-green text-white ring-2 ring-accent-green/20'
                    : 'bg-white text-navy-primary border-2 border-slate-300 hover:border-primary'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                ) : (
                  <span>{site.shortName.charAt(0)}</span>
                )}
              </div>

              {/* Site Short Label */}
              <span
                className={`mt-0.5 sm:mt-1 text-[9.5px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap select-none leading-none ${
                  isSelected
                    ? 'bg-primary text-white'
                    : 'bg-white/95 text-navy-secondary border border-border/70'
                }`}
              >
                {site.shortName}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected Site Detail Card */}
      <div className="mt-3.5 bg-brand-50/70 border border-brand-200/60 rounded-xl p-3 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <div className="text-xs">
          <p className="font-bold text-navy-primary">{activeSiteInfo.name}</p>
          <p className="text-navy-secondary mt-0.5 leading-relaxed">{activeSiteInfo.description}</p>
        </div>
      </div>
    </div>
  );
};
