import React from 'react';
import { SignalQuality } from '../types/stethonova';
import { CheckCircle2, AlertTriangle, AlertCircle, ShieldAlert, Sparkles } from 'lucide-react';

interface SignalQualityBadgeProps {
  quality: SignalQuality;
  showDetails?: boolean;
}

export const SignalQualityBadge: React.FC<SignalQualityBadgeProps> = ({
  quality,
  showDetails = false,
}) => {
  const getBadgeStyle = () => {
    switch (quality.score) {
      case 'excellent':
        return {
          bg: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          icon: <Sparkles className="w-3.5 h-3.5 text-emerald-600" />,
          label: 'Excellent Fidelity',
        };
      case 'good':
        return {
          bg: 'bg-green-50 text-accent-green border-green-200',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-accent-green" />,
          label: 'Good Quality',
        };
      case 'acceptable':
        return {
          bg: 'bg-blue-50 text-blue-800 border-blue-200',
          icon: <CheckCircle2 className="w-3.5 h-3.5 text-primary" />,
          label: 'Acceptable',
        };
      case 'poor':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-300',
          icon: <AlertTriangle className="w-3.5 h-3.5 text-accent-orange" />,
          label: 'Artifact Detected',
        };
      case 'insufficient':
      default:
        return {
          bg: 'bg-red-50 text-red-800 border-red-200',
          icon: <ShieldAlert className="w-3.5 h-3.5 text-red-600" />,
          label: 'Insufficient Signal',
        };
    }
  };

  const badge = getBadgeStyle();

  return (
    <div className="inline-flex flex-col gap-1.5">
      <div
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold ${badge.bg}`}
      >
        {badge.icon}
        <span>{badge.label}</span>
      </div>

      {showDetails && (
        <div className="text-[11px] text-navy-secondary space-y-0.5 mt-1">
          <div className="flex items-center justify-between gap-3">
            <span>Signal-to-Noise:</span>
            <span className="font-mono font-medium text-navy-primary">{quality.snrDb} dB</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span>Clipping:</span>
            <span className={`font-mono font-medium ${quality.clippingPercentage > 5 ? 'text-red-600 font-bold' : 'text-navy-primary'}`}>
              {quality.clippingPercentage}%
            </span>
          </div>
          {quality.hasDropouts && (
            <div className="flex items-center gap-1 text-amber-700 font-medium">
              <AlertCircle className="w-3 h-3" />
              <span>Packet dropouts noted</span>
            </div>
          )}
          <p className="text-navy-muted italic pt-1 text-[10px] leading-tight">{quality.message}</p>
        </div>
      )}
    </div>
  );
};
