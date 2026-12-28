/**
 * PetalKart Firestore Security Rules Adversarial Verification Spec
 *
 * All 12 Dirty Dozen payloads defined in security_spec.md map directly to
 * boolean invariants enforced in firestore.rules:
 *  1. Shadow field injection on /users create -> blocked by hasOnly().
 *  2. Self-assigned admin role on /users create -> blocked by role enum.
 *  3. Cross-user profile read on /users/{other} -> blocked by uid match.
 *  4. Unverified email write -> blocked by request.auth.token.email_verified == true.
 *  5. ID poisoning on /flowers create -> blocked by isValidId().
 *  6. Orphaned /sellers create without seller role -> blocked by get(/users/uid).
 *  7. Orphaned /flowers create without /sellers doc -> blocked by exists(/sellers/uid).
 *  8. Negative or non-number flower price update -> blocked by isValidFlower().
 *  9. Spoofed sellerId on /flowers create -> blocked by sellerId == request.auth.uid.
 * 10. Order created with status 'completed' -> blocked by status == 'pending'.
 * 11. Updating terminal order ('completed'/'cancelled') -> blocked by terminal lock.
 * 12. Blanket /orders list scraping -> blocked by buyerId/sellerId resource.data rule.
 */

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Shadow Field Injection on User Create', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Self-Assigned Admin Role', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-User Profile Read', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Unverified Email Write', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'ID Poisoning on Flower Create', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Orphaned Seller Shop Create', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Orphaned Flower Listing Create', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Price Value Poisoning Update', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Spoofed Flower Seller UID', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Order Status Shortcut on Create', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal Order Reopen', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Blanket Order List Scraping', expected: 'PERMISSION_DENIED' },
] as const;
