import { useEffect, useState } from 'react';
import { AlertTriangle, Droplet } from 'lucide-react';
import { AquaLogProvider, useAquaLog } from './context/AquaLogContext';
import { NavTab } from './types/aqualog';
import { AppShell } from './components/AppShell';
import { OfflineIndicator } from './components/OfflineIndicator';
import { GalleryScreen } from './screens/GalleryScreen';
import { NewAquariumScreen } from './screens/NewAquariumScreen';
import { TankDetailScreen } from './screens/TankDetailScreen';
import { RoutinesScreen } from './screens/RoutinesScreen';
import { ParametersScreen } from './screens/ParametersScreen';
import { SecurityScreen } from './screens/SecurityScreen';
import { RegistriesScreen } from './screens/RegistriesScreen';
import { MeasurementModal } from './components/modals/MeasurementModal';

type ViewMode =
  | { kind: 'tab'; tab: NavTab }
  | { kind: 'detail'; tankId: string }
  | { kind: 'new-aquarium' }
  | { kind: 'security' }
  | { kind: 'registries' };

function AquaLogApp() {
  const { state, isReady, dbError } = useAquaLog();
  const [view, setView] = useState<ViewMode>({ kind: 'tab', tab: 'aquarios' });
  const [lastTab, setLastTab] = useState<NavTab>('aquarios');
  const [selectedTankId, setSelectedTankId] = useState<string>(
    state.aquariums[0]?.id || 'plantado-180'
  );
  const [quickMeasureTankId, setQuickMeasureTankId] = useState<string | null>(null);

  useEffect(() => {
    if (
      state.aquariums.length > 0 &&
      !state.aquariums.some((tank) => tank.id === selectedTankId)
    ) {
      setSelectedTankId(state.aquariums[0].id);
    }
  }, [state.aquariums, selectedTankId]);

  const navigateTab = (tab: NavTab) => {
    setLastTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
    setView({ kind: 'tab', tab });
  };

  const openDetail = (tankId: string) => {
    setSelectedTankId(tankId);
    window.scrollTo({ top: 0, behavior: 'auto' });
    setView({ kind: 'detail', tankId });
  };

  const openNewAquarium = () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setView({ kind: 'new-aquarium' });
  };

  const openSecurity = () => {
    if (view.kind === 'tab') {
      setLastTab(view.tab);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setView({ kind: 'security' });
  };

  const openRegistries = () => {
    if (view.kind === 'tab') {
      setLastTab(view.tab);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
    setView({ kind: 'registries' });
  };

  if (!isReady) {
    return (
      <div className="min-h-screen bg-light-surface-container-low flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col items-center justify-center gap-3 px-6 shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
          <div className="w-12 h-12 rounded-[16px] bg-light-primary text-light-on-primary flex items-center justify-center">
            <Droplet className="w-6 h-6" />
          </div>
          <p className="font-headline text-[16px] font-semibold text-light-on-surface">
            Abrindo AquaLog
          </p>
          <p className="text-[13px] text-light-on-surface-variant text-center">
            Carregando banco de dados SQLite local...
          </p>
        </div>
      </div>
    );
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-light-surface-container-low flex justify-center">
        <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col items-center justify-center gap-3 px-6 text-center shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
          <div className="w-12 h-12 rounded-[16px] bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h1 className="font-headline text-[18px] font-semibold text-light-on-surface">
            Erro ao iniciar banco local
          </h1>
          <p className="text-[13px] leading-[19px] text-light-on-surface-variant">{dbError}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-2 px-5 py-2.5 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            Tentar novamente
          </button>
        </div>
      </div>
    );
  }

  if (view.kind === 'new-aquarium') {
    return (
      <>
        <NewAquariumScreen
          onBack={() => navigateTab('aquarios')}
          onCreated={(newTankId) => {
            setSelectedTankId(newTankId);
            navigateTab('aquarios');
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (view.kind === 'detail') {
    return (
      <>
        <TankDetailScreen tankId={view.tankId} onBack={() => navigateTab('aquarios')} />
        <OfflineIndicator />
      </>
    );
  }

  if (view.kind === 'security') {
    return (
      <>
        <SecurityScreen onBack={() => navigateTab(lastTab)} />
        <OfflineIndicator />
      </>
    );
  }

  if (view.kind === 'registries') {
    return (
      <>
        <RegistriesScreen onBack={() => navigateTab(lastTab)} />
        <OfflineIndicator />
      </>
    );
  }

  return (
    <>
      <AppShell
        activeTab={view.tab}
        tankCount={state.aquariums.length}
        onSelectTab={navigateTab}
        onOpenSecurity={openSecurity}
        onOpenRegistries={openRegistries}
      >
        {view.tab === 'aquarios' && (
          <GalleryScreen
            selectedTankId={selectedTankId}
            onSelectTank={setSelectedTankId}
            onOpenTankDetail={openDetail}
            onOpenNewAquarium={openNewAquarium}
            onQuickLogMeasurement={(tankId) => setQuickMeasureTankId(tankId)}
          />
        )}
        {view.tab === 'rotinas' && <RoutinesScreen />}
        {view.tab === 'parametros' && <ParametersScreen initialTankId="reef-90" />}
      </AppShell>

      <OfflineIndicator />

      <MeasurementModal
        open={Boolean(quickMeasureTankId)}
        initialTankId={quickMeasureTankId || selectedTankId}
        lockTank
        onClose={() => setQuickMeasureTankId(null)}
      />
    </>
  );
}

export default function App() {
  return (
    <AquaLogProvider>
      <AquaLogApp />
    </AquaLogProvider>
  );
}
