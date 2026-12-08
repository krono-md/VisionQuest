import { Link, useLocation, useNavigate } from "react-router-dom";
import { Compass, MoveLeft } from "lucide-react";

export default function NotFound() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (
    <main className="grid min-h-[100svh] place-items-center bg-[#080603] px-6 py-16 text-[#F7EFDD]">
      <div className="w-full max-w-md text-center">
        <div
          aria-hidden
          className="mx-auto grid size-16 place-items-center rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/10 text-[#E9B84A]"
        >
          <Compass className="size-7" strokeWidth={1.6} />
        </div>

        <p className="mt-6 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[#9A8F7B]">
          Error 404
        </p>
        <h1 className="mt-2 text-[2rem] font-semibold tracking-[-0.03em]">
          This path is off the map
        </h1>
        <p className="mt-3 text-[0.95rem] leading-relaxed text-[#9A8F7B]">
          Nothing lives at{" "}
          <code className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[0.85em] text-[#CFC2AA]">
            {pathname}
          </code>
          . It may have moved, or the link may be mistyped.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 px-5 text-[0.9rem] font-medium text-[#F7EFDD] transition-colors hover:border-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
          >
            <MoveLeft className="size-4" strokeWidth={2} />
            Go back
          </button>
          <Link
            to="/dashboard"
            className="inline-flex h-11 items-center justify-center rounded-full bg-[#E9B84A] px-5 text-[0.9rem] font-semibold text-[#1A1204] transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/60"
          >
            Return to dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
