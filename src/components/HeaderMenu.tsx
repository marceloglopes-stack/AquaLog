import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronRight,
  Droplet,
  Info,
  Layers,
  Menu,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { ThemeMode } from '../types/aqualog';
import { useTheme } from '../hooks/useTheme';
import { APP_INFO } from '../config/appInfo';
import { BottomSheetModal } from './BottomSheetModal';

interface HeaderMenuProps {
  onOpenSecurity: () => void;
  onOpenRegistries: () => void;
}

const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Claro',
  dark: 'Escuro',
  system: 'Sistema',
};

const THEME_OPTIONS: {
  id: ThemeMode;
  title: string;
  description: string;
  icon: typeof Sun;
}[] = [
  {
    id: 'light',
    title: 'Claro',
    description: 'Fundo luminoso com contraste alto para uso diurno',
    icon: Sun,
  },
  {
    id: 'dark',
    title: 'Escuro',
    description: 'Tons profundos para conforto visual em ambientes escuros',
    icon: Moon,
  },
  {
    id: 'system',
    title: 'Automático (sistema)',
    description: 'Acompanha automaticamente o tema configurado no celular',
    icon: Monitor,
  },
];

export function HeaderMenu({ onOpenSecurity, onOpenRegistries }: HeaderMenuProps) {
  const { theme, setTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) return;

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  const handleOpenTheme = () => {
    setMenuOpen(false);
    setThemeModalOpen(true);
  };

  const handleOpenRegistries = () => {
    setMenuOpen(false);
    onOpenRegistries();
  };

  const handleOpenSecurity = () => {
    setMenuOpen(false);
    onOpenSecurity();
  };

  const handleOpenAbout = () => {
    setMenuOpen(false);
    setAboutModalOpen(true);
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setMenuOpen((prev) => !prev)}
        aria-label="Abrir menu"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        className={`inline-flex items-center justify-center w-10 h-10 rounded-[12px] border transition-colors cursor-pointer ${
          menuOpen
            ? 'bg-light-secondary-container text-light-on-secondary-container border-light-primary'
            : 'bg-light-surface-container-lowest text-light-on-surface border-light-outline-variant hover:bg-light-surface-container-low'
        }`}
      >
        <Menu className="w-5 h-5" />
      </button>

      {menuOpen && (
        <div
          role="menu"
          aria-label="Menu de opções"
          className="absolute right-0 mt-2 w-[264px] rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant shadow-xl p-1.5 z-50 flex flex-col gap-0.5"
        >
          <button
            type="button"
            role="menuitem"
            onClick={handleOpenTheme}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-left hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-[11px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <Palette className="w-[18px] h-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-light-on-surface leading-[18px]">
                Tema do app
              </span>
              <span className="block text-[12px] text-light-on-surface-variant leading-[16px]">
                Atual: {THEME_LABELS[theme]}
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleOpenRegistries}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-left hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-[11px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <Layers className="w-[18px] h-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-light-on-surface leading-[18px]">
                Cadastros
              </span>
              <span className="block text-[12px] text-light-on-surface-variant leading-[16px]">
                Estilos, parâmetros, unidades e rotinas
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={handleOpenSecurity}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-left hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-[11px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <ShieldCheck className="w-[18px] h-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-light-on-surface leading-[18px]">
                Segurança e dados
              </span>
              <span className="block text-[12px] text-light-on-surface-variant leading-[16px]">
                Backup, restauração e SQLite
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
          </button>

          <div className="my-1 mx-2 border-t border-light-surface-container-high" aria-hidden="true" />

          <button
            type="button"
            role="menuitem"
            onClick={handleOpenAbout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-left hover:bg-light-surface-container-low transition-colors cursor-pointer"
          >
            <span className="w-9 h-9 rounded-[11px] bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
              <Info className="w-[18px] h-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium text-light-on-surface leading-[18px]">
                Sobre o app
              </span>
              <span className="block text-[12px] text-light-on-surface-variant leading-[16px]">
                Versão {APP_INFO.version}
              </span>
            </span>
            <ChevronRight className="w-4 h-4 text-light-on-surface-variant shrink-0" />
          </button>
        </div>
      )}

      {/* Theme Selector Bottom Sheet */}
      <BottomSheetModal
        open={themeModalOpen}
        title="Tema do aplicativo"
        subtitle="Escolha a aparência visual do AquaLog"
        onClose={() => setThemeModalOpen(false)}
      >
        <div className="flex flex-col gap-2.5 pb-1" role="radiogroup" aria-label="Selecionar tema">
          {THEME_OPTIONS.map((opt) => {
            const selected = theme === opt.id;
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  setTheme(opt.id);
                  setThemeModalOpen(false);
                }}
                className={`w-full flex items-center gap-3 p-3.5 rounded-[16px] border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-light-secondary-container/45 border-light-primary'
                    : 'bg-light-surface-container-lowest border-light-outline-variant hover:bg-light-surface-container-low'
                }`}
              >
                <span
                  className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${
                    selected
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low text-light-on-surface-variant'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-headline text-[14px] font-semibold text-light-on-surface">
                    {opt.title}
                  </span>
                  <span className="block text-[12px] leading-[17px] text-light-on-surface-variant">
                    {opt.description}
                  </span>
                </span>
                {selected && (
                  <span className="w-6 h-6 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </BottomSheetModal>

      {/* About App Bottom Sheet */}
      <BottomSheetModal
        open={aboutModalOpen}
        title="Sobre o app"
        subtitle="Informações da versão e desenvolvimento"
        onClose={() => setAboutModalOpen(false)}
      >
        <div className="flex flex-col gap-4 pb-1">
          <div className="flex items-center gap-3.5 p-3.5 rounded-[18px] bg-light-surface-container-low">
            <div className="w-12 h-12 rounded-[14px] bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Droplet className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="font-headline text-[18px] leading-[22px] font-semibold text-light-on-surface">
                {APP_INFO.name}
              </h3>
              <p className="font-mono text-[12px] text-light-on-surface-variant tabular-nums">
                Versão {APP_INFO.version} • {APP_INFO.releaseDate}
              </p>
            </div>
          </div>

          <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
            {APP_INFO.description}
          </p>

          <dl className="rounded-[16px] bg-light-surface-container-lowest border border-light-outline-variant divide-y divide-light-surface-container">
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]">
              <dt className="text-light-on-surface-variant">Versão</dt>
              <dd className="font-mono font-semibold text-light-on-surface tabular-nums">
                {APP_INFO.version}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]">
              <dt className="text-light-on-surface-variant">Desenvolvedor</dt>
              <dd className="font-medium text-light-on-surface text-right">{APP_INFO.developer}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-[13px]">
              <dt className="text-light-on-surface-variant">Armazenamento</dt>
              <dd className="font-medium text-light-on-surface text-right">{APP_INFO.platform}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={() => setAboutModalOpen(false)}
            className="w-full py-2.5 px-4 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[14px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </BottomSheetModal>
    </div>
  );
}
