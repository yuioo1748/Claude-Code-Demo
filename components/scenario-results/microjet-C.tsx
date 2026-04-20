import {
  Calculator,
  CheckCircle2,
  ShieldAlert,
  TrendingUp,
  FileText,
  Receipt,
  Printer,
} from 'lucide-react';
import { cn, fmtDateTime } from '@/lib/utils';
import { fmtTWD, fmtInt, verifyCalc, type ProposalCalc } from '@/lib/calc';

/**
 * microjet-C B2B 提案自動生成 — 結構化結果視圖。
 * 驗收重點：**必死條款 #2 — 任一數字錯誤即硬性排除**。
 * 所以每個數字都要：1) 顯示算式 2) 顯示驗算通過徽章
 */

interface MicrojetCResult {
  calc?: ProposalCalc;
  narrative?: string;
  approval_id?: string;
}

export function MicrojetCResult({ result }: { result: MicrojetCResult }) {
  const calc = result.calc;
  const narrative = result.narrative ?? '';
  if (!calc) return null;

  // 客戶端即時自驗算（再跑一次應該 bit-for-bit 相等）
  const verify = verifyCalc(calc);
  const input = calc.input;

  return (
    <div className="space-y-3">
      {/* 頂部 Hero：總金額 + 驗算徽章 */}
      <section className="rounded-lg border border-amber-500/50 bg-gradient-to-br from-amber-500/10 via-zinc-900/50 to-zinc-900/50 p-5">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 text-[10px] font-mono font-bold text-rose-300 uppercase tracking-wider mb-1">
              <ShieldAlert className="w-3 h-3" />
              必死條款 #2 · 數字 100% 正確（硬性排除）
            </div>
            <div className="text-xs text-zinc-400 mb-1">
              MJ-3200 × {input.quantity} 含稅提案
            </div>
            <div className="text-3xl font-bold text-zinc-100 font-mono tabular-nums">
              {fmtTWD(calc.grandTotal)}
            </div>
            <div className="text-xs text-zinc-400 mt-1">
              含稅總計 · 3 年 TCO{' '}
              <span className="text-amber-300 font-mono">
                {fmtTWD(calc.tcoTotal)}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <div
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono font-bold tracking-wider',
                verify.ok
                  ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/10 text-rose-300',
              )}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {verify.ok ? 'BIT-FOR-BIT VERIFIED' : 'VERIFY FAILED'}
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">
              calcProposal() + verifyCalc() 雙重驗算
            </div>
            <div className="text-[10px] text-zinc-500 font-mono">
              {fmtDateTime(new Date().toISOString())}
            </div>
          </div>
        </div>
      </section>

      {/* 兩欄：報價明細 + TCO 拆解 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* 報價明細 */}
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
            <Receipt className="w-3.5 h-3.5 text-amber-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              報價明細
            </h3>
          </div>
          <table className="w-full text-xs font-mono">
            <tbody>
              <LineRow
                label="單價（未稅）"
                formula={`${fmtTWD(input.unitPriceTWD)} / 台`}
                value=""
                strong={false}
              />
              <LineRow
                label="數量"
                formula={`${fmtInt(input.quantity)} 台`}
                value=""
                strong={false}
              />
              <LineRow
                label="未稅小計"
                formula={`${fmtInt(input.unitPriceTWD)} × ${input.quantity}`}
                value={fmtTWD(calc.grossUntaxed)}
                strong={false}
              />
              <LineRow
                label={`合約折扣（−${input.discountPct}%）`}
                formula={`${fmtInt(calc.grossUntaxed)} × ${input.discountPct}% ÷ 100`}
                value={`− ${fmtTWD(calc.discountAmount)}`}
                tone="rose"
                strong={false}
              />
              <LineRow
                label="未稅淨額"
                formula={`${fmtInt(calc.grossUntaxed)} − ${fmtInt(calc.discountAmount)}`}
                value={fmtTWD(calc.netUntaxed)}
                strong
              />
              <LineRow
                label={`營業稅（+${input.taxRatePct}%）`}
                formula={`${fmtInt(calc.netUntaxed)} × ${input.taxRatePct}% ÷ 100`}
                value={`+ ${fmtTWD(calc.taxAmount)}`}
                tone="amber"
                strong={false}
              />
              <LineRow
                label="含稅總計"
                formula={`${fmtInt(calc.netUntaxed)} + ${fmtInt(calc.taxAmount)}`}
                value={fmtTWD(calc.grandTotal)}
                strong
                tone="emerald"
                big
              />
            </tbody>
          </table>
        </section>

        {/* 3 年 TCO */}
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
            <TrendingUp className="w-3.5 h-3.5 text-violet-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              3 年 TCO 拆解
            </h3>
          </div>
          <table className="w-full text-xs font-mono">
            <tbody>
              <LineRow
                label="設備（含稅）"
                formula="從上方含稅總計帶入"
                value={fmtTWD(calc.tcoBreakdown.equipment)}
                strong={false}
              />
              <LineRow
                label="年墨水成本"
                formula={`${fmtInt(input.inkCartridgePriceTWD)} × ${input.inkUsagePerMonth} 個/月 × 12`}
                value={fmtTWD(calc.annualInkCost)}
                strong={false}
                tone="zinc"
              />
              <LineRow
                label={`墨水 × ${input.tcoYears} 年`}
                formula={`${fmtInt(calc.annualInkCost)} × ${input.tcoYears}`}
                value={fmtTWD(calc.tcoBreakdown.inkTotal)}
                strong={false}
              />
              <LineRow
                label="年維護合約"
                formula={`${fmtTWD(input.annualMaintenanceTWD)} / 年`}
                value={fmtTWD(input.annualMaintenanceTWD)}
                strong={false}
                tone="zinc"
              />
              <LineRow
                label={`維護 × ${input.tcoYears} 年`}
                formula={`${fmtInt(input.annualMaintenanceTWD)} × ${input.tcoYears}`}
                value={fmtTWD(calc.tcoBreakdown.maintenanceTotal)}
                strong={false}
              />
              <LineRow
                label={`3 年 TCO 合計`}
                formula={`設備 + 墨水×${input.tcoYears} + 維護×${input.tcoYears}`}
                value={fmtTWD(calc.tcoTotal)}
                strong
                tone="violet"
                big
              />
            </tbody>
          </table>
        </section>
      </div>

      {/* 計算透明度：列出每一步的驗算結果 */}
      <section className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Calculator className="w-3.5 h-3.5 text-emerald-400" />
          <h3 className="text-xs font-semibold text-emerald-300 tracking-wider uppercase">
            計算透明度 — 所有步驟
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">
            整數運算 · 無 float 誤差
          </span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          <StepCard
            label="未稅小計"
            expr={`${input.unitPriceTWD} × ${input.quantity}`}
            value={fmtInt(calc.grossUntaxed)}
          />
          <StepCard
            label="折扣"
            expr={`× ${input.discountPct}% ÷ 100`}
            value={fmtInt(calc.discountAmount)}
          />
          <StepCard
            label="未稅淨額"
            expr={`${fmtInt(calc.grossUntaxed)} − ${fmtInt(calc.discountAmount)}`}
            value={fmtInt(calc.netUntaxed)}
          />
          <StepCard
            label="營業稅"
            expr={`× ${input.taxRatePct}% ÷ 100`}
            value={fmtInt(calc.taxAmount)}
          />
          <StepCard
            label="含稅總計"
            expr="未稅淨額 + 稅"
            value={fmtInt(calc.grandTotal)}
            emph
          />
          <StepCard
            label="年墨水"
            expr={`${input.inkCartridgePriceTWD} × ${input.inkUsagePerMonth} × 12`}
            value={fmtInt(calc.annualInkCost)}
          />
          <StepCard
            label={`墨水×${input.tcoYears}`}
            expr={`${fmtInt(calc.annualInkCost)} × ${input.tcoYears}`}
            value={fmtInt(calc.tcoBreakdown.inkTotal)}
          />
          <StepCard
            label={`TCO ${input.tcoYears}y`}
            expr="設備 + 墨水 + 維護"
            value={fmtInt(calc.tcoTotal)}
            emph
          />
        </div>
        {!verify.ok && (
          <div className="mt-3 text-xs text-rose-300 font-mono">
            ⚠ 自驗算失敗：{verify.reasons.join('、')}
          </div>
        )}
      </section>

      {/* Claude / fallback 撰寫的敘述 */}
      {narrative && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2">
            <FileText className="w-3.5 h-3.5 text-teal-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              提案敘述 · Proposal Narrative
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              由 Agent 撰寫 · 數字由程式端帶入
            </span>
          </div>
          <div className="p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap font-sans">
            {narrative}
          </div>
        </section>
      )}

      {/* 動作列（mock） */}
      <section className="flex items-center gap-2 text-xs">
        <button
          onClick={() => console.log('[mock] export PDF')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-zinc-700 bg-zinc-900 text-zinc-300 hover:bg-zinc-800"
        >
          <Printer className="w-3.5 h-3.5" />
          匯出 PDF（mock）
        </button>
        {result.approval_id && (
          <span className="text-[11px] font-mono text-amber-300 border border-amber-500/40 bg-amber-500/10 px-2 py-1 rounded">
            ⚠ 待核准：{result.approval_id}
          </span>
        )}
      </section>
    </div>
  );
}

