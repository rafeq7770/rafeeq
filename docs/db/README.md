# مخطط قاعدة البيانات — الوضع الحقيقي

المشروع الحقيقي على Supabase، والريبو ده ماكانش فيه نسخة مطابقة منه. الملف الوحيد اللي كان
موجود (`docs/rafeeq-v42-migration.sql`) **مسودة تاريخية** ومش مطابق للشغّال، وعليه تنبيه في أوله.

## ليه ده مهم
مراجعة ١٦ ديسمبر ٢٠٢٦ طلّعت بندين غلط (بوابة الأهل) لأنها بنت على الملف ده بدل السلوك الحقيقي.
أي تعديل على قاعدة البيانات لازم يبدأ من تصدير حقيقي، مش من الملف.

## إزاي نطلّع نسخة حقيقية
1. نفّذ `docs/db/export-live-schema.sql` من SQL editor في المشروع (قراءة فقط).
2. حط الناتج في `docs/db/schema-YYYY-MM-DD.sql` — ده اللي بيتقرأ منه، مش أي ملف تاني.
3. كرّر التصدير بعد أي تغيير في الدوال أو السياسات.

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
- `ais_assessments` كان بيسمح للمفتاح العام بالقراءة (200) — الإصلاح في ملف RLS مرفوع لصاحب قاعدة البيانات.

## قاعدة ثابتة
مفيش تعديل مخطط من العميل. أي تغيير = ملف SQL في `docs/db/` + تنفيذ من صاحب صلاحية قاعدة البيانات.
