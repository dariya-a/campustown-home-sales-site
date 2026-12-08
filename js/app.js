/* Loads the data, then draws every section. */
(function () {
  'use strict';
  Chart.register(ChartDataLabels);
  Chart.defaults.plugins.datalabels = Object.assign(Chart.defaults.plugins.datalabels || {}, { display: false });

  HSState.readUrl();
  HS.load('data/college_town_home_sales.csv').then(function (all) {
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
