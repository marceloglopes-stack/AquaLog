import React from 'react';
import { CalendarClock, Droplet, LineChart, Waves } from 'lucide-react';
import { NavTab } from '../types/aqualog';
import { PWAInstallButton } from './PWAInstallButton';
import { HeaderMenu } from './HeaderMenu';

interface AppShellProps {
  activeTab: NavTab;
  tankCount: number;
  onSelectTab: (tab: NavTab) => void;
  onOpenSecurity: () => void;
  onOpenRegistries: () => void;
  children: React.ReactNode;
}

export function AppShell({
  activeTab,
  tankCount,
  onSelectTab,
  onOpenSecurity,
  onOpenRegistries,
  children,
}: AppShellProps) {
  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'aquarios', label: 'Aquários', icon: Waves },
    { id: 'rotinas', label: 'Rotinas', icon: CalendarClock },
    { id: 'parametros', label: 'Parâmetros', icon: LineChart },
  ];

  const countLabel = tankCount === 1 ? '1 aquário ativo' : `${tankCount} aquários ativos`;

  return (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-surface-container-high pt-[env(safe-area-inset-top)]">
          <div className="px-4 h-[60px] flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onSelectTab('aquarios')}
              className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="w-9 h-9 rounded-[12px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Droplet className="w-5 h-5" />
              </span>
              <span className="flex flex-col">
                <span className="font-headline text-[19px] leading-[22px] font-semibold tracking-[-0.2px] text-light-on-surface">
                  AquaLog
                </span>
                <span className="font-body text-[12px] leading-[15px] text-light-on-surface-variant">
                  {countLabel}
                </span>
              </span>
            </button>

            <div className="flex items-center gap-2 shrink-0">
              <PWAInstallButton variant="compact" />
              <HeaderMenu onOpenSecurity={onOpenSecurity} onOpenRegistries={onOpenRegistries} />
            </div>
          </div>
        </header>

        {/* Main Scrollable Content */}
        <main className="flex-1 w-full px-4 pt-4 pb-[calc(88px+env(safe-area-inset-bottom))]">
          {children}
        </main>

        {/* Fixed Mobile Bottom Navigation */}
        <nav
          aria-label="Navegação inferior"
          className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-30 bg-light-surface-container-lowest/95 backdrop-blur-sm border-t border-light-outline-variant pb-[env(safe-area-inset-bottom)]"
        >
          <div role="tablist" className="grid grid-cols-3 py-1.5 px-2">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onSelectTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-0.5 min-h-[48px] rounded-[12px] text-[12px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'text-light-primary'
                      : 'text-light-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  <Icon className="w-[22px] h-[22px]" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </div>
  );
}
