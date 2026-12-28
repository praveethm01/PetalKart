# PetalKart Security Specification

## 1. Data Invariants
1. **Private User Isolation**: A user document at `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner whose `request.auth.uid == userId` and `email_verified == true`. Listing `/users` is forbidden.
2. **Role Integrity**: Accounts may only hold `role` in `['consumer', 'seller']`. Users may upgrade from `'consumer'` to `'seller'`, never downgrade to evade rules or self-assign privileged roles.
3. **Verified Seller Storefront**: A `/sellers/{sellerId}` document can only be created when `sellerId == request.auth.uid` and the owner's `/users/{uid}` document exists with `role == 'seller'`.
4. **Flower Ownership & Orphan Prevention**: A `/flowers/{flowerId}` document can only be created when `sellerId == request.auth.uid` and `/sellers/{request.auth.uid}` exists. `sellerId`, `flowerId`, and `createdAt` are immutable after creation.
5. **Order Isolation & Terminal State Locking**: An `/orders/{orderId}` document can only be read or listed by `buyerId == request.auth.uid` or `sellerId == request.auth.uid`. Orders must be created with `status == 'pending'`, and must reference an existing `/sellers/{sellerId}`. Once status reaches `'completed'` or `'cancelled'`, no further updates are permitted.
6. **Temporal Integrity & Strict Schema Keys**: Every `create` validates `createdAt == request.time && updatedAt == request.time` plus `hasAll` and `hasOnly`. Every `update` validates `updatedAt == request.time` and strictly constrains `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection on User Create**: `{ uid: "u1", role: "consumer", isAdmin: true, ... }` -> DENIED (`hasOnly` check).
2. **Self-Assigned Admin Role**: `{ uid: "u1", role: "admin", ... }` -> DENIED (enum check).
3. **Cross-User Profile Read**: `GET /users/otherUserId` as `"u1"` -> DENIED (ownership gate).
4. **Email Spoofing Write**: Write with `email_verified: false` -> DENIED (`isVerifiedUser()` gate).
5. **ID Poisoning on Flower Create**: `flowerId` = 200-char string with spaces/symbols -> DENIED (`isValidId` check).
6. **Orphaned Seller Shop**: `CREATE /sellers/u1` without `/users/u1` having `role: "seller"` -> DENIED (`get()` check).
7. **Orphaned Flower Listing**: `CREATE /flowers/f1` without `/sellers/u1` existing -> DENIED (`exists()` check).
8. **Price Value Poisoning**: `UPDATE /flowers/f1` setting `pricePerUnit: -50` or `"free"` -> DENIED (`isValidFlower` check).
9. **Spoofed Flower Seller UID**: `CREATE /flowers/f1` with `sellerId: "victimUid"` -> DENIED (identity integrity check).
10. **Order Status Shortcut on Create**: `CREATE /orders/o1` with `status: "completed"` -> DENIED (initial status gate).
11. **Terminal Order Reopen**: `UPDATE /orders/o1` from `status: "completed"` to `"pending"` -> DENIED (terminal state lock).
12. **Blanket Order List Scraping**: `LIST /orders` without buyer/seller filter -> DENIED (`allow list` enforces `buyerId` or `sellerId` == `request.auth.uid`).
