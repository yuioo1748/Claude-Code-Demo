'use client';

import { Printer } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * 匯出 PDF：實作是瀏覽器 window.print()，使用者在列印對話框中選
 * 「另存為 PDF」。搭配 globals.css 的 @media print 規則，Sidebar、
 * 按鈕、即時輪詢工具列等都會隱藏，只保留驗收相關的 Agent 工作流、
 * 結果、自測分數卡等內容。
 */
export function ExportPdfButton({
  label = '匯出 PDF',
  className,
  variant = 'ghost',
}: {
  label?: string;
  className?: string;
  variant?: 'ghost' | 'primary';
}) {
  return (
    <button
      onClick={() => window.print()}
      className={cn(
        'no-print inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded border transition-colors',
        variant === 'primary'
          ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
          : 'border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800 hover:border-zinc-600',
        className,
      )}
    >
      <Printer className="w-3.5 h-3.5" />
      {label}
    </button>
  );
}
