# 凌策 · AI Agent 監管中心（lingce-web）
線上 demo：https://claude-code-demo-tawny.vercel.app/clients/addwii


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

## 接 Claude API（選配）

系統預設走 fallback（預寫模板），接上 API 後所有 Agent 的敘述會改由 Claude
Opus 4.7 生成；`microjet-C` 提案敘述會額外啟用 adaptive thinking 提升說服力。

1. 取得 API key：<https://console.anthropic.com/settings/keys>
2. 編輯 `.env.local`，填入：

   ```bash
   ANTHROPIC_API_KEY=sk-ant-api03-...
   # 可選：覆寫模型（預設 claude-opus-4-7）
   # ANTHROPIC_MODEL=claude-sonnet-4-6
   ```

3. 停止 dev server（Ctrl+C）後重啟 `pnpm dev`
4. 回 Dashboard：左下 sidebar 的 Claude 狀態徽章會從灰色 `fallback` 轉為綠色
   `LIVE`，並顯示實際模型與延遲（ms）
5. 實時健康檢查：`curl http://localhost:3000/api/claude/health`

跑完 10 題 demo 約花 $0.3–0.8（依是否啟用 thinking），同題重跑成本會因 prompt
cache 命中而降低 ~90%。

## 接 Supabase 持久化（選配）

沒接時所有 task/approval/audit_log 存在 `globalThis` 的 in-memory Map，dev
server 重啟就會重置為 mock seed。接上後會：

1. 啟動時若 DB 有資料 → 覆寫 in-memory（復原上次狀態）
2. 啟動時若 DB 為空 → 把 mock seed 推上去
3. 寫操作（updateTask / upsertApproval / appendAuditLog）同步寫入 DB，
   fire-and-forget，不拖慢 run-engine
4. tool_calls 因量大且為流式 log，**只留記憶體**，不持久化

### 設定步驟

1. 到 <https://supabase.com>  建立新專案，取得：
   - Project URL（`https://xxx.supabase.co`）
   - Anon/Public key（`Settings → API`）
2. 在 Supabase 的 SQL Editor 貼上 `supabase/schema.sql` 全部內容並執行，
   建立 3 張表 + RLS policy
3. 編輯 `.env.local`：

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
   ```

4. 重啟 dev server → Sidebar 底部 Supabase 徽章會從灰色 `in-memory`
   轉為藍色 `LIVE` 並顯示各表的 row 數
5. 健康檢查：`curl http://localhost:3000/api/supabase/health`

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
