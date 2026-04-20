import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PiiShieldBadge({
  detected,
  className,
}: {
  detected: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded border',
        detected
          ? 'bg-rose-500/10 border-rose-500/50 text-rose-300'
          : 'bg-emerald-500/10 border-emerald-500/50 text-emerald-300',
        className,
      )}
    >
      <ShieldCheck className="w-2.5 h-2.5" />
      {detected ? 'PII DETECTED' : 'CLEAN'}
    </span>
  );
}
