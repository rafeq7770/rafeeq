/* ============================================================
   skills.js — رفيق
   أنشطة تنمية المهارات التفاعلية جوه التطبيق (بدون صفحات خارجية).
   - 4 مجالات (التسمية الموحّدة في skills.js + modules.js + index.html + الوثائق):
     ✋ المهارات الحركية الدقيقة / 🧠 الإدراك / 🧼 الاعتمادية اليومية / 🌟 دعم السلوك
   - 12 نشاط قصير، لعب باللمس، تسجيل محلي، بدون ترتيب أو مقارنة.
   - الحدود: أنشطة لعب وصفية محلية — مش اختبار، ما بيحسبوش عمر نمائي،
     ولا تشخيص، ولا بلوك حسب الفئة، ولا تقدّم يُقرأ كدليل على نجاح تدخل،
     ولا نسبة مئوية أو درجة إجمالية.
   - التسجيل يتم للطفل المختار في `session-kid-select` لو موجود، وإلا أول طفل.
   - دعم السلوك هنا تربوي إيجابي مش بروتوكول ABA ولا خطة تعديل سلوك.
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'rafeeq_skills_v1';
  var ESP = function (s) { return typeof escapeHTML === 'function' ? escapeHTML(s) : String(s == null ? '' : s); };
  var toast = function (m, t) { if (typeof showToast === 'function') showToast(m, t || 'success'); };

  var BOUNDARY = 'أنشطة لعب وصفية محلية — مش اختبار ولا مقياس نمو. مفيش عمر نمائي، ولا بلوك حسب التشخيص، ولا ترتيب بين الأطفال، ولا نسبة مئوية أو درجة إجمالية؛ التسجيل بيوثّق المحاولة بس.';

  var DOMAINS = [
    { key: 'fine_motor', label: 'المهارات الحركية الدقيقة', icon: '✋', color: '#f59e0b', note: 'تتبع، ترتيب، وتناسق حركة صغيرة.' },
    { key: 'cognitive',  label: 'الإدراك',                 icon: '🧠', color: '#8b5cf6', note: 'نمط، تصنيف، وذاكرة بصرية.' },
    { key: 'adl',        label: 'الاعتمادية اليومية',      icon: '🧼', color: '#0ea5e9', note: 'خطوات الحياة اليومية بترتيب آمن.' },
    { key: 'behavior',   label: 'دعم السلوك',              icon: '🌟', color: '#10b981', note: 'اختيارات، تهدئة، ومكافأة الجهد — مش طاعة.' }
  ];

  function seq(title, icon, hint, options, correct, extra) {
    return { title: title, icon: icon, hint: hint, options: options, correct: correct, extra: extra || '' };
  }
  // Fisher-Yates: توزيع متساوٍ بدل sort(Math.random) المتحيز.
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  var ACTIVITIES = {
    /* ---------- المهارات الحركية الدقيقة ---------- */
    order_tap: {
      domain: 'fine_motor', title: 'رتّب الأرقام', icon: '🔢',
      intro: 'المس الأرقام بالترتيب من 1 لـ 6. لو غلط، هتسمع تلميح لطيف ومفيش عقاب.',
      steps: [1, 2, 3, 4, 5, 6].map(function (n) {
        var opts = shuffle([1, 2, 3, 4, 5, 6]);
        return seq('المس الرقم ' + n, String(n), 'ابدأ من الأرقام الصغيرة وامشي بالترتيب.', opts.map(String), opts.indexOf(n));
      })
    },
    shape_box: {
      domain: 'fine_motor', title: 'صندوق الأشكال', icon: '🔺',
      intro: 'اختر الصندوق اللي شكله زي الشكل المطلوب.',
      steps: [
        seq('فين المثلث؟', '🔺', 'شوف عدد الأضلاع.', ['🔺', '🔵', '🟩'], 0),
        seq('فين الدايرة؟', '🔵', 'الدايرة مفيش زوايا.', ['🟩', '🔵', '🔺'], 1),
        seq('فين المربع؟', '🟩', 'المربع 4 أضلاع متساوية.', ['🔵', '🔺', '🟩'], 2),
        seq('فين النجمة؟', '⭐', 'النجمة ليها رؤوس كتير.', ['⭐', '🟩', '🔵'], 0),
        seq('فين القلب؟', '❤️', 'شكل القلب منحني.', ['🔺', '❤️', '🟩'], 1)
      ]
    },
    thread_beads: {
      domain: 'fine_motor', title: 'خرز الألوان', icon: '🧵',
      intro: 'رتّب الخرز حسب اللون المطلوب — تمرين هادئ للاصابع والانتباه.',
      steps: [
        seq('ابدأ بأحمر', '🔴', 'اختار اللون الأحمر.', ['🔴', '🔵', '🟡'], 0),
        seq('بعدين أزرق', '🔵', 'الأزرق زي السما.', ['🟡', '🔵', '🟢'], 1),
        seq('بعدين أصفر', '🟡', 'الأصفر زي الشمس.', ['🟢', '🔴', '🟡'], 2),
        seq('بعدين أخضر', '🟢', 'الأخضر زي الورق.', ['🔵', '🟢', '🔴'], 1),
        seq('واختم بأحمر', '🔴', 'رجّعنا للأول.', ['🔴', '🟡', '🔵'], 0)
      ]
    },

    /* ---------- إدراك ---------- */
    pattern: {
      domain: 'cognitive', title: 'أكمل النمط', icon: '🔁',
      intro: 'شوف المتتالية واختار اللي بيجي بعدها.',
      steps: [
        seq('🔴 🔵 🔴 🔵 …', '❓', 'اللون بيتبادل.', ['🔴', '🔵', '🟡'], 0),
        seq('🔺 🟩 🔺 🟩 …', '❓', 'شكلين بيتكرروا.', ['🟩', '🔺', '🔵'], 1),
        seq('⭐ ⭐ 🌙 ⭐ ⭐ …', '❓', 'نجمتين وبعدين قمر.', ['🌙', '⭐', '🟩'], 0),
        seq('1 2 3 4 …', '❓', 'عدّ تصاعدي.', ['5', '6', '3'], 0),
        seq('🔴 🔴 🔵 🔴 🔴 …', '❓', 'اثنين أحمر وواحد أزرق.', ['🔵', '🔴', '🟢'], 0)
      ]
    },
    odd_one: {
      domain: 'cognitive', title: 'مين مختلف؟', icon: '🔍',
      intro: 'اختر العنصر اللي مش زي الباقي. المهم التفكير مش السرعة.',
      steps: [
        seq('مين مش فاكهة؟', '🍎', 'التفاح والوز فواكه.', ['🍎', '🍐', '🚗'], 2),
        seq('مين مش حيوان؟', '🐱', 'القط والكلب حيوانات.', ['🐱', '🐶', '🪑'], 2),
        seq('مين مش لون؟', '🟥', 'الأحمر والأزرق ألوان.', ['🟥', '🟦', '🔺'], 2),
        seq('مين مش وسيلة مواصلات؟', '🚌', 'الأوتوبيس والعربيّة مواصلات.', ['🚗', '🚌', '🍞'], 2),
        seq('مين مش أدوات مدرسة؟', '✏️', 'القلم والكتاب أدوات.', ['📕', '✏️', '🥾'], 2)
      ]
    },
    memory: {
      domain: 'cognitive', title: 'ذاكرة البطاقات', icon: '🃏',
      intro: 'اقلب بطاقتين في كل مرة ولاقي الأزواج المتطابقة.',
      pairs: ['🍎', '🐱', '⭐']
    },

    /* ---------- اعتمادية ---------- */
    handwash: {
      domain: 'adl', title: 'غسل الإيدين', icon: '🧼',
      intro: 'رتّب الخطوات زي ما بنعمل في الحمّام — خطوة بخطوة.',
      steps: [
        seq('أول حاجة؟', '🚰', 'نفتح المية.', ['🚰', '🧴', '🧻'], 0),
        seq('بعدين؟', '🧴', 'نحط الصابون.', ['🧻', '🧴', '👕'], 1),
        seq('وبعدين؟', '🫧', 'نفرك الإيدين.', ['🫧', '🍽️', '🛏️'], 0),
        seq('ثم؟', '🚿', 'نشطف المية.', ['🚿', '🧦', '📺'], 0),
        seq('وآخر خطوة؟', '🧻', 'ننشف الإيدين.', ['🧻', '🧴', '🚰'], 0)
      ]
    },
    dressing: {
      domain: 'adl', title: 'ألبس نفسي', icon: '👕',
      intro: 'اختر الخطوة الصحية اللي بعدها في اللبس.',
      steps: [
        seq('قبل كل حاجة؟', '🧦', 'الجوارب أولاً.', ['🧦', '🧢', '👟'], 0),
        seq('بعد الجوارب؟', '👕', 'القميص أو التيشيرت.', ['👟', '👕', '🧤'], 1),
        seq('بعدين؟', '👖', 'البنطلون.', ['👖', '🧢', '🧦'], 0),
        seq('وقبل الخروج؟', '👟', 'الحذاء.', ['👟', '🛏️', '🍚'], 0)
      ]
    },
    safe_plate: {
      domain: 'adl', title: 'وجبة آمنة', icon: '🍽️',
      intro: 'اختر التصرف الآمن والمنظّم وقت الأكل.',
      steps: [
        seq('قبل الأكل؟', '🧼', 'نغسل الإيدين.', ['🧼', '📱', '🎮'], 0),
        seq('مكان الأكل؟', '🪑', 'قاعد على الكرسي.', ['🪑', '🛋️', '🚿'], 0),
        seq('مع الأكل؟', '💧', 'نشرب مية بهدوء.', ['💧', '🥤', '🍬'], 0),
        seq('بعد الأكل؟', '🧽', 'نرتب الصحن.', ['🧽', '🏃', '😴'], 0)
      ]
    },

    /* ---------- دعم السلوك ---------- */
    calm_choice: {
      domain: 'behavior', title: 'اختر هدوء', icon: '🌿',
      intro: 'مواقف يومية: اختار إيه بيساعد الطفل يهدأ ويعبّر. كل محاولة بتتحسب.',
      steps: [
        seq('زعل لأن اللعبة خلصت…', '🧸', 'نسمّي شعوره أولاً ونقف معاه.', ['نقول "فهمت إنك زعلان"', 'نصيح عليه', 'ناخد اللعبة'], 0),
        seq('خايف من صوت عالي…', '🔊', 'نقلل الضجيج ونطمنه.', ['نهدّي المكان ونحضنه', 'نزود الصوت', 'نسخر منه'], 0),
        seq('مش عايز يشارك…', '🤝', 'الاختيار بيعطيه شعور بالتحكم.', ['نعرض عليه دور صغير', 'نجبره', 'نقارنه بغيره'], 0),
        seq('اتحمس وزادت حركته…', '🏃', 'نحتاج نشاط حركي آمن.', ['نقترح تمارين تنفس/حركة', 'نوبّخه', 'نقفل الباب'], 0),
        seq('عمل محاولة جديدة…', '🌟', 'الجهد نفسه يستاهن ملاحظة.', ['نلاحظ المحاولة ونشكرها', 'نتجاهل', 'نقارن بالنتيجة بس'], 0)
      ]
    },
    feelings: {
      domain: 'behavior', title: 'أسمّي شعوري', icon: '😊',
      intro: 'التسمية قبل التعديل. اختر الوجه اللي بيعبّر عن الموقف.',
      steps: [
        seq('ضحك وهو بيلعب', '😄', 'وجه سعيد.', ['😄', '😢', '😠'], 0),
        seq('بكى لأن أمه راحت', '😢', 'وجه حزين.', ['😠', '😢', '😄'], 1),
        seq('غضب من انتظار طويل', '😠', 'وجه غاضب.', ['😠', '😴', '😄'], 0),
        seq('خاف من ظلام', '😨', 'وجه خايف.', ['😄', '😨', '😠'], 1)
      ]
    },
    effort_stars: {
      domain: 'behavior', title: 'نجوم الجهد', icon: '⭐',
      intro: 'كل ما الطفل حاول — حتى لو غلط — اضغط نجمة. هنا بنوثّق الجهد مش الدرجة، والعدّ يبدأ من الصفر في كل جلسة.',
      counter: true
    }
  };

  var state = { domain: null, activity: null, i: 0, correct: 0, attempts: 0, flipped: [], matched: [], stars: 0, token: 0, saving: false };

  function currentKid() {
    var list = [];
    try { if (typeof kids !== 'undefined' && kids) list = kids; } catch (e) {}
    var sel = document.getElementById('session-kid-select');
    var id = (sel && sel.value) ? sel.value : (list[0] && list[0].id);
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function getChildId() {
    var kid = currentKid();
    return kid ? kid.id : 'default';
  }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(record) {
    var all = load(), id = getChildId();
    if (!all[id]) all[id] = [];
    all[id].push(record);
    all[id] = all[id].slice(-100);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) {}
  }
  function lastFor(id) {
    var rows = load()[getChildId()] || [];
    for (var i = rows.length - 1; i >= 0; i--) if (rows[i].activity === id) return rows[i];
    return null;
  }

  /* ---------------- Hub ---------------- */
  function openSkillsHub(domain) {
    var modal = document.getElementById('skills-modal');
    if (!modal) { toast('نافذة الأنشطة غير موجودة', 'error'); return; }
    modal.classList.add('active');
    renderSkillsHub(domain || 'fine_motor');
  }
  function skillsDomain(key) { renderSkillsHub(key); }
  function renderSkillsHub(domain) {
    var host = document.getElementById('skills-hub-content');
    if (!host) return;
    state.domain = domain;
    var tabs = DOMAINS.map(function (d) {
      return '<button class="btn btn-sm ' + (d.key === domain ? 'btn-primary' : 'btn-outline') + '" data-onclick="skillsDomain(\'' + d.key + '\')">' + d.icon + ' ' + ESP(d.label) + '</button>';
    }).join('');
    var all = domain === 'all';
    var dom = DOMAINS.filter(function (d) { return d.key === domain; })[0] || DOMAINS[0];
    var ids = Object.keys(ACTIVITIES).filter(function (id) { return all || ACTIVITIES[id].domain === domain; });
    var cards = ids.map(function (id) {
      var a = ACTIVITIES[id], last = lastFor(id);
      var d = DOMAINS.filter(function (x) { return x.key === a.domain; })[0] || dom;
      var scored = last && last.correct != null && last.total != null;
      var badge = last
        ? ('آخر تسجيل: ' + (scored ? (last.correct + ' نجاح من ' + last.total + ' محاولة') : (last.stars + ' نجمة جهد')) + ' — ' + ESP(String(last.date || '')))
        : 'لسه ما اتجربش';
      return '<div class="card" style="border-right:4px solid ' + d.color + ';margin-bottom:0.6rem">' +
        '<div style="display:flex;align-items:center;gap:10px"><div style="font-size:1.7rem">' + a.icon + '</div>' +
        '<div style="flex:1"><div style="font-weight:800">' + (all ? ('[' + d.icon + ' ' + ESP(d.label) + '] ') : '') + ESP(a.title) + '</div><div style="font-size:0.75rem;color:var(--text-muted)">' + ESP(badge) + '</div></div>' +
        '<button class="btn btn-sm btn-primary" data-onclick="startSkillActivity(\'' + id + '\')">ابدأ</button></div></div>';
    }).join('');
    var allTab = '<button class="btn btn-sm ' + (all ? 'btn-primary' : 'btn-outline') + '" data-onclick="skillsDomain(\'all\')">🧩 كل الأنشطة</button>';
    var kid = currentKid();
    var who = kid ? (' السجل دلوقتي للطفل: ' + (kid.name || 'بدون اسم') + '.') : ' لسه ما اتضافش طفل — التسجيل هيكون مؤقتاً.';
    var boundary = '<div class="card" style="background:#FFFBEB;border-right:4px solid #f59e0b;margin-bottom:0.9rem;font-size:0.78rem;line-height:1.9;color:#92400e">' +
      '<i class="fa-solid fa-circle-info"></i> ' + ESP(BOUNDARY + who) + '</div>';
    var info = boundary + (all
      ? '<div class="card" style="background:#f8fafc;border-right:4px solid var(--primary);margin-bottom:0.9rem"><div style="font-weight:800">🧩 كل الأنشطة</div><div style="font-size:0.8rem;color:var(--text-muted)">12 نشاطاً قصيراً في 4 مجالات — ابدأ بأي حاجة تحبها.</div></div>'
      : '<div class="card" style="background:' + dom.color + '18;border-right:4px solid ' + dom.color + ';margin-bottom:0.9rem">' +
        '<div style="font-weight:800">' + dom.icon + ' ' + ESP(dom.label) + '</div><div style="font-size:0.8rem;color:var(--text-muted)">' + ESP(dom.note) + '</div></div>');
    host.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:0.9rem">' + tabs + allTab + '</div>' + info +
      '<div id="skills-activity">' + cards + '</div>';
  }

  /* ---------------- Activity engine ---------------- */
  function startSkillActivity(id) {
    var a = ACTIVITIES[id];
    if (!a) return;
    state.token++; state.saving = false;
    state.activity = id; state.i = 0; state.correct = 0; state.attempts = 0;
    state.flipped = []; state.matched = []; state.stars = 0; state.finishing = false;
    if (a.pairs) {
      var deck = [];
      a.pairs.forEach(function (p, i) { deck.push({ k: i, e: p }, { k: i, e: p }); });
      state.deck = shuffle(deck);
    }
    renderActivity();
  }
  function renderActivity() {
    var host = document.getElementById('skills-activity');
    if (!host) return;
    var a = ACTIVITIES[state.activity];
    if (!a) return;
    var head = '<button class="btn btn-ghost btn-sm mb-2" data-onclick="skillsBack()"><i class="fa-solid fa-arrow-right"></i> رجوع للأنشطة</button>' +
      '<div class="card" style="background:#f8fafc;border-right:4px solid var(--primary);margin-bottom:0.75rem">' +
      '<div style="font-weight:800">' + a.icon + ' ' + ESP(a.title) + '</div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted);line-height:1.8">' + ESP(a.intro) + '</div></div>' +
      '<div id="skills-feedback" style="min-height:28px;text-align:center;font-weight:800;margin-bottom:6px"></div>';
    if (a.counter) {
      host.innerHTML = head + '<div class="card text-center"><div style="font-size:4rem;font-weight:900;color:var(--accent)" id="stars-count">' + state.stars + '</div>' +
        '<p style="color:var(--text-muted);font-size:0.85rem">نجمة = محاولة واحدة شجاعة. مفيش صح وغلط هنا.</p>' +
        '<button class="btn btn-primary w-full" data-onclick="skillsAddStar()">⭐ أضف نجمة جهد</button>' +
        '<button class="btn btn-outline w-full mt-2" data-onclick="finishSkill()">حفظ المحاولة</button></div>';
      return;
    }
    if (a.pairs) { host.innerHTML = head + renderMemory(); return; }
    var step = a.steps[state.i];
    if (!step) { host.innerHTML = head + '<div class="card text-center">خلصت!</div>'; return; }
    var prog = Math.round((state.i / a.steps.length) * 100);
    var opts = step.options.map(function (o, idx) {
      return '<button class="btn btn-outline" style="min-height:58px;font-size:1.05rem;font-weight:800" data-onclick="skillsAnswer(' + idx + ')">' + ESP(String(o)) + '</button>';
    }).join('');
    host.innerHTML = head +
      '<div style="background:#e2e8f0;height:8px;border-radius:8px;overflow:hidden;margin-bottom:0.75rem"><div style="height:100%;width:' + prog + '%;background:var(--primary);transition:width .2s"></div></div>' +
      '<div class="card text-center" style="margin-bottom:0.6rem"><div style="font-size:2.5rem">' + ESP(step.icon) + '</div><div style="font-size:1.1rem;font-weight:800;margin:0.4rem 0">' + ESP(step.title) + '</div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted)">' + ESP(step.hint) + '</div></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' + opts + '</div>';
  }
  function feedback(msg, ok) {
    var el = document.getElementById('skills-feedback');
    if (el) { el.textContent = msg; el.style.color = ok ? 'var(--secondary)' : 'var(--accent)'; }
  }
  function skillsAnswer(idx) {
    var a = ACTIVITIES[state.activity];
    if (!a || !a.steps || !a.steps[state.i]) return;
    var step = a.steps[state.i];
    state.attempts++;
    if (idx === step.correct) {
      state.correct++;
      feedback('✅ أحسنت! ' + (step.extra || 'محاولة جميلة.'), true);
      state.i++;
      var tk = state.token;
      setTimeout(function () {
        if (tk !== state.token) return;
        if (state.i >= a.steps.length) finishSkill(); else renderActivity();
      }, 850);
    } else {
      feedback('👏 حاول تاني — المهم إنك فكرت.', false);
    }
  }
  function renderMemory() {
    if (state.deck.length && state.matched.length === state.deck.length / 2) {
      if (!state.finishing) {
        state.finishing = true;
        var tk = state.token;
        setTimeout(function () { if (tk === state.token) finishSkill(); }, 600);
      }
      return '<div class="card text-center">🎉 لقيت كل الأزواج!</div>';
    }
    var cards = state.deck.map(function (c, i) {
      var open = state.flipped.indexOf(i) !== -1 || state.matched.indexOf(c.k) !== -1;
      return '<button class="btn btn-outline" style="min-height:70px;font-size:2rem" data-onclick="skillsFlip(' + i + ')">' + (open ? c.e : '❔') + '</button>';
    }).join('');
    return '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">' + cards + '</div>';
  }
  function skillsFlip(i) {
    if (state.flipped.length >= 2 || state.flipped.indexOf(i) !== -1) return;
    var deck = state.deck || [];
    if (state.matched.indexOf(deck[i].k) !== -1) return;
    state.flipped.push(i); state.attempts++;
    if (state.flipped.length === 2) {
      var a = deck[state.flipped[0]], b = deck[state.flipped[1]];
      if (a.k === b.k) { state.matched.push(a.k); state.correct++; feedback('✅ زوج!', true); state.flipped = []; }
      else {
        feedback('👏 جرّب تاني.', false);
        var pair = state.flipped.slice(), tk = state.token;
        setTimeout(function () {
          if (tk !== state.token) return;
          state.flipped = state.flipped.filter(function (x) { return pair.indexOf(x) === -1; });
          renderActivity();
        }, 800);
      }
    }
    renderActivity();
  }
  function skillsAddStar() {
    state.stars++; state.attempts++;
    var el = document.getElementById('stars-count'); if (el) el.textContent = state.stars;
    feedback('⭐ محاولة اتحسبت.', true);
    try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
  }
  function finishSkill() {
    var a = ACTIVITIES[state.activity];
    if (!a || state.saving) return;
    state.saving = true;
    var tk = state.token, id = state.activity, dom = state.domain;
    var record = {
      activity: id, title: a.title, domain: a.domain,
      correct: state.correct, total: (a.steps ? a.steps.length : (a.pairs ? a.pairs.length : null)),
      attempts: state.attempts, stars: state.stars, child_id: getChildId(),
      date: new Date().toISOString().slice(0, 10), at: Date.now()
    };
    save(record);
    feedback('✅ اتحفظت المحاولة — من غير مقارنة مع أي طفل تاني.', true);
    toast('✅ اتحفظ نشاط: ' + a.title, 'success');
    state.activity = null;
    setTimeout(function () { if (tk === state.token) renderSkillsHub(dom); }, 900);
  }
  function skillsBack() { state.token++; state.activity = null; renderSkillsHub(state.domain); }

  window.openSkillsHub = openSkillsHub;
  window.openSkillsAll = function () { openSkillsHub('all'); };
  window.skillsDomain = skillsDomain;
  window.startSkillActivity = startSkillActivity;
  window.skillsAnswer = skillsAnswer;
  window.skillsFlip = skillsFlip;
  window.skillsAddStar = skillsAddStar;
  window.finishSkill = finishSkill;
  window.skillsBack = skillsBack;
  window.RAFEEQ_SKILLS = {
    domains: DOMAINS, activities: ACTIVITIES, boundary: BOUNDARY,
    childId: getChildId,
    childName: function () { var k = currentKid(); return k ? (k.name || '') : ''; }
  };
})();
