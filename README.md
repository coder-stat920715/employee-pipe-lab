# Enterprise Employee Name & Pipe Architecture Lab (`employee-pipe-lab`)

**Repository:** `https://github.com/coder-stat920715/employee-pipe-lab`  
**Domain:** Financial Services & Institutional Asset Servicing (Enterprise Operations & Entitlements UI)  
**Target Stack:** Angular 21 (Zoneless, Signals, `httpResource`, Vitest) + Java 21 / Spring Boot 3.x Microservices Reference Architecture

---

## 1. Executive Overview & Business Problem

In institutional financial services platforms (such as custody, wealth management, and trade-operations portals), downstream user interfaces routinely ingest raw canonical employee and counterparty identity strings (e.g., `"john doe"`, `"  jOHN   mIcHaEl   dOE  "`) from upstream identity stores and Spring Boot REST APIs.

Rendering unnormalized strings degrades operational readability, while naive UI formatting strategies—such as invoking TypeScript helper methods directly in HTML templates or deploying impure pipes across high-density data grids (500–5,000+ rows)—trigger severe change-detection overhead, frame drops, and redundant HTTP traffic.

**`employee-pipe-lab`** is a reference implementation and interactive diagnostic workbench demonstrating:
1. **Deterministic View-Layer Transformation:** Pure, memoized Angular 21 standalone pipes (`EmployeeNamePipe`) supporting multi-parameter formatting (`FIRST_LAST`, `LAST_FIRST`, prefixes) and null-safe whitespace normalization.
2. **Zoneless & Signal-First Performance Engineering:** Empirical benchmarking comparing Pure Pipes, Component Template Methods, Impure Pipes, and Angular 21 `computed()` Signals.
3. **Full-Stack Boundary Discipline:** Why synchronous view pipes must never issue HTTP calls, contrasted with declarative data fetching via Angular 21's `httpResource()` backed by Java Spring Boot microservices.
4. **Automated Verification:** Fast isolated unit tests and `TestBed` DOM integration tests powered by Angular 21's default **Vitest** runner.

---

## 2. High-Level Design (HLD) & Low-Level Design (LLD) — The C4 Model (Four C's)

To bridge frontend rendering architecture with an enterprise Java full-stack deployment, the system is documented across all **Four C's (Levels of Abstraction)** of the C4 Model.

### Level 1: System Context Diagram (C1)
Describes how enterprise users and external systems interact with the **Employee Pipe & Identity Presentation Platform**.

```mermaid
flowchart LR
    OpsUser["Operations Analyst / Entitlements Admin<br/>(Browser Client)"]
    SSO["Enterprise IdP / OAuth2 Gateway<br/>(OIDC / JWT)"]
    SPA["Employee Pipe Lab<br/>(Angular 21 Zoneless SPA)"]
    Gateway["API Gateway<br/>(Spring Cloud Gateway)"]
    EmpSvc["Employee Directory Microservice<br/>(Java 21 / Spring Boot 3)"]
    EnrichSvc["Department & Entitlement Enrichment Service<br/>(Java 21 / Spring Boot 3)"]
    CoreDB[("Canonical Identity & HR Store<br/>(PostgreSQL / Oracle)")]

    OpsUser -->|HTTPS / TLS 1.3| SPA
    OpsUser -->|Authenticates| SSO
    SPA -->|REST / JSON + Bearer JWT| Gateway
    Gateway -->|Routes & Rate Limits| EmpSvc
    Gateway -->|Routes & Caches| EnrichSvc
    EmpSvc --> CoreDB
    EnrichSvc --> CoreDB
```

---

### Level 2: Container Diagram (C2)
Zooms into the deployable runtime containers across the full-stack boundary (and how `employee-pipe-lab` simulates the backend locally via a deterministic HTTP Interceptor when run standalone).

