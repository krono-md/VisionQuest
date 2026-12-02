import { characterById, DEFAULT_CHARACTER_ID } from "@/lib/journey";
import { cn } from "@/lib/utils";

const HIP_Y = 101;
const RIM = "var(--vq-runner-rim, #E9B84A)";

function roundedPolyD(pts) {
  const n = pts.length;
  let d = "";
  for (let i = 0; i < n; i += 1) {
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    const mx1 = (prev[0] + cur[0]) / 2;
    const my1 = (prev[1] + cur[1]) / 2;
    const mx2 = (cur[0] + next[0]) / 2;
    const my2 = (cur[1] + next[1]) / 2;
    d += i === 0 ? `M${mx1} ${my1}` : `L${mx1} ${my1}`;
    d += `Q${cur[0]} ${cur[1]} ${mx2} ${my2}`;
  }
  return `${d}Z`;
}

function Leg({ side = "front", x, y = HIP_Y, thigh = 15, shin = 14, width = 12.5, foot = 12 }) {
  const kneeY = y + thigh;
  const ankleY = kneeY + shin;
  const back = side === "back";
  const lower = Math.max(width - 2.5, 7);

  return (
    <g
      className={cn("vq-runner-leg", back ? "vq-runner-leg--back" : "vq-runner-leg--front")}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <path
        d={`M${x} ${y} L${x} ${kneeY}`}
        stroke="var(--vq-runner-body)"
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
      />
      <g className="vq-runner-shin" style={{ transformOrigin: `${x}px ${kneeY}px` }}>
        <path
          d={`M${x} ${kneeY} L${x} ${ankleY}`}
          stroke="var(--vq-runner-body)"
          strokeWidth={lower}
          strokeLinecap="round"
          fill="none"
        />
        <g
          className="vq-runner-foot"
          style={{ transformBox: "view-box", transformOrigin: `${x}px ${ankleY}px` }}
        >
          <path
            d={`M${x - 2} ${ankleY + 2} L${x + foot} ${ankleY + 2.5}`}
            stroke="var(--vq-runner-body)"
            strokeWidth={Math.max(width - 3, 6)}
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </g>
    </g>
  );
}

function Arm({ side = "front", x, y, upper = 15, lower = 13, width = 9 }) {
  const back = side === "back";
  const elbowY = y + upper;
  const handY = elbowY + lower;

  return (
    <g
      className={cn("vq-runner-arm", back ? "vq-runner-arm--back" : "vq-runner-arm--front")}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <path
        d={`M${x} ${y} L${x} ${elbowY}`}
        stroke="var(--vq-runner-body)"
        strokeWidth={width}
        strokeLinecap="round"
        fill="none"
      />
      <g className="vq-runner-forearm" style={{ transformOrigin: `${x}px ${elbowY}px` }}>
        <path
          d={`M${x} ${elbowY} L${x} ${handY}`}
          stroke="var(--vq-runner-body)"
          strokeWidth={Math.max(width - 1.5, 5)}
          strokeLinecap="round"
          fill="none"
        />
        <circle cx={x} cy={handY} r={width * 0.55} fill="var(--vq-runner-body)" />
      </g>
    </g>
  );
}

function Figure({
  head,
  torso,
  accent = null,
  hipX = 71,
  hipY = HIP_Y,
  shoulderX = 80,
  shoulderY = 63,
  thigh = 15,
  shin = 14,
  legWidth = 12.5,
  backFoot = 11,
  frontFoot = 13,
  armWidth = 9,
  armUpper = 15,
  armLower = 13,
}) {
  return (
    <g className="vq-runner-core">
      <Leg side="back" x={hipX - 6} y={hipY} thigh={thigh} shin={shin} width={legWidth - 1} foot={backFoot} />
      <g
        className="vq-runner-upper"
        style={{ transformBox: "view-box", transformOrigin: `${hipX}px ${hipY}px` }}
      >
        {torso}
        <Arm side="back" x={shoulderX - 7} y={shoulderY} upper={armUpper} lower={armLower} width={armWidth - 1} />
        <g className="vq-runner-head" style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}>
          {head}
          {accent}
        </g>
        <Arm side="front" x={shoulderX + 2} y={shoulderY} upper={armUpper} lower={armLower} width={armWidth} />
      </g>
      <Leg side="front" x={hipX + 5} y={hipY} thigh={thigh} shin={shin} width={legWidth} foot={frontFoot} />
    </g>
  );
}

function Pebble() {
  return (
    <Figure
      head={<circle cx="80" cy="41" r="18.5" fill="var(--vq-runner-body)" />}
      torso={<rect x="52" y="56" width="43" height="50" rx="20" fill="var(--vq-runner-body)" />}
    />
  );
}

