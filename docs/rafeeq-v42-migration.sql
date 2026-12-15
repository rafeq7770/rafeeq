-- ============================================================================
-- ⚠️ مش ده المخطط الشغّال على السيرفر. الملف ده تاريخي/مسودة.
-- الدوال والجداول والسياسات الحقيقية بتتطلّع من مشروع Supabase نفسه —
-- راجع docs/db/README.md و docs/db/export-live-schema.sql.
-- أي حد يبني على الملف ده من غير ما يراجع السلوك الحقيقي هيغلط
-- (وده بالظبط اللي حصل في مراجعة ١٦ ديسمبر ٢٠٢٦: بندان طلعوا غلط
--  لأن الملف بيدي صلاحيات ويرجّع شكل بيانات مش مطابق للشغّال).
-- ============================================================================

-- =====================================================================
-- رفيق — v42 · ملف واحد (إضافي وآمن يتنفّذ أكثر من مرة)
-- =====================================================================
-- بيعمل ٥ حاجات، ومش بيمسح أي بيانات:
--   ١) PIN بوابة الأهل: عمود hash + تعبئة + تريجر يمنع تخزين النص الصريح من الآن
--      + دالة تحقّق على السيرفر + دالة توليد كود جديد (بيظهر مرة واحدة).
--   ٢) إعادة بناء parent_portal_get و ais_parent_get بحيث يتحققوا من الـhash.
--      النسخ القديمة بتتحفظ باسم ..._legacy (مش بتتمسح).
--   ٣) جدول قياسات الطلاقة (fluency_measures).
--   ٤) بنك الكلمات: عمود child_id (null = مشتركة بين كل الأطفال).
--   ٥) فهارس وسياسات RLS للجدولين الجديدين.
--
-- اللي بيحصل للصفوف الموجودة (children):
--   • parent_pin_hash بيتحسب لكل طفل عنده PIN نص صريح (bcrypt، cost 10).
--   • parent_pin (النص) بيتفضّى في نفس التنفيذ، لأن التحقق بقى من الـhash.
--     يعني بعد التنفيذ: مفيش أي PIN متخزن كنص صريح، ومفيش PIN اتغيّر.
--   • أي طفل بيتضاف بعد كده من التطبيق (بيبعت النص) التريجر بيحوّله لـhash فوراً.
--   • لو حصل إن صف فضل فيه نص صريح بدون hash، دالة التحقق بترقّيه أول دخول ناجح.
--   • باقي الجداول (session_logs، ais_assessments، ...): صفر تغيير.
--
-- اللي التطبيق محتاجه بعد التنفيذ: زرار «مشاركة رابط الأهل» لو مالقاش PIN في الذاكرة
-- بينادي parent_pin_reset ويوري الكود الجديد مرة واحدة (الكود القديم مبقاش قابل للاسترجاع).
--
-- ملاحظة أمانة: الحماية من المحاولات المتكررة لسه في المتصفح بس (مفيش عدّاد IP على
-- السيرفر). عدّاد محتاج جدول محاولات — سيبته بره الملف عشان يفضل إضافي بحت.
-- =====================================================================

-- ---------------------------------------------------------------------
-- ٠) الامتداد المطلوب للتشفير
-- ---------------------------------------------------------------------
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- ١) عمود الـhash + تريجر يمنع النص الصريح
-- ---------------------------------------------------------------------
alter table public.children add column if not exists parent_pin_hash text;

comment on column public.children.parent_pin_hash is
  'bcrypt hash لِـ PIN بوابة الأهل. هو المصدر الوحيد للتحقق، وparent_pin بيتفضّى بعد التحويل.';

create or replace function public.children_hash_parent_pin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.parent_pin is not null and btrim(new.parent_pin) <> '' then
    -- لو النص اتغيّر فعلاً (أو مفيش hash)، نعمل hash جديد ونمسح النص
    if new.parent_pin_hash is null or crypt(new.parent_pin, new.parent_pin_hash) <> new.parent_pin_hash then
      new.parent_pin_hash := crypt(new.parent_pin, gen_salt('bf', 10));
    end if;
    new.parent_pin := null;
  end if;
  return new;
end $$;

drop trigger if exists trg_children_hash_parent_pin on public.children;
create trigger trg_children_hash_parent_pin
  before insert or update of parent_pin on public.children
  for each row execute function public.children_hash_parent_pin();

-- تعبئة الصفوف الموجودة: hash من النص، وبعدها النص بيتفضّى
update public.children
   set parent_pin_hash = crypt(parent_pin, gen_salt('bf', 10))
 where parent_pin is not null
   and btrim(parent_pin) <> ''
   and parent_pin_hash is null;

