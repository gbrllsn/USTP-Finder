# USTP-Finder — Combined Security Pack

**Project:** USTP-Finder  
**Date:** December 10, 2026  
**Status:** Verified (46/46 RLS Tests Passing, 8 Live Triggers Documented, Audit Logs Verified)

---

## 1. Executive Summary & Access Controls

USTP-Finder enforces defense-in-depth security across authentication, Row Level Security (RLS), field-level encryption, audit logging, and administrative backups:

* **Domain-Restricted Registration (`on_auth_user_created`):** Automatically creates user profiles on signup via `handle_new_user()` and rejects email addresses outside the `@ustp.edu.ph` domain.
* **Row Level Security (RLS):** Enabled across all `public` tables (`profiles`, `lost_items`, `found_items`, `claims`, `notifications`, `audit_logs`, `login_attempts`, `app_secrets`). Students can only modify their own items and read their own claims and notifications; unauthenticated guests have zero direct table access.
* **Admin-Only Privileged Actions:** Claim reviews (`review_claim()`), role changes, audit log reads, and database backups/restores require `public.is_admin()`.

---

## 2. Automated RLS & Privilege Test Suite (`04_rls_tests.sql`)

* **Suite Location:** `docs/sql/04_rls_tests.sql` & `docs/rls-tests.md`
* **Final Retest Result:** **46 / 46 PASS** (verified December 10, 2026)
* **Coverage Summary:**
  * **T01–T20 (Cross-Student Isolation):** Blocks unauthorized edits/deletes on lost and found items, direct claim approvals, privilege escalation to `admin`, owner column tampering, self-claims, duplicate claims, short claim messages (`< 10` characters), claimant spoofing, and notification tampering.
  * **T21–T25 (Guest & Storage Isolation):** Blocks unauthenticated read/RPC access and prevents cross-user storage bucket uploads.
  * **T26–T35 (Authorized Workflows):** Confirms valid student reads/writes and atomic admin claim approvals (`review_claim()`) with automated claimant notifications (`notify_claim_review()`).
  * **T36–T46 (Audit, Lockout & Backup Controls):** Confirms `audit_logs` immutability and admin-only read access (72 rows verified on T45), `login_attempts` isolation, and admin-only execution of `export_backup()` and `restore_backup()`.

---

## 3. Encryption, Backups & Login Lockout Verification

* **Claims Encryption (`claims_encrypt` & `get_claim_message`):**
  * Plaintext claim messages are validated (`10` to `1000` characters), encrypted on insert via `extensions.pgp_sym_encrypt(..., 'cipher-algo=aes256')`, and masked as `[encrypted]` in `public.claims`.
  * The symmetric encryption key (`claims_key`) is stored in `public.app_secrets`, which has Row Level Security enabled with **no access policies**, preventing all direct client or API reads.
* **Admin-Only Backups (`export_backup` & `restore_backup`):**
  * Both functions execute as `SECURITY DEFINER` with `SET search_path TO ''` and explicitly reject non-admin callers (`if not public.is_admin() then raise exception 'Not allowed'; end if;`). Every export and restore operation records an audit trail entry in `public.audit_logs`.
* **Brute-Force Login Lockout (`record_failed_login` & `login_lock_seconds`):**
  * Tracks failed attempts in `public.login_attempts` over a rolling 15-minute window, locks accounts for 15 minutes upon reaching 5 failed attempts, logs `login_failed` and `account_locked` events, and alerts admins via `public.notifications`.
  * **Accepted Risk Resolution (`record_failed_login`):** `record_failed_login(p_email)` remains callable by `anon` and accepts arbitrary email strings so pre-authentication lockout timers can be enforced prior to login. The table flooding risk is accepted for the current deployment scope and mitigated by automatic row pruning (`delete from public.login_attempts where attempted_at < now() - interval '1 day'`) executed on every invocation.

---

## 4. Live Database Functions & Triggers (`security_features_snapshot.sql`)

All 10 security functions and 8 live triggers are documented in `docs/sql/security_features_snapshot.sql`:

| Trigger Name | Table | Event | Handler Function | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `audit_claims` | `public.claims` | `INSERT, UPDATE, DELETE` | `audit_row()` | Logs claim mutations to `audit_logs` |
| `audit_found` | `public.found_items` | `INSERT, UPDATE, DELETE` | `audit_row()` | Logs found-item mutations to `audit_logs` |
| `audit_lost` | `public.lost_items` | `INSERT, UPDATE, DELETE` | `audit_row()` | Logs lost-item mutations to `audit_logs` |
| `audit_profiles_role` | `public.profiles` | `UPDATE OF role` | `audit_role_change()` | Logs role changes and alerts admins |
| `claims_encrypt_ins` | `public.claims` | `BEFORE INSERT` | `claims_encrypt()` | Validates length and encrypts claim message with AES-256 |
| `claims_encrypt_upd` | `public.claims` | `BEFORE UPDATE` | `claims_encrypt()` | Preserves encrypted ciphertext and prevents tampering |
| `on_auth_user_created` | `auth.users` | `AFTER INSERT` | `handle_new_user()` | Enforces `@ustp.edu.ph` domain & creates profile |
| `on_claim_reviewed` | `public.claims` | `AFTER UPDATE` | `notify_claim_review()` | Sends claimant notification on claim review |

---

## 5. Audit Log Verification Output

Verified live in Supabase SQL Editor (`public.audit_logs`) across authentication events (`login`, `logout`) and item/claim lifecycle mutations (`insert`, `delete`):

| created_at | actor_email | action | table_name | record_id | details |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `2026-12-10 02:13:43.574447+00` | `demo.student@ustp.edu.ph` | `login` | `null` | `null` | `{}` |
| `2026-12-10 02:13:13.150992+00` | `demo.admin@ustp.edu.ph` | `logout` | `null` | `null` | `{}` |
| `2026-12-10 02:13:13.126648+00` | `demo.admin@ustp.edu.ph` | `logout` | `null` | `null` | `{}` |
| `2026-12-10 02:13:12.88897+00` | `demo.admin@ustp.edu.ph` | `logout` | `null` | `null` | `{}` |
| `2026-12-10 02:13:12.88897+00` | `demo.admin@ustp.edu.ph` | `logout` | `null` | `null` | `{}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `insert` | `found_items` | `e3c63f92-93ca-41b1-9be7-caa393739f1c` | `{"title":"[RLSTEST] backpack"}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `insert` | `found_items` | `1b73f170-9a8b-4293-8215-2c098a730fdc` | `{"title":"[RLSTEST] keys"}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `insert` | `lost_items` | `1a86603f-3333-43c5-a425-3355e5acffc0` | `{"title":"[RLSTEST] calculator"}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `insert` | `claims` | `b3acc2a8-6ff6-4eb4-b727-1fe12e701d8b` | `{"title":null}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `delete` | `found_items` | `e3c63f92-93ca-41b1-9be7-caa393739f1c` | `{"title":"[RLSTEST] backpack"}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `delete` | `found_items` | `1b73f170-9a8b-4293-8215-2c098a730fdc` | `{"title":"[RLSTEST] keys"}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `delete` | `claims` | `b3acc2a8-6ff6-4eb4-b727-1fe12e701d8b` | `{"title":null}` |
| `2026-12-09 12:21:04.034084+00` | `null` | `delete` | `lost_items` | `1a86603f-3333-43c5-a425-3355e5acffc0` | `{"title":"[RLSTEST] calculator"}` |