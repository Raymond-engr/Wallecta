import { z } from "zod";

export const loginSchema = z.object({
  // The Figma login frame includes a "Name" field. It is not required to sign in,
  // so it stays optional until design confirms its purpose.
  name: z.string().trim().max(80, "Name is too long").optional(),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address")
    .pipe(z.email("Enter a valid email address")),
  password: z
    .string()
    .min(1, "Enter your password")
    .min(8, "Password must be at least 8 characters"),
  terms: z.literal(true, { error: "Accept the Terms & Privacy to continue" }),
});

export type LoginPayload = Pick<z.infer<typeof loginSchema>, "email" | "password">;