update public.children
   set parent_pin = null
 where parent_pin is not null
   and parent_pin_hash is not null;

-- ---------------------------------------------------------------------
-- ٢) تحقّق PIN على السيرفر: hash أولاً، ونص صريح (لو موجود) كمسار ترقية
-- ---------------------------------------------------------------------
create or replace function public.parent_pin_verify(p_child_token text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.children%rowtype;
begin
  if p_child_token is null or btrim(p_child_token) = '' then
    return jsonb_build_object('status', 'not_found');
  end if;
  if p_pin is null or btrim(p_pin) = '' then
    return jsonb_build_object('status', 'pin_required');
  end if;

  select * into c
    from public.children
   where parent_token = p_child_token
      or id::text = p_child_token
   limit 1;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if c.parent_pin_hash is not null then
    if crypt(p_pin, c.parent_pin_hash) = c.parent_pin_hash then
      return jsonb_build_object('status', 'ok', 'child_id', c.id, 'upgraded', false);
    end if;
    return jsonb_build_object('status', 'bad_pin');
  end if;

  -- مسار ترقية احتياطي: صف لسه فيه نص صريح (مثلاً اتضاف وقت التنفيذ)
  if c.parent_pin is not null and p_pin = c.parent_pin then
    update public.children
       set parent_pin_hash = crypt(p_pin, gen_salt('bf', 10)),
           parent_pin = null
     where id = c.id;
    return jsonb_build_object('status', 'ok', 'child_id', c.id, 'upgraded', true);
  end if;

  return jsonb_build_object('status', 'bad_pin');
end $$;

revoke all on function public.parent_pin_verify(text, text) from public;
grant execute on function public.parent_pin_verify(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- ٣) توليد كود جديد (بيظهر مرة واحدة للأخصائي، والسيرفر بيحفظ الـhash بس)
-- ---------------------------------------------------------------------
create or replace function public.parent_pin_reset(p_child_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pin text;
  v_owner uuid;
begin
  select therapist_id into v_owner from public.children where id = p_child_id;
  if not found then
    raise exception 'child_not_found';
  end if;
  if auth.uid() is null or v_owner is distinct from auth.uid() then
    raise exception 'not_allowed';
  end if;

  v_pin := (100000 + floor(random() * 900000))::int::text;
  update public.children
     set parent_pin_hash = crypt(v_pin, gen_salt('bf', 10)),
         parent_pin = null
   where id = p_child_id;
  return v_pin;
end $$;

revoke all on function public.parent_pin_reset(uuid) from public;
grant execute on function public.parent_pin_reset(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- ٤) إعادة بناء الدالتين اللي بيقرأوا PIN (بنفس العقد اللي التطبيق بيستخدمه)
--    النسخ القديمة بتتحفظ باسم ..._legacy.
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'parent_portal_get')
     and not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                      where n.nspname = 'public' and p.proname = 'parent_portal_get_legacy') then
    begin
      execute 'alter function public.parent_portal_get(text, text) rename to parent_portal_get_legacy';
    exception when undefined_function then null;
    end;
  end if;

  if exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
              where n.nspname = 'public' and p.proname = 'ais_parent_get')
     and not exists (select 1 from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                      where n.nspname = 'public' and p.proname = 'ais_parent_get_legacy') then
    begin
      execute 'alter function public.ais_parent_get(text, text) rename to ais_parent_get_legacy';
    exception when undefined_function then null;
    end;
  end if;
end $$;

