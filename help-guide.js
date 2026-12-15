/* help-guide.js — زر «؟» على كل شاشة + دليل المركز.
   نص ثابت مكتوب هنا. مفيش أي نداء شبكة ولا موديل. */
(function () {
  'use strict';
  var GUIDES = {
    home: { t: 'الشاشة الرئيسية', b: 'هنا بتشوف خطة اليوم وأطفالك. «ابدأ» جنب أي طفل يفتح جلسة جديدة. الكارت اللي فوق بيوري أقرب جلسة جاية. لو قائمة الأطفال ظهرت فيها رسالة حمرا، معناها النت قطع — الملفات على السيرفر ما اتمسحتش، دوس «حاول تاني».' },
    session: { t: 'شاشة الجلسة', b: 'بتختار الطفل والصوت والمستوى، وبعدين تسجّل كل محاولة: «مستقل» أو مستوى التلميح اللي الطفل احتاجه. زر «طابق النص» بيعمل مطابقة تقريبية بين اللي اتعرّف عليه والكلمة — مش تقييم نطق، والقرار ليك. «ملاحظات سريرية» تحت، وبتتحفظ مع الجلسة.' },
    library: { t: 'المكتبة', b: 'صور الكلمات والأصوات اللي بتستخدمها في الجلسات. الصورة بتظهر على شاشة الجلسة، مش هنا.' },
    tools: { t: 'الأدوات', b: 'أدوات مساعدة للأخصائي: تقييم أولي، خطط، إحالات، وحسابات وصفية. كلها أدوات مساعدة ومش بديل عن التقييم الطبي.' },
    sections: { t: 'الأقسام', b: 'أقسام المحتوى: أهداف، أنشطة، ومواد تدريب. بتفتح القسم اللي محتاجه وترجع للجلسة.' },
    more: { t: 'المزيد', b: 'الإعدادات والنسخ الاحتياطي وبوابة الأهل والأمان. من هنا كمان بتغيّر كلمة المرور وتصدّر بياناتك.' },
    report: { t: 'تقرير الجلسة', b: 'التقرير مقسوم S/O/A/P. الأرقام اللي في الجدول جايه من الجلسة نفسها. «أنواع الأخطاء» بتظهر بس لو سجّلت نوع الخطأ وقت المحاولة. راجع المسودة قبل الطباعة، والتوقيع في الآخر.' },
    progress: { t: 'التقدم', b: 'نسبة النجاح والاستقلال عبر الجلسات، وحالة الإتقان. الإتقان بيتحسب بجلستين في يومين مختلفين بنسبة ٨٠٪ على الأقل، وكل جلسة ١٠ محاولات على الأقل — غير كده بيتكتب «محتاج جلسة تانية».' },
    parent: { t: 'بوابة الأهل', b: 'لينك وكود لولي الأمر يشوف آخر الجلسات والواجب المنزلي. الكود بيتغيّر لما تدوس «تغيير الكود»، ومش بيتغيّر لوحده. بعد ٥ محاولات غلط البوابة بتتقفل ١٥ دقيقة.' },
    admin: { t: 'لوحة الأدمن', b: 'بتظهر للأدمن بس، والقرار من السيرفر مش من المتصفح. فيها الأخصائيين وحالة الاشتراك وطلبات الدفع.' },
    default: { t: 'مساعدة', b: 'اختار أي شاشة وزر «؟» هيشرحها. لو محتاج حاجة مش موجودة هنا، ده مش عيب في جهازك — التطبيق بيقول اللي بيعمله بس.' }
  };
  var current = 'default';

  function viewNow() {
    try {
      if (document.getElementById('parent-screen') && document.getElementById('parent-screen').classList.contains('active')) return 'parent';
      if (document.getElementById('admin-dashboard-modal') && document.getElementById('admin-dashboard-modal').classList.contains('active')) return 'admin';
      var vis = document.querySelector('.view-section:not(.hidden)');
      if (vis && vis.id) {
        var id = vis.id.replace('view-', '');
        if (GUIDES[id]) return id;
      }
      var act = document.querySelector('.screen.active');
      if (act && act.id === 'parent-screen') return 'parent';
    } catch (e) {}
    return 'home';
  }

  function ensureButton() {
    if (document.getElementById('help-fab')) return;
    var b = document.createElement('button');
    b.id = 'help-fab';
    b.type = 'button';
    b.setAttribute('aria-label', 'مساعدة عن الشاشة دي');
    b.innerHTML = '<i class="fa-solid fa-circle-question"></i>';
    b.style.cssText = 'position:fixed;bottom:calc(74px + env(safe-area-inset-bottom,0px));left:12px;width:38px;height:38px;border-radius:50%;border:1px solid var(--line,#e2e8f0);background:#fff;color:#0F766E;font-size:1rem;display:flex;align-items:center;justify-content:center;box-shadow:0 6px 18px -10px rgba(16,33,46,.6);z-index:39;cursor:pointer';
    b.addEventListener('click', function () { openHelp(); });
    document.body.appendChild(b);
    syncVisibility();
  }

  // مش بيتغطى على شاشة الجلسة ولا على مودال مفتوح — الكارت والتحكم أهم
  function syncVisibility() {
    var b = document.getElementById('help-fab');
    if (!b) return;
    var hide = false;
    try {
      var sess = document.getElementById('view-session');
      if (sess && !sess.classList.contains('hidden')) hide = true;
      if (document.getElementById('clinic-mode-screen') && !document.getElementById('clinic-mode-screen').classList.contains('hidden')) hide = true;
      if (document.querySelector('.modal-overlay.active')) hide = true;
    } catch (e) {}
    b.style.display = hide ? 'none' : 'flex';
  }

  function openHelp(key) {
    current = key || viewNow();
    var g = GUIDES[current] || GUIDES.default;
    var old = document.getElementById('help-sheet');
    if (old) old.remove();
    var wrap = document.createElement('div');
    wrap.id = 'help-sheet';
    wrap.className = 'modal-overlay active';
    wrap.style.zIndex = '10060';
    wrap.innerHTML = '<div class="modal-content" style="max-width:420px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h3 style="margin:0"><i class="fa-solid fa-circle-question" style="color:#0F766E"></i> ' + g.t + '</h3>' +
      '<button type="button" data-help-close="1" style="background:#f1f5f9;border:none;border-radius:8px;padding:6px 11px;font-family:inherit;font-weight:800;cursor:pointer">✕</button></div>' +
      '<p style="font-size:.88rem;line-height:1.95;margin:0 0 10px">' + g.b + '</p>' +
      '<p style="font-size:.72rem;color:var(--text-muted,#64748b);margin:0">الشرح ثابت ومكتوب جوه التطبيق — مفيش أي ذكاء اصطناعي ولا اتصال بالسيرفر علشان يطلع.</p>' +
      '</div>';
    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || (e.target.closest && e.target.closest('[data-help-close]'))) wrap.remove();
    });
    document.body.appendChild(wrap);
    if (window.cspBridge) { try { window.cspBridge.scan(wrap); } catch (e) {} }
    if (typeof sweepArabicDigits === 'function') { try { sweepArabicDigits(wrap); } catch (e) {} }
    syncVisibility();
  }
  function closeHelp() { var s = document.getElementById('help-sheet'); if (s) s.remove(); syncVisibility(); }

  window.openHelp = openHelp;
  window.closeHelp = closeHelp;
  window.openHelpGuide = function () { openHelp('default'); };

  function boot() {
    ensureButton();
    ['click', 'keyup', 'touchend'].forEach(function (ev) {
      document.addEventListener(ev, function () { setTimeout(syncVisibility, 60); }, true);
    });
    try {
      var mo = new MutationObserver(function () { setTimeout(syncVisibility, 30); });
      mo.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
