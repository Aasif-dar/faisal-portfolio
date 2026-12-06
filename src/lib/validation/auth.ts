import { z } from "zod";

export const PASSWORD_MIN = 12;

export const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).max(254),
  password: z.string().min(1, { error: "Enter your password." }).max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const accountSchema = z
  .object({
    name: z.string().trim().min(1, { error: "Enter your name." }).max(80),
    email: z.email({ error: "Enter a valid email address." }).max(254),
    currentPassword: z.string().max(200).optional().or(z.literal("")),
    newPassword: z
      .string()
      .max(200)
      .refine((v) => v === "" || v.length >= PASSWORD_MIN, {
        error: `Use at least ${PASSWORD_MIN} characters.`,
      })
      .optional(),
    confirmPassword: z.string().max(200).optional(),
  })
  .refine((v) => !v.newPassword || v.newPassword === v.confirmPassword, {
    error: "The passwords do not match.",
    path: ["confirmPassword"],
  });
export type AccountInput = z.infer<typeof accountSchema>;
