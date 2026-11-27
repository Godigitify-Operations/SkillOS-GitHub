import { AuthLayout } from "@/features/auth/components/auth-layout";
import { SignInSkeleton } from "@/features/auth/components/signin-skeleton";

export default function ForgotPasswordLoading() {
  return (
    <AuthLayout heroIllustration="/auth/reset-password-illustration.svg" mode="forgot">
      <SignInSkeleton variant="card" />
    </AuthLayout>
  );
}
