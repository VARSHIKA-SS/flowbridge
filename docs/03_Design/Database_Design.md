# FLOWBRIDGE — Database Design

**Document Version:** 1.0  
**Status:** Proposed — Database Design Review  
**Database:** MySQL  
**Product:** FLOWBRIDGE  
**Architecture:** Modular Monolith

---

## 1. Purpose

This document defines the initial database structure of FLOWBRIDGE.

It identifies:
- Database entities and their responsibilities.
- Table structures and data types.
- Primary and foreign key relationships.
- Constraints and indexes.
- Data ownership and access boundaries.
- Data integrity and security requirements.

The database design supports four major product areas:

1. FlowBridge Reliability
2. FlowBridge Trust
3. ShopMemory
4. FlowBridge Assist

## 2. Database Design Principles

1. Use relational database structures.
2. Apply primary keys and foreign keys wherever appropriate.
3. Prevent duplicate business transactions.
4. Maintain traceable workflow execution records.
5. Separate business profile data from private transaction data.
6. Store verification evidence and its source.
7. Enforce business ownership and authorization.
8. Record important security and business activities.
9. Avoid unnecessary duplication of data.
10. Use database transactions for operations that require atomicity.

## 3. Database Technology

| Property | Decision |
|---|---|
| Database | MySQL |
| Storage Engine | InnoDB |
| Character Set | utf8mb4 |
| Primary Key Strategy | BIGINT generated IDs |
| Foreign Keys | Enabled |
| Date and Time | UTC timestamps |
| API Communication | Spring Boot REST API |
| Database Access | Spring Data JPA / Hibernate |

The application shall use database migrations to manage schema changes. Existing production data must not be modified through untracked manual schema changes.

## 4. Entity Relationship Diagram

The following diagram represents the proposed logical database structure.

