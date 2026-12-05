"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Users,
  ChevronLeft,
  ChevronRight,
  Shield,
  ExternalLink,
  Code2,
  Sparkles,
} from "lucide-react";
import { InviteCollaboratorsDialog } from "@/features/code-studio/components/problem-solving/invite-collaborators-dialog";
import { INITIAL_COLLABORATORS } from "@/features/code-studio/data/mock-collaborators";
import type { Collaborator } from "@/features/code-studio/types/collaborator";
import { useLearnerHeader } from "@/components/layout/learner-shell";
import {
  CODE_STUDIO_PATH,
  CODE_STUDIO_PROBLEM_SOLVING_PATH,
} from "@/lib/routes";

/** Module-level, so the node is stable and `useLearnerHeader` sets it once rather than every render. */
const HEADER_LEFT = (
  <div className="flex items-center gap-2">
    <Link
      href={CODE_STUDIO_PROBLEM_SOLVING_PATH}
      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/60 hover:text-slate-900"
    >
      <ChevronLeft className="size-4" />
      <span>Back to Code Editor</span>
    </Link>
  </div>
);

/**
 * Dedicated Collaborator Management Screen matching Figma Frame #452:2393:
 * Provides a dedicated route and view for project team collaboration,
 * access control, and live invitations for Code Studio projects.
 * Rendered inside the persistent learner shell (`app/(learner)/layout.tsx`).
 */
export function CollaboratorScreen() {
  const [collaborators, setCollaborators] = useState<Collaborator[]>(INITIAL_COLLABORATORS);
  const [dialogOpen, setDialogOpen] = useState(false);
  useLearnerHeader({ headerLeft: HEADER_LEFT });

  return (
    <>
      <div className="space-y-6">
        {/* Breadcrumb Bar */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500">
          <Link href={CODE_STUDIO_PATH} className="hover:text-slate-800 transition-colors">
            Code Studio
          </Link>
          <ChevronRight className="size-3 text-slate-400" />
          <Link href={CODE_STUDIO_PROBLEM_SOLVING_PATH} className="hover:text-slate-800 transition-colors">
            1. Two Sum
          </Link>
          <ChevronRight className="size-3 text-slate-400" />
          <span className="font-semibold text-slate-900">Collaborators</span>
        </nav>

        {/* Screen Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-studio-accent/10 text-studio-accent">
                <Users className="size-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Project Collaborators
                  </h1>
                  {/* Demo Indicator Badge */}
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700 border border-amber-200">
                    <Sparkles className="size-3 text-amber-600" />
                    <span>Visual Demo</span>
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Manage team access, roles, and real-time pair programming for{" "}
                  <strong className="text-slate-700">1. Two Sum</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDialogOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-studio-accent px-4 text-xs font-bold text-white shadow-sm transition-all hover:bg-studio-accent-hover active:scale-95 cursor-pointer"
            >
              <Users className="size-4" />
              <span>Invite Collaborators</span>
            </button>
          </div>
        </div>

        {/* Grid Layout: Active Team List + Role Policy Card */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Left 2 Cols: Collaborators Table */}
          <div className="lg:col-span-2 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Active Members ({collaborators.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Members who have permission to view or edit this code session.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDialogOpen(true)}
                className="text-xs font-semibold text-studio-accent hover:text-studio-accent-hover transition-colors cursor-pointer"
              >
                + Add Member
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {collaborators.map((member) => (
                <div
                  key={member.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-xs font-bold ${member.avatarBg} ${member.avatarTextColor}`}
                    >
                      {member.initials}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {member.name}
                        </span>
                        {member.isOwner && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                            Owner
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-slate-500">{member.email}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700">
                      {member.role}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Col: Permissions & Pair Programming Info */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-slate-900">
                <Shield className="size-4.5 text-studio-accent" />
                <h3 className="text-sm font-bold">Role Permissions</h3>
              </div>
              <div className="space-y-3 text-xs text-slate-600">
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/60">
                  <strong className="block text-slate-900 font-semibold mb-0.5">Editor</strong>
                  <span>Can write code, execute test cases, and manage drafting in the Code Editor.</span>
                </div>
                <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/60">
                  <strong className="block text-slate-900 font-semibold mb-0.5">Viewer</strong>
                  <span>Can inspect the live Monaco Editor buffer and test outputs in read-only mode.</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-xs space-y-3">
              <div className="flex items-center gap-2 text-slate-900">
                <Code2 className="size-4.5 text-studio-accent" />
                <h3 className="text-sm font-bold">Quick Actions</h3>
              </div>
              <div className="space-y-2">
                <Link
                  href={CODE_STUDIO_PROBLEM_SOLVING_PATH}
                  className="flex items-center justify-between rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors"
                >
                  <span>Open in Code Editor</span>
                  <ExternalLink className="size-3.5 text-slate-500" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Embedded Figma Dialog Pop up (#452:2393) */}
      <InviteCollaboratorsDialog
        isOpen={dialogOpen}
        onClose={() => setDialogOpen(false)}
        collaborators={collaborators}
        onCollaboratorsChange={setCollaborators}
      />
    </>
  );
}
