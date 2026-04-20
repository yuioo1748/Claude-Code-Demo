import { Header } from '@/components/layout/header';
import { Shield, Lock, HardDrive, Cpu, ArrowRight, Database, FileWarning } from 'lucide-react';
import { SYSTEM_STATUS, MOCK_AUDIT_LOGS } from '@/lib/mock-data';

export default function SecurityPage() {
  const offline = SYSTEM_STATUS.offlineOllama;
  const offlineEvents = MOCK_AUDIT_LOGS.filter((l) => l.system === 'offline').length;

  return (
    <>
      <Header
        title="離線資安模組 · Air-Gapped AI"
        subtitle="本機 Ollama · PII 零外洩 · 冷錢包架構"
      />
      <main className="flex-1 overflow-y-auto p-5 space-y-5">
        {/* Hero */}
        <section className="rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-500/10 to-zinc-900/50 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
              <Shield className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-zinc-100 tracking-tight">
                OFFLINE AI SYSTEM — Air-Gapped
              </h2>
              <p className="text-xs text-zinc-400 font-mono mt-0.5">
                高敏感資料處理 · PII 原始資料不離開本機 · 冷錢包模式
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5">
            <Stat label="Model" value={offline.model} icon={Cpu} />
            <Stat
              label="RAM Usage"
              value={`${offline.ramUsedGb} / ${offline.ramTotalGb} GB`}
              icon={HardDrive}
            />
            <Stat
              label="Files Processed"
              value="12"
              icon={FileWarning}
            />
            <Stat label="Offline Events" value={offlineEvents.toString()} icon={Lock} />
          </div>
        </section>

        {/* Architecture diagram */}
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-5">
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-4">
            冷錢包架構流程
          </h3>
          <div className="flex flex-col md:flex-row items-stretch gap-3">
            <FlowBox
              tone="rose"
              title="客戶原始資料"
              subtitle="CSV / 逐字稿 / 問卷"
              badge="HIGH RISK · PII"
              icon={FileWarning}
            />
            <FlowArrow />
            <FlowBox
              tone="emerald"
              title="本機 Ollama"
              subtitle={`${offline.model} · Air-Gapped`}
              badge="OFFLINE · AIR-GAPPED"
              icon={Lock}
            />
            <FlowArrow />
            <FlowBox
              tone="amber"
              title="脫敏摘要"
              subtitle="hash + redact · summary.md"
              badge="SAFE · NO PII"
              icon={Shield}
            />
            <FlowArrow />
            <FlowBox
              tone="blue"
              title="在線 Agent"
              subtitle="Claude / Supabase"
              badge="ONLINE · 只收摘要"
              icon={Database}
            />
          </div>
          <p className="mt-5 text-[11px] text-zinc-400 font-mono leading-relaxed">
            <span className="text-rose-300">原始 PII 絕不離開本機。</span>{' '}
            在離線模組完成脫敏與統計後，僅統計摘要進入在線 pipeline。符合 addwii #5 與 microjet E 的資安合規要求。
          </p>
        </section>

        {/* 保證列表 */}
        <section className="rounded-lg border border-zinc-800 bg-zinc-900/30 p-5">
          <h3 className="text-xs font-semibold text-zinc-300 tracking-wider uppercase mb-3">
            合規保證
          </h3>
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
            {[
              '所有含 PII 檔案一律先經 OFFLINE 模組處理',
              '脫敏使用不可逆 hash（SHA-256）',
              '每個動作寫入 audit log（actor/action/target）',
              '外傳類動作必須經 Approval Gate 人工核准',
              'PII recall ≥ 98.2%（已超過 microjet E 門檻 95%）',
              '離線模型可追溯 build hash，符合稽核要求',
            ].map((c, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-zinc-300 bg-zinc-800/30 border border-zinc-800 rounded-md px-3 py-2"
              >
                <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                {c}
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: typeof Shield;
}) {
  return (
    <div className="rounded-md border border-zinc-800 bg-zinc-900/50 p-3">
      <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
        <Icon className="w-3 h-3" />
        {label}
      </div>
      <div className="text-lg font-semibold text-zinc-100 font-mono mt-0.5">
        {value}
      </div>
    </div>
  );
}

function FlowArrow() {
  return (
    <div className="flex items-center justify-center shrink-0">
      <ArrowRight className="w-5 h-5 text-zinc-600" />
    </div>
  );
}

function FlowBox({
  title,
  subtitle,
  badge,
  tone,
  icon: Icon,
}: {
  title: string;
  subtitle: string;
  badge: string;
  tone: 'rose' | 'emerald' | 'amber' | 'blue';
  icon: typeof Shield;
}) {
  const toneCls = {
    rose: 'border-rose-500/40 bg-rose-500/5 text-rose-200',
    emerald: 'border-emerald-500/50 bg-emerald-500/10 text-emerald-200',
    amber: 'border-amber-500/40 bg-amber-500/5 text-amber-200',
    blue: 'border-blue-500/40 bg-blue-500/5 text-blue-200',
  }[tone];
  const badgeCls = {
    rose: 'bg-rose-500/20 text-rose-300 border-rose-500/50',
    emerald: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
    amber: 'bg-amber-500/20 text-amber-300 border-amber-500/50',
    blue: 'bg-blue-500/20 text-blue-300 border-blue-500/50',
  }[tone];
  return (
    <div className={`flex-1 rounded-lg border p-4 ${toneCls}`}>
      <div className="flex items-center gap-2 mb-2">
        <Icon className="w-4 h-4" />
        <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${badgeCls} tracking-wider`}>
          {badge}
        </span>
      </div>
      <div className="text-sm font-semibold text-zinc-100">{title}</div>
      <div className="text-[11px] text-zinc-400 font-mono mt-1">{subtitle}</div>
    </div>
  );
}