// ========== helpers ==========

function LineRow({
  label,
  formula,
  value,
  strong = false,
  tone = 'zinc',
  big = false,
}: {
  label: string;
  formula: string;
  value: string;
  strong?: boolean;
  tone?: 'zinc' | 'emerald' | 'amber' | 'rose' | 'violet';
  big?: boolean;
}) {
  const toneCls = {
    zinc: 'text-zinc-200',
    emerald: 'text-emerald-300',
    amber: 'text-amber-300',
    rose: 'text-rose-300',
    violet: 'text-violet-300',
  }[tone];
  return (
    <tr className="border-t border-zinc-800/60 first:border-t-0">
      <td className="px-4 py-2 text-zinc-400 whitespace-nowrap">{label}</td>
      <td className="px-4 py-2 text-[10px] text-zinc-600 whitespace-nowrap">
        {formula}
      </td>
      <td
        className={cn(
          'px-4 py-2 text-right tabular-nums',
          strong && 'font-bold',
          big && 'text-base',
          toneCls,
        )}
      >
        {value}
      </td>
    </tr>
  );
}

function StepCard({
  label,
  expr,
  value,
  emph = false,
}: {
  label: string;
  expr: string;
  value: string;
  emph?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-md border p-2 font-mono',
        emph
          ? 'border-emerald-500/50 bg-emerald-500/10'
          : 'border-zinc-800 bg-zinc-900/60',
      )}
    >
      <div className="text-[10px] text-zinc-500 uppercase tracking-wider">
        {label}
      </div>
      <div className="text-[10px] text-zinc-600 truncate">{expr}</div>
      <div
        className={cn(
          'text-sm font-semibold tabular-nums mt-0.5',
          emph ? 'text-emerald-300' : 'text-zinc-200',
        )}
      >
        {value}
      </div>
    </div>
  );
}
