// ============================================================
// security.js — وحدة الأمان المركزية لرفيق
// ============================================================
// الاستخدام: <script src="security.js"></script> قبل app.js
// ============================================================

(function (window) {
  'use strict';

  // ========== 1. escapeHTML ==========
  // بتمنع XSS عن طريق تحويل الرموز الخاصة لـ HTML entities
  function escapeHTML(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // ========== 2. sanitizeObject ==========
  // بتنقي كل قيم object قبل الحفظ في DB
  function sanitizeObject(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    var clean = Array.isArray(obj) ? [] : {};
    for (var key in obj) {
      if (!obj.hasOwnProperty(key)) continue;
      var val = obj[key];
      if (typeof val === 'string') {
        // إزالة أي HTML tags وأي null bytes
        clean[key] = val.replace(/<[^>]*>/g, '').replace(/\0/g, '').trim();
      } else if (typeof val === 'object' && val !== null) {
        clean[key] = sanitizeObject(val);
      } else {
        clean[key] = val;
      }
    }
    return clean;
  }

  // ========== 2b. stripTags / sanitizeBackup ==========
  // Removes HTML tags + control characters from any string. Used on all
  // user-supplied text before it is stored or injected into the DOM.
  function stripTags(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/<[^>]*>/g, '')
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .trim();
  }

  function sanitizeValue(val, depth) {
    if (depth > 6) return '';
    if (typeof val === 'string') return stripTags(val).slice(0, 500);
    if (typeof val === 'number' || typeof val === 'boolean') return val;
    if (Array.isArray(val)) return val.slice(0, 2000).map(v => sanitizeValue(v, depth + 1));
    if (val && typeof val === 'object') {
      var out = {};
      Object.keys(val).forEach(function (key) {
        if (key === '__proto__' || key === 'constructor' || key === 'prototype') return;
        out[key] = sanitizeValue(val[key], depth + 1);
      });
      return out;
    }
    return null;
  }

  // Strict whitelist for backup import — never accept arbitrary shapes.
  function sanitizeBackup(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    var out = {};
    ['kids', 'sessions'].forEach(function (key) {
      if (Array.isArray(data[key])) {
        out[key] = data[key].slice(0, 5000)
          .filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); })
          .map(function (x) {
            var clean = sanitizeValue(x, 0);
            // IDs are injected into inline onclick handlers across the app —
            // allow only a strict safe charset.
            ['id', 'child_id', 'therapist_id', 'clinic_id', 'parent_token'].forEach(function (field) {
              if (clean[field] !== undefined) {
                clean[field] = String(clean[field]).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
              }
            });
            return clean;
          });
      }
    });
    if (Array.isArray(data.customWords)) {
      out.customWords = data.customWords.slice(0, 500).map(sanitizeValue)
        .filter(function (w) {
          return w && typeof w.w === 'string' && w.w.length > 0 && w.w.length <= 40 &&
                 ['word_first', 'word_mid', 'word_last'].indexOf(w.p) !== -1;
        })
        .map(function (w) { return { w: w.w, e: String(w.e || '❓').slice(0, 8), p: w.p, custom: true }; });
    }
    return out;
  }

  function isAdminRole(role) {
    return role === 'super_admin' || role === 'admin';
  }

  // ========== 3. validateUUID ==========
  function isUUID(str) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str || '');
  }

  // ========== 4. secureStorage ==========
  // wrapper على localStorage بيتحقق من صحة البيانات
  var secureStorage = {
    set: function (key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (e) {
        console.error('Storage set failed:', e);
        return false;
      }
    },
    get: function (key, fallback) {
      try {
        var raw = localStorage.getItem(key);
        if (!raw) return fallback;
        return JSON.parse(raw);
      } catch (e) {
        console.error('Storage get failed:', e);
        localStorage.removeItem(key); // امسح لو البيانات تالفة
        return fallback;
      }
    },
    remove: function (key) {
      localStorage.removeItem(key);
    }
  };

  // ========== 5. getCurrentUser (مع cache آمن) ==========
  var _userCache = null;
  var _userCacheTime = 0;
  var USER_CACHE_TTL = 60000; // دقيقة

  async function getCurrentUser(forceRefresh) {
    var now = Date.now();
    if (!forceRefresh && _userCache && (now - _userCacheTime) < USER_CACHE_TTL) {
      return _userCache;
    }
    var client = (typeof sb !== 'undefined' && sb && sb.auth) ? sb
               : ((typeof supabase !== 'undefined' && supabase && supabase.auth) ? supabase : null);
    if (!client) {
      console.error('Supabase not loaded');
      return null;
    }
    var res = await client.auth.getUser();
    if (res.error || !res.data || !res.data.user) {
      _userCache = null;
      return null;
    }
    _userCache = res.data.user;
    _userCacheTime = now;
    return _userCache;
  }

  function clearUserCache() {
    _userCache = null;
    _userCacheTime = 0;
  }

  // ========== 6. isAdmin (من الـ DB مش من config) ==========
  async function isAdmin() {
    // الأدمن بيتقرر على السيرفر بس. مفيش fallback على user_metadata:
    // المستخدم يقدر يعدّل user_metadata بتاعته بنفسه، فالقيمة دي مش دليل صلاحية.
    try {
      if (typeof sb !== 'undefined' && sb && typeof sb.rpc === 'function') {
        var r = await sb.rpc('is_current_user_admin');
        if (!r.error && typeof r.data === 'boolean') return r.data;
      }
    } catch (e) {}
    return false;
  }

  // ========== 7. validateSessionOwnership ==========
  async function validateSessionOwnership(session) {
    var user = await getCurrentUser();
    if (!user) return false;
    if (!session || !session.therapist_id) return false;
    return session.therapist_id === user.id;
  }

  // ========== التصدير ==========
  window.Security = {
    escapeHTML: escapeHTML,
    sanitizeObject: sanitizeObject,
    stripTags: stripTags,
    sanitizeBackup: sanitizeBackup,
    isAdminRole: isAdminRole,
    isUUID: isUUID,
    storage: secureStorage,
    getCurrentUser: getCurrentUser,
    clearUserCache: clearUserCache,
    isAdmin: isAdmin,
    validateSessionOwnership: validateSessionOwnership
  };

  // اختصارات للاستخدام المباشر
  window.escapeHTML = escapeHTML;
  window.stripTags = stripTags;
  window.sanitizeBackup = sanitizeBackup;
  window.isAdminRole = isAdminRole;
  window.isAdmin = isAdmin;

})(window);