/* ============================================================
   integrations.js — رفيق v40 | طبقة الربط بين الوحدات
   الهدف: كل رقم وكل حقيقة تُحسب مرة واحدة وتُقرأ من نفس المكان.
   - مفيش تغيير في جداول Supabase ولا في استعلاماتها.
   - كل الدوال الأصلية بتتلف (wrap) مش بتتغيّر، زي ui-v2.
   - أي فشل هنا بيتسجل في الكونسول وما بيكسرش التطبيق.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- أدوات صغيرة ---------- */
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m, t) { if (typeof showToast === 'function') showToast(m, t || 'success'); }
  function kidsArr() { try { return Array.isArray(kids) ? kids : []; } catch (e) { return []; } }
  function sessArr() { try { return Array.isArray(sessions) ? sessions : []; } catch (e) { return []; } }
  function userObj() { try { return currentUser || null; } catch (e) { return null; } }
  function profileObj() { try { return userProfile || null; } catch (e) { return null; } }
  function isDemo() { var u = userObj(); return !u || u.id === 'demo-user'; }
  function dayLabel(iso) {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'short' }); } catch (e) { return '—'; }
  }
  function fullDate(iso) {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return '—'; }
  }
  function tone(p) { return p >= 80 ? 'var(--secondary)' : p >= 50 ? 'var(--accent)' : 'var(--danger)'; }
  function levelLabel(key) {
    // نستخدم التسمية العامة (بتغطي سيناريو/قصة/تمييز/دلالي) قبل التسمية المحلية.
    try { if (typeof window.levelLabel === 'function') { var g = window.levelLabel(key); if (g) return g; } } catch (e) {}
    try { var h = (HIERARCHY || []).find(function (x) { return x.key === key; }); return h ? h.label : ''; } catch (e) { return ''; }
  }
  function avatar(name, size) {
    if (typeof window.getKidAvatarLocal === 'function') return window.getKidAvatarLocal(name, size || 44);
    return '';
  }

  /* ---------- مصدر واحد للدرجة ----------
     السيرفر بيحسب weighted_score، والتطبيق بيسميه accuracy_percentage.
     كل شاشة بتعرض «الدقة» لازم تقرأ من هنا — مش من نسبة الاستقلال. */
  function score(s) {
    if (!s) return 0;
    if (typeof getSessionScore === 'function') {
      var v = getSessionScore(s);
      if (Number.isFinite(v)) return Math.round(v);
    }
    var a = Number(s.accuracy_percentage);
    return Number.isFinite(a) ? Math.round(a) : 0;
  }
  function indep(s) {
    if (typeof getIndependentPct === 'function') {
      var v = getIndependentPct(s);
      if (Number.isFinite(v)) return Math.round(v);
    }
    return 0;
  }
  function kidSessions(id) { return sessArr().filter(function (s) { return s.child_id === id; }); }
  function kidScore(id) {
    var a = kidSessions(id);
    if (!a.length) return 0;
    return Math.round(a.reduce(function (t, s) { return t + score(s); }, 0) / a.length);
  }
  function overallScore() {
    var a = sessArr();
    if (!a.length) return 0;
    return Math.round(a.reduce(function (t, s) { return t + score(s); }, 0) / a.length);
  }

  /* ---------- الطفل النشِط (سياق واحد لكل الأدوات) ---------- */
  var CHILD_KEY = 'rafeeq_active_child';
  function activeChild() {
    var list = kidsArr();
    if (!list.length) return '';
    var stored = '';
    try { stored = localStorage.getItem(CHILD_KEY) || ''; } catch (e) {}
    var sel = el('session-kid-select');
    var fromSel = sel && sel.value ? sel.value : '';
    var pick = fromSel || stored;
    if (pick && list.some(function (k) { return k.id === pick; })) return pick;
    return list[0].id;
  }
  function setActiveChild(id) {
    if (!id) return;
    try { localStorage.setItem(CHILD_KEY, String(id)); } catch (e) {}
    var sel = el('session-kid-select');
    if (sel && sel.value !== id) sel.value = id;
  }
  function kidById(id) { return kidsArr().find(function (k) { return k.id === id; }) || null; }

  /* ---------- الهدف: صوت + مستوى، من مكان واحد ---------- */
  var LEVELS = ['isolation', 'syllable', 'word_first', 'word_mid', 'word_last', 'phrase', 'sentence'];
  function atlas() { try { return PHONEME_ATLAS || {}; } catch (e) { return {}; } }
  function goalSound(kid) {
    var g = String((kid && kid.current_goal) || '');
    var m = g.match(/\/\s*([^\/]{1,3})\s*\//);
    if (m) return m[1].trim();
    var at = atlas(), keys = Object.keys(at);
    for (var i = 0; i < keys.length; i++) {
      if (at[keys[i]] && at[keys[i]].n && g.indexOf(at[keys[i]].n) !== -1) return keys[i];
    }
    for (var j = 0; j < g.length; j++) if (keys.indexOf(g[j]) !== -1) return g[j];
    return '';
  }
  function goalLevel(kid) {
    if (!kid) return 'word_first';
    var a = kidSessions(kid.id);
    if (a.length) {
      var lv = a[0].target_position || a[0].position || '';
      if (LEVELS.indexOf(lv) !== -1) return lv;
    }
    return 'word_first';
  }
  function masteryFor(kidId, sound, level) {
    if (typeof getMasteryStatus === 'function') {
      try { return getMasteryStatus(kidId, sound, level); } catch (e) {}
    }
    return { mastered: false, count: 0, days: 0, status: 'بداية جديدة', pct: 0, needed: 2 };
  }
  function nextLevel(level) {
    var i = LEVELS.indexOf(level);
    if (i === -1 || i === LEVELS.length - 1) return level;
    return LEVELS[i + 1];
  }
  /* واجب منزلي واحد يظهر بنفس الصياغة في التقرير وبوابة الأهل والدرس القصير */
  function homework(kid) {
    var snd = goalSound(kid);
    return {
      sound: snd,
      text: 'تدريب على ' + (snd ? '/' + snd + '/' : 'الهدف الحالي') + ' ١٠ دقائق يومياً — الأفضل تقسيمها على ٣ مرات قصيرة.',
      chips: [(snd ? '/' + snd + '/' : 'الهدف الحالي'), '١٠ دقائق يومياً', '٣ مرات قصيرة']
    };
  }

  /* ---------- حالة عامة للطبقة ---------- */
  var R = { last: null, activeChild: activeChild, setActiveChild: setActiveChild, score: score, indep: indep,
            kidScore: kidScore, overallScore: overallScore, goalSound: goalSound, goalLevel: goalLevel,
            masteryFor: masteryFor, nextLevel: nextLevel, homework: homework, kidById: kidById };


  /* ---------- لف الدوال (متوافق مع sync و async) ---------- */
  function wrap(name, after) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__r40) return false;
    var fn = function () {
      var self = this, args = arguments;
      var r = orig.apply(self, args);
      if (r && typeof r.then === 'function') {
        return r.then(function (v) {
          try { after.apply(self, args); } catch (e) { console.warn('[r40]', name, e); }
          return v;
        }, function (err) {
          try { after.apply(self, args); } catch (e) {}
          throw err;
        });
      }
      try { after.apply(self, args); } catch (e) { console.warn('[r40]', name, e); }
      return r;
    };
    fn.__r40 = true;
    fn.__orig = orig;
    window[name] = fn;
    return true;
  }

  /* ============================================================
     1) رقم واحد للدقة في كل الشاشات
     ============================================================ */
  wrap('updateUI', function () {
    var sa = el('stat-accuracy');
    if (sa) sa.textContent = overallScore() + '%';
    var ss = el('stat-sessions');
    if (ss) ss.textContent = sessArr().length;
  });

  /* في وضع العرض الأرقام كانت مكتوبة باليد، فتختلف عن الجلسات نفسها */
  wrap('loadKids', function () {
    if (!isDemo()) return;
    kidsArr().forEach(function (k) {
      var ks = kidSessions(k.id);
      k.totalSessions = ks.length;
      k.avgAccuracy = kidScore(k.id);
    });
  });

  /* ---------- سجل الجلسات: درجة موحّدة + فتح تقرير أي جلسة ---------- */
  function histRow(s) {
    var p = score(s);
    var target = [];
    if (s.target_sound) target.push('/' + esc(s.target_sound) + '/');
    var lv = levelLabel(s.target_position || s.position);
    if (lv) target.push(esc(lv));
    var bits = [];
    if (s.total_attempts) bits.push('<span class="num">' + attemptsAr(s.total_attempts) + '</span>');
    if (s.prompted_count || s.prompted_count === 0) bits.push('<span class="num">' + esc(s.prompted_count) + '</span> بتلميح');
    if (s.actual_duration_sec) bits.push('<span class="num">' + Math.max(1, Math.round(s.actual_duration_sec / 60)) + '</span> د');
    var d = s.created_at ? new Date(s.created_at) : null;
    var day = d ? d.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric' }) : '—';
    var mon = d ? d.toLocaleDateString('ar-EG-u-nu-latn', { month: 'short' }) : '';
    var canReport = !!s.id;
    return '<div class="hist-row">' +
      '<div class="hist-date"><b>' + esc(day) + '</b><span>' + esc(mon) + '</span></div>' +
      '<div class="hist-main">' +
        '<div class="hist-target">' + (target.join(' · ') || 'جلسة') + '</div>' +
        '<div class="hist-sub">' + bits.join('<span>·</span>') + '</div>' +
        '<div class="hist-bar"><i style="width:' + Math.max(2, p) + '%;background:' + tone(p) + '"></i></div>' +
        (canReport ? '<button class="link-btn" style="font-size:.72rem;margin-top:4px" data-onclick="openSessionReport(\'' + esc(s.id) + '\')">تقرير الجلسة <i class="fa-solid fa-chevron-left"></i></button>' : '') +
      '</div>' +
      '<div class="hist-score"><b style="color:' + tone(p) + '">' + '<span class="num">' + esc(p) + '%</span></b></div>' +
    '</div>';
  }

  function kidSummary(kid, ks) {
    var acc = ks.length ? Math.round(ks.reduce(function (a, s) { return a + score(s); }, 0) / ks.length) : 0;
    var best = ks.length ? Math.max.apply(null, ks.map(score)) : 0;
    var last = ks.length && ks[0].created_at ? dayLabel(ks[0].created_at) : '—';
    return '<div class="dt-top">' + avatar(kid.name, 46) +
        '<div class="dt-who">' +
          '<div class="dt-name">' + esc(kid.name) + '</div>' +
          '<div class="dt-meta"><span class="num">' + yearsAr(kid.age || 0) + '</span> · ' + esc(kid.diagnosis || 'بدون تشخيص') + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="dt-stats">' +
        '<div class="dt-stat"><b><span class="num">' + esc(ks.length) + '</span></b><span>جلسة</span></div>' +
        '<div class="dt-stat"><b><span class="num">' + esc(acc) + '%</span></b><span>متوسط الدقة</span></div>' +
        '<div class="dt-stat"><b><span class="num">' + esc(best) + '%</span></b><span>أفضل جلسة</span></div>' +
      '</div>' +
      (last !== '—' ? '<div class="dt-meta" style="margin-top:8px">آخر جلسة <span class="num">' + esc(last) + '</span></div>' : '');
  }

  window.renderHistory = function renderHistory(id) {
    var c = el('history-list');
    if (!c) return;
    var all = sessArr();
    var f = id ? all.filter(function (s) { return s.child_id === id; }) : all;
    var sum = el('history-summary');
    var kid = id ? kidById(id) : null;
    if (sum) sum.innerHTML = kid ? kidSummary(kid, f) : '';
    if (!f.length) {
      c.innerHTML = '<div class="empty-state"><i class="fa-regular fa-folder-open"></i>' +
        '<p style="font-weight:800;margin:0 0 .2rem">لسه مفيش جلسات مسجّلة.</p>' +
        '<p style="font-size:.82rem;margin:0 0 .6rem">أول جلسة هتظهر هنا بكل تفاصيلها.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="navigateTo(\'session\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';
      return;
    }
    c.innerHTML = f.map(histRow).join('');
  };

  /* ---------- تقرير التقدم: نفس الدرجة، ونفس روابط الجلسات ---------- */
  window.openProgressReport = function openProgressReport(id) {
    var kid = kidById(id);
    var c = el('progress-report-content');
    if (!c) return;
    if (!kid) { if (typeof navigateTo === 'function') navigateTo('progress'); return; }
    try { if (typeof renderParentPortalEntry === 'function') renderParentPortalEntry('progress-parent-entry', kid); } catch (e) {}
    var ks = kidSessions(id);
    var html = '<div class="dt-summary">' + kidSummary(kid, ks) + '</div>';
    if (!ks.length) {
      c.innerHTML = html + '<div class="empty-state"><i class="fa-solid fa-chart-line"></i><p>لسه مفيش جلسات لـ' + esc(kid.name) + '.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="selectKidForSession(\'' + esc(kid.id) + '\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';
      if (typeof navigateTo === 'function') navigateTo('progress');
      return;
    }
    var recent = ks.slice(0, 8).slice().reverse();
    var bars = recent.map(function (s) {
      var p = score(s);
      return '<div class="pg-col" title="' + esc(fullDate(s.created_at)) + '">' +
        '<i style="height:' + Math.max(6, p) + '%;background:' + tone(p) + '"></i>' +
        '<span><span class="num">' + esc(p) + '</span></span></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>اتجاه الدقة</h3><span>آخر <span class="num">' + esc(recent.length) + '</span> جلسة</span></div>' +
      '<div class="pg-trend">' + bars + '</div></div>';

    var bySound = {};
    ks.forEach(function (s) {
      var key = s.target_sound || '—';
      if (!bySound[key]) bySound[key] = { n: 0, sum: 0 };
      bySound[key].n++;
      bySound[key].sum += score(s);
    });
    var soundRows = Object.keys(bySound).map(function (k) {
      var o = bySound[k];
      var avg = Math.round(o.sum / o.n);
      return '<div class="pg-sound"><b>/' + esc(k) + '/</b>' +
        '<div class="pg-sound-bar"><i style="width:' + Math.max(2, avg) + '%"></i></div>' +
        '<em><span class="num">' + esc(avg) + '%</span> · <span class="num">' + esc(o.n) + '</span> جلسة</em></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>حسب الصوت</h3><span>متوسط الدقة</span></div>' + soundRows + '</div>';

    var rows = ks.slice(0, 3).map(function (s) {
      var p = score(s);
      return '<div class="hist-row"><div class="hist-date"><b>' + esc(dayLabel(s.created_at).split(' ')[0]) + '</b><span>' + esc(dayLabel(s.created_at).split(' ')[1] || '') + '</span></div>' +
        '<div class="hist-main"><div class="hist-target">' + (s.target_sound ? '/' + esc(s.target_sound) + '/' : 'جلسة') + (levelLabel(s.target_position) ? ' · ' + esc(levelLabel(s.target_position)) : '') + '</div>' +
        '<div class="hist-sub"><span class="num">' + esc(s.total_attempts || 0) + '</span> محاولة · <span class="num">' + esc(s.prompted_count || 0) + '</span> بتلميح</div></div>' +
        '<div class="hist-score"><b style="color:' + tone(p) + '"><span class="num">' + esc(p) + '%</span></b></div></div>';
    }).join('');
    html += '<div class="pg-card"><div class="pg-card-head"><h3>آخر الجلسات</h3>' +
      '<button class="link-btn" data-onclick="openKidHistory(\'' + esc(kid.id) + '\')" style="font-size:.72rem">السجل الكامل <i class="fa-solid fa-chevron-left"></i></button></div>' +
      rows + '</div>';
    html += '<button class="btn btn-outline w-full" data-onclick="exportProgressPDF()"><i class="fa-solid fa-file-pdf"></i> تحميل التقرير PDF</button>';
    c.innerHTML = html;
    if (typeof navigateTo === 'function') navigateTo('progress');
  };

  /* ---------- تبويب الإتقان: كل الأصوات اللي الطفل اشتغل عليها ---------- */
  window.renderMasteryTab = function (c) {
    if (!c) return;
    if (!kidsArr().length) {
      c.innerHTML = '<div class="empty-state"><i class="fa-solid fa-child-reaching"></i><p style="font-weight:800">مفيش أطفال لمتابعة الإتقان</p><p style="font-size:.82rem">أضف طفلاً عشان تشوف تقدمه في كل صوت ومستوى.</p><button class="btn btn-primary btn-sm" data-onclick="openModal(\'add-kid-modal\')">إضافة طفل</button></div>';
      return;
    }
    var base = ['س', 'ر', 'ل', 'ك', 'ب', 'ت'];
    var html = '';
    kidsArr().forEach(function (kid) {
      var used = {};
      kidSessions(kid.id).forEach(function (s) {
        var snd = String(s.target_sound || '');
        if (snd && snd.length <= 2) used[snd] = 1;
      });
      var sounds = base.slice();
      Object.keys(used).forEach(function (s) { if (sounds.indexOf(s) === -1) sounds.push(s); });
      html += '<div class="card"><h4>' + esc(kid.name) + '</h4>';
      sounds.forEach(function (snd) {
        var has = !!used[snd];
        html += '<div style="margin-bottom:0.75rem"><strong style="color:var(--primary)">/' + esc(snd) + '/</strong>' +
          (has ? '' : '<span style="font-size:.7rem;color:var(--text-muted)"> · لسه مفيش جلسات</span>') +
          '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:4px">';
        (HIERARCHY || []).forEach(function (lvl) {
          var m = masteryFor(kid.id, snd, lvl.key);
          var color = m.mastered ? 'var(--secondary)' : m.count > 0 ? 'var(--accent)' : '#e2e8f0';
          var bg = m.mastered ? '#dcfce7' : m.count > 0 ? '#fef3c7' : '#f1f5f9';
          html += '<div style="text-align:center;padding:4px;border-radius:6px;background:' + bg + ';border:2px solid ' + color + ';font-size:0.65rem;font-weight:700">' +
            lvl.icon + '<br>' + (m.mastered ? '✅' : '<span class="num">' + esc(m.count) + '/' + esc((typeof MASTERY_RULE !== 'undefined' ? MASTERY_RULE.sessions : 2)) + '</span>') + '</div>';
        });
        html += '</div></div>';
      });
      html += '</div>';
    });
    c.innerHTML = html;
  };

  /* ============================================================
     2) بوابة الأهل: نفس اللي الأخصائي شايفه، بلغة الأهل
     ============================================================ */
  function planItemFor(kidId) {
    var plan = null;
    try { plan = currentDailyPlan || null; } catch (e) { plan = null; }
    var items = (plan && plan.daily_plan_items) ? plan.daily_plan_items : [];
    var mine = items.filter(function (i) { return i.child_id === kidId && i.status !== 'completed'; });
    mine.sort(function (a, b) { return String(a.scheduled_time || '').localeCompare(String(b.scheduled_time || '')); });
    return mine[0] || null;
  }
  function genFor(kidId) {
    try {
      var g = JSON.parse(localStorage.getItem('rafeeq_generalization') || '{}');
      return g[kidId] || null;
    } catch (e) { return null; }
  }

  window.loadParentContent = function (c, sessArg) {
    var screen = el('parent-screen');
    if (screen) screen.classList.add('active');
    var sess = Array.isArray(sessArg) ? sessArg : [];
    try {
      if (!therapistSessionsBackup) therapistSessionsBackup = sessions;
      sessions = sess;
    } catch (e) {}

    var avg = sess.length ? Math.round(sess.reduce(function (a, b) { return a + score(b); }, 0) / sess.length) : 0;
    var snd = goalSound(c) || 'س';
    var lvl = goalLevel(c);
    var m = masteryFor(c.id, snd, lvl);
    var hw = homework(c);
    var next = planItemFor(c.id);
    var gen = genFor(c.id);
    var last3 = sess.slice(0, 3);

    // جملة واحدة بلغة عادية لولي الأمر، من أرقام آخر جلسة — بدون أي مصطلح سريري.
    var parentSentence = '';
    try {
      if (typeof parentSentenceAr === 'function') {
        var _l = sess[0];
        if (_l) {
          var _tgt = (_l.target_sound ? '/' + _l.target_sound + '/' : 'هدف الجلسة') +
            (levelLabel(_l.target_position) ? ' في ' + levelLabel(_l.target_position) : '');
          parentSentence = parentSentenceAr({
            targetLabel: _tgt, total: _l.total_attempts, indep: _l.independent_count,
            prompted: _l.prompted_count, durationSec: _l.actual_duration_sec || 0
          });
        } else {
          parentSentence = 'لسه مفيش جلسة مسجّلة لطفلك.';
        }
      }
    } catch (e) {}
    var parentSentenceHtml = parentSentence ? ('<div class="parent-section" style="background:#F0FDFA;border-right:4px solid var(--primary)">' +
      '<h4 style="margin:0 0 0.5rem;color:var(--primary)"><i class="fa-solid fa-circle-info"></i> آخر جلسة ببساطة</h4>' +
      '<p id="parent-last-session-sentence" style="margin:0;font-size:0.9rem;line-height:1.9">' + esc(parentSentence) + '</p></div>') : '';

    var sessionsHtml = last3.length ? last3.map(function (x) {
      var p = score(x);
      var d = x.created_at ? fullDate(x.created_at) : '—';
      return '<div style="padding:10px;background:#fff;border-radius:10px;margin-bottom:8px;border-right:3px solid ' + tone(p) + '">' +
        '<div style="display:flex;justify-content:space-between">' +
          '<div><strong style="font-size:0.85rem">/' + esc(x.target_sound || '—') + '/</strong>' +
          '<div style="font-size:0.7rem;color:var(--text-muted)">' + esc(d) + (levelLabel(x.target_position) ? ' · ' + esc(levelLabel(x.target_position)) : '') + '</div></div>' +
          '<div style="font-weight:800;color:' + tone(p) + '"><span class="num">' + esc(p) + '%</span></div>' +
        '</div></div>';
    }).join('') : '<p style="font-size:0.85rem;color:var(--text-muted);text-align:center;padding:1rem">لا توجد جلسات بعد</p>';

    var genHtml = '';
    if (gen) {
      var lbl = { home: 'في البيت', school: 'في المدرسة', clinic: 'في العيادة' };
      var val = { yes: '✅ بيستخدمها', sometimes: '⚠️ أحياناً', no: '❌ لسه' };
      var rows = ['home', 'school', 'clinic'].filter(function (k) { return gen[k]; })
        .map(function (k) { return '<div style="display:flex;justify-content:space-between;padding:3px 0;font-size:.82rem"><span>' + lbl[k] + '</span><b>' + (val[gen[k]] || esc(gen[k])) + '</b></div>'; }).join('');
      if (rows) genHtml = '<div class="parent-section"><h4 style="margin:0 0 0.5rem;color:var(--primary)"><i class="fa-solid fa-house-chimney"></i> استخدام الصوت خارج العيادة</h4>' + rows + '</div>';
    }

    var nextHtml = next ? '<div class="parent-section" style="background:#f0f9ff;border-right:4px solid var(--primary)">' +
      '<h4 style="margin:0 0 0.4rem;color:#0369a1"><i class="fa-solid fa-calendar-day"></i> الجلسة الجاية</h4>' +
      '<div style="font-size:.9rem;font-weight:800"><span class="num">' + esc(next.scheduled_time || '—') + '</span>' +
      (next.target_sound ? ' · /' + esc(next.target_sound) + '/' : '') +
      (levelLabel(next.target_level) ? ' · ' + esc(levelLabel(next.target_level)) : '') + '</div></div>' : '';

    el('parent-content').innerHTML =
      '<div class="parent-section text-center"><h2 style="margin:0 0 0.5rem">' + esc(c.name) + '</h2>' +
        '<p style="margin:0;font-size:0.85rem"><span class="num">' + (c.age ? yearsAr(c.age) : '—') + '</span></p></div>' +
      '<div class="parent-section text-center" style="border:2px solid var(--primary)">' +
        '<div style="font-size:2.8rem;font-weight:800;color:var(--primary)"><span class="num">' + esc(avg) + '%</span></div>' +
        '<p style="margin:0">متوسط الدقة في الجلسات</p>' +
        '<p style="font-size:0.75rem;color:var(--text-muted);margin:0"><span class="num">' + sessionsAr(sess.length) + '</span></p></div>' +
      '<div class="parent-section"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-trophy"></i> الهدف والإتقان</h4>' +
        '<div style="display:flex;justify-content:space-between;margin-bottom:0.5rem"><span style="font-weight:700">/' + esc(snd) + '/ · ' + esc(levelLabel(lvl)) + '</span><span>' + esc(m.status) + '</span></div>' +
        '<div class="mastery-bar"><div class="mastery-fill" style="width:' + Math.max(0, Math.min(100, Number(m.pct) || 0)) + '%"></div></div>' +
        '<p style="font-size:0.75rem;color:var(--text-muted);margin-top:0.5rem">' + (m.mastered ? 'متقن — الخطوة الجاية تثبيت وتعميم' : 'محتاج تدريب') + '</p></div>' +
      parentSentenceHtml +
      nextHtml +
      '<div class="parent-section" style="background:#fef9c3;border-right:4px solid var(--accent)"><h4 style="margin:0 0 0.75rem;color:#854d0e"><i class="fa-solid fa-book"></i> الواجب المنزلي</h4>' +
        '<p style="margin:0 0 0.5rem;font-size:0.85rem">تدرب مع طفلك يومياً:</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' + hw.chips.map(function (x) { return '<span style="background:#fff;padding:6px 12px;border-radius:20px;font-weight:700;font-size:0.85rem">' + esc(x) + '</span>'; }).join('') + '</div>' +
        '<p style="margin:0.75rem 0 0;font-size:0.75rem;color:var(--text-muted)">💡 شجع طفلك على النطق الصحيح بابتسامة</p></div>' +
      '<div class="parent-section"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-clock-rotate-left"></i> آخر الجلسات</h4>' + sessionsHtml + '</div>' +
      genHtml +
      '<div class="parent-section" style="background:#f0fdf4;border-right:4px solid var(--secondary)"><h4 style="margin:0 0 0.5rem;color:#166534"><i class="fa-solid fa-check-circle"></i> نصائح للأهل</h4>' +
        '<ul style="margin:0;padding-right:1rem;font-size:0.85rem;color:var(--text-secondary)"><li>خصص 10 دقايق يومياً للتدريب</li><li>كافئ طفلك على أي محاولة صحيحة</li><li>متبدلش كلامه، قوله الصح بلطف</li></ul></div>' +
      '<div class="parent-section" style="border-right:4px solid var(--primary)"><h4 style="margin:0 0 0.75rem;color:var(--primary)"><i class="fa-solid fa-chart-line"></i> 🏛️ مؤشر الدمج (AIS)</h4><div id="parent-ais" style="font-size:0.8rem;color:var(--text-muted)">جاري التحميل...</div></div>';

    /* زر درس الأهل — نفس اللي additions.js كان بيضيفه */
    try {
      var box = el('parent-content');
      if (box && !el('parent-micro-btn')) {
        var b = document.createElement('button');
        b.id = 'parent-micro-btn';
        b.className = 'btn btn-outline w-full mb-2';
        b.style.cssText = 'border-color:#ec4899;color:#ec4899';
        b.setAttribute('data-onclick', 'openParentMicroLesson()');
        b.textContent = '🎓 درس ٣ دقائق مع طفلك';
        box.insertBefore(b, box.firstChild);
      }
    } catch (e) {}

    if (typeof loadParentAIS === 'function') loadParentAIS();
  };

  /* ============================================================
     3) تقرير أي جلسة من السجل — مش بس اللي لسه خلصانة
     ============================================================ */
  function promptDist(s) {
    var dist = {};
    if (Array.isArray(s.trials)) {
      s.trials.forEach(function (t) { if (t && t.prompt) dist[t.prompt] = (dist[t.prompt] || 0) + 1; });
      return dist;
    }
    if (s.prompted_count || s.independent_count) {
      dist.independent = Number(s.independent_count) || 0;
      dist.prompted = Number(s.prompted_count) || 0;
    }
    return dist;
  }
  function errBreakdown(s) {
    var eb = s.error_breakdown;
    if (typeof eb === 'string') { try { eb = JSON.parse(eb); } catch (e) { eb = {}; } }
    return eb || {};
  }
  function buildReportFromRow(s) {
    var kid = kidById(s.child_id) || { name: s.child_name || '—', age: null };
    var sound = s.target_sound || '—';
    var level = s.target_position || s.position || '';
    var total = Number(s.total_attempts) || 0;
    var ind = Number(s.independent_count) || 0;
    var prompted = Number(s.prompted_count) || 0;
    var wp = score(s);
    var ip = indep(s);
    var dist = promptDist(s);
    var eb = errBreakdown(s);
    // السيناريو/القصة/التمييز مش مستويات إتقان، فمفيش حالة إتقان تتحسب عليهم.
    var nonMastery = ['scenario', 'story', 'minimal_pairs', 'semantic'].indexOf(String(level || '')) !== -1;
    var m = (nonMastery || (s.protocol && ['assessment', 'baseline', 'language_assessment', 'dynamic_assessment'].indexOf(s.protocol) !== -1)) ? null : masteryFor(kid.id, sound, level);
    var notes = String(s.notes || '').trim();

    var promptsArr = [];
    ['independent', 'visual', 'verbal', 'tactile', 'full', 'wrong'].forEach(function (k) {
      if (dist[k]) {
        var lbl = (typeof PROMPT_LEVELS !== 'undefined' && PROMPT_LEVELS[k]) ? PROMPT_LEVELS[k].label : k;
        promptsArr.push(lbl + ' (' + dist[k] + ')');
      }
    });
    var promptsText = promptsArr.length ? promptsArr.join(' | ') : 'لا يوجد';
    var errList = [];
    if (eb.substitution > 0) errList.push('إبدال (' + eb.substitution + ')');
    if (eb.omission > 0) errList.push('حذف (' + eb.omission + ')');
    if (eb.distortion > 0) errList.push('تشويه (' + eb.distortion + ')');
    var errText = errList.length ? errList.join(' | ') : 'لا توجد أخطاء مسجلة';
    var hw = (nonMastery && typeof homeworkFor === 'function')
      ? { sound: sound, text: homeworkFor(sound, level), chips: [] }
      : homework(kid);
    var levelPhrase = ({ word_first: 'كلمة في أول', word_mid: 'كلمة في وسط', word_last: 'كلمة في آخر' })[level] || levelLabel(level) || level;
    var targetStr = nonMastery
      ? levelPhrase + (sound && sound !== 'روتين' && sound !== 'قصة' ? ' (' + sound + ')' : '')
      : (sound && sound !== '—' ? '/' + sound + '/' : '') + (level ? ' — ' + levelPhrase : '');
    var dur = Number(s.actual_duration_sec) || 0;

    // ✅ S = اللي اتقال واتلاحظ، مش استنتاج من نسبة الدقة.
    var planGoal = (kid && kid.current_goal) ? kid.current_goal : 'غير مسجّل';
    var planMismatch = planGoal !== 'غير مسجّل' && sound && planGoal.indexOf(sound) === -1;
    var S = '<p style="margin-bottom:8px;"><strong>هدف الجلسة:</strong> ' + escapeHTML(targetStr) + '</p>' +
      '<p style="margin-bottom:8px;"><strong>هدف الخطة المسجّل للطفل:</strong> ' + escapeHTML(planGoal) + (planMismatch ? ' <span style="color:#B45309">(مختلف عن هدف الجلسة — راجع الخطة قبل الاعتماد)</span>' : '') + '</p>' +
      '<p style="margin-bottom:8px;"><strong>الملاحظات السريرية:</strong> ' + (escapeHTML(notes) || 'لا توجد ملاحظات إضافية.') + '</p>' +
      '<p style="margin-bottom:0;font-size:.78rem;color:#64748B">التفاعل والمزاج ما بيتقاسوش من نسبة الدقة. لو محتاجهم في التقرير، اكتبهم في الملاحظات.</p>';
    // مسودة الأهداف والأرقام: بتتولّد من بيانات الجلسة نفسها (بدون أي API)، والأخصائي يعدّلها
    var _draftDist = (typeof dist === 'object' && dist) ? dist : {};
    var _draft = (typeof objectiveDraftAr === 'function') ? objectiveDraftAr({
      targetLabel: targetStr, kidName: (kid && kid.name) || '', total: total, indep: ind, prompted: prompted,
      dist: _draftDist, errorText: errText, errorBreakdown: eb, durationSec: dur, dateLabel: (s.created_at ? fullDate(s.created_at) : formatArDate(new Date()))
    }) : '';
    var O = (_draft ? '<div style="background:#F0FDFA;border:1px solid #99F6E4;border-radius:10px;padding:10px 12px;margin-bottom:10px">' +
      '<div style="font-size:.74rem;font-weight:800;color:#0F766E;margin-bottom:4px">مسودة تلقائية من أرقام الجلسة — راجعها وكمّلها</div>' +
      '<p style="margin:0;font-size:.86rem;line-height:1.9;color:#0F172A">' + escapeHTML(_draft) + '</p></div>' : '') +
      '<table style="width:100%; border-collapse: collapse; margin-top: 5px;">' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0; width: 40%;"><strong>الهدف:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + escapeHTML(targetStr) + '</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>إجمالي المحاولات:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + total + '</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>المحاولات المستقلة:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + ind + ' (استقلال ' + ip + '%)</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>نسبة النجاح المرجّحة:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + wp + '% (أوزان التلميحات: 100/75/50/25/0/0)</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>المحاولات بتلميحات:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + prompted + '</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>توزيع التلميحات:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + escapeHTML(promptsText) + '</td></tr>' +
      '<tr><td style="padding:8px; border-bottom:1px solid #E2E8F0;"><strong>أنواع الأخطاء:</strong></td><td style="padding:8px; border-bottom:1px solid #E2E8F0;">' + escapeHTML(errText) + '</td></tr>' +
      '</table>';
    // أرقام القسم كله عربية-هندية (المسودة والجدول) — الجدول بيتولّد آلياً فمفيش خطر على نص المستخدم.
    if (typeof arabicDigitsInHtml === 'function') O = arabicDigitsInHtml(O);
    var minT = (typeof MASTERY_RULE !== 'undefined' && MASTERY_RULE.minTrials) ? MASTERY_RULE.minTrials : 10;
    var shortNote = total < minT
      ? '<p style="margin-bottom:8px;color:#92400E"><strong>ملاحظة:</strong> الجلسة فيها ' + (typeof attemptsAr === 'function' ? attemptsAr(total) : total + ' محاولة') + ' بس، والحد الأدنى لدليل الإتقان ' + (typeof attemptsAr === 'function' ? attemptsAr(minT) : minT) + '. الجلسة مسجّلة، بس <strong>مش هتتحسب في الإتقان</strong> — محتاجة جلسة تانية.</p>'
      : '';
    var masteryLine = m ? m.status : (nonMastery
      ? 'مش مستوى إتقان: السيناريو/القصة/التمييز تدريب تعميم ولغة. الإتقان بيتحسب على مستويات الصوت (حرف ← مقطع ← كلمة ← عبارة ← جملة).'
      : 'تُحسب عبر جلستين في يومين مختلفين بنسبة ≥80%، وكل جلسة ≥' + minT + ' محاولات');
    var A = '<p style="margin-bottom:8px;"><strong>حالة الإتقان:</strong> ' + escapeHTML(masteryLine) + '</p>' +
      shortNote +
      '<p style="margin-bottom:8px;"><strong>تحليل الأداء:</strong> نسبة النجاح المرجّحة ' + wp + '%، ونسبة الاستقلال ' + ip + '%. ' + (wp >= 80 ? 'أداء قوي في هذه الجلسة.' : 'يحتاج إلى تعديل التلميحات أو تبسيط المستوى.') + '</p>' +
      '<p style="margin-bottom:0;"><strong>التقييم الوظيفي (ICF):</strong> غير مقيس — أثر الهدف على مشاركة الطفل في البيت والمدرسة يُكتب في الملاحظات السريرية لما يتلاحظ.</p>';
    var nxt = (m && m.mastered) ? nextLevel(level) : level;
    var actionText = nonMastery
      ? 'كرر نفس الموقف في البيت أو المدرسة، واربطه بصوت الطفل اللي بيتدرب عليه'
      : ((m && m.mastered) ? 'الانتقال للمستوى التالي (مع تثبيت المستوى الحالي)' : 'الاستمرار في نفس المستوى مع تعديل التلميحات');
    var P = '<p style="margin-bottom:8px;"><strong>الإجراء:</strong> ' + actionText + '</p>' +
      '<p style="margin-bottom:8px;"><strong>الواجب المنزلي:</strong> ' + escapeHTML(hw.text) + '</p>' +
      '<p style="margin-bottom:8px;"><strong>التعميم:</strong> نفس المستوى مع شخص أو مكان تاني قبل ما ترفع المستوى.</p>' +
      '<p style="margin-bottom:0;"><strong>التوصيات:</strong> ' + (ip < 50 ? 'مراجعة خطة العلاج مع الفريق.' : 'الاستمرار في الخطة الحالية.') + '</p>';

    var soapText = '📋 تقرير جلسة (SOAP)\n\n👤 الطفل: ' + (kid.name || '—') + '\n📅 التاريخ: ' + (s.created_at ? fullDate(s.created_at) : '—') +
      '\n⏱️ المدة: ' + durationAr(dur) +
      '\n\n🟢 S:\n- ' + (notes || 'لا يوجد') + '\n\n🔵 O:\n- الهدف: ' + targetStr + '\n- المحاولات: ' + total + ' (مستقل: ' + ind + ' | تلميحات: ' + prompted + ')' +
      '\n- نسبة النجاح المرجّحة: ' + wp + '%\n- نسبة الاستقلال: ' + ip + '%\n- التلميحات: ' + promptsText + '\n- الأخطاء: ' + errText +
      '\n\n🟡 A:\n- الإتقان: ' + (m ? m.status : '—') + (total < minT ? '\n- ملاحظة: الجلسة أقل من ' + minT + ' محاولات، فمش هتتحسب في الإتقان.' : '') +
      '\n\n🔴 P:\n- الإجراء: ' + ((m && m.mastered) ? 'الانتقال' : 'الاستمرار') + '\n- التعميم: موقف واحد بره العيادة\n- الواجب: ' + hw.text;
    var wa = '👋 تقرير ' + (kid.name || '') + ':\n🎯 ' + targetStr + '\n📊 ' + attemptsAr(total) + '\n✅ نسبة النجاح: ' + wp + '%\n💡 تلميحات: ' + prompted + '\n📝 ' + (notes || 'لا توجد ملاحظات');

    return { kid: kid, S: S, O: O, A: A, P: P, soap: soapText, wa: wa, dur: dur, total: total, wp: wp, ip: ip, mastery: m, sound: sound, level: level, nextLevel: nxt };
  }

  function fillReport(r, s) {
    if (!el('rep-kid-name')) return;
    el('rep-kid-name').innerText = r.kid.name || '—';
    el('rep-date').innerText = s && s.created_at ? fullDate(s.created_at) : formatArDate(new Date());
    el('rep-kid-info').innerText = (r.kid.name || '—') + (r.kid.age ? ' (' + yearsAr(r.kid.age) + ')' : '');
    var u = userObj();
    el('rep-therapist').innerText = (u && u.user_metadata && u.user_metadata.name) || (profileObj() && profileObj().name) || 'الأخصائي';
    // كارت المدة = المدة بس. عدد المحاولات مكانه جدول O، مش هنا.
    el('rep-duration').innerText = durationAr(r.dur);
    // مفيش عندنا عدد أنشطة مسجّل في صف الجلسة — منخترعش رقم.
    var _act = s && (s.activities_count || 0);
    if (!_act && s && Array.isArray(s.trials)) {
      var _seen = {};
      s.trials.forEach(function (t) { var w = t && (t.word || t.w); if (w) _seen[w] = 1; });
      _act = Object.keys(_seen).length;
    }
    el('rep-tasks').innerText = _act > 0 ? toArabicDigits(_act) : '—';
    el('rep-s').innerHTML = r.S;
    el('rep-o').innerHTML = r.O;
    el('rep-a').innerHTML = r.A;
    el('rep-p').innerHTML = r.P;
    // 11: نفس شكل الأرقام في كل الورقة (كان العنوان لاتيني والجدول عربي)
    try { if (typeof arabicDigitsIn === 'function') arabicDigitsIn(document.getElementById('report-content-to-pdf') || document.querySelector('.rp-doc')); } catch (e) {}
    var rt = el('report-textarea'); if (rt) rt.value = r.soap;
    var wt = el('wa-textarea'); if (wt) wt.value = r.wa;
    var rev = el('report-reviewed-at');
    if (rev && !rev.value) {
      try {
        var _d=new Date();var _M=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];var _h=_d.getHours();var _ap=_h>=12?'م':'ص';var _h12=_h%12||12;var _mi=('0'+_d.getMinutes()).slice(-2);rev.value=_d.getDate()+' '+_M[_d.getMonth()]+' '+_d.getFullYear()+'، '+_h12+':'+_mi+' '+_ap;
        // الوقت اللي بيتطبع في التقرير لازم بنفس شكل أرقام الورقة (عربي-هندي)
        if (typeof toArabicDigits === 'function') rev.value = toArabicDigits(rev.value);
      } catch (e) {}
    }
  }

  window.openSessionReport = function (id) {
    var s = sessArr().find(function (x) { return String(x.id) === String(id); });
    if (!s) return toast('الجلسة مش موجودة في السجل', 'error');
    var r = buildReportFromRow(s);
    fillReport(r, s);
    R.last = s;
    try { lastReportSessionId = s.id; sessionStorage.setItem('rafeeq_last_report', String(s.id)); } catch (e) {}
    if (typeof navigateTo === 'function') navigateTo('report');
    setTimeout(function () { try { renderNextStep(); } catch (e) {} }, 60);
  };

  /* رقم آخر تقرير يفضل معروف بعد إعادة تحميل الصفحة */
  try {
    var savedReport = sessionStorage.getItem('rafeeq_last_report');
    if (savedReport) lastReportSessionId = savedReport;
  } catch (e) {}

  function rememberReport() {
    try {
      if (lastReportSessionId) sessionStorage.setItem('rafeeq_last_report', String(lastReportSessionId));
    } catch (e) {}
  }
  function ensureReportId() {
    try {
      if (!lastReportSessionId) {
        var v = sessionStorage.getItem('rafeeq_last_report');
        if (v) lastReportSessionId = v;
      }
    } catch (e) {}
  }
  wrapBefore('saveReportDraft', ensureReportId);
  wrapBefore('finalizeReport', ensureReportId);
  wrap('saveReportDraft', rememberReport);
  wrap('finalizeReport', rememberReport);

  function wrapBefore(name, before) {
    var orig = window[name];
    if (typeof orig !== 'function' || orig.__r40b) return false;
    var fn = function () {
      try { before.apply(this, arguments); } catch (e) { console.warn('[r40b]', name, e); }
      return orig.apply(this, arguments);
    };
    fn.__r40b = true;
    fn.__orig = orig;
    window[name] = fn;
    return true;
  }

  /* ============================================================
     4) بعد الجلسة: الجلسة بتربط بالخطة والهدف — بضغطة من الأخصائي
     ============================================================ */
  function currentReportSession() {
    if (R.last) return R.last;
    var id = null;
    try { id = lastReportSessionId; } catch (e) {}
    if (!id) return null;
    return sessArr().find(function (s) { return String(s.id) === String(id); }) || null;
  }

  function renderNextStep() {
    var view = el('view-report');
    if (!view) return;
    var actions = view.querySelector('.rp-actions');
    if (!actions) return;
    var s = currentReportSession();
    if (!s) return;
    var kid = kidById(s.child_id);
    if (!kid) return;
    var snd = s.target_sound || goalSound(kid);
    var lvl = (s.target_position && LEVELS.indexOf(s.target_position) !== -1) ? s.target_position : goalLevel(kid);
    if (!snd || LEVELS.indexOf(lvl) === -1) return;
    var m = masteryFor(kid.id, snd, lvl);
    var nxt = m.mastered ? nextLevel(lvl) : lvl;
    var title = m.mastered ? 'الهدف اتحقق — ارفع المستوى' : 'لسه محتاج جلسة تانية على نفس المستوى';
    var sub = m.mastered
      ? 'الإتقان محسوب على جلستين مستقلتين في يومين مختلفين. الرفع قرارك إنت — اضغط لتحديث هدف الطفل.'
      : 'الإتقان لسه مش مكتمل (' + (m.status || '—') + '). جلسة تانية على نفس المستوى هي الخطوة الصح.';

    var old = el('r40-next');
    if (old) old.remove();
    var card = document.createElement('div');
    card.id = 'r40-next';
    card.className = 'card';
    card.style.cssText = 'border-right:4px solid var(--primary);margin-bottom:12px';
    card.innerHTML =
      '<div style="font-size:.72rem;color:var(--text-muted);font-weight:800">الخطوة الجاية</div>' +
      '<div style="font-weight:800;margin:4px 0 6px">' + esc(title) + '</div>' +
      '<div style="font-size:.8rem;color:var(--text-muted);line-height:1.9">' + esc(sub) + '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
        '<button class="btn btn-primary btn-sm" data-onclick="r40UpdateGoal()"><i class="fa-solid fa-bullseye"></i> هدف الطفل: /' + esc(snd) + '/ · ' + esc(levelLabel(nxt)) + '</button>' +
        '<button class="btn btn-outline btn-sm" data-onclick="r40AddPlan()"><i class="fa-solid fa-plus"></i> أضف جلسة للخطة</button>' +
      '</div>';
    actions.parentNode.insertBefore(card, actions);
  }

  function reportPlanContext() {
    var s = currentReportSession();
    if (!s) return null;
    var kid = kidById(s.child_id);
    if (!kid) return null;
    var snd = s.target_sound || goalSound(kid);
    var lvl = (s.target_position && LEVELS.indexOf(s.target_position) !== -1) ? s.target_position : goalLevel(kid);
    if (!snd || LEVELS.indexOf(lvl) === -1) return null;
    var m = masteryFor(kid.id, snd, lvl);
    return { kid: kid, sound: snd, level: lvl, next: m.mastered ? nextLevel(lvl) : lvl, mastered: !!m.mastered };
  }

  window.r40UpdateGoal = async function () {
    var ctx = reportPlanContext();
    if (!ctx) return toast('مش لاقي جلسة مرتبطة بالتقرير', 'error');
    var goal = 'صوت /' + ctx.sound + '/ · ' + levelLabel(ctx.next);
    if (!confirm('هدف ' + ctx.kid.name + ' هيتغيّر إلى: ' + goal + '؟')) return;
    try {
      if (!isDemo()) {
        var res = await sb.from('children').update({ current_goal: goal }).eq('id', ctx.kid.id);
        if (res && res.error) throw res.error;
      }
      ctx.kid.current_goal = goal;
      if (isDemo()) {
        try { localStorage.setItem('rafeeq_demo_kids', JSON.stringify(kidsArr())); } catch (e) {}
      }
      toast('✅ هدف الطفل اتحدّث — بوابة الأهل هتعرضه');
      renderNextStep();
      if (typeof updateUI === 'function') updateUI();
    } catch (e) {
      toast(typeof humanError === 'function' ? humanError(e) : 'تعذر تحديث الهدف', 'error');
    }
  };

  window.r40AddPlan = function () {
    var ctx = reportPlanContext();
    if (!ctx) return toast('مش لاقي جلسة مرتبطة بالتقرير', 'error');
    if (typeof openAddPlanItem !== 'function') return toast('شاشة الخطة مش متاحة', 'error');
    openAddPlanItem();
    var sel = el('plan-child-select');
    if (sel) sel.value = ctx.kid.id;
    var snd = el('plan-sound');
    if (snd) {
      var has = Array.prototype.some.call(snd.options, function (o) { return o.value === ctx.sound; });
      if (!has) {
        var o = document.createElement('option');
        o.value = ctx.sound; o.textContent = ctx.sound;
        snd.appendChild(o);
      }
      snd.value = ctx.sound;
    }
    var lvl = el('plan-level');
    if (lvl) {
      var hasL = Array.prototype.some.call(lvl.options, function (o) { return o.value === ctx.next; });
      if (!hasL) {
        var o2 = document.createElement('option');
        o2.value = ctx.next; o2.textContent = levelLabel(ctx.next) || ctx.next;
        lvl.appendChild(o2);
      }
      lvl.value = ctx.next;
    }
    toast('املأ الوقت واحفظ — الصوت والمستوى اتظبطوا من الجلسة', 'info');
  };

  /* بعد أي جلسة: احفظ مرجع التقرير وارسم بطاقة الخطوة الجاية */
  var origFinish = window.finishSession;
  if (typeof origFinish === 'function' && !origFinish.__r40) {
    var finishWrapped = function () {
      var had = false;
      try { had = !!(currentSession && Number(currentSession.total) > 0); } catch (e) {}
      var r = origFinish.apply(this, arguments);
      var after = function () {
        if (!had) return;
        var s = sessArr()[0];
        if (!s) return;
        R.last = s;
        try { if (!s.id) s.id = 'demo-' + Date.now(); } catch (e) {}
        // نفس التقرير بالظبط من الجلسة أو من السجل — مصدر واحد للنص
        try { if (el('view-report')) fillReport(buildReportFromRow(s), s); } catch (e) {}
        try {
          if (s.id) { lastReportSessionId = s.id; sessionStorage.setItem('rafeeq_last_report', String(s.id)); }
        } catch (e) {}
        // في وضع العرض، الخطة كانت ما بتتحدّثش أبداً بعد الجلسة
        try {
          if (isDemo() && activePlanItem && typeof updatePlanItemOnFinish === 'function') updatePlanItemOnFinish(s);
        } catch (e) {}
        setTimeout(function () { try { renderNextStep(); } catch (e) {} }, 80);
      };
      if (r && typeof r.then === 'function') return r.then(function (v) { try { after(); } catch (e) {} return v; }, function (err) { try { after(); } catch (e) {} throw err; });
      try { after(); } catch (e) {}
      return r;
    };
    finishWrapped.__r40 = true;
    finishWrapped.__orig = origFinish;
    window.finishSession = finishWrapped;
  }

  /* ============================================================
     5) الخطة والجلسة: مفيش جلسة تعلّم بند خطة مش بتاعها
     ============================================================ */
  var fromPlan = false;
  wrap('startSessionFromPlan', function () {
    fromPlan = true;
    setTimeout(function () { fromPlan = false; }, 1500);
  });
  wrapBefore('startSession', function () {
    try {
      if (fromPlan) { fromPlan = false; return; }
      activePlanItem = null;
    } catch (e) {}
  });
  ['startQuickDemo', 'startScenario', 'startStory', 'startMinimalPairsSession', 'startDynamicProbe'].forEach(function (fnName) {
    wrapBefore(fnName, function () {
      try { activePlanItem = null; } catch (e) {}
    });
  });
  wrapBefore('updatePlanItemOnFinish', function (sessionData) {
    try {
      if (activePlanItem && sessionData && sessionData.child_id && activePlanItem.child_id !== sessionData.child_id) {
        activePlanItem = null;
        toast('البند في الخطة لطفل تاني — ما اتعلّمش كمكتمل', 'info');
      }
    } catch (e) {}
  });

  /* ============================================================
     6) المكتبة والأطلس والاستوديو → الجلسة
     ============================================================ */
  function ensureOption(sel, value, label) {
    if (!sel || !value) return;
    var has = Array.prototype.some.call(sel.options, function (o) { return o.value === value; });
    if (!has) {
      var o = document.createElement('option');
      o.value = value;
      o.textContent = label || value;
      sel.appendChild(o);
    }
    sel.value = value;
  }

  window.r40StartSession = function (sound, level) {
    if (!kidsArr().length) { toast('أضف طفل أول', 'error'); if (typeof openModal === 'function') openModal('add-kid-modal'); return; }
    var kidSel = el('session-kid-select');
    if (kidSel && !kidSel.value) kidSel.value = kidsArr()[0].id;
    ensureOption(el('session-sound-select'), sound);
    ensureOption(el('session-level-select'), level || 'word_first', levelLabel(level || 'word_first'));
    var proto = el('session-protocol-select');
    if (proto) proto.value = 'van_riper';
    var mp = el('minimal-pairs-section'); if (mp) mp.classList.add('hidden');
    if (typeof navigateTo === 'function') navigateTo('session');
    setTimeout(function () { if (typeof startSession === 'function') startSession(); }, 90);
  };

  function addWordsToBank(groups) {
    var cur = typeof getCustomWords === 'function' ? getCustomWords() : [];
    var added = 0;
    (groups || []).forEach(function (g) {
      (g.words || []).forEach(function (w) {
        var t = String(w || '').trim();
        if (!t) return;
        if (cur.some(function (x) { return x && x.w === t; })) return;
        cur.push({ w: t, e: '❓', p: g.level || 'word_first', custom: true });
        added++;
      });
    });
    if (added && typeof saveCustomWords === 'function') saveCustomWords(cur);
    if (typeof renderCustomWords === 'function') { try { renderCustomWords(); } catch (e) {} }
    toast(added ? ('✅ اتضاف ' + added + ' كلمة لبنك الكلمات') : 'الكلمات دي موجودة في البنك بالفعل', added ? 'success' : 'info');
  }

  window.r40AddAtlasWords = function (letter) {
    var p = atlas()[letter];
    if (!p) return;
    addWordsToBank([
      { level: 'word_first', words: p.w1 || [] },
      { level: 'word_mid', words: p.w2 || [] },
      { level: 'word_last', words: p.w3 || [] }
    ]);
  };

  window.openPhonemeDetail = function (letter) {
    var p = atlas()[letter];
    if (!p) return;
    var box = el('phoneme-detail-content');
    if (!box) return;
    var kid = kidById(activeChild());
    var m = kid ? masteryFor(kid.id, letter, goalLevel(kid)) : null;
    var idx = window.RAFEEQ_INDEX;
    var cls = (idx && idx.CLASS && idx.CLASS[letter]) || '';
    var cov = idx ? idx.coverage(letter) : null;
    var kidDialectNow = (kid && kid.dialect) ? kid.dialect : 'other';
    var pairGroups = (idx ? idx.pairsFor(letter) : []).filter(function (g) {
      return (typeof pairGroupAllowed !== 'function') ? true : pairGroupAllowed(g.key, kidDialectNow);
    });
    var hiddenPairs = (idx ? idx.pairsFor(letter) : []).filter(function (g) {
      return (typeof pairGroupAllowed === 'function') && !pairGroupAllowed(g.key, kidDialectNow);
    });
    var stories = idx ? idx.storiesWith(letter) : [];
    var scenes = idx ? idx.scenariosWith(letter) : [];
    var plan = idx ? idx.planFor(letter) : null;
    var sInfo = (idx ? idx.sounds() : []).filter(function (x) { return x.key === letter; })[0] || null;
    var levels = (typeof HIERARCHY !== 'undefined' ? HIERARCHY : []).map(function (h) {
      return '<option value="' + esc(h.key) + '"' + (h.key === 'word_first' ? ' selected' : '') + '>' + esc(h.label) + '</option>';
    }).join('');

    box.innerHTML =
      '<div class="phoneme-header"><div class="phoneme-big">' + esc(letter) + '</div><div class="phoneme-name">' + esc(p.n) + '</div></div>' +
      '<div class="card">' +
        '<div class="info-row"><span class="label">العمر</span><span class="value"><span class="num">' + esc(p.aMin) + '-' + esc(p.aMax) + '</span> سنوات</span></div>' +
        (cls ? '<div class="info-row"><span class="label">المخرج</span><span class="value">' + esc(cls) + '</span></div>' : '') +
        (sInfo && sInfo.dialectSensitive ? '<div class="info-row"><span class="label">لهجة</span><span class="value" style="font-size:.78rem">صوت بيتأثر باللهجة — إبداله مش خطأ صوتي نهائي، والجلسة بتتحسب تقديرية لحد مراجعتك.</span></div>' : '') +
        (cov ? '<div class="info-row"><span class="label">كلمات على /' + esc(letter) + '/</span><span class="value"><span class="num">' + cov.first + '</span> أول · <span class="num">' + cov.mid + '</span> وسط · <span class="num">' + cov.last + '</span> آخر</span></div>' : '') +
        (kid ? '<div class="info-row"><span class="label">' + esc(kid.name) + ' على الصوت ده</span><span class="value">' + esc(m ? m.status : '—') + '</span></div>' : '') +
      '</div>' +
      '<div class="card" style="background:#f0fdfa;border-right:4px solid var(--primary)">' +
        '<h4 style="margin:0 0 8px">من الأطلس للجلسة</h4>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
          '<select id="r40-ph-level" class="form-control" style="width:auto">' + levels + '</select>' +
          '<button class="btn btn-primary btn-sm" data-onclick="r40StartDetail(\'' + esc(letter) + '\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button>' +
          '<button class="btn btn-outline btn-sm" data-onclick="r40AddAtlasWords(\'' + esc(letter) + '\')"><i class="fa-solid fa-plus"></i> ضيف كلماته لبنك الكلمات</button>' +
        '</div>' +
        '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">كل مستوى بياخد مادته: الحرف للمفرد، المقاطع للمقطع، الكلمات للمواضع، وإطار عبارة/جملة/محادثة للمستويات الأخيرة.</p>' +
      '</div>' +
      (pairGroups.length ? '<div class="card"><h4 style="margin:0 0 6px">أزواج التمييز السمعي اللي فيها /' + esc(letter) + '/</h4>' +
        pairGroups.map(function (g) {
          return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">' +
            '<div><strong style="font-size:.85rem">' + esc(g.name) + '</strong>' +
            (g.note ? '<div style="font-size:.72rem;color:var(--text-muted)">' + esc(g.note) + '</div>' : '') + '</div>' +
            '<span style="font-size:.75rem;color:var(--text-muted)"><span class="num">' + g.count + '</span> زوج</span>' +
            '<button class="btn btn-outline btn-sm" data-onclick="r40StartMinimalPair(\'' + esc(g.key) + '\')">ابدأ</button></div>';
        }).join('') +
        (hiddenPairs.length ? '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">مخفي للطفل ده (' + esc(kidDialectNow === 'other' ? 'لهجة غير محددة' : kidDialectNow) + '): ' + hiddenPairs.map(function (g) { return esc(g.name); }).join('، ') + ' — أزواج لهجة مصرية، بتظهر لما لهجة الطفل تكون «مصرية».</p>' : '') +
        '</div>' : '') +
      ((stories.length || scenes.length) ? '<div class="card"><h4 style="margin:0 0 6px">قصص وسيناريوهات فيها الصوت</h4>' +
        stories.map(function (x) {
          return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--border)"><span style="font-size:.84rem">📖 ' + esc(x.title) + ' <span style="color:var(--text-muted);font-size:.72rem">(' + x.hits + '/' + x.total + ' كلمة)</span></span><button class="btn btn-outline btn-sm" data-onclick="startStory(\'' + esc(x.id) + '\')">ابدأ</button></div>';
        }).join('') +
        scenes.map(function (x) {
          return '<div style="display:flex;justify-content:space-between;gap:8px;align-items:center;padding:5px 0;border-bottom:1px solid var(--border)"><span style="font-size:.84rem">🌅 ' + esc(x.name) + ' <span style="color:var(--text-muted);font-size:.72rem">(' + x.hits + '/' + x.total + ')</span></span><button class="btn btn-outline btn-sm" data-onclick="startScenario(\'' + esc(x.id) + '\')">ابدأ</button></div>';
        }).join('') +
        '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">القصص والسيناريوهات مادة لغة وتعميم، مش مادة محمّلة على الصوت. عدد الكلمات اللي فيها الصوت مكتوب جانب كل واحدة.</p></div>' : '') +
      (plan ? '<div class="card"><h4 style="margin:0 0 6px">خطة /' + esc(letter) + '/</h4>' +
        '<div style="font-size:.8rem;line-height:1.9"><strong>' + esc(plan.name) + '</strong>' +
        (plan.age ? ' <span style="color:var(--text-muted);font-size:.75rem">(' + esc(plan.age) + ')</span>' : '') + '<br>' +
        (plan.cue ? '<span style="color:#92400e;background:#fffbeb;padding:4px 6px;border-radius:6px">تلميح المخرج: ' + esc(plan.cue) + '</span><br>' : '') +
        'أهداف: ' + plan.goals.map(esc).join(' • ') + '<br>' +
        'أنشطة: ' + plan.exercises.map(esc).join(' • ') + '<br>' +
        '<span style="color:var(--primary);font-weight:700">' + esc(plan.mastery) + '</span></div>' +
        '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">' + esc((typeof PLAN_NOTE !== 'undefined') ? PLAN_NOTE : '') + '</p></div>' : '') +
      '<div class="card"><h4>أول الكلمة</h4><div class="word-chips">' + (p.w1 || []).map(function (w) { return '<span class="word-chip" data-onclick="playOrRecord(\'' + esc(w) + '\')">' + esc(w) + '</span>'; }).join('') + '</div></div>' +
      '<div class="card"><h4>وسط الكلمة</h4><div class="word-chips">' + (p.w2 || []).map(function (w) { return '<span class="word-chip" data-onclick="playOrRecord(\'' + esc(w) + '\')">' + esc(w) + '</span>'; }).join('') + '</div></div>' +
      '<div class="card"><h4>آخر الكلمة</h4><div class="word-chips">' + (p.w3 || []).map(function (w) { return '<span class="word-chip" data-onclick="playOrRecord(\'' + esc(w) + '\')">' + esc(w) + '</span>'; }).join('') + '</div></div>';
    if (typeof navigateTo === 'function') navigateTo('phoneme');
  };

  window.r40StartDetail = function (letter) {
    var lv = el('r40-ph-level');
    window.r40StartSession(letter, lv ? lv.value : 'word_first');
  };

  window.r40StartMinimalPair = function (key) {
    if (!kidsArr().length) { toast('أضف طفل أول', 'error'); if (typeof openModal === 'function') openModal('add-kid-modal'); return; }
    var kidSel = el('session-kid-select');
    if (kidSel && !kidSel.value) kidSel.value = kidsArr()[0].id;
    var proto = el('session-protocol-select');
    if (proto) proto.value = 'minimal_pairs';
    if (typeof toggleMinimalPairsSection === 'function') toggleMinimalPairsSection();
    var sel = el('minimal-pair-select');
    if (sel) sel.value = key;
    if (typeof navigateTo === 'function') navigateTo('session');
    setTimeout(function () { if (typeof startMinimalPairsSession === 'function') startMinimalPairsSession(); }, 90);
  };

  /* مكتبة الملفات: من الكلمات والأزواج تبدأ جلسة على طول */
  function libBar(id) {
    if (id !== 'words' && id !== 'pairs') {
      var old = el('r40-lib-bar');
      if (old) old.remove();
      return;
    }
    var body = el('library-hub-body');
    if (!body || el('r40-lib-bar')) return;
    var letters = Object.keys(atlas());
    var bar = document.createElement('div');
    bar.id = 'r40-lib-bar';
    bar.style.cssText = 'background:#f0fdfa;border-right:4px solid var(--primary);border-radius:10px;padding:10px;margin:12px 0';
    bar.innerHTML = '<div style="font-weight:800;font-size:.85rem;margin-bottom:6px">من المكتبة للجلسة</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="r40-lib-sound" class="form-control" style="width:auto">' + letters.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + ' — ' + esc(atlas()[l].n) + '</option>'; }).join('') + '</select>' +
      '<select id="r40-lib-level" class="form-control" style="width:auto">' + (HIERARCHY || []).map(function (h) { return '<option value="' + esc(h.key) + '"' + (h.key === 'word_first' ? ' selected' : '') + '>' + esc(h.label) + '</option>'; }).join('') + '</select>' +
      '<button class="btn btn-primary btn-sm" data-onclick="r40StartFromLibrary()"><i class="fa-solid fa-play"></i> ابدأ</button>' +
      '</div>';
    body.appendChild(bar);
  }
  wrap('contentTab', function (id) { libBar(id); });
  wrap('openLibraryHub', function (id) { libBar(id || 'book'); });

  window.r40StartFromLibrary = function () {
    var s = el('r40-lib-sound'), l = el('r40-lib-level');
    if (typeof closeLibraryHub === 'function') closeLibraryHub();
    window.r40StartSession(s ? s.value : 'س', l ? l.value : 'word_first');
  };

  /* الاستوديو (تسجيلات الأخصائي) → إعداد الجلسة */
  function voiceHint() {
    var box = el('r40-voice-hint');
    var snd = el('session-sound-select');
    if (!snd || !snd.value) { if (box) box.remove(); return; }
    var sound = snd.value;
    var pool = {};
    try {
      (DEFAULT_WORDS[sound] || []).forEach(function (w) { pool[w.w] = 1; });
      (DAILY_WORDS[sound] || []).forEach(function (w) { pool[typeof w === 'string' ? w : w.w] = 1; });
      var p = atlas()[sound];
      if (p) { (p.w1 || []).concat(p.w2 || [], p.w3 || []).forEach(function (w) { pool[w] = 1; }); }
    } catch (e) {}
    var words = Object.keys(pool).filter(Boolean);
    if (!words.length) { if (box) box.remove(); return; }
    if (typeof getVoiceKeys !== 'function') return;
    getVoiceKeys().then(function (keys) {
      var set = {};
      (keys || []).forEach(function (k) { set[k] = 1; });
      var have = words.filter(function (w) { return set[w]; }).length;
      var target = el('r40-voice-hint');
      if (!target) {
        target = document.createElement('div');
        target.id = 'r40-voice-hint';
        var anchor = el('mastery-info');
        if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(target, anchor.nextSibling);
        else { var setup = el('session-setup'); if (setup) setup.appendChild(target); }
      }
      target.style.cssText = 'display:flex;align-items:center;gap:8px;background:#fffbeb;border-right:4px solid var(--accent);border-radius:10px;padding:8px 10px;margin-bottom:10px;font-size:.8rem;font-weight:700';
      target.innerHTML = '<span style="flex:1">🎙️ عندك <span class="num">' + have + '</span> من <span class="num">' + words.length + '</span> كلمة مسجّلة بصوتك على /' + esc(sound) + '/</span>' +
        '<button class="btn btn-outline btn-sm" data-onclick="r40OpenStudio()">سجّل</button>';
    }).catch(function () {});
  }
  window.r40OpenStudio = function () {
    var snd = el('session-sound-select');
    if (typeof navigateTo === 'function') navigateTo('voice');
    var box = el('voice-search');
    if (box && snd && snd.value) { box.value = snd.value; if (typeof debounceRenderVoiceList === 'function') debounceRenderVoiceList(); }
  };
  wrap('updateHierarchyStatus', function () { setTimeout(voiceHint, 30); });
  wrap('navigateTo', function (v) { if (v === 'session') setTimeout(voiceHint, 60); });

  /* ============================================================
     7) أنماط الأخطاء: لكل طفل، مش لأول طفل في القائمة
     ============================================================ */
  function errorStats(kidId) {
    var ks = kidSessions(kidId).filter(function (s) {
      if (!s) return false;
      if (['assessment', 'baseline', 'language_assessment', 'dynamic_assessment'].indexOf(s.protocol) !== -1) return false;
      return s.is_estimate !== true;
    });
    var counts = { substitution: 0, omission: 0, distortion: 0 };
    var bySound = {};
    var total = 0;
    ks.forEach(function (s) {
      var eb = errBreakdown(s);
      Object.keys(counts).forEach(function (k) { if (eb[k]) counts[k] += Number(eb[k]) || 0; });
      var sum = Object.keys(counts).reduce(function (t, k) { return t + (Number(eb[k]) || 0); }, 0);
      total += sum;
      if (sum > 0 && s.target_sound && String(s.target_sound).length <= 2) {
        bySound[s.target_sound] = (bySound[s.target_sound] || 0) + sum;
      }
    });
    return { sessions: ks, counts: counts, total: total, bySound: bySound };
  }

  function renderEp(kidId) {
    var body = el('ep-body');
    if (!body) return;
    var kid = kidById(kidId);
    if (!kid) { body.innerHTML = '<div class="card">اختر طفلاً</div>'; return; }
    var st = errorStats(kidId);
    if (!st.total) {
      body.innerHTML = '<div class="card text-center" style="padding:2rem"><div style="font-size:2.4rem">📊</div>' +
        '<p style="margin:.4rem 0 .2rem;font-weight:800">لسه مفيش أخطاء مسجّلة لـ' + esc(kid.name) + '</p>' +
        '<p style="font-size:.82rem;color:var(--text-muted);margin:0 0 .7rem">سجّل نوع الخطأ (إبدال / حذف / تشويه) أثناء الجلسة عشان التحليل يشتغل.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="selectKidForSession(\'' + esc(kid.id) + '\')"><i class="fa-solid fa-play"></i> ابدأ جلسة</button></div>';
      return;
    }
    var labels = { substitution: 'إبدال', omission: 'حذف', distortion: 'تشويه' };
    var colors = { substitution: '#EF4444', omission: '#F59E0B', distortion: '#8B5CF6' };
    var html = '<div class="card"><h4 style="margin:0 0 .75rem">📊 ملخص ' + esc(kid.name) + ' (' + sessionsAr(st.sessions.length) + ')</h4>';
    Object.keys(st.counts).forEach(function (k) {
      if (!st.counts[k]) return;
      var pct = Math.round(st.counts[k] / st.total * 100);
      html += '<div class="error-pattern-item"><div style="display:flex;justify-content:space-between;margin-bottom:6px"><strong>' + labels[k] + '</strong>' +
        '<span style="color:' + colors[k] + ';font-weight:800"><span class="num">' + pct + '%</span> (<span class="num">' + st.counts[k] + '</span>)</span></div>' +
        '<div class="error-pattern-bar"><div class="error-pattern-fill" style="width:' + pct + '%;background:' + colors[k] + '"></div></div></div>';
    });
    html += '</div>';

    var sounds = Object.keys(st.bySound).sort(function (a, b) { return st.bySound[b] - st.bySound[a]; });
    if (sounds.length) {
      html += '<div class="card"><h4 style="margin:0 0 .5rem">أصوات عليها أخطاء</h4>' +
        sounds.slice(0, 6).map(function (s) {
          return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border)">' +
            '<b>/' + esc(s) + '/</b><span style="font-size:.8rem;color:var(--text-muted)"><span class="num">' + st.bySound[s] + '</span> خطأ</span>' +
            '<button class="btn btn-outline btn-sm" data-onclick="r40StartSession(\'' + esc(s) + '\',\'word_first\')">ابدأ</button></div>';
        }).join('') + '</div>';
    }

    var dominant = Object.keys(st.counts).sort(function (a, b) { return st.counts[b] - st.counts[a]; })[0];
    var advice = dominant === 'substitution'
        ? 'إبدال: ابدأ بتمييز سمعي بين الصوت والبديل (أزواج دنيا)، وبعدين ثبّت المخرج في مقاطع.'
        : dominant === 'omission'
            ? 'حذف: شوف هو بيحذف من أول الكلمة ولا وسطها ولا آخرها، وابدأ من المقطع اللي بيحذفه.'
            : 'تشويه: المشكلة في المخرج نفسه — ابدأ بتلميح مخرج (مرآة أو تلميح لمسي)، مش بسرعة الكلام.';
    html += '<div class="card" style="background:#f0f9ff;border-right:4px solid var(--primary)"><h4 style="margin:0 0 .5rem;color:#0369a1">💡 التوصية</h4>' +
      '<p style="margin:0;font-size:0.85rem">النمط السائد: <strong>' + labels[dominant] + '</strong><br>' + advice + '</p></div>';

    if (typeof analyzePhonologicalProcesses === 'function') {
      try {
        var an = analyzePhonologicalProcesses(kidId);
        if (an && an.likelyProcesses && an.likelyProcesses.length) {
          html += '<div class="card"><h4 style="margin:0 0 .5rem">عمليات صوتية محتملة</h4>' +
            an.likelyProcesses.slice(0, 4).map(function (p) {
              return '<div style="padding:6px 0;border-bottom:1px solid var(--border);font-size:.85rem"><b>' + esc(p.icon) + ' ' + esc(p.name) + '</b> ' +
                '<span style="color:var(--text-muted)">(<span class="num">' + esc(p.percentage) + '%</span>)</span></div>';
            }).join('') +
            '<p style="font-size:.72rem;color:var(--text-muted);margin:8px 0 0">تحليل تقديري من عدّ الأخطاء — مش تحليل عيّنة كلام متصل، والقرار النهائي للأخصائي.</p></div>';
        }
      } catch (e) {}
    }
    body.innerHTML = html;
  }

  window.r40SetEpKid = function (id) { setActiveChild(id); renderEp(id); };

  window.renderErrorPatterns = function () {
    var c = el('patterns-content');
    if (!c) return;
    if (!kidsArr().length) {
      c.innerHTML = '<div class="empty-state"><i class="fa-solid fa-child-reaching"></i><p style="font-weight:800">لسه مفيش أطفال</p>' +
        '<p style="font-size:.82rem">أضف طفل عشان نقدر نحلل أنماط الأخطاء من جلساته.</p>' +
        '<button class="btn btn-primary btn-sm" data-onclick="openModal(\'add-kid-modal\')">إضافة طفل</button></div>';
      return;
    }
    var cur = activeChild();
    c.innerHTML = '<div class="card"><label class="input-label">الطفل</label>' +
      '<select class="form-control" data-onchange="r40SetEpKid(this.value)">' +
      kidsArr().map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === cur ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') +
      '</select></div><div id="ep-body"></div>';
    renderEp(cur);
  };

  /* ============================================================
     8) الأدوات المحلية: كل تسجيل بيتسجّل باسم الطفل المختار
     ============================================================ */
  var STAMP_KEYS = ['rafeeq_clinical_advanced_v1', 'rafeeq_inclusion_features_v1', 'rafeeq_academic_v1', 'rafeeq_music_v1'];
  function stampValue(v, cid) {
    if (!v || typeof v !== 'object') return v;
    if (Array.isArray(v)) {
      v.forEach(function (x) {
        if (x && typeof x === 'object' && !x.child_id && (x.date || x.at)) x.child_id = cid;
      });
      return v;
    }
    Object.keys(v).forEach(function (k) {
      var x = v[k];
      if (Array.isArray(x)) stampValue(x, cid);
      else if (x && typeof x === 'object' && !x.child_id && x.date) x.child_id = cid;
    });
    return v;
  }
  try {
    var proto = window.Storage && window.Storage.prototype;
    var rawSet = proto && proto.setItem;
    if (rawSet && !proto.__r40) {
      proto.setItem = function (key, value) {
        try {
          if (STAMP_KEYS.indexOf(String(key)) !== -1 && typeof value === 'string') {
            var cid = activeChild();
            if (cid) {
              var parsed = JSON.parse(value);
              value = JSON.stringify(stampValue(parsed, cid));
            }
          }
        } catch (e) {}
        return rawSet.call(this, key, value);
      };
      proto.__r40 = true;
    }
  } catch (e) { console.warn('[r40] stamp', e); }

  function stampKey(key) {
    var cid = activeChild();
    if (!cid) return;
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return;
      var v = JSON.parse(raw);
      var before = JSON.stringify(v);
      stampValue(v, cid);
      var after = JSON.stringify(v);
      if (after !== before) localStorage.setItem(key, after);
    } catch (e) {}
  }
  var SAVE_HOOKS = {
    caSaveMethod: 'rafeeq_clinical_advanced_v1', caAddMotor: 'rafeeq_clinical_advanced_v1',
    caAddPerception: 'rafeeq_clinical_advanced_v1', caAddStim: 'rafeeq_clinical_advanced_v1',
    caAddSample: 'rafeeq_clinical_advanced_v1', caAddDose: 'rafeeq_clinical_advanced_v1',
    caAddHome: 'rafeeq_clinical_advanced_v1',
    incAddSchool: 'rafeeq_inclusion_features_v1', incSaveStory: 'rafeeq_inclusion_features_v1',
    incAddGoal: 'rafeeq_inclusion_features_v1',
    acPick: 'rafeeq_academic_v1', muPick: 'rafeeq_music_v1'
  };
  Object.keys(SAVE_HOOKS).forEach(function (fnName) {
    var key = SAVE_HOOKS[fnName];
    wrap(fnName, function () { stampKey(key); });
  });

  function ctxBarHtml() {
    if (!kidsArr().length) return '';
    var cur = activeChild();
    return '<div style="background:#f0fdfa;border-right:4px solid var(--primary);border-radius:10px;padding:8px 10px;margin-bottom:10px">' +
      '<label class="input-label" style="margin:0 0 4px">التسجيل باسم</label>' +
      '<select class="form-control" data-onchange="r40SetChild(this.value)">' +
      kidsArr().map(function (k) { return '<option value="' + esc(k.id) + '"' + (k.id === cur ? ' selected' : '') + '>' + esc(k.name) + '</option>'; }).join('') +
      '</select>' +
      '<div style="font-size:.7rem;color:var(--text-muted);margin-top:4px">كل سطر هيتحفظ مربوط بالطفل ده — عشان السجل الزمني ما يخلطش الأطفال.</div></div>';
  }
  window.r40SetChild = function (id) {
    setActiveChild(id);
    ['r40-ctx-clinical', 'r40-ctx-inclusion', 'r40-ctx-academic', 'r40-ctx-music'].forEach(function (bid) {
      var b = el(bid);
      if (b) b.innerHTML = ctxBarHtml();
    });
    var sel = el('session-kid-select');
    if (sel && sel.value !== id) { sel.value = id; if (typeof updateHierarchyStatus === 'function') updateHierarchyStatus(); }
  };

  function injectCtx(modalId, tabsId, barId) {
    var modal = el(modalId);
    if (!modal) return;
    var tabs = el(tabsId);
    if (!tabs) return;
    var bar = el(barId);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = barId;
      tabs.parentNode.insertBefore(bar, tabs);
    }
    bar.innerHTML = ctxBarHtml();
  }
  wrap('openClinicalAdvanced', function () { injectCtx('clinical-advanced-modal', 'ca-tabs', 'r40-ctx-clinical'); });
  wrap('openInclusionAdvanced', function () { injectCtx('inclusion-advanced-modal', 'inc-tabs', 'r40-ctx-inclusion'); });
  wrap('openAcademicActivities', function () { injectCtx('academic-modal', 'acad-tabs', 'r40-ctx-academic'); });
  wrap('openMusicActivities', function () { injectCtx('music-modal', 'music-tabs', 'r40-ctx-music'); });

  wrap('selectKidForSession', function (id) { setActiveChild(id); });

  /* ============================================================
     9) الإقلاع
     ============================================================ */
  function injectStyle() {
    if (el('r40-style')) return;
    try {
      var st = document.createElement('style');
      st.id = 'r40-style';
      st.textContent = 'body.printing-report #r40-next{display:none !important}@media print{#r40-next{display:none !important}}';
      (document.head || document.documentElement).appendChild(st);
    } catch (e) {}
  }

  function boot() {
    injectStyle();
    try { if (activeChild()) setActiveChild(activeChild()); } catch (e) {}
    try { voiceHint(); } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();

  window.RAFEEQ_INTEGRATIONS = R;
  window.r40 = { score: score, indep: indep, kidScore: kidScore, goalSound: goalSound, goalLevel: goalLevel,
                 masteryFor: masteryFor, nextLevel: nextLevel, homework: homework, errorStats: errorStats,
                 buildReportFromRow: buildReportFromRow, activeChild: activeChild };
})();
