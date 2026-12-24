import React, { useState } from 'react';
import { TankStyleRecord, WaterType } from '../../../types/aqualog';
import { getFieldBorderClass } from '../../../utils/formStyles';
import { slugify } from '../constants';
import { FormActions } from '../shared';

export function TankStyleForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: TankStyleRecord | null;
  onSave: (item: Omit<TankStyleRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label || '');
  const [waterType, setWaterType] = useState<WaterType>(initial?.waterType || 'freshwater');
  const [description, setDescription] = useState(initial?.description || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) {
      setError('Informe o nome do estilo.');
      return;
    }
    onSave({
      id: initial?.id,
      value: initial?.value || slugify(trimmed) || `estilo-${Date.now()}`,
      label: trimmed,
      waterType,
      description: description.trim() || undefined,
    });
  };

  const labelInvalid = Boolean(error && !label.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Tipo de água">
        {(['freshwater', 'saltwater'] as const).map((wt) => {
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
              {wt === 'freshwater' ? 'Água doce' : 'Água salgada'}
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
          Nome do estilo <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={labelInvalid}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Iwagumi, Paludário, Mangue..."
          className={`w-full rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface ${getFieldBorderClass(
            labelInvalid
          )}`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Descrição
        </label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Opcional: breve descrição do estilo"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
