/* ============================================================
   academic-activities.js — رفيق | فرع الأكاديمي 📚
   أنشطة تمهيدية: وعي صوتي (بلا طباعة) + عدد/مقارنة/جمع بسيط.
   ⚠️ لعب تعليمي وصفي: لا يقيس قراءة، لا درجات، لا معايير عمرية،
   لا ترتيب أطفال. السند والحدود: BRANCH-SCIENCE.md §4
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'rafeeq_academic_v1';
  var TABS = [['literacy', '🔤 وعي صوتي'], ['numeracy', '🔢 عدد ومقارنة']];
  var active = 'literacy';

  var BANK = {
    rhyme: {
      label: 'قافية', icon: '🎵',
      items: [
        { q: 'أي كلمة تُقافي «باب»؟', options: ['شباك', 'كتاب', 'كرسي'], a: 1 },
        { q: 'أي كلمة تُقافي «نور»؟', options: ['قمر', 'حديقة', 'طاولة'], a: 0 },
        { q: 'أي كلمة تُقافي «بيت»؟', options: ['زيت', 'كتاب', 'ماء'], a: 0 }
      ],
      limit: 'الوعي الصوتي وحده أضعف من التعليم المرتبط بالحروف المطبوعة (ميتا ٢٠٢٤). رفيق ما يعرضش حروف هنا، فما نقولش إنه «يعلّم القراءة».'
    },
    syllable: {
      label: 'عدّ المقاطع', icon: '👏',
      items: [
        { q: 'كم مقطعاً في «تفّاحة»؟', options: ['١', '٢', '٣'], a: 1 },
        { q: 'كم مقطعاً في «مدرسة»؟', options: ['٢', '٣', '٤'], a: 1 },
        { q: 'كم مقطعاً في «قلم»؟', options: ['١', '٢', '٣'], a: 1 }
      ],
      limit: 'المقاطع أصغر وحدات سهلة الالتقاط في العربية؛ لكن الأداء يتأثر بالازدواجية اللغوية (لهجة/فصحى). ما نطبّقش معيار الفصحى على كلام اللهجة.'
    },
    sound: {
      label: 'الصوت الأول', icon: '👂',
      items: [
        { q: 'أي كلمة تبدأ بصوت «م»؟', options: ['قمر', 'مفتاح', 'شمس'], a: 1 },
        { q: 'أي كلمة تبدأ بصوت «س»؟', options: ['سماء', 'قلب', 'باب'], a: 0 },
        { q: 'أي كلمة تبدأ بصوت «ك»؟', options: ['كتاب', 'ماء', 'نجم'], a: 0 }
      ],
      limit: 'مطابقة الصوت الأول نشاط وعي صوتي، مش اختبار فونيمي، ومش مقياس للقراءة.'
    },
    count: {
      label: 'عدّ الأشياء', icon: '🔢',
      items: [
        { q: 'كم تفاحة؟ 🍎🍎🍎', options: ['٢', '٣', '٤'], a: 1 },
        { q: 'كم نجمة؟ ⭐⭐⭐⭐', options: ['٣', '٤', '٥'], a: 1 },
        { q: 'كم دائرة؟ ⚪⚪', options: ['١', '٢', '٣'], a: 1 }
      ],
      limit: 'العدّ مهارة تمهيدية؛ تركيز الانتباه والمسح البصري يؤثران على الأداء. النتيجة لا تُقرأ كقدرة رياضية عامة.'
    },
    compare: {
      label: 'أكبر / أصغر', icon: '⚖️',
      items: [
        { q: 'أي عدد أكبر؟', options: ['٥', '٣'], a: 0 },
        { q: 'أي عدد أصغر؟', options: ['٨', '٢'], a: 1 },
        { q: 'أي عدد أكبر؟', options: ['٧', '٩'], a: 1 }
      ],
      limit: 'المقارنة تتأثر بفهم الرموز واللغة معاً؛ الخطأ لا يعني بالضرورة صعوبة في العدد.'
    },
    add: {
      label: 'جمع بسيط', icon: '➕',
      items: [
        { q: '٢ + ١ = ؟', options: ['٢', '٣', '٤'], a: 1 },
        { q: '٣ + ٢ = ؟', options: ['٤', '٥', '٦'], a: 1 },
        { q: '١ + ١ = ؟', options: ['١', '٢', '٣'], a: 1 }
      ],
      limit: 'تدريب قصير بلا تغذية راجعة منهجية لا يُعدّ برنامجاً علاجياً؛ أثر التدخلات المنظمة قد يتلاشى بعد أشهر (RCT ٢٠٢٣).'
    }
  };
  var ORDER = {
    literacy: ['rhyme', 'syllable', 'sound'],
    numeracy: ['count', 'compare', 'add']
  };

  function blank() { return { records: [], idx: {}, feedback: {} }; }
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY) || 'null');
      var b = blank();
      if (p && Array.isArray(p.records)) b.records = p.records.slice(-100);
      if (p && p.idx) b.idx = p.idx;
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
  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
  function note(t) {
    return '<p style="font-size:.72rem;color:var(--text-muted);line-height:1.9;margin:8px 0 0;background:var(--primary-soft);padding:7px 9px;border-radius:8px">' + t + '</p>';
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function dayCount(id) {
    return state.records.filter(function (r) { return r.id === id; }).length;
  }

  function card(id) {
    var a = BANK[id], i = state.idx[id] || 0, item = a.items[i % a.items.length];
    var fb = state.feedback[id];
    var fbHtml = '';
    if (fb) {
      fbHtml = '<div style="margin-top:7px;padding:7px 9px;border-radius:8px;font-size:.8rem;background:' +
        (fb.ok ? '#dcfce7' : '#fef3c7') + ';color:#166534">' +
        (fb.ok ? '👏 أحسنت — ' : '🔁 حاولنا معاً — ') + esc(item.options[item.a]) +
        '<div style="font-size:.72rem;margin-top:5px;line-height:1.8">' + esc(a.limit) + '</div></div>';
    }
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:11px;padding:10px 11px;margin-bottom:9px">' +
      '<div style="font-weight:800;font-size:.88rem;margin-bottom:6px">' + a.icon + ' ' + esc(a.label) + '</div>' +
      '<div style="font-size:.84rem;line-height:1.9;margin-bottom:7px">' + esc(item.q) + '</div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
        item.options.map(function (o, k) {
          return '<button class="btn btn-sm ' + (fb && k === item.a ? 'btn-primary' : 'btn-outline') +
            '" data-onclick="acPick(\'' + id + '\',' + k + ')">' + esc(o) + '</button>';
        }).join('') +
        '<button class="btn btn-sm btn-ghost" data-onclick="acNext(\'' + id + '\')">التالي ↪</button>' +
      '</div>' + fbHtml +
      '<div style="font-size:.7rem;color:var(--text-muted);margin-top:7px">محاولاتك في هذا النشاط: ' + dayCount(id) + ' — المشترك هو نفسك عبر الزمن فقط.</div>' +
      '</div>';
  }

  function render() {
    var tabs = document.getElementById('acad-tabs'), body = document.getElementById('acad-body');
    if (!tabs || !body) return;
    tabs.innerHTML = TABS.map(function (t) {
      return '<button class="btn btn-sm ' + (active === t[0] ? 'btn-primary' : 'btn-outline') +
        '" data-onclick="acadTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join('');
    body.innerHTML = ORDER[active].map(card).join('') +
      note('كل الأنشطة <strong>لعب تعليمي وصفي</strong>: ما بتديش درجة، وما تقارنش طفل بطفل، ولا تُستخدم للتشخيص أو قياس القراءة. السند والحدود الكاملة: <code>BRANCH-SCIENCE.md §4</code>.');
  }

  window.acadTab = function (tab) {
    if (!ORDER[tab]) return;
    active = tab; render();
  };
  window.openAcademicActivities = function (tab) {
    active = ORDER[tab] ? tab : 'literacy';
    if (typeof window.openModal === 'function') window.openModal('academic-modal');
    render();
  };
  window.acPick = function (id, choice) {
    var a = BANK[id];
    if (!a) return;
    var i = state.idx[id] || 0, item = a.items[i % a.items.length];
    var ok = Number(choice) === item.a;
    state.records.push({ date: today(), id: id, ok: ok ? 1 : 0 });
    state.feedback[id] = { ok: ok, at: Date.now() };
    if (state.records.length > 100) state.records = state.records.slice(-100);
    save(); render(); toast(ok ? 'أحسنت!' : 'محاولة جديدة — لا بأس');
  };
  window.acNext = function (id) {
    if (!BANK[id]) return;
    state.idx[id] = (state.idx[id] || 0) + 1;
    state.feedback[id] = null;
    save(); render();
  };

  window.RAFEEQ_ACADEMIC = {
    state: function () { return state; },
    banks: BANK,
    reset: function () { state = blank(); save(); render(); }
  };
})();
