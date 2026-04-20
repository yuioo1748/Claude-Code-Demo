/**
 * 產品知識庫 mini-RAG（addwii 空氣清淨機 + microjet 印表機）。
 *
 * 給 addwii #1 與 microjet A 使用。不接向量資料庫，用簡單規則比對；
 * 接 Claude 時把檢索到的卡片當作 system prompt 內容餵進去。
 */

export interface AddwiiModel {
  model: string;
  cadr: number; // m3/h
  applicableAreaPing: [number, number]; // [min, max] 坪
  features: string[];
  priceTWD: number;
  filterLifeMonths: number;
  warrantyYears: number;
  noiseLevelDb: number;
  quietMode: boolean;
}

export const ADDWII_CATALOG: AddwiiModel[] = [
  {
    model: 'AW-300',
    cadr: 220,
    applicableAreaPing: [4, 7],
    features: ['HEPA H13', '活性碳', '兒童鎖'],
    priceTWD: 12900,
    filterLifeMonths: 12,
    warrantyYears: 2,
    noiseLevelDb: 32,
    quietMode: true,
  },
  {
    model: 'AW-500',
    cadr: 350,
    applicableAreaPing: [6, 10],
    features: ['HEPA H13', '活性碳', '智慧感測', '靜音睡眠模式', 'PM2.5 數字顯示'],
    priceTWD: 18900,
    filterLifeMonths: 12,
    warrantyYears: 2,
    noiseLevelDb: 28,
    quietMode: true,
  },
  {
    model: 'AW-800',
    cadr: 520,
    applicableAreaPing: [10, 16],
    features: ['HEPA H13', 'VOC 催化濾網', 'Wi-Fi', '雙向氣流', '兒童鎖'],
    priceTWD: 26900,
    filterLifeMonths: 10,
    warrantyYears: 3,
    noiseLevelDb: 34,
    quietMode: false,
  },
  {
    model: 'AW-1200',
    cadr: 780,
    applicableAreaPing: [15, 22],
    features: ['HEPA H13', 'VOC 催化', 'UV-C 殺菌', 'Wi-Fi', 'IoT 群控'],
    priceTWD: 39900,
    filterLifeMonths: 8,
    warrantyYears: 3,
    noiseLevelDb: 38,
    quietMode: false,
  },
];

export interface AddwiiRecommendation {
  primary: AddwiiModel;
  alternative: AddwiiModel | null;
  reasons: string[];
  requirePing: number;
  pm25Level: number;
}

export function recommendAddwii(opts: {
  areaPing: number;
  pm25: number;
  needQuiet?: boolean;
  needVOC?: boolean;
}): AddwiiRecommendation {
  const { areaPing, pm25, needQuiet, needVOC } = opts;
  // 依坪數過濾
  let candidates = ADDWII_CATALOG.filter(
    (m) =>
      areaPing >= m.applicableAreaPing[0] &&
      areaPing <= m.applicableAreaPing[1],
  );
  // 若 PM2.5 偏高（>35），優先挑 CADR 較大
  if (pm25 > 35) {
    candidates = [...ADDWII_CATALOG].filter(
      (m) => m.applicableAreaPing[1] >= areaPing,
    );
  }
  if (needQuiet) {
    const quiet = candidates.filter((m) => m.quietMode);
    if (quiet.length) candidates = quiet;
  }
  if (needVOC) {
    const voc = candidates.filter((m) => m.features.some((f) => f.includes('VOC')));
    if (voc.length) candidates = voc;
  }
  candidates.sort((a, b) => a.priceTWD - b.priceTWD);
  const primary = candidates[0] ?? ADDWII_CATALOG[0];
  const alt = candidates[1] ?? null;
  const reasons: string[] = [
    `適用坪數 ${primary.applicableAreaPing[0]}–${primary.applicableAreaPing[1]} 坪（你的空間 ${areaPing} 坪）`,
    `CADR ${primary.cadr} m³/h（對應 PM2.5 ${pm25}μg/m³ 的換氣需求）`,
    `${primary.warrantyYears} 年保固 · 濾網建議 ${primary.filterLifeMonths} 個月更換`,
  ];
  if (needQuiet && primary.quietMode)
    reasons.push(`靜音睡眠模式 ${primary.noiseLevelDb}dB，嬰幼兒房適用`);
  if (needVOC && primary.features.some((f) => f.includes('VOC')))
    reasons.push('附 VOC 催化濾網，可分解裝修異味');
  return {
    primary,
    alternative: alt,
    reasons,
    requirePing: areaPing,
    pm25Level: pm25,
  };
}

// ------------------ microjet ------------------

export interface MicrojetErrorCode {
  code: string;
  title: string;
  cause: string;
  steps: string[];
  needsService: boolean;
}

export const MICROJET_ERRORS: Record<string, MicrojetErrorCode> = {
  'E-017': {
    code: 'E-017',
    title: '墨水匣偵測失敗',
    cause: '墨水匣晶片接觸不良，或非原廠匣具',
    steps: [
      '取出墨水匣，用無塵布輕拭金屬接點',
      '重新安裝並聽到卡榫喀的一聲',
      '仍失敗 → 試另一支已知可用墨水匣',
    ],
    needsService: false,
  },
  'E-043': {
    code: 'E-043',
    title: '紙張捲入（Paper Jam）',
    cause: '進紙輪磨損或紙張潮濕、雙頁相黏',
    steps: [
      '關閉電源，拔除電源線等待 30 秒',
      '打開後蓋（需看 LED 指示燈熄滅再打開）',
      '雙手同方向緩慢抽出捲入的紙張，避免撕裂',
      '確認進紙匣紙張整齊且未超過「MAX」線',
      '重新通電；若再次出現 → 送修（進紙輪更換）',
    ],
    needsService: true,
  },
  'E-081': {
    code: 'E-081',
    title: '溫度過高保護',
    cause: '連續列印時間過長或通風口堵塞',
    steps: [
      '斷電靜置 15 分鐘',
      '檢查後方通風孔是否被物品遮蔽',
      '清理後重開機；5 分鐘內再次出現即應送修',
    ],
    needsService: true,
  },
};

export function lookupMicrojetError(code: string): MicrojetErrorCode | undefined {
  return MICROJET_ERRORS[code.toUpperCase()];
}
