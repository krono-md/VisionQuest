import { useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function AuthShell({ title, pageTitle, subtitle, children }) {
  const resolvedPageTitle = pageTitle ?? title;

  useEffect(() => {
    const { body, documentElement } = document;
    const prevBody = body.style.backgroundColor;
    const prevHtml = documentElement.style.backgroundColor;
    const prevScheme = documentElement.style.colorScheme;
    const prevTitle = document.title;

    body.style.backgroundColor = "#0A0703";
    documentElement.style.backgroundColor = "#0A0703";
    documentElement.style.colorScheme = "dark";
    document.title = `${resolvedPageTitle} · VisionQuest`;

    return () => {
      body.style.backgroundColor = prevBody;
      documentElement.style.backgroundColor = prevHtml;
      documentElement.style.colorScheme = prevScheme;
      document.title = prevTitle;
    };
  }, [resolvedPageTitle]);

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

      <main className="relative z-10 flex flex-1 items-center justify-center px-6 py-12 sm:py-20">
        <Link
          to="/"
          className="vq-rise-sm group absolute left-5 top-1 z-20 inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-[#9A8248] transition-colors hover:text-[#D9B65C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703] sm:left-8 sm:top-4"
          style={{ animationDelay: "20ms" }}
        >
          <ArrowLeft className="size-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
          Back
        </Link>

        <div className="w-full max-w-[24rem]">
          <header className="text-center">
            <h1
              className="vq-rise font-heading text-[clamp(2.75rem,12vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.045em] text-[#E8DDC8] text-balance"
              style={{ animationDelay: "40ms" }}
            >
              {title}
            </h1>
            {subtitle && (
              <p
                className="vq-rise mx-auto mt-4 max-w-[20rem] text-[0.95rem] leading-relaxed text-[#AFA189]"
                style={{ animationDelay: "110ms" }}
              >
                {subtitle}
              </p>
            )}
          </header>

          <div className="mt-11 sm:mt-12">{children}</div>
        </div>
      </main>
    </div>
  );
}
