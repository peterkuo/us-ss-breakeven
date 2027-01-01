# us-ss-breakeven 同位取代對照矩陣（Parity Matrix）

- **專案**：`us-ss-breakeven`（`US` 硬法規地區限定，Beta `en-US`）
- **法規書依據**：[LAW-SPEC.md](LAW-SPEC.md)（`R0-VERIFIED`，2026-01-01～2026-12-31，`reviewDue: 2027-01-15`，S1/S2 官方 SSA 連結）
- **基準封存**：
  - 線上遠端基準：`origin/main` `35c5a40`（`v003`，含 `58d944d` `?` 內 `Share this app` 按鈕與 `history/v002.html`）
  - 本機法規基準：`4a10d1f`（由 `26892f8` rebase 至 `origin/main`，新增 `docs/LAW-SPEC.md`）
  - 本機未提交候選：T3 wave5（`#piaInput` `$500–5500` 超界攔截 `US-SS-BREAKEVEN-P2-001`、`copyViaSelection`、`id="moreApps"`、手機 `--top-gap: 12px`、`tools/history.mjs` v002 相容、`docs/REVIEW.md`）

| # | 功能 / 賣點 / 定案 | 來源依據 | 換代狀態 | 說明 |
|---|---|---|---|---|
| 1 | SSA FRA 67 減額與延遲積分係數（62..70 歲，62→70%、64→80%、67→100%、70→124%） | `LAW-SPEC.md` S1/S2 | `corrected` | 改由 `calculator-kit` BigInt 精確分數 `factorNum / 3600` 驅動；修正 65/66 歲原 `calc.js` 六位小數截斷（`13/15`、`14/15` 精確值，與舊版誤差 `< 1e-6`） |
| 2 | 62 / 67 / 70 歲月領金額（USD `HALF_UP` 至分） | `LAW-SPEC.md` | `preserved` | 由 `calc-kit.js` + `calc-descriptor.js` 確定性 DAG 計算 |
| 3 | 名目損益平衡交叉月數／歲數（67 vs 62 = 140 個月 / 78.67 歲；67 vs 70 = 150 個月 / 82.50 歲；62 vs 70 = 80.37 歲） | `LAW-SPEC.md` Case 5 | `preserved` | 名目核心由 DAG 產出；曲線連續線性插值維持 U2 模擬精度 |
| 4 | 名目最佳請領年齡與少領機會成本比較（75→62、80→67、88→70） | 既有 `calc.js` | `improved` | 新增 `compare.cost` 機會成本缺口比較（缺口 0 者即最高累積給付） |
| 5 | 實質投資報酬率（`0..8%`、步進 `0.5%`、月複利） | `KNOWLEDGE.md` | `preserved` | 既有 U2 擴充保留於 `calc.js`，底層月領與係數改取自 `calculator-kit` |
| 6 | 配偶 50% 補差與遺屬 100% 保障（含主申領人 67～70 歲間身故已累積延遲積分規則） | `KNOWLEDGE.md` 第二層 | `preserved` | 既有 U2 擴充保留於 `calc.js`，係數改取自 `calculator-kit` 精確值 |
| 7 | 互動 SVG 三色虛實線累積曲線（拖曳、點擊、鍵盤方向鍵/Home/End、目標線與交叉點） | `docs/REVIEW.md`（93/100） | `preserved` | 零視覺退步，完整保留無印大字體紙墨美學與 `tabular-nums` |
| 8 | 預設金額／報酬率膠囊與壽命步進器（`−`/`+`） | 既有 UI | `preserved` | 點擊 preset/reset 時同步清除 `#piaInput` 超界警告狀態 |
| 9 | `#piaInput` `$500–$5,500` 與 `#spousePiaInput` `$0–$5,000` 嚴格驗證停算 | T3 wave5 + 評審團 2.1 R1 | `corrected` | 改用 `CalculatorKit.parseStrictInputNumber`（修正 `replace(',', '.')` 誤將 `2,500` 判為 `2.5`）；移除 `normalizeParams` 靜默 `$10` 舍入改為精確至分（`$0.01`）；`button:disabled` 補齊灰階禁用態；雙欄皆支援 `#entryHint`/`#spouseEntryHint` 紅字警示並收合 `.results-col` |
| 10 | 主頁 `Share scenario`（R053 + R102 可讀摘要 + `#pia=...`）與剪貼簿備援 | `HANDOFF.md` + T3 wave5 | `preserved` | 保留 `copyViaSelection` 備援；`descriptor.json` 維持 `privacy.share: "none"` default-deny |
| 11 | `Reset defaults` + 4.5 秒可點擊 `Undo` Toast（`popover="manual"`, R098/R099） | `HANDOFF.md` | `preserved` | 不變 |
| 12 | `?` 說明彈窗（`#helpShareApp`、`#feedback`、`#moreApps`、`#update`、`#offline`、`#versions` 含 v001+v002、SSA 法規視窗與免責聲明） | `origin/main` `58d944d` / `35c5a40` + 本機 v003 | `improved` | 併入 `origin/main` 的 `Share this app` 與 `history/v002.html`，補上 `LAW_META` 2026 法規視窗與覆核日顯示（`2027-01-15`，不擅自順延） |
| 13 | 儲存鍵 `us-ss-breakeven.state`（`schemaVersion: 1`）與 `#pia=...` 分享連結 | `regional-inventory.json` | `preserved` | 原鍵無損讀寫、相容 `history.mjs` 封存隔離；完成舊→新→改→退回舊→再升新回退演練 |
| 14 | 手機安全區 `--top-gap: 12px` 與 R105/R154 CSS 防護 | v002 + T3 wave5 | `preserved` | 保留 `style.css` 全數防護 |
| 15 | `tools/history.mjs` v002 無 `id="moreApps"` 相容與 `tools/verify.mjs` `id="moreApps"` 驗證 | T3 wave5 | `preserved` | 併入並通過全部歷史封存檢查 |
| 16 | 離線單檔 `offline.html` 與 Service Worker `sw.js` | `verify.mjs` | `preserved` | 納管 `./calc-kit.js`、`./calc-descriptor.js` 並重建一致 |
