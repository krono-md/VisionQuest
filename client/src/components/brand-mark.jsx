import { useId } from "react";

/**
 * The VisionQuest emblem: a compass dial wrapped around an eye.
 * "See the big picture" (the eye) + "conquer the day" (the compass).
 *
 * Everything is drawn in SVG so it stays crisp at any size and inherits
 * the warm gold palette from the landing page.
 */
export function Emblem({ className = "", animated = true, label }) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, "");
  const gold = `vq-gold-${uid}`;
  const iris = `vq-iris-${uid}`;
  const core = `vq-core-${uid}`;
  const glow = `vq-glow-${uid}`;

  // 72 minute-marks around the dial; every 6th is a longer cardinal tick.
  const ticks = Array.from({ length: 72 }, (_, i) => i);

  return (
    <svg
      viewBox="0 0 240 240"
      fill="none"
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <linearGradient
          id={gold}
          x1="40"
          y1="24"
          x2="200"
          y2="216"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#FFF3C9" />
          <stop offset="0.36" stopColor="#F7CD52" />
          <stop offset="0.7" stopColor="#E3A008" />
          <stop offset="1" stopColor="#A96B00" />
        </linearGradient>

        <radialGradient id={iris} cx="0.5" cy="0.42" r="0.62">
          <stop stopColor="#FFEDB0" />
          <stop offset="0.48" stopColor="#F0B101" />
          <stop offset="1" stopColor="#8C5600" />
        </radialGradient>

        <radialGradient id={core} cx="0.5" cy="0.45" r="0.6">
          <stop stopColor="#2B1C02" />
          <stop offset="1" stopColor="#0A0602" />
        </radialGradient>

        <filter id={glow} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="2.6" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Compass dial */}
      <circle cx="120" cy="120" r="112" stroke={`url(#${gold})`} strokeOpacity="0.22" />
      <circle cx="120" cy="120" r="104" stroke={`url(#${gold})`} strokeOpacity="0.6" />
      <circle
        cx="120"
        cy="120"
        r="92"
        stroke={`url(#${gold})`}
        strokeOpacity="0.16"
        strokeDasharray="1.5 7"
        strokeLinecap="round"
      />

      {/* Minute marks */}
      <g stroke={`url(#${gold})`}>
        {ticks.map((i) => {
          const major = i % 6 === 0;
          return (
            <line
              key={i}
              x1="120"
              y1={major ? 16 : 19.5}
              x2="120"
              y2={major ? 27 : 24}
              strokeWidth={major ? 1.7 : 0.8}
              strokeOpacity={major ? 0.85 : 0.4}
              transform={`rotate(${(i / ticks.length) * 360} 120 120)`}
            />
          );
        })}
      </g>

      {/* Eye */}
      <g filter={`url(#${glow})`}>
        <path
          d="M34 120C56 85 87 68 120 68s64 17 86 52c-22 35-53 52-86 52s-64-17-86-52Z"
          stroke={`url(#${gold})`}
          strokeWidth="2.3"
          strokeLinejoin="round"
        />
        <path
          d="M50 120C69 93 94 80 120 80s51 13 70 40c-19 27-44 40-70 40s-51-13-70-40Z"
          stroke={`url(#${gold})`}
          strokeOpacity="0.32"
          strokeWidth="0.9"
        />
      </g>

      {/* Iris + compass rose */}
      <circle
        cx="120"
        cy="120"
        r="31"
        fill={`url(#${core})`}
        stroke={`url(#${gold})`}
        strokeWidth="1.4"
      />
      <circle
        cx="120"
        cy="120"
        r="25.5"
        stroke={`url(#${gold})`}
        strokeOpacity="0.28"
        strokeWidth="0.8"
      />

      <g
        className={animated ? "animate-spin-slow" : undefined}
        style={{ transformOrigin: "120px 120px", transformBox: "view-box" }}
      >
        <path
          d="M120 91 127 113 149 120 127 127 120 149 113 127 91 120 113 113Z"
          fill={`url(#${iris})`}
        />
        <path
          d="M120 101 124.5 115.5 139 120 124.5 124.5 120 139 115.5 124.5 101 120 115.5 115.5Z"
          fill="#150D00"
          fillOpacity="0.55"
        />
      </g>

      {/* Pupil */}
      <circle cx="120" cy="120" r="4.4" fill="#FFF3C9" />
      <circle cx="120" cy="120" r="1.9" fill="#241703" />

      {/* Eye corners */}
      <circle cx="34" cy="120" r="2" fill={`url(#${gold})`} />
      <circle cx="206" cy="120" r="2" fill={`url(#${gold})`} />

      {/* Glint along the upper lid */}
      <path
        d="M84 93C98 84 111 81 124 82"
        stroke="#FFF7DB"
        strokeOpacity="0.45"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Two-tone wordmark: "Vision" in champagne, "Quest" in deeper gold.
 * `tone="auto"` adapts to the app's light/dark theme instead of the
 * always-dark landing palette.
 */
export function Wordmark({ className = "", tone = "gold", glow = true }) {
  const auto = tone === "auto";

  return (
    <span
      className={`font-heading font-bold tracking-[-0.045em] ${className}`}
      style={auto || !glow ? undefined : { filter: "drop-shadow(0 0 22px rgba(240,177,1,0.22))" }}
    >
      <span className={auto ? "text-foreground" : "text-champagne-gradient"}>
        Vision
      </span>
      <span className={auto ? "text-amber-700 dark:text-primary" : "text-gold-gradient"}>
        Quest
      </span>
    </span>
  );
}
