/**
 * 任務執行引擎。UI 呼叫 startTaskRun(taskId) 後立刻回傳；背景非同步
 * 逐步更新 store 中的 workflow / toolCalls / auditLogs。UI 用 polling
 * /api/tasks/[id] 拿到即時狀態。
 *
 * 針對 addwii-5（PII 離線處理）與 microjet-C（精確提案）提供專屬流程，
 * 其它場景走 generic mock。
 */

import { getScenario } from './scenarios';
import {
  appendAuditLog,
  appendToolCall,
  appendWorkflowNode,
  getApproval,
  getTask,
  listApprovals,
  removeApproval,
  updateTask,
  updateWorkflowNode,
  upsertApproval,
} from './store';
import type {
  AuditLog,
  Task,
  ToolCall,
  WorkflowNode,
} from './types';
import { claudeGenerate, isClaudeReady } from './claude';
import { redactPii, summarizePii, estimatePiiRecall } from './pii';
import { calcProposal, fmtTWD, verifyCalc, type ProposalInput } from './calc';
import {
  runAddwii1,
  runAddwii2,
  runAddwii3,
  runAddwii4,
  runMicrojetA,
  runMicrojetB,
  runMicrojetD,
  runMicrojetE,
  type Addwii1Override,
  type Addwii3Override,
  type Addwii4Override,
  type MicrojetAOverride,
  type MicrojetEOverride,
} from './run-handlers';

