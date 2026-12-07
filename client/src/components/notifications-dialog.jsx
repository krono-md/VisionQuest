import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlarmClock,
  CalendarClock,
  CalendarDays,
  Check,
  ChevronRight,
  ListTodo,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { cn } from "@/lib/utils";

const KINDS = {
  overdue: {
    Icon: AlarmClock,
    tone: "border-[#E9A28C]/30 bg-[#E9A28C]/[0.07] text-[#E9A28C]",
  },
  today: {
    Icon: ListTodo,
    tone: "border-[#E9B84A]/30 bg-[#E9B84A]/10 text-[#E9C46A]",
  },
  event: {
    Icon: CalendarDays,
    tone: "border-white/[0.09] bg-white/[0.035] text-[#D6C9B2]",
  },
  "due-soon": {
    Icon: CalendarClock,
    tone: "border-[#C9A85B]/25 bg-[#C9A85B]/[0.07] text-[#C9A85B]",
  },
};

export default function NotificationsDialog({
  open,
  onOpenChange,
  notifications,
  returnFocusRef,
}) {
  const navigate = useNavigate();
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      return;
    }
    if (!wasOpenRef.current) return;
    wasOpenRef.current = false;

    const trigger = returnFocusRef?.current;
    if (!trigger?.isConnected) return;
    const frame = requestAnimationFrame(() =>
      trigger.focus({ preventScroll: true })
    );
    return () => cancelAnimationFrame(frame);
  }, [open, returnFocusRef]);

  function openItem(to) {
    onOpenChange(false);
    navigate(to);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(dialogShellClass, "overflow-hidden")}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock title="Notifications" />
        <DialogDescription className="sr-only">
          Quests and events that need your attention.
        </DialogDescription>

        <div className="relative mt-2 max-h-[min(62vh,25rem)] overflow-y-auto overscroll-contain px-2 pb-3">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center px-4 pb-3 pt-7 text-center">
              <span className="relative grid size-12 place-items-center rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/[0.06] text-[#E9C46A]">
                <Check className="size-[22px]" strokeWidth={2} aria-hidden />
                <span
                  aria-hidden
                  className="absolute -bottom-[3px] left-1/2 size-[5px] -translate-x-1/2 rotate-45 border border-[#C69C3A]/70 bg-[#0E0A06]"
                />
              </span>
              <p className="mt-3 text-[0.95rem] font-medium tracking-[-0.01em] text-[#E5DAC6]">
                All clear
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {notifications.map((item) => {
                const kind = KINDS[item.kind] ?? KINDS.today;
                const Icon = kind.Icon;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openItem(item.to)}
                    className="group flex w-full items-start gap-3 rounded-2xl px-3 py-3.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border",
                        kind.tone
                      )}
                    >
                      <Icon
                        className="size-[15px]"
                        strokeWidth={1.9}
                        aria-hidden
                      />
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block text-[0.88rem] font-semibold leading-snug tracking-[-0.01em] text-[#F2E9D7]">
                        {item.title}
                      </span>
                      <span className="mt-1 block text-[0.73rem] leading-relaxed text-[#8F8574]">
                        {item.detail}
                      </span>
                    </span>

                    <span className="flex shrink-0 flex-col items-end gap-2 pl-1 pt-0.5">
                      <span className="whitespace-nowrap text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#A98F5E]">
                        {item.meta}
                      </span>
                      <ChevronRight
                        className="size-3.5 text-[#6F6554] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#C9A85B]"
                        strokeWidth={2}
                        aria-hidden
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
