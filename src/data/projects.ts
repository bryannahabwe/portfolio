/**
 * Engineering case studies.
 *
 * Rules for this file:
 *  - Every claim is traceable to specs, ADRs or commits I authored.
 *  - No internal codenames, hostnames, partner names, credentials or
 *    production metrics. Outcomes are stated qualitatively unless the number
 *    is both verified and safe to publish.
 *  - Describe what was built. Leave out client names and internal details of their systems.
 */
export interface FlowStep {
  label: string;
  detail: string;
}

export interface Decision {
  title: string;
  choice: string;
  alternatives: string;
  why: string;
}

/** The simple diagram on each case study, in words a non-engineer can follow. */
export interface Picture {
  from: string[];
  main: { title: string; note: string };
  to: string[];
}

export interface Project {
  slug: string;
  title: string;
  kicker: string;
  summary: string;
  period: string;
  role: string;
  status: string;
  stack: string[];
  problem: string[];
  constraints: string[];
  flowTitle: string;
  flow: FlowStep[];
  decisions: Decision[];
  implementation: string[];
  outcomes: string[];
  picture: Picture;
  /** Optional verified figure shown above the case study (must be on the CV). */
  headline?: { figure: string; text: string };
}

export const projects: Project[] = [
  {
    slug: "mobile-money-gateway",
    title: "Payments that fail safely",
    kicker: "Payments · Resilience",
    summary:
      "Rebuilding the service that moves customer deposits and withdrawals through the MTN MoMo Open API, so that deposits and withdrawals keep working when a provider is slow or unavailable.",
    period: "2022 — 2026",
    role: "Core engineer on the rebuild and the platform migration",
    status: "In production",
    headline: { figure: ">90%", text: "of client deposits now arrive through the MTN and Airtel mobile-money integrations." },
    stack: ["Java 25", "Spring Boot 4.1", "Resilience4j", "Kafka", "Redis", "k6", "WireMock"],
    problem: [
      "Every deposit and withdrawal in the investment platform ultimately becomes a call to a mobile-money provider, and any external provider can slow down or go offline.",
      "The gateway has to contain that, protect the rest of the platform, and keep every callback, because a callback is the signal that money has moved.",
    ],
    constraints: [
      "Money-moving calls must never be duplicated by an automatic retry.",
      "Downstream consumers already depend on existing Kafka topics and payload shapes; they could not change in lockstep.",
      "Several tenants and products share the gateway; one misbehaving product must not starve the others.",
      "Customer phone numbers and request bodies must stay out of logs.",
      "The provider was moving customers to a new platform during the rebuild.",
    ],
    flowTitle: "Request and callback path",
    flow: [
      { label: "Platform request", detail: "Deposit or withdrawal with a unique reference ID; duplicates rejected with 409." },
      { label: "Token cache", detail: "OAuth tokens cached and refreshed ahead of expiry." },
      { label: "Bulkhead + breaker", detail: "Isolated per tenant × product, with explicit timeouts." },
      { label: "Provider API", detail: "New platform primary, legacy platform as fallback." },
      { label: "Callback → outbox", detail: "Callback persisted to a Redis outbox before publishing." },
      { label: "Kafka", detail: "Idempotent producer, acks=all, existing topics and payloads byte-for-byte." },
      { label: "Republish + reconcile", detail: "Pending events republished; status pulled for anything unconfirmed." },
    ],
    decisions: [
      {
        title: "No automatic retries on POST",
        choice: "Writes are attempted once and reconciled; only idempotent GETs retry, once, with backoff.",
        alternatives: "Retry everything with exponential backoff.",
        why: "A retried disbursement that the provider actually processed is a double payment. Reconciliation is slower but never wrong.",
      },
      {
        title: "Isolation per tenant × product",
        choice: "Separate circuit breaker and bulkhead instances keyed by tenant and product.",
        alternatives: "One global breaker for the provider.",
        why: "A global breaker turns one product's outage into everyone's outage. Fine-grained isolation keeps healthy flows moving.",
      },
      {
        title: "Outbox before broker",
        choice: "Persist each callback to an outbox, publish asynchronously, and republish anything left pending.",
        alternatives: "Publish directly to Kafka inside the callback handler.",
        why: "The callback is the source of truth that money moved; it must survive a broker outage rather than depend on one.",
      },
      {
        title: "Byte-for-byte topic compatibility",
        choice: "Keep existing topics and payloads exactly, enforced by tests.",
        alternatives: "Introduce new, cleaner event contracts.",
        why: "Lets the gateway be replaced independently of every consumer — the migration ships without a coordinated release.",
      },
    ],
    implementation: [
      "Rewrote the service from Groovy on Spring Boot 3.3 to Java 25 on Spring Boot 4.1, with the full design captured in a written specification.",
      "Built a provider client with cached tokens, explicit timeouts, Resilience4j breakers and bulkheads, and translation of provider errors into a stable internal error model.",
      "Added a Redis-backed outbox, a scheduled republish job for pending events, and a reconciliation pull for transactions without a final status.",
      "Kept customer details out of the logs.",
      "Set up k6 scenarios against WireMock stubs with a p99 latency threshold to exercise the client under load.",
    ],
    picture: {
      from: ["Deposits", "Withdrawals"],
      main: { title: "Payment gateway", note: "Rejects duplicates and contains slow providers" },
      to: ["Provider's new platform", "Previous platform as fallback"],
    },
    outcomes: [
      "Production traffic moved onto the provider's new platform, with the previous platform retained as a fallback.",
      "Callback events are published on the existing topics with identical payloads, so no downstream service had to change.",
      "A slow provider can only use a limited share of capacity, for one tenant and product.",
    ],
  },
  {
    slug: "strangler-migration",
    title: "Migrating a staff console off a monolith, one endpoint at a time",
    kicker: "Architecture · Migration",
    summary:
      "Replacing the Grails monolith behind the operations console with a Spring Boot 4 service — without a big-bang cutover, without changing the database underneath, and without breaking a single downstream event.",
    period: "2026 — ongoing",
    role: "Started and drives the service; author of the architecture decision records",
    status: "In progress",
    stack: ["Java 25", "Spring Boot 4.1", "Keycloak", "MySQL", "Kafka", "Liquibase", "OpenTelemetry", "Angular 22"],
    problem: [
      "Staff in compliance, operations and client service run the business from an admin console backed by a large Grails monolith. The goal is a service that is easier to change, test and monitor.",
      "A rewrite was the obvious temptation — and the classic way to stall for a year while the old system keeps changing underneath you.",
    ],
    constraints: [
      "The legacy database is shared and stays shared; schemas cannot fork.",
      "Other services consume the events the monolith emits and must not notice the switch.",
      "Large tables, with many staff working at the same time.",
      "Staff access must be revocable immediately, not at token expiry.",
    ],
    flowTitle: "Strangler routing",
    flow: [
      { label: "Angular console", detail: "Unchanged UI; calls one API surface." },
      { label: "Per-endpoint switch", detail: "Each endpoint routed to legacy or new independently." },
      { label: "New service", detail: "Spring Boot 4 on Java 25; tenant resolved from the JWT." },
      { label: "Keycloak check", detail: "Staff status verified on every request; revocation is immediate." },
      { label: "Shared MySQL", detail: "Same schema; query budgets and indexes for very large tables." },
      { label: "Contract tests", detail: "Fail if a write emits different events than legacy does." },
    ],
    decisions: [
      {
        title: "Strangler, not rewrite",
        choice: "Move endpoints individually behind a switch that can be flipped back.",
        alternatives: "Full rewrite with a single cutover date.",
        why: "Each slice ships and proves itself in production; rollback is a config change, not an incident.",
      },
      {
        title: "Tenant from the token",
        choice: "Resolve the tenant from the authenticated JWT.",
        alternatives: "Trust a tenant header sent by the client.",
        why: "A header can be forged; a signed token cannot. Tenant isolation should not depend on client honesty.",
      },
      {
        title: "Event contract tests",
        choice: "Tests assert the new write paths publish exactly the messages legacy publishes.",
        alternatives: "Rely on downstream teams to notice differences.",
        why: "Makes the invisible contract explicit, so the migration can't silently break consumers.",
      },
      {
        title: "Explicit query budgets",
        choice: "Default query time limits, with heavier aggregates given their own, larger budget.",
        alternatives: "Unbounded queries tuned only when they hurt.",
        why: "At this data size a single slow aggregate can saturate a pool; budgets make the cost of each query a design decision.",
      },
    ],
    implementation: [
      "Recorded the architecture in 29 ADRs, a written specification and a role matrix before and during the build.",
      "Integrated Keycloak through a shared multi-tenant OAuth2 starter, with staff suspend and restore wired through to identity.",
      "Added Resilience4j breakers, bulkheads and rate limiters; credentials from a secret manager via External Secrets.",
      "Shipped Grafana golden-signal dashboards and alert rules alongside the service.",
    ],
    picture: {
      from: ["Staff console"],
      main: { title: "A switch for each endpoint", note: "Can be flipped back at any time" },
      to: ["New service", "Old system"],
    },
    outcomes: [
      "Endpoints move in reversible slices behind per-endpoint switches instead of a single cutover.",
      "Event-contract tests turn any divergence from legacy behaviour into a failing build instead of a production surprise.",
    ],
  },
  {
    slug: "ussd-investing",
    title: "Investing on any phone",
    kicker: "Channels · Reactive systems",
    summary:
      "The USSD applications that let customers on basic feature phones open accounts, set goals, save automatically and invest — across two mobile networks, with sessions measured in seconds.",
    period: "2023 — 2026",
    role: "Built the channel; majority contributor across both network integrations",
    status: "In production",
    stack: ["Java 17", "Spring Boot 3", "WebFlux", "R2DBC", "Reactive Redis", "Kafka", "Testcontainers"],
    problem: [
      "Many of the people a savings product should reach do not have a smartphone. USSD works on every handset — but it is stateless per hop, sessions time out in seconds, and each network operator has its own gateway and behaviour.",
      "Menus that call slow downstream services feel broken to a user staring at a feature phone, and a dropped session mid-flow is a lost customer.",
    ],
    constraints: [
      "Tight network-imposed session timeouts on every response.",
      "Two operators with different gateways and message formats.",
      "Account and KYC lookups depend on external services that can fail.",
    ],
    flowTitle: "USSD session path",
    flow: [
      { label: "Operator gateway", detail: "MTN or Airtel USSD request for one menu step." },
      { label: "Reactive handler", detail: "WebFlux, non-blocking end to end." },
      { label: "Session in Redis", detail: "Menu state and inputs held in reactive Redis between hops." },
      { label: "R2DBC store", detail: "Non-blocking persistence for accounts and goals." },
      { label: "Kafka events", detail: "Savings and onboarding events published to the core platform." },
    ],
    decisions: [
      {
        title: "Reactive, non-blocking stack",
        choice: "WebFlux with R2DBC and reactive Redis, including automated savings.",
        alternatives: "Thread-per-request with blocking JDBC.",
        why: "Response time per hop is the product. Non-blocking I/O keeps latency flat while waiting on slower dependencies.",
      },
      {
        title: "Session state outside the process",
        choice: "Keep menu sessions in Redis.",
        alternatives: "In-memory sessions with sticky routing.",
        why: "Any instance can serve the next hop, so instances can scale and restart without dropping customers mid-flow.",
      },
      {
        title: "Separate partitions per direction",
        choice: "Publish and consume on different Kafka partitions.",
        alternatives: "Shared partitions for both directions.",
        why: "Each service reads only the messages meant for its own flow.",
      },
    ],
    implementation: [
      "Built onboarding, add-account, add-goal, automated-savings (create, update, cancel) and group journeys.",
      "Refactored automated savings to be fully non-blocking.",
      "Handled KYC-lookup failures explicitly so onboarding degrades rather than fails.",
      "Integration-tested against real Kafka, MySQL and Redis with Testcontainers.",
    ],
    picture: {
      from: ["MTN phones", "Airtel phones"],
      main: { title: "USSD menus", note: "Each step answers in under 500 ms" },
      to: ["Open an account", "Set a goal", "Save automatically"],
    },
    outcomes: [
      "Responses under 500 ms per menu step.",
      "Monthly visitors grew from 50,000 to over 200,000.",
      "Customers on both MTN and Airtel can onboard, set goals and save automatically from any phone.",
    ],
  },
  {
    slug: "notification-platform",
    title: "Multi-tenant SMS, email & push",
    kicker: "Multi-tenancy · Platform",
    summary:
      "A shared service for SMS, email, WhatsApp and push, where tenant isolation is enforced by PostgreSQL itself and new providers plug in without touching the core.",
    period: "2026",
    role: "Designed and built from the first commit",
    status: "Built and tested",
    stack: ["Java", "Spring Boot 4", "PostgreSQL RLS", "Kafka", "Redis", "Liquibase", "Keycloak", "Testcontainers"],
    problem: [
      "Messaging was spread across services, each with its own provider integration. Adding a channel or switching a provider meant changing several codebases, and there was no single place to enforce tenant boundaries, preferences or delivery tracking.",
    ],
    constraints: [
      "Multiple tenants share one database; a bug must not leak one tenant's messages to another.",
      "Providers differ by market and change over time.",
      "Message volume grows unbounded, so storage has to be partitioned from day one.",
    ],
    flowTitle: "Message fan-out",
    flow: [
      { label: "Kafka / API", detail: "Products publish a notification request." },
      { label: "Preferences", detail: "Channel selection driven by recipient preferences." },
      { label: "Provider SPI", detail: "Adapter chosen per tenant, channel and market." },
      { label: "Adapters", detail: "One adapter per provider, for SMS, email, WhatsApp and push." },
      { label: "PostgreSQL + RLS", detail: "Forced row-level security; partitioned delivery records." },
    ],
    decisions: [
      {
        title: "Row-level security, forced",
        choice: "PostgreSQL RLS policies with FORCE enabled, keyed on the tenant.",
        alternatives: "Tenant filtering in application queries.",
        why: "The database refuses cross-tenant reads even if application code forgets a filter.",
      },
      {
        title: "Provider SPI",
        choice: "A Provider / ProviderFactory interface with self-contained adapters.",
        alternatives: "Provider-specific branches inside the delivery service.",
        why: "Adding or swapping a provider becomes a new adapter, not a change to core logic.",
      },
      {
        title: "Partitioning up front",
        choice: "Partition delivery tables from the first migration.",
        alternatives: "Add partitioning later when tables are large.",
        why: "Retrofitting partitions onto a hot, large table is far riskier than starting with them.",
      },
    ],
    implementation: [
      "Wrote the requirements and technical specification and ADRs before implementation.",
      "Implemented six channel adapters behind the SPI.",
      "Verified RLS policies and partitioning against real PostgreSQL with Testcontainers.",
    ],
    picture: {
      from: ["Any product or service"],
      main: { title: "One messaging service", note: "Keeps each customer's data separate" },
      to: ["SMS", "Email", "WhatsApp", "Push"],
    },
    outcomes: [
      "Tenant isolation is guaranteed by the database and verified by integration tests.",
      "New channels and providers are added as adapters without changes to the core engine.",
    ],
  },
  {
    slug: "core-platform-hardening",
    title: "Hardening the core investment platform",
    kicker: "Security · Reliability",
    summary:
      "Years of steady work on the Grails system at the heart of the business: upgrading it, strengthening it and connecting it to newer services while it stays in daily use.",
    period: "2022 — 2026",
    role: "Long-term maintainer and contributor across two major framework versions",
    status: "In production",
    stack: ["Groovy", "Grails", "MySQL", "Kafka", "RabbitMQ", "Keycloak", "Kubernetes", "Helm"],
    problem: [
      "The core platform holds client accounts, goals, deposits and withdrawals. It predates most of the surrounding services and has to keep running while everything around it changes — new identity provider, new event streams, new channels.",
    ],
    constraints: [
      "Withdrawals and account ownership leave no room for error.",
      "Changes must coexist with newer services consuming and producing the same events.",
    ],
    flowTitle: "Where the work landed",
    flow: [
      { label: "Withdrawals", detail: "Verification steps in the withdrawal journey." },
      { label: "Identity", detail: "Staff accounts linked to Keycloak identities." },
      { label: "Events", detail: "Kafka integration with the newer services." },
      { label: "Database", detail: "Indexes for the busiest queries." },
      { label: "Channels", detail: "APIs behind USSD and referrals." },
    ],
    decisions: [
      {
        title: "Provision users from events",
        choice: "Create client, staff and partner users from events sent by the authentication service.",
        alternatives: "Maintain separate user records by hand in each system.",
        why: "Identity is managed in one place and the platform follows it.",
      },
      {
        title: "Versioned database changes",
        choice: "Ship index changes as versioned migrations.",
        alternatives: "Apply changes to each database by hand.",
        why: "Every environment gets the same change, and each one can be reviewed.",
      },
    ],
    implementation: [
      "Worked across two major framework versions of the platform, including Kubernetes deployment and configuration.",
      "Added indexes through versioned migrations to speed up important lookups.",
      "Built Kafka consumers that provision users from the authentication service.",
    ],
    picture: {
      from: ["Staff sign-in", "USSD", "Newer services"],
      main: { title: "Core investment platform", note: "Upgraded while in daily use" },
      to: ["Accounts", "Deposits", "Withdrawals"],
    },
    outcomes: [
      "The platform moved to event-driven integration with newer services while staying in daily use.",
      "Staff sign-in moved onto the shared identity provider.",
      "Faster lookups through targeted indexes.",
    ],
  },
  {
    slug: "payments-platform",
    title: "Real-time bank payments",
    kicker: "Payments · Cloud",
    summary:
      "Event-driven payment services that connect banks and mobile network operators — direct debits, merchant collections, fees and settlement reporting — run on Google Cloud.",
    period: "2024 — 2026",
    role: "Backend engineer across the payment services, CI and cloud deployment",
    status: "In production",
    stack: ["Java", "Spring Boot", "Kafka", "PostgreSQL", "GKE", "Cloud Run", "Cloud SQL", "Memorystore", "Keycloak", "GitLab CI"],
    problem: [
      "Moving money between banks and mobile wallets in real time means integrating partners with very different APIs, availability and settlement rules — while merchants, banks and operators each need their own view of the same transactions.",
      "The platform had to start small and still be ready to grow from hundreds to thousands of transactions a day without a redesign.",
    ],
    constraints: [
      "Partner APIs fail independently; one slow partner must not stall the others.",
      "Payment credentials must be stored encrypted and access scoped per service.",
      "Releases had to get faster without loosening quality gates.",
    ],
    flowTitle: "Service landscape",
    flow: [
      { label: "API gateway", detail: "Single entry point; Keycloak-issued tokens." },
      { label: "Merchant & consumer services", detail: "Mandates, merchants and customer flows; tenant-aware." },
      { label: "Kafka", detail: "Services coupled through events, not synchronous chains." },
      { label: "MNO & bank adapters", detail: "MTN, Airtel and bank payment APIs behind dedicated services." },
      { label: "Billing", detail: "Merchant discount rates, surcharges and revenue splits." },
      { label: "Reporting", detail: "PostgreSQL reporting model and Metabase dashboards." },
    ],
    decisions: [
      {
        title: "Event-driven coupling",
        choice: "Services communicate through Kafka topics.",
        alternatives: "Synchronous REST chains between services.",
        why: "A slow partner integration backs up a topic rather than every caller's thread pool, and services scale independently.",
      },
      {
        title: "Consolidate reporting on PostgreSQL",
        choice: "Moved the reporting service from MongoDB to PostgreSQL, with customers consolidated into a materialised view.",
        alternatives: "Keep a separate document store for reporting.",
        why: "Financial reporting is relational by nature; one engine and one query model simplified joins, correctness and operations.",
      },
      {
        title: "Least-privilege cloud identity",
        choice: "IAM policies scoped per service on GKE and Cloud Run.",
        alternatives: "One shared service account.",
        why: "A compromised or buggy service can only reach the resources it actually needs.",
      },
    ],
    implementation: [
      "Built consumer, merchant, billing, reporting and mobile-network services on Spring Boot.",
      "GitLab CI pipelines with builds, tests, SonarQube quality gates and automated deployment.",
      "JUnit 5 and Mockito suites kept above the 80% coverage gate.",
      "Metabase dashboards for product and finance teams to answer their own reporting questions.",
    ],
    picture: {
      from: ["Banks", "Mobile networks"],
      main: { title: "Payment services", note: "Connected through events" },
      to: ["Direct debits", "Merchant collections", "Settlement reports"],
    },
    outcomes: [
      "Deployment time cut from about an hour to 15 minutes.",
      "Coverage held above 80% as enforced by the SonarQube gate.",
      "Real-time payments across banks and mobile networks on several channels.",
    ],
  },
  {
    slug: "au-innofest-platform",
    title: "Events and QR-code entry",
    kicker: "Full-stack · Delivery",
    summary:
      "I designed, built and shipped the platform on my own in two months: programme, speakers, registration and QR-coded entry, in English and French, for a two-day international event.",
    period: "Aug — Sep 2026",
    role: "Sole developer: design, backend, frontend and deployment",
    status: "Delivered",
    stack: ["Java", "Spring Boot", "React", "PostgreSQL", "GCP"],
    problem: [
      "The event brought in delegates from many countries, with three rooms running in parallel and sessions restricted to invited guests. The organisers needed one place for the programme, speakers, logistics and registration — and a way to control entry at the gate.",
      "The date was fixed. Requirements kept changing during the engagement.",
    ],
    constraints: [
      "Hard, immovable deadline: the event itself.",
      "Delegates read in English or French.",
      "Invitation-only sessions must not be open to general registration.",
    ],
    flowTitle: "Delegate journey",
    flow: [
      { label: "Public site", detail: "Programme by day, time and room; speakers; venue and travel; documents." },
      { label: "Registration", detail: "Pass registration with access rules per session." },
      { label: "QR pass", detail: "A QR-coded pass issued for each accredited attendee." },
      { label: "Gate", detail: "Pass scanned for entry on the day." },
    ],
    decisions: [
      {
        title: "Boring, proven stack",
        choice: "Spring Boot, PostgreSQL and React on GCP.",
        alternatives: "A hosted events SaaS or a newer framework.",
        why: "With a fixed date, predictability beats novelty — and the organisers needed custom accreditation rules a template wouldn't give them.",
      },
      {
        title: "Bilingual from the data model up",
        choice: "English and French content as first-class fields.",
        alternatives: "Machine translation in the browser.",
        why: "Programme and logistics information has to be exact for delegates in either language.",
      },
      {
        title: "Access rules on the session",
        choice: "Invitation-only enforced per session at registration.",
        alternatives: "Manual vetting after registration.",
        why: "Closed sessions stay closed without staff checking every sign-up.",
      },
    ],
    implementation: [
      "Public event pages with the full programme across three parallel rooms, speaker profiles and downloadable agenda and logistics notes.",
      "Accreditation flow with QR-coded passes used for entry at the gate.",
      "Continuous re-planning as requirements changed, without moving the delivery date.",
    ],
    picture: {
      from: ["Programme and speakers", "Registration"],
      main: { title: "QR-coded pass", note: "One for each accredited attendee" },
      to: ["Scanned at the gate"],
    },
    outcomes: [
      "Delivered within two months, ahead of the event.",
      "The platform ran both days of the event.",
    ],
  },
];

