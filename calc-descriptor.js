'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "us-ss-breakeven",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "C",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "US",
    "jurisdiction": "US-Federal-SSA",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-15",
    "authority": "Social Security Administration (SSA) · Social Security Act Sec. 202(q) & 202(w)",
    "officialUrl": "https://www.ssa.gov/benefits/retirement/planner/agereduction.html",
    "checkedAt": "2026-12-31",
    "timeZone": "America/New_York",
    "sources": [
      "SSA S1: Starting Your Retirement Benefits Early (FRA 67, -5/9% first 36m, -5/12% next 24m -> 70% at age 62) — https://www.ssa.gov/benefits/retirement/planner/agereduction.html",
      "SSA S2: Delayed Retirement Credits (+2/3% per month / +8% per year up to age 70 -> 124% for FRA 67) — https://www.ssa.gov/benefits/retirement/planner/delayret.html"
    ],
    "exclusions": [
      "Excludes COLA variation, WEP/GPO, earnings test before FRA, federal/state income taxes, Medicare Part B/IRMAA premiums, and non-1960+ birth cohorts."
    ],
    "assumptions": [
      "Birth cohort 1960 or later (FRA 67), inflation-adjusted today's dollars, statutory claiming factor denominator 3600 = lcm(900, 1200, 300)."
    ]
  },
  "ruleSets": [
    {
      "id": "us-ssa-fra67-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "ssa2026"
    }
  ],
  "format": {
    "currency": "USD",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "piaMonthlyUsd",
      "type": "money",
      "min": "1",
      "max": "550000",
      "default": "2500.00",
      "privacy": "private",
      "required": true
    },
    {
      "id": "claimAgeYears",
      "type": "integer",
      "min": "62",
      "max": "70",
      "default": "67",
      "privacy": "public",
      "required": true
    },
    {
      "id": "horizonAgeYears",
      "type": "integer",
      "min": "70",
      "max": "100",
      "default": "88",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "law-spec-2000-fra",
      "kind": "synthetic",
      "values": {
        "piaMonthlyUsd": "2000.00",
        "claimAgeYears": "67",
        "horizonAgeYears": "88"
      }
    },
    {
      "id": "default-2500-fra",
      "kind": "synthetic",
      "values": {
        "piaMonthlyUsd": "2500.00",
        "claimAgeYears": "67",
        "horizonAgeYears": "88"
      }
    }
  ],
  "params": {
    "ssa2026": {
      "fraYears": "67",
      "age62Years": "62",
      "age70Years": "70",
      "monthsPerYear": "12",
      "earlyMaxMonths": "60",
      "earlyTier1MaxMonths": "36",
      "earlyTier1StepNum": "20",
      "earlyTier2StepNum": "15",
      "delayedMaxMonths": "36",
      "delayedStepNum": "24",
      "factorDen": "3600",
      "age62FactorNum": "2520",
      "age67FactorNum": "3600",
      "age70FactorNum": "4464",
      "age62EarlyMonths": "60",
      "age62To70GapMonths": "96",
      "age67To70GapMonths": "36",
      "bpsScale": "10000",
      "centiScale": "100"
    }
  },
  "nodes": [
    {
      "id": "yearsDiff",
      "op": "math.sub",
      "args": [
        "$in.claimAgeYears",
        "$p.fraYears"
      ]
    },
    {
      "id": "monthsDiff",
      "op": "math.mul",
      "args": [
        "$n.yearsDiff",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "isEarly",
      "op": "logic.lt",
      "args": [
        "$n.monthsDiff",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rawEarlyMonths",
      "op": "math.sub",
      "args": [
        {
          "int": "0"
        },
        "$n.monthsDiff"
      ]
    },
    {
      "id": "earlyMonthsNonNeg",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.rawEarlyMonths"
      ]
    },
    {
      "id": "earlyMonths",
      "op": "math.min",
      "args": [
        "$n.earlyMonthsNonNeg",
        "$p.earlyMaxMonths"
      ]
    },
    {
      "id": "earlyFirst36",
      "op": "math.min",
      "args": [
        "$n.earlyMonths",
        "$p.earlyTier1MaxMonths"
      ]
    },
    {
      "id": "earlyRestRaw",
      "op": "math.sub",
      "args": [
        "$n.earlyMonths",
        "$p.earlyTier1MaxMonths"
      ]
    },
    {
      "id": "earlyRest",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.earlyRestRaw"
      ]
    },
    {
      "id": "earlyTier1Penalty",
      "op": "math.mul",
      "args": [
        "$n.earlyFirst36",
        "$p.earlyTier1StepNum"
      ]
    },
    {
      "id": "earlyTier2Penalty",
      "op": "math.mul",
      "args": [
        "$n.earlyRest",
        "$p.earlyTier2StepNum"
      ]
    },
    {
      "id": "earlyPenaltyNum",
      "op": "math.add",
      "args": [
        "$n.earlyTier1Penalty",
        "$n.earlyTier2Penalty"
      ]
    },
    {
      "id": "earlyFactorNum",
      "op": "math.sub",
      "args": [
        "$p.factorDen",
        "$n.earlyPenaltyNum"
      ]
    },
    {
      "id": "delayedMonthsNonNeg",
      "op": "math.max",
      "args": [
        {
          "int": "0"
        },
        "$n.monthsDiff"
      ]
    },
    {
      "id": "delayedMonths",
      "op": "math.min",
      "args": [
        "$n.delayedMonthsNonNeg",
        "$p.delayedMaxMonths"
      ]
    },
    {
      "id": "delayedCreditNum",
      "op": "math.mul",
      "args": [
        "$n.delayedMonths",
        "$p.delayedStepNum"
      ]
    },
    {
      "id": "delayedFactorNum",
      "op": "math.add",
      "args": [
        "$p.factorDen",
        "$n.delayedCreditNum"
      ]
    },
    {
      "id": "factorNum",
      "op": "logic.if",
      "args": [
        "$n.isEarly",
        "$n.earlyFactorNum",
        "$n.delayedFactorNum"
      ]
    },
    {
      "id": "factorBasisPoints",
      "op": "math.mulDivRound",
      "args": [
        "$n.factorNum",
        "$p.bpsScale",
        "$p.factorDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthlyBenefitUsd",
      "op": "math.mulDivRound",
      "args": [
        "$in.piaMonthlyUsd",
        "$n.factorNum",
        "$p.factorDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthly62Usd",
      "op": "math.mulDivRound",
      "args": [
        "$in.piaMonthlyUsd",
        "$p.age62FactorNum",
        "$p.factorDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthly67Usd",
      "op": "math.mulDivRound",
      "args": [
        "$in.piaMonthlyUsd",
        "$p.age67FactorNum",
        "$p.factorDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "monthly70Usd",
      "op": "math.mulDivRound",
      "args": [
        "$in.piaMonthlyUsd",
        "$p.age70FactorNum",
        "$p.factorDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "yearsPaid62",
      "op": "math.sub",
      "args": [
        "$in.horizonAgeYears",
        "$p.age62Years"
      ]
    },
    {
      "id": "monthsPaid62",
      "op": "math.mul",
      "args": [
        "$n.yearsPaid62",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "yearsPaid67",
      "op": "math.sub",
      "args": [
        "$in.horizonAgeYears",
        "$p.fraYears"
      ]
    },
    {
      "id": "monthsPaid67",
      "op": "math.mul",
      "args": [
        "$n.yearsPaid67",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "yearsPaid70",
      "op": "math.sub",
      "args": [
        "$in.horizonAgeYears",
        "$p.age70Years"
      ]
    },
    {
      "id": "monthsPaid70",
      "op": "math.mul",
      "args": [
        "$n.yearsPaid70",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "total62NominalUsd",
      "op": "math.mul",
      "args": [
        "$n.monthly62Usd",
        "$n.monthsPaid62"
      ]
    },
    {
      "id": "total67NominalUsd",
      "op": "math.mul",
      "args": [
        "$n.monthly67Usd",
        "$n.monthsPaid67"
      ]
    },
    {
      "id": "total70NominalUsd",
      "op": "math.mul",
      "args": [
        "$n.monthly70Usd",
        "$n.monthsPaid70"
      ]
    },
    {
      "id": "max62_67",
      "op": "math.max",
      "args": [
        "$n.total62NominalUsd",
        "$n.total67NominalUsd"
      ]
    },
    {
      "id": "maxNominalTotalUsd",
      "op": "math.max",
      "args": [
        "$n.max62_67",
        "$n.total70NominalUsd"
      ]
    },
    {
      "id": "shortfall62Usd",
      "op": "math.sub",
      "args": [
        "$n.maxNominalTotalUsd",
        "$n.total62NominalUsd"
      ]
    },
    {
      "id": "shortfall67Usd",
      "op": "math.sub",
      "args": [
        "$n.maxNominalTotalUsd",
        "$n.total67NominalUsd"
      ]
    },
    {
      "id": "shortfall70Usd",
      "op": "math.sub",
      "args": [
        "$n.maxNominalTotalUsd",
        "$n.total70NominalUsd"
      ]
    },
    {
      "id": "bestNominalPlan",
      "op": "compare.cost",
      "planIds": [
        "age62",
        "age67",
        "age70"
      ],
      "args": [
        "$n.shortfall62Usd",
        "$n.shortfall67Usd",
        "$n.shortfall70Usd"
      ]
    },
    {
      "id": "headStart62vs67",
      "op": "math.mul",
      "args": [
        "$n.monthly62Usd",
        "$p.age62EarlyMonths"
      ]
    },
    {
      "id": "diff67vs62",
      "op": "math.sub",
      "args": [
        "$n.monthly67Usd",
        "$n.monthly62Usd"
      ]
    },
    {
      "id": "breakevenMonthsAfter67",
      "op": "math.divRound",
      "args": [
        "$n.headStart62vs67",
        "$n.diff67vs62"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fraAgeMonths",
      "op": "math.mul",
      "args": [
        "$p.fraYears",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "breakeven6267AgeMonths",
      "op": "math.add",
      "args": [
        "$n.fraAgeMonths",
        "$n.breakevenMonthsAfter67"
      ]
    },
    {
      "id": "breakeven6267AgeCentiYears",
      "op": "math.mulDivRound",
      "args": [
        "$n.breakeven6267AgeMonths",
        "$p.centiScale",
        "$p.monthsPerYear"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "headStart62vs70",
      "op": "math.mul",
      "args": [
        "$n.monthly62Usd",
        "$p.age62To70GapMonths"
      ]
    },
    {
      "id": "diff70vs62",
      "op": "math.sub",
      "args": [
        "$n.monthly70Usd",
        "$n.monthly62Usd"
      ]
    },
    {
      "id": "breakeven6270MonthsAfter70",
      "op": "math.divRound",
      "args": [
        "$n.headStart62vs70",
        "$n.diff70vs62"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "age70Months",
      "op": "math.mul",
      "args": [
        "$p.age70Years",
        "$p.monthsPerYear"
      ]
    },
    {
      "id": "breakeven6270AgeMonths",
      "op": "math.add",
      "args": [
        "$n.age70Months",
        "$n.breakeven6270MonthsAfter70"
      ]
    },
    {
      "id": "headStart67vs70",
      "op": "math.mul",
      "args": [
        "$n.monthly67Usd",
        "$p.age67To70GapMonths"
      ]
    },
    {
      "id": "diff70vs67",
      "op": "math.sub",
      "args": [
        "$n.monthly70Usd",
        "$n.monthly67Usd"
      ]
    },
    {
      "id": "breakeven6770MonthsAfter70",
      "op": "math.divRound",
      "args": [
        "$n.headStart67vs70",
        "$n.diff70vs67"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "breakeven6770AgeMonths",
      "op": "math.add",
      "args": [
        "$n.age70Months",
        "$n.breakeven6770MonthsAfter70"
      ]
    }
  ],
  "outputs": [
    {
      "id": "factorNum",
      "ref": "$n.factorNum",
      "type": "integer",
      "unit": "/3600"
    },
    {
      "id": "factorBasisPoints",
      "ref": "$n.factorBasisPoints",
      "type": "integer",
      "unit": "bps"
    },
    {
      "id": "monthlyBenefitUsd",
      "ref": "$n.monthlyBenefitUsd",
      "type": "money"
    },
    {
      "id": "monthly62Usd",
      "ref": "$n.monthly62Usd",
      "type": "money"
    },
    {
      "id": "monthly67Usd",
      "ref": "$n.monthly67Usd",
      "type": "money"
    },
    {
      "id": "monthly70Usd",
      "ref": "$n.monthly70Usd",
      "type": "money"
    },
    {
      "id": "total62NominalUsd",
      "ref": "$n.total62NominalUsd",
      "type": "money"
    },
    {
      "id": "total67NominalUsd",
      "ref": "$n.total67NominalUsd",
      "type": "money"
    },
    {
      "id": "total70NominalUsd",
      "ref": "$n.total70NominalUsd",
      "type": "money"
    },
    {
      "id": "shortfall62Usd",
      "ref": "$n.shortfall62Usd",
      "type": "money"
    },
    {
      "id": "shortfall67Usd",
      "ref": "$n.shortfall67Usd",
      "type": "money"
    },
    {
      "id": "shortfall70Usd",
      "ref": "$n.shortfall70Usd",
      "type": "money"
    },
    {
      "id": "bestNominalPlan",
      "ref": "$n.bestNominalPlan",
      "type": "object",
      "required": true
    },
    {
      "id": "breakevenMonthsAfter67",
      "ref": "$n.breakevenMonthsAfter67",
      "type": "integer",
      "unit": "mo"
    },
    {
      "id": "breakeven6267AgeMonths",
      "ref": "$n.breakeven6267AgeMonths",
      "type": "integer",
      "unit": "mo"
    },
    {
      "id": "breakeven6267AgeCentiYears",
      "ref": "$n.breakeven6267AgeCentiYears",
      "type": "integer",
      "unit": "0.01yr"
    },
    {
      "id": "breakeven6270MonthsAfter70",
      "ref": "$n.breakeven6270MonthsAfter70",
      "type": "integer",
      "unit": "mo"
    },
    {
      "id": "breakeven6270AgeMonths",
      "ref": "$n.breakeven6270AgeMonths",
      "type": "integer",
      "unit": "mo"
    },
    {
      "id": "breakeven6770MonthsAfter70",
      "ref": "$n.breakeven6770MonthsAfter70",
      "type": "integer",
      "unit": "mo"
    },
    {
      "id": "breakeven6770AgeMonths",
      "ref": "$n.breakeven6770AgeMonths",
      "type": "integer",
      "unit": "mo"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "chart"
      },
      {
        "type": "kpi",
        "refs": [
          "monthly62Usd",
          "monthly67Usd",
          "monthly70Usd"
        ]
      },
      {
        "type": "compare",
        "refs": [
          "total62NominalUsd",
          "total67NominalUsd",
          "total70NominalUsd"
        ]
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "chart",
      "summary",
      "inputs"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "US-SSA-2000-AGE62",
      "US-SSA-2000-AGE64",
      "US-SSA-2000-AGE67-FRA",
      "US-SSA-2000-AGE70-DRC",
      "US-SSA-2000-BREAKEVEN-62-67",
      "US-SSA-2000-AGE65-EXACT",
      "US-SSA-2000-AGE66-EXACT",
      "US-SSA-2000-AGE68-69",
      "US-SSA-2500-HORIZON88-DEFAULT",
      "US-SSA-2000-HORIZON75-AGE62-WINS",
      "US-SSA-2000-HORIZON80-AGE67-WINS"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "comparison",
      "field"
    ],
    "deferredUiCapabilities": {
      "slider": "Custom pointer/keyboard SVG curve scrubber and range sliders verified by headless smoke + CDP tests."
    },
    "print": false,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
