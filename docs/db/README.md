# مخطط قاعدة البيانات — الوضع الحقيقي

المشروع الحقيقي على Supabase، والريبو ده ماكانش فيه نسخة مطابقة منه. الملف الوحيد اللي كان
موجود (`docs/rafeeq-v42-migration.sql`) **مسودة تاريخية** ومش مطابق للشغّال، وعليه تنبيه في أوله.

## ليه ده مهم
مراجعة ١٦ ديسمبر ٢٠٢٦ طلّعت بندين غلط (بوابة الأهل) لأنها بنت على الملف ده بدل السلوك الحقيقي.
أي تعديل على قاعدة البيانات لازم يبدأ من تصدير حقيقي، مش من الملف.

## المصدر الوحيد للحقيقة
**`docs/db/schema-2026-12-16.sql`** — تصدير كامل من المشروع نفسه (جداول وأعمدة، كل دوال `public`
بتعريفها الكامل، سياسات RLS بـquals، التريجرات، وصلاحيات `anon` و`authenticated`).
اتطلّع بـ`docs/db/export-live-schema.sql` (قراءة فقط) في ١٦ ديسمبر ٢٠٢٦.
أي حد بيقرأ المخطط يبدأ من الملف ده، ومش من `docs/rafeeq-v42-migration.sql`.

## إزاي نحدّثه
1. نفّذ `docs/db/export-live-schema.sql` من SQL editor في المشروع (قراءة فقط).
2. حط الناتج في `docs/db/schema-YYYY-MM-DD.sql` جديد.
3. كرّر بعد أي تغيير في الدوال أو السياسات.

## اللي معروف عن الشغّال (اتأكد من بره المشروع، ١٦ ديسمبر ٢٠٢٦)
- `parent_portal_get(p_child_token, p_pin)` — بوابة الأهل. بترجع `status` واحد من
  `ok` / `pin_required` / `bad_pin` (مع `attempts_left`) / `locked` (مع `retry_after_sec`) / `not_found`،
  ومعاها `child` و`sessions`. التطبيق بينادي عليها من `app.js` (`parentPortalFetch`).
- `parent_pin_verify(text, text)` — موجودة على السيرفر، والمفتاح العام مالوش صلاحية ينفّذها،
  والتطبيق مش بينادي عليها. مش جزء من المسار الشغّال.
- `parent_pin_attempts` — جدول عدّاد المحاولات والقفل.
- `is_current_user_admin()` — بترجع boolean، وهي مصدر قرار الأدمن في العميل (`security.js`، `app.js`).
- تريجر بيمنع المستخدم من تعديل `role` / `subscription_status` في صف `therapists` بتاعه
  («Privileged therapist fields cannot be changed by the user»).
- جداول: `therapists`, `children`, `session_logs`, `clinics`, `invitations`, `payment_requests`,
  `ais_assessments`, `child_notes`, `child_plans`, `child_generalization`.
- `ais_assessments`: **المفتاح العام بقى مرفوض (401)** — الصلاحية اتشالت في ١٦ ديسمبر ٢٠٢٦،
  والـRLS متفعّل مع سياسة `ais_select_own` (`therapist_id = auth.uid()`). الكتابة بتمرّ على
  `record_ais_assessment` اللي بتتحقق من صاحب الطفل. (اللي كان مكتوب هنا قبل كده إن الإصلاح «معلّق»
  بقى كلام قديم — اتصلح.)

## قاعدة ثابتة
مفيش تعديل مخطط من العميل. أي تغيير = ملف SQL في `docs/db/` + تنفيذ من صاحب صلاحية قاعدة البيانات.
