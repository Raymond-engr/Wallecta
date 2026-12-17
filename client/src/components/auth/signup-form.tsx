"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { z } from "zod";
import { AuthHeader } from "@/components/auth/auth-header";
import { OrDivider } from "@/components/auth/or-divider";
import { SocialAuthButtons } from "@/components/auth/social-auth-buttons";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { underlineLink } from "@/lib/styles";
import { signupSchema } from "@/lib/validations/auth";
import { getErrorMessage } from "@/services/api";
import { signup } from "@/services/auth";

type FieldName = "name" | "email" | "password" | "confirmPassword" | "terms";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = [
  "name",
  "email",
  "password",
  "confirmPassword",
  "terms",
];

export function SignupForm() {
  const [values, setValues] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) =>
      prev[name as FieldName] ? { ...prev, [name]: undefined } : prev,
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = signupSchema.safeParse({ ...values, terms });
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      setErrors({
        name: fieldErrors.name?.[0],
        email: fieldErrors.email?.[0],
        password: fieldErrors.password?.[0],
        confirmPassword: fieldErrors.confirmPassword?.[0],
        terms: fieldErrors.terms?.[0],
      });
      const firstInvalid = FIELD_ORDER.find((field) => fieldErrors[field]?.length);
      if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      const { name, email, password } = result.data;
      await signup({ name, email, password });
      toast.success("Account created. You can log in now.");
      // TODO: route to email verification / login once those frames exist.
    } catch (error) {
      toast.error(
        getErrorMessage(error, "We couldn’t create your account. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      {/* Figma 46:4084: heading at y=219 (login: 217), social row y=284, divider y=367 */}
      <AuthHeader title="Create an Account" titleClassName="mt-[66px]" />

      <div className="mt-[29px]">
        <SocialAuthButtons mode="signup" />
      </div>

      <OrDivider className="mt-[27px]" />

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
            <Label htmlFor="password">Password</Label>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="new-password"
              placeholder="min of 8 character req."
              value={values.password}
              onChange={handleChange}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
            />
            <FieldError id="password-error" message={errors.password} />
          </div>

          {/* Figma: Confirm Password label is 14px under the Password field (24px between the other fields). */}
          <div className="-mt-2.5 flex flex-col gap-0.5">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <PasswordInput
              id="confirmPassword"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="min of 8 character req."
              value={values.confirmPassword}
              onChange={handleChange}
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword ? "confirmPassword-error" : undefined
              }
            />
            <FieldError
              id="confirmPassword-error"
              message={errors.confirmPassword}
            />
          </div>
        </div>

        <div className="mt-[34px]">
          <div className="flex items-center gap-2">
            <Checkbox
              id="terms"
              name="terms"
              checked={terms}
              onCheckedChange={(checked) => {
                setTerms(checked === true);
                setErrors((prev) =>
                  prev.terms ? { ...prev, terms: undefined } : prev,
                );
              }}
              aria-invalid={Boolean(errors.terms)}
              aria-describedby={errors.terms ? "terms-error" : undefined}
            />
            <p className="text-base leading-4 text-foreground">
              <Label htmlFor="terms" className="text-foreground">
                I agree to
              </Label>{" "}
              {/* TODO: point at the real Terms & Privacy route. */}
              <Link href="/terms" className={underlineLink}>
                Terms &amp; Privacy.
              </Link>
            </p>
          </div>
          <FieldError id="terms-error" message={errors.terms} />
        </div>

        <Button
          type="submit"
          className="mt-8 w-full"
          disabled={submitting}
          aria-busy={submitting}
        >
          {submitting ? "Creating account…" : "Signup"}
        </Button>
      </form>

      <p className="mt-[22px] text-base leading-4 text-foreground">
        Already have account?{" "}
        <Link href="/login" className={`${underlineLink} text-brand`}>
          Login here.
        </Link>
      </p>
    </div>
  );
}
