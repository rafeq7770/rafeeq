/* ============================================================
   csp-bridge.js — رفيق
   بديل آمن لـ inline event handlers بعد إزالة 'unsafe-inline'
   من script-src. لا يستخدم eval ولا new Function: يقرأ التعبير
   من data-onclick / data-onchange / ... ويقيّمه بمُفسّر صغير
   يدعم فقط: الدوال، الخصائص، القيم الحرفية، this، event،
   التعيين (=)، النفي (!)، وتسلسل الأوامر بـ ';'.
   ============================================================ */
(function () {
  'use strict';

  var TYPES = ['click', 'change', 'input', 'error', 'submit', 'load',
               'mouseover', 'mouseout', 'focus', 'blur', 'keydown', 'keyup'];
  var ATTRS = TYPES.map(function (t) { return 'data-on' + t; });
  var SELECTOR = ATTRS.map(function (a) { return '[' + a + ']'; }).join(',');

  /* ---------- tokenizer ---------- */
  function tokenize(src) {
    var out = [], i = 0, n = src.length;
    while (i < n) {
      var c = src[i];
      if (/\s/.test(c)) { i++; continue; }

      if (c === "'" || c === '"') {
        var quote = c, str = '';
        i++;
        while (i < n) {
          if (src[i] === '\\') { str += src[i + 1] || ''; i += 2; continue; }
          if (src[i] === quote) { i++; break; }
          str += src[i++];
        }
        out.push({ t: 'str', v: str });
        continue;
      }

      if (/[0-9]/.test(c)) {
        var num = '';
        while (i < n && /[0-9.]/.test(src[i])) num += src[i++];
        out.push({ t: 'num', v: parseFloat(num) });
        continue;
      }

      if (/[A-Za-z_$]/.test(c)) {
        var id = '';
        while (i < n && /[A-Za-z0-9_$]/.test(src[i])) id += src[i++];
        out.push({ t: 'id', v: id });
        continue;
      }

      out.push({ t: 'p', v: c });
      i++;
    }
    return out;
  }

  /* ---------- parser ---------- */
  function Parser(tokens) { this.toks = tokens; this.i = 0; }
  Parser.prototype.peek = function () { return this.toks[this.i]; };
  Parser.prototype.next = function () { return this.toks[this.i++]; };
  Parser.prototype.expect = function (v) {
    var t = this.next();
    if (!t || t.v !== v) throw new Error('expected "' + v + '"');
    return t;
  };

  Parser.prototype.program = function () {
    var stmts = [this.statement()];
    while (this.peek() && this.peek().v === ';') {
      this.next();
      if (this.peek()) stmts.push(this.statement());
    }
    return { k: 'program', a: stmts };
  };

  Parser.prototype.statement = function () {
    var left = this.postfix();
    if (this.peek() && this.peek().v === '=') {
      this.next();
      return { k: 'assign', l: left, r: this.expression() };
    }
    return left;
  };

  Parser.prototype.expression = function () { return this.unary(); };

  Parser.prototype.unary = function () {
    if (this.peek() && this.peek().v === '!') {
      this.next();
      return { k: 'not', a: this.unary() };
    }
    return this.postfix();
  };

  Parser.prototype.postfix = function () {
    var node = this.primary();
    for (;;) {
      var t = this.peek();
      if (!t) break;

      if (t.v === '.') {
        this.next();
        var p = this.next();
        if (!p || p.t !== 'id') throw new Error('bad property');
        node = { k: 'member', o: node, p: p.v };
        continue;
      }

      if (t.v === '(') {
        this.next();
        var args = [];
        if (this.peek() && this.peek().v !== ')') {
          args.push(this.expression());
          while (this.peek() && this.peek().v === ',') {
            this.next();
            args.push(this.expression());
          }
        }
        this.expect(')');
        node = { k: 'call', f: node, a: args };
        continue;
      }

      break;
    }
    return node;
  };

  Parser.prototype.primary = function () {
    var t = this.next();
    if (!t) throw new Error('unexpected end of expression');

    if (t.t === 'str' || t.t === 'num') return { k: 'lit', v: t.v };

    if (t.t === 'id') {
      if (t.v === 'null') return { k: 'lit', v: null };
      if (t.v === 'true') return { k: 'lit', v: true };
      if (t.v === 'false') return { k: 'lit', v: false };
      if (t.v === 'undefined') return { k: 'lit', v: undefined };
      return { k: 'ctx', v: t.v };
    }

    if (t.v === '(') {
      var e = this.expression();
      this.expect(')');
      return e;
    }

    throw new Error('unexpected token: ' + t.v);
  };

  /* ---------- evaluator ---------- */
  function evalNode(node, ctx) {
    switch (node.k) {
      case 'program':
        var last;
        node.a.forEach(function (s) { last = evalNode(s, ctx); });
        return last;

      case 'lit':
        return node.v;

      case 'ctx':
        if (Object.prototype.hasOwnProperty.call(ctx, node.v)) return ctx[node.v];
        return window[node.v];

      case 'member':
        var obj = evalNode(node.o, ctx);
        return obj === null || obj === undefined ? undefined : obj[node.p];

      case 'not':
        return !evalNode(node.a, ctx);

      case 'call':
        var fn = evalNode(node.f, ctx);
        var receiver = node.f.k === 'member' ? evalNode(node.f.o, ctx) : undefined;
        var args = node.a.map(function (a) { return evalNode(a, ctx); });
        if (typeof fn !== 'function') throw new Error('not a function: ' + node.f.k);
        return fn.apply(receiver, args);

      case 'assign':
        var value = evalNode(node.r, ctx);
        if (node.l.k === 'member') {
          var target = evalNode(node.l.o, ctx);
          if (target) target[node.l.p] = value;
        } else if (node.l.k === 'ctx') {
          ctx[node.l.v] = value;
        }
        return value;
    }
    return undefined;
  }

  /* ---------- accessibility shim ----------
     أسماء بديلة للأزرار الأيقونية والحقول والصور، تُطبَّق علىDOM الحالي
     وعلى أي محتوى يضيفه التطبيق ديناميكياً. ما بيغيّرش السلوك ولا CSP. */
  var BUTTON_LABELS = {
    'toggleDarkMode()': 'تبديل الوضع الليلي',
    'closeBrandMenu()': 'إغلاق قائمة العلامة التجارية',
    'acceptDisclaimer()': 'موافقة على التنويه',
    'skipOnboarding()': 'تخطي الجولة التعريفية',
    'nextOnboarding()': 'التالي في الجولة التعريفية'
  };
  var FIELD_LABELS = {
    'kid-name': 'اسم الطفل', 'kid-age': 'عمر الطفل', 'kid-diagnosis': 'التشخيص',
    'kid-dialect': 'اللهجة', 'clinic-max-therapists': 'أقصى عدد معالجين',
    'plan-time': 'موعد الخطة', 'plan-duration': 'مدة الجلسة',
    'plan-child-select': 'اختيار الطفل', 'plan-sound': 'الصوت المستهدف',
    'plan-level': 'مستوى التدريب', 'profile-kid-select': 'الطفل في الملف',
    'phonological-kid-select': 'الطفل في التحليل الصوتي',
    'change-current': 'كلمة المرور الحالية', 'change-new': 'كلمة المرور الجديدة',
    'change-confirm': 'تأكيد كلمة المرور الجديدة'
  };

  function handlerLabel(el) {
    var expr = (el.getAttribute('data-onclick') || '').trim();
    if (!expr) return 'زر';
    if (BUTTON_LABELS[expr]) return BUTTON_LABELS[expr];
    var m = expr.match(/^closeModal\(\s*['"]([^'"]+)['"]\s*\)$/);
    if (m) return 'إغلاق ' + m[1].replace(/-/g, ' ');
    var fn = expr.match(/^([A-Za-z_$][\w$]*)\s*\(/);
    if (fn) return 'زر ' + fn[1].replace(/([A-Z])/g, ' $1');
    return 'زر';
  }

  function hasOwnLabel(el, isField) {
    if (el.getAttribute('aria-label') || el.getAttribute('title')) return true;
    if (el.labels && el.labels.length) return true;
    if (isField) return false;
    return !!(el.textContent || '').trim();
  }

  function a11yNode(el) {
    if (!el || el.nodeType !== 1 || !el.tagName) return;
    var tag = el.tagName.toLowerCase();
    var isField = (tag === 'input' || tag === 'select' || tag === 'textarea');
    if ((tag === 'button' || tag === 'a') && !hasOwnLabel(el, false)) {
      el.setAttribute('aria-label', handlerLabel(el));
    } else if (tag === 'img' && !el.hasAttribute('alt')) {
      el.setAttribute('alt', '');
    } else if (isField && !hasOwnLabel(el, true)) {
      var id = el.getAttribute('id') || '';
      el.setAttribute('aria-label', FIELD_LABELS[id] || el.getAttribute('placeholder') || id.replace(/_/g, ' ') || 'حقل إدخال');
    }
  }

  function a11y(root) {
    if (!root) return;
    if (root.nodeType === 1) a11yNode(root);
    if (root.querySelectorAll) {
      Array.prototype.forEach.call(root.querySelectorAll('button,a,img,input,select,textarea'), a11yNode);
    }
  }

  /* ---------- binding ---------- */
  function compile(expr) {
    return new Parser(tokenize(expr)).program();
  }

  function bind(el) {
    if (el.__cspBridgeBound) return;
    var asts = {}, found = false;

    TYPES.forEach(function (type) {
      var expr = el.getAttribute('data-on' + type);
      if (expr === null) return;
      found = true;
      try {
        asts[type] = compile(expr);
      } catch (err) {
        console.warn('[csp-bridge] تعذر قراءة المعالج:', expr, err);
      }
    });

    if (!found) return;
    el.__cspBridgeBound = true;

    TYPES.forEach(function (type) {
      if (!asts[type]) return;
      var ast = asts[type];
      el.addEventListener(type, function (event) {
        try {
          evalNode(ast, { 'this': el, 'event': event, 'arguments': null });
        } catch (err) {
          console.error('[csp-bridge] فشل المعالج:', el.getAttribute('data-on' + type), err);
        }
      });
    });
  }

  function hasBridgeAttr(el) {
    if (!el || !el.hasAttribute) return false;
    return ATTRS.some(function (a) { return el.hasAttribute(a); });
  }

  function scan(root) {
    if (!root) return;
    a11y(root);
    if (root.nodeType === 1 && hasBridgeAttr(root)) bind(root);
    if (root.querySelectorAll) {
      Array.prototype.forEach.call(root.querySelectorAll(SELECTOR), bind);
    }
  }

  function ready() { scan(document); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }

  var observer = new MutationObserver(function (mutations) {
    mutations.forEach(function (m) {
      if (m.type === 'childList') {
        Array.prototype.forEach.call(m.addedNodes, function (node) {
          if (node.nodeType === 1) scan(node);
        });
      } else if (m.type === 'attributes' && ATTRS.indexOf(m.attributeName) !== -1) {
        bind(m.target);
      }
    });
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, attributes: true, attributeFilter: ATTRS
  });

  window.cspBridge = { compile: compile, scan: scan, bind: bind };
})();
