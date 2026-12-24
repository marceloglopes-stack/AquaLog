import React from 'react';
import { AlertTriangle, CheckCircle2, Database, FileCode2 } from 'lucide-react';
import { BackupFormat } from '../../types/aqualog';

export function FormatSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: BackupFormat;
  onChange: (format: BackupFormat) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-cols-2 p-1 rounded-[14px] bg-light-surface-container gap-1"
    >
      <button
        type="button"
        role="radio"
        aria-checked={value === 'sqlite'}
        onClick={() => onChange('sqlite')}
        className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
          value === 'sqlite'
            ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
            : 'text-light-on-surface-variant hover:text-light-on-surface'
        }`}
      >
        <Database className="w-3.5 h-3.5" />
        <span>SQLite (.sqlite)</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'json'}
        onClick={() => onChange('json')}
        className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
          value === 'json'
            ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
            : 'text-light-on-surface-variant hover:text-light-on-surface'
        }`}
      >
        <FileCode2 className="w-3.5 h-3.5" />
        <span>JSON (.json)</span>
      </button>
    </div>
  );
}

export function FeedbackBanner({
  tone,
  message,
}: {
  tone: 'success' | 'error';
  message: string;
}) {
  const isSuccess = tone === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-[12px] px-3 py-2.5 flex items-start gap-2 text-[12px] leading-[17px] font-medium ${
        isSuccess
          ? 'bg-success-container text-on-success-container'
          : 'bg-light-tertiary-container text-light-on-tertiary-container'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <span className="break-words min-w-0">{message}</span>
    </div>
  );
}
