# SalesPilot Database Design

**Status:** Approved architecture, amended to exclude WhatsApp and email integrations  
**Date:** 2026-08-24  
**Database:** PostgreSQL 16+ with pgvector  
**ORM:** Prisma ORM 7  
**Authentication:** Better Auth with the organization plugin

## 1. Purpose and scope

This design implements the CRM, support, AI, and workflow requirements in the SalesPilot PRD. The design is deliberately production-oriented, but it stays inside the stated product scope:

- CRM: companies, contacts, leads, stages, deals, notes, tasks, and tags.
- Support: tickets, conversations, encrypted messages, SLA tracking, and notifications.
- AI: lead scoring, enrichment, RAG-grounded drafts, citations, conversation summaries, and semantic search.
- Automation: versioned workflows, asynchronous runs, retries, and visible failure records.
- Auditability: every material change and every customer-facing AI-assisted message is traceable.

The design does not include billing, subscriptions, marketplace integrations, WhatsApp, email integrations, native mobile support, telephony, product catalogues, forecasting, or unrestricted custom fields. Those are separate future projects, not schema placeholders.

Because email integration is excluded, the MVP's live support channel is the embedded web chat widget. Email outreach remains a reviewable draft only: a user may copy it into an external mail client, but SalesPilot neither ingests nor delivers email in this release.

## 2. Key architectural decisions

### 2.1 Multi-tenancy is required

`Organization` is the tenant/workspace. It is supplied by the Better Auth organization plugin and represents the business using SalesPilot.

`Company` is a CRM account/customer of that tenant. It must never be reused as the tenant model.

Every business-owned row carries `organizationId`, is indexed by it, and is protected by both application authorization and PostgreSQL row-level security (RLS). Better Auth's global authentication tables are intentionally not tenant-scoped.

### 2.2 Better Auth owns authentication and membership

The Better Auth models remain compatible with the current core and organization-plugin schema:

| Concern | Models |
| --- | --- |
| Identity and login | `User`, `Session`, `Account`, `Verification` |
| Tenant and RBAC | `Organization`, `Member`, `Invitation` |

`Member`, not `User`, is the tenant-local actor. The member role is one of `owner`, `admin`, `manager`, `sales`, or `support`. A person can be a member of more than one organization with different roles. There is no global application role on `User`.

The organization plugin stores the active workspace in `Session.activeOrganizationId`. Authorization always verifies that the active member belongs to the target organization.

Teams and dynamic roles are not enabled initially. The PRD requires functional roles, not arbitrary organization-defined roles or team-capacity management.

### 2.3 Human approval is a database-enforced workflow state

No customer-facing outbound message may reach `SENT` status without an approver, approval time, and final message payload. This applies to AI drafts and workflow-created messages. A PostgreSQL trigger enforces the rule; UI checks alone are not trusted.

Automations may perform safe internal actions, such as assigning a record, creating a task, applying a tag, or updating an allowed workflow field. A workflow action that would contact a customer creates an `OutboundMessage` in `PENDING_APPROVAL`; it never sends directly.

### 2.4 Sensitive content uses application-level envelope encryption

Conversation messages, generated drafts, and summaries are stored in encrypted fields (`...Ciphertext`, `...Iv`, and `keyVersion`). The application decrypts only in an authorized service boundary before display or a documented LLM call. File-system or disk encryption alone is not considered sufficient for this content.

Embeddings are still sensitive derived data. They are tenant-isolated, access-controlled, and never exposed directly to clients.

### 2.5 Async work is transactional and idempotent

Creating a lead, ticket, or workflow event writes an `OutboxEvent` in the same database transaction. A worker publishes it to BullMQ only after commit. Consumers use a stable idempotency key so retries cannot duplicate customer messages, assignments, or workflow runs.

## 3. Model inventory

### 3.1 Better Auth and tenancy

| Model | Purpose | Important constraints |
| --- | --- | --- |
| `User` | Global identity | Better Auth core model; email unique. |
| `Session` | Login session | Unique session token; includes `activeOrganizationId`. |
| `Account` | Password or OAuth identity | Unique `(providerId, accountId)` as required by Better Auth. |
| `Verification` | Expiring verification/reset records | Indexed expiry for cleanup. |
| `Organization` | SalesPilot workspace / tenant | Unique slug; deletion disabled in auth configuration. |
| `Member` | User membership and tenant-local role | Unique `(userId, organizationId)` and extra unique `(id, organizationId)` to support tenant-safe composite foreign keys. |
| `Invitation` | Pending organization invite | Unique active invite policy enforced in migration; expired records retained for audit. |

