// ═══════════════════════════════════════════════════════════════════
// error-tracker.js — تتبع الأخطاء مع Sentry (بوابة موافقة صريحة)
// ═══════════════════════════════════════════════════════════════════
// لا يُحمّل SDK ولا يُرسل أي حدث قبل أن يختار المستخدم «موافق».
// يتحقّق من رغبته في أي وقت عبر الإعدادات ← تتبع الأخطاء.
(function () {
    'use strict';

    const SENTRY_DSN = 'https://a9ee1ab663da9bfca379dd3b30f903de@o4512432019996672.ingest.de.sentry.io/4512432055844944';
    const ENVIRONMENT = window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost' ? 'development' : 'production';
    const ENABLED_IN_DEV = false;
    const CONSENT_KEY = 'rafeeq_error_consent';
    const FORCE_GATE = new URLSearchParams(window.location.search).has('consent-gate');

    let started = false;
    let listenersAttached = false;

    function consent() {
        try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
    }
    function status() {
        const v = consent();
        return v === 'granted' ? 'granted' : v === 'denied' ? 'denied' : 'unset';
    }
    function setConsent(v) {
        try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {}
    }
    function noopTracker() {
        return { captureError: function () {}, captureMessage: function () {}, setUser: function () {}, clearUser: function () {} };
    }
    function allowed() { return status() === 'granted' && (ENVIRONMENT !== 'development' || ENABLED_IN_DEV); }

    // واجهة ثابتة حتى لو رفض المستخدم — أي كود يستدعي التتبع ما بيكسرش.
    window.SentryTracker = noopTracker();

    function updateConsentLabel() {
        const el = document.getElementById('error-consent-label');
        if (!el) return;
        const s = status();
        el.textContent = s === 'granted' ? 'مفعّل' : s === 'denied' ? 'متوقف' : 'يحتاج موافقة';
    }

    function closeBanner() {
        const b = document.getElementById('sentry-consent-banner');
        if (b) b.parentNode.removeChild(b);
        try { document.body.classList.remove('consent-strip-on'); } catch (e) {}
    }

    function anyModalOpen() {
        try { return !!document.querySelector('.modal-overlay.active'); } catch (e) { return false; }
    }
    // مودال واحد بس في المرة: بانر الموافقة يستنى التنويه/التعريف يقفل الأول
    var bannerPending = false;
    function waitForModalsThen(fn) {
        if (bannerPending) return;
        bannerPending = true;
        var obs = null;
        function detach() { if (obs) { try { obs.disconnect(); } catch (e) {} obs = null; } }
        function done() { detach(); bannerPending = false; fn(); }
        function check() {
            if (anyModalOpen()) return;
            detach();
            // مهلة قصيرة: لو مودال تاني فتح بعد ده (تعريف/ترحيب) نستنى تاني
            setTimeout(function () {
                if (anyModalOpen()) { bannerPending = false; waitForModalsThen(fn); }
                else done();
            }, 450);
        }
        try {
            obs = new MutationObserver(check);
            obs.observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class'] });
        } catch (e) { setTimeout(done, 1500); }
    }
    // الجلسة شغالة؟ مفيش أي بانر فوق شاشة الجلسة أو كارت الكلمة.
    function sessionRunning() {
        try {
            // لازم تكون شاشة الجلسة نفسها ظاهرة — العنصر الداخلي بيفضل من غير hidden بعد الخروج
            var v = document.getElementById('view-session');
            if (!v || v.classList.contains('hidden')) return false;
            var g = document.getElementById('session-game');
            if (g && !g.classList.contains('hidden')) return true;
            if (typeof currentSession !== 'undefined' && currentSession && currentSession.trials && currentSession.trials.length &&
                currentSession.index < currentSession.trials.length) return true;
        } catch (e) {}
        return false;
    }
    // مراقب واحد: البانر بيختفي أول ما جلسة تبدأ، وبيرجع بعد ما تخلص.
    var watchTimer = null;
    function startBannerWatch() {
        if (watchTimer) return;
        watchTimer = setInterval(function () {
            if (status() !== 'unset') { clearInterval(watchTimer); watchTimer = null; closeBanner(); return; }
            if (isDemoUser()) { closeBanner(); return; }
            if (anyModalOpen()) return;
            if (sessionRunning()) { if (document.getElementById('sentry-consent-banner')) closeBanner(); return; }
            if (!document.getElementById('sentry-consent-banner')) showBanner(false);
        }, 2000);
    }
    // وضع العرض: بيانات متألفة على جهاز الزائر — مفيش حاجة تتتبّع ولا تحتاج موافقة، فمفيش شريط أبداً.
    function isDemoUser() {
        try { return typeof currentUser !== 'undefined' && !!currentUser && currentUser.id === 'demo-user'; } catch (e) { return false; }
    }
    function showBanner(force) {
        if (isDemoUser()) { closeBanner(); startBannerWatch(); return; }
        if (!force && status() !== 'unset') return;
        if (!force && sessionRunning()) { startBannerWatch(); return; }
        if (!force) {
            // مش فوق شاشة الدخول: بعد ما الزائر يدخل التطبيق
            var _sh = document.getElementById('app-shell');
            if (!_sh || _sh.classList.contains('hidden')) { startBannerWatch(); return; }
        }
        if (!force && anyModalOpen()) {
            waitForModalsThen(function () { if (status() === 'unset') showBanner(false); });
            return;
        }
        closeBanner();
        const b = document.createElement('div');
        b.id = 'sentry-consent-banner';
        b.setAttribute('role', 'dialog');
        b.setAttribute('aria-label', 'موافقة على تتبع الأخطاء');
        b.style.cssText = 'position:fixed;bottom:8px;left:8px;right:8px;z-index:40;max-width:520px;margin:auto;background:#fff;border:1px solid var(--border,#E2E8F0);border-right:3px solid #0F766E;border-radius:10px;padding:7px 10px;box-shadow:0 8px 22px rgba(15,23,42,.14);font-family:inherit;font-size:.72rem;line-height:1.5;color:#1E293B;display:flex;align-items:center;gap:8px;flex-wrap:wrap';
        const current = status() === 'granted' ? 'مفعّل حالياً.' : status() === 'denied' ? 'متوقف حالياً.' : 'لا يُرسل أي شيء قبل موافقتك.';
        b.innerHTML =
            '<div style="font-weight:800;white-space:nowrap">🐞 تتبع الأخطاء</div>' +
            '<div style="flex:1;min-width:150px">تقارير أخطاء مجهولة (Sentry) لتحسين رفيق — بدون أسماء أطفال أو تشخيصات. <a href="privacy.html" target="_blank" rel="noopener noreferrer" style="color:#0F766E;text-decoration:underline">التفاصيل</a></div>' +
            '<div style="display:flex;gap:6px;flex-wrap:nowrap">' +
            '<button id="sentry-consent-accept" class="btn btn-sm btn-primary" type="button" style="padding:4px 10px;font-size:.72rem">موافق</button>' +
            '<button id="sentry-consent-deny" class="btn btn-sm btn-outline" type="button" style="padding:4px 10px;font-size:.72rem">لا</button>' +
            '</div>';
        document.body.appendChild(b);
        // مساحة محجوزة: المحتوى فوق الشريط ما يتغطاش، والشريط فوق التاب بار مش فوقه.
        // التاب بار بيظهر بعد الدخول: الشريط بيتظبط فوقه ويتابعه (الشريط ثابت الموضع).
        function placeStrip() {
            var bb = document.getElementById('sentry-consent-banner');
            if (!bb) { clearInterval(stripTimer); return; }
            var n = document.querySelector('.bottom-nav');
            var h = 0;
            try { if (n && getComputedStyle(n).display !== 'none') h = n.getBoundingClientRect().height; } catch (e) {}
            bb.style.bottom = (h + 6) + 'px';
            document.documentElement.style.setProperty('--consent-total', Math.round(h + 6 + bb.getBoundingClientRect().height + 6) + 'px');
        }
        var stripTimer = setInterval(placeStrip, 800);
        placeStrip();
        try {
            document.documentElement.style.setProperty('--consent-h', (b.getBoundingClientRect().height + 10) + 'px');
            document.body.classList.add('consent-strip-on');
        } catch (e) {}
        b.querySelector('#sentry-consent-accept').addEventListener('click', grant);
        b.querySelector('#sentry-consent-deny').addEventListener('click', revoke);
    }

    function grant() {
        setConsent('granted');
        closeBanner();
        updateConsentLabel();
        start();
    }

    function revoke() {
        setConsent('denied');
        closeBanner();
        updateConsentLabel();
        try {
            if (window.Sentry && typeof window.Sentry.close === 'function') window.Sentry.close(0);
        } catch (e) {}
        started = false;
        window.SentryTracker = noopTracker();
        console.log('🔕 Sentry: consent withdrawn — no further events');
    }

    function start() {
        if (started || status() !== 'granted') return;
        if (ENVIRONMENT === 'development' && !ENABLED_IN_DEV) {
            console.log('🔕 Sentry: disabled in development (consent recorded only)');
            return;
        }
        if (window.Sentry && typeof window.Sentry.init === 'function') {
            started = true;
            initSentry();
            return;
        }
        started = true;
        const script = document.createElement('script');
        script.src = 'vendor/sentry.bundle.tracing.min.js';
        script.crossOrigin = 'anonymous';
        script.onload = initSentry;
        script.onerror = function () { console.warn('⚠️ Failed to load Sentry SDK'); started = false; };

        // تأخير ثانيتين عشان ميبطأش فتح التطبيق — بعد الموافقة بس.
        setTimeout(function () { document.head.appendChild(script); }, 2000);
    }

    function initSentry() {
        if (typeof window.Sentry === 'undefined' || !allowed()) return;
        const Sentry = window.Sentry;

        Sentry.init({
            dsn: SENTRY_DSN,
            environment: ENVIRONMENT,
            release: 'rafeeq@1.0.0',
            tracesSampleRate: 0.1,
            sendDefaultPii: false,
            ignoreErrors: [
                'ResizeObserver loop limit exceeded',
                'ResizeObserver loop completed with undelivered notifications',
                'Non-Error promise rejection captured',
                'NetworkError',
                'Failed to fetch',
                'Load failed',
                'TypeError: Failed to fetch',
                /^chrome-extension:\/\//,
                /^moz-extension:\/\//,
            ],
            denyUrls: [
                /extensions\//i,
                /^chrome:\/\//i,
                /^moz-extension:\/\//i,
            ],
            beforeSend: function (event) {
                if (!allowed()) return null;
                return filterPII(event);
            },
            initialScope: {
                tags: { app: 'rafeeq', version: '1.0.0' },
            },
        });

        console.log('✅ Sentry initialized:', ENVIRONMENT);

        if (!listenersAttached) {
            listenersAttached = true;
            window.addEventListener('user-logged-in', function (e) {
                const id = e.detail && e.detail.id;
                if (id && allowed()) Sentry.setUser({ id: id });
            });
            window.addEventListener('user-logged-out', function () {
                if (allowed()) Sentry.setUser(null);
            });
        }

        window.SentryTracker = {
            captureError: function (error, context) {
                if (!allowed()) return;
                Sentry.withScope(function (scope) {
                    if (context) Object.keys(context).forEach(function (k) { scope.setExtra(k, context[k]); });
                    Sentry.captureException(error);
                });
            },
            captureMessage: function (message, level) { if (allowed()) Sentry.captureMessage(message, level || 'info'); },
            setUser: function (id) { if (allowed() && id) Sentry.setUser({ id: id }); },
            clearUser: function () { if (allowed()) Sentry.setUser(null); },
        };
    }

    function filterPII(event) {
        const SENSITIVE_KEYS = ['email', 'password', 'token', 'pin', 'parent_token', 'parent_pin', 'name', 'child_name', 'therapist_name', 'diagnosis', 'phone', 'authorization', 'apikey', 'api_key', 'secret'];
        const SENSITIVE_URL_PATTERNS = [/email=[^&]+/gi, /token=[^&]+/gi, /pin=[^&]+/gi, /password=[^&]+/gi];

        if (event.request) {
            if (event.request.data && typeof event.request.data === 'object') event.request.data = redactObject(event.request.data, SENSITIVE_KEYS);
            if (event.request.headers) {
                delete event.request.headers['Authorization'];
                delete event.request.headers['Cookie'];
                delete event.request.headers['X-Api-Key'];
            }
            if (event.request.url) SENSITIVE_URL_PATTERNS.forEach(function (p) { event.request.url = event.request.url.replace(p, '[REDACTED]'); });
            if (event.request.query_string) SENSITIVE_URL_PATTERNS.forEach(function (p) { event.request.query_string = event.request.query_string.replace(p, '[REDACTED]'); });
        }
        if (event.extra) event.extra = redactObject(event.extra, SENSITIVE_KEYS);
        if (event.breadcrumbs) event.breadcrumbs = event.breadcrumbs.map(function (bc) { if (bc.data) bc.data = redactObject(bc.data, SENSITIVE_KEYS); if (bc.message) bc.message = redactText(bc.message); return bc; });
        if (event.message) event.message = redactText(event.message);
        if (event.exception && Array.isArray(event.exception.values)) {
            event.exception.values.forEach(function (v) {
                if (v.value) v.value = redactText(v.value);
                if (v.stacktrace && Array.isArray(v.stacktrace.frames)) {
                    v.stacktrace.frames.forEach(function (f) {
                        ['filename', 'abs_path', 'context_line'].forEach(function (k) { if (f[k]) f[k] = redactText(f[k]); });
                        if (f.vars) f.vars = redactObject(f.vars, SENSITIVE_KEYS);
                    });
                }
            });
        }
        if (event.user) { delete event.user.email; delete event.user.username; delete event.user.ip_address; }
        return event;
    }

    function redactText(text) {
        return String(text).replace(/email=[^&\s]+/gi, 'email=[REDACTED]')
            .replace(/token=[^&\s]+/gi, 'token=[REDACTED]')
            .replace(/pin=[^&\s]+/gi, 'pin=[REDACTED]')
            .replace(/password=[^&\s]+/gi, 'password=[REDACTED]');
    }

    function redactObject(obj, sensitiveKeys) {
        if (!obj || typeof obj !== 'object') return obj;
        const redacted = Array.isArray(obj) ? obj.slice() : Object.assign({}, obj);
        Object.keys(redacted).forEach(function (key) {
            const lowerKey = key.toLowerCase();
            if (sensitiveKeys.some(function (sk) { return lowerKey.indexOf(sk) > -1; })) redacted[key] = '[REDACTED]';
            else if (typeof redacted[key] === 'object') redacted[key] = redactObject(redacted[key], sensitiveKeys);
        });
        return redacted;
    }

    function openGate() { showBanner(true); }

    window.SentryConsent = {
        status: status,
        grant: grant,
        revoke: revoke,
        openGate: openGate
    };
    window.openErrorConsentGate = openGate;

    window.addEventListener('unhandledrejection', function (event) {
        if (allowed() && window.SentryTracker && event.reason) window.SentryTracker.captureError(event.reason, { type: 'unhandledrejection' });
    });

    function boot() {
        updateConsentLabel();
        if (status() === 'granted') start();
        if (status() === 'unset' && (ENVIRONMENT !== 'development' || ENABLED_IN_DEV || FORCE_GATE)) { showBanner(false); startBannerWatch(); }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
