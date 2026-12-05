import { PageContentSkeleton } from "@/components/shared/page-content-skeleton";

/** Instant feedback while a portal page loads; the sidebar and topbar from `layout.tsx` stay mounted. */
export default function Loading() {
  return <PageContentSkeleton />;
}
