import React, { useEffect, useState } from 'react';
import { Lock, Waves } from 'lucide-react';
import { useAquaLog } from '../../context/AquaLogContext';
import {
  RoutineCategory,
  RoutineFrequency,
  RoutineRecord,
  WeekdayShort,
} from '../../types/aqualog';
import {
  formatShortDate,
  getRoutineEffectiveStartDate,
  getUpcomingRoutineDates,
  parseDateKey,
  TODAY_KEY,
  WEEKDAY_LABELS,
  WEEKDAY_MON_FIRST,
} from '../../utils/format';
import { BottomSheetModal } from '../BottomSheetModal';

interface RoutineModalProps {
  open: boolean;
  defaultTankId?: string;
  lockTank?: boolean;
  defaultDateKey?: string;
  editingRoutine?: RoutineRecord | null;
  onClose: () => void;
}

const SINGLE_DAY_FREQUENCIES: RoutineFrequency[] = ['Semanal', 'Quinzenal', 'Mensal'];

function isSingleDayFrequency(freq: RoutineFrequency): boolean {
  return SINGLE_DAY_FREQUENCIES.includes(freq);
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
  const [startDate, setStartDate] = useState(defaultDateKey);
  const [detail, setDetail] = useState('');
  const [notes, setNotes] = useState('');
  const [days, setDays] = useState<WeekdayShort[]>(['Dom']);
  const [isDone, setIsDone] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const isEditing = Boolean(editingRoutine);
  const tank = state.aquariums.find((t) => t.id === tankId) || state.aquariums[0];
  const isSaltwater = tank?.waterType === 'saltwater';

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setSubmitted(false);
    const fallbackDay = WEEKDAY_LABELS[parseDateKey(defaultDateKey).getDay()];
    if (editingRoutine) {
      const initialStart =
        getRoutineEffectiveStartDate(editingRoutine) || defaultDateKey;
      setTankId(editingRoutine.tankId);
      setTitle(editingRoutine.title);
      setCategory(editingRoutine.category);
      setFrequency(editingRoutine.frequency);
      setStartDate(initialStart);
      setDetail(editingRoutine.detail || '');
      setNotes(editingRoutine.notes || '');
      setIsDone(editingRoutine.status === 'done');
      if (editingRoutine.frequency === 'Diária') {
        setDays([...WEEKDAY_MON_FIRST]);
      } else if (isSingleDayFrequency(editingRoutine.frequency)) {
        const startDay = WEEKDAY_LABELS[parseDateKey(initialStart).getDay()];
        setDays(editingRoutine.days.length > 0 ? [editingRoutine.days[0]] : [startDay]);
      } else {
        setDays(editingRoutine.days.length > 0 ? editingRoutine.days : [fallbackDay]);
      }
    } else {
      const nextTank = defaultTankId || state.aquariums[0]?.id || '';
      setTankId(nextTank);
      setTitle('');
      setCategory('manutencao');
      setFrequency('Semanal');
      setStartDate(defaultDateKey);
      setDetail('');
      setNotes('');
      setIsDone(false);
      setDays([fallbackDay]);
    }
  }, [open, editingRoutine, defaultTankId, defaultDateKey, state.aquariums]);

  if (!tank) return null;

  const isDaily = frequency === 'Diária';
  const isSingleDay = isSingleDayFrequency(frequency);
  const effectiveStart = startDate || defaultDateKey;
  const fallbackDay = WEEKDAY_LABELS[parseDateKey(effectiveStart).getDay()];

  const handleFrequencyChange = (next: RoutineFrequency) => {
    setFrequency(next);
    if (next === 'Diária') {
      setDays([...WEEKDAY_MON_FIRST]);
    } else if (isSingleDayFrequency(next)) {
      setDays((prev) => (prev.length > 0 ? [prev[0]] : [fallbackDay]));
    } else {
      setDays((prev) => (prev.length > 0 ? prev : [fallbackDay]));
    }
  };

  const handleStartDateChange = (nextDate: string) => {
    setStartDate(nextDate);
    if (!nextDate) return;
    if (isSingleDay) {
      const wd = WEEKDAY_LABELS[parseDateKey(nextDate).getDay()];
      setDays([wd]);
    }
  };

  const toggleDay = (d: WeekdayShort) => {
    if (isDaily) return;
    if (isSingleDay) {
      setDays([d]);
      return;
    }
    setDays((prev) => {
      if (prev.includes(d)) {
        return prev.length > 1 ? prev.filter((item) => item !== d) : prev;
      }
      return WEEKDAY_MON_FIRST.filter((wd) => prev.includes(wd) || wd === d);
    });
  };

  const upcomingDates = getUpcomingRoutineDates(
    {
      frequency,
      days: isDaily
        ? [...WEEKDAY_MON_FIRST]
        : isSingleDay
        ? [days[0] || fallbackDay]
        : days.length > 0
        ? days
        : [fallbackDay],
      startDate: effectiveStart,
    },
    3
  );

  const titleInvalid = !title.trim() && submitted;
  const startDateInvalid = !startDate.trim() && submitted;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const trimmedTitle = title.trim();
    if (!trimmedTitle || !startDate.trim()) {
      const targetId = !trimmedTitle ? 'routine-title-input' : 'routine-start-date';
      document.getElementById(targetId)?.focus();
      return;
    }

    const finalDays: WeekdayShort[] = isDaily
      ? [...WEEKDAY_MON_FIRST]
      : isSingleDay
      ? [days[0] || fallbackDay]
      : days.length > 0
      ? days
      : [fallbackDay];
    const status = isDone
      ? 'done'
      : effectiveStart > TODAY_KEY
      ? 'scheduled'
      : 'pending';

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
        startDate: effectiveStart,
        days: finalDays,
        detail: detail.trim(),
        notes: notes.trim(),
        status,
        specificDates: [],
        completedDates: Array.from(completed),
      });
    } else {
      addRoutine({
        tankId,
        title: trimmedTitle,
        category,
        frequency,
        startDate: effectiveStart,
        days: finalDays,
        detail: detail.trim(),
        notes: notes.trim(),
        status,
        specificDates: [],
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
    handleFrequencyChange(tpl.frequency);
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
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1 min-h-0" noValidate>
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
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3.5 px-1.5 py-1 -mx-1.5">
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

          <div className="flex flex-col gap-1 min-w-0">
            <label
              htmlFor="routine-title-input"
              className={`text-[12px] font-medium ${
                titleInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
              }`}
            >
              Nome da rotina <span className="text-light-error">*</span>
            </label>
            <input
              id="routine-title-input"
              type="text"
              required
              aria-invalid={titleInvalid}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isSaltwater ? 'Ex: TPA 15% com água RO/DI' : 'Ex: Fertilização Potássio 10 ml'
              }
              className={`w-full rounded-[14px] border px-3 py-2.5 text-[14px] text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-1 ${
                titleInvalid
                  ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                  : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
              }`}
            />
            {titleInvalid && (
              <p className="text-[12px] font-medium text-light-error">
                Informe o nome da rotina.
              </p>
            )}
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

          <div className="grid grid-cols-2 gap-2.5 items-start">
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="routine-freq-select"
                className="text-[12px] font-medium text-light-on-surface-variant"
              >
                Frequência
              </label>
              <select
                id="routine-freq-select"
                value={frequency}
                onChange={(e) => handleFrequencyChange(e.target.value as RoutineFrequency)}
                className="w-full min-w-0 rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="Diária">Diária</option>
                <option value="Semanal">Semanal</option>
                <option value="Quinzenal">Quinzenal</option>
                <option value="Mensal">Mensal</option>
                <option value="Customizada">Customizada</option>
              </select>
            </div>

            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="routine-start-date"
                className={`text-[12px] font-medium ${
                  startDateInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
                }`}
              >
                Data de início <span className="text-light-error">*</span>
              </label>
              <input
                id="routine-start-date"
                type="date"
                aria-invalid={startDateInvalid}
                value={startDate}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className={`w-full min-w-0 rounded-[14px] border px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                  startDateInvalid
                    ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                    : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                }`}
              />
              {startDateInvalid && (
                <p className="text-[11px] font-medium text-light-error">
                  Informe a data.
                </p>
              )}
            </div>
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

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-light-on-surface-variant">
                {isSingleDay ? 'Dia da semana' : 'Dias da semana'}
              </span>
              <span className="text-[11px] text-light-on-surface-variant">
                {isDaily
                  ? 'Todos os dias marcados'
                  : isSingleDay
                  ? 'Selecione 1 dia'
                  : 'Selecione 1 ou mais dias'}
              </span>
            </div>
            <div
              className="grid grid-cols-7 gap-1"
              role={isSingleDay ? 'radiogroup' : 'group'}
              aria-label="Dias da semana"
            >
              {WEEKDAY_MON_FIRST.map((day) => {
                const active = isDaily || days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={isDaily}
                    role={isSingleDay ? 'radio' : undefined}
                    aria-checked={isSingleDay ? active : undefined}
                    aria-pressed={!isSingleDay ? active : undefined}
                    onClick={() => toggleDay(day)}
                    className={`py-2 rounded-[10px] text-[12px] font-medium text-center transition-colors ${
                      isDaily ? 'cursor-default opacity-90' : 'cursor-pointer'
                    } ${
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
            {upcomingDates.length > 0 && (
              <p className="text-[11px] text-light-on-surface-variant font-mono tabular-nums pt-0.5">
                Próximas datas: {upcomingDates.map(formatShortDate).join(' • ')}
              </p>
            )}
          </div>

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
