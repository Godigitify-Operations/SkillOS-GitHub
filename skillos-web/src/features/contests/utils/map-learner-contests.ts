import type {
  LearnerContestCard,
  LearnerLeaderboardRow,
} from "@/services/learner-contests-api";
import type {
  MyContestRowItem,
  MyContestStatus,
  RecentContestActivityItem,
  ReportsHistoryRow,
  StudentContestCardItem,
} from "../data/types";
import { formatDisplayDate } from "@/lib/date-format";

function formatOrdinal(rank: number): string {
  if (rank === 1) return "1st Place";
  if (rank === 2) return "2nd Place";
  if (rank === 3) return "3rd Place";
  return `#${rank}`;
}

export function formatShortDate(iso?: string | null): string {
  return formatDisplayDate(iso, "TBA");
}

function inferIllustration(
  contest: LearnerContestCard,
): StudentContestCardItem["illustration"] {
  const hay = `${contest.category} ${contest.title} ${contest.tags.join(" ")}`.toLowerCase();
  if (hay.includes("eye") || hay.includes("detail") || hay.includes("visual")) {
    return "eye";
  }
  if (hay.includes("design") || hay.includes("ui") || hay.includes("ux")) {
    return "design";
  }
  if (hay.includes("wireframe") || hay.includes("product") || hay.includes("architecture")) {
    return "wireframe";
  }
  return "code";
}

function resolveDifficulty(
  contest: LearnerContestCard,
): StudentContestCardItem["difficulty"] {
  return contest.difficulty?.trim() || "Unspecified";
}

export function mapLearnerContestsToCards(
  contests: LearnerContestCard[],
  leaderboardRows: LearnerLeaderboardRow[],
): StudentContestCardItem[] {
  const myRankByContest = new Map<string, LearnerLeaderboardRow>();
  for (const row of leaderboardRows) {
    if (row.isCurrentUser) {
      myRankByContest.set(row.contestId, row);
    }
  }

  return contests.map((c) => {
    const myRow = myRankByContest.get(c.id);
    const placement =
      c.phase === "ended" &&
      myRow &&
      myRow.totalScore > 0 &&
      myRow.rank > 0 &&
      myRow.rank <= 3
        ? formatOrdinal(myRow.rank)
        : undefined;

    return {
      ...c,
      difficulty: resolveDifficulty(c),
      placement,
      illustration: inferIllustration(c),
      unitLabel: "Problems",
    };
  });
}

export function mapContestsToMyContestRows(
  contests: StudentContestCardItem[],
  leaderboardRows: LearnerLeaderboardRow[],
): MyContestRowItem[] {
  const myRowByContest = new Map<string, LearnerLeaderboardRow>();
  for (const row of leaderboardRows) {
    if (row.isCurrentUser) {
      myRowByContest.set(row.contestId, row);
    }
  }

  return contests
    .filter((c) => c.isJoined)
    .map((c) => {
      const myRow = myRowByContest.get(c.id);
      const status: MyContestStatus =
        c.phase === "live"
          ? "in-progress"
          : c.phase === "upcoming"
            ? "upcoming"
            : "completed";

      const statusLabel =
        status === "in-progress"
          ? c.studentStatus === "submitted"
            ? "Submitted"
            : "Active"
          : status === "upcoming"
            ? "Upcoming"
            : "Completed";

      const actionLabel: MyContestRowItem["actionLabel"] =
        c.studentAction === "view_results"
          ? "View Report"
          : c.studentAction === "proceed"
            ? "Join"
            : c.studentAction === "upcoming"
              ? "View Brief"
              : c.studentAction === "enroll"
                ? "Join"
                : "View Report";

      const rank =
        myRow && myRow.totalScore > 0 && myRow.rank > 0 ? myRow.rank : undefined;
      const rankTone: MyContestRowItem["rankTone"] =
        status !== "completed"
          ? "muted"
          : rank === 1 || rank === 3
            ? "amber"
            : rank === 2
              ? "slate"
              : "lavender";

      const rankPosition =
        status === "upcoming"
          ? `Registered (${c.participantsCount.toLocaleString()})`
          : status === "in-progress"
            ? `— / ${c.participantsCount.toLocaleString()}`
            : rank && rank <= 3
              ? `${formatOrdinal(rank)} / ${c.participantsCount.toLocaleString()}`
              : "Participated";

      const solvedCount = myRow?.solvedCount ?? 0;
      const solvedLabel = `${solvedCount} / ${c.problemsCount} ${c.unitLabel ?? "Problems"}`;

      const scoreAccuracyLabel =
        status === "in-progress"
          ? "In progress"
          : status === "upcoming"
            ? "Scheduled"
            : `${myRow?.totalScore ?? 0} pts`;

      const scoreTone: MyContestRowItem["scoreTone"] =
        status !== "completed"
          ? "muted"
          : (myRow?.totalScore ?? 0) > 0
            ? "green"
            : "dark";

      const iconSrc =
        c.illustration === "design"
          ? "/contests/table-icon-design.svg"
          : c.illustration === "wireframe"
            ? "/contests/mc-row-arch.svg"
            : "/contests/mc-row-code.svg";

      const iconBg =
        c.illustration === "design"
          ? "#F3E8FF"
          : c.illustration === "wireframe"
            ? "#FFF7E6"
            : "#E8EDFF";

      return {
        id: c.id,
        slug: c.slug,
        title: c.title,
        categoryMeta: `${c.category || "Coding"} • ${c.difficulty ?? "Intermediate"}`,
        iconSrc,
        iconBg,
        attemptDate: formatShortDate(c.startIso),
        rankPosition,
        rankTone,
        solvedLabel,
        scoreAccuracyLabel,
        scoreTone,
        status,
        statusLabel,
        actionLabel,
      };
    });
}