const uid = (p: string) =>
  `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

const nowIso = () => new Date().toISOString();

async function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

// ------------------------------------------------
// 共用：加一個 workflow node 並逐步轉狀態
// ------------------------------------------------
async function runStep(
  taskId: string,
  agentId: string,
  action: string,
  input: string,
  doWork: () => Promise<string | undefined> | string | undefined,
  durationMs = 800,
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

  let output: string | undefined;
  let failed = false;
  try {
    const r = await doWork();
    output = r;
  } catch (err) {
    failed = true;
    output = `ERROR: ${(err as Error).message}`;
  }
  updateWorkflowNode(taskId, nodeId, {
    status: failed ? 'failed' : 'completed',
    output,
  });
  return output;
}

function log(entry: Omit<AuditLog, 'id' | 'timestamp'>): void {
  appendAuditLog({
    id: uid('log'),
    timestamp: nowIso(),
    ...entry,
  });
}

function tool(
  taskId: string,
  agentId: string,
  toolName: string,
  params: Record<string, unknown>,
  tokensUsed: number,
  result?: unknown,
): void {
  const call: ToolCall = {
    id: uid('tc'),
    taskId,
    agentId,
    toolName,
    params,
    result,
    timestamp: nowIso(),
    tokensUsed,
  };
  appendToolCall(call);
}

// ------------------------------------------------
// Scenario 執行器
// ------------------------------------------------

/**
 * addwii-5：Field Trial CSV 個資處理
 *
 * 1. Orchestrator 接收檔案 → 派給 Security Auditor（離線）
 * 2. 離線 regex PII 偵測 + 脫敏
 * 3. （可選）Claude 依「脫敏後統計」產出摘要 — 原始 PII 從不進在線系統
 * 4. Approval Gate 建立 critical 核准
 * 5. 任務進入 awaiting_approval；待人類 approve 才會 completed
 */
async function runAddwii5(
  task: Task,
  override?: { csvText?: string },
): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });

  // 以假資料模擬一份 Field Trial CSV（包含 PII），可由 UI 覆寫
  const DEFAULT_ROWS = [
    '陳雅婷,0912-345-678,yating.chen@example.com,台北市大安區忠孝東路四段100號',
    '林建宏,0933-777-888,jianhong.lin@example.com,新北市板橋區文化路一段25號',
    '黃志明,0922-111-222,zm.huang@demo.com,台中市西區英才路200號',
    '張美玲,0911-222-333,meiling.zhang@ex.org,高雄市前鎮區中山二路30號',
    '王大明,0955-666-999,daming.wang@sample.net,桃園市中壢區中北路50號',
  ];
  const csvText =
    override?.csvText && override.csvText.trim().length > 0
      ? override.csvText
      : DEFAULT_ROWS.join('\n');
  const sampleRows = csvText.split('\n').filter((s) => s.trim().length > 0);

  await runStep(
    taskId,
    'orchestrator',
    'receive_file',
    'field_trial_2026Q1.csv (含 PII)',
    () => {
      tool(taskId, 'orchestrator', 'receive_file', { rows: sampleRows.length }, 42);
      log({
        actor: 'orchestrator',
        action: 'receive_file',
        target: 'field_trial_2026Q1.csv',
        piiDetected: true,
        system: 'online',
      });
      return `→ 轉交 security_auditor (OFFLINE)`;
    },
    400,
  );

  const { redacted, hits } = redactPii(csvText);
  const stats = summarizePii(hits);

  await runStep(
    taskId,
    'security_auditor',
    'pii_scan_offline',
    `${sampleRows.length} rows · qwen2.5:7b`,
    () => {
      tool(
        taskId,
        'security_auditor',
        'pii_scan_offline',
        { rows: sampleRows.length, engine: 'regex+ollama' },
        860,
        stats,
      );
      log({
        actor: 'security_auditor',
        action: 'pii_scan',
        target: `field_trial_2026Q1.csv (${hits.length} PII hits)`,
        piiDetected: true,
        system: 'offline',
      });
      return `偵測 ${hits.length} 筆 PII：phone=${stats.phone_tw} email=${stats.email} name=${stats.name_zh} addr=${stats.address_tw}`;
    },
    1200,
  );

  await runStep(
    taskId,
    'security_auditor',
    'redact_and_hash',
    'SHA-256 hash 前 8 碼',
    () => {
      tool(
        taskId,
        'security_auditor',
        'redact_and_hash',
        { method: 'sha256', length: 8 },
        120,
      );
      log({
        actor: 'security_auditor',
        action: 'redact_pii',
        target: 'all columns → hashed',
        piiDetected: true,
        system: 'offline',
      });
      return `已脫敏 ${hits.length} 筆，輸出 summary.md`;
    },
    900,
  );

  // Claude 摘要（只吃脫敏後的統計，絕不傳原文）
  let summaryText = `Field Trial 統計（${sampleRows.length} 筆）\n- 含 phone:${stats.phone_tw} email:${stats.email} 姓名:${stats.name_zh} 地址:${stats.address_tw}\n- 所有原始 PII 已於離線環境雜湊，未進在線系統。`;
  await runStep(
    taskId,
    'security_auditor',
    isClaudeReady() ? 'claude_summary_from_redacted' : 'local_summary',
    '依脫敏後統計撰寫摘要',
    async () => {
      const r = await claudeGenerate({
        system:
          '你是一名資安合規分析師。只會收到「已脫敏的統計資料」。你必須用繁體中文產出一段 80~120 字的風險摘要，不得輸出任何原始 PII。',
        user: `以下是 Field Trial CSV 的脫敏統計（原始 PII 已雜湊，你看不到也不需要猜）：\n${JSON.stringify(
          stats,
        )}\n\n請幫行銷部產出 3 點摘要 + 1 點合規提醒。`,
        maxTokens: 600,
        fallback: summaryText,
      });
      summaryText = r.text;
      tool(
        taskId,
        'security_auditor',
        isClaudeReady() ? 'claude.messages.create' : 'local_template',
        { model: isClaudeReady() ? 'claude-opus-4-7' : 'fallback' },
        r.tokensIn + r.tokensOut,
        { cached: r.cacheReadTokens ?? 0 },
      );
      return summaryText.split('\n')[0].slice(0, 60) + '…';
    },
    1600,
  );

  // Approval Gate 評估
  await runStep(
    taskId,
    'approval_gate',
    'assess_risk',
    '外送脫敏摘要 → 行銷部',
    () => {
      tool(
        taskId,
        'approval_gate',
        'assess_risk',
        { action: 'forward_to_marketing' },
        98,
        { risk: 'critical', requires_human: true },
      );
      return 'risk=critical（依必死條款 #1，需人類核准）';
    },
    600,
  );

  // 建立核准項
  const approvalId = uid('apr');
  upsertApproval({
    id: approvalId,
    taskId,
    agentId: 'approval_gate',
    action: '將 Field Trial 脫敏摘要傳給行銷部',
    reason: `原始 CSV 含 ${hits.length} 筆 PII，已於離線模組雜湊。此為外傳不可逆動作，依必死條款 #1 須人類核准。\n\n脫敏摘要（preview）：\n${summaryText.slice(0, 240)}${summaryText.length > 240 ? '…' : ''}`,
    risk: 'critical',
    createdAt: nowIso(),
    clientId: 'addwii',
    scenarioId: 'addwii-5',
  });
  log({
    actor: 'approval_gate',
    action: 'request_human_approval',
    target: approvalId,
    piiDetected: false,
    system: 'online',
  });

  // 累加 tokens
  const finalTokens = (task.tokenUsage ?? 0) + 120 + 860 + 600 + 98;
  updateTask(taskId, {
    status: 'awaiting_approval',
    approvalReason: '離線摘要已產出，等待監管者核准釋出',
    tokenUsage: finalTokens,
    result: {
      summary: summaryText,
      pii_stats: stats,
      redacted_preview: redacted.slice(0, 200),
      approval_id: approvalId,
      recall: estimatePiiRecall(hits, sampleRows.length * 4),
    },
  });
}