```mermaid
erDiagram
    USERS ||--o{ BUSINESS_MEMBERS : joins
    BUSINESS_ACCOUNTS ||--o{ BUSINESS_MEMBERS : has
    BUSINESS_ACCOUNTS ||--|| BUSINESS_PROFILES : owns
    BUSINESS_ACCOUNTS ||--o{ VERIFICATION_RECORDS : submits
    BUSINESS_ACCOUNTS ||--o{ LICENSE_RECORDS : maintains

    BUSINESS_ACCOUNTS ||--o{ SHARING_REQUESTS : receives
    USERS ||--o{ SHARING_REQUESTS : creates
    SHARING_REQUESTS ||--o| SHARING_PERMISSIONS : grants

    BUSINESS_ACCOUNTS ||--o{ WORKFLOWS : owns
    WORKFLOWS ||--o{ WORKFLOW_EXECUTIONS : executes
    WORKFLOW_EXECUTIONS ||--o{ WORKFLOW_STEPS : contains
    WORKFLOW_EXECUTIONS ||--o{ IDEMPOTENCY_RECORDS : protects
    WORKFLOW_STEPS ||--o{ RETRY_RECORDS : retries
    WORKFLOW_EXECUTIONS ||--o{ DEAD_LETTER_RECORDS : fails

    WORKFLOW_EXECUTIONS ||--o{ RECONCILIATION_RECORDS : reconciles
    WORKFLOW_EXECUTIONS ||--o{ RECOVERY_RECORDS : recovers

    BUSINESS_ACCOUNTS ||--o{ INCIDENTS : experiences
    INCIDENTS ||--o{ RECOMMENDED_CHECKS : suggests
    RECOMMENDED_CHECKS ||--o{ CHECK_OUTCOMES : tracks

    USERS ||--o{ AUDIT_LOGS : performs
    BUSINESS_ACCOUNTS ||--o{ AUDIT_LOGS : owns
    USERS ||--o{ ACCESS_LOGS : accesses

    USERS {
        BIGINT id PK
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR account_status
        DATETIME created_at
    }

    BUSINESS_ACCOUNTS {
        BIGINT id PK
        VARCHAR business_name
        VARCHAR account_type
        VARCHAR account_status
        DATETIME created_at
    }

    BUSINESS_MEMBERS {
        BIGINT id PK
        BIGINT business_id FK
        BIGINT user_id FK
        VARCHAR role
        VARCHAR membership_status
    }

    BUSINESS_PROFILES {
        BIGINT id PK
        BIGINT business_id FK
        VARCHAR registered_name
        VARCHAR registration_number
        VARCHAR country_code
        DATETIME updated_at
    }

    VERIFICATION_RECORDS {
        BIGINT id PK
        BIGINT business_id FK
        VARCHAR verification_type
        VARCHAR verification_status
        VARCHAR source_name
        DATETIME verified_at
    }

    LICENSE_RECORDS {
        BIGINT id PK
        BIGINT business_id FK
        VARCHAR license_type
        VARCHAR license_number
        DATE valid_until
        VARCHAR verification_status
    }

    SHARING_REQUESTS {
        BIGINT id PK
        BIGINT requester_user_id FK
        BIGINT business_id FK
        VARCHAR purpose
        VARCHAR request_status
        DATETIME created_at
    }

    SHARING_PERMISSIONS {
        BIGINT id PK
        BIGINT request_id FK
        DATETIME expires_at
        DATETIME revoked_at
        VARCHAR permission_status
    }

    WORKFLOWS {
        BIGINT id PK
        BIGINT business_id FK
        VARCHAR workflow_name
        VARCHAR workflow_status
        DATETIME created_at
    }

    WORKFLOW_EXECUTIONS {
        BIGINT id PK
        BIGINT workflow_id FK
        VARCHAR execution_status
        DATETIME started_at
        DATETIME completed_at
    }

    WORKFLOW_STEPS {
        BIGINT id PK
        BIGINT execution_id FK
        VARCHAR step_name
        VARCHAR step_status
        INT sequence_number
    }

    IDEMPOTENCY_RECORDS {
        BIGINT id PK
        BIGINT execution_id FK
        VARCHAR idempotency_key UK
        VARCHAR processing_status
    }

    RETRY_RECORDS {
        BIGINT id PK
        BIGINT step_id FK
        INT attempt_number
        VARCHAR retry_status
        DATETIME attempted_at
    }

    DEAD_LETTER_RECORDS {
        BIGINT id PK
        BIGINT execution_id FK
        VARCHAR failure_reason
        VARCHAR record_status
        DATETIME created_at
    }

    RECONCILIATION_RECORDS {
        BIGINT id PK
        BIGINT execution_id FK
        VARCHAR reconciliation_status
        TEXT discrepancy_summary
        DATETIME checked_at
    }

    RECOVERY_RECORDS {
        BIGINT id PK
        BIGINT execution_id FK
        VARCHAR recovery_status
        BOOLEAN approval_required
        DATETIME created_at
    }

    INCIDENTS {
        BIGINT id PK
        BIGINT business_id FK
        VARCHAR incident_type
        TEXT description
        DATETIME created_at
    }

    RECOMMENDED_CHECKS {
        BIGINT id PK
        BIGINT incident_id FK
        VARCHAR check_description
        VARCHAR check_status
    }

    CHECK_OUTCOMES {
        BIGINT id PK
        BIGINT check_id FK
        VARCHAR outcome
        DATETIME recorded_at
    }

    AUDIT_LOGS {
        BIGINT id PK
        BIGINT user_id FK
        BIGINT business_id FK
        VARCHAR action
        DATETIME created_at
    }

    ACCESS_LOGS {
        BIGINT id PK
        BIGINT user_id FK
        VARCHAR resource_type
        VARCHAR access_action
        DATETIME accessed_at
    }
```

**Note:** This is a logical relationship diagram. The final physical schema may introduce additional tables, composite keys and constraints during implementation.

## 5. Table Definitions

### 5.1 Identity and Access Management

#### Table: users

Stores user account information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | User identifier |
| email | VARCHAR(255) | UNIQUE, NOT NULL | Login email |
| password_hash | VARCHAR(255) | NOT NULL | Secure password hash |
| account_status | VARCHAR(30) | NOT NULL | Account status |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |
| updated_at | DATETIME(6) | NOT NULL | Last update |

Passwords must never be stored in plaintext.

#### Table: business_accounts

Stores individual or business account information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Business account ID |
| business_name | VARCHAR(255) | NOT NULL | Display name |
| account_type | VARCHAR(30) | NOT NULL | INDIVIDUAL / BUSINESS |
| account_status | VARCHAR(30) | NOT NULL | Account status |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

#### Table: business_members

Connects users with business accounts.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Membership ID |
| business_id | BIGINT | FK | Business account |
| user_id | BIGINT | FK | User account |
| role | VARCHAR(30) | NOT NULL | Assigned role |
| membership_status | VARCHAR(30) | NOT NULL | Membership status |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

A unique constraint shall prevent duplicate active membership assignments for the same user and business.

Roles initially include:
- BUSINESS_ADMIN
- BUYER
- SELLER
- OPERATIONS_USER

