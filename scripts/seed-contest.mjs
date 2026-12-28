/**
 * Seed script to invite a test student and create a full-featured Institute Contest
 * with all UI wizard fields populated.
 *
 * Usage:
 *   ADMIN_EMAIL="admin@institute.edu" ADMIN_PASSWORD="Password123!" node scripts/seed-contest.mjs
 *   # or pass an existing JWT directly:
 *   ACCESS_TOKEN="eyJ..." node scripts/seed-contest.mjs
 */

const API_BASE = (process.env.API_URL || "http://localhost:5000/api").replace(/\/+$/, "");
const WEB_BASE = (process.env.WEB_URL || "http://localhost:3000").replace(/\/+$/, "");

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "institute.admin@techlearns.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Institute#SkillOS@2026";
const CONTEST_STATUS = process.env.CONTEST_STATUS || "upcoming";
const CONTEST_SCOPE = process.env.CONTEST_SCOPE || "";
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
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error(
      "Provide either ACCESS_TOKEN or both ADMIN_EMAIL and ADMIN_PASSWORD environment variables.",
    );
  }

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

async function main() {
  const token = await loginIfNeeded();
  const suffix = Date.now().toString().slice(-4);

  // 1. Fetch existing cohorts/batches for the institute
  console.log("Fetching institute cohorts...");
  const batchesRes = await request("/institute/students/batches", { token });
  let batches = Array.isArray(batchesRes?.data) ? batchesRes.data : [];
  let firstCohortId = batches[0]?.id || null;
  const firstBatchName = batches[0]?.name || "CSE-2026-A";

  // 2. Invite a student into the institute (optional; skipped if caller has no university context)
  const studentEmail = `contest.student.${suffix}@example.com`;
  let invitedStudent = null;
  try {
    console.log(`Inviting student ${studentEmail} (batch: ${firstBatchName})...`);
    const inviteRes = await request("/institute/students/invite", {
      method: "POST",
      token,
      body: {
        cohortId: firstCohortId || undefined,
        batchName: firstBatchName,
        students: [
          {
            fullName: `Aarav Sharma ${suffix}`,
            email: studentEmail,
            rollNumber: `22CS${suffix}`,
          },
        ],
      },
    });
    invitedStudent = Array.isArray(inviteRes?.data) ? inviteRes.data[0] : inviteRes?.data;

    // Re-fetch cohorts if none existed prior to inviting
    if (!firstCohortId) {
      const refreshedBatches = await request("/institute/students/batches", { token });
      batches = Array.isArray(refreshedBatches?.data) ? refreshedBatches.data : [];
      firstCohortId = batches.find((b) => b.name === firstBatchName)?.id || batches[0]?.id || null;
    }
  } catch (err) {
    console.warn(`Skipping student invite (${err.message}).`);
  }

  // 3. Create a contest with ALL fields filled as per the Create Contest Wizard UI
  const startAt = new Date(Date.now() + 5 * 60 * 1000); // starts in 5 mins
  const endAt = new Date(startAt.getTime() + 90 * 60 * 1000); // +90 mins
  const slug = `campus-dsa-sprint-${suffix}`;
  const code = `DSA-${suffix}`;

  const contestPayload = {
    // Step 1: Basic Info & Scope
    slug,
    code,
    title: `Campus DSA & Backend Sprint #${suffix}`,
    subtitle: "90-minute proctored coding evaluation covering Graphs, DP & REST APIs",
    seriesName: "Spring Placement Prep Series",
    guidelines:
      "1. Solve all 3 problems independently.\n2. Do not switch tabs or exit fullscreen.\n3. Partial credit is enabled for hidden test suites.",
    category: "placement",
    competencyTier: "Intermediate",
    scope: CONTEST_SCOPE || (firstCohortId ? "private" : "public"),
    domains: ["Data Structures & Algorithms", "Full Stack Web & APIs"],
    environments: ["Coding Sandbox", "SQL & Database Runner"],
    cohortIds: firstCohortId ? [firstCohortId] : [],
    programmeCourseId: null,
    linkedCourseLabel: "CS-301: Data Structures & Algorithms",

    // Step 2: Schedule & Proctoring
    status: CONTEST_STATUS,
    startAtUtc: startAt.toISOString(),
    endAtUtc: endAt.toISOString(),
    flexibleStartWindow: true,
    durationMinutes: 90,
    sessionType: "timed",
    gracePeriodEnabled: true,
    languages: ["python", "cpp", "java", "go", "typescript"],
    fullScreenEnforcement: true,
    tabSwitchMonitor: true,
    tabSwitchLimit: 3,
    aiPlagiarismScan: true,
    clipboardLock: true,

    // Step 3: Challenges
    partialCreditEvaluation: true,
    problems: [
      {
        code: "P1",
        title: "Shortest Path in Weighted Campus Grid",
        difficulty: "Medium",
        points: 100,
        testCasesCount: 15,
        hiddenCasesCount: 10,
        tags: ["Graphs", "Dijkstra", "Priority Queue"],
      },
      {
        code: "P2",
        title: "Rate Limiter Token Bucket Simulation",
        difficulty: "Medium",
        points: 150,
        testCasesCount: 20,
        hiddenCasesCount: 14,
        tags: ["System Design", "Queues", "Simulation"],
      },
      {
        code: "P3",
        title: "Minimum Cost Server Cluster Partition",
        difficulty: "Hard",
        points: 250,
        testCasesCount: 25,
        hiddenCasesCount: 18,
        tags: ["Dynamic Programming", "Bitmask", "Optimization"],
      },
    ],

    // Step 4: Scoring & Rewards
    scoringStyle: "icpc",
    scoringModel: "ioi",
    realTimeLeaderboard: true,
    freezeLeaderboardMinutes: 20,
    anonymousHandles: false,
    autoIssueCertificate: true,
    completionBenchmark: 60,
    virtualReplay: true,
  };

  console.log(`Creating contest "${contestPayload.title}" (${slug})...`);
  const contestRes = await request("/institute/contests", {
    method: "POST",
    token,
    body: contestPayload,
  });
  const createdContest = contestRes?.data ?? contestRes;

  // 4. Send an initial announcement for the contest
  console.log("Sending initial contest announcement...");
  await request(`/institute/contests/${encodeURIComponent(slug)}/announcements`, {
    method: "POST",
    token,
    body: {
      message: "Welcome to the Campus DSA & Backend Sprint! Partial credit is enabled on all 3 problems.",
    },
  });

  console.log("\nDone!");
  console.log("Contest ID   :", createdContest?.id);
  console.log("Contest Slug :", createdContest?.slug || slug);
  console.log("Status       :", createdContest?.status || CONTEST_STATUS);
  console.log("Learner URL  :", `${WEB_BASE}/contests/${createdContest?.slug || slug}`);
  console.log("Monitor URL  :", `${WEB_BASE}/institute-admin/contests/${createdContest?.slug || slug}`);
  console.log("Details URL  :", `${WEB_BASE}/institute-admin/contests/${createdContest?.slug || slug}/details`);
  if (invitedStudent?.email) {
    console.log("Student Email:", invitedStudent.email);
  }
  if (invitedStudent?.activationUrl) {
    console.log("Activation   :", invitedStudent.activationUrl);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
