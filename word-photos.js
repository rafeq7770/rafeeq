/* ============================================================
   word-photos.js — رفيق | صور فوتوغرافية للكلمات (عيّنة صوت /ل/)
   كل صورة هنا مرخّصة للاستخدام التجاري (Unsplash License) — مفيش
   أي مجموعة رموز غير تجارية. السجل الكامل مع المصدر والمصوّر
   والترخيص وتاريخ التنزيل: assets/words/manifest.json
   الطبقة دي عرض بس: ما بتغيّرش أي بيانات، ولو الكلمة مالها صورة
   بترجع للـemoji زي الأول.
   ============================================================ */
(function (global) {
  'use strict';

  var BASE = 'assets/words/lam/';
  var PHOTOS = {
    'ليمون': { f: 'lemon.webp', by: 'Vladimir Gladkov', src: 'https://unsplash.com/photos/lemons-on-white-fabric-with-shadows-HzswivUN-tI' },
    'لبن': { f: 'milk.webp', by: 'Kt Rb', src: 'https://unsplash.com/photos/a-milk-splashing-into-a-glass-of-milk-N_WtpQ06mpo' },
    'لعبة': { f: 'toy.webp', by: 'Jerry Wang', src: 'https://unsplash.com/photos/wooden-train-set-qBrF1yu5Wys' },
    'لسان': { f: 'tongue.webp', by: 'Jacinto', src: 'https://unsplash.com/photos/persons-mouth-open-in-close-up-photography-4UYY3CiU0As' },
    'لوحة': { f: 'painting.webp', by: 'Marek Okon', src: 'https://unsplash.com/photos/brown-wooden-framed-painting-of-green-and-brown-tree-RdTCTv_iCbE' },
    'قلم': { f: 'pen.webp', by: 'Kiran CK', src: 'https://unsplash.com/photos/black-pen-on-white-background-6rXpQzfCYlw' },
    'ملعقة': { f: 'spoon.webp', by: 'Anna Kumpan', src: 'https://unsplash.com/photos/silver-spoon-on-white-table-sL1E3sUxcAs' },
    'تليفون': { f: 'phone.webp', by: 'Mike Meyers', src: 'https://unsplash.com/photos/yellow-rotary-telephone--haAxbjiHds' },
    'عسل': { f: 'honey.webp', by: 'Art Rachen', src: 'https://unsplash.com/photos/clear-glass-jar-with-brown-liquid-Asj5DFw8UAw' },
    'جمل': { f: 'camel.webp', by: 'Yana Yuzvenko', src: 'https://unsplash.com/photos/camel-standing-on-desert-B-rnDwqZ_g8' },
    'ليل': { f: 'night.webp', by: 'Altınay Dinç', src: 'https://unsplash.com/photos/full-moon-and-clouds-LluELtL5mK4' },
    'فيل': { f: 'elephant.webp', by: 'Wolfgang Hasselmann', src: 'https://unsplash.com/photos/brown-elephant-on-green-grass-field-during-daytime-P7L5011nD5s' },
    'نمل': { f: 'ant.webp', by: 'Peter F. Wolf', src: 'https://unsplash.com/photos/brown-ant-on-white-surface-XG8eYNYdz54' },
  };

  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u064B-\u0652\u0670]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/ـ/g, '')
      .trim();
  }
  var BY_NORM = {};
  Object.keys(PHOTOS).forEach(function (w) { BY_NORM[norm(w)] = PHOTOS[w]; });

  function entry(word) { return BY_NORM[norm(word)] || null; }
  function photoFor(word) { var e = entry(word); return e ? BASE + e.f : null; }
  function creditFor(word) {
    var e = entry(word);
    return e ? { author: e.by, source: e.src, license: 'Unsplash License' } : null;
  }
  // صورة الكلمة لو موجودة، وإلا صورة الـemoji القديمة (نفس سلوك التطبيق قبل كده).
  function imageSrc(word, emoji) {
    var p = photoFor(word);
    if (p) return p;
    return (typeof global.getTwemojiUrl === 'function') ? global.getTwemojiUrl(emoji) : '';
  }
  // كارت صغير للصور في قوائم الكلمات.
  function thumbHTML(word, emoji, cls) {
    var p = photoFor(word);
    if (!p) return '';
    return '<img class="' + (cls || 'word-photo') + '" src="' + p + '" alt="' + String(word == null ? '' : word) +
      '" loading="lazy" decoding="async" width="78" height="78">';
  }

  global.WORD_PHOTOS = PHOTOS;
  global.wordPhotoFor = photoFor;
  global.wordPhotoCredit = creditFor;
  global.wordImageSrc = imageSrc;
  global.wordPhotoThumb = thumbHTML;
})(window);
