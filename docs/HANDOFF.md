# us-ss-breakeven 接手紀錄

## 目標與使用情境
- 地區分類：**(A) 硬法規／硬格式地區限定 App**，地區代碼 **`US`**（公開清單 `data-region="US"`）。
- 產品定位：大字體、零理專推銷廣告（zero-advisor-spam）的美國社安金請領年齡損益平衡試算工具，比較 **62 歲（減額 -30%）**、**67 歲（FRA 100%）** 與 **70 歲（延遲積分 +24%）** 的累積領取曲線，並支援選配實質投資報酬率（機會成本）與配偶／遺屬保障情境。
- 目前版本：`v004 · Beta`（美式英文 `en-US` 介面；轉正前採單語系例外）。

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
- `v001` 首版（`a8c3efe891afa31014f8347121365eccf597fe14`）建倉並啟用 Pages，`v002`（`68b2fb9`／`b7facff`）補 R105/R154 防護並封存至 `history/v002.html`，`v003`（`58d944d`／`35c5a40`）新增 `?` 內 `Share this app` 按鈕並更新 `history/index.json`。
- 已登記本機 `catalog.local`（`v001` 曾投遞 `directory_queue` `#184`）。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
- 2026-12-29 (v003 本機候選，已併入 v004): T3 wave5 修正 `US-SS-BREAKEVEN-P2-001` 超界停算、`copyViaSelection`、`id="moreApps"`、`--top-gap: 12px` 與 `tools/history.mjs` v002 相容。
- 2027-01-01 (v004): **A 軌 `calculator-kit` v1.1.0 同位取代完成並放行**
  - **基準整合**：將本機 `26892f8`（`docs/LAW-SPEC.md` `R0-VERIFIED`）無衝突 rebase 至 `origin/main` `35c5a40`（`v003`），完整保留 `?` 內 `#helpShareApp`、`history/v002.html`、T3 wave5 全部修復與 `docs/REVIEW.md`；對照矩陣詳見 [MIGRATION-PARITY.md](MIGRATION-PARITY.md)。
  - **引擎換代**：依 `docs/LAW-SPEC.md` 編譯產出 `calc-kit.js`、`calc-descriptor.js`、`tools/calculator-kit/*`（`reviewDue: 2027-01-15` 不順延）、`tools/oracles/index.json`（11 組獨立 Oracle）、`tools/batch-profile.json`、`tools/batch-probes.mjs`（6 項 R230 檢查）；`calc.js` 改由 `CalculatorKit` 精確分數 `factorNum / 3600` 與確定性 DAG 驅動（修正 65/66 歲六位小數截斷至零誤差），保留實質報酬率與配偶／遺屬 U2 擴充與 `us-ss-breakeven.state`／`#pia=` 完整相容。
  - **缺陷修復與視覺精修**：修復 `origin/main` `58d944d` 之 `window.prompt` lint 錯誤（改 `copyViaSelection` + Toast）、白底白字隱形 `.win-badge`（`currentColor` 陷阱）、`normalizeParams` 靜默 `$10` 舍入（改精確至分 `$0.01`）、`#spousePiaInput` 對等嚴格驗證、`button:disabled` 灰階態（`0.45`）、Y 軸整數刻度（`$0..$1M`）、`--c62: #a44f1f`（WCAG AA `5.09:1`）、`.toast-undo` `44px` 熱區、桌機 `1280×800` 零捲軸與手機 `<header>` `48px`。
  - **驗收結果**：
    - `check-law-spec.mjs us-ss-breakeven --require-r0-verified`：PASS（`R0-VERIFIED`）。
    - 三方對拍：1,469 組（1,467 完全吻合、2 組 65/66 歲浮點截斷修正、`0` 未決差異）、11/11 Oracles、3/3 變形測試、4/4 突變攔截、儲存遷移與回退演練 PASS、`#fragment` 相容 PASS。
    - `node --test tools/verify.mjs`：20/20 PASS；`node tools/state-test.mjs`：PASS。
    - `verify-calc-app.mjs us-ss-breakeven --require-law-spec --smoke`：11/11 Oracles、6 項 R230、`stability-lint --strict` 0 error / 0 warn（1 info `scope-unconfirmed`）、`stability-smoke` 8/8 gates PASS。
    - 無頭 Chrome（R221，隔離 Profile，禁下載）：雙端 0 溢位、0 錯誤、0 小按鈕、`file://offline.html` 正常。
    - 獨立評審團 2.1：初評 `89/100`（1 P1 + 2 P2）→ 增量複驗 **`94 / 100`（0 P0 / 0 P1，放行）**。
  - **跨專案提案（`audit.mjs submit`）**：`R337`（#3498：`batch-regression.mjs` comparison probe 支援 `maxBenefit`）、`R338`（#3499：清查 `helpShareApp` `window.prompt` 殘留與 `currentColor` 徽章陷阱）。
  - **後續發布**：`git push origin main` 並執行 `publish-app.mjs us-ss-breakeven --sync --queue` 投遞 `directory-queue`。
