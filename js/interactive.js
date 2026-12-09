/* Q7 to Q10: answers that update when a visitor changes the settings. */
(function (global) {
  'use strict';
  var fmt = HS.fmt, S = HSState;
  var ALL, VALID, CITIES, CAMPUSES;

  function setAnswer(id, html) { document.getElementById(id).innerHTML = html; }
  function strong(s) { return '<strong>' + s + '</strong>'; }
  function hl(s) { return '<mark class="answer">' + s + '</mark>'; }
  /* Visitor amounts are clamped to the price scope: a sale above $5,000,000 is never counted. */
  function clampPrice(v, fallback) { return Math.min(HS.PRICE_MAX, Math.max(HS.PRICE_MIN, HSUI.numOr(v, fallback))); }

  /* ---------- Q7: lowest median price for an exact bedroom count ---------- */
  function q7() {
    var beds = HSUI.numOr(S.get('q7beds'), 3);
    var rows = Array.from(HS.groupBy(VALID.filter(function (r) { return r.beds === beds; }), 'city'), function (e) {
      return { city: e[0], med: HS.median(e[1].map(function (r) { return r.price; })), n: e[1].length };
    }).sort(function (a, b) { return a.med - b.med; });
    var none = !rows.length;
    HSUI.emptyOverlay('q7-box', none, 'No valid-price sales have exactly ' + beds + ' bedrooms.');
    if (none) { setAnswer('q7-answer', 'No sales in the price scope have exactly ' + strong(beds) + ' bedrooms. Choose another bedroom count.'); HSCharts.render('q7-chart', emptyChart); return; }
    var low = HS.best(rows, function (r) { return r.med; }, false), lowN = low.map(function (r) { return r.city; });
    var total = HS.sum(rows.map(function (r) { return r.n; }));
    var single = rows.filter(function (r) { return r.n < 5; });

    setAnswer('q7-answer',
      'For homes with exactly ' + strong(beds + (beds === 1 ? ' bedroom' : ' bedrooms')) + ', ' + hl(fmt.list(lowN)) +
      (low.length > 1 ? ' tie for' : ' has') + ' the lowest median sale price, ' + strong(fmt.money(low[0].med)) +
      ' (' + fmt.list(low.map(function (r) { return fmt.sales(r.n); })) + '). ' +
      fmt.int(rows.length) + ' of 18 cities ' + (rows.length === 1 ? 'has' : 'have') + ' sales at this size, ' + fmt.sales(total) + ' in all.' +
      (single.length ? ' <span class="note">Cities with fewer than 5 sales (' + fmt.list(single.map(function (r) { return r.city; })) + ') can swing on a single sale.</span>' : ''));

    document.getElementById('q7-box').style.height = HSCharts.hHeight(rows.length);
    HSCharts.render('q7-chart', function (t) {
      return {
        type: 'bar',
        data: { labels: rows.map(function (r) { return r.city; }), datasets: [{
          label: 'Median sale price', data: rows.map(function (r) { return r.med; }),
          backgroundColor: rows.map(function (r) { return lowN.indexOf(r.city) >= 0 ? t.accent : t.quiet; }), borderRadius: 4, maxBarThickness: 22 }] },
        options: {
          indexAxis: 'y', layout: { padding: { right: t.narrow ? 76 : 110 } },
          plugins: {
            title: HSCharts.chartTitle('Median sale price by city, ' + beds + '-bedroom homes', t), legend: { display: false },
            tooltip: { callbacks: { label: function (c) { return 'Median: ' + fmt.money(c.raw); }, afterLabel: function (c) { return fmt.sales(rows[c.dataIndex].n); } } },
            datalabels: { display: true, anchor: 'end', align: 'end', offset: 4, clamp: true, color: t.ink, font: { size: 11, weight: '600' },
              formatter: function (v, c) { return fmt.moneyShort(v) + (t.narrow ? ' (' : '  ·  ') + fmt.int(rows[c.dataIndex].n) + (t.narrow ? ')' : (rows[c.dataIndex].n === 1 ? ' sale' : ' sales')); } }
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Median sale price (USD)', t), ticks: { callback: function (v) { return fmt.moneyShort(v); } } },
            y: { title: HSCharts.axisTitle('City', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q8: shortest median days on market for a price range ---------- */
  function q8() {
    var lo = clampPrice(S.get('q8min'), HS.PRICE_MIN), hi = clampPrice(S.get('q8max'), HS.PRICE_MAX);
    var rows = [];
    if (lo <= hi) {
      rows = Array.from(HS.groupBy(VALID.filter(function (r) { return r.price >= lo && r.price <= hi && r.dom !== null; }), 'city'), function (e) {
        return { city: e[0], med: HS.median(e[1].map(function (r) { return r.dom; })), n: e[1].length };
      }).sort(function (a, b) { return a.med - b.med || b.n - a.n; });
    }
    var range = fmt.money(lo) + ' to ' + fmt.money(hi);
    var none = !rows.length;
    HSUI.emptyOverlay('q8-box', none, lo > hi ? 'The minimum is above the maximum.' : 'No sales with days on market fall in this price range.');
    if (none) {
      setAnswer('q8-answer', lo > hi ? 'The minimum price is above the maximum. Swap them to see results.' : 'No sales with both a list and a contract date fall between ' + strong(range) + '. Try a wider range.');
      HSCharts.render('q8-chart', emptyChart); return;
    }
    var fast = HS.best(rows, function (r) { return r.med; }, false), fastN = fast.map(function (r) { return r.city; });
    var total = HS.sum(rows.map(function (r) { return r.n; }));
    var small = rows.filter(function (r) { return r.n < 5; });

    setAnswer('q8-answer',
      'For sales from ' + strong(range) + ', ' + hl(fmt.list(fastN)) + (fast.length > 1 ? ' tie for' : ' has') +
      ' the shortest median days on market: ' + strong(fmt.days(fast[0].med)) + ' (' + fmt.list(fast.map(function (r) { return fmt.sales(r.n); })) + '). ' +
      'The chart uses ' + fmt.int(total) + ' sales that have both a list date and a contract date.' +
      (small.length ? ' <span class="note">Cities with fewer than 5 sales: ' + fmt.list(small.map(function (r) { return r.city; })) + '.</span>' : ''));

    document.getElementById('q8-box').style.height = HSCharts.hHeight(rows.length);
    HSCharts.render('q8-chart', function (t) {
      return {
        type: 'bar',
        data: { labels: rows.map(function (r) { return r.city; }), datasets: [{
          label: 'Median days on market', data: rows.map(function (r) { return r.med; }),
          backgroundColor: rows.map(function (r) { return fastN.indexOf(r.city) >= 0 ? t.accent : t.quiet; }), borderRadius: 4, maxBarThickness: 22 }] },
        options: {
          indexAxis: 'y', layout: { padding: { right: t.narrow ? 76 : 110 } },
          plugins: {
            title: HSCharts.chartTitle('Median days on market by city, ' + range, t), legend: { display: false },
            tooltip: { callbacks: { label: function (c) { return 'Median: ' + fmt.days(c.raw); }, afterLabel: function (c) { return fmt.int(rows[c.dataIndex].n) + ' sales used'; } } },
            datalabels: { display: true, anchor: 'end', align: 'end', offset: 4, clamp: true, color: t.ink, font: { size: 11, weight: '600' },
              formatter: function (v, c) { return fmt.one(v) + ' d' + (t.narrow ? ' (' : '  ·  ') + fmt.int(rows[c.dataIndex].n) + (t.narrow ? ')' : (rows[c.dataIndex].n === 1 ? ' sale' : ' sales')); } }
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Median days on market', t) },
            y: { title: HSCharts.axisTitle('City', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q9: sales per month for a city and year (all rows) ---------- */
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function q9() {
    var city = S.get('q9city'), year = HSUI.numOr(S.get('q9year'), 2025);
    var counts = MONTHS.map(function () { return 0; });
    ALL.forEach(function (r) { if (r.city === city && r.saleYear === year && r.saleMonth) counts[r.saleMonth - 1]++; });
    var total = HS.sum(counts);
    HSUI.emptyOverlay('q9-box', total === 0, 'No sales were recorded for ' + city + ' in ' + year + '.');
    if (!total) { setAnswer('q9-answer', 'No sales were recorded for ' + strong(city) + ' in ' + strong(year) + '.'); HSCharts.render('q9-chart', emptyChart); return; }
    var max = Math.max.apply(null, counts);
    var peak = counts.map(function (c, i) { return c === max ? i : -1; }).filter(function (i) { return i >= 0; });
    var active = counts.filter(function (c) { return c > 0; }).length;

    setAnswer('q9-answer',
      strong(city) + ' recorded ' + strong(fmt.sales(total)) + ' in ' + strong(year) + '. The busiest month ' +
      (peak.length > 1 ? 'was a tie between ' : 'was ') + hl(fmt.list(peak.map(function (i) { return MONTHS_LONG[i]; }))) + ' with ' + strong(fmt.sales(max)) +
      (peak.length > 1 ? ' each' : '') + '.' + (active < 12 ? ' <span class="note">Sales were recorded in ' + active + ' of 12 months.' + (year === 2026 ? ' The data was collected in March 2026, so 2026 covers only the first months of the year.' : '') + '</span>' : ''));

    HSCharts.render('q9-chart', function (t) {
      return {
        type: 'line',
        data: { labels: MONTHS, datasets: [{
          label: 'Sales', data: counts, borderColor: t.primary, backgroundColor: t.primary + '22', fill: true, tension: 0.25, cubicInterpolationMode: 'monotone', borderWidth: 2.5,
          pointRadius: counts.map(function (c) { return c === max ? 7 : 4; }),
          pointBackgroundColor: counts.map(function (c) { return c === max ? t.accent : t.primary; }),
          pointBorderColor: counts.map(function (c) { return c === max ? t.accent : t.primary; }) }] },
        options: {
          layout: { padding: { right: 16 } },
          plugins: {
            title: HSCharts.chartTitle('Sales per month, ' + city + ', ' + year, t), legend: { display: false },
            tooltip: { callbacks: { title: function (i) { return MONTHS_LONG[i[0].dataIndex] + ' ' + year; }, label: function (c) { return fmt.sales(c.raw); } } },
            datalabels: { display: true, align: 'top', offset: 6, color: function (c) { return counts[c.dataIndex] === max ? t.accent : t.muted; },
              font: function (c) { return { size: 11, weight: counts[c.dataIndex] === max ? '700' : '500' }; }, formatter: function (v) { return fmt.int(v); } }
          },
          scales: {
            // Headroom above the highest month, so its value label never runs into the title.
            y: { beginAtZero: true, grace: '18%', title: HSCharts.axisTitle('Number of sales', t), ticks: { precision: 0 } },
            x: { title: HSCharts.axisTitle('Month of sale date', t), grid: { display: false } }
          }
        }
      };
    });
  }

  /* ---------- Q10: median distance to campus for a campus, budget and minimum bedrooms ---------- */
  var medianLine = {
    id: 'medianLine',
    afterDatasetsDraw: function (chart, args, opts) {
      if (opts.value === null || opts.value === undefined) return;
      var x = chart.scales.x.getPixelForValue(opts.value), area = chart.chartArea, ctx = chart.ctx;
      ctx.save();
      ctx.strokeStyle = opts.color; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(x, area.top); ctx.lineTo(x, area.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = opts.color; ctx.font = '700 12px ' + opts.font;
      var label = 'Median ' + fmt.one(opts.value) + ' mi';
      // The label sits in the padding above the plot, so it never covers a bar.
      var w = ctx.measureText(label).width;
      ctx.textAlign = x + w / 2 > area.right ? 'right' : x - w / 2 < area.left ? 'left' : 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(label, x, area.top - 6);
      ctx.restore();
    }
  };
  function q10() {
    var campus = S.get('q10campus');
    var budget = Math.min(HS.PRICE_MAX, HSUI.numOr(S.get('q10budget'), HS.PRICE_MAX));
    var minBeds = HSUI.numOr(S.get('q10beds'), 0);
    var rows = VALID.filter(function (r) { return r.campus === campus && r.price <= budget && r.beds >= minBeds; });
    var miles = rows.map(function (r) { return r.miles; });
    var med = HS.median(miles);
    var cond = fmt.campus(campus) + ', budget up to ' + fmt.money(budget) + ', ' + minBeds + '+ bedrooms';
    HSUI.emptyOverlay('q10-box', !rows.length, 'No sales meet these conditions. Try a higher budget or fewer bedrooms.');
    if (!rows.length) { setAnswer('q10-answer', 'No sales meet these conditions (' + cond + '). Try a higher budget or fewer bedrooms.'); HSCharts.render('q10-chart', emptyChart); return; }

    setAnswer('q10-answer',
      hl(fmt.sales(rows.length)) + (rows.length === 1 ? ' meets' : ' meet') + ' the conditions (' + strong(campus) + ', sale price up to ' + strong(fmt.money(budget)) +
      ', at least ' + strong(minBeds + (minBeds === 1 ? ' bedroom' : ' bedrooms')) + '). Their median distance to campus is ' + hl(fmt.one(med) + ' miles') + '.');

    /* Bins fit the matching sales: about 15 bars over their actual range, with a round width
       (0.1, 0.25, 0.5 or 1 mile). Few sales get each bar labelled with its count. */
    var minMi = Math.min.apply(null, miles), maxMi = Math.max.apply(null, miles);
    var span = Math.max(maxMi - minMi, 0.1), width = [0.1, 0.25, 0.5, 1, 2].filter(function (w) { return span / w <= 18; })[0] || 2;
    var start = Math.floor(minMi / width) * width, nb = Math.max(1, Math.floor((maxMi - start) / width + 1e-9) + 1), bins = [];
    for (var i = 0; i < nb; i++) bins.push({ x: start + i * width + width / 2, y: 0, lo: start + i * width, hi: start + (i + 1) * width });
    miles.forEach(function (m) { bins[Math.min(nb - 1, Math.floor((m - start) / width + 1e-9))].y++; });
    var showCounts = nb <= 24;
    var widthLabel = width === 1 ? '1-mile' : width + '-mile';
    var tickStep = nb * width > 6 ? 1 : nb * width > 2 ? 0.5 : width;

    HSCharts.render('q10-chart', function (t) {
      return {
        type: 'bar',
        data: { datasets: [{ label: 'Sales', data: bins, backgroundColor: t.primary, borderColor: t.surface, borderWidth: 1, barPercentage: 1, categoryPercentage: 1 }] },
        plugins: [medianLine],
        options: {
          parsing: { xAxisKey: 'x', yAxisKey: 'y' },
          plugins: {
            title: Object.assign(HSCharts.chartTitle('Distance to campus, ' + cond, t), { padding: { bottom: 30 } }), legend: { display: false },
            medianLine: { value: med, color: t.accent, font: t.font },
            tooltip: { callbacks: {
              title: function (it) { var b = bins[it[0].dataIndex]; return fmt.one(b.lo) + ' to ' + fmt.one(b.hi) + ' miles'; },
              label: function (c) { return fmt.sales(c.raw.y); } } },
            datalabels: { display: function (c) { return showCounts && bins[c.dataIndex].y > 0; }, anchor: 'end', align: 'end', offset: 2,
              color: t.ink, font: { size: 11, weight: '600' }, formatter: function (v) { return fmt.int(v.y); } }
          },
          scales: {
            x: { type: 'linear', min: start, max: start + nb * width, offset: false,
                 ticks: { stepSize: tickStep, callback: function (v) { return (Math.round(v * 100) / 100) + ' mi'; } },
                 title: HSCharts.axisTitle('Straight-line distance to campus (miles, ' + widthLabel + ' bins)', t), grid: { display: false } },
            y: { beginAtZero: true, grace: '15%', ticks: { precision: 0 }, title: HSCharts.axisTitle('Number of sales', t) }
          }
        }
      };
    });
  }

  function emptyChart(t) {
    return { type: 'bar', data: { labels: [], datasets: [] }, options: { plugins: { legend: { display: false } }, scales: { x: { display: false }, y: { display: false } } } };
  }

  function setupControls() {
    var beds = Array.from(new Set(VALID.map(function (r) { return r.beds; }))).filter(function (b) { return b !== null; }).sort(function (a, b) { return a - b; });
    HSUI.fillSelect(document.getElementById('q7-beds'), beds.map(function (b) { return [String(b), b + (b === 1 ? ' bedroom' : ' bedrooms')]; }), S.get('q7beds'));
    HSUI.fillSelect(document.getElementById('q9-city'), CITIES.map(function (c) { return [c, c]; }), S.get('q9city'));
    var years = Array.from(new Set(ALL.map(function (r) { return r.saleYear; }))).filter(Boolean).sort();
    HSUI.fillSelect(document.getElementById('q9-year'), years.map(function (y) { return [String(y), String(y)]; }), S.get('q9year'));
    HSUI.fillSelect(document.getElementById('q10-campus'), CAMPUSES.map(function (c) { return [c, c]; }), S.get('q10campus'));
    [['q7-beds', 'q7beds'], ['q8-min', 'q8min'], ['q8-max', 'q8max'], ['q9-city', 'q9city'], ['q9-year', 'q9year'],
     ['q10-campus', 'q10campus'], ['q10-budget', 'q10budget'], ['q10-beds', 'q10beds']].forEach(function (p) { HSUI.bind(p[0], p[1]); });
  }

  function init(all, valid) {
    ALL = all; VALID = valid;
    CITIES = Array.from(new Set(all.map(function (r) { return r.city; }))).sort();
    CAMPUSES = Array.from(new Set(all.map(function (r) { return r.campus; }))).sort(function (a, b) { return fmt.campus(a).localeCompare(fmt.campus(b)); });
    setupControls();
    q7(); q8(); q9(); q10();
    HSState.onChange(function (changed) {
      if (changed.indexOf('q7beds') >= 0) q7();
      if (changed.some(function (k) { return k === 'q8min' || k === 'q8max'; })) q8();
      if (changed.some(function (k) { return k === 'q9city' || k === 'q9year'; })) q9();
      if (changed.some(function (k) { return k.indexOf('q10') === 0; })) q10();
    });
  }

  global.HSInteractive = { init: init };
})(window);
