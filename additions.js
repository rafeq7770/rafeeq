/* ============================================================
   additions.js — رفيق (الإضافات العشر)
   1) بوابة المعلم  2) IEP PDF  3) الثبات بعد التوقف  4) الجلسات المعلّقة
   5) مسودة SOAP   6) خطاب إحالة  7) لوحة الجودة والمراجعة  8) إشعارات محلية
   9) دروس الأهل ٣ دقائق  10) طبقة مصطلحات ثنائية اللغة
   قواعد ثابتة: مفيش eval / inline handlers، مفيش ترتيب أطفال،
   AIS null معناه «غير مقيس»، والمتوسط ما بيظهرش إلا بـ 3 قياسات.
   ============================================================ */
(function () {
  'use strict';

  var E = function (s) { return typeof escapeHTML === 'function' ? escapeHTML(s) : String(s == null ? '' : s); };
  var toast = function (m, t) { if (typeof showToast === 'function') showToast(m, t || 'success'); };
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
  };
  var GLOSSARY = {
    'المشاركة': 'Participation', 'الاستقلالية': 'Autonomy', 'القبول': 'Belonging',
    'الأثر': 'Impact', 'المؤشر الكلي': 'Overall inclusion index', 'غير مقيس': 'Not measured',
    'مسودة للمراجعة': 'Draft for review', 'الإتقان': 'Mastery', 'مستقل': 'Independent',
    'التعميم': 'Generalization', 'الثبات': 'Maintenance', 'مُخبِر': 'Informant',
    'بوابة المعلم': 'Teacher portal', 'خطة فردية': 'Individual plan'
  };
  function tr(label) { return LS.get('rafeeq_glossary_lang', 'ar') === 'en' ? (GLOSSARY[label] || label) : label; }
  function langLabel(label) { return tr(label); }

  var soapText = '', referralText = '', iepHTML = '', researchRows = [], notifyTimer = null, microTimer = null;

  /* ---------- نافذة موحّدة ---------- */
  function ensureOverlay() {
    var ov = document.getElementById('additions-overlay');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'additions-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10050;background:rgba(15,23,42,.6);display:none;align-items:center;justify-content:center;padding:1rem';
    ov.innerHTML = '<div id="additions-panel" style="background:#fff;border-radius:16px;width:100%;max-width:860px;max-height:88vh;display:flex;flex-direction:column;overflow:hidden">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;padding:14px 18px;border-bottom:1px solid var(--border)">' +
      '<div><h3 style="margin:0">✨ الإضافات</h3><div style="font-size:.72rem;color:var(--text-muted)">كلها تحت نفس الخطوط الحمراء — والنشر لسه آخر حاجة</div></div>' +
      '<button data-onclick="closeAdditionsHub()" style="background:#f1f5f9;border:none;border-radius:8px;padding:6px 11px;cursor:pointer;font-family:inherit;font-weight:800">✕</button></div>' +
      '<div id="additions-body" style="padding:16px;overflow:auto"></div></div>';
    document.body.appendChild(ov);
    if (window.cspBridge) window.cspBridge.scan(ov);
    return ov;
  }
  function render(html) {
    // أي شاشة إضافة بتفتح الـ overlay لوحدها — فتحت من زر مباشر أو من البوابة.
    var ov = ensureOverlay();
    ov.style.display = 'flex';
    var b = document.getElementById('additions-body');
    if (!b) return;
    b.innerHTML = html;
    if (window.cspBridge) window.cspBridge.scan(b);
  }
  function card(title, desc, fn, icon, color) {
    return '<div style="background:#fff;border:1px solid var(--border);border-right:4px solid ' + color + ';border-radius:12px;padding:12px;margin-bottom:9px">' +
      '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center">' +
      '<div style="font-weight:800;font-size:.95rem">' + icon + ' ' + E(title) + '</div>' +
      '<button class="btn btn-sm btn-outline" data-onclick="' + fn + '()">فتح</button></div>' +
      '<div style="font-size:.76rem;color:var(--text-muted);line-height:1.8;margin-top:5px">' + E(desc) + '</div></div>';
  }
  function kidOptions(sel) {
    var list = (typeof kids !== 'undefined' && Array.isArray(kids)) ? kids : [];
    if (!list.length) return '<option value="">أضف طفلاً أولاً</option>';
    return list.map(function (k) {
      return '<option value="' + E(k.id) + '"' + (sel === k.id ? ' selected' : '') + '>' + E(k.name) + '</option>';
    }).join('');
  }
  function kidSelect(id, onchange) {
    return '<select id="' + id + '" class="form-control"' + (onchange ? ' data-onchange="' + onchange + '()"' : '') + '>' + kidOptions('') + '</select>';
  }
  function note(text, color) {
    return '<div style="background:' + (color || '#fffbeb') + ';border-right:4px solid var(--accent);border-radius:10px;padding:10px;font-size:.78rem;line-height:1.9;font-weight:700;margin-bottom:12px">' + E(text) + '</div>';
  }
  function pdfFrom(html, filename) {
    if (typeof html2pdf === 'undefined') { toast('مكتبة PDF مش محملة', 'error'); return; }
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:-99999px;top:0;padding:2rem;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;color:#1E293B;width:794px';
    d.innerHTML = html;
    document.body.appendChild(d);
    try {
      html2pdf().set({ margin: 12, filename: filename, html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(d).save();
      toast('✅ تم التصدير');
    } catch (e) { toast('خطأ في التصدير: ' + e.message, 'error'); }
    finally { document.body.removeChild(d); }
  }
  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast('اتنسخ ✅'); }, function () { window.prompt('انسخ النص:', t); });
    else window.prompt('انسخ النص:', t);
  }
  async function aisRows(childId) {
    try {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.id === 'demo-user') {
        var all = []; try { all = JSON.parse(LS.get('rafeeq_demo_ais', '[]')); } catch (e) { all = []; }
        return all.filter(function (r) { return r.child_id === childId; });
      }
      if (typeof sb !== 'undefined') {
        var r = await sb.from('ais_assessments').select('*').eq('child_id', childId).order('period_start', { ascending: false }).limit(12);
        if (!r.error) return r.data || [];
      }
    } catch (e) {}
    return [];
  }

  /* ---------- 1) بوابة المعلم ---------- */
  function openAdditionsHub() {
    var ov = ensureOverlay();
    ov.style.display = 'flex';
    var pending = 0;
    try { pending = (window.rafeeqAdditions && window.rafeeqAdditions.pendingCount) || 0; } catch (e) {}
    render(
      note('قواعد ثابتة: مفيش ترتيب طفل ضد طفل، والـnull في AIS مش صفر، والمتوسط ما بيظهرش إلا بعد 3 قياسات.', '#F0FDFA') +
      card('بوابة المعلم / المدرسة', 'المعلم كـ«مُخبِر» في AIS. المسودة تتحفظ ومراجعة الأخصائي بتدمجها رسمياً — تحتاج supabase-additions.sql لتفعيل دور المعلم.', 'openTeacherPortal', '🏫', '#3b82f6') +
      card('توليد خطة IEP', 'خطة فردية PDF من الأهداف + AIS + التعميم + الثبات. مسودة للمراجعة مش قرار تربوي ملزم.', 'openIEPGenerator', '📄', '#10b981') +
      card('متابعة الثبات بعد التوقف', 'فحص بعد أسبوعين وشهر: 3 أسئلة وصفية في البيت والمدرسة وبعد توقف. تكمل تسلسل ASHA.', 'openMaintenanceTracker', '🔁', '#8b5cf6') +
      card('صندوق الجلسات المعلّقة' + (pending ? ' (' + pending + ')' : ''), 'الجلسات المحفوظة محلياً لما النت يقطع — عدّاد + زر إعادة مزامنة.', 'openPendingSessions', '📥', '#f59e0b') +
      card('مسودة SOAP من الجلسة', 'S / O / A / P من محاولات الجلسة — مسودة تحرّرها يدوياً قبل التوقيع.', 'openSOAPGenerator', '🩺', '#0ea5e9') +
      card('خطاب إحالة متخصص', 'من بنود الملاحظة الواضحة لخطاب إحالة جاهز — مش تشخيص.', 'openReferralLetter', '↗️', '#ef4444') +
      card('لوحة الجودة والمراجعة', 'توزيع AIS مجهول الهوية لكل مجال، بالشرط ≥3 قياسات، مع تبديل عربي/إنجليزي للمصطلحات.', 'openResearchDashboard', '🔬', '#6d28d9') +
      card('إشعارات محلية', 'تذكير خطة اليوم ومواعيد الثبات والقياس — بدون push server.', 'openNotificationSettings', '🔔', '#0f766e') +
      card('درس الأهل ٣ دقائق', 'درس قصير مرتبط بالصوت الحالي + مؤقت 3 دقائق، وينضاف جوّه بوابة الأهل.', 'openParentMicroLesson', '👨‍👩‍👧', '#ec4899') +
      card('التقييم الديناميكي', 'اختبار → تعليم → إعادة اختبار (test–teach–retest). بيفرّق فرق اللغة عن الاضطراب بالاستجابة للتعليم — تقديري ومستبعد من الإتقان.', 'openDynamicAssessmentInfo', '🔁', '#64748b')
    );
    updatePendingBadge();
  }
  function closeAdditionsHub() { var ov = document.getElementById('additions-overlay'); if (ov) ov.style.display = 'none'; }

  function teacherForm() {
    var box = document.getElementById('tp-form');
    if (!box || typeof AIS === 'undefined') return;
    var id = document.getElementById('tp-child')?.value || '';
    var drafts = {}; try { drafts = JSON.parse(LS.get('rafeeq_teacher_drafts', '{}')); } catch (e) { drafts = {}; }
    var d = drafts[id] || { answers: {}, informants: [] };
    var items = AIS.DOMAINS.map(function (dom) {
      return '<div class="card" style="margin-bottom:8px"><h4 style="margin:0 0 6px;font-size:.9rem">' + dom.icon + ' ' + E(langLabel(dom.label)) + '</h4>' +
        dom.items.map(function (k) {
          var opts = AIS.ANCHORS.map(function (a) {
            return '<label style="font-size:.72rem;background:#f1f5f9;padding:4px 7px;border-radius:8px;cursor:pointer"><input type="radio" name="tp_' + k + '" value="' + a.value + '"' + (d.answers[k] === a.value ? ' checked' : '') + '> ' + a.value + '</label>';
          }).join('');
          return '<div style="border-top:1px solid var(--border);padding-top:6px;margin-top:6px"><div style="font-size:.8rem;font-weight:700">' + E(AIS.ITEMS[k]) + '</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:5px">' + opts +
            '<label style="font-size:.72rem;background:#fef3c7;color:#92400e;padding:4px 7px;border-radius:8px;cursor:pointer"><input type="radio" name="tp_' + k + '" value="skip"' + (d.answers[k] === null || d.answers[k] === 'skip' ? ' checked' : '') + '> غير مقيس</label></div></div>';
        }).join('') + '</div>';
    }).join('');
    var inf = AIS.INFORMANTS.map(function (s) {
      var on = (d.informants || []).indexOf(s.key) !== -1 || /teacher|معلم/i.test(s.key + s.label);
      return '<label style="display:inline-flex;gap:5px;align-items:center;background:#f0fdf4;color:#166534;padding:5px 9px;border-radius:9px;font-size:.75rem;font-weight:700;cursor:pointer"><input type="checkbox" id="tp_inf_' + E(s.key) + '"' + (on ? ' checked' : '') + '> ' + E(s.label) + '</label>';
    }).join('');
    box.innerHTML = '<div class="card"><label class="input-label">الطفل</label>' + kidSelect('tp-child', 'teacherForm') + '</div>' +
      note('مسودة مُخبِر فقط — ما اعتبرناش درجة رسمية. الأخصائي هو اللي يراجعها ويسجّلها في AIS. لو عايز صلاحية معلم حقيقية شغّل supabase-additions.sql.', '#F0FDFA') +
      '<div class="card"><label class="input-label">مصادر الملاحظة</label><div style="display:flex;flex-wrap:wrap;gap:6px">' + inf + '</div></div>' + items +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary" data-onclick="saveTeacherDraft()">💾 حفظ المسودة</button>' +
      '<button class="btn btn-outline" data-onclick="applyTeacherDraft()">⬅️ دمج في AIS للمراجعة</button></div>';
    if (window.cspBridge) window.cspBridge.scan(box);
  }
  function openTeacherPortal() {
    render('<div id="tp-form"></div>');
    teacherForm();
  }
  function saveTeacherDraft() {
    var id = document.getElementById('tp-child')?.value || '';
    if (!id) return toast('اختر طفلاً أولاً', 'error');
    var answers = {};
    (typeof AIS !== 'undefined' ? Object.keys(AIS.ITEMS) : []).forEach(function (k) {
      var el = document.querySelector('input[name="tp_' + k + '"]:checked');
      answers[k] = !el ? null : (el.value === 'skip' ? null : Number(el.value));
    });
    var informants = [];
    if (typeof AIS !== 'undefined') AIS.INFORMANTS.forEach(function (s) {
      var c = document.getElementById('tp_inf_' + s.key);
      if (c && c.checked) informants.push(s.key);
    });
    var drafts = {}; try { drafts = JSON.parse(LS.get('rafeeq_teacher_drafts', '{}')); } catch (e) { drafts = {}; }
    drafts[id] = { answers: answers, informants: informants, date: new Date().toISOString(), status: 'draft' };
    LS.set('rafeeq_teacher_drafts', JSON.stringify(drafts));
    toast('✅ اتحفظت المسودة — مش درجة رسمية');
  }
  function applyTeacherDraft() {
    var id = document.getElementById('tp-child')?.value || '';
    var drafts = {}; try { drafts = JSON.parse(LS.get('rafeeq_teacher_drafts', '{}')); } catch (e) { drafts = {}; }
    var d = drafts[id];
    if (!d) return toast('احفظ المسودة أولاً', 'error');
    try {
      document.getElementById('ais-child-select').value = id;
      renderAISForm();
      document.getElementById('ais-child-select').value = id;
      Object.keys(d.answers || {}).forEach(function (k) {
        var v = d.answers[k];
        if (typeof v !== 'number') return;
        aisState.answers[k] = v;
        document.querySelectorAll('input[name="ais_' + k + '"]').forEach(function (r) {
          if ((r.getAttribute('data-onchange') || '').indexOf(',' + v + ')') !== -1) r.checked = true;
        });
      });
      (d.informants || []).forEach(function (key) {
        aisState.informants.add(key);
        var c = document.getElementById('ais_inf_' + key) || document.querySelector('#ais-informants input[data-onchange*="' + key + '"]');
        if (c) c.checked = true;
      });
      updateAISLive();
      closeAdditionsHub();
      toast('اتدمجت للمراجعة — لازم الأخصائي يحدد الموافقة ويسجّل');
    } catch (e) { toast('تعذر الدمج: ' + e.message, 'error'); }
  }

  /* ---------- 2) IEP ---------- */
  function iepHtml(kid, rows, gen) {
    var latest = rows && rows[0] ? rows[0] : null;
    var sc = latest ? (latest.scores || (typeof AIS !== 'undefined' ? AIS.calculate(latest.answers) : {})) : {};
    var doms = (typeof AIS !== 'undefined' ? AIS.DOMAINS : []).map(function (d) {
      var v = sc[d.key];
      return '<div style="background:#f8fafc;padding:8px;border-radius:8px">' + E(langLabel(d.label)) + ': <b>' + (typeof v === 'number' ? v.toFixed(2) + ' / 3' : 'غير مقيس') + '</b></div>';
    }).join('');
    var g = gen[kid.id] || {};
    var genHtml = ['home', 'school', 'clinic'].map(function (x) {
      var l = { home: 'البيت', school: 'المدرسة', clinic: 'العيادة' }[x];
      return '<div>' + l + ': ' + E(g[x] || 'لا يوجد تسجيل') + '</div>';
    }).join('');
    return '<div style="text-align:center;border-bottom:3px solid #0F766E;padding-bottom:10px;margin-bottom:14px"><h1 style="color:#0F766E;margin:0">خطة فردية — مسودة للمراجعة</h1>' +
      '<div style="font-size:.85rem;color:#64748b">' + E(tr('خطة فردية')) + ' • ' + formatArDate(new Date()) + '</div></div>' +
      '<div style="background:#fffbeb;border-right:4px solid #f59e0b;padding:10px;font-weight:700;font-size:.85rem">مسودة للمراجعة — ليست قراراً تربوياً ملزماً ولا بديلاً عن تقييم متخصص متكامل.</div>' +
      '<h3>بيانات الطفل</h3><p>الاسم: ' + E(kid.name) + ' • العمر: ' + E(kid.age || '—') + ' • التشخيص المذكور: ' + E(kid.diagnosis || '—') + '</p>' +
      '<h3>الهدف الحالي</h3><p>' + E(kid.current_goal || '—') + '</p>' +
      '<h3>مؤشر الدمج (آخر قياس)</h3><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' + (doms || '<div>لا توجد قياسات بعد</div>') + '</div>' +
      '<h3>التعميم</h3>' + genHtml +
      '<h3>مقترح الخطة (للمناقشة)</h3><ol><li>مراجعة الهدف مع ولي الأمر والمعلم.</li><li>تحديد موقف واحد أسبوعياً في البيت والمدرسة.</li><li>إعادة قياس AIS بعد 3 قياسات على الأقل قبل أي استنتاج.</li></ol>' +
      '<div style="margin-top:24px;border-top:1px solid #cbd5e1;padding-top:10px">إعداد: ____________ &nbsp;&nbsp; المراجعة: ____________</div>';
  }
  async function openIEPGenerator() {
    render('<div class="card"><label class="input-label">الطفل</label>' + kidSelect('iep-child', 'renderIEPPreview') + '</div><div id="iep-preview">⏳ جاري التحميل…</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary" data-onclick="exportIEPPDF()">📄 PDF</button>' +
      '<button class="btn btn-outline" data-onclick="toggleGlossaryLang()">🌐 عربي / EN</button></div>');
    await renderIEPPreview();
  }
  async function renderIEPPreview() {
    var box = document.getElementById('iep-preview'); if (!box) return;
    var kid = (typeof kids !== 'undefined' ? kids : []).find(function (k) { return k.id === document.getElementById('iep-child')?.value; });
    if (!kid) { box.innerHTML = 'أضف طفلاً أولاً'; return; }
    var rows = await aisRows(kid.id);
    var gen = {}; try { gen = JSON.parse(LS.get('rafeeq_generalization', '{}')); } catch (e) { gen = {}; }
    iepHTML = iepHtml(kid, rows, gen);
    box.innerHTML = '<div style="border:1px solid var(--border);border-radius:10px;padding:12px;background:#fff">' + iepHTML + '</div>';
    if (window.cspBridge) window.cspBridge.scan(box);
  }
  function exportIEPPDF() { if (!iepHTML) return toast('ولّد الخطة أولاً', 'error'); pdfFrom(iepHTML, 'Rafeeq_IEP_' + Date.now() + '.pdf'); }

  /* ---------- 3) الثبات بعد التوقف ---------- */
  function maintRecords() { var r = {}; try { r = JSON.parse(LS.get('rafeeq_maintenance', '{}')); } catch (e) { r = {}; } return r; }
  function lastSessionDate(childId) {
    var list = (typeof sessions !== 'undefined' && Array.isArray(sessions)) ? sessions.filter(function (s) { return s.child_id === childId; }) : [];
    if (!list.length) return null;
    var dates = list.map(function (s) { return new Date(s.completed_at || s.created_at || 0).getTime(); }).filter(function (t) { return !isNaN(t); });
    return dates.length ? new Date(Math.max.apply(null, dates)) : null;
  }
  function renderMaintenanceList() {
    var box = document.getElementById('maint-list'); if (!box) return;
    var recs = maintRecords();
    var list = (typeof kids !== 'undefined' ? kids : []);
    if (!list.length) { box.innerHTML = 'أضف طفلاً أولاً'; return; }
    box.innerHTML = list.map(function (k) {
      var last = lastSessionDate(k.id);
      return [14, 30].map(function (days) {
        var win = 'm' + days;
        var due = last ? new Date(last.getTime() + days * 864e5) : null;
        var overdue = due && due.getTime() <= Date.now();
        var r = (recs[k.id] || {})[win];
        var sel = '<select id="m-' + E(k.id) + '-' + win + '" class="form-control" style="font-size:.8rem">' +
          ['', 'yes', 'sometimes', 'no'].map(function (v) {
            var l = { '': '-- اختر --', yes: '✅ موجودة', sometimes: '⚠️ أحياناً', no: '❌ لسه' }[v];
            return '<option value="' + v + '"' + (r && r.value === v ? ' selected' : '') + '>' + l + '</option>';
          }).join('') + '</select>';
        return '<div style="background:' + (overdue && !r ? '#fffbeb' : '#fff') + ';border:1px solid var(--border);border-right:4px solid ' + (days === 14 ? '#8b5cf6' : '#0f766e') + ';border-radius:10px;padding:10px;margin-bottom:8px">' +
          '<div style="display:flex;justify-content:space-between;gap:8px"><b>' + E(k.name) + ' — بعد ' + days + ' يوم</b><span style="font-size:.72rem;color:' + (overdue && !r ? '#b45309' : '#64748b') + '">' +
          (due ? (overdue ? (r ? 'تم التسجيل' : 'مستحق الآن') : 'موعده ' + formatArDate(due)) : 'مفيش جلسات بعد') + '</span></div>' +
          '<div style="font-size:.75rem;color:var(--text-muted);margin:6px 0">في البيت؟ في المدرسة؟ بعد توقف أسبوع؟ — عدّ وصفي مش درجة.</div>' + sel +
          '<button class="btn btn-sm btn-outline" style="margin-top:6px" data-onclick="saveMaintenanceAnswer(\'' + E(k.id) + '\',\'' + win + '\')">حفظ</button></div>';
      }).join('');
    }).join('');
    if (window.cspBridge) window.cspBridge.scan(box);
  }
  function openMaintenanceTracker() {
    render(note('خطوة maintenance في تسلسل ASHA: establishment → generalization → maintenance. مفيش درجات ولا ترتيب — تسجيل وصفي فقط.', '#F0FDFA') +
      '<div id="maint-list"></div>');
    renderMaintenanceList();
  }
  function saveMaintenanceAnswer(childId, win) {
    var el = document.getElementById('m-' + childId + '-' + win);
    if (!el || !el.value) return toast('اختر إجابة أولاً', 'error');
    var recs = maintRecords();
    if (!recs[childId]) recs[childId] = {};
    recs[childId][win] = { value: el.value, date: new Date().toISOString() };
    LS.set('rafeeq_maintenance', JSON.stringify(recs));
    toast('✅ اتحفظ');
    renderMaintenanceList();
  }

  /* ---------- 4) الجلسات المعلّقة ---------- */
  async function renderPendingList() {
    var box = document.getElementById('pending-list'); if (!box) return;
    var list = []; try { list = typeof getPendingSessions === 'function' ? await getPendingSessions() : []; } catch (e) { list = []; }
    box.innerHTML = note('الجلسات هنا محفوظة في IndexedDB ومستنى ربط بالسيرفر. إعادة المحاولة بتستدعي نفس دالة المزامنة الموجودة.', '#F0FDFA') +
      '<div style="font-weight:800;margin-bottom:8px">العدد: ' + list.length + '</div>' +
      (list.length ? list.map(function (x, i) {
        return '<div style="background:#fff;border:1px solid var(--border);border-radius:8px;padding:8px;margin-bottom:6px;font-size:.78rem">' +
          '#' + (i + 1) + ' — ' + E(x.child_name || x.child_id || '—') + ' • ' + E(x.target_sound || '') + ' • ' + E(String(x.queuedAt ? new Date(x.queuedAt).toLocaleString('ar-EG') : '')) + '</div>';
      }).join('') : '<div class="card">لا توجد جلسات معلّقة ✅</div>') +
      '<button class="btn btn-primary" style="margin-top:10px" data-onclick="retryPendingNow()">🔄 إعادة المزامنة الآن</button>';
    if (window.cspBridge) window.cspBridge.scan(box);
    if (window.rafeeqAdditions) window.rafeeqAdditions.pendingCount = list.length;
    updatePendingBadge();
  }
  async function openPendingSessions() { render('<div id="pending-list">⏳…</div>'); await renderPendingList(); }
  async function retryPendingNow() {
    try { if (typeof syncPendingSessions === 'function') await syncPendingSessions(); } catch (e) { toast('فشل: ' + e.message, 'error'); }
    toast('تمت المحاولة');
    await renderPendingList();
  }
  async function updatePendingBadge() {
    var el = document.getElementById('pending-sessions-badge'); if (!el) return;
    var n = 0; try { n = typeof getPendingSessions === 'function' ? (await getPendingSessions()).length : 0; } catch (e) { n = 0; }
    el.textContent = n ? String(n) : '';
    el.style.display = n ? 'inline-block' : 'none';
    if (window.rafeeqAdditions) window.rafeeqAdditions.pendingCount = n;
  }

  /* ---------- 5) مسودة SOAP ---------- */
  function sessionOptions() {
    var list = (typeof sessions !== 'undefined' && Array.isArray(sessions)) ? sessions.slice(0, 30) : [];
    if (!list.length) return '<option value="">لا توجد جلسات</option>';
    return list.map(function (s, i) {
      return '<option value="' + E(s.id || String(i)) + '">' + E(s.child_name || s.child_id || 'طفل') + ' — ' + E(String(s.created_at || '').slice(0, 10)) + ' /' + E(s.target_sound || '') + '</option>';
    }).join('');
  }
  function buildSOAP() {
    var val = document.getElementById('soap-session')?.value || '';
    var list = (typeof sessions !== 'undefined' && Array.isArray(sessions)) ? sessions.slice(0, 30) : [];
    var s = list.find(function (x, i) { return String(x.id || i) === val; }) || list[0];
    if (!s) return 'لا توجد جلسات بعد';
    var pct = typeof getIndependentPct === 'function' ? getIndependentPct(s) : (s.independent_pct || 0);
    var wscore = typeof getSessionScore === 'function' ? getSessionScore(s) : (s.weighted_score || 0);
    var same = list.filter(function (x) { return x.child_id === s.child_id && x.target_sound === s.target_sound && x.target_position === s.target_position; });
    var m = typeof evaluateMastery === 'function' ? evaluateMastery(same) : { status: '—' };
    var eb = s.error_breakdown || {}; if (typeof eb === 'string') { try { eb = JSON.parse(eb); } catch (e) { eb = {}; } }
    var errLabels = { substitution: 'إبدال', omission: 'حذف', distortion: 'تشويه' };
    var errs = Object.keys(eb).filter(function (k) { return Number(eb[k]) > 0; }).map(function (k) { return (errLabels[k] || k) + ': ' + eb[k]; }).join(' • ') || 'لا يوجد تفصيل';
    var kid = null;
    try { kid = (typeof kids !== 'undefined' ? kids : []).filter(function (k) { return k.id === s.child_id; })[0] || null; } catch (e) {}
    var lvl = s.target_position || s.position || '';
    var lvlText = typeof levelLabel === 'function' ? levelLabel(lvl) : lvl;
    var hw = (typeof homeworkFor === 'function') ? homeworkFor(s.target_sound, lvl) : ('تدريب /' + (s.target_sound || '—') + '/ 10 دقايق يومياً.');
    var total = Number(s.total_attempts) || 0;
    return 'S (الملاحظات — اللي اتقال واتلاحظ):\n' +
      '- الطفل: ' + (s.child_name || '—') + ' • التاريخ: ' + String(s.created_at || '').slice(0, 10) + '\n' +
      '- الهدف المسجّل في الملف: ' + (kid && kid.current_goal ? kid.current_goal : 'غير مسجّل') + '\n' +
      '- الهدف التدريبي: /' + (s.target_sound || '—') + '/ في ' + (lvlText || '—') + '\n' +
      (s.notes ? '- ملاحظات: ' + String(s.notes).slice(0, 400) + '\n' : '') + '\n' +
      'O (البيانات — أرقام الجلسة):\n' +
      '- محاولات: ' + total + ' • مستقلة: ' + (s.independent_count || 0) + ' (استقلال ' + Math.round(pct) + '%)\n' +
      '- نسبة النجاح المرجّحة: ' + Math.round(wscore) + '%\n' +
      '- توزيع الأخطاء: ' + errs + '\n' +
      '- البروتوكول: ' + (s.protocol || '—') + (s.is_estimate ? ' (تقديري — مستبعد من الإتقان)' : '') + '\n' + '\n' +
      'A (التقييم — تفسير تدريبي):\n' +
      '- حالة الإتقان: ' + m.status + '\n' +
      '- قاعدة الإتقان في رفيق: جلستان مستقلتان في يومين بنسبة ≥80%، وكل جلسة ≥' + ((typeof MASTERY_RULE !== 'undefined' && MASTERY_RULE.minTrials) ? MASTERY_RULE.minTrials : 10) + ' محاولة.\n' +
      (total > 0 && total < ((typeof MASTERY_RULE !== 'undefined' && MASTERY_RULE.minTrials) ? MASTERY_RULE.minTrials : 10) ? '- ملاحظة: الجلسة أقل من الحد الأدنى للمحاولات، فمش هتتحسب في الإتقان.\n' : '') + '\n' +
      'P (الخطة — للمراجعة):\n' +
      '- ' + hw + '\n' +
      '- التعميم: نفس المستوى مع شخص أو مكان تاني قبل رفع المستوى.\n' +
      '- إعادة القياس في جلسة قادمة على يوم مختلف.\n\n' +
      'مسودة — حرّرها يدوياً قبل التوقيع. ليست تقريراً معيارياً.';
  }
  function renderSOAPPreview() { var b = document.getElementById('soap-preview'); if (b) b.innerHTML = '<pre dir="rtl" style="white-space:pre-wrap;line-height:1.9;background:#f8fafc;padding:12px;border-radius:10px;font-family:inherit;font-size:.82rem">' + E(buildSOAP()) + '</pre>'; }
  function openSOAPGenerator() {
    render(note('مسودة تُولّد من بيانات الجلسة — مش تقرير جاهز ولا ادعاء معياري.', '#F0FDFA') +
      '<div class="card"><label class="input-label">الجلسة</label><select id="soap-session" class="form-control" data-onchange="renderSOAPPreview()">' + sessionOptions() + '</select></div>' +
      '<div id="soap-preview"></div><div style="display:flex;gap:8px;margin-top:10px">' +
      '<button class="btn btn-primary" data-onclick="copySOAP()">📋 نسخ</button><button class="btn btn-outline" data-onclick="exportSOAPPDF()">📄 PDF</button></div>');
    soapText = buildSOAP(); renderSOAPPreview();
    if (window.cspBridge) window.cspBridge.scan(document.getElementById('additions-body'));
  }
  function copySOAP() { copyText(buildSOAP()); }
  function exportSOAPPDF() {
    var t = buildSOAP().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    pdfFrom('<h1 style="color:#0F766E">مسودة SOAP — للمراجعة</h1><div style="line-height:2;font-size:.95rem">' + t + '</div>', 'Rafeeq_SOAP_' + Date.now() + '.pdf');
  }

  /* ---------- 6) خطاب إحالة ---------- */
  function flaggedItems() {
    var out = [];
    document.querySelectorAll('.cars-item').forEach(function (s) { if (s.value === '2') { var l = s.closest('.cars-item')?.parentElement?.innerText || s.value; out.push(String(l).split('\n')[0].slice(0, 90)); } });
    if (!out.length && typeof SCALES !== 'undefined' && SCALES.cars) {
      out = SCALES.cars.items.slice(0, 3);
    }
    return out;
  }
  function buildReferral() {
    var kid = (typeof kids !== 'undefined' ? kids : [])[0];
    var flags = flaggedItems();
    return 'إحالة لتقييم متخصص متكامل\n\n' +
      'الطفل: ' + (kid ? kid.name : '—') + ' • العمر: ' + (kid ? kid.age : '—') + ' • التاريخ: ' + formatArDate(new Date()) + '\n\n' +
      'بناءً على ملاحظات أولية غير معيارية، ظهرت الحاجات التالية للمراجعة:\n' +
      (flags.length ? flags.map(function (x, i) { return (i + 1) + ') ' + x; }).join('\n') : '- لا توجد بنود مُحدّدة بعد — يرجى مراجعة قائمة الملاحظة أولاً.') + '\n\n' +
      'المطلوب: تقييم سمع + تقييم نطق ولغة + فحص نمائي/مشاركة في البيت والمدرسة.\n\n' +
      'هذه الإحالة مش تشخيص، وقائمة الملاحظة اللي اتأسست عليها وصفية وليست درجة معيارية.\n\n' +
      'مُعدّ الإحالة: ____________';
  }
  function renderReferral() { var b = document.getElementById('referral-preview'); if (b) b.innerHTML = '<pre dir="rtl" style="white-space:pre-wrap;line-height:1.9;background:#f8fafc;padding:12px;border-radius:10px;font-family:inherit;font-size:.82rem">' + E(buildReferral()) + '</pre>'; }
  function openReferralLetter() {
    render(note('الإحالة مبنية على ملاحظات وصفية — مش تشخيص ومفيش درجة شدة.', '#F0FDFA') +
      '<div id="referral-preview"></div><div style="display:flex;gap:8px;margin-top:10px">' +
      '<button class="btn btn-primary" data-onclick="copyReferral()">📋 نسخ</button><button class="btn btn-outline" data-onclick="exportReferralPDF()">📄 PDF</button></div>');
    referralText = buildReferral(); renderReferral();
  }
  function copyReferral() { copyText(buildReferral()); }
  function exportReferralPDF() {
    var t = buildReferral().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    pdfFrom('<h1 style="color:#0F766E">إحالة لتقييم متخصص</h1><div style="line-height:2;font-size:.95rem">' + t + '</div>', 'Rafeeq_Referral_' + Date.now() + '.pdf');
  }

  /* ---------- 7) لوحة الجودة والمراجعة ---------- */
  async function ownChildIds() {
    try {
      if (typeof kids !== 'undefined' && Array.isArray(kids) && kids.length) {
        return kids.map(function (k) { return k && k.id; }).filter(Boolean);
      }
      if (typeof sb !== 'undefined' && typeof currentUser !== 'undefined' && currentUser && currentUser.id && currentUser.id !== 'demo-user') {
        var c = await sb.from('children').select('id').eq('therapist_id', currentUser.id);
        if (!c.error) return (c.data || []).map(function (x) { return x.id; }).filter(Boolean);
      }
    } catch (e) {}
    return [];
  }
  async function collectResearchRows() {
    var out = [];
    try {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.id === 'demo-user') {
        out = JSON.parse(LS.get('rafeeq_demo_ais', '[]'));
      } else if (typeof sb !== 'undefined') {
        // كل طفل لصاحبه: بنقرأ قياسات أطفال الأخصائي الحالي بس، مش كل الأطفال.
        var ids = await ownChildIds();
        if (!ids.length) return [];
        var r = await sb.from('ais_assessments')
          .select('child_id,answers,scores,status,assent,period_start,period_end')
          .in('child_id', ids);
        if (!r.error) out = r.data || [];
      }
    } catch (e) {}
    return (out || []).filter(function (r) {
      if (!r || r.status === 'declined' || r.assent === false) return false;
      return !!(r.answers && typeof r.answers === 'object');
    });
  }
  function researchStats() {
    var stat = {};
    (typeof AIS !== 'undefined' ? AIS.DOMAINS : []).forEach(function (d) { stat[d.key] = []; });
    stat.overall = [];
    researchRows.forEach(function (r) {
      var s = r.scores || (typeof AIS !== 'undefined' ? AIS.calculate(r.answers) : {});
      (typeof AIS !== 'undefined' ? AIS.DOMAINS : []).forEach(function (d) { if (typeof s[d.key] === 'number') stat[d.key].push(s[d.key]); });
      if (typeof s.overall === 'number') stat.overall.push(s.overall);
    });
    return stat;
  }
  function statRowsHtml() {
    var st = researchStats();
    var defs = (typeof AIS !== 'undefined' ? AIS.DOMAINS.map(function (d) { return { key: d.key, label: d.label }; }) : []).concat([{ key: 'overall', label: 'المؤشر الكلي' }]);
    return defs.map(function (d) {
      var v = st[d.key] || [];
      var ok = v.length >= 3;
      var mean = ok ? (v.reduce(function (a, b) { return a + b; }, 0) / v.length) : null;
      return '<div style="background:' + (ok ? '#f0fdf4' : '#f8fafc') + ';border:1px solid var(--border);border-radius:10px;padding:10px;margin-bottom:7px">' +
        '<div style="display:flex;justify-content:space-between"><b>' + E(langLabel(d.label)) + '</b><span style="font-size:.75rem;color:var(--text-muted)">n = ' + v.length + '</span></div>' +
        '<div style="font-size:.9rem;font-weight:800;margin-top:4px;color:' + (ok ? '#166534' : '#64748b') + '">' +
        (ok ? mean.toFixed(2) + ' / 3' : 'لا توجد بيانات كافية (أقل من 3 قياسات)') + '</div></div>';
    }).join('');
  }
  async function openResearchDashboard() {
    render('⏳ جاري التجميع…');
    researchRows = await collectResearchRows();
    render(note('بيانات مجهولة الهوية تماماً: لا أسماء، لا معرّفات أطفال، ولا ترتيب بين الأطفال. المتوسط ما بيظهرش إلا بـ 3 قياسات على الأقل. الرفض والـnull مستبعدان.', '#F0FDFA') +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><b>توزيع AIS — ' + researchRows.length + ' قياس صالح</b>' +
      '<div style="display:flex;gap:6px"><button class="btn btn-sm btn-outline" data-onclick="openGlossarySettings()">⚙️ المصطلحات</button>' +
      '<button class="btn btn-sm btn-outline" data-onclick="toggleGlossaryLang()">🌐 ' + (LS.get('rafeeq_glossary_lang', 'ar') === 'en' ? 'عربي' : 'EN') + '</button></div></div>' +
      '<div id="research-body">' + statRowsHtml() + '</div>' +
      '<button class="btn btn-outline" style="margin-top:10px" data-onclick="exportResearchCSV()">⬇️ CSV مجهول</button>');
  }
  function toggleGlossaryLang() {
    var cur = LS.get('rafeeq_glossary_lang', 'ar');
    LS.set('rafeeq_glossary_lang', cur === 'ar' ? 'en' : 'ar');
    if (document.getElementById('research-body')) {
      var b = document.getElementById('research-body');
      b.innerHTML = statRowsHtml();
      var btn = document.querySelector('#additions-body [data-onclick="toggleGlossaryLang()"]');
      if (btn) btn.textContent = '🌐 ' + (LS.get('rafeeq_glossary_lang', 'ar') === 'en' ? 'عربي' : 'EN');
      if (window.cspBridge) window.cspBridge.scan(b);
    } else if (document.getElementById('iep-preview')) { renderIEPPreview(); }
    toast('تم تبديل لغة المصطلحات');
  }
  function exportResearchCSV() {
    var st = researchStats();
    var defs = (typeof AIS !== 'undefined' ? AIS.DOMAINS.map(function (d) { return { key: d.key, label: d.label }; }) : []).concat([{ key: 'overall', label: 'المؤشر الكلي' }]);
    var lines = ['domain,n,mean_0_3,published'];
    defs.forEach(function (d) {
      var v = st[d.key] || [];
      var ok = v.length >= 3;
      lines.push('"' + d.key + '",' + v.length + ',' + (ok ? (v.reduce(function (a, b) { return a + b; }, 0) / v.length).toFixed(2) : '') + ',' + (ok ? 'yes' : 'no'));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'rafeeq_ais_anonymous_' + Date.now() + '.csv'; a.click(); URL.revokeObjectURL(a.href);
    toast('✅ تم تصدير CSV مجهول');
  }

  /* ---------- 8) إشعارات محلية ---------- */
  function notify(title, body) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) { reg.showNotification(title, { body: body, icon: 'icon-192.png' }); }).catch(function () { new Notification(title, { body: body }); });
      } else { new Notification(title, { body: body }); }
    } catch (e) { try { new Notification(title, { body: body }); } catch (e2) {} }
  }
  function enableLocalReminders() {
    if (!('Notification' in window)) return toast('المتصفح مش بيدعم الإشعارات', 'error');
    Notification.requestPermission().then(function (p) {
      LS.set('rafeeq_notify', p === 'granted' ? '1' : '0');
      toast(p === 'granted' ? '✅ الإشعارات مفعّلة' : 'الإشعارات متوقفة', p === 'granted' ? 'success' : 'error');
      scheduleLocalReminders();
    });
  }
  function saveReminderTime(v) { LS.set('rafeeq_notify_time', v || '09:00'); toast('✅ اتحفظ الموعد'); scheduleLocalReminders(); }
  function scheduleLocalReminders() {
    if (LS.get('rafeeq_notify', '0') !== '1') return;
    if (notifyTimer) clearInterval(notifyTimer);
    notifyTimer = setInterval(function () {
      var d = new Date();
      var hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      var day = d.toISOString().slice(0, 10);
      if (hm === (LS.get('rafeeq_notify_time', '09:00')) && LS.get('rafeeq_notify_last', '') !== day) {
        LS.set('rafeeq_notify_last', day);
        notify('رفيق — خطة اليوم', 'افتح التطبيق وراجع خطة اليوم والجلسات المعلّقة.');
      }
      var recs = maintRecords();
      Object.keys(recs).forEach(function (kidId) {
        Object.keys(recs[kidId]).forEach(function (win) {
          var last = lastSessionDate(kidId);
          if (!last) return;
          var due = new Date(last.getTime() + (win === 'm14' ? 14 : 30) * 864e5);
          if (due.getTime() <= Date.now() && LS.get('rafeeq_maint_notice_' + win + '_' + day, '') !== '1') {
            LS.set('rafeeq_maint_notice_' + win + '_' + day, '1');
            notify('رفيق — موعد الثبات', 'فحص ' + (win === 'm14' ? 'أسبوعين' : 'شهر') + ' مستحق لطفل من قائمة المتابعة.');
          }
        });
      });
    }, 60000);
  }
  function openNotificationSettings() {
    render(note('إشعارات محلية جوه التطبيق — مفيش push server ولا بيانات بتتبعت لأي طرف تالت.', '#F0FDFA') +
      '<div class="card"><div style="font-weight:800;margin-bottom:8px">الحالة: ' + (('Notification' in window) ? Notification.permission : 'غير مدعومة') + '</div>' +
      '<button class="btn btn-primary" data-onclick="enableLocalReminders()">🔔 تفعيل الإشعارات</button></div>' +
      '<div class="card"><label class="input-label">موعد تذكير اليوم</label><input type="time" id="notify-time" class="form-control" value="' + E(LS.get('rafeeq_notify_time', '09:00')) + '">' +
      '<button class="btn btn-outline" style="margin-top:8px" data-onclick="saveReminderTime(document.getElementById(\'notify-time\').value)">حفظ الموعد</button></div>' +
      '<button class="btn btn-outline" data-onclick="testLocalNotification()">🧪 إشعار تجريبي</button>');
    if (window.cspBridge) window.cspBridge.scan(document.getElementById('additions-body'));
  }
  function testLocalNotification() { notify('رفيق ✅', 'إشعار تجريبي — الإشعارات شغّالة.'); toast('تم الإرسال أو تم منعه حسب صلاحية المتصفح'); }

  /* ---------- 9) درس الأهل ٣ دقائق ---------- */
  function microLessonHtml(kid) {
    var goal = String(kid && kid.current_goal || '');
    var m = goal.match(/\/([^\/]+)\//);
    var sound = m ? m[1] : (goal.trim().charAt(0) || 'س');
    var atlas = (typeof PHONEME_ATLAS !== 'undefined') ? PHONEME_ATLAS[sound] : null;
    var words = atlas ? (atlas.w1 || []).slice(0, 3) : ['باب', 'ماما', 'قمر'];
    return '<div class="card" style="background:#F0FDFA;border-right:4px solid #0F766E">' +
      '<div style="display:flex;justify-content:space-between"><b>درس ٣ دقائق — /' + E(sound) + '/</b><span id="micro-timer" style="font-weight:800;color:#0F766E">03:00</span></div>' +
      '<p style="font-size:.82rem;line-height:1.9">دقيقة ١: اسمع الكلمات. دقيقة ٢: قولها ورا بعض بهدوء. دقيقة ٣: الثناء على المحاولة مش على الكمال.</p>' +
      '<div style="display:flex;flex-wrap:wrap;gap:6px">' + words.map(function (w) {
        return '<button class="btn btn-sm btn-outline" data-onclick="speakWord(\'' + E(w) + '\')">🔊 ' + E(w) + '</button>';
      }).join('') + '</div>' +
      '<div style="font-size:.75rem;color:var(--text-muted);margin-top:8px">' + E(typeof PHONEME_AGE_NOTE !== 'undefined' ? PHONEME_AGE_NOTE : '') + '</div></div>';
  }
  function openParentMicroLesson(childId) {
    var list = (typeof kids !== 'undefined' ? kids : []);
    var kid = childId ? list.find(function (k) { return k.id === childId; }) : list[0];
    render(note('درس قصير للأهل — تربوي إيجابي، مش بروتوكول ABA ولا خطة تعديل سلوك.', '#F0FDFA') +
      '<div class="card"><label class="input-label">الطفل</label>' + kidSelect('micro-child', 'openParentMicroLessonSelected') + '</div>' +
      '<div id="micro-lesson">' + (kid ? microLessonHtml(kid) : 'أضف طفلاً أولاً') + '</div>' +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary" data-onclick="startMicroTimer()">▶️ ابدأ المؤقت</button>' +
      '<button class="btn btn-outline" data-onclick="openSkillsAll()">🎨 أنشطة إضافية</button></div>');
    if (kid) { var s = document.getElementById('micro-child'); if (s) s.value = kid.id; }
    if (window.cspBridge) window.cspBridge.scan(document.getElementById('additions-body'));
  }
  function openParentMicroLessonSelected() { openParentMicroLesson(document.getElementById('micro-child')?.value); }
  function startMicroTimer() {
    if (microTimer) clearInterval(microTimer);
    var left = 180;
    var el = document.getElementById('micro-timer'); if (!el) return;
    microTimer = setInterval(function () {
      left--;
      if (left <= 0) { clearInterval(microTimer); el.textContent = '00:00'; notify('رفيق', 'خلص درس ال٣ دقائق ✅'); return; }
      el.textContent = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    }, 1000);
  }

  /* ---------- التقييم الديناميكي (مدموج في الجلسة) ---------- */
  function openDynamicAssessmentInfo() {
    render(note('اختبار → تعليم → إعادة اختبار. النتيجة تقديرية ومستبعدة من الإتقان؛ مش درجة معيارية ومش تشخيص.', '#F0FDFA') +
      '<div class="card"><h4 style="margin:0 0 8px">🔁 ليه نعمله؟</h4>' +
      '<p style="font-size:.85rem;line-height:1.9;margin:0">الاختبار الثابت بيقيس الأداء في لحظة واحدة. التقييم الديناميكي بيشوف <b>قابلية التعلّم</b>: لو الطفل استجاب لتعليم قليل، فغالباً فرق لغوي/ثقافي؛ واستمرار الصعوبة رغم التعليم بيدعم إحالة لتقييم متكامل.</p>' +
      '<p style="font-size:.75rem;color:var(--text-muted);margin:8px 0 0">السند: ASHA Dynamic Assessment · Orellana et al. 2019 meta-analysis.</p></div>' +
      '<button class="btn btn-primary w-full" data-onclick="closeAdditionsHub();navigateTo(\'session\')">افتح إعداد الجلسة وابدأ التقييم</button>');
  }

  /* ---------- إعدادات المصطلحات (مدموجة في لوحة الجودة والمراجعة) ---------- */
  function openGlossarySettings() {
    var lang = LS.get('rafeeq_glossary_lang', 'ar');
    render(note('طبقة ترجمة للمصطلحات بس — مش نسخة موازية من التطبيق. بتأثر على لوحة الجودة والمراجعة وتقرير IEP.', '#F0FDFA') +
      '<div class="card"><label class="input-label">لغة المصطلحات</label>' +
      '<select id="gloss-lang" class="form-control"><option value="ar"' + (lang === 'ar' ? ' selected' : '') + '>العربية</option><option value="en"' + (lang === 'en' ? ' selected' : '') + '>English</option></select>' +
      '<button class="btn btn-primary" style="margin-top:8px" data-onclick="saveGlossaryLang()">حفظ</button></div>');
  }
  function saveGlossaryLang() { LS.set('rafeeq_glossary_lang', document.getElementById('gloss-lang')?.value || 'ar'); toast('✅ اتحفظ'); }

  /* ---------- ربط بوابة الأهل بالدرس ---------- */
  function wireParentPortal() {
    var orig = window.loadParentContent;
    if (typeof orig !== 'function') return;
    window.loadParentContent = async function (c, sessArg) {
      var r = await orig(c, sessArg);
      try {
        if (c && !document.getElementById('parent-micro-btn')) {
          var b = document.createElement('button');
          b.id = 'parent-micro-btn';
          b.className = 'btn btn-outline w-full mb-2';
          b.style.cssText = 'border-color:#ec4899;color:#ec4899';
          b.setAttribute('data-onclick', 'openParentMicroLesson()');
          b.textContent = '🎓 درس ٣ دقائق مع طفلك';
          c.insertBefore(b, c.firstChild);
          if (window.cspBridge) window.cspBridge.scan(b);
        }
      } catch (e) {}
      return r;
    };
  }

  var api = {
    openAdditionsHub: openAdditionsHub, closeAdditionsHub: closeAdditionsHub,
    openTeacherPortal: openTeacherPortal, teacherForm: teacherForm, saveTeacherDraft: saveTeacherDraft, applyTeacherDraft: applyTeacherDraft,
    openIEPGenerator: openIEPGenerator, renderIEPPreview: renderIEPPreview, exportIEPPDF: exportIEPPDF,
    openMaintenanceTracker: openMaintenanceTracker, saveMaintenanceAnswer: saveMaintenanceAnswer,
    openPendingSessions: openPendingSessions, retryPendingNow: retryPendingNow, updatePendingBadge: updatePendingBadge,
    openSOAPGenerator: openSOAPGenerator, renderSOAPPreview: renderSOAPPreview, copySOAP: copySOAP, exportSOAPPDF: exportSOAPPDF,
    openReferralLetter: openReferralLetter, copyReferral: copyReferral, exportReferralPDF: exportReferralPDF,
    openResearchDashboard: openResearchDashboard, toggleGlossaryLang: toggleGlossaryLang, exportResearchCSV: exportResearchCSV,
    openDynamicAssessmentInfo: openDynamicAssessmentInfo,
    openNotificationSettings: openNotificationSettings, enableLocalReminders: enableLocalReminders,
    saveReminderTime: saveReminderTime, testLocalNotification: testLocalNotification,
    openParentMicroLesson: openParentMicroLesson, openParentMicroLessonSelected: openParentMicroLessonSelected, startMicroTimer: startMicroTimer,
    openGlossarySettings: openGlossarySettings, saveGlossaryLang: saveGlossaryLang, glossaryTr: tr
  };
  Object.keys(api).forEach(function (k) { window[k] = api[k]; });
  window.rafeeqAdditions = { pendingCount: 0, glossary: GLOSSARY, tr: tr };
  wireParentPortal();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { updatePendingBadge(); scheduleLocalReminders(); });
  else { updatePendingBadge(); scheduleLocalReminders(); }
})();
