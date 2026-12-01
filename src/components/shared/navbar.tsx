"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { FileText, LogOut, MessageSquare, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ActionResponse } from "@/types/action-response";

type NavbarProps = {
  userName: string;
  userEmail: string;
  onSignOut: () => Promise<ActionResponse<{ redirectTo: string }>>;
};

export function Navbar({ userName, userEmail, onSignOut }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleSignOut = () => {
    startTransition(async () => {
      const result = await onSignOut();
      if (!result.success) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
      router.push(result.data?.redirectTo || "/login");
      router.refresh();
    });
  };

  const navItems = [
    {
      href: "/chat",
      label: "RAG Chat",
      icon: MessageSquare,
      active: pathname === "/chat" || pathname.startsWith("/chat/"),
    },
    {
      href: "/documents",
      label: "Knowledge Base",
      icon: FileText,
      active: pathname === "/documents" || pathname.startsWith("/documents/"),
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/chat"
            className="flex items-center gap-2 font-semibold tracking-tight text-foreground"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Sparkles className="h-4 w-4" />
            </span>
            <span className="hidden sm:inline">DocuMind AI</span>
          </Link>

          <nav className="flex items-center gap-1" aria-label="Primary">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    item.active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="text-xs font-medium leading-none text-foreground">
              {userName}
            </p>
            <p className="mt-0.5 text-[11px] leading-none text-muted-foreground">
              {userEmail}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleSignOut}
            disabled={isPending}
          >
            <LogOut className="mr-1.5 h-3.5 w-3.5" />
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
