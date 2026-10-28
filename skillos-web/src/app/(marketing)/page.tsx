import { redirect } from "next/navigation";

/**
 * Root `/` route — redirects directly to `/auth` so the unified authentication page
 * is presented immediately when opening the application.
 */
export default function RootPage() {
  redirect("/auth");
}
