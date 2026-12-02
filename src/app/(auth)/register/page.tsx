import { Suspense } from "react";
import { RegisterForm } from "@/features/auth/components/register-form";
import { RedirectIfAuthenticated } from "@/features/auth/components/redirect-if-authenticated";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[460px] w-full max-w-md animate-pulse rounded-xl border bg-card" />
      }
    >
      <RedirectIfAuthenticated />
      <RegisterForm />
    </Suspense>
  );
}
