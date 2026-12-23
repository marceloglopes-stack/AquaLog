import React, { useEffect, useState } from 'react';
import { Lock, Waves } from 'lucide-react';
import { useAquaLog } from '../../context/AquaLogContext';
import {
  RoutineCategory,
  RoutineFrequency,
  RoutineRecord,
  WeekdayShort,
} from '../../types/aqualog';
import { parseDateKey, TODAY_KEY, WEEKDAY_LABELS, WEEKDAY_MON_FIRST } from '../../utils/format';
import { BottomSheetModal } from '../BottomSheetModal';

interface RoutineModalProps {
  open: boolean;
  defaultTankId?: string;
  lockTank?: boolean;
  defaultDateKey?: string;
  editingRoutine?: RoutineRecord | null;
  onClose: () => void;
}

export function RoutineModal({
  open,
  defaultTankId,
  lockTank = false,
  defaultDateKey = TODAY_KEY,
  editingRoutine = null,
  onClose,
}: RoutineModalProps) {
  const { state, addRoutine, updateRoutine, deleteRoutine } = useAquaLog();

  const [tankId, setTankId] = useState(defaultTankId || state.aquariums[0]?.id || '');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RoutineCategory>('manutencao');
  const [frequency, setFrequency] = useState<RoutineFrequency>('Semanal');
  const [detail, setDetail] = useState('');
  const [notes, setNotes] = useState('');
  const [days, setDays] = useState<WeekdayShort[]>(['Dom']);
  const [isDone, setIsDone] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const isEditing = Boolean(editingRoutine);
  const tank = state.aquariums.find((t) => t.id === tankId) || state.aquariums[0];
  const isSaltwater = tank?.waterType === 'saltwater';

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    if (editingRoutine) {
      setTankId(editingRoutine.tankId);
      setTitle(editingRoutine.title);
      setCategory(editingRoutine.category);
      setFrequency(editingRoutine.frequency);
      setDetail(editingRoutine.detail || '');
      setNotes(editingRoutine.notes || '');
      setIsDone(editingRoutine.status === 'done');
      const fallbackDay = WEEKDAY_LABELS[parseDateKey(defaultDateKey).getDay()];
      setDays(editingRoutine.days.length > 0 ? editingRoutine.days : [fallbackDay]);
    } else {
      const nextTank = defaultTankId || state.aquariums[0]?.id || '';
      setTankId(nextTank);
      setTitle('');
      setCategory('manutencao');
      setFrequency('Semanal');
      setDetail('');
      setNotes('');
      setIsDone(false);
      const dayLabel = WEEKDAY_LABELS[parseDateKey(defaultDateKey).getDay()];
      setDays([dayLabel]);
    }
  }, [open, editingRoutine, defaultTankId, defaultDateKey, state.aquariums]);

  if (!tank) return null;

  const toggleDay = (d: WeekdayShort) => {
    setDays((prev) => (prev.includes(d) ? prev.filter((item) => item !== d) : [...prev, d]));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const finalDays = frequency === 'Diária' ? [] : days;
    const status = isDone ? 'done' : 'pending';

    if (isEditing && editingRoutine) {
      const completed = new Set(editingRoutine.completedDates || []);
      if (isDone) completed.add(defaultDateKey);
      else completed.delete(defaultDateKey);

      updateRoutine({
        ...editingRoutine,
        tankId,
        title: trimmedTitle,
        category,
        frequency,
        days: finalDays,
        detail: detail.trim(),
        notes: notes.trim(),
        status,
        completedDates: Array.from(completed),
      });
    } else {
      addRoutine({
        tankId,
        title: trimmedTitle,
        category,
        frequency,
        days: finalDays,
        detail: detail.trim(),
        notes: notes.trim(),
        status,
        specificDates: [defaultDateKey],
        completedDates: isDone ? [defaultDateKey] : [],
      });
    }
    onClose();
  };

  const handleDelete = () => {
    if (editingRoutine) deleteRoutine(editingRoutine.id);
    onClose();
  };

  const categoryLabels: { id: RoutineCategory; label: string }[] = state.routineCategories.map(
    (cat) => ({
      id: cat.code,
      label: isSaltwater && cat.labelSaltwater ? cat.labelSaltwater : cat.label,
    })
  );

  const availableTemplates = state.routineTemplates.filter(
    (tpl) => tpl.waterType === (tank?.waterType || 'freshwater') || tpl.waterType === 'both'
  );

  const handleApplyTemplate = (templateId: string) => {
    const tpl = availableTemplates.find((t) => t.id === templateId);
    if (!tpl) return;
    setTitle(tpl.title);
    setCategory(tpl.categoryCode);
    setFrequency(tpl.frequency);
    setDetail(tpl.defaultDetail);
    setNotes(tpl.defaultNotes);
  };

  return (
    <BottomSheetModal
      open={open}
      title={isEditing ? 'Editar rotina' : 'Nova rotina'}
      subtitle={isEditing ? 'Ajustar rotina programada' : 'Configure a frequência e o aquário'}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1 min-h-0">
        {/* Aquarium selector or locked indicator */}
        <div className="shrink-0 flex flex-col gap-1.5">
          <label
            htmlFor="routine-tank-select"
            className="text-[12px] font-medium text-light-on-surface-variant"
          >
            Aquário
          </label>
          {lockTank ? (
            <div className="flex items-center justify-between gap-2 rounded-[14px] bg-light-surface-container-low border border-light-outline-variant px-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Waves className="w-[18px] h-[18px] text-light-primary shrink-0" />
                <span className="text-[14px] font-medium text-light-on-surface truncate">
                  {tank.name} • {tank.volumeLiters} L
                </span>
              </div>
              <Lock className="w-4 h-4 text-light-on-surface-variant shrink-0" />
            </div>
          ) : (
            <select
              id="routine-tank-select"
              value={tankId}
              onChange={(e) => setTankId(e.target.value)}
              className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2.5 text-[14px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              {state.aquariums.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.volumeLiters}L)
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Scrollable body */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 pr-1">
          {!isEditing && availableTemplates.length > 0 && (
            <div className="flex flex-col gap-1">
              <label
                htmlFor="routine-template-select"
                className="text-[12px] font-medium text-light-on-surface-variant"
              >
                Usar modelo cadastrado (opcional)
              </label>
              <select
                id="routine-template-select"
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) handleApplyTemplate(e.target.value);
                  e.target.value = '';
                }}
                className="w-full rounded-[14px] bg-light-surface-container-low border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="">Selecionar modelo...</option>
                {availableTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.title} ({tpl.frequency})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="routine-title-input"
              className="text-[12px] font-medium text-light-on-surface-variant"
            >
              Nome da rotina
            </label>
            <input
              id="routine-title-input"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isSaltwater ? 'Ex: TPA 15% com água RO/DI' : 'Ex: Fertilização Potássio 10 ml'
              }
              className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2.5 text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-light-on-surface-variant">Categoria</span>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categoria da rotina">
              {categoryLabels.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setCategory(cat.id)}
                    className={`py-2 px-3 rounded-[12px] text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 items-end">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="routine-freq-select"
                className="text-[12px] font-medium text-light-on-surface-variant"
              >
                Frequência
              </label>
              <select
                id="routine-freq-select"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as RoutineFrequency)}
                className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="Diária">Diária</option>
                <option value="A cada 3 dias">A cada 3 dias</option>
                <option value="Semanal">Semanal</option>
                <option value="Quinzenal">Quinzenal</option>
                <option value="Mensal">Mensal</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-[12px] font-medium text-light-on-surface-variant">Status</span>
              <button
                type="button"
                role="switch"
                aria-checked={isDone}
                onClick={() => setIsDone((prev) => !prev)}
                className={`w-full flex items-center justify-between gap-2 rounded-[14px] border px-3 py-2 transition-colors cursor-pointer ${
                  isDone
                    ? 'border-success bg-success-container/40'
                    : 'border-light-outline-variant bg-light-surface-container-lowest'
                }`}
              >
                <span
                  className={`text-[12px] font-medium ${
                    isDone ? 'text-on-success-container' : 'text-light-on-surface-variant'
                  }`}
                >
                  {isDone ? 'Concluída' : 'Pendente'}
                </span>
                <span
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    isDone ? 'bg-success' : 'bg-light-outline-variant'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-light-surface-container-lowest shadow-sm transition-transform ${
                      isDone ? 'translate-x-4' : 'translate-x-0.5'
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>

          {frequency !== 'Diária' && (
            <div className="flex flex-col gap-1.5">
              <span className="text-[12px] font-medium text-light-on-surface-variant">
                Dia da semana
              </span>
              <div className="grid grid-cols-7 gap-1" role="group" aria-label="Dias da semana">
                {WEEKDAY_MON_FIRST.map((day) => {
                  const active = days.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleDay(day)}
                      className={`py-2 rounded-[10px] text-[12px] font-medium text-center transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                      }`}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-1">
            <label
              htmlFor="routine-detail-input"
              className="text-[12px] font-medium text-light-on-surface-variant"
            >
              Detalhes / Dosagem
            </label>
            <input
              id="routine-detail-input"
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder={
                isSaltwater ? 'Ex: 12 ml • Diária automática' : 'Ex: 5 ml ou troca de perlon'
              }
              className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="flex flex-col gap-1 pb-1">
            <label
              htmlFor="routine-notes-input"
              className="text-[12px] font-medium text-light-on-surface-variant"
            >
              Observações
            </label>
            <textarea
              id="routine-notes-input"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Desligar filtro antes de iniciar..."
              className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
        </div>

        {/* Inline delete confirmation */}
        {confirmDelete && isEditing && (
          <div className="shrink-0 rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-light-tertiary">
              Excluir esta rotina?
            </span>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1 rounded-[10px] bg-light-surface-container-lowest text-light-on-surface text-[12px] font-medium cursor-pointer"
              >
                Não
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-3 py-1 rounded-[10px] bg-light-tertiary text-light-on-tertiary text-[12px] font-medium cursor-pointer"
              >
                Excluir
              </button>
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="shrink-0 flex items-center gap-2 pt-2 border-t border-light-outline-variant/60">
          {isEditing && (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="py-2.5 px-3.5 rounded-[14px] border border-light-tertiary text-light-tertiary text-[13px] font-medium hover:bg-light-error-container/30 transition-colors cursor-pointer"
            >
              Excluir
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-surface-container text-light-on-surface text-[14px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="flex-1 py-2.5 px-4 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            {isEditing ? 'Salvar' : 'Adicionar rotina'}
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
}
