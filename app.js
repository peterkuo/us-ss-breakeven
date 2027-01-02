'use strict';

(() => {
  const el = id => document.getElementById(id);
  const STORAGE_KEY = 'us-ss-breakeven.state';
  const SCHEMA_VERSION = 1;

  const dialog = document.querySelector('dialog');
  const toast = el('toast');
  const toastMsg = el('toastMsg');
  const toastUndo = el('toastUndo');
  const errorBar = el('errorBar');
  const errorMsg = el('errorMsg');

  let toastTimer = 0;
  let undoState = null;

  function hideToast() {
    clearTimeout(toastTimer);
    if (!toast) return;
    toast.classList.remove('show');
    if (toastUndo) toastUndo.hidden = true;
    undoState = null;
    if (typeof toast.hidePopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    }
  }

  function showToast(message, durationMs = 2000, onUndoSnapshot = null) {
    if (!toast || !toastMsg) return;
    clearTimeout(toastTimer);
    toastMsg.textContent = String(message ?? '');
    undoState = onUndoSnapshot;
    if (toastUndo) toastUndo.hidden = !onUndoSnapshot;
    if (typeof toast.showPopover === 'function') {
      try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      try { toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    toastTimer = setTimeout(hideToast, durationMs);
  }

  function showFatalNotice(msg) {
    if (!errorBar || !errorMsg) return;
    errorMsg.textContent = msg;
    errorBar.hidden = false;
  }

  window.addEventListener('error', () => {
    showFatalNotice('Display error detected. Reset settings to recover.');
  });
  window.addEventListener('unhandledrejection', () => {
    showFatalNotice('Unexpected error detected. Reset settings to recover.');
  });

  if (el('version') && typeof RELEASE === 'string') {
    el('version').textContent = RELEASE;
  }

  const t = messages.en;
  document.documentElement.lang = 'en';
  document.documentElement.dir = 'ltr';
  el('help').setAttribute('aria-label', t.help);
  el('close').setAttribute('aria-label', t.close);
  for (const node of document.querySelectorAll('[data-text]')) {
    if (t[node.dataset.text]) node.textContent = t[node.dataset.text];
  }
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'us-ss-breakeven', v: ver, lang: 'en' });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  const lawWindowNote = el('lawWindowNote');
  if (lawWindowNote && SSCalc.descriptor?.LAW_META) {
    const lm = SSCalc.descriptor.LAW_META;
    lawWindowNote.textContent = `Rule window: ${lm.effectiveFrom} to ${lm.effectiveTo} · Review due: ${lm.reviewDue} · Engine: calculator-kit ${SSCalc.kit.ENGINE_VERSION}`;
  }

  function loadSavedState() {
    let raw = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch { return null; }
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== SCHEMA_VERSION) return null;
      return SSCalc.normalizeParams(parsed);
    } catch {
      return null;
    }
  }

  function saveState(params) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        schemaVersion: SCHEMA_VERSION,
        ...params
      }));
    } catch {}
  }

  function parseHashParams() {
    const h = location.hash.replace(/^#/, '');
    if (!h) return null;
    const sp = new URLSearchParams(h);
    if (![...sp.keys()].some(k => ['pia', 'horizon', 'ret', 'spousal', 'spia', 'pend', 'send'].includes(k))) {
      return null;
    }
    return SSCalc.normalizeParams({
      pia: sp.get('pia') ?? undefined,
      horizon: sp.get('horizon') ?? undefined,
      realReturn: sp.get('ret') ?? undefined,
      spousal: sp.get('spousal') === '1' || sp.get('spousal') === 'true',
      spousePia: sp.get('spia') ?? undefined,
      primaryEndAge: sp.get('pend') ?? undefined,
      spouseEndAge: sp.get('send') ?? undefined
    });
  }

  function buildShareHash(params) {
    const sp = new URLSearchParams();
    sp.set('pia', String(params.pia));
    sp.set('horizon', String(params.horizon));
    sp.set('ret', String(params.realReturn));
    if (params.spousal) {
      sp.set('spousal', '1');
      sp.set('spia', String(params.spousePia));
      sp.set('pend', String(params.primaryEndAge));
      sp.set('send', String(params.spouseEndAge));
    }
    return '#' + sp.toString();
  }

  const fmtDollar = n => '$' + Math.round(n).toLocaleString('en-US');
  const fmtAxisDollar = n => {
    if (n >= 1_000_000) return '$' + (n / 1_000_000).toFixed(2).replace(/\.?0+$/, '') + 'M';
    if (n >= 1000) return '$' + Math.round(n / 1000) + 'k';
    return '$' + Math.round(n);
  };

  let state = parseHashParams() || loadSavedState() || SSCalc.normalizeParams(SSCalc.DEFAULTS);
  let inspectAge = state.spousal
    ? Math.max(state.primaryEndAge, state.spouseEndAge)
    : state.horizon;
  let lastSim = null;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    return node;
  };

  function updateInspectReadout(sim, ageYears) {
    const clampedAge = Math.min(sim.maxAge, Math.max(sim.startAge, Math.round(ageYears)));
    const monthIdx = Math.min(sim.series[62].length - 1, Math.max(0, (clampedAge - sim.startAge) * 12));
    el('inspectAge').textContent = 'At Age ' + clampedAge;
    el('inspect62').textContent = fmtDollar(sim.series[62][monthIdx]);
    el('inspect67').textContent = fmtDollar(sim.series[67][monthIdx]);
    el('inspect70').textContent = fmtDollar(sim.series[70][monthIdx]);

    const wrap = el('chartWrap');
    wrap.setAttribute('aria-valuemax', String(sim.maxAge));
    wrap.setAttribute('aria-valuenow', String(clampedAge));
    wrap.setAttribute(
      'aria-valuetext',
      `Age ${clampedAge}: 62 is ${fmtDollar(sim.series[62][monthIdx])}, 67 is ${fmtDollar(sim.series[67][monthIdx])}, 70 is ${fmtDollar(sim.series[70][monthIdx])}`
    );

    const line = el('scrubLine');
    if (line) {
      const padL = 56, padR = 18, w = 640 - padL - padR;
      const x = padL + ((clampedAge - sim.startAge) / (sim.maxAge - sim.startAge)) * w;
      line.setAttribute('x1', x.toFixed(1));
      line.setAttribute('x2', x.toFixed(1));
    }
  }

  function renderChart(sim) {
    const svg = el('curveChart');
    svg.replaceChildren();

    const W = 640, H = 320;
    const padL = 56, padR = 18, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const totalMonths = sim.series[62].length - 1;

    let maxVal = 0;
    for (const age of SSCalc.CLAIM_AGES) {
      const last = sim.series[age][totalMonths];
      if (last > maxVal) maxVal = last;
    }
    const targetTop = Math.max(100_000, maxVal * 1.06);
    const stepCandidates = [50_000, 100_000, 200_000, 250_000, 500_000, 1_000_000, 2_000_000];
    let niceStep = stepCandidates.find(s => Math.ceil(targetTop / s) <= 5) || 2_000_000;
    const yTicks = Math.max(2, Math.ceil(targetTop / niceStep));
    const yMax = yTicks * niceStep;

    const xOfMonth = m => padL + (m / totalMonths) * plotW;
    const xOfAge = a => padL + ((a - sim.startAge) / (sim.maxAge - sim.startAge)) * plotW;
    const yOfVal = v => padT + plotH - (v / yMax) * plotH;

    // Horizontal gridlines
    for (let i = 0; i <= yTicks; i++) {
      const val = niceStep * i;
      const y = yOfVal(val);
      svg.append(svgEl('line', {
        x1: padL, y1: y.toFixed(1), x2: W - padR, y2: y.toFixed(1),
        stroke: i === 0 ? '#9da39e' : '#e4e1d6', 'stroke-width': i === 0 ? 1.5 : 1
      }));
      const txt = svgEl('text', {
        x: padL - 8, y: (y + 4).toFixed(1),
        'text-anchor': 'end', fill: '#58645b', 'font-size': 12
      });
      txt.textContent = fmtAxisDollar(val);
      svg.append(txt);
    }

    // X-axis age labels
    for (let a = 62; a <= sim.maxAge; a++) {
      if (a === 62 || a === 67 || a === 70 || a % 5 === 0 || a === sim.maxAge) {
        if (a === 65) continue;
        const x = xOfAge(a);
        svg.append(svgEl('line', {
          x1: x.toFixed(1), y1: padT + plotH, x2: x.toFixed(1), y2: padT + plotH + 5,
          stroke: '#9da39e', 'stroke-width': 1
        }));
        const lbl = svgEl('text', {
          x: x.toFixed(1), y: H - 10,
          'text-anchor': 'middle', fill: '#58645b', 'font-size': 12
        });
        lbl.textContent = String(a);
        svg.append(lbl);
      }
    }

    // Target horizon reference line
    const hx = xOfAge(sim.evalAge);
    svg.append(svgEl('line', {
      x1: hx.toFixed(1), y1: padT, x2: hx.toFixed(1), y2: padT + plotH,
      stroke: '#6c776e', 'stroke-width': 1.5, 'stroke-dasharray': '4 4'
    }));
    const hLbl = svgEl('text', {
      x: Math.min(W - padR - 4, Math.max(padL + 4, hx + (hx > W - 90 ? -4 : 4))).toFixed(1),
      y: padT + 12,
      'text-anchor': hx > W - 90 ? 'end' : 'start',
      fill: '#2c382f', 'font-size': 11, 'font-weight': 700,
      stroke: '#fffef9', 'stroke-width': 3, 'paint-order': 'stroke'
    });
    hLbl.textContent = 'Target ' + sim.evalAge;
    svg.append(hLbl);

    // Interactive scrub crosshair
    const scrubX = xOfAge(Math.min(sim.maxAge, Math.max(sim.startAge, inspectAge)));
    svg.append(svgEl('line', {
      id: 'scrubLine',
      x1: scrubX.toFixed(1), y1: padT, x2: scrubX.toFixed(1), y2: padT + plotH,
      stroke: '#2c382f', 'stroke-width': 1.5, opacity: 0.45
    }));

    // Plot the three cumulative payout curves (sampled every 3 months + final month for crisp light DOM)
    const styles = {
      62: { color: '#a44f1f', dash: '7 4', width: 2.8 },
      67: { color: '#2c5d7c', dash: '2 4', width: 3.1 },
      70: { color: '#23533d', dash: '', width: 3.2 }
    };

    for (const claimAge of SSCalc.CLAIM_AGES) {
      const arr = sim.series[claimAge];
      const pts = [];
      for (let m = 0; m <= totalMonths; m += 3) {
        pts.push(`${xOfMonth(m).toFixed(1)},${yOfVal(arr[m]).toFixed(1)}`);
      }
      if (totalMonths % 3 !== 0) {
        pts.push(`${xOfMonth(totalMonths).toFixed(1)},${yOfVal(arr[totalMonths]).toFixed(1)}`);
      }
      const st = styles[claimAge];
      const attrs = {
        fill: 'none',
        stroke: st.color,
        'stroke-width': st.width,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        points: pts.join(' ')
      };
      if (st.dash) attrs['stroke-dasharray'] = st.dash;
      svg.append(svgEl('polyline', attrs));
    }

    // Crossover dots
    const markers = [
      { key: '62_67', color: '#2c5d7c', label: '67>62' },
      { key: '67_70', color: '#23533d', label: '70>67' }
    ];
    for (const mk of markers) {
      const cross = sim.crossovers[mk.key];
      if (!cross) continue;
      const cx = xOfAge(cross.age);
      const mFloor = Math.min(totalMonths, Math.max(0, Math.round(cross.month)));
      const cy = yOfVal(sim.series[mk.key === '62_67' ? 67 : 70][mFloor]);
      svg.append(svgEl('circle', {
        cx: cx.toFixed(1), cy: cy.toFixed(1), r: 5.5,
        fill: '#fffef9', stroke: mk.color, 'stroke-width': 2.5
      }));
    }
  }

  function render() {
    const sim = SSCalc.simulate(state);
    lastSim = sim;

    // Sync controls without fighting active text edits
    if (document.activeElement !== el('piaInput')) el('piaInput').value = String(state.pia);
    el('piaRange').value = String(state.pia);
    el('horizonRange').value = String(state.horizon);
    el('horizonOut').textContent = String(state.horizon);
    el('returnRange').value = String(state.realReturn);
    el('returnOut').textContent = state.realReturn.toFixed(1) + '% / yr';

    el('spousalToggle').setAttribute('aria-pressed', String(state.spousal));
    el('spousalState').textContent = state.spousal ? 'On' : 'Off';
    el('spousalPanel').hidden = !state.spousal;
    el('singleHorizonField').hidden = state.spousal;

    if (document.activeElement !== el('spousePiaInput')) el('spousePiaInput').value = String(state.spousePia);
    el('spousePiaRange').value = String(state.spousePia);
    el('primaryEndRange').value = String(state.primaryEndAge);
    el('primaryEndOut').textContent = 'Age ' + state.primaryEndAge;
    el('spouseEndRange').value = String(state.spouseEndAge);
    el('spouseEndOut').textContent = 'Age ' + state.spouseEndAge;

    for (const btn of document.querySelectorAll('[data-pia]')) {
      btn.classList.toggle('is-active', Number(btn.dataset.pia) === state.pia);
    }
    for (const btn of document.querySelectorAll('[data-ret]')) {
      btn.classList.toggle('is-active', Number(btn.dataset.ret) === state.realReturn);
    }

    // Strategy cards
    for (const age of SSCalc.CLAIM_AGES) {
      el('mo' + age).textContent = fmtDollar(sim.monthlyByClaim[age]) + '/mo';
      el('totLabel' + age).textContent = state.spousal
        ? 'Household by ' + sim.evalAge
        : 'Total by age ' + sim.evalAge;
      el('tot' + age).textContent = fmtDollar(sim.totalsAtEval[age]);
      const isWinner = sim.bestAge === age;
      el('card' + age).classList.toggle('is-winner', isWinner);
      const badge = el('win' + age);
      badge.hidden = !isWinner;
      if (isWinner) badge.textContent = 'Highest at ' + sim.evalAge;
    }

    // Crossovers
    const fmtCross = c => c ? SSCalc.formatAgeYearsMonths(c.age) : 'Not by age ' + sim.maxAge;
    el('be6267').textContent = fmtCross(sim.crossovers['62_67']);
    el('be6270').textContent = fmtCross(sim.crossovers['62_70']);
    el('be6770').textContent = fmtCross(sim.crossovers['67_70']);

    inspectAge = Math.min(sim.maxAge, Math.max(sim.startAge, inspectAge));
    renderChart(sim);
    updateInspectReadout(sim, inspectAge);
  }

  let piaOutOfRange = false;
  let spouseOutOfRange = false;

  function syncRetractedState() {
    const anyBad = piaOutOfRange || (state.spousal && spouseOutOfRange);
    for (const col of document.querySelectorAll('.results-col')) {
      col.classList.toggle('is-retracted', anyBad);
    }
    const ws = document.querySelector('.workspace');
    if (ws) ws.classList.toggle('is-retracted', anyBad);
    const shareBtn = el('shareBtn');
    if (shareBtn) shareBtn.disabled = anyBad;
  }

  function setFieldError(inputId, hintId, msg, bad) {
    const field = el(inputId);
    if (field) field.setAttribute('aria-invalid', String(bad));
    let note = el(hintId);
    if (!note && field) {
      note = document.createElement('small');
      note.id = hintId;
      note.className = 'entry-hint';
      note.setAttribute('role', 'alert');
      const anchor = field.closest('.field-head') || field.parentElement;
      anchor?.after(note);
    }
    if (note) {
      note.hidden = !bad;
      note.textContent = msg;
    }
  }

  function setPiaError(bad) {
    piaOutOfRange = Boolean(bad);
    setFieldError('piaInput', 'entryHint', 'Enter a monthly benefit between $500 and $5,500.', piaOutOfRange);
    syncRetractedState();
  }

  function setSpousePiaError(bad) {
    spouseOutOfRange = Boolean(bad);
    setFieldError('spousePiaInput', 'spouseEntryHint', "Enter a spouse's monthly benefit between $0 and $5,000.", spouseOutOfRange);
    syncRetractedState();
  }

  function parseUsdRange(rawText, minCents, maxCents) {
    const parsed = SSCalc.kit.parseStrictInputNumber(String(rawText ?? ''), {
      digits: 2,
      decimal: '.',
      group: ',',
      allowGrouping: true,
      signed: false,
      min: minCents,
      max: maxCents
    });
    if (parsed.status !== 'ok') return null;
    return Number(parsed.value) / 100;
  }

  function applyState(next, syncInspect = false) {
    setPiaError(false);
    setSpousePiaError(false);
    state = SSCalc.normalizeParams(next);
    if (syncInspect) {
      inspectAge = state.spousal
        ? Math.max(state.primaryEndAge, state.spouseEndAge)
        : state.horizon;
    }
    saveState(state);
    render();
  }

  // Input listeners
  el('piaRange').addEventListener('input', e => applyState({ ...state, pia: e.target.value }));
  el('piaInput').addEventListener('input', e => {
    const val = parseUsdRange(e.target.value, 50000n, 550000n);
    if (val === null) {
      setPiaError(true);
      return;
    }
    setPiaError(false);
    state = SSCalc.normalizeParams({ ...state, pia: val });
    saveState(state);
    render();
  });
  el('piaInput').addEventListener('blur', () => {
    const val = parseUsdRange(el('piaInput').value, 50000n, 550000n);
    if (val === null) {
      setPiaError(true);
      return;
    }
    setPiaError(false);
    state = SSCalc.normalizeParams({ ...state, pia: val });
    saveState(state);
    render();
  });

  for (const btn of document.querySelectorAll('[data-pia]')) {
    btn.addEventListener('click', () => applyState({ ...state, pia: Number(btn.dataset.pia) }));
  }

  el('horizonRange').addEventListener('input', e => applyState({ ...state, horizon: e.target.value }, true));
  el('horizonDown').addEventListener('click', () => applyState({ ...state, horizon: state.horizon - 1 }, true));
  el('horizonUp').addEventListener('click', () => applyState({ ...state, horizon: state.horizon + 1 }, true));

  el('returnRange').addEventListener('input', e => applyState({ ...state, realReturn: e.target.value }));
  for (const btn of document.querySelectorAll('[data-ret]')) {
    btn.addEventListener('click', () => applyState({ ...state, realReturn: Number(btn.dataset.ret) }));
  }

  el('spousalToggle').addEventListener('click', () => {
    applyState({ ...state, spousal: !state.spousal }, true);
  });
  el('spousePiaRange').addEventListener('input', e => applyState({ ...state, spousePia: e.target.value }));
  el('spousePiaInput').addEventListener('input', e => {
    const val = parseUsdRange(e.target.value, 0n, 500000n);
    if (val === null) {
      setSpousePiaError(true);
      return;
    }
    setSpousePiaError(false);
    state = SSCalc.normalizeParams({ ...state, spousePia: val });
    saveState(state);
    render();
  });
  el('spousePiaInput').addEventListener('blur', () => {
    const val = parseUsdRange(el('spousePiaInput').value, 0n, 500000n);
    if (val === null) {
      setSpousePiaError(true);
      return;
    }
    setSpousePiaError(false);
    state = SSCalc.normalizeParams({ ...state, spousePia: val });
    saveState(state);
    render();
  });
  el('primaryEndRange').addEventListener('input', e => applyState({ ...state, primaryEndAge: e.target.value }, true));
  el('spouseEndRange').addEventListener('input', e => applyState({ ...state, spouseEndAge: e.target.value }, true));

  // Chart pointer + keyboard scrubbing
  function scrubFromClientX(clientX) {
    if (!lastSim) return;
    const svg = el('curveChart');
    const rect = svg.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((clientX - rect.left) / rect.width) * 640;
    const padL = 56, padR = 18, plotW = 640 - padL - padR;
    const ratio = Math.min(1, Math.max(0, (svgX - padL) / plotW));
    inspectAge = Math.round(lastSim.startAge + ratio * (lastSim.maxAge - lastSim.startAge));
    updateInspectReadout(lastSim, inspectAge);
  }

  const chartWrap = el('chartWrap');
  let scrubbing = false;
  chartWrap.addEventListener('pointerdown', e => {
    scrubbing = true;
    try { chartWrap.setPointerCapture(e.pointerId); } catch {}
    scrubFromClientX(e.clientX);
  });
  chartWrap.addEventListener('pointermove', e => {
    if (scrubbing || e.pointerType === 'mouse') scrubFromClientX(e.clientX);
  });
  chartWrap.addEventListener('pointerup', () => { scrubbing = false; });
  chartWrap.addEventListener('pointercancel', () => { scrubbing = false; });
  chartWrap.addEventListener('keydown', e => {
    if (!lastSim) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); inspectAge = Math.max(lastSim.startAge, inspectAge - 1); updateInspectReadout(lastSim, inspectAge); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); inspectAge = Math.min(lastSim.maxAge, inspectAge + 1); updateInspectReadout(lastSim, inspectAge); }
    else if (e.key === 'Home') { e.preventDefault(); inspectAge = lastSim.startAge; updateInspectReadout(lastSim, inspectAge); }
    else if (e.key === 'End') { e.preventDefault(); inspectAge = lastSim.maxAge; updateInspectReadout(lastSim, inspectAge); }
  });

  // Share Scenario (R053 + R102: readable summary + URL hash, never bare URL)
  el('shareBtn').addEventListener('click', async () => {
    const sim = lastSim || SSCalc.simulate(state);
    const hash = buildShareHash(state);
    if (location.protocol !== 'file:') {
      try { history.replaceState(null, '', hash); } catch {}
    }
    const baseUrl = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/us-ss-breakeven/' + hash
      : location.origin + location.pathname + hash;
    const summary = [
      `US Social Security Breakeven (FRA 67 = ${fmtDollar(state.pia)}/mo, Return ${state.realReturn.toFixed(1)}%/yr${state.spousal ? ', Spousal ON' : ''}):`,
      `• Claim 62 (${fmtDollar(sim.monthlyByClaim[62])}/mo): ${fmtDollar(sim.totalsAtEval[62])} by age ${sim.evalAge}`,
      `• Claim 67 (${fmtDollar(sim.monthlyByClaim[67])}/mo): ${fmtDollar(sim.totalsAtEval[67])} by age ${sim.evalAge}`,
      `• Claim 70 (${fmtDollar(sim.monthlyByClaim[70])}/mo): ${fmtDollar(sim.totalsAtEval[70])} by age ${sim.evalAge}`,
      `Breakeven 67 vs 62: ${sim.crossovers['62_67'] ? SSCalc.formatAgeYearsMonths(sim.crossovers['62_67'].age) : 'None by ' + sim.maxAge} | 70 vs 67: ${sim.crossovers['67_70'] ? SSCalc.formatAgeYearsMonths(sim.crossovers['67_70'].age) : 'None by ' + sim.maxAge}`,
      baseUrl
    ].join('\n');

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Social Security Breakeven', text: summary, url: baseUrl });
        showToast(t.sharedToast);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(summary);
        showToast(t.copiedToast);
        return;
      } catch {}
    }
    if (copyViaSelection(summary)) {
      showToast(t.copiedToast);
      return;
    }
    showToast(t.shareUnavailable, 2600);
  });

  // Reset Defaults with 4.5s Undo toast (R099)
  el('resetBtn').addEventListener('click', () => {
    const prev = { ...state };
    if (location.protocol !== 'file:' && location.hash) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch {}
    }
    applyState(SSCalc.DEFAULTS, true);
    showToast(t.resetToast, 4500, prev);
  });

  toastUndo.addEventListener('click', () => {
    if (!undoState) return;
    const restored = undoState;
    hideToast();
    applyState(restored, true);
    showToast(t.undoneToast, 1800);
  });

  el('recoverBtn').addEventListener('click', () => {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    if (errorBar) errorBar.hidden = true;
    applyState(SSCalc.DEFAULTS, true);
    showToast(t.resetToast, 2200);
  });

  el('help').addEventListener('click', () => dialog.showModal());
  const helpShareBtn = el('helpShareApp');
  if (helpShareBtn && !helpShareBtn.dataset.boundShareApp) {
    helpShareBtn.dataset.boundShareApp = '1';
    helpShareBtn.addEventListener('click', async () => {
      const u = (location.protocol === 'http:' || location.protocol === 'https:')
        ? (location.origin + location.pathname)
        : 'https://peterkuo.github.io/us-ss-breakeven/';
      const title = document.title || 'Social Security Breakeven';
      if (navigator.share) {
        try { await navigator.share({ title, url: u }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try { await navigator.clipboard.writeText(u); showToast(t.copiedToast); return; } catch {}
      }
      if (copyViaSelection(u)) {
        showToast(t.copiedToast);
        return;
      }
      showToast(t.shareUnavailable, 2600);
    });
  }
  document.addEventListener('keydown', e => {
    if (e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag !== 'INPUT' && tag !== 'TEXTAREA' && !dialog.open) {
        e.preventDefault();
        dialog.showModal();
      }
    }
  });

  render();
})();

