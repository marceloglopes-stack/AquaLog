import React, { useState } from 'react';
import { UnitCategory, UnitRecord } from '../../../types/aqualog';
import { getFieldBorderClass } from '../../../utils/formStyles';
import { UNIT_CAT_LABELS } from '../constants';
import { FormActions } from '../shared';

export function UnitForm({
  initial,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: UnitRecord | null;
  onSave: (item: Omit<UnitRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [symbol, setSymbol] = useState(initial?.symbol || '');
  const [name, setName] = useState(initial?.name || '');
  const [category, setCategory] = useState<UnitCategory>(initial?.category || 'parametro');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() || !name.trim()) {
      setError('Informe a sigla e o nome da unidade.');
      return;
    }
    onSave({
      id: initial?.id,
      symbol: symbol.trim(),
      name: name.trim(),
      category,
    });
  };

  const symbolInvalid = Boolean(error && !symbol.trim());
  const nameInvalid = Boolean(error && !name.trim());

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5" noValidate>
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Categoria da unidade">
        {(['parametro', 'dosagem', 'geral'] as const).map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              aria-pressed={active}
              onClick={() => setCategory(cat)}
              className={`py-2 px-2 rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
              }`}
            >
              {UNIT_CAT_LABELS[cat]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label
            className={`text-[12px] font-medium ${
              symbolInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
            }`}
          >
            Sigla <span className="text-light-error">*</span>
          </label>
          <input
            type="text"
            aria-invalid={symbolInvalid}
            value={symbol}
            onChange={(e) => {
              setSymbol(e.target.value);
              if (error) setError('');
            }}
            placeholder="mg/L"
            className={`w-full min-w-0 rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 font-mono text-[13px] text-light-on-surface ${getFieldBorderClass(
              symbolInvalid
            )}`}
          />
        </div>
        <div className="col-span-2 flex flex-col gap-1 min-w-0">
          <label
            className={`text-[12px] font-medium ${
              nameInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
            }`}
          >
            Nome <span className="text-light-error">*</span>
          </label>
          <input
            type="text"
            aria-invalid={nameInvalid}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ex: Miligramas por litro"
            className={`w-full min-w-0 rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface ${getFieldBorderClass(
              nameInvalid
            )}`}
          />
        </div>
      </div>
      {error && <p className="text-[12px] font-medium text-light-error -mt-2">{error}</p>}

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
