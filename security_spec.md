# Security Specification — Click&Clean Firestore Rules (Phase 0)

## 1. Data Invariants
1. **Strict Auth & Verification:** Every read/write requires `request.auth != null && request.auth.token.email_verified == true`.
2. **PII Isolation:** `/users/{userId}` (containing `email`) is readable and writable exclusively by `request.auth.uid == userId`. No blanket `isSignedIn()` reads exist anywhere.
3. **Master Gate Membership:** Every subcollection under `/households/{householdId}` (`profiles`, `tasks`, `shopping`, `bills`, `rewards`, `activity`) verifies membership against the parent household (`ownerId == request.auth.uid` or `exists(.../access/$(request.auth.uid))`).
4. **Immutable Ownership & Temporal Integrity:** `ownerId` and `createdAt` cannot be modified after document creation; `createdAt`/`updatedAt` must equal `request.time`.
5. **Strict Key Allowlisting & Size Bounds:** Every `create` checks `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` uses `affectedKeys().hasOnly(...)` combined with `isValid[Entity](incoming())`. Every string enforces `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$`.
6. **Join Protection:** A user can only join `/households/{householdId}/access/{uid}` for themselves (`uid == request.auth.uid`) as `'member'` when supplying the exact `inviteCode` stored on `/households/{householdId}`.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read/write** to `/users/u1` or `/households/h1` -> Denied (`request.auth == null`).
2. **Unverified email write** (`email_verified: false`) to `/households/h1/tasks/t1` -> Denied.
3. **PII snooping:** User B reading `/users/userA` -> Denied (`uid != userA`).
4. **UID spoofing on user profile creation:** User A creating `/users/userA` with `uid: "userB"` -> Denied.
5. **Cross-household access:** Non-member reading/writing `/households/h1/bills/b1` -> Denied by Master Gate.
6. **Shadow / ghost field injection:** Creating a task with an extra `{ isAdmin: true }` field -> Denied by `keys().hasOnly(...)`.
7. **Owner hijacking:** Member updating `/households/h1` to change `ownerId` -> Denied (`ownerId` immutable and update restricted to owner).
8. **Privilege escalation in `access`:** Joining `/households/h1/access/uidB` with `role: "owner"` -> Denied (`role == 'member'` enforced for invite join).
9. **Wrong invite code:** Joining `/households/h1/access/uidB` with `"WRONG1"` -> Denied (`inviteCode` mismatch).
10. **Path ID poisoning:** Creating `/households/h1/tasks/bad$id!` or a 500-char ID -> Denied by `isValidId()`.
11. **Type/boundary poisoning:** Updating a bill `amount` to `-50` or `"hack"` or a task `title` > 140 chars -> Denied by `isValidBill()` / `isValidTask()`.
12. **Client-forged timestamp:** Creating/updating any document with `updatedAt` != `request.time` -> Denied.