Role permissions must be enforced by the backend, not merely hidden in the frontend.

### 5.2 Business Trust Module

#### Table: business_profiles

Stores business profile information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Profile ID |
| business_id | BIGINT | FK, UNIQUE | Business account |
| registered_name | VARCHAR(255) | NULL | Registered business name |
| registration_number | VARCHAR(100) | NULL | Registration identifier |
| country_code | CHAR(2) | NOT NULL | Country |
| business_description | TEXT | NULL | Business description |
| updated_at | DATETIME(6) | NOT NULL | Last update |

Private information must not be included in public profile responses by default.

#### Table: verification_records

Stores identity and registration verification attempts.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Verification ID |
| business_id | BIGINT | FK | Business account |
| verification_type | VARCHAR(50) | NOT NULL | Verification category |
| verification_status | VARCHAR(40) | NOT NULL | Verification result |
| source_name | VARCHAR(255) | NULL | Verification source |
| reference_id | VARCHAR(255) | NULL | External reference |
| verified_at | DATETIME(6) | NULL | Verification timestamp |
| expires_at | DATETIME(6) | NULL | Expiry timestamp |
| created_at | DATETIME(6) | NOT NULL | Record creation |

Verification statuses:

- PENDING
- VERIFIED
- NOT_VERIFIED
- FAILED
- EXPIRED
- UNABLE_TO_VERIFY

Verification records must retain sufficient evidence to explain how the status was obtained.

#### Table: license_records

Stores business licence information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Licence ID |
| business_id | BIGINT | FK | Business account |
| license_type | VARCHAR(100) | NOT NULL | Licence category |
| license_number | VARCHAR(100) | NULL | Licence identifier |
| issuing_authority | VARCHAR(255) | NULL | Issuing authority |
| valid_from | DATE | NULL | Start date |
| valid_until | DATE | NULL | Expiry date |
| verification_status | VARCHAR(40) | NOT NULL | Verification status |

A submitted licence shall not automatically be treated as verified.

#### Table: sharing_requests

Stores requests to access business verification information.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Request ID |
| requester_user_id | BIGINT | FK | Requesting user |
| business_id | BIGINT | FK | Business whose information is requested |
| purpose | VARCHAR(500) | NOT NULL | Sharing purpose |
| request_status | VARCHAR(30) | NOT NULL | Request status |
| created_at | DATETIME(6) | NOT NULL | Request timestamp |
| responded_at | DATETIME(6) | NULL | Response timestamp |

Possible statuses:

- PENDING
- APPROVED
- REJECTED
- EXPIRED
- REVOKED

#### Table: sharing_permissions

Stores approved information-sharing permissions.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Permission ID |
| request_id | BIGINT | FK, UNIQUE | Approved request |
| permission_status | VARCHAR(30) | NOT NULL | Permission status |
| expires_at | DATETIME(6) | NOT NULL | Expiry |
| revoked_at | DATETIME(6) | NULL | Revocation timestamp |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

Approved fields and their scope must be stored using a validated permission structure or a related sharing-permissions detail table.

Access must be checked on every request. A link alone must never bypass authentication or authorization.

### 5.3 Reliability Module

#### Table: workflows

Stores workflow definitions.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Workflow ID |
| business_id | BIGINT | FK | Owning business |
| workflow_name | VARCHAR(255) | NOT NULL | Workflow name |
| description | TEXT | NULL | Workflow description |
| workflow_status | VARCHAR(30) | NOT NULL | Workflow status |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

#### Table: workflow_executions

Stores individual workflow runs.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Execution ID |
| workflow_id | BIGINT | FK | Workflow definition |
| execution_status | VARCHAR(30) | NOT NULL | Execution status |
| started_at | DATETIME(6) | NOT NULL | Start time |
| completed_at | DATETIME(6) | NULL | Completion time |

Possible statuses:

- PENDING
- RUNNING
- COMPLETED
- FAILED
- PARTIALLY_COMPLETED
- RECOVERY_PENDING
- CANCELLED

#### Table: workflow_steps

Stores individual operations within a workflow.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Step ID |
| execution_id | BIGINT | FK | Workflow execution |
| step_name | VARCHAR(255) | NOT NULL | Operation name |
| sequence_number | INT | NOT NULL | Execution order |
| step_status | VARCHAR(30) | NOT NULL | Step status |
| error_message | TEXT | NULL | Failure information |
| started_at | DATETIME(6) | NULL | Start time |
| completed_at | DATETIME(6) | NULL | Completion time |

#### Table: idempotency_records

