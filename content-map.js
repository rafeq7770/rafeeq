/* ============================================================
   content-map.js — رفيق | خريطة المحتوى (v42)
   فهرس واحد لكل المحتوى السريري والتعليمي في التطبيق:
   صوت → مستويات → كلمات → أزواج → قصص/سيناريوهات → موارد.
   الطبقة دي بتقرأ بس (قراءة من الثوابت الموجودة)، ما بتغيّرش أي بيانات،
   وما بتبعتش ولا بتقرأ أي حاجة من السيرفر.
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- تطبيع الحروف ---------- */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ـ/g, '');
  }
  function variants(snd) {
    if (snd === 'ء') return ['ء', 'أ', 'إ', 'آ', 'ؤ', 'ئ', 'ا'];
    if (snd === 'هـ') return ['ه'];
    if (snd === 'ي') return ['ي', 'ى'];
    return [snd];
  }
  function positions(word, snd) {
    var w = norm(word), vs = variants(snd), out = [];
    for (var i = 0; i < w.length; i++) if (vs.indexOf(w[i]) !== -1) out.push(i);
    return out;
  }
  // موضع الحرف في الكلمة: first / mid / last / none (+ كل المواضع الموجودة)
  function posOf(word, snd) {
    var w = norm(word), ps = positions(word, snd);
    if (!ps.length) return 'none';
    var labels = ps.map(function (i) { return i === 0 ? 'first' : (i === w.length - 1 ? 'last' : 'mid'); });
    return labels.indexOf('first') !== -1 ? 'first' : (labels.indexOf('mid') !== -1 ? 'mid' : 'last');
  }
  // كل المواضع اللي الصوت بيظهر فيها فعلاً (كلمة زي «ليل» فيها ل في الأول والآخر).
  function labelsFor(word, snd) {
    var w = norm(word), ps = positions(word, snd);
    return ps.map(function (i) { return i === 0 ? 'first' : (i === w.length - 1 ? 'last' : 'mid'); });
  }
  function has(word, snd) { return positions(word, snd).length > 0; }

  /* ---------- تصنيف المخارج ---------- */
  var CLASS = {
    'ب': 'شفوية', 'م': 'شفوية', 'و': 'شفوية',
    'ف': 'شفوية أسنانية',
    'ت': 'لثوية أمامية', 'د': 'لثوية أمامية', 'ن': 'لثوية أمامية', 'ل': 'لثوية أمامية', 'ر': 'لثوية (مكرّرة)',
    'س': 'صفيرية', 'ز': 'صفيرية', 'ص': 'صفيرية مفخمة', 'ش': 'غارية',
    'ث': 'بين أسنانية', 'ذ': 'بين أسنانية', 'ظ': 'بين أسنانية مفخمة',
    'ط': 'لثوية مفخمة', 'ض': 'لثوية مفخمة',
    'ك': 'طبقية', 'غ': 'طبقية', 'خ': 'طبقية',
    'ق': 'لهوية',
    'ح': 'حلقية', 'ع': 'حلقية',
    'هـ': 'حنجرية', 'ء': 'حنجرية (وقف مزمار)',
    'ج': 'غارية-لثوية'
  };

  /* ---------- المستويات (سلم Van Riper + التعميم) ---------- */
  var LEVEL_NOTES = [
    { key: 'isolation', what: 'الصوت لوحده، بدون كلمة. الهدف: إنتاج مقصود للصوت.', exit: '8 من 10 إنتاجات مستقلة في جلسة، و10 في جلستين.', material: 'الحرف نفسه + صوت الأخصائي المسجّل.' },
    { key: 'syllable', what: 'الصوت في مقطع (سا، سو، سي) مع حركات قصيرة وطويلة.', exit: '80% مستقل في مقطعين مختلفين، والجلسة ≥10 محاولات.', material: 'مقاطع مولّدة من الصوت (سا/سو/سي).' },
    { key: 'word_first', what: 'الصوت في أول الكلمة.', exit: '80% مستقل في كلمات أول في جلستين على يومين، وكل جلسة ≥10 محاولات.', material: 'بنك الكلمات (أول) + كلماتك + أطلس الصوت.' },
    { key: 'word_mid', what: 'الصوت في وسط الكلمة.', exit: '80% مستقل في جلستين على يومين، وكل جلسة ≥10 محاولات.', material: 'بنك الكلمات (وسط) + كلماتك.' },
    { key: 'word_last', what: 'الصوت في آخر الكلمة.', exit: '80% مستقل في جلستين على يومين، وكل جلسة ≥10 محاولات.', material: 'بنك الكلمات (آخر) + كلماتك.' },
    { key: 'phrase', what: 'الصوت داخل عبارة من كلمتين (دي سمكة / عايز سمكة).', exit: '80% مستقل في عبارات متنوعة.', material: 'كلمات الصوت + إطارات عبارة جاهزة.' },
    { key: 'sentence', what: 'الصوت داخل جملة كاملة.', exit: '80% مستقل في جمل متنوعة.', material: 'كلمات الصوت + إطارات جملة.' },
    { key: 'conversation', what: 'الصوت في كلام تلقائي ومحادثة، مع تصحيح ذاتي.', exit: '80% مستقل في محادثة 5 دقايق، وقياس تعميم خارج العيادة.', material: 'السيناريوهات والقصص + موقف من البيت أو المدرسة.' }
  ];

  /* ---------- المصادر ---------- */
  function atlas() { return (typeof PHONEME_ATLAS !== 'undefined') ? PHONEME_ATLAS : {}; }
  function bank() {
    var out = {};
    var def = (typeof DEFAULT_WORDS !== 'undefined') ? DEFAULT_WORDS : {};
    var daily = (typeof DAILY_WORDS !== 'undefined') ? DAILY_WORDS : {};
    Object.keys(def).forEach(function (s) { out[s] = (out[s] || []).concat(def[s].map(function (x) { return { w: x.w, e: x.e, p: x.p, src: 'default' }; })); });
    Object.keys(daily).forEach(function (s) { out[s] = (out[s] || []).concat(daily[s].map(function (x) { return { w: x.w, e: x.e, p: x.p, src: 'daily' }; })); });
    if (typeof getCustomWords === 'function') {
      try {
        getCustomWords().forEach(function (x) {
          var snd = Object.keys(atlas()).filter(function (s) { return has(x.w, s); })[0];
          if (!snd) return;
          out[snd] = (out[snd] || []).concat([{ w: x.w, e: x.e || '❓', p: x.p, src: 'custom' }]);
        });
      } catch (e) {}
    }
    // دمج بدون تكرار: كلمة واحدة لكل (صوت + موضع)
    Object.keys(out).forEach(function (s) {
      var seen = {};
      out[s] = out[s].filter(function (x) {
        var k = x.p + '|' + x.w;
        if (seen[k]) return false;
        seen[k] = 1;
        return true;
      });
    });
    return out;
  }

  function sounds() {
    var a = atlas();
    return Object.keys(a).map(function (k) {
      var p = a[k];
      return {
        key: k, name: p.n, minAge: p.aMin, maxAge: p.aMax,
        cls: CLASS[k] || 'غير مصنّف',
        dialectSensitive: (function () {
          try {
            var d = (typeof DIALECT_SENSITIVE !== 'undefined') ? DIALECT_SENSITIVE : {};
            return Object.keys(d).some(function (dial) { return (d[dial] || []).indexOf(k) !== -1; });
          } catch (e) { return false; }
        })(),
        atlasWords: { first: (p.w1 || []), mid: (p.w2 || []), last: (p.w3 || []) }
      };
    });
  }

  function wordsFor(snd, level) {
    var b = bank()[snd] || [];
    if (!level) return b.slice();
    return b.filter(function (x) { return x.p === level; });
  }

  function pairsFor(snd) {
    var mp = (typeof MINIMAL_PAIRS !== 'undefined') ? MINIMAL_PAIRS : {};
    return Object.keys(mp).filter(function (k) {
      var g = mp[k];
      return g && (g.target === snd || (g.a === snd) || (g.b === snd) || k.split('-').indexOf(snd) !== -1);
    }).map(function (k) {
      var g = mp[k];
      return { key: k, name: g.name, target: g.target, a: g.a, b: g.b, count: (g.pairs || []).length, dialect: g.dialect || '', note: g.note || '' };
    });
  }

  function storiesWith(snd) {
    var st = (typeof INTERACTIVE_STORIES !== 'undefined') ? INTERACTIVE_STORIES : {};
    return Object.keys(st).filter(function (id) {
      return (st[id].steps || []).some(function (x) { return has(x.word, snd); });
    }).map(function (id) { return { id: id, title: st[id].title, hits: st[id].steps.filter(function (x) { return has(x.word, snd); }).length, total: st[id].steps.length }; });
  }

  function scenariosWith(snd) {
    var sc = (typeof SCENARIOS !== 'undefined') ? SCENARIOS : {};
    return Object.keys(sc).filter(function (id) {
      return (sc[id].steps || []).some(function (x) { return has(x.w, snd); });
    }).map(function (id) { return { id: id, name: sc[id].name, hits: sc[id].steps.filter(function (x) { return has(x.w, snd); }).length, total: sc[id].steps.length }; });
  }

  function planFor(snd) {
    var plans = (typeof TREATMENT_PLANS !== 'undefined') ? TREATMENT_PLANS : [];
    return plans.filter(function (p) { return p.sound === snd; })[0] || null;
  }

  function coverage(snd) {
    var out = { first: 0, mid: 0, last: 0, total: 0 };
    ['word_first', 'word_mid', 'word_last'].forEach(function (lv) {
      var n = wordsFor(snd, lv).length;
      out[lv.replace('word_', '')] = n;
      out.total += n;
    });
    return out;
  }

  /* ---------- عدّادات محسوبة من البيانات (مفيش رقم مكتوب بالإيد) ---------- */
  function counts() {
    var a = atlas(), b = bank(), words = 0, wFirst = 0, wMid = 0, wLast = 0;
    Object.keys(b).forEach(function (s) {
      words += b[s].length;
      b[s].forEach(function (x) {
        if (x.p === 'word_first') wFirst++;
        else if (x.p === 'word_mid') wMid++;
        else if (x.p === 'word_last') wLast++;
      });
    });
    var mp = (typeof MINIMAL_PAIRS !== 'undefined') ? MINIMAL_PAIRS : {};
    var groups = Object.keys(mp), pairs = 0;
    groups.forEach(function (k) { pairs += (mp[k].pairs || []).length; });
    var sc = (typeof SCENARIOS !== 'undefined') ? SCENARIOS : {};
    var st = (typeof INTERACTIVE_STORIES !== 'undefined') ? INTERACTIVE_STORIES : {};
    var plans = (typeof TREATMENT_PLANS !== 'undefined') ? TREATMENT_PLANS : [];
    var aisItems = (typeof AIS !== 'undefined' && AIS.ITEMS) ? Object.keys(AIS.ITEMS).length : 0;
    var aisDomains = (typeof AIS !== 'undefined' && AIS.DOMAINS) ? AIS.DOMAINS.length : 0;
    var scenarioSteps = 0;
    Object.keys(sc).forEach(function (k) { scenarioSteps += (sc[k].steps || []).length; });
    var storySteps = 0, storyQs = 0;
    Object.keys(st).forEach(function (k) {
      storySteps += (st[k].steps || []).length;
      storyQs += (st[k].questions || []).length;
    });
    var libFiles = 0;
    try { libFiles = (typeof LIB_FILES !== 'undefined' && Array.isArray(LIB_FILES)) ? LIB_FILES.length : 0; } catch (e) { libFiles = 0; }
    return {
      sounds: Object.keys(a).length, words: words, wFirst: wFirst, wMid: wMid, wLast: wLast,
      groups: groups.length, pairs: pairs, scenarios: Object.keys(sc).length, scenarioSteps: scenarioSteps,
      stories: Object.keys(st).length, storySteps: storySteps, storyQs: storyQs,
      plans: plans.length, aisItems: aisItems, aisDomains: aisDomains, libFiles: libFiles,
      skills: (typeof SKILLS !== 'undefined') ? Object.keys(SKILLS).length : 0
    };
  }

  /* ---------- كل كلمات التطبيق (أطلس + بنك + سيناريوهات + قصص) ---------- */
  function appWords() {
    var out = {}, put = function (w) { var k = norm(w); if (k && !out[k]) out[k] = 1; };
    var b = bank();
    Object.keys(b).forEach(function (s) { b[s].forEach(function (x) { put(x.w); }); });
    var a = atlas();
    Object.keys(a).forEach(function (s) {
      (a[s].w1 || []).forEach(put); (a[s].w2 || []).forEach(put); (a[s].w3 || []).forEach(put);
    });
    var sc = (typeof SCENARIOS !== 'undefined') ? SCENARIOS : {};
    Object.keys(sc).forEach(function (k) { (sc[k].steps || []).forEach(function (x) { put(x.w); }); });
    var st = (typeof INTERACTIVE_STORIES !== 'undefined') ? INTERACTIVE_STORIES : {};
    Object.keys(st).forEach(function (k) { (st[k].steps || []).forEach(function (x) { put(x.word); }); });
    return Object.keys(out);
  }

  /* كام زوج دنيى صالح ممكن نضيفه للمجموعة من كلمات التطبيق نفسها؟
     (تباين صوت واحد بالظبط، والكلمة المستهدفة فيها الصوت في نفس الموضع) */
  function pairsAvailable(a, b, existing) {
    var words = appWords(), have = {}, found = 0;
    (existing || []).forEach(function (pr) { have[norm(pr.target.w) + '|' + norm(pr.distractor.w)] = 1; });
    for (var i = 0; i < words.length; i++) {
      var A = words[i];
      if (A.indexOf(a) === -1) continue;
      for (var j = 0; j < words.length; j++) {
        var B = words[j];
        if (A === B || A.length !== B.length || B.indexOf(b) === -1) continue;
        var diff = 0, pos = -1;
        for (var k = 0; k < A.length; k++) if (A[k] !== B[k]) { diff++; pos = k; }
        if (diff === 1 && A[pos] === a && B[pos] === b && !have[A + '|' + B]) found++;
      }
    }
    return found;
  }

  /* ---------- الأقسام ---------- */
  function sections() {
    var C = counts();
    return [
      {
        id: 'speech', label: 'التخاطب', icon: '💬',
        purpose: 'النطق واللغة والطلاقة والصوت: من تقييم أولي إلى جلسة إلى تقرير.',
        resources: [
          { label: 'أطلس الأصوات (' + C.sounds + ' صوتاً)', kind: 'محتوى', go: "navigateTo('library');switchLibTab('atlas')", note: 'عمر الظهور (معايير Amayreh & Dyson الأردنية)، المخرج، كلمات أول/وسط/آخر.' },
          { label: 'بنك الكلمات (' + C.words + ' كلمة)', kind: 'محتوى', go: "navigateTo('wordbank')", note: C.wFirst + ' أول / ' + C.wMid + ' وسط / ' + C.wLast + ' آخر، وكلماتك بتتضاف.' },
          { label: 'الأزواج الدنيا (' + C.groups + ' مجموعة / ' + C.pairs + ' زوج)', kind: 'محتوى', go: "openLibraryHub('pairs')", note: 'كل مجموعة مربوطة بالصوت المستهدف والبديل. أزواج اللهجة المصرية مخفية لغير الطفل المصري.' },
          { label: 'السيناريوهات (' + C.scenarios + ' روتين / ' + C.scenarioSteps + ' كلمة)', kind: 'محتوى', go: "openLibraryHub('scenarios')", note: 'مفردات روتين يومي مع تلميح لكل خطوة، مش مقياس.' },
          { label: 'القصص التفاعلية (' + C.stories + ' قصة / ' + C.storyQs + ' سؤال فهم)', kind: 'محتوى', go: "openLibraryHub('stories')", note: 'كل قصة مكتوب أصواتها الفعلية وأسئلة فهم على كل جملة.' },
          { label: 'الجلسة (سلم Van Riper)', kind: 'أداة', go: "navigateTo('session')", note: '8 مستويات: حرف ← مقطع ← كلمة (أول/وسط/آخر) ← عبارة ← جملة ← محادثة.' },
          { label: 'خطط العلاج (' + C.plans + ' خطة)', kind: 'محتوى', go: "navigateTo('library');switchLibTab('plans')", note: 'خطة لكل صوت من أهداف السلّم نفسه.' },
          { label: 'وحدة الطلاقة', kind: 'أداة', go: "navigateTo('fluency')", note: 'عدّ وصفي محلي، مش درجة شدة.' },
          { label: 'تقييم اللغة (فحص أولي)', kind: 'أداة', go: "openLanguageAssessment()", note: 'ثلاثة مجالات، غير معياري.' },
          { label: 'العمليات الصوتية', kind: 'تحليل', go: "openPhonologicalProcesses()", note: 'تقديري من عدّ الأخطاء.' },
          { label: 'أنماط الأخطاء', kind: 'تحليل', go: "navigateTo('patterns')", note: 'لكل طفل، من الجلسات فقط.' },
          { label: 'الاستوديو الصوتي', kind: 'أداة', go: "navigateTo('voice')", note: 'تسجيلك بكلمة واحدة يخدم كل الأطفال.' },
          { label: 'أدوات منهجية (طريقة/حركي/جرعة)', kind: 'أداة', go: "openClinicalAdvanced('method')", note: 'توثيق قرارك، مش ترتيب أساليب.' }
        ]
      },
      {
        id: 'skills', label: 'المهارات', icon: '✋',
        purpose: '12 نشاط لعب قصير في 4 مجالات: حركي دقيق، إدراك، اعتمادية يومية، دعم سلوك.',
        resources: [
          { label: 'المهارات الحركية الدقيقة', kind: 'نشاط', go: "openSkillsHub('fine_motor')", note: '3 أنشطة.' },
          { label: 'الإدراك', kind: 'نشاط', go: "openSkillsHub('cognitive')", note: '4 أنشطة.' },
          { label: 'الاعتمادية اليومية', kind: 'نشاط', go: "openSkillsHub('adl')", note: '3 أنشطة.' },
          { label: 'دعم السلوك', kind: 'نشاط', go: "openSkillsHub('behavior')", note: 'تربوي إيجابي، مش بروتوكول تعديل سلوك.' }
        ]
      },
      {
        id: 'inclusion', label: 'الدمج', icon: '🤝',
        purpose: 'مشاركة الطفل في سياقه: مؤشر AIS، سجل المدرسة، أهداف ICF/GAS، قصص اجتماعية.',
        resources: [
          { label: 'مؤشر الدمج AIS (' + C.aisItems + ' بند / ' + C.aisDomains + ' مجالات)', kind: 'قياس', go: "navigateTo('ais')", note: 'المؤشر الكلي = متوسط المجالات. غير مقيس ≠ صفر، والاتجاه بعد 3 قياسات.' },
          { label: 'سجل مشاركة المدرسة/البيت', kind: 'تسجيل', go: "incTab('school')", note: 'وصف 0-3 للمشاركة في سياقها.' },
          { label: 'أهداف ICF / GAS', kind: 'تخطيط', go: "incTab('goals')", note: 'هدف مشاركة بمقياس تحقق وصفي.' },
          { label: 'قصص اجتماعية', kind: 'محتوى', go: "incTab('stories')", note: 'دعم تربوي.' },
          { label: 'بوابة المعلم (مُخبِر)', kind: 'أداة', go: "openTeacherPortal()", note: 'مسودة تُراجع قبل الدمج في AIS.' },
          { label: 'خطة فردية IEP', kind: 'تقرير', go: "openIEPGenerator()", note: 'مسودة، مش قرار تربوي ملزم.' }
        ]
      },
      {
        id: 'academic', label: 'أكاديمي', icon: '📚',
        purpose: 'وعي صوتي وعدد/مقارنة بلا طباعة: 6 بنوك قصيرة.',
        resources: [
          { label: 'وعي صوتي (قافية/مقاطع/صوت أول)', kind: 'نشاط مكمّل', go: "openAcademicActivities()", note: 'مكمّل: تمهيد أكاديمي، مش تقييم قراءة.' },
          { label: 'عدد ومقارنة وجمع', kind: 'نشاط مكمّل', go: "openAcademicActivities()", note: 'مكمّل: تمهيد أكاديمي، مش تقييم.' }
        ]
      },
      {
        id: 'music', label: 'موسيقى', icon: '🎵',
        purpose: 'إيقاع ولحن وتمييز سمعي بأصوات مولّدة (WebAudio).',
        resources: [
          { label: 'إيقاع', kind: 'نشاط مكمّل', go: "openMusicActivities()", note: 'مكمّل: نمط بصري + نقر.' },
          { label: 'لحن (صاعد/هابط)', kind: 'نشاط مكمّل', go: "openMusicActivities()", note: 'مكمّل: تمييز اتجاه النغمة.' },
          { label: 'تمييز سمعي', kind: 'نشاط مكمّل', go: "openMusicActivities()", note: 'مكمّل: بيحيل لبنك الأزواج الدنيا.' }
        ]
      },
      {
        id: 'general', label: 'عام', icon: '🧩',
        purpose: 'المكتبة (9 ملفات)، الأدوات، الإضافات، التقارير، الإعدادات.',
        resources: [
          { label: 'مكتبة رفيق (' + (C.libFiles || 9) + ' ملفات)', kind: 'محتوى', go: "openLibraryHub()", note: 'كتاب، كلمات، أزواج، سيناريوهات، قصص، SOAP، ملاحظة، ICF، دليل الأهل.' },
          { label: 'الأدوات', kind: 'أداة', go: "navigateTo('tools')", note: 'جلسة، تخطيط، مكافآت، مؤقت، مرآة، تنفس، تقييمات.' },
          { label: 'الإضافات', kind: 'أداة', go: "openAdditionsHub()", note: 'معلم، IEP، ثبات، SOAP، إحالة، جودة، إشعارات.' },
          { label: 'التقارير والسجل', kind: 'تقرير', go: "navigateTo('history')", note: 'SOAP لكل جلسة.' }
        ]
      }
    ];
  }

  /* ---------- فحص جودة المحتوى (يُحسب من البيانات نفسها) ---------- */
  function audit() {
    var issues = [];
    var a = atlas();
    Object.keys(a).forEach(function (snd) {
      var p = a[snd];
      [['w1', 'first', 'أول'], ['w2', 'mid', 'وسط'], ['w3', 'last', 'آخر']].forEach(function (t) {
        (p[t[0]] || []).forEach(function (w) {
          var labs = labelsFor(w, snd);
          if (!labs.length) issues.push({ type: 'كلمة بدون الصوت', sound: snd, word: w, where: 'الأطلس ' + t[2] });
          else if (labs.indexOf(t[1]) === -1) issues.push({ type: 'موضع غلط', sound: snd, word: w, where: 'الأطلس ' + t[2] + ' (المواضع الفعلية: ' + labs.join('/') + ')' });
        });
      });
    });
    var b = bank();
    Object.keys(b).forEach(function (snd) {
      b[snd].forEach(function (x) {
        var want = String(x.p || '').replace('word_', '');
        var labs = labelsFor(x.w, snd);
        if (!labs.length) issues.push({ type: 'كلمة بدون الصوت', sound: snd, word: x.w, where: 'بنك الكلمات' });
        else if (want && labs.indexOf(want) === -1) issues.push({ type: 'موضع غلط', sound: snd, word: x.w, where: 'بنك الكلمات (متسجّلة ' + want + '، الفعلي ' + labs.join('/') + ')' });
      });
    });
    var mp = (typeof MINIMAL_PAIRS !== 'undefined') ? MINIMAL_PAIRS : {};
    Object.keys(mp).forEach(function (k) {
      (mp[k].pairs || []).forEach(function (pr) {
        var A = norm(pr.target.w), B = norm(pr.distractor.w);
        var diff = 0;
        for (var i = 0; i < Math.max(A.length, B.length); i++) if (A[i] !== B[i]) diff++;
        if (diff !== 1) issues.push({ type: 'زوج غير متطابق', sound: k, word: pr.target.w + ' / ' + pr.distractor.w, where: 'أزواج دنيا' });
        if (!has(pr.target.w, mp[k].target)) issues.push({ type: 'كلمة الهدف بدون الصوت', sound: k, word: pr.target.w, where: 'أزواج دنيا' });
      });
    });
    var st = (typeof INTERACTIVE_STORIES !== 'undefined') ? INTERACTIVE_STORIES : {};
    Object.keys(st).forEach(function (id) {
      // القصة مش محمّلة على صوت واحد: نتأكد إن كل صوت مكتوب عليها موجود فعلاً في كلماتها.
      (st[id].sounds || []).forEach(function (snd) {
        var hits = (st[id].steps || []).filter(function (x) { return has(x.word, snd); }).length;
        if (hits === 0) issues.push({ type: 'قصة موسومة بصوت غلط', sound: snd, word: st[id].title, where: 'قصص' });
      });
      if (!(st[id].questions || []).length) issues.push({ type: 'قصة بدون أسئلة فهم', sound: '-', word: st[id].title, where: 'قصص' });
      (st[id].steps || []).forEach(function (x) {
        if (!x.q) issues.push({ type: 'جملة بدون سؤال فهم', sound: '-', word: x.word, where: 'قصص' });
      });
    });
    var scn = (typeof SCENARIOS !== 'undefined') ? SCENARIOS : {};
    Object.keys(scn).forEach(function (id) {
      if ((scn[id].steps || []).length < 8) issues.push({ type: 'سيناريو أقل من 8 مفردات', sound: '-', word: scn[id].name, where: 'سيناريوهات' });
      (scn[id].steps || []).forEach(function (x) {
        if (!x.hint) issues.push({ type: 'خطوة بدون تلميح', sound: '-', word: x.w, where: 'سيناريوهات' });
      });
    });
    var plans = (typeof TREATMENT_PLANS !== 'undefined') ? TREATMENT_PLANS : [];
    Object.keys(a).forEach(function (snd) {
      var p = plans.filter(function (x) { return x.sound === snd; })[0];
      if (!p) issues.push({ type: 'صوت بدون خطة', sound: snd, word: snd, where: 'خطط العلاج' });
      else if (!/جلستان/.test(p.mastery || '')) issues.push({ type: 'خطة بمعيار إتقان مخالف', sound: snd, word: p.name, where: 'خطط العلاج' });
    });
    if (typeof MASTERY_RULE !== 'undefined' && !(MASTERY_RULE.minTrials >= 10)) {
      issues.push({ type: 'قاعدة الإتقان بدون حد أدنى للمحاولات', sound: '-', word: 'MASTERY_RULE', where: 'الإتقان' });
    }
    return issues;
  }


  /* ============================================================
     واجهة خريطة المحتوى (تبويبات: الأصوات / المستويات / الأقسام / الجودة)
     ============================================================ */
  function esc(v) {
    var x = String(v == null ? '' : v);
    if (global.Security && typeof global.Security.escapeHTML === 'function') return global.Security.escapeHTML(x);
    return x.replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  var TABS = [['sounds', 'الأصوات'], ['levels', 'المستويات'], ['sections', 'الأقسام'], ['quality', 'الجودة']];

  function renderSounds() {
    var list = sounds();
    var ageSrc = (typeof PHONEME_AGE_SOURCE !== 'undefined') ? PHONEME_AGE_SOURCE : '';
    var ageCav = (typeof PHONEME_AGE_CAVEAT_NOTE !== 'undefined') ? PHONEME_AGE_CAVEAT_NOTE : '';
    return '<div class="card" style="background:#f0f9ff;border-right:4px solid var(--primary)"><p style="font-size:.82rem;color:#0369a1;margin:0">' +
      'اضغط على أي صوت: العمر، المخرج، كلمات أول/وسط/آخر، الأزواج الدنيا اللي بتميّزه، القصص والسيناريوهات اللي فيه، وخطته.</p>' +
      (ageSrc ? '<p style="font-size:.74rem;color:#0369a1;margin:6px 0 0"><strong>مصدر الأعمار:</strong> ' + esc(ageSrc) + '</p>' : '') +
      (ageCav ? '<p style="font-size:.72rem;color:#92400E;margin:4px 0 0">' + esc(ageCav) + '</p>' : '') +
      '</div>' +
      '<div class="atlas-grid">' + list.map(function (s) {
        return '<div class="atlas-letter" data-onclick="openPhonemeDetail(\'' + esc(s.key) + '\')">' +
          '<div class="big-letter">' + esc(s.key) + '</div>' +
          '<div class="letter-name">' + esc(s.name) + '</div>' +
          '<div class="letter-age">' + esc(s.minAge) + '-' + esc(s.maxAge) + '</div>' +
          '<div style="font-size:.58rem;color:var(--text-muted)">' + esc(s.cls) + '</div></div>';
      }).join('') + '</div>';
  }

  function renderLevels() {
    var bank = {};
    try { Object.keys(atlas()).forEach(function (s) { bank[s] = wordsFor(s); }); } catch (e) {}
    var wordCounts = { word_first: 0, word_mid: 0, word_last: 0 };
    Object.keys(bank).forEach(function (s) { bank[s].forEach(function (w) { if (wordCounts[w.p] != null) wordCounts[w.p]++; }); });
    var pairGroups = (typeof MINIMAL_PAIRS !== 'undefined') ? Object.keys(MINIMAL_PAIRS).length : 0;
    return '<div class="card" style="background:#f0fdfa;border-right:4px solid var(--primary)"><p style="font-size:.82rem;color:#115E59;margin:0">' +
      'سلّم واحد لكل صوت. الانتقال للمستوى اللي بعده مش تلقائي: إتقان تدريبي + تعميم بره العيادة + ثبات بعد التوقف.</p></div>' +
      LEVEL_NOTES.map(function (n) {
        var h = (typeof HIERARCHY !== 'undefined' ? HIERARCHY : []).filter(function (x) { return x.key === n.key; })[0] || {};
        var extra = '';
        if (wordCounts[n.key] != null) extra = '<div style="font-size:.75rem;color:var(--primary);font-weight:700">المتاح في البنك: ' + wordCounts[n.key] + ' كلمة</div>';
        if (n.key === 'word_first' || n.key === 'word_mid' || n.key === 'word_last') extra += '<div style="font-size:.75rem;color:var(--text-muted)">ومجموعات التمييز السمعي: ' + pairGroups + ' مجموعة</div>';
        return '<div class="lib-card" style="border-right:4px solid var(--secondary)">' +
          '<div style="font-weight:800">' + esc(h.icon || '') + ' ' + esc(h.label || n.key) + '</div>' +
          '<div style="font-size:.8rem;color:var(--text-secondary);line-height:1.9">' + esc(n.what) + '</div>' +
          '<div style="font-size:.76rem;color:var(--text-muted)">خروج المستوى: ' + esc(n.exit) + '</div>' +
          '<div style="font-size:.76rem;color:var(--text-muted)">المادة: ' + esc(n.material) + '</div>' + extra + '</div>';
      }).join('') +
      '<div class="card"><h4 style="margin:0 0 6px">بعد المحادثة</h4><p style="font-size:.8rem;color:var(--text-muted);margin:0">' +
      'التعميم (مواقف وأشخاص وأماكن جديدة) والثبات (بعد التوقف) مالهمش مستوى في السلم: بيتسجلوا في «تتبع التعميم» و«الثبات بعد التوقف».</p></div>';
  }

  function renderSections() {
    return sections().map(function (sec) {
      return '<div class="card"><h4 style="margin:0 0 4px">' + esc(sec.icon) + ' ' + esc(sec.label) + '</h4>' +
        '<p style="font-size:.8rem;color:var(--text-muted);margin:0 0 8px">' + esc(sec.purpose) + '</p>' +
        sec.resources.map(function (r) {
          return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">' +
            '<div style="flex:1"><div style="font-weight:700;font-size:.85rem">' + esc(r.label) + '</div>' +
            '<div style="font-size:.74rem;color:var(--text-muted)">' + esc(r.note) + '</div></div>' +
            '<button class="btn btn-outline btn-sm" data-onclick="' + r.go + '">فتح</button></div>';
        }).join('') + '</div>';
    }).join('');
  }

  function renderQuality() {
    var issues = audit();
    var C = counts();
    var thin = [];
    try {
      var mp = (typeof MINIMAL_PAIRS !== 'undefined') ? MINIMAL_PAIRS : {};
      Object.keys(mp).forEach(function (k) {
        var n = (mp[k].pairs || []).length;
        if (n < 3) {
          var can = pairsAvailable(mp[k].a, mp[k].b, mp[k].pairs || []);
          thin.push('مجموعة «' + mp[k].name + '» فيها ' + n + ' زوج بس' +
            (mp[k].thin ? ' — مش كفاية لجلسة تمييز، استخدم جلسة كلمات.' : '.') +
            (can > 0 ? ' ممكن تتوسّع بـ' + can + ' زوج من كلمات التطبيق.' : ' مفيش زوج صالح تاني في كلمات التطبيق — محتاجة كلمات من العيادة.'));
        }
      });
      sounds().forEach(function (s) {
        var c = coverage(s.key);
        if (c.first < 2 || c.mid < 2 || c.last < 2) thin.push('/' + s.key + '/ ناقص كلمات في موضع (' + c.first + '/' + c.mid + '/' + c.last + ').');
      });
    } catch (e) {}

    var head = issues.length === 0
      ? '<div class="card" style="background:#f0fdf4;border-right:4px solid var(--secondary)"><strong>فحص السلامة الداخلية: صفر مشكلة.</strong><div style="font-size:.78rem;color:#166534;margin-top:4px">كل كلمة في الأطلس والبنك موجود فيها الصوت فعلاً وفي الموضع المكتوب، وكل زوج دنيًا بيختلف في صوت واحد، وكل قصة مكتوب عليها أصواتها الحقيقية وأسئلتها، وكل سيناريو فيه 8 مفردات بتلميح، وكل صوت من الـ' + C.sounds + ' عنده خطة بمعيار إتقان التطبيق.</div></div>'
      : '<div class="card" style="background:#fef2f2;border-right:4px solid var(--danger)"><strong>' + issues.length + ' ملاحظة على المحتوى.</strong></div>' +
        issues.map(function (x) { return '<div class="lib-card"><strong>' + esc(x.type) + '</strong> · /' + esc(x.sound) + '/ · ' + esc(x.word) + ' <span style="color:var(--text-muted)">(' + esc(x.where) + ')</span></div>'; }).join('');

    var closed = [
      'الإتقان: الجلسة بتحسب بس لو فيها ≥10 محاولات و≥80% مستقل، وجلستين في يومين. جلسة 4 محاولات بقت بتظهر «محتاج جلسة تانية».',
      'خطط العلاج: ' + C.plans + ' خطة (خطة لكل صوت)، أهدافها من سلّم المستويات نفسه، وتلميح مخرجي مكتوب للصوت.',
      'القصص: ' + C.stories + ' قصة، و' + C.storyQs + ' سؤال فهم مكتوب على الجمل نفسها بدل سؤال عام.',
      'السيناريوهات: ' + C.scenarios + ' سيناريو و' + C.scenarioSteps + ' كلمة (8 لكل سيناريو) وتلميح لكل خطوة من الكلمة نفسها.',
      'أزواج اللهجة المصرية: بتظهر بس للطفل المصري، ومخفية (مش محذوفة) لأي لهجة تانية.',
      'أعمار الاكتساب: مصدر واحد مكتوب في الشاشة (' + esc((typeof PHONEME_AGE_SOURCE !== 'undefined') ? PHONEME_AGE_SOURCE.split('—')[0].trim() : '') + ')، وجدول واحد مشتق منه في المكتبة وفي الخريطة.',
      'AIS: ' + C.aisItems + ' بند في ' + C.aisDomains + ' مجالات، ومجال الأثر بقى بيت/مدرسة/عيلة كبنود منفصلة، والمؤشر الكلي = متوسط المجالات.',
      'الموسيقى والأكاديمي: مكتوب عليهم «مكمّل» في الشاشة وفي الخريطة، مش متلبّسين لبس علاج أو تقييم.',
      'أزواج التمييز: اتوسّعت ٧ أزواج من كلمات التطبيق نفسها (ر-ل، ب-م، ص-س، ن-م)، والباقي مكتوب صريح إنه محتاج كلمات من العيادة.',
      'AIS: نص البنود بيتبعت مع كل قياس (p_evidence.items) فمفيش نسخة متخزنة تتناقض مع الشاشة.'
    ];
    var open = [
      'الطلاقة: القياس بقى محفوظ على الجهاز (آخر ٣٠) وبيترجع له. المزامنة بين الأجهزة محتاجة جدول fluency_measures — جاهز في ملف docs/rafeeq-v42-migration.sql ومستني لصقه.',
      'بنك الكلمات: بقى لكل طفل أو مشترك (من شاشة الكلمات). المزامنة بين الأجهزة محتاجة عمود child_id — جاهز في نفس ملف SQL.',
      'أعمار 8 أصوات (ث ذ ز ع ق ج هـ ي): الملخصات المنشورة لنفس الدراسة بتختلف في تصنيفها، فمحتاجة مطابقة مع جدول الورقة الأصلية قبل استخدامها في تقرير.',
      'AIS: مفيش معايير عمرية ولا درجة مئوية — مقصود، والوصف هو اللي بيتسجل.',
      'PIN بوابة الأهل: بقى hash على السيرفر + دالة تحقق + توليد كود جديد — كله جاهز في ملف SQL واحد محتاج لصقة واحدة.',
      'القصص: فضلت قصص روتين (للغة والتعميم) مش قصة محمّلة على كل صوت من الـ28 — قرار قابل للعكس لو عايز 28 قصة صوتية.',
      'تقييم اللغة: فحص أولي (' + (function(){ try{ return Object.keys(LANG_DOMAINS).reduce(function(a,k){return a+LANG_DOMAINS[k].qs.length},0); }catch(e){ return 0; } })() + ' بند) مش أداة معيارية.',
      'مجموعة ج-ي: زوج واحد بس — مش كفاية لجلسة تمييز، ومكتوب كده في المكتبة.'
    ];

    return head +
      '<div class="card"><h4 style="margin:0 0 6px">اتقفل في v42</h4><ul style="font-size:.8rem;color:var(--text-secondary);line-height:1.9;padding-right:18px;margin:0">' +
      closed.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card" style="border-right:4px solid var(--accent)"><h4 style="margin:0 0 6px">لسه مفتوح — محتاج قرارك</h4><ul style="font-size:.8rem;color:var(--text-secondary);line-height:1.9;padding-right:18px;margin:0">' +
      open.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card"><h4 style="margin:0 0 6px">محتوى قليل (مقصود إنه يبان)</h4>' +
      (thin.length ? '<ul style="font-size:.8rem;color:var(--text-secondary);line-height:1.9;padding-right:18px;margin:0">' + thin.slice(0, 12).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + (thin.length > 12 ? '<li>و' + (thin.length - 12) + ' ملاحظة تانية.</li>' : '') + '</ul>'
        : '<p style="font-size:.8rem;color:var(--text-muted);margin:0">مفيش فجوات في الأطلس أو البنك.</p>') + '</div>' +
      '<div class="card"><h4 style="margin:0 0 6px">حدود ثابتة</h4><p style="font-size:.78rem;color:var(--text-muted);margin:0;line-height:1.9">' +
      'مفيش مقياس معياري داخل رفيق. الأرقام كلها وصفية أو تدريبية: نسبة النجاح المرجّحة، الاستقلال، AIS، عدّ الطلاقة. أي درجة معيارية لازم تتقال من أداة مرخّصة عندك.</p></div>';
  }

  var RENDER = { sounds: renderSounds, levels: renderLevels, sections: renderSections, quality: renderQuality };

  function renderMap(tab) {
    var body = document.getElementById('contentmap-body');
    if (!body) return;
    if (!RENDER[tab]) tab = 'sounds';
    body.innerHTML = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">' +
      TABS.map(function (t) {
        return '<button class="btn btn-sm ' + (t[0] === tab ? 'btn-primary' : 'btn-outline') + '" data-onclick="openContentMap(\'' + t[0] + '\')">' + t[1] + '</button>';
      }).join('') + '</div>' + RENDER[tab]();
  }
  global.openContentMap = function (tab) {
    if (typeof global.navigateTo === 'function') global.navigateTo('contentmap');
    renderMap(tab || 'sounds');
  };

  var API = {
    norm: norm, posOf: posOf, has: has, CLASS: CLASS,
    LEVEL_NOTES: LEVEL_NOTES,
    sounds: sounds, wordsFor: wordsFor, pairsFor: pairsFor,
    storiesWith: storiesWith, scenariosWith: scenariosWith, planFor: planFor,
    coverage: coverage, sections: sections, audit: audit,
    appWords: appWords, pairsAvailable: pairsAvailable
  };
  global.RAFEEQ_INDEX = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
