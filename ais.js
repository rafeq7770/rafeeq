/* AIS — مؤشر الدمج العربي
 * عرض وحساب محلي فقط. المصدر الرسمي للدرجات هو supabase-ais.sql (السيرفر يعيد الحساب ويخزّنه).
 * قاعدة الحكم: هل ده بيخلي الطفل عايش أكتر، ولا بس بيخلي البيانات حلوة؟
 */
(function (global) {
  'use strict';

  var DOMAINS = [
    { key: 'participation', label: 'المشاركة', icon: '🤝', items: ['p1', 'p2', 'p3'] },
    { key: 'autonomy',      label: 'الاستقلالية', icon: '✨', items: ['a1', 'a2', 'a3'] },
    { key: 'belonging',     label: 'القبول', icon: '💚', items: ['c1', 'c2', 'c3'] },
    { key: 'impact',        label: 'الأثر', icon: '🌱', items: ['i1', 'i2', 'i3'] }
  ];

  var ITEMS = {
    p1: 'ينضم لنشاط جماعي بدون تذكير متكرر',
    p2: 'يظل مشاركاً لمدة ≥ نصف النشاط',
    p3: 'يختار نشاطاً أو دوراً من تلقاء نفسه',
    a1: 'ينجز مهمة يومية بنفسه',
    a2: 'يطلب مساعدة بطريقة مقبولة',
    a3: 'يتنقل بين أنشطة باعتماد أقل',
    c1: 'يُعامل كزميل له دور، مش كحالة',
    c2: 'عنده علاقة غير علاجية على الأقل',
    c3: 'يُشارَك في قرار جماعي بسيط',
    // ✅ مجال «الأثر» مقسوم لثلاثة بنود منفصلة (بيت / مدرسة / عيلة) بدل سؤال واحد مجمّع.
    // مفتاح البند ثابت (i1..i3) عشان السيرفر اللي بيعيد الحساب يفضل يقرا نفس المفاتيح.
    i1: 'في البيت: بقى بيعمل حاجة جديدة بنفسه',
    i2: 'في المدرسة: بقى مشارك أو عنده دور واضح',
    i3: 'مع العيلة: بيشارك في حوار أو قرار بسيط، وولي الأمر يقدر يشرح التغيّر'
  };

  // المؤشر الكلي = متوسط المجالات الأربعة بالتساوي.
  var METHOD = 'المؤشر الكلي = متوسط المجالات الأربعة بالتساوي (مش متوسط البنود). البند «غير مقيس» بيخرج من متوسط مجاله، والمجال اللي كل بنوده غير مقيسة ما بيدخلش في المؤشر.';

  var ANCHORS = [
    { value: 0, label: 'غائب رغم فرصة واضحة' },
    { value: 1, label: 'بجهد كبير وتذكير مستمر' },
    { value: 2, label: 'أحياناً بدعم بسيط' },
    { value: 3, label: 'بانتظام وباختيار منه' }
  ];

  var SETTINGS = [
    { key: 'home', label: 'البيت' },
    { key: 'workshop', label: 'الورشة' },
    { key: 'school', label: 'المدرسة' },
    { key: 'clinic', label: 'العيادة' }
  ];

  // تعدد المصادر: الأخصائي + ولي الأمر + مشرف الورشة/المعلم
  var INFORMANTS = [
    { key: 'therapist', label: 'الأخصائي' },
    { key: 'parent', label: 'ولي الأمر' },
    { key: 'workshop', label: 'مشرف الورشة' },
    { key: 'teacher', label: 'المعلم' }
  ];

  function isRating(v) {
    return v === null || v === undefined || (typeof v === 'number' && v >= 0 && v <= 3 && Math.round(v) === v);
  }

  function average(values) {
    var nums = values.filter(function (v) { return typeof v === 'number' && isFinite(v); });
    if (!nums.length) return null;
    var sum = nums.reduce(function (a, b) { return a + b; }, 0);
    return Math.round((sum / nums.length) * 100) / 100;
  }

  // answers: { p1:0..3|null, ... } — null يعني "غير مقيس" وما بيتحسبش صفر
  function calculate(answers) {
    answers = answers || {};
    var scores = {};
    var domainValues = [];
    var rated = 0;

    DOMAINS.forEach(function (d) {
      var vals = d.items.map(function (k) { return answers[k]; });
      vals.forEach(function (v) { if (typeof v === 'number') rated++; });
      var avg = average(vals);
      scores[d.key] = avg;
      if (avg !== null) domainValues.push(avg);
    });

    scores.overall = average(domainValues);
    scores.rated_count = rated;
    scores.scale_max = 3;
    return scores;
  }

  // سياقين على الأقل: البيت + واحد من ورشة/مدرسة/عيادة.
  function validSettings(settings) {
    var arr = Array.isArray(settings) ? settings : [];
    if (arr.indexOf('home') === -1) return false;
    return arr.some(function (s) { return s === 'workshop' || s === 'school' || s === 'clinic'; });
  }

  function isDeclined(a) {
    return !!a && (a.status === 'declined' || a.assent === false);
  }

  // الاتجاه ما يظهرش إلا بعد 3 قياسات صالحة.
  // declined و«غير مقيس» ما يدخلوش الحساب إطلاقاً.
  // history لازم يكون مرتّب من الأحدث للأقدم (زي ترتيب ais_parent_get).
  function trendText(history) {
    if (!Array.isArray(history)) return 'الاتجاه: لسه محتاجين 3 قياسات';
    var usable = history.filter(function (h) {
      return h && !isDeclined(h) && h.scores && typeof h.scores.overall === 'number';
    });
    if (usable.length < 3) return 'الاتجاه: لسه محتاجين 3 قياسات (المتاح: ' + usable.length + ')';
    var points = usable.slice(0, 3).map(function (h) { return h.scores.overall; });
    var delta = Math.round((points[0] - points[2]) * 100) / 100;
    if (delta > 0.05) return 'الاتجاه: ↑ +' + delta + ' من آخر 3 قياسات';
    if (delta < -0.05) return 'الاتجاه: ↓ ' + delta + ' — راجع البيئة والدعم، مش الطفل';
    return 'الاتجاه: ثابت';
  }

  function formatForParent(assessment, history) {
    var a = assessment || {};
    var declined = isDeclined(a);
    var s = declined ? calculate({}) : (a.scores || calculate(a.answers));
    var _statusMap = { draft: 'مسودة', partial: 'جزئي', complete: 'مكتمل', completed: 'مكتمل', locked: 'مقفول', signed: 'معتمد', declined: 'غير مقيس' };
    var _rawStatus = a.status || (declined ? 'declined' : 'complete');
    function _d(iso) {
      if (!iso) return '';
      var x = new Date(iso); if (isNaN(x.getTime())) return String(iso);
      var M = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
      var out = x.getDate() + ' ' + M[x.getMonth()] + ' ' + x.getFullYear();
      return (typeof toArabicDigits === 'function') ? toArabicDigits(out) : out;
    }
    var _p1 = _d(a.period_start), _p2 = _d(a.period_end);
    return {
      period: _p1 + (_p2 ? ' → ' + _p2 : ''),
      status: _statusMap[String(_rawStatus).toLowerCase()] || 'مسودة',
      statusRaw: _rawStatus,
      declined: declined,
      domains: DOMAINS.map(function (d) {
        return { key: d.key, label: d.label, icon: d.icon, score: declined ? null : s[d.key], measured: !declined && typeof s[d.key] === 'number' };
      }),
      overall: declined ? null : s.overall,
      trend: trendText(history),
      note: declined
        ? 'الطفل اختار عدم المشاركة — اعتبرنا القياس «غير مقيس». مفيش رقم، ومفيش صفر مزيف.'
        : 'المؤشر بيقيس مشاركة الطفل وحياته، مش طاعته. المقارنة مع الطفل نفسه بس. المؤشر الكلي = متوسط المجالات الأربعة بالتساوي، ومجال «الأثر» فيه بند منفصل للبيت وللمدرسة وللعيلة.'
    };
  }

  function validateAnswers(answers) {
    var errors = [];
    var keys = Object.keys(ITEMS);
    keys.forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(answers || {}, k)) errors.push('مفقود: ' + k);
      else if (!isRating(answers[k])) errors.push('قيمة غير صالحة: ' + k);
    });
    Object.keys(answers || {}).forEach(function (k) {
      if (keys.indexOf(k) === -1) errors.push('مؤشر غير معروف: ' + k);
    });
    return errors;
  }

  var api = {
    DOMAINS: DOMAINS,
    ITEMS: ITEMS,
    ANCHORS: ANCHORS,
    METHOD: METHOD,
    SETTINGS: SETTINGS,
    INFORMANTS: INFORMANTS,
    calculate: calculate,
    validSettings: validSettings,
    isDeclined: isDeclined,
    trendText: trendText,
    formatForParent: formatForParent,
    validateAnswers: validateAnswers
  };

  global.AIS = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
