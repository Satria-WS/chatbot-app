"use server";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import type { AuthRedirectData } from "@/features/auth/types/auth.types";
import type { ActionResponse } from "@/types/action-response";

export async function logoutAction(): Promise<ActionResponse<AuthRedirectData>> {
  try {
    await auth.api.signOut({
      headers: await headers(),
    });

    return {
      success: true,
      message: "Signed out successfully.",
      data: { redirectTo: "/login" },
    };
  } catch {
    return {
      success: false,
      message: "Unable to sign out. Please try again.",
    };
  }
}
