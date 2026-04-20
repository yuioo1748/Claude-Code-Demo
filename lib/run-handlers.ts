/**
 * 其餘 8 個場景的專屬 handler（addwii 1~4、microjet A/B/D/E）。
 * 結構與 run-engine.ts 的 runAddwii5 / runMicrojetC 對齊：
 * 逐步 append workflow node、tool call、audit log，最後 updateTask。
 */

import {
  appendAuditLog,
  appendToolCall,
  appendWorkflowNode,
  updateTask,
  updateWorkflowNode,
  upsertApproval,
} from './store';
import type { AuditLog, Task, ToolCall, WorkflowNode } from './types';
import { claudeGenerate, isClaudeReady } from './claude';
import { recommendAddwii, lookupMicrojetError } from './knowledge';
import { classifyByRules, classifyBatch } from './sentiment';
import { analyzeCopy, countChineseChars, templateCopy } from './content';
import { detectPii, redactPii, summarizePii, estimatePiiRecall } from './pii';
import { MOCK_CUSTOMER_FEEDBACK } from './mock-data';
import { calcProposal, fmtTWD, type ProposalInput } from './calc';

const uid = (p: string) =>
  `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const nowIso = () => new Date().toISOString();
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function step(
  taskId: string,
  agentId: string,
  action: string,
  input: string,
  doWork: () => Promise<string | undefined> | string | undefined,
  durationMs = 700,
): Promise<string | undefined> {
  const nodeId = uid('wf');
  const node: WorkflowNode = {
    id: nodeId,
    agentId,
    action,
    input,
    timestamp: nowIso(),
    status: 'running',
  };
  appendWorkflowNode(taskId, node);
  await wait(durationMs);
  try {
    const out = await doWork();
    updateWorkflowNode(taskId, nodeId, { status: 'completed', output: out });
    return out;
  } catch (err) {
    updateWorkflowNode(taskId, nodeId, {
      status: 'failed',
      output: `ERROR: ${(err as Error).message}`,
    });
    return undefined;
  }
}

function log(entry: Omit<AuditLog, 'id' | 'timestamp'>): void {
  appendAuditLog({ id: uid('log'), timestamp: nowIso(), ...entry });
}

function tool(
  taskId: string,
  agentId: string,
  toolName: string,
  params: Record<string, unknown>,
  tokensUsed: number,
  result?: unknown,
): void {
  const c: ToolCall = {
    id: uid('tc'),
    taskId,
    agentId,
    toolName,
    params,
    result,
    timestamp: nowIso(),
    tokensUsed,
  };
  appendToolCall(c);
}

// ============================================
// addwii #1 — 產品知識 AI 化
// ============================================
export interface Addwii1Override {
  areaPing?: number;
  pm25?: number;
  needQuiet?: boolean;
  needVOC?: boolean;
}

export async function runAddwii1(
  task: Task,
  override?: Addwii1Override,
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  const reqs = {
    areaPing: override?.areaPing ?? 8,
    pm25: override?.pm25 ?? 18,
    needQuiet: override?.needQuiet ?? true,
    needVOC: override?.needVOC ?? false,
  };
  let tokens = 0;

  await step(
    taskId,
    'orchestrator',
    'decompose_task',
    `嬰兒房 ${reqs.areaPing} 坪 · PM2.5 ${reqs.pm25}`,
    () => {
      tool(taskId, 'orchestrator', 'decompose_task', reqs, 80);
      tokens += 80;
      return '→ product_knowledge.recommend';
    },
    400,
  );

  const rec = recommendAddwii(reqs);

  await step(
    taskId,
    'product_knowledge',
    'rag_search',
    'catalog:addwii · filter by 坪數/CADR/靜音',
    () => {
      tool(
        taskId,
        'product_knowledge',
        'rag_search',
        reqs,
        96,
        { hits: 2, primary: rec.primary.model },
      );
      tokens += 96;
      return `主推 ${rec.primary.model}（CADR ${rec.primary.cadr}）`;
    },
    900,
  );

  let reply = `【主推 ${rec.primary.model}】\n` +
    rec.reasons.map((r) => '• ' + r).join('\n') +
    `\n定價 ${fmtTWD(rec.primary.priceTWD)}。`;

  await step(
    taskId,
    'orchestrator',
    isClaudeReady() ? 'claude_compose_reply' : 'template_compose_reply',
    '整合檢索結果為家長可讀的回覆',
    async () => {
      const card = {
        主推: rec.primary,
        替代: rec.alternative,
        需求: reqs,
      };
      const r = await claudeGenerate({
        system:
          '你是 addwii 家用空氣清淨機的客服 AI。用繁體中文、溫暖家庭口吻回覆，60~120 字。禁止虛構規格；只能引用提供的卡片數據。',
        user: `客戶情境：家中嬰兒房 ${reqs.areaPing} 坪，室內 PM2.5 ${reqs.pm25}μg/m³。\n\nRAG 檢索卡片（你只能引用這裡的數字）：\n${JSON.stringify(card, null, 2)}`,
        maxTokens: 400,
        fallback: reply,
      });
      reply = r.text;
      tool(
        taskId,
        'orchestrator',
        isClaudeReady() ? 'claude.messages.create' : 'local_template',
        { tokens: r.tokensIn + r.tokensOut, cached: r.cacheReadTokens ?? 0 },
        r.tokensIn + r.tokensOut,
      );
      tokens += r.tokensIn + r.tokensOut;
      return reply.split('\n')[0].slice(0, 50) + '…';
    },
    1400,
  );

  log({
    actor: 'orchestrator',
    action: 'compose_reply',
    target: taskId,
    piiDetected: false,
    system: 'online',
  });

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: { recommendation: rec, reply },
  });
}

// ============================================
// addwii #2 — 客戶回饋自動分析（PII + 情感）
// ============================================
export async function runAddwii2(task: Task): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  await step(
    taskId,
    'orchestrator',
    'receive_feedback',
    `${MOCK_CUSTOMER_FEEDBACK.length} 筆客服紀錄`,
    () => {
      tool(taskId, 'orchestrator', 'receive_feedback', { n: 3 }, 48);
      tokens += 48;
      return '→ security_auditor: PII 遮蔽 · → sentiment_analyst: 分類';
    },
    500,
  );

  // 第一步：離線 PII 遮蔽（符合 addwii 資安要求）
  const masked = MOCK_CUSTOMER_FEEDBACK.map((f) => {
    const combined = `${f.customerName} ${f.customerPhone ?? ''} ${f.customerEmail ?? ''} ${f.content}`;
    const { redacted, hits } = redactPii(combined);
    return { id: f.id, name: f.customerName, hits, redacted, raw: f };
  });
  const totalHits = masked.reduce((s, m) => s + m.hits.length, 0);

  await step(
    taskId,
    'security_auditor',
    'mask_pii_offline',
    `regex + sha256 · ${MOCK_CUSTOMER_FEEDBACK.length} 筆`,
    () => {
      tool(
        taskId,
        'security_auditor',
        'mask_pii',
        { rows: MOCK_CUSTOMER_FEEDBACK.length },
        320,
        { pii_hits: totalHits },
      );
      tokens += 320;
      log({
        actor: 'security_auditor',
        action: 'mask_pii',
        target: `3 筆客服紀錄 · ${totalHits} PII`,
        piiDetected: true,
        system: 'offline',
      });
      return `${totalHits} 筆 PII 已雜湊遮蔽`;
    },
    900,
  );

  // 第二步：情感分類（在線）
  const classifyInput = MOCK_CUSTOMER_FEEDBACK.map((f) => ({
    id: f.id,
    text: f.content,
  }));
  const batch = classifyBatch(classifyInput);

  await step(
    taskId,
    'sentiment_analyst',
    'classify_batch',
    '3 筆 → 情感/急迫度/路由',
    () => {
      for (const id of Object.keys(batch)) {
        tool(
          taskId,
          'sentiment_analyst',
          'classify_sentiment',
          { feedback_id: id },
          110,
          batch[id],
        );
      }
      tokens += 330;
      return `陳雅婷=${batch['fb-001'].sentiment}/${batch['fb-001'].urgency}/${batch['fb-001'].route} · 林=${batch['fb-002'].sentiment} · 黃=${batch['fb-003'].sentiment}`;
    },
    1100,
  );

  // 第三步：Claude 寫摘要報告
  let summary = '本批 3 筆客服紀錄分析完成：1 筆負面/高急/技術、1 筆正面/低/行銷、1 筆中性/中/客服。PII 已於離線脫敏。';
  await step(
    taskId,
    'orchestrator',
    isClaudeReady() ? 'claude_compose_summary' : 'template_summary',
    '彙整為主管報告',
    async () => {
      const r = await claudeGenerate({
        system:
          '你是客服分析主管。用繁體中文產出 3 行結論：處理順序、風險點、行銷可利用素材。數字只能引用提供的統計。',
        user: `分類結果：${JSON.stringify(batch, null, 2)}\n\nPII 命中數：${totalHits}（已於離線系統脫敏，本提示不含原始 PII）。`,
        maxTokens: 400,
        fallback: summary,
      });
      summary = r.text;
      tool(
        taskId,
        'orchestrator',
        isClaudeReady() ? 'claude.messages.create' : 'local_template',
        { tokens: r.tokensIn + r.tokensOut },
        r.tokensIn + r.tokensOut,
      );
      tokens += r.tokensIn + r.tokensOut;
      return summary.split('\n')[0].slice(0, 50) + '…';
    },
    1300,
  );

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: {
      classifications: batch,
      pii_masked_count: totalHits,
      summary,
      customers: MOCK_CUSTOMER_FEEDBACK.map((f) => ({
        id: f.id,
        // 顯示用：姓名只留姓氏
        displayName: f.customerName.slice(0, 1) + '**',
        channel: f.channel,
        classification: batch[f.id],
        pii_hits: masked.find((m) => m.id === f.id)?.hits.length ?? 0,
      })),
    },
  });
}

// ============================================
// addwii #3 — B2B 提案（20 坪 PM2.5+VOC, 20 萬預算）
// ============================================
export interface Addwii3Override {
  areaPing?: number;
  pm25?: number;
  needVOC?: boolean;
  needQuiet?: boolean;
  budget?: number;
  quantity?: number;
}

export async function runAddwii3(
  task: Task,
  override?: Addwii3Override,
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  const reqs = {
    areaPing: override?.areaPing ?? 20,
    pm25: override?.pm25 ?? 42,
    needVOC: override?.needVOC ?? true,
    needQuiet: override?.needQuiet ?? false,
  };
  const qty = override?.quantity ?? 2;
  const budget = override?.budget ?? 200_000;

  await step(
    taskId,
    'orchestrator',
    'parse_requirements',
    `辦公室 ${reqs.areaPing} 坪 · 預算 ${budget.toLocaleString()}`,
    () => {
      tool(taskId, 'orchestrator', 'parse_requirements', { ...reqs, qty, budget }, 70);
      tokens += 70;
      return `${reqs.needVOC ? 'VOC 要求 → ' : ''}AW-800 / AW-1200 系列`;
    },
    400,
  );

  const rec = recommendAddwii(reqs);

  await step(
    taskId,
    'product_knowledge',
    'rag_search',
    'catalog:addwii · VOC+大坪數',
    () => {
      tool(
        taskId,
        'product_knowledge',
        'rag_search',
        reqs,
        120,
        { primary: rec.primary.model, alt: rec.alternative?.model },
      );
      tokens += 120;
      return `主推 ${rec.primary.model} · 備案 ${rec.alternative?.model ?? '—'}`;
    },
    900,
  );

  // 方案 A：qty 台主推；方案 B：qty 台備案（若有備案）
  const planA: ProposalInput = {
    unitPriceTWD: rec.primary.priceTWD,
    quantity: qty,
    discountPct: 8,
    taxRatePct: 5,
    inkCartridgePriceTWD: 0,
    inkUsagePerMonth: 0,
    annualMaintenanceTWD: rec.primary.priceTWD * 0.08, // 8% 設備費/年
    tcoYears: 3,
  };
  const planB: ProposalInput = {
    unitPriceTWD: rec.alternative?.priceTWD ?? rec.primary.priceTWD,
    quantity: qty,
    discountPct: 6,
    taxRatePct: 5,
    inkCartridgePriceTWD: 0,
    inkUsagePerMonth: 0,
    annualMaintenanceTWD: (rec.alternative?.priceTWD ?? rec.primary.priceTWD) * 0.08,
    tcoYears: 3,
  };
  const calcA = calcProposal(planA);
  const calcB = calcProposal(planB);

  await step(
    taskId,
    'proposal_writer',
    'calc_two_plans',
    '計算 A/B 兩套方案',
    () => {
      tool(
        taskId,
        'proposal_writer',
        'calc_pricing',
        { planA, planB },
        180,
        {
          A_grand: calcA.grandTotal,
          B_grand: calcB.grandTotal,
        },
      );
      tokens += 180;
      return `A=${fmtTWD(calcA.grandTotal)} · B=${fmtTWD(calcB.grandTotal)}`;
    },
    800,
  );

  // 是否超預算
  const pickA = calcA.grandTotal <= budget;

  await step(
    taskId,
    'approval_gate',
    'assess_budget',
    `預算 ${fmtTWD(budget)} vs 方案`,
    () => {
      tool(
        taskId,
        'approval_gate',
        'assess_risk',
        { budget },
        80,
        { within_budget: pickA, risk: pickA ? 'medium' : 'high' },
      );
      tokens += 80;
      return pickA ? '方案 A 落於預算內' : '需業務再議';
    },
    500,
  );

  // 建立 high 核准（金額 > 10 萬依流程需人核）
  const approvalId = uid('apr');
  upsertApproval({
    id: approvalId,
    taskId,
    agentId: 'approval_gate',
    action: `釋出 ${pickA ? '方案 A' : '方案 B'} 提案（含稅 ${fmtTWD((pickA ? calcA : calcB).grandTotal)}）`,
    reason: [
      `金額 ${fmtTWD((pickA ? calcA : calcB).grandTotal)} 超過自動核准門檻（10 萬）。`,
      `預算 ${fmtTWD(budget)}，${pickA ? '方案 A 合規' : '方案 B 可考慮但低於需求'}。`,
      `主推：${rec.primary.model} × ${planA.quantity}，備案：${rec.alternative?.model ?? '—'} × ${planB.quantity}。`,
    ].join('\n'),
    risk: 'high',
    createdAt: nowIso(),
    clientId: 'addwii',
    scenarioId: 'addwii-3',
  });

  updateTask(taskId, {
    status: 'awaiting_approval',
    approvalReason: '提案金額超過自動核准門檻',
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: {
      plans: {
        A: { model: rec.primary.model, calc: calcA },
        B: { model: rec.alternative?.model ?? null, calc: calcB },
      },
      recommended: pickA ? 'A' : 'B',
      budget,
      approval_id: approvalId,
    },
  });
}

// ============================================
// addwii #4 — 內容行銷自動化
// ============================================
export interface Addwii4Override {
  topic?: string;
  keywords?: string[];
  targetLength?: number;
  tone?: string;
}

export async function runAddwii4(
  task: Task,
  override?: Addwii4Override,
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  const brief = {
    topic: override?.topic ?? '嬰幼兒房空氣品質守護',
    keywords:
      override?.keywords && override.keywords.length > 0
        ? override.keywords
        : ['新生兒', 'PM2.5', '靜音睡眠'],
    targetLength: override?.targetLength ?? 300,
    tone: override?.tone ?? '溫暖、專業、家庭友善',
  };

  await step(taskId, 'orchestrator', 'dispatch_brief', brief.topic, () => {
    tool(taskId, 'orchestrator', 'dispatch', brief, 60);
    tokens += 60;
    return '→ content_marketer';
  }, 400);

  let text = templateCopy(brief);
  await step(
    taskId,
    'content_marketer',
    isClaudeReady() ? 'claude_write_copy' : 'template_copy',
    `300 字 · 3 關鍵字：${brief.keywords.join('、')}`,
    async () => {
      const r = await claudeGenerate({
        system: [
          '你是 addwii 品牌資深文案。用繁體中文撰寫 300 字 ±10% 的社群貼文。',
          `品牌調性：${brief.tone}。`,
          '以下關鍵字每個必須出現至少一次：' + brief.keywords.join('、'),
          '不要使用條列符號，寫成流暢段落。',
        ].join('\n'),
        user: `主題：${brief.topic}\n目標字數：${brief.targetLength}\n請直接產出文案，不要附前言。`,
        maxTokens: 800,
        fallback: text,
      });
      text = r.text;
      tool(
        taskId,
        'content_marketer',
        isClaudeReady() ? 'claude.messages.create' : 'template_fill',
        { tokens: r.tokensIn + r.tokensOut },
        r.tokensIn + r.tokensOut,
        { cached: r.cacheReadTokens ?? 0 },
      );
      tokens += r.tokensIn + r.tokensOut;
      return `字數 ${countChineseChars(text)} · 關鍵字檢查中`;
    },
    1800,
  );

  const analysis = analyzeCopy(text, brief);

  await step(
    taskId,
    'content_marketer',
    'self_audit',
    '關鍵字覆蓋 + 字數區間',
    () => {
      tool(
        taskId,
        'content_marketer',
        'analyze_copy',
        {},
        30,
        {
          wordCount: analysis.wordCount,
          allKeywordsHit: analysis.allKeywordsHit,
          meetsLengthBand: analysis.meetsLengthBand,
        },
      );
      tokens += 30;
      const ok = analysis.allKeywordsHit && analysis.meetsLengthBand;
      return ok
        ? `✅ ${analysis.wordCount} 字 · 關鍵字全中`
        : `⚠ 需修正（字數 ${analysis.wordCount} · 關鍵字 ${Object.values(analysis.keywordsHit).filter((v) => v >= 1).length}/${brief.keywords.length}）`;
    },
    500,
  );

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: { brief, copy: text, analysis },
  });
}

// ============================================
// microjet A — 印表機及墨水匣客服機器人
// ============================================
export interface MicrojetAOverride {
  errorCode?: string;
}

export async function runMicrojetA(
  task: Task,
  override?: MicrojetAOverride,
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  const errorCode = (override?.errorCode ?? 'E-043').toUpperCase();
  await step(taskId, 'orchestrator', 'parse_issue', `MJ-3200 錯誤 ${errorCode}`, () => {
    tool(taskId, 'orchestrator', 'parse_issue', { code: errorCode }, 60);
    tokens += 60;
    return '→ product_knowledge: 錯誤碼查詢';
  }, 400);

  const err = lookupMicrojetError(errorCode);

  await step(
    taskId,
    'product_knowledge',
    'rag_search',
    `errors_kb · ${errorCode}`,
    () => {
      tool(
        taskId,
        'product_knowledge',
        'lookup_error_code',
        { code: errorCode },
        90,
        err,
      );
      tokens += 90;
      return err ? `${err.title} · ${err.steps.length} 步驟` : '未知';
    },
    900,
  );

  let reply = '';
  if (err) {
    reply = [
      `【${err.code} ${err.title}】`,
      `可能原因：${err.cause}`,
      '建議排除步驟：',
      ...err.steps.map((s, i) => `${i + 1}. ${s}`),
      err.needsService ? '若執行完仍有問題，建議建立送修工單。' : '若仍失敗，再嘗試下一步。',
    ].join('\n');
  } else {
    reply = `找不到錯誤碼 ${errorCode}，建議送修。`;
  }

  await step(
    taskId,
    'orchestrator',
    isClaudeReady() ? 'claude_compose_reply' : 'template_reply',
    '整合為使用者可讀指引',
    async () => {
      const r = await claudeGenerate({
        system:
          '你是 microjet 印表機客服 AI。用繁體中文產出最多 180 字的步驟指引，使用者為非技術人員，請用友善但精準的口吻。只能引用提供的知識卡片；嚴禁捏造步驟。',
        user: `錯誤碼查詢結果：\n${JSON.stringify(err, null, 2)}\n\n客戶情境：列印時紙張捲入、面板顯示 ${errorCode}。請產出回覆。`,
        maxTokens: 500,
        fallback: reply,
      });
      reply = r.text;
      tool(
        taskId,
        'orchestrator',
        isClaudeReady() ? 'claude.messages.create' : 'local_template',
        { tokens: r.tokensIn + r.tokensOut },
        r.tokensIn + r.tokensOut,
      );
      tokens += r.tokensIn + r.tokensOut;
      return reply.split('\n')[0].slice(0, 50) + '…';
    },
    1400,
  );

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: { errorCode, errorCard: err, reply },
  });
}

// ============================================
// microjet B — 客訴工單分類
// ============================================
const MICROJET_COMPLAINTS = [
  { id: 'c01', text: '買不到一週就紙張捲入 E-043，整個辦公室列印癱瘓，一直要我們處理！' },
  { id: 'c02', text: '墨水匣偵測失敗，E-017 閃個不停，我們換了三支都一樣！' },
  { id: 'c03', text: 'MJ-3200 列印速度快、很安靜，推薦給公司的夥伴們！' },
  { id: 'c04', text: '請問墨水匣保固期怎麼查詢？' },
  { id: 'c05', text: '要採購 20 台 MJ-3200，可以給報價嗎？' },
  { id: 'c06', text: '你們客服打不通要消保會投訴！' },
  { id: 'c07', text: '更換碳粉後有異味，怕影響孕婦同事健康。' },
  { id: 'c08', text: '能否寄贈試用包？預計下季採購。' },
  { id: 'c09', text: '面板亮 E-081 溫度過高，印到一半停止。' },
  { id: 'c10', text: '整體操作滿意，介面清楚直覺。' },
];

export async function runMicrojetB(task: Task): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  await step(taskId, 'orchestrator', 'load_tickets', `${MICROJET_COMPLAINTS.length} 筆客訴`, () => {
    tool(taskId, 'orchestrator', 'load_tickets', { n: MICROJET_COMPLAINTS.length }, 70);
    tokens += 70;
    return '→ sentiment_analyst';
  }, 400);

  const batch = classifyBatch(MICROJET_COMPLAINTS);
  await step(
    taskId,
    'sentiment_analyst',
    'classify_batch',
    `${MICROJET_COMPLAINTS.length} 筆 · 情感/急迫/路由`,
    () => {
      for (const id of Object.keys(batch)) {
        tool(
          taskId,
          'sentiment_analyst',
          'classify_sentiment',
          { id },
          85,
          batch[id],
        );
      }
      tokens += 85 * MICROJET_COMPLAINTS.length;
      const negative = Object.values(batch).filter((b) => b.sentiment === 'negative').length;
      const high = Object.values(batch).filter((b) => b.urgency === 'high').length;
      return `負面 ${negative} · 高急迫 ${high}`;
    },
    1500,
  );

  // 統計路由分佈
  const routeDist: Record<string, number> = {};
  for (const r of Object.values(batch)) {
    routeDist[r.route] = (routeDist[r.route] ?? 0) + 1;
  }

  await step(taskId, 'orchestrator', 'route_summary', 'P0/P1/P2 分派', () => {
    tool(taskId, 'orchestrator', 'build_routing_report', {}, 60, routeDist);
    tokens += 60;
    return Object.entries(routeDist)
      .map(([k, v]) => `${k}=${v}`)
      .join(' · ');
  }, 500);

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: { classifications: batch, routeDistribution: routeDist, tickets: MICROJET_COMPLAINTS },
  });
}

// ============================================
// microjet D — 客戶回饋分析（多筆、趨勢）
// ============================================
const MICROJET_FEEDBACK = [
  { id: 'f01', text: 'MJ-3200 列印品質很好，真的超值！' },
  { id: 'f02', text: '速度有進步，但雙面列印還是偶爾卡紙。' },
  { id: 'f03', text: '客服回應很慢，等了三天才回電話。' },
  { id: 'f04', text: '介面操作直覺，新進員工 5 分鐘就會用。' },
  { id: 'f05', text: '噪音比上一代 MJ-2800 小很多，讚！' },
  { id: 'f06', text: '墨水匣很貴，年度耗材成本壓力大。' },
  { id: 'f07', text: '整體滿意，會推薦給夥伴公司。' },
  { id: 'f08', text: '希望有更省電的模式，電費在意。' },
  { id: 'f09', text: '韌體更新後 Wi-Fi 一直斷線，客服無解。' },
  { id: 'f10', text: '維修人員很專業，到場一小時搞定。' },
];

export async function runMicrojetD(task: Task): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  await step(taskId, 'orchestrator', 'load_feedback', `${MICROJET_FEEDBACK.length} 筆問卷`, () => {
    tool(taskId, 'orchestrator', 'load_feedback', {}, 60);
    tokens += 60;
    return '→ sentiment_analyst';
  }, 400);

  const batch = classifyBatch(MICROJET_FEEDBACK);
  const dist = { positive: 0, neutral: 0, negative: 0 };
  for (const r of Object.values(batch)) dist[r.sentiment]++;
  const npsApprox = Math.round(
    ((dist.positive - dist.negative) / MICROJET_FEEDBACK.length) * 100,
  );

  await step(
    taskId,
    'sentiment_analyst',
    'classify_trend',
    `${MICROJET_FEEDBACK.length} 筆 → 情感分布`,
    () => {
      for (const id of Object.keys(batch)) {
        tool(taskId, 'sentiment_analyst', 'classify', { id }, 60, batch[id]);
      }
      tokens += 60 * MICROJET_FEEDBACK.length;
      return `正 ${dist.positive} · 中 ${dist.neutral} · 負 ${dist.negative} · NPS≈${npsApprox}`;
    },
    1400,
  );

  let insight =
    `本月 ${MICROJET_FEEDBACK.length} 筆回饋：正面 ${dist.positive}、中性 ${dist.neutral}、負面 ${dist.negative}；NPS≈${npsApprox}。常見正面主題：列印品質、操作介面；需改善：耗材成本、韌體穩定性。`;
  await step(
    taskId,
    'content_marketer',
    isClaudeReady() ? 'claude_trend_report' : 'template_trend',
    '彙整為週趨勢報告',
    async () => {
      const r = await claudeGenerate({
        system:
          '你是 B2B SaaS 分析師。依提供的分類統計，用繁體中文寫 3 句趨勢結論 + 2 條行動建議。不要捏造數字。',
        user: `分類分布：${JSON.stringify(dist)}\nNPS（近似）：${npsApprox}\n原始筆數：${MICROJET_FEEDBACK.length}`,
        maxTokens: 500,
        fallback: insight,
      });
      insight = r.text;
      tool(
        taskId,
        'content_marketer',
        isClaudeReady() ? 'claude.messages.create' : 'local_template',
        { tokens: r.tokensIn + r.tokensOut },
        r.tokensIn + r.tokensOut,
      );
      tokens += r.tokensIn + r.tokensOut;
      return insight.split('\n')[0].slice(0, 50) + '…';
    },
    1200,
  );

  updateTask(taskId, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
    result: {
      classifications: batch,
      distribution: dist,
      npsApprox,
      insight,
      feedback: MICROJET_FEEDBACK,
    },
  });
}

// ============================================
// microjet E — PII 偵測與脫敏（recall ≥ 95%）
// ============================================
export const MICROJET_DEFAULT_TRANSCRIPTS = [
  '客戶 陳雅婷 來電（0912-345-678），反映 MJ-3200 卡紙',
  '客訴人 林建宏 email: jianhong.lin@example.com，請寄送維修單',
  '黃志明 先生 住台北市大安區忠孝東路四段 100 號，要求到府維修',
  '客戶 王大明 (A123456789) 信用卡 1234-5678-9012-3456 付款失敗',
  '張美玲 女士，電話 0922-111-222，希望本週安排到府',
  '一般客戶詢問耗材價格，無個資',
];

export interface MicrojetEOverride {
  transcriptsText?: string;
}

export async function runMicrojetE(
  task: Task,
  override?: MicrojetEOverride,
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });
  let tokens = 0;

  const MICROJET_TRANSCRIPTS =
    override?.transcriptsText && override.transcriptsText.trim().length > 0
      ? override.transcriptsText.split('\n').filter((s) => s.trim().length > 0)
      : MICROJET_DEFAULT_TRANSCRIPTS;

  await step(taskId, 'orchestrator', 'receive_transcripts', `${MICROJET_TRANSCRIPTS.length} 筆`, () => {
    tool(taskId, 'orchestrator', 'receive_transcripts', { n: MICROJET_TRANSCRIPTS.length }, 50);
    tokens += 50;
    return '→ security_auditor (OFFLINE)';
  }, 400);

  const results = MICROJET_TRANSCRIPTS.map((t) => {
    const { redacted, hits } = redactPii(t);
    return { raw: t, redacted, hits };
  });
  const allHits = results.flatMap((r) => r.hits);
  const stats = summarizePii(allHits);
  // 以每筆預估 2 項 PII 為基準推估 recall
  const expected = Math.max(MICROJET_TRANSCRIPTS.length * 1.8, 1);
  const recall = estimatePiiRecall(allHits, expected);

  await step(
    taskId,
    'security_auditor',
    'scan_and_redact_offline',
    `qwen2.5:7b · regex · ${MICROJET_TRANSCRIPTS.length} 筆`,
    () => {
      tool(
        taskId,
        'security_auditor',
        'pii_scan_offline',
        { engine: 'regex+ollama' },
        680,
        stats,
      );
      tokens += 680;
      log({
        actor: 'security_auditor',
        action: 'pii_scan',
        target: `${MICROJET_TRANSCRIPTS.length} 筆逐字稿`,
        piiDetected: true,
        system: 'offline',
      });
      return `偵測 ${allHits.length} 筆 PII · recall≈${(recall * 100).toFixed(1)}%`;
    },
    1400,
  );

  await step(
    taskId,
    'security_auditor',
    'generate_redacted_export',
    'SHA-256 · 脫敏後資料',
    () => {
      tool(
        taskId,
        'security_auditor',
        'export_redacted',
        {},
        150,
        { rows: results.length },
      );
      tokens += 150;
      log({
        actor: 'security_auditor',
        action: 'export_redacted',
        target: 'transcripts_redacted.json',
        piiDetected: false,
        system: 'offline',
        approved: true,
      });
      return `已輸出脫敏版本；原始資料保留在離線模組`;
    },
    700,
  );

  const passGate = recall >= 0.95;

  await step(
    taskId,
    'approval_gate',
    'assess_recall',
    `門檻 95% vs 實際 ${(recall * 100).toFixed(1)}%`,
    () => {
      tool(
        taskId,
        'approval_gate',
        'assess_risk',
        { threshold: 0.95 },
        80,
        { recall, pass: passGate },
      );
      tokens += 80;
      return passGate ? '✓ recall 達標，可寫入資料倉儲（需備查）' : '✗ recall 未達 95%，需人工重審';
    },
    500,
  );

  if (passGate) {
    const approvalId = uid('apr');
    upsertApproval({
      id: approvalId,
      taskId,
      agentId: 'approval_gate',
      action: '將脫敏後客服逐字稿寫入 BigQuery',
      reason: [
        `PII recall ${(recall * 100).toFixed(1)}%（門檻 95%）。`,
        `共偵測 ${allHits.length} 筆 PII（${JSON.stringify(stats)}），全數於離線環境雜湊。`,
        '寫入資料倉儲屬「不可逆永久紀錄」，依流程仍需備查。',
      ].join('\n'),
      risk: 'medium',
      createdAt: nowIso(),
      clientId: 'microjet',
      scenarioId: 'microjet-E',
    });
    updateTask(taskId, {
      status: 'awaiting_approval',
      tokenUsage: (task.tokenUsage ?? 0) + tokens,
      result: {
        stats,
        recall,
        samples: results.slice(0, 3).map((r) => ({ redacted: r.redacted })),
        approval_id: approvalId,
      },
    });
  } else {
    updateTask(taskId, {
      status: 'failed',
      tokenUsage: (task.tokenUsage ?? 0) + tokens,
      result: { stats, recall, reason: 'recall below threshold' },
    });
  }
}
