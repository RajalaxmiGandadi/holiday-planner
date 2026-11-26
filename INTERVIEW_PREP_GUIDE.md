# 🌴 Holiday Planner – AI-Powered Travel Assistant
## Complete Project & Deployment Interview Guide

---

## 1. Project Overview (The 30-Second Elevator Pitch)

> **"Holiday Planner"** is a full-stack, cloud-native Generative AI travel assistant that generates complete, personalized holiday itineraries in real time. Given origin, destination, travel dates, party size, travel vibe, and budget, it leverages **Google Gemini LLMs** with strict schema constraints to produce structured travel plans—including realistic flight itineraries, hotel accommodations with dynamic imagery, curated attractions, and weather forecasts.
>
> The system is architected as decoupled microservices: a **React + Tailwind** frontend served via an **Nginx** reverse proxy, a **Java 17 / Spring Boot** orchestration backend, containerized using multi-stage **Docker** builds, and deployed serverless on **Google Cloud Run** via automated **GitOps CI/CD with Google Cloud Build**.

---

## 2. Core Architecture & Technology Stack

```
[ Browser / Custom Domain: trialrun.in ]
               │
               ▼  (HTTPS)
┌─────────────────────────────────────────────────────────────┐
│ Google Cloud Run (Frontend Service: holiday-planner-frontend)│
│                                                             │
│   Nginx (Port 80)                                           │
│    ├── Serves React 19 SPA (Vite, Tailwind, Lucide)        │
│    └── Reverse Proxies /api/* ──────────────────────────┐   │
└─────────────────────────────────────────────────────────┼───┘
                                                          │ (SSL SNI internal call)
                                                          ▼
┌─────────────────────────────────────────────────────────────┐
│ Google Cloud Run (Backend Service: holiday-planner)         │
│                                                             │
│   Spring Boot 3 (Java 17, Tomcat Port $PORT)                │
│    ├── SearchController & AIController                      │
│    ├── RestTemplate + Jackson Object Mapper                 │
│    └── GeminiService (Prompt Engine & Cascade Fallback)     │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           ▼ (HTTPS POST with JSON Schema)
┌─────────────────────────────────────────────────────────────┐
│ Google Gemini Generative Language API (v1beta)              │
│   Models: gemini-2.5-flash -> gemini-2.0-flash -> fallback  │
└─────────────────────────────────────────────────────────────┘
```

| Layer | Technology | Key Responsibilities |
| :--- | :--- | :--- |
| **Generative AI** | Google Gemini API (`v1beta`), Google AI Studio | Structured JSON generation, Zero-shot constrained prompting |
| **Backend Service** | Java 17, Spring Boot 3, Gradle, Jackson | API Gateway, DTO serialization, multi-model fallback resiliency |
| **Frontend UI** | React 19, Vite, Tailwind CSS, Lucide Icons | Responsive dashboard, state management, interactive results view |
| **Reverse Proxy** | Nginx (`nginx:latest`) | SPA client-side routing, API reverse proxying, SSL SNI, CORS elimination |
| **Containers** | Docker (Multi-stage Debian-based builds) | Minimal footprint, production runtime isolation |
| **Cloud & Serverless** | Google Cloud Run, Container Registry (`gcr.io`) | Autoscaling to zero, zero-downtime rolling revisions, custom domain mapping |
| **CI/CD & DevOps** | Google Cloud Build + GitHub Webhook | Automatic trigger on git push to `main`, SHA-tagged container images |
| **DNS / Networking**| Hostinger DNS (`trialrun.in`), Google-managed SSL | CNAME/A record mapping, automated TLS certificate provisioning |

---

## 3. Deep Dive: Generative AI, LLM & Prompt Engineering

