import { redirect } from "next/navigation";

interface SignInPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function SignInPage({ searchParams }: SignInPageProps) {
  const params = await searchParams;
  const urlParams = new URLSearchParams();
  urlParams.set("mode", "signin");

  for (const [key, value] of Object.entries(params)) {
    if (key !== "mode" && typeof value === "string") {
      urlParams.set(key, value);
    }
  }

  redirect(`/auth?${urlParams.toString()}`);
}