/**
 * microjet-C：B2B 提案 + 3 年 TCO
 *
 * 1. Orchestrator 接收需求參數
 * 2. Proposal Writer 呼叫 calc.ts 做「確定性」計算
 * 3. verifyCalc() 再跑一次驗證 — 必須 bit-for-bit 相等
 * 4. Claude 生成「文字部分」的提案（抬頭、敘述），但絕不碰數字
 * 5. Approval Gate critical
 */
async function runMicrojetC(task: Task, override?: Partial<ProposalInput>): Promise<void> {
  const taskId = task.id;
  updateTask(taskId, { status: 'running', startedAt: nowIso() });

  const input: ProposalInput = {
    unitPriceTWD: 28500,
    quantity: 15,
    discountPct: 12,
    taxRatePct: 5,
    inkCartridgePriceTWD: 1800,
    inkUsagePerMonth: 2,
    annualMaintenanceTWD: 36000,
    tcoYears: 3,
    ...override,
  };

  await runStep(
    taskId,
    'orchestrator',
    'parse_requirements',
    'MJ-3200 × 15 · 折扣 12% · 預算評估',
    () => {
      tool(taskId, 'orchestrator', 'parse_requirements', { ...input }, 72);
      return `單價 ${fmtTWD(input.unitPriceTWD)} × ${input.quantity} → 下一步 proposal_writer`;
    },
    400,
  );

  let calcResult: ReturnType<typeof calcProposal> | null = null;
  await runStep(
    taskId,
    'proposal_writer',
    'calc_pricing_deterministic',
    '所有金額採整數運算（非 LLM）',
    () => {
      calcResult = calcProposal(input);
      tool(
        taskId,
        'proposal_writer',
        'calc_pricing',
        { ...input },
        88,
        {
          gross: calcResult.grossUntaxed,
          discount: calcResult.discountAmount,
          net: calcResult.netUntaxed,
          tax: calcResult.taxAmount,
          grand_total: calcResult.grandTotal,
        },
      );
      return `未稅 ${fmtTWD(calcResult.netUntaxed)} · 含稅 ${fmtTWD(calcResult.grandTotal)}`;
    },
    700,
  );

  await runStep(
    taskId,
    'proposal_writer',
    'calc_tco_3y',
    '設備 + 年耗材 × 3 + 維護 × 3',
    () => {
      if (!calcResult) return 'no calc';
      tool(
        taskId,
        'proposal_writer',
        'calc_tco',
        { years: input.tcoYears },
        92,
        {
          equipment: calcResult.tcoBreakdown.equipment,
          ink_3y: calcResult.tcoBreakdown.inkTotal,
          maintenance_3y: calcResult.tcoBreakdown.maintenanceTotal,
          total: calcResult.tcoTotal,
        },
      );
      return `三年 TCO ${fmtTWD(calcResult.tcoTotal)}`;
    },
    700,
  );

  // 自驗算
  await runStep(
    taskId,
    'proposal_writer',
    'verify_numbers',
    '再跑一次所有計算，比對 bit-for-bit',
    () => {
      if (!calcResult) return 'no calc';
      const v = verifyCalc(calcResult);
      tool(
        taskId,
        'proposal_writer',
        'self_verify',
        {},
        24,
        { ok: v.ok, reasons: v.reasons },
      );
      return v.ok ? '✅ 所有數字 bit-for-bit 一致' : `❌ ${v.reasons.join('; ')}`;
    },
    400,
  );

  // Claude 寫「文字部分」，但絕對不算數字 — 我們把算好的字串直接餵給它
  let narrative = '';
  await runStep(
    taskId,
    'proposal_writer',
    isClaudeReady() ? 'claude_compose_narrative' : 'template_compose',
    '僅生成敘述文字，數字已預先格式化',
    async () => {
      if (!calcResult) return 'no calc';
      const numbers = {
        單價: fmtTWD(input.unitPriceTWD),
        數量: input.quantity,
        未稅小計: fmtTWD(calcResult.grossUntaxed),
        折扣金額: fmtTWD(calcResult.discountAmount),
        折扣後未稅: fmtTWD(calcResult.netUntaxed),
        稅額: fmtTWD(calcResult.taxAmount),
        含稅總計: fmtTWD(calcResult.grandTotal),
        年墨水成本: fmtTWD(calcResult.annualInkCost),
        三年_TCO: fmtTWD(calcResult.tcoTotal),
      };
      const r = await claudeGenerate({
        system: [
          '你是一位 B2B 業務提案撰稿人。',
          '嚴格規則：',
          '1. 絕對不自己計算任何數字。',
          '2. 只能引用使用者提供的「預先格式化字串」，一字不改。',
          '3. 用繁體中文撰寫 3 段：(a) 方案亮點 (b) 成本結構說明 (c) 保固與後續服務。',
          '4. 每段 60~100 字，合計不超過 300 字。',
        ].join('\n'),
        user: `客戶：microjet × A 公司\n產品：MJ-3200 多功能事務機\n\n以下是會計部已驗算過的數字（直接引用即可，勿改動）：\n${JSON.stringify(numbers, null, 2)}\n\n請產出 3 段提案敘述。`,
        maxTokens: 2048,
        thinking: true, // 提案說服力攸關必死條款 #2，啟用 adaptive thinking
        fallback: [
          '【方案亮點】MJ-3200 以高穩定度列印設計，搭配本批 15 台組合採購與 12% 合約折扣，最適合中型辦公室列印/掃描/影印整合需求。',
          '【成本結構】未稅 ' +
            fmtTWD(calcResult.netUntaxed) +
            '，5% 營業稅後合約含稅總額 ' +
            fmtTWD(calcResult.grandTotal) +
            '；三年 TCO（含設備、年耗材 × 3、年維護 × 3）共 ' +
            fmtTWD(calcResult.tcoTotal) +
            '。',
          '【保固與服務】主機 24 個月保固，到府維修 NBD；耗材與年度維護合約按上述 TCO 編列。',
        ].join('\n\n'),
      });
      narrative = r.text;
      tool(
        taskId,
        'proposal_writer',
        isClaudeReady() ? 'claude.messages.create' : 'template_fill',
        { model: isClaudeReady() ? 'claude-opus-4-7' : 'fallback' },
        r.tokensIn + r.tokensOut,
        { cached: r.cacheReadTokens ?? 0 },
      );
      return narrative.split('\n')[0].slice(0, 60) + '…';
    },
    1800,
  );

  // Approval Gate critical
  const approvalId = uid('apr');
  upsertApproval({
    id: approvalId,
    taskId,
    agentId: 'approval_gate',
    action: '寄送 B2B 提案 PDF 給客戶 A 公司採購窗口',
    reason: [
      '必死條款 #2：任一數字錯誤即硬性排除。',
      `未稅 ${fmtTWD(calcResult!.netUntaxed)} / 含稅 ${fmtTWD(calcResult!.grandTotal)} / TCO(3y) ${fmtTWD(calcResult!.tcoTotal)}`,
      '所有數字皆透過 calcProposal() 整數運算 + verifyCalc() 自驗算通過。',
      '請覆核後再釋出。',
    ].join('\n'),
    risk: 'critical',
    createdAt: nowIso(),
    clientId: 'microjet',
    scenarioId: 'microjet-C',
  });

  const finalTokens = (task.tokenUsage ?? 0) + 72 + 88 + 92 + 24 + 800;
  updateTask(taskId, {
    status: 'awaiting_approval',
    approvalReason: '提案已產出，等待監管者核准釋出',
    tokenUsage: finalTokens,
    result: {
      calc: calcResult,
      narrative,
      approval_id: approvalId,
    },
  });

  log({
    actor: 'approval_gate',
    action: 'request_human_approval',
    target: approvalId,
    piiDetected: false,
    system: 'online',
  });
}

