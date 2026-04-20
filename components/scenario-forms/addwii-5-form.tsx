'use client';

import { useMemo, useState } from 'react';
import {
  FileWarning,
  Loader2,
  Lock,
  Play,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { detectPii, redactPii, summarizePii, type PiiKind } from '@/lib/pii';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<PiiKind, string> = {
  phone_tw: '電話',
  email: 'Email',
  id_card_tw: '身分證',
  name_zh: '姓名',
  address_tw: '地址',
  credit_card: '信用卡',
};

// 5 筆基本範例
const SAMPLE_SMALL = [
  '陳雅婷,0912-345-678,yating.chen@example.com,台北市大安區忠孝東路四段100號',
  '林建宏,0933-777-888,jianhong.lin@example.com,新北市板橋區文化路一段25號',
  '黃志明,0922-111-222,zm.huang@demo.com,台中市西區英才路200號',
  '張美玲,0911-222-333,meiling.zhang@ex.org,高雄市前鎮區中山二路30號',
  '王大明,0955-666-999,daming.wang@sample.net,桃園市中壢區中北路50號',
].join('\n');

// 25 筆壓力測試範例（用迴圈生成）
const STRESS_NAMES = [
  '陳',
  '林',
  '黃',
  '張',
  '王',
  '李',
  '吳',
  '劉',
  '蔡',
  '楊',
  '許',
  '鄭',
  '謝',
  '郭',
  '洪',
  '邱',
  '曾',
  '廖',
  '賴',
  '徐',
  '周',
  '葉',
  '蘇',
  '莊',
  '呂',
];
const STRESS_GIVEN = ['雅婷', '建宏', '志明', '美玲', '大明'];
const STRESS_CITIES = ['台北市', '新北市', '桃園市', '台中市', '高雄市'];
const SAMPLE_LARGE = Array.from({ length: 25 }, (_, i) => {
  const name =
    STRESS_NAMES[i % STRESS_NAMES.length] +
    STRESS_GIVEN[i % STRESS_GIVEN.length];
  const phone = `09${(10 + i).toString().padStart(2, '0')}-${(100 + i * 11)
    .toString()
    .padStart(3, '0')}-${(200 + i * 13).toString().padStart(3, '0')}`;
  const email = `user${i}@sample${i % 5}.com`;
  const city = STRESS_CITIES[i % STRESS_CITIES.length];
  return `${name},${phone},${email},${city}中山路${i * 7 + 13}號`;
}).join('\n');

export function Addwii5Form({ taskId }: { taskId: string }) {
  const [csvText, setCsvText] = useState<string>(SAMPLE_SMALL);
  const [running, setRunning] = useState(false);

  // 即時 PII 掃描（純前端 regex，與 server 同一個函數）
  const scan = useMemo(() => {
    const hits = detectPii(csvText);
    const stats = summarizePii(hits);
    const { redacted } = redactPii(csvText);
    const rows = csvText.split('\n').filter((s) => s.trim().length > 0);
    return { hits, stats, redacted, rowCount: rows.length };
  }, [csvText]);

  const submit = async () => {
    setRunning(true);
    try {
      await fetch(`/api/tasks/${taskId}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addwii5: { csvText } }),
      });
    } finally {
      setTimeout(() => setRunning(false), 800);
    }
  };

  const kinds = Object.keys(KIND_LABEL) as PiiKind[];

  return (
    <div className="space-y-3">
      {/* 安全警示列 */}
      <div className="rounded-md border border-rose-500/50 bg-rose-500/5 px-3 py-2 flex items-center gap-2 text-[11px] font-mono">
        <Lock className="w-3.5 h-3.5 text-rose-300 shrink-0" />
        <span className="text-rose-300">
          必死條款 #1 · 原始 PII 只能在離線環境處理；本頁 textarea 內容**不會**離開瀏覽器
        </span>
      </div>

      {/* 輸入區 */}
      <section className="rounded-lg border border-emerald-500/40 bg-emerald-500/5 p-4">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
          <div className="flex items-center gap-2">
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="text-xs font-semibold text-emerald-300 tracking-wider uppercase">
              貼上或載入 Field Trial CSV
            </h3>
            <span className="text-[10px] font-mono text-zinc-500">
              即時前端掃描（lib/pii.ts · regex）
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCsvText(SAMPLE_SMALL)}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              載入 5 筆範例
            </button>
            <button
              onClick={() => setCsvText(SAMPLE_LARGE)}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              載入 25 筆壓力測試
            </button>
            <button
              onClick={() => setCsvText('')}
              className="inline-flex items-center gap-1 text-[11px] px-2 py-1 rounded border border-zinc-700 bg-zinc-900 text-zinc-400 hover:bg-zinc-800"
            >
              <Trash2 className="w-3 h-3" />
              清空
            </button>
            <button
              onClick={submit}
              disabled={running || scan.rowCount === 0}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-1 rounded text-[12px] font-semibold',
                'bg-gradient-to-br from-emerald-500 to-blue-500 text-white',
                'hover:from-emerald-400 hover:to-blue-400 transition-colors',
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
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          spellCheck={false}
          placeholder="貼上 CSV，格式：姓名,電話,Email,地址"
          className="w-full min-h-[140px] max-h-[300px] resize-y bg-zinc-950 border border-zinc-800 rounded px-3 py-2 text-xs text-zinc-100 font-mono leading-relaxed focus:border-emerald-500/50 focus:outline-none"
        />

        {/* 即時統計列 */}
        <div className="mt-3 flex items-center gap-3 flex-wrap text-[11px] font-mono">
          <span className="text-zinc-400">
            rows:{' '}
            <span className="text-zinc-100 font-semibold">{scan.rowCount}</span>
          </span>
          <span className="text-zinc-400">
            PII hits:{' '}
            <span
              className={cn(
                'font-bold',
                scan.hits.length > 0 ? 'text-rose-300' : 'text-zinc-500',
              )}
            >
              {scan.hits.length}
            </span>
          </span>
          <div className="flex items-center gap-1.5">
            {kinds.map((k) => {
              const n = scan.stats[k];
              return (
                <span
                  key={k}
                  className={cn(
                    'inline-block px-1.5 py-0.5 rounded border text-[10px]',
                    n > 0
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                      : 'border-zinc-800 text-zinc-600 opacity-50',
                  )}
                >
                  {KIND_LABEL[k]} {n}
                </span>
              );
            })}
          </div>
        </div>
      </section>

      {/* 脫敏預覽 */}
      {scan.rowCount > 0 && (
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/40">
          <div className="px-4 py-2.5 border-b border-zinc-800 flex items-center gap-2 flex-wrap">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase">
              脫敏預覽 · SHA-256 不可逆
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/40 px-1.5 py-0.5 rounded">
              NO PII · 可外傳
            </span>
            <span className="text-[10px] font-mono text-zinc-500 ml-auto">
              前端預覽（與 server 同 hash function）
            </span>
          </div>
          <pre className="p-4 text-[11px] font-mono text-zinc-300 whitespace-pre-wrap overflow-x-auto leading-relaxed max-h-[220px]">
            {scan.redacted.split('\n').slice(0, 8).join('\n')}
            {scan.rowCount > 8 && (
              <span className="text-zinc-600">
                {'\n… 另 '}
                {scan.rowCount - 8}
                {' 列（完整版會於按 Run 後送離線模組）'}
              </span>
            )}
          </pre>
        </section>
      )}

      {/* 警示列 */}
      {scan.hits.length === 0 && scan.rowCount > 0 && (
        <div className="rounded-md border border-amber-500/50 bg-amber-500/5 px-3 py-2 flex items-center gap-2 text-[11px] font-mono text-amber-300">
          <FileWarning className="w-3.5 h-3.5" />
          此 CSV 未偵測到 PII — 無需離線處理，可直接進在線系統
        </div>
      )}
    </div>
  );
}