Prevents duplicate processing of the same operation.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Record ID |
| execution_id | BIGINT | FK | Workflow execution |
| idempotency_key | VARCHAR(255) | UNIQUE, NOT NULL | Unique operation key |
| processing_status | VARCHAR(30) | NOT NULL | Processing state |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

Idempotency keys must be scoped appropriately to the owning business and operation. The final uniqueness constraint shall reflect that scope.

#### Table: retry_records

Stores retry attempts.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Retry ID |
| step_id | BIGINT | FK | Workflow step |
| attempt_number | INT | NOT NULL | Attempt count |
| retry_status | VARCHAR(30) | NOT NULL | Retry status |
| attempted_at | DATETIME(6) | NOT NULL | Attempt timestamp |
| error_message | TEXT | NULL | Failure details |

#### Table: dead_letter_records

Stores operations that cannot proceed through normal retry handling.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Record ID |
| execution_id | BIGINT | FK | Workflow execution |
| failure_reason | TEXT | NOT NULL | Failure explanation |
| record_status | VARCHAR(30) | NOT NULL | Record status |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |
| resolved_at | DATETIME(6) | NULL | Resolution timestamp |

Sensitive payloads should not be copied into this table without appropriate protection and retention rules. Prefer secure references to stored payloads.

#### Table: reconciliation_records

Stores reconciliation results.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Reconciliation ID |
| execution_id | BIGINT | FK | Workflow execution |
| reconciliation_status | VARCHAR(30) | NOT NULL | Result status |
| discrepancy_summary | TEXT | NULL | Identified mismatch |
| checked_at | DATETIME(6) | NOT NULL | Check timestamp |

#### Table: recovery_records

Stores recovery actions and their approval status.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Recovery ID |
| execution_id | BIGINT | FK | Workflow execution |
| recovery_status | VARCHAR(30) | NOT NULL | Recovery status |
| approval_required | BOOLEAN | NOT NULL | Approval requirement |
| approved_by | BIGINT | NULL, FK | Approving user |
| approved_at | DATETIME(6) | NULL | Approval timestamp |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |
| completed_at | DATETIME(6) | NULL | Completion timestamp |

A recovery preview shall not be treated as an executed recovery.

### 5.4 ShopMemory Module

#### Table: incidents

Stores operational incidents.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Incident ID |
| business_id | BIGINT | FK | Business account |
| incident_type | VARCHAR(100) | NOT NULL | Incident category |
| description | TEXT | NULL | Incident details |
| created_at | DATETIME(6) | NOT NULL | Creation timestamp |

#### Table: recommended_checks

Stores preventive checks associated with incidents.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Check ID |
| incident_id | BIGINT | FK | Related incident |
| check_description | TEXT | NOT NULL | Recommended check |
| check_status | VARCHAR(30) | NOT NULL | Current status |

#### Table: check_outcomes

Stores the outcome of recommended checks.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Outcome ID |
| check_id | BIGINT | FK | Recommended check |
| outcome | VARCHAR(30) | NOT NULL | DONE / SKIPPED |
| recorded_at | DATETIME(6) | NOT NULL | Outcome timestamp |
| recorded_by | BIGINT | NULL, FK | User recording outcome |

Preventive effectiveness analysis must account for sample size, incident severity and other relevant factors. Correlation must not be presented as proof of causation.

### 5.5 Governance and Audit

#### Table: audit_logs

Stores important business and administrative actions.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Audit ID |
| user_id | BIGINT | NULL, FK | Acting user |
| business_id | BIGINT | NULL, FK | Related business |
| action | VARCHAR(100) | NOT NULL | Action performed |
| resource_type | VARCHAR(100) | NOT NULL | Resource category |
| resource_id | BIGINT | NULL | Related record |
| created_at | DATETIME(6) | NOT NULL | Action timestamp |

Audit records should be protected against unauthorized alteration.

#### Table: access_logs

Records access to sensitive resources.

| Column | Data Type | Constraint | Description |
|---|---|---|---|
| id | BIGINT | PK | Access record ID |
| user_id | BIGINT | NULL, FK | Accessing user |
| resource_type | VARCHAR(100) | NOT NULL | Resource category |
| resource_id | BIGINT | NULL | Resource identifier |
| access_action | VARCHAR(50) | NOT NULL | Action performed |
| accessed_at | DATETIME(6) | NOT NULL | Access timestamp |

Avoid storing passwords, authentication tokens or unnecessary sensitive information in logs.

## 6. Key Relationships

