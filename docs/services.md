# USTP-Finder: Shared Contract

Everyone follows this exactly so our code fits together.
If you need a new function or field, message the owner of that file. Do not create your own version.

## Folder structure
- src/assets: images, logo, icons (Ram)
- src/components: shared UI (Rich), ProtectedRoute (Trix)
- src/context/AuthContext.jsx (Trix)
- src/lib/supabaseClient.js, src/lib/constants.js (Trix)
- src/pages: all pages
- src/services: all service functions
- docs: documents, SQL, test plan

## Routes and page owners
- / Landing.jsx (public): Ram
- /login Login.jsx (public): Rich
- /register Register.jsx (public): Rich
- /dashboard Dashboard.jsx: Rich
- /lost LostList.jsx: Rich
- /found FoundList.jsx: Rich
- /lost/new ReportLost.jsx: Rich
- /found/new ReportFound.jsx: Rich
- /lost/:id LostDetails.jsx: Rich
- /found/:id FoundDetails.jsx (has claim button): Rich
- /my-posts MyPosts.jsx: Rich
- /my-claims MyClaims.jsx: Rich
- /notifications Notifications.jsx: Rich
- /admin AdminDashboard.jsx (admin only): Rich
- /admin/claims AdminClaims.jsx (admin only): Rich
- /admin/items AdminItems.jsx (admin only): Rich
- /admin/users AdminUsers.jsx (admin only): Rich
- * NotFound.jsx: Ram

Only Trix edits App.jsx.

## Constants (src/lib/constants.js, owned by Trix)
Pages must use CATEGORIES and LOCATIONS for dropdowns. Do not hardcode your own.

## Return format
Every service function is async and returns { data, error }.
- error is null on success, or a plain text message (string) on failure.
- Lists also return count: { data, count, error }.
- Pages must always check error and show it to the user.

## Filters object (getLostItems, getFoundItems)
{ search, category, location, status, dateFrom, dateTo, page, pageSize }
All optional. page starts at 1. Default pageSize is 12. Search matches title and description.

## Services

### src/services/imageUpload.js (Trix)
- validateImage(file): null if ok, or an error message (jpeg, png or webp, max 5MB)
- uploadItemImage(file): { url, error }. Saves to item-images at userId/timestamp-filename

### src/services/lostItems.js (Trix)
- createLostItem(values, imageFile): values = title, description, category, last_seen_location, date_lost. imageFile optional
- getLostItems(filters): { data, count, error }
- getLostItem(id)
- getMyLostItems()
- markLostResolved(id)
- deleteLostItem(id)
- updateLostItem(id, values)

### src/services/foundItems.js (Trix)
- createFoundItem(values, imageFile): values = title, description, category, found_location, date_found
- getFoundItems(filters): { data, count, error }
- getFoundItem(id)
- getMyFoundItems()
- markFoundReturned(id)
- deleteFoundItem(id)
- updateFoundItem(id, values)

### src/services/claims.js (Sean)
- submitClaim(foundItemId, message): message 10 to 1000 chars. Cannot claim own item or claim twice
- getMyClaims(): includes found item title and image
- getAllClaims(status): admin only. Includes claimant name, email and the found item
- reviewClaim(claimId, decision): admin only. "approved" or "rejected". Approved sets the found item to "claimed"

### src/services/notifications.js (Sean)
- getMyNotifications()
- getUnreadCount()
- markNotificationRead(id)

### src/services/admin.js (Sean)
- getAdminStats(): data = { users, lostItems, foundItems, pendingClaims }
- adminListItems(type): "lost" or "found"
- adminDeleteItem(type, id)
- adminListUsers()

### src/context/AuthContext.jsx (Trix)
useAuth() gives: user, profile, isAdmin, loading, signUp({ email, password, fullName, studentId }), signIn({ email, password }), signOut()

## Database fields
- lost_items: id, user_id, title, description, category, last_seen_location, date_lost, image_url, status (open | resolved), created_at
- found_items: id, user_id, title, description, category, found_location, date_found, image_url, status (open | claimed | returned), created_at
- claims: id, found_item_id, claimant_id, message, status (pending | approved | rejected), reviewed_by, created_at
- notifications: id, user_id, message, is_read, created_at
- profiles: id, full_name, student_id, email, role (student | admin), created_at

## Test accounts
Testing only, never real data. Format: yourname@ustp.edu.ph / Yourname123. Trix is the admin.