function copyViaSelection(text) {
  const field = document.createElement('textarea');
  const focus = document.activeElement;
  field.value = text;
  field.readOnly = true;
  field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
  try {
    (document.querySelector('dialog:modal') || document.body).append(field);
    field.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    field.remove();
    focus?.focus({ preventScroll: true });
  }
}

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined' || typeof document.getElementById !== 'function') return;
  function getFields() {
    var form = (document.querySelector && (document.querySelector('main form') || document.querySelector('form') || document.querySelector('main'))) || document.body;
    if (!form || typeof form.querySelectorAll !== 'function') return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    if (typeof location === 'undefined') return;
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        if (typeof el.dispatchEvent === 'function' && typeof Event === 'function') el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = typeof v.closest === 'function' ? v.closest('.kpi, .kpi-card, .metric, div') : null;
      var lblEl = card && typeof card.querySelector === 'function' ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1 && typeof document.querySelectorAll === 'function') {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = typeof location !== 'undefined' && /^https?:$/.test(location.protocol || '');
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = (document.documentElement && document.documentElement.lang) || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn || typeof btn.addEventListener !== 'function') return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      try {
        btn.disabled = !!copyBtn.disabled;
        new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
          .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
      } catch (_) {}
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      if (typeof area.focus === 'function') area.focus();
      if (typeof area.select === 'function') area.select();
    }
  }
  try {
    if (document.readyState === 'loading' && typeof document.addEventListener === 'function') {
      document.addEventListener('DOMContentLoaded', initShareResult);
    } else {
      initShareResult();
    }
  } catch (_) {}
})();
