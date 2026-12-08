import { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MoveLeft } from "lucide-react";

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

export default function NotFound() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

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
        <div className="absolute left-1/2 top-1/2 w-[min(210vw,60rem)] -translate-x-1/2 -translate-y-1/2 opacity-[0.1]">
          <DialBackdrop className="vq-dial-turn w-full text-[#E9B84A]" />
        </div>
        <div className="absolute inset-0 bg-noise opacity-[0.025]" />
      </div>

      <main className="relative z-10 grid min-h-svh place-items-center px-6 py-16">
        <div className="w-full max-w-md text-center">
          <p
            className="vq-rise text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[#9A8248]"
            style={{ animationDelay: "40ms" }}
          >
            Error 404
          </p>
          <h1
            className="vq-rise mt-3 text-[2rem] font-semibold tracking-[-0.03em] text-[#F3E9D4]"
            style={{ animationDelay: "120ms" }}
          >
            This path is{" "}
            <span className="text-gold-gradient">off the map</span>
          </h1>
          <p
            className="vq-rise mt-3 text-[0.95rem] leading-relaxed text-[#B3A078]"
            style={{ animationDelay: "200ms" }}
          >
            Nothing lives at{" "}
            <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.85em] text-[#E8DDC8]">
              {pathname}
            </code>
            . It may have moved, or the link may be mistyped.
          </p>

          <div
            aria-hidden
            className="vq-rise mt-6 flex items-center justify-center gap-3 text-[#C69C3A]"
            style={{ animationDelay: "260ms" }}
          >
            <span className="h-px w-9 bg-current opacity-40" />
            <span className="size-[5px] rotate-45 border border-current opacity-70" />
            <span className="h-px w-9 bg-current opacity-40" />
          </div>

          <div
            className="vq-rise mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center"
            style={{ animationDelay: "320ms" }}
          >
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/10 px-5 text-[0.9rem] font-medium text-[#F6EEDC] transition-colors hover:border-[#E9B84A]/50 hover:bg-[#E9B84A]/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
            >
              Go back
            </button>
            <Link
              to="/dashboard"
              className="vq-gold-button inline-flex h-11 items-center justify-center rounded-full px-5 text-[0.9rem] font-semibold"
            >
              Return to dashboard
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
