import { PageContentSkeleton } from "@/components/shared/page-content-skeleton";

/** Instant feedback while a learner page loads; the shell from `layout.tsx` stays mounted. */
export default function Loading() {
  return <PageContentSkeleton />;
}