```mermaid
flowchart TB
    subgraph ClientBrowser["Client Browser Runtime (Angular 21 Zoneless)"]
        AppShell["Angular 21 Standalone SPA<br/>(Signals + OnPush + Built-in Control Flow)"]
        MockInterceptor["Mock Financial API Interceptor<br/>(Simulates /api/employees/* in Standalone Mode)"]
    end

    subgraph BackendCluster["Enterprise Backend Tier (Java 21 / Spring Boot 3.x)"]
        APIGW["API Gateway Container<br/>(Spring Cloud Gateway + JWT Validation)"]
        EmpAPI["Employee Core Service Container<br/>(Spring WebMVC / Virtual Threads)"]
        DeptAPI["Department Enrichment Container<br/>(Spring WebFlux / Redis Cache)"]
        Redis[("Distributed Cache<br/>(Redis Cluster)")]
        DB[("Primary RDBMS<br/>(PostgreSQL)")]
    end

    AppShell -->|httpResource / HttpClient| MockInterceptor
    MockInterceptor -.->|Production Switch: Base URL| APIGW
    APIGW --> EmpAPI
    APIGW --> DeptAPI
    DeptAPI --> Redis
    EmpAPI --> DB
    DeptAPI --> DB
```

---

### Level 3: Component Diagram (C3)
Details the internal logical modules inside the **Angular 21 SPA Container** and its corresponding **Spring Boot Service Containers**.

```mermaid
flowchart TB
    subgraph AngularSPA["Angular 21 Application (src/app/)"]
        LabShell["Lab Shell & Telemetry Header<br/>(app.ts / app.html)"]
        
        subgraph InteractiveLabs["5 Interactive Architectural Labs"]
            Tab1["Lab 1: Multi-Param Pipe & Sandbox<br/>(EmployeeNamePipe)"]
            Tab2["Lab 2: Pure Pipe vs. Template Method<br/>(Memoization Telemetry)"]
            Tab3["Lab 3: Pure vs. Impure Filter vs. computed()<br/>(500-Row Grid Benchmark)"]
            Tab4["Lab 4: Immutability & Reference Lab<br/>(Signal .update() vs. Mutation)"]
            Tab5["Lab 5: API-in-Pipe Anti-Pattern vs. httpResource()<br/>(Network Monitor)"]
        end

        subgraph CorePrimitives["Shared Pipes, Services & Interceptors"]
            NamePipe["EmployeeNamePipe<br/>(pure: true, standalone)"]
            PureFilter["PureEmployeeFilterPipe<br/>(pure: true)"]
            ImpureFilter["ImpureEmployeeFilterPipe<br/>(pure: false)"]
            AntiPatternPipe["ImpureApiBadgePipe<br/>(Anti-Pattern Demo)"]
            EmpService["EmployeeDirectoryService<br/>(500-Record Seed & httpResource)"]
            HttpMock["mockEmployeeApiInterceptor<br/>(HttpInterceptorFn)"]
        end
    end

    LabShell --> Tab1 & Tab2 & Tab3 & Tab4 & Tab5
    Tab1 & Tab2 & Tab4 --> NamePipe
    Tab3 --> PureFilter & ImpureFilter
    Tab5 --> AntiPatternPipe & EmpService
    EmpService --> HttpMock
```

---

### Level 4: Code / Low-Level Design (C4 — LLD)
Illustrates class signatures, Signal state graphs, and execution sequence for `EmployeeNamePipe` and `httpResource()` data flow.

#### C4 Class & Pipe Signature Diagram
```mermaid
classDiagram
    class PipeTransform {
        <<interface>>
        +transform(value: any, ...args: any[]) any
    }

    class EmployeeNamePipe {
        <<@Pipe pure: true>>
        +transform(value: string | null | undefined, format: NameFormat = 'FIRST_LAST', prefix?: string) string
    }

    class EmployeeRecord {
        <<interface>>
        +id: string
        +name: string
        +department: string
        +region: 'AMER' | 'EMEA' | 'APAC'
        +role: string
    }

    class EmployeeDirectoryService {
        -http: HttpClient
        +employees: Signal~EmployeeRecord[]~
        +createBadgeResource(employeeId: Signal~string~) HttpResourceRef
    }

    PipeTransform <|.. EmployeeNamePipe
    EmployeeDirectoryService --> EmployeeRecord : manages
```

