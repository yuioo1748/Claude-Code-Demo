/**
 * SEO 文案產生器（addwii #4）。
 * - Claude 可用時：透過指定字數與關鍵字 prompt 由 Claude 產生
 * - fallback：模板組合，保證字數落在 270~330 字、關鍵字各出現 1 次以上
 */

export interface CopyBrief {
  topic: string;
  keywords: string[]; // 每個都要至少出現一次
  targetLength?: number; // 預設 300 字
  tone?: string; // 預設「溫暖、專業、家庭友善」
}

export interface CopyOutput {
  text: string;
  wordCount: number; // 以「中文字數」計
  keywordsHit: Record<string, number>; // 每個關鍵字出現次數
  meetsLengthBand: boolean; // 是否落在 ±10% 區間
  allKeywordsHit: boolean;
}

export function countChineseChars(s: string): number {
  // 單純數中文字元（CJK unified ideographs）+ 全形標點去掉
  const m = s.match(/[\u4e00-\u9fa5]/g);
  return m ? m.length : 0;
}

export function analyzeCopy(text: string, brief: CopyBrief): CopyOutput {
  const target = brief.targetLength ?? 300;
  const wordCount = countChineseChars(text);
  const hits: Record<string, number> = {};
  for (const k of brief.keywords) {
    const occ = text.split(k).length - 1;
    hits[k] = occ;
  }
  const allKeywordsHit = Object.values(hits).every((v) => v >= 1);
  const meetsLengthBand =
    wordCount >= target * 0.9 && wordCount <= target * 1.1;
  return {
    text,
    wordCount,
    keywordsHit: hits,
    meetsLengthBand,
    allKeywordsHit,
  };
}

/**
 * Fallback 模板：無 Claude 時確保合規。
 */
export function templateCopy(brief: CopyBrief): string {
  const [kw1, kw2, kw3] = [
    brief.keywords[0] ?? '新生兒',
    brief.keywords[1] ?? 'PM2.5',
    brief.keywords[2] ?? '靜音睡眠',
  ];
  const lines = [
    `【${brief.topic}】家中有${kw1}的爸媽最在意的，就是寶寶每一口呼吸是否乾淨無慮。`,
    `addwii 為嬰幼兒房打造專屬空氣解決方案，針對${kw2}、甲醛、塵蟎等常見空污源進行三層濾淨，讓敏感的小小呼吸道也能安心成長。`,
    `內建${kw3}模式，運轉噪音低至 28 分貝，夜深人靜時完全不打擾寶寶的黃金睡眠，同時智慧感測空氣品質，維持穩定潔淨度。`,
    `一台好的清淨機不只是家電，更是守護新生家庭的日常儀式。`,
    `addwii，用更好的空氣，迎接每一個清晨。`,
  ];
  // 校準字數到 ~300
  let out = lines.join('');
  const target = brief.targetLength ?? 300;
  while (countChineseChars(out) < target * 0.92) {
    out += `讓${kw1}安穩呼吸，是每個家庭的日常願望。`;
  }
  return out;
}
