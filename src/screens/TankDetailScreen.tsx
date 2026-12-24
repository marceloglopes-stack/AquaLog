import { useState } from 'react';
import { ArrowLeft, LineChart, Pencil } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { InhabitantRecord, MeasurementRecord, RoutineRecord } from '../types/aqualog';
import { getTodayKey } from '../utils/date';
import { computeAquariumStatus } from '../utils/aquariumStatus';
import {
  getRoutineStatusOnDate,
  isRoutineScheduledOnDate,
} from '../utils/routineSchedule';
import { TankImage } from '../components/TankImage';
import { ParameterChartCard } from '../components/ParameterChartCard';
import { HistoryTable } from '../components/HistoryTable';
import { MeasurementModal } from '../components/modals/MeasurementModal';
import { RoutineModal } from '../components/modals/RoutineModal';
import { InhabitantModal } from '../components/modals/InhabitantModal';
import { AquariumModal } from '../components/modals/AquariumModal';
import { TankRoutinesTab } from './tankDetail/TankRoutinesTab';
import { TankBiologyTab } from './tankDetail/TankBiologyTab';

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

  const [measurementModalOpen, setMeasurementModalOpen] = useState(false);
  const [editingMeasurement, setEditingMeasurement] = useState<MeasurementRecord | null>(
    null
  );
  const [pendingRoutineForMeasure, setPendingRoutineForMeasure] = useState<{
    routineId: string;
    dateKey: string;
  } | null>(null);
  const [routineModalOpen, setRoutineModalOpen] = useState(false);
  const [editingRoutine, setEditingRoutine] = useState<RoutineRecord | null>(null);
  const [inhabitantModalOpen, setInhabitantModalOpen] = useState(false);
  const [editingInhabitant, setEditingInhabitant] = useState<InhabitantRecord | null>(
    null
  );
  const [aquariumModalOpen, setAquariumModalOpen] = useState(false);

  if (!aquarium) {
    return null;
  }

  const todayKey = getTodayKey();
  const isMarine = aquarium.waterType === 'saltwater';
  const routines = state.routines.filter((r) => r.tankId === aquarium.id);
  const todayRoutines = routines.filter((r) => isRoutineScheduledOnDate(r, todayKey));
  const todayPendingCount = todayRoutines.filter(
    (r) => getRoutineStatusOnDate(r, todayKey, todayKey) !== 'done'
  ).length;
  const measurements = state.measurements.filter((m) => m.tankId === aquarium.id);
  const inhabitants = state.inhabitants.filter((i) => i.tankId === aquarium.id);
  const aquariumStatus = computeAquariumStatus(
    aquarium,
    state.measurements,
    state.routines,
    todayKey
  );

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

  return (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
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
                    <div
                      key={spec.label}
                      className="rounded-[12px] bg-light-surface-container-low p-2.5"
                    >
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

              {activeTab === 'rotinas' && (
                <TankRoutinesTab
                  todayKey={todayKey}
                  routines={routines}
                  todayRoutines={todayRoutines}
                  todayPendingCount={todayPendingCount}
                  routineFilter={routineFilter}
                  onChangeFilter={setRoutineFilter}
                  onNewRoutine={() => {
                    setEditingRoutine(null);
                    setRoutineModalOpen(true);
                  }}
                  onEditRoutine={(r) => {
                    setEditingRoutine(r);
                    setRoutineModalOpen(true);
                  }}
                  onMeasureRoutine={openMeasurementForRoutine}
                  onToggleDone={toggleRoutineDoneOnDate}
                />
              )}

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

              {activeTab === 'biologia' && (
                <TankBiologyTab
                  aquarium={aquarium}
                  inhabitants={inhabitants}
                  bioFilter={bioFilter}
                  onChangeBioFilter={setBioFilter}
                  onNewInhabitant={() => {
                    setEditingInhabitant(null);
                    setInhabitantModalOpen(true);
                  }}
                  onEditInhabitant={(item) => {
                    setEditingInhabitant(item);
                    setInhabitantModalOpen(true);
                  }}
                />
              )}
            </section>
          </div>
        </main>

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
                getRoutineStatusOnDate(
                  targetRoutine,
                  pendingRoutineForMeasure.dateKey,
                  todayKey
                ) !== 'done'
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
