-- 1) Table columns, primary/foreign keys, check constraints, and updated_at trigger.
select
  c.column_name,
  c.data_type,
  c.udt_name,
  c.is_nullable,
  c.column_default
from information_schema.columns as c
where c.table_schema = 'public'
  and c.table_name = 'combat_states'
order by c.ordinal_position;

select
  con.conname as constraint_name,
  con.contype as constraint_type,
  pg_catalog.pg_get_constraintdef(con.oid) as definition
from pg_catalog.pg_constraint as con
join pg_catalog.pg_class as tbl on tbl.oid = con.conrelid
join pg_catalog.pg_namespace as ns on ns.oid = tbl.relnamespace
where ns.nspname = 'public'
  and tbl.relname = 'combat_states'
order by con.contype, con.conname;

select
  trigger_name,
  action_timing,
  event_manipulation,
  action_statement
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table = 'combat_states';

-- 2) RLS enabled and forced flags (enabled should be true).
select
  ns.nspname as schema_name,
  tbl.relname as table_name,
  tbl.relrowsecurity as rls_enabled,
  tbl.relforcerowsecurity as rls_forced
from pg_catalog.pg_class as tbl
join pg_catalog.pg_namespace as ns on ns.oid = tbl.relnamespace
where ns.nspname = 'public'
  and tbl.relname = 'combat_states';

-- 3) Effective table privileges for client roles.
-- Expected: anon has no privileges; authenticated has SELECT/INSERT/UPDATE only.
select
  role_name,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'SELECT') as can_select,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'INSERT') as can_insert,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'UPDATE') as can_update,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'DELETE') as can_delete,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'TRUNCATE') as can_truncate,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'REFERENCES') as can_reference,
  pg_catalog.has_table_privilege(role_name, 'public.combat_states', 'TRIGGER') as can_create_trigger
from (values ('anon'), ('authenticated')) as roles(role_name);

-- Direct ACL entries also show whether a grant was made to PUBLIC.
select
  case when acl.grantee = 0 then 'PUBLIC' else grantee_role.rolname end as grantee,
  acl.privilege_type,
  acl.is_grantable
from pg_catalog.pg_class as tbl
join pg_catalog.pg_namespace as ns on ns.oid = tbl.relnamespace
cross join lateral pg_catalog.aclexplode(
  coalesce(tbl.relacl, pg_catalog.acldefault('r', tbl.relowner))
) as acl
left join pg_catalog.pg_roles as grantee_role on grantee_role.oid = acl.grantee
where ns.nspname = 'public'
  and tbl.relname = 'combat_states'
  and (acl.grantee = 0 or grantee_role.rolname in ('anon', 'authenticated'))
order by grantee, acl.privilege_type;

-- 4) The only expected policies are SELECT, INSERT, UPDATE for authenticated.
select
  policyname,
  permissive,
  roles,
  cmd,
  qual as using_expression,
  with_check
from pg_catalog.pg_policies
where schemaname = 'public'
  and tablename = 'combat_states'
order by cmd, policyname;