export function mapContestsToRecentActivity(
  contests: StudentContestCardItem[],
  leaderboardRows: LearnerLeaderboardRow[],
): RecentContestActivityItem[] {
  const myRowByContest = new Map<string, LearnerLeaderboardRow>();
  for (const row of leaderboardRows) {
    if (row.isCurrentUser) {
      myRowByContest.set(row.contestId, row);
    }
  }

  return contests
    .filter((c) => c.isJoined && c.phase === "ended")
    .slice(0, 5)
    .map((c) => {
      const myRow = myRowByContest.get(c.id);
      const rank =
        myRow && myRow.totalScore > 0 && myRow.rank > 0 ? myRow.rank : undefined;
      const resultTone: RecentContestActivityItem["resultTone"] =
        rank === 1 || rank === 3
          ? "amber"
          : rank === 2
            ? "slate"
            : "lavender";
      const resultLabel = rank && rank <= 3 ? formatOrdinal(rank) : "Participated";
      const trophyIcon =
        rank === 1 || rank === 3
          ? "/contests/icon-trophy-amber.svg"
          : rank === 2
            ? "/contests/icon-trophy-slate.svg"
            : undefined;
      const scorePercent =
        c.problemsCount > 0 && myRow
          ? Math.min(100, Math.round((myRow.solvedCount / c.problemsCount) * 100))
          : 0;

      return {
        id: c.id,
        contestTitle: c.title,
        iconSrc:
          c.illustration === "design"
            ? "/contests/table-icon-design.svg"
            : "/contests/table-icon-code.svg",
        iconBg: c.illustration === "design" ? "#F3E8FF" : "#E8EDFF",
        resultLabel,
        resultTone,
        trophyIcon,
        scorePercent,
        dateLabel: formatShortDate(c.startIso),
      };
    });
}

export function mapContestsToReportsHistory(
  contests: StudentContestCardItem[],
  leaderboardRows: LearnerLeaderboardRow[],
): ReportsHistoryRow[] {
  const myRowByContest = new Map<string, LearnerLeaderboardRow>();
  for (const row of leaderboardRows) {
    if (row.isCurrentUser) {
      myRowByContest.set(row.contestId, row);
    }
  }

  return contests
    .filter((c) => c.isJoined && c.phase === "ended")
    .map((c) => {
      const myRow = myRowByContest.get(c.id);
      const rank =
        myRow && myRow.totalScore > 0 && myRow.rank > 0 ? myRow.rank : undefined;
      const positionTone: ReportsHistoryRow["positionTone"] =
        rank === 1 || rank === 3
          ? "amber"
          : rank === 2
            ? "slate"
            : "lavender";
      const position = rank && rank <= 3 ? formatOrdinal(rank) : "Participated";
      const solvedCount = myRow?.solvedCount ?? 0;
      const pct =
        c.problemsCount > 0
          ? Math.min(100, Math.round((solvedCount / c.problemsCount) * 100))
          : 0;

      return {
        id: c.id,
        contestTitle: c.title,
        category: c.category || "Coding",
        attemptDate: formatShortDate(c.startIso),
        position,
        positionTone,
        participants: c.participantsCount.toLocaleString(),
        score: pct,
        accuracy: pct,
        solved: `${solvedCount} / ${c.problemsCount}`,
        status: "Completed",
      };
    });
}
