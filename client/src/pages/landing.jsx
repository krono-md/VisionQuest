import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import { Emblem, Wordmark } from "@/components/brand-mark";

/**
 * A faint compass dial used as a background watermark. It echoes the emblem
 * without competing with it: circles and ticks only, no fills.
 */
function DialBackdrop({ className = "" }) {
  return (
    <svg viewBox="0 0 800 800" fill="none" aria-hidden="true" className={className}>
      <g stroke="currentColor">
        <circle cx="400" cy="400" r="396" strokeOpacity="0.4" />
        <circle
          cx="400"
          cy="400"
          r="332"
          strokeOpacity="0.5"
          strokeDasharray="1 11"
          strokeLinecap="round"
        />
        <circle cx="400" cy="400" r="252" strokeOpacity="0.2" />
      </g>
    </svg>
  );
}

export default function Landing() {
  // Keep overscroll/browser chrome warm-dark while this page is mounted.
  useEffect(() => {
    const { body, documentElement } = document;
    const prevBody = body.style.backgroundColor;
    const prevScheme = documentElement.style.colorScheme;
    body.style.backgroundColor = "#0A0703";
    documentElement.style.colorScheme = "dark";
    return () => {
      body.style.backgroundColor = prevBody;
      documentElement.style.colorScheme = prevScheme;
    };
  }, []);

  return (
    <div
      className="vq-landing relative min-h-svh overflow-x-hidden bg-[#0A0703] text-[#F6EEDC]"
      style={{ colorScheme: "dark" }}
    >
      {/* Layered warmth: a top light, a faint floor bounce, a vignette, then grain. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, #100B06 0%, #0A0703 48%, #060402 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 108% 50% at 50% 17%, rgba(214,150,24,0.18) 0%, rgba(214,150,24,0.05) 50%, transparent 74%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 90% 36% at 50% 104%, rgba(214,150,24,0.09) 0%, transparent 72%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 95% 75% at 50% 40%, transparent 50%, rgba(0,0,0,0.42) 100%)",
          }}
        />

        <div className="absolute left-1/2 top-[17.7%] w-[min(210vw,60rem)] -translate-x-1/2 -translate-y-1/2 opacity-[0.1]">
          <DialBackdrop className="vq-dial-turn w-full text-[#E9B84A]" />
        </div>

        <div className="absolute inset-0 bg-noise opacity-[0.025]" />
      </div>

      <main className="relative z-10 mx-auto flex min-h-svh w-full max-w-md flex-col items-center px-6 pb-[clamp(2rem,7vh,4.5rem)] pt-[clamp(1.75rem,4.5vh,3rem)] text-center sm:max-w-lg">
        <div
          className="vq-emblem-in shrink-0"
          style={{
            width: "clamp(10rem, min(60vw, 29vh), 15rem)",
            height: "clamp(10rem, min(60vw, 29vh), 15rem)",
            animationDelay: "40ms",
          }}
        >
          <Emblem
            className="size-full drop-shadow-[0_0_34px_rgba(240,177,1,0.26)]"
            animated
            label="VisionQuest emblem"
          />
        </div>

        <h1
          className="vq-rise mt-[clamp(1.1rem,4vh,2.5rem)]"
          style={{ animationDelay: "120ms" }}
        >
          <Wordmark
            className="block text-[clamp(2.9rem,15.2vw,4.5rem)] leading-none"
            glow={false}
          />
        </h1>

        <p
          className="vq-rise mt-[clamp(1.5rem,4.8vh,2.75rem)] text-[clamp(1.25rem,5.8vw,1.65rem)] leading-[1.38] text-[#F3E9D4]"
          style={{ animationDelay: "200ms" }}
        >
          See the big picture.
          <br />
          <span className="text-gold-gradient">Conquer the day.</span>
        </p>

        <p
          className="vq-rise mt-3 max-w-[20rem] text-[0.8rem] leading-relaxed text-[#B3A078] sm:text-sm"
          style={{ animationDelay: "280ms" }}
        >
          Turn tasks, habits, and events into quests.
        </p>

        <div
          className="vq-rise mt-auto w-full pt-[clamp(1.5rem,4.5vh,3rem)]"
          style={{ animationDelay: "360ms" }}
        >
          <div
            aria-hidden
            className="mb-[clamp(1rem,2.5vh,1.5rem)] flex items-center justify-center gap-3 text-[#C69C3A]"
          >
            <span className="h-px w-9 bg-current opacity-40" />
            <span className="size-[5px] rotate-45 border border-current opacity-70" />
            <span className="h-px w-9 bg-current opacity-40" />
          </div>

          <Link
            to="/register"
            className="group mx-auto flex h-[clamp(3.2rem,6.8vh,3.6rem)] w-[75vw] max-w-[18.5rem] items-center justify-center gap-2 rounded-full border border-[#F2D27C]/15 bg-gradient-to-b from-[#A5811D] to-[#7A5808] text-[clamp(1.02rem,2.3vh,1.15rem)] font-semibold text-[#120D02] shadow-[inset_0_1px_0_rgba(255,244,205,0.26),0_18px_40px_-18px_rgba(214,150,24,0.5)] transition-all duration-300 hover:-translate-y-0.5 hover:from-[#B08A22] hover:to-[#856210] hover:shadow-[inset_0_1px_0_rgba(255,244,205,0.34),0_20px_46px_-16px_rgba(214,150,24,0.6)] active:translate-y-0 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
          >
            <span>Get Started</span>
            <ArrowRight
              aria-hidden="true"
              className="size-[1.05em] transition-transform duration-300 group-hover:translate-x-0.5 group-active:translate-x-1"
              strokeWidth={2.25}
            />
          </Link>

          <p className="mt-[clamp(0.85rem,2.2vh,1.25rem)] text-[0.8rem] text-[#9A8248] sm:text-sm">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-medium text-[#D9B65C] underline decoration-[#D9B65C]/30 underline-offset-4 transition-colors hover:text-[#EFCB74] hover:decoration-[#EFCB74]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
            >
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
