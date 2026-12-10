# USTP-Finder

A lost and found system for USTP students. Students report lost and found items, search and filter them, and claim an item they own. Admins review claims and manage items and users.

Built with React (Vite), Tailwind CSS and Supabase (PostgreSQL, Auth and Storage).

Source code: https://github.com/gbrllsn/USTP-Finder

## Features

**Students**
- Register and log in with a `@ustp.edu.ph` email (email confirmation required)
- Report lost or found items with a photo (JPEG, PNG or WebP, up to 5 MB)
- Browse, search and filter lost and found items
- Send a claim with "This is mine" on a found item
- My Posts (mark done, delete) and My Claims (track status)
- Notifications when a claim is approved or rejected
- Password rules shown while typing (10+ characters with upper, lower, number and symbol)

**Admins**
- Overview with totals (users, lost items, found items, pending claims)
- Approve or reject claims (an approved claim marks the item as claimed)
- View and delete any item
- View all users
- Audit log (logins, failed logins, lockouts, role changes, changes to items and claims) with a filter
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
2. Copy `.env.example` to `.env.local` and fill in the two values. They are in `env-for-grader.txt` in the submission folder:
   ```
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```
3. `npm run dev` and open http://localhost:5173
4. `npm run build` checks that the production build works

Use the publishable key only. Never use the secret or service_role key anywhere in this project.

## Test accounts

For testing only. No real student data is used.

| Role | Email | Password |
|---|---|---|
| Admin | trix@ustp.edu.ph | Trix123 |
| Student | sean@ustp.edu.ph | Sean123 |
| Student | rich@ustp.edu.ph | Rich123 |

The system has two roles: admin and student (student is the standard user role). Accounts created before the password rules keep their old passwords. New sign-ups need 10 or more characters with upper case, lower case, a number and a symbol.

## The 8 security features: where to see each

| # | Feature | How to see it |
|---|---|---|
| 1 | Secure login | Supabase table `auth.users`: `encrypted_password` holds salted bcrypt hashes (`$2a$...`) |
| 2 | Password rules and lockout | `/register` shows a live checklist. Five wrong passwords on `/login` lock the account for 15 minutes |
| 3 | Roles | Log in as admin to see the Admin menu. A student opening `/admin` is sent back to the dashboard |
| 4 | Audit log | Admin, Audit log |
| 5 | Intrusion alert | After a lockout, every admin gets a notification on the Alerts page |
| 6 | Encryption | Table `claims`: `message` reads `[encrypted]` and `message_enc` is AES-256 ciphertext. Admin, Claims shows it decrypted |
| 7 | Backup and restore | Admin, Backup: download a backup, delete an item, restore it from the file |
| 8 | Input validation | Titles, messages and files are checked in the page and the database. Queries are parameterized, so `' OR 1=1 --` is treated as plain text |

## Database

The database is already set up in the shared Supabase project. To rebuild it, run each file once, in this order, in the Supabase SQL Editor:

1. `docs/schema.sql`: tables, Row Level Security (RLS) rules, triggers and photo storage
2. `docs/sql/02_sean_additions.sql`: `review_claim` function and extra indexes
3. `docs/security-features.sql`: password rules support, lockout and audit log
4. `docs/intrusion-alert.sql`: failed-login and role-change alerts
5. `docs/encryption.sql`: AES-256 encryption of claim messages
6. `docs/backup.sql`: backup and restore functions

Tests: `docs/sql/04_rls_tests.sql`, with results in `docs/rls-tests.md`. Setup notes: `docs/database-setup.md`.

## Security

- Passwords are stored as salted bcrypt hashes by Supabase Auth, never as plain text
- Password rules and a 15-minute lockout after 5 failed logins
- Claim messages are encrypted with AES-256 and decrypted only for admins and the sender
- Only `@ustp.edu.ph` emails can register (database trigger)
- Roles are enforced by the database with RLS, not only by the pages. A student cannot edit or delete another student's post, approve a claim, read other people's claims or notifications, or make themselves admin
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

## Team

| Member | Role |
|---|---|
| Trix John Villaceran | Setup, login, items services, pages, password rules, lockout, audit log, encryption, backup |
| Sean Torres (group leader) | Database security (RLS), claims, notifications and admin services |
| Rich Mhyc Villaver | Notifications page, UI polish |
| Ram Caesar Philip Gica | Landing and design, security tests |
| Jennifer Barnedo | Test plan and bug reports |

## Status

Done: login and roles, items, claims, notifications, admin pages, password rules, lockout, audit log, AES-256 claim messages, backup and restore, intrusion alerts, Landing and 404 pages.
Known limits: the lockout is enforced by the app, not the Supabase server, and the encryption key is stored in the same database in a table the app cannot read.
In progress: input and upload tests, Security Pack documents, Vercel deployment.