"use client";

import Link from "next/link";
import { LayoutDashboard, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/auth/use-session";
import { ADMIN_NEW_CONTEST_PATH, ADMIN_NEW_INSTITUTE_PATH } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { MenuType, PermissionType } from "@/services/types/enums";
import { ContestsCard } from "./dashboard/contests-card";
import { CatalogTile, InstitutesTile, LiveContestsTile, StudentsTile } from "./dashboard/kpi-tiles";
import { RecentActivityCard } from "./dashboard/recent-activity-card";
import { RecentInstitutesCard } from "./dashboard/recent-institutes-card";
import { RegistrationsCard } from "./dashboard/registrations-card";

/**
 * A two-card row: wide + narrow on large screens, or a single card across the full width when the
 * user holds only one of the two grants. Renders nothing when they hold neither.
 */
function CardRow({ wide, narrow }: { wide: React.ReactNode | false; narrow: React.ReactNode | false }) {
  if (!wide && !narrow) return null;
  if (!wide || !narrow) return <div className="min-w-0">{wide || narrow}</div>;
  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <div className="min-w-0 xl:col-span-2">{wide}</div>
      <div className="min-w-0">{narrow}</div>
    </div>
  );
}

/**
 * The super admin's landing screen (`/admin`).
 *
 * There is no dashboard endpoint: every card calls the API of the feature that owns its data —
 * `admin/learners/stats`, `admin/institutes/summary`, `activity-logs`, and the existing contests,
 * programmes and courses lists — and handles its own loading and error.
 *
 * Each tile and card is shown only to a user holding View on the menu its endpoint checks, so a role
 * with AdminDashboard but not, say, ActivityLogs sees fewer cards rather than ones stuck on a 403.
 */
export function AdminDashboardPage() {
  const { can, isPending } = useSession();
  const view = (menu: MenuType) => can(menu, PermissionType.View);

  const access = {
    institutes: view(MenuType.ManageInstitutes),
    students: view(MenuType.ManageLearners),
    programmes: view(MenuType.InstituteProgrammes),
    courses: view(MenuType.InstituteCourses),
    contests: view(MenuType.InstituteContests),
    activity: view(MenuType.ActivityLogs),
  };
  const canScheduleContest = can(MenuType.InstituteContests, PermissionType.Add);
  const canAddInstitute = can(MenuType.ManageInstitutes, PermissionType.Add);
  const hasAnything = Object.values(access).some(Boolean);

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-[36px] sm:leading-tight">
            Super Admin dashboard
          </h1>
          <p className="mt-1.5 text-base text-muted-foreground">
            Every institute, learner and contest on SkillOS, at a glance.
          </p>
        </div>
        {!isPending && (canScheduleContest || canAddInstitute) && (
          <div className="flex flex-wrap gap-3">
            {canScheduleContest && (
              <Link
                href={ADMIN_NEW_CONTEST_PATH}
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-10 rounded-full border-brand px-6 text-[15px] font-semibold text-brand hover:bg-brand-soft",
                )}
              >
                Schedule contest
              </Link>
            )}
            {canAddInstitute && (
              <Link
                href={ADMIN_NEW_INSTITUTE_PATH}
                className={cn(buttonVariants({ size: "lg" }), "h-10 rounded-full px-6 text-[15px] font-semibold")}
              >
                <Plus aria-hidden="true" className="size-4" />
                Add institute
              </Link>
            )}
          </div>
        )}
      </header>

      {isPending ? (
        <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-[100px] rounded-2xl" />
            ))}
          </div>
          <Skeleton className="h-[330px] rounded-2xl" />
        </div>
      ) : !hasAnything ? (
        <Empty className="rounded-2xl border border-border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <LayoutDashboard />
            </EmptyMedia>
            <EmptyTitle>Nothing to show yet</EmptyTitle>
            <EmptyDescription>
              Your role doesn&apos;t include any of the screens this dashboard summarises. Ask an administrator for access.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {access.institutes && <InstitutesTile />}
            {access.students && <StudentsTile />}
            {(access.programmes || access.courses) && (
              <CatalogTile programmes={access.programmes} courses={access.courses} />
            )}
            {access.contests && <LiveContestsTile />}
          </div>

          <CardRow wide={access.students && <RegistrationsCard />} narrow={access.contests && <ContestsCard />} />
          <CardRow
            wide={access.institutes && <RecentInstitutesCard />}
            narrow={access.activity && <RecentActivityCard />}
          />
        </>
      )}
    </div>
  );
}
