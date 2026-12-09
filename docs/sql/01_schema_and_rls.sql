-- USTP-Finder: SNAPSHOT of the security features that are live in Supabase (taken Dec 9, 2026).
-- Trix created these directly in the Supabase SQL Editor, so this file records them in the repository.
-- It is documentation, copied from the database with pg_get_functiondef. Do NOT run the triggers again
-- (CREATE TRIGGER fails if they exist). Table definitions (audit_logs, login_attempts, app_secrets and the
-- message_enc column on claims) are not included; see the Supabase Table Editor.
-- The claims encryption key is NOT here. It lives in the table public.app_secrets (row 'claims_key'),
-- which has Row Level Security on and no policy, so no signed-in user or guest can read it through the API.

-- function: audit_role_change
CREATE OR REPLACE FUNCTION public.audit_role_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  insert into public.audit_logs (user_id, actor_email, action, table_name, record_id, details)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()),
          'role_change', 'profiles', new.id::text,
          jsonb_build_object('target_email', new.email, 'old_role', old.role, 'new_role', new.role));
  insert into public.notifications (user_id, message)
    select id, 'Security alert: ' || new.email || ' changed from ' || old.role || ' to ' || new.role || '.'
    from public.profiles where role = 'admin';
  return new;
end; $function$;

-- function: audit_row
CREATE OR REPLACE FUNCTION public.audit_row()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rec jsonb; det jsonb := '{}'; uid uuid := auth.uid();
begin
  if tg_op = 'DELETE' then
    rec := to_jsonb(old);
  elsif tg_op = 'UPDATE' then
    rec := to_jsonb(new);
    det := jsonb_build_object('old_status', to_jsonb(old)->>'status', 'new_status', rec->>'status');
  else
    rec := to_jsonb(new);
  end if;
  det := det || jsonb_build_object('title', rec->>'title');
  insert into public.audit_logs (user_id, actor_email, action, table_name, record_id, details)
  values (uid, (select email from public.profiles where id = uid),
          lower(tg_op), tg_table_name, rec->>'id', det);
  return coalesce(new, old);
end; $function$;

-- function: claims_encrypt
CREATE OR REPLACE FUNCTION public.claims_encrypt()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text;
begin
  if tg_op = 'INSERT' then
    if current_setting('app.restoring', true) = 'on' and new.message_enc is not null then
      return new;
    end if;
    if new.message is null or char_length(new.message) not between 10 and 1000 then
      raise exception 'Claim message must be 10 to 1000 characters';
    end if;
    select value into k from public.app_secrets where name = 'claims_key';
    new.message_enc := extensions.pgp_sym_encrypt(new.message, k, 'cipher-algo=aes256');
    new.message := '[encrypted]';
  else
    new.message := old.message;
    new.message_enc := old.message_enc;
  end if;
  return new;
end; $function$;

-- function: clear_my_failed_attempts
CREATE OR REPLACE FUNCTION public.clear_my_failed_attempts()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  delete from public.login_attempts
  where email = (select lower(email) from public.profiles where id = auth.uid());
end; $function$;

-- function: export_backup
CREATE OR REPLACE FUNCTION public.export_backup()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare result jsonb;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  select jsonb_build_object(
    'created_at', now(),
    'profiles',      (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.profiles t),
    'lost_items',    (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.lost_items t),
    'found_items',   (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.found_items t),
    'claims',        (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.claims t),
    'notifications', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.notifications t),
    'audit_logs',    (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.audit_logs t)
  ) into result;
  insert into public.audit_logs (user_id, actor_email, action)
    select auth.uid(), email, 'backup' from public.profiles where id = auth.uid();
  return result;
end; $function$;

