"use client";

import { useState } from "react";
import { ProfessionalCodeStudioHeader } from "./professional-code-studio-header";
import { ProfessionalCodeStudioFeatures } from "./professional-code-studio-features";
import {
  ProfessionalRecentProjects,
  DEFAULT_PROJECTS,
  type ProfessionalProject,
} from "./professional-recent-projects";
import { ProfessionalQuickStart } from "./professional-quick-start";
import { ProfessionalNewProjectModal } from "./professional-new-project-modal";
import { ProfessionalGithubModal } from "./professional-github-modal";

/**
 * Working Professional Code Studio View
 * Matches Figma Frame #452:895 ("code flow working")
 */
export function ProfessionalCodeStudioView() {
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isGithubOpen, setIsGithubOpen] = useState(false);
  const [projects, setProjects] = useState<ProfessionalProject[]>(DEFAULT_PROJECTS);

  const handleProjectCreated = (newProj: {
    id: string;
    name: string;
    language: string;
    primaryLang: "python" | "javascript" | "cpp" | "general";
  }) => {
    const createdItem: ProfessionalProject = {
      id: newProj.id,
      name: newProj.name,
      languages: [newProj.language],
      editedAt: "Just now",
      primaryLang: newProj.primaryLang,
      collaborators: [{ name: "You", initials: "ME" }],
    };

    setProjects((prev) => [createdItem, ...prev]);
  };

  return (
    <div className="flex w-full flex-col gap-7 pb-12">
      {/* 1. Top Title Row & Action Button (#452:1067) */}
      <ProfessionalCodeStudioHeader
        onNewProject={() => setIsNewProjectOpen(true)}
      />

      {/* 2. Top 3 Feature Cards: Code Editor, Practice Problems, AI Assistant (#452:1080) */}
      <ProfessionalCodeStudioFeatures />

      {/* 3. Stacked Sections: Recent Projects (Full Width) & Under that Quick Start (#452:1114) */}
      <div className="flex w-full flex-col gap-8">
        {/* Recent Projects (Full Width) */}
        <section aria-label="Recent Projects" className="w-full">
          <ProfessionalRecentProjects projects={projects} />
        </section>

        {/* Quick Start (Full Width, Under Recent Projects) */}
        <section aria-label="Quick Start" className="w-full">
          <ProfessionalQuickStart
            onImportGithub={() => setIsGithubOpen(true)}
          />
        </section>
      </div>

      {/* 4. New Project Creation Modal */}
      <ProfessionalNewProjectModal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        onProjectCreated={handleProjectCreated}
      />

      {/* 5. GitHub Import Repository Modal */}
      <ProfessionalGithubModal
        isOpen={isGithubOpen}
        onClose={() => setIsGithubOpen(false)}
      />
    </div>
  );
}

