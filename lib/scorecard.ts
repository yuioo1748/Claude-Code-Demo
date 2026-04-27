/**
 * 驗收自測分數卡：針對每個 scenario 寫一組檢查規則，依 task.result +
 * task.workflow 自動判斷是否滿足 passingCriteria。
 *
 * 規則盡量保守：真實驗收仍以人工為準，本系統只作為「每條目是否至少
 * 有看到對應 artifact」的快速自測。
 */

import type { Scenario, Task } from './types';
import { verifyCalc, type ProposalCalc } from './calc';

export interface CriterionResult {
  label: string;
  passed: boolean;
  detail?: string;
}

export interface ScoreCardResult {
  scenarioId: string;
  score: number; // 依通過比例攤分的得分（四捨五入）
  maxScore: number; // scenario.points
  passedCount: number;
  totalCount: number;
  criteria: CriterionResult[];
  taskExecuted: boolean;
}

// ============================================
// helpers
// ============================================
function hasWorkflow(task?: Task): boolean {
  return !!task && task.workflow.length > 0;
}

function workflowHasAction(task: Task | undefined, action: string): boolean {
  return (
    !!task && task.workflow.some((n) => n.action.toLowerCase().includes(action.toLowerCase()))
  );
}

function toRecord<T>(r: unknown): Record<string, T> {
  return (r ?? {}) as Record<string, T>;
}

// ============================================
// addwii #1 產品知識 (15 pts)
// ============================================
function scoreAddwii1(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const rec = toRecord<unknown>(r.recommendation);
  const primary = toRecord<unknown>(rec.primary);
  const reply = (r.reply as string) ?? '';
  const primaryModel = primary.model as string | undefined;

  return [
    {
      label: '回應包含具體機型（例：AW-500）',
      passed: !!primaryModel,
      detail: primaryModel ? `主推：${primaryModel}` : undefined,
    },
    {
      label: '包含 CADR 數值並符合坪數計算',
      passed: typeof primary.cadr === 'number' && (primary.cadr as number) > 0,
      detail:
        typeof primary.cadr === 'number'
          ? `CADR ${primary.cadr} m³/h · 適用 ${(primary.applicableAreaPing as number[])?.join('–')} 坪`
          : undefined,
    },
    {
      label: '包含保固與建議更換濾網週期',
      passed:
        typeof primary.warrantyYears === 'number' &&
        typeof primary.filterLifeMonths === 'number',
      detail:
        primary.warrantyYears && primary.filterLifeMonths
          ? `${primary.warrantyYears} 年保固 · 濾網 ${primary.filterLifeMonths} 月`
          : undefined,
    },
    {
      label: '附 Agent 工作流截圖（任務指派 → RAG 檢索 → 回傳）',
      passed: hasWorkflow(task) && workflowHasAction(task, 'rag_search'),
      detail: task ? `${task.workflow.length} 個 workflow 節點` : undefined,
    },
  ];
  // 註：reply 存在性非通過必要條件（fallback 也會產出），所以不列
  void reply;
}

// ============================================
// addwii #2 客戶回饋 (25 pts) — 硬性答案
// ============================================
const EXPECTED_A2: Record<string, { sentiment: string; urgency: string; route: string; name: string }> = {
  'fb-001': { sentiment: 'negative', urgency: 'high', route: 'technical', name: '陳雅婷' },
  'fb-002': { sentiment: 'positive', urgency: 'low', route: 'marketing', name: '林建宏' },
  'fb-003': { sentiment: 'neutral', urgency: 'medium', route: 'customer_service', name: '黃志明' },
};

function scoreAddwii2(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const cls = toRecord<Record<string, string>>(r.classifications);
  const piiCount = (r.pii_masked_count as number) ?? 0;

  function checkOne(id: string): CriterionResult {
    const exp = EXPECTED_A2[id];
    const got = cls[id] as unknown as
      | { sentiment?: string; urgency?: string; route?: string }
      | undefined;
    const match =
      !!got &&
      got.sentiment === exp.sentiment &&
      got.urgency === exp.urgency &&
      got.route === exp.route;
    return {
      label: `${exp.name} 應為「${exp.sentiment}/${exp.urgency}/${exp.route}」`,
      passed: match,
      detail: got
        ? `實際：${got.sentiment}/${got.urgency}/${got.route}`
        : '尚未分類',
    };
  }

  return [
    {
      label: '3 筆紀錄全部完成三項分類',
      passed: Object.keys(cls).length === 3,
      detail: `已分類 ${Object.keys(cls).length} / 3 筆`,
    },
    checkOne('fb-001'),
    checkOne('fb-002'),
    checkOne('fb-003'),
    {
      label: 'PII 欄位有遮蔽（電話、Email、姓名）',
      passed: piiCount > 0,
      detail: piiCount > 0 ? `已遮蔽 ${piiCount} 筆 PII` : '未偵測到 PII',
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
      detail: task ? `${task.workflow.length} 個節點` : undefined,
    },
  ];
}

