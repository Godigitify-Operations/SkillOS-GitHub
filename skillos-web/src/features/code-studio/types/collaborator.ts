export type CollaboratorRole = "Owner" | "Editor" | "Viewer";

export interface Collaborator {
  id: string;
  name: string;
  email: string;
  role: CollaboratorRole;
  initials: string;
  avatarBg: string;
  avatarTextColor: string;
  isOwner?: boolean;
}

