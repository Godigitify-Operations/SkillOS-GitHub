/**
 * SAMPLE DATA for the Student Performance report — no API serves this report yet.
 *
 * Every student, roll number and score here is made up. The screen labels itself "Sample data" for
 * that reason; replace `STUDENT_PERFORMANCE_SAMPLE` with a query once the endpoint exists and keep
 * the derivations below (`summarise`, `averageByBatch`, `bandCounts`), which work on any rows.
 *
 * The rows come from a seeded generator rather than `Math.random()` so the server render and the
 * browser render produce the same table — a random list would fail hydration.
 */

export type PerformanceBand = "excellent" | "on-track" | "needs-attention";

export interface StudentPerformanceRow {
  id: string;
  name: string;
  rollNo: string;
  batch: string;
  /** 0–100, percent of maximum marks. */
  averageScore: number;
  assignmentsSubmitted: number;
  assignmentsTotal: number;
  /** 0–100. */
  labCompletion: number;
  /** Days since the learner last signed in; 0 is today. */
  lastActiveDays: number;
  band: PerformanceBand;
}

export const PERFORMANCE_BANDS: readonly { id: PerformanceBand; label: string; range: string }[] = [
  { id: "excellent", label: "Excellent", range: "85% and above" },
  { id: "on-track", label: "On track", range: "60–84%" },
  { id: "needs-attention", label: "Needs attention", range: "Below 60%" },
];

export function bandFor(score: number): PerformanceBand {
  if (score >= 85) return "excellent";
  if (score >= 60) return "on-track";
  return "needs-attention";
}

export const SAMPLE_BATCHES: readonly { name: string; code: string; size: number; mean: number }[] = [
  { name: "CSE 2023-A", code: "23CSE", size: 62, mean: 78 },
  { name: "CSE 2023-B", code: "23CSE", size: 58, mean: 75 },
  { name: "ECE 2024-A", code: "24ECE", size: 48, mean: 69 },
  { name: "IT 2024-A", code: "24IT", size: 44, mean: 71 },
  { name: "AIML 2025-A", code: "25AIML", size: 36, mean: 69 },
];

const FIRST_NAMES = [
  "Aarav", "Diya", "Kabir", "Ananya", "Rohan", "Ishita", "Vihaan", "Meera", "Arjun", "Saanvi",
  "Aditya", "Kavya", "Reyansh", "Myra", "Krishna", "Anika", "Dhruv", "Tara", "Arnav", "Riya",
  "Shaurya", "Aadhya", "Kian", "Navya", "Yash", "Pari", "Rudra", "Siya", "Atharv", "Zara",
];
const LAST_NAMES = [
  "Sharma", "Patel", "Mehta", "Iyer", "Verma", "Reddy", "Gupta", "Nair", "Singh", "Rao",
  "Joshi", "Kapoor", "Menon", "Das", "Bose", "Kulkarni", "Chopra", "Pillai", "Malhotra", "Saxena",
];

const ASSIGNMENTS_TOTAL = 20;

/** mulberry32: a tiny deterministic PRNG, so the sample is identical on every render. */
function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function generateSample(): StudentPerformanceRow[] {
  const random = seededRandom(2026);
  const normal = () => {
    // Box–Muller: two uniforms → one standard normal.
    const u = Math.max(random(), 1e-9);
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
  };

  const rows: StudentPerformanceRow[] = [];
  let sequence = 0;
  for (const batch of SAMPLE_BATCHES) {
    for (let i = 0; i < batch.size; i++) {
      sequence += 1;
      const averageScore = Math.round(clamp(batch.mean + normal() * 11, 32, 99));
      const effort = averageScore / 100;
      const name = `${FIRST_NAMES[Math.floor(random() * FIRST_NAMES.length)]} ${LAST_NAMES[Math.floor(random() * LAST_NAMES.length)]}`;
      rows.push({
        id: `sp-${sequence}`,
        name,
        // Both CSE batches share the "23CSE" prefix, so section B numbers from 200.
        rollNo: `${batch.code}${100 + i + (batch.name.endsWith("B") ? 100 : 0)}`,
        batch: batch.name,
        averageScore,
        assignmentsSubmitted: Math.round(clamp(effort * ASSIGNMENTS_TOTAL + normal() * 1.5, 4, ASSIGNMENTS_TOTAL)),
        assignmentsTotal: ASSIGNMENTS_TOTAL,
        labCompletion: Math.round(clamp(effort * 100 + normal() * 8, 10, 100) / 5) * 5,
        lastActiveDays: Math.round(clamp((1 - effort) * 14 + normal() * 3, 0, 30)),
        band: bandFor(averageScore),
      });
    }
  }
  return rows;
}

export const STUDENT_PERFORMANCE_SAMPLE: readonly StudentPerformanceRow[] = generateSample();

export interface PerformanceSummary {
  students: number;
  averageScore: number;
  onTrackShare: number;
  needsAttention: number;
}

export function summarise(rows: readonly StudentPerformanceRow[]): PerformanceSummary {
  if (rows.length === 0) return { students: 0, averageScore: 0, onTrackShare: 0, needsAttention: 0 };
  const total = rows.reduce((sum, row) => sum + row.averageScore, 0);
  const needsAttention = rows.filter((row) => row.band === "needs-attention").length;
  return {
    students: rows.length,
    averageScore: total / rows.length,
    onTrackShare: (rows.length - needsAttention) / rows.length,
    needsAttention,
  };
}

export function averageByBatch(rows: readonly StudentPerformanceRow[]) {
  return SAMPLE_BATCHES.map((batch) => {
    const inBatch = rows.filter((row) => row.batch === batch.name);
    const average = inBatch.length
      ? inBatch.reduce((sum, row) => sum + row.averageScore, 0) / inBatch.length
      : null;
    return { batch: batch.name, students: inBatch.length, average };
  }).filter((entry) => entry.students > 0);
}

export function bandCounts(rows: readonly StudentPerformanceRow[]) {
  return PERFORMANCE_BANDS.map((band) => ({
    ...band,
    count: rows.filter((row) => row.band === band.id).length,
  }));
}

export function formatLastActive(days: number): string {
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}
