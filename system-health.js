/* ============================================================
   system-health.js — رفيق | لوحة صحة محلية 🩺
   تقرير تشخيصي من Assertions محلية فقط: حالة الشبكة، التخزين،
   الأقفال، البث، الجلسات المعلّقة، وآخر نسخة/تصدير (وقت بس).
   ما بيقراش أسماء أطفال ولا توكنات ولا كلمات مرور، وما بيرسلش حاجة للسيرفر.
   ============================================================ */
(function () {
  'use strict';

  var LAST_EXPORT_KEY = 'rafeeq_last_secure_export';
  var CHANGE_EVENT = 'rafeeq:store-change';

  function yes(v) { return v ? 'نعم' : 'لا'; }
  function iso(ts) {
    if (typeof ts !== 'number' || !isFinite(ts)) return '—';
    try { return new Date(ts).toISOString(); } catch (e) { return '—'; }
  }
  function short(ts) {
    var v = iso(ts);
    return v === '—' ? '—' : v.slice(0, 10);
  }
  function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }

  async function report() {
    var g = window.RAFEEQ_STORAGE;
    var snap = null, pending = 0, swState = 'غير متاح', bgSync = false;

    try {
      if (window.RAFEEQ_LOCAL_DATA && window.RAFEEQ_LOCAL_DATA.available()) {
        snap = await window.RAFEEQ_LOCAL_DATA.get('last_snapshot');
      }
    } catch (e) {}

    try {
      if (typeof window.getPendingSessions === 'function') {
        var rows = await window.getPendingSessions();
        pending = Array.isArray(rows) ? rows.length : 0;
      }
    } catch (e) {}

    try {
      if ('serviceWorker' in navigator) {
        var reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
          swState = navigator.serviceWorker.controller ? 'نشط' : 'مثبّت — ينتظر التفعيل';
          bgSync = !!(reg.sync && typeof reg.sync.register === 'function');
        }
      }
    } catch (e) {}

    var persisted = false;
    try { if (g && typeof g.isPersisted === 'function') persisted = !!(await g.isPersisted()); } catch (e) {}

    var exported = Number(lsGet(LAST_EXPORT_KEY) || 0);

    return {
      generated_at: new Date().toISOString(),
      note: 'تقرير تشخيصي محلي — بدون أسماء أو توكنات أو كلمات مرور',
      app: {
        online: navigator.onLine !== false,
        service_worker: swState,
        background_sync_api: bgSync
      },
      storage: {
        local_db: !!(window.RAFEEQ_LOCAL_DATA && window.RAFEEQ_LOCAL_DATA.available()),
        persistent: persisted,
        last_snapshot_at: snap && snap.at ? iso(snap.at) : '—',
        last_secure_export_at: exported ? iso(exported) : '—'
      },
      guards: {
        web_locks: !!(g && typeof g.locks === 'function' && g.locks()),
        persistent_api: !!(g && typeof g.persistence === 'function' && g.persistence()),
        broadcast_channel: !!(g && typeof g.channel === 'function' && g.channel())
      },
      sync: {
        pending_sessions: pending
      }
    };
  }

  function put(id, value) {
    var el = document.getElementById(id);
    if (el) el.textContent = value;
  }

  function render(r) {
    put('health-network', r.app.online ? 'متصل' : 'بدون إنترنت');
    put('health-persist', yes(r.storage.persistent));
    put('health-sync', String(r.sync.pending_sessions));
    put('health-snapshot', short(Date.parse(r.storage.last_snapshot_at)));
    var net = document.getElementById('health-network');
    if (net) net.className = r.app.online ? 'ok' : 'off';
    var badge = document.getElementById('net-status');
    if (badge) {
      badge.textContent = r.app.online ? '● متصل' : '● أوفلاين';
      badge.classList.toggle('offline', !r.app.online);
      badge.setAttribute('aria-label', r.app.online ? 'متصل بالإنترنت' : 'غير متصل بالإنترنت');
    }
  }

  function refresh() { return report().then(render).catch(function () {}); }

  function open() {
    return report().then(function (r) {
      var box = document.getElementById('health-report');
      if (box) box.textContent = JSON.stringify(r, null, 2);
      if (typeof window.openModal === 'function') window.openModal('health-modal');
      return r;
    });
  }

  function download() {
    var src = (document.getElementById('health-report') || {}).textContent || '';
    if (!src) return false;
    try {
      var blob = new Blob([src], { type: 'application/json;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'rafeeq-health-' + new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + '.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      return true;
    } catch (e) { return false; }
  }

  function recordExport() { lsSet(LAST_EXPORT_KEY, Date.now()); }

  window.RAFEEQ_SYSTEM_HEALTH = {
    LAST_EXPORT_KEY: LAST_EXPORT_KEY,
    report: report, render: render, refresh: refresh,
    open: open, download: download, recordExport: recordExport
  };

  function boot() {
    refresh();
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    window.addEventListener(CHANGE_EVENT, function () { refresh(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
})();
