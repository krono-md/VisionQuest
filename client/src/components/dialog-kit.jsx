import { CircleAlert, X } from "lucide-react";

import {
  DialogClose,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const dialogShellClass =
  "max-w-[calc(100%-2rem)] gap-0 rounded-[1.75rem] border-[#E9B84A]/25 bg-[#0E0A06] p-0 text-[#F6EEDC] shadow-[0_50px_120px_-40px_rgba(0,0,0,0.95)] sm:max-w-[22.5rem]";

export const fieldInputClass =
  "h-12 w-full rounded-2xl border border-white/[0.08] bg-[#0B0804]/70 px-4 text-base text-[#F2E9D7] shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] outline-none transition-colors placeholder:text-[#8F8574] focus:border-[#E9B84A]/45 focus:bg-[#0B0804] focus:ring-2 focus:ring-[#E9B84A]/15";

export const fieldTextareaClass =
  "w-full resize-none rounded-2xl border border-white/[0.08] bg-[#0B0804]/70 px-4 py-3 text-base leading-relaxed text-[#F2E9D7] shadow-[inset_0_1px_0_rgba(255,244,205,0.04)] outline-none transition-colors placeholder:text-[#8F8574] focus:border-[#E9B84A]/45 focus:bg-[#0B0804] focus:ring-2 focus:ring-[#E9B84A]/15";

export function DialogBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.75rem]"
    >
      <div className="absolute -top-28 left-1/2 h-56 w-[135%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_center,rgba(214,150,24,0.18),transparent_70%)]" />
      <div className="absolute inset-0 bg-noise opacity-[0.015]" />
    </div>
  );
}

export function DialogHeaderBlock({ eyebrow, title, description }) {
  return (
    <div className="relative px-6 pt-6">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && (
            <p className="flex items-center gap-2 text-[0.625rem] font-semibold uppercase tracking-[0.3em] text-[#C6A45E]">
              <span aria-hidden className="size-[5px] rotate-45 bg-[#C6A45E]/80" />
              {eyebrow}
            </p>
          )}

          <DialogTitle
            className={cn(
              "font-heading text-[1.6rem] font-semibold leading-[1.05] tracking-[-0.035em] text-[#F7EFDD]",
              eyebrow ? "mt-2.5" : "mt-0"
            )}
          >
            {title}
          </DialogTitle>

          {description && (
            <DialogDescription className="mt-1.5 text-[0.82rem] leading-relaxed text-[#958A77]">
              {description}
            </DialogDescription>
          )}
        </div>

        <DialogClose asChild>
          <button
            type="button"
            className="-mr-1 -mt-0.5 grid size-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-[#A99D88] transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
          >
            <X className="size-[15px]" strokeWidth={2.2} />
            <span className="sr-only">Close</span>
          </button>
        </DialogClose>
      </div>

      <div aria-hidden className="mt-5 flex items-center gap-2.5 text-[#C69C3A]">
        <span className="h-px flex-1 bg-current opacity-25" />
        <span className="size-[5px] rotate-45 border border-current opacity-70" />
        <span className="h-px flex-1 bg-current opacity-25" />
      </div>
    </div>
  );
}

export const fieldLabelClass =
  "mb-2 flex items-baseline gap-1.5 text-[0.63rem] font-semibold uppercase tracking-[0.18em] text-[#8F8574]";

export function FieldLabel({ htmlFor, children, optional = false }) {
  const Tag = htmlFor ? "label" : "span";

  return (
    <Tag htmlFor={htmlFor} className={fieldLabelClass}>
      {children}
      {optional && (
        <span className="text-[0.6875rem] font-normal normal-case tracking-normal text-[#8F8574]">
          optional
        </span>
      )}
    </Tag>
  );
}

export function FormError({ id, children }) {
  if (!children) return null;

  return (
    <p
      id={id}
      role="alert"
      className="mt-2 flex items-center gap-2 rounded-xl border border-[#E9A28C]/25 bg-[#E9A28C]/[0.06] px-3 py-2 text-[0.78rem] text-[#E9A28C]"
    >
      <CircleAlert className="size-3.5 shrink-0" strokeWidth={2} />
      {children}
    </p>
  );
}

export function DialogActions({
  onCancel,
  submitLabel,
  submitType = "submit",
  onSubmit,
  tone = "gold",
  pending = false,
}) {
  return (
    <div className="flex items-center gap-2 pb-6 pt-1">
      <button
        type="button"
        onClick={onCancel}
        disabled={pending}
        className="h-12 shrink-0 rounded-full border border-white/10 px-5 text-[0.875rem] font-medium text-[#B9AD97] transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 disabled:cursor-not-allowed disabled:opacity-50"
      >
        Cancel
      </button>

      <button
        type={submitType}
        onClick={onSubmit}
        disabled={pending}
        aria-busy={pending || undefined}
        className={cn(
          "flex h-12 flex-1 items-center justify-center rounded-full text-[0.95rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0A06] disabled:cursor-wait disabled:opacity-70",
          tone === "danger"
            ? "border border-[#E9A28C]/30 bg-[#E9A28C]/10 text-[#E9A28C] hover:bg-[#E9A28C]/15 focus-visible:ring-[#E9A28C]/40"
            : "vq-gold-button focus-visible:ring-[#E4B94A]/60"
        )}
      >
        {submitLabel}
      </button>
    </div>
  );
}
