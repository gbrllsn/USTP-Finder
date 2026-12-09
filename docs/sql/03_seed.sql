-- USTP-Finder: 03 seed data (TEST DATA ONLY, never real student data)
-- Run AFTER you created the 3 test users in Supabase:
--   Dashboard > Authentication > Users > Add user > "Create new user", tick "Auto Confirm User"
--     admin.test@ustp.edu.ph
--     student1.test@ustp.edu.ph
--     student2.test@ustp.edu.ph
-- (They use @ustp.edu.ph so the email rule can stay ON the whole time.)
-- Passwords: make strong ones, share them with Trix privately, never in GitHub.
--
-- NOTE: category values match src/lib/constants.js. Location values are PLACEHOLDERS;
-- change them to match LOCATIONS in constants.js once the team agrees on the list.

do $$
declare
  v_admin uuid; v_s1 uuid; v_s2 uuid;
begin
  select id into v_admin from public.profiles where email = 'admin.test@ustp.edu.ph';
  select id into v_s1    from public.profiles where email = 'student1.test@ustp.edu.ph';
  select id into v_s2    from public.profiles where email = 'student2.test@ustp.edu.ph';

  if v_admin is null or v_s1 is null or v_s2 is null then
    raise exception 'Create the 3 test users first (see header of this file).';
  end if;

  update public.profiles set role = 'admin', full_name = 'Test Admin'
    where id = v_admin;
  update public.profiles set full_name = 'Test Student One', student_id = 'TEST-0001'
    where id = v_s1;
  update public.profiles set full_name = 'Test Student Two', student_id = 'TEST-0002'
    where id = v_s2;

  -- clear earlier seed rows so this script can be re-run
  delete from public.lost_items  where title like '[SEED]%';
  delete from public.found_items where title like '[SEED]%';

  insert into public.lost_items (user_id, title, description, category, last_seen_location, date_lost) values
    (v_s1, '[SEED] Black Casio calculator', 'fx-991 with a blue sticker on the back', 'Electronics', 'Library',   current_date - 3),
    (v_s1, '[SEED] Student ID (TEST-0001)', 'Fake test ID, do not treat as real',     'ID and Cards', 'Canteen',   current_date - 2),
    (v_s2, '[SEED] Grey umbrella',          'Folding umbrella with wooden handle',     'Accessories',  'Gym',       current_date - 5),
    (v_s2, '[SEED] Engineering notebook',   'Green cover, name inside',                'Books and Notes','Library', current_date - 1);

  insert into public.found_items (user_id, title, description, category, found_location, date_found) values
    (v_s1, '[SEED] Blue backpack',       'Found under a bench, has a water bottle inside', 'Wallet and Bags', 'Canteen', current_date - 2),
    (v_s1, '[SEED] Keys with red tag',   'Three keys on a red lanyard',                    'Keys',            'Gym',     current_date - 1),
    (v_s2, '[SEED] Black wallet',        'Leather wallet, no cash',                        'Wallet and Bags', 'Library', current_date - 4),
    (v_s2, '[SEED] White earphones',     'Wired earphones in a small pouch',               'Electronics',     'Library', current_date),
    (v_s2, '[SEED] Gray hoodie',         'Size M, plain',                                  'Clothing',        'Gym',     current_date - 6);

  -- one pending claim so the admin screen has something to review
  insert into public.claims (found_item_id, claimant_id, message)
  select f.id, v_s2, 'It is mine. It has a pink umbrella and a lunch box inside.'
    from public.found_items f
   where f.title = '[SEED] Blue backpack' and f.user_id = v_s1
  on conflict do nothing;
end $$;
