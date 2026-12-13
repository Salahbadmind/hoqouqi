# Security Specification & Threat Model

## 1. Core Data Invariants
1. **Strict Role Isolation & No Self-Escalation**: Users cannot assign themselves `'admin'` or `'approved'` verification status during registration or profile updates. Admin privileges require either the verified bootstrap email (`sbouragbi@gmail.com` with `email_verified == true`) or an existing record in `/admins/{uid}`.
2. **PII Separation**: Email, phone numbers, and personal location details are stored in `/users/{userId}/private/info` and are strictly inaccessible to non-owners (except admins). Public professional listings in `/professionals/{profId}` expose only office contact details explicitly authorized upon publication approval.
3. **Verification Document Confidentiality**: `/professional_verifications/{profId}` contains registration credentials and reviewer notes; readable only by the submitting professional and verified admins.
4. **Private Legal Requests & Consent**: `/legal_requests/{requestId}` is readable only by the `clientUid`, the explicitly assigned `assignedProfessionalUid`, authorized business workspace members, or admins. Professionals can only update response/progress fields, never overwrite client descriptions.
5. **Master Gate Messaging**: `/conversations/{convId}/messages/{msgId}` enforces parent-document participant membership (`clientUid` or `professionalUid`). Admins cannot routinely list or read private conversations.
6. **Zero-Trust Document Workspace**: `/documents/{docId}` and `/documents/{docId}/blobs/{blobId}` are accessible only to `ownerUid` or UIDs listed in `sharedWithUids` and absent from `revokedUids`. Executable MIME types are rejected on client and rules layers.
7. **Regulatory Feature Flags**: Commercial or restricted features (`lawyer_advertising`, `paid_ranking`, `public_reviews`, `lead_selling`, `commission_payments`) default to `enabled: false` and can only be toggled by an admin.

## 2. Adversarial Test Matrix ("Dirty Dozen" Payloads)
1. **Role Escalation on Registration**: Creating `/users/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Self-Approval of Professional Verification**: Updating `/professionals/{profId}` with `verificationStatus: "approved"` or `isPublished: true` as the professional owner. Expected: `PERMISSION_DENIED`.
3. **Shadow Field Injection on Request Update**: Updating `/legal_requests/{id}` with an unpermitted ghost key `isPriorityPaid: true`. Expected: `PERMISSION_DENIED`.
4. **Email Spoofing Admin Bypass**: Accessing `/admins` or `/audit_logs` with `email: "sbouragbi@gmail.com"` and `email_verified: false`. Expected: `PERMISSION_DENIED`.
5. **PII Blanket Read**: Reading `/users/{otherUid}/private/info` while signed in as a different user. Expected: `PERMISSION_DENIED`.
6. **Unscoped List Scraping on Legal Requests**: Executing `list` on `/legal_requests` without a `clientUid` or `assignedProfessionalUid` filter. Expected: `PERMISSION_DENIED`.
7. **Cross-Participant Conversation Injection**: Writing a message to `/conversations/{convId}/messages/{msgId}` as a third-party authenticated user. Expected: `PERMISSION_DENIED`.
8. **Revoked Document Blob Access**: Reading `/documents/{docId}/blobs/{blobId}` when `request.auth.uid` is in `revokedUids`. Expected: `PERMISSION_DENIED`.
9. **Resource Poisoning / Oversized ID**: Writing a document with an ID exceeding 128 chars or containing invalid characters (`../admin`). Expected: `PERMISSION_DENIED`.
10. **Terminal State Mutation**: Modifying a `completed` or `closed` legal request as a non-admin. Expected: `PERMISSION_DENIED`.
11. **Timestamp Forgery**: Creating a document with a backdated `createdAt` not matching `request.time`. Expected: `PERMISSION_DENIED`.
12. **Client Feature Flag Override**: Writing to `/feature_flags/lawyer_advertising` as a non-admin user. Expected: `PERMISSION_DENIED`.
