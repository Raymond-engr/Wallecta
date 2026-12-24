"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, KeyRound, LockKeyhole, LogOut, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { normaliseApiError } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import { useLogoutMutation } from "@/store/api/authApi";
import { panel } from "./styles";

type QuickActionItem = {
  title: string;
  text: string;
  icon: LucideIcon;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
};

export function QuickActions() {
  const router = useRouter();
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      toast.success("Signed out");
    } catch (err) {
      toast.error(normaliseApiError(err).message);
    } finally {
      router.push("/login");
    }
  };

  const actions: QuickActionItem[] = [
    {
      title: "Transaction PIN",
      text: "Set or update your 4-digit PIN",
      icon: KeyRound,
      href: "/settings?section=security",
    },
    {
      title: "Change Password",
      text: "Update your account password",
      icon: LockKeyhole,
      href: "/settings?section=security#change-password",
    },
    {
      title: "Saved Beneficiaries",
      text: "Manage phones, meters, and banks",
      icon: Bookmark,
      href: "/settings?section=beneficiaries",
    },
    {
      title: isLoggingOut ? "Signing Out..." : "Log Out",
      text: "Sign out of this device",
      icon: LogOut,
      onClick: handleLogout,
      danger: true,
    },
  ];

  return (
    <section
      aria-labelledby="settings-quick-actions"
      className={cn(panel, "px-4 py-6 sm:px-6")}
    >
      <h2 id="settings-quick-actions" className="text-lg font-bold text-navy">
        Quick Actions
      </h2>
      <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {actions.map(({ title, text, icon: Icon, href, onClick, danger }) => {
          const content = (
            <>
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full",
                  danger ? "bg-danger/10 text-danger-strong" : "bg-brand/15 text-brand",
                )}
              >
                <Icon className="size-5" strokeWidth={1.6} aria-hidden />
              </span>
              <span className="min-w-0">
                <span
                  className={cn(
                    "block text-xs font-semibold leading-tight",
                    danger ? "text-danger-strong" : "text-navy",
                  )}
                >
                  {title}
                </span>
                <span className="mt-1 block text-xs leading-tight text-navy/70">{text}</span>
              </span>
            </>
          );

          const sharedClass =
            "flex min-h-[72px] w-full items-center gap-3.5 rounded-xl bg-surface px-3.5 py-2.5 text-left transition-colors hover:bg-brand/10";

          return (
            <li key={title}>
              {href ? (
                <Link href={href} className={sharedClass}>
                  {content}
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={onClick}
                  disabled={isLoggingOut}
                  className={cn(sharedClass, "disabled:opacity-60")}
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
