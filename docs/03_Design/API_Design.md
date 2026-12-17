# FLOWBRIDGE — API Design

**Document Version:** 1.0  
**Status:** Proposed — For Review  
**Product:** FLOWBRIDGE  
**Category:** Business Reliability & Operational Learning Platform  
**API Style:** REST  
**Base Path:** `/api/v1`

---

## 1. Purpose

This document defines the REST API structure, endpoint responsibilities, request and response formats, authentication requirements, authorization rules, error handling, and reliability controls for FLOWBRIDGE.

The API acts as the communication layer between the React frontend and the Spring Boot backend.

The API design supports the initial Reliability MVP while reserving a clear extension path for FlowBridge Trust, ShopMemory, and FlowBridge Assist.

## 2. Design Principles

- Consistent REST resource naming and HTTP methods.
- Secure authentication and role-based authorization.
- Business-level tenant isolation.
- Idempotent handling of critical operations.
- Traceable workflow execution and recovery.
- Standardized error responses.
- Input validation at the API boundary.
- No unauthorized access to business or transaction information.
- Versioned APIs to support future compatibility.
- Accessibility-friendly error messages and response structures.

## 3. API Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[REST API]
    B --> C[Authentication and Authorization]
    B --> D[Business and Workflow Services]
    D --> E[Workflow Engine]
    E --> F[Reliability Engine]
    E --> G[Reconciliation Service]
    F --> H[Recovery Service]
    D --> I[MySQL Database]
    H --> I
    G --> I
```

The frontend communicates only through the REST API. Business rules and reliability decisions remain on the backend.

## 4. API Base Configuration

| Property | Proposed value |
|---|---|
| Base URL | `/api/v1` |
| Data format | JSON |
| Character encoding | UTF-8 |
| Authentication | Secure token/session strategy, finalized before implementation |
| API documentation | OpenAPI / Swagger |
| Transport | HTTPS in deployed environments |
| Date/time format | ISO 8601 |
| API versioning | URL-based |

All timestamps should use UTC in API responses.

Example:

```json
{
  "createdAt": "2026-12-17T10:30:00Z"
}
```

## 5. Authentication and Authorization

### 5.1 Authentication Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/auth/register` | Register a user |
| POST | `/auth/login` | Authenticate a user |
| POST | `/auth/refresh` | Refresh an authentication session |
| POST | `/auth/logout` | End the current session |

The final authentication mechanism must use secure token or session handling, protected transport, appropriate expiration, and safe logout behavior.

Passwords must never be stored or returned in plain text.

### 5.2 Initial Roles

| Role | Responsibility |
|---|---|
| BUSINESS_ADMIN | Manage business settings, users and permissions |
| OPERATOR | Execute and monitor permitted workflows |
| VIEWER | View permitted workflow and execution information |
| BUYER | Access permitted buyer-side Trust features |
| SELLER | Manage permitted seller-side Trust information |

The first Reliability MVP primarily uses BUSINESS_ADMIN, OPERATOR and VIEWER.

BUYER and SELLER are introduced with the Trust module.

### 5.3 Authorization Rules

- Every protected endpoint must validate the authenticated user.
- Every business-scoped request must verify business membership.
- Users must only access resources belonging to businesses they are authorized to access.
- Role permissions must be checked on the backend.
- Frontend role-based visibility is not a substitute for backend authorization.
- Sensitive actions must be recorded in audit logs.

## 6. Business Management API

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/businesses` | Create a business account |
| GET | `/businesses` | List businesses accessible to the user |
| GET | `/businesses/{businessId}` | View business details |
| PATCH | `/businesses/{businessId}` | Update permitted business details |
| GET | `/businesses/{businessId}/members` | List business members |
| POST | `/businesses/{businessId}/members` | Invite or add a member |
| PATCH | `/businesses/{businessId}/members/{memberId}` | Update member permissions |

Only authorized business administrators can manage business membership and settings.

## 7. Workflow Management API

Workflows describe the sequence of business operations that FLOWBRIDGE monitors.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/businesses/{businessId}/workflows` | Create a workflow |
| GET | `/businesses/{businessId}/workflows` | List workflows |
| GET | `/workflows/{workflowId}` | View workflow details |
| PATCH | `/workflows/{workflowId}` | Update a workflow |
| POST | `/workflows/{workflowId}/executions` | Start a workflow execution |
| GET | `/workflows/{workflowId}/executions` | List workflow executions |

### 7.1 Create Workflow — Example

**POST** `/api/v1/businesses/{businessId}/workflows`

Request:

```json
{
  "name": "Customer Order Processing",
  "description": "Tracks order, inventory and billing operations",
  "workflowType": "ORDER_PROCESSING",
  "enabled": true
}
```

Example response:

```json
{
  "workflowId": "wf_1001",
  "name": "Customer Order Processing",
  "status": "ACTIVE",
  "createdAt": "2026-12-17T10:30:00Z"
}
```

The identifiers are illustrative examples, not pre-existing production records.

