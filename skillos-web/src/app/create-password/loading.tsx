import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export default function CreatePasswordLoading() {
  return (
    <AuthLayout heroIllustration="/auth/reset-password-illustration.svg" mode="create-password">
      <SignInSkeleton variant="card" />
    </AuthLayout>
  );
}
