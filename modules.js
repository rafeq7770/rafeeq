/* ============================================================
   modules.js — رفيق
   سجل الوحدات && إظهار/إخفاء عناصر الواجهة حسب الفرع المختار.
   أي عنصر عليه data-module="id" هيظهر بس لو الوحدة مفعّلة في الفرع.
   ============================================================ */
(function () {
  'use strict';

  var REGISTRY = {
    hub:            { label: 'الرئيسية',            icon: '🏠' },
    sessions:        { label: 'الجلسات',             icon: '🎯' },
    daily_plan:      { label: 'خطة اليوم',           icon: '📅' },
    parent_portal:   { label: 'بوابة الأهل',         icon: '👨‍👩‍👧' },
    reports:         { label: 'التقارير',            icon: '📊' },
    admin:           { label: 'الإدارة',             icon: '🛡️' },
    brands:          { label: 'الفروع',              icon: '🏛️' },
    ais:             { label: 'مؤشر الدمج (AIS)',    icon: '🏛️' },
    articulation:    { label: 'النطق والتخاطب',      icon: '🗣️' },
    language:        { label: 'اللغة',               icon: '💬' },
    fluency:         { label: 'الطلاقة',             icon: '🎙️' },
    voice:           { label: 'الصوت',               icon: '🔊' },
    fine_motor:      { label: 'المهارات الحركية الدقيقة', icon: '✋' },
    cognitive:       { label: 'الإدراك',                 icon: '🧠' },
    adl:             { label: 'الاعتمادية اليومية',      icon: '🧼' },
    behavior:        { label: 'دعم السلوك',              icon: '🌟' },
    literacy:        { label: 'القراءة والكتابة',    icon: '🔤' },
    numeracy:        { label: 'الحساب',              icon: '🔢' },
    iep:             { label: 'الخطة الفردية IEP',   icon: '📄' },
    school:          { label: 'المدرسة',             icon: '🏫' },
    teacher_portal:  { label: 'بوابة المعلم',        icon: '👩‍🏫' },
    social_stories:  { label: 'القصص الاجتماعية',   icon: '📖' },
    rhythm:          { label: 'الإيقاع',             icon: '🥁' },
    melody:          { label: 'اللحن',               icon: '🎼' },
    auditory:        { label: 'التدريب السمعي',      icon: '👂' }
  };

  function isEnabled(id, slug) {
    if (!window.rafeeqBrand) return true; // لو الجسر مش محمّل، ما نخبيش حاجة
    return window.rafeeqBrand.modules().indexOf(id) !== -1;
  }

  function apply() {
    if (!window.rafeeqBrand) return;
    var enabled = window.rafeeqBrand.modules();
    document.querySelectorAll('[data-module]').forEach(function (el) {
      var id = el.getAttribute('data-module');
      el.classList.toggle('hidden', enabled.indexOf(id) === -1);
    });
    var list = document.getElementById('module-list');
    if (list) {
      list.innerHTML = Object.keys(REGISTRY).filter(function (id) {
        return enabled.indexOf(id) !== -1;
      }).map(function (id) {
        return '<span class="module-chip">' + REGISTRY[id].icon + ' ' + REGISTRY[id].label + '</span>';
      }).join('');
    }
  }

  window.RAFEEQ_MODULES = REGISTRY;
  window.moduleEnabled = isEnabled;
  window.applyBrandModules = apply;

  window.addEventListener('rafeeq:brandchange', apply);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', apply);
  } else {
    apply();
  }
})();
