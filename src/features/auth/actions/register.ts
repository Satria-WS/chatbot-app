"use server";

import { APIError } from "better-auth/api";
import { headers } from "next/headers";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { registerSchema } from "@/features/auth/schemas/auth-schema";
import type { AuthRedirectData } from "@/features/auth/types/auth.types";
import type { ActionResponse } from "@/types/action-response";

export async function registerAction(
  input: unknown
): Promise<ActionResponse<AuthRedirectData>> {
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: "Please fix the highlighted fields.",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    await auth.api.signUpEmail({
      body: {
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
      },
      headers: await headers(),
    });

    return {
      success: true,
      message: "Account created successfully.",
      data: { redirectTo: "/documents" },
    };
  } catch (error) {
    if (error instanceof APIError) {
      return {
        success: false,
        message: error.message || "Could not create your account.",
      };
    }

    return {
      success: false,
      message: "Unable to register right now. Please try again.",
    };
  }
}