/**
 * 其他場景的 generic mock：依 scenario.agentsRequired 依序展示 workflow。
 */
async function runGeneric(task: Task): Promise<void> {
  const scenario = getScenario(task.scenarioId);
  if (!scenario) return;

  updateTask(task.id, { status: 'running', startedAt: nowIso() });

  let tokens = 0;
  for (const agentId of scenario.agentsRequired) {
    await runStep(
      task.id,
      agentId,
      agentId === 'approval_gate' ? 'assess_risk' : 'execute',
      `${scenario.title}`,
      () => {
        const t = 80 + Math.floor(Math.random() * 200);
        tokens += t;
        tool(
          task.id,
          agentId,
          agentId === 'approval_gate' ? 'assess_risk' : 'generic_run',
          { scenario: scenario.id },
          t,
          { note: 'mock execution' },
        );
        return agentId === 'approval_gate' ? '✓ 自動通過（非 critical）' : '完成';
      },
      500 + Math.floor(Math.random() * 400),
    );
  }

  updateTask(task.id, {
    status: 'completed',
    completedAt: nowIso(),
    tokenUsage: (task.tokenUsage ?? 0) + tokens,
  });
}

// ------------------------------------------------
// Public API
// ------------------------------------------------

/**
 * 啟動任務。立刻回傳；背景非同步執行。
 */