### A. Constrained Decoding & Structured Outputs
* **Challenge:** LLMs typically output conversational prose, markdown backticks, or unstructured text that breaks downstream JSON parsers.
* **Solution:**
  * Enabled `generationConfig: { "responseMimeType": "application/json" }` in the API payload.
  * Embedded an exact JSON schema contract in the prompt:
    ```json
    {
      "destinationCity": "string",
      "country": "string",
      "weather": { "temperature": "...", "description": "..." },
      "flights": [{ "airline": "...", "price": "...", "time": "...", "duration": "..." }],
      "hotels": [{ "name": "...", "price": "...", "rating": "...", "image": "...", "url": "..." }],
      "attractions": [{ "name": "...", "description": "...", "image": "...", "url": "..." }],
      "message": "..."
    }
    ```
  * Enforced domain rules: realistic airline routes, prices in Indian Rupees (₹), and stable Unsplash photo ID mapping categorized by theme (hotels, nature, heritage, food, museums).

### B. High-Availability Multi-Model Cascade (Resilience Design)
* **Challenge:** Rate limits (HTTP 429), quota exhaustion, or regional latency spikes.
* **Implementation (`GeminiService.java`):**
  * Implemented an automated sequential fallback loop:
    1. `gemini-2.5-flash` (Primary: fastest, state-of-the-art cost/performance)
    2. `gemini-2.0-flash` (First fallback: stable production agentic tier)
    3. `gemini-1.5-flash` (Secondary fallback: legacy tier)
  * Catches `HttpClientErrorException.TooManyRequests` (429) and network errors, seamlessly retrying with the next model in the tier before failing.

### C. RAG (Retrieval-Augmented Generation) & Agentic Roadmap
* **Current State:** Zero-shot in-context learning with parametric LLM knowledge.
* **Production Roadmap (Phase 2):**
  * **Tool/Function Calling:** Call live flight/hotel aggregator APIs (e.g., Amadeus, Skyscanner) and live weather APIs (OpenWeatherMap) so the model synthesizes factual live data rather than estimating.
  * **Vector Embeddings & RAG:** Ingest curated destination guides and hotel review corpuses into a Vector Store (pgvector / Pinecone / Vertex AI Vector Search) for semantic similarity retrieval based on travel vibe.

---

## 4. Deep Dive: Cloud Deployment, DevOps & CI/CD

### A. GitOps Continuous Deployment Pipeline
1. **Developer Push:** Developer commits and pushes changes to GitHub repository `RajalaxmiGandadi/holiday-planner` on the `main` branch.
2. **Cloud Build Webhook:** Google Cloud Build receives the webhook event.
3. **Container Build:** Cloud Build builds the multi-stage Docker container (`backend.Dockerfile` or `frontend.Dockerfile`).
4. **Artifact Registry Tagging:** Images are tagged with the Git Commit SHA (e.g. `045f440...`) for traceability.
5. **Zero-Downtime Deployment:** Cloud Run creates a new revision, runs container health checks, and shifts 100% of live traffic to the healthy revision.

### B. Nginx Reverse Proxy Architecture
* By setting up Nginx inside the frontend container to proxy `/api` calls directly to the Cloud Run backend (`proxy_pass https://holiday-planner-...run.app;` with `proxy_ssl_server_name on;`), we achieved:
  * **No CORS configuration needed:** Frontend and API share the same origin from the browser's perspective.
  * **Zero build-time coupling:** Frontend build doesn't need hardcoded backend URLs.

### C. Custom Domain Configuration (`trialrun.in`)
* **Hostinger DNS Configuration:**
  * Root domain (`trialrun.in`): 4 `A` records and 4 `AAAA` records pointed to Google Cloud Run IPs.
  * Subdomain (`holiday-planner.trialrun.in`): `CNAME` record pointing to `ghs.googlehosted.com.`.
* **SSL/TLS:** Automated Google-managed certificate issuance with auto-renewal.

---

## 5. Real-World Troubleshooting & Debugging Scenarios (Great for STAR Stories)