function Wedge() {
  return (
    <Figure
      head={<path d={roundedPolyD([[70, 64], [70, 33], [102, 23], [84, 52]])} fill="var(--vq-runner-body)" />}
      torso={
        <rect
          x="54"
          y="55"
          width="38"
          height="48"
          rx="17"
          fill="var(--vq-runner-body)"
          transform="rotate(-3 73 79)"
        />
      }
      hipX={70}
      hipY={100}
      shoulderX={79}
      shoulderY={62}
      thigh={17}
      shin={15}
      legWidth={12.5}
      armWidth={9.5}
      backFoot={11}
      frontFoot={14}
      armUpper={16}
      armLower={14}
    />
  );
}

function Pillar() {
  return (
    <Figure
      head={
        <rect
          x="67"
          y="19"
          width="24"
          height="32"
          rx="9"
          fill="var(--vq-runner-body)"
          transform="rotate(2 79 35)"
        />
      }
      torso={<rect x="56" y="52" width="31" height="52" rx="13" fill="var(--vq-runner-body)" />}
      hipX={70}
      hipY={101}
      shoulderX={77}
      shoulderY={61}
      thigh={17}
      shin={15}
      legWidth={12}
      armWidth={9}
      backFoot={11}
      frontFoot={13}
      armUpper={16}
      armLower={14}
    />
  );
}

function Scout() {
  return (
    <Figure
      head={
        <g>
          <circle cx="81" cy="40" r="15.5" fill="var(--vq-runner-body)" />
          <path d={roundedPolyD([[85, 30], [97, 15], [89, 33]])} fill="var(--vq-runner-body)" />
        </g>
      }
      torso={
        <rect
          x="59"
          y="55"
          width="32"
          height="47"
          rx="15"
          fill="var(--vq-runner-body)"
          transform="rotate(-2 75 78.5)"
        />
      }
      hipX={71}
      hipY={99}
      shoulderX={79}
      shoulderY={61}
      thigh={16}
      shin={15}
      legWidth={11.5}
      armWidth={9}
      backFoot={10}
      frontFoot={13}
      armUpper={15.5}
      armLower={13.5}
    />
  );
}

function Stack() {
  return (
    <Figure
      head={<circle cx="78" cy="41" r="16.5" fill="var(--vq-runner-body)" />}
      torso={<circle cx="68" cy="85" r="26.5" fill="var(--vq-runner-body)" />}
      hipX={68}
      hipY={104}
      shoulderX={85}
      shoulderY={65}
      thigh={13}
      shin={12}
      legWidth={15}
      armWidth={10}
      backFoot={10}
      frontFoot={12}
      armUpper={14}
      armLower={12}
    />
  );
}

function Totem() {
  return (
    <Figure
      head={
        <g>
          <rect
            x="63"
            y="20"
            width="33"
            height="30"
            rx="8"
            fill="var(--vq-runner-body)"
            transform="rotate(-2 79.5 35)"
          />
          <rect
            x="66"
            y="31"
            width="27"
            height="7.5"
            rx="3.7"
            fill={RIM}
            transform="rotate(-2 79.5 34.75)"
          />
        </g>
      }
      torso={<rect x="51" y="52" width="43" height="53" rx="15" fill="var(--vq-runner-body)" />}
      hipX={68}
      hipY={101}
      shoulderX={83}
      shoulderY={62}
      thigh={15}
      shin={14}
      legWidth={17}
      armWidth={11.5}
      backFoot={12}
      frontFoot={15}
      armUpper={15.5}
      armLower={13.5}
    />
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
  const idle = !running && !celebrating;

  return (
    <svg
      viewBox="0 0 120 150"
      className={cn(
        "vq-runner",
        idle && "is-idle",
        running && "is-running",
        celebrating && "is-celebrating",
        className
      )}
      style={{ "--vq-runner-body": character.body }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse
        className="vq-runner-shadow"
        cx="67"
        cy="136"
        rx="32"
        ry="3.2"
        fill="#171009"
        opacity=".28"
        aria-hidden="true"
      />
      <g className="vq-runner-dust" fill="#4A3319" aria-hidden="true">
        <ellipse cx="44" cy="132" rx="7" ry="3" />
        <ellipse cx="31" cy="130" rx="5" ry="2.2" />
        <ellipse cx="54" cy="129" rx="4" ry="1.8" />
      </g>
      <Shape />
      <g className="vq-runner-speed" stroke="#6F5028" strokeWidth="2" strokeLinecap="square" opacity="0" aria-hidden="true">
        <path d="M24 67H42" />
        <path d="M16 82H34" />
        <path d="M28 96H45" />
      </g>
    </svg>
  );
}
