/* Light and dark mode toggle. The choice is remembered in this browser. */
(function () {
  'use strict';
  var root = document.documentElement, btn = document.getElementById('theme-toggle');
  function sync() {
    var dark = root.getAttribute('data-theme') === 'dark';
    btn.setAttribute('aria-pressed', String(dark));
    btn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.querySelector('.theme-label').textContent = dark ? 'Light' : 'Dark';
  }
  btn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('hs-theme', next); } catch (e) { /* storage unavailable */ }
    sync();
    if (window.HSCharts) HSCharts.redrawAll();
    if (window.HSExplore) HSExplore.onTheme();
  });
  sync();
})();
