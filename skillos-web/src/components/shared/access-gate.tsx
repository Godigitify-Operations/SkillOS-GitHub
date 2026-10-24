"use client";

import { useSession } from "@/lib/auth/use-session";
import { PermissionType, type MenuType } from "@/services/types/enums";

interface AccessGateProps {
  menu: MenuType;
  /** What the user must hold on `menu`. Defaults to viewing it. */
  permission?: PermissionType;
  /**
   * Rendered when the user does not pass. Defaults to a "no access" notice, which suits a whole page;
   * pass `null` to gate a single control so it simply is not drawn.
   */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Shows its children only to a user who holds `permission` on `menu`.
 *
 * Wrap the *page* rather than testing `can()` inside the component it renders: children are not
 * mounted for a user who fails the gate, so their queries never fire and their hooks never run.
 * (An early `return` after the hooks still lets every one of them execute first.) Nothing is drawn
 * while the permissions are still loading, so a signed-in admin never sees the "no access" notice
 * flash up before the answer arrives.
 *
 * Like every check in `lib/auth/permissions.ts` this hides UI, it does not enforce anything — the API
 * re-resolves permissions on every request.
 */
export function AccessGate({ menu, permission = PermissionType.View, fallback, children }: AccessGateProps) {
  const { can, isLoading } = useSession();

  if (isLoading) return null;
  if (can(menu, permission)) return <>{children}</>;
  if (fallback !== undefined) return <>{fallback}</>;
  return <p role="alert" className="p-6">You do not have access to this page.</p>;
}
