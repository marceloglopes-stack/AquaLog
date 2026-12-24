import { useState } from 'react';
import { CalendarCheck2, CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { RoutineRecord } from '../types/aqualog';
import {
  formatFullDayHeading,
  getRoutineStatusOnDate,
  getTodayKey,
  isRoutineScheduledOnDate,
  MONTH_NAMES,
  parseDateKey,
  toDateKey,
  WEEKDAY_MON_FIRST,
} from '../utils/format';
import { RoutineIcon } from '../components/RoutineIcon';
import { RoutineModal } from '../components/modals/RoutineModal';
import { MeasurementModal } from '../components/modals/MeasurementModal';

export function RoutinesScreen() {
  const { state, toggleRoutineDoneOnDate } = useAquaLog();

  const todayKey = getTodayKey();
  const initialDate = parseDateKey(todayKey);
  const [tankFilter, setTankFilter] = useState<string>('all');
  const [viewYear, setViewYear] = useState(() => initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => initialDate.getMonth());
  const [selectedDate, setSelectedDate] = useState(todayKey);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineRecord | null>(null);
  const [pendingMeasureRoutine, setPendingMeasureRoutine] = useState<{
    routine: RoutineRecord;
    dateKey: string;
  } | null>(null);

  const tankMap = new Map(state.aquariums.map((t) => [t.id, t]));

  const getRoutinesForDate = (dateKey: string) =>
    state.routines.filter((r) => {
      if (tankFilter !== 'all' && r.tankId !== tankFilter) return false;
      return isRoutineScheduledOnDate(r, dateKey);
    });

  const firstDay = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const startOffset = (firstDay.getDay() + 6) % 7;

  const selectedDayItems = getRoutinesForDate(selectedDate);
  const pendingCount = selectedDayItems.filter(
    (r) => getRoutineStatusOnDate(r, selectedDate) !== 'done'
  ).length;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleToday = () => {
    const currentKey = getTodayKey();
    const dt = parseDateKey(currentKey);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedDate(currentKey);
  };

  const openNewRoutine = () => {
    setEditingRoutine(null);
    setModalOpen(true);
  };

  const openEditRoutine = (r: RoutineRecord) => {
    setEditingRoutine(r);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Page Title + Action */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[20px] md:text-[24px] leading-[26px] md:leading-[30px] font-semibold md:font-bold text-light-on-surface">
            Rotinas
          </h1>
          <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
            Calendário de manutenção
          </p>
        </div>
        <button
          type="button"
          onClick={openNewRoutine}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap cursor-pointer"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Nova rotina</span>
        </button>
      </section>

      {/* Tank Filter Buttons */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        role="group"
        aria-label="Filtrar rotinas por aquário"
      >
        <button
          type="button"
          aria-pressed={tankFilter === 'all'}
          onClick={() => setTankFilter('all')}
          className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tankFilter === 'all'
              ? 'bg-light-primary text-light-on-primary'
              : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
          }`}
        >
          Todos
        </button>
        {state.aquariums.map((t) => {
          const active = tankFilter === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={active}
              onClick={() => setTankFilter(t.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              {t.shortName}
            </button>
          );
        })}
      </div>

      {/* Vertical Mobile Layout: Calendar + Day Details */}
      <div className="flex flex-col gap-5">
        {/* Monthly Calendar Card */}
        <section
          aria-label="Calendário de rotinas"
          className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col gap-3"
        >
          <header className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Mês anterior"
                className="w-8 h-8 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-[18px] h-[18px]" />
              </button>
              <h2 className="font-headline text-[16px] font-semibold text-light-on-surface px-1 min-w-[136px] text-center">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h2>
              <button
                type="button"
                onClick={handleNextMonth}
                aria-label="Próximo mês"
                className="w-8 h-8 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                <ChevronRight className="w-[18px] h-[18px]" />
              </button>
            </div>
            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1.5 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
            >
              Hoje
            </button>
          </header>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 text-center pt-2 border-t border-light-surface-container">
            {WEEKDAY_MON_FIRST.map((wd) => (
              <span key={wd} className="text-[12px] font-medium text-light-on-surface-variant">
                {wd}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1" role="grid" aria-label="Dias do mês">
            {Array.from({ length: startOffset }).map((_, i) => (
              <div key={`pad-${i}`} className="h-11" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const key = toDateKey(viewYear, viewMonth, day);
              const items = getRoutinesForDate(key);
              const isSelected = key === selectedDate;
              const isToday = key === todayKey;

              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${day} de ${MONTH_NAMES[viewMonth]}${
                    items.length ? `, ${items.length} rotinas` : ''
                  }`}
                  onClick={() => setSelectedDate(key)}
                  className={`h-11 rounded-[12px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-light-primary text-light-on-primary'
                      : isToday
                      ? 'bg-light-secondary-container/60 text-light-on-surface border border-light-primary'
                      : 'bg-light-surface text-light-on-surface hover:bg-light-surface-container-low'
                  }`}
                >
                  <span className="font-mono text-[12px] font-medium tabular-nums leading-none">
                    {day}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 h-1.5">
                    {items.slice(0, 3).map((item) => {
                      const st = getRoutineStatusOnDate(item, key);
                      const dotColor = isSelected
                        ? 'bg-light-on-primary'
                        : st === 'done'
                        ? 'bg-success'
                        : st === 'overdue'
                        ? 'bg-light-tertiary'
                        : 'bg-light-primary';
                      return <span key={item.id} className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />;
                    })}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Calendar Legend */}
          <div className="flex flex-wrap items-center justify-end gap-4 pt-2 border-t border-light-surface-container text-[12px] text-light-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-light-primary inline-block" aria-hidden="true" />
              Programada
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-success inline-block" aria-hidden="true" />
              Concluída
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-light-tertiary inline-block" aria-hidden="true" />
              Atrasada
            </span>
          </div>
        </section>

        {/* Selected Day Routines List */}
        <section aria-labelledby="heading-selected-day" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2
                id="heading-selected-day"
                className="font-headline text-[16px] md:text-[18px] leading-[22px] font-semibold text-light-on-surface"
              >
                {formatFullDayHeading(selectedDate)}
              </h2>
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                Atividades programadas para esta data
              </p>
            </div>
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium tabular-nums whitespace-nowrap ${
                selectedDayItems.length === 0
                  ? 'bg-light-surface-container text-light-on-surface-variant'
                  : pendingCount === 0
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              {selectedDayItems.length === 0
                ? 'Sem rotinas'
                : pendingCount === 0
                ? 'Tudo em dia'
                : `${pendingCount} ${pendingCount === 1 ? 'pendente' : 'pendentes'}`}
            </span>
          </div>

          {selectedDayItems.length === 0 ? (
            <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-6 flex flex-col items-center text-center gap-2.5">
              <CalendarCheck2 className="w-7 h-7 text-light-on-surface-variant" />
              <p className="text-[13px] text-light-on-surface-variant">
                Nenhuma rotina programada para esta data.
              </p>
              <button
                type="button"
                onClick={openNewRoutine}
                className="px-3.5 py-2 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
              >
                + Agendar para este dia
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {selectedDayItems.map((routine) => {
                const tank = tankMap.get(routine.tankId);
                const status = getRoutineStatusOnDate(routine, selectedDate);
                const isDone = status === 'done';
                const subtitleParts = [tank?.name || '', routine.frequency];
                if (routine.detail) subtitleParts.push(routine.detail);

                const isMeasurement = routine.category === 'medicao' && !isDone;

                return (
                  <article
                    key={routine.id}
                    onClick={() => openEditRoutine(routine)}
                    className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <RoutineIcon
                        category={routine.category}
                        urgent={status === 'overdue' && !isDone}
                      />
                      <div className="min-w-0">
                        <h3 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
                          {routine.title}
                        </h3>
                        <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                          {subtitleParts.filter(Boolean).join(' • ')}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isMeasurement) {
                          setPendingMeasureRoutine({ routine, dateKey: selectedDate });
                        } else {
                          toggleRoutineDoneOnDate(routine.id, selectedDate);
                        }
                      }}
                      className={`shrink-0 px-3.5 py-2 rounded-[14px] text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        isDone
                          ? 'bg-success-container text-on-success-container'
                          : 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                      }`}
                    >
                      {isDone ? 'Concluída' : isMeasurement ? 'Medir' : 'Concluir'}
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <RoutineModal
        open={modalOpen}
        defaultTankId={tankFilter !== 'all' ? tankFilter : state.aquariums[0]?.id}
        defaultDateKey={selectedDate}
        editingRoutine={editingRoutine}
        onClose={() => setModalOpen(false)}
      />

      <MeasurementModal
        open={Boolean(pendingMeasureRoutine)}
        initialTankId={pendingMeasureRoutine?.routine.tankId || state.aquariums[0]?.id || ''}
        initialDate={pendingMeasureRoutine?.dateKey}
        lockTank
        onSaved={() => {
          if (pendingMeasureRoutine) {
            const { routine, dateKey } = pendingMeasureRoutine;
            if (getRoutineStatusOnDate(routine, dateKey) !== 'done') {
              toggleRoutineDoneOnDate(routine.id, dateKey);
            }
            setPendingMeasureRoutine(null);
          }
        }}
        onClose={() => setPendingMeasureRoutine(null)}
      />
    </div>
  );
}
