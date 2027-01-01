# us-ss-breakeven 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `us-ss-breakeven` 專案專屬知識（隨專案 Git 保存，換任何 AI 皆可無痛接手）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為美國退休規劃者提供一個大字體、零理專廣告干擾（zero-advisor-spam）、100% 本機離線運作的社安金請領年齡損益平衡試算工具，直觀比較 62 歲、67 歲（FRA）與 70 歲的累積領取曲線。

### 🏛️ 不可動憲法原則
- **硬地區限定 (`US`)**：綁定美國 SSA 退休金法規（FRA 67、62 歲減額 30%、70 歲 +24% 延遲積分、配偶與遺屬給付），須標註 `data-region="US"` 與免責聲明。
- **零推銷與零上傳**：絕不收集 Email、不跳出理專聯絡表單、不將個人試算數字送出本機或統計端點。
- **極簡大字與零抖動**：依 `TASTE.md` 採無印良品風格與等寬數字（`tabular-nums`），拖動曲線或調整參數時版面不抖動。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-26`：「Large-print, zero-advisor-spam cumulative payout curve comparing claiming Social Security at 62 (reduced), 67 (FRA), and 70 (+8%/yr delayed credits) with optional investment return and spousal scenario.」
- `2026-12-26`：「介面語系：僅提供目標地區英文（en，符合 US 當地拼字與術語，例如 en-US 美式英文），免硬翻 18 語 UI。」

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-26`｜**SSA 遺屬給付與未滿 70 身故規則**｜若主申領人計畫延後至 70 歲但於 67～70 歲間身故，實務上遺屬給付會反映其身故前已累積之延遲積分（而非僅因未滿 70 就歸零），`calc.js` 已納入此規則。
- `2026-12-26`｜**`history.mjs` 儲存隔離檢查限制**｜共用封存檢查器會掃描所有非 `localStorage.getItem/setItem/removeItem(` 的 `localStorage` 字樣（連註解都算），因此業務程式與註解一律避免額外出現該詞彙。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-26`｜將計算引擎獨立為 `calc.js`｜同時供前端頁面、`tools/verify.mjs` 單元測試與 `tools/state-test.mjs` 狀態機不變量測試共用，確保 UI 與數學公式零分歧。
- `2027-01-01`｜`v004` A 軌 `calculator-kit` 同位取代｜`calc.js` 改包一層 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)`（精確分數 `factorNum / 3600`、`reviewDue: 2027-01-15` 不順延），保留實質報酬率與配偶／遺屬 U2 擴充；`compare.cost` 以「相對最高累積給付之機會成本缺口」表達（因 `batch-regression.mjs` comparison probe 暫僅斷言 `Math.min`，已提 `R337`）。
- `2027-01-01`｜踩坑紀錄｜(1) CSS `.win-badge { background: currentColor; color: #fff; }` 會自取 `#fff` 導致白底白字隱形，須明指定各策略色；(2) `parseStrictInputNumber` 解析 USD 須用 `group: ','`，不可先 `replace(',', '.')`（會將 `2,500` 誤判為 `2.5`）；(3) `origin/main` 批次 `helpShareApp` 含 `window.prompt` 觸發 lint 錯誤，改用 `copyViaSelection` + Toast（已提 `R338`）。
- `2027-01-01`｜移除靜默 `$10` 舍入｜`normalizeParams` 原將 `pia`/`spousePia` 四捨五入至 `$10`，造成輸入 `2534` 顯示與實算分歧；`v004` 改精確至分（`$0.01`）對齊 `calculator-kit` `moneyDigits: 2`。

### 🚫 故意不做／已否決方案
- `2026-12-26`｜不要求輸入出生年月日換算月份微調 FRA，先以 1960 年後主流的 FRA 67 為唯一基準（80/20 MVP 克制）；也不納入聯邦稅率／IRMAA 健保費扣除以維持主畫面簡潔。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無）
