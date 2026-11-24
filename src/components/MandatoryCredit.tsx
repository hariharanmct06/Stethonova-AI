import React from 'react';

interface MandatoryCreditProps {
  className?: string;
}

export const MandatoryCredit: React.FC<MandatoryCreditProps> = ({ className = '' }) => {
  return (
    <footer
      className={`w-full py-4 px-4 text-center text-xs tracking-wider font-semibold text-navy-secondary/80 select-none ${className}`}
      role="contentinfo"
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-center gap-1.5 border-t border-border/80 pt-3">
        <span className="inline-block w-2 h-2 rounded-full bg-primary/60 mr-1.5" aria-hidden="true" />
        <span className="text-[11px] sm:text-xs font-bold tracking-widest text-[#14243B]">
          DEVELOPED BY HARI BOT &amp; BUSINESS SOLUTIONS
        </span>
      </div>
    </footer>
  );
};