All references to an owner, assignee, creator, approver, or audit actor within tenant-owned data use a `Member` reference where possible. Composite foreign keys include `organizationId`, preventing an actor from another organization being attached to a record.

### 3.2 CRM

| Model | Purpose | Key fields and relationships |
| --- | --- | --- |
| `Company` | CRM customer/account | Tenant, name, normalized domain, industry, size, owner member, attributes JSON, archive time. Domain is unique per tenant when present. |
| `Contact` | Person at a CRM company | Tenant, company, name, primary email, phone, job title, owner member, attributes JSON, archive time. Email is unique per tenant when present. |
| `Pipeline` | Configurable lead or deal pipeline | Tenant, `kind` (`LEAD` or `DEAL`), name, default flag. |
| `PipelineStage` | Ordered stage in a pipeline | Pipeline, immutable key, display name, ordinal, win/loss marker, probability. Unique stage key and position per pipeline. |
| `Lead` | Inbound prospect before conversion | Tenant, optional company/contact, pipeline and stage, owner member, source, lifecycle status, `currentScore`, score time, converted deal, attributes, archive time. |
| `LeadScore` | Immutable lead scoring history | Lead, optional AI generation, source (`AI` or `MANUAL`), score 0-100, explanation, factors, actor/reason for manual score. |
| `Deal` | Sales opportunity created from a lead or directly | Tenant, company, primary contact, pipeline/stage, owner member, source lead, name, amount decimal, ISO currency, expected close date, closed times. |
| `Task` | Follow-up/action item | Tenant, assignee member, creator member, status, priority, due/completed time, optional lead/deal/ticket/contact/company links, optional workflow run source. |
| `Note` | Human-authored CRM note | Tenant, author member, encrypted content, optional related CRM record links, archive time. |
| `Tag` | Tenant-local label | Tenant, normalized name, display name, color. |
| `LeadTag`, `ContactTag`, `TicketTag` | Referentially safe tag assignments | Each has a tenant-local composite unique key. Separate join tables avoid an unvalidated polymorphic `entityId`. |
| `ImportJob`, `ImportRowError` | CSV lead import accountability | Tenant, importer member, status/counts, source file metadata, encrypted invalid-row details. |

The stage reference uses a composite `(pipelineId, stageId)` relation so a record cannot use a stage from a different pipeline. A migration trigger also validates that lead pipelines are `LEAD` pipelines and deal pipelines are `DEAL` pipelines.

### 3.3 Conversations and support

| Model | Purpose | Key fields and relationships |
| --- | --- | --- |
| `Conversation` | Channel-neutral thread | Tenant, channel (`WEB_CHAT`, `MANUAL`), external thread identifier, subject, optional primary contact/company/lead, opened/closed/last activity times. |
| `ConversationMessage` | Ordered inbound/outbound message | Conversation, sender kind, optional sender member/contact, external provider ID, encrypted body, delivery time, message metadata. Unique provider ID per integration where present. |
| `Ticket` | Support case created from inbound conversation | Tenant, conversation, customer company/contact, title, category, priority, status, assignee member, SLA policy, first-response/resolution due and completed times. One ticket owns one primary conversation. |
| `SlaPolicy` | Configurable support targets | Tenant, name, priority, first-response and resolution durations, escalation settings, active flag. |
| `TicketSlaEvent` | Immutable SLA lifecycle | Ticket, event (`STARTED`, `FIRST_RESPONSE_BREACHED`, `RESOLUTION_BREACHED`, `ESCALATED`, `MET`), due/occurred time, causing workflow run. |

`ConversationSummary` is linked to a conversation, which in turn is linked through actual foreign keys to the ticket, lead, contact, and company concerned. The design intentionally avoids a weak `refType`/`refId` relationship.

### 3.4 Knowledge and AI

| Model | Purpose | Key fields and relationships |
| --- | --- | --- |
| `KnowledgeBaseArticle` | Tenant knowledge-base source | Title, source URL, status, encrypted body, version, author member, published/archive times. |
| `KnowledgeChunk` | Searchable article segment | Article, ordinal, encrypted text, content hash, embedding vector, token count. |
| `AiGeneration` | Immutable record of one provider call | Tenant, feature, status, provider/model, prompt version, request hash, encrypted input/output, latency, token/cost metadata, error details. |
| `AiCitation` | Evidence shown with an AI answer | AI generation, knowledge chunk, rank, relevance score, encrypted quoted excerpt. |
| `ConversationSummary` | Structured summary of a thread | Conversation, AI generation, encrypted summary, key points/actions JSON, sentiment, embedding, creator/approval metadata. |
| `OutboundMessage` | Human-reviewed customer communication or email draft | Tenant, channel, recipient, encrypted subject/body, source conversation/lead/ticket/contact, optional AI generation and workflow run, status, editor member, approver member, timestamps, and provider result for web chat only. Email records are `DRAFT_ONLY` and have no provider delivery fields. |