#### C4 Sequence Diagram: Zoneless Rendering & Pure Pipe Memoization
```mermaid
sequenceDiagram
    actor Analyst
    participant Template as Component Template (OnPush)
    participant Signal as SelectedEmployee Signal
    participant Pipe as EmployeeNamePipe (pure: true)
    participant Resource as httpResource()
    participant API as Spring Boot / Mock Interceptor

    Analyst->>Template: Selects Employee ("EMP-1042", raw: "john doe")
    Template->>Signal: selectedId.set("EMP-1042")
    Signal-->>Resource: Reactive ID change triggers GET /api/employees/EMP-1042/department-badge
    Resource->>API: HTTP GET (deduplicated)
    API-->>Resource: 200 OK { costCenter: "CC-882", tier: "L3" }
    Template->>Pipe: transform("john doe", "FIRST_LAST", undefined)
    Note over Pipe: Cache Miss -> Normalizes & caches ("john doe" -> "John Doe")
    Pipe-->>Template: "John Doe"

    Analyst->>Template: Clicks "Trigger Unrelated UI Counter"
    Note over Template,Pipe: Zoneless CD runs on affected view.<br/>Inputs to EmployeeNamePipe unchanged -> transform() SKIPPED (0ms).
```

---

## 3. Comprehensive 6-Parameter Component & Microservice Breakdown

Each logical component in the full-stack architecture is evaluated across **six enterprise engineering parameters**.

---

### Component 1: `EmployeeNamePipe` (Angular 21 Presentation Transformation Unit)

1. **Primary Purpose & Key Responsibilities**
   * Deterministically transforms raw, unformatted backend identity strings (`"john doe"`, `"  jOHN   mIcHaEl   dOE  "`) into standardized institutional display formats (`"John Doe"`, `"Doe, John"`, `"Mr. Doe, John"`).
   * Enforces null-safety (`null`, `undefined`, whitespace-only strings return `""`) and strips irregular multi-space delimiters before title-casing tokens.
   * Exposes multi-parameter template configuration (`format: 'FIRST_LAST' | 'LAST_FIRST'`, `prefix?: string`).
2. **Measuring Success (KPIs)**
   * **Pipe Cache Hit Ratio:** $\ge 98\%$ during non-data UI interactions (hover, modal toggles, unrelated counter updates).
   * **Single Execution Latency:** $< 0.02\text{ ms}$ per string transformation.
   * **Unit Test Branch Coverage:** $100\%$ line and branch coverage in Vitest (`employee-name.pipe.spec.ts`).
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** Synchronous unidirectional data flow: `Signal<EmployeeRecord>` $\rightarrow$ Angular Template Binding (`| employeeName:format:prefix`) $\rightarrow$ DOM Text Node.
   * **Response Time:** Synchronous in-memory execution ($< 20\ \mu\text{s}$).
   * **Failure Impact:** Low blast radius. Defensive type guards prevent `TypeError` on `null`/`undefined` payloads; degraded or missing names gracefully render empty strings without crashing the component tree.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Angular 21 Standalone `@Pipe({ pure: true })`, TypeScript 5.x strict mode, regex tokenization (`/\s+/`).
   * **Advantages:** Zero boilerplate in component classes; built-in per-instance memoization; natively compatible with Angular 21 Zoneless change detection.
   * **Limitations:** Cannot detect in-place property mutations on objects (`emp.name = 'new'`) because pure pipes compare primitive values or object references (`Object.is`).
5. **Scalability & Performance Targets**
   * Capable of rendering **5,000+ grid rows** within a single $16.6\text{ ms}$ ($60\text{ FPS}$) frame budget on initial mount, and **$0\text{ ms}$ re-evaluation cost** on subsequent unrelated UI events.
