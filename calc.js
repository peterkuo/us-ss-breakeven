'use strict';

(function (root) {
  const isNode = typeof module !== 'undefined' && module.exports;
  const kit = isNode ? require('./calc-kit.js') : root.CalculatorKit;
  const descriptor = isNode ? require('./calc-descriptor.js') : root.CalculatorDescriptor;

  if (!kit || !descriptor) {
    throw new Error('Missing CalculatorKit or CalculatorDescriptor runtime.');
  }

  const engine = kit.createCalculatorEngine(descriptor);
  const ruleParams = descriptor.params[descriptor.ruleSets[0].paramsRef];
  const FRA = Number(ruleParams.fraYears);
  const FACTOR_DEN = BigInt(ruleParams.factorDen);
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
      pia: Math.round(clamp(input.pia, 500, 5500, DEFAULTS.pia) * 100) / 100,
      horizon: Math.round(clamp(input.horizon, 70, 100, DEFAULTS.horizon)),
      realReturn: Math.round(clamp(input.realReturn, 0, 8, DEFAULTS.realReturn) * 2) / 2,
      spousal: Boolean(input.spousal),
      spousePia: Math.round(clamp(input.spousePia, 0, 5000, DEFAULTS.spousePia) * 100) / 100,
      primaryEndAge: Math.round(clamp(input.primaryEndAge, 70, 100, DEFAULTS.primaryEndAge)),
      spouseEndAge: Math.round(clamp(input.spouseEndAge, 70, 100, DEFAULTS.spouseEndAge))
    };
  }

  function centsToDollars(minorBigInt) {
    return Number(minorBigInt) / 100;
  }

  // Exact US SSA reduction & Delayed Retirement Credit factor for FRA = 67 (born 1960+).
  // Backed by CalculatorKit deterministic DAG (exact numerator over 3600 = lcm(900, 1200, 300)).
  function benefitFactorNumerator(claimAge) {
    const ageNum = Number(claimAge);
    if (Number.isInteger(ageNum) && ageNum >= 62 && ageNum <= 70) {
      const res = engine.evaluate({
        piaMonthlyUsd: '2000.00',
        claimAgeYears: String(ageNum),
        horizonAgeYears: '88'
      });
      if (res.actionsAllowed) {
        return res.snapshot.outputs.factorNum;
      }
    }
    const monthsDiff = Math.round((ageNum - FRA) * 12);
    if (monthsDiff === 0) return FACTOR_DEN;
    if (monthsDiff < 0) {
      const early = Math.min(Number(ruleParams.earlyMaxMonths), -monthsDiff);
      const t1Max = Number(ruleParams.earlyTier1MaxMonths);
      const first36 = Math.min(t1Max, early);
      const rest = Math.max(0, early - t1Max);
      return FACTOR_DEN
        - BigInt(first36) * BigInt(ruleParams.earlyTier1StepNum)
        - BigInt(rest) * BigInt(ruleParams.earlyTier2StepNum);
    }
    const delayed = Math.min(Number(ruleParams.delayedMaxMonths), monthsDiff);
    return FACTOR_DEN + BigInt(delayed) * BigInt(ruleParams.delayedStepNum);
  }

  function benefitFactor(claimAge) {
    return Number(benefitFactorNumerator(claimAge)) / Number(FACTOR_DEN);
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

    // Evaluate locked deterministic statutory rules via CalculatorKit DAG.
    const kitEval = engine.evaluate({
      piaMonthlyUsd: params.pia.toFixed(2),
      claimAgeYears: String(FRA),
      horizonAgeYears: String(params.horizon)
    });
    if (!kitEval.actionsAllowed) {
      throw new Error('Statutory SSA engine rejected input: ' + kitEval.reason);
    }
    const kitOut = kitEval.snapshot.outputs;
    const monthlyByClaim = {
      62: centsToDollars(kitOut.monthly62Usd),
      67: centsToDollars(kitOut.monthly67Usd),
      70: centsToDollars(kitOut.monthly70Usd)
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
      crossovers,
      lawMeta: descriptor.LAW_META,
      reviewNotice: kitEval.reviewNotice,
      kitSnapshot: kitEval.snapshot
    };
  }

  const api = {
    FRA,
    CLAIM_AGES,
    DEFAULTS,
    kit,
    descriptor,
    engine,
    normalizeParams,
    benefitFactorNumerator,
    benefitFactor,
    formatAgeYearsMonths,
    simulate
  };

  if (isNode) {
    module.exports = api;
  } else {
    root.SSCalc = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
