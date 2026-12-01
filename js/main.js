/* ===== Lucky Star – Tab Switching ===== */
(function () {
  'use strict';

  var tabBar = document.getElementById('tabBar');
  var panels = document.querySelectorAll('.tab-panel');
  var buttons = tabBar.querySelectorAll('.tab-btn');

  // Restore last active tab
  var savedTab = localStorage.getItem('ls-active-tab') || 'tag';
  activateTab(savedTab);

  tabBar.addEventListener('click', function (e) {
    var btn = e.target.closest('.tab-btn');
    if (!btn) return;
    var tab = btn.dataset.tab;
    activateTab(tab);
    localStorage.setItem('ls-active-tab', tab);
  });

  function activateTab(tabId) {
    buttons.forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === tabId);
    });
    panels.forEach(function (p) {
      p.classList.toggle('active', p.dataset.tab === tabId);
    });
  }
})();
