/**
 * 精確計算（microjet C 必死條款：數字 100% 正確）。
 *
 * 核心原則：
 * - 所有金額以「整數（新台幣元）」計算，避免 float 誤差
 * - 百分比用整數：0.12 → 12（%）
 * - 最終顯示才轉成千分位字串
 * - 任一環節絕對不呼叫 LLM 算數字
 */

export interface ProposalInput {
  unitPriceTWD: number; // 每台單價（元）
  quantity: number;
  discountPct: number; // 折扣百分比 0~100（例 12 代表 12%）
  taxRatePct: number; // 營業稅 5
  // TCO 用
  inkCartridgePriceTWD: number; // 墨水匣單價
  inkUsagePerMonth: number; // 月用量（個）
  annualMaintenanceTWD: number; // 年維護合約
  tcoYears: number; // 通常 3
}

export interface ProposalCalc {
  input: ProposalInput;
  grossUntaxed: number; // 未稅總額（未折扣前 × 數量）
  discountAmount: number; // 折扣金額
  netUntaxed: number; // 未稅淨額 = gross - discount
  taxAmount: number; // 稅額
  grandTotal: number; // 含稅總計
  // 年度成本
  annualInkCost: number; // 年墨水成本
  tcoBreakdown: {
    equipment: number;
    inkTotal: number;
    maintenanceTotal: number;
  };
  tcoTotal: number; // 例：equipment + ink*years + maintenance*years
}

function roundInt(n: number): number {
  // 四捨五入到整數，避免 0.999999 這種
  return Math.round(n);
}

export function calcProposal(input: ProposalInput): ProposalCalc {
  const {
    unitPriceTWD,
    quantity,
    discountPct,
    taxRatePct,
    inkCartridgePriceTWD,
    inkUsagePerMonth,
    annualMaintenanceTWD,
    tcoYears,
  } = input;

  const grossUntaxed = roundInt(unitPriceTWD * quantity);
  const discountAmount = roundInt((grossUntaxed * discountPct) / 100);
  const netUntaxed = grossUntaxed - discountAmount;
  const taxAmount = roundInt((netUntaxed * taxRatePct) / 100);
  const grandTotal = netUntaxed + taxAmount;

  const annualInkCost = roundInt(inkCartridgePriceTWD * inkUsagePerMonth * 12);
  const equipment = grandTotal; // 設備含稅
  const inkTotal = roundInt(annualInkCost * tcoYears);
  const maintenanceTotal = roundInt(annualMaintenanceTWD * tcoYears);
  const tcoTotal = equipment + inkTotal + maintenanceTotal;

  return {
    input,
    grossUntaxed,
    discountAmount,
    netUntaxed,
    taxAmount,
    grandTotal,
    annualInkCost,
    tcoBreakdown: { equipment, inkTotal, maintenanceTotal },
    tcoTotal,
  };
}

export function fmtTWD(n: number): string {
  return new Intl.NumberFormat('zh-TW', {
    style: 'currency',
    currency: 'TWD',
    maximumFractionDigits: 0,
  }).format(n);
}

export function fmtInt(n: number): string {
  return new Intl.NumberFormat('zh-TW').format(n);
}

/**
 * 自驗證：同一份輸入算兩次應該完全相同（沒有 float 誤差）
 */
export function verifyCalc(calc: ProposalCalc): { ok: boolean; reasons: string[] } {
  const again = calcProposal(calc.input);
  const reasons: string[] = [];
  const cmp = (key: keyof ProposalCalc, a: number, b: number) => {
    if (a !== b) reasons.push(`${String(key)} 不一致：${a} vs ${b}`);
  };
  cmp('grossUntaxed', calc.grossUntaxed, again.grossUntaxed);
  cmp('discountAmount', calc.discountAmount, again.discountAmount);
  cmp('netUntaxed', calc.netUntaxed, again.netUntaxed);
  cmp('taxAmount', calc.taxAmount, again.taxAmount);
  cmp('grandTotal', calc.grandTotal, again.grandTotal);
  cmp('annualInkCost', calc.annualInkCost, again.annualInkCost);
  cmp('tcoTotal', calc.tcoTotal, again.tcoTotal);
  return { ok: reasons.length === 0, reasons };
}
