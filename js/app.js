/* Loads the data, then draws every section. */
(function () {
  'use strict';
  Chart.register(ChartDataLabels);
  Chart.defaults.plugins.datalabels = Object.assign(Chart.defaults.plugins.datalabels || {}, { display: false });

  HSState.readUrl();
  /* Wait for the web fonts (at most 3 seconds) so charts are drawn in Inter, not a fallback font. */
  var fontsReady = new Promise(function (resolve) {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(resolve);
    else resolve();
    setTimeout(resolve, 3000);
  });

  Promise.all([HS.load('data/college_town_home_sales.csv'), fontsReady]).then(function (res) {
    var all = res[0];
    var valid = all.filter(function (r) { return r.valid; });
    document.body.classList.remove('is-loading');
    document.getElementById('loading').hidden = true;
    HSQuestions.renderFixed(all, valid);
    HSInteractive.init(all, valid);
    HSExplore.init(all, valid);
    HSInsights.init(valid);
  }).catch(function (err) {
    document.getElementById('loading').innerHTML = 'The data could not be loaded. Please refresh the page.';
    console.error(err);
  });
})();