create or replace function public.parent_portal_get(p_child_token text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
  c public.children%rowtype;
  sess jsonb;
begin
  v := public.parent_pin_verify(p_child_token, p_pin);
  if (v->>'status') <> 'ok' then
    return jsonb_build_object('status', v->>'status');
  end if;

  select * into c from public.children where id = (v->>'child_id')::uuid;

  -- كل أعمدة الجلسة زي ما هي (بدون افتراض أسماء أعمدة غير child_id)
  select coalesce(jsonb_agg(to_jsonb(s) order by (to_jsonb(s)->>'created_at') desc nulls last), '[]'::jsonb)
    into sess
    from (
      select * from public.session_logs sl
       where sl.child_id = c.id
       order by (to_jsonb(sl)->>'created_at') desc nulls last
       limit 50
    ) s;

  return jsonb_build_object(
    'status', 'ok',
    'child', (to_jsonb(c) - 'parent_pin' - 'parent_pin_hash'),
    'sessions', sess
  );
end $$;

revoke all on function public.parent_portal_get(text, text) from public;
grant execute on function public.parent_portal_get(text, text) to anon, authenticated;

create or replace function public.ais_parent_get(p_child_token text, p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v jsonb;
  rows jsonb;
begin
  v := public.parent_pin_verify(p_child_token, p_pin);
  if (v->>'status') <> 'ok' then
    return jsonb_build_object('status', v->>'status');
  end if;

  select coalesce(jsonb_agg(to_jsonb(a) order by (to_jsonb(a)->>'created_at') desc nulls last), '[]'::jsonb)
    into rows
    from public.ais_assessments a
   where a.child_id = (v->>'child_id')::uuid;

  return jsonb_build_object('status', 'ok', 'assessments', rows);
end $$;

revoke all on function public.ais_parent_get(text, text) from public;
grant execute on function public.ais_parent_get(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- ٥) قياسات الطلاقة
-- ---------------------------------------------------------------------
create table if not exists public.fluency_measures (
  id                uuid primary key default gen_random_uuid(),
  therapist_id      uuid not null references public.therapists(id) on delete cascade,
  child_id          uuid references public.children(id) on delete cascade,
  measured_at       timestamptz not null default now(),
  duration_sec      integer not null default 0 check (duration_sec >= 0),
  dysfluency_count  integer not null default 0 check (dysfluency_count >= 0),
  type_repeat       integer not null default 0 check (type_repeat >= 0),
  type_prolong      integer not null default 0 check (type_prolong >= 0),
  type_block        integer not null default 0 check (type_block >= 0),
  type_other        integer not null default 0 check (type_other >= 0),
  syllable_count    integer not null default 0 check (syllable_count >= 0),
  note              text,
  created_at        timestamptz not null default now()
);

comment on table public.fluency_measures is
  'عدّ طلاقة وصفي (مش SSI ومش درجة شدة): عدد اللاتدفقات وأنواعها والمقاطع والمدة.';

create index if not exists fluency_measures_therapist_idx
  on public.fluency_measures (therapist_id, measured_at desc);
create index if not exists fluency_measures_child_idx
  on public.fluency_measures (child_id, measured_at desc);

alter table public.fluency_measures enable row level security;
drop policy if exists fluency_measures_owner on public.fluency_measures;
create policy fluency_measures_owner on public.fluency_measures
  for all
  using (therapist_id = auth.uid())
  with check (therapist_id = auth.uid());

-- ---------------------------------------------------------------------
-- ٦) بنك الكلمات لكل طفل (child_id = null يعني مشتركة)
-- ---------------------------------------------------------------------
create table if not exists public.rafeeq_custom_words (
  id           uuid primary key default gen_random_uuid(),
  therapist_id uuid not null references public.therapists(id) on delete cascade,
  word         text not null,
  emoji        text,
  position     text not null default 'word_first'
               check (position in ('word_first', 'word_mid', 'word_last')),
  created_at   timestamptz not null default now()
);

alter table public.rafeeq_custom_words
  add column if not exists child_id uuid references public.children(id) on delete cascade;

comment on column public.rafeeq_custom_words.child_id is
  'null = كلمة مشتركة بين كل أطفال الأخصائي؛ غير null = كلمة للطفل ده بس.';

create index if not exists rafeeq_custom_words_therapist_idx
  on public.rafeeq_custom_words (therapist_id, child_id);
create index if not exists rafeeq_custom_words_child_idx
  on public.rafeeq_custom_words (child_id);

alter table public.rafeeq_custom_words enable row level security;
drop policy if exists rafeeq_custom_words_owner on public.rafeeq_custom_words;
create policy rafeeq_custom_words_owner on public.rafeeq_custom_words
  for all
  using (therapist_id = auth.uid())
  with check (therapist_id = auth.uid());

-- ---------------------------------------------------------------------
-- ٧) ملخّص بعد التنفيذ (آخر نتيجة بتظهر في محرّر SQL)
-- ---------------------------------------------------------------------
select
  (select count(*) from public.children)                                             as children_total,
  (select count(*) from public.children where parent_pin is not null)                as pin_plain_left,
  (select count(*) from public.children where parent_pin_hash is not null)           as pin_hashed,
  (select count(*) from public.fluency_measures)                                     as fluency_rows,
  (select count(*) from information_schema.columns
    where table_schema = 'public' and table_name = 'rafeeq_custom_words'
      and column_name = 'child_id')                                                  as wordbank_child_col,
  (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('parent_portal_get_legacy','ais_parent_get_legacy')) as legacy_kept;