## 8. Workflow Execution API

An execution represents one attempt to process a business workflow.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/executions/{executionId}` | Retrieve execution details |
| GET | `/executions/{executionId}/steps` | Retrieve execution steps |
| GET | `/executions/{executionId}/events` | Retrieve execution events |
| POST | `/executions/{executionId}/reconciliations` | Request reconciliation |

### 8.1 Start Execution — Example

**POST** `/api/v1/workflows/{workflowId}/executions`

Request:

```json
{
  "businessReference": "ORDER-10001",
  "input": {
    "orderId": "ORDER-10001",
    "customerReference": "CUSTOMER-501"
  }
}
```

Example response:

```json
{
  "executionId": "exec_2001",
  "workflowId": "wf_1001",
  "status": "STARTED",
  "businessReference": "ORDER-10001",
  "createdAt": "2026-12-17T10:35:00Z"
}
```

The backend validates the workflow, permissions, input and idempotency requirements before starting execution.

## 9. Reliability and Reconciliation API

Reconciliation compares expected business outcomes with observed system states.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/executions/{executionId}/reconciliations` | Start reconciliation |
| GET | `/reconciliations/{reconciliationId}` | View reconciliation result |
| GET | `/executions/{executionId}/reconciliations` | List reconciliation records |

Possible reconciliation statuses:

- MATCHED
- MISMATCHED
- INCOMPLETE
- REVIEW_REQUIRED
- FAILED

A mismatch must be reported with supporting evidence.

Reconciliation must not silently modify records in connected business systems.

## 10. Recovery API

Recovery operations must be controlled, traceable and safe.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/executions/{executionId}/recovery-previews` | Generate a recovery preview |
| GET | `/recoveries/{recoveryId}` | View recovery details |
| POST | `/recoveries/{recoveryId}/approvals` | Submit an approval decision |
| POST | `/recoveries/{recoveryId}/execute` | Execute an approved recovery |

### 10.1 Recovery Rules

1. Preview recovery effects before execution.
2. Clearly distinguish simulation from actual execution.
3. Require approval when the configured risk policy demands it.
4. Validate that the recovery is still safe to execute.
5. Prevent duplicate execution.
6. Record the actor, action, timestamp and result.
7. Provide a clear failure reason when recovery cannot proceed.

A preview endpoint must not perform the actual recovery operation.

## 11. Idempotency

Idempotency prevents duplicate processing when clients retry requests.

Critical state-changing operations should support the `Idempotency-Key` request header.

Example:

```http
POST /api/v1/workflows/wf_1001/executions
Idempotency-Key: 8f3a-example-unique-key
Content-Type: application/json
```

### Expected behavior

| Situation | Expected behavior |
|---|---|
| New key | Process the request |
| Same key and same payload | Return the original operation result |
| Same key and different payload | Return HTTP 409 |
| Concurrent duplicate requests | Allow only one operation to be accepted |

The idempotency scope must include the authenticated business and operation. Database constraints and transactional handling must enforce uniqueness.

Idempotency records should have a documented retention policy.

## 12. ShopMemory API — Planned Extension

ShopMemory stores operational learning from previous incidents and recommended checks.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/incidents` | List permitted incidents |
| GET | `/incidents/{incidentId}` | View incident details |
| GET | `/incidents/{incidentId}/recommended-checks` | Retrieve recommended checks |
| POST | `/recommended-checks/{checkId}/outcomes` | Record a check outcome |
| GET | `/businesses/{businessId}/operational-insights` | Retrieve permitted operational insights |

Possible check outcomes:

- DONE
- SKIPPED
- NOT_APPLICABLE

Preventive effectiveness indicators must consider sample size, context and possible confounding factors. They must not be presented as proof of causation.

These endpoints are planned and are not part of the initial Reliability MVP.

## 13. FlowBridge Trust API — Planned Extension

FlowBridge Trust introduces controlled business verification and consent-based information sharing.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/businesses/{businessId}/trust-profile` | Retrieve an authorized Trust profile |
| POST | `/businesses/{businessId}/verification-requests` | Request business verification |
| GET | `/businesses/{businessId}/verification-records` | View permitted verification records |
| POST | `/sharing-requests` | Request access to selected business information |
| GET | `/sharing-requests/{requestId}` | View a sharing request |
| POST | `/sharing-requests/{requestId}/decision` | Approve or reject a request |
| GET | `/shared-profiles/{shareId}` | Retrieve information permitted by a valid share |

### Trust API Rules

- Business information must not be exposed without authorization.
- Sharing must be purpose-specific and consent-based.
- A business owner must be able to understand what information is being shared and with whom.
- Sharing permissions must support expiry and revocation.
- Verification status must distinguish verified, pending, rejected, expired and unable-to-verify states.
- Simulated verification must be explicitly identified as simulated.
- Trust indicators must show evidence freshness and available history.
- New businesses with insufficient history must not automatically receive a negative rating.
- FLOWBRIDGE must not present itself as a credit bureau or make lending eligibility decisions.

These endpoints are planned extensions, not initial MVP functionality.

## 14. FlowBridge Assist API — Planned Extension

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/assist/explanations` | Explain a workflow or incident |
| POST | `/assist/summaries` | Summarize permitted operational information |
| POST | `/assist/read-aloud` | Prepare accessible spoken output |

