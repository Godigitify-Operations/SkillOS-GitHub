import { toast } from "sonner";

/**
 * Says "not built yet" honestly instead of pretending.
 *
 * The alternative — pointing a link at a route that doesn't exist — gives the user a 404, which
 * reads as a broken app rather than an unfinished one. A control that is in the design but has no
 * screen behind it routes here, so the gap is visible to whoever clicks instead of buried in a
 * comment.
 *
 * Delete a call to this the moment its screen or endpoint lands.
 */
export function comingSoon(what: string, description = "It's on the way."): void {
  toast.info(`${what} isn't available yet.`, { description });
}
