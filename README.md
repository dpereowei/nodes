# Production-Grade SaaS Automation with n8n

## Overview

This project demonstrates a **self-hosted, production-oriented automation platform** built with n8n. It is designed to orchestrate real SaaS domain events safely and predictably, not to showcase toy integrations.

The system ingests events from a backend API, persists them for traceability, routes them through dedicated workflows, executes side effects across external systems, and captures failures explicitly for debugging and recovery.

This repository exists to answer one question clearly:
**Can this automation survive retries, partial failures, restarts, and operator mistakes?**

---

## Problem Statement

Modern SaaS systems generate domain events such as user signups, payment failures, and subscription cancellations. These events typically trigger fan-out workflows across CRM tools, notification systems, internal databases, and support tooling.

Common failure modes:

* Duplicate events due to retries
* Silent workflow failures
* Tight coupling between systems
* No audit trail for what actually happened

This project solves those problems by introducing a durable, observable automation layer using n8n in queue mode.

---

## Architecture

### High-Level Components

* **Mock SaaS API** – Emits domain events with validation, idempotency, and correlation IDs
* **n8n (Queue Mode)** – Orchestrates workflows asynchronously and durably
* **Postgres (App DB)** – Stores business state (users, subscriptions)
* **Postgres (n8n DB)** – Stores n8n execution state
* **Redis** – Backs n8n queue execution
* **External Integrations** – Stripe (test mode), Slack, CRM (mock)

### Event Flow

1. Client calls the API (e.g. `/signup`)
2. API validates payload and enforces idempotency
3. API emits a webhook event to n8n with a correlation ID
4. n8n ingress workflow persists the event immediately
5. Event is routed to a dedicated sub-workflow
6. Business state is updated and side effects executed
7. Failures are captured and routed to a dead-letter workflow

This ensures at-least-once delivery with explicit duplicate protection.

---

## Why n8n

n8n is used here **as an orchestration engine**, not a low-code toy.

Reasons:

* Self-hosted and data-resident
* Native queue-based execution
* Explicit error handling paths
* Sub-workflow composition
* JavaScript escape hatches when needed

What n8n is *not* used for:

* High-throughput data processing
* Low-latency synchronous APIs
* Business logic ownership

n8n coordinates work; it does not replace core services.

---

## Infrastructure

### Execution Mode

n8n runs in **queue mode** backed by Redis. This ensures:

* Workflow executions survive restarts
* Parallel workloads do not block each other
* Failure isolation between runs

### Data Isolation

Two Postgres databases are used:

* One for n8n internal state
* One for application and audit data

This limits blast radius and keeps business data decoupled from tooling internals.

---

## API Design

### Endpoints

* `POST /signup`
* `POST /payment_failed`
* `POST /subscription_cancelled`

### Guarantees

* All endpoints validate payloads using schemas
* Idempotency enforced via `Idempotency-Key`
* Each request generates a `correlation_id`
* Webhook emission retries with backoff
* Hard failures are surfaced, not swallowed

### Tradeoff

Idempotency storage is intentionally simple for demo purposes. In production, this would be backed by Redis or Postgres.

---

## Database Model

### Business Tables

* `users` – Canonical user records
* `subscriptions` – Subscription lifecycle state

### Automation Audit Tables

* `workflow_events` – Every ingested domain event
* `workflow_failures` – Captured workflow errors

This separation allows replay, auditing, and debugging without mutating business state.

---

## Workflows

### 1. SaaS Event Ingress

* Single public webhook
* Validates headers and payload
* Persists event immediately
* Routes to sub-workflows

### 2. User Signup Orchestration

* Idempotent user creation
* CRM projection
* Slack notification
* Explicit failure handling

### 3. Payment Failure Recovery

* Stripe webhook ingestion
* Subscription state update
* Finance alerting
* Follow-up scheduling

### 4. Subscription Cancellation Cleanup

* Soft deprovisioning
* Support notification
* Audit logging

### 5. Dead-Letter Handling

* Centralized error capture
* Failure threshold detection
* Alert throttling

No workflow hides errors. Silence is treated as a bug.

---

## Observability

Every request and workflow execution can be traced end-to-end using the `correlation_id`.

The ID appears in:

* API logs
* n8n execution metadata
* Database records
* Slack alerts

This enables fast debugging without guesswork.

---

## Failure Scenarios (Intentionally Supported)

* Duplicate API requests
* n8n restarts during execution
* Redis downtime
* Partial workflow failure
* External API unavailability

Failures are persisted and visible. Recovery is explicit.

---

## Security Considerations

* Secrets injected via environment variables
* No credentials stored in workflows
* No PII logged intentionally
* Single ingress webhook reduces attack surface

---

## Scaling Limits

This system is intentionally scoped.

Expected limits:

* Hundreds to low thousands of events per hour
* Moderate fan-out per event

Beyond this:

* Horizontal Redis scaling
* Workflow sharding
* Dedicated event bus (Kafka / SQS)

---

## What Would Change in Production

* Persistent idempotency store
* Authenticated ingress webhook
* Metrics backend (Prometheus)
* Dedicated retry queues per workflow
* Canary workflows for schema changes

---

## Demo

The demo intentionally shows failure:

1. Successful signup
2. Duplicate signup ignored
3. Payment failure event
4. Forced workflow error
5. Dead-letter capture
6. Recovery

Green paths are easy. Controlled failure is the goal.

---

## Final Note

This project is not a Zapier clone. It is an example of **event-driven automation engineering** using n8n as a reliable orchestration layer.

If you are evaluating this repository, start by breaking it. That is the intended entry point.
