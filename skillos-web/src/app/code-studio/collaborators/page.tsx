import type { Metadata } from "next";
import { CollaboratorScreen } from "@/features/code-studio/components/collaborators/collaborator-screen";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Collaborators | Code Studio",
  description: "Manage project team access and invite collaborators for Code Studio problem solving.",
  robots: { index: false, follow: false },
};

export default function CollaboratorsPage() {
  return <CollaboratorScreen />;
}