-- function: get_claim_message
CREATE OR REPLACE FUNCTION public.get_claim_message(p_claim_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare c record; k text;
begin
  select * into c from public.claims where id = p_claim_id;
  if not found then return null; end if;
  if not (public.is_admin() or c.claimant_id = auth.uid()) then
    raise exception 'Not allowed';
  end if;
  if c.message_enc is null then return c.message; end if;
  select value into k from public.app_secrets where name = 'claims_key';
  return extensions.pgp_sym_decrypt(c.message_enc, k);
end; $function$;

-- function: log_event
CREATE OR REPLACE FUNCTION public.log_event(p_action text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if p_action not in ('login', 'logout') then raise exception 'invalid action'; end if;
  insert into public.audit_logs (user_id, actor_email, action)
  select auth.uid(), email, p_action from public.profiles where id = auth.uid();
end; $function$;

-- function: login_lock_seconds
CREATE OR REPLACE FUNCTION public.login_lock_seconds(p_email text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n int; last_at timestamptz;
begin
  select count(*), max(attempted_at) into n, last_at
  from public.login_attempts
  where email = lower(trim(p_email)) and attempted_at > now() - interval '15 minutes';
  if n >= 5 then
    return greatest(ceil(extract(epoch from (last_at + interval '15 minutes' - now())))::int, 0);
  end if;
  return 0;
end; $function$;

-- function: record_failed_login
CREATE OR REPLACE FUNCTION public.record_failed_login(p_email text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare e text := lower(trim(p_email)); n int;
begin
  if e is null or length(e) > 254 then return 0; end if;
  delete from public.login_attempts where attempted_at < now() - interval '1 day';
  insert into public.login_attempts (email) values (e);
  select count(*) into n from public.login_attempts
    where email = e and attempted_at > now() - interval '15 minutes';
  if n <= 5 then
    insert into public.audit_logs (actor_email, action) values (e, 'login_failed');
  end if;
  if n = 5 then
    insert into public.audit_logs (actor_email, action) values (e, 'account_locked');
    insert into public.notifications (user_id, message)
      select id, 'Security alert: ' || e || ' was locked after 5 failed logins.'
      from public.profiles where role = 'admin';
  end if;
  return public.login_lock_seconds(e);
end; $function$;

-- function: restore_backup
CREATE OR REPLACE FUNCTION public.restore_backup(p jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare a int; b int; c int; d int;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  perform set_config('app.restoring', 'on', true);

  insert into public.lost_items
    select r.* from jsonb_populate_recordset(null::public.lost_items, p->'lost_items') r
    where exists (select 1 from public.profiles x where x.id = r.user_id)
    on conflict (id) do nothing;
  get diagnostics a = row_count;

  insert into public.found_items
    select r.* from jsonb_populate_recordset(null::public.found_items, p->'found_items') r
    where exists (select 1 from public.profiles x where x.id = r.user_id)
    on conflict (id) do nothing;
  get diagnostics b = row_count;

  insert into public.claims
    select r.* from jsonb_populate_recordset(null::public.claims, p->'claims') r
    where exists (select 1 from public.profiles x where x.id = r.claimant_id)
      and exists (select 1 from public.found_items f where f.id = r.found_item_id)
    on conflict do nothing;
  get diagnostics c = row_count;

  insert into public.notifications
    select r.* from jsonb_populate_recordset(null::public.notifications, p->'notifications') r
    where exists (select 1 from public.profiles x where x.id = r.user_id)
    on conflict (id) do nothing;
  get diagnostics d = row_count;

  insert into public.audit_logs (user_id, actor_email, action, details)
    select auth.uid(), email, 'restore',
           jsonb_build_object('lost', a, 'found', b, 'claims', c, 'notifications', d)
    from public.profiles where id = auth.uid();
  return jsonb_build_object('lost_items', a, 'found_items', b, 'claims', c, 'notifications', d);
end; $function$;

-- triggers (8 total)
CREATE TRIGGER audit_claims AFTER INSERT OR DELETE OR UPDATE ON public.claims FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE TRIGGER audit_found AFTER INSERT OR DELETE OR UPDATE ON public.found_items FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE TRIGGER audit_lost AFTER INSERT OR DELETE OR UPDATE ON public.lost_items FOR EACH ROW EXECUTE FUNCTION audit_row();
CREATE TRIGGER audit_profiles_role AFTER UPDATE OF role ON public.profiles FOR EACH ROW WHEN ((old.role IS DISTINCT FROM new.role)) EXECUTE FUNCTION audit_role_change();
CREATE TRIGGER claims_encrypt_ins BEFORE INSERT ON public.claims FOR EACH ROW EXECUTE FUNCTION claims_encrypt();
CREATE TRIGGER claims_encrypt_upd BEFORE UPDATE ON public.claims FOR EACH ROW EXECUTE FUNCTION claims_encrypt();
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION handle_new_user();
CREATE TRIGGER on_claim_reviewed AFTER UPDATE ON public.claims FOR EACH ROW EXECUTE FUNCTION notify_claim_review();