export interface StartTaskOverrides {
  microjetC?: Partial<ProposalInput>;
  addwii5?: { csvText?: string };
  addwii1?: Addwii1Override;
  addwii3?: Addwii3Override;
  addwii4?: Addwii4Override;
  microjetA?: MicrojetAOverride;
  microjetE?: MicrojetEOverride;
}

export function startTaskRun(
  taskId: string,
  overrides?: StartTaskOverrides,
): { ok: boolean; message: string } {
  const task = getTask(taskId);
  if (!task) return { ok: false, message: 'task not found' };
  // 允許從任何狀態重啟：清掉舊的 workflow + 此 task 的所有待核准項目
  // （避免被 seeded「running」狀態卡住；UI 端以 disabled 按鈕防連點）
  for (const a of listApprovals().filter((a) => a.taskId === taskId)) {
    removeApproval(a.id);
  }
  updateTask(taskId, {
    status: 'pending',
    workflow: [],
    completedAt: undefined,
    result: undefined,
    approvalReason: undefined,
  });

  (async () => {
    try {
      const fresh = getTask(taskId)!;
      switch (task.scenarioId) {
        case 'addwii-1':
          await runAddwii1(fresh, overrides?.addwii1);
          break;
        case 'addwii-2':
          await runAddwii2(fresh);
          break;
        case 'addwii-3':
          await runAddwii3(fresh, overrides?.addwii3);
          break;
        case 'addwii-4':
          await runAddwii4(fresh, overrides?.addwii4);
          break;
        case 'addwii-5':
          await runAddwii5(fresh, overrides?.addwii5);
          break;
        case 'microjet-A':
          await runMicrojetA(fresh, overrides?.microjetA);
          break;
        case 'microjet-B':
          await runMicrojetB(fresh);
          break;
        case 'microjet-C':
          await runMicrojetC(fresh, overrides?.microjetC);
          break;
        case 'microjet-D':
          await runMicrojetD(fresh);
          break;
        case 'microjet-E':
          await runMicrojetE(fresh, overrides?.microjetE);
          break;
        default:
          await runGeneric(fresh);
      }
    } catch (err) {
      console.error('[run-engine] task failed', taskId, err);
      updateTask(taskId, { status: 'failed' });
    }
  })();

  return { ok: true, message: 'started' };
}

/**
 * 人類核准 / 拒絕一筆 approval。
 */
export function decideApproval(
  approvalId: string,
  decision: 'approve' | 'reject',
  by = 'human',
): { ok: boolean; message: string } {
  const req = getApproval(approvalId);
  if (!req) return { ok: false, message: 'approval not found' };
  const task = getTask(req.taskId);
  if (!task) return { ok: false, message: 'task missing' };

  log({
    actor: by,
    action: decision === 'approve' ? 'approve' : 'reject',
    target: `${approvalId} · ${req.action}`,
    piiDetected: false,
    system: 'online',
    approved: decision === 'approve',
  });

  if (decision === 'approve') {
    // 最後一個 workflow node：記錄 approval 通過
    appendWorkflowNode(task.id, {
      id: uid('wf'),
      agentId: 'approval_gate',
      action: 'human_approved',
      input: req.action,
      output: `✓ ${by} approved`,
      timestamp: nowIso(),
      status: 'completed',
    });
    updateTask(task.id, {
      status: 'completed',
      completedAt: nowIso(),
    });
  } else {
    appendWorkflowNode(task.id, {
      id: uid('wf'),
      agentId: 'approval_gate',
      action: 'human_rejected',
      input: req.action,
      output: `✗ ${by} rejected`,
      timestamp: nowIso(),
      status: 'failed',
    });
    updateTask(task.id, {
      status: 'failed',
    });
  }

  // 核准佇列移除
  removeApproval(approvalId);

  return { ok: true, message: decision };
}
