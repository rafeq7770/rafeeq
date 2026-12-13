/* ============================================================
   clinical-advanced.js — رفيق | فرع التخاطب 🗣️
   أدوات منهجية إضافية (قائمة P1 في CLINICAL-REVIEW.md):
   1) مُوجِّه طريقة التدخل   2) السلسلة الحركية   3) إدراك سمعي أولاً
   4) تحفيز مركّز + إعادة صياغة   5) عينة لغة ٥٠ عبارة
   6) الجرعة والالتزام   7) سجل ممارسة الأهل الموجّهة

   ⚠️ كل الأدوات وصفية/تسجيلية: ما تشخّصش، ما تعطيش PCC،
   ما ترتّبش أطفال، وما تُعلنش تفوّق أي أسلوب.
   السند العلمي لكل خصية: BRANCH-SCIENCE.md
   ============================================================ */
(function () {
  'use strict';

  var KEY = 'rafeeq_clinical_advanced_v1';
  var TABS = [
    ['method', 'مُوجِّه الطريقة'],
    ['motor', 'السلسلة الحركية'],
    ['perception', 'إدراك سمعي'],
    ['stim', 'تحفيز وصياغة'],
    ['sample', 'عينة لغة'],
    ['dose', 'الجرعة'],
    ['home', 'ممارسة الأهل']
  ];
  var active = 'method';

  function blank() {
    return { method: null, motor: [], perception: [], stim: [], sample: [], dose: [], home: [] };
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return blank();
      var parsed = JSON.parse(raw), base = blank();
      Object.keys(base).forEach(function (k) { if (parsed[k] !== undefined) base[k] = parsed[k]; });
      return base;
    } catch (e) { return blank(); }
  }
  var state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* تخزين ممتلئ */ }
  }
  function esc(v) {
    var s = String(v === undefined || v === null ? '' : v);
    if (window.Security && typeof window.Security.escapeHTML === 'function') return window.Security.escapeHTML(s);
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(id, fallback) {
    var el = document.getElementById(id);
    var n = el ? parseFloat(el.value) : NaN;
    return isFinite(n) ? n : (fallback || 0);
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? String(el.value || '').trim() : '';
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function toast(msg) {
    if (typeof window.showToast === 'function') window.showToast(msg);
  }
  function limited(list) { return list.slice(-8).reverse(); }
  function note(text) {
    return '<p style="font-size:.74rem;color:var(--text-muted);line-height:1.9;margin:10px 0 0;background:var(--primary-soft);padding:8px 10px;border-radius:8px">' + text + '</p>';
  }
  function empty() {
    return '<p style="font-size:.82rem;color:var(--text-muted);margin:10px 0">لا توجد تسجيلات بعد.</p>';
  }
  function rows(list, renderRow) {
    if (!list || !list.length) return empty();
    return '<div style="display:flex;flex-direction:column;gap:6px;margin-top:10px">' +
      limited(list).map(renderRow).join('') + '</div>';
  }
  function row(day, title, detail) {
    return '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:8px 10px;font-size:.8rem;line-height:1.8">' +
      '<div style="font-weight:800">' + esc(day) + ' — ' + esc(title) + '</div>' +
      '<div style="color:var(--text-muted)">' + detail + '</div></div>';
  }

  /* ---------------- 1) مُوجِّه طريقة التدخل ---------------- */
  var APPROACHES = [
    ['minimal', 'المقاطعة الدنيا (minimal opposition)'],
    ['maximal', 'المقاطعة القصوى (maximal opposition)'],
    ['multiple', 'المقاطعات المتعددة (multiple oppositions)'],
    ['cycles', 'الدورات (cycles)'],
    ['auditory', 'مدخل إدراكي سمعي أولاً'],
    ['other', 'أخرى — يُحدّدها الأخصائي']
  ];
  function renderMethod() {
    var m = state.method;
    var opts = APPROACHES.map(function (a) {
      return '<option value="' + a[0] + '"' + (m && m.approach === a[0] ? ' selected' : '') + '>' + a[1] + '</option>';
    }).join('');
    return '<div style="display:grid;gap:8px">' +
      '<label class="input-label">الهدف الصوتي</label><input id="ca-sound" class="form-control" value="' + esc(m ? m.sound : '') + '" placeholder="مثال: /ق/ في بداية الكلمة">' +
      '<label class="input-label">المدخل المقترح (قرار الأخصائي)</label><select id="ca-approach" class="form-control">' + opts + '</select>' +
      '<label class="input-label">سبب الاختيار / ملاحظة السياق</label><textarea id="ca-reason" class="form-control" rows="2" placeholder="لماذا هذا المدخل في هذه المرحلة؟">' + esc(m ? m.reason : '') + '</textarea>' +
      '<button class="btn btn-primary" data-onclick="caSaveMethod()"><i class="fa-solid fa-floppy-disk"></i> حفظ القرار</button>' +
      (m ? '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px 10px;font-size:.8rem;line-height:1.9">' +
        '<strong>القرار المسجّل:</strong> ' + esc(m.sound || '—') + ' · ' + esc(m.approachLabel || m.approach) +
        '<br><span style="color:var(--text-muted)">' + esc(m.reason || 'بدون سبب مدوّن') + '</span>' +
        '<br><span style="color:var(--text-muted)">آخر تحديث: ' + esc(m.date) + '</span></div>' : empty()) +
      note('رفيق <strong>ما يرتّبش الأساليب</strong> ولا يعلن تفوّقاً. مراجعة Harding et al. 2024 (DOI: 10.1136/bmjopen-2023-081446) حصرت ٤٦ تدخّلاً ضمن ١٨ مراجعة تمهيداً لبناء <strong>مجموعة مخرجات أساسية</strong> لاضطرابات الأصوات الكلامية — ولم تضع ترتيباً بين التدخلات. الأداة هنا لتوثيق قرار الأخصائي وسياقه فقط.') +
      '</div>';
  }

  /* ---------------- 2) السلسلة الحركية ---------------- */
  function renderMotor() {
    var total = state.motor.reduce(function (a, r) { return a + (r.trials || 0); }, 0);
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">المرحلة</label><select id="ca-motor-phase" class="form-control">' +
          '<option value="discrimination">تمييز</option><option value="structured">تدريب منظّم</option><option value="random">تدريب عشوائي</option></select></div>' +
        '<div><label class="input-label">عدد المحاولات</label><input id="ca-motor-trials" class="form-control" type="number" min="1" value="20"></div>' +
        '<div><label class="input-label">المدة (دقائق)</label><input id="ca-motor-min" class="form-control" type="number" min="1" value="15"></div>' +
        '<div><label class="input-label">إجابات صحيحة</label><input id="ca-motor-ok" class="form-control" type="number" min="0" value="0"></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-onclick="caAddMotor()"><i class="fa-solid fa-plus"></i> تسجيل سلسلة</button>' +
      '<div style="background:#f8fafc;border-radius:9px;padding:9px 10px;font-size:.82rem;font-weight:800">إجمالي المحاولات المسجّلة: ' + total + ' / نطاق تخطيطي ١٠٠–٢٠٠</div>' +
      rows(state.motor, function (r) {
        return row(r.date, r.phaseLabel, r.trials + ' محاولة · ' + r.minutes + ' دقيقة · ' + r.correct + ' صحيحة');
      }) +
      note('نطاق ١٠٠–٢٠٠ محاولة ورد في أدبيات التدريب الحركي (Preston et al. 2019) كـ<strong>تخطيط للجرعة</strong>، مش عتبة إتقان ولا رقم تشخيصي. التسليم (discrimination → structured → random) يُسجَّل كما حدث فعلاً.') +
      '</div>';
  }

  /* ---------------- 3) إدراك سمعي أولاً ---------------- */
  function renderPerception() {
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">محاولات استماع بلا إجابة مرئية</label><input id="ca-per-trials" class="form-control" type="number" min="1" value="10"></div>' +
        '<div><label class="input-label">مُحدَّدة بشكل صحيح</label><input id="ca-per-ok" class="form-control" type="number" min="0" value="0"></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-onclick="caAddPerception()"><i class="fa-solid fa-ear-listen"></i> تسجيل:</button>' +
      rows(state.perception, function (r) {
        return row(r.date, 'إدراك سمعي', r.correct + ' / ' + r.trials + ' صحيح');
      }) +
      note('مرحلة «استمع أولاً قبل أن ترى الإجابة» مذكورة في إطار Van Riper & Emerick (1984) داخل خطة P1. رفيق يسجّلها كـ<strong>ملاحظة جلسة</strong> فقط؛ ولا يحوّلها لدرجة سمعية أو تشخيص.') +
      '</div>';
  }

  /* ---------------- 4) تحفيز مركّز + إعادة صياغة ---------------- */
  function renderStim() {
    var last = state.stim.length ? state.stim[state.stim.length - 1] : null;
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">مدة الجلسة (دقائق)</label><input id="ca-stim-min" class="form-control" type="number" min="1" value="15"></div>' +
        '<div><label class="input-label">عدد إعادة الصياغة / التحفيز</label><input id="ca-stim-count" class="form-control" type="number" min="0" value="0"></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-onclick="caAddStim()"><i class="fa-solid fa-comments"></i> تسجيل</button>' +
      (last ? '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px 10px;font-size:.82rem">آخر كثافة: <strong>' + last.perMin + ' / دقيقة</strong> (المستهدف التخطيطي ≥ ١ / دقيقة)</div>' : '') +
      rows(state.stim, function (r) {
        return row(r.date, 'تحفيز وإعادة صياغة', r.count + ' مرة / ' + r.minutes + ' دقيقة = ' + r.perMin + ' لكل دقيقة');
      }) +
      note('هدف «≥ ١ في الدقيقة» <strong>مؤشر وفاء تنفيذي داخل الجلسة</strong> مستخلص من أدبيات كثافة التحفيز في DLD — <strong>ما يُنسبش لـCleave et al. 2015</strong>؛ ورقتهم عن إعادة الصياغة النحوية (effect .96/.76) وليست عن «لكل دقيقة». مش نتيجة علاجية ولا مقياس تقديم.') +
      '</div>';
  }

  /* ---------------- 5) عينة لغة ٥٠ عبارة ---------------- */
  function renderSample() {
    var last = state.sample.length ? state.sample[state.sample.length - 1] : null;
    return '<div style="display:grid;gap:8px">' +
      '<label class="input-label">اكتب العبارات من عيّنة الكلام، عبارة في كل سطر</label>' +
      '<textarea id="ca-sample-text" class="form-control" rows="6" placeholder="عبارة واحدة في كل سطر..."></textarea>' +
      '<button class="btn btn-primary" data-onclick="caAddSample()"><i class="fa-solid fa-calculator"></i> احسب وحفظ (وصفي)</button>' +
      (last ? '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px 10px;font-size:.82rem;line-height:1.9">' +
        '<strong>آخر عينة (' + esc(last.date) + '):</strong> ' + last.count + ' عبارة · متوسط طول العبارة (MLU بالكلمات) = ' + last.mlu + ' · إجمالي الكلمات (TNW) = ' + (last.tnw != null ? last.tnw : '—') + ' · الكلمات المختلفة (NDW، وصف محلي) = ' + last.ndw + '</div>' : '') +
      rows(state.sample, function (r) {
        return row(r.date, 'عينة لغة', r.count + ' عبارة · MLU ' + r.mlu + ' · TNW ' + (r.tnw != null ? r.tnw : '—') + ' · NDW ' + r.ndw);
      }) +
      note('حساب <strong>MLU وTNW</strong> من عيّنة عفوية يُعرض <strong>وصفياً للطفل مع نفسه عبر الزمن</strong>. مقاييس SUGAR الرسمية في Pavelko & Owens 2017 هي <code>MLU_S / TNW / CPS / WPS</code>، ورفيق <strong>ما يدّعيش إنتاجها</strong> ولا يستخدم معاييرها العمرية. <strong>NDW</strong> المعروض هنا وصف إضافي <strong>ليس ضمن مقاييس SUGAR</strong> (تصحيح تحقّق ٢٠٢٦). ما فيش مقارنة بمعيار، وما يُستخدمش للتشخيص. العدد ٥٠ حجم عيّنة تخطيطي، مش شرط صحة.') +
      '</div>';
  }

  /* ---------------- 6) الجرعة والالتزام ---------------- */
  function renderDose() {
    var list = state.dose, last = list.length ? list[list.length - 1] : null;
    var adher = last && last.planned > 0 ? Math.round(last.done / last.planned * 100) : 0;
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">جلسات مُخطَّطة / أسبوع</label><input id="ca-dose-plan" class="form-control" type="number" min="1" value="2"></div>' +
        '<div><label class="input-label">جلسات مُنفَّذة</label><input id="ca-dose-done" class="form-control" type="number" min="0" value="2"></div>' +
        '<div><label class="input-label">إجمالي الدقائق</label><input id="ca-dose-min" class="form-control" type="number" min="0" value="40"></div>' +
        '<div><label class="input-label">إجمالي المحاولات</label><input id="ca-dose-trials" class="form-control" type="number" min="0" value="60"></div>' +
        '<div><label class="input-label">مُعرِّف الأسبوع (اختياري)</label><input id="ca-dose-week" class="form-control" placeholder="مثال: الأسبوع ٣"></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-onclick="caAddDose()"><i class="fa-solid fa-chart-column"></i> تسجيل أسبوع</button>' +
      (last ? '<div style="background:#fff;border:1px solid var(--border);border-radius:9px;padding:9px 10px;font-size:.82rem;font-weight:800">الالتزام المُسجَّل: ' + adher + '% · ' + last.minutes + ' دقيقة · ' + last.trials + ' محاولة</div>' : '') +
      rows(list, function (r) {
        var a = r.planned > 0 ? Math.round(r.done / r.planned * 100) : 0;
        return row(r.date, 'أسبوع ' + esc(r.week || '—'), r.done + '/' + r.planned + ' جلسة = ' + a + '% التزام · ' + r.minutes + ' دقيقة · ' + r.trials + ' محاولة');
      }) +
      note('الجرعة والالتزام <strong>متغيرات تفسيرية</strong> تساعد على فهم لماذا تحسّن الطفل أو لماذا توقّف — وليست دليلاً على نجاح التدخل. الاتجاه لا يظهر إلا بعد <strong>٣ قياسات</strong>، كما في قاعدة رفيق الثابتة.') +
      '</div>';
  }

  /* ---------------- 7) سجل ممارسة الأهل ---------------- */
  function renderHome() {
    return '<div style="display:grid;gap:8px">' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
        '<div><label class="input-label">النشاط المنزلي</label><input id="ca-home-act" class="form-control" placeholder="مثال: تدريب /ق/ أثناء الأكل"></div>' +
        '<div><label class="input-label">الدقائق</label><input id="ca-home-min" class="form-control" type="number" min="1" value="5"></div>' +
        '<div><label class="input-label">نسبة الدقة المُقدَّرة (٪)</label><input id="ca-home-acc" class="form-control" type="number" min="0" max="100" value="0"></div>' +
        '<div><label class="input-label">عدد الأخطاء المُلاحَظة</label><input id="ca-home-err" class="form-control" type="number" min="0" value="0"></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-onclick="caAddHome()"><i class="fa-solid fa-house-chimney-user"></i> تسجيل ممارسة</button>' +
      rows(state.home, function (r) {
        return row(r.date, r.activity, r.minutes + ' دقيقة · دقة ' + r.accuracy + '% · ' + r.errors + ' أخطاء');
      }) +
      note('هذا السجل <strong>محلي على الجهاز فقط</strong> (لا PIN ولا إرسال للسيرفر في هذه المرحلة). مراد به تسجيل الجرعة والدقة والأخطاء كملاحظات أسرية موجّهة، لا كتقييم للأسرة ولا كأداة محاسبة.') +
      '</div>';
  }

  var RENDERERS = {
    method: renderMethod, motor: renderMotor, perception: renderPerception,
    stim: renderStim, sample: renderSample, dose: renderDose, home: renderHome
  };

  function render() {
    var tabs = document.getElementById('ca-tabs'), body = document.getElementById('ca-body');
    if (!tabs || !body) return;
    tabs.innerHTML = TABS.map(function (t) {
      return '<button class="btn btn-sm ' + (active === t[0] ? 'btn-primary' : 'btn-outline') + '" data-onclick="caTab(\'' + t[0] + '\')">' + t[1] + '</button>';
    }).join('');
    body.innerHTML = (RENDERERS[active] || renderMethod)();
  }

  /* ---------------- واجهة جسر الأحداث ---------------- */
  window.caTab = function (tab) {
    if (!RENDERERS[tab]) return;
    active = tab; render();
  };
  window.openClinicalAdvanced = function (tab) {
    active = RENDERERS[tab] ? tab : 'method';
    if (typeof window.openModal === 'function') window.openModal('clinical-advanced-modal');
    render();
  };
  window.caSaveMethod = function () {
    var label = '';
    APPROACHES.forEach(function (a) { if (a[0] === val('ca-approach')) label = a[1]; });
    state.method = { sound: val('ca-sound'), approach: val('ca-approach'), approachLabel: label, reason: val('ca-reason'), date: today() };
    save(); render(); toast('تم حفظ قرار Method chooser');
  };
  window.caAddMotor = function () {
    var phases = { discrimination: 'تمييز', structured: 'تدريب منظّم', random: 'تدريب عشوائي' };
    var p = val('ca-motor-phase');
    state.motor.push({ date: today(), phase: p, phaseLabel: phases[p] || p, trials: num('ca-motor-trials', 0), minutes: num('ca-motor-min', 0), correct: num('ca-motor-ok', 0) });
    save(); render(); toast('تم تسجيل السلسلة الحركية');
  };
  window.caAddPerception = function () {
    state.perception.push({ date: today(), trials: num('ca-per-trials', 0), correct: num('ca-per-ok', 0) });
    save(); render(); toast('تم تسجيل مرحلة الإدراك السمعي');
  };
  window.caAddStim = function () {
    var min = Math.max(1, num('ca-stim-min', 1)), count = num('ca-stim-count', 0);
    state.stim.push({ date: today(), minutes: min, count: count, perMin: Math.round(count / min * 10) / 10 });
    save(); render(); toast('تم تسجيل التحفيز وإعادة الصياغة');
  };
  window.caAddSample = function () {
    var lines = val('ca-sample-text').split(/\n+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (!lines.length) { toast('اكتب عبارة واحدة على الأقل'); return; }
    var words = 0, seen = {};
    lines.forEach(function (line) {
      var parts = line.split(/\s+/).filter(Boolean);
      words += parts.length;
      parts.forEach(function (w) { seen[w.toLowerCase()] = 1; });
    });
    state.sample.push({ date: today(), count: lines.length, mlu: Math.round(words / lines.length * 10) / 10, tnw: words, ndw: Object.keys(seen).length });
    save(); render(); toast('تم حفظ العينة كوصف فقط');
  };
  window.caAddDose = function () {
    state.dose.push({ date: today(), week: val('ca-dose-week') || '', planned: num('ca-dose-plan', 1), done: num('ca-dose-done', 0), minutes: num('ca-dose-min', 0), trials: num('ca-dose-trials', 0) });
    save(); render(); toast('تم تسجيل الجرعة');
  };
  window.caAddHome = function () {
    var act = val('ca-home-act');
    if (!act) { toast('اكتب اسم النشاط'); return; }
    state.home.push({ date: today(), activity: act, minutes: num('ca-home-min', 0), accuracy: num('ca-home-acc', 0), errors: num('ca-home-err', 0) });
    save(); render(); toast('تم تسجيل ممارسة الأهل محلياً');
  };

  window.RAFEEQ_CLINICAL_ADVANCED = {
    state: function () { return state; },
    tabs: TABS,
    reset: function () { state = blank(); save(); render(); }
  };
})();
