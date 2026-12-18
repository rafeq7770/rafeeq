/* ============================================================
   referrals.js — رفيق (أكواد الإحالة / الشركاء)
   - الكود بيتبعت من ?ref=CODE أو من خانة التسجيل && يتثبّت بعد إنشاء الحساب عبر RPC.
   - الخصم على أول دفعة بس، والعمولة ٢٥٪ من المبلغ المحصّل بعد الخصم.
     الاتنين بيتحسبوا على السيرفر (create_payment_request / approve_payment_request).
     اللي هنا للعرض بس.
   - مفيش eval / new Function / inline handlers (CSP-safe).
   ============================================================ */
(function () {
  'use strict';

  var CODE_KEY = 'rafeeq_ref_code';
  var DEVICE_KEY = 'rafeeq_device_id';
  var BOUND_KEY = 'rafeeq_ref_bound';
  var state = { code: '', device: '', partner: null, bound: false };

  function ls(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
      return value;
    } catch (e) { return null; }
  }

  function newDevice() {
    var d = '';
    try { d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : ''; } catch (e) {}
    return d || ('dev-' + Date.now() + '-' + Math.random().toString(36).slice(2));
  }

  function normCode(c) { return String(c || '').trim().toUpperCase(); }

  function capture() {
    var c = '';
    try {
      var q = new URLSearchParams(location.search);
      c = q.get('ref') || q.get('ref_code') || q.get('code') || '';
    } catch (e) {}
    if (c) {
      c = normCode(c);
      ls(CODE_KEY, c);
      ls(BOUND_KEY, '');
      state.partner = null;
      state.fromUrl = true;
    }
    state.code = ls(CODE_KEY) || '';
    state.device = ls(DEVICE_KEY) || newDevice();
    ls(DEVICE_KEY, state.device);
    state.bound = ls(BOUND_KEY) === '1';
  }

  // كود من خانة التسجيل
  function setCode(c) {
    c = normCode(c);
    if (!c) return;
    if (c !== state.code) { state.partner = null; ls(BOUND_KEY, ''); state.bound = false; }
    state.code = c;
    ls(CODE_KEY, c);
    fetchPartner();
  }

  function planPrice(t) {
    try {
      if (typeof PLAN_PRICES !== 'undefined' && PLAN_PRICES && PLAN_PRICES[t]) return Number(PLAN_PRICES[t]);
    } catch (e) {}
    return 250;
  }

  function discountLive() {
    return !!(state.partner && state.partner.discount_available && Number(state.partner.discount_pct) > 0);
  }

  function pricing(price) {
    var p = Number(price) || 0;
    var d = discountLive() ? Number(state.partner.discount_pct) : 0;
    return { discount: d, net: Math.round(p * (1 - d / 100) * 100) / 100 };
  }

  function money(n) {
    var v = Math.round(Number(n) * 100) / 100;
    return (v % 1 === 0) ? String(v) : v.toFixed(2);
  }

  // الكود لازم يفضل حروف لاتيني && أرقامه ما تتقلبش عربي — data-latin بيحميه من التحويل العام
  function codeSpan(code) {
    var s = document.createElement('span');
    s.setAttribute('data-latin', '');
    s.setAttribute('dir', 'ltr');
    s.style.cssText = 'font-weight:800;letter-spacing:0.04em';
    s.textContent = String(code || '');
    return s;
  }

  // بيرجّع أجزاء النص: strings && {code:'X'}
  function noteParts() {
    if (!state.partner) return null;
    var base = planPrice('pro');
    if (!discountLive()) {
      return ['كود ', { code: state.partner.code },
        ' (' + state.partner.name + ') مسجّل — الخصم على أول دفعة بس، وانت عندك دفعة معتمدة قبل كده.'];
    }
    var pr = pricing(base);
    return ['🎁 كود ', { code: state.partner.code },
      ' — خصم ' + pr.discount + '% على أول دفعة: ' + money(pr.net) + ' ج بدل ' + money(base) +
      ' ج (' + state.partner.name + ')'];
  }

  function renderNote(el, parts) {
    if (!el) return;
    el.textContent = '';
    if (!parts) { el.classList.add('hidden'); return; }
    parts.forEach(function (p) {
      if (p && p.code !== undefined) el.appendChild(codeSpan(p.code));
      else el.appendChild(document.createTextNode(String(p)));
    });
    el.classList.remove('hidden');
  }

  function elem(tag, style, text) {
    var e = document.createElement(tag);
    if (style) e.style.cssText = style;
    if (text !== undefined && text !== null) e.textContent = String(text);
    return e;
  }

  function ensureBanner() {
    var b = document.getElementById('referral-banner');
    if (!b) {
      b = elem('div', 'position:fixed;bottom:14px;left:14px;right:14px;z-index:9999;' +
        'background:#0F766E;color:#fff;padding:10px 14px;border-radius:12px;' +
        'text-align:center;font-size:0.8rem;font-weight:700;box-shadow:0 8px 24px rgba(0,0,0,.18)');
      b.id = 'referral-banner';
      b.className = 'hidden';
      document.body.appendChild(b);
    }
    return b;
  }

  // سعر الباقة && الزرار في شاشة الدفع — لازم يعرضوا اللي هيتحوّل فعلاً
  function refreshPaywall() {
    var parts = noteParts();
    renderNote(document.getElementById('referral-paywall-note'), parts);
    renderNote(document.getElementById('referral-banner'), parts);

    var plan = (typeof selectedPlanType !== 'undefined' && selectedPlanType) ? selectedPlanType : 'pro';
    var base = planPrice(plan);
    var pr = pricing(base);
    var priceEl = document.getElementById('plan-price-' + plan);
    if (priceEl) {
      priceEl.textContent = discountLive()
        ? (money(pr.net) + ' ج في الشهر (بدل ' + money(base) + ' ج)')
        : (money(base) + ' ج في الشهر');
    }
    var line = document.getElementById('paywall-price-line');
    if (line) {
      if (discountLive()) {
        line.textContent = 'اللي هتحوّله: ' + money(pr.net) + ' ج — خصم ' + pr.discount +
          '% على أول دفعة بس، وبعد كده ' + money(base) + ' ج في الشهر.';
        line.classList.remove('hidden');
      } else {
        line.textContent = '';
        line.classList.add('hidden');
      }
    }
    var btn = document.getElementById('btn-pay-now');
    if (btn) btn.innerHTML = '<i class="fa-solid fa-cloud-arrow-up"></i> رفع إيصال ' + money(pr.net) + ' ج';
  }

  async function fetchPartner() {
    if (!state.code || typeof sb === 'undefined') { refreshPaywall(); return; }
    try {
      var r = await sb.rpc('get_partner_public', { p_code: state.code });
      if (r.error) { console.warn('partner lookup:', r.error.message); return; }
      var row = r.data && r.data[0];
      if (row) {
        state.partner = {
          code: row.code,
          name: row.name_ar,
          discount_pct: row.discount_pct,
          discount_available: row.discount_available !== false
        };
      } else {
        state.partner = null;
      }
      refreshPaywall();
    } catch (e) { console.warn('partner lookup error', e); }
  }

  // بيرجّع 'ok' أو سبب الفشل
  async function bindAfterAuth(email) {
    if (!state.code || state.bound) return 'ok';
    if (typeof sb === 'undefined' || typeof currentUser === 'undefined' ||
        !currentUser || currentUser.id === 'demo-user') return 'skip';
    try {
      var r = await sb.rpc('register_referral', {
        p_code: state.code,
        p_email: String(email || currentUser.email || ''),
        p_device_id: state.device
      });
      if (r.error) {
        console.warn('referral bind:', r.error.message);
        if (/Device already attributed|Self referral|Invalid or inactive/i.test(r.error.message)) {
          ls(CODE_KEY, ''); ls(BOUND_KEY, '');
          state.code = ''; state.partner = null; state.bound = false;
          refreshPaywall();
          return 'invalid';
        }
        return 'error';
      }
      state.bound = true;
      ls(BOUND_KEY, '1');
      await fetchPartner();
      return 'ok';
    } catch (e) { console.warn('referral bind error', e); return 'error'; }
  }

  function toast(t) { if (typeof showToast === 'function') showToast(t, 'success'); }
  function errToast(t) { if (typeof showToast === 'function') showToast(t, 'error'); }
  function reportUrl(token) {
    return location.origin + location.pathname + '?partner_report=' + encodeURIComponent(token);
  }
  function signupUrl(code) {
    return location.origin + location.pathname + '?ref=' + encodeURIComponent(code);
  }
  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { toast(okMsg); },
        function () { window.prompt('انسخ:', text); }
      );
    } else { window.prompt('انسخ:', text); }
  }

  async function showReport(token) {
    var ov = document.getElementById('partner-report-overlay');
    if (!ov) {
      ov = elem('div');
      ov.id = 'partner-report-overlay';
      ov.style.cssText = 'position:fixed;inset:0;z-index:10000;background:rgba(15,23,42,.6);' +
        'display:flex;align-items:center;justify-content:center;padding:1rem';
      document.body.appendChild(ov);
    }
    ov.innerHTML = '';
    var box = elem('div', 'background:#fff;border-radius:16px;padding:1.25rem;max-width:520px;' +
      'width:100%;max-height:85vh;overflow:auto');
    box.appendChild(elem('div', 'text-align:center;color:var(--text-muted);font-size:0.85rem', 'جاري تحميل التقرير...'));
    ov.appendChild(box);
    try {
      var r = await sb.rpc('partner_report', { p_token: token });
      if (r.error) throw r.error;
      var d = r.data || {};
      box.innerHTML = '';
      box.appendChild(elem('h3', 'margin:0 0 0.75rem', '📊 تقرير ' + d.partner));
      box.appendChild(elem('div', 'font-size:0.85rem;line-height:2',
        'مسجّلين: ' + d.signups + ' • عمولات: ' + d.payouts +
        ' • إجمالي الاشتراكات: ' + d.total_gross + ' ج • المستحق: ' + d.total_commission + ' ج'));
      (d.rows || []).forEach(function (x) {
        box.appendChild(elem('div',
          'border-top:1px solid var(--border);padding:8px 0;font-size:0.75rem;display:flex;justify-content:space-between',
          x.date + ' — إجمالي ' + x.gross + ' ج • عمولة ' + x.commission + ' ج' + (x.paid ? ' • اتدفعت' : '')));
      });
      var close = elem('button', 'background:var(--primary);color:#fff;border:none;padding:10px 16px;' +
        'border-radius:8px;font-family:inherit;font-weight:800;margin-top:1rem;width:100%;cursor:pointer', 'إغلاق');
      close.addEventListener('click', function () { ov.remove(); });
      box.appendChild(close);
    } catch (e) {
      box.innerHTML = '';
      box.appendChild(elem('div', 'color:var(--danger);font-size:0.85rem', String(e.message || e)));
    }
  }

  var MODE_LABEL = { once: 'مرة واحدة', first_3_months: 'أول ٣ دفعات', recurring: 'كل الدفعات' };

  function input(label, id, value, type, hint) {
    var wrap = elem('div', 'margin-bottom:8px');
    var l = elem('label', 'display:block;font-size:0.72rem;font-weight:800;margin-bottom:3px;color:var(--text-muted)', label);
    var i = elem('input', 'width:100%;padding:8px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:0.85rem;background:#fff');
    i.id = id;
    i.type = type || 'text';
    if (value !== undefined && value !== null) i.value = String(value);
    if (type === 'number') { i.min = '0'; i.max = '100'; i.step = '1'; }
    wrap.appendChild(l); wrap.appendChild(i);
    if (hint) wrap.appendChild(elem('div', 'font-size:0.66rem;color:var(--text-muted);margin-top:2px', hint));
    return wrap;
  }

  function select(label, id, options) {
    var wrap = elem('div', 'margin-bottom:8px');
    wrap.appendChild(elem('label', 'display:block;font-size:0.72rem;font-weight:800;margin-bottom:3px;color:var(--text-muted)', label));
    var s = elem('select', 'width:100%;padding:8px;border:1px solid var(--border);border-radius:8px;font-family:inherit;font-size:0.85rem;background:#fff');
    s.id = id;
    options.forEach(function (o) {
      var op = document.createElement('option');
      op.value = o[0]; op.textContent = o[1];
      s.appendChild(op);
    });
    wrap.appendChild(s);
    return wrap;
  }

  function btn(label, style, fn) {
    var b = elem('button', 'border:none;padding:7px 12px;border-radius:8px;font-size:0.72rem;' +
      'font-weight:800;font-family:inherit;cursor:pointer;' + (style || 'background:var(--primary);color:#fff'), label);
    b.type = 'button';
    b.addEventListener('click', fn);
    return b;
  }

  async function renderAdminPartners(c) {
    if (!c) return;
    c.innerHTML = '';
    c.appendChild(elem('div', 'text-align:center;padding:2rem;color:var(--text-muted)', '⏳ جاري تحميل الشركاء...'));
    if (typeof sb === 'undefined') { c.textContent = 'config.js مش محمّل'; return; }

    var d;
    try {
      var r = await sb.rpc('partner_dashboard');
      if (r.error) throw r.error;
      d = r.data || {};
    } catch (e) {
      c.innerHTML = '';
      c.appendChild(elem('div', 'color:var(--danger);padding:1rem;font-size:0.8rem', String(e.message || e)));
      return;
    }

    c.innerHTML = '';
    c.appendChild(elem('div',
      'background:#fff;padding:0.75rem;border-radius:10px;margin-bottom:0.75rem;' +
      'font-size:0.75rem;color:var(--text-muted);line-height:1.7',
      '🤝 الإسناد بيتثبّت وقت التسجيل. الخصم على أول دفعة بس، والعمولة ٢٥٪ من المبلغ المحصّل بعد الخصم. ' +
      'طلبات معتمدة من غير كود: ' + (d.unattributed || 0)));

    // ===== إنشاء كود =====
    var form = elem('div', 'background:#fff;border-radius:10px;padding:0.85rem;margin-bottom:0.75rem');
    var head = elem('div', 'display:flex;justify-content:space-between;align-items:center;cursor:pointer');
    head.appendChild(elem('div', 'font-weight:800;font-size:0.9rem', '➕ كود شريك جديد'));
    var toggle = elem('span', 'font-size:0.72rem;color:var(--primary);font-weight:800', 'فتح');
    head.appendChild(toggle);
    form.appendChild(head);

    var body = elem('div', 'margin-top:0.6rem;display:none');
    body.appendChild(input('اسم الشريك (اللي هيظهر في التقارير)', 'np-name', '', 'text', 'مثال: د. حسن — جمعية الحق في الحياة'));
    body.appendChild(input('الكود', 'np-code', '', 'text', 'حروف إنجليزي وأرقام، 3 لـ 24. العميل بيكتبه في التسجيل أو بيدخل بلينك فيه ?ref=CODE'));
    var row = elem('div', 'display:flex;gap:8px');
    var half1 = elem('div', 'flex:1'); half1.appendChild(input('خصم المشترك %', 'np-discount', 25, 'number'));
    var half2 = elem('div', 'flex:1'); half2.appendChild(input('عمولة الشريك %', 'np-commission', 25, 'number'));
    row.appendChild(half1); row.appendChild(half2);
    body.appendChild(row);
    body.appendChild(select('العمولة على', 'np-mode', [
      ['first_3_months', 'أول ٣ دفعات'],
      ['once', 'أول دفعة بس'],
      ['recurring', 'كل الدفعات']
    ]));
    body.appendChild(input('إيميل الشريك (اختياري)', 'np-email', '', 'email', 'بيتمنع بيه إن الشريك يسجّل بكوده بنفسه'));
    var actions = elem('div', 'display:flex;gap:8px;margin-top:6px');
    var submit = btn('إنشاء الكود', 'background:var(--primary);color:#fff;padding:10px 14px', async function () {
      var name = (document.getElementById('np-name') || {}).value || '';
      var code = (document.getElementById('np-code') || {}).value || '';
      var disc = Number((document.getElementById('np-discount') || {}).value);
      var comm = Number((document.getElementById('np-commission') || {}).value);
      var mode = (document.getElementById('np-mode') || {}).value || 'first_3_months';
      var mail = (document.getElementById('np-email') || {}).value || '';
      if (!name.trim()) return errToast('اكتب اسم الشريك');
      if (!code.trim()) return errToast('اكتب الكود');
      submit.disabled = true; submit.textContent = '...';
      try {
        var rr = await sb.rpc('create_partner', {
          p_code: code, p_name: name, p_discount: disc, p_commission: comm,
          p_mode: mode, p_contact_email: mail
        });
        if (rr.error) throw rr.error;
        toast('✅ اتكتب الكود ' + rr.data.code);
        renderAdminPartners(c);
      } catch (e) {
        errToast('تعذر إنشاء الكود: ' + String(e.message || e).slice(0, 90));
        submit.disabled = false; submit.textContent = 'إنشاء الكود';
      }
    });
    actions.appendChild(submit);
    body.appendChild(actions);
    form.appendChild(body);
    head.addEventListener('click', function () {
      var open = body.style.display !== 'none';
      body.style.display = open ? 'none' : 'block';
      toggle.textContent = open ? 'فتح' : 'قفل';
    });
    c.appendChild(form);

    // ===== قائمة الشركاء =====
    (d.partners || []).forEach(function (p) {
      var box = elem('div', 'background:#fff;border-radius:10px;padding:0.85rem;margin-bottom:10px;' +
        'border-right:4px solid ' + (p.active ? 'var(--primary)' : '#CBD5E1'));
      var title = elem('div', 'font-weight:800;font-size:0.95rem;margin-bottom:4px');
      title.appendChild(codeSpan(p.code));
      title.appendChild(document.createTextNode(' — ' + p.name));
      title.appendChild(elem('span',
        'background:var(--primary-soft);color:var(--primary-dark);padding:2px 8px;' +
        'border-radius:6px;font-size:0.6rem;margin-right:6px',
        MODE_LABEL[p.mode] || p.mode));
      if (!p.active) {
        title.appendChild(elem('span', 'background:#FEE2E2;color:#991B1B;padding:2px 8px;' +
          'border-radius:6px;font-size:0.6rem;margin-right:6px', 'موقوف'));
      }
      box.appendChild(title);
      box.appendChild(elem('div', 'font-size:0.75rem;color:var(--text-muted);line-height:1.9',
        'خصم المشترك ' + p.discount + '% • عمولة ' + p.commission + '% من المحصّل'));
      box.appendChild(elem('div', 'font-size:0.8rem;line-height:2',
        'مسجّلين: ' + p.signups + ' • دفعوا: ' + p.paid_signups +
        ' • المحصّل: ' + money(p.collected) + ' ج'));
      box.appendChild(elem('div', 'font-size:0.8rem;line-height:2;font-weight:800;color:' +
        (Number(p.total_commission) > 0 ? '#B45309' : 'var(--text-muted)'),
        'مستحق له: ' + money(p.total_commission) + ' ج' +
        (Number(p.paid_commission) > 0 ? ' • اتدفع قبل كده: ' + money(p.paid_commission) + ' ج' : '')));

      var actionsRow = elem('div', 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap');
      actionsRow.appendChild(btn('🔗 لينك التسجيل', 'background:var(--primary);color:#fff', function () {
        copyText(signupUrl(p.code), 'اتنسخ لينك التسجيل');
      }));
      actionsRow.appendChild(btn('📊 التقرير', 'background:var(--primary-soft);color:var(--primary-dark);border:1px solid var(--primary)', function () {
        showReport(p.token);
      }));
      if (Number(p.total_commission) > 0) {
        actionsRow.appendChild(btn('✅ تم الدفع', 'background:#DCFCE7;color:#166534;border:1px solid #86EFAC', async function () {
          if (!confirm('تسجيل إن عمولات ' + p.code + ' (' + money(p.total_commission) + ' ج) اتدفعت؟')) return;
          try {
            var rr = await sb.rpc('mark_partner_payouts_paid', { p_code: p.code });
            if (rr.error) throw rr.error;
            toast('اتسجل دفع ' + money(rr.data.amount) + ' ج');
            renderAdminPartners(c);
          } catch (e) { errToast('تعذر: ' + String(e.message || e).slice(0, 90)); }
        }));
      }
      actionsRow.appendChild(btn(p.active ? '⏸ إيقاف' : '▶️ تشغيل',
        'background:#fff;color:' + (p.active ? '#991B1B' : '#166534') + ';border:1px solid ' + (p.active ? '#FCA5A5' : '#86EFAC'),
        async function () {
          try {
            var rr = await sb.rpc('set_partner_active', { p_code: p.code, p_active: !p.active });
            if (rr.error) throw rr.error;
            toast(p.active ? 'اتوقف الكود' : 'اتشغّل الكود');
            renderAdminPartners(c);
          } catch (e) { errToast('تعذر: ' + String(e.message || e).slice(0, 90)); }
        }));
      box.appendChild(actionsRow);
      c.appendChild(box);
    });

    var recent = d.recent || [];
    if (recent.length) {
      c.appendChild(elem('div', 'font-size:0.8rem;font-weight:800;margin:1rem 0 0.5rem', '🧾 آخر العمولات'));
      var tbl = elem('div', 'background:#fff;border-radius:10px;overflow:hidden');
      recent.forEach(function (x) {
        var r = elem('div', 'display:flex;justify-content:space-between;gap:8px;padding:8px 10px;' +
          'border-bottom:1px solid var(--border);font-size:0.72rem');
        var cell = elem('span', '');
        cell.appendChild(codeSpan(x.code));
        cell.appendChild(document.createTextNode(' • ' + String(x.created_at || '').slice(0, 10) + (x.paid ? ' • مدفوعة' : '')));
        r.appendChild(cell);
        r.appendChild(elem('span', 'font-weight:800',
          'محصّل ' + money(x.net) + ' ج • عمولة ' + money(x.commission) + ' ج'));
        tbl.appendChild(r);
      });
      c.appendChild(tbl);
    }
  }

  function boot() {
    ensureBanner();
    // كود جاي من خانة التسجيل وقت الفتح
    // الخانة بتتملى من لينك ?ref= بس — الكود المحفوظ من تسجيل قديم مايتكتبش لوحده
    var el = document.getElementById('auth-ref-code');
    if (el && !el.value && state.code && state.fromUrl) el.value = state.code;
    fetchPartner();
    refreshPaywall();
  }

  function init() {
    capture();
    var q = null;
    try { q = new URLSearchParams(location.search); } catch (e) {}
    var token = q && q.get('partner_report');
    if (token) {
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { showReport(token); });
      } else { showReport(token); }
      return;
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }

  window.rafeeqReferral = {
    code: function () { return state.code; },
    bound: function () { return state.bound; },
    partner: function () { return state.partner; },
    setCode: setCode,
    pricing: pricing,
    refreshPaywall: refreshPaywall,
    bindAfterAuth: bindAfterAuth,
    rebind: bindAfterAuth
  };
  window.renderAdminPartners = renderAdminPartners;
  window.showPartnerReport = showReport;

  init();
})();
