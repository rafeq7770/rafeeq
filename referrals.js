/* ============================================================
   referrals.js — رفيق (نظام الشركاء / أكواد الخصم)
   - الكود يُقرأ من ?ref=HASSAN && يُثبّت بعد إنشاء الحساب عبر RPC.
   - الخصم للعرض بس؛ العمولة بتتحسب على السيرفر في approve_payment_request.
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

  function capture() {
    var c = '';
    try {
      var q = new URLSearchParams(location.search);
      c = q.get('ref') || q.get('ref_code') || q.get('code') || '';
    } catch (e) {}
    if (c) {
      c = String(c).trim().toUpperCase();
      ls(CODE_KEY, c);
      ls(BOUND_KEY, '');
    }
    state.code = ls(CODE_KEY) || '';
    state.device = ls(DEVICE_KEY) || newDevice();
    ls(DEVICE_KEY, state.device);
    state.bound = ls(BOUND_KEY) === '1';
  }

  function pricing(price) {
    var p = Number(price) || 0;
    var d = (state.partner && state.partner.discount_pct) ? Number(state.partner.discount_pct) : 0;
    return { discount: d, net: Math.round(p * (1 - d / 100) * 100) / 100 };
  }

  // ✅ بتتبعت مع طلب الدفع؛ السيرفر بيعيد حسابها && ما يثقش بالقيمة دي
  function paymentFields(price) {
    if (!state.code || !state.bound) return {};
    var pr = pricing(price);
    return { referral_code: state.code, discount_pct: pr.discount, net_amount: pr.net };
  }

  function noteText() {
    if (!state.partner) return '';
    var base = (typeof PLAN_PRICES !== 'undefined' && PLAN_PRICES.pro) ? PLAN_PRICES.pro : 250;
    var pr = pricing(base);
    return '🎁 كود ' + state.partner.code + ' — خصم ' + state.partner.discount_pct +
           '% (' + state.partner.name + ') • رفيق بعد الخصم: ' + pr.net + ' ج';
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

  function paint() {
    var t = noteText();
    var note = document.getElementById('referral-paywall-note');
    if (note) { note.textContent = t; note.classList.toggle('hidden', !t); }
    var b = document.getElementById('referral-banner');
    if (b) { b.textContent = t; b.classList.toggle('hidden', !t); }
  }

  async function fetchPartner() {
    if (!state.code || typeof sb === 'undefined') return;
    try {
      var r = await sb.rpc('get_partner_public', { p_code: state.code });
      if (r.error) { console.warn('partner lookup:', r.error.message); return; }
      var row = r.data && r.data[0];
      if (row) {
        state.partner = {
          code: row.code,
          name: row.name_ar,
          discount_pct: row.discount_pct
        };
      }
      paint();
    } catch (e) { console.warn('partner lookup error', e); }
  }

  async function bindAfterAuth(email) {
    if (!state.code || state.bound) return false;
    if (typeof sb === 'undefined' || typeof currentUser === 'undefined' ||
        !currentUser || currentUser.id === 'demo-user') return false;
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
          paint();
        }
        return false;
      }
      state.bound = true;
      ls(BOUND_KEY, '1');
      paint();
      return true;
    } catch (e) { console.warn('referral bind error', e); return false; }
  }

  function toast(t) { if (typeof showToast === 'function') showToast(t, 'success'); }
  function reportUrl(token) {
    return location.origin + location.pathname + '?partner_report=' + encodeURIComponent(token);
  }
  function copyLink(token) {
    var url = reportUrl(token);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        function () { toast('اتنسخ لينك التقرير'); },
        function () { window.prompt('انسخ اللينك:', url); }
      );
    } else { window.prompt('انسخ اللينك:', url); }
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
          x.date + ' — إجمالي ' + x.gross + ' ج • عمولة ' + x.commission + ' ج'));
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

  async function renderAdminPartners(c) {
    if (!c) return;
    c.innerHTML = '';
    c.appendChild(elem('div', 'text-align:center;padding:2rem;color:var(--text-muted)',
      '⏳ جاري تحميل الشركاء...'));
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
      '🤝 الإسناد بيتثبّت وقت التسجيل && العمولة بتتحسب على السيرفر. ' +
      'طلبات approved بدون إسناد: ' + (d.unattributed || 0)));

    (d.partners || []).forEach(function (p) {
      var box = elem('div', 'background:#fff;border-radius:10px;padding:0.85rem;margin-bottom:10px;' +
        'border-right:4px solid var(--primary)');
      var title = elem('div', 'font-weight:800;font-size:0.95rem;margin-bottom:4px',
        p.code + ' — ' + p.name);
      title.appendChild(elem('span',
        'background:var(--primary-soft);color:var(--primary-dark);padding:2px 8px;' +
        'border-radius:6px;font-size:0.6rem;margin-right:6px',
        p.mode === 'once' ? 'مرة واحدة' : 'متكررة'));
      box.appendChild(title);
      box.appendChild(elem('div', 'font-size:0.75rem;color:var(--text-muted);line-height:1.8',
        'خصم الطالب ' + p.discount + '% • عمولة ' + p.commission + '% • مسجّلين ' + p.signups +
        ' • عمولات ' + p.payouts + ' • الإجمالي ' + p.total_gross + ' ج • المستحق ' + p.total_commission + ' ج'));

      var row = elem('div', 'display:flex;gap:8px;margin-top:8px;flex-wrap:wrap');
      var copy = elem('button', 'background:var(--primary);color:#fff;border:none;padding:7px 12px;' +
        'border-radius:8px;font-size:0.72rem;font-weight:800;font-family:inherit;cursor:pointer',
        '🔗 نسخ لينك التقرير');
      copy.addEventListener('click', function () { copyLink(p.token); });
      var open = elem('button', 'background:var(--primary-soft);color:var(--primary-dark);' +
        'border:1px solid var(--primary);padding:7px 12px;border-radius:8px;' +
        'font-size:0.72rem;font-weight:800;font-family:inherit;cursor:pointer', '📊 فتح التقرير');
      open.addEventListener('click', function () { showReport(p.token); });
      row.appendChild(copy); row.appendChild(open);
      box.appendChild(row);
      c.appendChild(box);
    });

    var recent = d.recent || [];
    if (recent.length) {
      c.appendChild(elem('div', 'font-size:0.8rem;font-weight:800;margin:1rem 0 0.5rem', '🧾 آخر العمولات'));
      var tbl = elem('div', 'background:#fff;border-radius:10px;overflow:hidden');
      recent.forEach(function (x) {
        var r = elem('div', 'display:flex;justify-content:space-between;gap:8px;padding:8px 10px;' +
          'border-bottom:1px solid var(--border);font-size:0.72rem');
        r.appendChild(elem('span', '', x.code + ' • ' + String(x.created_at || '').slice(0, 10)));
        r.appendChild(elem('span', 'font-weight:800',
          'إجمالي ' + x.gross + ' ج • صافي ' + x.net + ' ج • عمولة ' + x.commission + ' ج'));
        tbl.appendChild(r);
      });
      c.appendChild(tbl);
    }
  }

  function boot() {
    ensureBanner();
    fetchPartner();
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
    pricing: pricing,
    paymentFields: paymentFields,
    bindAfterAuth: bindAfterAuth,
    rebind: bindAfterAuth
  };
  window.renderAdminPartners = renderAdminPartners;
  window.showPartnerReport = showReport;

  init();
})();
