/* ============================================================
   crypto-vault.js — رفيق | تشفير محلي بـWebCrypto 🔐
   AES-GCM 256 + PBKDF2-SHA256 (150k iterations).
   المفتاح مشتق من كلمة المرور اللي يدخلها المستخدم وقت التصدير،
   ومفيش مفتاح أو كلمة مرور متخزّنة في localStorage أو IndexedDB.
   ============================================================ */
(function () {
  'use strict';

  var ITER = 150000;
  var enc = (typeof TextEncoder !== 'undefined') ? new TextEncoder() : null;
  var dec = (typeof TextDecoder !== 'undefined') ? new TextDecoder() : null;

  function available() {
    return !!(enc && dec && window.crypto && crypto.subtle &&
      typeof crypto.getRandomValues === 'function');
  }

  function b64e(u8) {
    var s = '';
    for (var i = 0; i < u8.length; i += 8192) {
      s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
    }
    return btoa(s);
  }

  function b64d(str) {
    var bin = atob(String(str));
    var u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return u8;
  }

  function deriveKey(pin, salt) {
    return crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveKey'])
      .then(function (base) {
        return crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt, iterations: ITER, hash: 'SHA-256' },
          base,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt', 'decrypt']
        );
      });
  }

  function seal(pin, value) {
    if (!available()) return Promise.reject(new Error('WebCrypto غير متاح في هذا المتصفح'));
    if (String(pin || '').length < 8) return Promise.reject(new Error('كلمة المرور لازم ٨ أحرف على الأقل'));
    var salt = crypto.getRandomValues(new Uint8Array(16));
    var iv = crypto.getRandomValues(new Uint8Array(12));
    var plain;
    try { plain = enc.encode(JSON.stringify(value)); }
    catch (e) { return Promise.reject(e); }
    if (plain.length > 5 * 1024 * 1024) {
      return Promise.reject(new Error('النسخة أكبر من ٥ ميجا'));
    }
    return deriveKey(pin, salt).then(function (key) {
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plain);
    }).then(function (cipher) {
      return {
        v: 1, alg: 'AES-GCM', kdf: 'PBKDF2', iter: ITER,
        salt: b64e(salt), iv: b64e(iv), data: b64e(new Uint8Array(cipher))
      };
    });
  }

  function open(pin, env) {
    if (!available()) return Promise.reject(new Error('WebCrypto غير متاح في هذا المتصفح'));
    if (!env || env.v !== 1 || env.alg !== 'AES-GCM' || env.kdf !== 'PBKDF2') {
      return Promise.reject(new Error('صيغة الملف المشفّر غير صحيحة'));
    }
    var iter = Number(env.iter);
    if (!Number.isInteger(iter) || iter < 100000 || iter > 500000) {
      return Promise.reject(new Error('عدد التكرارات غير آمن'));
    }
    var salt, iv, data;
    try { salt = b64d(env.salt); iv = b64d(env.iv); data = b64d(env.data); }
    catch (e) { return Promise.reject(new Error('بيانات التشفير تالفة')); }
    return deriveKey(pin, salt).then(function (key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, data);
    }).then(function (plain) {
      return JSON.parse(dec.decode(plain));
    });
  }

  function download(filename, env) {
    var blob = new Blob([JSON.stringify(env)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename || ('rafeeq-secure-' + Date.now() + '.rafeeq');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  window.RAFEEQ_VAULT = { available: available, seal: seal, open: open, download: download };
})();
