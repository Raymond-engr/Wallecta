"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { AuthHeader } from "@/components/auth/auth-header";
import { OrDivider } from "@/components/auth/or-divider";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { underlineLink } from "@/lib/styles";
import { loginSchema } from "@/lib/validations/auth";
import { getErrorMessage } from "@/services/api";
import { login } from "@/services/auth";

type FieldName = "email" | "password";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ["email", "password"];

export function LoginForm() {
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function clearError(field: FieldName) {
    setErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    clearError(name as FieldName);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = loginSchema.safeParse(values);
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      setErrors({
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
      });
      const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field]?.length);
      if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await login({ email: result.data.email, password: result.data.password });
      toast.success("Welcome back to Wallecta");
      // TODO: router.push("/dashboard") once the dashboard frame is built.
    } catch (error) {
      toast.error(getErrorMessage(error, "We couldn’t sign you in. Check your details and try again."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      <AuthHeader title="Login to Your Account" />

      <div className="mt-[25px]">
        <SocialAuthButtons mode="login" />
      </div>

      <OrDivider className="mt-[33px]" />

      <form onSubmit={handleSubmit} noValidate className="mt-10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder="example@gmail.com"
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
            />
            <FieldError id="email-error" message={errors.email} />
          </div>

          <div className="flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-4">
              <Label htmlFor="password">Password</Label>
              {/* TODO: /forgot-password page arrives with its own Figma frame. */}
              <Link
                href="/forgot-password"
                className="text-base leading-4 text-brand hover:underline"
              >
                Forgot Password
              </Link>
            </div>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              placeholder="min of 8"
              value={values.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <FieldError id="password-error" message={errors.password} />
          </div>
        </div>

        <Button type="submit" className="mt-10 w-full" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Logging in…" : "Login"}
        </Button>
      </form>

      <p className="mt-[22px] text-base leading-4 text-foreground">
        Don’t Have an account?{" "}
        {/* TODO: /signup page arrives with its own Figma frame. */}
        <Link href="/signup" className={`${underlineLink} text-brand`}>
          Sign up
        </Link>
      </p>
    </div>
  );
}
