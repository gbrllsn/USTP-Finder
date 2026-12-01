-- USTP-Finder database. Paste ALL of this into Supabase: SQL Editor > New query > Run.
-- Run it once on a fresh project.

-- ============ TABLES ============
create table profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  student_id text unique,
  email text,
  role text not null default 'student' check (role in ('student','admin')),
  created_at timestamptz default now()
);

create table lost_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 1000),
  category text not null,
  last_seen_location text not null,
  date_lost date not null,
  image_url text,
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz default now()
);

create table found_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null check (char_length(title) between 3 and 100),
  description text check (char_length(description) <= 1000),
  category text not null,
  found_location text not null,
  date_found date not null,
  image_url text,
  status text not null default 'open' check (status in ('open','claimed','returned')),
  created_at timestamptz default now()
);

create table claims (
  id uuid primary key default gen_random_uuid(),
  found_item_id uuid not null references found_items(id) on delete cascade,
  claimant_id uuid not null references profiles(id) on delete cascade,
  message text not null check (char_length(message) between 10 and 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  reviewed_by uuid references profiles(id),
  created_at timestamptz default now(),
  unique (found_item_id, claimant_id)
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz default now()
);

-- ============ INDEXES ============
create index on lost_items (created_at desc);
create index on found_items (created_at desc);
create index on lost_items (status, category);
create index on found_items (status, category);
create index on claims (found_item_id);
create index on claims (claimant_id);
create index on notifications (user_id, is_read);

-- ============ ADMIN CHECK ============
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

-- ============ TURN ON ROW LEVEL SECURITY ============
alter table profiles enable row level security;
alter table lost_items enable row level security;
alter table found_items enable row level security;
alter table claims enable row level security;
alter table notifications enable row level security;

-- ============ PROFILES ============
create policy "read own profile or admin" on profiles for select to authenticated
  using ((select auth.uid()) = id or public.is_admin());
create policy "update own profile" on profiles for update to authenticated
  using ((select auth.uid()) = id);
revoke update on profiles from authenticated;
grant update (full_name, student_id) on profiles to authenticated;

-- ============ LOST ITEMS ============
create policy "read lost" on lost_items for select to authenticated using (true);
create policy "insert own lost" on lost_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "update own or admin lost" on lost_items for update to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
create policy "delete own or admin lost" on lost_items for delete to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

-- ============ FOUND ITEMS ============
create policy "read found" on found_items for select to authenticated using (true);
create policy "insert own found" on found_items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "update own or admin found" on found_items for update to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());
create policy "delete own or admin found" on found_items for delete to authenticated
  using ((select auth.uid()) = user_id or public.is_admin());

-- ============ CLAIMS (students create, only admins review) ============
create policy "read own claims or admin" on claims for select to authenticated
  using ((select auth.uid()) = claimant_id or public.is_admin());
create policy "create own claim on open item not own" on claims for insert to authenticated
  with check (
    (select auth.uid()) = claimant_id
    and status = 'pending'
    and exists (select 1 from found_items f
                where f.id = found_item_id and f.status = 'open'
                and f.user_id <> (select auth.uid()))
  );
create policy "admin reviews claims" on claims for update to authenticated
  using (public.is_admin());

-- ============ NOTIFICATIONS ============
create policy "read own notifications" on notifications for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "update own notifications" on notifications for update to authenticated
  using ((select auth.uid()) = user_id);
revoke update on notifications from authenticated;
grant update (is_read) on notifications to authenticated;

-- ============ AUTO PROFILE ON SIGNUP + USTP EMAIL ONLY ============
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email not ilike '%@ustp.edu.ph' then
    raise exception 'A USTP email is required';
  end if;
  insert into public.profiles (id, full_name, student_id, email)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name',''),
          new.raw_user_meta_data->>'student_id',
          new.email);
  return new;
end; $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============ NOTIFY CLAIMANT WHEN A CLAIM IS REVIEWED ============
create function public.notify_claim_review() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status <> old.status then
    insert into public.notifications (user_id, message)
    values (new.claimant_id, 'Your claim was ' || new.status || '.');
  end if;
  return new;
end; $$;

create trigger on_claim_reviewed after update on claims
  for each row execute procedure public.notify_claim_review();

-- ============ STORAGE BUCKET AND POLICIES ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 5242880,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "public read item images" on storage.objects for select
  using (bucket_id = 'item-images');
create policy "upload to own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images'
              and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own folder or admin" on storage.objects for delete to authenticated
  using (bucket_id = 'item-images'
         and ((storage.foldername(name))[1] = (select auth.uid())::text
              or public.is_admin()));
