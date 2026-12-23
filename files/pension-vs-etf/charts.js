/* Interactive charts of the post on Fon.Te. Dinamico and the ETFs. Every <div class="pve"
   data-chart="..."> of the page becomes a chart; without JavaScript it keeps its fallback.
   No library. The results come from data.json (aggregates of the simulated paths only) and the
   arithmetic from model.js. */
(function () {
  'use strict';
  const base = document.currentScript.src;

  // --- text ------------------------------------------------------------------------------------
  const number = (x, digits = 0) => x.toLocaleString('it-IT',
    { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: 'always' });
  const euro = x => number(Math.round(x)) + ' €';
  const thousands = x => number(x / 1000) + 'k €';
  const percent = (x, digits = 1) => number(x, digits) + '%';
  /* A share of the paths. It never rounds to a certainty that the simulation did not find. */
  const share = x => {
    const p = x * 100;
    if (p >= 100) return '100%';
    if (p <= 0) return '0%';
    if (p > 99.9) return '> 99,9%';
    if (p < .1) return '< 0,1%';
    return percent(p);
  };
  const ETF = { world: 'ETF MSCI World', acwi: 'ETF MSCI ACWI' };
  const color = name => `var(--${name})`;

  // --- page elements ---------------------------------------------------------------------------
  function el(tag, attributes = {}, ...children) {
    const e = document.createElement(tag);
    for (const [key, value] of Object.entries(attributes)) {
      if (key === 'style') e.style.cssText = value; else e.setAttribute(key, value);
    }
    e.append(...children);
    return e;
  }
  function draw(parent, tag, attributes, text) {
    const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attributes)) e.setAttribute(key, value);
    if (text != null) e.textContent = text;
    parent.append(e);
    return e;
  }

  const tip = el('div', { class: 'pve-tip', role: 'status' });
  function showTip(x, y, head, rows) {
    tip.replaceChildren(el('div', {}, head), ...rows.map(([c, value, name]) => {
      const row = el('div');
      if (c) row.append(el('i', { style: `background:${c}` }));
      row.append(el('b', {}, value), name || '');
      return row;
    }));
    tip.style.display = 'block';
    tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x + 14)) + 'px';
    tip.style.top = Math.max(8, y - tip.offsetHeight - 12) + 'px';
  }
  /* One mark at a time shows its values: `shown` takes away its highlight and tells which mark it
   * is. A mouse or a pen hides the values when it leaves the mark. A finger leaves as soon as it
   * is lifted, so after a touch they stay until the next touch or a scroll (see `start`). */
  let shown = null;
  function hideTip() {
    tip.style.display = 'none';
    if (shown) shown();
    shown = null;
  }
  /* Make a mark the one on show; false if it already was. */
  function take(remove) {
    if (shown === remove) return false;
    hideTip();
    shown = remove;
    return true;
  }
  const pointerLeaves = event => { if (event.pointerType !== 'touch') hideTip(); };
  function hover(e, head, rows, light = () => {}, dim = () => {}) {
    const remove = () => dim();
    const show = event => {
      if (take(remove)) light();
      showTip(event.clientX, event.clientY, head, rows);
    };
    e.addEventListener('pointermove', show);
    e.addEventListener('pointerdown', show);
    e.addEventListener('pointerleave', pointerLeaves);
  }

  /* A table behind a "show the data" line; it stays open when the chart is drawn again. */
  function dataTable(details, head, rows) {
    const line = (cells, tag) => el('tr', {}, ...cells.map(cell => el(tag, {}, String(cell))));
    details.replaceChildren(
      el('summary', {}, 'Vedi i dati in tabella'),
      el('div', { class: 'pve-scroll' }, el('table', {},
        el('thead', {}, line(head, 'th')), el('tbody', {}, ...rows.map(row => line(row, 'td'))))));
  }
  const legend = (box, rows, line = false) => box.replaceChildren(...rows.map(([c, text]) =>
    el('span', {}, el('i', { class: line ? 'line' : '', style: `background:${c}` }), text)));

  // --- shared choices: the same salary and ETF in every chart ----------------------------------
  const state = { ral: 35000, etf: 'world', measure: 'net', employer: 1.55, year: 30, block: 12,
    draw: 7, toss: 3, fundReturn: 5.5, etfReturn: 6.5 };
  const charts = [];  // {uses: [state keys], paint}
  const syncs = {};   // state key -> functions that update its controls
  function set(key, value) {
    hideTip();  // its values are those of the chart before the change
    state[key] = value;
    (syncs[key] || []).forEach(sync => sync());
    charts.filter(chart => chart.uses.includes(key)).forEach(chart => chart.paint());
  }
  function slider(key, text, min, max, step, format) {
    const value = el('b'), input = el('input', { type: 'range', min, max, step, 'aria-label': text });
    const sync = () => {
      input.value = state[key];
      value.textContent = format(state[key]);
      input.setAttribute('aria-valuetext', format(state[key]));
    };
    input.addEventListener('input', () => set(key, +input.value));
    (syncs[key] = syncs[key] || []).push(sync);
    sync();
    return el('label', { class: 'pve-slider' }, el('span', {}, text, value), input);
  }
  let groups = 0;
  function choice(key, text, options) {
    const name = `pve-${key}-${groups++}`, box = el('div');
    for (const [value, label] of options) {
      const input = el('input', { type: 'radio', name, value });
      input.addEventListener('change', () => set(key, value));
      box.append(el('label', {}, input, el('span', {}, label)));
    }
    const sync = () => box.querySelectorAll('input').forEach(i => { i.checked = i.value === String(state[key]); });
    (syncs[key] = syncs[key] || []).push(sync);
    sync();
    return el('fieldset', { class: 'pve-choice' }, el('legend', {}, text), box);
  }
  const ralSlider = () => slider('ral', 'La tua RAL', 20000, 150000, 1000, euro);
  const etfChoice = () => choice('etf', 'Confronto con', [['world', 'MSCI World'], ['acwi', 'MSCI ACWI']]);
  const controls = (...items) => el('div', { class: 'pve-controls' }, ...items);
  const title = text => el('div', { class: 'pve-title' }, text);
  const note = (text = '') => el('p', { class: 'pve-note' }, text);

  // --- line chart with crosshair, keyboard and bands -------------------------------------------
  function ticks(max, count = 5) {
    const raw = max / count, power = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].find(m => m * power >= raw) * power, list = [];
    for (let v = 0; v <= max + step * .001; v += step) list.push(v);
    return list;
  }
  /* o: x, series [{name, color, values, low, high}], max, yTicks, yFormat, xTicks, xFormat,
     xLabel, head(x), format(value), refs [{x or y, text, below, end}], mark [x, y] */
  function lines(svg, o) {
    const width = svg.clientWidth;
    if (!width) return;
    svg.replaceChildren();
    const height = o.height || 280, left = o.left || 50, right = 12, top = 10, bottom = 42;
    svg.setAttribute('height', height);
    const first = o.x[0], last = o.x[o.x.length - 1];
    const X = v => left + (v - first) / (last - first) * (width - left - right);
    const Y = v => top + (1 - v / o.max) * (height - top - bottom);
    for (const t of o.yTicks) {
      draw(svg, 'line', { x1: left, x2: width - right, y1: Y(t), y2: Y(t), stroke: color(t ? 'grid' : 'axis') });
      draw(svg, 'text', { x: left - 8, y: Y(t) + 4, 'text-anchor': 'end' }, o.yFormat(t));
    }
    for (const t of o.xTicks) {
      draw(svg, 'text', { x: X(t), y: height - bottom + 18,
        'text-anchor': t === last ? 'end' : t === first ? 'start' : 'middle' }, (o.xFormat || String)(t));
    }
    draw(svg, 'text', { x: (left + width - right) / 2, y: height - 4, 'text-anchor': 'middle' }, o.xLabel);
    for (const ref of o.refs || []) {
      const dash = { stroke: color('soft'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' };
      if (ref.y != null) {
        draw(svg, 'line', { x1: left, x2: width - right, y1: Y(ref.y), y2: Y(ref.y), ...dash });
        draw(svg, 'text', { x: ref.end ? width - right : left + 6, y: Y(ref.y) + (ref.below ? 18 : -10),
          'text-anchor': ref.end ? 'end' : 'start' }, ref.text);
      } else {
        draw(svg, 'line', { x1: X(ref.x), x2: X(ref.x), y1: top, y2: height - bottom, ...dash });
        draw(svg, 'text', { x: X(ref.x) + 6, y: height - bottom - 10 }, ref.text);
      }
    }
    const points = values => values.map((v, i) => `${X(o.x[i]).toFixed(1)},${Y(v).toFixed(1)}`);
    for (const s of o.series) {
      if (s.low) draw(svg, 'path', { d: `M${points(s.low).join('L')}L${points(s.high).reverse().join('L')}Z`, fill: s.color, opacity: .13 });
    }
    for (const s of o.series) {
      draw(svg, 'path', { d: 'M' + points(s.values).join('L'), fill: 'none', stroke: s.color,
        'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    }
    if (o.mark) draw(svg, 'circle', { cx: X(o.mark[0]), cy: Y(o.mark[1]), r: 6, fill: o.series[0].color, stroke: color('panel'), 'stroke-width': 2 });

    const cursor = draw(svg, 'g', { visibility: 'hidden' });
    const hair = draw(cursor, 'line', { y1: top, y2: height - bottom, stroke: color('ink') });
    const dots = o.series.map(s => draw(cursor, 'circle', { r: 4.5, fill: s.color, stroke: color('panel'), 'stroke-width': 2 }));
    const remove = () => cursor.setAttribute('visibility', 'hidden');
    let at = o.x.length - 1;
    const go = (i, x, y) => {
      at = Math.max(0, Math.min(o.x.length - 1, i));
      const px = X(o.x[at]), box = svg.getBoundingClientRect();
      take(remove);
      hair.setAttribute('x1', px);
      hair.setAttribute('x2', px);
      dots.forEach((dot, j) => { dot.setAttribute('cx', px); dot.setAttribute('cy', Y(o.series[j].values[at])); });
      cursor.setAttribute('visibility', 'visible');
      showTip(x ?? box.left + px, y ?? box.top + 40, o.head(o.x[at]), o.series.map(s => [s.color,
        o.format(s.values[at]) + (s.low ? ` (${o.format(s.low[at])} – ${o.format(s.high[at])})` : ''), s.name]));
    };
    svg.onpointermove = svg.onpointerdown = event => {
      const target = first + (event.clientX - svg.getBoundingClientRect().left - left) / (width - left - right) * (last - first);
      let nearest = 0;
      o.x.forEach((x, i) => { if (Math.abs(x - target) < Math.abs(o.x[nearest] - target)) nearest = i; });
      go(nearest, event.clientX, event.clientY);
    };
    svg.onpointerleave = pointerLeaves;
    // A touch on another chart takes the focus from this one: leave the values of the other alone.
    svg.onblur = () => { if (shown === remove) hideTip(); };
    svg.onkeydown = event => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
      if (move) { event.preventDefault(); go(at + move); }
    };
  }
  const svgBox = (label, keyboard = true) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', label);
    if (keyboard) svg.setAttribute('tabindex', '0');
    return svg;
  };
  const YEARS = Array.from({ length: 30 }, (_, i) => i + 1);
  const YEAR_AXIS = { x: YEARS, xTicks: [1, 10, 20, 30], xLabel: 'anni di versamenti' };
  const PERCENT_AXIS = { max: 100, yTicks: [0, 25, 50, 75, 100], yFormat: v => v + '%' };

  /* A small seeded generator, so that every reader sees the same first draw. */
  function random(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // --- the charts ------------------------------------------------------------------------------
  function build(data, model) {
    const rules = data.settings.rules;
    const [startYear, startMonth] = data.settings.history[0].split('-').map(Number);
    const [endYear, endMonth] = data.settings.history[1].split('-').map(Number);
    const months = (endYear - startYear) * 12 + endMonth - startMonth + 1;
    const contract = `datore ${percent(rules.employer_rate * 100, 2)}`;

    return {
      /* The same net cost: what goes into each plan, by gross salary. */
      flussi(root) {
        const fundBar = el('div', { class: 'pve-bar' }), etfBar = el('div', { class: 'pve-bar' });
        const key = el('div', { class: 'pve-legend' }), text = el('p'), details = el('details');
        const svg = svgBox('Versamento annuo nell’ETF al variare della RAL');
        legend(key, [[color('you'), 'costo netto tuo'], [color('state'), 'IRPEF risparmiata'], [color('employer'), 'datore di lavoro']]);
        root.append(title('Quanto entra in ciascun piano, ogni anno'), controls(ralSlider()), key,
          el('div', {}, 'Nel fondo'), fundBar, el('div', {}, 'Nell’ETF'), etfBar, text,
          title('Quanto va nell’ETF, al variare della RAL'), svg, details,
          note('Aliquote IRPEF nazionali 2026, senza addizionali né detrazioni. Contributo del datore: 1,55% della RAL. TFR escluso.'));
        const x = Array.from({ length: 131 }, (_, i) => 20000 + i * 1000);
        const amounts = x.map(ral => model.flows(ral).etf);
        return { uses: ['ral'], paint() {
          const f = model.flows(state.ral);
          const fill = (bar, parts) => bar.replaceChildren(...parts.map(([value, name, label]) => {
            const block = el('div', { style: `width:${value / rules.contribution * 100}%;background:${color(name)};color:${name === 'you' ? '#fff' : '#141312'}` });
            if (value / rules.contribution > .16) block.textContent = euro(value);
            hover(block, label, [[null, euro(value)]]);
            return block;
          }));
          fill(fundBar, [[f.etf, 'you', 'Costo netto tuo'], [f.saving, 'state', 'IRPEF risparmiata'], [f.employer, 'employer', 'Datore di lavoro']]);
          fill(etfBar, [[f.etf, 'you', 'Costo netto tuo']]);
          text.textContent = `Versi ${euro(f.worker)}, recuperi ${euro(f.saving)} di IRPEF, il datore aggiunge ${euro(f.employer)}. ` +
            `Il tuo costo netto è ${euro(f.etf)}: per ogni euro messo nell’ETF, nel fondo ne entrano ${number(rules.contribution / f.etf, 2)}.`;
          lines(svg, { x, height: 230, left: 52, max: 4500, yTicks: [0, 1000, 2000, 3000, 4000], yFormat: v => number(v),
            xTicks: [20000, 60000, 100000, 150000], xFormat: v => v / 1000 + 'k', xLabel: 'RAL, euro',
            series: [{ name: 'nell’ETF ogni anno', color: color('you'), values: amounts }], mark: [state.ral, f.etf],
            head: ral => `RAL ${euro(ral)}`, format: euro });
          dataTable(details, ['RAL', 'Datore', 'IRPEF risparmiata', 'Nell’ETF'], x.filter(ral => ral % 10000 === 0).map(ral => {
            const g = model.flows(ral);
            return [euro(ral), euro(g.employer), euro(g.saving), euro(g.etf)];
          }));
        } };
      },

      /* Bootstrap: which months of the history make one simulated path. */
      percorso(root) {
        const svg = svgBox('Storia, mesi pescati e percorso simulato', false), text = note();
        const again = el('button', { type: 'button' }, 'Estrai un altro percorso');
        again.addEventListener('click', () => set('draw', state.draw + 1));
        root.append(title('Un futuro di 30 anni fatto di pezzi di passato'),
          controls(choice('block', 'Mesi per blocco', [[6, '6'], [12, '12'], [24, '24']]), again), svg, text);
        const names = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
        const month = i => `${names[(startMonth - 1 + i) % 12]} ${startYear + Math.floor((startMonth - 1 + i) / 12)}`;
        const ramp = [[182, 213, 248], [81, 156, 237], [27, 100, 190], [14, 45, 95]];
        const shade = i => {
          const t = i / (months - 1) * 3, j = Math.min(2, Math.floor(t));
          return `rgb(${ramp[j].map((c, k) => Math.round(c + (ramp[j + 1][k] - c) * (t - j)))})`;
        };
        return { uses: ['block', 'draw'], paint() {
          const width = svg.clientWidth, block = +state.block;
          if (!width) return;
          svg.replaceChildren();
          const rnd = random(state.draw), blocks = Math.ceil(360 / block);
          const starts = Array.from({ length: blocks }, () => Math.floor(rnd() * months));
          const path = starts.flatMap(s => Array.from({ length: block }, (_, i) => (s + i) % months)).slice(0, 360);
          const counts = Array(months).fill(0);
          path.forEach(i => counts[i]++);
          const most = Math.max(...counts), cell = width / months;
          draw(svg, 'text', { x: 0, y: 13, class: 'v' }, `La storia: ${months} mesi, dal ${startYear} (chiaro) al ${endYear} (scuro)`);
          for (let i = 0; i < months; i++) draw(svg, 'rect', { x: i * cell, y: 22, width: cell + .4, height: 24, fill: shade(i) });
          draw(svg, 'text', { x: 0, y: 70, class: 'v' }, `Quante volte ogni mese è stato pescato (massimo ${most})`);
          counts.forEach((n, i) => { if (n) draw(svg, 'rect', { x: i * cell, y: 118 - n / most * 38, width: cell + .4, height: n / most * 38, fill: color('ink') }); });
          draw(svg, 'line', { x1: 0, x2: width, y1: 118.5, y2: 118.5, stroke: color('axis') });
          for (let y = startYear; y <= endYear; y += 5) {
            draw(svg, 'text', { x: (y - startYear) * 12 * cell, y: 135, 'text-anchor': y === endYear ? 'end' : 'start' }, y);
          }
          const marks = draw(svg, 'g', {}), small = width / 120, height = 34, gap = 64;
          draw(svg, 'text', { x: 0, y: 166, class: 'v' }, 'Il percorso simulato: 30 anni, tre righe da 10');
          for (let r = 0; r < 3; r++) draw(svg, 'text', { x: 0, y: 188 + r * gap }, `anni ${r * 10 + 1}–${r * 10 + 10}`);
          for (let b = 0; b < blocks; b++) {
            const group = draw(svg, 'g', {}), from = b * block, to = Math.min(360, from + block);
            for (let m = from; m < to; m++) {
              draw(group, 'rect', { x: m % 120 * small, y: 194 + Math.floor(m / 120) * gap,
                width: m === to - 1 ? Math.max(small - 2, .5) : small + .4, height, fill: shade(path[m]) });
            }
            hover(group, `Blocco ${b + 1}`, [[null, `${month(path[from])} → ${month(path[to - 1])}`]], () => {
              for (let m = from; m < to; m++) draw(marks, 'rect', { x: path[m] * cell - .5, y: 18, width: Math.max(cell, 2) + 1, height: 32, fill: color('world') });
            }, () => marks.replaceChildren());
          }
          svg.setAttribute('height', 194 + 2 * gap + height + 4);
          const used = counts.filter(Boolean).length;
          text.textContent = `In questo percorso: ${blocks} blocchi, ${used} mesi diversi su ${months}, ${months - used} mai pescati. ` +
            'Passa sopra un blocco (o toccalo) per vedere da dove viene. Il colore indica la data, non il rendimento.';
        } };
      },

      /* Monte Carlo: the share settles as the paths grow. */
      montecarlo(root) {
        const svg = svgBox('Quota di percorsi con il fondo davanti, al crescere dei percorsi'), details = el('details'), text = note();
        const again = el('button', { type: 'button' }, 'Ripeti da capo');
        again.addEventListener('click', () => set('toss', state.toss + 1));
        root.append(title('Quanti futuri servono per fidarsi della percentuale?'), controls(ralSlider(), again), svg, details, text);
        const stops = [...new Set(Array.from({ length: 81 }, (_, i) => Math.round(10 ** (i / 20))))];
        return { uses: ['ral', 'toss'], paint() {
          const p = model.fundAhead(model.flows(state.ral).etf, 'world')[29], rnd = random(state.toss + 100);
          const shares = [];
          let wins = 0, count = 0;
          for (const stop of stops) {
            while (count < stop) { if (rnd() < p) wins++; count++; }
            shares.push(wins / count * 100);
          }
          const margin = stops.map(n => 196 * Math.sqrt(p * (1 - p) / n));
          lines(svg, { x: stops.map(Math.log10), ...PERCENT_AXIS, left: 46, height: 260,
            xTicks: [0, 1, 2, 3, 4], xFormat: v => number(10 ** v), xLabel: 'percorsi simulati (scala logaritmica)',
            series: [{ name: 'fondo davanti', color: color('fund'), values: shares }],
            refs: [{ y: p * 100, text: `con un milione di percorsi: ${share(p)}`, end: true, below: true }],
            head: v => `Dopo ${number(Math.round(10 ** v))} percorsi`, format: v => percent(v) });
          const rows = [10, 100, 1000, 10000].map(n => stops.indexOf(n));
          dataTable(details, ['Percorsi', 'Fondo davanti', 'Margine di sorteggio (95%)'],
            rows.map(i => [number(stops[i]), percent(shares[i]), `± ${percent(margin[i])}`]));
          text.textContent = `ETF MSCI World, 30 anni, RAL ${euro(state.ral)}, ${contract}. Dimostrazione: ogni percorso è un sorteggio ` +
            'con la probabilità trovata dalla simulazione vera, non una nuova simulazione dei mercati.';
        } };
      },

      /* The whole table: salaries by years. */
      matrice(root) {
        const table = el('table', { class: 'pve-matrix' });
        root.append(title('In quanti percorsi su 100 il fondo è davanti'),
          controls(etfChoice(), choice('measure', 'Valori', [['net', 'dopo le tasse finali'], ['gross', 'prima']])),
          el('div', { class: 'pve-scroll' }, table),
          note('Blu: di solito vince il fondo. Rosso: di solito vince l’ETF. Grigio: testa o croce. Contributo del datore: 1,55% della RAL.'));
        const columns = [5, 10, 15, 20, 25, 30], middle = [232, 230, 227];
        return { uses: ['etf', 'measure'], paint() {
          table.replaceChildren(el('tr', {}, el('th', { scope: 'col' }, 'RAL / anni'), ...columns.map(c => el('th', { scope: 'col' }, String(c)))),
            ...data.flows.map(row => {
              const shares = model.fundAhead(row.etf, state.etf, state.measure);
              return el('tr', {}, el('th', { scope: 'row' }, thousands(row.ral)), ...columns.map(c => {
                const v = shares[c - 1], f = Math.abs(v - .5) * 2, pole = v >= .5 ? [23, 87, 172] : [196, 44, 45];
                const rgb = middle.map((m, i) => Math.round(m + (pole[i] - m) * f));
                const ink = rgb[0] * .299 + rgb[1] * .587 + rgb[2] * .114 > 140 ? '#141312' : '#fff';
                return el('td', { style: `background:rgb(${rgb});color:${ink}` }, share(v).replace('%', ''));
              }));
            }));
        } };
      },

      /* Net value in euros of today: median and 10-90% band. */
      fascia(root) {
        const svg = svgBox('Valore netto in euro di oggi, per anno'), key = el('div', { class: 'pve-legend' });
        const heading = title(''), details = el('details');
        root.append(heading, controls(ralSlider(), etfChoice()), key, svg, details,
          note('Linea: mediana, metà dei percorsi sta sopra e metà sotto. Fascia: dal 10° al 90° percentile. Valori al netto delle tasse finali e dell’inflazione dello stesso percorso.'));
        return { uses: ['ral', 'etf'], paint() {
          const amount = model.flows(state.ral).etf, fund = data.percentiles_net_real.fund;
          const per = data.percentiles_net_real[`etf_${state.etf}`];
          const etf = Object.fromEntries(['p10', 'p50', 'p90'].map(p => [p, per[p].map(v => v * amount)]));
          const top = Math.max(fund.p90[29], etf.p90[29]), scale = ticks(top);
          heading.textContent = `Quanto vale, in euro di oggi, con ${euro(state.ral)} di RAL`;
          legend(key, [[color('fund'), 'Fon.Te. Dinamico (nuova composizione)'], [color(state.etf), ETF[state.etf]]], true);
          lines(svg, { ...YEAR_AXIS, height: 320, left: 52, max: Math.max(top * 1.03, scale[scale.length - 1]),
            yTicks: scale, yFormat: v => v ? number(v / 1000) + 'k' : '0',
            series: [{ name: 'Fon.Te.', color: color('fund'), values: fund.p50, low: fund.p10, high: fund.p90 },
              { name: ETF[state.etf], color: color(state.etf), values: etf.p50, low: etf.p10, high: etf.p90 }],
            head: y => `Dopo ${y} anni, euro di oggi`, format: thousands });
          dataTable(details, ['Anno', 'Fondo 10°', 'Fondo mediana', 'Fondo 90°', 'ETF 10°', 'ETF mediana', 'ETF 90°'],
            YEARS.map((y, i) => [y, ...[fund, etf].flatMap(plan => ['p10', 'p50', 'p90'].map(p => euro(plan[p][i])))]));
        } };
      },

      /* Where the mean value after 30 years comes from. */
      soldi(root) {
        const svg = svgBox('Scomposizione del valore medio dopo 30 anni', false), key = el('div', { class: 'pve-legend' }), details = el('details');
        const parts = [['you', 'costo netto tuo'], ['state', 'IRPEF risparmiata'], ['employer', 'datore di lavoro'], ['gains', 'guadagni di mercato']];
        const taxes = [['yearly_tax', 'imposta annua o bollo'], ['exit_tax', 'imposta all’uscita']];
        legend(key, [...parts.map(([name, text]) => [color(name), text]), [color('tax'), 'tasse e bollo']]);
        root.append(title('Da dove vengono i soldi dopo 30 anni'), controls(ralSlider(), etfChoice()), key, svg, details,
          note('Media di tutti i percorsi, in euro nominali. A sinistra dello zero quello che si perde in tasse.'));
        const split = (ral, name) => {
          const f = model.flows(ral), means = data.means_nominal, years = data.settings.years, per = means[`etf_${name}`];
          return [{ you: f.etf * years, state: f.saving * years, employer: f.employer * years, ...means.fund },
            { you: f.etf * years, state: 0, employer: 0, ...Object.fromEntries(Object.entries(per).map(([k, v]) => [k, v * f.etf])) }];
        };
        // One scale for every salary, so that moving the slider moves the bars and not the axis.
        const extremes = [20000, 27000, 30000, 150000].flatMap(ral => ['world', 'acwi'].flatMap(name => split(ral, name)));
        const low = Math.min(...extremes.map(a => a.yearly_tax + a.exit_tax));
        const high = Math.max(...extremes.map(a => a.you + a.state + a.employer + a.gains));
        return { uses: ['ral', 'etf'], paint() {
          const width = svg.clientWidth;
          if (!width) return;
          svg.replaceChildren();
          svg.setAttribute('height', 172);
          const X = v => (v - low) / (high - low) * width, plans = split(state.ral, state.etf);
          plans.forEach((plan, i) => {
            const y = i * 86;
            draw(svg, 'text', { x: 0, y: y + 14, class: 'v' }, `${i ? ETF[state.etf] : 'Fon.Te. Dinamico'}: ${euro(plan.net)} netti in media`);
            const bar = (from, to, name, text, value) => {
              const rect = draw(svg, 'rect', { x: X(from), y: y + 24, width: Math.max(0, X(to) - X(from) - 2), height: 24, rx: 3, fill: color(name) });
              hover(rect, text, [[color(name), euro(value)]]);
            };
            let sum = 0;
            for (const [name, text] of parts) {
              if (plan[name]) bar(sum, sum + plan[name], name, text, plan[name]);
              sum += plan[name];
            }
            sum = 0;
            for (const [name, text] of taxes) { bar(sum + plan[name], sum, 'tax', text, plan[name]); sum += plan[name]; }
            draw(svg, 'line', { x1: X(0) - 1, x2: X(0) - 1, y1: y + 20, y2: y + 52, stroke: color('ink') });
            draw(svg, 'text', { x: X(0) - 1, y: y + 66, 'text-anchor': 'middle' }, '0');
          });
          dataTable(details, ['Voce', 'Fon.Te.', ETF[state.etf]],
            [...parts, ...taxes, ['net', 'valore netto medio']].map(([name, text]) => [text, euro(plans[0][name]), euro(plans[1][name])]));
        } };
      },

      /* Any salary, any employer's share, any year. */
      caso(root) {
        const big = el('div', { class: 'pve-big', 'aria-live': 'polite' }), text = el('p'), even = el('p');
        const svg = svgBox('Quota di percorsi con il fondo davanti, anno per anno'), key = el('div', { class: 'pve-legend' }), details = el('details');
        legend(key, [[color('world'), 'contro ETF MSCI World'], [color('acwi'), 'contro ETF MSCI ACWI']], true);
        root.append(title('Il tuo caso'),
          controls(ralSlider(), slider('employer', 'Contributo del datore', 0, 3, .05, v => percent(v, 2)), slider('year', 'Anni di versamenti', 1, 30, 1, String), etfChoice()),
          big, text, even, key, svg, details,
          note('Nel fondo entrano sempre 5.300 € l’anno, datore compreso. Metti 0% se il tuo datore non versa nulla.'));
        return { uses: ['ral', 'employer', 'year', 'etf'], paint() {
          const f = model.flows(state.ral, state.employer / 100), shares = { world: model.fundAhead(f.etf, 'world'), acwi: model.fundAhead(f.etf, 'acwi') };
          big.textContent = share(shares[state.etf][state.year - 1]);
          const years = state.year === 1 ? '1 anno' : `${state.year} anni`;
          text.textContent = `dei percorsi vede il fondo davanti all’${ETF[state.etf]} dopo ${years}, tasse finali comprese. ` +
            `Nel fondo entrano ${euro(rules.contribution)} l’anno, nell’ETF il tuo costo netto: ${euro(f.etf)}.`;
          const amount = model.evenAmount(state.etf, state.year);
          even.textContent = amount == null
            ? `Anche con ${euro(rules.contribution)} l’anno nell’ETF, dopo ${years} il fondo sarebbe davanti in più di metà dei percorsi.`
            : `Per arrivare a testa o croce, nell’ETF dovresti mettere circa ${euro(Math.round(amount / 10) * 10)} l’anno.`;
          lines(svg, { ...YEAR_AXIS, ...PERCENT_AXIS, left: 46, height: 270,
            series: ['world', 'acwi'].map(name => ({ name: 'contro ' + ETF[name], color: color(name), values: shares[name].map(v => v * 100) })),
            refs: [{ y: 50, text: '50%: testa o croce', below: true }], head: y => `Dopo ${y} anni, fondo davanti`, format: v => share(v / 100) });
          dataTable(details, ['Anno', 'contro World', 'contro ACWI'], YEARS.map((y, i) => [y, share(shares.world[i]), share(shares.acwi[i])]));
        } };
      },

      /* The same question under other assumptions. */
      varianti(root) {
        const svg = svgBox('Quota di percorsi con il fondo davanti, per variante', false), details = el('details');
        const names = { base: 'Caso base (blocchi di 12 mesi)', 'blocks of 6 months': 'Blocchi di 6 mesi', 'blocks of 24 months': 'Blocchi di 24 mesi',
          'credit as government bonds': 'Credito sostituito da titoli di Stato', 'fund cost: whole TER': 'Fondo con il costo totale 2025 (0,27%)' };
        root.append(title('Quanto contano le ipotesi (30 anni, dopo le tasse finali)'), controls(ralSlider(), etfChoice()), svg, details,
          note(`Quota di percorsi con il fondo davanti, ${contract}. La linea tratteggiata è il caso base.`));
        return { uses: ['ral', 'etf'], paint() {
          const width = svg.clientWidth;
          if (!width) return;
          svg.replaceChildren();
          const amount = model.flows(state.ral).etf;
          const rows = data.sensitivity_last_year_net.map(run => [names[run.label] || run.label,
            ...['world', 'acwi'].map(name => model.interpolate(run.fund_ahead[name], amount))]);
          const pick = state.etf === 'world' ? 1 : 2, low = 40, high = 100, X = v => 6 + (v * 100 - low) / (high - low) * (width - 80);
          const height = rows.length * 46 + 34;
          svg.setAttribute('height', height);
          for (let t = low; t <= high; t += width < 480 ? 20 : 10) {
            draw(svg, 'line', { x1: X(t / 100), x2: X(t / 100), y1: 4, y2: height - 28, stroke: color('grid') });
            draw(svg, 'text', { x: X(t / 100), y: height - 10, 'text-anchor': t === low ? 'start' : 'middle' }, t + '%');
          }
          draw(svg, 'line', { x1: X(rows[0][pick]), x2: X(rows[0][pick]), y1: 4, y2: height - 28, stroke: color('soft'), 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
          rows.forEach((row, i) => {
            const label = draw(svg, 'text', { x: 0, y: i * 46 + 15 }, row[0]), box = label.getBBox();
            const back = draw(svg, 'rect', { x: box.x, y: box.y, width: box.width + 6, height: box.height, fill: color('panel') });
            svg.insertBefore(back, label);
            const dot = draw(svg, 'circle', { cx: X(row[pick]), cy: i * 46 + 30, r: 6, fill: color(state.etf), stroke: color('panel'), 'stroke-width': 2 });
            draw(svg, 'text', { x: width, y: i * 46 + 35, 'text-anchor': 'end', class: 'v' }, share(row[pick]));
            hover(dot, row[0], [[color(state.etf), share(row[pick]), ETF[state.etf]]]);
          });
          dataTable(details, ['Variante', 'contro World', 'contro ACWI'], rows.map(row => [row[0], share(row[1]), share(row[2])]));
        } };
      },

      /* Constant returns chosen by the reader. */
      laboratorio(root) {
        const svg = svgBox('Valore netto dei due piani a rendimento costante'), key = el('div', { class: 'pve-legend' }), text = el('p'), details = el('details');
        legend(key, [[color('fund'), 'Fon.Te., netto'], [color('world'), 'ETF, netto']], true);
        root.append(title('E se i mercati rendessero diversamente?'),
          controls(ralSlider(), slider('fundReturn', 'Rendimento lordo del fondo', 0, 10, .25, v => percent(v, 2)), slider('etfReturn', 'Rendimento lordo dell’ETF', 0, 12, .25, v => percent(v, 2))),
          key, svg, text, details,
          note('Rendimenti annui costanti scelti da te, valori nominali. Si assume che un quinto del guadagno del fondo venga da titoli di Stato.'));
        return { uses: ['ral', 'fundReturn', 'etfReturn'], paint() {
          const monthly = v => (1 + v / 100) ** (1 / 12) - 1, amount = model.flows(state.ral).etf;
          const fund = model.fundPlan(monthly(state.fundReturn), monthly(state.fundReturn) * .2);
          const etf = model.etfPlan(monthly(state.etfReturn)).map(v => v * amount), top = Math.max(fund[29], etf[29]), scale = ticks(top);
          lines(svg, { ...YEAR_AXIS, height: 270, left: 52, max: Math.max(top * 1.04, scale[scale.length - 1]), yTicks: scale,
            yFormat: v => v ? number(v / 1000) + 'k' : '0', head: y => `Dopo ${y} anni, netto`, format: euro,
            series: [{ name: 'Fon.Te.', color: color('fund'), values: fund }, { name: 'ETF', color: color('world'), values: etf }] });
          let low = -5, high = 40;
          for (let i = 0; i < 50; i++) {
            const middle = (low + high) / 2;
            if (model.etfPlan(monthly(middle))[29] * amount < fund[29]) low = middle; else high = middle;
          }
          const gap = low - state.fundReturn;
          text.replaceChildren(`Dopo 30 anni il fondo vale ${euro(fund[29])}, l’ETF ${euro(etf[29])}. Per pareggiare, l’ETF dovrebbe rendere il `,
            el('b', {}, percent(low, 2)), ` l’anno, ${number(Math.abs(gap), 2)} punti ${gap >= 0 ? 'più' : 'meno'} del fondo.`);
          dataTable(details, ['Anno', 'Fon.Te. netto', 'ETF netto'], YEARS.map((y, i) => [y, euro(fund[i]), euro(etf[i])]));
        } };
      },
    };
  }

  // --- start -----------------------------------------------------------------------------------
  async function start() {
    const answer = await fetch(new URL('data.json', base));
    if (!answer.ok) throw new Error(`data.json: ${answer.status}`);
    const data = await answer.json(), builders = build(data, window.pveModel(data));
    document.body.append(tip);
    for (const root of document.querySelectorAll('.pve[data-chart]')) {
      const builder = builders[root.dataset.chart];
      if (!builder) continue;
      root.replaceChildren();
      charts.push(builder(root));
    }
    const paint = () => charts.forEach(chart => chart.paint());
    paint();
    let width = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== width) { width = innerWidth; hideTip(); paint(); } });
    addEventListener('scroll', hideTip, { passive: true });
    // Before the mark under the finger shows its own values.
    addEventListener('pointerdown', hideTip, { capture: true });
  }
  start().catch(error => console.error('pension-vs-etf charts:', error));  // the fallback stays
})();
