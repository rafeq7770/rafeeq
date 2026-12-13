/* ============================================================
   progress-timeline.js — رفيق | السجل الزمني الموحّد 🕒
   يقرأ السجلات المحلية الموجودة فعلاً في الفروع ويعرضها
   ترتيباً زمنياً وصفياً + شبكة جرعة أسبوعية.

   ⚠️ حدود حاكمة:
   - محلي بالكامل (localStorage فقط): ما بيقراش AIS ولا يرسل للسيرفر.
   - لا تشخيص، لا ترتيب أطفال، لا مقارنة بمعيار عمري.
   - الاتجاه ما بيظهرش إلا بـ ٣ قياسات فأكثر (نفس قاعدة AIS).
   - نسبة الالتزام متغير وصفي/تفسيري، مش دليل نجاح تدخل.
   السند: BRANCH-SCIENCE.md §8 + §1 (الجرعة والوفاء)
   ============================================================ */
(function () {
  'use strict';

  var PREF_KEY = 'rafeeq_progress_timeline_v1';
  var BRANCHES = [
    ['all', 'كل الفروع'],
    ['clinical', '🗣️ التخاطب'],
    ['inclusion', '🤝 الدمج'],
    ['skills', '🎨 المهارات'],
    ['academic', '📚 الأكاديمي'],
    ['music', '🎵 الموسيقى'],
    ['notes', '📝 مفكرة وخطط']
  ];
  var active = 'all';

  function esc(v) {
    var s = String(v === undefined || v === null ? '' : v);
    if (window.Security && typeof window.Security.escapeHTML === 'function') return window.Security.escapeHTML(s);
    return s.replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function get(key, fallback) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
    catch (e) { return fallback; }
  }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function day(v) { return String(v || '').slice(0, 10) || '—'; }
  function weekOf(dateStr) {
    var d = new Date(String(dateStr || '').slice(0, 10) + 'T00:00:00');
    if (isNaN(d.getTime())) return 'غير مؤرّخ';
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + 4 - (d.getDay() || 7));
    var yearStart = new Date(d.getFullYear(), 0, 1);
    var wk = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return d.getFullYear() + '/أسبوع ' + wk;
  }
  function line(parts) { return parts.filter(function (p) { return p !== '' && p !== null && p !== undefined; }).join(' · '); }

  function collect() {
    var out = [];

    // ١) التخاطب — clinical-advanced.js
    var c = get('rafeeq_clinical_advanced_v1', {});
    if (c.method && c.method.date) out.push({ date: c.method.date, branch: 'clinical', icon: '🧭', label: 'مُوجِّه الطريقة', detail: String(c.method.label || c.method.method || 'تم توثيق قرار المدخل') });
    arr(c.motor).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '🔗', label: 'السلسلة الحركية', detail: line([r.phaseLabel || r.phase, 'محاولات ' + num(r.trials), 'دقائق ' + num(r.minutes)]) });
    });
    arr(c.perception).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '👂', label: 'إدراك سمعي', detail: 'محاولات ' + num(r.trials) + ' · صحيح ' + num(r.correct) });
    });
    arr(c.stim).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '💬', label: 'تحفيز وإعادة صياغة', detail: num(r.count) + ' مرة / ' + num(r.minutes) + ' دقيقة = ' + num(r.perMin) + ' لكل دقيقة (مؤشر وفاء)' });
    });
    arr(c.sample).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '📝', label: 'عينة لغة', detail: num(r.count) + ' عبارة · MLU ' + num(r.mlu) + ' · TNW ' + (r.tnw === undefined ? '—' : num(r.tnw)) + ' · NDW وصفي ' + num(r.ndw) });
    });
    arr(c.dose).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '📊', label: 'الجرعة والالتزام', detail: 'مخطط ' + num(r.planned) + ' · منفّذ ' + num(r.done) + ' · دقائق ' + num(r.minutes) + ' · محاولات ' + num(r.trials) });
    });
    arr(c.home).forEach(function (r) {
      out.push({ date: r.date, branch: 'clinical', icon: '🏠', label: 'ممارسة الأهل', detail: line([r.activity, 'دقائق ' + num(r.minutes), 'دقة ' + num(r.accuracy) + '%']) });
    });

    // ٢) الدمج — inclusion-features.js
    var i = get('rafeeq_inclusion_features_v1', {});
    arr(i.school).forEach(function (r) {
      out.push({ date: r.date, branch: 'inclusion', icon: '🏫', label: 'سجل المشاركة', detail: line([r.context || r.contextLabel || r.setting, 'مستوى ' + (r.level === undefined ? '—' : num(r.level)), r.facilitator || r.support]) });
    });
    arr(i.stories).forEach(function (r) {
      out.push({ date: r.date, branch: 'inclusion', icon: '📖', label: 'سرد تربوي', detail: 'عنوان: ' + String(r.title || '—') + ' · سرد داعم (مش Social Stories™ مرخّص)' });
    });
    arr(i.goals).forEach(function (r) {
      out.push({ date: r.date, branch: 'inclusion', icon: '🎯', label: 'هدف ICF / GAS', detail: line([r.domainLabel || r.domain, String(r.text || '').slice(0, 70), 'مرساة ' + String(r.current === undefined ? '—' : r.current)]) });
    });

    // ٣) المهارات — skills.js
    var s = get('rafeeq_skills_v1', {});
    var skillKid = (window.RAFEEQ_SKILLS && window.RAFEEQ_SKILLS.childId && window.RAFEEQ_SKILLS.childId()) || 'default';
    arr(s[skillKid]).forEach(function (r) {
      out.push({ date: r.date || r.at, branch: 'skills', icon: '🎨', label: 'نشاط مهارات', detail: line([r.title || r.activity, r.domain, 'نجوم الجهد ' + num(r.stars)]) });
    });

    // ٤) الأكاديمي — academic-activities.js
    arr(get('rafeeq_academic_v1', {}).records).forEach(function (r) {
      out.push({ date: r.date, branch: 'academic', icon: '📚', label: 'نشاط أكاديمي', detail: String(r.id || 'نشاط') + ' · ' + (num(r.ok) ? 'إجابة صحيحة' : 'محاولة') + ' (لعب، مش اختبار)' });
    });

    // ٥) الموسيقى — music-activities.js
    arr(get('rafeeq_music_v1', {}).records).forEach(function (r) {
      out.push({ date: r.date, branch: 'music', icon: '🎵', label: 'نشاط موسيقي', detail: String(r.id || 'نشاط') + ' · ' + (num(r.ok) ? 'تمييز صحيح' : 'محاولة') + ' (لعب تمييزي)' });
    });

    // ٦) مفكرة وخطط الجلسة
    arr(get('rafeeq_notes', [])).forEach(function (r) {
      out.push({ date: r.date, branch: 'notes', icon: '📝', label: 'ملاحظة سريعة', detail: String(r.text || '').slice(0, 160) });
    });
    arr(get('rafeeq_plans', [])).forEach(function (r) {
      out.push({ date: r.date, branch: 'notes', icon: '🗂️', label: 'خطة جلسة', detail: String(r.goal || '') + (r.activities ? ' · ' + String(r.activities).slice(0, 80) : '') });
    });

    out.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    return out;
  }

  function doseGrid() {
    var rows = arr(get('rafeeq_clinical_advanced_v1', {}).dose);
    if (!rows.length) return '<p style="color:var(--text-muted);font-size:.85rem">لا توجد جرعات مسجّلة بعد في «📊 الجرعة والالتزام».</p>';
    var groups = {};
    rows.forEach(function (r) {
      var w = weekOf(r.date);
      if (!groups[w]) groups[w] = [];
      groups[w].push(r);
    });
    var html = '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:.8rem">' +
      '<thead><tr><th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">الأسبوع</th>' +
      '<th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">مخطط</th>' +
      '<th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">منفّذ</th>' +
      '<th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">دقائق</th>' +
      '<th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">التزام وصفي</th>' +
      '<th style="text-align:right;padding:6px;border-bottom:2px solid var(--border)">الاتجاه</th></tr></thead><tbody>';
    Object.keys(groups).sort().reverse().forEach(function (w) {
      var g = groups[w];
      var planned = 0, done = 0, mins = 0;
      g.forEach(function (r) { planned += num(r.planned); done += num(r.done); mins += num(r.minutes); });
      var pct = planned > 0 ? Math.round(done / planned * 100) : 0;
      var trend = '— (أقل من ٣ قياسات)';
      if (g.length >= 3) {
        var first = num(g[g.length - 1].done), last = num(g[0].done);
        trend = last > first ? '↗ ارتفاع في التسجيل' : (last < first ? '↘ انخفاض في التسجيل' : '→ ثبات في التسجيل');
      }
      html += '<tr><td style="padding:6px;border-bottom:1px solid var(--border)">' + esc(w) + '</td>' +
        '<td style="padding:6px;border-bottom:1px solid var(--border)">' + planned + '</td>' +
        '<td style="padding:6px;border-bottom:1px solid var(--border)">' + done + '</td>' +
        '<td style="padding:6px;border-bottom:1px solid var(--border)">' + mins + '</td>' +
        '<td style="padding:6px;border-bottom:1px solid var(--border)">' + pct + '% (وصف)</td>' +
        '<td style="padding:6px;border-bottom:1px solid var(--border)">' + esc(trend) + '</td></tr>';
    });
    return html + '</tbody></table></div>';
  }

  function render() {
    var body = document.getElementById('pt-body');
    if (!body) return;
    var select = document.getElementById('pt-branch');
    if (select) select.value = active;

    var all = collect();
    var shown = active === 'all' ? all : all.filter(function (e) { return e.branch === active; });
    var limited = shown.slice(0, 120);

    var counts = {};
    BRANCHES.forEach(function (b) { counts[b[0]] = 0; });
    all.forEach(function (e) { if (counts[e.branch] !== undefined) counts[e.branch]++; });

    var html = '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px">' +
      '<label class="input-label" style="margin:0">الفرع:</label>' +
      '<select id="pt-branch" class="form-control" style="width:auto;min-width:170px" data-onchange="ptSetBranch(this.value)">' +
      BRANCHES.map(function (b) { return '<option value="' + b[0] + '">' + b[1] + ' (' + counts[b[0]] + ')</option>'; }).join('') +
      '</select>' +
      '<button class="btn btn-sm btn-outline" data-onclick="ptRefresh()"><i class="fa-solid fa-rotate"></i> تحديث</button>' +
      '<button class="btn btn-sm btn-outline" data-onclick="ptCopy()"><i class="fa-solid fa-copy"></i> نسخ الملخّص</button>' +
      '</div>';

    html += '<div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:9px;padding:9px 10px;font-size:.78rem;line-height:1.8;margin-bottom:12px">' +
      '<strong>السجل الزمني محلي بالكامل</strong> على هذا الجهاز، ولا يقرأ درجات AIS ولا يرسل شيئاً للسيرفر. ' +
      'السجلات <strong>وصفية</strong>: لا تشخيص، لا ترتيب بين الأطفال، لا مقارنة بمعيار عمري. ' +
      'الاتجاه لا يُعرض إلا بـ <strong>٣ قياسات فأكثر</strong>، ونسبة الالتزام متغير تفسيري <strong>ليس</strong> دليلاً على نجاح التدخل. ' +
      'السند: <code>BRANCH-SCIENCE.md §8</code>.</div>';

    html += '<h4 style="margin:0 0 6px;font-size:.95rem">📅 الجرعة الأسبوعية (تسجيل وصفي)</h4>' + doseGrid();

    html += '<h4 style="margin:16px 0 6px;font-size:.95rem">🕒 التسلسل الزمني (' + limited.length + ' من ' + shown.length + ')</h4>';
    if (!limited.length) {
      html += '<p style="color:var(--text-muted);font-size:.85rem">ما فيش سجلات في هذا الفرع بعد. سجّل من أدوات الفروع وارجع هنا.</p>';
    } else {
      html += '<div style="display:grid;gap:6px">';
      limited.forEach(function (e) {
        html += '<div style="background:#fff;border:1px solid var(--border);border-right:3px solid var(--primary);border-radius:8px;padding:7px 9px;font-size:.8rem;line-height:1.7">' +
          '<div style="font-weight:700">' + esc(e.icon) + ' ' + esc(e.label) + ' <span style="font-weight:400;color:var(--text-muted);font-size:.74rem">· ' + esc(day(e.date)) + '</span></div>' +
          '<div style="color:var(--text-muted)">' + esc(e.detail) + '</div></div>';
      });
      html += '</div>';
    }
    html += '<textarea id="pt-summary" class="form-control" rows="5" readonly style="margin-top:14px;font-size:.75rem" aria-label="ملخّص قابل للنسخ"></textarea>';

    body.innerHTML = html;
    var summary = document.getElementById('pt-summary');
    if (summary) {
      summary.value = 'رفيق — سجل زمني محلي (وصفي فقط)\n' +
        'إجمالي السجلات: ' + all.length + ' · المعروضة: ' + limited.length + '\n' +
        BRANCHES.filter(function (b) { return b[0] !== 'all'; }).map(function (b) { return b[1] + ': ' + counts[b[0]]; }).join(' · ') +
        '\n\nلا يُستخدم هذا الملخّص كتشخيص ولا كتقرير مدرسي رسمي. لا تُقارن الأطفال ببعضهم.';
    }
  }

  window.ptSetBranch = function (v) { active = v || 'all'; try { localStorage.setItem(PREF_KEY, active); } catch (e) {} render(); };
  window.ptRefresh = function () { render(); };
  window.ptCopy = function () {
    var t = document.getElementById('pt-summary');
    if (!t) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t.value).then(function () { if (window.showToast) window.showToast('تم نسخ الملخّص', 'success'); })
        .catch(function () { t.select(); });
    } else { t.select(); }
  };
  window.openProgressTimeline = function () {
    try { active = localStorage.getItem(PREF_KEY) || 'all'; } catch (e) { active = 'all'; }
    if (window.openModal) window.openModal('progress-timeline-modal');
    render();
  };

  window.RAFEEQ_PROGRESS_TIMELINE = { open: window.openProgressTimeline, refresh: window.ptRefresh, collect: collect };
})();
