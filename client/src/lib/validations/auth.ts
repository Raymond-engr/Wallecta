import { z } from "zod";

const emailField = z
  .string()
  .trim()
  .min(1, "Enter your email address")
  .pipe(z.email("Enter a valid email address"));

export const loginSchema = z.object({
  email: emailField,
  password: z
    .string()
    .min(1, "Enter your password")
    .min(8, "Password must be at least 8 characters"),
});

export type LoginPayload = Pick<z.infer<typeof loginSchema>, "email" | "password">;

export const signupSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Enter your full name")
      .max(80, "Name is too long"),
    email: emailField,
    password: z
      .string()
      .min(1, "Create a password")
      .min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your password"),
    terms: z.literal(true, { error: "Accept the Terms & Privacy to continue" }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ["confirmPassword"],
    error: "Passwords don’t match",
  });

export type SignupPayload = Pick<
  z.infer<typeof signupSchema>,
  "name" | "email" | "password"
>;
