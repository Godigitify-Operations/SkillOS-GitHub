import { redirect } from "next/navigation";

interface RegisterPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const params = await searchParams;
  const urlParams = new URLSearchParams();
  urlParams.set("mode", "signup");

  for (const [key, value] of Object.entries(params)) {
    if (key !== "mode" && typeof value === "string") {
      urlParams.set(key, value);
    }
  }

  redirect(`/auth?${urlParams.toString()}`);
}
