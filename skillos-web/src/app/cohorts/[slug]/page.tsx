import type { Metadata } from "next";
import { anonymousApi } from "@/api/server";
import { PublicCohortPage } from "@/features/cohorts/components/public-cohort-page";
import type { CohortDetailDto } from "@/services/cohorts-api";

async function fetchPublicCohort(slug: string): Promise<CohortDetailDto | null> {
  try {
    const res = await anonymousApi.cohorts.getPublicBySlug(slug);
    return res.data ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cohort = await fetchPublicCohort(slug);
  return {
    title: cohort?.name ?? "Public Cohort",
    description: cohort?.description ?? "View cohort details, schedule, seats, and enroll.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const initialCohort = await fetchPublicCohort(slug);
  return <PublicCohortPage slug={slug} initialCohort={initialCohort} />;
}