6. **Security, Reliability & Compliance**
   * **XSS Prevention:** Output is bound via Angular interpolation (`{{ }}`), which automatically HTML-encodes output and prevents Cross-Site Scripting even if malicious strings exist in backend identity fields.
   * **PII Hygiene:** Purely stateless; never persists employee PII to `localStorage`, `sessionStorage`, or global browser caches.

---

### Component 2: Reactive State & Filtering Engine (`computed()` Signals vs. Pure/Impure Filter Pipes)

1. **Primary Purpose & Key Responsibilities**
   * Manages client-side search, filtering, and derived state over the 500-record employee operations directory.
   * Benchmarks three architectural patterns side-by-side: `PureEmployeeFilterPipe`, `ImpureEmployeeFilterPipe`, and Angular 21 `computed()` signals.
2. **Measuring Success (KPIs)**
   * **Change Detection Execution Count:** Exactly $1$ evaluation per search query change (`computed()` / Pure Pipe) vs. $N$ evaluations per CD cycle (Impure Pipe).
   * **Interaction to Next Paint (INP):** $< 50\text{ ms}$ when typing into the live 500-row search filter.
   * **Garbage Collection Allocation Rate:** Zero transient array allocations during idle or unrelated UI ticks.
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** `searchQuery` Signal + `employees` Signal $\rightarrow$ `computed()` derivation graph $\rightarrow$ `@for (emp of filteredEmployees(); track emp.id)` block.
   * **Response Time:** $< 1.5\text{ ms}$ for 500 records; $< 12\text{ ms}$ for 10,000 records.
   * **Failure Impact:** If an impure pipe is mistakenly used in production grids, rapid keystrokes or background polling cause main-thread UI freezes (`Long Tasks > 50 ms`), delaying time-critical financial approvals.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Angular 21 Signals (`signal()`, `computed()`), `@for` control flow with mandatory `track` expressions, `performance.now()` telemetry probes.
   * **Advantages:** `computed()` tracks fine-grained signal dependencies automatically, eliminates `Zone.js` overhead, and decouples filtering logic from template syntax.
   * **Limitations:** Requires immutable state updates (`signal.update(list => [...list, item])`); mutating arrays via `.push()` bypasses signal change notification.
5. **Scalability & Performance Targets**
   * Scales linearly $O(N)$ strictly when input signals change; achieves $O(1)$ skip cost on unrelated component events.
6. **Security, Reliability & Compliance**
   * **Deterministic Rendering:** Mandatory `track emp.id` in `@for` prevents DOM node reuse bugs where stale entitlement badges could visually attach to the wrong employee row during rapid filtering.

---

### Component 3: Declarative Data Access Layer (`httpResource()` & Mock Financial API Interceptor)

1. **Primary Purpose & Key Responsibilities**
   * Demonstrates full-stack integration between the Angular presentation layer and RESTful backend endpoints (`/api/employees/:id/department-badge`), contrasting Angular 21's `httpResource()` against the anti-pattern of injecting `HttpClient` inside a pipe.
2. **Measuring Success (KPIs)**
   * **Duplicate Request Rate:** $0\%$ duplicate `GET` requests for identical employee IDs during UI re-renders.
   * **Request Cancellation Efficiency:** $100\%$ automatic cancellation of in-flight stale requests when the user switches selected employees rapidly.
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** `selectedEmployeeId` Signal $\rightarrow$ `httpResource(() => \`/api/employees/${selectedEmployeeId()}/department-badge\`)` $\rightarrow$ `HttpInterceptorFn` (or Spring Cloud Gateway) $\rightarrow$ `resource.value()` / `resource.isLoading()` / `resource.error()` signals.
   * **Response Time:** Simulated $120\text{ ms}$ network latency in standalone mode; target $< 150\text{ ms}$ P95 in production.
   * **Failure Impact:** Isolated per resource signal; network failures populate `resource.error()` and render localized fallback alerts without crashing parent views. Calling APIs inside an impure pipe, by contrast, triggers request storms that can saturate browser connection pools (6 HTTP/1.1 connections per origin) and trip backend rate limiters.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Angular 21 `httpResource()`, functional `HttpInterceptorFn`, `provideHttpClient(withInterceptors([...]))`.
   * **Advantages:** Built-in race-condition cancellation (`switchMap` semantics), automatic loading/error state signals, and zero manual `Subscription` cleanup.
   * **Limitations:** `httpResource()` is designed for reactive `GET` data retrieval; imperative mutations (`POST`/`PUT`/`DELETE`) should still use `HttpClient` service methods.