`LeadScore` refers to the `AiGeneration` that produced it when the score is automatic. AI errors do not block lead or ticket creation: an unsuccessful `AiGeneration` records the error and the CRM record remains usable.

The schema uses the pgvector column type for `KnowledgeChunk.embedding` and `ConversationSummary.embedding`. Prisma represents it as `Unsupported("vector")`; vector installation, dimensions, and HNSW indexes are defined in a custom SQL migration. Similarity search uses TypedSQL or parameterized raw SQL, not a second vector database.

### 3.5 Workflow and platform operations

| Model | Purpose | Key fields and relationships |
| --- | --- | --- |
| `Workflow` | User-managed automation definition | Tenant, name, status (`DRAFT`, `ACTIVE`, `PAUSED`, `ARCHIVED`), trigger type, current version, creator/updater members. |
| `WorkflowVersion` | Immutable published workflow snapshot | Workflow, version number, trigger/condition/action definition JSON, hash, author member, published time. |
| `WorkflowRun` | One asynchronous response to an event | Tenant, workflow/version, trigger event, aggregate type/ID, idempotency key, status, timing, attempt, error summary. |
| `WorkflowStepRun` | Execution record for each action | Workflow run, ordinal, action type, status, idempotency key, input/output JSON, timing, retry/error details. |
| `OutboxEvent` | Transactional integration-event handoff | Tenant, event type, aggregate type/ID, payload JSON, idempotency key, publication/processing state, retry/error fields. |
| `IntegrationConnection` | Web chat, Slack, or webhook connection | Tenant, provider, status, encrypted credentials, non-sensitive settings JSON, last health time. Email and WhatsApp providers are not modelled in this release. |
| `Notification` | In-app notification | Tenant, recipient member, kind, payload JSON, read/delivered times. Email notifications are not delivered in this release. |
| `AuditEvent` | Append-only accountability record | Tenant, actor member/system actor, action, entity type/ID, request correlation ID, before/after JSON, IP/user-agent, occurred time. |

Workflow JSON is versioned and immutable after publication. Runtime data is never overwritten into the definition. `WorkflowRun` and `WorkflowStepRun` retain terminal errors, fulfilling the manager-visible automation-health requirement.

## 4. Required enums

The Prisma schema will use constrained enums for stable workflow states rather than unconstrained strings. Core examples are:

- `MemberRole`: role values are maintained by Better Auth as strings because the plugin supports role composition; the application only permits the five defined values.
- `PipelineKind`: `LEAD`, `DEAL`.
- `LeadStatus`, `DealStatus`, `TicketStatus`, `TaskStatus`.
- `TicketPriority`: `LOW`, `NORMAL`, `HIGH`, `URGENT`.
- `ConversationChannel`: `WEB_CHAT`, `MANUAL`.
- `OutboundMessageChannel`: `WEB_CHAT`, `EMAIL_DRAFT`.
- `MessageDirection` and `OutboundMessageStatus`, including `PENDING_APPROVAL`, `APPROVED`, `SENDING`, `SENT`, `DRAFT_ONLY`, `FAILED`, `CANCELLED`.
- `AiFeature`, `AiGenerationStatus`, `LeadScoreSource`.
- `WorkflowStatus`, `WorkflowRunStatus`, `WorkflowStepStatus`, and `WorkflowTrigger`.
- `OutboxStatus`, `NotificationKind`, and `AuditAction`.

## 5. Database safeguards outside Prisma's schema language

These controls are required and will be delivered as reviewed SQL migrations alongside `schema.prisma`.

