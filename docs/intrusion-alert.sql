-- Intrusion alert: notify every admin when an account is locked or a role changes.
-- Run once in the Supabase SQL Editor (safe to re-run).

create or replace function public.record_failed_login(p_email text) returns int
language plpgsql security definer set search_path = '' as $$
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
end; $$;

create or replace function public.audit_role_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.audit_logs (user_id, actor_email, action, table_name, record_id, details)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()),
          'role_change', 'profiles', new.id::text,
          jsonb_build_object('target_email', new.email, 'old_role', old.role, 'new_role', new.role));
  insert into public.notifications (user_id, message)
    select id, 'Security alert: ' || new.email || ' changed from ' || old.role || ' to ' || new.role || '.'
    from public.profiles where role = 'admin';
  return new;
end; $$;
