-- USTP-Finder: 02 Sean additions (run AFTER 01_schema_and_rls.sql)
-- Safe to re-run: uses "create or replace" and "if not exists".

-- 1) Extra indexes for My Posts / admin lists
create index if not exists lost_items_user_idx  on lost_items (user_id);
create index if not exists found_items_user_idx on found_items (user_id);

-- 2) Atomic claim review.
--    The claim update and the found-item update happen together or not at all.
--    Only admins can run it (checked inside, so students calling it directly get an error).
create or replace function public.review_claim(p_claim_id uuid, p_decision text)
returns public.claims
language plpgsql security definer set search_path = '' as $$
declare
  v_claim public.claims;
  v_item_status text;
begin
  if not public.is_admin() then
    raise exception 'Only admins can review claims';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected';
  end if;

  select * into v_claim from public.claims where id = p_claim_id for update;
  if not found then
    raise exception 'Claim not found';
  end if;
  if v_claim.status <> 'pending' then
    raise exception 'This claim was already %', v_claim.status;
  end if;

  if p_decision = 'approved' then
    select status into v_item_status from public.found_items
      where id = v_claim.found_item_id for update;
    if v_item_status <> 'open' then
      raise exception 'This item is no longer open (it is %)', v_item_status;
    end if;
    update public.found_items set status = 'claimed'
      where id = v_claim.found_item_id;
  end if;

  update public.claims
     set status = p_decision, reviewed_by = (select auth.uid())
   where id = p_claim_id
   returning * into v_claim;

  return v_claim;
end; $$;

revoke all on function public.review_claim(uuid, text) from public, anon;
grant execute on function public.review_claim(uuid, text) to authenticated;

-- 3) Friendlier notification text (includes the item title)
create or replace function public.notify_claim_review() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_title text;
begin
  if new.status <> old.status then
    select title into v_title from public.found_items where id = new.found_item_id;
    insert into public.notifications (user_id, message)
    values (new.claimant_id,
            'Your claim for "' || coalesce(v_title, 'an item') || '" was ' || new.status || '.');
  end if;
  return new;
end; $$;
