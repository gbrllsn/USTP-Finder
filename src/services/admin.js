// Owner: Sean. STUBS: Sean replaces the contents, keeps names and return format.
// All functions are admin only.

/** data: { users, lostItems, foundItems, pendingClaims } */
export async function getAdminStats() {
  return { data: { users: 0, lostItems: 0, foundItems: 0, pendingClaims: 0 }, error: null }
}

/** type: 'lost' | 'found' */
export async function adminListItems(type) {
  return { data: [], error: null }
}

export async function adminDeleteItem(type, id) {
  return { data: null, error: null }
}

export async function adminListUsers() {
  return { data: [], error: null }
}