### Scenario 1: OCI Manifest Incompatibility on Google Container Registry
* **Problem:** Cloud Run revision failed to deploy with `generic::invalid_argument: got 1 Manifest.Layers vs 0 ConfigFile.RootFS.DiffIDs`.
* **Root Cause:** Modern Alpine-based Docker images output multi-platform OCI index manifests that legacy `gcr.io` registries fail to parse.
* **Resolution:** Replaced Alpine base images (`eclipse-temurin:17-jre-alpine` and `node:alpine`) with standard Debian-based distributions (`eclipse-temurin:17-jdk` and `node:20`), resolving the manifest parsing error.

### Scenario 2: Dynamic Port Binding in Cloud Run
* **Problem:** Backend container started but failed health checks and crashed.
* **Root Cause:** Cloud Run dynamically assigns an ephemeral port via the `$PORT` environment variable. The original Docker `ENTRYPOINT ["java", "-Dserver.port=${PORT}", ...]` ran in exec mode without shell expansion, causing Spring Boot to literally listen on string `${PORT}` instead of the port number.
* **Resolution:** Changed ENTRYPOINT to shell mode `ENTRYPOINT ["sh", "-c", "java -Dserver.port=${PORT:-8080} -jar app.jar"]`.

### Scenario 3: Secret Security & Leaked Key Remediation
* **Problem:** Gemini API calls started failing with HTTP 403 `Your API key was reported as leaked`.
* **Root Cause:** An initial test API key had been committed into `application.properties` and pushed to GitHub. Google's automated scanners immediately revoked the key.
* **Resolution:** Sanitized the repository by replacing the hardcoded key with an environment variable placeholder `${GEMINI_API_KEY:}`. Configured the secret directly in Cloud Run's **Variables & Secrets** manager, preventing exposure in source control.

---

## 6. High-Probability Interview Questions & Answers

### Q1: "Why did you choose Google Gemini instead of OpenAI GPT-4?"
> *"For a consumer-facing travel planner, user latency and token economics are paramount. Gemini 2.5 and 2.0 Flash offer sub-second Time-to-First-Token (TTFT) and significantly lower cost per thousand tokens compared to GPT-4o. In addition, Gemini's native support for JSON schema generation (`responseMimeType: application/json`) ensures reliable parsing without requiring external prompt wrappers."*

### Q2: "How did you handle CORS between React and Spring Boot?"
> *"Rather than opening permissive CORS headers (`@CrossOrigin("*")`) in Spring Boot, we implemented an architectural solution: Nginx runs inside the frontend container and acts as a reverse proxy. Any request to `/api` is proxied upstream to the Cloud Run backend with SSL SNI enabled. To the user's browser, all requests are same-origin, eliminating CORS preflight overhead."*

### Q3: "Why did you separate frontend and backend into two Cloud Run services instead of packaging them in one container?"
> *"Separation of concerns and independent scalability. The React frontend is completely static and lightweight—it can scale to hundreds of instances almost instantaneously on Nginx with negligible memory footprint (~30MB). The Spring Boot backend requires JVM warm-up (~512MB RAM) and scales based on CPU and API rate limits. Decoupling them saves compute costs and allows frontend UI changes to deploy in seconds without rebuilding the Java backend."*

### Q4: "How would you handle LLM hallucinations regarding hotel pricing in production?"
> *"In Phase 1, we mitigated hallucinations through strict prompt constraints, requiring realistic price ranges and verifiable entity names. In production, the industry standard solution is **grounding via RAG or Function Calling**: the LLM performs intent extraction (e.g. city: Paris, budget: Luxury) and triggers a tool call to a travel API (like Amadeus or Skyscanner). The verified API results are then passed back to the LLM solely for synthesis and styling."*


### Q5: "Can you walk me through how you deployed and hosted this application on a custom domain?" (STAR Method)

