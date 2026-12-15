رفيق — live schema dump
project: egfghaburpehmuhyepjd (rafeqapp)
source : repo docs/db/export-live-schema.sql
run    : 2026-12-16, read-only, via Management API database/query
==============================================================================


### 1) الجداول وأعمدتها
-- 368 rows
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "period_start", "data_type": "date", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "period_end", "data_type": "date", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "status", "data_type": "text", "is_nullable": "NO", "column_default": "'complete'::text"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "assent", "data_type": "boolean", "is_nullable": "NO", "column_default": "true"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "answers", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "scores", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "informants", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'[]'::jsonb"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "settings", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'[]'::jsonb"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "evidence", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "ais_assessments", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "audit_log", "column_name": "id", "data_type": "bigint", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "actor", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "action", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "detail", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "audit_log", "column_name": "at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "audit_log", "column_name": "affected", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "brands", "column_name": "slug", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "brands", "column_name": "name_ar", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "brands", "column_name": "icon", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "brands", "column_name": "color", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "brands", "column_name": "is_base", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "brands", "column_name": "hub", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "brands", "column_name": "active", "data_type": "boolean", "is_nullable": "YES", "column_default": "true"}
{"table_schema": "public", "table_name": "brands", "column_name": "core_modules", "data_type": "ARRAY", "is_nullable": "YES", "column_default": "'{}'::text[]"}
{"table_schema": "public", "table_name": "brands", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "environment", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "status", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_generalization", "column_name": "updated_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "child_notes", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "child_notes", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_notes", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_notes", "column_name": "body", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_notes", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "child_plans", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "child_plans", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_plans", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_plans", "column_name": "goal", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "child_plans", "column_name": "activities", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "child_plans", "column_name": "hint_level", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "child_plans", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "children", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "children", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "name", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "age", "data_type": "integer", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "diagnosis", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "target_sounds", "data_type": "ARRAY", "is_nullable": "YES", "column_default": "'{}'::text[]"}
{"table_schema": "public", "table_name": "children", "column_name": "progress", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "children", "column_name": "avatar", "data_type": "text", "is_nullable": "YES", "column_default": "'👦'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "children", "column_name": "custom_words", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'[]'::jsonb"}
{"table_schema": "public", "table_name": "children", "column_name": "parent_token", "data_type": "text", "is_nullable": "YES", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "children", "column_name": "parent_last_visit", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "parent_messages", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'[]'::jsonb"}
{"table_schema": "public", "table_name": "children", "column_name": "current_goal", "data_type": "text", "is_nullable": "YES", "column_default": "'صوت /س/'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "treatment_plan", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "children", "column_name": "parent_pin", "data_type": "text", "is_nullable": "YES", "column_default": "'0000'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "clinic_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "primary_domain", "data_type": "text", "is_nullable": "YES", "column_default": "'slp'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "brand_id", "data_type": "text", "is_nullable": "YES", "column_default": "'inclusion'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "consent_signed", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "children", "column_name": "consent_date", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "consent_version", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "parent_pin_hash", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "file_status", "data_type": "text", "is_nullable": "NO", "column_default": "'بانتظار الإقرارين'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "consent_status", "data_type": "text", "is_nullable": "NO", "column_default": "'بانتظار الموافقة'::text"}
{"table_schema": "public", "table_name": "children", "column_name": "hearing_signed", "data_type": "boolean", "is_nullable": "NO", "column_default": "false"}
{"table_schema": "public", "table_name": "children", "column_name": "hearing_date", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "withdrawn_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "parent_token_hash", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "children", "column_name": "dialect", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "id", "data_type": "bigint", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "actor", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "action", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "table_name", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "row_id", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "before_data", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "after_data", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "reason", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_audit_log", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "clinical_trusted_ops", "column_name": "op_id", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "clinical_trusted_ops", "column_name": "actor", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinical_trusted_ops", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "clinics", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "clinics", "column_name": "name", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "clinics", "column_name": "slug", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "clinics", "column_name": "owner_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "clinics", "column_name": "subscription_status", "data_type": "text", "is_nullable": "YES", "column_default": "'trial'::text"}
{"table_schema": "public", "table_name": "clinics", "column_name": "subscription_plan", "data_type": "text", "is_nullable": "YES", "column_default": "'clinic'::text"}
{"table_schema": "public", "table_name": "clinics", "column_name": "trial_end", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "(now() + '14 days'::interval)"}
{"table_schema": "public", "table_name": "clinics", "column_name": "max_therapists", "data_type": "integer", "is_nullable": "YES", "column_default": "5"}
{"table_schema": "public", "table_name": "clinics", "column_name": "settings", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "clinics", "column_name": "is_active", "data_type": "boolean", "is_nullable": "YES", "column_default": "true"}
{"table_schema": "public", "table_name": "clinics", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "payer_email", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "partner_therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "amount", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'pending'::text"}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "release_date", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "commission_logs", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "community_posts", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "community_posts", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_posts", "column_name": "therapist_name", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_posts", "column_name": "title", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "community_posts", "column_name": "body", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "community_posts", "column_name": "category", "data_type": "text", "is_nullable": "YES", "column_default": "'general'::text"}
{"table_schema": "public", "table_name": "community_posts", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "community_replies", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "community_replies", "column_name": "post_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_replies", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_replies", "column_name": "therapist_name", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_replies", "column_name": "body", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "community_replies", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "suggested_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "word", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "emoji", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "sound_letter", "data_type": "character", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "position", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'pending'::text"}
{"table_schema": "public", "table_name": "community_suggestions", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "consent_type", "data_type": "text", "is_nullable": "NO", "column_default": "'treatment'::text"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "version", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "method", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "signed_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "withdrawn_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "expires_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "created_by", "data_type": "uuid", "is_nullable": "YES", "column_default": "auth.uid()"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "medical_data", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "consent_records", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "ip", "data_type": "inet", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "user_agent", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "consent_records", "column_name": "signature", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "plan_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "child_name", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "scheduled_time", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "expected_duration_min", "data_type": "integer", "is_nullable": "YES", "column_default": "45"}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "target_sound", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "target_level", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "goal_text", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'pending'::text"}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "session_log_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "actual_duration_sec", "data_type": "integer", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "accuracy_pct", "data_type": "numeric", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plan_items", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "plan_date", "data_type": "date", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "clinic_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'draft'::text"}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "notes", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "sent_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "daily_plans", "column_name": "brand_id", "data_type": "text", "is_nullable": "YES", "column_default": "'inclusion'::text"}
{"table_schema": "public", "table_name": "domains", "column_name": "id", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "domains", "column_name": "name_ar", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "domains", "column_name": "icon", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "domains", "column_name": "color", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "domains", "column_name": "is_active", "data_type": "boolean", "is_nullable": "YES", "column_default": "true"}
{"table_schema": "public", "table_name": "domains", "column_name": "sort_order", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "measured_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "duration_sec", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "dysfluency_count", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "type_repeat", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "type_prolong", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "type_block", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "type_other", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "syllable_count", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "note", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "fluency_measures", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "goals", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "goals", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "goals", "column_name": "domain_id", "data_type": "text", "is_nullable": "YES", "column_default": "'slp'::text"}
{"table_schema": "public", "table_name": "goals", "column_name": "goal_text", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "goals", "column_name": "baseline_value", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "goals", "column_name": "target_value", "data_type": "integer", "is_nullable": "YES", "column_default": "80"}
{"table_schema": "public", "table_name": "goals", "column_name": "current_value", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "goals", "column_name": "mastery_criteria", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "goals", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'active'::text"}
{"table_schema": "public", "table_name": "goals", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "goals", "column_name": "mastered_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "invitations", "column_name": "code", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "email", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "clinic_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "role", "data_type": "text", "is_nullable": "YES", "column_default": "'therapist'::text"}
{"table_schema": "public", "table_name": "invitations", "column_name": "created_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "used", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "invitations", "column_name": "used_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "used_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "invitations", "column_name": "expires_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "(now() + '30 days'::interval)"}
{"table_schema": "public", "table_name": "invitations", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "parent_access_attempts", "column_name": "token", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "parent_access_attempts", "column_name": "fails", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "parent_access_attempts", "column_name": "locked_until", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "parent_pin_attempts", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "parent_pin_attempts", "column_name": "failed_count", "data_type": "integer", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "parent_pin_attempts", "column_name": "locked_until", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "partner_code", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "payment_request_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "gross_amount", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "discount_pct", "data_type": "numeric", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "net_amount", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "commission_pct", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "commission_amount", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "commission_mode", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_payouts", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "referral_code", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "available_balance", "data_type": "numeric", "is_nullable": "YES", "column_default": "0.00"}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "pending_balance", "data_type": "numeric", "is_nullable": "YES", "column_default": "0.00"}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "total_referrals", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "partner_wallets", "column_name": "updated_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "partners", "column_name": "code", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partners", "column_name": "name_ar", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "partners", "column_name": "contact_email", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "partners", "column_name": "student_discount_pct", "data_type": "numeric", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "partners", "column_name": "commission_pct", "data_type": "numeric", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "partners", "column_name": "commission_mode", "data_type": "text", "is_nullable": "NO", "column_default": "'once'::text"}
{"table_schema": "public", "table_name": "partners", "column_name": "report_token", "data_type": "text", "is_nullable": "NO", "column_default": "(replace((gen_random_uuid())::text, '-'::text, ''::text) || replace((gen_random_uuid())::text, '-'::text, ''::text))"}
{"table_schema": "public", "table_name": "partners", "column_name": "active", "data_type": "boolean", "is_nullable": "NO", "column_default": "true"}
{"table_schema": "public", "table_name": "partners", "column_name": "notes", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "partners", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "email", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "amount", "data_type": "numeric", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "plan_type", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "receipt_image_url", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'pending'::text"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "referral_code_used", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "processed_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "brand_id", "data_type": "text", "is_nullable": "YES", "column_default": "'inclusion'::text"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "discount_pct", "data_type": "numeric", "is_nullable": "NO", "column_default": "0"}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "net_amount", "data_type": "numeric", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payment_requests", "column_name": "referral_code", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "partner_therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "amount_requested", "data_type": "numeric", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "phone_number_for_transfer", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "status", "data_type": "text", "is_nullable": "YES", "column_default": "'requested'::text"}
{"table_schema": "public", "table_name": "payout_requests", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "word", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "emoji", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "position", "data_type": "text", "is_nullable": "NO", "column_default": "'word_first'::text"}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "rafeeq_custom_words", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "code", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "email", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "device_id", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "referral_attributions", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "NO", "column_default": "now()"}
{"table_schema": "public", "table_name": "report_versions", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "report_versions", "column_name": "report_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "version_no", "data_type": "integer", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "status", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "content", "data_type": "jsonb", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "content_hash", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "signed_by", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "created_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "report_versions", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "reports", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "reports", "column_name": "session_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "status", "data_type": "text", "is_nullable": "NO", "column_default": "'draft'::text"}
{"table_schema": "public", "table_name": "reports", "column_name": "content", "data_type": "jsonb", "is_nullable": "NO", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "reports", "column_name": "content_hash", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "finalized_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "finalized_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "signed_by", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "updated_by", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "reports", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "reports", "column_name": "updated_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "child_name", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "target_sound", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "position", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "level", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "total_attempts", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "correct_count", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "accuracy_percentage", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "audio_url", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "voice_note_url", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "transcript", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "prompt_level", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "soa_note", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "protocol", "data_type": "text", "is_nullable": "YES", "column_default": "'van_riper'::text"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "independent_count", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "prompted_count", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "target_position", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "error_breakdown", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'{\"omission\": 0, \"distortion\": 0, \"substitution\": 0}'::jsonb"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "notes", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "clinic_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "session_duration_sec", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "plan_item_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "domain_id", "data_type": "text", "is_nullable": "YES", "column_default": "'slp'::text"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "brand_id", "data_type": "text", "is_nullable": "YES", "column_default": "'inclusion'::text"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "weighted_score", "data_type": "integer", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "independent_pct", "data_type": "integer", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "mastery_met", "data_type": "boolean", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "mastery_criterion", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "actual_duration_sec", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "is_estimate", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "source", "data_type": "text", "is_nullable": "YES", "column_default": "'session'::text"}
{"table_schema": "public", "table_name": "session_logs", "column_name": "trials", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "counts", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "report_draft", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "report_final", "data_type": "jsonb", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "session_logs", "column_name": "signature", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "sessions", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": "gen_random_uuid()"}
{"table_schema": "public", "table_name": "sessions", "column_name": "child_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "sessions", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "sessions", "column_name": "phoneme", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "sessions", "column_name": "position", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "sessions", "column_name": "correct", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "sessions", "column_name": "attempts", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "sessions", "column_name": "accuracy", "data_type": "integer", "is_nullable": "YES", "column_default": "0"}
{"table_schema": "public", "table_name": "sessions", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "therapists", "column_name": "id", "data_type": "uuid", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "name", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "therapists", "column_name": "email", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "subscription_status", "data_type": "text", "is_nullable": "YES", "column_default": "'''trial'''::text"}
{"table_schema": "public", "table_name": "therapists", "column_name": "subscription_plan", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "subscription_expiry", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "trial_start", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "therapists", "column_name": "public_profile", "data_type": "jsonb", "is_nullable": "YES", "column_default": "'{}'::jsonb"}
{"table_schema": "public", "table_name": "therapists", "column_name": "is_public", "data_type": "boolean", "is_nullable": "YES", "column_default": "false"}
{"table_schema": "public", "table_name": "therapists", "column_name": "city", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "phone", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "trial_end", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "role", "data_type": "text", "is_nullable": "YES", "column_default": "'therapist'::text"}
{"table_schema": "public", "table_name": "therapists", "column_name": "clinic_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "clinic_code", "data_type": "text", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "clinic_admin_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "therapists", "column_name": "brand_id", "data_type": "text", "is_nullable": "YES", "column_default": "'inclusion'::text"}
{"table_schema": "public", "table_name": "voice_notes_metadata", "column_name": "path", "data_type": "text", "is_nullable": "NO", "column_default": null}
{"table_schema": "public", "table_name": "voice_notes_metadata", "column_name": "child_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "voice_notes_metadata", "column_name": "therapist_id", "data_type": "uuid", "is_nullable": "YES", "column_default": null}
{"table_schema": "public", "table_name": "voice_notes_metadata", "column_name": "created_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": "now()"}
{"table_schema": "public", "table_name": "voice_notes_metadata", "column_name": "expires_at", "data_type": "timestamp with time zone", "is_nullable": "YES", "column_default": null}

### 2) دوال public بتعريفها الكامل
-- 56 rows
{"function_name": "_clinical_content_hash", "args": "p_content jsonb", "definition": "CREATE OR REPLACE FUNCTION public._clinical_content_hash(p_content jsonb)\n RETURNS text\n LANGUAGE plpgsql\n STABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_schema text; v_hash text;\nbegin\n  v_schema := public._clinical_pgcrypto_schema('digest', 2);\n  if v_schema is null then\n    return md5(coalesce(p_content, 'null'::jsonb)::text);\n  end if;\n  execute format('select encode(%I.digest($1,''sha256''),''hex'')', v_schema)\n    into v_hash using coalesce(p_content, 'null'::jsonb)::text;\n  return v_hash;\nend;\n$function$\n"}
{"function_name": "_clinical_hash_pin", "args": "p_pin text, p_salt text", "definition": "CREATE OR REPLACE FUNCTION public._clinical_hash_pin(p_pin text, p_salt text)\n RETURNS text\n LANGUAGE plpgsql\n STABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_schema text; v_res text;\nbegin\n  if p_salt = 'md5' or p_salt is null then\n    return 'md5$' || md5(coalesce(p_pin, ''));\n  end if;\n  v_schema := public._clinical_pgcrypto_schema('crypt', 2);\n  if v_schema is null then\n    return 'md5$' || md5(coalesce(p_pin, ''));\n  end if;\n  execute format('select %I.crypt($1,$2)', v_schema) into v_res using coalesce(p_pin, ''), p_salt;\n  return v_res;\nend;\n$function$\n"}
{"function_name": "_clinical_is_hashed", "args": "p_value text", "definition": "CREATE OR REPLACE FUNCTION public._clinical_is_hashed(p_value text)\n RETURNS boolean\n LANGUAGE sql\n IMMUTABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$ select p_value is not null and (left(p_value,2) = '$2' or left(p_value,4) = 'md5$'); $function$\n"}
{"function_name": "_clinical_pgcrypto_schema", "args": "p_func text, p_nargs integer", "definition": "CREATE OR REPLACE FUNCTION public._clinical_pgcrypto_schema(p_func text, p_nargs integer)\n RETURNS text\n LANGUAGE plpgsql\n STABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_schema text;\nbegin\n  select n.nspname into v_schema\n  from pg_proc pr\n  join pg_namespace n on n.oid = pr.pronamespace\n  where pr.proname = p_func and pr.pronargs = p_nargs\n  order by (n.nspname = 'extensions') desc, (n.nspname = 'public') desc, n.nspname\n  limit 1;\n  return v_schema;\nend;\n$function$\n"}
{"function_name": "_clinical_pin_ok", "args": "p_pin text, p_stored text", "definition": "CREATE OR REPLACE FUNCTION public._clinical_pin_ok(p_pin text, p_stored text)\n RETURNS boolean\n LANGUAGE plpgsql\n STABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_schema text; v_res boolean;\nbegin\n  if p_stored is null then return false; end if;\n  if left(p_stored, 4) = 'md5$' then\n    return md5(coalesce(p_pin, '')) = substr(p_stored, 5);\n  end if;\n  v_schema := public._clinical_pgcrypto_schema('crypt', 2);\n  if v_schema is null then\n    return md5(coalesce(p_pin, '')) = p_stored;\n  end if;\n  execute format('select (%I.crypt($1,$2) = $2)', v_schema) into v_res\n    using coalesce(p_pin, ''), p_stored;\n  return coalesce(v_res, false);\nend;\n$function$\n"}
{"function_name": "_clinical_pin_salt", "args": "", "definition": "CREATE OR REPLACE FUNCTION public._clinical_pin_salt()\n RETURNS text\n LANGUAGE plpgsql\n STABLE\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_schema text; v_res text;\nbegin\n  v_schema := public._clinical_pgcrypto_schema('gen_salt', 1);\n  if v_schema is null then return 'md5'; end if;\n  execute format('select %I.gen_salt($1)', v_schema) into v_res using 'bf';\n  return v_res;\nend;\n$function$\n"}
{"function_name": "_redact_sensitive", "args": "v jsonb", "definition": "CREATE OR REPLACE FUNCTION public._redact_sensitive(v jsonb)\n RETURNS jsonb\n LANGUAGE plpgsql\nAS $function$\r\nDECLARE\r\n  sensitive text[] := ARRAY['parent_token', 'parent_pin', 'parent_token_hash'];\r\n  k text;\r\n  result jsonb := v;\r\nBEGIN\r\n  FOREACH k IN ARRAY sensitive LOOP\r\n    IF result ? k THEN\r\n      result := jsonb_set(result, ARRAY[k], '\"***\"'::jsonb);\r\n    END IF;\r\n  END LOOP;\r\n  RETURN result;\r\nEND;\r\n$function$\n"}
{"function_name": "ais_parent_get", "args": "p_child_token text, p_pin text", "definition": "CREATE OR REPLACE FUNCTION public.ais_parent_get(p_child_token text, p_pin text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_child uuid; v_hash text; v_plain text;\n  v_fail int := 0; v_lock timestamptz; v_out jsonb;\nbegin\n  select id, parent_pin_hash, parent_pin into v_child, v_hash, v_plain\n    from public.children where parent_token = p_child_token limit 1;\n  if v_child is null then\n    return jsonb_build_object('status','not_found','assessments','[]'::jsonb);\n  end if;\n\n  -- نفس عدّاد المحاولات ونفس القفل اللي بيستخدمهم parent_portal_get\n  select failed_count, locked_until into v_fail, v_lock\n    from public.parent_pin_attempts where child_id = v_child;\n  if not found then\n    insert into public.parent_pin_attempts(child_id, failed_count) values (v_child, 0);\n    v_fail := 0; v_lock := null;\n  end if;\n\n  if v_lock is not null and v_lock > now() then\n    return jsonb_build_object('status','locked','assessments','[]'::jsonb,'locked_until',v_lock);\n  end if;\n\n  if v_hash is not null and btrim(v_hash) <> '' then\n    if p_pin is null or btrim(p_pin) = '' then\n      return jsonb_build_object('status','pin_required','assessments','[]'::jsonb);\n    end if;\n    if not public._clinical_pin_ok(p_pin, v_hash) then\n      v_fail := v_fail + 1;\n      if v_fail >= 5 then\n        update public.parent_pin_attempts\n           set failed_count = v_fail, locked_until = now() + interval '15 minutes'\n         where child_id = v_child;\n        return jsonb_build_object('status','locked','assessments','[]'::jsonb,\n                                  'locked_until', now() + interval '15 minutes');\n      end if;\n      update public.parent_pin_attempts set failed_count = v_fail where child_id = v_child;\n      return jsonb_build_object('status','bad_pin','assessments','[]'::jsonb,'attempts_left',5 - v_fail);\n    end if;\n  elsif v_plain is not null and btrim(v_plain) <> '' then\n    if p_pin is null or btrim(p_pin) = '' then\n      return jsonb_build_object('status','pin_required','assessments','[]'::jsonb);\n    end if;\n    if p_pin is distinct from v_plain then\n      v_fail := v_fail + 1;\n      if v_fail >= 5 then\n        update public.parent_pin_attempts\n           set failed_count = v_fail, locked_until = now() + interval '15 minutes'\n         where child_id = v_child;\n        return jsonb_build_object('status','locked','assessments','[]'::jsonb,\n                                  'locked_until', now() + interval '15 minutes');\n      end if;\n      update public.parent_pin_attempts set failed_count = v_fail where child_id = v_child;\n      return jsonb_build_object('status','bad_pin','assessments','[]'::jsonb,'attempts_left',5 - v_fail);\n    end if;\n  end if;\n  -- لو الطفل مالوش PIN خالص: الرابط لوحده كافي (نفس سلوك parent_portal_get)\n\n  update public.parent_pin_attempts\n     set failed_count = 0, locked_until = null where child_id = v_child;\n\n  select coalesce(jsonb_agg(to_jsonb(a)), '[]'::jsonb)\n    into v_out\n    from (select id, period_start, period_end, status, assent, answers, scores,\n                 informants, settings, created_at\n            from public.ais_assessments\n           where child_id = v_child\n           order by period_start desc limit 12) a;\n\n  return jsonb_build_object('status','ok','assessments',v_out);\nend;\n$function$\n"}
{"function_name": "app_clinic_id", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.app_clinic_id()\n RETURNS text\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$ select t.clinic_id::text from public.therapists t where t.id = auth.uid() $function$\n"}
{"function_name": "app_is_super_admin", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.app_is_super_admin()\n RETURNS boolean\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$ select coalesce((select t.role::text = 'super_admin' from public.therapists t where t.id = auth.uid()), false) $function$\n"}
{"function_name": "app_role", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.app_role()\n RETURNS text\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$ select t.role::text from public.therapists t where t.id = auth.uid() $function$\n"}
{"function_name": "approve_payment_request", "args": "p_request_id uuid, p_plan text", "definition": "CREATE OR REPLACE FUNCTION public.approve_payment_request(p_request_id uuid, p_plan text)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_therapist uuid;\n  v_status    text;\n  v_amount    numeric(10,2);\n  v_attr      public.referral_attributions%rowtype;\n  v_partner   public.partners%rowtype;\n  v_gross     numeric(10,2);\n  v_disc      numeric(5,2);\n  v_net       numeric(10,2);\n  v_comm_pct  numeric(5,2);\n  v_comm      numeric(10,2);\n  v_paid_once boolean;\nbegin\n  if not public.is_current_user_admin() then raise exception 'Not authorized'; end if;\n  if p_plan not in ('starter','pro','clinic') then raise exception 'Invalid plan'; end if;\n\n  select therapist_id, status, amount into v_therapist, v_status, v_amount\n  from public.payment_requests where id = p_request_id;\n  if v_therapist is null then raise exception 'Request not found'; end if;\n  if v_status <> 'pending' then return; end if;  -- idempotent: العمولة ما تتكررش\n\n  update public.payment_requests set status='approved', processed_at=now()\n   where id=p_request_id and status='pending';\n\n  update public.therapists\n     set subscription_status='active', subscription_plan=p_plan,\n         subscription_expiry=now() + interval '1 month'\n   where id=v_therapist;\n\n  -- العمولة من الإسناد المثبّت مش من كود بيبعته العميل\n  select * into v_attr from public.referral_attributions where therapist_id = v_therapist;\n  if not found then return; end if;\n\n  select * into v_partner from public.partners where code = v_attr.code and active = true;\n  if not found then return; end if;\n\n  v_gross    := round(coalesce(v_amount,0)::numeric, 2);\n  v_disc     := v_partner.student_discount_pct;\n  v_net      := round(v_gross * (1 - v_disc/100), 2);\n  v_comm_pct := v_partner.commission_pct;\n  -- القرار المعتمد: النسبة من الإجمالي قبل الخصم (gross)\n  v_comm     := round(v_gross * v_comm_pct / 100, 2);\n\n  if v_partner.commission_mode = 'once' then\n    select exists(\n      select 1 from public.partner_payouts\n      where partner_code=v_partner.code and therapist_id=v_therapist\n    ) into v_paid_once;\n    if v_paid_once then return; end if;\n  end if;\n\n  insert into public.partner_payouts(\n    partner_code, therapist_id, payment_request_id, gross_amount, discount_pct,\n    net_amount, commission_pct, commission_amount, commission_mode)\n  values (\n    v_partner.code, v_therapist, p_request_id, v_gross, v_disc,\n    v_net, v_comm_pct, v_comm, v_partner.commission_mode);\n\n  update public.payment_requests\n     set referral_code=v_partner.code, discount_pct=v_disc, net_amount=v_net\n   where id=p_request_id;\nend;\n$function$\n"}
{"function_name": "audit_clinical_changes", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.audit_clinical_changes()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_before jsonb; v_after jsonb; v_row text;\nbegin\n  if tg_op = 'DELETE' then v_row := old.id::text; else v_row := new.id::text; end if;\n  if tg_op in ('UPDATE','DELETE') then v_before := public._redact_sensitive(to_jsonb(old)); end if;\n  if tg_op in ('INSERT','UPDATE') then v_after := public._redact_sensitive(to_jsonb(new)); end if;\n  insert into public.clinical_audit_log(actor, action, table_name, row_id, before_data, after_data, reason)\n  values (auth.uid(), tg_op, tg_table_name, v_row, v_before, v_after,\n          coalesce(current_setting('rafeeq.audit_reason', true), tg_op));\n  if tg_op = 'DELETE' then return old; end if;\n  return new;\nend;\n$function$\n"}
{"function_name": "audit_log_event", "args": "p_child_id uuid, p_action text, p_detail text", "definition": "CREATE OR REPLACE FUNCTION public.audit_log_event(p_child_id uuid, p_action text, p_detail text DEFAULT NULL::text)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\nbegin\r\n  if not exists (\r\n    select 1 from public.children c\r\n    where c.id = p_child_id\r\n      and (c.therapist_id = auth.uid() or public.is_current_user_admin())\r\n  ) then raise exception 'not authorized'; end if;\r\n  insert into public.audit_log(child_id, actor, action, detail)\r\n  values (p_child_id, auth.uid(), p_action, p_detail);\r\nend; $function$\n"}
{"function_name": "claim_invitation", "args": "p_code text", "definition": "CREATE OR REPLACE FUNCTION public.claim_invitation(p_code text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_inv public.invitations%rowtype;\n  v_email text; v_clinic_name text; v_role text;\n  v_op text := md5(random()::text || clock_timestamp()::text);\nbegin\n  if auth.uid() is null then\n    return jsonb_build_object('success',false,'error','Login required');\n  end if;\n\n  select * into v_inv\n  from public.invitations\n  where upper(btrim(coalesce(code,''))) = upper(btrim(coalesce(p_code,'')))\n    and coalesce(used, false) = false\n  for update;\n  if not found then\n    return jsonb_build_object('success',false,'error','Invalid or already used invitation');\n  end if;\n\n  select email into v_email from public.therapists where id = auth.uid();\n  if v_inv.email is not null and btrim(v_inv.email) <> ''\n     and lower(btrim(v_inv.email)) <> lower(btrim(coalesce(v_email,''))) then\n    return jsonb_build_object('success',false,'error','Invitation email mismatch');\n  end if;\n\n  v_role := case when v_inv.role in ('clinic_admin','therapist') then v_inv.role else 'therapist' end;\n\n  begin\n    insert into public.clinical_trusted_ops(op_id, actor) values (v_op, auth.uid());\n    perform set_config('rafeeq.trusted_op', v_op, true);\n    update public.therapists set clinic_id = v_inv.clinic_id, role = v_role where id = auth.uid();\n    update public.invitations set used = true where code = v_inv.code;\n    perform set_config('rafeeq.trusted_op', '', true);\n    delete from public.clinical_trusted_ops where op_id = v_op;\n  exception when others then\n    perform set_config('rafeeq.trusted_op', '', true);\n    delete from public.clinical_trusted_ops where op_id = v_op;\n    raise;\n  end;\n\n  select name into v_clinic_name from public.clinics where id = v_inv.clinic_id;\n  return jsonb_build_object(\n    'success', true,\n    'role', v_role,\n    'clinic_name', coalesce(v_clinic_name,''),\n    'clinic_id', v_inv.clinic_id\n  );\nend;\n$function$\n"}
{"function_name": "create_clinic_invite", "args": "p_email text, p_role text", "definition": "CREATE OR REPLACE FUNCTION public.create_clinic_invite(p_email text, p_role text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_role text; v_clinic uuid; v_is_admin boolean; v_inv_role text; v_code text;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  select role, clinic_id, is_admin into v_role, v_clinic, v_is_admin\n  from public.get_my_access();\n  if coalesce(v_role,'') not in ('clinic_admin','super_admin','admin') then\n    raise exception 'Not authorized to create invitations';\n  end if;\n\n  -- منع دور admin عام من حساب عيادة: الأدوار المسموحة في الدعوة محدودة\n  v_inv_role := lower(btrim(coalesce(p_role,'')));\n  if v_inv_role not in ('therapist','clinic_admin') then\n    raise exception 'Invalid role. Allowed: therapist, clinic_admin (global admin is not inviteable)';\n  end if;\n  if v_clinic is null then\n    raise exception 'Your account has no clinic_id';\n  end if;\n\n  insert into public.invitations (clinic_id, role, email, created_by)\n  values (v_clinic, v_inv_role, nullif(btrim(coalesce(p_email,'')), ''), auth.uid())\n  returning code into v_code;\n\n  return jsonb_build_object(\n    'success', true, 'code', v_code, 'role', v_inv_role,\n    'clinic_id', v_clinic, 'url', 'join.html?code=' || v_code\n  );\nend;\n$function$\n"}
{"function_name": "current_admin_clinic", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.current_admin_clinic()\n RETURNS uuid\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$ select (select clinic_id from public.get_my_access() where role = 'clinic_admin'); $function$\n"}
{"function_name": "delete_voice_note", "args": "p_path text", "definition": "CREATE OR REPLACE FUNCTION public.delete_voice_note(p_path text)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare m public.voice_notes_metadata%rowtype; v_parts text[];\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  select * into m from public.voice_notes_metadata where path = p_path;\n  if not found then raise exception 'Voice note not registered'; end if;\n  v_parts := storage.foldername(p_path);\n  if coalesce(v_parts[1],'') <> auth.uid()::text and not public.is_current_user_admin() then\n    raise exception 'Not your voice note';\n  end if;\n  delete from public.voice_notes_metadata where path = p_path;\n  delete from storage.objects where bucket_id = 'voice_notes' and name = p_path;\nend;\n$function$\n"}
{"function_name": "enforce_child_owner", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.enforce_child_owner()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_owner uuid; v_clinic uuid; v_role text;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  select role into v_role from public.therapists where id = auth.uid();\n\n  if new.therapist_id is distinct from auth.uid()\n     and coalesce(v_role, '') not in ('super_admin','admin','clinic_admin') then\n    raise exception 'therapist_id must be the current user';\n  end if;\n\n  if new.child_id is not null then\n    select therapist_id, clinic_id into v_owner, v_clinic\n    from public.children where id = new.child_id;\n    if not found then raise exception 'Unknown child_id'; end if;\n    if v_owner is distinct from auth.uid()\n       and coalesce(v_role, '') = 'therapist' then\n      raise exception 'Child does not belong to this therapist';\n    end if;\n    if coalesce(v_role, '') = 'clinic_admin'\n       and public.current_admin_clinic() is not null\n       and v_owner is not null\n       and not exists (\n         select 1 from public.therapists t\n         where t.id = v_owner and t.clinic_id = public.current_admin_clinic()\n       ) then\n      raise exception 'Child does not belong to your clinic';\n    end if;\n    if new.clinic_id is null then\n      new.clinic_id := v_clinic;\n    elsif v_clinic is not null and new.clinic_id <> v_clinic then\n      raise exception 'clinic_id must match the child clinic_id';\n    end if;\n  end if;\n  return new;\nend;\n$function$\n"}
{"function_name": "enforce_report_final", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.enforce_report_final()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\nbegin\n  if old.status = 'final' then\n    raise exception 'Final report is immutable';\n  end if;\n  if tg_op = 'DELETE' then return old; end if;\n  return new;\nend;\n$function$\n"}
{"function_name": "finalize_report", "args": "p_session_id uuid, p_signature text", "definition": "CREATE OR REPLACE FUNCTION public.finalize_report(p_session_id uuid, p_signature text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  s public.session_logs%rowtype; r public.reports%rowtype;\n  v_hash text; v_no int; v jsonb;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  if p_signature is null or btrim(p_signature) = '' then\n    raise exception 'A signature is required to finalize a report';\n  end if;\n  select * into s from public.session_logs where id = p_session_id;\n  if not found then raise exception 'Session not found'; end if;\n  if s.therapist_id is distinct from auth.uid() and not public.is_current_user_admin() then\n    raise exception 'Session belongs to another therapist';\n  end if;\n  select * into r from public.reports where session_id = p_session_id;\n  if not found then raise exception 'Draft report not found — call save_report_draft first'; end if;\n  if r.status = 'final' then\n    select to_jsonb(x) into v from public.reports x where id = r.id;\n    return v; -- idempotent\n  end if;\n\n  v_hash := public._clinical_content_hash(r.content);\n  select coalesce(max(version_no), 0) + 1 into v_no\n  from public.report_versions where report_id = r.id;\n\n  insert into public.report_versions(report_id, version_no, status, content, content_hash, signed_by, created_by)\n  values (r.id, v_no, 'final', r.content, v_hash, p_signature, auth.uid());\n\n  update public.reports\n     set status = 'final', content_hash = v_hash, finalized_at = now(),\n         finalized_by = auth.uid(), signed_by = p_signature, updated_by = auth.uid(),\n         updated_at = now()\n   where id = r.id\n  returning to_jsonb(reports.*) into v;\n  return v;\nend;\n$function$\n"}
{"function_name": "gen_invite_code", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.gen_invite_code()\n RETURNS text\n LANGUAGE sql\nAS $function$ SELECT upper(substring(md5(random()::text) from 1 for 8)) $function$\n"}
{"function_name": "get_invitation_info", "args": "p_code text", "definition": "CREATE OR REPLACE FUNCTION public.get_invitation_info(p_code text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\ndeclare r record;\r\nbegin\r\n  if p_code is null or length(trim(p_code)) < 4 or length(p_code) > 60 then\r\n    return jsonb_build_object('found', false);\r\n  end if;\r\n  select i.role::text as role, i.email, c.name as clinic_name\r\n    into r\r\n    from public.invitations i\r\n    left join public.clinics c on c.id::text = i.clinic_id::text\r\n   where upper(i.code::text) = upper(trim(p_code)) and i.used = false\r\n   limit 1;\r\n  if not found then\r\n    return jsonb_build_object('found', false);\r\n  end if;\r\n  return jsonb_build_object('found', true, 'role', r.role, 'email', r.email, 'clinic_name', r.clinic_name);\r\nend $function$\n"}
{"function_name": "get_invitation_public", "args": "p_code text", "definition": "CREATE OR REPLACE FUNCTION public.get_invitation_public(p_code text)\n RETURNS TABLE(clinic_name text, role text, email text)\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\r\n  select c.name, i.role, i.email\r\n  from public.invitations i\r\n  join public.clinics c on c.id = i.clinic_id\r\n  where i.code = upper(p_code) and i.used = false\r\n  limit 1;\r\n$function$\n"}
{"function_name": "get_my_access", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.get_my_access()\n RETURNS TABLE(role text, clinic_id uuid, is_admin boolean)\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\r\n  select t.role, t.clinic_id, (t.role = 'super_admin')\r\n  from public.therapists t\r\n  where t.id = auth.uid();\r\n$function$\n"}
{"function_name": "get_my_clinic_id", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.get_my_clinic_id()\n RETURNS uuid\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\n  SELECT clinic_id FROM therapists WHERE id = auth.uid();\r\n$function$\n"}
{"function_name": "get_my_home_brand", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.get_my_home_brand()\n RETURNS text\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$ select coalesce((select brand_id from public.therapists where id = auth.uid()), 'inclusion'); $function$\n"}
{"function_name": "get_my_role", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.get_my_role()\n RETURNS text\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\n  SELECT COALESCE((SELECT role FROM therapists WHERE id = auth.uid()), 'anon');\r\n$function$\n"}
{"function_name": "get_partner_public", "args": "p_code text", "definition": "CREATE OR REPLACE FUNCTION public.get_partner_public(p_code text)\n RETURNS TABLE(code text, name_ar text, discount_pct numeric, active boolean)\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\n  select p.code, p.name_ar, p.student_discount_pct, p.active\n  from public.partners p\n  where upper(p.code) = upper(trim(coalesce(p_code,'')))\n    and p.active = true;\n$function$\n"}
{"function_name": "get_receipt_url", "args": "p_path text", "definition": "CREATE OR REPLACE FUNCTION public.get_receipt_url(p_path text)\n RETURNS text\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_parts text[]; v_url text; v_admin boolean;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  if p_path is null or btrim(p_path) = '' then\n    raise exception 'Receipt path is required';\n  end if;\n\n  -- منع أي محاولة traversal/تلاعب بالمسار قبل أي استخدام له\n  if left(p_path,1) = '/' or p_path like '%\\%'\n     or p_path ~ '(^|/)\\.\\.(/|$)'\n     or p_path ~* '%2e%2e%' or p_path ~* '%2f%'\n     or position(chr(0) in p_path) > 0 then\n    raise exception 'Invalid receipt path';\n  end if;\n\n  v_parts := storage.foldername(p_path);\n  v_admin := public.is_current_user_admin();\n  if not v_admin and coalesce(v_parts[1],'') <> auth.uid()::text then\n    raise exception 'Not your receipt';\n  end if;\n  -- الأدمن أيضاً ملتزم بصيغة uid/file ولا يمكنه تمرير مسار خارج bucket\n  if array_length(v_parts, 1) is null or array_length(v_parts, 1) < 1\n     or coalesce(v_parts[1],'') = '' then\n    raise exception 'Invalid receipt path';\n  end if;\n  if not exists (\n    select 1 from storage.objects\n    where bucket_id = 'receipts' and name = p_path\n  ) then\n    raise exception 'Receipt not found';\n  end if;\n\n  if not exists (\n    select 1 from pg_proc pr join pg_namespace n on n.oid = pr.pronamespace\n    where n.nspname = 'storage' and pr.proname = 'create_signed_url'\n  ) then\n    raise exception 'create_signed_url غير متاح في هذا المشروع — استخدم supabase.storage.from(''receipts'').createSignedUrl(path, 60) من العميل';\n  end if;\n  begin\n    execute 'select storage.create_signed_url($1,$2,$3)' into v_url\n      using 'receipts', p_path, 60;\n  exception when others then\n    raise exception 'تعذر إنشاء رابط موقّع من SQL — استخدم createSignedUrl(path, 60) من العميل: %', sqlerrm;\n  end;\n  return v_url;\nend;\n$function$\n"}
{"function_name": "get_voice_notes", "args": "p_child_id uuid", "definition": "CREATE OR REPLACE FUNCTION public.get_voice_notes(p_child_id uuid)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare c public.children%rowtype; v jsonb;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  select * into c from public.children where id = p_child_id;\n  if not found then raise exception 'Child not found'; end if;\n  if c.therapist_id is distinct from auth.uid()\n     and not public.is_current_user_admin()\n     and not (public.current_admin_clinic() is not null and c.clinic_id = public.current_admin_clinic()) then\n    raise exception 'Child belongs to another therapist';\n  end if;\n\n  select coalesce(jsonb_agg(jsonb_build_object(\n      'path', m.path, 'created_at', m.created_at, 'expires_at', m.expires_at\n    ) order by m.created_at desc), '[]'::jsonb)\n  into v\n  from public.voice_notes_metadata m\n  where m.child_id = p_child_id\n    and (m.therapist_id = auth.uid() or public.is_current_user_admin());\n\n  return v;\nend;\n$function$\n"}
{"function_name": "handle_new_user", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.handle_new_user()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\nAS $function$\r\nBEGIN\r\n  INSERT INTO public.therapists (\r\n    id, email, name, subscription_status, trial_start, trial_end\r\n  )\r\n  VALUES (\r\n    NEW.id,\r\n    NEW.email,\r\n    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),\r\n    'trial',\r\n    NOW(),\r\n    NOW() + INTERVAL '14 days'\r\n  )\r\n  ON CONFLICT (id) DO NOTHING;\r\n  RETURN NEW;\r\nEND;\r\n$function$\n"}
{"function_name": "hash_parent_pin_on_write", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.hash_parent_pin_on_write()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\nbegin\n  if new.parent_pin_hash is null\n     and new.parent_pin is not null\n     and btrim(new.parent_pin) <> ''\n     and not public._clinical_is_hashed(new.parent_pin) then\n    new.parent_pin_hash := public._clinical_hash_pin(new.parent_pin, public._clinical_pin_salt());\n  end if;\n  -- لا يُخزَّن PIN صريح ever؛ إن كان العمود NOT NULL نضع قيمة غير حساسة\n  if new.parent_pin is not null and not public._clinical_is_hashed(new.parent_pin) then\n    if exists (\n      select 1 from information_schema.columns\n      where table_schema = 'public' and table_name = 'children'\n        and column_name = 'parent_pin' and is_nullable = 'YES'\n    ) then\n      new.parent_pin := null;\n    else\n      new.parent_pin := '[hashed]';\n    end if;\n  end if;\n  return new;\nend;\n$function$\n"}
{"function_name": "is_clinic_admin", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.is_clinic_admin()\n RETURNS boolean\n LANGUAGE sql\n STABLE SECURITY DEFINER\nAS $function$ SELECT COALESCE((SELECT role = 'clinic_admin' FROM therapists WHERE id = auth.uid()), false) $function$\n"}
{"function_name": "is_current_user_admin", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.is_current_user_admin()\n RETURNS boolean\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$ select coalesce((select is_admin from public.get_my_access()), false); $function$\n"}
{"function_name": "is_super_admin", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.is_super_admin()\n RETURNS boolean\n LANGUAGE sql\n STABLE SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\n  SELECT EXISTS (SELECT 1 FROM therapists WHERE id = auth.uid() AND role = 'super_admin');\r\n$function$\n"}
{"function_name": "my_clinic_id", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.my_clinic_id()\n RETURNS uuid\n LANGUAGE sql\n STABLE SECURITY DEFINER\nAS $function$ SELECT clinic_id FROM therapists WHERE id = auth.uid() $function$\n"}
{"function_name": "my_role", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.my_role()\n RETURNS text\n LANGUAGE sql\n STABLE SECURITY DEFINER\nAS $function$ SELECT COALESCE(role, 'therapist') FROM therapists WHERE id = auth.uid() $function$\n"}
{"function_name": "parent_pin_reset", "args": "p_child_id uuid", "definition": "CREATE OR REPLACE FUNCTION public.parent_pin_reset(p_child_id uuid)\n RETURNS text\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'extensions'\nAS $function$\ndeclare\n  v_pin   text;\n  v_owner uuid;\nbegin\n  if auth.uid() is null then\n    raise exception 'not_authenticated';\n  end if;\n\n  select c.therapist_id into v_owner from public.children c where c.id = p_child_id;\n  if v_owner is null then\n    raise exception 'child_not_found';\n  end if;\n  if v_owner is distinct from auth.uid() then\n    raise exception 'not_allowed';\n  end if;\n\n  v_pin := (100000 + floor(random() * 900000))::int::text;\n\n  update public.children\n     set parent_pin      = v_pin,\n         parent_pin_hash = public._clinical_hash_pin(v_pin, public._clinical_pin_salt())\n   where id = p_child_id;\n\n  return v_pin;\nend $function$\n"}
{"function_name": "parent_pin_verify", "args": "p_child_token text, p_pin text", "definition": "CREATE OR REPLACE FUNCTION public.parent_pin_verify(p_child_token text, p_pin text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'extensions'\nAS $function$\ndeclare\n  c public.children%rowtype;\nbegin\n  if p_child_token is null or btrim(p_child_token) = '' then\n    return jsonb_build_object('status', 'not_found');\n  end if;\n  if p_pin is null or btrim(p_pin) = '' then\n    return jsonb_build_object('status', 'pin_required');\n  end if;\n\n  select * into c\n    from public.children\n   where parent_token = p_child_token\n   limit 1;\n\n  if not found then\n    return jsonb_build_object('status', 'not_found');\n  end if;\n\n  if c.parent_pin_hash is not null then\n    if crypt(p_pin, c.parent_pin_hash) = c.parent_pin_hash then\n      return jsonb_build_object('status', 'ok', 'child_id', c.id);\n    end if;\n    return jsonb_build_object('status', 'bad_pin');\n  end if;\n\n  if c.parent_pin is not null and p_pin = c.parent_pin then\n    return jsonb_build_object('status', 'ok', 'child_id', c.id);\n  end if;\n\n  return jsonb_build_object('status', 'bad_pin');\nend $function$\n"}
{"function_name": "parent_portal_get", "args": "p_child_token text, p_pin text", "definition": "CREATE OR REPLACE FUNCTION public.parent_portal_get(p_child_token text, p_pin text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  c public.children%rowtype;\n  v_fail int := 0; v_lock timestamptz; v_stored text; v_ok boolean := false;\n  v_child jsonb; v_sessions jsonb;\nbegin\n  select * into c from public.children\n  where parent_token = p_child_token\n  limit 1;\n  if not found then\n    return jsonb_build_object('status','not_found','child',null,'sessions','[]'::jsonb);\n  end if;\n\n  select failed_count, locked_until into v_fail, v_lock\n  from public.parent_pin_attempts where child_id = c.id;\n  if not found then\n    insert into public.parent_pin_attempts(child_id, failed_count) values (c.id, 0);\n    v_fail := 0; v_lock := null;\n  end if;\n\n  if v_lock is not null and v_lock > now() then\n    return jsonb_build_object('status','locked','child',null,'sessions','[]'::jsonb,\n                              'locked_until', v_lock);\n  end if;\n\n  v_stored := coalesce(c.parent_pin_hash,\n    case when public._clinical_is_hashed(c.parent_pin) then c.parent_pin else null end);\n\n  if v_stored is not null then\n    if p_pin is null or btrim(p_pin) = '' then\n      return jsonb_build_object('status','pin_required','child',null,'sessions','[]'::jsonb);\n    end if;\n    v_ok := public._clinical_pin_ok(p_pin, v_stored);\n  elsif c.parent_pin is not null and btrim(c.parent_pin) <> '' then\n    -- صف قديم لم تهاجر تجزئته بعد\n    if p_pin is null or btrim(p_pin) = '' then\n      return jsonb_build_object('status','pin_required','child',null,'sessions','[]'::jsonb);\n    end if;\n    v_ok := (c.parent_pin = p_pin);\n  else\n    v_ok := true; -- طفل بدون PIN: الرابط وحده كافٍ\n  end if;\n\n  if not v_ok then\n    v_fail := v_fail + 1;\n    if v_fail >= 5 then\n      update public.parent_pin_attempts\n         set failed_count = v_fail, locked_until = now() + interval '15 minutes'\n       where child_id = c.id;\n      return jsonb_build_object('status','locked','child',null,'sessions','[]'::jsonb,\n                                'locked_until', now() + interval '15 minutes');\n    end if;\n    update public.parent_pin_attempts set failed_count = v_fail where child_id = c.id;\n    return jsonb_build_object('status','bad_pin','child',null,'sessions','[]'::jsonb,\n                              'attempts_left', 5 - v_fail);\n  end if;\n\n  update public.parent_pin_attempts\n     set failed_count = 0, locked_until = null where child_id = c.id;\n\n  -- لا نُرجع parent_pin ولا parent_pin_hash ولا parent_token\n  v_child := to_jsonb(c) - 'parent_pin' - 'parent_pin_hash' - 'parent_token' - 'parent_token_hash';\n\n  select coalesce(jsonb_agg(jsonb_build_object(\n      'id', x.id, 'child_id', x.child_id,\n      'target_sound', x.target_sound, 'target_position', x.target_position,\n      'position', x.position, 'total_attempts', x.total_attempts,\n      'independent_count', x.independent_count, 'prompted_count', x.prompted_count,\n      'accuracy_percentage', x.accuracy_percentage, 'weighted_score', x.weighted_score,\n      'independent_pct', x.independent_pct, 'mastery_met', x.mastery_met,\n      'created_at', x.created_at, 'notes', x.notes\n    ) order by x.created_at desc), '[]'::jsonb)\n  into v_sessions\n  from (\n    select * from public.session_logs\n    where child_id = c.id order by created_at desc limit 100\n  ) x;\n\n  return jsonb_build_object('status','ok','child',v_child,'sessions',v_sessions);\nend;\n$function$\n"}
{"function_name": "partner_dashboard", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.partner_dashboard()\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v jsonb;\nbegin\n  if not public.is_current_user_admin() then raise exception 'Not authorized'; end if;\n\n  select jsonb_build_object(\n    'partners', coalesce((\n      select jsonb_agg(jsonb_build_object(\n        'code', p.code, 'name', p.name_ar, 'mode', p.commission_mode,\n        'discount', p.student_discount_pct, 'commission', p.commission_pct,\n        'active', p.active, 'token', p.report_token,\n        'signups', (select count(*) from public.referral_attributions a where a.code=p.code),\n        'payouts', (select count(*) from public.partner_payouts x where x.partner_code=p.code),\n        'total_commission', coalesce((select sum(x.commission_amount) from public.partner_payouts x where x.partner_code=p.code),0),\n        'total_gross', coalesce((select sum(x.gross_amount) from public.partner_payouts x where x.partner_code=p.code),0)\n      ) order by p.code)\n      from public.partners p\n    ),'[]'::jsonb),\n    'recent', coalesce((\n      select jsonb_agg(jsonb_build_object(\n        'code', x.partner_code, 'gross', x.gross_amount, 'discount', x.discount_pct,\n        'net', x.net_amount, 'commission', x.commission_amount, 'created_at', x.created_at\n      ) order by x.created_at desc)\n      from (select * from public.partner_payouts order by created_at desc limit 20) x\n    ),'[]'::jsonb),\n    'unattributed', (\n      select count(*) from public.payment_requests pr\n      where pr.status='approved'\n        and not exists (select 1 from public.referral_attributions a where a.therapist_id=pr.therapist_id)\n    )\n  ) into v;\n  return v;\nend;\n$function$\n"}
{"function_name": "partner_report", "args": "p_token text", "definition": "CREATE OR REPLACE FUNCTION public.partner_report(p_token text)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_partner public.partners%rowtype; v jsonb;\nbegin\n  select * into v_partner from public.partners\n  where report_token = p_token and active = true;\n  if not found then raise exception 'Invalid report link'; end if;\n\n  select jsonb_build_object(\n    'partner', v_partner.name_ar,\n    'signups', (select count(*) from public.referral_attributions a where a.code=v_partner.code),\n    'payouts', (select count(*) from public.partner_payouts x where x.partner_code=v_partner.code),\n    'total_gross', coalesce((select sum(gross_amount) from public.partner_payouts where partner_code=v_partner.code),0),\n    'total_commission', coalesce((select sum(commission_amount) from public.partner_payouts where partner_code=v_partner.code),0),\n    'rows', coalesce((\n      select jsonb_agg(jsonb_build_object(\n        'date', to_char(created_at at time zone 'Africa/Cairo','YYYY-MM-DD'),\n        'gross', gross_amount, 'discount', discount_pct,\n        'net', net_amount, 'commission', commission_amount\n      ) order by created_at desc)\n      from (select * from public.partner_payouts where partner_code=v_partner.code order by created_at desc limit 50) x\n    ),'[]'::jsonb)\n  ) into v;\n  return v;\nend;\n$function$\n"}
{"function_name": "protect_therapist_columns", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.protect_therapist_columns()\n RETURNS trigger\n LANGUAGE plpgsql\nAS $function$\r\nbegin\r\n  if current_user in ('authenticated', 'anon') and not public.app_is_super_admin() then\r\n    if tg_op = 'INSERT' then\r\n      new.role := 'therapist';\r\n      new.clinic_id := null;\r\n      new.clinic_admin_id := null;\r\n      new.subscription_status := 'trial';\r\n      new.subscription_plan := null;\r\n      new.subscription_expiry := null;\r\n    else\r\n      new.id := old.id;\r\n      new.email := old.email;\r\n      new.role := old.role;\r\n      new.clinic_id := old.clinic_id;\r\n      new.clinic_admin_id := old.clinic_admin_id;\r\n      new.subscription_status := old.subscription_status;\r\n      new.subscription_plan := old.subscription_plan;\r\n      new.subscription_expiry := old.subscription_expiry;\r\n      new.trial_start := old.trial_start;\r\n      new.trial_end := old.trial_end;\r\n    end if;\r\n  end if;\r\n  return new;\r\nend $function$\n"}
{"function_name": "protect_therapist_privileged_fields", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.protect_therapist_privileged_fields()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_trusted text := current_setting('rafeeq.trusted_op', true);\nbegin\n  if v_trusted is not null and v_trusted <> ''\n     and exists (\n       select 1 from public.clinical_trusted_ops x\n       where x.op_id = v_trusted and x.actor = new.id\n     ) then\n    return new;\n  end if;\n  if public.is_current_user_admin() then return new; end if;\n  if new.role is distinct from old.role\n     or new.subscription_status is distinct from old.subscription_status\n     or new.subscription_plan is distinct from old.subscription_plan\n     or new.subscription_expiry is distinct from old.subscription_expiry\n     or new.clinic_id is distinct from old.clinic_id then\n    raise exception 'Privileged therapist fields cannot be changed by the user';\n  end if;\n  return new;\nend;\n$function$\n"}
{"function_name": "rafeeq_enforce_session_consent_trigger", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.rafeeq_enforce_session_consent_trigger()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\ndeclare\r\n  st record;\r\nbegin\r\n  if new.child_id is null then\r\n    raise exception 'لا يمكن تسجيل جلسة بدون طفل معتمد';\r\n  end if;\r\n\r\n  select c.file_status, c.consent_status, c.hearing_signed\r\n    into st\r\n    from public.children c\r\n   where c.id = new.child_id;\r\n\r\n  if not found then\r\n    raise exception 'الطفل غير موجود — لا يمكن تسجيل الجلسة';\r\n  end if;\r\n\r\n  if st.consent_status = 'موافقة مسحوبة' or st.file_status = 'موافقة مسحوبة' then\r\n    raise exception 'موافقة ولي الأمر مسحوبة — لا يمكن تسجيل جلسات لهذا الطفل';\r\n  end if;\r\n\r\n  if st.consent_status is distinct from 'نشط' then\r\n    raise exception 'موافقة ولي الأمر غير مكتملة — لا تُقبل تسجيلات الجلسة';\r\n  end if;\r\n\r\n  if st.file_status is distinct from 'نشط' then\r\n    raise exception 'ملف الطفل بانتظار الإقرارين — لا تُقبل تسجيلات الجلسة قبل الاعتماد';\r\n  end if;\r\n\r\n  if st.hearing_signed is not true then\r\n    raise exception 'إقرار السمع غير موقّع — لا تُقبل تسجيلات الجلسة';\r\n  end if;\r\n\r\n  return new;\r\nend; $function$\n"}
{"function_name": "rafeeq_guard_session_consent", "args": "p_child_id uuid, p_file_status text, p_consent_status text, p_hearing_signed boolean", "definition": "CREATE OR REPLACE FUNCTION public.rafeeq_guard_session_consent(p_child_id uuid, p_file_status text, p_consent_status text, p_hearing_signed boolean)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\ndeclare\r\n  st record;\r\nbegin\r\n  if p_child_id is null then\r\n    raise exception 'لا يمكن تسجيل جلسة بدون طفل معتمد';\r\n  end if;\r\n\r\n  select c.file_status, c.consent_status, c.hearing_signed\r\n    into st\r\n    from public.children c\r\n   where c.id = p_child_id;\r\n\r\n  if not found then\r\n    raise exception 'الطفل غير موجود — لا يمكن تسجيل الجلسة';\r\n  end if;\r\n\r\n  if st.consent_status = 'موافقة مسحوبة' or st.file_status = 'موافقة مسحوبة'\r\n     or p_consent_status = 'موافقة مسحوبة' or p_file_status = 'موافقة مسحوبة' then\r\n    raise exception 'موافقة ولي الأمر مسحوبة — لا يمكن تسجيل جلسات لهذا الطفل';\r\n  end if;\r\n\r\n  if coalesce(p_consent_status, st.consent_status) is distinct from 'نشط' then\r\n    raise exception 'موافقة ولي الأمر غير مكتملة — لا تُقبل تسجيلات الجلسة';\r\n  end if;\r\n\r\n  -- القيم المفقودة من الواجهة تُكمل من قاعدة البيانات، ولا تُعتبر سببًا للرفض وحدها.\r\n  if coalesce(p_file_status, st.file_status) is distinct from 'نشط' then\r\n    raise exception 'ملف الطفل بانتظار الإقرارين — لا تُقبل تسجيلات الجلسة قبل الاعتماد';\r\n  end if;\r\n\r\n  if coalesce(p_hearing_signed, st.hearing_signed) is not true then\r\n    raise exception 'إقرار السمع غير موقّع — لا تُقبل تسجيلات الجلسة';\r\n  end if;\r\nend; $function$\n"}
{"function_name": "rafeeq_sync_parent_token_hash", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.rafeeq_sync_parent_token_hash()\n RETURNS trigger\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\r\nbegin\r\n  if new.parent_token is null then\r\n    new.parent_token_hash := null;\r\n  elsif tg_op = 'INSERT' then\r\n    new.parent_token_hash := encode(sha256(convert_to(new.parent_token, 'UTF8')), 'hex');\r\n  elsif new.parent_token is distinct from old.parent_token then\r\n    new.parent_token_hash := encode(sha256(convert_to(new.parent_token, 'UTF8')), 'hex');\r\n  end if;\r\n  return new;\r\nend; $function$\n"}
{"function_name": "record_ais_assessment", "args": "p_child_id uuid, p_period_start date, p_period_end date, p_answers jsonb, p_informants jsonb, p_settings jsonb, p_status text, p_evidence jsonb", "definition": "CREATE OR REPLACE FUNCTION public.record_ais_assessment(p_child_id uuid, p_period_start date, p_period_end date, p_answers jsonb, p_informants jsonb, p_settings jsonb, p_status text, p_evidence jsonb)\n RETURNS ais_assessments\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\ndeclare\n  v_owner    uuid;\n  v_declined boolean;\n  v_scores   jsonb;\n  v_row      public.ais_assessments;\nbegin\n  select therapist_id into v_owner from public.children where id = p_child_id;\n  if v_owner is null then\n    raise exception 'child not found';\n  end if;\n  if v_owner <> auth.uid() then\n    raise exception 'not allowed';\n  end if;\n\n  v_declined := (coalesce(p_status, 'complete') = 'declined')\n             or (coalesce((p_evidence ->> 'assent')::boolean, true) = false);\n\n  with pairs(domain, item) as (values\n        ('participation','p1'),('participation','p2'),('participation','p3'),\n        ('autonomy','a1'),     ('autonomy','a2'),     ('autonomy','a3'),\n        ('belonging','c1'),    ('belonging','c2'),    ('belonging','c3'),\n        ('impact','i1'),       ('impact','i2'),       ('impact','i3')\n      ),\n  vals as (\n    select domain,\n           case when jsonb_typeof(p_answers -> item) = 'number'\n                then (p_answers ->> item)::numeric\n                else null\n           end as v\n      from pairs\n  ),\n  dom as (\n    select domain, round(avg(v), 2) as a, count(v) as n\n      from vals\n     group by domain\n  )\n  select coalesce(jsonb_object_agg(domain, coalesce(to_jsonb(a), 'null'::jsonb)), '{}'::jsonb)\n         || jsonb_build_object(\n              'overall',     to_jsonb(round(avg(a), 2)),\n              'rated_count', coalesce(sum(n), 0),\n              'scale_max',   3\n            )\n    into v_scores\n    from dom;\n\n  if v_declined then\n    v_scores := jsonb_build_object(\n      'participation', null, 'autonomy', null, 'belonging', null, 'impact', null,\n      'overall', null, 'rated_count', 0, 'scale_max', 3\n    );\n  end if;\n\n  insert into public.ais_assessments\n    (child_id, therapist_id, period_start, period_end, status, assent,\n     answers, scores, informants, settings, evidence)\n  values\n    (p_child_id, auth.uid(), p_period_start, p_period_end,\n     case when v_declined then 'declined' else coalesce(p_status, 'complete') end,\n     not v_declined,\n     coalesce(p_answers, '{}'::jsonb),\n     v_scores,\n     coalesce(p_informants, '[]'::jsonb),\n     coalesce(p_settings, '[]'::jsonb),\n     coalesce(p_evidence, '{}'::jsonb))\n  returning * into v_row;\n\n  return v_row;\nend;\n$function$\n"}
{"function_name": "record_consent", "args": "p_child_id uuid, p_version text, p_method text", "definition": "CREATE OR REPLACE FUNCTION public.record_consent(p_child_id uuid, p_version text, p_method text)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public'\nAS $function$\ndeclare\n  v_owner uuid;\n  begin\n    if auth.uid() is null then\n        raise exception 'not authenticated';\n          end if;\n\n            select therapist_id into v_owner from public.children where id = p_child_id;\n              if v_owner is null then\n                  raise exception 'child not found';\n                    end if;\n                      if v_owner <> auth.uid() then\n                          raise exception 'not allowed';\n                            end if;\n\n                              insert into public.consent_records (child_id, version, method, therapist_id, medical_data, created_at)\n                                values (\n                                    p_child_id,\n                                        coalesce(p_version, 'v1.0'),\n                                            coalesce(p_method, 'in_app_checkbox'),\n                                                auth.uid(),\n                                                    jsonb_build_object('guardian_consent', true, 'version', coalesce(p_version, 'v1.0')),\n                                                        now()\n                                                          );\n\n                                                            -- نفس اللي التطبيق بيجمعه قبل ما يبعت: موافقة ولي الأمر + إقرار السمع.\n                                                              update public.children\n                                                                   set consent_signed  = true,\n                                                                            consent_date    = now(),\n                                                                                     consent_version = coalesce(p_version, 'v1.0'),\n                                                                                              consent_status  = 'نشط',\n                                                                                                       file_status     = 'نشط',\n                                                                                                                hearing_signed  = true,\n                                                                                                                         hearing_date    = coalesce(hearing_date, now())\n                                                                                                                            where id = p_child_id;\n                                                                                                                            end;\n                                                                                                                            $function$\n"}
{"function_name": "record_session", "args": "p_child_id uuid, p_child_name text, p_target_sound text, p_target_position text, p_position text, p_trials jsonb, p_protocol text, p_notes text, p_clinic_id uuid, p_brand_id text, p_actual_duration_sec integer, p_source text, p_counts jsonb, p_is_estimate boolean", "definition": "CREATE OR REPLACE FUNCTION public.record_session(p_child_id uuid, p_child_name text, p_target_sound text, p_target_position text, p_position text, p_trials jsonb, p_protocol text, p_notes text, p_clinic_id uuid, p_brand_id text, p_actual_duration_sec integer, p_source text DEFAULT 'session'::text, p_counts jsonb DEFAULT NULL::jsonb, p_is_estimate boolean DEFAULT false)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_total int := 0; v_ind int := 0; v_prompted int := 0;\n  v_sum numeric := 0; v_ws int; v_ip int;\n  v_err jsonb := '{\"substitution\":0,\"omission\":0,\"distortion\":0}'::jsonb;\n  v_el jsonb; v_prompt text; v_score int; v_et text; v_key text;\n  v_child_owner uuid; v_child_clinic uuid; v_therapist_clinic uuid;\n  v_role text; v_brand text; v_session_id uuid; v_days int; v_result jsonb;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n\n  if p_trials is not null and jsonb_typeof(p_trials) <> 'array' then\n    raise exception 'p_trials must be a jsonb array of {word,prompt,errorType}';\n  end if;\n\n  -- المسار 1: محاولات حقيقية\n  if coalesce(jsonb_array_length(coalesce(p_trials, '[]'::jsonb)), 0) > 0 then\n    for v_el in select value from jsonb_array_elements(p_trials) loop\n      v_total := v_total + 1;\n      v_prompt := v_el ->> 'prompt';\n      v_score := case v_prompt\n        when 'independent' then 100\n        when 'visual'      then 75\n        when 'verbal'      then 50\n        when 'tactile'     then 25\n        when 'full'        then 0\n        when 'wrong'       then 0\n        else null\n      end;\n      if v_score is null then\n        raise exception 'Invalid prompt \"%\" at trial %. Allowed: independent, visual, verbal, tactile, full, wrong',\n          coalesce(v_prompt, '<null>'), v_total;\n      end if;\n      if v_prompt = 'independent' then v_ind := v_ind + 1; end if;\n      v_sum := v_sum + v_score;\n      v_et := v_el ->> 'errorType';\n      if v_et in ('substitution','omission','distortion') then\n        v_err := jsonb_set(v_err, array[v_et],\n          ((coalesce((v_err ->> v_et)::int, 0) + 1)::text)::jsonb, false);\n      end if;\n    end loop;\n    v_prompted := v_total - v_ind;\n    v_ws := round(v_sum / v_total);\n    v_ip := round(v_ind::numeric * 100 / v_total);\n\n  -- المسار 2: تقييم مبدئي / لغوي / Baseline بعددود مجمّلة\n  else\n    if p_counts is null or jsonb_typeof(p_counts) <> 'object' then\n      raise exception 'p_trials is empty and p_counts is missing or not a jsonb object';\n    end if;\n    v_ind := coalesce((p_counts ->> 'independent')::int, 0);\n    v_prompted := coalesce((p_counts ->> 'prompted')::int, 0);\n    v_total := v_ind + v_prompted;\n    if p_counts -> 'error_breakdown' is not null\n       and jsonb_typeof(p_counts -> 'error_breakdown') = 'object' then\n      foreach v_key in array array['substitution','omission','distortion'] loop\n        v_err := jsonb_set(v_err, array[v_key],\n          (coalesce((p_counts -> 'error_breakdown' ->> v_key)::int, 0)::text)::jsonb, false);\n      end loop;\n    end if;\n    v_ip := round(v_ind::numeric * 100 / nullif(v_total, 0));\n    v_ws := v_ip;\n  end if;\n\n  -- تحقق موحّد من الأرقام\n  if v_total <= 0 then raise exception 'total_attempts must be > 0'; end if;\n  if v_ind < 0 or v_prompted < 0 then raise exception 'independent/prompted counts cannot be negative'; end if;\n  if v_ind + v_prompted <> v_total then raise exception 'independent + prompted must equal total'; end if;\n  if v_ip is null or v_ws is null or v_ip < 0 or v_ip > 100 or v_ws < 0 or v_ws > 100 then\n    raise exception 'Percentages must be between 0 and 100';\n  end if;\n\n  -- الطفل والصلاحية (لا ثقة بالعميل في clinic_id / brand_id)\n  select therapist_id, clinic_id into v_child_owner, v_child_clinic\n  from public.children where id = p_child_id;\n  if not found then raise exception 'Child not found'; end if;\n\n  select role, clinic_id, brand_id into v_role, v_therapist_clinic, v_brand\n  from public.therapists where id = auth.uid();\n  if v_role is null then raise exception 'Therapist profile not found'; end if;\n\n  if v_child_owner is distinct from auth.uid()\n     and not (v_role in ('super_admin','admin'))\n     and not (v_role = 'clinic_admin'\n              and v_child_clinic is not null\n              and v_child_clinic = public.current_admin_clinic()) then\n    raise exception 'Not allowed to record a session for this child';\n  end if;\n\n  insert into public.session_logs (\n    therapist_id, child_id, child_name, target_sound, target_position, position,\n    total_attempts, correct_count, independent_count, prompted_count,\n    accuracy_percentage, weighted_score, independent_pct, error_breakdown,\n    protocol, notes, clinic_id, brand_id, actual_duration_sec, is_estimate,\n    source, created_at, mastery_met, mastery_criterion\n  ) values (\n    auth.uid(), p_child_id, p_child_name, p_target_sound, p_target_position,\n    coalesce(p_position, p_target_position),\n    v_total, v_ind, v_ind, v_prompted,\n    v_ws, v_ws, v_ip, v_err,\n    p_protocol, p_notes,\n    coalesce(v_child_clinic, v_therapist_clinic),\n    coalesce(v_brand, 'inclusion'),\n    coalesce(p_actual_duration_sec, 0),\n    coalesce(p_is_estimate, false),\n    coalesce(p_source, 'session'), now(), false,\n    '80% في جلستين يومين مختلفين'\n  ) returning id into v_session_id;\n\n  -- الإتقان: يومان مختلفان بدرجة مرجّحة >= 80 بعد إدراج الصف الحالي\n  select count(distinct created_at::date) into v_days\n  from public.session_logs\n  where child_id = p_child_id\n    and target_sound = p_target_sound\n    and target_position = p_target_position\n    and coalesce(weighted_score, 0) >= 80;\n\n  if coalesce(v_days, 0) >= 2 then\n    update public.session_logs set mastery_met = true where id = v_session_id;\n  end if;\n\n  select to_jsonb(sl) into v_result from public.session_logs sl where id = v_session_id;\n  return v_result;\nend;\n$function$\n"}
{"function_name": "register_referral", "args": "p_code text, p_email text, p_device_id text", "definition": "CREATE OR REPLACE FUNCTION public.register_referral(p_code text, p_email text, p_device_id text)\n RETURNS boolean\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare\n  v_code    text := upper(trim(coalesce(p_code,'')));\n  v_email   text;\n  v_partner public.partners%rowtype;\n  v_count   int;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  if v_code = '' then return false; end if;\n\n  select email into v_email from public.therapists where id = auth.uid();\n  if v_email is null then raise exception 'Profile not found'; end if;\n\n  -- ما ينفعش تربط إيميل غير إيميل الحساب نفسه\n  if coalesce(p_email,'') <> ''\n     and lower(trim(p_email)) <> lower(trim(v_email)) then\n    raise exception 'Email mismatch';\n  end if;\n\n  select * into v_partner from public.partners where code = v_code and active = true;\n  if not found then raise exception 'Invalid or inactive code'; end if;\n\n  -- منع self-referral\n  if v_partner.contact_email is not null\n     and lower(trim(v_partner.contact_email)) = lower(trim(v_email)) then\n    raise exception 'Self referral not allowed';\n  end if;\n\n  -- أول إسناد يفوز && ما يتغيرش (immutable)\n  select count(*) into v_count from public.referral_attributions where therapist_id = auth.uid();\n  if v_count > 0 then return true; end if;\n\n  -- منع استخدام نفس الجهاز لحساب تاني\n  if coalesce(p_device_id,'') <> '' and exists (\n      select 1 from public.referral_attributions where device_id = p_device_id\n  ) then\n    raise exception 'Device already attributed';\n  end if;\n\n  insert into public.referral_attributions(code, therapist_id, email, device_id)\n  values (v_code, auth.uid(), lower(trim(v_email)), nullif(p_device_id,''));\n  return true;\nend;\n$function$\n"}
{"function_name": "register_voice_note", "args": "p_path text, p_child_id uuid, p_expires_at timestamp with time zone", "definition": "CREATE OR REPLACE FUNCTION public.register_voice_note(p_path text, p_child_id uuid, p_expires_at timestamp with time zone DEFAULT NULL::timestamp with time zone)\n RETURNS void\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare v_parts text[]; c public.children%rowtype;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  v_parts := storage.foldername(p_path);\n  if coalesce(v_parts[1],'') <> auth.uid()::text\n     or coalesce(v_parts[2],'') <> p_child_id::text then\n    raise exception 'Voice note path must be therapist_uid/child_id/file';\n  end if;\n  select * into c from public.children where id = p_child_id;\n  if not found then raise exception 'Child not found'; end if;\n  if c.therapist_id is distinct from auth.uid() and not public.is_current_user_admin()\n     and not (public.current_admin_clinic() is not null and c.clinic_id = public.current_admin_clinic()) then\n    raise exception 'Child belongs to another therapist';\n  end if;\n  insert into public.voice_notes_metadata(path, child_id, therapist_id, expires_at)\n  values (p_path, p_child_id, auth.uid(), p_expires_at)\n  on conflict (path) do update\n    set child_id = excluded.child_id, expires_at = excluded.expires_at;\nend;\n$function$\n"}
{"function_name": "save_report_draft", "args": "p_session_id uuid, p_content jsonb", "definition": "CREATE OR REPLACE FUNCTION public.save_report_draft(p_session_id uuid, p_content jsonb)\n RETURNS jsonb\n LANGUAGE plpgsql\n SECURITY DEFINER\n SET search_path TO 'public', 'pg_temp'\nAS $function$\ndeclare s public.session_logs%rowtype; v jsonb; v_hash text;\nbegin\n  if auth.uid() is null then raise exception 'Login required'; end if;\n  select * into s from public.session_logs where id = p_session_id;\n  if not found then raise exception 'Session not found'; end if;\n  if s.therapist_id is distinct from auth.uid() and not public.is_current_user_admin() then\n    raise exception 'Session belongs to another therapist';\n  end if;\n  v_hash := public._clinical_content_hash(p_content);\n\n  insert into public.reports(session_id, child_id, therapist_id, status, content, content_hash, updated_by, updated_at)\n  values (p_session_id, s.child_id, auth.uid(), 'draft', coalesce(p_content,'{}'::jsonb), v_hash, auth.uid(), now())\n  on conflict (session_id) do update\n    set content = excluded.content,\n        content_hash = excluded.content_hash,\n        updated_by = excluded.updated_by,\n        updated_at = now()\n  returning to_jsonb(reports.*) into v;\n  return v;\nend;\n$function$\n"}
{"function_name": "touch_child_generalization", "args": "", "definition": "CREATE OR REPLACE FUNCTION public.touch_child_generalization()\n RETURNS trigger\n LANGUAGE plpgsql\n SET search_path TO 'public', 'pg_temp'\nAS $function$\nbegin\n  new.updated_at := now();\n  return new;\nend $function$\n"}
{"function_name": "zz_test_fn", "args": "a integer", "definition": "CREATE OR REPLACE FUNCTION public.zz_test_fn(a integer DEFAULT 1)\n RETURNS integer\n LANGUAGE sql\nAS $function$ select a $function$\n"}

### 3) سياسات RLS على كل جدول
-- 85 rows
{"schemaname": "public", "tablename": "ais_assessments", "policyname": "ais_select_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "audit_log", "policyname": "audit_read_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = audit_log.child_id) AND (c.therapist_id = auth.uid())))) OR is_current_user_admin())", "with_check": null}
{"schemaname": "public", "tablename": "brands", "policyname": "brands_admin_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "is_current_user_admin()", "with_check": "is_current_user_admin()"}
{"schemaname": "public", "tablename": "brands", "policyname": "brands_read", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(active = true)", "with_check": null}
{"schemaname": "public", "tablename": "child_generalization", "policyname": "child_gen_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_generalization", "policyname": "child_gen_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id = auth.uid()) AND (EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = child_generalization.child_id) AND (c.therapist_id = auth.uid())))))"}
{"schemaname": "public", "tablename": "child_generalization", "policyname": "child_gen_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_generalization", "policyname": "child_gen_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(therapist_id = auth.uid())", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "child_notes", "policyname": "child_notes_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_notes", "policyname": "child_notes_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id = auth.uid()) AND (EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = child_notes.child_id) AND (c.therapist_id = auth.uid())))))"}
{"schemaname": "public", "tablename": "child_notes", "policyname": "child_notes_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_notes", "policyname": "child_notes_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(therapist_id = auth.uid())", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "child_plans", "policyname": "child_plans_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_plans", "policyname": "child_plans_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id = auth.uid()) AND (EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = child_plans.child_id) AND (c.therapist_id = auth.uid())))))"}
{"schemaname": "public", "tablename": "child_plans", "policyname": "child_plans_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "child_plans", "policyname": "child_plans_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(therapist_id = auth.uid())", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "children", "policyname": "children_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "((therapist_id = auth.uid()) OR is_current_user_admin() OR ((current_admin_clinic() IS NOT NULL) AND (clinic_id = current_admin_clinic())))", "with_check": "((therapist_id = auth.uid()) OR is_current_user_admin() OR ((current_admin_clinic() IS NOT NULL) AND (clinic_id = current_admin_clinic())))"}
{"schemaname": "public", "tablename": "children", "policyname": "children_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())", "with_check": null}
{"schemaname": "public", "tablename": "children", "policyname": "children_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(((therapist_id)::text = (auth.uid())::text) AND ((clinic_id IS NULL) OR ((clinic_id)::text = app_clinic_id())))"}
{"schemaname": "public", "tablename": "children", "policyname": "children_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())", "with_check": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())"}
{"schemaname": "public", "tablename": "children", "policyname": "rafeeq_children_delete_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "children", "policyname": "rafeeq_children_insert_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id = auth.uid()) OR is_current_user_admin())"}
{"schemaname": "public", "tablename": "children", "policyname": "rafeeq_children_select_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}
{"schemaname": "public", "tablename": "children", "policyname": "rafeeq_children_update_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "((therapist_id = auth.uid()) AND (consent_status IS DISTINCT FROM 'موافقة مسحوبة'::text))", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "clinical_audit_log", "policyname": "clinical_audit_admin_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "is_current_user_admin()", "with_check": null}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_admin_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "is_current_user_admin()", "with_check": "is_current_user_admin()"}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "app_is_super_admin()", "with_check": null}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "app_is_super_admin()"}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(app_is_super_admin() OR ((owner_id)::text = (auth.uid())::text) OR ((id)::text = app_clinic_id()))", "with_check": null}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_select_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(id = current_admin_clinic())", "with_check": null}
{"schemaname": "public", "tablename": "clinics", "policyname": "clinics_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "app_is_super_admin()", "with_check": "app_is_super_admin()"}
{"schemaname": "public", "tablename": "commission_logs", "policyname": "Partners can view their own commissions", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "(auth.uid() = partner_therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "community_posts", "policyname": "Community posts insertable", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "INSERT", "qual": null, "with_check": "(auth.uid() = therapist_id)"}
{"schemaname": "public", "tablename": "community_posts", "policyname": "Community posts readable", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "true", "with_check": null}
{"schemaname": "public", "tablename": "community_replies", "policyname": "Community replies insertable", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "INSERT", "qual": null, "with_check": "(auth.uid() = therapist_id)"}
{"schemaname": "public", "tablename": "community_replies", "policyname": "Community replies readable", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "true", "with_check": null}
{"schemaname": "public", "tablename": "community_suggestions", "policyname": "Allow authenticated users to insert suggestions", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "true"}
{"schemaname": "public", "tablename": "community_suggestions", "policyname": "suggestions_insert", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "INSERT", "qual": null, "with_check": "(auth.uid() = suggested_by)"}
{"schemaname": "public", "tablename": "community_suggestions", "policyname": "suggestions_select", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "true", "with_check": null}
{"schemaname": "public", "tablename": "consent_records", "policyname": "consent_read_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = consent_records.child_id) AND (c.therapist_id = auth.uid())))) OR is_current_user_admin())", "with_check": null}
{"schemaname": "public", "tablename": "consent_records", "policyname": "consent_records_select_own_or_admin", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(EXISTS ( SELECT 1\n   FROM children c\n  WHERE ((c.id = consent_records.child_id) AND ((c.therapist_id = auth.uid()) OR is_current_user_admin()))))", "with_check": null}
{"schemaname": "public", "tablename": "daily_plan_items", "policyname": "plan_items_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "(is_current_user_admin() OR (plan_id IN ( SELECT daily_plans.id\n   FROM daily_plans\n  WHERE (daily_plans.therapist_id = auth.uid()))) OR (plan_id IN ( SELECT p.id\n   FROM (daily_plans p\n     JOIN therapists t ON ((t.id = p.therapist_id)))\n  WHERE (t.clinic_id = current_admin_clinic()))))", "with_check": "(is_current_user_admin() OR (plan_id IN ( SELECT daily_plans.id\n   FROM daily_plans\n  WHERE (daily_plans.therapist_id = auth.uid()))))"}
{"schemaname": "public", "tablename": "daily_plan_items", "policyname": "plan_items_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(EXISTS ( SELECT 1\n   FROM daily_plans p\n  WHERE (((p.id)::text = (daily_plan_items.plan_id)::text) AND ((p.therapist_id)::text = (auth.uid())::text))))", "with_check": null}
{"schemaname": "public", "tablename": "daily_plan_items", "policyname": "plan_items_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(EXISTS ( SELECT 1\n   FROM daily_plans p\n  WHERE (((p.id)::text = (daily_plan_items.plan_id)::text) AND ((p.therapist_id)::text = (auth.uid())::text))))"}
{"schemaname": "public", "tablename": "daily_plan_items", "policyname": "plan_items_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(EXISTS ( SELECT 1\n   FROM daily_plans p\n  WHERE (((p.id)::text = (daily_plan_items.plan_id)::text) AND (((p.therapist_id)::text = (auth.uid())::text) OR app_is_super_admin() OR ((app_role() = 'clinic_admin'::text) AND ((p.clinic_id)::text = app_clinic_id()))))))", "with_check": null}
{"schemaname": "public", "tablename": "daily_plan_items", "policyname": "plan_items_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(EXISTS ( SELECT 1\n   FROM daily_plans p\n  WHERE (((p.id)::text = (daily_plan_items.plan_id)::text) AND ((p.therapist_id)::text = (auth.uid())::text))))", "with_check": "(EXISTS ( SELECT 1\n   FROM daily_plans p\n  WHERE (((p.id)::text = (daily_plan_items.plan_id)::text) AND ((p.therapist_id)::text = (auth.uid())::text))))"}
{"schemaname": "public", "tablename": "daily_plans", "policyname": "plans_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "((therapist_id = auth.uid()) OR is_current_user_admin() OR (EXISTS ( SELECT 1\n   FROM therapists t\n  WHERE ((t.id = daily_plans.therapist_id) AND (t.clinic_id = current_admin_clinic())))))", "with_check": "((therapist_id = auth.uid()) OR is_current_user_admin() OR (EXISTS ( SELECT 1\n   FROM therapists t\n  WHERE ((t.id = daily_plans.therapist_id) AND (t.clinic_id = current_admin_clinic())))))"}
{"schemaname": "public", "tablename": "daily_plans", "policyname": "plans_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "((therapist_id)::text = (auth.uid())::text)", "with_check": null}
{"schemaname": "public", "tablename": "daily_plans", "policyname": "plans_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id)::text = (auth.uid())::text)"}
{"schemaname": "public", "tablename": "daily_plans", "policyname": "plans_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin() OR ((app_role() = 'clinic_admin'::text) AND ((clinic_id)::text = app_clinic_id())))", "with_check": null}
{"schemaname": "public", "tablename": "daily_plans", "policyname": "plans_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "((therapist_id)::text = (auth.uid())::text)", "with_check": "((therapist_id)::text = (auth.uid())::text)"}
{"schemaname": "public", "tablename": "fluency_measures", "policyname": "fluency_measures_owner", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "ALL", "qual": "(therapist_id = auth.uid())", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_admin_all", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "is_current_user_admin()", "with_check": "is_current_user_admin()"}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_clinic_admin_scoped", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "ALL", "qual": "((COALESCE(role, ''::text) <> 'super_admin'::text) AND (clinic_id IS NOT NULL) AND (clinic_id = current_admin_clinic()))", "with_check": "((COALESCE(role, ''::text) <> 'super_admin'::text) AND (clinic_id IS NOT NULL) AND (clinic_id = current_admin_clinic()))"}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(app_is_super_admin() OR ((created_by)::text = (auth.uid())::text))", "with_check": null}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(((created_by)::text = (auth.uid())::text) AND (app_is_super_admin() OR ((app_role() = 'clinic_admin'::text) AND ((clinic_id)::text = app_clinic_id()) AND (role = 'therapist'::text))))"}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(app_is_super_admin() OR ((created_by)::text = (auth.uid())::text) OR ((app_role() = 'clinic_admin'::text) AND ((clinic_id)::text = app_clinic_id())))", "with_check": null}
{"schemaname": "public", "tablename": "invitations", "policyname": "invitations_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(app_is_super_admin() OR ((created_by)::text = (auth.uid())::text))", "with_check": "(app_is_super_admin() OR ((created_by)::text = (auth.uid())::text))"}
{"schemaname": "public", "tablename": "partner_wallets", "policyname": "Users can view their own wallet", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "(auth.uid() = therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "partner_wallets", "policyname": "wallets_insert", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "INSERT", "qual": null, "with_check": "(auth.uid() = therapist_id)"}
{"schemaname": "public", "tablename": "partner_wallets", "policyname": "wallets_select", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "(auth.uid() = therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "partner_wallets", "policyname": "wallets_update", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "UPDATE", "qual": "(auth.uid() = therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "payment_requests", "policyname": "payments_admin_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "is_current_user_admin()", "with_check": "is_current_user_admin()"}
{"schemaname": "public", "tablename": "payment_requests", "policyname": "payments_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "app_is_super_admin()", "with_check": null}
{"schemaname": "public", "tablename": "payment_requests", "policyname": "payments_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "((therapist_id = auth.uid()) AND (status = 'pending'::text) AND (amount = ANY (ARRAY[(79)::numeric, (199)::numeric, (499)::numeric])))"}
{"schemaname": "public", "tablename": "payment_requests", "policyname": "payments_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((therapist_id = auth.uid()) OR is_current_user_admin())", "with_check": null}
{"schemaname": "public", "tablename": "payment_requests", "policyname": "payments_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "app_is_super_admin()", "with_check": "app_is_super_admin()"}
{"schemaname": "public", "tablename": "payout_requests", "policyname": "payouts_insert", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "INSERT", "qual": null, "with_check": "(auth.uid() = partner_therapist_id)"}
{"schemaname": "public", "tablename": "payout_requests", "policyname": "payouts_select", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "SELECT", "qual": "(auth.uid() = partner_therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "rafeeq_custom_words", "policyname": "rafeeq_custom_words_owner", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "ALL", "qual": "(therapist_id = auth.uid())", "with_check": "(therapist_id = auth.uid())"}
{"schemaname": "public", "tablename": "report_versions", "policyname": "report_versions_select_own_or_admin", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(EXISTS ( SELECT 1\n   FROM reports r\n  WHERE ((r.id = report_versions.report_id) AND ((r.therapist_id = auth.uid()) OR is_current_user_admin()))))", "with_check": null}
{"schemaname": "public", "tablename": "reports", "policyname": "reports_select_own_or_admin", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((therapist_id = auth.uid()) OR is_current_user_admin())", "with_check": null}
{"schemaname": "public", "tablename": "session_logs", "policyname": "sessions_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())", "with_check": null}
{"schemaname": "public", "tablename": "session_logs", "policyname": "sessions_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(((therapist_id)::text = (auth.uid())::text) AND (EXISTS ( SELECT 1\n   FROM children c\n  WHERE (((c.id)::text = (session_logs.child_id)::text) AND ((c.therapist_id)::text = (auth.uid())::text)))))"}
{"schemaname": "public", "tablename": "session_logs", "policyname": "sessions_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin() OR ((app_role() = 'clinic_admin'::text) AND ((clinic_id)::text = app_clinic_id())))", "with_check": null}
{"schemaname": "public", "tablename": "session_logs", "policyname": "sessions_select_own_or_admin", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((therapist_id = auth.uid()) OR is_current_user_admin() OR ((current_admin_clinic() IS NOT NULL) AND (clinic_id = current_admin_clinic())))", "with_check": null}
{"schemaname": "public", "tablename": "session_logs", "policyname": "sessions_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())", "with_check": "(((therapist_id)::text = (auth.uid())::text) OR app_is_super_admin())"}
{"schemaname": "public", "tablename": "sessions", "policyname": "s", "permissive": "PERMISSIVE", "roles": "{public}", "cmd": "ALL", "qual": "(auth.uid() = therapist_id)", "with_check": null}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_delete", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "DELETE", "qual": "app_is_super_admin()", "with_check": null}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_insert", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(((id)::text = (auth.uid())::text) OR app_is_super_admin())"}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_insert_self", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "INSERT", "qual": null, "with_check": "(id = auth.uid())"}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_select", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "((id = auth.uid()) OR is_current_user_admin() OR ((current_admin_clinic() IS NOT NULL) AND (clinic_id = current_admin_clinic())))", "with_check": null}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_update", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "(((id)::text = (auth.uid())::text) OR app_is_super_admin())", "with_check": "(((id)::text = (auth.uid())::text) OR app_is_super_admin())"}
{"schemaname": "public", "tablename": "therapists", "policyname": "therapists_update_self_or_admin", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "UPDATE", "qual": "((id = auth.uid()) OR is_current_user_admin())", "with_check": "((id = auth.uid()) OR is_current_user_admin())"}
{"schemaname": "public", "tablename": "voice_notes_metadata", "policyname": "voice_notes_meta_select_own", "permissive": "PERMISSIVE", "roles": "{authenticated}", "cmd": "SELECT", "qual": "(therapist_id = auth.uid())", "with_check": null}

### 4) هل RLS متفعّل على كل جدول
-- 36 rows
{"table_name": "ais_assessments", "rls_enabled": true, "rls_forced": false}
{"table_name": "audit_log", "rls_enabled": true, "rls_forced": false}
{"table_name": "brands", "rls_enabled": true, "rls_forced": false}
{"table_name": "child_generalization", "rls_enabled": true, "rls_forced": false}
{"table_name": "child_notes", "rls_enabled": true, "rls_forced": false}
{"table_name": "child_plans", "rls_enabled": true, "rls_forced": false}
{"table_name": "children", "rls_enabled": true, "rls_forced": false}
{"table_name": "clinical_audit_log", "rls_enabled": true, "rls_forced": false}
{"table_name": "clinical_trusted_ops", "rls_enabled": true, "rls_forced": false}
{"table_name": "clinics", "rls_enabled": true, "rls_forced": false}
{"table_name": "commission_logs", "rls_enabled": true, "rls_forced": false}
{"table_name": "community_posts", "rls_enabled": true, "rls_forced": false}
{"table_name": "community_replies", "rls_enabled": true, "rls_forced": false}
{"table_name": "community_suggestions", "rls_enabled": true, "rls_forced": false}
{"table_name": "consent_records", "rls_enabled": true, "rls_forced": false}
{"table_name": "daily_plan_items", "rls_enabled": true, "rls_forced": false}
{"table_name": "daily_plans", "rls_enabled": true, "rls_forced": false}
{"table_name": "domains", "rls_enabled": true, "rls_forced": false}
{"table_name": "fluency_measures", "rls_enabled": true, "rls_forced": false}
{"table_name": "goals", "rls_enabled": true, "rls_forced": false}
{"table_name": "invitations", "rls_enabled": true, "rls_forced": false}
{"table_name": "parent_access_attempts", "rls_enabled": true, "rls_forced": false}
{"table_name": "parent_pin_attempts", "rls_enabled": true, "rls_forced": false}
{"table_name": "partner_payouts", "rls_enabled": true, "rls_forced": false}
{"table_name": "partner_wallets", "rls_enabled": true, "rls_forced": false}
{"table_name": "partners", "rls_enabled": true, "rls_forced": false}
{"table_name": "payment_requests", "rls_enabled": true, "rls_forced": false}
{"table_name": "payout_requests", "rls_enabled": true, "rls_forced": false}
{"table_name": "rafeeq_custom_words", "rls_enabled": true, "rls_forced": false}
{"table_name": "referral_attributions", "rls_enabled": true, "rls_forced": false}
{"table_name": "report_versions", "rls_enabled": true, "rls_forced": false}
{"table_name": "reports", "rls_enabled": true, "rls_forced": false}
{"table_name": "session_logs", "rls_enabled": true, "rls_forced": false}
{"table_name": "sessions", "rls_enabled": true, "rls_forced": false}
{"table_name": "therapists", "rls_enabled": true, "rls_forced": false}
{"table_name": "voice_notes_metadata", "rls_enabled": true, "rls_forced": false}

### 5) التريجرات
-- 16 rows
{"table_name": "child_generalization", "trigger_name": "trg_touch_child_generalization", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "children", "trigger_name": "hash_parent_pin", "action_timing": "BEFORE", "event_manipulation": "INSERT"}
{"table_name": "children", "trigger_name": "hash_parent_pin", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "children", "trigger_name": "rafeeq_sync_parent_token_hash", "action_timing": "BEFORE", "event_manipulation": "INSERT"}
{"table_name": "children", "trigger_name": "rafeeq_sync_parent_token_hash", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "reports", "trigger_name": "reports_immutable", "action_timing": "BEFORE", "event_manipulation": "DELETE"}
{"table_name": "reports", "trigger_name": "reports_immutable", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "session_logs", "trigger_name": "audit_clinical_changes", "action_timing": "AFTER", "event_manipulation": "DELETE"}
{"table_name": "session_logs", "trigger_name": "audit_clinical_changes", "action_timing": "AFTER", "event_manipulation": "INSERT"}
{"table_name": "session_logs", "trigger_name": "audit_clinical_changes", "action_timing": "AFTER", "event_manipulation": "UPDATE"}
{"table_name": "session_logs", "trigger_name": "enforce_child_owner", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "session_logs", "trigger_name": "enforce_child_owner", "action_timing": "BEFORE", "event_manipulation": "INSERT"}
{"table_name": "session_logs", "trigger_name": "rafeeq_enforce_session_consent", "action_timing": "BEFORE", "event_manipulation": "INSERT"}
{"table_name": "therapists", "trigger_name": "protect_therapist_fields", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}
{"table_name": "therapists", "trigger_name": "trg_protect_therapist_columns", "action_timing": "BEFORE", "event_manipulation": "INSERT"}
{"table_name": "therapists", "trigger_name": "trg_protect_therapist_columns", "action_timing": "BEFORE", "event_manipulation": "UPDATE"}

### 6) صلاحيات anon/authenticated على الجداول والدوال
-- 265 rows
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "ais_assessments", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "audit_log", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "audit_log", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "brands", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "brands", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "child_generalization", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "child_notes", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "child_plans", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "children", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "clinical_audit_log", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "clinics", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "commission_logs", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "commission_logs", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "community_posts", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "community_posts", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "community_replies", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "community_replies", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "community_suggestions", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "community_suggestions", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "consent_records", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "daily_plan_items", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "daily_plans", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "domains", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "domains", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "fluency_measures", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "fluency_measures", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "goals", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "goals", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "invitations", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "partner_wallets", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "partner_wallets", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "payment_requests", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "payout_requests", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "payout_requests", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "rafeeq_custom_words", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "rafeeq_custom_words", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "report_versions", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "reports", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "session_logs", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "DELETE"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "INSERT"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "REFERENCES"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "SELECT"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "TRIGGER"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "TRUNCATE"}
{"table_name": "sessions", "grantee": "anon", "privilege_type": "UPDATE"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "sessions", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "DELETE"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "INSERT"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "REFERENCES"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "SELECT"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "TRIGGER"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "TRUNCATE"}
{"table_name": "therapists", "grantee": "authenticated", "privilege_type": "UPDATE"}
{"table_name": "voice_notes_metadata", "grantee": "authenticated", "privilege_type": "SELECT"}

### 7) صلاحيات تنفيذ الدوال لـ anon/authenticated
-- 112 rows
{"function_name": "_clinical_content_hash", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_content_hash", "grantee": "authenticated", "can_execute": false}
{"function_name": "_clinical_hash_pin", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_hash_pin", "grantee": "authenticated", "can_execute": false}
{"function_name": "_clinical_is_hashed", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_is_hashed", "grantee": "authenticated", "can_execute": false}
{"function_name": "_clinical_pgcrypto_schema", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_pgcrypto_schema", "grantee": "authenticated", "can_execute": false}
{"function_name": "_clinical_pin_ok", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_pin_ok", "grantee": "authenticated", "can_execute": false}
{"function_name": "_clinical_pin_salt", "grantee": "anon", "can_execute": false}
{"function_name": "_clinical_pin_salt", "grantee": "authenticated", "can_execute": false}
{"function_name": "_redact_sensitive", "grantee": "anon", "can_execute": true}
{"function_name": "_redact_sensitive", "grantee": "authenticated", "can_execute": true}
{"function_name": "ais_parent_get", "grantee": "anon", "can_execute": true}
{"function_name": "ais_parent_get", "grantee": "authenticated", "can_execute": true}
{"function_name": "app_clinic_id", "grantee": "anon", "can_execute": false}
{"function_name": "app_clinic_id", "grantee": "authenticated", "can_execute": true}
{"function_name": "app_is_super_admin", "grantee": "anon", "can_execute": false}
{"function_name": "app_is_super_admin", "grantee": "authenticated", "can_execute": true}
{"function_name": "app_role", "grantee": "anon", "can_execute": false}
{"function_name": "app_role", "grantee": "authenticated", "can_execute": true}
{"function_name": "approve_payment_request", "grantee": "anon", "can_execute": false}
{"function_name": "approve_payment_request", "grantee": "authenticated", "can_execute": true}
{"function_name": "audit_clinical_changes", "grantee": "anon", "can_execute": false}
{"function_name": "audit_clinical_changes", "grantee": "authenticated", "can_execute": false}
{"function_name": "audit_log_event", "grantee": "anon", "can_execute": true}
{"function_name": "audit_log_event", "grantee": "authenticated", "can_execute": true}
{"function_name": "claim_invitation", "grantee": "anon", "can_execute": true}
{"function_name": "claim_invitation", "grantee": "authenticated", "can_execute": true}
{"function_name": "create_clinic_invite", "grantee": "anon", "can_execute": false}
{"function_name": "create_clinic_invite", "grantee": "authenticated", "can_execute": true}
{"function_name": "current_admin_clinic", "grantee": "anon", "can_execute": true}
{"function_name": "current_admin_clinic", "grantee": "authenticated", "can_execute": true}
{"function_name": "delete_voice_note", "grantee": "anon", "can_execute": false}
{"function_name": "delete_voice_note", "grantee": "authenticated", "can_execute": true}
{"function_name": "enforce_child_owner", "grantee": "anon", "can_execute": false}
{"function_name": "enforce_child_owner", "grantee": "authenticated", "can_execute": false}
{"function_name": "enforce_report_final", "grantee": "anon", "can_execute": false}
{"function_name": "enforce_report_final", "grantee": "authenticated", "can_execute": false}
{"function_name": "finalize_report", "grantee": "anon", "can_execute": false}
{"function_name": "finalize_report", "grantee": "authenticated", "can_execute": true}
{"function_name": "gen_invite_code", "grantee": "anon", "can_execute": true}
{"function_name": "gen_invite_code", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_invitation_info", "grantee": "anon", "can_execute": true}
{"function_name": "get_invitation_info", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_invitation_public", "grantee": "anon", "can_execute": true}
{"function_name": "get_invitation_public", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_my_access", "grantee": "anon", "can_execute": false}
{"function_name": "get_my_access", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_my_clinic_id", "grantee": "anon", "can_execute": true}
{"function_name": "get_my_clinic_id", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_my_home_brand", "grantee": "anon", "can_execute": true}
{"function_name": "get_my_home_brand", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_my_role", "grantee": "anon", "can_execute": true}
{"function_name": "get_my_role", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_partner_public", "grantee": "anon", "can_execute": true}
{"function_name": "get_partner_public", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_receipt_url", "grantee": "anon", "can_execute": false}
{"function_name": "get_receipt_url", "grantee": "authenticated", "can_execute": true}
{"function_name": "get_voice_notes", "grantee": "anon", "can_execute": false}
{"function_name": "get_voice_notes", "grantee": "authenticated", "can_execute": true}
{"function_name": "handle_new_user", "grantee": "anon", "can_execute": true}
{"function_name": "handle_new_user", "grantee": "authenticated", "can_execute": true}
{"function_name": "hash_parent_pin_on_write", "grantee": "anon", "can_execute": false}
{"function_name": "hash_parent_pin_on_write", "grantee": "authenticated", "can_execute": false}
{"function_name": "is_clinic_admin", "grantee": "anon", "can_execute": true}
{"function_name": "is_clinic_admin", "grantee": "authenticated", "can_execute": true}
{"function_name": "is_current_user_admin", "grantee": "anon", "can_execute": true}
{"function_name": "is_current_user_admin", "grantee": "authenticated", "can_execute": true}
{"function_name": "is_super_admin", "grantee": "anon", "can_execute": true}
{"function_name": "is_super_admin", "grantee": "authenticated", "can_execute": true}
{"function_name": "my_clinic_id", "grantee": "anon", "can_execute": true}
{"function_name": "my_clinic_id", "grantee": "authenticated", "can_execute": true}
{"function_name": "my_role", "grantee": "anon", "can_execute": true}
{"function_name": "my_role", "grantee": "authenticated", "can_execute": true}
{"function_name": "parent_pin_reset", "grantee": "anon", "can_execute": false}
{"function_name": "parent_pin_reset", "grantee": "authenticated", "can_execute": true}
{"function_name": "parent_pin_verify", "grantee": "anon", "can_execute": false}
{"function_name": "parent_pin_verify", "grantee": "authenticated", "can_execute": true}
{"function_name": "parent_portal_get", "grantee": "anon", "can_execute": true}
{"function_name": "parent_portal_get", "grantee": "authenticated", "can_execute": true}
{"function_name": "partner_dashboard", "grantee": "anon", "can_execute": false}
{"function_name": "partner_dashboard", "grantee": "authenticated", "can_execute": true}
{"function_name": "partner_report", "grantee": "anon", "can_execute": false}
{"function_name": "partner_report", "grantee": "authenticated", "can_execute": true}
{"function_name": "protect_therapist_columns", "grantee": "anon", "can_execute": true}
{"function_name": "protect_therapist_columns", "grantee": "authenticated", "can_execute": true}
{"function_name": "protect_therapist_privileged_fields", "grantee": "anon", "can_execute": false}
{"function_name": "protect_therapist_privileged_fields", "grantee": "authenticated", "can_execute": false}
{"function_name": "rafeeq_enforce_session_consent_trigger", "grantee": "anon", "can_execute": true}
{"function_name": "rafeeq_enforce_session_consent_trigger", "grantee": "authenticated", "can_execute": true}
{"function_name": "rafeeq_guard_session_consent", "grantee": "anon", "can_execute": true}
{"function_name": "rafeeq_guard_session_consent", "grantee": "authenticated", "can_execute": true}
{"function_name": "rafeeq_sync_parent_token_hash", "grantee": "anon", "can_execute": true}
{"function_name": "rafeeq_sync_parent_token_hash", "grantee": "authenticated", "can_execute": true}
{"function_name": "record_ais_assessment", "grantee": "anon", "can_execute": true}
{"function_name": "record_ais_assessment", "grantee": "authenticated", "can_execute": true}
{"function_name": "record_consent", "grantee": "anon", "can_execute": true}
{"function_name": "record_consent", "grantee": "authenticated", "can_execute": true}
{"function_name": "record_session", "grantee": "anon", "can_execute": false}
{"function_name": "record_session", "grantee": "authenticated", "can_execute": true}
{"function_name": "register_referral", "grantee": "anon", "can_execute": true}
{"function_name": "register_referral", "grantee": "authenticated", "can_execute": true}
{"function_name": "register_voice_note", "grantee": "anon", "can_execute": false}
{"function_name": "register_voice_note", "grantee": "authenticated", "can_execute": true}
{"function_name": "save_report_draft", "grantee": "anon", "can_execute": false}
{"function_name": "save_report_draft", "grantee": "authenticated", "can_execute": true}
{"function_name": "touch_child_generalization", "grantee": "anon", "can_execute": true}
{"function_name": "touch_child_generalization", "grantee": "authenticated", "can_execute": true}
{"function_name": "zz_test_fn", "grantee": "anon", "can_execute": true}
{"function_name": "zz_test_fn", "grantee": "authenticated", "can_execute": true}

==============================================================================
statements run: 7 ok, 0 failed
