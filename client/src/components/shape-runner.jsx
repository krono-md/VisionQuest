import { characterById, DEFAULT_CHARACTER_ID } from "@/lib/journey";
import { cn } from "@/lib/utils";

const HIP_Y = 94;
const ANKLE_Y = 128;

function Leg({ side = "front", x, y = HIP_Y, thigh = 18, shin = ANKLE_Y - HIP_Y - 18, width = 11, foot = 13 }) {
  const kneeY = y + thigh;
  const ankleY = kneeY + shin;
  const back = side === "back";
  const half = width / 2;
  const lower = Math.max(width - 3, 7) / 2;

  return (
    <g
      className={cn("vq-runner-leg", back ? "vq-runner-leg--back" : "vq-runner-leg--front")}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <path
        d={`M${x - half} ${y} L${x + half} ${y} L${x + half - 1} ${kneeY} L${x - half + 1} ${kneeY} Z`}
        fill="var(--vq-runner-body)"
      />
      <g className="vq-runner-shin" style={{ transformOrigin: `${x}px ${kneeY}px` }}>
        <path
          d={`M${x - lower} ${kneeY} L${x + lower} ${kneeY} L${x + lower - 1} ${ankleY} L${x - lower + 1} ${ankleY} Z`}
          fill="var(--vq-runner-body)"
        />
        <g
          className="vq-runner-foot"
          style={{ transformBox: "view-box", transformOrigin: `${x}px ${ankleY}px` }}
        >
          <path
            d={`M${x - lower - 1} ${ankleY} L${x + foot} ${ankleY} L${x + foot} ${ankleY + 5} L${x - lower - 1} ${ankleY + 5} Z`}
            fill="var(--vq-runner-body)"
          />
        </g>
      </g>
    </g>
  );
}

function Arm({ side = "front", x, y, elbowDrop = 16, handY = 31, width = 7 }) {
  const back = side === "back";
  const dir = 1;
  const elbowX = x + dir * 8;
  const elbowY = y + elbowDrop + 6;
  const handX = x + dir * 4;
  const handYPos = y + handY + 7;

  return (
    <g
      className={cn("vq-runner-arm", back ? "vq-runner-arm--back" : "vq-runner-arm--front")}
      style={{ transformOrigin: `${x}px ${y}px` }}
    >
      <path
        d={`M${x} ${y} L${elbowX} ${elbowY}`}
        fill="none"
        stroke="var(--vq-runner-body)"
        strokeWidth={width}
        strokeLinecap="butt"
      />
      <g className="vq-runner-forearm" style={{ transformOrigin: `${elbowX}px ${elbowY}px` }}>
        <path
          d={`M${elbowX} ${elbowY} L${handX} ${handYPos}`}
          fill="none"
          stroke="var(--vq-runner-body)"
          strokeWidth={Math.max(width - 1, 5)}
          strokeLinecap="butt"
        />
        <path
          d={`M${handX - 3} ${handYPos - 2.5} L${handX + 3} ${handYPos - 2.5} L${handX + 3} ${handYPos + 2.5} L${handX - 3} ${handYPos + 2.5} Z`}
          fill="var(--vq-runner-body)"
        />
      </g>
    </g>
  );
}

function Figure({
  head,
  torso,
  hipX = 64,
  hipY = HIP_Y,
  shoulderX = 76,
  shoulderY = 56,
  thigh = 18,
  shin = 16,
  legWidth = 11,
  backFoot = 11,
  frontFoot = 13,
  armWidth = 7,
  armDrop = 16,
  handY = 31,
}) {
  return (
    <g className="vq-runner-core">
      <Leg side="back" x={hipX - 6} y={hipY} thigh={thigh} shin={shin} width={legWidth - 1} foot={backFoot} />
      <g
        className="vq-runner-upper"
        style={{ transformBox: "view-box", transformOrigin: `${hipX}px ${hipY}px` }}
      >
        {torso}
        <Arm side="back" x={shoulderX - 8} y={shoulderY} elbowDrop={armDrop} handY={handY + 1} width={armWidth - 1} />
        <g className="vq-runner-head" style={{ transformBox: "fill-box", transformOrigin: "center bottom" }}>
          {head}
        </g>
        <Arm side="front" x={shoulderX + 2} y={shoulderY} elbowDrop={armDrop} handY={handY} width={armWidth} />
      </g>
      <Leg side="front" x={hipX + 5} y={hipY} thigh={thigh} shin={shin} width={legWidth} foot={frontFoot} />
    </g>
  );
}

