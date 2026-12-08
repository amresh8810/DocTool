# DocuTools Firestore Security Specification

## 1. Data Invariants
1. **Default Deny**: No collection or document outside `/users/{userId}` and `/users/{userId}/workflows/{workflowId}` may be read or written.
2. **Verified Identity**: All reads and writes require a signed-in user with `request.auth.token.email_verified == true`.
3. **Owner-Only PII Isolation**: `/users/{userId}` can only be read, created, or updated when `request.auth.uid == userId` and `incoming().uid == request.auth.uid`.
4. **Master Gate on Workflows**: `/users/{userId}/workflows/{workflowId}` cannot be created or updated unless the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
5. **Immutable Identity & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` can never change after creation; `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Bounds**: Unknown shadow fields are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`; IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars); workflow `name` is 1–60 chars; `steps` has 1–6 validated maps.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA/workflows/wf1`.
2. Signed-in `userB` attempting `get` or `list` on `/users/userA/workflows`.
3. Unverified account (`email_verified: false`) writing `/users/userA`.
4. Shadow field injection (`isAdmin: true`) on `/users/userA` create.
5. Spoofed `ownerId: "userA"` by `userB` creating `/users/userB/workflows/wf1`.
6. Oversized document ID (> 128 chars or invalid characters like `../evil`) in `{workflowId}`.
7. Client-forged `createdAt` timestamp not equal to `request.time`.
8. Mutating `createdAt` or `ownerId` during workflow `update`.
9. Empty `steps: []` or oversized `steps` array (> 6 entries) on `WorkflowPreset`.
10. Invalid step type (`steps: [{ type: "delete-db" }]`) on `WorkflowPreset`.
11. Creating a workflow under `/users/userA/workflows/wf1` before parent `/users/userA` exists.
12. Accessing an undeclared path such as `/admin/settings` or `/test/connection` for writes.
