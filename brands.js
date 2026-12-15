/* ============================================================
   brands.js — رفيق (العلامة الأم والفروع)
   - «رفيق دمج» هو الفرع الأساسي/الأصل (BASE) والباقي يورّث منه.
   - اختيار الفرع جوّه التطبيق (قائمة منسدلة) && يُحفظ في localStorage.
   - حساب واحد يشتغل على كل الفروع: الفرع مجرد سياق عرض/وحدات مش عزل حسابات.
   ============================================================ */
(function () {
  'use strict';

  var BASE = 'inclusion';
  var STORAGE_KEY = 'rafeeq_brand';

  // الوحدات المشتركة اللي كل فرع يورّثها من «دمج»
  var CORE = ['hub', 'sessions', 'daily_plan', 'parent_portal', 'reports', 'admin', 'ais'];

  var REGISTRY = {
    rafeeq: {
      slug: 'rafeeq', name: 'رفيق', short: 'العلامة الأم', icon: '🏛️',
      color: '#0F766E', soft: '#F0FDFA', hub: true, modules: CORE.concat(['brands'])
    },
    inclusion: {
      slug: 'inclusion', name: 'رفيق الدمج', short: 'الدمج', icon: '🤝',
      color: '#3b82f6', soft: '#eaf3ff', isBase: true,
      modules: CORE.concat(['school', 'teacher_portal', 'social_stories', 'iep'])
    },
    speech: {
      slug: 'speech', name: 'رفيق تخاطب', short: 'تخاطب', icon: '🗣️',
      color: '#6d5dfc', soft: '#efecff', inherits: BASE,
      modules: CORE.concat(['articulation', 'language', 'fluency', 'voice'])
    },
    skills: {
      slug: 'skills', name: 'رفيق تنمية المهارات', short: 'المهارات', icon: '🎨',
      color: '#f59e0b', soft: '#fff5e5', inherits: BASE,
      modules: CORE.concat(['fine_motor', 'cognitive', 'adl', 'behavior'])
    },
    academic: {
      slug: 'academic', name: 'رفيق الأكاديمي', short: 'الأكاديمي', icon: '📚',
      color: '#10b981', soft: '#e8fff6', inherits: BASE,
      modules: CORE.concat(['literacy', 'numeracy', 'iep'])
    },
    music: {
      slug: 'music', name: 'رفيق الموسيقى', short: 'الموسيقى', icon: '🎵',
      color: '#ec4899', soft: '#ffeef6', inherits: BASE,
      modules: CORE.concat(['rhythm', 'melody', 'auditory'])
    }
  };

  var ORDER = ['rafeeq', 'inclusion', 'speech', 'skills', 'academic', 'music'];
  var current = BASE;

  function normalize(slug) { return Object.prototype.hasOwnProperty.call(REGISTRY, slug) ? slug : BASE; }

  function get(slug) { return REGISTRY[normalize(slug)]; }

  function all() { return ORDER.map(get); }

  function effectiveModules(slug) {
    var b = get(slug), out = [], seen = {};
    function add(x) { if (!seen[x]) { seen[x] = 1; out.push(x); } }
    // الوراثة: نضيف وحدات الأصل (دمج) الأول، وبعدين وحدات الفرع
    if (b.inherits) (get(b.inherits).modules || []).forEach(add);
    (b.modules || []).forEach(add);
    return out;
  }

  function setBrand(slug, persist) {
    current = normalize(slug);
    var b = get(current);
    document.documentElement.setAttribute('data-brand', current);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', b.color);
    if (persist !== false) {
      try { localStorage.setItem(STORAGE_KEY, current); } catch (e) { /* خصوصية / حفظ معطل */ }
    }
    window.dispatchEvent(new CustomEvent('rafeeq:brandchange', { detail: { slug: current, brand: b } }));
    refreshUI();
    return b;
  }

  function refreshUI() {
    var b = get(current);
    var icon = document.getElementById('brand-switcher-icon');
    var name = document.getElementById('brand-switcher-name');
    if (icon) {
      // أيقونة خط (Font Awesome محلي) بدل إيموجي: الإيموجي على 20px كان بيبان كلطخة صفراء
      icon.innerHTML = '<i class="fa-solid fa-handshake" style="font-size:13px" aria-hidden="true"></i>';
    }
    if (name) name.textContent = b.name;
    var list = document.getElementById('brand-list');
    if (list) {
      list.innerHTML = '';
      renderList().forEach(function (el) { list.appendChild(el); });
      // ربط فوري بدل ما نستنى MutationObserver (ضغطة سريعة متضيعش)
      if (window.cspBridge) window.cspBridge.scan(list);
    }
  }

  function renderList() {
    return all().map(function (b) {
      var active = b.slug === current;
      var btn = document.createElement('button');
      btn.setAttribute('data-onclick', 'selectBrand(' + "'" + b.slug + "'" + ')');
      btn.style.cssText = 'display:flex;align-items:center;gap:10px;width:100%;padding:10px 12px;' +
        'margin-bottom:6px;border:2px solid ' + (active ? b.color : 'var(--border)') +
        ';border-radius:12px;background:' + (active ? b.soft : '#fff') +
        ';cursor:pointer;font-family:inherit;text-align:right';
      var icon = document.createElement('span');
      icon.style.cssText = 'font-size:1.4rem';
      icon.textContent = b.icon;
      var label = document.createElement('span');
      label.style.cssText = 'flex:1;font-weight:800;font-size:0.9rem';
      label.appendChild(document.createTextNode(b.name));
      var tag = document.createElement('small');
      tag.style.cssText = 'display:block;font-size:0.62rem;color:var(--text-muted)';
      tag.textContent = b.isBase ? 'الفرع الأساسي' : b.hub ? 'العلامة الأم' : '';
      if (tag.textContent) label.appendChild(tag);
      btn.appendChild(icon);
      btn.appendChild(label);
      if (active) {
        var check = document.createElement('i');
        check.className = 'fa-solid fa-check';
        check.style.color = b.color;
        btn.appendChild(check);
      }
      return btn;
    });
  }

  function openBrandMenu() {
    refreshUI();
    var m = document.getElementById('brand-modal');
    if (m) m.classList.add('active');
  }
  function closeBrandMenu() {
    var m = document.getElementById('brand-modal');
    if (m) m.classList.remove('active');
  }
  function selectBrand(slug) {
    setBrand(slug, true);
    closeBrandMenu();
    if (typeof window.showToast === 'function') {
      window.showToast(' دلوقتي: ' + get(slug).name, 'success');
    }
  }
  function openBrandFromAdmin(slug) {
    selectBrand(slug);
    if (typeof window.closeModal === 'function') window.closeModal('admin-dashboard-modal');
  }

  function init() {
    var requested = null;
    try { requested = new URLSearchParams(location.search).get('brand'); } catch (e) { /* متصفح قديم */ }
    var stored = null;
    try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) { /* تجاهل */ }
    setBrand(requested || stored || BASE, false);
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', refreshUI);
    } else {
      refreshUI();
    }
  }

  window.rafeeqBrand = {
    BASE: BASE, REGISTRY: REGISTRY, all: all, get: get,
    current: function () { return current; },
    currentBrand: function () { return get(current); },
    modules: function () { return effectiveModules(current); },
    set: setBrand
  };
  window.openBrandMenu = openBrandMenu;
  window.closeBrandMenu = closeBrandMenu;
  window.selectBrand = selectBrand;
  window.openBrandFromAdmin = openBrandFromAdmin;

  init();
})();
