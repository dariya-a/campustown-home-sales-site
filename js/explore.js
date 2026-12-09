/* Explore section: filters, key numbers, map, price distribution, comparison and table.
   Everything here uses valid prices ($10,000 to $5,000,000) and follows the filters.
   Q1 to Q10 are not affected by these filters. */
(function (global) {
  'use strict';
  var fmt = HS.fmt, S = HSState;
  var VALID, CITIES, CAMPUSES, CITY_CAMPUS = {}, CITY_POS = {};
  var AREA_MIN = 0, AREA_MAX = 6000, AREA_STEP = 50;
  var map, tiles, markers = {};

  /* ---------- filtering ---------- */
  function featureOk(v, want) {
    if (want === 'any') return true;
    if (want === 'yes') return v === 1;
    if (want === 'no') return v === 0;
    return v === null;            // unknown = blank in the data
  }
  function filters() {
    var st = S.all();
    var pmin = Math.max(HS.PRICE_MIN, HSUI.numOr(st.pmin, HS.PRICE_MIN));
    var pmax = Math.min(HS.PRICE_MAX, HSUI.numOr(st.pmax, HS.PRICE_MAX));
    return {
      campus: st.campus, city: st.city, year: st.year ? +st.year : null, beds: st.beds ? +st.beds : null,
      pmin: pmin, pmax: pmax,
      amin: st.amin === '' ? null : HSUI.numOr(st.amin, null), amax: st.amax === '' ? null : HSUI.numOr(st.amax, null),
      garage: st.garage, basement: st.basement, fireplace: st.fireplace
    };
  }
  function match(r, f, skipLocation) {
    if (!skipLocation) {
      if (f.campus && r.campus !== f.campus) return false;
      if (f.city && r.city !== f.city) return false;
    }
    if (f.year !== null && r.saleYear !== f.year) return false;
    if (f.beds !== null && r.beds !== f.beds) return false;
    if (r.price < f.pmin || r.price > f.pmax) return false;
    if ((f.amin !== null || f.amax !== null) && r.sqft === null) return false;
    if (f.amin !== null && r.sqft < f.amin) return false;
    if (f.amax !== null && r.sqft > f.amax) return false;
    return featureOk(r.garage, f.garage) && featureOk(r.basement, f.basement) && featureOk(r.fireplace, f.fireplace);
  }

  function summarize(rows) {
    var ppsf = rows.filter(function (r) { return r.sqft > 0; }).map(function (r) { return r.price / r.sqft; });
    return {
      n: rows.length,
      medPrice: HS.median(rows.map(function (r) { return r.price; })),
      meanPrice: HS.mean(rows.map(function (r) { return r.price; })),
      medDom: HS.median(rows.map(function (r) { return r.dom; })),
      domN: rows.filter(function (r) { return r.dom !== null; }).length,
      medArea: HS.median(rows.map(function (r) { return r.sqft > 0 ? r.sqft : null; })),
      medPpsf: HS.median(ppsf),
      medMiles: HS.median(rows.map(function (r) { return r.miles; }))
    };
  }

  /* ---------- key numbers ---------- */
  function renderKpis(rows) {
    var s = summarize(rows);
    var items = [
      ['Sales', fmt.int(s.n), 'of ' + fmt.int(VALID.length) + ' valid-price sales'],
      ['Median sale price', fmt.money(s.medPrice), 'Mean ' + fmt.money(s.meanPrice)],
      ['Median days on market', s.medDom === null ? '—' : fmt.one(s.medDom), fmt.int(s.domN) + ' sales with both dates'],
      ['Median living area', s.medArea === null ? '—' : fmt.int(s.medArea) + ' sq ft', 'Median ' + (s.medPpsf === null ? '—' : fmt.money(s.medPpsf)) + ' per sq ft'],
      ['Median distance to campus', s.medMiles === null ? '—' : fmt.one(s.medMiles) + ' mi', 'Straight-line miles']
    ];
    document.getElementById('kpis').innerHTML = items.map(function (k) {
      return '<div class="kpi"><div class="kpi-label">' + k[0] + '</div><div class="kpi-value">' + k[1] + '</div><div class="kpi-sub">' + k[2] + '</div></div>';
    }).join('');
    document.getElementById('filter-summary').textContent = describeFilters();
    var active = FILTER_KEYS.filter(function (k) { return S.get(k) !== S.defaults[k]; }).length;
    document.getElementById('filter-count').textContent = active ? String(active) : '';
  }
  function describeFilters() {
    var f = filters(), parts = [];
    if (f.city) parts.push(f.city); else if (f.campus) parts.push(fmt.campus(f.campus) + ' campus area');
    if (f.year !== null) parts.push('sold in ' + f.year);
    if (f.beds !== null) parts.push(f.beds + (f.beds === 1 ? ' bedroom' : ' bedrooms'));
    if (f.pmin > HS.PRICE_MIN || f.pmax < HS.PRICE_MAX) parts.push(fmt.money(f.pmin) + ' to ' + fmt.money(f.pmax));
    if (f.amin !== null || f.amax !== null) parts.push((f.amin !== null ? fmt.int(f.amin) : '0') + ' to ' + (f.amax !== null ? fmt.int(f.amax) : 'any') + ' sq ft');
    ['garage', 'basement', 'fireplace'].forEach(function (k) { if (f[k] !== 'any') parts.push(k + ': ' + f[k]); });
    return parts.length ? 'Showing: ' + parts.join(' · ') : 'Showing all valid-price sales. Use the filters to narrow the view.';
  }

  /* ---------- "you are filtered to one place" notice, with a one-tap way out ---------- */
  function renderPlaceNotes() {
    var city = S.get('city'), campus = S.get('campus');
    var html = '';
    if (city || campus) {
      var what = city ? '<strong>' + city + '</strong>' : 'the <strong>' + fmt.campus(campus) + '</strong> campus area';
      html = '<span>Showing only ' + what + '.</span><button type="button" class="btn btn-small" data-clear-place>Show all cities</button>';
    }
    document.querySelectorAll('[data-place-note]').forEach(function (el) { el.innerHTML = html; el.hidden = !html; });
  }

  /* ---------- map ---------- */
  function setupMap() {
    map = L.map('map', { scrollWheelZoom: false, zoomSnap: 0.25, attributionControl: true });
    setTiles();
    var bounds = [];
    CITIES.forEach(function (c) {
      var m = L.circleMarker(CITY_POS[c], { radius: 8, weight: 2 }).addTo(map);
      m.on('click', function () {
        if (S.get('city') === c) S.set({ city: '' });
        else S.set({ city: c, campus: CITY_CAMPUS[c] });
      });
      m.on('keypress', function (e) { if (e.originalEvent.key === 'Enter') m.fire('click'); });
      markers[c] = m;
      bounds.push(CITY_POS[c]);
    });
    map.fitBounds(bounds, { padding: [24, 24] });
    new ResizeObserver(function () { map.invalidateSize(); }).observe(document.getElementById('map'));
  }
  /* OpenStreetMap tiles need no API key. In dark mode the tiles are inverted with a CSS filter. */
  function setTiles() {
    if (tiles) return;
    tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 12,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);
  }
  function renderMap(f) {
    var t = HSCharts.theme();
    var base = VALID.filter(function (r) { return match(r, f, true); });
    var byCity = HS.groupBy(base, 'city');
    var maxN = Math.max.apply(null, CITIES.map(function (c) { return (byCity.get(c) || []).length; }).concat([1]));
    CITIES.forEach(function (c) {
      var rows = byCity.get(c) || [];
      var inArea = (!f.campus || CITY_CAMPUS[c] === f.campus) && (!f.city || c === f.city);
      var selected = f.city === c || (!f.city && f.campus && CITY_CAMPUS[c] === f.campus);
      var m = markers[c];
      m.setRadius(rows.length ? 5 + 17 * Math.sqrt(rows.length / maxN) : 4);
      m.setStyle({
        color: selected ? t.accent : t.primary, fillColor: selected ? t.accent : (inArea ? t.primary : t.quiet),
        fillOpacity: inArea ? 0.75 : 0.35, opacity: inArea ? 1 : 0.5, weight: selected ? 3 : 1.5
      });
      m.unbindTooltip();
      m.bindTooltip('<strong>' + c + '</strong><br>' + fmt.campus(CITY_CAMPUS[c]) + '<br>' + fmt.int(rows.length) + ' sales · median ' +
        fmt.money(HS.median(rows.map(function (r) { return r.price; }))) + '<br><em>' + (f.city === c ? 'Click to clear' : 'Click to filter') + '</em>', { direction: 'top', className: 'map-tip' });
    });
  }

  /* ---------- price distribution ---------- */
  /* Bins follow the filtered sales: the axis spans their price range, and the bin width
     is a round number chosen to give about 25 bars. Prices above the 98th percentile are
     grouped into one "and above" bar, so a few expensive homes don't squeeze the rest. */
  var NICE_WIDTHS = [1000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 250000, 500000];
  function niceWidth(span) {
    var target = span / 25;
    for (var i = 0; i < NICE_WIDTHS.length; i++) if (NICE_WIDTHS[i] >= target) return NICE_WIDTHS[i];
    return NICE_WIDTHS[NICE_WIDTHS.length - 1];
  }
  function renderHistogram(rows) {
    var prices = rows.map(function (r) { return r.price; }).sort(function (a, b) { return a - b; });
    var med = HS.median(prices);
    var bins = [], start = 0, width = 50000, nb = 0, hasTail = false, cap = 0;
    if (prices.length) {
      var lo = prices[0], p98 = prices[Math.floor((prices.length - 1) * 0.98)], hi = prices[prices.length - 1];
      width = niceWidth(Math.max(p98 - lo, 1));
      start = Math.floor(lo / width) * width;
      cap = (Math.floor(p98 / width) + 1) * width;          // first price that goes into the tail bar
      hasTail = hi >= cap;
      nb = Math.round((cap - start) / width) + (hasTail ? 1 : 0);
      for (var i = 0; i < nb; i++) bins.push(0);
      prices.forEach(function (p) { bins[Math.min(nb - 1, Math.floor((p - start) / width))]++; });
    }
    function isTail(k) { return hasTail && k === nb - 1; }
    var labels = bins.map(function (_, k) { return isTail(k) ? fmt.moneyShort(cap) + '+' : fmt.moneyShort(start + k * width); });
    var medBin = med === null ? -1 : Math.min(nb - 1, Math.floor((med - start) / width));
    HSUI.emptyOverlay('explore-hist-box', !rows.length, 'No sales match these filters. Try removing a filter or widening a range.');
    HSCharts.render('explore-hist', function (t) {
      return {
        type: 'bar',
        data: { labels: labels, datasets: [{ label: 'Sales', data: rows.length ? bins : [], barPercentage: 1, categoryPercentage: 1,
          backgroundColor: bins.map(function (_, k) { return k === medBin ? t.accent : t.primary; }), borderColor: t.surface, borderWidth: 1 }] },
        options: {
          plugins: {
            title: HSCharts.chartTitle('Distribution of sale prices' + (med !== null ? ' (median ' + fmt.money(med) + ', highlighted)' : ''), t), legend: { display: false },
            tooltip: { callbacks: {
              title: function (it) { var k = it[0].dataIndex; return isTail(k) ? fmt.money(cap) + ' and above' : fmt.money(start + k * width) + ' to ' + fmt.money(start + (k + 1) * width - 1); },
              label: function (c) { return fmt.int(c.raw) + ' sales'; } } }
          },
          scales: {
            x: { title: HSCharts.axisTitle('Sale price (' + fmt.moneyShort(width) + ' bins)', t), grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, autoSkipPadding: 12 } },
            y: { beginAtZero: true, ticks: { precision: 0 }, title: HSCharts.axisTitle('Number of sales', t) }
          }
        }
      };
    });
  }

  /* ---------- comparison ---------- */
  function compareOptions() {
    var mode = S.get('cmode');
    var list = mode === 'campus' ? CAMPUSES : CITIES;
    var opts = list.map(function (v) { return [v, mode === 'campus' ? fmt.campus(v) : v]; });
    var a = S.get('ca'), b = S.get('cb');
    if (list.indexOf(a) < 0) a = mode === 'campus' ? 'University of Illinois Urbana-Champaign' : 'Champaign, IL';
    if (list.indexOf(b) < 0) b = mode === 'campus' ? 'Purdue University' : 'West Lafayette, IN';
    HSUI.fillSelect(document.getElementById('cmp-a'), opts, a);
    HSUI.fillSelect(document.getElementById('cmp-b'), opts, b);
    document.querySelectorAll('[data-cmode]').forEach(function (btn) { btn.setAttribute('aria-pressed', String(btn.dataset.cmode === mode)); });
    return { mode: mode, a: a, b: b };
  }
  function renderCompare(f) {
    var c = compareOptions();
    var key = c.mode === 'campus' ? 'campus' : 'city';
    var base = VALID.filter(function (r) { return match(r, f, true); });
    var sa = summarize(base.filter(function (r) { return r[key] === c.a; }));
    var sb = summarize(base.filter(function (r) { return r[key] === c.b; }));
    var metrics = [
      ['Median sale price', 'medPrice', fmt.money],
      ['Number of sales', 'n', fmt.int],
      ['Median days on market', 'medDom', fmt.one],
      ['Median living area (sq ft)', 'medArea', fmt.int],
      ['Median price per sq ft', 'medPpsf', fmt.money],
      ['Median miles to campus', 'medMiles', fmt.one]
    ];
    function name(v) { return c.mode === 'campus' ? fmt.campus(v) : v; }
    var html = '<table class="cmp-table"><caption class="sr-only">Side-by-side comparison</caption><thead><tr><th scope="col">Measure</th><th scope="col" class="col-a">' + name(c.a) +
      '</th><th scope="col" class="col-b">' + name(c.b) + '</th><th scope="col">Difference</th></tr></thead><tbody>';
    metrics.forEach(function (m) {
      var va = sa[m[1]], vb = sb[m[1]];
      var diff = (va === null || vb === null || !vb) ? '—' : fmt.signedPct((va - vb) / vb * 100);
      html += '<tr><th scope="row">' + m[0] + '</th><td data-label="' + name(c.a) + '">' + m[2](va) + '</td><td data-label="' + name(c.b) + '">' + m[2](vb) +
        '</td><td data-label="Difference" class="diff">' + diff + '</td></tr>';
    });
    html += '</tbody></table><p class="caption">Difference is the first selection relative to the second. Uses the year, bedroom, price, living area and feature filters; the location filter is ignored here.</p>';
    document.getElementById('compare-out').innerHTML = html;
    var empty = !sa.n || !sb.n;
    HSUI.emptyOverlay('cmp-box', empty, 'One of the selections has no sales with these filters.');
    HSCharts.render('cmp-chart', function (t) {
      return {
        type: 'bar',
        data: { labels: ['Median sale price'], datasets: [
          { label: name(c.a), data: empty ? [] : [sa.medPrice], backgroundColor: t.accent, borderRadius: 4, maxBarThickness: 48 },
          { label: name(c.b), data: empty ? [] : [sb.medPrice], backgroundColor: t.primary, borderRadius: 4, maxBarThickness: 48 }] },
        options: {
          indexAxis: 'y', layout: { padding: { right: 60 } },
          plugins: { title: HSCharts.chartTitle('Median sale price, side by side', t), legend: { position: 'bottom' },
            tooltip: { callbacks: { label: function (x) { return x.dataset.label + ': ' + fmt.money(x.raw) + ' (' + fmt.int(x.datasetIndex ? sb.n : sa.n) + ' sales)'; } } },
            datalabels: { display: true, anchor: 'end', align: 'end', offset: 4, color: t.ink, font: { weight: '600', size: 11 }, formatter: function (v) { return fmt.moneyShort(v); } } },
          scales: { x: { beginAtZero: true, title: HSCharts.axisTitle('Median sale price (USD)', t), ticks: { maxTicksLimit: 5, callback: function (v) { return fmt.moneyShort(v); } } },
                    y: { grid: { display: false }, ticks: { display: false }, title: HSCharts.axisTitle('Selection', t) } }
        }
      };
    });
  }

  /* ---------- sortable table ---------- */
  var COLS = [
    { key: 'city', label: 'City', type: 'text' },
    { key: 'campus', label: 'Campus area', type: 'text' },
    { key: 'sales', label: 'Sales', type: 'num', f: fmt.int },
    { key: 'medPrice', label: 'Median price', type: 'num', f: fmt.money },
    { key: 'meanPrice', label: 'Mean price', type: 'num', f: fmt.money },
    { key: 'medDom', label: 'Median days on market', short: 'Days on market', type: 'num', f: fmt.one },
    { key: 'medArea', label: 'Median sq ft', type: 'num', f: fmt.int },
    { key: 'medMiles', label: 'Median miles', type: 'num', f: fmt.one }
  ];
  var ICON = {
    none: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3l3.5 4h-7z" opacity=".35"/><path d="M8 13l-3.5-4h7z" opacity=".35"/></svg>',
    asc: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3l3.5 4h-7z"/><path d="M8 13l-3.5-4h7z" opacity=".2"/></svg>',
    desc: '<svg class="sort-icon" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3l3.5 4h-7z" opacity=".2"/><path d="M8 13l-3.5-4h7z"/></svg>'
  };
  function renderTable(rows) {
    var data = Array.from(HS.groupBy(rows, 'city'), function (e) {
      var s = summarize(e[1]);
      return { city: e[0], campus: fmt.campus(CITY_CAMPUS[e[0]]), sales: s.n, medPrice: s.medPrice, meanPrice: s.meanPrice, medDom: s.medDom, medArea: s.medArea, medMiles: s.medMiles };
    });
    var sortKey = S.get('sort'), dir = S.get('dir') === 'asc' ? 1 : -1;
    var col = COLS.filter(function (c) { return c.key === sortKey; })[0] || COLS[2];
    data.sort(function (a, b) {
      var x = a[col.key], y = b[col.key];
      if (x === null) return 1; if (y === null) return -1;
      return (col.type === 'text' ? String(x).localeCompare(String(y)) : x - y) * dir;
    });
    var thead = '<tr>' + COLS.map(function (c) {
      var active = c.key === col.key, d = active ? (dir === 1 ? 'asc' : 'desc') : 'none';
      return '<th scope="col" aria-sort="' + (active ? (dir === 1 ? 'ascending' : 'descending') : 'none') + '" class="' + (c.type === 'num' ? 'num' : '') + (active ? ' sorted' : '') + '">' +
        '<button type="button" data-sort="' + c.key + '">' + c.label + ICON[d] + '</button></th>';
    }).join('') + '</tr>';
    var tbody = data.length ? data.map(function (r) {
      return '<tr' + (S.get('city') === r.city ? ' class="is-selected"' : '') + '>' + COLS.map(function (c) {
        return '<td data-label="' + (c.short || c.label) + '" class="' + (c.type === 'num' ? 'num' : 'txt-' + c.key) + '">' + (c.f ? c.f(r[c.key]) : r[c.key]) + '</td>';
      }).join('') + '</tr>';
    }).join('') : '<tr><td colspan="' + COLS.length + '" class="table-empty">No sales match these filters. Try removing a filter or widening a range.</td></tr>';
    var ms = document.getElementById('m-sort');
    if (ms && !ms.options.length) HSUI.fillSelect(ms, COLS.map(function (c) { return [c.key, c.label]; }), col.key);
    if (ms) ms.value = col.key;
    var md = document.getElementById('m-dir');
    if (md) {
      var words = col.type === 'text' ? ['A to Z', 'Z to A'] : ['Low to high', 'High to low'];
      var now = dir === 1 ? words[0] : words[1], other = dir === 1 ? words[1] : words[0];
      md.setAttribute('aria-label', 'Sorted ' + now + '. Switch to ' + other);
      md.innerHTML = (dir === 1 ? ICON.asc : ICON.desc) + '<span>' + now + '</span>';
    }
    document.getElementById('results-table').innerHTML = '<caption class="sr-only">Results by city for the current filters. Click a column header to sort.</caption><thead>' + thead + '</thead><tbody>' + tbody + '</tbody>';
  }

  /* ---------- range slider (living area) ---------- */
  function setupRange() {
    var lo = document.getElementById('area-lo'), hi = document.getElementById('area-hi');
    var inMin = document.getElementById('amin'), inMax = document.getElementById('amax');
    var fill = document.getElementById('area-fill');
    [lo, hi].forEach(function (s) { s.min = AREA_MIN; s.max = AREA_MAX; s.step = AREA_STEP; });
    function syncFromState() {
      var a = S.get('amin'), b = S.get('amax');
      lo.value = a === '' ? AREA_MIN : Math.min(AREA_MAX, Math.max(AREA_MIN, +a));
      hi.value = b === '' ? AREA_MAX : Math.min(AREA_MAX, Math.max(AREA_MIN, +b));
      if (document.activeElement !== inMin) inMin.value = a;
      if (document.activeElement !== inMax) inMax.value = b;
      var p1 = (lo.value - AREA_MIN) / (AREA_MAX - AREA_MIN) * 100, p2 = (hi.value - AREA_MIN) / (AREA_MAX - AREA_MIN) * 100;
      fill.style.left = p1 + '%'; fill.style.width = Math.max(0, p2 - p1) + '%';
      lo.setAttribute('aria-valuetext', a === '' ? 'No minimum' : fmt.int(+a) + ' square feet');
      hi.setAttribute('aria-valuetext', b === '' ? 'No maximum' : fmt.int(+b) + ' square feet');
    }
    function fromSlider(which) {
      var a = +lo.value, b = +hi.value;
      if (a > b) { if (which === 'lo') a = b; else b = a; }
      S.set({ amin: a <= AREA_MIN ? '' : a, amax: b >= AREA_MAX ? '' : b });
    }
    lo.addEventListener('input', function () { fromSlider('lo'); });
    hi.addEventListener('input', function () { fromSlider('hi'); });
    var push = HSUI.debounce(function () { S.set({ amin: inMin.value, amax: inMax.value }); }, 350);
    inMin.addEventListener('input', push); inMax.addEventListener('input', push);
    HSState.onChange(function (ch) { if (ch.indexOf('amin') >= 0 || ch.indexOf('amax') >= 0) syncFromState(); });
    syncFromState();
  }

  /* ---------- controls ---------- */
  function cityOptions() {
    var campus = S.get('campus');
    var list = CITIES.filter(function (c) { return !campus || CITY_CAMPUS[c] === campus; });
    HSUI.fillSelect(document.getElementById('f-city'), [['', campus ? 'All cities in this area' : 'All cities']].concat(list.map(function (c) { return [c, c]; })), S.get('city'));
  }
  function setupControls() {
    HSUI.fillSelect(document.getElementById('f-campus'), [['', 'All campus areas']].concat(CAMPUSES.map(function (c) { return [c, fmt.campus(c)]; })), S.get('campus'));
    cityOptions();
    var years = Array.from(new Set(VALID.map(function (r) { return r.saleYear; }))).filter(Boolean).sort();
    HSUI.fillSelect(document.getElementById('f-year'), [['', 'All years']].concat(years.map(function (y) { return [String(y), String(y)]; })), S.get('year'));
    var beds = Array.from(new Set(VALID.map(function (r) { return r.beds; }))).filter(function (b) { return b !== null; }).sort(function (a, b) { return a - b; });
    HSUI.fillSelect(document.getElementById('f-beds'), [['', 'Any']].concat(beds.map(function (b) { return [String(b), String(b)]; })), S.get('beds'));
    var feat = [['any', 'Any'], ['yes', 'Yes'], ['no', 'No'], ['unknown', 'Unknown']];
    ['garage', 'basement', 'fireplace'].forEach(function (k) { HSUI.fillSelect(document.getElementById('f-' + k), feat, S.get(k)); });

    document.getElementById('f-campus').addEventListener('change', function (e) {
      var c = e.target.value, city = S.get('city');
      S.set({ campus: c, city: city && c && CITY_CAMPUS[city] !== c ? '' : city });
    });
    HSUI.bind('f-city', 'city');
    document.getElementById('f-city').addEventListener('change', function (e) { if (e.target.value) S.set({ campus: CITY_CAMPUS[e.target.value] }); });
    [['f-year', 'year'], ['f-beds', 'beds'], ['pmin', 'pmin'], ['pmax', 'pmax'], ['f-garage', 'garage'], ['f-basement', 'basement'], ['f-fireplace', 'fireplace']]
      .forEach(function (p) { HSUI.bind(p[0], p[1]); });
    HSState.onChange(function (ch) {
      if (ch.indexOf('campus') >= 0 || ch.indexOf('city') >= 0) { document.getElementById('f-campus').value = S.get('campus'); cityOptions(); }
    });
    setupRange();

    document.getElementById('reset-filters').addEventListener('click', function () {
      S.reset(['campus', 'city', 'year', 'beds', 'pmin', 'pmax', 'amin', 'amax', 'garage', 'basement', 'fireplace']);
    });
    document.getElementById('copy-link').addEventListener('click', function () {
      var btn = this, label = btn.querySelector('span');
      function done(ok) { label.textContent = ok ? 'Link copied' : 'Copy failed: use the address bar'; btn.classList.toggle('is-done', ok); setTimeout(function () { label.textContent = 'Copy link to this view'; btn.classList.remove('is-done'); }, 2200); }
      try { navigator.clipboard.writeText(location.href).then(function () { done(true); }, function () { done(false); }); } catch (e) { done(false); }
    });

    document.querySelectorAll('[data-cmode]').forEach(function (btn) { btn.addEventListener('click', function () { S.set({ cmode: btn.dataset.cmode, ca: '', cb: '' }); }); });
    document.getElementById('cmp-a').addEventListener('change', function (e) { S.set({ ca: e.target.value }); });
    document.getElementById('cmp-b').addEventListener('change', function (e) { S.set({ cb: e.target.value }); });
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-clear-place]')) S.set({ city: '', campus: '' });
    });
    document.getElementById('m-sort').addEventListener('change', function (e) {
      var col = COLS.filter(function (c) { return c.key === e.target.value; })[0];
      S.set({ sort: col.key, dir: col.type === 'text' ? 'asc' : 'desc' });
    });
    document.getElementById('m-dir').addEventListener('click', function () { S.set({ dir: S.get('dir') === 'asc' ? 'desc' : 'asc' }); });
    document.getElementById('results-table').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-sort]'); if (!b) return;
      var k = b.dataset.sort, col = COLS.filter(function (c) { return c.key === k; })[0];
      S.set({ sort: k, dir: S.get('sort') === k ? (S.get('dir') === 'asc' ? 'desc' : 'asc') : (col.type === 'text' ? 'asc' : 'desc') });
      var again = document.querySelector('#results-table button[data-sort="' + k + '"]'); if (again) again.focus();
    });
  }

  var FILTER_KEYS = ['campus', 'city', 'year', 'beds', 'pmin', 'pmax', 'amin', 'amax', 'garage', 'basement', 'fireplace'];
  function update(changed) {
    var f = filters();
    var rows = VALID.filter(function (r) { return match(r, f, false); });
    var all = !changed;
    var filt = all || changed.some(function (k) { return FILTER_KEYS.indexOf(k) >= 0; });
    if (filt) { renderKpis(rows); renderMap(f); renderHistogram(rows); renderPlaceNotes(); }
    if (filt || changed.some(function (k) { return ['cmode', 'ca', 'cb'].indexOf(k) >= 0; })) renderCompare(f);
    if (filt || changed.some(function (k) { return k === 'sort' || k === 'dir'; })) renderTable(rows);
  }

  function init(all, valid) {
    VALID = valid;
    all.forEach(function (r) { CITY_CAMPUS[r.city] = CITY_CAMPUS[r.city] || r.campus; });
    CITIES = Object.keys(CITY_CAMPUS).sort();
    CAMPUSES = Array.from(new Set(all.map(function (r) { return r.campus; }))).sort(function (a, b) { return fmt.campus(a).localeCompare(fmt.campus(b)); });
    // Each city is placed at the median latitude and longitude of its sales.
    HS.groupBy(all, 'city').forEach(function (rows, c) {
      CITY_POS[c] = [HS.median(rows.map(function (r) { return r.lat; })), HS.median(rows.map(function (r) { return r.lng; }))];
    });
    setupControls();
    setupMap();
    update(null);
    HSState.onChange(update);
  }

  global.HSExplore = { init: init, onTheme: function () { if (map) { setTiles(); update(null); } } };
})(window);
