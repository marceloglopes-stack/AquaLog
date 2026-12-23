import { useState } from 'react';
import { CheckCircle2, Download, Share, Smartphone } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { BottomSheetModal } from './BottomSheetModal';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'card';
}

export function PWAInstallButton({ variant = 'compact' }: PWAInstallButtonProps) {
  const { isInstalled, isIOS, canInstallDirectly, promptInstall } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleClick = async () => {
    if (canInstallDirectly) {
      const outcome = await promptInstall();
      if (outcome === 'unavailable') {
        setGuideOpen(true);
      }
      return;
    }
    setGuideOpen(true);
  };

  if (variant === 'compact') {
    if (isInstalled) return null;
    if (!canInstallDirectly && !isIOS) return null;

    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          aria-label="Instalar AquaLog"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container text-[12px] font-medium hover:bg-light-surface-variant transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Instalar</span>
        </button>

        <InstallGuideModal open={guideOpen} isIOS={isIOS} onClose={() => setGuideOpen(false)} />
      </>
    );
  }

  return (
    <>
      <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 ${
              isInstalled
                ? 'bg-success-container text-on-success-container'
                : 'bg-light-secondary-container text-light-on-secondary-container'
            }`}
          >
            {isInstalled ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Smartphone className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
              Aplicativo no celular
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant mt-0.5">
              {isInstalled
                ? 'O AquaLog já está instalado e pronto para uso offline neste aparelho.'
                : 'Instale o AquaLog na tela inicial para abrir em tela cheia e usar mesmo sem internet.'}
            </p>
          </div>
        </div>

        {!isInstalled && (
          <button
            type="button"
            onClick={handleClick}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>
              {canInstallDirectly
                ? 'Instalar aplicativo'
                : isIOS
                ? 'Como instalar no iPhone'
                : 'Como instalar no celular'}
            </span>
          </button>
        )}
      </section>

      <InstallGuideModal open={guideOpen} isIOS={isIOS} onClose={() => setGuideOpen(false)} />
    </>
  );
}

function InstallGuideModal({
  open,
  isIOS,
  onClose,
}: {
  open: boolean;
  isIOS: boolean;
  onClose: () => void;
}) {
  return (
    <BottomSheetModal
      open={open}
      title="Instalar o AquaLog"
      subtitle="Acesso rápido direto da tela inicial do celular"
      onClose={onClose}
    >
      <div className="flex flex-col gap-3 text-[14px] leading-[20px] text-light-on-surface pb-2">
        {isIOS ? (
          <ol className="flex flex-col gap-2.5 list-decimal pl-5">
            <li>
              No Safari, toque no botão{' '}
              <span className="inline-flex items-center gap-1 font-medium text-light-primary">
                Compartilhar <Share className="w-3.5 h-3.5 inline" />
              </span>{' '}
              na barra inferior.
            </li>
            <li>
              Role as opções e toque em <span className="font-medium">Adicionar à Tela de Início</span>.
            </li>
            <li>
              Confirme tocando em <span className="font-medium">Adicionar</span> no canto superior direito.
            </li>
          </ol>
        ) : (
          <ol className="flex flex-col gap-2.5 list-decimal pl-5">
            <li>
              Abra o menu do navegador (ícone de três pontos no canto superior direito).
            </li>
            <li>
              Selecione <span className="font-medium">Instalar aplicativo</span> ou{' '}
              <span className="font-medium">Adicionar à tela inicial</span>.
            </li>
            <li>Confirme para fixar o AquaLog no celular com suporte offline.</li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-2 w-full inline-flex items-center justify-center px-4 py-2.5 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[14px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
        >
          Entendi
        </button>
      </div>
    </BottomSheetModal>
  );
}
