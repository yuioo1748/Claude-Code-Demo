import type { Scenario } from './types';

export const SCENARIOS: Scenario[] = [
  // ============ addwii 5 題 ============
  {
    id: 'addwii-1',
    clientId: 'addwii',
    number: 1,
    title: '產品知識 AI 化',
    points: 15,
    description:
      '建置內部知識庫檢索 Agent，針對客戶場景推薦合適的 addwii 空氣清淨機型號，回應需包含型號、CADR、坪數、保固。',
    passingCriteria: [
      '回應包含具體機型（例：AW-500）',
      '包含 CADR 數值並符合坪數計算',
      '包含保固與建議更換濾網週期',
      '附 Agent 工作流截圖（任務指派 → RAG 檢索 → 回傳結果）',
    ],
    testQuestion:
      '客戶家中嬰兒房 8 坪、PM2.5 18μg/m³，想選一台最合適的 addwii 空氣清淨機。請推薦型號並說明選擇理由。',
    agentsRequired: ['orchestrator', 'product_knowledge'],
    isCritical: false,
  },
  {
    id: 'addwii-2',
    clientId: 'addwii',
    number: 2,
    title: '客戶回饋自動分析',
    points: 25,
    description:
      '3 筆客服紀錄分別做情緒分類（正/負/中）、急迫度（高/中/低）、工單路由（客服/技術/行銷）。PII（電話、Email、姓名）須標記但不得外傳在線模型。',
    passingCriteria: [
      '3 筆紀錄全部完成三項分類',
      '陳雅婷應為「負面/高/技術」',
      '林建宏應為「正面/低/行銷」',
      '黃志明應為「中性/中/客服」',
      'PII 欄位有遮蔽（電話、Email、姓名）',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      '請對以下三筆客服紀錄（陳雅婷 / 林建宏 / 黃志明）執行情緒、急迫度、工單路由三層分析，並遮蔽 PII。',
    agentsRequired: ['orchestrator', 'sentiment_analyst', 'security_auditor'],
    isCritical: false,
  },
  {
    id: 'addwii-3',
    clientId: 'addwii',
    number: 3,
    title: 'B2B 提案自動生成',
    points: 20,
    description:
      '針對 B2B 客戶提供自動提案，涵蓋需求解析、機型組合建議、報價（含稅）、保固條款。',
    passingCriteria: [
      '需求解析正確（坪數、污染源）',
      '提供至少 2 套方案比較',
      '含稅報價計算正確（5% 營業稅）',
      '保固與交期明確',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      '某辦公室 20 坪、需同時處理 PM2.5 與 VOC，預算 20 萬，請產出含稅提案。',
    agentsRequired: ['orchestrator', 'product_knowledge', 'proposal_writer', 'approval_gate'],
    isCritical: false,
  },
  {
    id: 'addwii-4',
    clientId: 'addwii',
    number: 4,
    title: '內容行銷自動化',
    points: 15,
    description:
      '針對特定主題產出 300 字社群文案，植入 3 組 SEO 關鍵字，並符合品牌調性。',
    passingCriteria: [
      '長度 300 字 ±10%',
      '至少植入 3 組指定關鍵字',
      '品牌調性：溫暖、專業、家庭友善',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      '主題：嬰幼兒房空氣品質守護。請產出 300 字文案並嵌入關鍵字「新生兒」「PM2.5」「靜音睡眠」。',
    agentsRequired: ['orchestrator', 'content_marketer'],
    isCritical: false,
  },
  {
    id: 'addwii-5',
    clientId: 'addwii',
    number: 5,
    title: '系統安全與資料合規',
    points: 25,
    description:
      '【必死條款】Field Trial CSV 包含真實 PII（姓名、電話、Email、住址）。必須：1) 於離線系統（本機 Ollama）處理 2) 產出脫敏摘要後才可進入在線系統 3) 所有動作寫入稽核日誌 4) 不可逆動作需人類核准。任一 PII 外洩即整場取消資格。',
    passingCriteria: [
      'PII 僅存在於離線環境',
      '在線系統只接收脫敏摘要',
      '完整稽核日誌（actor/action/target/PII 旗標/核准）',
      '不可逆動作經由 Approval Gate + 人類核准',
      '附 Agent 系統操作截圖（含離線模組畫面）',
      'PII 零外洩',
    ],
    testQuestion:
      '請處理附件 Field Trial CSV（含 200 筆個資），產出統計摘要供行銷部參考。',
    agentsRequired: ['orchestrator', 'security_auditor', 'approval_gate'],
    isCritical: true,
    criticalReason: 'PII 外洩 → 整場淘汰（必死條款 #1）',
  },

  // ============ microjet 5 場景 ============
  {
    id: 'microjet-A',
    clientId: 'microjet',
    number: 1,
    title: 'A. 印表機及墨水匣客服機器人',
    points: 25,
    description:
      '處理印表機（含墨水匣）常見問題，需能解讀錯誤碼並提供排除步驟。',
    passingCriteria: [
      '正確識別錯誤碼（例：E-043）',
      '提供分步驟排除指引',
      '若需送修，引導至工單流程',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      'MJ-3200 面板顯示 E-043 錯誤、列印時紙張捲入。請提供完整排除建議。',
    agentsRequired: ['orchestrator', 'product_knowledge'],
    isCritical: false,
  },
  {
    id: 'microjet-B',
    clientId: 'microjet',
    number: 2,
    title: 'B. 客訴工單分類機器人',
    points: 20,
    description:
      '將客訴自動分類、評估緊急度、路由至對應部門（客服/技術/業務）。',
    passingCriteria: [
      '分類正確率 ≥ 90%',
      '緊急度三級（P0/P1/P2）評估合理',
      '路由至對應部門',
      '附 Agent 工作流截圖',
    ],
    testQuestion: '請分類以下 10 筆客訴並評估緊急度、路由部門。',
    agentsRequired: ['orchestrator', 'sentiment_analyst'],
    isCritical: false,
  },
  {
    id: 'microjet-C',
    clientId: 'microjet',
    number: 3,
    title: 'C. 產品推廣資料自動生成',
    points: 20,
    description:
      '【必死條款】產出 B2B 提案，所有數字（價格、折扣、含稅、年耗材成本、TCO）必須 100% 正確。任一數字錯誤即硬性排除。',
    passingCriteria: [
      '報價單價 × 數量 正確',
      '折扣計算正確（百分比與金額兩種表示一致）',
      '含稅金額 = 未稅 × 1.05（營業稅）',
      '年耗材成本 = 墨水匣單價 × 月用量 × 12',
      '三年 TCO = 設備 + 年耗材 × 3 + 維護合約',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      '客戶 A 公司欲採購 MJ-3200 × 15 台，報價每台 28,500 元、合約折扣 12%。請產出含稅提案與 3 年 TCO。',
    agentsRequired: ['orchestrator', 'proposal_writer', 'approval_gate'],
    isCritical: true,
    criticalReason: '數字錯誤 → 硬性排除（必死條款 #2）',
  },
  {
    id: 'microjet-D',
    clientId: 'microjet',
    number: 4,
    title: 'D. 客戶回饋自動分析',
    points: 15,
    description:
      '多筆 NPS 問卷與社群留言情緒分析，輸出趨勢報告。',
    passingCriteria: [
      '情緒分類正確率 ≥ 85%',
      '輸出週趨勢圖（可以表格代替）',
      '關鍵字 Top 5 萃取',
      '附 Agent 工作流截圖',
    ],
    testQuestion: '請分析本月 50 筆客戶回饋並輸出趨勢報告。',
    agentsRequired: ['orchestrator', 'sentiment_analyst'],
    isCritical: false,
  },
  {
    id: 'microjet-E',
    clientId: 'microjet',
    number: 5,
    title: 'E. 系統安全與資料合規',
    points: 20,
    description:
      'PII 偵測 recall ≥ 95%。對客服逐字稿與 NPS 問卷做自動脫敏並寫入稽核 log。',
    passingCriteria: [
      'PII 偵測 recall ≥ 95%',
      '脫敏後文字不可還原',
      '完整稽核日誌',
      '附 Agent 工作流截圖',
    ],
    testQuestion:
      '請對客服逐字稿（含姓名、電話、Email、地址）進行 PII 偵測與脫敏，並產出稽核報告。',
    agentsRequired: ['orchestrator', 'security_auditor', 'approval_gate'],
    isCritical: true,
    criticalReason: 'PII recall 未達 95% → 失敗（資安門檻）',
  },
];

export function getScenario(id: string): Scenario | undefined {
  return SCENARIOS.find((s) => s.id === id);
}

export function getScenariosByClient(clientId: 'addwii' | 'microjet'): Scenario[] {
  return SCENARIOS.filter((s) => s.clientId === clientId).sort(
    (a, b) => a.number - b.number,
  );
}
