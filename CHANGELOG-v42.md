# رفيق — v42 (تنفيذ القرارات السريرية)

## المبدأ
جولة **قرارات** على المحتوى اللي كان محتاج قرار: الإتقان، أعمار الاكتساب، AIS، أزواج
اللهجة، خطط العلاج، والمحتوى الرقيق. **صفر تغيير في أي جدول أو استعلام أو RPC في
Supabase**، ومفيش نشر، والتصميم بنفس الكلاسات والمكوّنات.

## إيه اللي اتغيّر

1. **`config.js` — قاعدة الإتقان**
   - `MASTERY_RULE.minTrials = 10`، و`getSessionTrials()`.
   - `evaluateMastery()`: الجلسة بتحسب بس لو ≥10 محاولات و≥80% مستقل. بيرجّع `shortCount`
     و`minTrials`، والحالة بقت «محتاج جلسة تانية: … (مش محسوبة)».
   - `NON_MASTERY_POSITIONS`: السيناريو/القصة/التمييز/الدلالي مش مستويات إتقان.
   - `MASTERY_TRIALS_NOTE` للشرح في الشاشة.
2. **`config.js` — أعمار الاكتساب**
   - `PHONEME_AGE_SOURCE` = Amayreh & Dyson (1998) + Amayreh (2003).
   - `PHONEME_AGE_NOTE` و`PHONEME_AGE_CAVEAT_NOTE` (٨ أصوات ملخصاتها بتختلف)،
     و`MILESTONES_NOTE` مشتق من نفس المصدر.
3. **`config.js` — خطط العلاج**
   - `ARTICULATION_CUES` (٢٨ تلميح مخرجي)، `PLAN_NOTE`، و`TREATMENT_PLANS` مولّدة لكل
     صوت من الأطلس والسلّم (أهداف + أنشطة + كلمات + معيار إتقان التطبيق).
4. **`config.js` — القصص والسيناريوهات**
   - `STORY_RAW` → `INTERACTIVE_STORIES` مع `q` لكل جملة و`questions` لكل قصة، وشيل
     `targetSound` المضلل.
   - `SCENARIO_RAW` → `SCENARIOS` بـ٨ مفردات لكل روتين و`ask` + `hint` لكل خطوة
     (`firstCue()`).
5. **`config.js` — الأزواج واللهجة والمكمّل**
   - توسيع ٤ مجموعات صغيرة (ت-ط، غ-ق، هـ-خ، ح-هـ)، وتعليم ج-ي كمجموعة غير كافية.
   - `pairGroupAllowed/availablePairGroups/hiddenPairGroups/kidDialect`.
   - `SUPPLEMENTARY` (موسيقى/أكاديمي) + `SESSION_KIND_LABELS` و`levelPositionWord` و
     `homeworkFor` للسيناريو والقصة.
6. **`session.js`**
   - `fillMinimalPairOptions()` بتحترم لهجة الطفل + `#minimal-pair-note`، وحراسة في
     `startMinimalPairsSession()`.
   - `startScenario/startStory` بيحملوا `hint`/`q`، و`renderTrial` بيعرضهم في كارت الكلمة.
   - التقرير: هدف السيناريو/القصة/التمييز بالعربي، وملاحظة الجلسة القصيرة بقت «مش هتتحسب».
7. **`ais.js`** — بنود «الأثر» بيت/مدرسة/عيلة، `METHOD`، ونص `formatForParent` بيقول
   إن الكلي متوسط المجالات.
8. **`content-map.js`** — `counts()` محسوبة، أرقام الأقسام من البيانات، أزرار أكاديمي/
   موسيقى بقت تفتح المودال الصح، `audit()` بيفحص القصص/السيناريوهات/الخطط/قاعدة الإتقان،
   وتبويب «الجودة» بقى فيه «اتقفل في v42» + «لسه مفتوح».
9. **`integrations.js`** — تقرير SOAP: S بدون استنتاج تفاعل، A بملاحظة الجلسة القصيرة،
   P ببند تعميم، ICF بدل ICF-CY، هدف وواجب صح للسيناريو/القصة، وبوابة لهجة في صفحة الصوت
   وفي قائمة الأزواج.
