'use client';

import { useMemo, useState } from 'react';
import { Megaphone, Loader2, Play, CheckCircle2, AlertTriangle } from 'lucide-react';
import { analyzeCopy, templateCopy } from '@/lib/content';
import { cn } from '@/lib/utils';

interface Inputs {
  topic: string;
  keyword1: string;
  keyword2: string;
  keyword3: string;
  targetLength: number;
  tone: string;
}

const DEFAULTS: Inputs = {
  topic: '嬰幼兒房空氣品質守護',
  keyword1: '新生兒',
  keyword2: 'PM2.5',
  keyword3: '靜音睡眠',
  targetLength: 300,
  tone: '溫暖、專業、家庭友善',
};

const TONE_OPTIONS = [
  '溫暖、專業、家庭友善',
  '科技感、理性、數據導向',
  '時尚、質感、輕奢',
  '活潑、年輕、社群感',
];

export function Addwii4Form({ taskId }: { taskId: string }) {
  const [input, setInput] = useState<Inputs>(DEFAULTS);
  const [running, setRunning] = useState(false);

  const keywords = useMemo(
    () => [input.keyword1, input.keyword2, input.keyword3].filter(Boolean),
    [input.keyword1, input.keyword2, input.keyword3],
  );

  const brief = useMemo(
    () => ({
      topic: input.topic,
      keywords,
      targetLength: input.targetLength,
      tone: input.tone,
    }),
    [input.topic, keywords, input.targetLength, input.tone],
  );

  // 即時用 templateCopy 產預覽 + analyzeCopy 檢查
  const preview = useMemo(() => {
    const text = templateCopy(brief);
    const analysis = analyzeCopy(text, brief);
    return { text, analysis };
  }, [brief]);

  const update = <K extends keyof Inputs>(key: K, v: Inputs[K]) =>
    setInput((p) => ({ ...p, [key]: v }));

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addwii4: brief }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  return (
    <div className="space-y-3">
      <section className="rounded-lg border border-pink-500/40 bg-pink-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Megaphone className="w-3.5 h-3.5 text-pink-400" />
            <h3 className="text-xs font-semibold text-pink-300 tracking-wider uppercase">
              文案 Brief · 即時預覽（模板）
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              lib/content.ts · 不呼叫 LLM
            </span>
          </div>
          <button
            onClick={submit}
            disabled={running || keywords.length === 0}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
              'bg-gradient-to-br from-pink-500 to-rose-500 text-white',
              'hover:from-pink-400 hover:to-rose-400 transition-colors',
              'disabled:opacity-40 disabled:cursor-not-allowed',
            )}
          >
            {running ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Play className="w-3.5 h-3.5" />
            )}
            送 Agent 撰寫文案
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <TextField
            label="文案主題"
            value={input.topic}
            onChange={(v) => update('topic', v)}
            placeholder="例：嬰幼兒房空氣品質守護"
          />

          <div>
            <label className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1 block">
              品牌調性
            </label>
            <select
              value={input.tone}
              onChange={(e) => update('tone', e.target.value)}
              className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-sm text-zinc-100 font-mono focus:border-pink-500/50 focus:outline-none"
            >
              {TONE_OPTIONS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <TextField
            label="關鍵字 1"
            value={input.keyword1}
            onChange={(v) => update('keyword1', v)}
            placeholder="新生兒"
          />
          <TextField
            label="關鍵字 2"
            value={input.keyword2}
            onChange={(v) => update('keyword2', v)}
            placeholder="PM2.5"
          />
          <TextField
            label="關鍵字 3"
            value={input.keyword3}
            onChange={(v) => update('keyword3', v)}
            placeholder="靜音睡眠"
          />

          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                目標字數
              </span>
              <span className="text-sm font-mono text-zinc-100 font-semibold tabular-nums">
                {input.targetLength} 字
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={500}
              step={10}
              value={input.targetLength}
              onChange={(e) => update('targetLength', Number(e.target.value))}
              className="w-full accent-pink-500"
            />
          </div>
        </div>

        {/* 即時稽核列 */}
        <div className="mt-4 pt-3 border-t border-pink-500/20 flex items-center gap-4 flex-wrap text-[11px] font-mono">
          <Chip
            pass={preview.analysis.meetsLengthBand}
            label={`字數 ${preview.analysis.wordCount}/${input.targetLength} ±10%`}
          />
          <Chip
            pass={preview.analysis.allKeywordsHit}
            label={`關鍵字 ${Object.values(preview.analysis.keywordsHit).filter((v) => v >= 1).length}/${keywords.length}`}
          />
          {keywords.map((k) => (
            <span
              key={k}
              className={cn(
                'inline-block px-1.5 py-0.5 rounded border text-[10px]',
                (preview.analysis.keywordsHit[k] ?? 0) >= 1
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-300',
              )}
            >
              {k} × {preview.analysis.keywordsHit[k] ?? 0}
            </span>
          ))}
        </div>
      </section>

      {/* 模板預覽 */}
      <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
        <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap">
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
            文案模板預覽
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">
            templateCopy() · server 實跑時會由 Agent 重寫
          </span>
        </div>
        <div className="p-4 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap font-sans">
          {preview.text}
        </div>
      </section>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider mb-1">
        {label}
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-900 border border-zinc-700 rounded px-2 py-1.5 text-sm text-zinc-100 font-mono focus:border-pink-500/50 focus:outline-none"
      />
    </label>
  );
}

function Chip({ pass, label }: { pass: boolean; label: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-semibold',
        pass
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300'
          : 'border-amber-500/50 bg-amber-500/10 text-amber-300',
      )}
    >
      {pass ? (
        <CheckCircle2 className="w-3 h-3" />
      ) : (
        <AlertTriangle className="w-3 h-3" />
      )}
      {label}
    </span>
  );
}
