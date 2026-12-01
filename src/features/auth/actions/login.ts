"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { loginSchema } from "@/features/auth/schemas/auth-schema";
import type { AuthRedirectData } from "@/features/auth/types/auth.types";
import type { ActionResponse } from "@/types/action-response";

export async function loginAction(
  input: unknown
): Promise<ActionResponse<AuthRedirectData>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please check your credentials and try again.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    await auth.api.signInEmail({
      body: {
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });

    return {
      success: true,
      message: "Signed in successfully.",
      data: { redirectTo: "/chat" },
    };
  } catch (error) {
    if (error instanceof APIError) {
      return {
        success: false,
        message: error.message || "Invalid email or password.",
      };
    }

    return {
      success: false,
      message: "Unable to sign in right now. Please try again.",
    };
  }
}
