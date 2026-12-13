/* ============================================================
   storage-guard.js — رفيق | حماية التخزين المحلي 🛡️
   ثلاث طبقات قياسية بلا مكتبات وبلا eval وبلا inline handlers:
   1) navigator.storage.persist()  → منع حذف بيانات الأطفال مع ضغط التخزين.
   2) Web Locks API                → قفل كتابة بين التبويبات (مزامنة/نسخة).
   3) BroadcastChannel             → إشارة فورية بين التبويبات بعد الحفظ/الاستعادة.
   كل طبقة ليها feature detection؛ لو المتصفح مش داعم التطبيق يشتغل زي ما كان.
   ============================================================ */
(function () {
  'use strict';

  var CHANNEL = 'rafeeq-store';
  var LOCKS = { SYNC: 'rafeeq-sync', SNAPSHOT: 'rafeeq-snapshot' };
  var CHANGE_EVENT = 'rafeeq:store-change';
  var chan = null, armed = false;
  var listeners = [];

  function nav() { return (typeof navigator !== 'undefined') ? navigator : {}; }

  function locks() {
    var l = nav().locks;
    return !!(l && typeof l.request === 'function');
  }

  function persistence() {
    var s = nav().storage;
    return !!(s && typeof s.persist === 'function');
  }

  function channel() { return typeof BroadcastChannel === 'function'; }

  /* قفل تعاوني: لو Web Locks مش متاح ننفّذ مباشرة (fallback سليم). */
  function withLock(name, fn) {
    if (!locks()) return Promise.resolve().then(fn);
    try {
      return Promise.resolve(nav().locks.request(name, fn));
    } catch (e) {
      return Promise.resolve().then(fn);
    }
  }

  /* يُطلب بعد أول تفاعل حقيقي — مش عند الإقلاع. */
  function requestPersistence() {
    if (!persistence()) return Promise.resolve(false);
    try {
      return Promise.resolve(nav().storage.persist()).then(function (granted) {
        return !!granted;
      }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  function isPersisted() {
    var s = nav().storage;
    if (!s || typeof s.persisted !== 'function') return Promise.resolve(false);
    try {
      return Promise.resolve(s.persisted()).then(function (v) { return !!v; }, function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }

  function deliver(msg) {
    listeners.slice().forEach(function (fn) {
      try { fn(msg); } catch (e) { console.error('[storage-guard] subscriber', e); }
    });
    if (typeof window !== 'undefined' && window.dispatchEvent && typeof CustomEvent === 'function') {
      try { window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: msg })); } catch (e) {}
    }
  }

  function ensureChannel() {
    if (chan) return chan;
    if (!channel()) return null;
    try {
      chan = new BroadcastChannel(CHANNEL);
      chan.onmessage = function (ev) {
        var msg = ev && ev.data;
        if (!msg || typeof msg !== 'object') return;
        deliver(msg);
      };
    } catch (e) { chan = null; }
    return chan;
  }

  /* إشارة محلية فورية + للتبويبات التانية. التاجر المحلي مهم عشان
     التبويب اللي حفظ لا يستقبل رسالته هو من BroadcastChannel. */
  function broadcast(type, detail) {
    var msg = { type: type, detail: detail || null, at: Date.now() };
    deliver(msg);
    var c = ensureChannel();
    if (!c) return false;
    try { c.postMessage(msg); return true; } catch (e) { return false; }
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    ensureChannel();
    listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i !== -1) listeners.splice(i, 1);
    };
  }

  function armPersistenceOnGesture() {
    if (armed || !persistence() || typeof document === 'undefined') return;
    armed = true;
    var fired = false;
    var fire = function () {
      if (fired) return;
      fired = true;
      requestPersistence();
    };
    ['pointerdown', 'keydown'].forEach(function (type) {
      var handler = function () {
        fire();
        document.removeEventListener(type, handler, true);
      };
      document.addEventListener(type, handler, { capture: true, passive: true });
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', armPersistenceOnGesture, { once: true });
    } else {
      armPersistenceOnGesture();
    }
  }

  window.RAFEEQ_STORAGE = {
    LOCKS: LOCKS,
    CHANGE_EVENT: CHANGE_EVENT,
    locks: locks,
    persistence: persistence,
    channel: channel,
    withLock: withLock,
    requestPersistence: requestPersistence,
    isPersisted: isPersisted,
    broadcast: broadcast,
    subscribe: subscribe,
    armPersistenceOnGesture: armPersistenceOnGesture,
    available: function () { return locks() || persistence() || channel(); }
  };
})();
