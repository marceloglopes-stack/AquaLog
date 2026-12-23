import { useState } from 'react';
import { ArrowLeft, LineChart, Pencil, Sprout } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { InhabitantRecord, MeasurementRecord, RoutineRecord } from '../types/aqualog';
import {
  computeAquariumStatus,
  getRoutineStatusOnDate,
  isRoutineScheduledOnDate,
  TODAY_KEY,
} from '../utils/format';
import { TankImage } from '../components/TankImage';
import { RoutineIcon } from '../components/RoutineIcon';
import { ParameterChartCard } from '../components/ParameterChartCard';
import { HistoryTable } from '../components/HistoryTable';
import { MeasurementModal } from '../components/modals/MeasurementModal';
import { RoutineModal } from '../components/modals/RoutineModal';
import { InhabitantModal } from '../components/modals/InhabitantModal';
import { AquariumModal } from '../components/modals/AquariumModal';

type DetailTab = 'rotinas' | 'parametros' | 'biologia';

interface TankDetailScreenProps {
  tankId: string;
  onBack: () => void;
}

export function TankDetailScreen({ tankId, onBack }: TankDetailScreenProps) {
  const { state, toggleRoutineDoneOnDate } = useAquaLog();
  const aquarium = state.aquariums.find((t) => t.id === tankId) || state.aquariums[0];

  const [activeTab, setActiveTab] = useState<DetailTab>('rotinas');
  const [routineFilter, setRoutineFilter] = useState<'today' | 'all'>('today');
  const [activeParamIdx, setActiveParamIdx] = useState(0);
  const [bioFilter, setBioFilter] = useState<string>('all');

  // Modals
  const [measurementModalOpen, setMeasurementModalOpen] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState<MeasurementRecord | null>(null);
  const [pendingRoutineForMeasure, setPendingRoutineForMeasure] = useState<{
    routineId: string;
    dateKey: string;
  } | null>(null);
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineRecord | null>(null);
  const [inhabitantModalOpen, setInhabitantModalOpen] = useState(false);
  const [editingInhabitant, setEditingInhabitant] = useState<InhabitantRecord | null>(null);
  const [aquariumModalOpen, setAquariumModalOpen] = useState(false);

  if (!aquarium) {
    return null;
  }

  const isMarine = aquarium.waterType === 'saltwater';
  const routines = state.routines.filter((r) => r.tankId === aquarium.id);
  const todayRoutines = routines.filter((r) => isRoutineScheduledOnDate(r, TODAY_KEY));
  const todayPendingCount = todayRoutines.filter(
    (r) => getRoutineStatusOnDate(r, TODAY_KEY) !== 'done'
  ).length;
  const measurements = state.measurements.filter((m) => m.tankId === aquarium.id);
  const inhabitants = state.inhabitants.filter((i) => i.tankId === aquarium.id);
  const aquariumStatus = computeAquariumStatus(aquarium, state.measurements, state.routines);

  // Freshwater groups
  const fishItems = inhabitants.filter((i) => i.kind === 'fish');
  const invertItems = inhabitants.filter((i) => i.kind === 'inverts');
  const floraItems = inhabitants.filter((i) => i.kind === 'flora');
  // Marine groups
  const coralItems = inhabitants.filter((i) => i.kind === 'coral');
  const cleanupItems = inhabitants.filter((i) => i.kind === 'cleanup');

  const faunaTotalIndividuals = [...fishItems, ...invertItems, ...cleanupItems].reduce(
    (sum, item) => sum + (item.countNumeric || 1),
    0
  );
  const fishTotalIndividuals = fishItems.reduce((sum, item) => sum + (item.countNumeric || 1), 0);
  const cleanupTotalIndividuals = cleanupItems.reduce(
    (sum, item) => sum + (item.countNumeric || 1),
    0
  );

  const visibleInhabitants =
    bioFilter === 'all' ? inhabitants : inhabitants.filter((i) => i.kind === bioFilter);

  const showPrimarySection =
    bioFilter === 'all' ||
    (isMarine ? bioFilter === 'coral' : bioFilter === 'fish' || bioFilter === 'inverts');
  const showSecondarySection =
    bioFilter === 'all' ||
    (isMarine ? bioFilter === 'fish' || bioFilter === 'cleanup' : bioFilter === 'flora');

  const openNewMeasurement = () => {
    setPendingRoutineForMeasure(null);
    setEditingMeasurement(null);
    setMeasurementModalOpen(true);
  };

  const openMeasurementForRoutine = (routine: RoutineRecord, dateKey: string) => {
    setPendingRoutineForMeasure({ routineId: routine.id, dateKey });
    setEditingMeasurement(null);
    setMeasurementModalOpen(true);
  };

  const openEditMeasurement = (rec: MeasurementRecord) => {
    setPendingRoutineForMeasure(null);
    setEditingMeasurement(rec);
    setMeasurementModalOpen(true);
  };

  const openNewRoutine = () => {
    setEditingRoutine(null);
    setRoutineModalOpen(true);
  };

  const openEditRoutine = (r: RoutineRecord) => {
    setEditingRoutine(r);
    setRoutineModalOpen(true);
  };

  const openNewInhabitant = () => {
    setEditingInhabitant(null);
    setInhabitantModalOpen(true);
  };

  const openEditInhabitant = (item: InhabitantRecord) => {
    setEditingInhabitant(item);
    setInhabitantModalOpen(true);
  };

  const bioBadgeClass = (tone: InhabitantRecord['badgeTone']) => {
    switch (tone) {
      case 'success':
        return 'bg-success-container text-on-success-container';
      case 'warning':
        return 'bg-warning-container text-on-warning-container';
      case 'secondary':
        return 'bg-light-secondary-container text-light-on-secondary-container';
      default:
        return 'bg-light-surface-container-low text-light-on-surface-variant';
    }
  };

  const bioIconBoxClass = (tone?: InhabitantRecord['iconTone']) => {
    switch (tone) {
      case 'tertiary':
        return 'bg-light-tertiary-container text-light-on-tertiary-container';
      case 'success':
        return 'bg-success-container text-on-success-container';
      default:
        return 'bg-light-secondary-container text-light-on-secondary-container';
    }
  };

  const renderInhabitantCard = (item: InhabitantRecord) => (
    <article
      key={item.id}
      role="button"
      tabIndex={0}
      onClick={() => openEditInhabitant(item)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openEditInhabitant(item);
        }
      }}
      className="cursor-pointer transition-colors hover:border-light-primary rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 md:p-4 flex flex-col gap-2.5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${bioIconBoxClass(
              item.iconTone
            )}`}
          >
            {item.kind === 'flora' ? (
              <Sprout className="w-5 h-5" />
            ) : (
              <span className="font-mono text-[12px] font-semibold tabular-nums">
                {item.qtyOrTag}
              </span>
            )}
          </div>
          <div className="min-w-0">
            <h4 className="font-headline text-[14px] leading-[20px] font-semibold text-light-on-surface truncate">
              {item.name}
            </h4>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant italic truncate">
              {item.scientificOrPosition}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 px-2.5 py-1 rounded-full text-[12px] font-medium whitespace-nowrap ${bioBadgeClass(
            item.badgeTone
          )}`}
        >
          {item.badgeText}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-light-surface-container text-[13px] text-light-on-surface-variant">
        <span className="truncate">{item.specsText}</span>
        <span
          className={`shrink-0 text-[12px] font-medium tabular-nums ${
            item.statusTone === 'primary' ? 'text-light-primary' : 'text-success'
          }`}
        >
          {item.statusOrDate}
        </span>
      </div>
    </article>
  );

  const filterButtons = isMarine
    ? [
        { id: 'all', label: `Todos (${inhabitants.length})` },
        { id: 'coral', label: `Corais (${coralItems.length})` },
        { id: 'fish', label: `Peixes (${fishItems.length})` },
        { id: 'cleanup', label: `Equipe limpeza (${cleanupItems.length})` },
      ]
    : [
        { id: 'all', label: `Todos (${inhabitants.length})` },
        { id: 'fish', label: `Peixes (${fishItems.length})` },
        { id: 'inverts', label: `Invertebrados (${invertItems.length})` },
        { id: 'flora', label: `Plantas (${floraItems.length})` },
      ];

  return (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
        {/* Contextual Detail Header */}
        <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-surface-container-high pt-[env(safe-area-inset-top)]">
          <div className="px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Voltar para galeria"
                className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <h1 className="font-headline text-[19px] leading-[24px] font-semibold text-light-on-surface truncate">
                    {aquarium.name}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setAquariumModalOpen(true)}
                    aria-label="Editar aquário"
                    className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container-low transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                  {isMarine ? 'Água salgada' : 'Água doce'} • {aquarium.volumeLiters} L
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={openNewMeasurement}
              aria-label="Registrar medição"
              className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              <LineChart className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full px-4 pt-4 pb-12">
          <div className="flex flex-col gap-5">
            {/* Hero Photo + Key Specs Card */}
            <aside>
              <article className="w-full rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col">
                <div className="relative aspect-video w-full bg-light-surface-container">
                  <TankImage
                    src={aquarium.imageUrl}
                    alt={`${aquarium.name} (${aquarium.volumeLiters} L)`}
                    name={aquarium.name}
                    waterType={aquarium.waterType}
                  />
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[12px] font-medium shadow-sm ${
                      aquariumStatus.tone === 'warning'
                        ? 'bg-warning-container text-on-warning-container'
                        : 'bg-success-container text-on-success-container'
                    }`}
                  >
                    {aquariumStatus.label}
                  </span>
                </div>

                <div className="p-3.5 grid grid-cols-3 gap-2">
                  {aquarium.keySpecs.map((spec) => (
                    <div key={spec.label} className="rounded-[12px] bg-light-surface-container-low p-2.5">
                      <span className="block text-[12px] font-medium text-light-on-surface-variant">
                        {spec.label}
                      </span>
                      <span className="font-mono text-[12px] font-semibold text-light-on-surface tabular-nums whitespace-nowrap">
                        {spec.value}
                      </span>
                    </div>
                  ))}
                </div>
              </article>
            </aside>

            {/* Segmented Tabs + Panels */}
            <section className="flex flex-col gap-4">
            <div
              role="tablist"
              aria-label="Detalhes do aquário"
              className="grid grid-cols-3 p-1 rounded-[14px] bg-light-surface-container"
            >
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'rotinas'}
                onClick={() => setActiveTab('rotinas')}
                className={`py-2 px-2 rounded-[10px] text-[12px] md:text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'rotinas'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Rotinas ({routines.length})
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'parametros'}
                onClick={() => setActiveTab('parametros')}
                className={`py-2 px-2 rounded-[10px] text-[12px] md:text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'parametros'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Parâmetros
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={activeTab === 'biologia'}
                onClick={() => setActiveTab('biologia')}
                className={`py-2 px-2 rounded-[10px] text-[12px] md:text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'biologia'
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {isMarine ? 'Corais & Peixes' : 'Fauna & Flora'}
              </button>
            </div>

            {/* Panel 1: Routines */}
            {activeTab === 'rotinas' && (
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
                      onClick={() => setRoutineFilter('today')}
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
                      onClick={() => setRoutineFilter('all')}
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
                    onClick={openNewRoutine}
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
                          const status = getRoutineStatusOnDate(routine, TODAY_KEY);
                          const isDone = status === 'done';
                          const isUrgent = status === 'overdue';
                          const isMeasurement = routine.category === 'medicao' && !isDone;

                          return (
                            <article
                              key={`today-${routine.id}`}
                              onClick={() => openEditRoutine(routine)}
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
                                    openMeasurementForRoutine(routine, TODAY_KEY);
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
                                    toggleRoutineDoneOnDate(routine.id, TODAY_KEY);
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
                          const status = getRoutineStatusOnDate(routine, TODAY_KEY);
                          const isDone = status === 'done';
                          const isDue = status === 'pending' || status === 'overdue';
                          const isMeasurement = routine.category === 'medicao' && !isDone;
                          return (
                            <article
                              key={routine.id}
                              onClick={() => openEditRoutine(routine)}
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
                                      openMeasurementForRoutine(routine, TODAY_KEY);
                                    } else {
                                      toggleRoutineDoneOnDate(routine.id, TODAY_KEY);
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
            )}

            {/* Panel 2: Parameters */}
            {activeTab === 'parametros' && (
              <div role="tabpanel" className="flex flex-col gap-4">
                <div className="py-1 border-b border-light-surface-container-high flex items-center justify-between gap-2">
                  <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                    Evolução dos parâmetros
                  </h2>
                  <button
                    type="button"
                    onClick={openNewMeasurement}
                    className="text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                  >
                    + Nova medição
                  </button>
                </div>

                <ParameterChartCard
                  aquarium={aquarium}
                  measurements={measurements}
                  activeParamIdx={activeParamIdx}
                  onSelectParamIdx={setActiveParamIdx}
                />

                <HistoryTable
                  records={measurements}
                  activeParam={aquarium.parameters[activeParamIdx]}
                  pageSize={5}
                  onEdit={openEditMeasurement}
                />
              </div>
            )}

            {/* Panel 3: Fauna & Flora / Corals & Fish */}
            {activeTab === 'biologia' && (
              <div role="tabpanel" className="flex flex-col gap-4">
                <div className="py-1 border-b border-light-surface-container-high flex items-center justify-between gap-2">
                  <h2 className="font-headline text-[16px] font-semibold text-light-on-surface">
                    {isMarine ? 'Corais e habitantes' : 'Habitantes e plantas'}
                  </h2>
                  <button
                    type="button"
                    onClick={openNewInhabitant}
                    className="text-[12px] font-medium text-light-primary hover:underline cursor-pointer"
                  >
                    + Novo habitante
                  </button>
                </div>

                {/* Biological KPIs */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
                    <span className="text-[12px] font-medium text-light-on-surface-variant">
                      {isMarine ? 'Corais' : 'Fauna'}
                    </span>
                    <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
                      {isMarine ? coralItems.length : faunaTotalIndividuals}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      {isMarine
                        ? 'SPS • LPS • Mole'
                        : `${fishItems.length + invertItems.length} espécies`}
                    </span>
                  </div>

                  <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
                    <span className="text-[12px] font-medium text-light-on-surface-variant">
                      {isMarine ? 'Fauna' : 'Plantas'}
                    </span>
                    <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
                      {isMarine ? faunaTotalIndividuals : floraItems.length}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant">
                      {isMarine
                        ? `${fishTotalIndividuals} peixes • ${cleanupTotalIndividuals} inv.`
                        : '3 zonas'}
                    </span>
                  </div>

                  <div className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-3.5 flex flex-col items-center text-center gap-0.5">
                    <span className="text-[12px] font-medium text-light-on-surface-variant">
                      {aquarium.bioloadLabel || 'Saúde'}
                    </span>
                    <span className="font-mono text-[20px] font-semibold text-light-on-surface tabular-nums">
                      {aquarium.bioloadValue || '100%'}
                    </span>
                    <span className="text-[11px] font-medium text-success">
                      {aquarium.bioloadStatus || 'Equilibrada'}
                    </span>
                  </div>
                </div>

                {/* Filter buttons */}
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoria">
                  {filterButtons.map((btn) => {
                    const active = bioFilter === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBioFilter(btn.id)}
                        className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-light-primary text-light-on-primary border-transparent'
                            : 'bg-light-surface-container-lowest text-light-on-surface-variant border-light-outline-variant hover:bg-light-surface-container-low'
                        }`}
                      >
                        {btn.label}
                      </button>
                    );
                  })}
                </div>

                {/* Grouped Species Lists */}
                {showPrimarySection && (
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-headline text-[15px] font-semibold text-light-on-surface">
                        {isMarine
                          ? 'Corais (SPS, LPS e moles)'
                          : 'Fauna (peixes e invertebrados)'}
                      </h3>
                      <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                        {isMarine
                          ? `${coralItems.length} colônias`
                          : `${faunaTotalIndividuals} ind.`}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {(isMarine
                        ? visibleInhabitants.filter((i) => i.kind === 'coral')
                        : visibleInhabitants.filter((i) => i.kind === 'fish' || i.kind === 'inverts')
                      ).map(renderInhabitantCard)}
                    </div>
                  </div>
                )}

                {showSecondarySection && (
                  <div className="flex flex-col gap-2.5 pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-headline text-[15px] font-semibold text-light-on-surface">
                        {isMarine ? 'Peixes e equipe de limpeza' : 'Flora (plantas aquáticas)'}
                      </h3>
                      <span className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                        {isMarine
                          ? `${faunaTotalIndividuals} ind.`
                          : `${floraItems.length} espécies`}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {(isMarine
                        ? visibleInhabitants.filter((i) => i.kind === 'fish' || i.kind === 'cleanup')
                        : visibleInhabitants.filter((i) => i.kind === 'flora')
                      ).map(renderInhabitantCard)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Modals */}
      <MeasurementModal
        open={measurementModalOpen}
        initialTankId={aquarium.id}
        initialDate={pendingRoutineForMeasure?.dateKey}
        lockTank
        editingRecord={editingMeasurement}
        onSaved={() => {
          if (pendingRoutineForMeasure) {
            const targetRoutine = state.routines.find(
              (r) => r.id === pendingRoutineForMeasure.routineId
            );
            if (
              targetRoutine &&
              getRoutineStatusOnDate(targetRoutine, pendingRoutineForMeasure.dateKey) !== 'done'
            ) {
              toggleRoutineDoneOnDate(
                pendingRoutineForMeasure.routineId,
                pendingRoutineForMeasure.dateKey
              );
            }
            setPendingRoutineForMeasure(null);
          }
        }}
        onClose={() => {
          setMeasurementModalOpen(false);
          setPendingRoutineForMeasure(null);
        }}
      />

      <RoutineModal
        open={routineModalOpen}
        defaultTankId={aquarium.id}
        lockTank
        editingRoutine={editingRoutine}
        onClose={() => setRoutineModalOpen(false)}
      />

      <InhabitantModal
        open={inhabitantModalOpen}
        aquarium={aquarium}
        editingItem={editingInhabitant}
        onClose={() => setInhabitantModalOpen(false)}
      />

      <AquariumModal
        open={aquariumModalOpen}
        aquarium={aquarium}
        onClose={() => setAquariumModalOpen(false)}
        onDeleted={onBack}
      />
      </div>
    </div>
  );
}
