# FLOWBRIDGE — System Architecture

**Document Version:** 1.0  
**Status:** Proposed — Architecture Review  
**Product:** FLOWBRIDGE  
**Architecture Style:** Modular Monolith + REST API  
**Initial Stack:** React + TypeScript | Java + Spring Boot | MySQL

---

## 1. Purpose

This document defines the initial architecture of FLOWBRIDGE, its major components, their responsibilities, and how data flows between users, internal modules, databases, and external verification sources.

The architecture is designed to support:

- Business transaction reliability.
- Cross-system verification.
- Controlled failure recovery.
- Business identity and trust verification.
- Consent-based information sharing.
- Operational learning through ShopMemory.
- Accessibility and maintainability.

## 2. Architecture Principles

1. Start with a modular monolith rather than unnecessary microservices.
2. Keep business logic in the backend.
3. Treat MySQL as the initial source of truth for application records.
4. Enforce authentication and authorization on the server.
5. Never expose confidential business information without authorization.
6. Separate verified evidence from self-reported information.
7. Use deterministic business rules for reliability decisions.
8. Keep AI assistance optional and evidence-grounded.
9. Design accessible interfaces from the beginning.
10. Build and test one vertical slice before expanding the platform.

## 3. Technology Stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React + TypeScript + Vite | User interface |
| UI Styling | Tailwind CSS | Responsive and accessible design |
| Workflow Visualization | React Flow | Workflow representation |
| Backend | Java + Spring Boot | Business logic and REST APIs |
| Authentication | Spring Security | Authentication and authorization |
| Database | MySQL | Persistent application data |
| API Documentation | OpenAPI / Swagger | API contracts |
| Backend Testing | JUnit 5 + Mockito | Unit and integration tests |
| Frontend Testing | Vitest + React Testing Library | UI and component tests |
| API Testing | Postman | API behavior validation |
| Version Control | Git + GitHub | Source control and collaboration |

Technology versions shall be selected after checking compatibility during project setup.

## 4. System Context

```mermaid
flowchart TB
    Buyer[Buyer]
    Seller[Seller / Business]
    Admin[Business Admin]
    Ops[Operations User]

    FB[FLOWBRIDGE Platform]

    External[External Business Verification Sources]
    Connected[Connected Business Systems]

    Buyer -->|View authorized trust profile| FB
    Seller -->|Manage profile and sharing| FB
    Admin -->|Manage business and permissions| FB
    Ops -->|Monitor workflows and recovery| FB

    FB <-->|Business identity verification| External
    FB <-->|Business events and integration data| Connected
```

## 5. High-Level System Architecture

```mermaid
flowchart TB
    subgraph CLIENT["Client Layer"]
        UI[React + TypeScript Web App]
        Access[Accessible UI and Screen Reader Support]
    end

    subgraph API["Application Layer"]
        REST[Spring Boot REST API]
        Auth[Authentication and Authorization]
        Validation[Request Validation]
    end

    subgraph CORE["Core Business Modules"]
        Workflow[Workflow Engine]
        Reliability[Reliability Engine]
        Reconcile[Reconciliation Engine]
        Recovery[Controlled Recovery]
        Trust[FlowBridge Trust]
        Memory[ShopMemory]
        Assist[FlowBridge Assist]
    end

    subgraph DATA["Data Layer"]
        DB[(MySQL Database)]
        Audit[Audit and Access Records]
    end

    subgraph EXTERNAL["External Systems"]
        BusinessApps[Connected Business Applications]
        Registry[Official Verification Sources]
    end

    UI --> REST
    Access --> UI
    REST --> Auth
    Auth --> Validation
    Validation --> Workflow
    Validation --> Trust

    Workflow --> Reliability
    Workflow --> Reconcile
    Reliability --> Recovery
    Reconcile --> Recovery

    Workflow --> Memory
    Reliability --> Memory
    Recovery --> Memory

    Trust --> Registry
    Workflow --> BusinessApps

    Workflow --> DB
    Reliability --> DB
    Reconcile --> DB
    Recovery --> DB
    Trust --> DB
    Memory --> DB
    Auth --> Audit
    Trust --> Audit
```

## 6. Component Responsibilities

### 6.1 Frontend

The frontend shall provide:

