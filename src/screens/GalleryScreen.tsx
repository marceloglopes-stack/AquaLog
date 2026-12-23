import { useRef } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { Aquarium } from '../types/aqualog';
import {
  formatWithUnit,
  getRoutineStatusOnDate,
  isRoutineScheduledOnDate,
  TODAY_KEY,
} from '../utils/format';
import { RoutineIcon } from '../components/RoutineIcon';
import { TankImage } from '../components/TankImage';

interface GalleryScreenProps {
  selectedTankId: string;
  onSelectTank: (tankId: string) => void;
  onOpenTankDetail: (tankId: string) => void;
  onOpenNewAquarium: () => void;
  onQuickLogMeasurement: (tankId: string) => void;
}

export function GalleryScreen({
  selectedTankId,
  onSelectTank,
  onOpenTankDetail,
  onOpenNewAquarium,
  onQuickLogMeasurement,
}: GalleryScreenProps) {
  const { state, toggleRoutineDoneOnDate } = useAquaLog();
  const galleryRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  const selectedTank: Aquarium | undefined =
    state.aquariums.find((t) => t.id === selectedTankId) || state.aquariums[0];

  const getLatestMetrics = (tank: Aquarium) => {
    const latest = [...state.measurements]
      .filter((m) => m.tankId === tank.id)
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))[0];

    return tank.primaryMetricNames.slice(0, 3).map((metricName) => {
      const cfg = tank.parameters.find((p) => p.name === metricName);
      const displayLabel =
        metricName === 'Salinidade' ? 'Salin.' : metricName === 'Temp.' ? 'Temp.' : metricName;
      const val = cfg
        ? formatWithUnit(latest?.values[metricName], cfg)
        : latest?.values[metricName] || '—';
      return { label: displayLabel, value: val };
    });
  };

  const todayRoutines = selectedTank
    ? state.routines.filter(
        (r) => r.tankId === selectedTank.id && isRoutineScheduledOnDate(r, TODAY_KEY)
      )
    : [];

  const pendingCount = todayRoutines.filter(
    (r) => getRoutineStatusOnDate(r, TODAY_KEY) !== 'done'
  ).length;

  const handleGalleryScroll = () => {
    if (!galleryRef.current) return;
    if (scrollTimerRef.current) window.clearTimeout(scrollTimerRef.current);
    scrollTimerRef.current = window.setTimeout(() => {
      const container = galleryRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      let closestId: string | null = null;
      let closestDist = Infinity;
      container.querySelectorAll<HTMLElement>('[data-tank-id]').forEach((el) => {
        const elRect = el.getBoundingClientRect();
        const dist = Math.abs(centerX - (elRect.left + elRect.width / 2));
        if (dist < closestDist) {
          closestDist = dist;
          closestId = el.getAttribute('data-tank-id');
        }
      });
      if (closestId && closestId !== selectedTankId) {
        onSelectTank(closestId);
      }
    }, 90);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Gallery Header */}
      <section aria-labelledby="heading-gallery" className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1
              id="heading-gallery"
              className="font-headline text-[20px] leading-[26px] font-semibold tracking-[-0.2px] text-light-on-surface"
            >
              Meus aquários
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenNewAquarium}
            className="shrink-0 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo aquário</span>
          </button>
        </div>

        {/* Mobile Horizontal Snap Carousel */}
        <div
          ref={galleryRef}
          onScroll={handleGalleryScroll}
          className="flex flex-row gap-3 overflow-x-auto snap-x snap-mandatory pb-1 -mx-4 px-4 no-scrollbar"
        >
          {state.aquariums.map((tank) => {
            const isSelected = selectedTank?.id === tank.id;
            const metrics = getLatestMetrics(tank);
            const waterTypeLabel = tank.waterType === 'saltwater' ? 'Água salgada' : 'Água doce';

            return (
              <article
                key={tank.id}
                data-tank-id={tank.id}
                onClick={() => onSelectTank(tank.id)}
                className={`w-[332px] max-w-[85vw] shrink-0 snap-center rounded-[20px] bg-light-surface-container-lowest overflow-hidden transition-all cursor-pointer flex flex-col ${
                  isSelected
                    ? 'border border-light-primary ring-1 ring-light-primary'
                    : 'border border-light-outline-variant hover:border-light-primary'
                }`}
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTank(tank.id);
                    onOpenTankDetail(tank.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTank(tank.id);
                      onOpenTankDetail(tank.id);
                    }
                  }}
                  className="relative aspect-video w-full bg-light-surface-container overflow-hidden group"
                >
                  <TankImage
                    src={tank.imageUrl}
                    alt={`${tank.name} (${tank.volumeLiters} L)`}
                    name={tank.name}
                    waterType={tank.waterType}
                    className="group-hover:scale-[1.02] transition-transform duration-300"
                  />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-light-surface-container-lowest/95 text-light-on-surface text-[12px] font-medium shadow-sm">
                    {waterTypeLabel} • {tank.volumeLiters} L
                  </span>
                </div>

                <div className="p-4 flex flex-col gap-3 flex-1">
                  <header className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTank(tank.id);
                          onOpenTankDetail(tank.id);
                        }}
                        className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface hover:text-light-primary transition-colors text-left flex items-center gap-1 cursor-pointer"
                      >
                        <span className="truncate">{tank.name}</span>
                        <ChevronRight className="w-4 h-4 shrink-0 text-light-on-surface-variant" />
                      </button>
                      <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate mt-0.5">
                        {tank.nextRoutineHint}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium whitespace-nowrap ${
                        tank.statusTone === 'warning'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-success-container text-on-success-container'
                      }`}
                    >
                      {tank.statusLabel}
                    </span>
                  </header>

                  <div className="grid grid-cols-3 gap-2 mt-auto">
                    {metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-[12px] bg-light-surface-container-low p-2"
                      >
                        <span className="block text-[12px] font-medium text-light-on-surface-variant">
                          {metric.label}
                        </span>
                        <span className="font-mono text-[14px] md:text-[15px] font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                          {metric.value}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Today's Pending Routines (Linked to Selected Aquarium) */}
      {selectedTank && (
        <section aria-labelledby="heading-today-routines" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2
                id="heading-today-routines"
                className="font-headline text-[16px] md:text-[18px] leading-[22px] font-semibold text-light-on-surface"
              >
                Rotinas de hoje
              </h2>
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
                {selectedTank.name} • {selectedTank.volumeLiters} L
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span
                className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium tabular-nums whitespace-nowrap ${
                  pendingCount === 0
                    ? 'bg-success-container text-on-success-container'
                    : 'bg-warning-container text-on-warning-container'
                }`}
              >
                {pendingCount === 0
                  ? 'Tudo em dia'
                  : pendingCount === 1
                  ? '1 pendente'
                  : `${pendingCount} pendentes`}
              </span>
            </div>
          </div>

          {todayRoutines.length === 0 ? (
            <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-5 text-center text-[13px] text-light-on-surface-variant">
              Nenhuma rotina agendada para hoje em {selectedTank.name}.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {todayRoutines.map((routine) => {
                const status = getRoutineStatusOnDate(routine, TODAY_KEY);
                const isDone = status === 'done';
                const isUrgent = status === 'overdue';
                const isMeasurement = routine.category === 'medicao' && isUrgent && !isDone;

                return (
                  <article
                    key={routine.id}
                    className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <RoutineIcon category={routine.category} urgent={isUrgent && !isDone} />
                      <div className="min-w-0">
                        <h3 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
                          {routine.title}
                        </h3>
                        <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                          {selectedTank.name}
                          {routine.detail ? ` • ${routine.detail}` : ''}
                        </p>
                      </div>
                    </div>

                    {isMeasurement ? (
                      <button
                        type="button"
                        onClick={() => onQuickLogMeasurement(selectedTank.id)}
                        className="shrink-0 px-3.5 py-2 rounded-[14px] bg-light-primary text-light-on-primary text-[12px] font-medium hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Medir
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => toggleRoutineDoneOnDate(routine.id, TODAY_KEY)}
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
        </section>
      )}
    </div>
  );
}
