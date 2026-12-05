# Sean's part: database, security, claims, notifications, admin

## UPDATE (Trix already created the database and test accounts)
Do NOT run `01_schema_and_rls.sql` or `03_seed.sql` on the shared project. Only:
1. Run `02_sean_additions.sql` once (adds the `review_claim` function used by `reviewClaim`; safe to re-run).
2. Run `04_rls_tests.sql`, write the result into `docs/rls-tests.md`.
3. Copy `src/services/*.js` into the repo (replacing the stubs) and open the PRs in section B.
Sections A below are only for building a fresh project from zero.

## A. Supabase setup (do in this order)

1. supabase.com > New project (name `ustp-finder`). Save the database password in a password manager, not in the chat or GitHub.
2. **SQL Editor** > run these files in order, one at a time (paste whole file, Run):
   1. `docs/sql/01_schema_and_rls.sql` (tables, RLS, triggers, storage). If it errors, send Trix the exact text.
   2. `docs/sql/02_sean_additions.sql` (atomic `review_claim`, extra indexes, nicer notification text).
3. **Authentication > Providers > Email**: keep "Confirm email" ON (the contract needs sign up, confirm, log in).
4. **Authentication > URL Configuration**: Site URL `http://localhost:5173` for now. In week 4 add the Vercel URL (Trix does this).
5. **Test accounts**: Authentication > Users > Add user > Create new user, tick **Auto Confirm User**:
   - `admin.test@ustp.edu.ph`, `student1.test@ustp.edu.ph`, `student2.test@ustp.edu.ph`
   - These use @ustp.edu.ph, so the USTP email rule stays ON the whole time and nothing needs turning back on in week 4.
   - Use strong passwords. Send them to Trix privately.
6. Run `docs/sql/03_seed.sql` (makes admin.test an admin, adds sample posts and one pending claim).
7. Run `docs/sql/04_rls_tests.sql`. Every row should say PASS (35 tests). Any FAIL: stop and fix before sending keys.
8. **Project Settings > API Keys**: send Trix ONLY the Project URL and the **publishable** key, by private message.
   NEVER send or use the **secret** / service_role key anywhere.
9. Storage > check bucket `item-images` exists (public, 5 MB, jpeg/png/webp).

## B. Files and branches (never push to main, one small PR each)

| Branch | Files | Notes |
|---|---|---|
| `docs/database-sql` | `docs/sql/*.sql`, `docs/database-setup.md` | do first |
| `feature/claims-service` | `src/services/claims.js` | replaces Trix's stub, tell Trix first |
| `feature/notifications-service` | `src/services/notifications.js` | replaces stub |
| `feature/admin-service` | `src/services/admin.js` | replaces stub |

```
git checkout main
git pull origin main
git checkout -b feature/claims-service
git add .
git commit -m "feat: claims service"
git push -u origin feature/claims-service
```
Then Compare and pull request, 2 lines, tag Trix.

Before opening each PR: `npm run dev` must run with no red errors. The services import
`{ supabase }` from `../lib/supabaseClient`. **Check Trix's file exports it that way** (named export). If it is a default export, ask Trix which one to use; do not edit his file.

## C. What Rich needs to know (post in the group)

Shapes returned by my functions:

- `submitClaim(foundItemId, message)` -> `{ data: claim, error }`. Error texts are ready to show: "You cannot claim your own item.", "You have already claimed this item.", "This item is no longer open for claims.", message length errors.
- `getMyClaims()` -> `{ data, count, error }`; each claim has `status`, `message`, `created_at`, and `found_item: { id, title, image_url, status }`.
- `getAllClaims(status?)` -> each claim also has `claimant: { full_name, email }`.
- `reviewClaim(claimId, 'approved' | 'rejected')` -> `{ data: claim, error }`. Approving sets the item to "claimed" and notifies the student automatically.
- `getMyNotifications()` -> `{ data, count, error }`, rows `{ id, message, is_read, created_at }`.
- `getUnreadCount()` -> `{ data: number, error }`.
- `markNotificationRead(id)` -> `{ data: row, error }`.
- `getAdminStats()` -> `data: { users, lostItems, foundItems, pendingClaims }`.
- `adminListItems('lost' | 'found')` -> items plus `poster: { full_name, email }`.
- `adminDeleteItem(type, id)`, `adminListUsers()` -> `{ data, count, error }`.

## D. Week 3 and 4 checklist

- [ ] Week 3: seed data in, RLS retest (file 04) all PASS after each big merge
- [ ] Week 4: confirm the USTP email rule is still ON (try signing up with a gmail address, it must fail)
- [ ] Week 4: final RLS retest on the real project, send results to Ram for `docs/security-tests.md`
- [ ] Confirm no secret key in GitHub (search repo for `service_role` and `eyJ`)
- [ ] Remove or keep test accounts? Keep until Jenifer signs off, then delete them in Authentication > Users

## E. Known limits (kept simple on purpose)

- If an item has several pending claims, approving one does not auto-reject the others. The admin rejects them by hand.
- A student can mark their own found item "claimed" or "returned" by editing it (they own it). Only admins can approve claims.
- The SQL was written to match the project brief and checked by reading; run file 04 to prove it on your project.
