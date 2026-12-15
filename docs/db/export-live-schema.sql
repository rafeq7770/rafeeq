-- ============================================================================
-- تصدير المخطط الحقيقي من مشروع Supabase (قراءة فقط — آمن على البيانات)
-- يتنفّذ من SQL editor في المشروع أو من psql بمستخدم المالك.
-- ============================================================================

-- 1) الجداول وأعمدتها
select table_schema, table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
order by table_name, ordinal_position;

-- 2) دوال public بتعريفها الكامل
select p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as args,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
order by p.proname;

-- 3) سياسات RLS على كل جدول
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 4) هل RLS متفعّل على كل جدول
select c.relname as table_name, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'
order by c.relname;

-- 5) التريجرات
select event_object_table as table_name, trigger_name, action_timing, event_manipulation
from information_schema.triggers
where trigger_schema = 'public'
order by table_name, trigger_name;

-- 6) صلاحيات anon/authenticated على الجداول والدوال
select table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee in ('anon','authenticated')
order by table_name, grantee, privilege_type;

select p.proname as function_name, r.rolname as grantee, has_function_privilege(r.rolname, p.oid, 'execute') as can_execute
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
cross join (select rolname from pg_roles where rolname in ('anon','authenticated')) r
where n.nspname = 'public'
order by p.proname, r.rolname;
