/**
 * Seed script to create published dummy courses in SkillOS via POST /api/courses.
 *
 * Usage:
 *   ADMIN_EMAIL="admin@techlearns.com" ADMIN_PASSWORD="YourPassword" node scripts/seed-courses.mjs
 *   # or pass an existing JWT directly:
 *   ACCESS_TOKEN="eyJ..." node scripts/seed-courses.mjs
 */

const API_BASE = (process.env.API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@techlearns.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Admin#SkillOS@2026";
let ACCESS_TOKEN = process.env.ACCESS_TOKEN || "";

if (!ACCESS_TOKEN && (!ADMIN_EMAIL || !ADMIN_PASSWORD)) {
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD, or ACCESS_TOKEN, in the environment.");
}

async function request(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }

  if (!res.ok) {
    throw new Error(`${method} ${path} failed (${res.status}): ${JSON.stringify(json)}`);
  }
  return json;
}

async function loginIfNeeded() {
  if (ACCESS_TOKEN) return ACCESS_TOKEN;
  console.log(`Signing in as ${ADMIN_EMAIL}...`);
  const res = await request("/auth/login", {
    method: "POST",
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  const token = res?.data?.token || res?.data?.accessToken || res?.token || res?.accessToken;
  if (!token) {
    throw new Error(`Login succeeded but no accessToken found in response: ${JSON.stringify(res)}`);
  }
  ACCESS_TOKEN = token;
  return token;
}

const DUMMY_COURSES = [
  {
    title: "Generative AI & LLM Engineering",
    subtitle: "Build production RAG pipelines, AI agents, and fine-tuned language models from scratch.",
    category: 1, // ArtificialIntelligence
    difficultyLevel: 2, // Intermediate
    language: 1, // English
    badgeText: "Bestseller",
    durationWeeks: 10,
    totalHours: 48,
    basePrice: 4999,
    discountedPrice: 2499,
    isPublished: true,
    initialModuleName: "Foundations of Transformers & Prompting",
    relatedTopics: ["LLMs", "RAG", "LangChain", "Vector Databases", "Python"],
    newInstructor: {
      name: "Dr. Aarav Mehta",
      title: "Principal AI Architect",
      bio: "10+ years building NLP and generative AI platforms at scale.",
      experienceYears: "10+ yrs",
      totalCourses: "6",
      totalLearners: "14,000+",
    },
    whatYouWillLearn: [
      {
        title: "Production RAG Systems",
        description: "Design hybrid search, chunking, and reranking pipelines with evaluation metrics.",
      },
      {
        title: "Tool-Using AI Agents",
        description: "Orchestrate multi-step reasoning, function calling, and guardrails.",
      },
    ],
    targetAudience: [
      {
        title: "Software & ML Engineers",
        description: "Developers looking to ship reliable LLM-powered features.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "AI Engineer",
        description: "Build and deploy production generative AI applications.",
        averageSalary: "₹18L – ₹32L",
      },
    ],
    projects: [
      {
        title: "Enterprise Knowledge Assistant",
        description: "End-to-end RAG copilot with citations and streaming responses.",
        toolsUsed: ["Python", "FastAPI", "Qdrant", "OpenAI"],
      },
    ],
  },
  {
    title: "Applied Data Science & PySpark",
    subtitle: "Master statistical modeling, feature engineering, and distributed big-data pipelines.",
    category: 2, // DataScience
    difficultyLevel: 2, // Intermediate
    language: 1, // English
    badgeText: "Popular",
    durationWeeks: 12,
    totalHours: 54,
    basePrice: 4499,
    discountedPrice: 1999,
    isPublished: true,
    initialModuleName: "Exploratory Data Analysis & SQL",
    relatedTopics: ["Python", "PySpark", "SQL", "Pandas", "Scikit-Learn"],
    newInstructor: {
      name: "Sneha Kulkarni",
      title: "Staff Data Scientist",
      bio: "Led experimentation and forecasting teams across fintech and e-commerce.",
      experienceYears: "9+ yrs",
      totalCourses: "4",
      totalLearners: "9,500+",
    },
    whatYouWillLearn: [
      {
        title: "Distributed Data Processing",
        description: "Transform terabyte-scale datasets cleanly with PySpark and Spark SQL.",
      },
      {
        title: "Predictive Modeling",
        description: "Train, tune, and validate regression and classification models.",
      },
    ],
    targetAudience: [
      {
        title: "Aspiring Data Scientists",
        description: "Analysts and CS students transitioning into data science roles.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "Data Scientist",
        description: "Turn raw telemetry into experiments and predictive models.",
        averageSalary: "₹14L – ₹26L",
      },
    ],
    projects: [
      {
        title: "Customer Churn & LTV Engine",
        description: "Spark ETL pipeline feeding a gradient-boosted churn predictor.",
        toolsUsed: ["PySpark", "Python", "SQL", "XGBoost"],
      },
    ],
  },
  {
    title: "Full-Stack TypeScript with Next.js & .NET",
    subtitle: "Architect modern web apps with React, Next.js App Router, PostgreSQL, and REST APIs.",
    category: 3, // FullStackDevelopment
    difficultyLevel: 1, // Beginner
    language: 1, // English
    badgeText: "Hands-On",
    durationWeeks: 14,
    totalHours: 64,
    basePrice: 3999,
    discountedPrice: 1799,
    isPublished: true,
    initialModuleName: "Modern TypeScript & React Fundamentals",
    relatedTopics: ["Next.js", "TypeScript", "React", "PostgreSQL", "Tailwind CSS"],
    newInstructor: {
      name: "Rohan Verma",
      title: "Principal Full-Stack Engineer",
      bio: "Built high-traffic SaaS portals and developer tools for global teams.",
      experienceYears: "11+ yrs",
      totalCourses: "5",
      totalLearners: "18,200+",
    },
    whatYouWillLearn: [
      {
        title: "Type-Safe Frontend Architecture",
        description: "Build accessible, responsive UIs with React, Next.js, and TanStack Query.",
      },
      {
        title: "Scalable Backend APIs",
        description: "Design relational schemas, auth flows, and clean REST endpoints.",
      },
    ],
    targetAudience: [
      {
        title: "Web Developers",
        description: "Students and engineers building end-to-end production web apps.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "Full-Stack Engineer",
        description: "Own features across frontend, API, and database layers.",
        averageSalary: "₹12L – ₹24L",
      },
    ],
    projects: [
      {
        title: "Multi-Tenant Learning Portal",
        description: "Role-based workspace with live submissions and analytics.",
        toolsUsed: ["Next.js", "TypeScript", "PostgreSQL", "Docker"],
      },
    ],
  },
  {
    title: "Cloud Native DevOps & Kubernetes",
    subtitle: "Automate CI/CD, container orchestration, observability, and cloud infrastructure.",
    category: 4, // CloudAndDevOps
    difficultyLevel: 2, // Intermediate
    language: 1, // English
    badgeText: "New",
    durationWeeks: 8,
    totalHours: 36,
    basePrice: 4299,
    discountedPrice: 2199,
    isPublished: true,
    initialModuleName: "Containers & Docker Deep Dive",
    relatedTopics: ["Docker", "Kubernetes", "Terraform", "GitHub Actions", "Prometheus"],
    newInstructor: {
      name: "Vikram Nair",
      title: "Lead SRE & Cloud Architect",
      bio: "Maintains multi-region Kubernetes clusters and zero-downtime release pipelines.",
      experienceYears: "12+ yrs",
      totalCourses: "3",
      totalLearners: "7,400+",
    },
    whatYouWillLearn: [
      {
        title: "Kubernetes Operations",
        description: "Deployments, ingress, autoscaling, secrets, and rolling upgrades.",
      },
      {
        title: "Infrastructure as Code",
        description: "Provision reproducible cloud environments using Terraform.",
      },
    ],
    targetAudience: [
      {
        title: "Backend & DevOps Engineers",
        description: "Engineers automating deployments and improving reliability.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "Cloud / DevOps Engineer",
        description: "Design resilient cloud infrastructure and CI/CD workflows.",
        averageSalary: "₹15L – ₹28L",
      },
    ],
    projects: [
      {
        title: "Zero-Downtime Microservices Cluster",
        description: "Automated GitOps pipeline with Prometheus & Grafana dashboards.",
        toolsUsed: ["Kubernetes", "Docker", "Terraform", "GitHub Actions"],
      },
    ],
  },
  {
    title: "Practical Application Security & Pentesting",
    subtitle: "Identify, exploit, and remediate OWASP Top 10 vulnerabilities in real web systems.",
    category: 5, // CyberSecurity
    difficultyLevel: 2, // Intermediate
    language: 1, // English
    badgeText: null,
    durationWeeks: 8,
    totalHours: 32,
    basePrice: 3799,
    discountedPrice: 1899,
    isPublished: true,
    initialModuleName: "Web Threat Modeling & OWASP Top 10",
    relatedTopics: ["OWASP", "Auth Security", "JWT", "Network Security", "AppSec"],
    newInstructor: {
      name: "Ananya Iyer",
      title: "Principal Security Researcher",
      bio: "AppSec lead specializing in API security, threat modeling, and red teaming.",
      experienceYears: "8+ yrs",
      totalCourses: "3",
      totalLearners: "6,100+",
    },
    whatYouWillLearn: [
      {
        title: "Vulnerability Assessment",
        description: "Audit authentication, authorization, injection, and SSRF risks.",
      },
      {
        title: "Secure-by-Design Fixes",
        description: "Write hardened APIs and automated security regression checks.",
      },
    ],
    targetAudience: [
      {
        title: "Security & Backend Developers",
        description: "Engineers wanting hands-on offensive and defensive AppSec skills.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "Application Security Engineer",
        description: "Secure production services and run security reviews.",
        averageSalary: "₹14L – ₹27L",
      },
    ],
    projects: [
      {
        title: "API Security Audit & Hardening Lab",
        description: "Exploit and patch vulnerabilities in a simulated banking API.",
        toolsUsed: ["Burp Suite", "OWASP ZAP", "JWT", "Linux"],
      },
    ],
  },
  {
    title: "Scalable System Design & Distributed Systems",
    subtitle: "Design high-throughput architectures with caching, queues, sharding, and consensus.",
    category: 6, // SystemDesign
    difficultyLevel: 3, // Advanced
    language: 1, // English
    badgeText: "Interview Prep",
    durationWeeks: 10,
    totalHours: 42,
    basePrice: 4999,
    discountedPrice: 2599,
    isPublished: true,
    initialModuleName: "Capacity Estimation & Load Balancing",
    relatedTopics: ["System Design", "Redis", "Kafka", "Sharding", "Microservices"],
    newInstructor: {
      name: "Karthik Subramanian",
      title: "Distinguished Systems Engineer",
      bio: "Architected distributed messaging and payment systems handling 100k+ RPS.",
      experienceYears: "14+ yrs",
      totalCourses: "4",
      totalLearners: "21,000+",
    },
    whatYouWillLearn: [
      {
        title: "High-Scale Patterns",
        description: "Master consistent hashing, read replicas, CQRS, and rate limiting.",
      },
      {
        title: "Real-World Case Studies",
        description: "Architect URL shorteners, chat systems, and real-time leaderboards.",
      },
    ],
    targetAudience: [
      {
        title: "Mid to Senior Engineers",
        description: "Developers preparing for senior backend and system design interviews.",
      },
    ],
    careerOutcomes: [
      {
        roleTitle: "Senior Backend Engineer",
        description: "Lead architecture decisions for distributed services.",
        averageSalary: "₹22L – ₹40L",
      },
    ],
    projects: [
      {
        title: "Distributed Rate Limiter & Leaderboard",
        description: "Low-latency Redis + Kafka pipeline benchmarked under load.",
        toolsUsed: ["Redis", "Kafka", "Go", "PostgreSQL"],
      },
    ],
  },
];

async function main() {
  const token = await loginIfNeeded();

  console.log(`Seeding ${DUMMY_COURSES.length} dummy courses to ${API_BASE}/courses...`);
  for (const course of DUMMY_COURSES) {
    try {
      const res = await request("/courses", {
        method: "POST",
        token,
        body: course,
      });
      const created = res?.data;
      console.log(`  ✓ Created: ${created?.title || course.title} (${created?.slug || "ok"})`);
    } catch (err) {
      console.error(`  ✗ Failed: ${course.title} -> ${err.message}`);
    }
  }
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
