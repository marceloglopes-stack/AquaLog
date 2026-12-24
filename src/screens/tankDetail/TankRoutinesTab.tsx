import { RoutineRecord } from '../../types/aqualog';
import { getRoutineStatusOnDate } from '../../utils/routineSchedule';
import { RoutineIcon } from '../../components/RoutineIcon';

interface TankRoutinesTabProps {
  todayKey: string;
  routines: RoutineRecord[];
  todayRoutines: RoutineRecord[];
  todayPendingCount: number;
  routineFilter: 'today' | 'all';
  onChangeFilter: (filter: 'today' | 'all') => void;
  onNewRoutine: () => void;
  onEditRoutine: (routine: RoutineRecord) => void;
  onMeasureRoutine: (routine: RoutineRecord, dateKey: string) => void;
  onToggleDone: (routineId: string, dateKey: string) => void;
}

export function TankRoutinesTab({
  todayKey,
  routines,
  todayRoutines,
  todayPendingCount,
  routineFilter,
  onChangeFilter,
  onNewRoutine,
  onEditRoutine,
  onMeasureRoutine,
  onToggleDone,
}: TankRoutinesTabProps) {
  return (
    <div role="tabpanel" className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between gap-2">
        <div
          className="flex flex-wrap gap-1.5"
          role="group"
          aria-label="Filtrar rotinas do aquário"
        >
          <button
            type="button"
            aria-pressed={routineFilter === 'today'}
            onClick={() => onChangeFilter('today')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              routineFilter === 'today'
                ? 'bg-light-primary text-light-on-primary border-transparent'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
            }`}
          >
            Rotinas de hoje ({todayRoutines.length})
          </button>
          <button
            type="button"
            aria-pressed={routineFilter === 'all'}
            onClick={() => onChangeFilter('all')}
            className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
              routineFilter === 'all'
                ? 'bg-light-primary text-light-on-primary border-transparent'
                : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
            }`}
          >
            Todas ({routines.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onNewRoutine}
          className="shrink-0 text-[12px] font-medium text-light-primary hover:underline whitespace-nowrap cursor-pointer"
        >
          + Nova
        </button>
      </div>

      {routineFilter === 'today' ? (
        <div className="flex flex-col gap-3">
          <div className="py-1 border-b border-light-surface-container-high flex items-center justify-between gap-2">
            <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
              Programação de hoje
            </h2>
            <span
              className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-medium tabular-nums whitespace-nowrap ${
                todayPendingCount === 0
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              {todayPendingCount === 0
                ? 'Tudo em dia'
                : todayPendingCount === 1
                ? '1 pendente'
                : `${todayPendingCount} pendentes`}
            </span>
          </div>

          {todayRoutines.length === 0 ? (
            <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-5 text-center text-[13px] text-light-on-surface-variant">
              Nenhuma rotina agendada para hoje.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {todayRoutines.map((routine) => {
                const status = getRoutineStatusOnDate(routine, todayKey, todayKey);
                const isDone = status === 'done';
                const isUrgent = status === 'overdue';
                const isMeasurement = routine.category === 'medicao' && !isDone;

                return (
                  <article
                    key={`today-${routine.id}`}
                    onClick={() => onEditRoutine(routine)}
                    className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <RoutineIcon
                        category={routine.category}
                        urgent={isUrgent && !isDone}
                      />
                      <div className="min-w-0">
                        <h3 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
                          {routine.title}
                        </h3>
                        <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                          {routine.frequency}
                          {routine.detail ? ` • ${routine.detail}` : ''}
                        </p>
                      </div>
                    </div>

                    {isMeasurement ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMeasureRoutine(routine, todayKey);
                        }}
                        className="shrink-0 px-3.5 py-2 rounded-[14px] bg-light-primary text-light-on-primary text-[12px] font-medium hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Medir
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleDone(routine.id, todayKey);
                        }}
                        className={`shrink-0 px-3.5 py-2 rounded-[14px] text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isDone
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant'
                        }`}
                      >
                        {isDone ? 'Feito' : 'Concluir'}
                      </button>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="py-1 border-b border-light-surface-container-high flex items-center justify-between gap-2">
            <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
              Todas as rotinas
            </h2>
            <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
              {routines.length === 1 ? '1 rotina' : `${routines.length} rotinas`}
            </span>
          </div>

          {routines.length === 0 ? (
            <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-6 text-center text-[13px] text-light-on-surface-variant">
              Nenhuma rotina cadastrada para este aquário.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {routines.map((routine) => {
                const status = getRoutineStatusOnDate(routine, todayKey, todayKey);
                const isDone = status === 'done';
                const isDue = status === 'pending' || status === 'overdue';
                const isMeasurement = routine.category === 'medicao' && !isDone;
                return (
                  <article
                    key={routine.id}
                    onClick={() => onEditRoutine(routine)}
                    className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 md:p-4 flex items-center justify-between gap-3 cursor-pointer hover:border-light-primary transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <RoutineIcon
                        category={routine.category}
                        urgent={status === 'overdue'}
                      />
                      <div className="min-w-0">
                        <h3 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
                          {routine.title}
                        </h3>
                        <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                          {routine.frequency}
                          {routine.detail ? ` • ${routine.detail}` : ''}
                        </p>
                      </div>
                    </div>

                    {isDue ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isMeasurement) {
                            onMeasureRoutine(routine, todayKey);
                          } else {
                            onToggleDone(routine.id, todayKey);
                          }
                        }}
                        className="shrink-0 px-3.5 py-1.5 rounded-[14px] bg-light-primary text-light-on-primary text-[12px] font-medium hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {isMeasurement ? 'Medir' : 'Concluir'}
                      </button>
                    ) : (
                      <span
                        className={`shrink-0 font-mono text-[12px] font-medium tabular-nums whitespace-nowrap ${
                          isDone ? 'text-success' : 'text-light-on-surface-variant'
                        }`}
                      >
                        {isDone
                          ? 'Feito'
                          : routine.frequency === 'Diária'
                          ? 'Ativa'
                          : 'Agendada'}
                      </span>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
