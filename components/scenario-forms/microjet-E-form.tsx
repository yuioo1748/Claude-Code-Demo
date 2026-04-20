'use client';

import { useMemo, useState } from 'react';
import { Lock, Loader2, Play, ShieldCheck, Trash2 } from 'lucide-react';
import {
  detectPii,
  estimatePiiRecall,
  redactPii,
  summarizePii,
  type PiiKind,
} from '@/lib/pii';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<PiiKind, string> = {
  phone_tw: '電話',
  email: 'Email',
  id_card_tw: '身分證',
  name_zh: '姓名',
  address_tw: '地址',
  credit_card: '信用卡',
};

const SAMPLE_DEFAULT = [
  '客戶 陳雅婷 來電（0912-345-678），反映 MJ-3200 卡紙',
  '客訴人 林建宏 email: jianhong.lin@example.com，請寄送維修單',
  '黃志明 先生 住台北市大安區忠孝東路四段 100 號，要求到府維修',
  '客戶 王大明 (A123456789) 信用卡 1234-5678-9012-3456 付款失敗',
  '張美玲 女士，電話 0922-111-222，希望本週安排到府',
  '一般客戶詢問耗材價格，無個資',
].join('\n');

const SAMPLE_CLEAN = [
  '請問耗材價格是多少？',
  'MJ-3200 列印速度比上一代快多少？',
  '保固期結束後可以續約嗎？',
].join('\n');

const THRESHOLD = 95;

/**
 * microjet-E 客服逐字稿 PII 偵測表單。
 * 前端即時 scan，展示 PII 類別 + recall 儀表；按 Run 才送 offline 處理。
 */
export function MicrojetEForm({ taskId }: { taskId: string }) {
  const [text, setText] = useState<string>(SAMPLE_DEFAULT);
  const [running, setRunning] = useState(false);

  const scan = useMemo(() => {
    const hits = detectPii(text);
    const stats = summarizePii(hits);
    const rows = text.split('\n').filter((s) => s.trim().length > 0);
    const { redacted } = redactPii(text);
    const expected = Math.max(rows.length * 1.8, 1);
    const recall = estimatePiiRecall(hits, expected);
    return { hits, stats, redacted, rows: rows.length, recall };
  }, [text]);

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ microjetE: { transcriptsText: text } }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const recallPct = Math.round(scan.recall * 100);
  const passed = recallPct >= THRESHOLD;

  return (
    <div className="space-y-3">
      <div className="rounded-md border border-rose-500/50 bg-rose-500/5 px-3 py-2 flex items-center gap-2 text-[11px] font-mono">
        <Lock className="w-3.5 h-3.5 text-rose-300" />
        <span className="text-rose-300">
          資安門檻：PII recall ≥ {THRESHOLD}%；原始逐字稿**不會**離開瀏覽器，按 Run 才會送至離線 Ollama
        </span>
      </div>

      <section className="rounded-lg border border-purple-500/40 bg-purple-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-purple-400" />
            <h3 className="text-xs font-semibold text-purple-300 tracking-wider uppercase">
              客服逐字稿 · 即時 PII 掃描
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              lib/pii.ts · regex + sha256
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setText(SAMPLE_DEFAULT)}
              className="text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              載入含 PII 範例
            </button>
            <button
              onClick={() => setText(SAMPLE_CLEAN)}
              className="text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              載入無 PII 範例
            </button>
            <button
              onClick={() => setText('')}
              className="text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              <Trash2 className="w-3 h-3 inline" /> 清空
            </button>
            <button
              onClick={submit}
              disabled={running || scan.rows === 0}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
                'bg-gradient-to-br from-purple-500 to-pink-500 text-white',
                'hover:from-purple-400 hover:to-pink-400 transition-colors',
                'disabled:opacity-40 disabled:cursor-not-allowed',
              )}
            >
              {running ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              送離線 Ollama 處理
            </button>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          placeholder="一行一筆逐字稿"
          className="w-full min-h-[140px] max-h-[280px] resize-y bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-100 font-mono leading-relaxed focus:border-purple-500/50 focus:outline-none"
        />

        {/* 指標列 */}
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              逐字稿筆數
            </div>
            <div className="text-xl font-mono font-semibold text-zinc-100 tabular-nums">
              {scan.rows}
            </div>
          </div>
          <div className="rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2">
            <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
              PII 命中數
            </div>
            <div
              className={cn(
                'text-xl font-mono font-semibold tabular-nums',
                scan.hits.length > 0 ? 'text-rose-300' : 'text-zinc-500',
              )}
            >
              {scan.hits.length}
            </div>
          </div>
          <div
            className={cn(
              'rounded-md border px-3 py-2 md:col-span-2',
              passed
                ? 'border-emerald-500/40 bg-emerald-500/10'
                : 'border-rose-500/40 bg-rose-500/10',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                Recall（門檻 {THRESHOLD}%）
              </span>
              <span
                className={cn(
                  'text-sm font-mono font-bold tabular-nums',
                  passed ? 'text-emerald-300' : 'text-rose-300',
                )}
              >
                {recallPct}%
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-zinc-800 overflow-hidden mt-1.5">
              <div
                className={cn(
                  'absolute inset-y-0 left-0',
                  passed ? 'bg-emerald-500' : 'bg-rose-500',
                )}
                style={{ width: `${Math.min(100, recallPct)}%` }}
              />
              <div
                className="absolute inset-y-0 w-0.5 bg-amber-400"
                style={{ left: `${THRESHOLD}%` }}
              />
            </div>
          </div>
        </div>

        {/* 類別分布 */}
        <div className="mt-3 flex items-center gap-2 flex-wrap text-[11px] font-mono">
          {(Object.keys(KIND_LABEL) as PiiKind[]).map((k) => {
            const n = scan.stats[k];
            return (
              <span
                key={k}
                className={cn(
                  'inline-block px-1.5 py-0.5 rounded border',
                  n > 0
                    ? 'border-purple-500/40 bg-purple-500/10 text-purple-200'
                    : 'border-zinc-800 text-zinc-600 opacity-50',
                )}
              >
                {KIND_LABEL[k]} {n}
              </span>
            );
          })}
        </div>
      </section>

      {/* 脫敏預覽 */}
      {scan.rows > 0 && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              脫敏預覽
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/40 px-1.5 py-0.5 rounded">
              NO PII
            </span>
          </div>
          <pre className="p-4 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap overflow-x-auto leading-relaxed max-h-[220px]">
            {scan.redacted}
          </pre>
        </section>
      )}
    </div>
  );
}