/** Personal projects, shown as compact cards rather than full case studies. */
export const personalProjects = [
  {
    name: "RentFlow",
    shot: "rental",
    tagline: "Multi-tenant rental management",
    role: "Designed and built by me",
    points: [
      "Shared-schema multi-tenancy with isolation enforced in the service layer.",
      "A payment engine that records which month a payment covers separately from when it was paid.",
      "Docker Compose on a VPS behind Nginx and Let's Encrypt, deployed by GitLab CI.",
    ],
    stack: ["Java 25", "Spring Boot 4", "PostgreSQL", "Flyway", "Docker", "Nginx"],
  },
  {
    name: "SACCO system",
    shot: "sacco",
    tagline: "Core savings & credit system",
    role: "Project lead and sole backend engineer",
    points: [
      "Replaced a spreadsheet process: members, share capital, savings, the loan lifecycle and financial reporting, with audit trails.",
      "Loans checked against share and savings balances, routed through officer and credit committee, with amortisation schedules and arrears flags.",
      "On AWS: ECR, EC2 behind an Application Load Balancer, RDS PostgreSQL and CloudWatch logs.",
    ],
    stack: ["Java", "Spring Boot", "PostgreSQL", "JWT/RBAC", "AWS"],
  },
  {
    name: "LoanFlow",
    shot: "loans",
    tagline: "Loan management for lenders",
    role: "Designed and built by me",
    points: [
      "Covers clients, applications, disbursements, repayments, penalties and accounting.",
      "Shows what is lent out, what has been repaid and what is overdue.",
    ],
    stack: ["Spring Boot", "Next.js", "Docker Swarm"],
  },
] as const;

