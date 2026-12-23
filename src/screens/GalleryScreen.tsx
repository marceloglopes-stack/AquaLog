import { ChevronRight, Plus } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { Aquarium } from '../types/aqualog';
import { computeAquariumStatus, formatWithUnit } from '../utils/format';
import { TankImage } from '../components/TankImage';

interface GalleryScreenProps {
  selectedTankId: string;
  onSelectTank: (tankId: string) => void;
  onOpenTankDetail: (tankId: string) => void;
  onOpenNewAquarium: () => void;
}

export function GalleryScreen({
  selectedTankId,
  onSelectTank,
  onOpenTankDetail,
  onOpenNewAquarium,
}: GalleryScreenProps) {
  const { state } = useAquaLog();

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

  return (
    <section aria-labelledby="heading-gallery" className="flex flex-col gap-4">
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

      {state.aquariums.length === 0 ? (
        <div className="rounded-[20px] bg-light-surface-container-low border border-light-outline-variant p-6 flex flex-col items-center text-center gap-3">
          <p className="text-[14px] text-light-on-surface-variant">
            Nenhum aquário cadastrado ainda.
          </p>
          <button
            type="button"
            onClick={onOpenNewAquarium}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-[14px] bg-light-primary text-light-on-primary text-[13px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Adicionar primeiro aquário</span>
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {state.aquariums.map((tank) => {
            const isSelected = selectedTankId === tank.id;
            const metrics = getLatestMetrics(tank);
            const status = computeAquariumStatus(tank, state.measurements, state.routines);
            const waterTypeLabel = tank.waterType === 'saltwater' ? 'Água salgada' : 'Água doce';

            return (
              <article
                key={tank.id}
                role="button"
                tabIndex={0}
                onClick={() => {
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
                className={`w-full rounded-[20px] bg-light-surface-container-lowest overflow-hidden transition-colors cursor-pointer flex flex-col group ${
                  isSelected
                    ? 'border border-light-primary'
                    : 'border border-light-outline-variant hover:border-light-primary'
                }`}
              >
                <div className="relative aspect-video w-full bg-light-surface-container overflow-hidden">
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
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[12px] font-medium shadow-sm whitespace-nowrap ${
                      status.tone === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-success-container text-on-success-container'
                    }`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="p-3.5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface truncate group-hover:text-light-primary transition-colors">
                        {tank.name}
                      </h2>
                      <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate mt-0.5">
                        {tank.nextRoutineHint}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 shrink-0 text-light-on-surface-variant group-hover:text-light-primary transition-colors" />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {metrics.map((metric) => (
                      <div
                        key={metric.label}
                        className="rounded-[12px] bg-light-surface-container-low p-2.5"
                      >
                        <span className="block text-[12px] font-medium text-light-on-surface-variant">
                          {metric.label}
                        </span>
                        <span className="font-mono text-[13px] font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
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
      )}
    </section>
  );
}
