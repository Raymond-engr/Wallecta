import { LockKeyhole, LogOut, Mail, Phone, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "./styles";

type Action = { title: string; text: string; icon: LucideIcon };

// TODO: each action opens its own flow; Log Out ends the session.
const actions: Action[] = [
  { title: "Change password", text: "Update your password", icon: LockKeyhole },
  { title: "Update phone number", text: "Add or change your number", icon: Phone },
  { title: "Update Email", text: "Change your email address", icon: Mail },
  { title: "Log Out", text: "Log out of your account", icon: LogOut },
];

/** Figma 40:1083 (680x320). Cells are 312x84. */
export function QuickActions() {
  return (
    <section aria-labelledby="settings-quick-actions" className={cn(panel, "min-h-[320px] px-4 pb-6 pt-[26.5px] sm:px-[22.5px]")}>
      <div className="flex h-[38px] items-center">
        <h2 id="settings-quick-actions" className="text-lg font-semibold leading-[18px] text-navy">Quick Actions</h2>
      </div>
      <ul className="mt-[15px] grid grid-cols-1 gap-2 sm:max-w-[632px] sm:grid-cols-2">
        {actions.map(({ title, text, icon: Icon }) => (
          <li key={title}>
            <button type="button" className="flex min-h-[84px] w-full items-center gap-[17px] rounded-lg border-[0.5px] border-brand/20 bg-canvas px-3 text-left text-navy transition-colors hover:bg-brand/5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand/20 text-brand">
                <Icon className="size-6" strokeWidth={1.5} aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold leading-[18px]">{title}</span>
                <span className="block text-[10px] leading-[normal]">{text}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
