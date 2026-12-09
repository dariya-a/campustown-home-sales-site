/* Q1 to Q6: fixed answers for the full dataset under the site's rules. */
(function (global) {
  'use strict';
  var fmt = HS.fmt;

  function setAnswer(id, html) { document.getElementById(id).innerHTML = html; }
  function strong(s) { return '<strong>' + s + '</strong>'; }
  function hl(s) { return '<mark class="answer">' + s + '</mark>'; }

  function barLabels(t, formatter, opts) {
    return Object.assign({
      display: true, anchor: 'end', align: 'end', offset: 4, clamp: true,
      color: t.ink, font: { weight: '600', size: 11 }, formatter: formatter
    }, opts || {});
  }

  /* ---------- Q1: highest median sale price by city (valid prices) ---------- */
  function q1(valid) {
    var rows = Array.from(HS.groupBy(valid, 'city'), function (e) {
      return { city: e[0], median: HS.median(e[1].map(function (r) { return r.price; })), n: e[1].length };
    }).sort(function (a, b) { return b.median - a.median; });
    var top = HS.best(rows, function (r) { return r.median; }, true);
    var topNames = top.map(function (r) { return r.city; });
    var second = rows[top.length];

    setAnswer('q1-answer',
      hl(fmt.list(topNames)) + ' has the highest median sale price, ' + strong(fmt.money(top[0].median)) +
      ', from ' + fmt.int(top[0].n) + ' sales. ' +
      (second ? 'Next is ' + second.city + ' at ' + fmt.money(second.median) + '. ' : '') +
      'The lowest is ' + rows[rows.length - 1].city + ' at ' + fmt.money(rows[rows.length - 1].median) + '.');

    document.getElementById('q1-box').style.height = HSCharts.hHeight(rows.length);
    HSCharts.render('q1-chart', function (t) {
      return {
        type: 'bar',
        data: {
          labels: rows.map(function (r) { return r.city; }),
          datasets: [{
            label: 'Median sale price',
            data: rows.map(function (r) { return r.median; }),
            backgroundColor: rows.map(function (r) { return topNames.indexOf(r.city) >= 0 ? t.accent : t.quiet; }),
            borderRadius: 4, maxBarThickness: 22
          }]
        },
        options: {
          indexAxis: 'y',
          layout: { padding: { right: 56 } },
          plugins: {
            title: HSCharts.chartTitle('Median sale price by city', t),
            legend: { display: false },
            tooltip: { callbacks: {
              label: function (c) { return 'Median: ' + fmt.money(c.raw); },
              afterLabel: function (c) { return fmt.sales(rows[c.dataIndex].n); }
            } },
            datalabels: barLabels(t, function (v) { return fmt.moneyShort(v); })
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Median sale price (USD)', t), ticks: { callback: function (v) { return fmt.moneyShort(v); } } },
            y: { title: HSCharts.axisTitle('City', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q2: mean furthest above median, all rows ---------- */
  function q2(all) {
    var rows = Array.from(HS.groupBy(all.filter(function (r) { return r.price !== null; }), 'city'), function (e) {
      var prices = e[1].map(function (r) { return r.price; });
      var med = HS.median(prices), mn = HS.mean(prices);
      return { city: e[0], mean: mn, median: med, gap: (mn - med) / med * 100, n: prices.length, rows: e[1] };
    }).sort(function (a, b) { return b.gap - a.gap; });
    var top = HS.best(rows, function (r) { return r.gap; }, true);
    var t0 = top[0];
    var sorted = t0.rows.slice().sort(function (a, b) { return b.price - a.price; });
    var biggest = sorted[0];
    var withoutTop = HS.mean(sorted.slice(1).map(function (r) { return r.price; }));
    var over5m = t0.rows.filter(function (r) { return r.price > HS.PRICE_MAX; }).length;

    setAnswer('q2-answer',
      hl(fmt.list(top.map(function (r) { return r.city; }))) + ' has the largest gap: its mean sale price of ' +
      strong(fmt.money(t0.mean)) + ' is ' + strong(fmt.pct(t0.gap)) + ' above its median of ' + strong(fmt.money(t0.median)) +
      ' (all ' + fmt.int(t0.n) + ' rows, no price rule). ' + rows[1].city + ' is next at ' + fmt.pct(rows[1].gap) + '.' +
      '<br><span class="why">Why: a median ignores extreme values but a mean does not. ' + t0.city + ' includes a single ' +
      fmt.money(biggest.price) + ' sale' + (over5m > 1 ? ' among ' + over5m + ' sales above $5,000,000' : '') +
      '; removing just that one row lowers the city\'s mean to ' + fmt.money(withoutTop) + ', while the median barely moves.</span>');

    document.getElementById('q2-box').style.height = Math.max(320, 70 + rows.length * 40) + 'px';
    var topNames = top.map(function (r) { return r.city; });
    HSCharts.render('q2-chart', function (t) {
      return {
        type: 'bar',
        data: {
          labels: rows.map(function (r) { return r.city; }),
          datasets: [
            { label: 'Median', data: rows.map(function (r) { return r.median; }), backgroundColor: t.quiet, borderRadius: 3, maxBarThickness: 14 },
            { label: 'Mean', data: rows.map(function (r) { return r.mean; }),
              backgroundColor: rows.map(function (r) { return topNames.indexOf(r.city) >= 0 ? t.accent : t.primary; }), borderRadius: 3, maxBarThickness: 14 }
          ]
        },
        options: {
          indexAxis: 'y',
          layout: { padding: { right: 64 } },
          plugins: {
            title: HSCharts.chartTitle('Mean and median sale price by city, all rows (sorted by gap)', t),
            // The legend is set explicitly: the mean bars are blue, and only the answer's mean bar is orange.
            legend: { position: 'top', align: 'end', onClick: null, labels: { generateLabels: function () {
              return [
                { text: 'Median', fillStyle: t.quiet, strokeStyle: t.quiet, pointStyle: 'circle', fontColor: t.muted, datasetIndex: 0 },
                { text: 'Mean', fillStyle: t.primary, strokeStyle: t.primary, pointStyle: 'circle', fontColor: t.muted, datasetIndex: 1 },
                { text: 'Mean, largest gap (the answer)', fillStyle: t.accent, strokeStyle: t.accent, pointStyle: 'circle', fontColor: t.muted, datasetIndex: 1 }
              ];
            } } },
            tooltip: { callbacks: {
              label: function (c) { return c.dataset.label + ': ' + fmt.money(c.raw); },
              footer: function (items) { var r = rows[items[0].dataIndex]; return 'Mean is ' + fmt.pct(r.gap) + ' above the median'; }
            } },
            datalabels: {
              display: function (c) { return c.datasetIndex === 1; },
              anchor: 'end', align: 'end', offset: 4, color: t.ink, font: { weight: '600', size: 11 },
              formatter: function (v, c) { return '+' + fmt.pct(rows[c.dataIndex].gap); }
            }
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Sale price (USD)', t), ticks: { callback: function (v) { return fmt.moneyShort(v); } } },
            y: { title: HSCharts.axisTitle('City', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q3: rank by mean, all rows vs valid prices (slope chart) ---------- */
  function q3(all, valid) {
    function means(rows) {
      return Array.from(HS.groupBy(rows, 'city'), function (e) {
        return { city: e[0], mean: HS.mean(e[1].map(function (r) { return r.price; })) };
      });
    }
    var a = means(all.filter(function (r) { return r.price !== null; })), b = means(valid);
    var ra = HS.rankDesc(a, function (r) { return r.mean; }), rb = HS.rankDesc(b, function (r) { return r.mean; });
    var rankAll = {}, rankValid = {}, meanAll = {}, meanValid = {};
    ra.forEach(function (rank, e) { rankAll[e.city] = rank; meanAll[e.city] = e.mean; });
    rb.forEach(function (rank, e) { rankValid[e.city] = rank; meanValid[e.city] = e.mean; });
    var cities = Object.keys(rankAll).sort(function (x, y) { return rankValid[x] - rankValid[y]; });
    var changed = cities.filter(function (c) { return rankAll[c] !== rankValid[c]; });

    var parts = changed.map(function (c) {
      var d = rankAll[c] - rankValid[c];
      return hl(c) + ' ' + (d > 0 ? 'rises ' : 'falls ') + strong(Math.abs(d) + (Math.abs(d) === 1 ? ' position' : ' positions')) +
        ' <span class="nowrap">(rank ' + rankAll[c] + ' → ' + rankValid[c] + ')</span>';
    });
    setAnswer('q3-answer',
      (changed.length ? fmt.int(changed.length) + ' cities change rank when the price rule is applied: ' + fmt.list(parts) + '. ' +
        'The other ' + (cities.length - changed.length) + ' cities keep their rank.'
        : 'No city changes rank.') +
      ' Rank 1 is the highest mean. ' + (changed.length ? 'The movement comes from the sales above $5,000,000 that the rule removes, which inflate a few cities\' means.' : ''));

    HSCharts.render('q3-chart', function (t) {
      var n = cities.length;
      return {
        type: 'line',
        data: {
          labels: t.narrow ? ['All rows', 'Valid only'] : ['All rows', 'Valid prices only'],
          datasets: cities.map(function (c) {
            var moved = changed.indexOf(c) >= 0;
            return {
              label: c, data: [rankAll[c], rankValid[c]],
              borderColor: moved ? t.accent : t.quiet, backgroundColor: moved ? t.accent : t.quiet,
              borderWidth: moved ? 3 : 1.5, pointRadius: moved ? 5 : 3, pointHoverRadius: 7, order: moved ? 0 : 1
            };
          })
        },
        options: {
          layout: { padding: { left: 4, right: t.narrow ? 118 : 150 } },
          interaction: { mode: 'nearest', intersect: true },
          plugins: {
            title: HSCharts.chartTitle('City rank by mean sale price, before and after the price rule', t),
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return items[0].dataset.label; },
              label: function (c) {
                var city = c.dataset.label;
                return c.dataIndex === 0 ? 'All rows: rank ' + rankAll[city] + ', mean ' + fmt.money(meanAll[city])
                  : 'Valid prices: rank ' + rankValid[city] + ', mean ' + fmt.money(meanValid[city]);
              }
            } },
            datalabels: {
              display: function (c) { return c.dataIndex === 1; },
              align: 'right', anchor: 'center', offset: 6, clip: false,
              color: function (c) { return changed.indexOf(c.dataset.label) >= 0 ? t.accent : t.muted; },
              font: function (c) { return { size: 11, weight: changed.indexOf(c.dataset.label) >= 0 ? '700' : '400' }; },
              formatter: function (v, c) { return v + '. ' + c.dataset.label; }
            }
          },
          scales: {
            x: { offset: true, grid: { display: false }, title: HSCharts.axisTitle('Price scope', t), ticks: { color: t.ink, font: { weight: '600' } } },
            y: { reverse: true, min: 0.5, max: n + 0.5, afterBuildTicks: function (ax) { ax.ticks = []; for (var k = 1; k <= n; k++) ax.ticks.push({ value: k }); }, ticks: { stepSize: 1 }, title: Object.assign(HSCharts.axisTitle('Rank by mean sale price (1 = highest)', t), { display: !t.narrow }) }
          }
        }
      };
    });
  }

  /* ---------- Q4: % change in median price 2024 -> 2025 by campus area ---------- */
  function q4(valid) {
    var rows = Array.from(HS.groupBy(valid, 'campus'), function (e) {
      var p24 = e[1].filter(function (r) { return r.saleYear === 2024; }).map(function (r) { return r.price; });
      var p25 = e[1].filter(function (r) { return r.saleYear === 2025; }).map(function (r) { return r.price; });
      var m24 = HS.median(p24), m25 = HS.median(p25);
      return { campus: e[0], m24: m24, m25: m25, n24: p24.length, n25: p25.length, pct: (m25 - m24) / m24 * 100 };
    }).sort(function (a, b) { return b.pct - a.pct; });
    var top = HS.best(rows, function (r) { return r.pct; }, true);
    var topNames = top.map(function (r) { return r.campus; });
    var down = rows.filter(function (r) { return r.pct < 0; });

    setAnswer('q4-answer',
      hl(fmt.list(topNames)) + ' had the largest increase: the median rose ' + strong(fmt.signedPct(top[0].pct)) + ', from ' +
      fmt.money(top[0].m24) + ' in 2024 to ' + fmt.money(top[0].m25) + ' in 2025. ' +
      (down.length ? fmt.int(down.length) + (down.length === 1 ? ' campus area' : ' campus areas') + ' had a decrease: ' +
        fmt.list(down.map(function (r) { return strong(r.campus) + ' <span class="nowrap">(' + fmt.signedPct(r.pct) + ',</span> <span class="nowrap">' + fmt.money(r.m24) + ' → ' + fmt.money(r.m25) + ')</span>'; })) + '.'
        : 'No campus area had a decrease.'));

    document.getElementById('q4-box').style.height = HSCharts.hHeight(rows.length);
    HSCharts.render('q4-chart', function (t) {
      return {
        type: 'bar',
        data: {
          labels: rows.map(function (r) { return fmt.campus(r.campus); }),
          datasets: [{
            label: 'Change in median sale price',
            data: rows.map(function (r) { return r.pct; }),
            backgroundColor: rows.map(function (r) { return topNames.indexOf(r.campus) >= 0 ? t.accent : r.pct < 0 ? t.negative : t.quiet; }),
            borderRadius: 4, maxBarThickness: 22
          }]
        },
        options: {
          indexAxis: 'y',
          layout: { padding: { left: 8, right: 56 } },
          plugins: {
            title: HSCharts.chartTitle('Change in median sale price, 2024 to 2025, by campus area', t),
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return rows[items[0].dataIndex].campus; },
              label: function (c) { var r = rows[c.dataIndex]; return 'Change: ' + fmt.signedPct(r.pct); },
              afterLabel: function (c) { var r = rows[c.dataIndex]; return '2024: ' + fmt.money(r.m24) + ' (' + fmt.int(r.n24) + ' sales)\n2025: ' + fmt.money(r.m25) + ' (' + fmt.int(r.n25) + ' sales)'; }
            } },
            datalabels: {
              display: true, color: t.ink, font: { weight: '600', size: 11 }, clamp: true,
              anchor: function (c) { return c.dataset.data[c.dataIndex] < 0 ? 'start' : 'end'; },
              align: function (c) { return c.dataset.data[c.dataIndex] < 0 ? 'start' : 'end'; },
              offset: 4, formatter: function (v) { return fmt.signedPct(v); }
            }
          },
          scales: {
            x: { grace: '25%', title: HSCharts.axisTitle('Change in median sale price (%)', t), ticks: { callback: function (v) { return v + '%'; } },
                 grid: { color: function (c) { return c.tick && c.tick.value === 0 ? t.muted : t.grid; } } },
            y: { title: HSCharts.axisTitle('Campus area', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q5: median days on market by campus area ---------- */
  function q5(valid) {
    var withDom = valid.filter(function (r) { return r.dom !== null; });
    var rows = Array.from(HS.groupBy(withDom, 'campus'), function (e) {
      return { campus: e[0], med: HS.median(e[1].map(function (r) { return r.dom; })), n: e[1].length };
    }).sort(function (a, b) { return b.med - a.med || a.campus.localeCompare(b.campus); });
    var slow = HS.best(rows, function (r) { return r.med; }, true);
    var fast = HS.best(rows, function (r) { return r.med; }, false);
    var slowN = slow.map(function (r) { return r.campus; }), fastN = fast.map(function (r) { return r.campus; });

    setAnswer('q5-answer',
      'Slowest: ' + hl(fmt.list(slowN)) + ', with a median of ' + strong(fmt.days(slow[0].med)) + ' on market. ' +
      'Fastest: ' + (fast.length > 1 ? 'a ' + fast.length + '-way tie between ' : '') + hl(fmt.list(fastN)) +
      ', ' + (fast.length > 1 ? 'each with' : 'with') + ' a median of ' + strong(fmt.days(fast[0].med)) + '. ' +
      'Days on market is contract date minus list date, using the ' + fmt.int(withDom.length) + ' valid-price sales that have both dates.');

    document.getElementById('q5-box').style.height = HSCharts.hHeight(rows.length);
    HSCharts.render('q5-chart', function (t) {
      return {
        type: 'bar',
        data: {
          labels: rows.map(function (r) { return fmt.campus(r.campus); }),
          datasets: [{
            label: 'Median days on market',
            data: rows.map(function (r) { return r.med; }),
            backgroundColor: rows.map(function (r) { return slowN.indexOf(r.campus) >= 0 ? t.accent : fastN.indexOf(r.campus) >= 0 ? t.second : t.quiet; }),
            borderRadius: 4, maxBarThickness: 22
          }]
        },
        options: {
          indexAxis: 'y',
          layout: { padding: { right: 56 } },
          plugins: {
            title: HSCharts.chartTitle('Median days on market by campus area', t),
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return rows[items[0].dataIndex].campus; },
              label: function (c) { return 'Median: ' + fmt.days(c.raw); },
              afterLabel: function (c) { return fmt.int(rows[c.dataIndex].n) + ' sales with both dates'; }
            } },
            datalabels: barLabels(t, function (v) { return fmt.one(v) + ' d'; })
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Median days on market (list date to contract date)', t) },
            y: { title: HSCharts.axisTitle('Campus area', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }

  /* ---------- Q6: property tax as % of sale price by campus area ---------- */
  function q6(valid) {
    var ok = valid.filter(function (r) { return r.tax !== null && r.tax > 0 && r.tax < 0.1 * r.price; });
    var rows = Array.from(HS.groupBy(ok, 'campus'), function (e) {
      var tax = HS.sum(e[1].map(function (r) { return r.tax; })), price = HS.sum(e[1].map(function (r) { return r.price; }));
      return { campus: e[0], pct: tax / price * 100, tax: tax, price: price, n: e[1].length };
    }).sort(function (a, b) { return b.pct - a.pct; });
    var hi = HS.best(rows, function (r) { return r.pct; }, true), lo = HS.best(rows, function (r) { return r.pct; }, false);
    var hiN = hi.map(function (r) { return r.campus; }), loN = lo.map(function (r) { return r.campus; });
    function p2(v) { return v.toFixed(2) + '%'; }

    setAnswer('q6-answer',
      'Highest tax burden: ' + hl(fmt.list(hiN)) + ', where annual property tax totals ' + strong(p2(hi[0].pct)) +
      ' of total sale price (' + fmt.money(hi[0].tax) + ' of ' + fmt.money(hi[0].price) + '). ' +
      'Lowest: ' + hl(fmt.list(loN)) + ' at ' + strong(p2(lo[0].pct)) + ' (' + fmt.money(lo[0].tax) + ' of ' + fmt.money(lo[0].price) + '). ' +
      'Uses ' + fmt.int(ok.length) + ' valid-price sales with a tax amount above $0 and below 10% of the sale price; ' +
      fmt.int(valid.length - ok.length) + ' valid-price rows are left out by the tax rule.');

    HSCharts.render('q6-chart', function (t) {
      document.getElementById('q6-box').style.height = t.narrow ? HSCharts.hHeight(rows.length) : '360px';
      return {
        type: 'bar',
        data: {
          labels: rows.map(function (r) { return fmt.campus(r.campus); }),
          datasets: [{
            label: 'Tax as % of sale price', data: rows.map(function (r) { return r.pct; }),
            backgroundColor: rows.map(function (r) { return hiN.indexOf(r.campus) >= 0 ? t.accent : loN.indexOf(r.campus) >= 0 ? t.second : t.quiet; }),
            borderRadius: 4, maxBarThickness: 44
          }]
        },
        options: {
          indexAxis: t.narrow ? 'y' : 'x',
          layout: { padding: t.narrow ? { right: 52 } : {} },
          plugins: {
            title: HSCharts.chartTitle('Total annual property tax as % of total sale price', t),
            legend: { display: false },
            tooltip: { callbacks: {
              title: function (items) { return rows[items[0].dataIndex].campus; },
              label: function (c) { return 'Tax burden: ' + p2(c.raw); },
              afterLabel: function (c) { var r = rows[c.dataIndex]; return 'Tax: ' + fmt.money(r.tax) + '\nSale prices: ' + fmt.money(r.price) + '\n' + fmt.sales(r.n); }
            } },
            datalabels: barLabels(t, function (v) { return p2(v); })
          },
          scales: (function () {
            var value = { beginAtZero: true, grace: '12%', title: HSCharts.axisTitle('Tax as % of sale price', t), ticks: { callback: function (v) { return v.toFixed(1) + '%'; } } };
            var cat = { title: HSCharts.axisTitle('Campus area', t), grid: { display: false }, ticks: { color: t.ink, autoSkip: false, maxRotation: 45, minRotation: 0 } };
            return t.narrow ? { x: value, y: cat } : { y: value, x: cat };
          })()
        }
      };
    });
  }

  global.HSQuestions = {
    renderFixed: function (all, valid) { q1(valid); q2(all); q3(all, valid); q4(valid); q5(valid); q6(valid); }
  };
})(window);
