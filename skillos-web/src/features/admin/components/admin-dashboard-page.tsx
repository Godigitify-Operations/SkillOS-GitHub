"use client";

import Link from "next/link";
import { useSession } from "@/lib/auth/use-session";
import { hasPage } from "@/components/layout/implemented-routes";
import { navIcon } from "@/components/layout/nav-icons";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * The console's landing screen.
 *
 * One card per console menu this user holds, grouped by module exactly as the sidebar groups them —
 * both read `useSession().navigation`, which is built from `GET /api/auth/me/permissions`. So a role
 * grant adds a card here the same moment it adds a sidebar row, with no list to keep in step.
 *
 * A menu seeded ahead of its screen (see `implemented-routes.ts`) renders as a card without a link.
 */
export function AdminDashboardPage() {
  const { user, navigation, isPending } = useSession();

  return (
    <div className="flex flex-col gap-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Admin Console</h1>
        {isPending ? (
          <Skeleton className="mt-2 h-5 w-48" />
        ) : (
          <p className="mt-1 text-muted-foreground">Signed in as {user?.userName}</p>
        )}
      </header>

      {isPending ? (
        <div className="flex flex-col gap-8">
          {[1, 2].map((group) => (
            <section key={group} className="flex flex-col gap-3">
              <Skeleton className="h-4 w-32 rounded-md" />
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {[1, 2, 3].map((card) => (
                  <div
                    key={card}
                    className="h-28 rounded-2xl border border-border bg-card/60 p-6 flex flex-col justify-between"
                  >
                    <Skeleton className="size-5 rounded-md" />
                    <Skeleton className="h-5 w-3/4 rounded-md" />
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        navigation.console.map((group) => (
          <section key={group.moduleId} className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold tracking-wide text-muted-foreground uppercase">
              {group.label}
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {group.rows.map((row) => {
                const Icon = navIcon(row.icon);
                const card = (
                  <Card className="h-full transition-colors hover:bg-muted/50">
                    <CardHeader>
                      <Icon className="size-5 text-brand" aria-hidden="true" />
                      <CardTitle>{row.label}</CardTitle>
                      {!hasPage(row.route) && <CardDescription>Coming soon</CardDescription>}
                    </CardHeader>
                  </Card>
                );

                return hasPage(row.route) ? (
                  <Link key={row.menuId} href={row.route} className="rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                    {card}
                  </Link>
                ) : (
                  <div key={row.menuId}>{card}</div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
