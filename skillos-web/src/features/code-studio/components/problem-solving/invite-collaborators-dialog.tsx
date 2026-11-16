"use client";

import { useState } from "react";
import { X, ChevronDown, Trash2, Link as LinkIcon, Check } from "lucide-react";
import { toast } from "sonner";
import { INITIAL_COLLABORATORS } from "@/features/code-studio/data/mock-collaborators";
import type { Collaborator, CollaboratorRole } from "@/features/code-studio/types/collaborator";
import { cn } from "@/lib/utils";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  collaborators?: Collaborator[];
  onCollaboratorsChange?: (updated: Collaborator[]) => void;
}

/**
 * Invite Collaborators Pop Up matching Figma Frame #452:2393:
 * - Dimensions: 384px wide, 24px border radius, white card with subtle indigo-tinted shadow
 * - Header: Avatar indicator ("A" in #4F46E5), Title "Invite Collaborators", Close button
 * - Action Row: "Enter email or username" input, Role dropdown (Editor/Viewer), "Send Invite" button (#4F46E5)
 * - Access List: "People with access (N)", Owner badge, Editor/Viewer dropdowns, and Remove triggers
 */
export function InviteCollaboratorsDialog({
  isOpen,
  onClose,
  collaborators: externalCollaborators,
  onCollaboratorsChange,
}: Props) {
  const [internalCollaborators, setInternalCollaborators] = useState<Collaborator[]>(INITIAL_COLLABORATORS);
  const [inviteInput, setInviteInput] = useState("");
  const [selectedRole, setSelectedRole] = useState<CollaboratorRole>("Editor");
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [openMemberDropdownId, setOpenMemberDropdownId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const collaborators = externalCollaborators ?? internalCollaborators;
  const updateCollaborators = (newList: Collaborator[]) => {
    if (onCollaboratorsChange) {
      onCollaboratorsChange(newList);
    } else {
      setInternalCollaborators(newList);
    }
  };

  if (!isOpen) return null;

  const handleSendInvite = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = inviteInput.trim();
    if (!trimmed) {
      toast.error("Please enter an email or username to invite.");
      return;
    }

    // Check for duplicates
    if (collaborators.some((c) => c.email.toLowerCase() === trimmed.toLowerCase() || c.name.toLowerCase() === trimmed.toLowerCase())) {
      toast.warning("This user is already a collaborator.");
      return;
    }

    const namePart = trimmed.includes("@") ? trimmed.split("@")[0] : trimmed;
    const formattedName = namePart.charAt(0).toUpperCase() + namePart.slice(1);
    const initials = (namePart.slice(0, 2) || "U").toUpperCase();
    const email = trimmed.includes("@") ? trimmed : `${trimmed.toLowerCase()}@techlearns.in`;

    const colors = [
      { bg: "bg-purple-100", text: "text-indigo-700" },
      { bg: "bg-blue-100", text: "text-blue-700" },
      { bg: "bg-emerald-100", text: "text-emerald-700" },
      { bg: "bg-amber-100", text: "text-amber-700" },
    ];
    const picked = colors[collaborators.length % colors.length];

    const newCollaborator: Collaborator = {
      id: `collab-${Date.now()}`,
      name: formattedName,
      email,
      role: selectedRole,
      initials,
      avatarBg: picked.bg,
      avatarTextColor: picked.text,
    };

    const updated = [...collaborators, newCollaborator];
    updateCollaborators(updated);
    setInviteInput("");
    toast.success(`Invite sent (Visual Demo): ${trimmed} added as ${selectedRole}!`);
  };

  const handleRoleChange = (id: string, newRole: CollaboratorRole) => {
    const updated = collaborators.map((c) =>
      c.id === id ? { ...c, role: newRole } : c,
    );
    updateCollaborators(updated);
    setOpenMemberDropdownId(null);
    toast.info(`Updated role to ${newRole} (Visual Demo)`);
  };

  const handleRemove = (id: string, name: string) => {
    const updated = collaborators.filter((c) => c.id !== id);
    updateCollaborators(updated);
    toast.info(`Removed ${name} (Visual Demo)`);
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      toast.success("Collaborator invite link copied! (Visual Demo)");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Dialog Frame (#452:2393) */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-collaborators-title"
        className="relative z-10 w-full max-w-[384px] overflow-visible rounded-[24px] border border-slate-100 bg-white p-5 shadow-[0px_0px_0px_1px_rgba(226,232,240,0.8),0px_20px_40px_-15px_rgba(67,56,202,0.12)] animate-in fade-in-0 zoom-in-95 duration-150"
      >
        {/* 1. Header with Avatar and Title (#452:2396) */}
        <div className="flex items-center justify-between pb-3">
          <div className="flex items-center gap-2">
            {/* Avatar Pill (#452:2398) */}
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-studio-accent text-[10px] font-bold text-white shadow-[0px_0px_0px_1px_rgba(203,213,225,1)]">
              A
            </div>
            <h2
              id="invite-collaborators-title"
              className="text-sm font-bold leading-5 text-slate-900"
            >
              Invite Collaborators
            </h2>
            <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 border border-amber-200">
              Demo
            </span>
          </div>

          {/* Close Button (#452:2402) */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex size-6 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 2. Input + Role + Send Invite Action Row (#452:2405) */}
        <form onSubmit={handleSendInvite} className="flex items-center gap-1.5 pt-1">
          {/* Input (#452:2406) */}
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => setInviteInput(e.target.value)}
              placeholder="Enter email or username"
              className="h-[30px] w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-studio-accent focus:bg-white focus:outline-hidden"
            />
          </div>

          {/* Role Dropdown Button (#452:2410) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsRoleDropdownOpen(!isRoleDropdownOpen)}
              className="flex h-[30px] items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>{selectedRole}</span>
              <ChevronDown className="size-3 text-slate-400" />
            </button>

            {isRoleDropdownOpen && (
              <div className="absolute right-0 top-full z-20 mt-1 w-24 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                {(["Editor", "Viewer"] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setSelectedRole(role);
                      setIsRoleDropdownOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between px-2.5 py-1 text-left text-xs text-slate-700 hover:bg-slate-50 cursor-pointer",
                      selectedRole === role && "font-bold text-studio-accent"
                    )}
                  >
                    <span>{role}</span>
                    {selectedRole === role && <Check className="size-3 text-studio-accent" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Send Invite Button (#452:2415) */}
          <button
            type="submit"
            className="flex h-[29px] items-center justify-center rounded-lg bg-studio-accent px-3 text-[11px] font-bold text-white shadow-2xs transition-colors hover:bg-studio-accent-hover active:scale-95 cursor-pointer shrink-0"
          >
            Send Invite
          </button>
        </form>

        {/* 3. Collaborator List Section (#452:2417) */}
        <div className="pt-4 space-y-2.5">
          <h3 className="text-xs font-bold leading-4 text-slate-900">
            People with access ({collaborators.length})
          </h3>

          <div className="space-y-2.5">
            {collaborators.map((person) => (
              <div
                key={person.id}
                className="flex items-center justify-between gap-2"
              >
                {/* Member Identity (Avatar + Name + Email) */}
                <div className="flex items-center gap-2 min-w-0">
                  {/* Avatar */}
                  <div
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold shadow-2xs",
                      person.avatarBg,
                      person.avatarTextColor,
                    )}
                  >
                    {person.initials}
                  </div>

                  <div className="flex flex-col min-w-0 leading-tight">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {person.name}
                      {person.isOwner && (
                        <span className="font-normal text-slate-400"> (Owner)</span>
                      )}
                    </span>
                    <span className="text-[11px] text-slate-400 truncate">
                      {person.email}
                    </span>
                  </div>
                </div>

                {/* Member Role / Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {person.isOwner ? (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      Owner
                    </span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {/* Role Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMemberDropdownId(
                              openMemberDropdownId === person.id ? null : person.id,
                            )
                          }
                          className="flex h-[23px] items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                        >
                          <span>{person.role}</span>
                          <ChevronDown className="size-3 text-slate-400" />
                        </button>

                        {openMemberDropdownId === person.id && (
                          <div className="absolute right-0 top-full z-20 mt-1 w-24 rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                            {(["Editor", "Viewer"] as const).map((r) => (
                              <button
                                key={r}
                                type="button"
                                onClick={() => handleRoleChange(person.id, r)}
                                className={cn(
                                  "flex w-full items-center justify-between px-2.5 py-1 text-left text-xs text-slate-700 hover:bg-slate-50 cursor-pointer",
                                  person.role === r && "font-bold text-studio-accent"
                                )}
                              >
                                <span>{r}</span>
                                {person.role === r && <Check className="size-3 text-studio-accent" />}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        type="button"
                        onClick={() => handleRemove(person.id, person.name)}
                        className="flex size-6 items-center justify-center rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500 cursor-pointer"
                        title={`Remove ${person.name}`}
                        aria-label={`Remove ${person.name}`}
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 4. Footer Quick Action: Copy Invite Link */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 font-medium text-studio-accent hover:text-studio-accent-hover transition-colors cursor-pointer"
          >
            {copiedLink ? <Check className="size-3.5 text-emerald-600" /> : <LinkIcon className="size-3.5" />}
            <span>{copiedLink ? "Link copied!" : "Copy invite link"}</span>
          </button>
          <span className="text-[10px] text-slate-400">Visual Demo · Local state only</span>
        </div>
      </div>
    </div>
  );
}

