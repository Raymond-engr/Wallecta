import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginArt } from "@/components/auth/login-art";
import { LoginForm } from "@/components/auth/login-form";

export const metadata: Metadata = {
  title: "Login",
  description: "Log in to your Wallecta account.",
};

export default function LoginPage() {
  return (
    <AuthShell art={<LoginArt />}>
      <LoginForm />
    </AuthShell>
  );
}
