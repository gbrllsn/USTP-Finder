# USTP-Finder

A lost and found system for USTP students. Students report lost and found items, search and filter them, and claim an item they own. Admins review claims and manage items and users.

Built with React (Vite), Tailwind CSS and Supabase (PostgreSQL, Auth and Storage).

## Features

**Students**
- Register and log in with a `@ustp.edu.ph` email (email confirmation required)
- Report lost or found items with a photo (JPEG, PNG or WebP, up to 5 MB)
- Browse, search and filter lost and found items
- Send a claim with "This is mine" on a found item
- My Posts (edit, mark done, delete) and My Claims (track status)
- Notifications when a claim is approved or rejected
- Password rules shown while typing (10+ characters with upper, lower, number and symbol)

**Admins**
- Overview with totals (users, lost items, found items, pending claims)
- Approve or reject claims (an approved claim marks the item as claimed)
- View and delete any item
- View all users
- Audit log (logins, failed logins, lockouts, role changes, deletes) with a filter
- Back up and restore items, claims and notifications
- Security alerts when an account is locked or a role changes

## Tech stack

| Part | Tool |
|---|---|
| Front end | React (Vite), Tailwind CSS |
| Back end | Supabase (PostgreSQL, Auth, Storage, Row Level Security) |
| Hosting | Vercel (see `vercel.json`) |

## Run it locally

1. Install Node.js (LTS), then run `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Supabase URL and publishable key (ask Trix, privately):
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. `npm run dev` and open http://localhost:5173
4. `npm run build` checks that the production build works

Use the publishable key only. Never use the secret or service_role key anywhere in this project.

## Test accounts

The team uses test accounts in the shared Supabase project, such as `admin.test@ustp.edu.ph` (admin) and `student1.test@ustp.edu.ph` (student). Ask Sean or Trix for the passwords privately. Never put passwords or real student data in this repository.

## Database

The database already exists in the shared Supabase project. Do not run the SQL again.

- `docs/schema.sql`: tables, Row Level Security (RLS) rules, triggers and photo storage
- `docs/sql/02_sean_additions.sql`: `review_claim` function (approves or rejects a claim in one step) and extra indexes
- `docs/sql/04_rls_tests.sql`: database security tests, results in `docs/rls-tests.md`
- `docs/intrusion-alert.sql`: failed-login and role-change alerts
- `docs/database-setup.md`: setup notes

## Security

- Passwords are stored as salted bcrypt hashes by Supabase Auth, never as plain text
- Password rules and a 15-minute lockout after 5 failed logins
- Claim messages are encrypted with AES-256 and decrypted only for admins
- Only `@ustp.edu.ph` emails can register (database trigger)
- Roles (admin and student) are enforced by the database with RLS, not only by the pages. A student cannot edit or delete another student's post, approve a claim, read other people's claims or notifications, or make themselves admin
- Photo uploads are limited to JPEG, PNG and WebP, 5 MB, and each student can only write to their own folder
- No secret keys in the code. `.env.local` is never committed

## Project structure

```
docs/          Contract, database SQL, test results
public/        Static files
src/
  components/  Shared UI (navbar, etc.)
  context/     Login and user state
  lib/         Supabase client and constants
  pages/       One file per page
  services/    All database calls (see docs/services.md)
```

Every service function returns `{ data, error }`. See `docs/services.md` for the exact names and fields.

## Team rules

- Never push to `main`. Use a branch and open a Pull Request.
- Never commit `.env.local` or any secret key.
- Only edit your own files (see `docs/services.md`).
- Keep pull requests small, one task each, and review within 24 hours.

## Team

| Member | Role |
|---|---|
| Trix John Villaceran | Setup, login, items services and main pages |
| Sean Torres (group leader) | Database security (RLS), claims, notifications and admin services |
| Rich Mhyc Villaver | Notifications page, UI polish |
| Ram Caesar Philip Gica | Landing and design, security tests |
| Jennifer Barnedo | Test plan and bug reports |

## Status

Done: login and roles, items, claims, notifications, admin pages, password rules, lockout, audit log, AES-256 claim messages, backup and restore, intrusion alerts, Landing and 404 pages.
In progress: moving lockout and login logging fully to the server, input and upload tests, Security Pack documents, Vercel deployment.
