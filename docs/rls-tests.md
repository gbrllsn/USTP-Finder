# RLS / database security tests (Sean)

Run `docs/sql/04_rls_tests.sql` in the Supabase SQL Editor (after `02_sean_additions.sql`).
It signs in as a student, the admin, and a guest inside the database, tries each action, and prints PASS or FAIL.
It uses only existing test accounts, builds its own `[RLSTEST]` rows and deletes them at the end. Nothing real is touched.

**Result of the last run:** date: ____  |  PASS: __ / 46 (T36 to T46 are new, run again)  |  FAIL: __  |  run by: Sean

| ID | Test | Should be | Result |
|---|---|---|---|
| T01 | student edits another student's FOUND item | Blocked | |
| T02 | student deletes another student's FOUND item | Blocked | |
| T03 | student edits another student's LOST item | Blocked | |
| T04 | student deletes another student's LOST item | Blocked | |
| T05 | student posts an item as someone else | Blocked | |
| T06 | student approves a claim by direct update | Blocked | |
| T07 | student calls review_claim() | Blocked | |
| T08 | item owner (not admin) calls review_claim() | Blocked | |
| T09 | student makes themselves admin | Blocked | |
| T10 | student changes own email/student_id owner columns | Blocked | |
| T11 | student claims their OWN found item | Blocked | |
| T12 | student claims the same item twice | Blocked | |
| T13 | student creates a claim already "approved" | Blocked | |
| T14 | claim message too short (under 10) | Blocked | |
| T15 | student claims as someone else (claimant_id spoof) | Blocked | |
| T16 | student reads another student's profile | Blocked | |
| T17 | student reads claims they did not make | Blocked | |
| T18 | student reads another student's notifications | Blocked | |
| T19 | student marks another student's notification read | Blocked | |
| T20 | student edits notification text | Blocked | |
| T21 | guest (not logged in) reads lost items | Blocked | |
| T22 | guest reads found items | Blocked | |
| T23 | guest reads profiles | Blocked | |
| T24 | guest calls review_claim() | Blocked | |
| T25 | student uploads into another student's folder | Blocked | |
| T26 | student sees all lost items | Allowed | |
| T27 | student reads own profile | Allowed | |
| T28 | student reads own claims | Allowed | |
| T29 | student edits own found item | Allowed | |
| T30 | student can submit a valid claim | Allowed | |
| T31 | student marks own notification read | Allowed | |
| T32 | admin reads all profiles | Allowed | |
| T33 | admin reads all claims | Allowed | |
| T34 | admin deletes a lost item | Allowed | |
| T35 | admin approves: item claimed, claim approved, claimant notified | Allowed | |
| T36 | student reads the audit log | Blocked | |
| T37 | student writes a fake audit log row directly | Blocked | |
| T38 | student edits the audit log | Blocked | |
| T39 | student deletes audit log rows | Blocked | |
| T40 | student reads the failed-login table | Blocked | |
| T41 | student calls export_backup() | Blocked | |
| T42 | guest calls export_backup() | Blocked | |
| T43 | student calls restore_backup() | Blocked | |
| T44 | guest calls restore_backup() | Blocked | |
| T45 | admin reads the audit log | Allowed | |
| T46 | admin can export a backup | Allowed | |

## Not covered here (UI level, Ram's `docs/security-tests.md`)
- Guest or student opening `/admin` in the browser, Back button after logout, refresh while logged in
- Upload over 5 MB, PDF, renamed .exe (UI shows error; bucket also limits type and size)
- Script tag in a title shows as plain text
- No secret key visible in DevTools or page source

## If a test fails
Open a GitHub Issue (security and database go to Sean) with the test ID, the `expected` and `actual` columns, and a screenshot.

## Run log
- 2026-12-03: first run 34/35. T35 failed only because the script expected the text "true" but Postgres prints "t". Behavior was correct (item claimed, claim approved, admin recorded, claimant notified). Script fixed; update this line after you rerun.
