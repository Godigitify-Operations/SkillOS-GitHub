import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function CodeStudioRedirectPage() {
  redirect("/students/code-studio");
}

