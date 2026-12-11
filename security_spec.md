# Security Specification — AttritionLens

## 1. Data Invariants
- All user PII (`email`, `displayName`, `photoURL`) is isolated under `/users/{userId}/private/profile`.
- Only the verified owner (`request.auth.uid == userId` and `request.auth.token.email_verified == true`) can read, create, or update their private profile document.
- `uid` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
- No collection permits blanket `list` or cross-user reads.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/users/uid123/private/profile` -> `PERMISSION_DENIED`
2. Cross-user read by `uid999` on `/users/uid123/private/profile` -> `PERMISSION_DENIED`
3. Unverified email write (`email_verified: false`) -> `PERMISSION_DENIED`
4. Shadow field injection (`{ ..., isAdmin: true }`) on create -> `PERMISSION_DENIED`
5. Shadow field update (`affectedKeys` includes `role`) -> `PERMISSION_DENIED`
6. Spoofed `uid` mismatch (`uid: "other"`) -> `PERMISSION_DENIED`
7. Oversized `userId` path variable (> 128 chars or invalid chars) -> `PERMISSION_DENIED`
8. Oversized `displayName` (> 120 chars) -> `PERMISSION_DENIED`
9. Client-forged `createdAt` timestamp != `request.time` -> `PERMISSION_DENIED`
10. Mutating `createdAt` or `uid` on update -> `PERMISSION_DENIED`
11. Writing to arbitrary document ID other than `profile` -> `PERMISSION_DENIED`
12. `list` query on `/users/{userId}/private` by non-owner -> `PERMISSION_DENIED`
