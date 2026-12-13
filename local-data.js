/* ============================================================
   local-data.js — رفيق | مخزن محلي موحّد على IndexedDB 🗄️
   - نسخة دورية من مفاتيح localStorage المهمة داخل IndexedDB.
   - لا يستبدل localStorage فجأة؛ يعمل كـنسخة احتياطية قابلة للاستعادة.
   - المفاتيح الحساسة مخفية عن هنا؛ مفيش توكن أو PIN أو بيانات Supabase.
   ============================================================ */
(function () {
  'use strict';

  var DB = 'rafeeq_local_v2', STORE = 'kv', VERSION = 1;
  var SNAPSHOT_KEY = 'last_snapshot';
  var SNAP_KEYS = [
    'rafeeq_skills_v1', 'rafeeq_notes', 'rafeeq_plans', 'rafeeq_generalization',
    'rafeeq_custom_words', 'rafeeq_demo_kids', 'rafeeq_demo_sessions',
    'rafeeq_demo_plan', 'rafeeq_demo_ais'
  ];
  var dbp = null;

  function available() { return !!(typeof indexedDB !== 'undefined' && indexedDB); }

  function open() {
    if (dbp) return dbp;
    dbp = new Promise(function (res, rej) {
      var req = indexedDB.open(DB, VERSION);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
      };
      req.onsuccess = function () { res(req.result); };
      req.onerror = function () { rej(req.error); };
    });
    return dbp;
  }

  function done(tx) {
    return new Promise(function (res, rej) {
      tx.oncomplete = function () { res(true); };
      tx.onerror = function () { rej(tx.error); };
      tx.onabort = function () { rej(tx.error || new Error('aborted')); };
    });
  }

  function get(key) {
    return open().then(function (db) {
      return new Promise(function (res, rej) {
        var req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
        req.onsuccess = function () { res(req.result === undefined ? null : req.result); };
        req.onerror = function () { rej(req.error); };
      });
    });
  }

  function set(key, value) {
    return open().then(function (db) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      return done(tx);
    });
  }

  function remove(key) {
    return open().then(function (db) {
      var tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      return done(tx);
    });
  }

  function snapshot(keys) {
    var list = Array.isArray(keys) && keys.length ? keys : SNAP_KEYS;
    var out = { v: 1, at: Date.now(), data: {} };
    list.forEach(function (k) {
      try {
        var raw = localStorage.getItem(k);
        if (raw === null) return;
        try { out.data[k] = JSON.parse(raw); } catch (e) { out.data[k] = raw; }
      } catch (e) {}
    });
    return set(SNAPSHOT_KEY, out).then(function () { return out; });
  }

  function restore(snap) {
    if (!snap || snap.v !== 1 || !snap.data || typeof snap.data !== 'object') {
      return Promise.reject(new Error('صيغة النسخة غير صحيحة'));
    }
    var guard = window.RAFEEQ_STORAGE;
    var apply = function () {
      Object.keys(snap.data).forEach(function (k) {
        if (SNAP_KEYS.indexOf(k) === -1) return;
        var v = snap.data[k];
        try { localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {}
      });
      return true;
    };
    var job = (guard && guard.withLock) ? guard.withLock(guard.LOCKS.SNAPSHOT, apply) : Promise.resolve().then(apply);
    return Promise.resolve(job).then(function (ok) {
      if (guard && guard.broadcast) guard.broadcast('restore');
      return ok;
    });
  }

  function autoSnapshot() {
    if (!available()) return Promise.resolve(null);
    var guard = window.RAFEEQ_STORAGE;
    var take = function () { return snapshot().catch(function () { return null; }); };
    var job = (guard && guard.withLock) ? guard.withLock(guard.LOCKS.SNAPSHOT, take) : take();
    return Promise.resolve(job).then(function (out) {
      if (out && guard && guard.broadcast) guard.broadcast('snapshot');
      return out;
    });
  }

  if (available()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(autoSnapshot, 1500); }, { once: true });
    } else {
      setTimeout(autoSnapshot, 1500);
    }
    setInterval(autoSnapshot, 60000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') autoSnapshot();
    });
  }

  window.RAFEEQ_LOCAL_DATA = {
    available: available, get: get, set: set, remove: remove,
    snapshot: snapshot, restore: restore, keys: SNAP_KEYS.slice()
  };
})();
