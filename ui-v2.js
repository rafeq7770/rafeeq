/* ============================================================
   ui-v2.js — رفيق · طبقة الواجهة الجديدة (إضافية، مش إعادة كتابة)
   - الرئيسية بقت شاشة "إيه اللي عليّا النهاردة": تحية + الجلسة الجاية
     + خطة اليوم + الأطفال، والتقدم تحتهم.
   - كروت الأطفال بشكل موحّد، وصورة رمزية محلية (مفيش أي طلب خارجي باسم الطفل).
   - مودال واحد في المرة.
   كل الدوال الأصلية زي ما هي؛ إحنا بنلفّها مش بنغيّرها.
   ============================================================ */
(function () {
  'use strict';

  var HOME_PLAN_ASKED = false;

  /* الكود الأصلي بيعرّف kids / sessions / currentDailyPlan / currentUser بـ let
     على مستوى السكربت، فمش على window. بنقراهم من النطاق العام مباشرة. */
  function kidsList() { try { return kids || []; } catch (e) { return []; } }
  function planData() { try { return currentDailyPlan || null; } catch (e) { return null; } }
  function currentUserObj() { try { return currentUser || null; } catch (e) { return null; } }
  function profileObj() { try { return userProfile || null; } catch (e) { return null; } }
  function hierarchy() { try { return HIERARCHY || []; } catch (e) { return []; } }

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function num(v) { return '<span class="num">' + esc(v) + '</span>'; }

  /* ---------- أفاتار محلي بالحرف الأول ---------- */
  var AV_COLORS = [
    ['#0F766E', '#14B8A6'], ['#1D4ED8', '#3B82F6'], ['#7C3AED', '#A78BFA'],
    ['#B45309', '#F59E0B'], ['#BE185D', '#EC4899'], ['#047857', '#10B981'],
    ['#0E7490', '#06B6D4'], ['#4338CA', '#6366F1']
  ];
  function avatarHTML(name, size) {
    var n = String(name || '؟').trim();
    var ch = n ? n.charAt(0) : '؟';
    var h = 0, i;
    for (i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 9973;
    var pair = AV_COLORS[h % AV_COLORS.length];
    var s = size || 46;
    return '<div class="avatar" aria-hidden="true" style="background:linear-gradient(135deg,' + pair[0] + ',' + pair[1] + ');width:' + s + 'px;height:' + s + 'px">' + esc(ch) + '</div>';
  }
  // بديل محلي لدالة الأفاتار القديمة (كانت بتنادي api.dicebear.com باسم الطفل)
  window.getKidAvatarLocal = avatarHTML;

  /* ---------- التاريخ ---------- */
  function todayLabel() {
    try {
      return new Date().toLocaleDateString('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' });
    } catch (e) { return ''; }
  }
  function greetingWord() {
    var h = new Date().getHours();
    if (h < 12) return 'صباح الخير';
    if (h < 17) return 'مساء الخير';
    return 'مساء الخير';
  }
  function displayName() {
    var u = currentUserObj(), p = profileObj();
    var raw = (u && u.user_metadata && u.user_metadata.name) || (p && p.name) || '';
    return String(raw).replace(/\(.*?\)/g, '').replace(/\s+/g, ' ').trim();
  }
  function roleLabel() {
    var u = currentUserObj();
    var raw = (u && u.user_metadata && u.user_metadata.name) || '';
    var m = String(raw).match(/\(([^)]+)\)/);
    if (m) return m[1].trim();
    var role = (profileObj() || {}).role;
    return { therapist: 'أخصائي تخاطب', clinic_admin: 'مدير مركز', super_admin: 'مسؤول النظام' }[role] || '';
  }

  /* ---------- كروت الأطفال ---------- */
  window.renderKidsList = function renderKidsList() {
    var box = el('kids-list-container');
    if (!box) return;
    var list = kidsList().slice();
    if (!list.length && typeof window.kidsLoadError === 'string' && window.kidsLoadError) {
      // التحميل فشل — مش معناها إن مفيش أطفال. لازم الأخصائي يعرف يفرّق.
      box.innerHTML = '<div class="card" style="border-right:4px solid var(--danger);background:#fef2f2;padding:1rem;text-align:right">' +
        '<div style="font-weight:800;color:#991b1b;margin-bottom:6px"><i class="fa-solid fa-triangle-exclamation"></i> تعذر تحميل قائمة الأطفال</div>' +
        '<p style="font-size:.82rem;color:#7f1d1d;margin:0 0 10px;line-height:1.8">النت قطع أو السيرفر ما ردّش. ملفات الأطفال على السيرفر ما اتمسحتش — متعملش ملفات جديدة، جرّب تاني الأول.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="retryLoadKids()"><i class="fa-solid fa-rotate-right"></i> حاول تاني</button></div>';
      return;
    }
    if (!list.length) {
      box.innerHTML = '<div class="empty-state"><i class="fa-solid fa-child-reaching"></i>' +
        '<p>لسه مفيش أطفال. أضف أول طفل عشان تبدأ جلسة.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="openModal(\'add-kid-modal\')"><i class="fa-solid fa-plus"></i> إضافة طفل</button></div>';
      return;
    }
    box.innerHTML = list.map(function (k) {
      var acc = Math.round(Number(k.avgAccuracy) || 0);
      var sess = Number(k.totalSessions) || 0;
      var accTag = acc ? '<span class="tag">صح مستقل ' + num(acc + '%') + '</span>' : '<span class="tag muted">لسه من غير جلسات</span>';
      var sessTag = sess ? '<span class="tag muted">' + num(sessionsAr(sess)) + '</span>' : '';
      return '<div class="kid-card">' +
        '<div data-onclick="selectKidForSession(\'' + esc(k.id) + '\')">' + avatarHTML(k.name) + '</div>' +
        '<div class="kid-body" data-onclick="selectKidForSession(\'' + esc(k.id) + '\')">' +
          '<div class="kid-name">' + esc(k.name) + '</div>' +
          '<div class="kid-meta">' + num(k.age || 0) + ' سنوات · ' + esc(k.diagnosis || 'بدون تشخيص') + '</div>' +
          '<div class="kid-tags">' + accTag + sessTag + '</div>' +
        '</div>' +
        '<div class="kid-actions">' +
          '<button data-onclick="event.stopPropagation();openKidHistory(\'' + esc(k.id) + '\')" aria-label="سجل ' + esc(k.name) + '" title="السجل"><i class="fa-solid fa-clock-rotate-left"></i></button>' +
          '<button data-onclick="event.stopPropagation();openProgressReport(\'' + esc(k.id) + '\')" aria-label="تقدم ' + esc(k.name) + '" title="التقدم"><i class="fa-solid fa-chart-line"></i></button>' +
          '<button data-onclick="event.stopPropagation();shareParentLink(\'' + esc(k.id) + '\')" aria-label="مشاركة بوابة الأهل" title="مشاركة"><i class="fa-solid fa-share-nodes"></i></button>' +
          '<button data-onclick="event.stopPropagation();openConsentPrint(\'' + esc(k.id) + '\')" aria-label="موافقة ولي الأمر" title="موافقة ولي الأمر"><i class="fa-solid fa-file-signature"></i></button>' +
          '<button data-onclick="event.stopPropagation();openChildFileExport(\'' + esc(k.id) + '\')" aria-label="ملف الطفل" title="ملف الطفل"><i class="fa-solid fa-file-export"></i></button>' +
          '<button data-onclick="event.stopPropagation();deleteKidFile(\'' + esc(k.id) + '\')" aria-label="حذف ملف ' + esc(k.name) + '" title="حذف الملف" style="color:#B91C1C"><i class="fa-solid fa-trash"></i></button>' +
        '</div>' +
      '</div>';
    }).join('');
  };

  /* ---------- الرئيسية ---------- */
  function planItems() {
    var p = planData();
    return (p && p.daily_plan_items ? p.daily_plan_items : []).slice().sort(function (a, b) {
      return String(a.scheduled_time || '').localeCompare(String(b.scheduled_time || ''));
    });
  }
  function levelLabel(key) {
    try {
      var h = hierarchy().find(function (x) { return x.key === key; });
      return h ? h.label : '';
    } catch (e) { return ''; }
  }

  window.startNextFromHome = function startNextFromHome() {
    var items = planItems();
    var next = items.filter(function (i) { return i.status === 'pending'; })[0];
    if (next && typeof window.startSessionFromPlan === 'function') return window.startSessionFromPlan(next.id);
    if (items.length) {
      if (typeof showToast === 'function') showToast('جلسات النهاردة كلها خلصت', 'success');
      return;
    }
    if (typeof navigateTo === 'function') navigateTo('session');
  };

  function renderHomeToday() {
    if (!el('view-home')) return;

    // التحية
    var g = el('user-greeting');
    var nm = displayName();
    if (g) g.innerHTML = esc(greetingWord()) + (nm ? '، ' + esc(nm) : '') + ' ' + (typeof uiEmoji === 'function' ? uiEmoji('👋','wave',20) : '');

    var items = planItems();
    var pending = items.filter(function (i) { return i.status === 'pending'; });
    var done = items.filter(function (i) { return i.status === 'completed'; });

    // سطر تحت التحية: التاريخ + عدد جلسات النهاردة
    var sub = el('home-today-line');
    if (sub) {
      var bits = [todayLabel()];
      if (items.length) {
        var n = items.length;
        bits.push(num(n) + (n === 1 ? ' جلسة النهاردة' : n === 2 ? ' جلستان النهاردة' : ' جلسات النهاردة'));
      } else bits.push('مفيش جلسات في الخطة');
      sub.innerHTML = bits.join('<span class="dot">•</span>');
    }

    // الفعل الأساسي: الجلسة الجاية
    var cta = el('daily-plan-cta');
    var title = el('cta-next-title');
    var text = el('daily-plan-cta-text');
    var startBtn = el('cta-start-btn');
    var timeChip = el('cta-next-time');
    if (title && text) {
      if (pending.length) {
        var nx = pending[0];
        title.textContent = nx.child_name || 'الجلسة الجاية';
        if (timeChip) { timeChip.textContent = nx.scheduled_time || ''; timeChip.style.visibility = nx.scheduled_time ? 'visible' : 'hidden'; }
        var bits = [];
        if (nx.target_sound) bits.push('/' + nx.target_sound + '/');
        var lv = levelLabel(nx.target_level);
        if (lv) bits.push(lv);
        text.textContent = bits.join(' · ') || 'جلسة تدريب';
        if (startBtn) { startBtn.textContent = 'ابدأ'; startBtn.classList.remove('hidden'); }
      } else if (items.length) {
        title.textContent = 'خطة النهاردة خلصت';
        text.innerHTML = num(done.length) + ' من ' + num(items.length) + ' ' + sessionsAr(items.length).replace(/^[\d٠-٩]+\s*/,'');
        if (timeChip) timeChip.style.visibility = 'hidden';
        if (startBtn) startBtn.textContent = 'جلسة جديدة';
      } else {
        title.textContent = 'لسه مفيش خطة للنهاردة';
        text.textContent = 'اضغط تجهّز جلسات اليوم';
        if (timeChip) timeChip.style.visibility = 'hidden';
        if (startBtn) startBtn.textContent = 'ابدأ';
      }
      if (cta) cta.style.display = ((profileObj() || {}).role === 'super_admin') ? 'none' : 'flex';
    }

    // قائمة خطة اليوم
    var box = el('home-today');
    if (box) {
      if (!items.length) {
        box.innerHTML = '<div class="empty-state"><i class="fa-regular fa-calendar"></i>' +
          '<p>مفيش جلسات في خطة النهاردة</p>' +
          '<button class="btn btn-outline btn-sm" data-onclick="openAddPlanItem()"><i class="fa-solid fa-plus"></i> إضافة جلسة للخطة</button></div>';
      } else {
        box.innerHTML = items.slice(0, 5).map(function (it) {
          var isDone = it.status === 'completed';
          var acc = (it.accuracy_pct === 0 || it.accuracy_pct) ? num(Math.round(it.accuracy_pct) + '%') : '';
          var status = isDone
            ? '<span class="today-status done"><i class="fa-solid fa-check"></i> ' + (acc ? 'صح مستقل ' + acc : 'خلصت') + '</span>'
            : '<button class="today-start" data-onclick="startSessionFromPlan(\'' + esc(it.id) + '\')">ابدأ</button>';
          var snd = it.target_sound ? '/' + it.target_sound + '/' : '';
          var lvl = levelLabel(it.target_level);
          var meta = [snd, lvl].filter(Boolean).join(' · ');
          return '<div class="today-row' + (isDone ? ' is-done' : '') + '">' +
            '<span class="today-time">' + esc(it.scheduled_time || '—') + '</span>' +
            '<div class="today-main"><b>' + esc(it.child_name || '—') + '</b><span>' + esc(meta || 'جلسة') + '</span></div>' +
            status + '</div>';
        }).join('') + (items.length > 5 ? '<button class="btn btn-ghost btn-sm" data-onclick="navigateTo(\'daily-plan\')">و' + num(items.length - 5) + ' كمان في الخطة</button>' : '');
      }
    }

    // عدّاد الأطفال في كارت التقدم
    var sk = el('stat-kids');
    if (sk) sk.textContent = kidsList().length;

    // خطة اليوم مش محمّلة؟ نجيبها مرة واحدة (نفس النداء اللي بتعمله شاشة الخطة)
    if (!planData() && !HOME_PLAN_ASKED && currentUserObj() && kidsList().length && typeof window.loadDailyPlan === 'function') {
      HOME_PLAN_ASKED = true;
      try { window.loadDailyPlan(); } catch (e) { /* offline / demo */ }
    }
  }
  window.renderHomeToday = renderHomeToday;

  /* ---------- لف الدوال الأصلية ---------- */
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__uiV2) return;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) { /* الواجهة ما تكسرش التطبيق */ }
      return r;
    };
    fn.__uiV2 = true;
    fn.__orig = orig;
    window[name] = fn;
  }

  wrap('updateUI', function () { renderHomeToday(); });
  wrap('navigateTo', function (v) { if (v === 'home') renderHomeToday(); });
  wrap('renderDailyPlan', function () { renderHomeToday(); });
  wrap('loadDailyPlan', function () { setTimeout(renderHomeToday, 0); });

  /* ---------- مودال واحد في المرة ---------- */
  // بنسجّل آخر ضغطة: لو جاية من جوه مودال مفتوح، يبقى ده فتح متداخل مش تراكب.
  var clickInsideModal = false;
  document.addEventListener('pointerdown', function (e) {
    clickInsideModal = !!(e.target && e.target.closest && e.target.closest('.modal-overlay'));
  }, true);

  var origOpen = window.openModal;
  if (typeof origOpen === 'function' && !origOpen.__uiV2Modal) {
    var openOnce = function (id) {
      var nested = clickInsideModal;
      clickInsideModal = false;
      if (!nested) {
        document.querySelectorAll('.modal-overlay.active').forEach(function (m) {
          if (m.id !== id) m.classList.remove('active');
        });
      }
      return origOpen.call(window, id);
    };
    openOnce.__uiV2Modal = true;
    window.openModal = openOnce;
  }

  /* ---------- الضغط على الخلفية يقفل المودال (ما عدا إخلاء المسؤولية) ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.classList || !t.classList.contains('modal-overlay')) return;
    if (t.id === 'disclaimer-modal') return;
    if (!t.classList.contains('active')) return;
    t.classList.remove('active');
  }, false);

  /* ---------- التوسات: 3 بالكتير عشان ما يغطوش الهيدر ---------- */
  var origToast = window.showToast;
  if (typeof origToast === 'function' && !origToast.__uiV2) {
    var toastCap = function () {
      var r = origToast.apply(this, arguments);
      try {
        var c = document.getElementById('toast-container');
        if (c) {
          var all = c.querySelectorAll('.toast');
          for (var i = 0; i < all.length - 3; i++) all[i].remove();
        }
      } catch (e) {}
      return r;
    };
    toastCap.__uiV2 = true;
    window.showToast = toastCap;
  }

  /* ---------- أول رسم ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    try { renderHomeToday(); } catch (e) {}
  });
})();


/* ============================================================
   ui-v2.js · المرحلة الثانية
   - كارت الطفل: أرقامه في سطر واحد مقروء + أفعال مسمّاة.
   - سجل الطفل وتقدمه: شاشة كاملة بدل كارت واحد.
   - هيكل الجلسة: يتظبّط على ارتفاع الشاشة عشان سطح التلميحات يبان
     من غير سكرول، وعدّاد المحاولة يتحرك مع كل محاولة.
   كل الدوال الأصلية زي ما هي؛ إحنا بنلفّها أو بنعيد رسمها بالداتا نفسها.
   ============================================================ */
