# SalesPilot AI CRM: Architecture & Feature Flow Plan

This document outlines the end-to-end data flows, feature responsibilities, and architectural decisions for the SalesPilot AI CRM. It serves as a guide for the development team to understand how the Core CRM, Background Jobs, AI Orchestration, and Workflow Engine interact.

---

## 1. High-Level Architecture Stack

- **Framework**: NestJS (REST API)
- **Database**: PostgreSQL (via Prisma ORM)
- **Vector Database**: Qdrant (for Semantic Search & RAG)
- **Background Jobs**: BullMQ backed by Redis (`ioredis`)
- **AI Orchestration**: Gemini API powered by LangChain and LangGraph
- **Authentication**: Better Auth (Google/GitHub OAuth)

---

## 2. Core CRM Endpoints (CRUD)

These modules represent the relational foundation of the platform.

### Standard Operations
- **`Companies` & `Contacts`**: Basic relational entities. When created or updated, they only interact with the PostgreSQL database.
- **`Deals`**: Represents sales pipeline stages. Connected to a `Company` and owned by a `Member`.
- **`Tickets`**: Represents customer support inquiries.

### Tenant Isolation Rule
Every single query inside these modules **must** enforce tenant isolation using the `organizationId` from the authenticated user's session:
```typescript
this.prisma.lead.findMany({ where: { organizationId: user.organizationId } })
```

---

## 3. Asynchronous Flow (BullMQ & Redis)

To prevent blocking the main HTTP threads (especially during slow LLM generation calls), we use **BullMQ**. We have two dedicated queues:

1. **`ai-queue`**: Handles AI/LLM heavy tasks (Scoring, Drafting, Summarizing).
2. **`workflow-queue`**: Handles internal rule evaluations and executing workflow actions (Emails, Slack pings, automated reassignment).

### Example Flow: Lead Creation
1. Client calls `POST /leads`.
2. `LeadsController` creates the Lead in Postgres via `LeadsService`.
3. `LeadsService` immediately returns a `201 Created` response to the client.
4. `LeadsService` dispatches an event to the `ai-queue`: `{ type: 'SCORE_LEAD', leadId: '123' }`.
5. `AiOrchestrationModule` (acting as the BullMQ Worker) picks up the job in the background, calculates the score, and updates the database.

---

## 4. AI Orchestration (LangChain + LangGraph + Gemini)

The `AiOrchestrationModule` is the brain of the platform. It uses **LangGraph** to build stateful AI agent workflows.

### Feature A: AI Lead Scoring & Enrichment
- **Trigger**: New Lead created.
- **Flow**:
  1. Worker receives `leadId`.
  2. Fetches Lead data from Postgres.
  3. LangGraph Agent calls Gemini to analyze firmographic data and assign a score (0-100).
  4. Saves score to `LeadScore` table.

### Feature B: AI Support Drafts (RAG)
- **Constraint**: **AI assists, human approves.** The AI *never* replies directly to a customer.
- **Trigger**: New `ConversationMessage` added to a `Ticket`.
- **Flow**:
  1. Worker takes the user's message.
  2. Queries **Qdrant** for relevant `KnowledgeChunk` embeddings (Semantic Search).
  3. Passes the context to Gemini to generate a response draft.
  4. Saves draft to `OutboundMessage` with status `PENDING_APPROVAL`.
  5. The UI shows the draft to the Support Agent, who can edit and click "Approve".

### Feature C: Conversation Summarization
- **Trigger**: Ticket is closed.
- **Flow**:
  1. Worker grabs the entire `Conversation` thread.
  2. Gemini generates a structured summary (key points, sentiment).
  3. Saves to `ConversationSummary`.
  4. Generates an embedding for the summary and saves it to **Qdrant** for future semantic search.

---

## 5. Workflow Engine (Rule Evaluation)

The `WorkflowEngineModule` enables users to define "If This, Then That" automations.

- **Trigger Evaluation**: 
  - Whenever an entity changes (e.g., `Ticket` created, `LeadScore` updated), an event is sent to the `workflow-queue`.
  - The `WorkflowEngineService` checks all active `WorkflowVersion` definitions for that Organization.
- **Condition Matching**: 
  - Evaluates if the event matches the defined trigger conditions (e.g., `LeadScore > 80`).
- **Action Execution**:
  - If matched, the engine executes the defined actions (e.g., `Assign to Rep X`, `Send Email`).

---

## 6. Developer Work Breakdown

To implement this plan, developers should tackle features in this order:

1. **Database & Auth (Completed)**: Prisma schema is locked; Auth is configured.
2. **Core CRM CRUD**: Finish implementing the standard Controllers and Services for `Leads`, `Tickets`, `Contacts`, `Companies`, `Deals`.
3. **Queue Infrastructure**: Configure `@nestjs/bullmq` and Redis.
4. **AI Orchestration Scaffolding**: Setup the Qdrant Client and LangChain/Gemini integration.
5. **AI Features**: Implement the LangGraph logic for Lead Scoring and Support Drafts.
6. **Workflow Engine**: Build the rule evaluator and action executor.
