# OceanPulse Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified user whose `request.auth.uid == userId`.
2. Every `UserProfile` must enforce `uid == userId`, `createdAt == request.time` on creation, immutable `createdAt` and `uid` on update, and `focusArea in ['researcher', 'student', 'engineer']`.
3. A `SavedAcousticRun` at `/users/{userId}/savedRuns/{runId}` requires the parent `/users/{userId}` document to exist (`Master Gate`), must set `ownerId == request.auth.uid == userId`, and can only be read, listed, created, or deleted by its owner.
4. No unauthenticated or unverified user can read, list, create, update, or delete any document, and shadow/ghost fields are blocked via `keys().hasOnly(...)`.

## 2. Adversarial Payloads ("Dirty Dozen")
1. Unauthenticated read on `/users/userA`: DENIED (`request.auth == null`).
2. Cross-user read `/users/userB` signed in as `userA`: DENIED (`uid != userB`).
3. Unverified email write on `/users/userA`: DENIED (`email_verified != true`).
4. Identity spoofing `uid: "userB"` inside `/users/userA`: DENIED (`incoming().uid == userId`).
5. Shadow field injection `{ ..., isAdmin: true }` on `/users/userA`: DENIED (`keys().hasOnly(...)`).
6. Oversized `displayName` (1000 chars) on `/users/userA`: DENIED (`size() <= 80`).
7. Invalid `focusArea: "superuser"` on `/users/userA`: DENIED (`focusArea in [...]`).
8. Backdated `createdAt` timestamp on `/users/userA`: DENIED (`createdAt == request.time`).
9. Mutating immutable `uid` or `createdAt` on update to `/users/userA`: DENIED (`affectedKeys().hasOnly(['displayName', 'focusArea', 'updatedAt'])`).
10. Poisoned document ID `runId` containing spaces or > 128 chars on `/users/userA/savedRuns/{runId}`: DENIED (`isValidId(runId)`).
11. Cross-user list query on `/users/userB/savedRuns` as `userA`: DENIED (`userId == request.auth.uid` and `resource.data.ownerId == request.auth.uid`).
12. Invalid `predictedClass: "galactic"` or out-of-bounds `seaState: 99` on `/users/userA/savedRuns/run1`: DENIED (`isValidSavedAcousticRun`).
