import { characterById, DEFAULT_CHARACTER_ID } from "@/lib/journey";
import { cn } from "@/lib/utils";

function Feet() {
  return (
    <>
      <g className="vq-runner-leg vq-runner-leg--back" style={{ transformOrigin: "51px 122px" }}>
        <ellipse cx="48" cy="128" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
      <g className="vq-runner-leg vq-runner-leg--front" style={{ transformOrigin: "69px 122px" }}>
        <ellipse cx="72" cy="128" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
    </>
  );
}

function Pebble() {
  return (
    <g className="vq-runner-core">
      <ellipse cx="60" cy="44" rx="23" ry="22" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M42 72C36 84 35 108 40 121H80C85 106 84 84 78 72Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M45 76C54 82 66 82 75 76L78 85C67 92 53 92 42 85Z" fill="var(--vq-runner-accent)" />
      <Feet />
    </g>
  );
}

function Wedge() {
  return (
    <g className="vq-runner-core">
      <path d="M40 23L94 56L44 62Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M46 62C40 82 42 108 50 124H79C86 104 84 80 78 62Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M48 69L82 73L80 81L46 77Z" fill="var(--vq-runner-accent)" />
      <g className="vq-runner-leg vq-runner-leg--back" style={{ transformOrigin: "53px 124px" }}>
        <ellipse cx="49" cy="129" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
      <g className="vq-runner-leg vq-runner-leg--front" style={{ transformOrigin: "72px 124px" }}>
        <ellipse cx="75" cy="129" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
    </g>
  );
}

function Stack() {
  return (
    <g className="vq-runner-core">
      <ellipse cx="60" cy="37" rx="23" ry="17" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <ellipse cx="60" cy="91" rx="36" ry="35" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M29 84C42 74 78 74 91 84L88 94C72 85 48 85 32 94Z" fill="var(--vq-runner-accent)" opacity=".9" />
      <Feet />
    </g>
  );
}

function Pillar() {
  return (
    <g className="vq-runner-core">
      <path d="M42 20L87 46L44 53Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M47 53H78L85 124H40Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M45 61L82 65L80 73L43 69Z" fill="var(--vq-runner-accent)" />
      <Feet />
    </g>
  );
}

function Scout() {
  return (
    <g className="vq-runner-core">
      <circle cx="60" cy="30" r="17" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M47 50C41 64 41 84 45 101H75C79 84 79 64 73 50Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M45 54C54 60 66 60 75 54L76 63C65 69 55 69 44 63Z" fill="var(--vq-runner-accent)" />
      <path className="vq-runner-arm vq-runner-arm--back" d="M46 66C38 74 34 84 36 92" fill="none" stroke="var(--vq-runner-body)" strokeWidth="10" strokeLinecap="round" style={{ transformOrigin: "47px 64px" }} />
      <path className="vq-runner-arm vq-runner-arm--front" d="M74 66C82 73 86 82 84 90" fill="none" stroke="var(--vq-runner-body)" strokeWidth="10" strokeLinecap="round" style={{ transformOrigin: "73px 64px" }} />
      <g className="vq-runner-leg vq-runner-leg--back" style={{ transformOrigin: "51px 101px" }}>
        <path d="M51 101L47 126" fill="none" stroke="var(--vq-runner-body)" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="46" cy="130" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
      <g className="vq-runner-leg vq-runner-leg--front" style={{ transformOrigin: "69px 101px" }}>
        <path d="M69 101L73 126" fill="none" stroke="var(--vq-runner-body)" strokeWidth="11" strokeLinecap="round" />
        <ellipse cx="74" cy="130" rx="11" ry="5" fill="var(--vq-runner-accent)" />
      </g>
    </g>
  );
}

function Totem() {
  return (
    <g className="vq-runner-core">
      <ellipse cx="60" cy="29" rx="19" ry="14" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" />
      <path d="M40 45H81L78 111H43Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M40 54L81 58L80 66L39 62Z" fill="var(--vq-runner-accent)" />
      <path d="M43 111H78L88 128H34Z" fill="var(--vq-runner-body)" stroke="var(--vq-runner-rim)" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M41 126H87" stroke="var(--vq-runner-accent)" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

const SHAPES = {
  pebble: Pebble,
  wedge: Wedge,
  stack: Stack,
  pillar: Pillar,
  scout: Scout,
  totem: Totem,
};

export default function ShapeRunner({
  characterId = DEFAULT_CHARACTER_ID,
  running = false,
  celebrating = false,
  className,
  label,
}) {
  const character = characterById(characterId);
  const Shape = SHAPES[character.id] ?? Pebble;

  return (
    <svg
      viewBox="0 0 120 150"
      className={cn("vq-runner", running && "is-running", celebrating && "is-celebrating", className)}
      style={{
        "--vq-runner-body": character.body,
        "--vq-runner-rim": character.rim,
        "--vq-runner-accent": character.accent,
      }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse cx="60" cy="139" rx="29" ry="5" fill="#000" opacity=".35" />
      <ellipse cx="60" cy="134" rx="38" ry="10" fill="var(--vq-runner-accent)" opacity=".07" />
      <Shape />
      <g className="vq-runner-speed" stroke="var(--vq-runner-accent)" strokeWidth="2" strokeLinecap="round" opacity="0">
        <path d="M24 80H40" />
        <path d="M18 94H34" />
        <path d="M28 108H42" />
      </g>
    </svg>
  );
}