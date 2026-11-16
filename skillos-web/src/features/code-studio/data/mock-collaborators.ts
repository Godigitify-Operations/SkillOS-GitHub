import type { Collaborator } from "@/features/code-studio/types/collaborator";

/**
 * Initial mock collaborators matching Figma Frame #452:2393 ("Invite Collaborators pop up")
 */
export const INITIAL_COLLABORATORS: Collaborator[] = [
  {
    id: "collab-1",
    name: "You",
    email: "aditya@techlearns.in",
    role: "Owner",
    initials: "AD",
    avatarBg: "bg-[#E2E8F0]",
    avatarTextColor: "text-[#475569]",
    isOwner: true,
  },
  {
    id: "collab-2",
    name: "Riya Sharma",
    email: "riya@techlearns.in",
    role: "Editor",
    initials: "RS",
    avatarBg: "bg-[#F3E8FF]",
    avatarTextColor: "text-[#4338CA]",
  },
  {
    id: "collab-3",
    name: "Karan Mehta",
    email: "karan@techlearns.in",
    role: "Viewer",
    initials: "KM",
    avatarBg: "bg-[#DBEAFE]",
    avatarTextColor: "text-[#1D4ED8]",
  },
];