> *"Sure! While deploying the Holiday Planner on Google Cloud Platform, I handled the end-to-end cloud networking and custom domain integration:*
>
> 1. **Diagnosing & Restoring Service Availability:** When checking production health, I inspected GCP Cloud Logging payloads to troubleshoot a 500 server error, traced it to a suspended billing attachment, and restored the serverless Cloud Run instances.
> 2. **Cost-Optimized Multi-Region Deployment:** Our backend was running in Delhi (sia-south2), where Cloud Run's native custom domain mapping is regionally unavailable. To avoid adding an unnecessary $18/month GCP Global Load Balancer, I deployed a replica of our stateless Nginx frontend to Singapore (sia-southeast1) which natively supports free domain mappings, while continuing to proxy API calls back to our Delhi backend.
> 3. **DNS & Custom Domain Delegation:** I purchased the domain on Hostinger (	rialrun.in), verified root domain ownership with Google via DNS TXT records, and mapped our subdomain i-holiday-planner.trialrun.in using a CNAME pointing to Google's edge endpoint (ghs.googlehosted.com.).
> 4. **Zero-Touch Security:** This enabled Google Cloud to automatically provision and bind managed SSL/TLS certificates for HTTPS, giving us a fully secure, production-grade custom domain at zero cost on serverless infrastructure."*

### Q6: "What GCP services have you used or are you aware of?"

When interviewers ask this, they want to see **depth** (services you built with hands-on) and **breadth** (services you understand architecturally). Structure your answer into clear operational categories:

> *"In my hands-on work, I primarily architect around **Compute, Serverless, AI, and DevOps on GCP**, while having architectural familiarity across data and storage services:*
>
> 1. **Compute & Serverless (Hands-on):**
>    - **Cloud Run:** My go-to for containerized microservices (Spring Boot, Nginx, Node.js). Fully managed, scale-to-zero, request-based concurrency, and revision routing.
>    - **Compute Engine (GCE):** Managing virtual machines (IaaS), persistent disks, and custom OS configurations when full OS-level control or legacy setups are needed.
>    - **Google Kubernetes Engine (GKE):** Container orchestration for complex enterprise workloads requiring service mesh, stateful sets, and fine-grained cluster autoscaling.
>
> 2. **AI, Machine Learning & LLM (Hands-on):**
>    - **Vertex AI & Gemini API:** Calling foundation models (Gemini 2.5 Flash, 2.0 Flash) with structured JSON generation, multi-model fallback design, and prompt engineering.
>    - **Vertex AI Vector Search / Feature Store:** Evaluated for semantic search and RAG embeddings workflows.
>
> 3. **DevOps, CI/CD & Security (Hands-on):**
>    - **Cloud Build:** Serverless CI/CD automation with build triggers connected to GitHub, multi-stage Docker builds, and automated deployments.
>    - **Artifact Registry / Container Registry (GCR):** Storing, vulnerability-scanning, and versioning OCI/Docker container images tagged by Git commit SHAs.
>    - **Secret Manager & Cloud Run Variables:** Securely storing sensitive credentials (like Gemini API keys, DB passwords) without committing secrets to source control.
>    - **IAM (Identity & Access Management):** Managing principle of least privilege, service accounts, and workload permissions.
>
> 4. **Networking & Ingress (Hands-on):**
>    - **Cloud Run Custom Domains & DNS:** Domain mapping, SSL/TLS automated certificate provisioning, and external DNS delegation via CNAME/A records.
>    - **Cloud Load Balancing (External HTTP(S) Load Balancer):** Global ingress, URL path routing, and multi-region failover.
>    - **VPC (Virtual Private Cloud):** Private subnets, VPC peering, and Serverless VPC Access connectors to securely bridge Cloud Run with internal databases.
>
> 5. **Observability & Logging (Hands-on):**
>    - **Cloud Logging (formerly Stackdriver):** Querying structured JSON request logs, debugging container exit codes, tracing latency, and inspecting billing/audit payloads.
>    - **Cloud Monitoring:** Setting up metric dashboards, alert policies, and uptime checks.
>
> 6. **Data & Storage (Awareness):**
>    - **Cloud Storage (GCS):** Object storage for static assets, backups, and staging.
>    - **Cloud SQL:** Managed relational databases (PostgreSQL, MySQL).
>    - **BigQuery:** Serverless cloud data warehouse for large-scale analytical queries."*
