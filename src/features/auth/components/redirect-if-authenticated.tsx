import "server-only";

import { redirect } from "next/navigation";
import { getServerSession } from "@/lib/auth";

/**
 * Server-side guard for the auth pages.
 *
 * The proxy can only see whether a session cookie exists, which is not proof of
 * a valid session. This component performs the real, DB-backed check and only
 * redirects authenticated users away from /login and /register.
 *
 * Render it inside a <Suspense> boundary because it reads runtime data
 * (cookies) in a Cache Components route.
 */
export async function RedirectIfAuthenticated() {
  // If the session lookup fails (e.g. a database hiccup), let the auth page
  // render so the user is never locked out of signing in.
  const session = await getServerSession().catch(() => null);

  if (session) {
    redirect("/chat");
  }

  return null;
}
