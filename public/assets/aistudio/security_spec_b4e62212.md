# Security Specification — Rainwear PMMS

## 1. Data Invariants
1. **Identity & Role Integrity**: Users cannot self-assign elevated roles (`ADMINISTRATOR`, `ENGINEERING_MANAGER`, `ENGINEER_PLANNER`, `SUPERVISOR`, `TECHNICIAN`). Self-registration creates a `VIEWER` profile unless the verified email matches the configured bootstrap administrator (`nelkaduwa@gmail.com`).
2. **PII Isolation**: User email addresses and phone numbers live strictly in `/users/{userId}/private/info`, readable and writable only by the owner or an `ADMINISTRATOR`.
3. **Master-Occurrence Integrity**: Every `pm_occurrence` must reference an existing `pm_master` record (`exists()` check on create) and keep `masterId`, `createdAt`, and `createdBy` immutable.
4. **Execution & Verification Integrity**:
   - Technicians (`TECHNICIAN`) may only update execution-related fields (`completedDate`, `status`, `nextServiceDate`, `verificationStatus`, `latestExecutionId`, `updatedAt`, `updatedBy`) on `pm_occurrences` and cannot change `masterId`, `woNumber`, `scheduledDate`, or verify records (`verificationStatus == 'VERIFIED'`).
   - Only `SUPERVISOR`, `ENGINEERING_MANAGER`, or `ADMINISTRATOR` may transition `verificationStatus` to `VERIFIED`, `UNDER_REVIEW`, or `RETURNED`.
   - Verified records (`existing().verificationStatus == 'VERIFIED'`) cannot be modified or deleted by non-administrators (Terminal State Locking).
5. **Immutable Audit Trail**: `audit_logs` and `pm_verifications` are append-only (`update` and `delete` denied for all users including admins via client SDK).
6. **Temporal Integrity & Path Hardening**: All document IDs match `^[a-zA-Z0-9_-]{1,128}$`. `createdAt` and `updatedAt` must equal `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen")
1. **Self-Privilege Escalation**: Unprivileged user creates `/users/{uid}` with `role: "ADMINISTRATOR"`. -> **DENIED**.
2. **PII Cross-Read**: Technician queries `/users/{otherUid}/private/info`. -> **DENIED**.
3. **Unverified Email Spoof**: Request with `email: "nelkaduwa@gmail.com"` and `email_verified: false`. -> **DENIED**.
4. **Shadow Field Injection**: Updating `/pm_occurrences/{id}` with extra field `isAdminApproved: true`. -> **DENIED**.
5. **Orphan Occurrence Creation**: Creating `/pm_occurrences/{id}` pointing to nonexistent `masterId: "fake_id"`. -> **DENIED**.
6. **Technician Self-Verification**: Technician updates `/pm_occurrences/{id}` setting `verificationStatus: "VERIFIED"`. -> **DENIED**.
7. **Post-Verification Tampering**: Non-admin updates `/pm_occurrences/{id}` after `verificationStatus == "VERIFIED"`. -> **DENIED**.
8. **Audit Log Deletion**: Any user attempts `delete` on `/audit_logs/{logId}`. -> **DENIED**.
9. **Viewer Mutation**: `VIEWER` attempts to create `/pm_master/{id}` or update `/pm_occurrences/{id}`. -> **DENIED**.
10. **ID Poisoning**: Creating `/pm_master/invalid$id!with/junk` or >128 char ID. -> **DENIED**.
11. **Timestamp Forgery**: Creating `/pm_master/{id}` with backdated `createdAt`. -> **DENIED**.
12. **Cross-User Notification Tampering**: Non-manager reads or deletes another user's private notification. -> **DENIED**.
