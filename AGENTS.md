# us-ss-breakeven 專案規則

此為獨立的 GitHub Pages Web App。先讀共用庫 `../webapp-kit/AGENTS.md` 及其共用章節，無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案以繁體中文進行 AI 協作與文件交接。

## 地區分類與專案例外

- **地區類別**：**(A) 硬法規／硬格式地區限定 App**，地區代碼（ISO 3166-1 alpha-2）：**`US`**（公開清單須標記 `data-region="US"`）。
- **依據法規／制度**：美國社會安全署（US SSA）退休金請領年齡規則（FRA 67，1960 年以後出生適用；提前至 62 歲減額 30%、延後至 70 歲每年 +8% 延遲積分共 +24%；配偶 50% 與遺屬 100% 給付規則）。結果區與「？」說明頁均明示「Local estimate only — not legal, tax, or financial advice.」。
- **Beta 期單語系例外**：目前為 `v001 · Beta` 階段，依使用者授權介面僅提供目標地區美式英文（`en` / `en-US`），免硬翻 18 語介面；`tools/directory-names.json` 仍完整填齊 18 語系簡短公開名稱（並註明適用美國）以利公開清單批次收錄。轉正前可再依需求評估是否補齊 18 語介面。
- **頁首標示**：版號與署名維持不可點擊純文字 `v001 · Beta by TaiOne`，並附低調 `US · SSA FRA 67` 標記。

## 驗證與建置指令

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/state-test.mjs
```