1. **Extensions and search** - Enable `vector` and `pgcrypto` where the selected PostgreSQL platform requires it; create explicit embedding dimensions and HNSW indexes.
2. **RLS** - Enable and force RLS on every tenant-owned table. Policies compare `organization_id` with transaction-local `app.organization_id`; the API sets that value with `set_config` inside every database transaction. The migration role is separate from the runtime role so the table owner cannot silently bypass policies.
3. **Tenant-consistent foreign keys** - Use composite foreign keys for tenant-local actors and records. Where Prisma cannot express a cross-table business invariant, add a trigger.
4. **Approval gate** - Reject a transition of an `OutboundMessage` to `SENT` unless approval fields and final encrypted payload are present.
5. **Data validity** - Check lead scores are in 0-100, monetary amounts are non-negative, stage ordinals are positive, and first-response/resolution dates are ordered correctly.
6. **One active default** - Use partial unique indexes for the one default pipeline per organization and pipeline kind, and for any active integration uniqueness rule.
7. **Idempotency** - Use unique indexes on outbox, workflow-run, and external-message idempotency keys.
8. **Append-only audit** - Revoke application update/delete access to `AuditEvent` and use an insert-only application path.

## 6. Query and indexing strategy

The schema includes composite indexes that begin with `organizationId`, then the view filter/order fields. Representative indexes include:

- Leads: `(organizationId, status, currentScore DESC)`, `(organizationId, ownerMemberId, createdAt DESC)`, and `(organizationId, pipelineId, pipelineStageId)`.
- Tickets: `(organizationId, status, priority, firstResponseDueAt)`, `(organizationId, assigneeMemberId, updatedAt DESC)`, and `(organizationId, resolutionDueAt)`.
- Conversations/messages: `(organizationId, lastActivityAt DESC)`, `(conversationId, sentAt)`, and unique external provider identifiers.
- Workflow runs: `(organizationId, status, createdAt DESC)` and unique `(workflowVersionId, idempotencyKey)`.
- Tasks/notifications: `(organizationId, assigneeMemberId, dueAt)` and `(recipientMemberId, readAt, createdAt DESC)`.
- Knowledge: article status/version indexes plus custom vector indexes on embeddings.

No table partitioning, read replicas, materialized aggregates, or separate search database is included at this stage. The PRD target of roughly 10,000 records does not justify those operational costs. The indexes above preserve the upgrade path.

## 7. Data flow guarantees

### Lead ingestion

Form, manual, and CSV imports create the lead in one transaction, write audit and outbox records, then return. The worker creates a lead-scoring `AiGeneration`, appends `LeadScore`, updates `Lead.currentScore`, and may create an `OutboundMessage` draft. Failure leaves the lead present and visibly unscored.

### Support reply

An inbound embedded-chat message is encrypted and appended to its conversation. The system creates or updates the ticket, calculates SLA dates, writes an outbox event, and returns. RAG creates `AiGeneration` plus `AiCitation` records and an `OutboundMessage` in `PENDING_APPROVAL`. An agent can edit, approve, and send it through web chat; the approval trigger protects the final transition. Email outputs are saved as reviewed drafts only.

### Workflow execution

Domain changes produce outbox events. The worker resolves active workflow versions, creates idempotent runs and step runs, and retries safe failures. Web-chat contact actions terminate by creating a pending approval record; email actions create a draft-only record. Managers see terminal state and error details without inspecting queue logs.

## 8. Authorization and retention policy

- Roles are authorized server-side through Better Auth's organization access controller, never solely by client UI.
- The API must select an active organization from the authenticated session and open a transaction that sets the RLS tenant context before querying tenant data.
- Organization deletion is disabled. Tenant closure is a controlled operational process with retention/export handling, not a cascading app delete.
- CRM records use `archivedAt` rather than physical deletion where history matters. Auth records follow Better Auth's retention rules. Audit, score, generation, workflow, and SLA histories remain immutable.
- Sensitive content is never logged in `AuditEvent`, outbox payloads, error messages, or queue metadata. Those carry opaque IDs and non-sensitive metadata only.

## 9. Implementation artifacts

After this document is approved, implementation will create:

1. `prisma/schema.prisma` - Prisma 7 model, enum, relationship, and regular-index definition.
2. `prisma.config.ts` - Prisma 7 datasource configuration, using `DATABASE_URL`.
3. `src/auth/permissions.ts` and `src/auth/auth.config.ts` - Better Auth Prisma adapter, organization plugin, and tenant-local role definitions.
4. Custom SQL migrations - extensions, vector columns/indexes, RLS, constraints, approval trigger, and partial indexes.
5. A small schema smoke test - verifies the Prisma schema, generated client, and migration SQL can be parsed; database integration tests are added when a PostgreSQL test connection is available.

## 10. Sources consulted

- SalesPilot PRD, pages 1-12, including the draft data model and explicit MVP exclusions.
- Better Auth database documentation and organization plugin documentation, checked 2026-08-24.
- Prisma ORM 7 generator, PostgreSQL configuration, and pgvector documentation, checked 2026-08-24.
