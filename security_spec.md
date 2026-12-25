# Cadence Security Specification

## 1. Data Invariants
1. Every document inside `/users/{userId}` and its subcollections (`likedItems`, `playlists`, `playlists/{playlistId}/tracks`, `history`) belongs strictly to `userId` and is unreadable/unwritable by any other authenticated or unauthenticated user.
2. All writes require `request.auth != null && request.auth.token.email_verified == true`.
3. Every single-document path variable (`userId`, `itemId`, `playlistId`, `trackId`) must satisfy `isValidId(id)` (`size <= 128`, regex `^[a-zA-Z0-9_-]+$`).
4. Every string field enforces strict `.size()` bounds matching `firebase-blueprint.json`.
5. No shadow/ghost keys are accepted on `create` (`hasAll` + `hasOnly`) or `update` (`affectedKeys().hasOnly()`).
6. Immutable ownership and creation timestamps (`userId`, `ownerId`, `playlistId`, `itemId`, `trackId`, `createdAt`) cannot change after creation.
7. Server timestamps (`request.time`) are strictly enforced on `createdAt`, `updatedAt`, `addedAt`, and `playedAt`.
8. A playlist track document under `/users/{userId}/playlists/{playlistId}/tracks/{trackId}` can only be created or updated if the parent playlist document exists and is owned by `request.auth.uid`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Cross-user profile read**: User B attempts `GET /users/userA`. Expected: `PERMISSION_DENIED`.
2. **Unverified email write**: Signed-in user with `email_verified: false` creates `/users/{uid}/playlists/pl-1`. Expected: `PERMISSION_DENIED`.
3. **Owner spoofing**: User A creates `/users/userA/likedItems/song-1` with `ownerId: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Shadow field injection on create**: User A creates playlist with extra `{ "isAdmin": true }`. Expected: `PERMISSION_DENIED`.
5. **Shadow field injection on update**: User A updates playlist with `{ "name": "Mix", "verified": true }`. Expected: `PERMISSION_DENIED`.
6. **ID poisoning**: User A attempts `CREATE /users/userA/likedItems/invalid$id!with..spaces`. Expected: `PERMISSION_DENIED`.
7. **Oversized string poisoning**: User A creates playlist with `name` of 500 characters (`maxLength: 80`). Expected: `PERMISSION_DENIED`.
8. **Invalid mediaType enum**: User A creates likedItem with `mediaType: "video"`. Expected: `PERMISSION_DENIED`.
9. **Forged client timestamp**: User A creates history entry with `playedAt: Timestamp(2020-01-01)` instead of `request.time`. Expected: `PERMISSION_DENIED`.
10. **Orphaned playlist track**: User A creates track under `/users/userA/playlists/missing-pl/tracks/t-1`. Expected: `PERMISSION_DENIED`.
11. **Immutable ownerId mutation**: User A updates playlist attempting to change `ownerId` or `createdAt`. Expected: `PERMISSION_DENIED`.
12. **Blanket list scraping**: User B attempts `LIST /users/userA/playlists`. Expected: `PERMISSION_DENIED`.
