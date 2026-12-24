import React, { useState } from 'react';
import {
  ParameterTemplateRecord,
  UnitRecord,
  WaterTypeFilter,
} from '../../../types/aqualog';
import { parseRangeBounds } from '../../../utils/number';
import { getFieldBorderClass } from '../../../utils/formStyles';
import { FormActions } from '../shared';

export function ParameterTemplateForm({
  initial,
  units,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: ParameterTemplateRecord | null;
  units: UnitRecord[];
  onSave: (item: Omit<ParameterTemplateRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [unit, setUnit] = useState(initial?.unit ?? 'ppm');
  const [waterType, setWaterType] = useState<WaterTypeFilter>(
    initial?.waterType || 'freshwater'
  );
  const [target, setTarget] = useState(initial?.target || '');
  const [isPrimary, setIsPrimary] = useState(initial?.isPrimary ?? false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome do parâmetro.');
      return;
    }
    const targetVal = target.trim() || '—';
    const bounds = parseRangeBounds(targetVal);
    onSave({
      id: initial?.id,
      name: initial?.name || trimmed,
      label: trimmed,
      unit: unit.trim(),
      waterType,
      target: targetVal,
      min: bounds.min,
      max: bounds.max,
      isPrimary,
    });
  };

  const labelInvalid = Boolean(error && !label.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Tipo de água">
        {(['freshwater', 'saltwater', 'both'] as const).map((wt) => {
          const active = waterType === wt;
          return (
            <button
              key={wt}
              type="button"
              aria-pressed={active}
              onClick={() => setWaterType(wt)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {wt === 'freshwater' ? 'Doce' : wt === 'saltwater' ? 'Salgada' : 'Ambos'}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-1 min-w-0">
        <label
          className={`text-[12px] font-medium ${
            labelInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Nome / Sigla <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={labelInvalid}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Potássio (K), Nitrito (NO2)..."
          className={`w-full rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface ${getFieldBorderClass(
            labelInvalid
          )}`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Unidade
          </label>
          <select
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            <option value="">Sem unidade</option>
            {units.map((u) => (
              <option key={u.id} value={u.symbol}>
                {u.symbol} — {u.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Faixa ideal
          </label>
          <input
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="Ex: 6,6 – 7,0"
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 rounded-[12px] bg-light-surface-container-low px-3 py-2.5 cursor-pointer">
        <span className="text-[12px] font-medium text-light-on-surface">
          Parâmetro principal na criação do aquário
        </span>
        <input
          type="checkbox"
          checked={isPrimary}
          onChange={(e) => setIsPrimary(e.target.checked)}
          className="w-4 h-4 rounded accent-light-primary"
        />
      </label>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
