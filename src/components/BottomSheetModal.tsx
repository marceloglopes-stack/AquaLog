import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

interface BottomSheetModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
}

export function BottomSheetModal({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-[430px]',
  zIndexClass = 'z-50',
}: BottomSheetModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 ${zIndexClass} bg-light-on-surface/40 backdrop-blur-[2px] flex items-end justify-center`}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[90vh] rounded-t-[24px] bg-light-surface border-t border-light-outline-variant p-4 pb-[calc(16px+env(safe-area-inset-bottom))] shadow-xl flex flex-col gap-4 overflow-hidden`}
      >
        <div className="shrink-0 flex flex-col gap-2">
          <div className="w-10 h-1 rounded-full bg-light-outline-variant mx-auto" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-headline text-[20px] leading-[26px] font-semibold tracking-[-0.2px] text-light-on-surface">
                {title}
              </h2>
              {subtitle && (
                <p className="font-body text-[13px] leading-[18px] text-light-on-surface-variant mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar modal"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto px-1.5 py-1 -mx-1.5">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
