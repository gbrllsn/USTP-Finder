// Owner: Sean. STUBS: Sean replaces the contents, keeps names and return format.
// Every function returns { data, error }.

/** message must be 10 to 1000 characters. Cannot claim own item or claim twice. */
export async function submitClaim(foundItemId, message) {
  return { data: null, error: null }
}

/** Each claim includes the found item title and image. */
export async function getMyClaims() {
  return { data: [], error: null }
}

/** Admin only. status optional: 'pending' | 'approved' | 'rejected'. */
export async function getAllClaims(status) {
  return { data: [], error: null }
}

/** Admin only. decision: 'approved' | 'rejected'. Approved sets the found item to 'claimed'. */
export async function reviewClaim(claimId, decision) {
  return { data: null, error: null }
}
