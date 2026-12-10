import type {
  SubmissionCourse,
  SubmissionDetail,
  SubmissionItem,
  SubmissionsOverview,
} from "./types";

/**
 * Stand-in data for the Submissions screen until the backend has a student submission model.
 *
 * Dates are relative to "now" so the screen reads correctly on any day — an item due "in 2 days"
 * stays due in 2 days. Replace `getMockSubmissionsOverview` / `getMockSubmissionDetail` with API
 * calls in `hooks/use-learner-submissions.ts`; nothing else should need to change.
 */

function at(daysFromNow: number, hour = 23, minute = 59): string {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function shortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

const COURSES: SubmissionCourse[] = [
  {
    id: "cs301",
    code: "CS301",
    name: "Data Structures & Algorithms",
    color: "#364DD2",
    instructor: "Dr. Anita Kapoor",
    labsPassed: 4,
    labsTotal: 9,
    assignmentsDone: 2,
    assignmentsTotal: 5,
    gradedAveragePct: 86,
    progressPct: 45,
  },
  {
    id: "cs305",
    code: "CS305",
    name: "Database Management Systems",
    color: "#047857",
    instructor: "Prof. S. Rao",
    labsPassed: 2,
    labsTotal: 6,
    assignmentsDone: 1,
    assignmentsTotal: 3,
    gradedAveragePct: 91,
    progressPct: 38,
  },
  {
    id: "cs309",
    code: "CS309",
    name: "Web Technologies",
    color: "#C2410C",
    instructor: "Ms. Neha Verma",
    labsPassed: 3,
    labsTotal: 7,
    assignmentsDone: 1,
    assignmentsTotal: 4,
    gradedAveragePct: 94,
    progressPct: 52,
  },
];

function buildItems(): SubmissionItem[] {
  const webAsg02Window = at(1);
  return [
    {
      id: "web-asg-02",
      code: "WEB-ASG-02",
      title: "Responsive portfolio page",
      courseId: "cs309",
      module: "Module 2 · Layout",
      kind: "assignment",
      status: "overdue",
      points: 40,
      dueAt: at(-1),
      lateWindowClosesAt: webAsg02Window,
      submissionFormat: "Link or ZIP",
      attention: {
        tone: "red",
        note: `Web Technologies · −10% per day late. Submit by ${shortDate(webAsg02Window)} to keep 80%.`,
      },
    },
    {
      id: "db-lab-02",
      code: "DB-LAB-02",
      title: "Normalisation drill",
      courseId: "cs305",
      module: "Module 2 · Normal forms",
      kind: "lab",
      status: "overdue",
      points: 15,
      dueAt: at(-15),
      attemptsUsed: 0,
      maxAttempts: 2,
    },
    {
      id: "db-lab-04",
      code: "DB-LAB-04",
      title: "SQL joins practice",
      courseId: "cs305",
      module: "Module 3 · SQL",
      kind: "lab",
      status: "todo",
      points: 20,
      dueAt: at(2),
      attemptsUsed: 1,
      maxAttempts: 3,
      testsPassed: 4,
      testsTotal: 6,
      attention: { tone: "amber", note: "DBMS · 4 of 6 tests pass. Outer joins on NULL keys are failing." },
    },
    {
      id: "lab-08",
      code: "LAB-08",
      title: "Build an LRU cache",
      courseId: "cs301",
      module: "Module 3 · Linked lists",
      kind: "lab",
      status: "todo",
      points: 30,
      dueAt: at(4),
      attemptsUsed: 0,
      maxAttempts: 3,
      attention: { tone: "amber", note: "DSA · 30 points, 90-minute limit once you start." },
    },
    {
      id: "asg-03",
      code: "ASG-03",
      title: "Linked list problem set",
      courseId: "cs301",
      module: "Module 3 · Linked lists",
      kind: "assignment",
      status: "todo",
      points: 50,
      dueAt: at(6),
      submissionFormat: "PDF or link",
    },
    {
      id: "web-lab-04",
      code: "WEB-LAB-04",
      title: "CSS grid gallery",
      courseId: "cs309",
      module: "Module 3 · Grid",
      kind: "lab",
      status: "todo",
      points: 15,
      dueAt: at(9),
      attemptsUsed: 0,
      maxAttempts: 3,
    },
    {
      id: "db-asg-02",
      code: "DB-ASG-02",
      title: "From ER diagram to schema",
      courseId: "cs305",
      module: "Module 3 · SQL",
      kind: "assignment",
      status: "todo",
      points: 30,
      dueAt: at(12),
      submissionFormat: "SQL file",
    },
    {
      id: "lab-10",
      code: "LAB-10",
      title: "Expression evaluator",
      courseId: "cs301",
      module: "Module 4 · Stacks & queues",
      kind: "lab",
      status: "todo",
      points: 50,
      opensAt: at(8, 9, 0),
      dueAt: at(20),
      attemptsUsed: 0,
      maxAttempts: null,
    },
    {
      id: "lab-05",
      code: "LAB-05",
      title: "String compression",
      courseId: "cs301",
      module: "Module 2 · Arrays & strings",
      kind: "lab",
      status: "awaiting",
      points: 20,
      dueAt: at(-3),
      submittedAt: at(-6, 21, 12),
      attemptsUsed: 1,
      maxAttempts: 3,
      testsPassed: 8,
      testsTotal: 9,
      ai: { label: "clear", flagged: false },
    },
    {
      id: "asg-02",
      code: "ASG-02",
      title: "Array problem set",
      courseId: "cs301",
      module: "Module 2 · Arrays & strings",
      kind: "assignment",
      status: "awaiting",
      points: 50,
      dueAt: at(-1),
      submittedAt: at(-2, 18, 40),
      submissionFormat: "PDF",
      ai: { label: "96% original", flagged: false },
    },
    {
      id: "db-asg-01",
      code: "DB-ASG-01",
      title: "ER diagram for a library",
      courseId: "cs305",
      module: "Module 1 · Modelling",
      kind: "assignment",
      status: "awaiting",
      points: 30,
      dueAt: at(-7),
      submittedAt: at(-8, 16, 5),
      submissionFormat: "PDF",
      ai: { label: "41% match", flagged: true },
      attention: {
        tone: "purple",
        note: "DBMS · 41% similarity with a classmate. Prof. Rao may ask you to explain your approach.",
      },
    },
    {
      id: "lab-03",
      code: "LAB-03",
      title: "Two-pointer techniques",
      courseId: "cs301",
      module: "Module 2 · Arrays & strings",
      kind: "lab",
      status: "graded",
      points: 20,
      score: 17,
      dueAt: at(-10),
      submittedAt: at(-11, 20, 30),
      attemptsUsed: 2,
      maxAttempts: 3,
      ai: { label: "clear", flagged: false },
    },
    {
      id: "lab-07",
      code: "LAB-07",
      title: "Reverse a linked list",
      courseId: "cs301",
      module: "Module 3 · Linked lists",
      kind: "lab",
      status: "graded",
      points: 20,
      score: 18,
      dueAt: at(-5),
      submittedAt: at(-7, 19, 0),
      attemptsUsed: 2,
      maxAttempts: 3,
      ai: { label: "clear", flagged: false },
    },
    {
      id: "asg-01",
      code: "ASG-01",
      title: "Complexity worksheet",
      courseId: "cs301",
      module: "Module 1 · Foundations",
      kind: "assignment",
      status: "graded",
      points: 50,
      score: 46,
      dueAt: at(-20),
      submittedAt: at(-21, 15, 0),
      submissionFormat: "PDF",
      ai: { label: "98% original", flagged: false },
    },
    {
      id: "web-lab-03",
      code: "WEB-LAB-03",
      title: "Flexbox layouts",
      courseId: "cs309",
      module: "Module 2 · Layout",
      kind: "lab",
      status: "graded",
      points: 10,
      score: 10,
      dueAt: at(-12),
      submittedAt: at(-13, 11, 0),
      attemptsUsed: 1,
      maxAttempts: 3,
      ai: { label: "clear", flagged: false },
    },
  ];
}

export function getMockSubmissionsOverview(): SubmissionsOverview {
  return {
    termLabel: "Semester 3",
    courses: COURSES,
    items: buildItems(),
    insights: [
      "Empty and single-element inputs failed in 3 of your last 4 labs. Test them first on LAB-08.",
      "You submit 2 days early on average · on time 11 of 12.",
    ],
  };
}

const LAB_05_SOURCE = `public static String compress(String s) {
    StringBuilder out = new StringBuilder();
    int count = 1;
    for (int i = 1; i <= s.length(); i++) {
        if (i < s.length() && s.charAt(i) == s.charAt(i - 1)) count++;
        else { out.append(s.charAt(i - 1)).append(count); count = 1; }
    }
    return out.length() < s.length() ? out.toString() : s;
}`;

const LINKED_LIST_BRIEF: NonNullable<SubmissionDetail["brief"]> = {
  text: "Solve the five problems below. For each one, give your approach, working code, and the time and space complexity with a one-line justification.",
  tasks: [
    "Detect a cycle and return its start node",
    "Merge k sorted lists",
    "Remove the n-th node from the end in one pass",
    "Check whether a list is a palindrome in O(1) space",
    "Copy a list with random pointers",
  ],
  files: [{ name: "Brief.pdf", size: "320 KB" }, { name: "Answer template.docx" }],
};

type DetailExtras = Omit<SubmissionDetail, "item" | "course">;

function detailExtras(item: SubmissionItem): DetailExtras {
  switch (item.id) {
    case "lab-05":
      return {
        categoryLabel: "Practice lab",
        language: "Java",
        passPoints: 14,
        timeLimitMinutes: 90,
        progress: [
          { label: "Submitted", detail: formatStamp(item.submittedAt), state: "done" },
          { label: "Auto-tests", detail: "8 of 9 passed", state: "done" },
          { label: "AI checks", detail: "No issues flagged", state: "done" },
          { label: "Instructor review", detail: "Usually within 3 days", state: "current" },
          { label: "Grade released", detail: "You'll get a notification", state: "pending" },
        ],
        tests: {
          summary: "6 visible · 3 hidden",
          rows: [
            { name: "Basic run “aabcccccaaa”", passed: true, time: "4 ms", details: "Output “a2b1c5a3”" },
            { name: "No compression gain", passed: true, time: "3 ms", details: "Returns input unchanged" },
            { name: "Single character", passed: true, time: "2 ms" },
            { name: "Mixed case “AAaa”", passed: true, time: "3 ms" },
            {
              name: "Empty string",
              passed: false,
              details: 'Expected "" · got NullPointerException',
              detailsMono: true,
            },
            { name: "Long run (10⁵ chars)", passed: true, time: "38 ms", details: "Within 1 s limit" },
            { name: "Hidden tests", passed: true, resultLabel: "3 of 3 passed", details: "Inputs are not shown" },
          ],
        },
        code: { fileName: "Solution.java · attempt 1", source: LAB_05_SOURCE },
        attempts: {
          rows: [
            {
              label: "Attempt 1",
              summary: `${formatStamp(item.submittedAt)} · 8/9 tests · 41 min used`,
              counted: true,
            },
          ],
          note: "Your latest attempt is the one graded. 2 attempts left.",
        },
        scoreSoFar: {
          score: 16,
          parts: [
            { label: "Auto-tests", score: 16, total: 18 },
            { label: "Code quality (instructor)", score: null, total: 2 },
          ],
        },
        aiChecks: {
          rows: [
            { label: "Similarity with classmates", value: "6% · clear", tone: "ok" },
            { label: "Similarity with web sources", value: "Low", tone: "ok" },
            { label: "AI-generated code signal", value: "Low", tone: "ok" },
            { label: "Time complexity", value: "O(n) · meets target", tone: "neutral" },
            { label: "Style & readability", value: "2 suggestions", tone: "warn" },
          ],
          suggestions: [
            "Guard against null and empty input before the loop — this is the failing test.",
            "Rename `out` to something that says what it holds.",
          ],
        },
      };
    case "lab-03":
      return {
        categoryLabel: "Practice lab",
        language: "Java",
        passPoints: 14,
        feedback: {
          by: "Dr. Anita Kapoor",
          initials: "AK",
          gradedAt: at(-9, 10, 0),
          attemptLabel: "attempt 2 of 3 counted",
          text: "Clean two-pointer logic and good variable names. You lost marks on the empty and single-element inputs — always ask what the smallest input is before you code. Nice improvement from attempt 1.",
        },
        breakdown: [
          { part: "Visible tests (6)", score: "12 / 12", note: "All passed" },
          { part: "Hidden tests (3)", score: "3 / 6", note: "Empty input, single element failed" },
          { part: "Code quality", score: "2 / 2", note: "Set by instructor" },
        ],
        classAverage: 14.6,
        reevaluationUntil: at(-2),
        attempts: {
          rows: [
            { label: "Attempt 2", summary: `${shortDate(at(-11))} · 7/9 tests · 17/20`, counted: true },
            { label: "Attempt 1", summary: `${shortDate(at(-13))} · 5/9 tests · 12/20`, counted: false },
          ],
        },
        aiSummary: {
          rows: [
            { label: "Similarity", value: "4% · clear", tone: "ok" },
            { label: "Complexity", value: "O(n) time · O(1) space", tone: "neutral" },
          ],
          tip: "Practise next: boundary cases for array problems. Try “Container with most water” in Code Studio.",
        },
      };
    case "asg-03":
      return {
        categoryLabel: "Assignment",
        latePolicy: "Late: −10% per day, up to 2 days",
        brief: LINKED_LIST_BRIEF,
        rubric: [
          { criterion: "Correct solution for each problem", points: 25 },
          { criterion: "Complexity analysis with justification", points: 10 },
          { criterion: "Edge cases discussed", points: 8 },
          { criterion: "Code clarity and naming", points: 5 },
          { criterion: "Presentation and formatting", points: 2 },
        ],
        upload: { fileTypes: "PDF", maxFileMb: 20, allowsLink: true },
      };
    case "web-asg-02":
      return {
        categoryLabel: "Assignment",
        latePolicy: "Late: −10% per day, up to 2 days",
        brief: {
          text: "Build a single-page portfolio that adapts from a 360px phone to a 1440px desktop without horizontal scrolling. Submit a live link or a ZIP of the source.",
          tasks: [
            "Use CSS grid or flexbox for the main layout — no fixed widths",
            "At least two breakpoints, chosen from your content",
            "Images scale and never overflow their container",
          ],
          files: [{ name: "Brief.pdf", size: "180 KB" }],
        },
        rubric: [
          { criterion: "Layout holds at every width", points: 20 },
          { criterion: "Sensible breakpoints", points: 10 },
          { criterion: "Responsive images", points: 6 },
          { criterion: "Code quality", points: 4 },
        ],
        upload: { fileTypes: "ZIP", maxFileMb: 50, allowsLink: true },
      };
    default:
      return {
        categoryLabel: item.kind === "lab" ? "Lab" : "Assignment",
        upload:
          item.kind === "assignment" && (item.status === "todo" || item.status === "overdue")
            ? { fileTypes: item.submissionFormat ?? "PDF", maxFileMb: 20, allowsLink: true }
            : undefined,
      };
  }
}

function formatStamp(iso?: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getMockSubmissionDetail(id: string): SubmissionDetail | null {
  const overview = getMockSubmissionsOverview();
  const item = overview.items.find((i) => i.id === id);
  if (!item) return null;
  const course = overview.courses.find((c) => c.id === item.courseId);
  if (!course) return null;
  return { item, course, ...detailExtras(item) };
}