10. **`app.js`** — مصدر الأعمار في تاب الأطلس، تاب الخطط بالحقول الجديدة، قاعدة ١٠ محاولات
    في شرح الإتقان، عدّاد أسئلة الفهم على بطاقة القصة، طريقة AIS في الشاشة.
11. **`library.js` / `content-hub.js`** — أسئلة الفهم المكتوبة، تلميحات السيناريو، تعليم
    أزواج اللهجة، وأرقام المكتبة من البيانات.
12. **`clinical-features.js`** — بند التواصل البصري بقى بند مشاركة، + لعب مشترك + تقليد.
13. **`index.html`** — ملاحظة بوابة اللهجة، طريقة حساب AIS، و«مكمّل» على الموسيقى والأكاديمي.
14. **`landing.html` / `library.html`** — الأرقام مطابقة للبيانات (٤٣٤ / ٢٤ / ٦٢).
15. **`service-worker.js` / `release-notes.js`** — v42 + مدخل الإصدار.

## الاختبارات
- **سلوك** (`/tmp/rafeeq/harness/test.js`): ٩٥ فحص — الإتقان (٤ محاولات/١٠/يومين)، مصدر
  الأعمار، AIS (المتوسط + فصل الأثر)، بوابة اللهجة، ٢٨ خطة، أسئلة القصص، السيناريوهات،
  المكمّل، ٨ مستويات جلسة كاملة، تمييز سمعي، سيناريو، قصة، خريطة المحتوى، والتقرير.
- **هيكلي** (`test2.js`): ٤١ فحص — كل `navigateTo` و`openModal` ليهم هدف موجود، كل شاشة
  بتفتح بدون أخطاء، كل `data-onclick` ليه دالة، تبويبات المكتبة، مفيش نص مؤقت، ومفيش
  محتوى v41 متقادم.
- **إجمالي: ١٣٦ فحص، صفر فشل.**

## اللي متغيّرش
- أي استعلام Supabase أو RPC أو جدول. ولا نشر.
- التصميم: نفس الكلاسات والمكوّنات.
- القواعد الثابتة: التقييمات مستبعدة، «غير مقيس» ≠ صفر في AIS، الاتجاه بعد ٣ قياسات،
  مفيش مقياس معياري داخل التطبيق.


## الجزء التاني (نفس الإصدار)
- **أزواج التمييز**: ٧ أزواج جديدة من كلمات التطبيق (٢٤ مجموعة / ٦٩ زوجاً)، و`pairsAvailable()`
  في `content-map.js` بتفحص إمكانية التوسيع من الكلمات نفسها، وتبويب الجودة بيقول كل مجموعة
  ناقصة ممكن تتوسّع ولا محتاجة كلمات من العيادة.
- **AIS**: نص البنود والمجالات بيتبعت مع كل قياس في `p_evidence` (`items`, `items_version`).
- **الطلاقة**: `rafeeq_fluency_log` محلي + سجل في الشاشة + مسح (`saveFluencyRecord`,
  `renderFluencyHistory`, `clearFluencyLog`).
- **بنك الكلمات**: `kid` على كل كلمة + `customWordInScope` + اختيار النطاق في الشاشة.
- **مشاركة رابط الأهل**: `shareParentLink` بقت async وبتحاول `parent_pin_reset` لو الكود مش
  في الذاكرة (بعد تفعيل الـhash).
- **`docs/rafeeq-v42-migration.sql`**: ملف واحد إضافي/idempotent — PIN hash + تريجر + دالة
  تحقق + توليد كود + إعادة بناء `parent_portal_get` و`ais_parent_get` + جدول الطلاقة +
  عمود `child_id` + RLS.
- **اختبار SQL**: ٣٤ فحص على Postgres حقيقي (PGlite) بمخطط بديل — صفر فشل.

## ملفات اتغيّرت
`config.js`، `session.js`، `ais.js`، `content-map.js`، `app.js`، `integrations.js`،
`additions.js`، `library.js`، `content-hub.js`، `clinical-features.js`، `index.html`،
`landing.html`، `library.html`، `service-worker.js`، `release-notes.js`،
`docs/rafeeq-decisions-v42.md`، `docs/rafeeq-content-map-v42.md`، `docs/rafeeq-v42-migration.sql`، `CHANGELOG-v42.md`.