| Relationship | Type | Explanation |
|---|---|---|
| Users → Business Members | One-to-Many | A user may belong to multiple businesses |
| Business Accounts → Business Profiles | One-to-One | Each business has one profile |
| Business Accounts → Verification Records | One-to-Many | A business may have multiple verification records |
| Business Accounts → Workflows | One-to-Many | A business can own multiple workflows |
| Workflows → Workflow Executions | One-to-Many | A workflow can execute many times |
| Workflow Executions → Workflow Steps | One-to-Many | Each execution contains multiple steps |
| Workflow Steps → Retry Records | One-to-Many | A step may have multiple retry attempts |
| Workflow Executions → Recovery Records | One-to-Many | An execution may require multiple recovery attempts |
| Business Accounts → Sharing Requests | One-to-Many | A business may receive multiple requests |
| Sharing Requests → Sharing Permissions | One-to-One | An approved request may grant one permission record |
| Incidents → Recommended Checks | One-to-Many | An incident may produce several checks |
| Recommended Checks → Check Outcomes | One-to-Many | A check may have multiple recorded outcomes |

## 7. Data Integrity Constraints

The database shall enforce:

- Unique user email addresses.
- Valid foreign key references.
- Required fields using NOT NULL.
- Unique idempotency keys within their defined scope.
- Unique membership relationships where required.
- Valid status values.
- Valid timestamps and expiry periods.
- Appropriate indexes for frequently queried fields.
- Transactions for related updates that must succeed or fail together.

Business ownership must be checked in application services in addition to database foreign keys.

## 8. Indexing Strategy

Initial indexes should include:

| Table | Indexed Columns | Purpose |
|---|---|---|
| users | email | Login lookup |
| business_members | business_id, user_id | Membership lookup |
| verification_records | business_id, verification_status | Verification lookup |
| sharing_requests | business_id, request_status | Request management |
| sharing_permissions | expires_at, permission_status | Access validation |
| workflows | business_id | Business workflow lookup |
| workflow_executions | workflow_id, execution_status | Execution tracking |
| workflow_steps | execution_id, sequence_number | Ordered step lookup |
| idempotency_records | idempotency_key | Duplicate prevention |
| dead_letter_records | execution_id, record_status | Failure management |
| incidents | business_id, created_at | Incident history |
| audit_logs | business_id, created_at | Audit investigation |

Indexes shall be adjusted after observing actual query patterns and execution plans.

## 9. Security and Privacy Considerations

- Passwords shall be hashed using a secure password-hashing algorithm.
- Business data shall be isolated using business ownership checks.
- Role permissions shall be checked on the backend.
- Verification documents and evidence shall be stored securely.
- Private profile fields shall not be returned in public API responses.
- Consent and permission expiry shall be checked during access.
- Sensitive changes shall generate audit records.
- Database credentials shall be stored outside source control.
- Retention and deletion rules shall be defined for personal and business data.
- Sensitive evidence shall not be unnecessarily duplicated.

## 10. Initial MVP Database Scope

The first database implementation will prioritize:

1. users
2. business_accounts
3. business_members
4. workflows
5. workflow_executions
6. workflow_steps
7. idempotency_records
8. retry_records
9. dead_letter_records
10. reconciliation_records
11. recovery_records

Trust-related tables will be introduced in a separate implementation phase after the initial reliability workflow is validated.

ShopMemory tables will follow once incident recording and preventive check behavior are defined.

## 11. Future Database Enhancements

- Integration connection configuration.
- External event and webhook records.
- Transaction evidence records.
- Business trust indicator snapshots.
- Detailed sharing permission scopes.
- Notification records.
- Approval history.
- Data retention and deletion tracking.
- Secure external payload storage.
- Outbox events for reliable event publishing.

These should be introduced only when supported by actual functional requirements.

## 12. Database Review Checklist

- [ ] All core entities identified.
- [ ] Primary keys defined.
- [ ] Foreign key relationships documented.
- [ ] One-to-one and one-to-many relationships reviewed.
- [ ] Idempotency requirements defined.
- [ ] Role and business ownership boundaries considered.
- [ ] Consent and sharing permissions considered.
- [ ] Audit requirements included.
- [ ] Indexing strategy documented.
- [ ] Sensitive information protection considered.
- [ ] MVP and future database scope separated.
- [ ] Schema reviewed before SQL implementation.

---

**Document Status:** Proposed — Pending Database Review

**Next Deliverable:** `docs/03_Design/API_Design.md`

**Implementation Principle:** Design first, implement second, test every important business rule.