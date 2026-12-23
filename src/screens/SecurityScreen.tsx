import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  FileCode2,
  HardDriveDownload,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { useAquaLog } from '../context/AquaLogContext';
import { BackupFormat, BackupInspection } from '../types/aqualog';
import { PWAInstallButton } from '../components/PWAInstallButton';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1).replace('.', ',')} KB`;
  return `${(kb / 1024).toFixed(2).replace('.', ',')} MB`;
}

function formatDateTimePt(iso: string | null): string {
  if (!iso) return 'Agora';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

interface SecurityScreenProps {
  onBack?: () => void;
}

export function SecurityScreen({ onBack }: SecurityScreenProps) {
  const { dbStats, storageWarning, exportBackup, inspectBackup, restoreBackup, resetDemoData } =
    useAquaLog();

  const [backupFormat, setBackupFormat] = useState<BackupFormat>('sqlite');
  const [restoreFormat, setRestoreFormat] = useState<BackupFormat>('sqlite');
  const [backupFeedback, setBackupFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const [pendingRestore, setPendingRestore] = useState<BackupInspection | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreFeedback, setRestoreFeedback] = useState<{
    tone: 'success' | 'error';
    message: string;
  } | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleDownloadBackup = () => {
    setBackupFeedback(null);
    try {
      const result = exportBackup(backupFormat);
      setBackupFeedback({
        tone: 'success',
        message: `Backup salvo: ${result.fileName} (${formatBytes(result.sizeBytes)}).`,
      });
    } catch (err) {
      setBackupFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Não foi possível gerar o arquivo de backup.',
      });
    }
  };

  const handlePickRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setRestoreFeedback(null);
    setPendingRestore(null);
    setResetDone(false);

    try {
      const inspection = await inspectBackup(file);
      setPendingRestore(inspection);
    } catch (err) {
      setRestoreFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Arquivo de backup inválido ou incompatível.',
      });
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    setRestoreBusy(true);
    setRestoreFeedback(null);
    try {
      await restoreBackup(pendingRestore);
      const formatLabel = pendingRestore.format === 'sqlite' ? 'SQLite' : 'JSON';
      setRestoreFeedback({
        tone: 'success',
        message: `Dados restaurados a partir de ${pendingRestore.fileName} (${formatLabel}).`,
      });
      setPendingRestore(null);
    } catch (err) {
      setRestoreFeedback({
        tone: 'error',
        message:
          err instanceof Error ? err.message : 'Erro ao restaurar o banco de dados local.',
      });
    } finally {
      setRestoreBusy(false);
    }
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setPendingRestore(null);
    setRestoreFeedback(null);
    setBackupFeedback(null);
    setResetDone(true);
  };

  const restoreAccept =
    restoreFormat === 'sqlite'
      ? '.sqlite,.db,.sqlite3,application/x-sqlite3,application/octet-stream'
      : '.json,application/json';

  const content = (
    <div className="flex flex-col gap-5">
      {!onBack && (
        <section>
          <h1 className="font-headline text-[20px] leading-[26px] font-semibold tracking-[-0.2px] text-light-on-surface">
            Segurança e dados
          </h1>
          <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
            Instalação no celular, banco SQLite local, backup e restauração
          </p>
        </section>
      )}

      {storageWarning && (
        <div
          role="alert"
          className="rounded-[16px] bg-warning-container text-on-warning-container p-3.5 flex items-start gap-2.5 text-[13px] leading-[18px]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{storageWarning}</span>
        </div>
      )}

      {/* 1. PWA Install Card */}
      <PWAInstallButton variant="card" />

      {/* 2. SQLite Database Status Card */}
      <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
              Banco de dados local
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
              SQLite (sql.js) persistido no localStorage deste aparelho
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-[12px] bg-light-surface-container-low p-2.5">
            <span className="block text-[11px] font-medium text-light-on-surface-variant">
              Tamanho do banco
            </span>
            <span className="font-mono text-[14px] font-semibold text-light-on-surface tabular-nums">
              {dbStats ? formatBytes(dbStats.sizeBytes) : '—'}
            </span>
          </div>
          <div className="rounded-[12px] bg-light-surface-container-low p-2.5">
            <span className="block text-[11px] font-medium text-light-on-surface-variant">
              Última gravação
            </span>
            <span className="font-mono text-[12px] font-semibold text-light-on-surface tabular-nums">
              {dbStats ? formatDateTimePt(dbStats.lastSavedAt) : '—'}
            </span>
          </div>
        </div>

        {dbStats && (
          <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-light-surface-container text-center">
            <div>
              <span className="block font-mono text-[16px] font-semibold text-light-on-surface tabular-nums">
                {dbStats.counts.aquariums}
              </span>
              <span className="text-[11px] text-light-on-surface-variant">Aquários</span>
            </div>
            <div>
              <span className="block font-mono text-[16px] font-semibold text-light-on-surface tabular-nums">
                {dbStats.counts.routines}
              </span>
              <span className="text-[11px] text-light-on-surface-variant">Rotinas</span>
            </div>
            <div>
              <span className="block font-mono text-[16px] font-semibold text-light-on-surface tabular-nums">
                {dbStats.counts.measurements}
              </span>
              <span className="text-[11px] text-light-on-surface-variant">Medições</span>
            </div>
            <div>
              <span className="block font-mono text-[16px] font-semibold text-light-on-surface tabular-nums">
                {dbStats.counts.inhabitants}
              </span>
              <span className="text-[11px] text-light-on-surface-variant">Fauna/Flora</span>
            </div>
          </div>
        )}
      </section>

      {/* 3. Backup Export Card */}
      <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <HardDriveDownload className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
              Fazer backup
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
              Escolha o formato para baixar uma cópia completa dos seus registros
            </p>
          </div>
        </div>

        <FormatSelector
          label="Formato do arquivo de backup"
          value={backupFormat}
          onChange={(fmt) => {
            setBackupFormat(fmt);
            setBackupFeedback(null);
          }}
        />

        <p className="text-[12px] leading-[17px] text-light-on-surface-variant bg-light-surface-container-low rounded-[12px] px-3 py-2">
          {backupFormat === 'sqlite'
            ? 'Exporta o arquivo binário .sqlite nativo, ideal para abrir em ferramentas de banco de dados ou restaurar fielmente.'
            : 'Exporta os dados em texto estruturado .json, fácil de inspecionar, arquivar ou transferir entre aparelhos.'}
        </p>

        <button
          type="button"
          onClick={handleDownloadBackup}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] bg-light-primary text-light-on-primary text-[14px] font-medium hover:bg-light-primary-container transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Baixar backup (.{backupFormat})</span>
        </button>

        {backupFeedback && (
          <FeedbackBanner tone={backupFeedback.tone} message={backupFeedback.message} />
        )}
      </section>

      {/* 4. Backup Restore Card */}
      <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
            <Upload className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-[16px] leading-[22px] font-semibold text-light-on-surface">
              Restaurar dados
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
              Selecione o formato do backup que deseja importar para este celular
            </p>
          </div>
        </div>

        <FormatSelector
          label="Formato do arquivo para restauração"
          value={restoreFormat}
          onChange={(fmt) => {
            setRestoreFormat(fmt);
            setPendingRestore(null);
            setRestoreFeedback(null);
          }}
        />

        <input
          ref={fileInputRef}
          type="file"
          accept={restoreAccept}
          onChange={handlePickRestoreFile}
          className="sr-only"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-[14px] bg-light-secondary-container text-light-on-secondary-container text-[14px] font-medium hover:bg-light-surface-variant transition-colors cursor-pointer"
        >
          <Upload className="w-4 h-4" />
          <span>Selecionar arquivo (.{restoreFormat})</span>
        </button>

        {pendingRestore && (
          <div className="rounded-[16px] bg-light-surface-container-low border border-light-outline-variant p-3.5 flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <FileCode2 className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-light-on-surface truncate">
                  {pendingRestore.fileName}
                </p>
                <p className="text-[12px] text-light-on-surface-variant">
                  Formato: {pendingRestore.format.toUpperCase()} •{' '}
                  {formatBytes(pendingRestore.fileSizeBytes)}
                  {pendingRestore.exportedAt
                    ? ` • ${formatDateTimePt(pendingRestore.exportedAt)}`
                    : ''}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center py-2 border-y border-light-outline-variant/60">
              <div>
                <span className="block font-mono text-[14px] font-semibold text-light-on-surface tabular-nums">
                  {pendingRestore.counts.aquariums}
                </span>
                <span className="text-[11px] text-light-on-surface-variant">Aquários</span>
              </div>
              <div>
                <span className="block font-mono text-[14px] font-semibold text-light-on-surface tabular-nums">
                  {pendingRestore.counts.routines}
                </span>
                <span className="text-[11px] text-light-on-surface-variant">Rotinas</span>
              </div>
              <div>
                <span className="block font-mono text-[14px] font-semibold text-light-on-surface tabular-nums">
                  {pendingRestore.counts.measurements}
                </span>
                <span className="text-[11px] text-light-on-surface-variant">Medições</span>
              </div>
              <div>
                <span className="block font-mono text-[14px] font-semibold text-light-on-surface tabular-nums">
                  {pendingRestore.counts.inhabitants}
                </span>
                <span className="text-[11px] text-light-on-surface-variant">Fauna/Flora</span>
              </div>
            </div>

            <p className="text-[12px] leading-[17px] text-on-warning-container bg-warning-container rounded-[10px] px-2.5 py-2 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>A restauração substituirá os dados atuais do banco SQLite local.</span>
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={restoreBusy}
                onClick={() => setPendingRestore(null)}
                className="px-3 py-2.5 rounded-[12px] bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface text-[13px] font-medium hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={restoreBusy}
                onClick={handleConfirmRestore}
                className="px-3 py-2.5 rounded-[12px] bg-light-primary text-light-on-primary text-[13px] font-medium hover:bg-light-primary-container transition-colors disabled:opacity-60 cursor-pointer"
              >
                {restoreBusy ? 'Restaurando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        )}

        {restoreFeedback && (
          <FeedbackBanner tone={restoreFeedback.tone} message={restoreFeedback.message} />
        )}
      </section>

      {/* 5. Reset Demo Data Card */}
      <section className="rounded-[20px] bg-light-surface-container-lowest border border-light-outline-variant p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-[12px] bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-headline text-[15px] leading-[20px] font-semibold text-light-on-surface">
              Restaurar dados iniciais
            </h2>
            <p className="text-[13px] leading-[18px] text-light-on-surface-variant">
              Reinicia o banco local com os aquários de exemplo originais do AquaLog
            </p>
          </div>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => {
              setConfirmReset(true);
              setResetDone(false);
            }}
            className="w-full px-4 py-2.5 rounded-[14px] border border-light-outline-variant bg-light-surface text-light-tertiary text-[13px] font-medium hover:bg-light-tertiary-container/35 transition-colors cursor-pointer"
          >
            Reiniciar banco de exemplo
          </button>
        ) : (
          <div className="flex flex-col gap-2.5">
            <p className="text-[12px] leading-[17px] text-light-on-surface-variant">
              Tem certeza? Todos os registros locais atuais serão substituídos pelos dados iniciais.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2.5 rounded-[12px] bg-light-surface-container-low text-light-on-surface text-[13px] font-medium hover:bg-light-surface-container transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3 py-2.5 rounded-[12px] bg-light-tertiary text-light-on-tertiary text-[13px] font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                Sim, reiniciar
              </button>
            </div>
          </div>
        )}

        {resetDone && (
          <FeedbackBanner
            tone="success"
            message="Banco SQLite reiniciado com os dados de exemplo originais."
          />
        )}
      </section>
    </div>
  );

  if (!onBack) return content;

  return (
    <div className="min-h-screen bg-light-surface-container-low flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-light-surface flex flex-col shadow-[0_0_0_1px_rgba(24,28,30,0.06)]">
        <header className="sticky top-0 z-30 bg-light-surface/95 backdrop-blur-sm border-b border-light-surface-container-high pt-[env(safe-area-inset-top)]">
          <div className="px-4 py-3 flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="Voltar"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-headline text-[20px] leading-[26px] font-semibold text-light-on-surface">
                Segurança e dados
              </h1>
              <p className="text-[13px] leading-[18px] text-light-on-surface-variant truncate">
                SQLite local, backup e restauração
              </p>
            </div>
          </div>
        </header>

        <main className="flex-1 w-full px-4 pt-4 pb-[calc(32px+env(safe-area-inset-bottom))]">
          {content}
        </main>
      </div>
    </div>
  );
}

function FormatSelector({
  label,
  value,
  onChange,
}: {
  label: string;
  value: BackupFormat;
  onChange: (format: BackupFormat) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="grid grid-cols-2 p-1 rounded-[14px] bg-light-surface-container gap-1"
    >
      <button
        type="button"
        role="radio"
        aria-checked={value === 'sqlite'}
        onClick={() => onChange('sqlite')}
        className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
          value === 'sqlite'
            ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
            : 'text-light-on-surface-variant hover:text-light-on-surface'
        }`}
      >
        <Database className="w-3.5 h-3.5" />
        <span>SQLite (.sqlite)</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={value === 'json'}
        onClick={() => onChange('json')}
        className={`py-2 px-3 rounded-[10px] text-[13px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
          value === 'json'
            ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
            : 'text-light-on-surface-variant hover:text-light-on-surface'
        }`}
      >
        <FileCode2 className="w-3.5 h-3.5" />
        <span>JSON (.json)</span>
      </button>
    </div>
  );
}

function FeedbackBanner({ tone, message }: { tone: 'success' | 'error'; message: string }) {
  const isSuccess = tone === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`rounded-[12px] px-3 py-2.5 flex items-start gap-2 text-[12px] leading-[17px] font-medium ${
        isSuccess
          ? 'bg-success-container text-on-success-container'
          : 'bg-light-tertiary-container text-light-on-tertiary-container'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
      ) : (
        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
      )}
      <span className="break-words min-w-0">{message}</span>
    </div>
  );
}
