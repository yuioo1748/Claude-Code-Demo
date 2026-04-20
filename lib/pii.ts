/**
 * PII 偵測 + 脫敏（addwii #5 / microjet E 核心）。
 *
 * 策略：
 * - 第一道：regex 硬規則（姓名、電話、Email、地址、身分證）
 * - 脫敏使用 SHA-256 hash 前 8 碼（不可逆）
 * - 於「離線模擬」環境執行：產出結果 + 稽核 log，而不會觸網
 */

import { createHash } from 'node:crypto';

export type PiiKind =
  | 'phone_tw'
  | 'email'
  | 'id_card_tw'
  | 'name_zh'
  | 'address_tw'
  | 'credit_card';

export interface PiiHit {
  kind: PiiKind;
  original: string;
  masked: string;
  start: number;
  end: number;
}

// 正規表示式組
const RE = {
  phone_tw: /09\d{2}[-\s]?\d{3}[-\s]?\d{3}\b/g,
  email: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  id_card_tw: /\b[A-Z][12]\d{8}\b/g,
  // 中文姓名：姓氏常見字 + 2~3 字名，非窮舉但可覆蓋常見樣本
  name_zh:
    /(?:陳|林|黃|張|李|王|吳|劉|蔡|楊|許|鄭|謝|郭|洪|邱|曾|廖|賴|徐|周|葉|蘇|莊|江|呂|何|蕭|羅|高)[\u4e00-\u9fa5]{1,2}/g,
  address_tw:
    /(?:台北|臺北|新北|桃園|台中|臺中|台南|臺南|高雄|基隆|新竹|嘉義|宜蘭|花蓮|台東|臺東|屏東|雲林|彰化|南投|苗栗)(?:市|縣)?[\u4e00-\u9fa5A-Za-z0-9]{0,20}(?:區|鄉|鎮|市)?[\u4e00-\u9fa5A-Za-z0-9]{0,20}(?:路|街|大道)[\u4e00-\u9fa5A-Za-z0-9]{0,30}號?/g,
  credit_card: /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g,
} as const;

function maskHash(value: string, kind: PiiKind): string {
  const h = createHash('sha256').update(value).digest('hex').slice(0, 8);
  const tag = {
    phone_tw: 'PHONE',
    email: 'EMAIL',
    id_card_tw: 'ID',
    name_zh: 'NAME',
    address_tw: 'ADDR',
    credit_card: 'CARD',
  }[kind];
  return `[REDACTED:${tag}:${h}]`;
}

export function detectPii(text: string): PiiHit[] {
  const hits: PiiHit[] = [];
  for (const kind of Object.keys(RE) as PiiKind[]) {
    const re = new RegExp(RE[kind].source, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      hits.push({
        kind,
        original: m[0],
        masked: maskHash(m[0], kind),
        start: m.index,
        end: m.index + m[0].length,
      });
    }
  }
  // 依位置排序，避免重疊替換
  return hits.sort((a, b) => a.start - b.start);
}

export function redactPii(text: string): {
  redacted: string;
  hits: PiiHit[];
} {
  const hits = detectPii(text);
  // 由後往前替換，避免 index 錯位
  let out = text;
  for (const hit of [...hits].reverse()) {
    out = out.slice(0, hit.start) + hit.masked + out.slice(hit.end);
  }
  return { redacted: out, hits };
}

/**
 * 摘要統計（脫敏後可以進入在線系統的資訊）
 */
export function summarizePii(hits: PiiHit[]): Record<PiiKind, number> {
  const base: Record<PiiKind, number> = {
    phone_tw: 0,
    email: 0,
    id_card_tw: 0,
    name_zh: 0,
    address_tw: 0,
    credit_card: 0,
  };
  for (const h of hits) base[h.kind]++;
  return base;
}

/**
 * 評估 PII recall（microjet E 門檻：≥ 95%）
 * 真實情境會用 labeled dataset 比對。demo 用固定數字模擬。
 */
export function estimatePiiRecall(hits: PiiHit[], totalExpected: number): number {
  if (totalExpected === 0) return 1;
  return Math.min(1, hits.length / totalExpected);
}
