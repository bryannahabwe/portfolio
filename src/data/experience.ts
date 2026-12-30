/**
 * Roles, dates and figures come from the CV (Nov 2026) and commit history.
 * Employers are named here. No client names, internal service names, hostnames or credentials.
 */
export interface Role {
  company: string;
  title: string;
  kind?: string;
  period: string;
  location: string;
  summary: string;
  highlights: string[];
  stack: string[];
}

export const experience: Role[] = [
  {
    company: "XENO Investment",
    title: "Software Engineer",
    period: "Apr 2022 — Present",
    location: "Kampala, Uganda",
    summary: "I work on payments, savings, customer channels, monitoring and the tools staff use.",
    highlights: [
      "Integrated MTN and Airtel mobile money. More than 90% of client deposits now come through these channels.",
      "Rewrote the MTN payments API to limit the impact of provider problems, without automatic retries that could cause duplicate payments.",
      "Built and maintained the USSD services that let people on basic phones open accounts, fund savings goals and save for others. Monthly visitors grew from 50,000 to more than 200,000, with responses under 500 ms.",
      "Built recurring savings by bank debit, which people can pause, resume or cancel.",
      "Since September 2026, leading the gradual move of the staff operations console from a large Grails monolith to a Spring Boot service.",
      "Introduced Prometheus and Grafana monitoring, and Redis caching for the busiest endpoints.",
      "Mentored more than three junior developers through code reviews and shared coding standards.",
    ],
    stack: ["Java 17–25", "Spring Boot", "WebFlux", "Groovy/Grails", "Kafka", "MySQL", "PostgreSQL", "Redis", "Keycloak", "Kubernetes", "Prometheus/Grafana"],
  },
  {
    company: "Rexial",
    title: "Backend Software Engineer",
    kind: "Contract",
    period: "Sep 2024 — Jun 2026",
    location: "Kampala, Uganda",
    summary: "I built payment services that connect banks and mobile networks.",
    highlights: [
      "Built Spring Boot and Kafka services connecting banks with MTN and Airtel for real-time payments, direct debits and merchant collections.",
      "Kept the services independent of each other, so the platform could grow from hundreds to thousands of transactions a day.",
      "Ran the services on Google Cloud, using GKE, Cloud Run and Cloud SQL.",
      "Introduced GitLab CI/CD for builds, tests, quality checks and deployments, cutting deployment time from about one hour to 15 minutes.",
      "Wrote JUnit 5 and Mockito tests, and kept coverage above 80%.",
      "Built Metabase dashboards that help the product and finance teams answer reporting questions.",
    ],
    stack: ["Java", "Spring Boot", "Kafka", "PostgreSQL", "GKE", "Cloud Run", "Keycloak", "GitLab CI", "SonarQube"],
  },
  {
    company: "African Union Innovation Lab",
    title: "Consultant — Events Management Platform",
    kind: "Consultancy",
    period: "Aug — Sep 2026",
    location: "Remote",
    summary: "I was the only developer on the platform behind a two-day international event.",
    highlights: [
      "Built the whole system: a React website and organiser console, a Spring Boot API and a PostgreSQL database, hosted on Google Cloud.",
      "Built English and French pages for the programme, speakers, travel information and documents, covering three parallel rooms.",
      "Built attendee registration and QR-code passes, with invitation-only sessions open only to approved attendees.",
      "Worked directly with the organisers as requirements changed, and delivered ahead of the event.",
    ],
    stack: ["Java", "Spring Boot", "React", "PostgreSQL", "GCP"],
  },
  {
    company: "OMNI-Tech U Ltd",
    title: "Software Developer",
    period: "Aug 2017 — Mar 2022",
    location: "Kampala, Uganda",
    summary: "I built web systems for NGOs, development organisations and businesses.",
    highlights: [
      "Contributed to a data-collection platform used by several NGOs, replacing paper forms for more than 50 field staff per organisation.",
      "Built a Camunda integration that automates approval and reporting workflows.",
      "Created Metabase dashboards for project managers to track progress across projects.",
      "Built custom Odoo modules in Python, covering data models, workflow rules, reports and integrations.",
      "Deployed and maintained Spring Boot applications on Linux, including production fixes.",
    ],
    stack: ["Java", "Spring Boot", "Groovy/Grails", "Python", "Odoo", "Camunda", "MySQL", "PostgreSQL"],
  },
];
