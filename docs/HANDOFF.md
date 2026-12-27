# us-ss-breakeven 接手紀錄

## 目標與使用情境
- 地區分類：**(A) 硬法規／硬格式地區限定 App**，地區代碼 **`US`**（公開清單 `data-region="US"`）。
- 產品定位：大字體、零理專推銷廣告（zero-advisor-spam）的美國社安金請領年齡損益平衡試算工具，比較 **62 歲（減額 -30%）**、**67 歲（FRA 100%）** 與 **70 歲（延遲積分 +24%）** 的累積領取曲線，並支援選配實質投資報酬率（機會成本）與配偶／遺屬保障情境。
- 目前版本：`v001 · Beta`（美式英文 `en-US` 介面；轉正前採單語系例外）。

## 施工前查核與適用條件
- 查核日期：2026-12-26。
- 已完整對齊 `webapp-kit/AGENTS.md`、`design.md`、`languages.md`、`legal.md`、`publishing.md` 與 `docs/TASTE.md`。
- 裝置優先順序：一般全裝置工具（行動裝置 `390×844` 與桌面 `1280×800` 雙視窗皆可用，無水平溢位、觸控區 ≥ 44×44px）。
- 分享按鈕歸類（R053）：帶參數設定型計算工具，將 **Share scenario** 置於主頁（附可讀結果摘要＋`#pia=...` 雜湊參數，符合 R102）。
- 破壞性操作防護（R099）：**Reset defaults** 後於 Top Layer `#toast`（`popover="manual"`, R098）提供 4.5 秒可點擊 **Undo** 復原。
- 免責聲明：結果區與「？」說明頁皆明確標示 `Local estimate only — not legal, tax, or financial advice.` 與 SSA FRA 67 計算假設。

## 檔案分工與快取／離線機制
- `index.html`、`style.css`、`calc.js`（純計算引擎）、`app.js`、`locales.js`、`site.js`、`download.js`、`versions.js`、`version.js`、`sw.js`、`manifest.webmanifest`。
- `tools/offline.mjs` 產出零外部依賴的 `offline.html`（含 `Ctrl+S`/`⌘S` 下載與 `?app=us-ss-breakeven` 意見入口白名單）。
- `tools/icons.mjs` 產出 180/192/512 自訂曲線交叉圖示。
- 瀏覽器採自動檢查更新；獨立安裝版透過「？」手動「Check for updates and install」更新；離線單檔固定版本不自動更新。

## 共用測試清單與 GitHub 公開目錄
- `tools/directory-names.json` 已填齊 18 語系簡短公開名稱（並註明 US / 美國），通過 `directory-names.mjs` 驗證。
- 公開清單標記：`(A) 硬地區限定`，`data-region="US"`，`Beta` 標籤。

## 測試與驗收紀錄
- `node tools/prepare-preview.mjs`：產出 `v001` 與 `offline.html`（PASS）。
- `node --test tools/verify.mjs`：19/19 tests PASS（含 SSA 減額／延遲積分／投資報酬／配偶遺屬引擎精確度測試與 `directory-names.json` 18 語系檢查）。
- `node tools/state-test.mjs`：PASS（參數邊界夾制、單調遞增不變量、序列化往返）。
- `node ..\webapp-kit\tools\stability-lint.mjs us-ss-breakeven --strict`：PASS（0 error, 0 warn）。
- `node ..\webapp-kit\tools\stability-smoke.mjs us-ss-breakeven`：PASS（5/5 gates）。
- 無頭 Edge CDP 互動與 Hit-Test 實測：桌面 `1280×800` 與手機 `390×844` 皆 0 溢位、18 個可見控件全通過中心點 Hit-Test 且手機按鈕 ≥ 44×44px；完整操作（切換級距、配偶模式、重設＋4.5 秒 Undo、`?` 說明彈窗、`file://offline.html`）0 錯誤通過。
- 待實機項目：iPhone Safari / Android Chrome 主畫面安裝與實體觸控手勢微調（待上線後補測）。

## GitHub 儲存庫與發布狀態
- 儲存庫：`peterkuo/us-ss-breakeven`（公開 `main` 根目錄 GitHub Pages：`https://peterkuo.github.io/us-ss-breakeven/`）。
- 已於 `v001` 首版（commit `a8c3efe891afa31014f8347121365eccf597fe14`）建立公開儲存庫並啟用 Pages，GitHub API 確認 `pages/builds` = `built`、`deployment` = `success`（註：本機環境直連 `*.github.io` 逾時，故線上 HTTP 實測待外部網路／實機開站核對）。
- 已登記本機 `catalog.local` 並透過 `publish-app.mjs us-ss-breakeven --publish --queue` 送入 `webApps` 公關佇列（`directory_queue` 編號 `#184`，`status: pending`，待 `webApps` 專屬窗口執行 `flush` 合併收錄，標記 `data-region="US"` 與 `Beta`）。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
