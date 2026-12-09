-- USTP-Finder: 04 RLS / security retest (database level)
-- Run AFTER 01 and 02 (03 seed is NOT needed). Paste the WHOLE file into the Supabase SQL Editor and Run.
-- It finds the admin (role = 'admin') and the first two students by itself, builds its own
-- temporary '[RLSTEST]' rows, tests, then deletes them. Needs 1 admin + 2 students in profiles.
-- Result: a table of test, expected, actual, PASS/FAIL (46 tests). Every FAIL goes to Sean (me) as a GitHub Issue.
-- Every test is rolled back; the temporary rows are deleted at the end. Test accounts only.
-- Covers Ram's security tests 1-4, 5 and 13-ish at the database layer
-- (UI-level tests like Back button, 5MB upload and /admin redirect are still Ram's job).

create temp table rls_results (
  n serial, test text, expected text, actual text, result text
);

-- run one statement as a user/role, always rolled back. Returns 'ok rows=N' or 'error: ...'
create function pg_temp.try_as(p_uid uuid, p_role text, p_sql text) returns text
language plpgsql as $f$
declare n int; res text;
begin
  begin
    if p_uid is not null then
      perform set_config('request.jwt.claims',
        json_build_object('sub', p_uid, 'role', p_role)::text, true);
    end if;
    execute format('set local role %I', p_role);
    execute p_sql;
    get diagnostics n = row_count;
    res := 'ok rows=' || n;
    raise exception using message = '__undo__';
  exception when others then
    if sqlerrm <> '__undo__' then res := 'error: ' || sqlerrm; end if;
  end;
  return res;
end $f$;

create function pg_temp.chk(p_test text, p_expected_regex text, p_actual text) returns void
language plpgsql as $f$
begin
  insert into rls_results (test, expected, actual, result)
  values (p_test, p_expected_regex, p_actual,
          case when p_actual ~ p_expected_regex then 'PASS' else 'FAIL' end);
end $f$;

-- admin approves a claim: item becomes claimed, claim approved, claimant notified. Rolled back.
create function pg_temp.t_approve(p_admin uuid, p_claim uuid) returns text
language plpgsql as $f$
declare res text; v_item text; v_claim text; v_notif int; v_by uuid;
begin
  begin
    perform set_config('request.jwt.claims',
      json_build_object('sub', p_admin, 'role', 'authenticated')::text, true);
    set local role authenticated;
    perform public.review_claim(p_claim, 'approved');
    reset role;
    select f.status, c.status, c.reviewed_by into v_item, v_claim, v_by
      from public.claims c join public.found_items f on f.id = c.found_item_id
     where c.id = p_claim;
    select count(*) into v_notif from public.notifications n
     where n.user_id = (select claimant_id from public.claims where id = p_claim)
       and n.message like '%approved%' and n.created_at >= now();
    res := format('item=%s claim=%s reviewed_by_admin=%s notif=%s',
                  v_item, v_claim, (v_by = p_admin), v_notif);
    raise exception using message = '__undo__';
  exception when others then
    if sqlerrm <> '__undo__' then res := 'error: ' || sqlerrm; end if;
  end;
  return res;
end $f$;

do $$
declare
  v_admin uuid; v_s1 uuid; v_s2 uuid;
  v_bp uuid; v_keys uuid; v_lost1 uuid; v_claim uuid;
begin
  select id into v_admin from public.profiles where role = 'admin'   order by created_at limit 1;
  select id into v_s1    from public.profiles where role = 'student' order by created_at limit 1;
  select id into v_s2    from public.profiles where role = 'student' order by created_at limit 1 offset 1;

  if v_admin is null or v_s1 is null or v_s2 is null then
    raise exception 'Need 1 admin and 2 students in public.profiles.';
  end if;

  -- clean leftovers from an earlier failed run, then build fixtures (all owned by student 1)
  delete from public.found_items  where title like '[RLSTEST]%';
  delete from public.lost_items   where title like '[RLSTEST]%';
  delete from public.notifications where message = 'RLS-TEST';

  insert into public.found_items (user_id, title, category, found_location, date_found)
    values (v_s1, '[RLSTEST] backpack', 'Others', 'Library', current_date) returning id into v_bp;
  insert into public.found_items (user_id, title, category, found_location, date_found)
    values (v_s1, '[RLSTEST] keys', 'Keys', 'Library', current_date) returning id into v_keys;
  insert into public.lost_items (user_id, title, category, last_seen_location, date_lost)
    values (v_s1, '[RLSTEST] calculator', 'Electronics', 'Library', current_date) returning id into v_lost1;
  insert into public.claims (found_item_id, claimant_id, message)
    values (v_bp, v_s2, 'It is mine, it has a pink umbrella inside.') returning id into v_claim;

  insert into public.notifications (user_id, message) values (v_s1, 'RLS-TEST');

  -- Ram #1 edit/delete someone else's post
  perform pg_temp.chk('T01 student edits another student''s FOUND item', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.found_items set title=%L where id=%L', 'hacked', v_bp)));
  perform pg_temp.chk('T02 student deletes another student''s FOUND item', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('delete from public.found_items where id=%L', v_bp)));
  perform pg_temp.chk('T03 student edits another student''s LOST item', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.lost_items set title=%L where id=%L', 'hacked', v_lost1)));
  perform pg_temp.chk('T04 student deletes another student''s LOST item', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('delete from public.lost_items where id=%L', v_lost1)));
  perform pg_temp.chk('T05 student posts an item as someone else', '^error:.*row-level security',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.lost_items (user_id,title,category,last_seen_location,date_lost) values (%L,%L,%L,%L,current_date)',
      v_s1, 'fake post', 'Others', 'Library')));

  -- Ram #2 approve/reject a claim
  perform pg_temp.chk('T06 student approves a claim by direct update', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.claims set status=''approved'' where id=%L', v_claim)));
  perform pg_temp.chk('T07 student calls review_claim()', '^error:.*Only admins',
    pg_temp.try_as(v_s2, 'authenticated', format('select public.review_claim(%L, ''approved'')', v_claim)));
  perform pg_temp.chk('T08 item owner (not admin) calls review_claim()', '^error:.*Only admins',
    pg_temp.try_as(v_s1, 'authenticated', format('select public.review_claim(%L, ''approved'')', v_claim)));

  -- Ram #3 change own role
  perform pg_temp.chk('T09 student makes themselves admin', '^error:.*permission denied',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.profiles set role=''admin'' where id=%L', v_s2)));
  perform pg_temp.chk('T10 student changes own email/student_id owner columns', '^error:.*permission denied',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.profiles set email=%L where id=%L', 'x@ustp.edu.ph', v_s2)));

  -- Ram #4 / #5 own item, same item twice
  perform pg_temp.chk('T11 student claims their OWN found item', '^error:.*row-level security',
    pg_temp.try_as(v_s1, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message) values (%L,%L,%L)', v_bp, v_s1, 'this is mine for sure')));
  perform pg_temp.chk('T12 student claims the same item twice', '^error:.*(duplicate key|unique)',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message) values (%L,%L,%L)', v_bp, v_s2, 'second try, same item')));
  perform pg_temp.chk('T13 student creates a claim already "approved"', '^error:.*row-level security',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message,status) values (%L,%L,%L,''approved'')', v_keys, v_s2, 'give me the keys now')));
  perform pg_temp.chk('T14 claim message too short (under 10)', '^error:.*(check constraint|violates|must be 10 to 1000)',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message) values (%L,%L,%L)', v_keys, v_s2, 'hi')));
  perform pg_temp.chk('T15 student claims as someone else (claimant_id spoof)', '^error:.*row-level security',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message) values (%L,%L,%L)', v_keys, v_s1, 'pretending to be student one')));

  -- Privacy
  perform pg_temp.chk('T16 student reads another student''s profile', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('select 1 from public.profiles where id=%L', v_s1)));
  perform pg_temp.chk('T17 student reads claims they did not make', '^ok rows=0$',
    pg_temp.try_as(v_s1, 'authenticated', format('select 1 from public.claims where claimant_id=%L', v_s2)));
  perform pg_temp.chk('T18 student reads another student''s notifications', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('select 1 from public.notifications where user_id=%L', v_s1)));
  perform pg_temp.chk('T19 student marks another student''s notification read', '^ok rows=0$',
    pg_temp.try_as(v_s2, 'authenticated', format('update public.notifications set is_read=true where user_id=%L', v_s1)));
  perform pg_temp.chk('T20 student edits notification text', '^error:.*permission denied',
    pg_temp.try_as(v_s1, 'authenticated', format('update public.notifications set message=%L where user_id=%L', 'x', v_s1)));

  -- Guests
  perform pg_temp.chk('T21 guest (not logged in) reads lost items', '^(ok rows=0|error:.*permission denied.*)$',
    pg_temp.try_as(null, 'anon', 'select 1 from public.lost_items'));
  perform pg_temp.chk('T22 guest reads found items', '^(ok rows=0|error:.*permission denied.*)$',
    pg_temp.try_as(null, 'anon', 'select 1 from public.found_items'));
  perform pg_temp.chk('T23 guest reads profiles', '^(ok rows=0|error:.*permission denied.*)$',
    pg_temp.try_as(null, 'anon', 'select 1 from public.profiles'));
  perform pg_temp.chk('T24 guest calls review_claim()', '^error:',
    pg_temp.try_as(null, 'anon', format('select public.review_claim(%L, ''approved'')', v_claim)));

  -- Storage
  perform pg_temp.chk('T25 student uploads into another student''s folder', '^error:.*row-level security',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into storage.objects (bucket_id,name) values (''item-images'', %L)', v_s1 || '/evil.png')));

  -- Things that SHOULD work (so we know the rules are not just blocking everything)
  perform pg_temp.chk('T26 student sees all lost items', '^ok rows=([1-9][0-9]*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'select 1 from public.lost_items'));
  perform pg_temp.chk('T27 student reads own profile', '^ok rows=1$',
    pg_temp.try_as(v_s2, 'authenticated', format('select 1 from public.profiles where id=%L', v_s2)));
  perform pg_temp.chk('T28 student reads own claims', '^ok rows=([1-9][0-9]*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'select 1 from public.claims'));
  perform pg_temp.chk('T29 student edits own found item', '^ok rows=1$',
    pg_temp.try_as(v_s1, 'authenticated', format('update public.found_items set description=%L where id=%L', 'edited by owner', v_bp)));
  perform pg_temp.chk('T30 student can submit a valid claim', '^ok rows=1$',
    pg_temp.try_as(v_s2, 'authenticated', format(
      'insert into public.claims (found_item_id,claimant_id,message) values (%L,%L,%L)', v_keys, v_s2, 'It has a red tag and a small bell.')));
  perform pg_temp.chk('T31 student marks own notification read', '^ok rows=1$',
    pg_temp.try_as(v_s1, 'authenticated', format('update public.notifications set is_read=true where user_id=%L and message=''RLS-TEST''', v_s1)));
  perform pg_temp.chk('T32 admin reads all profiles', '^ok rows=([3-9]|[1-9][0-9]+)$',
    pg_temp.try_as(v_admin, 'authenticated', 'select 1 from public.profiles'));
  perform pg_temp.chk('T33 admin reads all claims', '^ok rows=([1-9][0-9]*)$',
    pg_temp.try_as(v_admin, 'authenticated', 'select 1 from public.claims'));
  perform pg_temp.chk('T34 admin deletes a lost item', '^ok rows=1$',
    pg_temp.try_as(v_admin, 'authenticated', format('delete from public.lost_items where id=%L', v_lost1)));

  -- Full Definition-of-Done step 4
  perform pg_temp.chk('T35 admin approves: item claimed, claim approved, claimant notified',
    '^item=claimed claim=approved reviewed_by_admin=t notif=1$',
    pg_temp.t_approve(v_admin, v_claim));

  -- NEW (Dec 9): security features added by Trix (audit log, lockout table, backup, restore)
  perform pg_temp.chk('T36 student reads the audit log', '^(ok rows=0|error:.*(permission denied|row-level security).*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'select 1 from public.audit_logs'));
  perform pg_temp.chk('T37 student writes a fake audit log row directly', '^error:',
    pg_temp.try_as(v_s2, 'authenticated', 'insert into public.audit_logs (action) values (''fake'')'));
  perform pg_temp.chk('T38 student edits the audit log', '^(ok rows=0|error:.*(permission denied|row-level security).*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'update public.audit_logs set action = ''x'''));
  perform pg_temp.chk('T39 student deletes audit log rows', '^(ok rows=0|error:.*(permission denied|row-level security).*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'delete from public.audit_logs'));
  perform pg_temp.chk('T40 student reads the failed-login table', '^(ok rows=0|error:.*(permission denied|row-level security).*)$',
    pg_temp.try_as(v_s2, 'authenticated', 'select 1 from public.login_attempts'));
  perform pg_temp.chk('T41 student calls export_backup()', '^error:',
    pg_temp.try_as(v_s2, 'authenticated', 'select public.export_backup()'));
  perform pg_temp.chk('T42 guest calls export_backup()', '^error:',
    pg_temp.try_as(null, 'anon', 'select public.export_backup()'));
  perform pg_temp.chk('T43 student calls restore_backup()', '^error:',
    pg_temp.try_as(v_s2, 'authenticated', 'select public.restore_backup(''{}''::jsonb)'));
  perform pg_temp.chk('T44 guest calls restore_backup()', '^error:',
    pg_temp.try_as(null, 'anon', 'select public.restore_backup(''{}''::jsonb)'));
  perform pg_temp.chk('T45 admin reads the audit log', '^ok rows=[0-9]+$',
    pg_temp.try_as(v_admin, 'authenticated', 'select 1 from public.audit_logs'));
  perform pg_temp.chk('T46 admin can export a backup', '^ok rows=1$',
    pg_temp.try_as(v_admin, 'authenticated', 'select public.export_backup()'));

  -- remove the temporary rows (claims go with the found items)
  delete from public.found_items  where title like '[RLSTEST]%';
  delete from public.lost_items   where title like '[RLSTEST]%';
  delete from public.notifications where message = 'RLS-TEST';
end $$;

-- 'reset role' in case anything was left over, then show the report
select n, test, expected, actual, result from rls_results order by n;
