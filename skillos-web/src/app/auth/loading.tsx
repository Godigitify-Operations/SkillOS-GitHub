import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export default function AuthLoading() {
  return (
    <AuthLayout>
      <SignInSkeleton />
    </AuthLayout>
  );
}
