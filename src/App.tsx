import { useEffect, useState } from 'react';
import { AlertTriangle, Droplet, X } from 'lucide-react';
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

type ViewMode =
  | { kind: 'tab'; tab: NavTab }
  | { kind: 'detail'; tankId: string }
  | { kind: 'new-aquarium' }
  | { kind: 'security' }
  | { kind: 'registries' };

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function AquaLogApp() {
  const {
    state,
    isReady,
    dbError,
    storageWarning,
    clearStorageWarning,
    recoverWithSeedDatabase,
  } = useAquaLog();
  const [view, setView] = useState<ViewMode>({ kind: 'tab', tab: 'aquarios' });
  const [lastTab, setLastTab] = useState<NavTab>('aquarios');
  const [selectedTankId, setSelectedTankId] = useState<string>(
    () => state.aquariums[0]?.id ?? ''
  );
  const [confirmRecover, setConfirmRecover] = useState(false);

  useEffect(() => {
    if (
      state.aquariums.length > 0 &&
      !state.aquariums.some((tank) => tank.id === selectedTankId)
    ) {
      setSelectedTankId(state.aquariums[0].id);
    }
  }, [state.aquariums, selectedTankId]);

  const navigate = (nextView: ViewMode) => {
    if (nextView.kind === 'tab') {
      setLastTab(nextView.tab);
    } else if (view.kind === 'tab' && (nextView.kind === 'security' || nextView.kind === 'registries')) {
      setLastTab(view.tab);
    }
    scrollToTop();
    setView(nextView);
  };

  const navigateTab = (tab: NavTab) => navigate({ kind: 'tab', tab });
  const openDetail = (tankId: string) => {
    setSelectedTankId(tankId);
    navigate({ kind: 'detail', tankId });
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
          <div className="mt-2 flex flex-col gap-2 w-full max-w-[260px]">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full px-5 py-2.5 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
            >
              Tentar novamente
            </button>
            {!confirmRecover ? (
              <button
                type="button"
                onClick={() => setConfirmRecover(true)}
                className="w-full px-5 py-2.5 rounded-[14px] bg-light-surface-container text-light-on-surface text-[13px] font-medium hover:bg-light-surface-container-high transition-colors cursor-pointer"
              >
                Restaurar dados iniciais
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  void recoverWithSeedDatabase();
                }}
                className="w-full px-5 py-2.5 rounded-[14px] bg-light-error text-light-on-error text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Confirmar restauração
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const renderScreen = () => {
    switch (view.kind) {
      case 'new-aquarium':
        return (
          <NewAquariumScreen
            onBack={() => navigateTab('aquarios')}
            onCreated={(newTankId) => {
              setSelectedTankId(newTankId);
              navigateTab('aquarios');
            }}
          />
        );
      case 'detail':
        return (
          <TankDetailScreen tankId={view.tankId} onBack={() => navigateTab('aquarios')} />
        );
      case 'security':
        return <SecurityScreen onBack={() => navigateTab(lastTab)} />;
      case 'registries':
        return <RegistriesScreen onBack={() => navigateTab(lastTab)} />;
      default:
        return (
          <AppShell
            activeTab={view.tab}
            tankCount={state.aquariums.length}
            onSelectTab={navigateTab}
            onOpenSecurity={() => navigate({ kind: 'security' })}
            onOpenRegistries={() => navigate({ kind: 'registries' })}
          >
            {view.tab === 'aquarios' && (
              <GalleryScreen
                selectedTankId={selectedTankId}
                onSelectTank={setSelectedTankId}
                onOpenTankDetail={openDetail}
                onOpenNewAquarium={() => navigate({ kind: 'new-aquarium' })}
              />
            )}
            {view.tab === 'rotinas' && <RoutinesScreen />}
            {view.tab === 'parametros' && (
              <ParametersScreen initialTankId={selectedTankId || undefined} />
            )}
          </AppShell>
        );
    }
  };

  return (
    <>
      {storageWarning && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[406px] z-[70] rounded-[14px] bg-warning-container border border-warning text-on-warning-container px-3.5 py-2.5 shadow-md flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="text-[12px] leading-[17px] font-medium flex-1">
            {storageWarning}
          </span>
          <button
            type="button"
            onClick={clearStorageWarning}
            aria-label="Fechar aviso"
            className="shrink-0 p-0.5 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {renderScreen()}
      <OfflineIndicator />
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
