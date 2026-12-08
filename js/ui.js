/* Small helpers for wiring form controls to the shared state. */
(function (global) {
  'use strict';

  function debounce(fn, ms) {
    var t;
    return function () { var a = arguments, self = this; clearTimeout(t); t = setTimeout(function () { fn.apply(self, a); }, ms); };
  }

  /* options: array of [value, label] */
  function fillSelect(el, options, value) {
    el.innerHTML = '';
    options.forEach(function (o) {
      var opt = document.createElement('option');
      opt.value = o[0]; opt.textContent = o[1];
      el.appendChild(opt);
    });
    el.value = value;
    if (el.value !== value && options.length) el.value = options[0][0];
  }

  /* Two-way bind a select or input to a state key. */
  function bind(id, key, opts) {
    var el = document.getElementById(id);
    opts = opts || {};
    el.value = HSState.get(key);
    var push = function () { var o = {}; o[key] = el.value; HSState.set(o); };
    if (el.tagName === 'SELECT') el.addEventListener('change', push);
    else el.addEventListener('input', debounce(push, opts.delay || 300));
    HSState.onChange(function (changed) { if (changed.indexOf(key) >= 0 && el.value !== HSState.get(key) && document.activeElement !== el) el.value = HSState.get(key); });
    return el;
  }

  /* Parse a number input: blank or invalid -> fallback. */
  function numOr(v, fallback) {
    if (v === '' || v === null || v === undefined) return fallback;
    var n = Number(String(v).replace(/[$,\s]/g, ''));
    return isFinite(n) ? n : fallback;
  }

  function emptyOverlay(boxId, show, text) {
    var box = document.getElementById(boxId);
    var el = box.querySelector('.empty');
    if (!el) { el = document.createElement('div'); el.className = 'empty'; el.setAttribute('role', 'status'); box.appendChild(el); }
    el.textContent = text || 'No sales match these settings. Try widening the range.';
    el.hidden = !show;
  }

  global.HSUI = { debounce: debounce, fillSelect: fillSelect, bind: bind, numOr: numOr, emptyOverlay: emptyOverlay };
})(window);
