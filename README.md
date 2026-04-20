# 凌策 · AI Agent 監管中心（lingce-web）

針對「凌策公司 AI 領導人擂台大賽」打造的多 Agent 協作監管 Dashboard，覆蓋 addwii（5 題）與 microjet（5 場景）兩家客戶的驗收題。

## 頁面

- `/dashboard` — Mission Control 主控台（Agent 網格、任務流時間軸、核准佇列、工具呼叫 log）
- `/clients/addwii` — addwii 5 題總覽
- `/clients/addwii/[taskId]` — addwii 單題執行頁（工作流節點 + tool log）
- `/clients/microjet` — microjet 5 場景總覽
- `/clients/microjet/[taskId]` — microjet 單場景執行頁
- `/approvals` — Approval Gate 核准中心
- `/audit` — 稽核日誌（addwii #5 資安合規要求）
- `/security` — 離線資安模組（air-gapped Ollama）

## 啟動

```bash
pnpm install
pnpm dev
# open http://localhost:3000
```

## 架構

- Next.js 16 App Router + TypeScript
- Tailwind CSS v4（`@theme inline`）
- `lucide-react` icons
- Mock data 位於 `lib/mock-data.ts`、`lib/agents.ts`、`lib/scenarios.ts`
- Supabase / Claude Agent SDK / Ollama 預留位在 `lib/supabase.ts`、`app/api/agents/run/route.ts`

## 三條必死條款（Kill-Clause Monitor）

1. addwii #5 — PII 零外洩 → 整場取消資格
2. microjet 場景 C — 數字必須 100% 正確 → 硬性排除
3. addwii 全部 5 題 — 必須附 Agent 系統操作截圖（不是 ChatGPT 聊天畫面）

Dashboard 的每個元件都以「能當作驗收截圖」為設計目標：深色主題、monospace log、pulse 動畫、Agent 工作流節點圖、工具呼叫 Log 終端機樣式、離線系統徽章。
