/* Loads data/college_town_home_sales.csv and provides the shared rules and statistics.
   Every number on the site is computed from these rows in the browser. */
(function (global) {
  'use strict';

  var PRICE_MIN = 10000;
  var PRICE_MAX = 5000000;
  var DAY_MS = 86400000;

  /* Short display names for campus areas. The full name from the data is used in tooltips. */
  var CAMPUS_SHORT = {
    'Purdue University': 'Purdue',
    'The Pennsylvania State University': 'Penn State',
    'The University of Iowa': 'Iowa',
    'The University of North Carolina at Chapel Hill': 'UNC Chapel Hill',
    'University of California, Davis': 'UC Davis',
    'University of Florida': 'Florida',
    'University of Georgia': 'Georgia',
    'University of Illinois Urbana-Champaign': 'Illinois (UIUC)',
    'University of Michigan': 'Michigan',
    'University of Virginia': 'Virginia',
    'University of Wisconsin-Madison': 'Wisconsin-Madison'
  };

  function num(v) {
    if (v === undefined || v === null || v === '') return null;
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  function flag(v) {            // 1 / 0 / blank -> 1 / 0 / null (blank = unknown, never "no")
    if (v === '' || v === undefined || v === null) return null;
    return Number(v) === 1 ? 1 : 0;
  }
  function dateMs(s) {          // "YYYY-MM-DD" -> UTC ms, blank -> null
    if (!s) return null;
    var p = s.split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]);
  }

  function prepare(r) {
    var list = dateMs(r.list_date), contract = dateMs(r.contract_date);
    var price = num(r.sale_price);
    return {
      id: r.listing_id,
      city: r.city + ', ' + r.state,
      campus: r.university,
      lat: num(r.latitude),
      lng: num(r.longitude),
      miles: num(r.miles_to_campus),
      price: price,
      valid: price !== null && price >= PRICE_MIN && price <= PRICE_MAX,
      saleYear: r.sale_date ? +r.sale_date.slice(0, 4) : null,
      saleMonth: r.sale_date ? +r.sale_date.slice(5, 7) : null,
      // Days on market = contract_date - list_date, only when both dates exist. A blank is not zero.
      dom: (list !== null && contract !== null) ? Math.round((contract - list) / DAY_MS) : null,
      beds: num(r.beds),
      sqft: num(r.living_area_sqft),
      yearBuilt: num(r.year_built),
      garage: flag(r.has_garage),
      basement: flag(r.has_basement),
      fireplace: flag(r.has_fireplace),
      tax: num(r.tax_annual_amount)
    };
  }

  function load(url) {
    return new Promise(function (resolve, reject) {
      Papa.parse(url, {
        download: true,
        header: true,
        dynamicTyping: false,     // keep zipcode, county_fips and parcel_number as text
        skipEmptyLines: true,
        complete: function (res) { resolve(res.data.map(prepare)); },
        error: reject
      });
    });
  }

  /* ---------- statistics ---------- */
  function median(values) {
    var a = values.filter(function (v) { return v !== null && v !== undefined; }).sort(function (x, y) { return x - y; });
    if (!a.length) return null;
    var mid = a.length >> 1;
    return a.length % 2 ? a[mid] : (a[mid - 1] + a[mid]) / 2;
  }
  function mean(values) {
    var s = 0, n = 0;
    values.forEach(function (v) { if (v !== null && v !== undefined) { s += v; n++; } });
    return n ? s / n : null;
  }
  function sum(values) { return values.reduce(function (s, v) { return s + (v || 0); }, 0); }

  function groupBy(rows, key) {
    var m = new Map();
    rows.forEach(function (r) {
      var k = typeof key === 'function' ? key(r) : r[key];
      if (k === null || k === undefined) return;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    });
    return m;
  }

  /* All keys that share the best value (ties are reported together). */
  function best(entries, valueOf, highest) {
    var vals = entries.map(valueOf).filter(function (v) { return v !== null; });
    if (!vals.length) return [];
    var target = highest ? Math.max.apply(null, vals) : Math.min.apply(null, vals);
    return entries.filter(function (e) { return valueOf(e) === target; });
  }

  /* Rank 1 = highest; equal values share a rank (competition ranking). */
  function rankDesc(entries, valueOf) {
    var sorted = entries.slice().sort(function (a, b) { return valueOf(b) - valueOf(a); });
    var ranks = new Map();
    sorted.forEach(function (e, i) {
      var prev = sorted[i - 1];
      ranks.set(e, prev && valueOf(prev) === valueOf(e) ? ranks.get(prev) : i + 1);
    });
    return ranks;
  }

  /* ---------- formatting ---------- */
  var moneyFmt = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  var intFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  var oneFmt = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  var fmt = {
    money: function (v) { return v === null ? '—' : moneyFmt.format(Math.round(v)); },
    moneyShort: function (v) {
      if (v === null) return '—';
      if (Math.abs(v) >= 1e6) return '$' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 2).replace(/\.?0+$/, '') + 'M';
      if (Math.abs(v) >= 1e3) return '$' + Math.round(v / 1e3) + 'K';
      return '$' + Math.round(v);
    },
    int: function (v) { return v === null ? '—' : intFmt.format(v); },
    one: function (v) { return v === null ? '—' : oneFmt.format(v); },
    pct: function (v) { return v === null ? '—' : oneFmt.format(v) + '%'; },
    signedPct: function (v) { return v === null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + oneFmt.format(Math.abs(v)) + '%'; },
    days: function (v) { return v === null ? '—' : oneFmt.format(v) + (v === 1 ? ' day' : ' days'); },
    list: function (items) {
      if (items.length <= 1) return items.join('');
      if (items.length === 2) return items[0] + ' and ' + items[1];
      return items.slice(0, -1).join(', ') + ', and ' + items[items.length - 1];
    },
    campus: function (c) { return CAMPUS_SHORT[c] || c; },
    sales: function (n) { return n === null ? '—' : intFmt.format(n) + (n === 1 ? ' sale' : ' sales'); }
  };

  global.HS = {
    PRICE_MIN: PRICE_MIN, PRICE_MAX: PRICE_MAX, CAMPUS_SHORT: CAMPUS_SHORT,
    load: load, median: median, mean: mean, sum: sum, groupBy: groupBy, best: best, rankDesc: rankDesc, fmt: fmt
  };
})(window);
