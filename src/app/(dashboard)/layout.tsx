import { Suspense } from "react";
import { Navbar } from "@/components/shared/navbar";
import { logoutAction } from "@/features/auth/actions/logout";
import { requireSession } from "@/lib/auth";

async function DashboardNavbar() {
  const session = await requireSession();

  return (
    <Navbar
      userName={session.user.name}
      userEmail={session.user.email}
      onSignOut={logoutAction}
    />
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Suspense
        fallback={
          <div className="h-14 border-b bg-background/90 animate-pulse" />
        }
      >
        <DashboardNavbar />
      </Suspense>

      <div className="flex flex-1 flex-col min-h-0">
        <Suspense
          fallback={
            <div className="flex flex-1 items-center justify-center p-8">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          }
        >
          {children}
        </Suspense>
      </div>
    </div>
  );
}
