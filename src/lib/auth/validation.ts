import { z } from "zod";
import type { AccountRole } from "@/generated/prisma/client";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email address.");

export const passwordHint =
  "Use at least 6 characters, including an uppercase letter, a lowercase letter, and a special character.";

export const newPasswordSchema = z
  .string()
  .min(6, "Use at least 6 characters.")
  .max(128, "Use no more than 128 characters.")
  .regex(/\p{Lu}/u, "Include an uppercase letter.")
  .regex(/\p{Ll}/u, "Include a lowercase letter.")
  .regex(/[\p{P}\p{S}]/u, "Include a special character.");

export const roleLabels = {
  STUDENT: "Student",
  STAFF: "Staff",
  ADMIN: "Registry Administrator",
} as const satisfies Record<AccountRole, string>;

export const invitationSchema = z
  .string()
  .regex(/^[a-f0-9]{64}$/, "This sign-up link is invalid.");

export const loginSchema = z.object({
  // Only signups redeem invitations; the field is shared so both forms share one shape.
  invite: invitationSchema.optional(),
  email: emailSchema,
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(128, "Use no more than 128 characters."),
  confirmation: z.string().optional(),
  role: z
    .enum(["STUDENT", "STAFF", "ADMIN"], { error: "Choose an account role." })
    .optional(),
});

export const signupSchema = loginSchema
  .extend({ password: newPasswordSchema })
  .refine(
    (values) =>
      values.invite || values.role === "STAFF" || values.role === "ADMIN",
    {
      path: ["role"],
      message: "Student accounts need a sign-up link from Registry staff.",
    },
  )
  .refine((values) => values.password === values.confirmation, {
    path: ["confirmation"],
    message: "Passwords do not match.",
  });