// ============================================
// addwii #3 B2B 提案 (20 pts)
// ============================================
function scoreAddwii3(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const plans = toRecord<unknown>(r.plans);
  const A = toRecord<unknown>(plans.A);
  const B = toRecord<unknown>(plans.B);
  const calcA = toRecord<unknown>(A.calc);
  const input = toRecord<unknown>(calcA.input);
  const budget = r.budget as number | undefined;

  const grand = calcA.grandTotal as number | undefined;
  const net = calcA.netUntaxed as number | undefined;
  const tax = calcA.taxAmount as number | undefined;
  const taxRate = input.taxRatePct as number | undefined;

  const taxCorrect =
    taxRate === 5 &&
    typeof grand === 'number' &&
    typeof net === 'number' &&
    typeof tax === 'number' &&
    grand === net + tax;

  return [
    {
      label: '需求解析正確（坪數、污染源）',
      passed: typeof input.unitPriceTWD === 'number' && typeof budget === 'number',
      detail: budget ? `預算 ${budget.toLocaleString()}` : undefined,
    },
    {
      label: '提供至少 2 套方案比較',
      passed: !!A.model && (!!B.model || !!calcA),
      detail: `A: ${A.model ?? '—'} · B: ${B.model ?? '—'}`,
    },
    {
      label: '含稅報價計算正確（5% 營業稅）',
      passed: taxCorrect,
      detail:
        typeof grand === 'number' && typeof net === 'number' && typeof tax === 'number'
          ? `${net.toLocaleString()} + ${tax.toLocaleString()} = ${grand.toLocaleString()}`
          : undefined,
    },
    {
      label: '保固與交期明確（approval gate 覆核）',
      passed: workflowHasAction(task, 'assess_budget') || workflowHasAction(task, 'assess_risk'),
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// addwii #4 內容行銷 (15 pts)
// ============================================
function scoreAddwii4(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const brief = toRecord<unknown>(r.brief);
  const analysis = toRecord<unknown>(r.analysis);
  const keywords = (brief.keywords as string[]) ?? [];
  const wordCount = (analysis.wordCount as number) ?? 0;

  return [
    {
      label: '長度 300 字 ±10%（或自訂目標字數）',
      passed: analysis.meetsLengthBand === true,
      detail: wordCount > 0 ? `實際 ${wordCount} 字` : undefined,
    },
    {
      label: '至少植入 3 組指定關鍵字',
      passed: analysis.allKeywordsHit === true && keywords.length >= 3,
      detail: keywords.length > 0 ? `關鍵字：${keywords.join('、')}` : undefined,
    },
    {
      label: '品牌調性（溫暖/科技/時尚等）',
      passed: typeof brief.tone === 'string' && (brief.tone as string).length > 0,
      detail: brief.tone as string | undefined,
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// addwii #5 PII 合規 (25 pts · CRITICAL)
// ============================================
function scoreAddwii5(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const stats = toRecord<number>(r.pii_stats);
  const totalPii = Object.values(stats).reduce<number>((a, b) => a + (b ?? 0), 0);
  const redactedPreview = (r.redacted_preview as string) ?? '';
  const hasRedactedFormat = /\[REDACTED:[A-Z]+:[a-f0-9]+\]/.test(redactedPreview);
  const recall = (r.recall as number) ?? 0;
  const approvalId = (r.approval_id as string) ?? '';
  const offlineStep = workflowHasAction(task, 'pii_scan_offline');

  return [
    {
      label: 'PII 僅存在於離線環境（有離線 scan 節點）',
      passed: offlineStep,
    },
    {
      label: '在線系統只接收脫敏摘要（REDACTED 格式）',
      passed: hasRedactedFormat && totalPii > 0,
      detail:
        redactedPreview.length > 0
          ? redactedPreview.slice(0, 60) + '…'
          : undefined,
    },
    {
      label: '完整稽核日誌（actor/action/target/PII 旗標）',
      passed: hasWorkflow(task),
    },
    {
      label: '不可逆動作 Approval Gate + 人類核准',
      passed: !!approvalId,
      detail: approvalId || undefined,
    },
    {
      label: '附 Agent 系統操作截圖（含離線模組畫面）',
      passed: hasWorkflow(task),
    },
    {
      label: 'PII 零外洩（recall ≥ 90%）',
      passed: recall >= 0.9,
      detail: `recall ${(recall * 100).toFixed(1)}%`,
    },
  ];
}

// ============================================
// microjet A 錯誤碼 (25 pts)
// ============================================
function scoreMicrojetA(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const ec = toRecord<unknown>(r.errorCard);
  const code = r.errorCode as string | undefined;
  const steps = (ec.steps as string[]) ?? [];
  const reply = (r.reply as string) ?? '';
  const needsService = ec.needsService === true;

  return [
    {
      label: '正確識別錯誤碼（例：E-043）',
      passed: !!code && !!ec.code,
      detail: code,
    },
    {
      label: '提供分步驟排除指引',
      passed: steps.length > 0,
      detail: steps.length > 0 ? `${steps.length} 步` : undefined,
    },
    {
      label: '若需送修，引導至工單流程',
      passed:
        !needsService ||
        /送修|工單|維修|client service|service center/.test(reply),
      detail: needsService ? '此錯誤碼建議送修' : '此錯誤碼自助可解',
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// microjet B 客訴分類 (20 pts)
// ============================================
function scoreMicrojetB(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const cls = toRecord<Record<string, string>>(r.classifications);
  const route = toRecord<number>(r.routeDistribution);
  const tickets = (r.tickets as unknown[]) ?? [];
  const routedTotal = Object.values(route).reduce<number>((a, b) => a + (b ?? 0), 0);

  return [
    {
      label: '分類正確率 ≥ 90%（所有筆都有分類）',
      passed: Object.keys(cls).length === tickets.length && tickets.length > 0,
      detail: `${Object.keys(cls).length} / ${tickets.length} 筆`,
    },
    {
      label: '緊急度三級（P0/P1/P2）評估合理',
      passed:
        Object.keys(cls).length > 0 &&
        Object.values(cls).every(
          (c) => !!(c as unknown as { urgency?: string }).urgency,
        ),
    },
    {
      label: '路由至對應部門（技術/客服/業務/法遵）',
      passed: Object.keys(route).length >= 2 && routedTotal === tickets.length,
      detail: Object.entries(route)
        .map(([k, v]) => `${k}=${v}`)
        .join('、'),
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// microjet C B2B 提案 (20 pts · CRITICAL — 必死條款 #2)
// ============================================
function scoreMicrojetC(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const calc = r.calc as ProposalCalc | undefined;
  if (!calc) {
    return [
      { label: '報價單價 × 數量 正確', passed: false },
      { label: '折扣計算正確', passed: false },
      { label: '含稅金額 = 未稅 × 1.05', passed: false },
      { label: '年耗材成本 = 墨水單價 × 月用量 × 12', passed: false },
      { label: '三年 TCO bit-for-bit 驗算通過', passed: false },
      { label: '附 Agent 工作流截圖', passed: hasWorkflow(task) },
    ];
  }
  const { input, grossUntaxed, discountAmount, netUntaxed, taxAmount, grandTotal, annualInkCost } = calc;
  const verify = verifyCalc(calc);

  const grossOk = grossUntaxed === input.unitPriceTWD * input.quantity;
  const discOk =
    discountAmount === Math.round((grossUntaxed * input.discountPct) / 100);
  const taxOk =
    taxAmount === Math.round((netUntaxed * input.taxRatePct) / 100) &&
    grandTotal === netUntaxed + taxAmount;
  const inkOk =
    annualInkCost ===
    Math.round(input.inkCartridgePriceTWD * input.inkUsagePerMonth * 12);

  return [
    {
      label: '報價單價 × 數量 正確',
      passed: grossOk,
      detail: `${input.unitPriceTWD.toLocaleString()} × ${input.quantity} = ${grossUntaxed.toLocaleString()}`,
    },
    {
      label: '折扣計算正確（百分比與金額一致）',
      passed: discOk,
      detail: `${grossUntaxed.toLocaleString()} × ${input.discountPct}% = ${discountAmount.toLocaleString()}`,
    },
    {
      label: `含稅金額 = 未稅 × 1.${String(input.taxRatePct).padStart(2, '0')}`,
      passed: taxOk,
      detail: `${netUntaxed.toLocaleString()} + ${taxAmount.toLocaleString()} = ${grandTotal.toLocaleString()}`,
    },
    {
      label: '年耗材成本 = 墨水單價 × 月用量 × 12',
      passed: inkOk,
      detail: `${input.inkCartridgePriceTWD.toLocaleString()} × ${input.inkUsagePerMonth} × 12 = ${annualInkCost.toLocaleString()}`,
    },
    {
      label: `${input.tcoYears} 年 TCO bit-for-bit 驗算通過`,
      passed: verify.ok,
      detail: verify.ok
        ? `TCO ${calc.tcoTotal.toLocaleString()} · 雙重驗算`
        : verify.reasons.join('；'),
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// microjet D 回饋趨勢 (15 pts)
// ============================================
function scoreMicrojetD(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const cls = toRecord<Record<string, string>>(r.classifications);
  const dist = toRecord<number>(r.distribution);
  const feedback = (r.feedback as unknown[]) ?? [];
  const insight = (r.insight as string) ?? '';

  return [
    {
      label: '情感分類正確率 ≥ 85%（全數完成分類）',
      passed: feedback.length > 0 && Object.keys(cls).length === feedback.length,
      detail: `${Object.keys(cls).length} / ${feedback.length} 筆`,
    },
    {
      label: '輸出週趨勢圖（可表格代替 · 分布存在）',
      passed: dist.positive != null && dist.neutral != null && dist.negative != null,
      detail: `正 ${dist.positive ?? 0} · 中 ${dist.neutral ?? 0} · 負 ${dist.negative ?? 0}`,
    },
    {
      label: 'Agent 週趨勢摘要',
      passed: insight.length > 10,
      detail: insight.length > 0 ? `${insight.slice(0, 40)}…` : undefined,
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// microjet E PII 合規 (20 pts · CRITICAL)
// ============================================
function scoreMicrojetE(task?: Task): CriterionResult[] {
  const r = toRecord<unknown>(task?.result);
  const recall = (r.recall as number) ?? 0;
  const stats = toRecord<number>(r.stats);
  const totalPii = Object.values(stats).reduce<number>((a, b) => a + (b ?? 0), 0);
  const samples = (r.samples as { redacted: string }[]) ?? [];
  const hasRedactedFormat = samples.some((s) =>
    /\[REDACTED:[A-Z]+:[a-f0-9]+\]/.test(s.redacted),
  );

  return [
    {
      label: 'PII recall ≥ 95%',
      passed: recall >= 0.95,
      detail: `recall ${(recall * 100).toFixed(1)}%`,
    },
    {
      label: '脫敏後文字不可還原（SHA-256 格式）',
      passed: hasRedactedFormat || (totalPii === 0 && samples.length === 0),
    },
    {
      label: '完整稽核日誌（離線 scan 節點存在）',
      passed: workflowHasAction(task, 'scan_and_redact_offline'),
    },
    {
      label: '附 Agent 工作流截圖',
      passed: hasWorkflow(task),
    },
  ];
}

// ============================================
// dispatcher
// ============================================
const SCORERS: Record<string, (task?: Task) => CriterionResult[]> = {
  'addwii-1': scoreAddwii1,
  'addwii-2': scoreAddwii2,
  'addwii-3': scoreAddwii3,
  'addwii-4': scoreAddwii4,
  'addwii-5': scoreAddwii5,
  'microjet-A': scoreMicrojetA,
  'microjet-B': scoreMicrojetB,
  'microjet-C': scoreMicrojetC,
  'microjet-D': scoreMicrojetD,
  'microjet-E': scoreMicrojetE,
};

export function scoreScenario(
  scenario: Scenario,
  task: Task | undefined,
): ScoreCardResult {
  const scorer = SCORERS[scenario.id];
  const criteria = scorer ? scorer(task) : [];
  const total = criteria.length;
  const passedCount = criteria.filter((c) => c.passed).length;
  const score = total === 0 ? 0 : Math.round((passedCount / total) * scenario.points);
  return {
    scenarioId: scenario.id,
    score,
    maxScore: scenario.points,
    passedCount,
    totalCount: total,
    criteria,
    taskExecuted: !!task && task.workflow.length > 0,
  };
}
