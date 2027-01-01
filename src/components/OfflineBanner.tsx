import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { UIStrings } from '../data/i18n';

interface OfflineBannerProps {
  t: UIStrings;
}

export function OfflineBanner({ t }: OfflineBannerProps) {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-stone-900 dark:bg-zinc-800 text-stone-100 text-xs py-2 px-4 flex items-center justify-center gap-2 border-b border-stone-800 dark:border-zinc-700"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{t.offlineBanner}</span>
    </div>
  );
}
