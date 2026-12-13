/* ============================================================
   content-hub.js — رفيق
   المكتبة والكتاب جوه التطبيق: 9 ملفات تفاعلية + تصدير PDF.
   بديل داخلي عن فتح library.html في تبويب خارجي.
   ============================================================ */
(function () {
  'use strict';

  var E = function (s) { return typeof escapeHTML === 'function' ? escapeHTML(s) : String(s == null ? '' : s); };
  var toast = function (m, t) { if (typeof showToast === 'function') showToast(m, t || 'success'); };
  var current = 'book';

  var FILES = [
    { id: 'book',     icon: '📖', title: 'كتاب رفيق في التخاطب',    desc: 'من أول تشخيص لتسليم التقرير — أمثلة حوارية واقعية.' },
    { id: 'words',    icon: '🗣️', title: '351 كلمة مصورة',          desc: 'حسب موضع الحرف + كلمات يومية، جاهزة للجلسة.' },
    { id: 'pairs',    icon: '🔊', title: '21 مجموعة تمييز سمعي',    desc: '68 زوجاً لتدريب التمييز السمعي.' },
    { id: 'scenarios',icon: '🌅', title: '16 سيناريو جلسة',         desc: 'روتين يومي مع تلميح سريري لكل خطوة.' },
    { id: 'stories',  icon: '📚', title: '10 قصص تفاعلية',          desc: 'جمل قصيرة + أسئلة فهم بعد كل قصة.' },
    { id: 'soap',     icon: '📝', title: 'تقرير SOAP — أمثلة كاملة', desc: 'مثالان حقيقيان (نطق ولغة) للاقتباس.' },
    { id: 'assessment',icon:'📋', title: '50 سؤال ملاحظة أولية',    desc: 'قائمة غير معيارية في 5 مجالات — ليست تشخيصاً.' },
    { id: 'icf',      icon: '🎯', title: 'إطار ICF (WHO)',           desc: 'شرح مبسط + 3 حالات تطبيقية.' },
    { id: 'parent_guide', icon: '🏠', title: 'دليل تدريب الأهل',    desc: 'خطة أسبوعية، أخطاء شائعة، وأسئلة الأمهات.' }
  ];

  /* ---------------- renderers ---------------- */
  function renderBook() {
    var chapters = (typeof BOOK_CHAPTERS !== 'undefined') ? BOOK_CHAPTERS : [];
    return chapters.map(function (ch) {
      return '<h2 style="color:#0F766E;margin-top:18px">' + ch.icon + ' ' + E(ch.title) + '</h2>' +
        '<div style="white-space:pre-line;line-height:1.9">' + E(ch.content) + '</div>';
    }).join('') || '<p>الكتاب غير محمّل.</p>';
  }
  function chips(list) {
    return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' +
      list.map(function (w) { return '<span style="background:#f0fdfa;color:#0F766E;padding:4px 9px;border-radius:9px;font-weight:700">' + E(w.e || '') + ' ' + E(w.w || w) + '</span>'; }).join('') + '</div>';
  }
  function renderWords() {
    var html = '<p>الكلمات مقسّمة حسب <strong>موضع الحرف</strong>. استخدمها كبطاقات أو مرجع سريع في الجلسة.</p>';
    var def = (typeof DEFAULT_WORDS !== 'undefined') ? DEFAULT_WORDS : {};
    Object.keys(def).forEach(function (s) {
      var ws = def[s] || [];
      html += '<h3 style="color:#0F766E">حرف /' + E(s) + '/ — ' + E((typeof PHONEME_ATLAS !== 'undefined' && PHONEME_ATLAS[s] && PHONEME_ATLAS[s].n) || '') + '</h3>';
      ['word_first', 'word_mid', 'word_last'].forEach(function (p, i) {
        var subset = ws.filter(function (w) { return w.p === p; });
        if (subset.length) html += '<p><strong>' + ['أول الكلمة', 'وسط الكلمة', 'آخر الكلمة'][i] + ':</strong></p>' + chips(subset);
      });
    });
    var daily = (typeof DAILY_WORDS !== 'undefined') ? DAILY_WORDS : {};
    html += '<h2>💡 كلمات يومية إضافية</h2>';
    Object.keys(daily).forEach(function (s) { html += '<h3>/' + E(s) + '/</h3>' + chips((daily[s] || []).map(function (w) { return typeof w === 'string' ? { w: w } : w; })); });
    return html;
  }
  function renderPairs() {
    var html = '<p><strong>الطريقة:</strong> ضع الصورتين أمام الطفل، سمّ الكلمة المستهدفة. لو اختار البديل، كرّر 3-5 مرات في الجلسة.</p>';
    var pairs = (typeof MINIMAL_PAIRS !== 'undefined') ? MINIMAL_PAIRS : {};
    Object.keys(pairs).forEach(function (k) {
      var p = pairs[k];
      html += '<h3 style="color:#0F766E">' + (p.icon || '') + ' ' + E(p.name || k) + '</h3>' +
        '<table style="width:100%;border-collapse:collapse;margin-bottom:14px"><thead><tr><th>✅ /' + E(p.target || '') + '/</th><th>❌ البديل</th></tr></thead><tbody>';
      (p.pairs || []).forEach(function (x) {
        html += '<tr><td style="padding:6px;border-bottom:1px solid #e2e8f0">' + E(x.target.e || '') + ' <strong>' + E(x.target.w || '') + '</strong></td>' +
          '<td style="padding:6px;border-bottom:1px solid #e2e8f0">' + E(x.distractor.e || '') + ' ' + E(x.distractor.w || '') + '</td></tr>';
      });
      html += '</tbody></table>';
    });
    return html;
  }
  function renderScenarios() {
    var sc = (typeof SCENARIOS !== 'undefined') ? SCENARIOS : {};
    return '<p>16 سيناريو جاهز. كل خطوة ليها تلميح سريري.</p>' + Object.keys(sc).map(function (k) {
      var s = sc[k];
      return '<h3 style="color:#0F766E">' + (s.icon || '') + ' ' + E(s.name || k) + '</h3><ol>' +
        (s.steps || []).map(function (x) { return '<li style="margin-bottom:7px"><strong>' + E(x.w || '') + '</strong> ' + E(x.e || '') +
          '<br><span style="font-size:0.8rem;color:#64748B">💡 اسأل سؤال مفتوح، ولو ماردش قدّم تلميحاً لفظياً.</span></li>'; }).join('') + '</ol>';
    }).join('');
  }
  function renderStories() {
    var st = (typeof INTERACTIVE_STORIES !== 'undefined') ? INTERACTIVE_STORIES : {};
    return '<p>اقرأ الجملة، سجّل الطفل وهو يقول الكلمة، واسأله سؤال فهم بسيط.</p>' + Object.keys(st).map(function (k) {
      var s = st[k];
      return '<h2 style="color:#0F766E">' + (s.icon || '') + ' ' + E(s.title || k) + '</h2><p><em>الصوت المستهدف: /' + E(s.targetSound || '') + '/</em></p><ol>' +
        (s.steps || []).map(function (x) { return '<li style="margin-bottom:7px">' + E(x.sentence || '') + ' <strong>' + E(x.emoji || '') + '</strong>' +
          '<br><span style="font-size:0.8rem;color:#64748B">💡 سؤال فهم: إيه اللي حصل؟ / فين كان؟</span></li>'; }).join('') + '</ol>';
    }).join('');
  }
  function renderSOAP() {
    return '<p>ليس قوالب فاضية — دول <strong>مثالان كاملان</strong> للاقتباس من الصياغة.</p>' +
      '<h2>📌 مثال 1: SOAP نطق /س/</h2><div style="background:#F8FAFC;padding:14px;border-right:4px solid #0F766E;border-radius:8px;line-height:1.9">' +
      '<p><strong>S:</strong> أحمد (5 سنوات). الأم تشتكي إنه بيستبدل /س/ بـ /ش/ (بيقول "شمس" بدل "سمس"). متعاون لكنه بيتكسف لما يلاقي صعوبة.</p>' +
      '<p><strong>O:</strong> تدريب /س/ في أول الكلمة بـ Van Riper. 20 محاولة: مستقل 16 (80%)، تلميح لفظي 3 (15%)، تلميح بصري 1 (5%). الخطأ السائد: إبدال.</p>' +
      '<p><strong>A:</strong> دقة 80% — إتقان مبدئي في أول الكلمة. النمط يشير لصعوبة تمييز سمعي بين /س/ و/ش/.</p>' +
      '<p><strong>P:</strong> الاستمرار في نفس المستوى جلستين لتثبيت الإتقان + تمارين Minimal Pairs. واجب: 10 دقائق يومياً على "سيف، سمكة، سكر".</p></div>' +
      '<h2>📌 مثال 2: SOAP لغة (فواكه)</h2><div style="background:#F8FAFC;padding:14px;border-right:4px solid #8B5CF6;border-radius:8px;line-height:1.9">' +
      '<p><strong>S:</strong> يوسف (4 سنوات). الأهل لاحظوا حصيلة لغوية أقل من أقرانه وبيستخدم الإشارة بدل الكلام.</p>' +
      '<p><strong>O:</strong> فئة الفواكه (8 مفردات): 6 إجابات صحيحة، إشارتان بدون نطق، لا جمل — كلمات مفردة فقط.</p>' +
      '<p><strong>A:</strong> الحصيلة أقل من المتوقع للعمر. يعرف الأسماء لكنه لا يركّب جملة. يحتاج توسيع (Expansion) وجمل من كلمتين.</p>' +
      '<p><strong>P:</strong> تدريب الجمل الثنائية + تخريب مقصود لتحفيز الطلب. واجب: "عايز + [فاكهة]" 5 مرات يومياً. متابعة بعد أسبوعين.</p></div>' +
      '<h2>📌 نصائح الكتابة</h2><ul><li>اكتب بأرقام مش أوصاف عامة.</li><li>اذكر نوع التلميح.</li><li>اربط النتيجة بالخطة.</li><li>أضف ملاحظة إنسانية.</li></ul>';
  }
  function renderAssessment() {
    var domains = [
      ['🗣️ النطق', ['هل بينطق الحروف اللي في سنه صح؟','هل بيستبدل حروف بحروف تانية؟','هل بيحذف أصوات من أول/وسط/آخر الكلمة؟','هل نطقه مفهوم للغرباء؟','هل فيه تشويه في مخارج الحروف؟','هل النطق بيتحسن مع التكرار؟','هل بينطق الحرف في الكلمة بس مش لوحده؟','هل عنده صعوبة في الحروف المتشابهة؟','هل الحروف الثقيلة بتتقن؟','هل النطق يختلف مع السرعة؟']],
      ['📚 اللغة', ['هل الحصيلة مناسبة للعمر؟','هل بيستخدم جمل من 3 كلمات؟','هل بيسأل أسئلة؟','هل بيروي أحداث بسيطة؟','هل بيفهم الأوامر المركبة؟','هل بيستخدم الضمائر صح؟','هل بيستخدم حروف الجر؟','هل بيعبّر عن مشاعره بالكلام؟','هل بيفرق بين المفرد والجمع؟','هل بيعيد حكاية قصة قصيرة؟']],
      ['🌊 الطلاقة', ['هل فيه تكرار في الأصوات أو الكلمات؟','هل فيه إطالة؟','هل فيه توقفات مفاجئة؟','هل بيلجأ لحركات جسدية؟','هل الكلام بيزيد سوءاً مع الحماس؟','هل بيتجنب مواقف كلامية؟','هل بيلاحظ مشكلته؟','هل الكلام البطيء بيساعد؟','هل فيه توتر عضلي في الوجه؟','هل بيبدأ الكلام بصعوبة؟']],
      ['🔊 الصوت', ['هل الصوت عالي أو منخفض زيادة؟','هل الصوت أجش أو أنفي؟','هل بياخد نفس كافي؟','هل بيتعب بسرعة من الكلام؟','هل فيه بحة مستمرة؟','هل الصوت بيتغير حسب الموقف؟','هل بيصرخ بدل ما يتكلم؟','هل بيرفع صوته زيادة؟','هل فيه اختفاء مفاجئ للصوت؟','هل فيه صعوبة تنفس أثناء الكلام؟']],
      ['💬 التواصل', ['هل بيبدأ التواصل مع الآخرين؟','هل بيحافظ على التواصل البصري؟','هل بيرد على اسمه؟','هل بيفهم الإشارات والتعبيرات؟','هل بيستخدم الإشارة قبل الكلام؟','هل بيلعب أدوار؟','هل بيشارك اهتماماته؟','هل بيتفاعل مع أقرانه؟','هل بيعبّر عن احتياجاته؟','هل بيقلد الأصوات والحركات؟']]
    ];
    return '<p style="background:#FEF9C3;padding:10px;border-radius:8px;color:#78350F">قائمة ملاحظة <strong>غير معيارية</strong> — لا تُستخدم لتشخيص أو تصنيف شدة. علّم: ✅ دايماً / ⚠️ أحياناً / ❌ أبداً.</p>' +
      domains.map(function (d) { return '<h2 style="color:#0F766E">' + d[0] + ' (10)</h2><ol>' + d[1].map(function (q) { return '<li style="margin-bottom:8px">' + E(q) + '</li>'; }).join('') + '</ol>'; }).join('') +
      '<h2>📊 التفسير</h2><ul><li>8-10: نمو متوقع</li><li>5-7: يحتاج دعم</li><li>0-4: يحتاج تدخل متخصص</li></ul><p>هذه إرشادات ملاحظة مش درجات تشخيصية.</p>';
  }
  function renderICF() {
    return '<p><strong>ICF — التصنيف الدولي للأداء والصحة (منظمة الصحة العالمية)</strong>: <em>متقيسش الطفل لوحده — قيس الطفل في بيئته</em>. (إصدار ICF-CY القديم اتدمج في ICF ولم يعد مدعوماً.)</p>' +
      '<h2>🎯 الفكرة</h2><blockquote>الطفل مش "مشكلة" في حد ذاته. لو البيئة اتظبطت، الطفل بيتحسن.</blockquote>' +
      '<h2>📊 5 محاور</h2><ol><li>وظائف الجسم</li><li>هياكل الجسم</li><li>الأنشطة والمشاركة</li><li>العوامل البيئية</li><li>العوامل الشخصية</li></ol>' +
      '<h2>✅ حالات تطبيقية</h2>' +
      '<div style="background:#F0FDFA;padding:14px;border-right:4px solid #0F766E;margin-bottom:10px"><strong>أحمد (5 سنوات) — لدغة سين:</strong> النطق متأثر، بيتكسف يتكلم في الفصل، الأم متعاونة والمدرسة مش متعاونة. الخطة: نطق + شغل مع المدرسة + هدف "يتكلم في الفصل بثقة".</div>' +
      '<div style="background:#F0FDFA;padding:14px;border-right:4px solid #0F766E;margin-bottom:10px"><strong>يوسف (4 سنوات) — تأخر لغوي:</strong> إشارات بدل كلام، بيلعب لوحده، تفاعل لغوي قليل في البيت. الخطة: تدريب الأهل على التسمية المتكررة + هدف "يطلب حاجة بكلمة".</div>' +
      '<div style="background:#F0FDFA;padding:14px;border-right:4px solid #0F766E"><strong>سارة (7 سنوات) — طلاقة:</strong> تكرار وإطالة، بتتجنب الكلام، الأهل بيصحّحوا كلامها كتير. الخطة: تعلّم الأهل ما يقاطعوش كلامها + هدف "تشارك في الفصل مرة أسبوعياً".</div>';
  }
  function renderParentGuide() {
    return '<h2>⏰ قاعدة الـ 10 دقائق</h2><p>مش محتاجين ساعة. 10 دقائق يومياً بتركيز كامل، في وقت الطفل فيه مبسوط ومش تعبان.</p>' +
      '<h2>📅 خطة أسبوعية</h2><table style="width:100%;border-collapse:collapse"><tr><th>اليوم</th><th>النشاط</th></tr>' +
      [['السبت','لعب حر + تسمية الأشياء'],['الأحد','تدريب الكلمة المستهدفة'],['الاثنين','قراءة قصة + أسئلة بسيطة'],['الثلاثاء','تكرار الكلمة في مواقف جديدة'],['الأربعاء','لعب أدوار'],['الخميس','مراجعة كلمات الأسبوع'],['الجمعة','راحة']]
        .map(function (r) { return '<tr><td style="padding:6px;border-bottom:1px solid #e2e8f0">' + r[0] + '</td><td style="padding:6px;border-bottom:1px solid #e2e8f0">' + r[1] + '</td></tr>'; }).join('') + '</table>' +
      '<h2>🚫 5 أخطاء شائعة</h2><ul><li>متقولوش "غلط" — قولوا الكلمة الصح بلطف.</li><li>متضغطوش عليه لو رفض.</li><li>متعملوش امتحان — خليها لعبة.</li><li>متصلحوش كل كلامه — ركّزوا على الهدف الحالي.</li><li>متقارنوش طفلكم بغيره — قارنوه بنفسه من شهر فات.</li></ul>' +
      '<h2>❓ أسئلة متكررة</h2><p><strong>مش عايز يتدرب؟</strong> خليها لعبة وصندوق كنز.</p><p><strong>بيتكسف قدام الناس؟</strong> ابدأ في البيت لوحده، وبعدين مع فرد واحد، وبعدين في مواقف صغيرة.</p>' +
      '<p><strong>بينسى الكلمات؟</strong> طبيعي في الأول — التكرار اليومي بيثبّت.</p><p><strong>إمتى نراجع الأخصائي؟</strong> لو بعد 3-4 أسابيع منتظمة مفيش تحسن.</p>' +
      '<blockquote>الطفل بيحس بمشاعركم. استمتعوا بالوقت ده — كل محاولة صغيرة خطوة كبيرة.</blockquote>';
  }

  var RENDER = {
    book: renderBook, words: renderWords, pairs: renderPairs, scenarios: renderScenarios,
    stories: renderStories, soap: renderSOAP, assessment: renderAssessment,
    icf: renderICF, parent_guide: renderParentGuide
  };

  /* ---------------- modal ---------------- */
  function openLibraryHub(id) {
    var modal = document.getElementById('library-hub-modal');
    if (!modal) { toast('نافذة المكتبة غير موجودة', 'error'); return; }
    modal.classList.add('active');
    contentTab(id || 'book');
  }
  function closeLibraryHub() { var m = document.getElementById('library-hub-modal'); if (m) m.classList.remove('active'); }
  function contentTab(id) {
    if (!RENDER[id]) return;
    current = id;
    var tabs = document.getElementById('library-hub-tabs');
    if (tabs) tabs.innerHTML = FILES.map(function (f) {
      return '<button class="btn btn-sm ' + (f.id === id ? 'btn-primary' : 'btn-outline') + '" data-onclick="contentTab(\'' + f.id + '\')">' + f.icon + ' ' + E(f.title.split('—')[0].trim()) + '</button>';
    }).join('');
    var body = document.getElementById('library-hub-body');
    if (!body) return;
    var f = FILES.filter(function (x) { return x.id === id; })[0];
    try {
      body.innerHTML = '<div style="background:#f8fafc;border-right:4px solid #0F766E;padding:10px;border-radius:8px;margin-bottom:12px">' +
        '<div style="font-weight:800">' + f.icon + ' ' + E(f.title) + '</div><div style="font-size:0.78rem;color:var(--text-muted)">' + E(f.desc) + '</div></div>' +
        RENDER[id]();
    } catch (e) {
      body.innerHTML = '<div style="color:var(--danger)">⚠️ تعذر عرض الملف: ' + E(e.message) + '</div>';
    }
  }
  async function downloadContentPDF() {
    if (typeof html2pdf === 'undefined') { toast('مكتبة PDF غير محمّلة', 'error'); return; }
    var body = document.getElementById('library-hub-body');
    if (!body) return;
    var f = FILES.filter(function (x) { return x.id === current; })[0];
    var wrap = document.createElement('div');
    wrap.style.cssText = 'padding:22px;font-family:Cairo,Tajawal,sans-serif;direction:rtl;background:#fff;color:#1E293B;width:190mm';
    wrap.innerHTML = '<div style="text-align:center;border-bottom:3px solid #0F766E;padding-bottom:10px;margin-bottom:16px"><h1 style="color:#0F766E">' + f.icon + ' ' + E(f.title) + '</h1><p style="color:#64748B">مكتبة رفيق — rafeeq.app</p></div>' + body.innerHTML +
      '<p style="font-size:0.75rem;color:#64748b;border-top:1px solid #e2e8f0;margin-top:16px;padding-top:8px">مادة تعليمية/سريرية مساندة — مش بديل عن تقييم متخصص.</p>';
    document.body.appendChild(wrap);
    try {
      await html2pdf().set({ margin: 10, filename: 'Rafeeq_' + current + '_' + Date.now() + '.pdf', html2canvas: { scale: 2, useCORS: true }, jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } }).from(wrap).save();
      toast('✅ تم تحميل الملف', 'success');
    } catch (e) { toast('تعذر التحميل: ' + e.message, 'error'); }
    finally { document.body.removeChild(wrap); }
  }

  window.openLibraryHub = openLibraryHub;
  window.closeLibraryHub = closeLibraryHub;
  window.contentTab = contentTab;
  window.downloadContentPDF = downloadContentPDF;
  window.RAFEEQ_CONTENT = FILES;
})();
