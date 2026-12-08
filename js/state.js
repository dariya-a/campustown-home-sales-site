/* One shared state object for every control on the page.
   The state is mirrored in the page address, so a copied link reopens the same view. */
(function (global) {
  'use strict';

  var DEFAULTS = {
    // explore filters
    campus: '', city: '', year: '', beds: '', pmin: '', pmax: '',
    amin: '', amax: '', garage: 'any', basement: 'any', fireplace: 'any',
    // comparison and table
    cmode: 'city', ca: '', cb: '', sort: 'sales', dir: 'desc',
    // question controls
    q7beds: '3', q8min: '200000', q8max: '400000', q9city: 'Champaign, IL', q9year: '2025',
    q10campus: 'University of Illinois Urbana-Champaign', q10budget: '400000', q10beds: '3'
  };

  var state = Object.assign({}, DEFAULTS);
  var listeners = [];

  function readUrl() {
    var p = new URLSearchParams(location.search);
    Object.keys(DEFAULTS).forEach(function (k) { if (p.has(k)) state[k] = p.get(k); });
  }
  function writeUrl() {
    var p = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) { if (state[k] !== DEFAULTS[k]) p.set(k, state[k]); });
    var qs = p.toString();
    try { history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash); } catch (e) { /* file:// or sandbox */ }
  }

  function set(patch) {
    var changed = [];
    Object.keys(patch).forEach(function (k) {
      var v = patch[k] === null || patch[k] === undefined ? '' : String(patch[k]);
      if (state[k] !== v) { state[k] = v; changed.push(k); }
    });
    if (!changed.length) return;
    writeUrl();
    listeners.forEach(function (fn) { fn(changed); });
  }
  function reset(keys) {
    var patch = {};
    keys.forEach(function (k) { patch[k] = DEFAULTS[k]; });
    set(patch);
  }

  global.HSState = {
    get: function (k) { return state[k]; },
    all: function () { return Object.assign({}, state); },
    set: set, reset: reset, readUrl: readUrl, writeUrl: writeUrl,
    onChange: function (fn) { listeners.push(fn); },
    defaults: DEFAULTS
  };
})(window);
