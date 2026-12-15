/* ============================================================
   password-reset.js — رفيق | استعادة وتغيير كلمة المرور 🔐
   مسار كامل بلا inline handlers وبلا SQL جديد:
   1) «نسيت كلمة المرور؟» → resetPasswordForEmail + redirectTo
   2) رابط الاستعادة (?recovery=1 / type=recovery) → جلسة مؤقتة
      → نافذة كلمة مرور جديدة → updateUser
   3) «تغيير كلمة المرور» من الإعدادات → تحقق من الحالية
      (signInWithPassword) ثم updateUser

   قواعد أمان:
   - رسالة الطلب عامة دائماً: ما بتقولش إذا كان البريد موجوداً أم لا.
   - حد أدنى ٨ أحرف + رقم (نفس قاعدة إنشاء الحساب في app.js).
   - تأخير ٦٠ ثانية بين الطلبات من نفس الصفحة.
   - تُنظَّف معاملات الرابط والتوكن من شريط العنوان بعد الاستخدام.
   - كل الأحداث عبر data-on* + csp-bridge (لا eval ولا new Function).
   ============================================================ */
(function () {
  'use strict';

  var COOLDOWN_MS = 60000;
  var lastSentAt = 0;
  var recoveryActive = false;

  function client() {
    if (typeof sb !== 'undefined' && sb) return sb;
    return (typeof window !== 'undefined' && window.sb) ? window.sb : null;
  }
  function el(id) { return document.getElementById(id); }
  function toast(msg, type) { if (window.showToast) window.showToast(msg, type || 'info'); }
  function open(id) { if (window.openModal) window.openModal(id); }
  function close(id) { if (window.closeModal) window.closeModal(id); }
  function setStatus(id, msg) { var n = el(id); if (n) n.textContent = String(msg || ''); }
  function setBusy(id, busy, busyText, idleText) {
    var b = el(id);
    if (!b) return;
    b.disabled = !!busy;
    b.innerHTML = busy ? ('<i class="fa-solid fa-spinner fa-spin"></i> ' + busyText) : idleText;
  }
  function emailOk(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim()); }
  function passOk(v) { var p = String(v || ''); return p.length >= 8 && /\d/.test(p); }

  function cleanURL() {
    try {
      var u = new URL(window.location.href);
      u.searchParams.delete('recovery');
      u.searchParams.delete('type');
      u.hash = '';
      window.history.replaceState(null, '', u.pathname + (u.search || '') + u.hash);
    } catch (e) { /* متصفح قديم — لا ضرر */ }
  }
  function isRecoveryURL() {
    try {
      // العلامة اللي اتلقطت قبل ما مكتبة Supabase تمسح الـhash
      try { if (sessionStorage.getItem('rafeeq_recovery_pending') === '1') return true; } catch (e) {}
      var q = new URLSearchParams(window.location.search);
      return q.get('recovery') === '1' || q.get('type') === 'recovery' || /type=recovery/.test(window.location.hash);
    } catch (e) { return false; }
  }
  function clearRecoveryFlag() { try { sessionStorage.removeItem('rafeeq_recovery_pending'); } catch (e) {} }
  function redirectURL() {
    var u = new URL(window.location.href);
    u.hash = '';
    u.search = '';
    u.searchParams.set('recovery', '1');
    return u.toString();
  }
  function showLogin() {
    var a = el('auth-screen'), s = el('app-shell');
    if (a) a.classList.add('active');
    if (s) s.classList.add('hidden');
    if (window.switchAuthMode) window.switchAuthMode('login');
  }

  function openForgotPassword() {
    var current = el('auth-email'), field = el('reset-email');
    if (field && current && emailOk(current.value)) field.value = current.value.trim();
    setStatus('reset-status', '');
    open('forgot-password-modal');
    if (field) { try { field.focus(); } catch (e) {} }
  }

  async function submitPasswordReset() {
    var email = (el('reset-email') && el('reset-email').value || '').trim();
    var generic = 'لو البريد مسجّل عندنا، هتوصلك رسالة استعادة خلال دقايق. لو موصلكش، راجع مجلد الإعلانات/الـspam وحاول تاني.';
    if (!emailOk(email)) { setStatus('reset-status', 'اكتب بريد إلكتروني صحيح أولاً.'); return; }
    if (Date.now() - lastSentAt < COOLDOWN_MS) {
      setStatus('reset-status', 'استنى شوية قبل ما تعيد الطلب (' + Math.ceil((COOLDOWN_MS - (Date.now() - lastSentAt)) / 1000) + ' ثانية).');
      return;
    }
    var api = client();
    if (!api || !api.auth || !api.auth.resetPasswordForEmail) {
      setStatus('reset-status', 'الخدمة مش متاحة دلوقتي. حاول تاني بعد شوية.');
      return;
    }
    setBusy('reset-submit', true, 'جارٍ الإرسال...', '<i class="fa-solid fa-paper-plane"></i> إرسال رابط الاستعادة');
    try {
      var res = await api.auth.resetPasswordForEmail(email, { redirectTo: redirectURL() });
      if (res && res.error) throw res.error;
      lastSentAt = Date.now();
      setStatus('reset-status', generic);
      toast('تم إرسال الطلب — لو البريد مسجّل', 'success');
    } catch (e) {
      setStatus('reset-status', generic);
      toast('حصلت مشكلة في الإرسال. حاول تاني بعد شوية.', 'error');
    } finally {
      setBusy('reset-submit', false, '', '<i class="fa-solid fa-paper-plane"></i> إرسال رابط الاستعادة');
    }
  }

  function openNewPassword(fromRecovery) {
    if (fromRecovery) recoveryActive = true;
    var p = el('new-password'), c = el('new-password-confirm');
    if (p) p.value = '';
    if (c) c.value = '';
    setStatus('new-password-status', '');
    open('new-password-modal');
    if (p) { try { p.focus(); } catch (e) {} }
  }

  function closePasswordResetFlow() {
    close('new-password-modal');
    close('forgot-password-modal');
    if (!recoveryActive) return;
    recoveryActive = false;
    clearRecoveryFlag();
    cleanURL();
    var api = client();
    if (api && api.auth && api.auth.signOut) { try { api.auth.signOut(); } catch (e) {} }
    try { currentUser = null; } catch (e) {}
    showLogin();
    toast('تم إلغاء الاستعادة. سجّل الدخول من جديد.', 'info');
  }

  async function submitNewPassword() {
    var p = (el('new-password') && el('new-password').value) || '';
    var c = (el('new-password-confirm') && el('new-password-confirm').value) || '';
    if (!passOk(p)) { setStatus('new-password-status', 'كلمة المرور ٨ أحرف على الأقل وتحتوي رقماً واحداً.'); return; }
    if (p !== c) { setStatus('new-password-status', 'تأكيد كلمة المرور مش مطابق.'); return; }
    var api = client();
    if (!api || !api.auth || !api.auth.updateUser) {
      setStatus('new-password-status', 'الخدمة مش متاحة دلوقتي. حاول تاني.');
      return;
    }
    setBusy('new-password-submit', true, 'جارٍ الحفظ...', '<i class="fa-solid fa-key"></i> حفظ كلمة المرور');
    try {
      var res = await api.auth.updateUser({ password: p });
      if (res && res.error) throw res.error;
      if (el('new-password')) el('new-password').value = '';
      if (el('new-password-confirm')) el('new-password-confirm').value = '';
      close('new-password-modal');
      setStatus('new-password-status', '');
      recoveryActive = false;
      clearRecoveryFlag();
      try { sessionStorage.removeItem('rafeeq_signup_pending'); } catch (e) {}
      cleanURL();
      toast('✅ تم حفظ كلمة المرور الجديدة', 'success');
      if (window.initApp && currentUser) { try { await window.initApp(); } catch (e) {} }
      else showLogin();
    } catch (e) {
      var msg = e && e.message ? String(e.message) : 'تعذر الحفظ. حاول تاني.';
      if (/weak|password/i.test(msg) && /weak/i.test(msg)) msg = 'كلمة المرور ضعيفة. استخدم ٨ أحرف على الأقل ورقماً.';
      setStatus('new-password-status', msg.slice(0, 200));
      toast('❌ تعذر حفظ كلمة المرور', 'error');
    } finally {
      setBusy('new-password-submit', false, '', '<i class="fa-solid fa-key"></i> حفظ كلمة المرور');
    }
  }

  async function handleRecovery() {
    if (!isRecoveryURL()) return false;
    var api = client();
    try {
      var session = null;
      if (api && api.auth && api.auth.getSession) {
        var res = await api.auth.getSession();
        if (res && res.error) throw res.error;
        session = res && res.data && res.data.session ? res.data.session : null;
      }
      cleanURL();
      if (session && session.user) {
        try { currentUser = session.user; } catch (e) {}
        // شاشة كلمة المرور الجديدة لازم تكون أول حاجة — نقفل شاشة الترحيب لو فتحت
        try { document.getElementById('onboarding-modal')?.classList.remove('active'); } catch (e) {}
        try { document.getElementById('disclaimer-modal')?.classList.remove('active'); } catch (e) {}
        openNewPassword(true);
        toast('اكتب كلمة مرور جديدة لإكمال الاستعادة', 'info');
      } else {
        recoveryActive = false;
        // نسيب العلامة: الشخص جه علشان كلمة المرور، فمايتحولش لشاشة الترحيب
        showLogin();
        toast('انتهت صلاحية رابط الاستعادة أو أنه غير صالح. اطلب رابطاً جديداً.', 'error');
      }
    } catch (e) {
      cleanURL();
      recoveryActive = false;
      showLogin();
      toast('تعذر إتمام الاستعادة. اطلب رابطاً جديداً.', 'error');
    }
    return true;
  }

  function openChangePassword() {
    try {
      if (!currentUser || !currentUser.email) { toast('سجّل الدخول أولاً لتغيير كلمة المرور.', 'error'); return; }
    } catch (e) { toast('سجّل الدخول أولاً لتغيير كلمة المرور.', 'error'); return; }
    ['change-current', 'change-new', 'change-confirm'].forEach(function (id) { if (el(id)) el(id).value = ''; });
    setStatus('change-status', '');
    open('change-password-modal');
  }

  async function submitChangePassword() {
    var cur = (el('change-current') && el('change-current').value) || '';
    var p = (el('change-new') && el('change-new').value) || '';
    var c = (el('change-confirm') && el('change-confirm').value) || '';
    if (!cur) { setStatus('change-status', 'اكتب كلمة المرور الحالية.'); return; }
    if (!passOk(p)) { setStatus('change-status', 'الجديدة ٨ أحرف على الأقل وتحتوي رقماً واحداً.'); return; }
    if (p !== c) { setStatus('change-status', 'تأكيد كلمة المرور مش مطابق.'); return; }
    var api = client(), email = '';
    try { email = (currentUser && currentUser.email) || ''; } catch (e) {}
    if (!api || !api.auth || !api.auth.signInWithPassword || !api.auth.updateUser || !email) {
      setStatus('change-status', 'الخدمة مش متاحة دلوقتي. حاول تاني.');
      return;
    }
    setBusy('change-submit', true, 'جارٍ التحقق...', '<i class="fa-solid fa-shield-halved"></i> تحديث كلمة المرور');
    try {
      var check = await api.auth.signInWithPassword({ email: email, password: cur });
      if (check && check.error) throw new Error('كلمة المرور الحالية غلط');
      var upd = await api.auth.updateUser({ password: p });
      if (upd && upd.error) throw upd.error;
      ['change-current', 'change-new', 'change-confirm'].forEach(function (id) { if (el(id)) el(id).value = ''; });
      close('change-password-modal');
      setStatus('change-status', '');
      toast('✅ تم تغيير كلمة المرور', 'success');
    } catch (e) {
      setStatus('change-status', (e && e.message ? String(e.message) : 'تعذر التغيير. حاول تاني.').slice(0, 200));
      toast('❌ تعذر تغيير كلمة المرور', 'error');
    } finally {
      setBusy('change-submit', false, '', '<i class="fa-solid fa-shield-halved"></i> تحديث كلمة المرور');
    }
  }

  window.openForgotPassword = openForgotPassword;
  window.submitPasswordReset = submitPasswordReset;
  window.openNewPassword = openNewPassword;
  window.submitNewPassword = submitNewPassword;
  window.closePasswordResetFlow = closePasswordResetFlow;
  window.openChangePassword = openChangePassword;
  window.submitChangePassword = submitChangePassword;
  window.RAFEEQ_PASSWORD_RESET = {
    openForgotPassword: openForgotPassword,
    submitPasswordReset: submitPasswordReset,
    openNewPassword: openNewPassword,
    submitNewPassword: submitNewPassword,
    closePasswordResetFlow: closePasswordResetFlow,
    openChangePassword: openChangePassword,
    submitChangePassword: submitChangePassword,
    isRecoveryURL: isRecoveryURL,
    recoveryActive: function () { return recoveryActive; },
    handleRecovery: handleRecovery,
    redirectURL: redirectURL,
    config: { cooldownMs: COOLDOWN_MS }
  };

  // Supabase يرسل PASSWORD_RECOVERY بعد فتح رابط الاستعادة؛ نفتح النافذة حتى لو اختلف شكل الرابط.
  try {
    var api0 = client();
    if (api0 && api0.auth && api0.auth.onAuthStateChange) {
      api0.auth.onAuthStateChange(function (event, session) {
        if (event === 'PASSWORD_RECOVERY' && session && session.user && !recoveryActive) {
          try { currentUser = session.user; } catch (e) {}
          cleanURL();
          openNewPassword(true);
        }
      });
    }
  } catch (e) { /* لا يوقف التطبيق */ }
})();
