import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";

import ShapeRunner from "@/components/shape-runner";
import { useApp } from "@/context/app-context";
import {
  characterById,
  formatDistance,
  formatDistanceGain,
  nextMilestone,
} from "@/lib/journey";
import {
  CELEBRATION_MS,
  FAR_TREE_PARALLAX,
  NEAR_TREE_PARALLAX,
  paceRunner,
  runDurationForMeters,
  runProgressAt,
  WORLD_PX_PER_METER,
  WORLD_SPEED_PX_PER_S,
  WORLD_TILE,
} from "@/lib/journey-run";
import { cn } from "@/lib/utils";

const SCENE_TILE = 480;
const HUD_UPDATE_MS = 90;

function moveTrack(element, px) {
  if (!element) return;
  const wrapped = ((px % SCENE_TILE) + SCENE_TILE) % SCENE_TILE;
  element.style.transform = `translate3d(${-(wrapped / (SCENE_TILE * 2)) * 100}%, 0, 0)`;
}

function moveWorld(ground, farTrees, nearTrees, px) {
  moveTrack(ground, px);
  moveTrack(farTrees, px * FAR_TREE_PARALLAX);
  moveTrack(nearTrees, px * NEAR_TREE_PARALLAX);
}

function Pine({ x, scale = 1 }) {
  return (
    <g transform={`translate(${x} 160) scale(${scale})`}>
      <path d="M-1.2 0H1.2V-9H-1.2Z" />
      <path d="M0-36L-8-24H-4L-12-15H-6L-15-6H15L6-15H12L4-24H8Z" />
    </g>
  );
}

function BroadTree({ x, scale = 1 }) {
  return (
    <g transform={`translate(${x} 160) scale(${scale})`}>
      <path d="M-1.3 0H1.3V-24H-1.3Z" />
      <path d="M-18-24C-17-29-12-32-6-31C-4-36 5-37 10-33C16-32 19-28 18-23C13-26 7-27 2-26C-5-28-12-27-18-24Z" />
      <path
        d="M-9-27C-10-30-6-32-3-30C-1-33 5-32 6-28C10-28 11-25 8-24C3-25-2-25-6-25Z"
        opacity=".65"
      />
    </g>
  );
}

const FAR_TREES = [
  { type: "pine", x: 26, scale: 0.82 },
  { type: "broad", x: 94, scale: 0.62 },
  { type: "pine", x: 158, scale: 1.08 },
  { type: "pine", x: 210, scale: 0.66 },
  { type: "broad", x: 284, scale: 0.82 },
  { type: "pine", x: 356, scale: 0.92 },
  { type: "broad", x: 432, scale: 0.7 },
];

const NEAR_TREES = [
  { type: "pine", x: 34, scale: 1.32 },
  { type: "broad", x: 92, scale: 0.96 },
  { type: "pine", x: 178, scale: 1.62 },
  { type: "broad", x: 246, scale: 1.08 },
  { type: "pine", x: 324, scale: 1.42 },
  { type: "pine", x: 388, scale: 1.16 },
  { type: "broad", x: 458, scale: 0.84 },
];

function TreeLayer({ trees, trackRef }) {
  return (
    <div ref={trackRef} className="vq-cutscene-track" aria-hidden="true">
      {[0, 1].map((copy) => (
        <svg
          key={copy}
          className="vq-cutscene-strip"
          viewBox="0 0 480 160"
          preserveAspectRatio="none"
        >
          <g fill="currentColor">
            {trees.map((tree, index) =>
              tree.type === "pine" ? (
                <Pine key={index} x={tree.x} scale={tree.scale} />
              ) : (
                <BroadTree key={index} x={tree.x} scale={tree.scale} />
              )
            )}
          </g>
        </svg>
      ))}
    </div>
  );
}

function GroundTexture({ trackRef }) {
  return (
    <div ref={trackRef} className="vq-cutscene-track vq-cutscene-track--ground" aria-hidden="true">
      {[0, 1].map((copy) => (
        <svg
          key={copy}
          className="vq-cutscene-strip"
          viewBox="0 0 480 160"
          preserveAspectRatio="none"
        >
          <path
            d="M0 38H480"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="10 24"
            opacity=".2"
          />
          <g fill="currentColor" opacity=".42">
            <path d="M42 118C44 108 43 102 39 97C46 103 48 110 48 118Z" />
            <path d="M47 118C50 111 54 107 60 105C55 110 52 114 51 118Z" />
            <path d="M142 126L146 116L152 120L155 126Z" />
            <path d="M151 126L157 119L164 123L168 126Z" />
            <path d="M248 112C251 104 250 98 246 93C253 99 255 105 255 112Z" />
            <path d="M253 112C256 106 260 102 266 101C261 105 258 109 257 112Z" />
            <path d="M334 128L338 120L345 123L349 128Z" />
            <path d="M404 116C407 108 406 102 402 97C409 103 411 110 411 116Z" />
            <path d="M409 116C412 110 416 106 422 105C417 109 414 113 413 116Z" />
          </g>
          <g fill="currentColor" opacity=".22">
            <circle cx="84" cy="132" r="1.8" />
            <circle cx="126" cy="146" r="1.2" />
            <circle cx="212" cy="136" r="1.5" />
            <circle cx="292" cy="150" r="1" />
            <circle cx="374" cy="138" r="1.8" />
            <circle cx="444" cy="148" r="1.3" />
          </g>
        </svg>
      ))}
    </div>
  );
}

