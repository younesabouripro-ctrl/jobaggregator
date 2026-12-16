# PRODUCT SPECIFICATIONS & ARCHITECTURAL DECISION RECORDS (ADR)

This document serves as the single source of truth for engineering choices, algorithmic design, data lifecycle, and security mitigations of the JOB_AGGREGATOR platform.

---

## 1. PRODUCT METRICS & COMPETITIVE STRATEGY

### Market Context & Problem Engineering
* **The Problem:** Technical job boards suffer from extreme fragmentation, unstandardized text payloads, and inaccurate taxonomy matching. Job seekers waste cognitive bandwidth parsing inconsistent salary definitions and ambiguous technical stacks across distinct portals.
* **Our Value Proposition:** A high-frequency technical aggregation platform that pulls real-world telemetry from production job ecosystems, normalizes schemas deterministically, and implements an isolated processing pipeline to compute granular, multidimensional profile-to-job matching vectors.

### Rationale of the Dashboard Interface
* **Feature Hypothesis:** Traditional text searching introduces matching latency. By executing attribute extraction and profile correlation *before* the rendering stage, user analytical throughput scales linearly with search volume.
* **KPI & Success Validation:**
  * System latency must remain $\le 200\text{ms}$ on standard indexed queries.
  * The score distribution curve must minimize false positives through weighted Jaccard/Cosine similarity constraints.
  * Successful data parsing throughput must maintain a $\ge 98.5\%$ validation rate against raw unstructured input strings.

---

## 2. ARCHITECTURAL DECISION RECORDS (ADR)

### ADR #01: Distributed Fullstack Micro-Architecture
* **Context:** The system handles two competing workloads: rapid frontend component rehydration/event driving and heavy text-parsing execution threads.
* **Decision:** Separation of concerns using Next.js (App Router, React 19) for the delivery layer and FastAPI (Python 3.11) for the orchestration and computational backend layer.
* **Implementation:** The frontend leverages unified network states (`@tanstack/react-query`) to request data from FastAPI routers (`/routes/offers.py`).
* **Rejected Alternative:** Monolithic Node.js/Express. Rejected due to single-threaded event loop blocking when executing high-cpu string tokenization and localized classification workflows.
* **Trade-offs:** Introduces distributed execution contexts, requiring explicit network decoupling and strict Cross-Origin Resource Sharing (CORS) configurations inside `backend/main.py`.

### ADR #02: Deterministic Data Collection & Throttling Controls
* **Context:** Integration of the production WeLoveDevs downstream ecosystem via an OpenAPI 3.0 specification, subjected to strict upstream structural enforcement and rate limit ceilings ($1\text{ req/sec}$).
* **Decision:** Engineering an asynchronous ingestion pipeline (`backend/routes/offers.py`) managing batched pagination with explicit rate-limit mitigation gates.
* **Implementation:** The ingestion loop encapsulates execution requests with an inline sliding window decorator (`backend/routes/limiter.py`) forcing a strict sleep interval $\ge 1.0\text{s}$ between outbound connection steps. Incoming data schemas are forced through strict validation pipes, scrubbing salary variations, and unifying spatial metrics into standardized schemas before persistent storage.
* **Trade-offs:** Delayed ingestion sync cycles are accepted to preserve connection token integrity and guarantee absolute compliance with the vendor SLA.

### ADR #03: Sandboxed Local Extraction Layer (AI Feature)
* **Context:** Classification and keyword parsing requirements must comply with air-gapped data isolation policies, compute sub-second responses, and stay under a $500\text{ MB}$ local storage budget.
* **Decision:** Deployment of a localized parsing microservice (`IA(PYTHON)/Microservice.py`) using a micro-model setup (`Model-Mini/`) embedded directly inside the backend container storage space.
* **Implementation:** Text payloads extracted from incoming jobs are tokenized locally. The script extracts technical requirements and matches them against user profile arrays via vector metrics, bypassing remote LLM network calls entirely.
* **Rejected Alternative:** API calls to cloud models (OpenAI API/Anthropic). Rejected due to network latency overhead ($>1.5\text{s}$ per call), external token billing liabilities, and structural violations of strict data security mandates.
* **Trade-offs:** Reduced semantic generation capabilities, balanced by execution speeds under $50\text{ms}$, minimal resource footprints, and zero dependency on external uptime states.

### ADR #04: Stateful Authentication & Access Escalation Safeguards
* **Context:** Administrative routines (manually triggering the ingestion worker, structural updates) must be strictly isolated from standard client privileges at the server layer.
* **Decision:** End-to-end token validation using Clerk JWT states, paired with static domain-level routing protection filters.
* **Implementation:** * **Frontend Guard:** Server and client components verify permissions via email metadata arrays before mounting paths (`/src/app/admin`).
  * **Backend Guard:** Every operational path inside `backend/routes/` reads, decrypts, and asserts the inbound bearer token state using state dependencies (`backend/routes/deps.py`). Standard domain profiles are immediately blocked at the server gate with explicit `403 Forbidden` status codes.
* **Trade-offs:** Direct dependency on Clerk availability for cryptographic verification routines; managed via aggressive credential state caching.

### ADR #05: Self-Hosted Continuous Integration Pipelines
* **Context:** Automated build validations must run inside environments identical to deployment targets to catch dependency fragmentation.
* **Decision:** Creation of an automated pipeline using GitHub Actions, restricted to run exclusively on custom architecture environments.
* **Implementation:** Fichier `.github/workflows/ci.yml` using strict `runs-on: self-hosted` properties. The automated agent sets up Python/Node virtual systems, boots up clean environments, executes regression scripts for data cleaning modules, and asserts code correctness against core endpoint systems.
* **Trade-offs:** Infrastructure overhead shifting towards hosting local physical or virtual agents, ensuring total testing isolation without standard public runner dependencies.