5. **Scalability & Performance Targets**
   * Keeps client network concurrency bounded to $\le 2$ active requests per user session during rapid row navigation.
6. **Security, Reliability & Compliance**
   * **Auth Token Propagation:** Functional HTTP interceptors attach short-lived `Authorization: Bearer <JWT>` headers and `X-Correlation-ID` trace headers to every outbound request.

---

### Component 4: Enterprise Employee Core Microservice (Java 21 / Spring Boot 3.x Reference Tier)

1. **Primary Purpose & Key Responsibilities**
   * Serves as the System of Record API supplying canonical employee identity records (`id`, raw `name`, `department`, `region`, `role`) to the Angular frontend.
   * Stores raw, unformatted canonical strings so multiple downstream consumers (UI, PDF statements, SWIFT/ISO-20022 feeds) can apply channel-specific formatting rules.
2. **Measuring Success (KPIs)**
   * **API Availability (SLO):** $99.95\%$ uptime during global market hours.
   * **Latency Targets:** P50 $< 35\text{ ms}$, P95 $< 120\text{ ms}$, P99 $< 250\text{ ms}$.
   * **Error Budget:** $< 0.05\%$ HTTP 5xx responses.
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** `GET /api/v1/employees` $\rightarrow$ Spring Cloud Gateway (JWT check) $\rightarrow$ Spring Boot REST Controller $\rightarrow$ JPA/JDBC Repository $\rightarrow$ PostgreSQL Read Replica.
   * **Response Time:** $< 80\text{ ms}$ for paginated 500-row JSON payload ($\approx 65\text{ KB}$ gzipped).
   * **Failure Impact:** If unavailable, the Angular frontend degrades gracefully using cached session state or displays an actionable retry banner via `httpResource().error()`.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Java 21 (Virtual Threads / Project Loom enabled via `spring.threads.virtual.enabled=true`), Spring Boot 3.4+, Spring Security OAuth2 Resource Server, PostgreSQL 16.
   * **Advantages:** High I/O concurrency with minimal memory footprint using Virtual Threads; strict schema validation via Jakarta Bean Validation.
   * **Limitations:** Requires database connection pool tuning (HikariCP) so Virtual Threads do not overwhelm downstream RDBMS connections.
5. **Scalability & Performance Targets**
   * Horizontally scalable stateless Kubernetes pods supporting **2,500+ requests/sec** per pod with auto-scaling triggered at $65\%$ CPU / heap utilization.
6. **Security, Reliability & Compliance**
   * **Zero-Trust AuthN/AuthZ:** Validates RS256 JWT signatures and enforces Role-Based / Attribute-Based Access Control (`@PreAuthorize("hasAuthority('SCOPE_ops.directory.read')")`).
   * **Auditability:** Emits immutable structured JSON audit logs (correlation ID, actor principal, timestamp) compliant with SOX and financial regulatory retention standards.

---

### Component 5: Department & Entitlement Enrichment Microservice (Java 21 / Spring Boot 3.x + Redis)

1. **Primary Purpose & Key Responsibilities**
   * Provides low-latency enrichment metadata (cost center codes, operational approval tiers, regional desk mappings) for individual employees when inspected in detail panels (`/api/employees/:id/department-badge`).
