import React from 'react';
import { LogIn, Compass } from 'lucide-react';
import { Modal } from './Modal';

interface SaveProgressModalProps {
  isOpen: boolean;
  onSignIn: () => void;
  onContinueExploring: () => void;
}

/**
 * Contextual account-required prompt shown when a Guest requests an account-only
 * action such as saving new recordings or modifying private patient history.
 */
export const SaveProgressModal: React.FC<SaveProgressModalProps> = ({
  isOpen,
  onSignIn,
  onContinueExploring,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onContinueExploring}
      title="Save your progress"
      maxWidth="sm"
    >
      <div data-testid="save-progress-dialog" className="space-y-5">
        <p className="text-sm text-navy-secondary leading-relaxed">
          Sign in or create an account to save recordings and access your history.
        </p>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            data-testid="save-progress-sign-in"
            onClick={onSignIn}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-sm transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4 shrink-0" />
            <span>Sign In</span>
          </button>

          <button
            type="button"
            data-testid="save-progress-continue"
            onClick={onContinueExploring}
            className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-surface hover:bg-slate-50 border border-border text-navy-primary text-sm font-semibold transition-all duration-200 active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Compass className="w-4 h-4 text-primary shrink-0" />
            <span>Continue Exploring</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
