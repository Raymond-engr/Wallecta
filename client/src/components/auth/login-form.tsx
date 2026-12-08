"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loginSchema } from "@/lib/validations/auth";
import { getErrorMessage } from "@/services/api";
import { login } from "@/services/auth";

type FieldName = "name" | "email" | "password" | "terms";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ["name", "email", "password", "terms"];

const linkClass =
  "underline decoration-from-font [text-underline-position:from-font]";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-1.5 text-sm leading-4 text-destructive">
      {message}
    </p>
  );
}

export function LoginForm() {
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [terms, setTerms] = useState(false);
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

    const result = loginSchema.safeParse({ ...values, terms });
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      setErrors({
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        terms: fieldErrors.terms?.[0],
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
      <header className="flex flex-col items-center">
        <Link href="/" aria-label="Wallecta home">
          <Image
            src="/images/brand/wallecta-logo.svg"
            alt="Wallecta"
            width={121}
            height={42}
            preload
          />
        </Link>
        <h1 className="mt-16 text-center text-[28px]/9 font-semibold text-foreground sm:text-4xl/9">
          Login to Your Account
        </h1>
      </header>

      <div className="mt-[25px]">
        <SocialAuthButtons />
      </div>

      {/* Figma: 1px rules either side of "or", 7px gaps, starts 4px in from the form edge. */}
      <div
        role="separator"
        aria-label="or"
        className="mt-[33px] flex items-center gap-[7px] sm:ml-1"
      >
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
        <span aria-hidden="true" className="text-base text-ink-muted">
          or
        </span>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-10">
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              placeholder="Vivian Verem"
              value={values.name}
              onChange={handleChange}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? "name-error" : undefined}
            />
            <FieldError id="name-error" message={errors.name} />
          </div>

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

        <div className="mt-[54px]">
          <div className="flex items-center gap-2">
            <Checkbox
              id="terms"
              name="terms"
              checked={terms}
              onCheckedChange={(checked) => {
                setTerms(checked === true);
                clearError("terms");
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "terms-error" : undefined}
            />
            <p className="text-base leading-4 text-foreground">
              <Label htmlFor="terms" className="text-foreground">
                I agree to
              </Label>{" "}
              {/* TODO: point at the real Terms & Privacy route. */}
              <Link href="/terms" className={linkClass}>
                Terms &amp; Privacy.
              </Link>
            </p>
          </div>
          <FieldError id="terms-error" message={errors.terms} />
        </div>

        <Button type="submit" className="mt-11 w-full" disabled={submitting} aria-busy={submitting}>
          {submitting ? "Logging in…" : "Login"}
        </Button>
      </form>

      <p className="mt-[22px] text-base leading-4 text-foreground">
        Don’t Have an account?{" "}
        {/* TODO: /signup page arrives with its own Figma frame. */}
        <Link href="/signup" className={`${linkClass} text-brand`}>
          Sign up
        </Link>
      </p>
    </div>
  );
}