function Pebble() {
  return (
    <Figure
      head={<circle cx="78" cy="32" r="16" fill="var(--vq-runner-body)" />}
      torso={<path d="M62 49 L83 49 L89 94 L55 94 Z" fill="var(--vq-runner-body)" />}
      hipX={66}
      hipY={94}
      shoulderX={82}
      thigh={17}
      shin={17}
      legWidth={12}
      armWidth={8}
      backFoot={10}
      frontFoot={13}
    />
  );
}

function Wedge() {
  return (
    <Figure
      head={<path d="M58 42 L94 23 L84 48 Z" fill="var(--vq-runner-body)" />}
      torso={<path d="M61 50 L84 47 L91 92 L55 96 Z" fill="var(--vq-runner-body)" />}
      hipX={66}
      hipY={94}
      shoulderX={82}
      shoulderY={55}
      thigh={19}
      shin={15}
      legWidth={10}
      armWidth={7}
      backFoot={11}
      frontFoot={14}
    />
  );
}

function Pillar() {
  return (
    <Figure
      head={<rect x="69" y="23" width="20" height="26" fill="var(--vq-runner-body)" transform="rotate(2 79 36)" />}
      torso={<path d="M61 50 L79 49 L82 94 L57 94 Z" fill="var(--vq-runner-body)" />}
      hipX={67}
      hipY={94}
      shoulderX={80}
      shoulderY={55}
      thigh={20}
      shin={14}
      legWidth={9}
      armWidth={6}
      backFoot={12}
      frontFoot={14}
    />
  );
}

function Scout() {
  return (
    <Figure
      head={<circle cx="79" cy="30" r="13" fill="var(--vq-runner-body)" />}
      torso={<path d="M64 45 L80 44 L82 92 L60 94 Z" fill="var(--vq-runner-body)" />}
      hipX={67}
      hipY={92}
      shoulderX={80}
      shoulderY={52}
      thigh={22}
      shin={14}
      legWidth={8}
      armWidth={6}
      backFoot={12}
      frontFoot={15}
      handY={35}
    />
  );
}

function Stack() {
  return (
    <Figure
      head={<ellipse cx="76" cy="32" rx="14" ry="12" fill="var(--vq-runner-body)" />}
      torso={<ellipse cx="65" cy="72" rx="30" ry="26" fill="var(--vq-runner-body)" />}
      hipX={65}
      hipY={96}
      shoulderX={88}
      shoulderY={52}
      thigh={15}
      shin={17}
      legWidth={12}
      armWidth={7}
      backFoot={9}
      frontFoot={12}
    />
  );
}

function Totem() {
  return (
    <Figure
      head={<rect x="68" y="21" width="27" height="25" fill="var(--vq-runner-body)" transform="rotate(-2 81 33)" />}
      torso={<path d="M56 49 L84 47 L93 94 L47 94 Z" fill="var(--vq-runner-body)" />}
      hipX={64}
      hipY={94}
      shoulderX={87}
      shoulderY={55}
      thigh={16}
      shin={18}
      legWidth={15}
      armWidth={9}
      backFoot={13}
      frontFoot={17}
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
      <ellipse className="vq-runner-shadow" cx="67" cy="136" rx="32" ry="3.2" fill="#171009" opacity=".28" />
      <g className="vq-runner-dust" fill="#4A3319" aria-hidden="true">
        <ellipse cx="44" cy="132" rx="7" ry="3" />
        <ellipse cx="31" cy="130" rx="5" ry="2.2" />
        <ellipse cx="54" cy="129" rx="4" ry="1.8" />
      </g>
      <Shape />
      <g className="vq-runner-speed" stroke="#6F5028" strokeWidth="2" strokeLinecap="square" opacity="0">
        <path d="M24 67H42" />
        <path d="M16 82H34" />
        <path d="M28 96H45" />
      </g>
    </svg>
  );
}