import { Award, Bell, Waves } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import { cn } from "@/lib/utils";

const SETTINGS = [
  {
    key: "notificationDot",
    icon: Bell,
    label: "Notification dot",
    description: "Show a dot on the bell when something needs attention.",
  },
  {
    key: "badgeAlerts",
    icon: Award,
    label: "Badge alerts",
    description: "Alert when you unlock a badge.",
  },
  {
    key: "reduceMotion",
    icon: Waves,
    label: "Reduce motion",
    description: "Limit animations across the app.",
  },
];

function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="grid size-11 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0A06]"
    >
      <span
        aria-hidden
        className={cn(
          "relative block h-[26px] w-11 rounded-full border p-[3px] transition-colors",
          checked
            ? "border-[#E9B84A]/60 bg-[#E9B84A]"
            : "border-white/10 bg-white/[0.07]"
        )}
      >
        <span
          className={cn(
            "block size-5 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform",
            checked
              ? "translate-x-[18px] bg-[#1B1205]"
              : "translate-x-0 bg-[#A69B87]"
          )}
        />
      </span>
    </button>
  );
}

export default function SettingsDialog({ open, onOpenChange }) {
  const { preferences, updatePreferences } = useApp();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={dialogShellClass}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock title="Settings" />
        <DialogDescription className="sr-only">
          Choose how VisionQuest looks and notifies you.
        </DialogDescription>

        <div className="relative mt-4">
          {SETTINGS.map(({ key, icon: Icon, label, description }, index) => {
            const checked = Boolean(preferences[key]);

            return (
              <div
                key={key}
                className={cn(
                  "flex items-center gap-3.5 px-6 py-4",
                  index > 0 && "border-t border-white/[0.06]"
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] text-[#D9B25E]">
                  <Icon className="size-4" strokeWidth={1.9} aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-[0.86rem] font-medium text-[#EDE2CE]">
                    {label}
                  </p>
                  <p className="mt-0.5 text-[0.72rem] leading-snug text-[#8F8574]">
                    {description}
                  </p>
                </div>

                <Toggle
                  checked={checked}
                  label={label}
                  onChange={(next) => updatePreferences({ [key]: next })}
                />
              </div>
            );
          })}
        </div>

        <div className="relative px-6 pb-6 pt-3">
          <DialogClose asChild>
            <button
              type="button"
              className="vq-gold-button h-12 w-full rounded-full text-[0.95rem] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0A06]"
            >
              Done
            </button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
}
