"use client";

import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { PersonalInfo } from "./personal-info";
import { panel } from "./styles";

const tabs = [
  { id: "personal", label: "Personal Information" },
  { id: "security", label: "Security" },
  { id: "activity", label: "Activity" },
] as const;

type TabId = (typeof tabs)[number]["id"];

/** Figma 37:782, 37:819 to 37:822 (tabs) and 37:783 (panel). Only Personal Information is designed. */
export function ProfileTabs() {
  const [active, setActive] = useState<TabId>("personal");
  const buttons = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({});

  const onKeyDown = (event: React.KeyboardEvent, index: number) => {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (index === last ? 0 : index + 1)
      : event.key === "ArrowLeft" ? (index === 0 ? last : index - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : -1;
    if (next < 0) return;
    event.preventDefault();
    setActive(tabs[next].id);
    buttons.current[tabs[next].id]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Profile sections" className="relative z-10 flex gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map(({ id, label }, index) => {
          const selected = active === id;
          return (
            <button
              key={id}
              ref={(el) => { buttons.current[id] = el; }}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={selected}
              aria-controls={`panel-${id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={cn(
                "relative h-[49px] shrink-0 whitespace-nowrap px-[29px] text-base font-semibold leading-4 transition-colors",
                selected ? "rounded-t-xl bg-brand/5 text-brand" : "text-navy hover:text-brand",
              )}
            >
              {label}
              {selected && <span aria-hidden className="absolute inset-x-[29px] -bottom-px h-0.5 bg-brand" />}
            </button>
          );
        })}
      </div>

      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} tabIndex={0} className={cn(panel, "flex min-h-[320px] flex-col")}>
        {active === "personal" ? (
          <PersonalInfo />
        ) : (
          // Not in the design: placeholder until the Security and Activity frames exist.
          <p className="p-8 text-sm text-navy/60">Coming soon.</p>
        )}
      </div>
    </div>
  );
}
