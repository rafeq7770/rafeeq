/* ============================================================
   inclusion-features.js — رفيق | فرع الدمج 🤝 (الفرع الأساسي BASE)
   الوحدات اللي كانت مدرجة في brands.js بلا واجهة:
   1) school          — سجل مشاركة المدرسة/السياق
   2) social_stories  — قصص اجتماعية كدعم تربوي
   3) iep (GAS/ICF)   — أهداف مشاركة بمقياس تحقيق هدف وصفي

   ⚠️ كلها وصفية: لا تشخيص، لا ترتيب أطفال، لا درجة قبول،
   والمشاركة المنخفضة تُقرأ كسؤال عن البيئة (ICF) لا كعيب في الطفل.
   السند: BRANCH-SCIENCE.md وRESEARCH-LANDSCAPE.md §4،§8
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'rafeeq_inclusion_features_v1';
  var TABS = [
    ['school', 'سجل المشاركة'],
    ['stories', 'قصص اجتماعية'],
    ['goals', 'أهداف ICF / GAS']
  ];
  var active = 'school';

  function blank() { return { school: [], stories: [], goals: [] }; }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var p = JSON.parse(raw), b = blank();
      Object.keys(b).forEach(function (k) { if (p[k] !== undefined) b[k] = p[k]; });
      return b;
    } catch (e) { return blank(); }
  }
  var state = load();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  function esc(v) {
    var s = String(v === undefined || v === null ? '' : v);
    if (window.Security && typeof window.Security.escapeHTML === 'function') return window.Security.escapeHTML(s);
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function val(id) { var el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
  function today() { return new Date().toISOString().slice(0, 10); }
  function toast(msg) { if (typeof window.showToast === 'function') window.showToast(msg); }
  function note(t) {
    return '<p style="font-size:.74rem;color:var(--text-muted);line-height:1.9;margin:10px 0 0;background:var(--primary-soft);padding:8px 10px;border-radius:8px">' + t + '</p>';
  }
  function rows(list, fn) {
    if (!list.length) return '<p style="font-size:.82rem;color:var(--text-muted);margin:10px 0">لا توجد تسجيلات بعد.</p>';
    return '<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">' + list.slice(-8).reverse().map(fn).join('') + '</div>';
  }
  function box(day, title, detail) {
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:8px 10px;font-size:.8rem;line-height:1.8">' +
      '<div style="font-weight:800">' + esc(day) + ' — ' + esc(title) + '</div>' +
      '<div style="color:var(--text-muted)">' + detail + '</div></div>';
  }

  /* ---------- 1) سجل مشاركة المدرسة ---------- */
  var PARTS = [
    ['0', '٠ — لم تشارك'],
    ['1', '١ — حاضرة بلا اختيار'],
    ['2', '٢ — شاركت عند التيسير'],
    ['3', '٣ — اختارت وبدأت بنفسها']
  ];
  function renderSchool() {
    var opts = PARTS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('');
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">السياق</label><select id="inc-context" class="form-control">' +
          '<option value="home">البيت</option><option value="school">المدرسة</option><option value="workshop">الورشة</option><option value="community">المجتمع</option></select></div>' +
        '<div><label class="input-label">مستوى المشاركة (وصفي)</label><select id="inc-part" class="form-control">' + opts + '</select></div>' +
      '</div>' +
      '<label class="input-label">التيسير المقدَّم في السياق</label><input id="inc-accom" class="form-control" placeholder="مثال: صور توضيحية / ترتيب مقعد / وقت أطول">' +
      '<label class="input-label">ملاحظة قصيرة</label><textarea id="inc-note" class="form-control" rows="2" placeholder="ماذا حدث فعلاً؟"></textarea>' +
      '<button class="btn btn-primary" data-onclick="incAddSchool()"><i class="fa-solid fa-plus"></i> تسجيل ملاحظة</button>' +
      rows(state.school, function (r) {
        return box(r.date, r.contextLabel + ' · ' + r.partLabel,
          'التيسير: ' + esc(r.accommodation || '—') + (r.text ? '<br>' + esc(r.text) : ''));
      }) +
      note('الأرقام ٠–٣ <strong>وصف للمشاركة في سياقها</strong> وليست درجة طفلة. أول سؤال عند انخفاضها: <strong>إيه في البيئة بيمنع المشاركة؟</strong> (نموذج ICF). الاتجاه لا يُعرض قبل <strong>٣ قياسات</strong>، وما فيش مقارنة بين طفلتين — المقارنة مع الطفل نفسه عبر الزمن فقط.') +
      '</div>';
  }

  /* ---------- 2) القصص الاجتماعية ---------- */
  function renderStories() {
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">عنوان القصة</label><input id="inc-story-title" class="form-control" placeholder="مثال: أذهب للورشة"></div>' +
        '<div><label class="input-label">سؤال الفهم (اختياري)</label><input id="inc-story-q" class="form-control" placeholder="ماذا أفعل أولاً؟"></div>' +
      '</div>' +
      '<label class="input-label">الموقف (جملة واحدة)</label><input id="inc-story-situation" class="form-control" placeholder="ماذا يحدث في هذا الموقف؟">' +
      '<label class="input-label">الخطوات — واحدة في كل سطر</label><textarea id="inc-story-lines" class="form-control" rows="4" placeholder="أولاً...&#10;ثم...&#10;بعدين..."></textarea>' +
      '<button class="btn btn-primary" data-onclick="incSaveStory()"><i class="fa-solid fa-book"></i> حفظ القصة</button>' +
      rows(state.stories, function (r) {
        var lines = r.lines.map(function (l) { return '<div style="margin:2px 0">• ' + esc(l) + '</div>'; }).join('');
        return box(r.date, r.title,
          '<div style="font-weight:700">' + esc(r.situation || '—') + '</div>' + lines +
          (r.question ? '<div style="margin-top:4px"><strong>سؤال الفهم:</strong> ' + esc(r.question) + '</div>' : ''));
      }) +
      note('قصة اجتماعية هنا = <strong>سرد تربوي مبسّط يساعد على فهم موقف متوقع</strong>. ما هيش نسخة مرخّصة من Social Stories™ ولا بروتوكول Carol Gray، ولا تُستخدم كإجراء قسري أو شرط مشاركة. رضا الطفلة (assent) أولاً، ورفضها يُسجَّل «غير مقيس» لا صفر.') +
      '</div>';
  }

  /* ---------- 3) أهداف ICF / مقياس تحقيق الهدف ---------- */
  var DOMAINS = [['participation', 'مشاركة'], ['autonomy', 'استقلالية'], ['acceptance', 'قبول'], ['impact', 'أثر']];
  var LEVELS = [
    ['-2', '‑2 — الوضع الحالي غير المرغوب'],
    ['-1', '‑1 — تحسّن بسيط'],
    ['0', '٠ — المستهدف المتوقع'],
    ['1', '＋1 — أفضل من المستهدف'],
    ['2', '＋2 — أفضل بكثير']
  ];
  function renderGoals() {
    var dOpts = DOMAINS.map(function (d) { return '<option value="' + d[0] + '">' + d[1] + '</option>'; }).join('');
    var anchors = LEVELS.map(function (l) {
      return '<input id="inc-anchor-' + l[0].replace('-', 'n') + '" class="form-control" placeholder="' + l[1] + '">';
    }).join('');
    return '<div style="display:grid;gap:8px">' +
      '<label class="input-label">الهدف (وظيفي في روتين حقيقي)</label><input id="inc-goal-text" class="form-control" placeholder="مثال: تختار نشاطاً في الورشة وتكمله خمس دقائق">' +
      '<label class="input-label">مجال ICF / AIS</label><select id="inc-goal-domain" class="form-control">' + dOpts + '</select>' +
      '<label class="input-label">مستويات المقياس الوصفي (من ‑2 إلى ＋2)</label>' +
      '<div style="display:grid;gap:5px">' + anchors + '</div>' +
      '<button class="btn btn-primary" data-onclick="incAddGoal()"><i class="fa-solid fa-bullseye"></i> حفظ الهدف</button>' +
      rows(state.goals, function (r) {
        var a = r.anchors.map(function (x, i) {
          return '<div style="margin:2px 0">• <strong>' + LEVELS[i][0] + ':</strong> ' + esc(x || '—') + '</div>';
        }).join('');
        return box(r.date, r.domainLabel + ' — ' + r.text, a + '<div style="margin-top:4px;color:var(--primary);font-weight:800">المستوى الحالي: ' + esc(r.current) + '</div>');
      }) +
      note('مقياس تحقيق الهدف (GAS) هنا <strong>أداة تخطيط وصفية</strong> لوصف تغيّر الهدف نفسه (Schlosser 2004)، مش اختبار مقنّن، ومفيش درجة مجمّعة تُترجم لنسبة مئوية أو تُستخدم لقبول/رفض. يُقرأ مع AIS ولا يحل محله.') +
      '</div>';
  }

  var RENDERERS = { school: renderSchool, stories: renderStories, goals: renderGoals };

  function render() {
    var tabs = document.getElementById('inc-tabs'), body = document.getElementById('inc-body');
    if (!tabs || !body) return;
    tabs.innerHTML = TABS.map(function (t) {
      return '<button class="btn btn-sm ' + (active === t[0] ? 'btn-primary' : 'btn-outline') + '" data-onclick="incTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join('');
    body.innerHTML = (RENDERERS[active] || renderSchool)();
  }

  window.incTab = function (tab) { if (RENDERERS[tab]) { active = tab; render(); } };
  window.openInclusionAdvanced = function (tab) {
    active = RENDERERS[tab] ? tab : 'school';
    if (typeof window.openModal === 'function') window.openModal('inclusion-advanced-modal');
    render();
  };
  window.incAddSchool = function () {
    var ctx = { home: 'البيت', school: 'المدرسة', workshop: 'الورشة', community: 'المجتمع' };
    var p = '', pl = '';
    PARTS.forEach(function (x) { if (x[0] === val('inc-part')) { p = x[0]; pl = x[1]; } });
    state.school.push({
      date: today(), context: val('inc-context'), contextLabel: ctx[val('inc-context')] || val('inc-context'),
      part: p, partLabel: pl, accommodation: val('inc-accom'), text: val('inc-note')
    });
    save(); render(); toast('تم تسجيل ملاحظة المشاركة');
  };
  window.incSaveStory = function () {
    var title = val('inc-story-title');
    if (!title) { toast('اكتب عنوان القصة'); return; }
    var lines = val('inc-story-lines').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) { toast('اكتب خطوة واحدة على الأقل'); return; }
    state.stories.push({ date: today(), title: title, situation: val('inc-story-situation'), lines: lines, question: val('inc-story-q') });
    save(); render(); toast('تم حفظ القصة');
  };
  window.incAddGoal = function () {
    var text = val('inc-goal-text');
    if (!text) { toast('اكتب الهدف أولاً'); return; }
    var d = '', dl = '';
    DOMAINS.forEach(function (x) { if (x[0] === val('inc-goal-domain')) { d = x[0]; dl = x[1]; } });
    var anchors = LEVELS.map(function (l) { return val('inc-anchor-' + l[0].replace('-', 'n')); });
    state.goals.push({ date: today(), domain: d, domainLabel: dl, text: text, anchors: anchors, current: LEVELS[2][1] });
    save(); render(); toast('تم حفظ الهدف الوصفي');
  };

  window.RAFEEQ_INCLUSION_FEATURES = {
    state: function () { return state; },
    tabs: TABS,
    reset: function () { state = blank(); save(); render(); }
  };
})();
