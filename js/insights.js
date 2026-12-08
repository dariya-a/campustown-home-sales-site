/* Insights P1: what happens to days on market if blank dates are treated as zero.
   The numbers in the text are computed here, so they always match the chart and table. */
(function (global) {
  'use strict';
  var fmt = HS.fmt;

  function init(valid) {
    // "Treat blank as zero": a sale missing either date gets 0 days instead of being left out.
    var rows = Array.from(HS.groupBy(valid, 'campus'), function (e) {
      var right = e[1].filter(function (r) { return r.dom !== null; }).map(function (r) { return r.dom; });
      var wrong = e[1].map(function (r) { return r.dom === null ? 0 : r.dom; });
      return { campus: e[0], right: HS.median(right), wrong: HS.median(wrong), missing: (e[1].length - right.length) / e[1].length * 100, n: e[1].length };
    });
    var rr = HS.rankDesc(rows, function (r) { return r.right; }), rw = HS.rankDesc(rows, function (r) { return r.wrong; });
    rows.forEach(function (r) { r.rankRight = rr.get(r); r.rankWrong = rw.get(r); });
    rows.sort(function (a, b) { return b.right - a.right || a.campus.localeCompare(b.campus); });

    var withDom = valid.filter(function (r) { return r.dom !== null; });
    var overallRight = HS.median(withDom.map(function (r) { return r.dom; }));
    var overallWrong = HS.median(valid.map(function (r) { return r.dom === null ? 0 : r.dom; }));
    var blank = valid.length - withDom.length;
    var biggest = rows.slice().sort(function (a, b) { return (b.right - b.wrong) - (a.right - a.wrong); })[0];
    var fastestWrong = HS.best(rows, function (r) { return r.wrong; }, false);
    var mostMissing = rows.slice().sort(function (a, b) { return b.missing - a.missing; })[0];
    var leastMissing = rows.slice().sort(function (a, b) { return a.missing - b.missing; })[0];

    var set = function (id, v) { document.getElementById(id).textContent = v; };
    set('p1-blank', fmt.int(blank));
    set('p1-blank-pct', fmt.pct(blank / valid.length * 100));
    set('p1-overall-right', fmt.one(overallRight));
    set('p1-overall-wrong', fmt.one(overallWrong));
    set('p1-big', fmt.campus(biggest.campus));
    set('p1-big-right', fmt.one(biggest.right));
    set('p1-big-wrong', fmt.one(biggest.wrong));
    set('p1-big-rank-right', ordinal(biggest.rankRight));
    set('p1-big-rank-wrong', ordinal(biggest.rankWrong));
    set('p1-big-missing', fmt.pct(biggest.missing));
    set('p1-most', fmt.campus(mostMissing.campus));
    set('p1-most-pct', fmt.pct(mostMissing.missing));
    set('p1-least', fmt.campus(leastMissing.campus));
    set('p1-least-pct', fmt.pct(leastMissing.missing));
    set('p1-fast-wrong', fmt.list(fastestWrong.map(function (r) { return fmt.campus(r.campus); })));

    document.getElementById('p1-table').innerHTML =
      '<caption class="sr-only">Median days on market by campus area under each rule</caption>' +
      '<thead><tr><th scope="col">Campus area</th><th scope="col" class="num">Missing a date</th><th scope="col" class="num">Blanks left out (our rule)</th><th scope="col" class="num">Blanks as 0</th><th scope="col" class="num">Rank change</th></tr></thead><tbody>' +
      rows.map(function (r) {
        var d = r.rankRight - r.rankWrong;
        return '<tr><td data-label="Campus area" class="txt-city">' + fmt.campus(r.campus) + '</td><td data-label="Missing a date" class="num">' + fmt.pct(r.missing) +
          '</td><td data-label="Blanks left out" class="num">' + fmt.one(r.right) + ' (#' + r.rankRight + ')</td><td data-label="Blanks as 0" class="num">' + fmt.one(r.wrong) +
          ' (#' + r.rankWrong + ')</td><td data-label="Rank change" class="num">' + (d === 0 ? '—' : (d > 0 ? '↑' : '↓') + ' ' + Math.abs(d)) + '</td></tr>';
      }).join('') + '</tbody>';

    document.getElementById('p1-box').style.height = Math.max(320, 70 + rows.length * 40) + 'px';
    HSCharts.render('p1-chart', function (t) {
      return {
        type: 'bar',
        data: { labels: rows.map(function (r) { return fmt.campus(r.campus); }), datasets: [
          { label: 'Blanks left out (used on this site)', data: rows.map(function (r) { return r.right; }), backgroundColor: t.primary, borderRadius: 3, maxBarThickness: 14 },
          { label: 'Blanks treated as 0 (wrong)', data: rows.map(function (r) { return r.wrong; }), backgroundColor: t.quiet, borderRadius: 3, maxBarThickness: 14 }] },
        options: {
          indexAxis: 'y', layout: { padding: { right: 40 } },
          plugins: {
            title: HSCharts.chartTitle('Median days on market by campus area, two ways of handling blank dates', t), legend: { position: 'top', align: 'end' },
            tooltip: { callbacks: { label: function (c) { return c.dataset.label + ': ' + fmt.days(c.raw); },
              footer: function (i) { return fmt.pct(rows[i[0].dataIndex].missing) + ' of sales are missing a date'; } } },
            datalabels: { display: true, anchor: 'end', align: 'end', offset: 3, color: t.ink, font: { size: 10, weight: '600' }, formatter: function (v) { return fmt.one(v); } }
          },
          scales: {
            x: { beginAtZero: true, title: HSCharts.axisTitle('Median days on market', t) },
            y: { title: HSCharts.axisTitle('Campus area', t), grid: { display: false }, ticks: { color: t.ink } }
          }
        }
      };
    });
  }
  function ordinal(n) { var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }

  global.HSInsights = { init: init };
})(window);
