import { Suspense } from "react";
import { LoginForm } from "@/features/auth/components/login-form";

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="h-[360px] w-full max-w-md animate-pulse rounded-xl border bg-card" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
