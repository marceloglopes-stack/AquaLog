import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed left-1/2 -translate-x-1/2 bottom-[76px] z-40 w-[calc(100%-24px)] max-w-[406px] rounded-[14px] bg-warning-container text-on-warning-container border border-warning/25 px-3.5 py-2.5 flex items-center gap-2.5 shadow-sm"
    >
      <WifiOff className="w-4 h-4 shrink-0" />
      <p className="text-[12px] leading-[16px] font-medium">
        Sem conexão. Seus dados continuam salvos no celular (SQLite local).
      </p>
    </div>
  );
}
