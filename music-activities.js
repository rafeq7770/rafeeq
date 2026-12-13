/* ============================================================
   music-activities.js — رفيق | فرع الموسيقى 🎵
   إيقاع + لحن + تمييز سمعي (يحيل إلى بنك الأزواج الدنيا الموجود).
   ⚠️ لعب تمييزي وصفي: لا علاج موسيقي، لا ادعاء تحسين القراءة
   أو الذكاء، لا اختبار سمع. السند والحدود: BRANCH-SCIENCE.md §5
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'rafeeq_music_v1';
  var TABS = [['rhythm', '🥁 إيقاع'], ['melody', '🎼 لحن'], ['auditory', '👂 تمييز سمعي']];
  var active = 'rhythm';
  var ctx = null;

  var PATTERNS = [
    { visual: '• • •', beats: [[440, 180], [440, 180], [440, 180]] },
    { visual: '• — •', beats: [[440, 180], [440, 460], [440, 180]] },
    { visual: '— —', beats: [[440, 460], [440, 460]] }
  ];
  var MELODY = [
    { label: '↑ صاعد', notes: [[440, 320], [660, 320]] },
    { label: '↓ هابط', notes: [[660, 320], [440, 320]] }
  ];

  function blank() {
    return { records: [], target: { rhythm: 0, melody: 0 }, feedback: {} };
  }
  function load() {
    try {
      var p = JSON.parse(localStorage.getItem(KEY) || 'null'), b = blank();
      if (p && Array.isArray(p.records)) b.records = p.records.slice(-100);
      if (p && p.target) b.target = { rhythm: p.target.rhythm || 0, melody: p.target.melody || 0 };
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
  function note(t) {
    return '<p style="font-size:.72rem;color:var(--text-muted);line-height:1.9;margin:8px 0 0;background:var(--primary-soft);padding:7px 9px;border-radius:8px">' + t + '</p>';
  }
  function toast(m) { if (typeof window.showToast === 'function') window.showToast(m); }
  function today() { return new Date().toISOString().slice(0, 10); }
  function count(id) { return state.records.filter(function (r) { return r.id === id; }).length; }

  function audio() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch (e) { return null; }
  }
  function tone(freq, ms, offset) {
    var c = audio();
    if (!c) return;
    try {
      if (c.state === 'suspended' && typeof c.resume === 'function') c.resume();
      var t0 = c.currentTime + offset;
      var osc = c.createOscillator(), gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
      osc.connect(gain); gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + ms / 1000 + 0.03);
    } catch (e) { /* جهاز بدون صوت */ }
  }
  function play(kind) {
    var offset = 0;
    if (kind === 'rhythm') {
      PATTERNS[state.target.rhythm].beats.forEach(function (b) {
        tone(b[0], b[1], offset);
        offset += b[1] / 1000 + 0.16;
      });
    } else {
      MELODY[state.target.melody].notes.forEach(function (n) {
        tone(n[0], n[1], offset);
        offset += n[1] / 1000 + 0.08;
      });
    }
  }

  function feedbackHtml(id) {
    var f = state.feedback[id];
    if (!f) return '';
    return '<div style="margin-top:7px;padding:7px 9px;border-radius:8px;font-size:.8rem;background:' +
      (f.ok ? '#dcfce7' : '#fef3c7') + ';color:#166534">' +
      (f.ok ? '👏 اختيار مطابق — ' : '🔁 فرصة تانية — ') + esc(f.answer) + '</div>';
  }

  function renderRhythm() {
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:11px;padding:11px;margin-bottom:9px">' +
      '<div style="font-weight:800;font-size:.9rem;margin-bottom:6px">🥁 استمع واختر النمط</div>' +
      '<button class="btn btn-primary btn-sm" data-onclick="muPlay(\'rhythm\')"><i class="fa-solid fa-volume-high"></i> شغّل النمط</button>' +
      '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:10px">' +
        PATTERNS.map(function (p, i) {
          return '<button class="btn btn-outline" data-onclick="muPick(\'rhythm\',' + i + ')" style="font-size:1.05rem;letter-spacing:3px">' + esc(p.visual) + '</button>';
        }).join('') +
        '<button class="btn btn-ghost btn-sm" data-onclick="muNext(\'rhythm\')">نمط جديد ↪</button>' +
      '</div>' + feedbackHtml('rhythm') +
      '<div style="font-size:.72rem;color:var(--text-muted);margin-top:8px">محاولاتك: ' + count('rhythm') + ' — المقارنة مع نفسك فقط.</div>' +
      note('الإيقاع مرتبط بالوعي الصوتي في الأدبيات، لكن الأثر <strong>خاص بالمهام القريبة</strong> ولا يعمّم على القراءة أو الرياضيات. ما فيش ادعاء علاجي. <code>BRANCH-SCIENCE.md §5</code>.') +
      '</div>';
  }

  function renderMelody() {
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:11px;padding:11px;margin-bottom:9px">' +
      '<div style="font-weight:800;font-size:.9rem;margin-bottom:6px">🎼 اتجاه اللحن</div>' +
      '<button class="btn btn-primary btn-sm" data-onclick="muPlay(\'melody\')"><i class="fa-solid fa-volume-high"></i> شغّل اللحن</button>' +
      '<div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:10px">' +
        MELODY.map(function (m, i) {
          return '<button class="btn btn-outline" data-onclick="muPick(\'melody\',' + i + ')">' + esc(m.label) + '</button>';
        }).join('') +
        '<button class="btn btn-ghost btn-sm" data-onclick="muNext(\'melody\')">لحن جديد ↪</button>' +
      '</div>' + feedbackHtml('melody') +
      '<div style="font-size:.72rem;color:var(--text-muted);margin-top:8px">محاولاتك: ' + count('melody') + '</div>' +
      note('كثير من الأطفال يكون إدراك اللحن عندهم سليماً تماماً؛ النشاط <strong>لعب تمييزي</strong> وليس اختبار سمع ولا تقييماً موسيقياً. أي قلق مستمر يُحال لأخصائي. <code>BRANCH-SCIENCE.md §5</code>.') +
      '</div>';
  }

  function renderAuditory() {
    var n = 0;
    try { n = (window.RAFEEQ_MINIMAL_PAIRS || {}).count || 0; } catch (e) {}
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:11px;padding:11px">' +
      '<div style="font-weight:800;font-size:.9rem;margin-bottom:6px">👂 تمييز الأزواج الدنيا</div>' +
      '<p style="font-size:.85rem;line-height:1.9;color:var(--text-muted)">رفيق عنده بالفعل بنك <strong>٢١ مجموعة / ٦٨ زوجاً</strong> للتمييز السمعي داخل جلسة التخاطب. هنا نحيلك له بدل تكراره.</p>' +
      '<button class="btn btn-primary btn-sm" data-onclick="muOpenPairs()"><i class="fa-solid fa-arrow-up-right-from-square"></i> افتح تدريب الأزواج الدنيا</button>' +
      note('ما نقدّمش اختباراً فونيمياً ولا مقياساً سمعياً. إذا كان التمييز صعباً باستمرار، الخطوة الصحيحة <strong>إحالة لأخصائي وفحص سمع</strong> — بوابة السمع مفعّلة في التقييم. <code>BRANCH-SCIENCE.md §5</code>.') +
      '</div>';
  }

  var RENDERERS = { rhythm: renderRhythm, melody: renderMelody, auditory: renderAuditory };

  function render() {
    var tabs = document.getElementById('music-tabs'), body = document.getElementById('music-body');
    if (!tabs || !body) return;
    tabs.innerHTML = TABS.map(function (t) {
      return '<button class="btn btn-sm ' + (active === t[0] ? 'btn-primary' : 'btn-outline') +
        '" data-onclick="musTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join('');
    body.innerHTML = (RENDERERS[active] || renderRhythm)() +
      note('كل الأصوات مُولَّدة داخل المتصفح بالموجات الجيبية، ولا تُرسل لأي سيرفر. لا يُستخدم التطبيق كعلاج موسيقي منفرد.');
  }

  window.musTab = function (tab) { if (RENDERERS[tab]) { active = tab; render(); } };
  window.openMusicActivities = function (tab) {
    active = RENDERERS[tab] ? tab : 'rhythm';
    if (typeof window.openModal === 'function') window.openModal('music-modal');
    render();
  };
  window.muPlay = function (kind) { play(kind); };
  window.muPick = function (id, choice) {
    var target = state.target[id];
    var answer = id === 'rhythm' ? PATTERNS[Number(choice)].visual : MELODY[Number(choice)].label;
    var ok = Number(choice) === target;
    state.records.push({ date: today(), id: id, ok: ok ? 1 : 0 });
    state.feedback[id] = { ok: ok, answer: answer };
    if (state.records.length > 100) state.records = state.records.slice(-100);
    save(); render(); toast(ok ? 'أحسنت!' : 'حاول مرة تانية');
  };
  window.muNext = function (id) {
    if (!state.target[id] && state.target[id] !== 0) return;
    var max = id === 'rhythm' ? PATTERNS.length : MELODY.length;
    state.target[id] = (state.target[id] + 1) % max;
    state.feedback[id] = null;
    save(); render();
  };
  window.muOpenPairs = function () {
    if (typeof window.startMinimalPairsSession === 'function') {
      if (typeof window.closeModal === 'function') window.closeModal('music-modal');
      window.startMinimalPairsSession();
    } else {
      toast('افتح جلسة التخاطب واختر Minimal Pairs من قائمة البروتوكول');
    }
  };

  window.RAFEEQ_MUSIC = {
    state: function () { return state; },
    reset: function () {
      state = blank(); save(); render();
    }
  };
})();