- User registration and login screens.
- Business profile management.
- Buyer and seller dashboards.
- Trust profile views.
- Workflow monitoring.
- Reconciliation reports.
- Recovery preview and approval screens.
- Audit and access history.
- Accessible navigation and text-to-speech support.

The frontend shall not independently determine business verification status or authorize sensitive actions.

### 6.2 REST API

The REST API acts as the entry point for frontend requests.

Responsibilities:

- Authenticate requests.
- Enforce role-based access.
- Validate input.
- Route requests to business modules.
- Return structured responses.
- Handle errors consistently.
- Prevent unauthorized data exposure.

### 6.3 Workflow Engine

Responsibilities:

- Define business workflows.
- Create workflow executions.
- Track workflow steps.
- Record execution status.
- Maintain execution history.
- Coordinate interactions between connected systems.

### 6.4 Reliability Engine

Responsibilities:

- Generate and validate idempotency keys.
- Prevent duplicate processing.
- Manage retry policies.
- Record failed operations.
- Maintain dead-letter records.
- Support controlled recovery.

### 6.5 Reconciliation Engine

Responsibilities:

- Compare expected business state with observed state.
- Identify mismatches between systems.
- Record discrepancy evidence.
- Generate reconciliation reports.

The reconciliation engine shall initially report mismatches without silently changing external source data.

### 6.6 Recovery Module

Responsibilities:

- Display failure evidence.
- Preview proposed recovery actions.
- Require appropriate approval for sensitive actions.
- Record recovery attempts.
- Verify the resulting business state.

A simulated recovery shall be clearly distinguished from an actual committed operation.

### 6.7 FlowBridge Trust

Responsibilities:

- Maintain buyer, seller and business profiles.
- Manage identity and registration verification records.
- Track applicable licence verification.
- Maintain trust indicators and evidence references.
- Manage information-sharing requests.
- Enforce consent, expiry and revocation rules.
- Record profile access and sharing history.

### 6.8 ShopMemory

Responsibilities:

- Store operational incident records.
- Maintain recommended preventive checks.
- Record whether checks were completed or skipped.
- Analyze historical operational patterns.
- Track outcomes and evidence quality.

Statistical insights shall not be presented as proof of causation without sufficient evidence.

### 6.9 FlowBridge Assist

Responsibilities:

- Explain workflow failures.
- Summarize available evidence.
- Help users understand verification statuses.
- Explain recovery options.
- Support accessible text and voice interactions.

AI shall not autonomously perform sensitive recovery or issue unsupported trust judgments.

## 7. Business Transaction Flow

The initial reliability workflow:

**Customer Order → Inventory → Billing**

```mermaid
flowchart TD
    Start([Customer Order Received])
    Validate[Validate Order]
    Idempotency{Already Processed?}
    Inventory[Update Inventory System]
    Billing[Create Billing Record]
    Verify[Verify Business State]
    Complete([Workflow Completed])
    Failure[Record Failure]
    Retry{Retry Allowed?}
    RetryAction[Schedule Controlled Retry]
    DeadLetter[Move to Dead-Letter Queue]
    Reconcile[Reconciliation]
    Recovery[Recovery Preview]
    Approval{Approval Required?}
    Execute[Execute Approved Recovery]
    FinalVerify[Verify Final State]
    End([Close Workflow])

    Start --> Validate
    Validate --> Idempotency
    Idempotency -->|Yes| Complete
    Idempotency -->|No| Inventory
    Inventory --> Billing
    Billing --> Verify
    Verify -->|Consistent| Complete
    Verify -->|Mismatch| Failure
    Inventory -->|Failure| Failure
    Billing -->|Failure| Failure
    Failure --> Retry
    Retry -->|Yes| RetryAction
    RetryAction --> Inventory
    Retry -->|No| DeadLetter
    DeadLetter --> Reconcile
    Reconcile --> Recovery
    Recovery --> Approval
    Approval -->|Yes| Execute
    Approval -->|No| End
    Execute --> FinalVerify
    FinalVerify --> End
```

## 8. Trust Profile Sharing Flow