export default function QuestRunCutscene({ award, task, onClose }) {
  const { currentUser, preferences } = useApp();
  const character = characterById(currentUser?.journey?.characterId);
  const reduceMotion = Boolean(preferences?.reduceMotion) ||
    (typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
  const [phase, setPhase] = useState(reduceMotion ? "complete" : "running");
  const [displayTotal, setDisplayTotal] = useState(
    reduceMotion ? award?.totalAfter ?? 0 : award?.totalBefore ?? 0
  );
  const dialogRef = useRef(null);
  const continueRef = useRef(null);
  const runnerShellRef = useRef(null);
  const farTrackRef = useRef(null);
  const nearTrackRef = useRef(null);
  const groundTrackRef = useRef(null);
  const totalRef = useRef(null);
  const progressRef = useRef(null);
  const previousRef = useRef(null);
  const nextRef = useRef(null);
  const before = award?.totalBefore ?? 0;
  const after = award?.totalAfter ?? before;
  const xp = Number(task?.xpReward) || 0;

  useEffect(() => {
    if (!award) return undefined;

    const startPx = before * WORLD_PX_PER_METER;

    if (reduceMotion) {
      setDisplayTotal(after);
      moveWorld(
        groundTrackRef.current,
        farTrackRef.current,
        nearTrackRef.current,
        after * WORLD_PX_PER_METER
      );
      setPhase("complete");
      return undefined;
    }

    let frame = 0;
    let timer = 0;
    let runTimer = 0;
    let startedAt = 0;
    let hudAt = 0;
    let finished = false;
    const duration = runDurationForMeters(award.meters ?? 0);
    const baseTravel = (after - before) * WORLD_PX_PER_METER;
    const targetTravel = (duration / 1000) * WORLD_SPEED_PX_PER_S;
    const extraTiles = Math.max(0, Math.round((targetTravel - baseTravel) / WORLD_TILE));
    const travel = baseTravel + extraTiles * WORLD_TILE;

    setDisplayTotal(before);
    setPhase("running");
    moveWorld(
      groundTrackRef.current,
      farTrackRef.current,
      nearTrackRef.current,
      startPx
    );

    function showWorld(px) {
      moveWorld(
        groundTrackRef.current,
        farTrackRef.current,
        nearTrackRef.current,
        px
      );
    }

    function updateHud(value) {
      const total = Math.round(before + (after - before) * value);
      const progress = nextMilestone(total);
      const previousName = progress.previous?.name ?? "Trailhead";
      const nextName = progress.next
        ? `${formatDistance(progress.remaining)} to ${progress.next.name}`
        : "All markers cleared";

      if (totalRef.current) totalRef.current.textContent = formatDistance(total);
      if (progressRef.current) {
        progressRef.current.style.width = `${Math.round(progress.progress * 100)}%`;
      }
      if (previousRef.current && previousRef.current.textContent !== previousName) {
        previousRef.current.textContent = previousName;
      }
      if (nextRef.current && nextRef.current.textContent !== nextName) {
        nextRef.current.textContent = nextName;
      }
    }

    function finish() {
      if (finished) return;
      finished = true;
      window.cancelAnimationFrame(frame);
      window.clearTimeout(runTimer);
      updateHud(1);
      setDisplayTotal(after);
      showWorld(startPx + travel);
      setPhase("celebrating");
      timer = window.setTimeout(() => setPhase("complete"), CELEBRATION_MS);
    }

    function tick(now) {
      if (finished) return;
      if (!startedAt) startedAt = now;
      const value = Math.min((now - startedAt) / duration, 1);
      if (now - hudAt >= HUD_UPDATE_MS) {
        hudAt = now;
        updateHud(value);
      }
      showWorld(startPx + travel * runProgressAt(value));
      paceRunner(runnerShellRef.current?.querySelector(".vq-runner"), value);

      if (value < 1) {
        frame = window.requestAnimationFrame(tick);
        return;
      }

      finish();
    }

    frame = window.requestAnimationFrame(tick);
    runTimer = window.setTimeout(finish, duration + 80);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(runTimer);
      window.clearTimeout(timer);
    };
  }, [award?.id, before, after, reduceMotion]);

  useEffect(() => {
    if (phase === "complete") {
      continueRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  if (!award) return null;

  const progress = nextMilestone(displayTotal);
  const nextLabel = progress.next
    ? `${formatDistance(progress.remaining)} to ${progress.next.name}`
    : "All markers cleared";
  const previousLabel = progress.previous?.name ?? "Trailhead";

  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          ref={dialogRef}
          aria-modal="true"
          tabIndex={-1}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            dialogRef.current?.focus({ preventScroll: true });
          }}
          className={cn(
            "vq-cutscene",
            phase === "running" && "is-running",
            phase === "celebrating" && "is-celebrating",
            phase === "complete" && "is-complete"
          )}
        >
      <div className="vq-cutscene-scene" aria-hidden="true">
        <div className="vq-cutscene-sky" />
        <div className="vq-cutscene-sun" />
        <div className="vq-cutscene-hills vq-cutscene-hills--back" />
        <div className="vq-cutscene-hills vq-cutscene-hills--front" />
        <div className="vq-cutscene-layer vq-cutscene-layer--far">
          <TreeLayer trees={FAR_TREES} trackRef={farTrackRef} />
        </div>
        <div className="vq-cutscene-layer vq-cutscene-layer--near">
          <TreeLayer trees={NEAR_TREES} trackRef={nearTrackRef} />
        </div>
        <div className="vq-cutscene-ground">
          <div className="vq-cutscene-path" />
          <GroundTexture trackRef={groundTrackRef} />
        </div>
        <div className="vq-cutscene-vignette" />
      </div>

      <div className="vq-cutscene-content">
        <header className="vq-cutscene-header">
          <div className="min-w-0">
            <p className="vq-cutscene-kicker">
              <span className="vq-cutscene-kicker-dot" />
              Quest complete
            </p>
            <DialogPrimitive.Title asChild>
              <h2 className="vq-cutscene-title">
                {task?.title ?? "A quest complete"}
              </h2>
            </DialogPrimitive.Title>
            <div className="vq-cutscene-rewards">
              <span className="vq-cutscene-gain">
                {formatDistanceGain(award.meters)}
              </span>
              <span>{award.multiplier}× trail bonus</span>
              <span>{xp} XP</span>
              {award.milestone && (
                <span className="vq-cutscene-milestone">
                  Trail marker · {award.milestone.name}
                </span>
              )}
            </div>
          </div>

          <button type="button" onClick={onClose} className="vq-cutscene-skip">
            Skip
            <span aria-hidden="true">Esc</span>
          </button>
        </header>

        <div className="vq-cutscene-stage">
          <div ref={runnerShellRef} className="vq-cutscene-runner-shell">
            <div className="vq-cutscene-halo" aria-hidden="true" />
            <div className="vq-cutscene-runner-inner">
              <ShapeRunner
                characterId={character.id}
                running={phase === "running"}
                celebrating={phase === "celebrating"}
                className="vq-cutscene-runner"
                label={`${character.name} on the trail`}
              />
            </div>
            {phase === "celebrating" && (
              <div className="vq-cutscene-sparks" aria-hidden="true">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((spark) => (
                  <span key={spark} className={`vq-cutscene-spark vq-cutscene-spark--${spark + 1}`} />
                ))}
              </div>
            )}
          </div>
        </div>

        <footer className="vq-cutscene-footer">
          <div className="vq-cutscene-meter">
            <div className="vq-cutscene-meter-top">
              <div>
                <p className="vq-cutscene-label">Total distance</p>
                <p ref={totalRef} className="vq-cutscene-total tabular-nums">
                  {formatDistance(displayTotal)}
                </p>
              </div>
              <div className="vq-cutscene-meter-gain">
                <p className="vq-cutscene-label">This quest</p>
                <p className="vq-cutscene-gain-now tabular-nums">
                  {formatDistanceGain(award.meters)}
                </p>
              </div>
            </div>

            <div className="vq-cutscene-bar" aria-hidden="true">
              <span
                ref={progressRef}
                style={{ width: `${Math.round(progress.progress * 100)}%` }}
              />
            </div>

            <div className="vq-cutscene-meter-meta">
              <span ref={previousRef} className="truncate">{previousLabel}</span>
              <span ref={nextRef} className="truncate text-right">{nextLabel}</span>
            </div>
          </div>

          <div className="vq-cutscene-footer-action">
            {phase === "complete" ? (
              <button
                ref={continueRef}
                type="button"
                onClick={onClose}
                className="vq-cutscene-continue"
              >
                Continue
                <ArrowRight className="size-4" strokeWidth={2.2} />
              </button>
            ) : (
              <p className="vq-cutscene-running-label">
                <span className="vq-cutscene-pulse" />
                {phase === "celebrating" ? "Trail marker reached" : "On the trail"}
              </p>
            )}
          </div>
        </footer>
      </div>

      <DialogPrimitive.Description className="sr-only">
        {`Quest complete: ${task?.title ?? "a quest"}. ${formatDistanceGain(
          award.meters
        )} added to the trail, ${award.multiplier} times bonus, ${xp} XP.`}
      </DialogPrimitive.Description>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
