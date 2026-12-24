import React, { useState } from 'react';
import {
  RoutineCategoryRecord,
  RoutineFrequency,
  RoutineTemplateRecord,
  WaterTypeFilter,
} from '../../../types/aqualog';
import { getFieldBorderClass } from '../../../utils/formStyles';
import { FREQUENCY_OPTIONS } from '../constants';
import { FormActions } from '../shared';

export function RoutineTemplateForm({
  initial,
  categories,
  onSave,
  onDelete,
  onCancel,
}: {
  initial: RoutineTemplateRecord | null;
  categories: RoutineCategoryRecord[];
  onSave: (item: Omit<RoutineTemplateRecord, 'id'> & { id?: string }) => void;
  onDelete?: () => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title || '');
  const [categoryCode, setCategoryCode] = useState(
    initial?.categoryCode || categories[0]?.code || 'manutencao'
  );
  const [waterType, setWaterType] = useState<WaterTypeFilter>(initial?.waterType || 'both');
  const [frequency, setFrequency] = useState<RoutineFrequency>(
    initial?.frequency || 'Semanal'
  );
  const [defaultDetail, setDefaultDetail] = useState(initial?.defaultDetail || '');
  const [defaultNotes, setDefaultNotes] = useState(initial?.defaultNotes || '');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError('Informe o título do modelo.');
      return;
    }
    onSave({
      id: initial?.id,
      title: trimmed,
      categoryCode,
      waterType,
      frequency,
      defaultDetail: defaultDetail.trim(),
      defaultNotes: defaultNotes.trim(),
    });
  };

  const titleInvalid = Boolean(error && !title.trim());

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
            titleInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
          }`}
        >
          Título do modelo <span className="text-light-error">*</span>
        </label>
        <input
          type="text"
          aria-invalid={titleInvalid}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ex: Limpeza do vidro frontal"
          className={`w-full rounded-[12px] border bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface ${getFieldBorderClass(
            titleInvalid
          )}`}
        />
        {error && <p className="text-[12px] font-medium text-light-error">{error}</p>}
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Categoria
          </label>
          <select
            value={categoryCode}
            onChange={(e) => setCategoryCode(e.target.value)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.code}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1 min-w-0">
          <label className="text-[12px] font-medium text-light-on-surface-variant">
            Frequência
          </label>
          <select
            value={frequency}
            onChange={(e) => setFrequency(e.target.value as RoutineFrequency)}
            className="w-full min-w-0 rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          >
            {FREQUENCY_OPTIONS.map((freq) => (
              <option key={freq} value={freq}>
                {freq}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Detalhe / Dosagem padrão
        </label>
        <input
          type="text"
          value={defaultDetail}
          onChange={(e) => setDefaultDetail(e.target.value)}
          placeholder="Ex: 5 ml ou água descansada"
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <div className="flex flex-col gap-1">
        <label className="text-[12px] font-medium text-light-on-surface-variant">
          Observações padrão
        </label>
        <textarea
          rows={2}
          value={defaultNotes}
          onChange={(e) => setDefaultNotes(e.target.value)}
          placeholder="Ex: Desligar filtro antes de iniciar..."
          className="w-full rounded-[12px] border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
        />
      </div>

      <FormActions isEditing={Boolean(initial)} onCancel={onCancel} onDelete={onDelete} />
    </form>
  );
}
