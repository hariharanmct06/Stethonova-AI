import React from 'react';

interface MandatoryCreditProps {
  className?: string;
}

export const MandatoryCredit: React.FC<MandatoryCreditProps> = ({ className = '' }) => {
  return (
    <footer
      className={`w-full py-4 px-4 sm:px-6 lg:px-8 text-center text-xs tracking-wider font-semibold text-navy-secondary select-none ${className}`}
      role="contentinfo"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-2 border-t border-border/80 pt-4">
        <span className="inline-block w-2 h-2 rounded-full bg-primary/70 shrink-0" aria-hidden="true" />
        <span className="text-[11px] sm:text-xs font-bold tracking-widest text-[#14243B]">
          DEVELOPED BY HARI BOT &amp; BUSINESS SOLUTIONS
        </span>
      </div>
    </footer>
  );
};
