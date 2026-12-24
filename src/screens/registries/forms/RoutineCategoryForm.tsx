import React, { useState } from 'react';
import {
  RoutineCategoryRecord,
  RoutineIconKey,
  RoutineTone,
} from '../../../types/aqualog';
import { getFieldBorderClass } from '../../../utils/formStyles';
import { ICON_OPTIONS, slugify, TONE_OPTIONS } from '../constants';
import { FormActions } from '../shared';

export function RoutineCategoryForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: RoutineCategoryRecord | null;
  onSave: (item: Omit<RoutineCategoryRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [labelSaltwater, setLabelSaltwater] = useState(initial?.labelSaltwater || '');
  const [iconKey, setIconKey] = useState<RoutineIconKey>(initial?.iconKey || 'sparkles');
  const [tone, setTone] = useState<RoutineTone>(initial?.tone || 'primary');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome da categoria.');
      return;
    }
    onSave({
      id: initial?.id,
      code: initial?.code || slugify(trimmed) || `cat-${Date.now()}`,
      label: trimmed,
      labelSaltwater: labelSaltwater.trim() || undefined,
      iconKey,
      tone,
    });
  };

  const labelInvalid = Boolean(error && !label.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            labelInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Nome da categoria <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={labelInvalid}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Alimentação, Poda, Equipamento..."
          className={`w-full rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface ${getFieldBorderClass(
            labelInvalid
          )}`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Rótulo para água salgada (opcional)
        </label>
        <input
          type="text"
          value={labelSaltwater}
          onChange={(e) => setLabelSaltwater(e.target.value)}
          placeholder="Ex: Dosagem"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[12px] font-medium text-light-on-surface-variant">Ícone</span>
        <div className="grid grid-cols-3 gap-1.5">
          {ICON_OPTIONS.map(({ key, label: iconLabel, Icon }) => {
            const active = iconKey === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setIconKey(key)}
                className={`py-2 px-2 rounded-[12px] flex flex-col items-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{iconLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-[12px] font-medium text-light-on-surface-variant">
          Cor de destaque
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {TONE_OPTIONS.map((t) => {
            const active = tone === t.key;
            return (
              <button
                key={t.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTone(t.key)}
                className={`py-2 px-1.5 rounded-[12px] flex items-center justify-center gap-1 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-light-secondary-container text-light-on-secondary-container ring-1 ring-light-primary'
                    : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${t.swatchClass}`} />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
