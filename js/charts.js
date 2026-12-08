/* Theme-aware Chart.js helpers. Colors come from CSS variables, so every chart
   follows the light or dark theme and is redrawn when the theme changes. */
(function (global) {
  'use strict';

  var registry = new Map();   // canvas id -> function returning a Chart.js config

  function css(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function theme() {
    return {
      ink: css('--text-primary'),
      muted: css('--text-secondary'),
      grid: css('--gridline'),
      surface: css('--surface-2'),
      border: css('--border'),
      primary: css('--c-primary'),
      accent: css('--c-accent'),
      quiet: css('--c-quiet'),
      negative: css('--c-negative'),
      second: css('--c-second'),
      font: css('--font-body') || 'sans-serif'
    };
  }

  function applyDefaults(t) {
    Chart.defaults.font.family = t.font;
    Chart.defaults.font.size = 12;
    Chart.defaults.color = t.muted;
    Chart.defaults.borderColor = t.grid;
    Chart.defaults.maintainAspectRatio = false;
    Chart.defaults.animation.duration = 350;
    var tip = Chart.defaults.plugins.tooltip;
    tip.backgroundColor = t.surface;
    tip.titleColor = t.ink;
    tip.bodyColor = t.ink;
    tip.borderColor = t.border;
    tip.borderWidth = 1;
    tip.padding = 10;
    tip.cornerRadius = 8;
    tip.titleFont = { family: t.font, weight: '600', size: 13 };
    tip.bodyFont = { family: t.font, size: 12 };
    tip.displayColors = true;
    tip.boxPadding = 4;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxHeight = 8;
  }

  function axisTitle(text, t) {
    return { display: true, text: text, color: t.muted, font: { weight: '600', size: 12 } };
  }
  function chartTitle(text, t) {
    return { display: true, text: text, color: t.ink, align: 'start', font: { size: 14, weight: '600' }, padding: { bottom: 12 } };
  }

  function draw(id) {
    var build = registry.get(id);
    var canvas = document.getElementById(id);
    if (!build || !canvas) return;
    var existing = Chart.getChart(canvas);
    if (existing) existing.destroy();
    var t = theme();
    applyDefaults(t);
    new Chart(canvas, build(t));
  }

  /* Register (or replace) a chart and draw it now. */
  function render(id, build) {
    registry.set(id, build);
    draw(id);
  }
  function redrawAll() { registry.forEach(function (_, id) { draw(id); }); }

  /* Height for a horizontal bar chart with n bars. */
  function hHeight(n) { return Math.max(180, 70 + n * 28) + 'px'; }

  global.HSCharts = { render: render, redrawAll: redrawAll, axisTitle: axisTitle, chartTitle: chartTitle, hHeight: hHeight, theme: theme };
})(window);
