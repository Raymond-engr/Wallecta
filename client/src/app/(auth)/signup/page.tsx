import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupArt } from "@/components/auth/signup-art";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Wallecta account.",
};

export default function SignupPage() {
  return (
    <AuthShell art={<SignupArt />}>
      <SignupForm />
    </AuthShell>
  );
}
