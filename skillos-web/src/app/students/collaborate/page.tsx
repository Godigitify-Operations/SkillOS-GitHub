import type { Metadata } from "next";
import { ProjectWorkspaceScreen } from "@/features/workspace/components/project-workspace-screen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Project Workspace",
  description: "Collaborative project workspace with live pair programming, team cursors, and active execution.",
  robots: { index: false, follow: false },
};

export default function StudentCollaboratePage() {
  return <ProjectWorkspaceScreen />;
}

