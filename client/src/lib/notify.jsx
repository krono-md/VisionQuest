import { Check } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";

const TONES = {
  gold: "border-[#E9B84A]/35 bg-[#E9B84A]/10 text-[#E9C46A]",
  neutral: "border-white/[0.09] bg-white/[0.04] text-[#CFC2AC]",
  danger: "border-[#E7A08E]/30 bg-[#E7A08E]/[0.08] text-[#E7A08E]",
};

export function notify({
  title,
  description,
  icon: Icon = Check,
  tone = "gold",
  duration = 3400,
}) {
  return toast.custom(
    () => (
      <div className="flex w-full items-start gap-3 rounded-2xl border border-[#E9B84A]/20 bg-[linear-gradient(180deg,rgba(233,184,74,0.055),rgba(14,10,6,0.97)_38%)] px-3.5 py-3 shadow-[0_18px_45px_-18px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,244,205,0.06)] backdrop-blur-xl">
        <span
          className={cn(
            "mt-px grid size-8 shrink-0 place-items-center rounded-full border",
            TONES[tone] ?? TONES.gold
          )}
        >
          <Icon className="size-[15px]" strokeWidth={2} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[0.82rem] font-semibold leading-snug tracking-[-0.005em] text-[#F4EAD8]">
            {title}
          </p>
          {description && (
            <p className="mt-0.5 line-clamp-2 text-[0.72rem] leading-relaxed text-[#978C79]">
              {description}
            </p>
          )}
        </div>
      </div>
    ),
    { duration }
  );
}