export const getProject = (slug: string) => projects.find((p) => p.slug === slug);

/** Display order on the home page; the first four are featured. */
export const projectOrder = [
  "mobile-money-gateway",
  "ussd-investing",
  "payments-platform",
  "strangler-migration",
  "au-innofest-platform",
  "notification-platform",
  "core-platform-hardening",
];
export const orderedProjects = projectOrder.map((slug) => getProject(slug)!).filter(Boolean);

/** Cards in the home page "Selected work" grid. Copy traces to the CV and the case studies. */
export interface WorkCard {
  label: string;
  meta: string;
  status?: "live" | "running";
  title: string;
  text: string;
  tags: string[];
  href: string;
  cta: string;
  external?: boolean;
  wide?: boolean;
  shot?: "umba";
}

export const workCards: WorkCard[] = [
  {
    label: "Mobile-money gateway",
    meta: "In production",
    status: "live",
    title: "Payments that fail safely",
    text: "I integrated MTN and Airtel mobile money for deposits and withdrawals, now the route for more than 90% of deposits, then rebuilt the MTN service to keep working when a provider is slow or unavailable.",
    tags: ["Payments", "Java 25", "Spring Boot 4.1", "Kafka"],
    href: "/work/mobile-money-gateway/",
    cta: "Read the case study",
    wide: true,
  },
  {
    label: "USSD investing",
    meta: "2023 — 2026",
    title: "Investing on any phone",
    text: "I built the USSD menus that let people open an account, set goals and invest from a basic phone, on two networks. Responses stayed under 500 ms as monthly visitors grew from 50,000 to over 200,000.",
    tags: ["WebFlux", "Reactive Redis", "Kafka"],
    href: "/work/ussd-investing/",
    cta: "Read the case study",
  },
  {
    label: "Bank & MNO payments",
    meta: "2024 — 2026",
    title: "Real-time bank payments",
    text: "I built event-driven services connecting banks and mobile networks for direct debits, merchant collections and settlement reporting, and cut deployment time from about an hour to 15 minutes.",
    tags: ["Kafka", "GKE", "Cloud Run"],
    href: "/work/payments-platform/",
    cta: "Read the case study",
  },
  {
    label: "Events platform",
    meta: "Aug — Sep 2026",
    title: "Events and QR-code entry",
    text: "I designed, built and shipped a bilingual events platform on my own in two months: programme, speakers, registration and QR-coded passes scanned at the gate.",
    tags: ["Spring Boot", "React", "GCP"],
    href: "/work/au-innofest-platform/",
    cta: "Read the case study",
  },
  {
    label: "Notifications",
    meta: "2026",
    title: "Multi-tenant SMS, email & push",
    text: "I designed and built one shared service for every channel, with tenant isolation enforced by PostgreSQL itself and new providers added as drop-in plugins.",
    tags: ["PostgreSQL RLS", "Kafka", "Testcontainers"],
    href: "/work/notification-platform/",
    cta: "Read the case study",
  },
  {
    label: "Business systems",
    meta: "2026 — now",
    title: "SACCO, loans & rentals",
    text: "I built three installable web apps for savings groups, lenders and landlords, on one shared Spring Boot and React platform. Each has a public demo you can try.",
    tags: ["Spring Boot", "Next.js", "Docker Swarm"],
    href: "https://demo-sacco.umbatech.com/",
    cta: "Try the live demo",
    external: true,
    shot: "umba",
  },
];
