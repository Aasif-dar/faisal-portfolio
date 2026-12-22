import { z } from "zod";

/** The public contact form. Shared by the form (client) and the API (server). */
export const contactSchema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100, "Keep it under 100 characters."),
  email: z.string().trim().max(200, "That address is too long.").pipe(z.email("Please enter a valid email address.")),
  message: z
    .string()
    .trim()
    .min(10, "A few more words, please (10 characters at least).")
    .max(5000, "Keep it under 5,000 characters."),
  /** Honeypot: hidden from people, so only bots fill it in. */
  website: z.string().max(200).optional(),
});

export type ContactInput = z.infer<typeof contactSchema>;