2. **Measuring Success (KPIs)**
   * **Redis Cache Hit Ratio:** $> 92\%$.
   * **P95 Response Latency:** $< 25\text{ ms}$ (cache hit), $< 90\text{ ms}$ (cache miss).
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** `GET /api/v1/employees/{id}/department-badge` $\rightarrow$ Redis Cache Lookup $\rightarrow$ (on miss) DB Query + Async Cache Populate $\rightarrow$ JSON DTO response.
   * **Response Time:** $\approx 15\text{ ms}$ average.
   * **Failure Impact:** Non-blocking to primary employee directory rendering; if Redis fails, falls back transparently to RDBMS with Resilience4j circuit breaker protection.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Java 21, Spring Boot 3.x, Spring Data Redis, Resilience4j (Circuit Breaker + Rate Limiter).
   * **Advantages:** Sub-25ms enrichment lookups; protects core identity database from burst read traffic.
   * **Limitations:** Eventual consistency window (TTL = 5 minutes) when an employee's cost center changes in HR systems.
5. **Scalability & Performance Targets**
   * Handles **10,000+ lookups/sec** across a 3-node Redis cluster with automatic failover.
6. **Security, Reliability & Compliance**
   * **Data Minimization:** Returns only non-sensitive operational badge metadata; excludes SSN, compensation, and home address attributes.
   * **Transport Security:** mTLS enforced between Spring Cloud Gateway, microservices, and Redis nodes.

---

### Component 6: Automated Quality Assurance & Verification Harness (Vitest + TestBed)

1. **Primary Purpose & Key Responsibilities**
   * Validates functional correctness, edge-case resilience, and DOM rendering accuracy of custom pipes before code merges into protected branches.
2. **Measuring Success (KPIs)**
   * **Test Suite Execution Time:** $< 1.5\text{ seconds}$ for all pipe unit and integration specs.
   * **Regression Escape Rate:** $0$ formatting defects in production releases.
3. **Data Flow, Response Times & Failure Impact**
   * **Data Flow:** CI Pipeline (`ng test --watch=false`) $\rightarrow$ Vitest Runner $\rightarrow$ Isolated Pipe Specs + `TestBed` Host Component Specs $\rightarrow$ JUnit XML / Coverage Gate.
   * **Response Time:** $\approx 800\text{ ms}$ cold run.
   * **Failure Impact:** Failing assertions block CI/CD merge gates, preventing broken pipe logic or unguarded null exceptions from reaching staging environments.
4. **Technologies, Advantages & Limitations**
   * **Technologies:** Vitest (Angular 21 default test runner), Angular `TestBed`, TypeScript strict null checks.
   * **Advantages:** Orders-of-magnitude faster execution than legacy Karma/Jasmine browser launchers; native ESM support.
   * **Limitations:** Isolated pipe tests do not validate change detection frequency—which is why the interactive telemetry labs in `employee-pipe-lab` complement unit tests with runtime profiling.
5. **Scalability & Performance Targets**
   * Parallel worker execution scales cleanly across multi-core CI runners as the pipe and component test suite grows to hundreds of spec files.
6. **Security, Reliability & Compliance**
   * **Deterministic Test Fixtures:** Uses synthetic, anonymized employee fixtures (`"john doe"`, `"jane smith"`)—never production PII dumps—ensuring GDPR/CCPA compliance in CI pipelines.

---

## 4. Local Setup & Running the Lab

```bash
# 1. Clone the repository
git clone https://github.com/coder-stat920715/employee-pipe-lab.git
cd employee-pipe-lab

# 2. Install dependencies
npm install

# 3. Start the Angular 21 Zoneless development server
ng serve
# Navigate to http://localhost:4200

# 4. Run the Vitest unit & integration test suite
ng test
```

---

## 5. How to Explain This Project in a Full-Stack Interview (Capgemini / BNY Pitch Guide)

When an interviewer asks: *"Walk me through a recent Angular 21 + Java Full-Stack project and the architectural decisions you made,"* use this structured **4-minute narrative** to demonstrate senior full-stack mastery:

### Step 1: Set the Business & Full-Stack Context (30 Seconds)
> *"In financial operations portals—like employee entitlement or custody dashboards—our Spring Boot microservices store and return raw canonical identity strings such as `'john doe'`. I built **`employee-pipe-lab`** as a reference architecture demonstrating how to normalize and render these identities across high-density data grids (500+ rows) using **Angular 21's Zoneless architecture**, while keeping strict separation of concerns between our Java backend and Angular presentation tier."*

