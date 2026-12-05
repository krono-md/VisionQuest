import { useEffect, useRef } from "react";
import { RotateCw } from "lucide-react";

import { Emblem } from "@/components/brand-mark";

export function AppErrorScreen({
  title = "Something went wrong",
  description = "VisionQuest hit an unexpected error. Your saved quests are still safe. Try again to reload this screen.",
  onRetry,
  retryLabel = "Try again",
}) {
  const headingRef = useRef(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div
      className="relative flex min-h-svh flex-col overflow-x-hidden bg-[#0A0703] text-[#F6EEDC]"
      style={{ colorScheme: "dark" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #0C0804 0%, #090603 55%, #050302 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 104% 54% at 50% 34%, rgba(214,150,24,0.13) 0%, rgba(214,150,24,0.035) 54%, transparent 74%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 95% 80% at 50% 45%, transparent 44%, rgba(0,0,0,0.5) 100%)",
          }}
        />
        <div className="absolute inset-0 bg-noise opacity-[0.02]" />
      </div>

      <main
        aria-labelledby="app-error-title"
        aria-describedby="app-error-description"
        className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 sm:py-20"
      >
        <div className="w-full max-w-sm text-center">
          <Emblem className="mx-auto size-20 sm:size-24" />
          <p className="mt-6 text-[0.6rem] font-semibold uppercase tracking-[0.32em] text-[#C6A45E]">
            VisionQuest
          </p>
          <h1
            ref={headingRef}
            id="app-error-title"
            tabIndex={-1}
            className="mt-3 font-heading text-[2rem] font-semibold leading-[1.05] tracking-[-0.04em] text-[#F7EFDD] outline-none sm:text-[2.2rem]"
          >
            {title}
          </h1>
          <p
            id="app-error-description"
            className="mt-4 text-[0.9rem] leading-relaxed text-[#A99D88]"
          >
            {description}
          </p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="vq-gold-button mt-7 inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[0.95rem] font-semibold"
            >
              <RotateCw className="size-4" aria-hidden />
              {retryLabel}
            </button>
          )}
          <p className="mt-5 text-[0.75rem] leading-relaxed text-[#8F8574]">
            If this keeps happening, reload the page.
          </p>
        </div>
      </main>
    </div>
  );
}
