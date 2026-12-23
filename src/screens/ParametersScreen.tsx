import { useState } from 'react';
import { LineChart } from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { MeasurementRecord } from '../types/aqualog';
import { ParameterChartCard } from '../components/ParameterChartCard';
import { HistoryTable } from '../components/HistoryTable';
import { MeasurementModal } from '../components/modals/MeasurementModal';

interface ParametersScreenProps {
  initialTankId?: string;
}

export function ParametersScreen({ initialTankId }: ParametersScreenProps) {
  const { state } = useAquaLog();
  const defaultTank =
    state.aquariums.find((t) => t.id === initialTankId)?.id ||
    state.aquariums.find((t) => t.id === 'reef-90')?.id ||
    state.aquariums[0]?.id ||
    '';

  const [activeTankId, setActiveTankId] = useState(defaultTank);
  const [activeParamIdx, setActiveParamIdx] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<MeasurementRecord | null>(null);

  const activeTank = state.aquariums.find((t) => t.id === activeTankId) || state.aquariums[0];

  if (!activeTank) return null;

  const tankMeasurements = state.measurements.filter((m) => m.tankId === activeTank.id);

  const handleSelectTank = (tankId: string) => {
    setActiveTankId(tankId);
    setActiveParamIdx(0);
  };

  const openNewMeasurement = () => {
    setEditingRecord(null);
    setModalOpen(true);
  };

  const openEditMeasurement = (rec: MeasurementRecord) => {
    setEditingRecord(rec);
    setModalOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      {/* Title + Primary Action */}
      <section className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-[20px] md:text-[24px] leading-[26px] md:leading-[30px] font-semibold md:font-bold text-light-on-surface">
            Parâmetros da água
          </h1>
          <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
            Registre e acompanhe a evolução
          </p>
        </div>
        <button
          type="button"
          onClick={openNewMeasurement}
          className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap cursor-pointer"
        >
          <LineChart className="w-4 h-4" />
          <span>Registrar</span>
        </button>
      </section>

      {/* Tank Selector Buttons */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
        role="group"
        aria-label="Selecionar aquário"
      >
        {state.aquariums.map((tank) => {
          const active = tank.id === activeTank.id;
          return (
            <button
              key={tank.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleSelectTank(tank.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container-low'
              }`}
            >
              {tank.shortName}
            </button>
          );
        })}
      </div>

      {/* Vertical Mobile Layout: Chart + Paginated History */}
      <div className="flex flex-col gap-5">
        <ParameterChartCard
          aquarium={activeTank}
          measurements={tankMeasurements}
          activeParamIdx={activeParamIdx}
          onSelectParamIdx={setActiveParamIdx}
        />
        <HistoryTable
          records={tankMeasurements}
          activeParam={activeTank.parameters[activeParamIdx]}
          pageSize={5}
          onEdit={openEditMeasurement}
        />
      </div>

      <MeasurementModal
        open={modalOpen}
        initialTankId={activeTank.id}
        editingRecord={editingRecord}
        onClose={() => setModalOpen(false)}
        onSaved={(savedTankId) => {
          if (savedTankId !== activeTankId) {
            setActiveTankId(savedTankId);
            setActiveParamIdx(0);
          }
        }}
      />
    </div>
  );
}