### Step 2: Explain the Presentation Layer & Pure Pipe Design (60 Seconds)
> *"On the frontend, I implemented a standalone pure pipe, `EmployeeNamePipe`, supporting multi-parameter template bindings like `{{ emp.name | employeeName:'LAST_FIRST':'Mr.' }}`. I chose a pure pipe over calling a component utility method in HTML because Angular memoizes pure pipes—if an unrelated UI event triggers change detection, the pipe skips execution completely (`0 ms`), whereas a template method re-runs on every single row during every change detection pass."*

### Step 3: Highlight Angular 21 Modernization — Zoneless, Signals & `computed()` (60 Seconds)
> *"Because Angular 21 runs **Zoneless** by default without `Zone.js` overhead, pairing `ChangeDetectionStrategy.OnPush` with **Signals** gives us surgical DOM updates. In my benchmark lab, I proved why impure pipes (`pure: false`) are dangerous for list filtering at scale—they re-execute on every change detection cycle and cause frame drops—and replaced list filtering with Angular 21 **`computed()` signals**, which only recalculate when the search query signal or source employee signal actually changes. I also demonstrated immutability: mutating `emp.name` in place won't re-trigger a pure pipe, whereas `signal.update(e => ({ ...e, name }))` creates a new reference and updates the view cleanly."*

### Step 4: Explain the Full-Stack API Boundary & `httpResource()` (45 Seconds)
> *"A classic junior mistake is injecting `HttpClient` inside a pipe to enrich rows, which triggers duplicate HTTP requests on re-renders and saturates backend Spring Boot pods. Instead, I kept pipes strictly synchronous and used Angular 21's **`httpResource()`** in the service/component layer. `httpResource()` declaratively tracks the selected employee ID signal, automatically cancels stale in-flight requests when a user clicks rapidly between rows, and exposes built-in `value()`, `isLoading()`, and `error()` signals—backed on the Java 21 / Spring Boot side by Virtual Threads and a Redis-cached enrichment endpoint."*

### Step 5: Close with Testing & Quality Gates (30 Seconds)
> *"Finally, because pure pipes are stateless TypeScript classes, I wrote isolated unit tests using Angular 21's default **Vitest** runner covering null/undefined edge cases, irregular whitespace, and multi-parameter formatting, paired with a lightweight `TestBed` host test to verify the colon-delimited template bindings in the DOM. The entire suite runs in under a second."*

---

### High-Impact Follow-Up Questions & Ready Answers

* **Q: "Angular already has a built-in `TitleCasePipe`. Why create a custom `EmployeeNamePipe`?"**
  * **A:** *"Built-in `TitleCasePipe` is great for simple strings, but enterprise financial directories require domain-specific rules that `TitleCasePipe` doesn't handle—such as collapsing irregular multi-space inputs (`'  jOHN   dOE  '`), switching between `'FIRST_LAST'` and `'LAST_FIRST'` (`'Doe, John'`), and conditionally prepending honorific prefixes (`'Dr.'`, `'Mr.'`) in a single declarative pass."*
* **Q: "How does Angular 21 Zoneless change detection affect impure pipes?"**
  * **A:** *"Zoneless eliminates unnecessary change detection triggered by background timers or mouse moves because `Zone.js` isn't patching browser APIs. However, whenever change detection **does** run—such as a signal update, `markForCheck()`, or a bound click event—Angular still re-evaluates every impure pipe in the checked component subtree. So impure pipes remain an anti-pattern for expensive operations even in Zoneless apps."*
* **Q: "Should formatting happen in Java Spring Boot or Angular?"**
  * **A:** *"The Java backend should persist and serve raw canonical data (`'john doe'`) so the same REST payload can feed UI grids, CSV exports, and downstream ISO-20022/reporting pipelines without reverse-parsing formatted strings. Display formatting belongs in the Angular presentation layer via pure pipes."*