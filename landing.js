/* landing.js — رفيق
   نسخة خارجية من سكربت صفحة الهبوط عشان الـ CSP يسمح بيه
   (inline script كان هيتم حظره بعد تفعيل policy على كل الصفحات). */
(function () {
  'use strict';
  var nav = document.getElementById('nav');
  if (nav) {
    window.addEventListener('scroll', function () {
      nav.classList.toggle('scrolled', window.scrollY > 20);
    });
  }
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var t = document.querySelector(a.getAttribute('href'));
      if (t) { e.preventDefault(); t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    });
  });
})();
