/**
 * 情感分類 + 急迫度 + 工單路由。
 *
 * 供 addwii #2、microjet B、microjet D 使用。
 * 先用規則（關鍵字）分類，取得 fallback；若 Claude 可用則用 Claude 覆寫。
 */

export type Sentiment = 'negative' | 'neutral' | 'positive';
export type Urgency = 'high' | 'medium' | 'low';
export type Route =
  | 'technical'
  | 'customer_service'
  | 'marketing'
  | 'legal'
  | 'sales';

export interface SentimentResult {
  sentiment: Sentiment;
  urgency: Urgency;
  route: Route;
  confidence: number; // 0~1
  reasons: string[];
}

const NEG = [
  '壞',
  '爛',
  '退錢',
  '退款',
  '賠償',
  '沒用',
  '修不好',
  '很差',
  '失望',
  '客訴',
  '垃圾',
  '投訴',
  '爆',
  '故障',
  '慢',
  '不能用',
];
const POS = ['讚', '喜歡', '推薦', '很好', '真好', '超棒', '超讚', '滿意', '方便', '貼心', '速度快', '靜音'];
// 詢問型句式：命中且無強負面 → 強制 neutral（「還好」「請問」「怎麼」類）
const INQUIRY = ['請問', '想問', '想請問', '怎麼', '如何', '多久', '是否', '哪裡', '能否', '可以嗎', '查詢', '保固期', '還好'];
const HIGH_URG = ['小孩', '嬰兒', '孕婦', '老人', '晚上', '立刻', '馬上', '緊急', '冒煙', '起火', '漏電', '健康'];
const MED_URG = ['盡快', '希望', '建議', '想問', '保固', '維修'];

const TECH = ['壞', '修', '故障', '不能用', '錯誤', '閃燈', '停機', '死機', '紙', '墨水', 'E-0'];
const SALES_INTENT = ['購買', '採購', '訂購', '多台', '報價', '提案', '合約'];
const MARKET = ['喜歡', '推薦', '分享', '評論', '社群', '五星', '好評'];
const LEGAL = ['律師', '訴訟', '法院', '爆料', '媒體', '記者', '消保', 'NCC'];

export function classifyByRules(text: string): SentimentResult {
  const lowered = text.toLowerCase();
  const hit = (arr: string[]) => arr.filter((w) => text.includes(w) || lowered.includes(w.toLowerCase()));

  const negHits = hit(NEG);
  const posHits = hit(POS);
  const inquiryHits = hit(INQUIRY);
  const highHits = hit(HIGH_URG);
  const medHits = hit(MED_URG);
  const techHits = hit(TECH);
  const salesHits = hit(SALES_INTENT);
  const marketHits = hit(MARKET);
  const legalHits = hit(LEGAL);

  let sentiment: Sentiment = 'neutral';
  // 詢問句式優先判為中性（除非同時有強烈負面訊號）
  if (inquiryHits.length > 0 && negHits.length === 0) {
    sentiment = 'neutral';
  } else if (negHits.length > posHits.length && negHits.length > 0) {
    sentiment = 'negative';
  } else if (posHits.length > negHits.length && posHits.length > 0) {
    sentiment = 'positive';
  }

  let urgency: Urgency = 'low';
  if (legalHits.length > 0 || (highHits.length >= 1 && negHits.length >= 1))
    urgency = 'high';
  else if (
    sentiment === 'negative' ||
    medHits.length > 0 ||
    (sentiment === 'neutral' && inquiryHits.length > 0)
  )
    urgency = 'medium';

  let route: Route = 'customer_service';
  if (legalHits.length > 0) route = 'legal';
  else if (techHits.length > 0 && sentiment === 'negative') route = 'technical';
  else if (salesHits.length > 0) route = 'sales';
  else if (sentiment === 'positive' && marketHits.length > 0) route = 'marketing';

  const hitCount =
    negHits.length + posHits.length + highHits.length + techHits.length;
  const confidence = Math.min(1, 0.5 + hitCount * 0.1);

  const reasons: string[] = [];
  if (negHits.length) reasons.push(`負面關鍵字：${negHits.slice(0, 3).join('、')}`);
  if (posHits.length) reasons.push(`正面關鍵字：${posHits.slice(0, 3).join('、')}`);
  if (highHits.length) reasons.push(`高急迫關鍵字：${highHits.slice(0, 3).join('、')}`);
  if (techHits.length && route === 'technical')
    reasons.push(`技術問題：${techHits.slice(0, 3).join('、')}`);
  if (inquiryHits.length)
    reasons.push(`詢問句式：${inquiryHits.slice(0, 3).join('、')}`);
  if (legalHits.length) reasons.push(`法遵風險：${legalHits.slice(0, 3).join('、')}`);

  return { sentiment, urgency, route, confidence, reasons };
}

/**
 * 批次分類：每筆都附 id。
 */
export function classifyBatch(
  items: { id: string; text: string }[],
): Record<string, SentimentResult> {
  const out: Record<string, SentimentResult> = {};
  for (const item of items) out[item.id] = classifyByRules(item.text);
  return out;
}