```mermaid
sequenceDiagram
    actor Seller
    actor Buyer
    participant API as FLOWBRIDGE API
    participant Trust as Trust Module
    participant DB as MySQL
    participant Audit as Audit Records

    Seller->>API: Manage business profile
    API->>Trust: Validate profile permissions
    Trust->>DB: Store profile and evidence

    Buyer->>API: Request trust information
    API->>Trust: Validate buyer access
    Trust->>DB: Create sharing request

    Trust-->>Seller: Notify sharing request
    Seller->>API: Approve selected fields
    API->>Trust: Validate consent

    Trust->>DB: Store sharing permission
    Trust->>Audit: Record approval

    Buyer->>API: View authorized profile
    API->>Trust: Check permission and expiry
    Trust->>DB: Retrieve approved fields
    Trust->>Audit: Record profile access

    Trust-->>Buyer: Return limited trust profile
```

The buyer shall receive only authorized verification information, not the seller's complete transaction history.

## 9. Security Architecture

Security controls shall include:

- Spring Security authentication.
- Backend role-based authorization.
- Business-account ownership checks.
- Input validation.
- Protection against SQL injection.
- Secure password handling.
- Secure session or token management.
- Restricted access to verification evidence.
- Audit records for sensitive operations.
- Consent validation before information sharing.
- Expiring and revocable sharing links.
- Secret management outside source code.

Sensitive recovery and trust-sharing operations shall be protected against unauthorized access.

## 10. Data Architecture

The initial database shall contain logical areas for:

### Identity and Access
- users
- business_accounts
- business_members
- roles
- permissions

### Business Trust
- business_profiles
- verification_records
- licence_records
- trust_indicators
- sharing_requests
- sharing_permissions

### Transaction Reliability
- workflows
- workflow_executions
- workflow_steps
- integration_connections
- idempotency_records
- retry_records
- dead_letter_records
- reconciliation_records
- recovery_records

### Operational Learning
- incidents
- recommended_checks
- check_outcomes

### Governance
- audit_logs
- access_logs

The final schema and constraints shall be defined in Database Design v1.0.

## 11. Deployment Architecture

Initial development and deployment shall use a simple architecture:

- React frontend.
- Spring Boot backend.
- MySQL database.
- Local development environment.
- GitHub version control.
- Automated testing through CI when the first working vertical slice is established.

Docker and external deployment infrastructure may be introduced later.

The initial release shall not require Kubernetes, microservices or a distributed message broker.

## 12. Architecture Decisions

| Decision | Reason |
|---|---|
| Modular monolith | Faster initial development and simpler maintenance |
| REST API | Clear frontend-backend contract |
| MySQL | Structured transaction and business data |
| Backend authorization | Protect sensitive business information |
| Explicit reconciliation | Avoid silent source-system mutation |
| Controlled recovery | Preserve traceability and user oversight |
| Evidence-based trust indicators | Avoid opaque or misleading trust scores |
| Optional AI assistance | Keep core operations deterministic |
| Mermaid documentation | Version-controlled, editable diagrams |

## 13. Architecture Review Checklist

- [ ] Frontend and backend responsibilities are clear.
- [ ] Business modules have defined boundaries.
- [ ] Trust and Reliability are integrated without mixing their responsibilities.
- [ ] Role-based permissions are enforced by the backend.
- [ ] Private business data is protected.
- [ ] Verification evidence is traceable.
- [ ] Workflow failures and recovery paths are defined.
- [ ] Database responsibilities are documented.
- [ ] External integration boundaries are identified.
- [ ] MVP implementation order is agreed upon.
- [ ] Architecture is reviewed before implementation.

## 14. Implementation Phases

### Phase 1 — Foundation
- Repository and development setup.
- Product Charter.
- Requirements documentation.
- System Architecture.
- Database Design.
- API Design.

### Phase 2 — Reliability MVP
- Workflow creation.
- Order processing.
- Idempotency.
- Inventory and billing simulation.
- Failure tracking.
- Reconciliation.
- Controlled recovery.

### Phase 3 — Trust MVP
- Authentication and roles.
- Business profiles.
- Verification status.
- Consent-based sharing.
- Limited trust profile access.
- Access history.

### Phase 4 — Evidence and Learning
- Transaction evidence.
- Trust indicators.
- ShopMemory.
- FlowBridge Assist.
- Accessibility enhancements.

---

**Document Status:** Proposed — Pending Architecture Review

**Next Deliverable:** `docs/03_Design/Database_Design.md`