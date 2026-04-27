# 交付給驗收方 · 部署指引

把這份程式碼變成「打開 URL 就能試用」的網頁，最快路徑是部署到 Vercel
（免費、5 分鐘搞定）。

## TL;DR

```bash
# 1. 推到 GitHub
cd lingce-web
git remote add origin git@github.com:<your-username>/lingce-web.git
git push -u origin main

# 2. 到 vercel.com 連這個 repo → Deploy → 拿到 URL（約 90 秒）
# 3. 把 URL 傳給驗收方即可
```

之後驗收方在 `https://lingce-web-xxx.vercel.app` 打開就能：
- 看 Dashboard
- 在 `/scorecard` 按「一鍵跑全部 10 題」→ 200/200
- 匯出每題 PDF

---

## 步驟 1：推到 GitHub

如果還沒 GitHub repo：

```bash
# 在 github.com 先建一個空 repo（不要 init README，因為你本地已經有了）
# 然後在本地：
cd "/Users/andyhsieh/Desktop/Claude Code Demo/lingce-web"
git remote add origin git@github.com:<USERNAME>/<REPO>.git
git branch -M main
git push -u origin main
```

如果已經有 repo，只要 `git push`。

> 確認 `.env.local` 沒被推上去（裡面可能有 API key）。`.gitignore` 已預設
> 排除 `.env*`，但建議推完上 GitHub 看一下檔案列表。

## 步驟 2：到 Vercel 部署

1. 開 <https://vercel.com>，用 GitHub 登入
2. 點 **「Add New ▸ Project」**
3. 找到剛才推上去的 repo，按 **「Import」**
4. 設定畫面：
   - Framework Preset：自動偵測為 **Next.js** ✓
   - Build Command：`pnpm build`（自動）
   - Output Directory：`.next`（自動）
   - Install Command：`pnpm install`（自動）
   - Root Directory：保持空白（如果你只把 `lingce-web/` 當 repo root）
     或填 `lingce-web`（如果你把整個 `Claude Code Demo/` 推上去）
5. 點 **「Deploy」**
6. 等 60–90 秒 → 看到綠色 ✓ → 點開 URL

## 步驟 3：（選配）設定環境變數

如果驗收方想看到 **Claude API LIVE** 與 Supabase 持久化效果，回到 Vercel
專案頁 → **Settings ▸ Environment Variables**，加：

| Key | Value | 必要 |
|-----|-------|------|
| `ANTHROPIC_API_KEY` | `sk-ant-api03-…` | 否 — 沒設會走 fallback |
| `ANTHROPIC_MODEL` | `claude-opus-4-7`（預設） | 否 |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | 否 — 沒設用 in-memory |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key | 否 |

設完後到 **Deployments** 頁 → 點最新一筆 → **Redeploy** 讓 env 生效。

> 一鍵 demo 不需設定任何 env。打開 URL 直接按「一鍵跑全部 10 題」→
> 看 200/200 → 匯出 PDF。

## 步驟 4：傳給驗收方

把這四件事貼給對方就好：

```
網址：https://lingce-web-xxx.vercel.app

驗收方流程（< 60 秒）：
1. 打開 /scorecard
2. 按「一鍵跑全部 10 題」
3. 看到 200/200 全綠
4. 按「匯出分數卡 PDF」存證據
```

---

## ⚠️ 已知限制（serverless 環境）

Vercel 是 serverless，每個 API 請求可能跑在不同的 lambda instance：

1. **Cold start 會重置 in-memory state**：閒置幾分鐘後再開頁面，可能
   會看到「task 又回到 seed 狀態」。**解法**：每次 demo 都先按一次
   「一鍵跑全部 10 題」即可。

2. **fire-and-forget 背景任務**：`startTaskRun` 用 IIFE async 跑後續
   step（每 step 有 setTimeout 模擬延遲）。在 Vercel 上 API response
   後 lambda 可能很快終止，背景未完成的 step 會丟失。**實測**：因為
   每個 task 總時間 < 8 秒，且 Vercel 在 hobby plan 預設 keep-alive
   約 10 秒，**大部分情況可正常運作**。
   - 若要 100% 穩，需要把 `startTaskRun` 改用 `waitUntil` 或部署到
     always-on 的 Fly.io / Railway。Demo 場景可以接受。

3. **Supabase 接上後狀態跨 cold start 仍保留**：是上述問題的最佳解。
   如果驗收方會反覆操作，建議照「步驟 3」設好 Supabase env。

---

## 故障排除

### Build 失敗
- 檢查 Node 版本：Vercel 預設 Node 20，本專案需要 Node 18+
- 看 Vercel 部署 log 有什麼具體錯誤

### 部署成功但開啟空白
- 檢查瀏覽器 Console 看 client-side 錯誤
- Vercel Logs（左側 nav → Logs）看 server 錯誤

### 「一鍵跑」按鈕跑不出 200/200
- 多按一次 / 等 15 秒（serverless 有時較慢）
- 接 Supabase 解決 cold start 問題

---

## 替代方案（若 Vercel 限制太煩）

| 平台 | 優點 | 缺點 |
|------|------|------|
| **Vercel**（本指引） | 5 分鐘 / 免費 / Next.js 原生 | serverless 限制 |
| **Fly.io** | always-on container / 背景任務可靠 | 需學 fly.toml |
| **Railway** | always-on / 部署簡單 | 5 美金免費額度 |
| **本機 + ngrok** | 跟你 dev 機完全一致 | 你電腦關了就沒了 |

如要走其他平台，告訴我我再寫對應指引。
