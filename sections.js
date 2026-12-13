/* ============================================================
   sections.js — رفيق | صفحة الأقسام 🗂️
   تنظيم واجهة فقط: كل قسم صفحته المستقلة وأدواته هو.
   ما بيغيّرش أي قرار سريري ولا يقرأ بيانات أطفال،
   وكل الأحداث تمر عبر data-on* إلى csp-bridge.js.
   ============================================================ */
(function () {
  'use strict';

  var ORDER = ['speech', 'skills', 'inclusion', 'academic', 'music', 'general'];
  var current = 'speech';

  function openSection(id) {
    if (ORDER.indexOf(id) === -1) id = 'speech';
    current = id;

    Array.prototype.forEach.call(document.querySelectorAll('.section-page'), function (page) {
      page.classList.toggle('hidden', page.id !== 'section-' + id);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.section-tab'), function (tab) {
      var active = tab.getAttribute('data-section') === id;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    var title = document.getElementById('section-current-title');
    if (title) {
      var tab = document.querySelector('.section-tab[data-section="' + id + '"]');
      title.textContent = tab ? tab.textContent.replace(/^\s*\S+\s*/, '').trim() : '';
    }
  }

  function openSections(id) {
    if (typeof window.navigateTo === 'function') window.navigateTo('sections');
    openSection(id || current);
  }

  window.RAFEEQ_SECTIONS = {
    ORDER: ORDER,
    openSection: openSection,
    openSections: openSections,
    current: function () { return current; }
  };
  window.openSection = openSection;
  window.openSections = openSections;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { openSection(current); }, { once: true });
  else openSection(current);
})();
