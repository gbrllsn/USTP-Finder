-- USTP-Finder: read-only REVIEW query. It changes nothing.
-- Run in the Supabase SQL Editor, then Export > Download CSV and send the file to Claude.
-- It lists every function, trigger and policy in the project so we can check the
-- audit log, lockout, encryption and backup code that is not in the repository yet.
--
-- BEFORE SENDING: if any definition contains an encryption key or passphrase written
-- in plain text, replace the key with XXXX in the file. Never send real keys.

select 'function' as kind,
       p.proname::text as name,
       p.prosecdef as security_definer,
       has_function_privilege('anon', p.oid, 'execute') as anon_can_run,
       has_function_privilege('authenticated', p.oid, 'execute') as signed_in_can_run,
       pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f'

union all
select 'trigger', t.tgname::text, null, null, null, pg_get_triggerdef(t.oid)
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal and n.nspname in ('public', 'auth')

union all
select 'policy', policyname::text, null, null, null,
       tablename || ' | ' || cmd || ' | roles=' || roles::text
       || ' | using=' || coalesce(qual, '') || ' | check=' || coalesce(with_check, '')
from pg_policies
where schemaname = 'public'

union all
select 'table', c.relname::text, c.relrowsecurity, null, null,
       'RLS enabled: ' || c.relrowsecurity::text
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r'

order by 1, 2;
