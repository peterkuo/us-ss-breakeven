# LAW-SPEC: US SSA Social Security Claiming Age & Breakeven (`us-ss-breakeven`)

## 1. Metadata & Effective Window
- **App Slug**: `us-ss-breakeven`
- **Jurisdiction**: United States (US — Social Security Administration / SSA)
- **Statute / Scheme**: Social Security Act Sec. 202(q) & 202(w) — Full Retirement Age (FRA 67 for 1960+ Births), Early Reduction (-5/9% First 36m, -5/12% Next 24m -> 70% at Age 62), & Delayed Credits (+8%/yr -> 124% at Age 70)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: USD ($); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Social Security Administration (SSA) | Starting Your Retirement Benefits Early — FRA 67 & Age 62 30% Permanent Reduction Formula | https://www.ssa.gov/benefits/retirement/planner/agereduction.html |
| S2 | Social Security Administration (SSA) | Delayed Retirement Credits (+8% Per Year / 2/3 of 1% Per Month up to Age 70 = 124% for FRA 67) | https://www.ssa.gov/benefits/retirement/planner/delayret.html |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `piaMonthlyUsd` | number | `> 0` | `2000` | Primary Insurance Amount (monthly benefit at Full Retirement Age 67) in USD. |
| `claimAgeYears` | integer | `62..70` | `67` | Age at which retirement benefits begin (FRA = `67` for cohorts born `>= 1960`). |

### 3.2 Core Statutory Constants (Birth Cohort >= 1960, FRA = 67, S1, S2)
1. **Early Claiming (`monthsEarly = (67 - claimAge) * 12`)**:
   - First 36 months: `-5/9%` per month (`-20%` at 36 months / age 64).
   - Additional months (37–60): `-5/12%` per month (`-10%` more -> **`70%`** at 60 months / age 62).
2. **Delayed Claiming (`monthsDelayed = (claimAge - 67) * 12`, max 36 months at age 70)**:
   - **`+2/3%`** per month (`+8%/year`) -> **`124%`** at age 70.

### 3.3 Exact Calculation Algorithm
```text
monthsDiff = (claimAgeYears - 67) * 12
if monthsDiff < 0:
  e = -monthsDiff
  factor = 1 - (min(e, 36) * (5 / 900) + max(0, e - 36) * (5 / 1200))
else:
  factor = 1 + min(monthsDiff, 36) * (2 / 300)
monthlyBenefitUsd = round2(piaMonthlyUsd * factor)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (PIA $2,000, claim age 62 -> 70% = $1,400.00/mo)**: `piaMonthlyUsd=2000, claimAgeYears=62, factor=0.70, monthlyBenefitUsd=1400` (S1).
2. **Case 2 (PIA $2,000, claim age 64 -> 80% = $1,600.00/mo)**: `piaMonthlyUsd=2000, claimAgeYears=64, factor=0.80, monthlyBenefitUsd=1600` (S1).
3. **Case 3 (PIA $2,000, claim age 67 FRA -> 100% = $2,000.00/mo)**: `piaMonthlyUsd=2000, claimAgeYears=67, factor=1.00, monthlyBenefitUsd=2000` (S1).
4. **Case 4 (PIA $2,000, claim age 70 -> 124% = $2,480.00/mo)**: `piaMonthlyUsd=2000, claimAgeYears=70, factor=1.24, monthlyBenefitUsd=2480` (S2).
5. **Case 5 (Nominal breakeven age 62 vs 67: 60m × $1,400 / ($2,000 - $1,400) = 140 months after 67 -> age 78.67)**: `breakevenMonthsAfter67=140, breakevenAgeYears=78.67` (S1).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified US SSA Social Security FRA 67 early claiming (70% at 62) and delayed retirement credits (+8%/yr to 124% at 70) across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | R0 read-only runtime audit confirmed MATCH across all 5 spot checks (calc.js FRA 67, 0.70/0.80/1.00/1.24 factors, and age 78.67 breakeven); upgraded to R0-VERIFIED. | S1, S2 |
