'use strict';

(function (root) {
  const FRA = 67;
  const CLAIM_AGES = [62, 67, 70];
  const DEFAULTS = Object.freeze({
    pia: 2500,
    horizon: 88,
    realReturn: 0,
    spousal: false,
    spousePia: 1000,
    primaryEndAge: 80,
    spouseEndAge: 90
  });

  function clamp(num, min, max, fallback) {
    const n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function normalizeParams(raw) {
    const input = raw && typeof raw === 'object' ? raw : {};
    return {
      pia: Math.round(clamp(input.pia, 500, 5500, DEFAULTS.pia) / 10) * 10,
      horizon: Math.round(clamp(input.horizon, 70, 100, DEFAULTS.horizon)),
      realReturn: Math.round(clamp(input.realReturn, 0, 8, DEFAULTS.realReturn) * 2) / 2,
      spousal: Boolean(input.spousal),
      spousePia: Math.round(clamp(input.spousePia, 0, 5000, DEFAULTS.spousePia) / 10) * 10,
      primaryEndAge: Math.round(clamp(input.primaryEndAge, 70, 100, DEFAULTS.primaryEndAge)),
      spouseEndAge: Math.round(clamp(input.spouseEndAge, 70, 100, DEFAULTS.spouseEndAge))
    };
  }

  // Exact US SSA reduction & Delayed Retirement Credit factor for FRA = 67 (born 1960+).
  // Early: 5/9% per month for first 36 months, 5/12% per month beyond 36 months (62 -> 70%).
  // Delayed: 2/3% per month (+8%/yr) after FRA up to age 70 (70 -> 124%).
  function benefitFactor(claimAge) {
    const monthsDiff = Math.round((claimAge - FRA) * 12);
    if (monthsDiff === 0) return 1;
    if (monthsDiff < 0) {
      const early = Math.min(60, -monthsDiff);
      const first36 = Math.min(36, early);
      const rest = Math.max(0, early - 36);
      return Math.round((1 - first36 * (5 / 900) - rest * (5 / 1200)) * 1e6) / 1e6;
    }
    const delayed = Math.min(36, monthsDiff);
    return Math.round((1 + delayed * (2 / 300)) * 1e6) / 1e6;
  }

  function formatAgeYearsMonths(ageFloat) {
    if (!Number.isFinite(ageFloat)) return '—';
    const totalMonths = Math.round(ageFloat * 12);
    const yr = Math.floor(totalMonths / 12);
    const mo = totalMonths % 12;
    return mo === 0 ? `Age ${yr}` : `Age ${yr} yr ${mo} mo`;
  }

  function findCrossover(seriesEarlier, seriesLater, startAge, minMonth) {
    for (let m = Math.max(1, minMonth); m < seriesEarlier.length; m++) {
      const prevDiff = seriesLater[m - 1] - seriesEarlier[m - 1];
      const currDiff = seriesLater[m] - seriesEarlier[m];
      if (prevDiff < 0 && currDiff >= 0) {
        const span = currDiff - prevDiff;
        const frac = span > 0 ? -prevDiff / span : 0;
        const exactMonths = (m - 1) + frac;
        return {
          month: exactMonths,
          age: startAge + exactMonths / 12
        };
      }
    }
    return null;
  }

  function simulate(rawParams) {
    const params = normalizeParams(rawParams);
    const startAge = 62;
    const evalAge = params.spousal
      ? Math.max(params.primaryEndAge, params.spouseEndAge)
      : params.horizon;
    const maxAge = Math.min(100, Math.max(95, evalAge));
    const totalMonths = (maxAge - startAge) * 12;
    const mRate = params.realReturn > 0 ? Math.pow(1 + params.realReturn / 100, 1 / 12) - 1 : 0;

    const monthlyByClaim = {
      62: params.pia * benefitFactor(62),
      67: params.pia * benefitFactor(67),
      70: params.pia * benefitFactor(70)
    };

    // If primary dies before their planned claiming age, survivor benefit reflects earned credit at death.
    const primaryDeathCreditFactor = benefitFactor(
      Math.max(FRA, Math.min(70, params.primaryEndAge))
    );

    const series = {};
    for (const claimAge of CLAIM_AGES) {
      const arr = new Float64Array(totalMonths + 1);
      const claimMonths = claimAge * 12;
      const fraMonths = FRA * 12;
      const primaryEndMonths = params.primaryEndAge * 12;
      const spouseEndMonths = params.spouseEndAge * 12;
      const primaryMonthly = monthlyByClaim[claimAge];
      const primarySurvivorBase = params.primaryEndAge >= claimAge
        ? primaryMonthly
        : params.pia * primaryDeathCreditFactor;

      let balance = 0;
      arr[0] = 0;

      for (let m = 0; m < totalMonths; m++) {
        const ageMonths = startAge * 12 + m;
        let payout = 0;

        if (!params.spousal) {
          payout = ageMonths >= claimMonths ? primaryMonthly : 0;
        } else {
          const pAlive = ageMonths < primaryEndMonths;
          const sAlive = ageMonths < spouseEndMonths;
          const pFiled = ageMonths >= claimMonths;
          const sOwn = ageMonths >= fraMonths ? params.spousePia : 0;
          const excessSpousal = (ageMonths >= fraMonths && pFiled)
            ? Math.max(0, 0.5 * params.pia - params.spousePia)
            : 0;

          if (pAlive && sAlive) {
            payout = (pFiled ? primaryMonthly : 0) + sOwn + excessSpousal;
          } else if (!pAlive && sAlive) {
            payout = ageMonths >= fraMonths
              ? Math.max(params.spousePia, primarySurvivorBase)
              : primarySurvivorBase;
          } else if (pAlive && !sAlive) {
            payout = pFiled ? Math.max(primaryMonthly, params.spousePia) : 0;
          } else {
            payout = 0;
          }
        }

        balance = balance * (1 + mRate) + payout;
        arr[m + 1] = balance;
      }

      series[claimAge] = arr;
    }

    const evalMonth = Math.min(totalMonths, Math.max(0, (evalAge - startAge) * 12));
    const totalsAtEval = {
      62: series[62][evalMonth],
      67: series[67][evalMonth],
      70: series[70][evalMonth]
    };

    let bestAge = 62;
    let bestVal = totalsAtEval[62];
    for (const age of [67, 70]) {
      if (totalsAtEval[age] > bestVal + 1) {
        bestVal = totalsAtEval[age];
        bestAge = age;
      }
    }

    const crossovers = {
      '62_67': findCrossover(series[62], series[67], startAge, (67 - startAge) * 12 + 1),
      '62_70': findCrossover(series[62], series[70], startAge, (70 - startAge) * 12 + 1),
      '67_70': findCrossover(series[67], series[70], startAge, (70 - startAge) * 12 + 1)
    };

    return {
      params,
      startAge,
      maxAge,
      evalAge,
      evalMonth,
      monthlyByClaim,
      series,
      totalsAtEval,
      bestAge,
      crossovers
    };
  }

  const api = {
    FRA,
    CLAIM_AGES,
    DEFAULTS,
    normalizeParams,
    benefitFactor,
    formatAgeYearsMonths,
    simulate
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.SSCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