Assist responses must be grounded in authorized FLOWBRIDGE data.

AI must not independently approve sensitive recovery actions or bypass access controls.

## 15. Standard Response Structure

Successful response example:

```json
{
  "success": true,
  "data": {
    "executionId": "exec_2001",
    "status": "STARTED"
  },
  "timestamp": "2026-12-17T10:35:00Z"
}
```

Error response example:

```json
{
  "success": false,
  "error": {
    "code": "RESOURCE_NOT_FOUND",
    "message": "The requested workflow execution was not found.",
    "details": []
  },
  "timestamp": "2026-12-17T10:35:00Z"
}
```

Error messages must be clear without revealing internal implementation details, secrets or sensitive information.

## 16. HTTP Status Codes

| Status | Meaning | Example |
|---|---|---|
| 200 | OK | Successful retrieval or update |
| 201 | Created | Resource created |
| 202 | Accepted | Asynchronous operation accepted |
| 204 | No Content | Successful operation without response body |
| 400 | Bad Request | Invalid request structure |
| 401 | Unauthorized | Authentication required |
| 403 | Forbidden | Insufficient permission |
| 404 | Not Found | Resource unavailable |
| 409 | Conflict | Idempotency or state conflict |
| 422 | Unprocessable Entity | Business validation failure |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Unexpected server error |
| 503 | Service Unavailable | Temporary service unavailability |

## 17. Pagination and Filtering

List endpoints should support consistent pagination.

Example:

```http
GET /api/v1/businesses/{businessId}/workflows?page=0&size=20&sort=createdAt,desc
```

Example response:

```json
{
  "success": true,
  "data": {
    "items": [],
    "page": 0,
    "size": 20,
    "totalElements": 0,
    "totalPages": 0
  }
}
```

Filtering should be added only where it has a clear business use case.

## 18. Validation and Security

- Validate all incoming request bodies.
- Apply backend authorization to every protected resource.
- Enforce business-level tenant isolation.
- Use parameterized database queries.
- Protect against unauthorized object-level access.
- Apply request size limits and rate limiting.
- Avoid exposing sensitive information in API responses.
- Never log passwords, authentication tokens or secrets.
- Validate uploaded documents before processing.
- Maintain audit records for sensitive actions.
- Use HTTPS in production.
- Define secure CORS policies.
- Apply retention and deletion policies to personal and business data.

## 19. API Testing Strategy

API tests must cover:

| Test Category | Validation |
|---|---|
| Functional | Correct endpoint behavior |
| Authentication | Protected endpoint access |
| Authorization | Role and business membership checks |
| Validation | Invalid and missing input |
| Idempotency | Duplicate request handling |
| Reconciliation | Correct mismatch detection |
| Recovery | Preview, approval and execution controls |
| Tenant isolation | Cross-business data access prevention |
| Error handling | Correct status and response structure |
| Performance | Response time under expected load |

Proposed tools:

- JUnit 5
- Mockito
- Spring Boot Test
- MockMvc
- Postman
- OpenAPI / Swagger

## 20. Implementation Priority

| Phase | API Scope | Priority |
|---|---|---|
| Phase 1 | Authentication and business accounts | P0 |
| Phase 2 | Workflow management and execution | P0 |
| Phase 3 | Idempotency and reconciliation | P0 |
| Phase 4 | Recovery preview and controlled execution | P1 |
| Phase 5 | ShopMemory | P2 |
| Phase 6 | FlowBridge Trust | P2 |
| Phase 7 | FlowBridge Assist and accessibility extensions | P2 |

The first implementation should complete one end-to-end Reliability workflow before expanding into every planned module.

## 21. Acceptance Criteria

- [ ] REST API conventions and versioning are defined.
- [ ] Authentication and role-based authorization are documented.
- [ ] Business-level access control is specified.
- [ ] Workflow and execution endpoints are documented.
- [ ] Reconciliation and recovery endpoints are documented.
- [ ] Idempotency behavior is defined.
- [ ] Standard response and error formats are defined.
- [ ] Pagination and validation rules are documented.
- [ ] Security and audit requirements are included.
- [ ] Planned Trust, ShopMemory and Assist endpoints are clearly separated from MVP scope.
- [ ] API contracts are reviewed before implementation.

## 22. Document Status

**Status:** Proposed — For Review

This document defines the intended API contract for FLOWBRIDGE. Endpoint names, schemas, authentication mechanisms and implementation details may be refined during technical review.

No endpoint should be considered implemented until its code, tests and API documentation are available in the repository.

---

**FLOWBRIDGE — Connect. Verify. Recover. Learn.**