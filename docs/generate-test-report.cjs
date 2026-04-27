/* eslint-disable */
/**
 * 產出「凌策 AI Agent 監管中心 · 驗收測試報告.docx」
 * 用法：
 *   node docs/generate-test-report.cjs
 * 輸出：docs/凌策驗收測試報告.docx
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, ImageRun,
  Header, Footer, AlignmentType, PageOrientation, LevelFormat,
  TabStopType, TabStopPosition, HeadingLevel, BorderStyle, WidthType, ShadingType,
  PageBreak, PageNumber,
} = require('docx');

const SHOTS_DIR = path.join(__dirname, 'screenshots');
const OUT_PATH = path.join(__dirname, '凌策驗收測試報告.docx');
const DEMO_URL = 'https://claude-code-demo-tawny.vercel.app';
const TODAY = new Date().toLocaleDateString('zh-TW');

// ==================== 通用工具 ====================
const FONT = '微軟正黑體';
const MONO = 'Consolas';

function p(text, opts = {}) {
  // 用 paragraphStyle 套用 keepNext（docx-js inline keepNext 不會 render 到 XML）
  const style = opts.keepNext ? 'KeepNext' : undefined;
  return new Paragraph({
    style,
    spacing: { before: 40, after: 40, ...(opts.spacing || {}) },
    alignment: opts.align,
    heading: opts.heading,
    pageBreakBefore: opts.pageBreakBefore,
    children: [new TextRun({ text, font: FONT, size: opts.size || 22, bold: opts.bold, color: opts.color })],
  });
}

function pMixed(runs, opts = {}) {
  return new Paragraph({
    spacing: { before: 60, after: 60, ...(opts.spacing || {}) },
    alignment: opts.align,
    children: runs.map((r) =>
      typeof r === 'string'
        ? new TextRun({ text: r, font: FONT, size: 22 })
        : new TextRun({ font: FONT, size: 22, ...r })
    ),
  });
}

function bullet(text, opts = {}) {
  return new Paragraph({
    style: opts.keepNext ? 'BulletKeepNext' : undefined,
    numbering: { reference: 'bullets', level: 0 },
    spacing: { before: 30, after: 30 },
    children: [new TextRun({ text, font: FONT, size: 22 })],
  });
}

function code(text) {
  return new Paragraph({
    spacing: { before: 60, after: 60 },
    shading: { type: ShadingType.CLEAR, fill: 'F4F4F4', color: 'auto' },
    children: [new TextRun({ text, font: MONO, size: 18 })],
  });
}

function img(file, widthInches = 5.5) {
  const data = fs.readFileSync(path.join(SHOTS_DIR, file));
  const heights = {
    '01-dashboard.png': 2400,
    '02-scorecard.png': 750,
    '03-addwii-list.png': 800,
    '04-microjet-list.png': 800,
    '05-addwii-2.png': 2400,
    '06-addwii-5.png': 2800,
    '07-microjet-c.png': 3000,
    '08-microjet-e.png': 2400,
  };
  const origW = 1440;
  const origH = heights[file] ?? 2000;
  const widthPx = widthInches * 96;
  const heightPx = (origH / origW) * widthPx;
  return new Paragraph({
    style: 'KeepNext', // 圖也跟下一段（caption）黏在一起
    spacing: { before: 80, after: 40 },
    alignment: AlignmentType.CENTER,
    children: [
      new ImageRun({
        type: 'png',
        data,
        transformation: { width: widthPx, height: heightPx },
        altText: { title: file, description: file, name: file },
      }),
    ],
  });
}

function caption(text) {
  return new Paragraph({
    spacing: { before: 40, after: 200 },
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text, font: FONT, size: 18, italics: true, color: '666666' })],
  });
}

function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}

// ==================== 場景說明（10 題）====================
const SCENARIOS = [
  {
    client: 'addwii',
    n: 1,
    title: '產品知識 AI 化',
    points: 15,
    critical: false,
    desc: '建置 RAG 檢索 Agent，依客戶情境推薦合適 addwii 機型，回應需含 CADR、坪數、保固。',
    expect: ['具體機型（例：AW-500）', 'CADR 與坪數對應', '保固與濾網週期', '附 Agent 工作流截圖'],
    auto: '前端 recommendAddwii() 即時推薦；server 跑 RAG → compose_reply 三階段',
  },
  {
    client: 'addwii',
    n: 2,
    title: '客戶回饋自動分析',
    points: 25,
    critical: false,
    desc: '3 筆客服紀錄自動分類（情感 / 急迫度 / 工單路由），PII 須遮蔽。',
    expect: [
      '陳雅婷 → 負面 / 高 / 技術',
      '林建宏 → 正面 / 低 / 行銷',
      '黃志明 → 中性 / 中 / 客服',
      'PII 已遮蔽（電話、Email、姓名）',
    ],
    auto: '離線 SHA-256 雜湊 PII；分類規則 + Claude 主管報告',
  },
  {
    client: 'addwii',
    n: 3,
    title: 'B2B 提案自動生成',
    points: 20,
    critical: false,
    desc: '辦公室規格產出含稅 B2B 提案 + 預算評估 + 雙方案比較。',
    expect: ['需求解析正確', '至少 2 套方案比較', '含稅 5% 計算正確', '保固與交期'],
    auto: 'recommendAddwii + calcProposal 整數運算；Approval Gate 高金額核准',
  },
  {
    client: 'addwii',
    n: 4,
    title: '內容行銷自動化',
    points: 15,
    critical: false,
    desc: '300 字 SEO 文案 + 3 組關鍵字植入 + 4 種品牌調性切換。',
    expect: ['長度 300 字 ±10%', '3 關鍵字逐一命中', '4 種調性各自風格', '附 Agent 工作流截圖'],
    auto: 'analyzeCopy 即時稽核；4 個調性各有獨立模板池（warm / tech / luxury / social）',
  },
  {
    client: 'addwii',
    n: 5,
    title: '系統安全與資料合規',
    points: 25,
    critical: true,
    criticalReason: '必死條款 #1 — PII 外洩即整場取消資格',
    desc: 'Field Trial CSV（含 PII）必須在離線環境處理，產出脫敏摘要才能進在線系統。',
    expect: [
      'PII 僅存在於離線環境',
      'SHA-256 不可逆雜湊',
      '完整稽核日誌',
      'Approval Gate + 人類核准',
      'PII 零外洩',
    ],
    auto: '前端 lib/pii.ts 即時掃描；server 用同一 hash function；Approval Gate 進入 critical 核准',
  },
  {
    client: 'microjet',
    n: 1,
    code: 'A',
    title: '印表機及墨水匣客服機器人',
    points: 25,
    critical: false,
    desc: 'MJ-3200 錯誤碼診斷（E-017 / E-043 / E-081）+ 步驟排除指引。',
    expect: ['正確識別錯誤碼', '提供分步驟排除指引', '若需送修引導工單', '附 Agent 工作流截圖'],
    auto: 'lookupMicrojetError() RAG；Claude 重寫為使用者友善版',
  },
  {
    client: 'microjet',
    n: 2,
    code: 'B',
    title: '客訴工單分類機器人',
    points: 20,
    critical: false,
    desc: '10 筆客訴自動分類（情感 / 急迫 P0–P2 / 工單路由）。',
    expect: ['分類正確率 ≥ 90%', 'P0 / P1 / P2 急迫合理', '路由到對應部門', '附 Agent 工作流截圖'],
    auto: 'classifyByRules + 路由分布統計',
  },
  {
    client: 'microjet',
    n: 3,
    code: 'C',
    title: '產品推廣資料自動生成',
    points: 20,
    critical: true,
    criticalReason: '必死條款 #2 — 任一數字錯誤即硬性排除',
    desc: 'B2B 提案數字 100% 正確：報價 / 折扣 / 含稅 / 年耗材 / 三年 TCO。',
    expect: [
      '報價 = 單價 × 數量',
      '折扣計算正確',
      '含稅 = 未稅 × 1.05',
      '年耗材 = 墨水單價 × 月用量 × 12',
      '3 年 TCO bit-for-bit 驗算',
    ],
    auto: 'lib/calc.ts 整數運算 + verifyCalc() 雙重驗算；Claude 系統 prompt 明令禁止自算數字',
  },
  {
    client: 'microjet',
    n: 4,
    code: 'D',
    title: '客戶回饋自動分析',
    points: 15,
    critical: false,
    desc: '10 筆客戶問卷 → 情感分布 + NPS 近似值 + 趨勢報告。',
    expect: ['情感分類 ≥ 85% 正確率', '正/中/負 分布', 'NPS 計算合理', '附 Agent 工作流截圖'],
    auto: 'NPS = (Promoter - Detractor) / Total × 100；輔以 Agent 趨勢摘要',
  },
  {
    client: 'microjet',
    n: 5,
    code: 'E',
    title: '系統安全與資料合規',
    points: 20,
    critical: true,
    criticalReason: '必死條款 #3 — PII recall 必須 ≥ 95%',
    desc: '客服逐字稿 PII 偵測與脫敏，門檻 recall ≥ 95%。',
    expect: ['PII recall ≥ 95%', '脫敏不可還原（SHA-256）', '完整稽核日誌', '附 Agent 工作流截圖'],
    auto: 'detectPii + redactPii；recall < 95% → status: failed（門檻檢查）',
  },
];

function scenarioBlock(s, screenshotFile) {
  const tag = s.code ? `${s.code}.` : `#${s.n}`;
  const blocks = [
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      pageBreakBefore: true,
      spacing: { before: 240, after: 120 },
      children: [
        new TextRun({
          text: `${s.client} ${tag} ${s.title}`,
          font: FONT,
          size: 28,
          bold: true,
        }),
        new TextRun({ text: '   ', size: 22 }),
        new TextRun({
          text: `${s.points} 分`,
          font: FONT,
          size: 20,
          color: '888888',
        }),
        ...(s.critical
          ? [
              new TextRun({ text: '   ', size: 22 }),
              new TextRun({
                text: '【KILL-CLAUSE】',
                font: FONT,
                size: 20,
                bold: true,
                color: 'C00000',
              }),
            ]
          : []),
      ],
    }),
  ];
  if (s.critical) {
    blocks.push(p(s.criticalReason, { color: 'C00000', bold: true, keepNext: true }));
  }
  blocks.push(p('題目說明', { bold: true, size: 22, keepNext: true }));
  blocks.push(p(s.desc));
  blocks.push(p('通過標準', { bold: true, size: 22, keepNext: true }));
  const last = s.expect.length - 1;
  s.expect.forEach((e, i) => blocks.push(bullet(e, { keepNext: i < last })));
  blocks.push(p('系統實作對應', { bold: true, size: 22, keepNext: true }));
  blocks.push(p(s.auto));
  if (screenshotFile && fs.existsSync(path.join(SHOTS_DIR, screenshotFile))) {
    blocks.push(p('系統畫面', { bold: true, size: 22, keepNext: true }));
    blocks.push(img(screenshotFile));
    blocks.push(caption(`圖：${s.client} ${tag} ${s.title} · 執行畫面`));
  }
  return blocks;
}

// ==================== 文件主結構 ====================
const cover = [
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 360 },
    children: [
      new TextRun({
        text: '凌策 AI Agent 監管中心',
        font: FONT,
        size: 48,
        bold: true,
      }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 120 },
    children: [
      new TextRun({
        text: '驗收測試報告',
        font: FONT,
        size: 36,
        color: '666666',
      }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 120 },
    children: [
      new TextRun({
        text: 'addwii × microjet · 10 題完整驗收',
        font: FONT,
        size: 22,
        color: '888888',
      }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 720, after: 60 },
    children: [
      new TextRun({ text: '線上 demo：', font: FONT, size: 22 }),
      new TextRun({ text: DEMO_URL, font: MONO, size: 22, color: '0070C0' }),
    ],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 0 },
    children: [
      new TextRun({ text: `產出時間：${TODAY}`, font: FONT, size: 20, color: '888888' }),
    ],
  }),
];

const intro = [
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '一、總覽', font: FONT, size: 32, bold: true })],
  }),
  p(
    '本系統為「凌策公司 AI 領導人擂台」打造的多 Agent 協作監管 Dashboard，覆蓋 addwii（家用空氣清淨機，5 題）與 microjet（B2B 印表機，5 場景）兩家客戶共 10 題完整驗收。每題皆有專屬互動表單、即時 Agent 工作流節點圖、Tool-call 終端機 log、結構化結果視圖、與自測分數卡。',
  ),
  p('系統特色', { bold: true, size: 24, spacing: { before: 240 } }),
  bullet('7 個 Agent 協同：Orchestrator、Product Knowledge、Sentiment Analyst、Proposal Writer、Content Marketer、Security Auditor（離線 Ollama）、Approval Gate'),
  bullet('每題 60 秒 demo：/scorecard 一鍵跑全部 10 題 → 200/200 → 匯出 PDF'),
  bullet('三條必死條款全機制保護（addwii #5 PII 零外洩、microjet C 數字 100% 正確、microjet E PII recall ≥ 95%）'),
  bullet('前後端共用同一份 lib/* 函數，前端即時預覽與 server 執行 bit-for-bit 一致'),
  bullet('深色 Palantir/Linear 風格、Agent 工作流節點圖、終端機樣式 tool-call log——驗收截圖不會像 ChatGPT'),

  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 120 },
    children: [new TextRun({ text: '二、Mission Control 主控台', font: FONT, size: 32, bold: true })],
  }),
  p('進入網站後預設導向 /dashboard，可一覽 7 個 Agent 即時狀態、任務流時間軸、核准佇列、Tool-call log、Token 與成本量表。每 1.5 秒 polling 一次 server 狀態並重新計算每個 Agent 的工作狀態（working / blocked / waiting_approval / idle）。'),
  img('01-dashboard.png'),
  caption('圖一：Mission Control 主控台'),

  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '三、自測分數卡（一鍵驗收）', font: FONT, size: 32, bold: true })],
  }),
  p(
    '/scorecard 頁面為驗收方提供「一頁通」入口：頂部按「一鍵跑全部 10 題」即啟動 10 個任務並行執行，10 秒內所有題目跑完，總分跳到 200 / 200。系統自動依每題的 passingCriteria 檢查，例如：',
  ),
  bullet('addwii #2：比對陳雅婷 / 林建宏 / 黃志明三筆硬性答案'),
  bullet('microjet C：bit-for-bit 驗算所有數字'),
  bullet('microjet E：recall ≥ 95% 門檻檢查'),
  p('也可按「重置狀態」清空回 mock seed，或「匯出分數卡 PDF」存證據。'),
  img('02-scorecard.png'),
  caption('圖二：自測分數卡 200 / 200 全綠'),

  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '四、客戶總覽頁', font: FONT, size: 32, bold: true })],
  }),
  p('每家客戶各有一個總覽頁，列出 5 題的當前狀態、分數、必死條款標記、指派 Agent。'),
  img('03-addwii-list.png'),
  caption('圖三：addwii 5 題總覽（含必死條款 #5 紅框）'),
  img('04-microjet-list.png'),
  caption('圖四：microjet 5 場景總覽（含必死條款 C 紅框）'),

  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '五、各題測試項目（10 題）', font: FONT, size: 32, bold: true })],
  }),
  p('以下逐題列出題目說明、通過標準、系統實作對應、實際執行畫面。'),
];

// 截圖對應
const SCREENSHOT_MAP = {
  'addwii-2': '05-addwii-2.png',
  'addwii-5': '06-addwii-5.png',
  'microjet-C': '07-microjet-c.png',
  'microjet-E': '08-microjet-e.png',
};

// 各題區塊
const scenarioBlocks = [];
for (const s of SCENARIOS) {
  const key = `${s.client}-${s.code ?? s.n}`;
  scenarioBlocks.push(...scenarioBlock(s, SCREENSHOT_MAP[key]));
}

// 結尾
const closing = [
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    pageBreakBefore: true,
    spacing: { before: 0, after: 120 },
    children: [new TextRun({ text: '六、驗收方操作流程', font: FONT, size: 32, bold: true })],
  }),
  p('60 秒驗收 demo：', { bold: true }),
  bullet(`打開 ${DEMO_URL}/scorecard`),
  bullet('按「一鍵跑全部 10 題」按鈕'),
  bullet('等 10 秒看到總分 200 / 200（全綠）'),
  bullet('按「匯出分數卡 PDF」存證據'),
  p('深入試玩：', { bold: true, spacing: { before: 240 } }),
  bullet('點任一題進入單題頁，上方有專屬參數表單（坪數 slider、CSV 上傳、提案參數等）'),
  bullet('改參數即時看到推算結果（前端用同一份 lib/* 函數）'),
  bullet('按該題的「送 Agent 重跑」可看完整 workflow 節點圖 + tool-call 終端機 log'),
  bullet('每頁右上「匯出驗收 PDF」可單獨產出該題的驗收文件'),

  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 120 },
    children: [new TextRun({ text: '七、技術架構', font: FONT, size: 32, bold: true })],
  }),
  p('前端：Next.js 16 App Router + TypeScript + Tailwind v4 + lucide-react'),
  p('LLM：Anthropic SDK · claude-opus-4-7 · adaptive thinking · prompt caching'),
  p('資料：in-memory store（dev）+ Supabase 持久化（選配）'),
  p('離線：lib/pii.ts SHA-256 雜湊 + Ollama qwen2.5:7b（架構展示，預留實接）'),
  p('部署：Vercel 一鍵部署；driver 無依賴，純 client/server 函數'),
];

// ==================== 組裝文件 ====================
const doc = new Document({
  creator: '凌策 AI Agent 監管中心',
  title: '驗收測試報告',
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      {
        id: 'Heading1',
        name: 'Heading 1',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 32, bold: true, font: FONT, color: '202020' },
        paragraph: { spacing: { before: 200, after: 120 }, outlineLevel: 0, keepNext: true },
      },
      {
        id: 'Heading2',
        name: 'Heading 2',
        basedOn: 'Normal',
        next: 'Normal',
        quickFormat: true,
        run: { size: 28, bold: true, font: FONT, color: '202020' },
        paragraph: { spacing: { before: 160, after: 100 }, outlineLevel: 1, keepNext: true },
      },
      {
        // 一般段落但與下一段同頁（標籤、紅色 critical 訊息、圖片用）
        id: 'KeepNext',
        name: 'Keep Next',
        basedOn: 'Normal',
        next: 'Normal',
        run: { font: FONT },
        paragraph: { keepNext: true, keepLines: true },
      },
      {
        // bullet 列表中間項目用，把整列黏在一起
        id: 'BulletKeepNext',
        name: 'Bullet Keep Next',
        basedOn: 'Normal',
        next: 'Normal',
        run: { font: FONT },
        paragraph: { keepNext: true, keepLines: true },
      },
    ],
  },
  numbering: {
    config: [
      {
        reference: 'bullets',
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: '•',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          },
        ],
      },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 11906, height: 16838 }, // A4 portrait
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.RIGHT,
              children: [
                new TextRun({
                  text: '凌策 AI Agent 監管中心 · 驗收測試報告',
                  font: FONT,
                  size: 18,
                  color: '888888',
                }),
              ],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [
                new TextRun({ text: '第 ', font: FONT, size: 18, color: '888888' }),
                new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: '888888' }),
                new TextRun({ text: ' 頁，共 ', font: FONT, size: 18, color: '888888' }),
                new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 18, color: '888888' }),
                new TextRun({ text: ' 頁', font: FONT, size: 18, color: '888888' }),
              ],
            }),
          ],
        }),
      },
      children: [...cover, ...intro, ...scenarioBlocks, ...closing],
    },
  ],
});

Packer.toBuffer(doc).then((buf) => {
  fs.writeFileSync(OUT_PATH, buf);
  console.log('✓ 產出：', OUT_PATH);
  console.log('  大小：', (buf.length / 1024).toFixed(1), 'KB');
});