(function () {
  'use strict';

  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sessionsList() { try { return sessions || []; } catch (e) { return []; } }
  function kidsArr() { try { return kids || []; } catch (e) { return []; } }
  function avatar(name, size) {
    if (typeof window.getKidAvatarLocal === 'function') return window.getKidAvatarLocal(name, size || 44);
    return '';
  }
  function pctOf(s) {
    var n = (s.independent_count || s.correct_count || 0);
    var t = Math.max(1, s.total_attempts || 0);
    return Math.round(n / t * 100);
  }
  function accOf(s) {
    if (s.accuracy_percentage || s.accuracy_percentage === 0) return Math.round(Number(s.accuracy_percentage));
    return pctOf(s);
  }
  function num(v) { return '<span class="num">' + esc(v) + '</span>'; }
  function dayLabel(iso) {
    if (!iso) return '—';
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' });
    } catch (e) { return '—'; }
  }
  function fullDate(iso) {
    if (!iso) return '—';
    try {
      var d = new Date(iso);
      return d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return '—'; }
  }
  function tone(p) { return p >= 80 ? 'var(--secondary)' : p >= 50 ? 'var(--accent)' : 'var(--danger)'; }
  function levelLabelOf(key) {
    try {
      var h = (HIERARCHY || []).find(function (x) { return x.key === key; });
      return h ? h.label : '';
    } catch (e) { return ''; }
  }

  /* ---------- كارت الطفل ---------- */
  window.renderKidsList = function renderKidsList() {
    var box = el('kids-list-container');
    if (!box) return;
    var list = kidsArr().slice();
    if (!list.length && typeof window.kidsLoadError === 'string' && window.kidsLoadError) {
      // التحميل فشل — مش معناها إن مفيش أطفال. لازم الأخصائي يعرف يفرّق.
      box.innerHTML = '<div class="card" style="border-right:4px solid var(--danger);background:#fef2f2;padding:1rem;text-align:right">' +
        '<div style="font-weight:800;color:#991b1b;margin-bottom:6px"><i class="fa-solid fa-triangle-exclamation"></i> تعذر تحميل قائمة الأطفال</div>' +
        '<p style="font-size:.82rem;color:#7f1d1d;margin:0 0 10px;line-height:1.8">النت قطع أو السيرفر ما ردّش. ملفات الأطفال على السيرفر ما اتمسحتش — متعملش ملفات جديدة، جرّب تاني الأول.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="retryLoadKids()"><i class="fa-solid fa-rotate-right"></i> حاول تاني</button></div>';
      return;
    }
    if (!list.length) {
      box.innerHTML = '<div class="empty-state"><i class="fa-solid fa-child-reaching"></i>' +
        '<p>لسه مفيش أطفال. أضف أول طفل عشان تبدأ جلسة.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="openModal(\'add-kid-modal\')"><i class="fa-solid fa-plus"></i> إضافة طفل</button></div>';
      return;
    }
    var all = sessionsList();
    box.innerHTML = list.map(function (k) {
      var ks = all.filter(function (s) { return s.child_id === k.id; });
      var acc = Math.round(Number(k.avgAccuracy) || 0);
      if (!acc && ks.length) {
        acc = Math.round(ks.reduce(function (a, s) { return a + pctOf(s); }, 0) / ks.length);
      }
      var sess = Number(k.totalSessions) || ks.length;
      var last = ks.length && ks[0].created_at ? dayLabel(ks[0].created_at) : '';
      var meta = [];
      if (k.age) meta.push(num(k.age) + ' سنوات');
      meta.push(esc(k.diagnosis || 'بدون تشخيص'));
      if (last) meta.push('آخر جلسة ' + num(last));
      return '<div class="kid-card">' +
        '<div data-onclick="selectKidForSession(\'' + esc(k.id) + '\')">' + avatar(k.name, 44) + '</div>' +
        '<div class="kid-body" data-onclick="selectKidForSession(\'' + esc(k.id) + '\')">' +
          '<div class="kid-name">' + esc(k.name) + '</div>' +
          '<div class="kid-meta">' + meta.join(' · ') + '</div>' +
        '</div>' +
        '<div class="kid-stats">' +
          '<span class="kid-num">صح مستقل ' + num(acc + '%') + '</span>' +
          '<div class="kid-bar"><i style="width:' + Math.max(2, Math.min(100, acc)) + '%"></i></div>' +
          '<span class="kid-num">' + num(sessionsAr(sess)) + '</span>' +
        '</div>' +
        '<div class="kid-actions">' +
          '<button data-onclick="event.stopPropagation();openKidHistory(\'' + esc(k.id) + '\')" aria-label="سجل ' + esc(k.name) + '"><i class="fa-solid fa-clock-rotate-left"></i> السجل</button>' +
          '<button data-onclick="event.stopPropagation();openProgressReport(\'' + esc(k.id) + '\')" aria-label="تقدم ' + esc(k.name) + '"><i class="fa-solid fa-chart-line"></i> التقدم</button>' +
          '<button data-onclick="event.stopPropagation();shareParentLink(\'' + esc(k.id) + '\')" aria-label="مشاركة بوابة الأهل"><i class="fa-solid fa-share-nodes"></i> مشاركة</button>' +
        '</div>' +
      '</div>';
    }).join('');
  };

  /* ---------- ملخص الطفل (يُستخدم في السجل والتقدم) ---------- */
  function kidSummary(kid, ks, stats) {
    var acc = ks.length ? Math.round(ks.reduce(function (a, s) { return a + pctOf(s); }, 0) / ks.length) : 0;
    var best = ks.length ? Math.max.apply(null, ks.map(pctOf)) : 0;
    var last = ks.length && ks[0].created_at ? dayLabel(ks[0].created_at) : '—';
    return '<div class="dt-top">' + avatar(kid.name, 46) +
        '<div class="dt-who">' +
          '<div class="dt-name">' + esc(kid.name) + '</div>' +
          '<div class="dt-meta">' + num(kid.age || 0) + ' سنوات · ' + esc(kid.diagnosis || 'بدون تشخيص') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="dt-stats">' +
        '<div class="dt-stat"><b>' + num(ks.length) + '</b><span>جلسة</span></div>' +
        '<div class="dt-stat"><b>' + num(acc + '%') + '</b><span>متوسط الصح المستقل</span></div>' +
        '<div class="dt-stat"><b>' + num(best + '%') + '</b><span>أفضل جلسة</span></div>' +
      '</div>' +
      (last !== '—' ? '<div class="dt-meta" style="margin-top:8px">آخر جلسة ' + num(last) + '</div>' : '');
  }

  /* ---------- سجل الجلسات ---------- */
  window.renderHistory = function renderHistory(id) {
    var c = el('history-list');
    if (!c) return;
    var all = sessionsList();
    var f = id ? all.filter(function (s) { return s.child_id === id; }) : all;
    var sum = el('history-summary');
    var kid = id ? kidsArr().find(function (k) { return k.id === id; }) : null;
    if (sum) sum.innerHTML = kid ? kidSummary(kid, f) : '';

    if (!f.length) {
      c.innerHTML = '<div class="empty-state"><i class="fa-regular fa-folder-open"></i>' +
        '<p style="font-weight:800;margin:0 0 .2rem">لسه مفيش جلسات مسجّلة.</p>' +
        '<p style="font-size:.82rem;margin:0 0 .6rem">أول جلسة هتظهر هنا بكل تفاصيلها.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="navigateTo(\'session\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';
      return;
    }
    c.innerHTML = f.map(function (s) {
      var p = pctOf(s);
      var target = [];
      if (s.target_sound) target.push('/' + esc(s.target_sound) + '/');
      var lvl = levelLabelOf(s.target_position);
      if (lvl) target.push(esc(lvl));
      var bits = [];
      if (s.total_attempts) bits.push(num(s.total_attempts) + ' محاولة');
      if (s.prompted_count || s.prompted_count === 0) bits.push(num(s.prompted_count) + ' بتلميح');
      if (s.actual_duration_sec) bits.push(num(Math.max(1, Math.round(s.actual_duration_sec / 60))) + ' د');
      var d = s.created_at ? new Date(s.created_at) : null;
      var day = d ? d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric' }) : '—';
      var mon = d ? d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' }) : '';
      return '<div class="hist-row">' +
        '<div class="hist-date"><b>' + esc(day) + '</b><span>' + esc(mon) + '</span></div>' +
        '<div class="hist-main">' +
          '<div class="hist-target">' + (target.join(' · ') || 'جلسة') + '</div>' +
          '<div class="hist-sub">' + bits.join('<span>·</span>') + '</div>' +
          '<div class="hist-bar"><i style="width:' + Math.max(2, p) + '%;background:' + tone(p) + '"></i></div>' +
        '</div>' +
        '<div class="hist-score"><b style="color:' + tone(p) + '">' + num(p + '%') + '</b></div>' +
      '</div>';
    }).join('');
  };

  /* ---------- تقرير التقدم ---------- */
  window.openProgressReport = function openProgressReport(id) {
    var kid = kidsArr().find(function (k) { return k.id === id; });
    var c = el('progress-report-content');
    if (!c) return;
    if (!kid) { if (typeof navigateTo === 'function') navigateTo('progress'); return; }
    try { if (typeof renderParentPortalEntry === 'function') renderParentPortalEntry('progress-parent-entry', kid); } catch (e) {}
    var ks = sessionsList().filter(function (s) { return s.child_id === id; });

    var html = '<div class="dt-summary">' + kidSummary(kid, ks) + '</div>';

    if (!ks.length) {
      c.innerHTML = html + '<div class="empty-state"><i class="fa-solid fa-chart-line"></i><p>لسه مفيش جلسات لـ' + esc(kid.name) + '.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="selectKidForSession(\'' + esc(kid.id) + '\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';
      if (typeof navigateTo === 'function') navigateTo('progress');
      return;
    }

    // آخر 8 جلسات بالترتيب الزمني
    var recent = ks.slice(0, 8).slice().reverse();
    var bars = recent.map(function (s) {
      var p = pctOf(s);
      return '<div class="pg-col" title="' + esc(fullDate(s.created_at)) + '">' +
        '<i style="height:' + Math.max(6, p) + '%;background:' + tone(p) + '"></i>' +
        '<span>' + num(p) + '</span></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>اتجاه الصح المستقل</h3><span>آخر ' + num(recent.length) + ' جلسة</span></div>' +
      '<div class="pg-trend">' + bars + '</div></div>';

    // توزيع حسب الصوت
    var bySound = {};
    ks.forEach(function (s) {
      var key = s.target_sound || '—';
      if (!bySound[key]) bySound[key] = { n: 0, sum: 0 };
      bySound[key].n++;
      bySound[key].sum += pctOf(s);
    });
    var soundRows = Object.keys(bySound).map(function (k) {
      var o = bySound[k];
      var avg = Math.round(o.sum / o.n);
      return '<div class="pg-sound"><b>/' + esc(k) + '/</b>' +
        '<div class="pg-sound-bar"><i style="width:' + Math.max(2, avg) + '%"></i></div>' +
        '<em>' + num(avg + '%') + ' · ' + num(o.n) + ' جلسة</em></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>حسب الصوت</h3><span>متوسط الصح المستقل</span></div>' + soundRows + '</div>';

    // آخر 3 جلسات
    var rows = ks.slice(0, 3).map(function (s) {
      var p = pctOf(s);
      return '<div class="hist-row"><div class="hist-date"><b>' + esc(dayLabel(s.created_at).split(' ')[0]) + '</b><span>' + esc(dayLabel(s.created_at).split(' ')[1] || '') + '</span></div>' +
        '<div class="hist-main"><div class="hist-target">' + (s.target_sound ? '/' + esc(s.target_sound) + '/' : 'جلسة') + (levelLabelOf(s.target_position) ? ' · ' + esc(levelLabelOf(s.target_position)) : '') + '</div>' +
        '<div class="hist-sub">' + num(s.total_attempts || 0) + ' محاولة · ' + num(s.prompted_count || 0) + ' بتلميح</div></div>' +
        '<div class="hist-score"><b style="color:' + tone(p) + '">' + num(p + '%') + '</b></div></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>آخر الجلسات</h3>' +
      '<button class="link-btn" data-onclick="openKidHistory(\'' + esc(kid.id) + '\')" style="font-size:.72rem">السجل الكامل <i class="fa-solid fa-chevron-left"></i></button></div>' +
      rows + '</div>';

    html += '<button class="btn btn-outline w-full" data-onclick="exportProgressPDF()"><i class="fa-solid fa-file-pdf"></i> تحميل التقرير PDF</button>';

    c.innerHTML = html;
    if (typeof navigateTo === 'function') navigateTo('progress');
  };

  /* ---------- هيكل الجلسة على ارتفاع الشاشة ---------- */
  function fitSessionShell() {
    try {
      var h = document.querySelector('.app-header');
      var n = document.querySelector('.bottom-nav');
      var b = el('demo-banner');
      var chrome = (h ? h.offsetHeight : 56) + (n ? n.offsetHeight : 62) + 16;
      if (b && !b.classList.contains('hidden')) chrome += b.offsetHeight;
      // visualViewport أدق من innerHeight على الموبايل (شريط العنوان بياكل مساحة)
      var vh = (window.visualViewport && window.visualViewport.height) ? window.visualViewport.height : window.innerHeight;
      var avail = Math.max(380, Math.round(vh - chrome));
      document.documentElement.style.setProperty('--sx-shell', avail + 'px');
      // تمريرة تانية: نقصّ على ارتفاع الشريط السفلي الحقيقي عشان آخر عنصر (ملاحظات سريرية)
      // ما يتغطاش بيه — ده اللي كان بيحصل بفرق ١٥px على ٣٦٠×٦٤٠ و٣٩٠×٨٤٤.
      try {
        var g = el('session-game');
        if (g && n) {
          var top = g.getBoundingClientRect().top;
          var limit = Math.round(n.getBoundingClientRect().top - top - 6);
          if (limit > 200 && limit < avail) document.documentElement.style.setProperty('--sx-shell', limit + 'px');
        }
      } catch (e) {}
    } catch (e) { /* مش مشكلة لو فشل */ }
  }
  window.fitSessionShell = fitSessionShell;

  function syncTrialBar() {
    var fill = el('sx-trial-fill');
    if (!fill) return;
    var total = 0, idx = 0;
    try { total = currentSession.trials.length; idx = currentSession.index; } catch (e) { return; }
    var p = total ? Math.min(100, Math.round((idx / total) * 100)) : 0;
    fill.style.width = p + '%';
  }

  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__uiV3) return;
    var fn = function () {
      var r = orig.apply(this, arguments);
      try { after.apply(this, arguments); } catch (e) {}
      return r;
    };
    fn.__uiV3 = true;
    fn.__orig = orig;
    window[name] = fn;
  }

  wrap('renderTrial', function () { fitSessionShell(); syncTrialBar(); });
  wrap('renderMinimalPairsTrial', function () { fitSessionShell(); syncTrialBar(); });
  wrap('startSession', function () { fitSessionShell(); });
  wrap('startQuickDemo', function () { fitSessionShell(); });
  wrap('navigateTo', function (v) { if (v === 'session') fitSessionShell(); });

  /* ---------- شاشة الدخول: وضع الحساب الجديد ---------- */
  /* الأوامر الصوتية: الزر بقى أيقونة في شريط الجلسة، فالوصف يرجع أيقونة */
  wrap('toggleVoiceCommands', function () {
    var btn = el('voice-cmd-btn');
    if (!btn) return;
    var on = false;
    try { on = !!isVoiceCmdActive; } catch (e) {}
    btn.innerHTML = on ? '<i class="fa-solid fa-stop-circle"></i>' : '<i class="fa-solid fa-microphone-lines"></i>';
    btn.style.background = '';
    btn.style.color = '';
    btn.classList.toggle('is-on', on);
    btn.setAttribute('aria-label', on ? 'إيقاف الأوامر الصوتية' : 'أوامر صوتية');
    btn.title = on ? 'إيقاف الأوامر الصوتية' : 'أوامر صوتية';
  });

  wrap('switchAuthMode', function (m) {
    var scr = el('auth-screen');
    if (scr) scr.setAttribute('data-mode', m === 'signup' ? 'signup' : 'login');
    var tl = el('tab-login'), ts = el('tab-signup');
    if (tl) { tl.classList.toggle('active', m !== 'signup'); tl.setAttribute('aria-selected', m !== 'signup' ? 'true' : 'false'); }
    if (ts) { ts.classList.toggle('active', m === 'signup'); ts.setAttribute('aria-selected', m === 'signup' ? 'true' : 'false'); }
  });

  /* ---------- أول رسم ---------- */
  function boot() {
    try {
      var scr = el('auth-screen');
      if (scr && !scr.getAttribute('data-mode')) scr.setAttribute('data-mode', 'login');
      if (typeof switchAuthMode === 'function') switchAuthMode('login');
      fitSessionShell();
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { try { fitSessionShell(); } catch (e) {} });
  try { if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { try { fitSessionShell(); } catch (e) {} }); } catch (e) {}
  window.addEventListener('orientationchange', function () { try { fitSessionShell(); } catch (e) {} });
})();
