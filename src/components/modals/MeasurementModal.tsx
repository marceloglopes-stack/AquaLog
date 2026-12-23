import React, { useEffect, useState } from 'react';
import { Lock, Plus, Waves } from 'lucide-react';
import { useAquaLog } from '../../context/AquaLogContext';
import { MeasurementRecord, ParameterConfig } from '../../types/aqualog';
import { isValueInRange, parseRangeBounds, TODAY_KEY } from '../../utils/format';
import { BottomSheetModal } from '../BottomSheetModal';

interface MeasurementModalProps {
  open: boolean;
  initialTankId: string;
  initialDate?: string;
  lockTank?: boolean;
  editingRecord?: MeasurementRecord | null;
  onClose: () => void;
  onSaved?: (tankId: string) => void;
}

export function MeasurementModal({
  open,
  initialTankId,
  initialDate,
  lockTank = false,
  editingRecord = null,
  onClose,
  onSaved,
}: MeasurementModalProps) {
  const { state, addMeasurement, updateMeasurement, deleteMeasurement, addCustomParameter } =
    useAquaLog();

  const [tankId, setTankId] = useState(initialTankId);
  const [date, setDate] = useState(TODAY_KEY);
  const [time, setTime] = useState('10:30');
  const [notes, setNotes] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Custom parameter inline creator
  const [showCustom, setShowCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUnit, setCustomUnit] = useState('');
  const [customTarget, setCustomTarget] = useState('');
  const [customVal, setCustomVal] = useState('');
  const [customSubmitted, setCustomSubmitted] = useState(false);

  const tank = state.aquariums.find((t) => t.id === tankId) || state.aquariums[0];
  const isEditing = Boolean(editingRecord);
  const isLocked = lockTank || isEditing;

  const populateDefaultsForTank = (targetTankId: string) => {
    const targetTank = state.aquariums.find((t) => t.id === targetTankId);
    if (!targetTank) return;
    const latest = [...state.measurements]
      .filter((m) => m.tankId === targetTankId)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))[0];
    const nextVals: Record<string, string> = {};
    targetTank.parameters.forEach((p) => {
      nextVals[p.name] = latest?.values[p.name] ?? '';
    });
    setValues(nextVals);
  };

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    setSubmitted(false);
    setShowCustom(false);
    setCustomName('');
    setCustomUnit('');
    setCustomTarget('');
    setCustomVal('');
    setCustomSubmitted(false);

    if (editingRecord) {
      setTankId(editingRecord.tankId);
      setDate(editingRecord.date);
      setTime(editingRecord.time);
      setNotes(editingRecord.notes || '');
      const targetTank = state.aquariums.find((t) => t.id === editingRecord.tankId);
      const nextVals: Record<string, string> = { ...editingRecord.values };
      targetTank?.parameters.forEach((p) => {
        if (nextVals[p.name] === undefined) nextVals[p.name] = '';
      });
      setValues(nextVals);
    } else {
      const nextTankId = initialTankId || state.aquariums[0]?.id || '';
      setTankId(nextTankId);
      setDate(initialDate || TODAY_KEY);
      setTime('15:20');
      setNotes('');
      populateDefaultsForTank(nextTankId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editingRecord, initialTankId, initialDate]);

  if (!tank) return null;

  const handleSelectTank = (nextId: string) => {
    if (isLocked) return;
    setTankId(nextId);
    populateDefaultsForTank(nextId);
  };

  const dateInvalid = !date.trim() && submitted;
  const timeInvalid = !time.trim() && submitted;
  const customNameInvalid = !customName.trim() && customSubmitted;

  const handleAddCustomParam = () => {
    setCustomSubmitted(true);
    const trimmedName = customName.trim();
    if (!trimmedName) return;
    const unit = customUnit.trim();
    const target = customTarget.trim() || '—';
    const bounds = parseRangeBounds(target);
    const param: ParameterConfig = {
      name: trimmedName,
      label: trimmedName,
      unit,
      target,
      min: bounds.min,
      max: bounds.max,
    };
    addCustomParameter(tank.id, param);
    setValues((prev) => ({
      ...prev,
      [trimmedName]: customVal.trim(),
    }));
    setCustomName('');
    setCustomUnit('');
    setCustomTarget('');
    setCustomVal('');
    setCustomSubmitted(false);
    setShowCustom(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!date.trim() || !time.trim()) {
      const targetId = !date.trim() ? 'modal-param-date' : 'modal-param-time';
      document.getElementById(targetId)?.focus();
      return;
    }
    if (isEditing && editingRecord) {
      updateMeasurement({
        ...editingRecord,
        date,
        time,
        notes: notes.trim(),
        values,
      });
    } else {
      addMeasurement({
        tankId: tank.id,
        date,
        time,
        notes: notes.trim(),
        values,
      });
    }
    onSaved?.(tank.id);
    onClose();
  };

  const handleDelete = () => {
    if (editingRecord) {
      deleteMeasurement(editingRecord.id);
    }
    onClose();
  };

  return (
    <BottomSheetModal
      open={open}
      title={isEditing ? 'Editar medição' : 'Nova medição'}
      subtitle={tank.parametersDesc}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 flex-1 min-h-0" noValidate>
        {/* Fixed top fields */}
        <div className="shrink-0 flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-medium text-light-on-surface-variant">Aquário</span>
            {isLocked ? (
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
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Selecionar aquário">
                {state.aquariums.map((t) => {
                  const selected = t.id === tank.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => handleSelectTank(t.id)}
                      className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'bg-light-primary text-light-on-primary border-transparent'
                          : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
                      }`}
                    >
                      {t.shortName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="modal-param-date"
                className={`text-[12px] font-medium ${
                  dateInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
                }`}
              >
                Data <span className="text-light-error">*</span>
              </label>
              <input
                id="modal-param-date"
                type="date"
                aria-invalid={dateInvalid}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className={`w-full min-w-0 rounded-[14px] border px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                  dateInvalid
                    ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                    : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                }`}
              />
              {dateInvalid && (
                <p className="text-[11px] font-medium text-light-error">
                  Informe a data.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-1 min-w-0">
              <label
                htmlFor="modal-param-time"
                className={`text-[12px] font-medium ${
                  timeInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
                }`}
              >
                Hora <span className="text-light-error">*</span>
              </label>
              <input
                id="modal-param-time"
                type="time"
                aria-invalid={timeInvalid}
                value={time}
                onChange={(e) => setTime(e.target.value)}
                required
                className={`w-full min-w-0 rounded-[14px] border px-3 py-2 font-mono text-[13px] text-light-on-surface tabular-nums focus:ring-1 ${
                  timeInvalid
                    ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                    : 'bg-light-surface-container-lowest border-light-outline-variant focus:border-light-primary focus:ring-light-primary'
                }`}
              />
              {timeInvalid && (
                <p className="text-[11px] font-medium text-light-error">
                  Informe a hora.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <h3 className="font-headline text-[16px] font-semibold text-light-on-surface">
              Valores medidos
            </h3>
            <button
              type="button"
              aria-expanded={showCustom}
              onClick={() => setShowCustom((prev) => !prev)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Personalizar</span>
            </button>
          </div>
        </div>

        {/* Scrollable fields */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 px-1.5 py-1 -mx-1.5">
          {showCustom && (
            <div className="rounded-[16px] bg-light-surface-container-lowest border border-light-primary p-3.5 flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <span className="font-headline text-[14px] font-semibold text-light-on-surface">
                  Criar parâmetro personalizado
                </span>
                <button
                  type="button"
                  onClick={() => setShowCustom(false)}
                  className="text-[12px] font-medium text-light-on-surface-variant hover:text-light-on-surface cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              {(() => {
                const suggestions = state.parameterTemplates.filter(
                  (tpl) =>
                    (tpl.waterType === tank.waterType || tpl.waterType === 'both') &&
                    !tank.parameters.some(
                      (p) => p.name.toLowerCase() === tpl.name.toLowerCase()
                    )
                );
                if (suggestions.length === 0) return null;
                return (
                  <div className="flex flex-col gap-1">
                    <label className="text-[12px] font-medium text-light-on-surface-variant">
                      Importar do cadastro (opcional)
                    </label>
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        const found = suggestions.find((s) => s.id === e.target.value);
                        if (!found) return;
                        setCustomName(found.label);
                        setCustomUnit(found.unit);
                        setCustomTarget(found.target);
                        e.target.value = '';
                      }}
                      className="w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 text-[12px] text-light-on-surface"
                    >
                      <option value="">Escolher parâmetro cadastrado...</option>
                      {suggestions.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.label} {tpl.unit ? `(${tpl.unit})` : ''} • {tpl.target}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              })()}
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 flex flex-col gap-1 min-w-0">
                  <label
                    className={`text-[12px] font-medium ${
                      customNameInvalid ? 'text-light-error' : 'text-light-on-surface-variant'
                    }`}
                  >
                    Nome <span className="text-light-error">*</span>
                  </label>
                  <input
                    type="text"
                    aria-invalid={customNameInvalid}
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Ex: Ferro (Fe)"
                    className={`w-full min-w-0 rounded-[10px] border px-2.5 py-1.5 text-[13px] text-light-on-surface focus:ring-1 ${
                      customNameInvalid
                        ? 'border-light-error bg-light-error-container/20 ring-1 ring-light-error focus:border-light-error focus:ring-light-error'
                        : 'border-light-outline-variant bg-light-surface-container-lowest focus:border-light-primary focus:ring-light-primary'
                    }`}
                  />
                  {customNameInvalid && (
                    <p className="text-[11px] font-medium text-light-error">
                      Informe o nome.
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1 min-w-0">
                  <label className="text-[12px] font-medium text-light-on-surface-variant">
                    Unidade
                  </label>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value)}
                    className="w-full min-w-0 rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-2 py-1.5 font-mono text-[12px] text-light-on-surface"
                  >
                    <option value="">—</option>
                    {state.units.map((u) => (
                      <option key={u.id} value={u.symbol}>
                        {u.symbol}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-light-on-surface-variant">
                    Faixa ideal
                  </label>
                  <input
                    type="text"
                    value={customTarget}
                    onChange={(e) => setCustomTarget(e.target.value)}
                    placeholder="0,1 – 0,3"
                    className="w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-[13px] text-light-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[12px] font-medium text-light-on-surface-variant">
                    Valor atual
                  </label>
                  <input
                    type="text"
                    value={customVal}
                    onChange={(e) => setCustomVal(e.target.value)}
                    placeholder="0,2"
                    className="w-full rounded-[10px] border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-mono text-[13px] text-light-on-surface"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={handleAddCustomParam}
                  className="px-3.5 py-1.5 rounded-[12px] bg-light-primary text-light-on-primary text-[12px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
                >
                  Adicionar à lista
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            {tank.parameters.map((param) => {
              const rawVal = values[param.name] ?? '';
              const inRange = !rawVal || isValueInRange(rawVal, param);
              return (
                <div
                  key={param.name}
                  className="rounded-[16px] bg-light-surface-container-lowest border border-light-outline-variant p-3 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor={`param-field-${param.name}`}
                      className="font-headline text-[13px] font-semibold text-light-on-surface truncate"
                    >
                      {param.label}
                    </label>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-medium ${
                        inRange
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-warning-container text-on-warning-container'
                      }`}
                    >
                      {inRange ? 'Ideal' : 'Atenção'}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <input
                      id={`param-field-${param.name}`}
                      type="text"
                      value={rawVal}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [param.name]: e.target.value,
                        }))
                      }
                      className="w-full min-w-0 rounded-[10px] border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 font-mono text-[14px] font-semibold text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                    {param.unit && (
                      <span className="shrink-0 font-mono text-[12px] text-light-on-surface-variant">
                        {param.unit}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] text-light-on-surface-variant tabular-nums">
                    Ideal: {param.target}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-1 pb-1">
            <label
              htmlFor="modal-param-notes"
              className="text-[12px] font-medium text-light-on-surface-variant"
            >
              Observações
            </label>
            <textarea
              id="modal-param-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex: Medição feita antes da TPA semanal..."
              className="w-full rounded-[14px] bg-light-surface-container-lowest border border-light-outline-variant px-3 py-2 text-[13px] text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </div>
        </div>

        {/* Inline delete confirmation */}
        {confirmDelete && isEditing && (
          <div className="shrink-0 rounded-[14px] bg-light-error-container/50 border border-light-tertiary px-3 py-2.5 flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-light-tertiary">
              Excluir esta medição?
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
                Sim, excluir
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
            {isEditing ? 'Salvar' : 'Salvar medição'}
          </button>
        </div>
      </form>
    </BottomSheetModal>
  );
}
