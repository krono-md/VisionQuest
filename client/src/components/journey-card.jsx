import { useEffect, useRef, useState } from "react";
import { Check, Flame, MapPin, Palette, Plus } from "lucide-react";

import ShapeRunner from "@/components/shape-runner";
import { useApp } from "@/context/app-context";
import { todayISO } from "@/lib/date";
import { habitInfo } from "@/lib/gamification";
import {
  characterById,
  distanceForTask,
  distanceMultiplier,
  formatDistance,
  formatDistanceGain,
  nextMilestone,
  todayDistanceForUser,
  totalDistanceForUser,
} from "@/lib/journey";
import { isTaskDone } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

const CELEBRATION_MS = 2200;
const MIN_RUN_MS = 7000;
const MAX_RUN_MS = 14000;
const WORLD_PX_PER_METER = 0.48;
const WORLD_TILE = 240;
const FAR_TREE_TILE = 360;
const NEAR_TREE_TILE = 300;
const FAR_TREE_PARALLAX = 0.22;
const NEAR_TREE_PARALLAX = 0.62;
const WORLD_SPEED_PX_PER_S = 700;
const RUN_CURVE_SAMPLES = 600;
const RUN_START_SPEED_RATIO = 0.28;
const RUN_BRAKE_START = 0.8;
const RUN_CADENCE_BRAKE_START = 0.68;
const RUN_CYCLE_SLOW = 0.72;
const RUN_CYCLE_FAST = 0.26;
const RUN_CADENCE_BRAKE = 2.2;
const RUN_BASE_CYCLE = 0.6; // matches --vq-run-cycle in index.css

// The world eases in to a sprint, then sheds speed over the last fifth of
// the run. The runner follows the same speed curve, but starts braking a
// little earlier so the legs visibly settle while the scenery is still
// sliding past.
function runSpeedAt(value) {
  const t = Math.min(Math.max(value, 0), 1);
  const ramp = RUN_START_SPEED_RATIO + (1 - RUN_START_SPEED_RATIO) * t;

  if (t <= RUN_BRAKE_START) return ramp;

  const brakeT = (t - RUN_BRAKE_START) / (1 - RUN_BRAKE_START);
  return ramp * (1 - brakeT * brakeT * (3 - 2 * brakeT));
}

const RUN_SPEED_PEAK = runSpeedAt(RUN_BRAKE_START);
const RUN_PROGRESS_TABLE = (() => {
  const table = new Float64Array(RUN_CURVE_SAMPLES + 1);
  let distance = 0;
  let previous = runSpeedAt(0);

  for (let index = 1; index <= RUN_CURVE_SAMPLES; index += 1) {
    const speed = runSpeedAt(index / RUN_CURVE_SAMPLES);
    distance += (previous + speed) / 2 / RUN_CURVE_SAMPLES;
    table[index] = distance;
    previous = speed;
  }

  for (let index = 0; index <= RUN_CURVE_SAMPLES; index += 1) {
    table[index] /= distance;
  }

  return table;
})();

function runProgressAt(value) {
  const scaled = Math.min(Math.max(value, 0), 1) * RUN_CURVE_SAMPLES;
  const index = Math.min(Math.floor(scaled), RUN_CURVE_SAMPLES - 1);
  const mix = scaled - index;
  return RUN_PROGRESS_TABLE[index] + (RUN_PROGRESS_TABLE[index + 1] - RUN_PROGRESS_TABLE[index]) * mix;
}

function runCadenceAt(value) {
  const speed = Math.min(runSpeedAt(value) / RUN_SPEED_PEAK, 1);
  const base = RUN_CYCLE_SLOW + (RUN_CYCLE_FAST - RUN_CYCLE_SLOW) * speed;
  const brakeT = Math.min(
    Math.max((value - RUN_CADENCE_BRAKE_START) / (1 - RUN_CADENCE_BRAKE_START), 0),
    1
  );
  const brake = brakeT * brakeT * (3 - 2 * brakeT);
  return base * (1 + RUN_CADENCE_BRAKE * brake);
}

function moveLayerPx(element, px, tile) {
  if (!element) return;
  const wrapped = ((px % tile) + tile) % tile;
  element.setAttribute("transform", `translate(${-wrapped} 0)`);
}

function moveScenery(world, farTrees, nearTrees, px) {
  moveLayerPx(world, px, WORLD_TILE);
  moveLayerPx(farTrees, px * FAR_TREE_PARALLAX, FAR_TREE_TILE);
  moveLayerPx(nearTrees, px * NEAR_TREE_PARALLAX, NEAR_TREE_TILE);
}

function TrailPine({ x, scale = 1 }) {
  return (
    <g transform={`translate(${x} 166) scale(${scale})`}>
      <path d="M-1.2 0H1.2V-9H-1.2Z" />
      <path d="M0-36L-8-24H-4L-12-15H-6L-15-6H15L6-15H12L4-24H8Z" />
    </g>
  );
}

function TrailTree({ x, scale = 1 }) {
  return (
    <g transform={`translate(${x} 166) scale(${scale})`}>
      <path d="M-1.3 0H1.3V-24H-1.3Z" />
      <path d="M-18-24C-17-29-12-32-6-31C-4-36 5-37 10-33C16-32 19-28 18-23C13-26 7-27 2-26C-5-28-12-27-18-24Z" />
      <path d="M-9-27C-10-30-6-32-3-30C-1-33 5-32 6-28C10-28 11-25 8-24C3-25-2-25-6-25Z" opacity=".65" />
    </g>
  );
}

export default function JourneyCard({
  tasks,
  streak,
  onOpenStreak,
  onCustomize,
  onViewAll,
  onAdd,
}) {
  const { currentUser, preferences, userTasks, lastAward, clearLastAward, toggleTaskComplete } =
    useApp();
  const today = todayISO();
  const totalMeters = totalDistanceForUser(currentUser);
  const todayMeters = todayDistanceForUser(currentUser);
  const streakDays = streak?.current ?? 0;
  const activeToday = (userTasks ?? []).some((task) =>
    (task.completedDates ?? []).includes(today)
  );
  const projectedStreakDays = activeToday ? Math.max(streakDays, 1) : streakDays + 1;
  const rewardMultiplier = distanceMultiplier(projectedStreakDays);
  const streakLabel = activeToday
    ? `${streakDays}-day streak`
    : streakDays
      ? `Today reaches ${projectedStreakDays} days`
      : "Start a streak";
  const character = characterById(currentUser?.journey?.characterId);
  const pendingCount = tasks.filter((task) => !isTaskDone(task)).length;
  const [visibleTaskIds, setVisibleTaskIds] = useState(() => tasks.slice(0, 3).map((task) => task.id));
  const [displayTotal, setDisplayTotal] = useState(totalMeters);
  const [runState, setRunState] = useState("idle");
  const [gain, setGain] = useState(null);
  const visibleQuests = visibleTaskIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter(Boolean);
  const progress = nextMilestone(displayTotal);
  const isRunning = runState === "running";
  const isCelebrating = runState === "celebrating";
  const frameRef = useRef(0);
  const timerRef = useRef(0);
  const worldRef = useRef(null);
  const farTreeRef = useRef(null);
  const nearTreeRef = useRef(null);
  const stageRef = useRef(null);

  useEffect(() => {
    if (lastAward) return;
    moveScenery(
      worldRef.current,
      farTreeRef.current,
      nearTreeRef.current,
      totalMeters * WORLD_PX_PER_METER
    );
    setDisplayTotal(totalMeters);
    setGain(null);
    setRunState("idle");
  }, [lastAward, totalMeters]);

  useEffect(() => {
    if (lastAward) return;

    const nextIds = tasks.slice(0, 3).map((task) => task.id);
    setVisibleTaskIds((previous) =>
      previous.length === nextIds.length && previous.every((id, index) => id === nextIds[index])
        ? previous
        : nextIds
    );
  }, [lastAward, tasks]);

  useEffect(() => {
    if (!lastAward) return undefined;

    if (Date.now() - lastAward.createdAt > 20000) {
      clearLastAward();
      return undefined;
    }

    const before = lastAward.totalBefore;
    const after = lastAward.totalAfter;
    setGain(lastAward);

    if (preferences.reduceMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      moveScenery(
        worldRef.current,
        farTreeRef.current,
        nearTreeRef.current,
        after * WORLD_PX_PER_METER
      );
      setDisplayTotal(after);
      setRunState("celebrating");
      timerRef.current = window.setTimeout(() => {
        setRunState("idle");
        setGain(null);
        clearLastAward();
      }, 900);
      return () => window.clearTimeout(timerRef.current);
    }

    setDisplayTotal(before);
    setRunState("running");
    moveScenery(
      worldRef.current,
      farTreeRef.current,
      nearTreeRef.current,
      before * WORLD_PX_PER_METER
    );
    const duration = Math.max(MIN_RUN_MS, Math.min(MAX_RUN_MS, lastAward.meters * 6));
    // The ground repeats every WORLD_TILE px, so the run can cover extra
    // full tiles at speedster pace and still settle every layer on its mark.
    const baseTravel = (after - before) * WORLD_PX_PER_METER;
    const targetTravel = (duration / 1000) * WORLD_SPEED_PX_PER_S;
    const extraTiles = Math.max(0, Math.round((targetTravel - baseTravel) / WORLD_TILE));
    const travel = baseTravel + extraTiles * WORLD_TILE;
    const startPx = before * WORLD_PX_PER_METER;
    let startedAt = 0;

    function paceRunner(value) {
      const runner = stageRef.current?.querySelector(".vq-runner");
      if (!runner) return;
      const rate = RUN_BASE_CYCLE / runCadenceAt(value);
      const animations = runner.getAnimations?.({ subtree: true }) ?? [];
      animations.forEach((animation) => {
        if (animation.animationName?.startsWith("vq-runner-")) {
          // updatePlaybackRate commits with the animation's own frame update.
          // The playbackRate setter must not be used per frame: writing it
          // while the animation is still pending re-pends the play task
          // forever and freezes the rig on its first frame.
          if (typeof animation.updatePlaybackRate === "function") {
            animation.updatePlaybackRate(rate);
          } else if (!animation.pending) {
            animation.playbackRate = rate;
          }
        }
      });
    }

    function tick(now) {
      if (!startedAt) startedAt = now;
      const value = Math.min((now - startedAt) / duration, 1);
      const shown = before + (after - before) * value;
      setDisplayTotal(Math.round(shown));
      moveScenery(
        worldRef.current,
        farTreeRef.current,
        nearTreeRef.current,
        startPx + travel * runProgressAt(value)
      );
      paceRunner(value);

      if (value < 1) {
        frameRef.current = window.requestAnimationFrame(tick);
        return;
      }

      setRunState("celebrating");
      timerRef.current = window.setTimeout(() => {
        setRunState("idle");
        setGain(null);
        clearLastAward();
      }, CELEBRATION_MS);
    }

    frameRef.current = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(frameRef.current);
      window.clearTimeout(timerRef.current);
    };
  }, [lastAward?.id]);

  const milestone = lastAward?.milestone;
  const previousLabel = progress.previous
    ? `${progress.previous.name} · ${formatDistance(progress.previous.meters)}`
    : "Start";
  const nextLabel = progress.next
    ? `${progress.next.name} · ${formatDistance(progress.next.meters)}`
    : "Horizon";

  return (
    <section
      aria-label="Journey progress"
      className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-[#E9B84A]/20 bg-[#0B0804] shadow-[0_28px_80px_-42px_rgba(233,184,74,0.36)]"
    >
      <div
        ref={stageRef}
        className={cn(
          "vq-journey-stage relative h-[12rem] overflow-hidden sm:h-[12.5rem]",
          isRunning && "is-running",
          isCelebrating && "is-celebrating"
        )}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 480 200"
          preserveAspectRatio="none"
        >
          <rect width="480" height="200" fill="#D8C39A" />
          <path d="M0 112H480" stroke="#2A1D0F" strokeOpacity=".14" />

          <g ref={farTreeRef} className="vq-journey-trees">
            {[-360, 0, 360, 720].map((offset) => (
              <g key={offset} transform={`translate(${offset} 0)`} fill="#6E5A3B" opacity=".3">
                <TrailPine x={34} scale={0.55} />
                <TrailTree x={92} scale={0.5} />
                <TrailPine x={158} scale={0.72} />
                <TrailPine x={174} scale={0.45} />
                <TrailTree x={242} scale={0.62} />
                <TrailPine x={318} scale={0.58} />
              </g>
            ))}
          </g>

          <rect y="166" width="480" height="34" fill="#CFB88D" />
          <path d="M0 166H480" stroke="#24190E" strokeWidth="1.2" />

          <g ref={worldRef} className="vq-journey-world">
            {[-240, 0, 240, 480, 720].map((offset) => (
              <g key={offset} transform={`translate(${offset} 0)`}>
                <path
                  d="M0 176H240"
                  stroke="#3B2C18"
                  strokeOpacity=".3"
                  strokeWidth="1.5"
                  strokeDasharray="8 22"
                />
                <g fill="#3A2A14" opacity=".6">
                  <path d="M22 166C25 157 24 151 20 146C27 152 29 158 29 166Z" />
                  <path d="M27 166C30 160 33 156 38 154C34 158 32 162 31 166Z" />
                  <path d="M118 166L122 157L127 160L130 166Z" />
                  <path d="M126 166L131 160L138 163L141 166Z" />
                  <path d="M205 166C208 159 207 153 203 148C210 154 211 159 211 166Z" />
                  <path d="M210 166C213 160 217 156 223 155C218 159 215 163 214 166Z" />
                  <path d="M84 166L87 160L94 158L99 162L98 166Z" />
                </g>
                <g stroke="#46331A" strokeOpacity=".52" strokeWidth="1.8">
                  <path d="M172 166V138" />
                  <path d="M164 138H180" />
                </g>
                <path d="M172 138H182L178 144H172Z" fill="#46331A" fillOpacity=".5" stroke="none" />
                <g fill="#3B2C18" opacity=".35">
                  <circle cx="68" cy="169" r="1.8" />
                  <circle cx="151" cy="171" r="1.2" />
                  <circle cx="224" cy="168" r="1.5" />
                  <circle cx="98" cy="173" r="1" />
                  <circle cx="198" cy="172" r="1.8" />
                </g>
              </g>
            ))}
          </g>

          <g ref={nearTreeRef} className="vq-journey-trees">
            {[-300, 0, 300, 600].map((offset) => (
              <g key={offset} transform={`translate(${offset} 0)`} fill="#352612" opacity=".52">
                <ellipse cx="44" cy="166" rx="23" ry="1.8" fill="#24190E" opacity=".18" />
                <ellipse cx="136" cy="166" rx="19" ry="1.5" fill="#24190E" opacity=".16" />
                <ellipse cx="214" cy="166" rx="14" ry="1.3" fill="#24190E" opacity=".14" />
                <ellipse cx="270" cy="166" rx="12" ry="1.2" fill="#24190E" opacity=".12" />
                <TrailPine x={44} scale={1.45} />
                <TrailTree x={136} scale={1.15} />
                <TrailPine x={214} scale={0.9} />
                <TrailTree x={270} scale={0.8} />
              </g>
            ))}
          </g>
        </svg>

        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-end px-4 pt-3.5 sm:px-5">
          <button
            type="button"
            onClick={onCustomize}
            className="flex h-11 items-center gap-1.5 rounded-full border border-[#24190E]/20 bg-[#E7D5B0]/55 px-3 text-[0.66rem] font-medium text-[#2B1E0F] transition-colors hover:border-[#24190E]/40 hover:bg-[#E7D5B0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24190E]/35"
          >
            <Palette className="size-3.5" strokeWidth={1.9} />
            Change
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-[1.05rem] z-10 flex justify-start pl-[17%] sm:pl-[21%]">
          <ShapeRunner
            key={lastAward?.id ?? "idle"}
            characterId={character.id}
            running={isRunning}
            celebrating={isCelebrating}
            className="h-[8.8rem] w-auto sm:h-[9.6rem]"
          />
        </div>

        {gain && (
          <span
            key={gain.id}
            className="vq-journey-gain absolute right-5 top-[4.7rem] z-30 whitespace-nowrap text-[0.76rem] font-semibold tabular-nums text-[#2B1E0F]"
          >
            {formatDistanceGain(gain.meters)}
          </span>
        )}

        {isCelebrating && milestone && (
          <div
            role="status"
            aria-live="polite"
            className="vq-journey-milestone absolute left-1/2 top-[3.2rem] z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#24190E]/25 bg-[#F0E3C7] px-3 py-1.5 text-[0.64rem] font-semibold text-[#2B1E0F]"
          >
            <MapPin className="size-3" strokeWidth={2.2} />
            {milestone.name}
          </div>
        )}
      </div>

      <div className="px-5 pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <p className="font-heading text-[2.35rem] font-semibold leading-none tracking-[-0.06em] text-[#F7EFDD] tabular-nums">
                {formatDistance(displayTotal)}
              </p>
              {todayMeters > 0 && (
                <span className="text-[0.66rem] font-medium text-[#B99A5B]">
                  {formatDistanceGain(todayMeters)} today
                </span>
              )}
            </div>
            <p className="mt-1.5 text-[0.7rem] text-[#7D7260]">Total distance</p>
          </div>

          <button
            type="button"
            onClick={onOpenStreak}
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-[#E9B84A]/18 bg-[#E9B84A]/[0.055] px-3 py-2 text-left transition-colors hover:border-[#E9B84A]/35 hover:bg-[#E9B84A]/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
          >
            <span className="grid size-7 place-items-center rounded-full bg-[#E9B84A]/12 text-[#E9C46A]">
              <Flame className="size-3.5" strokeWidth={2} />
            </span>
            <span>
              <span className="block text-[0.72rem] font-semibold leading-tight text-[#F1D28D]">
                {rewardMultiplier}× bonus
              </span>
              <span className="mt-0.5 block text-[0.56rem] leading-tight text-[#8D8069]">
                {streakLabel}
              </span>
            </span>
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-4 text-[0.59rem] text-[#7B705E]">
            <span className="truncate">{previousLabel}</span>
            <span className="shrink-0 tabular-nums text-[#B99A5B]">
              {progress.next ? `${formatDistance(progress.remaining)} to next` : "All markers cleared"}
            </span>
            <span className="truncate text-right">{nextLabel}</span>
          </div>
          <div className="relative mt-2 h-[5px] overflow-hidden rounded-full bg-white/[0.07]">
            <span
              className="block h-full rounded-full bg-[linear-gradient(90deg,#B9831D,#F2CE69)] shadow-[0_0_16px_rgba(233,184,74,0.28)] transition-[width] duration-300 ease-out"
              style={{ width: `${Math.max(progress.progress * 100, 1.5)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 border-t border-white/[0.055]">
        <div className="flex items-center justify-between gap-4 px-5 pb-1.5 pt-3.5">
          <div className="flex items-baseline gap-2">
            <h3 className="text-[0.88rem] font-semibold tracking-[-0.01em] text-[#E8DDC8]">
              Today’s quests
            </h3>
            <span className="text-[0.62rem] text-[#7A705F]">
              {pendingCount ? `${pendingCount} left` : tasks.length ? "All clear" : "No quests"}
            </span>
          </div>
          {tasks.length > 3 && (
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex min-h-11 items-center px-1 text-[0.68rem] font-medium text-[#C4A45F] transition-colors hover:text-[#F2CE69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
            >
              View all
            </button>
          )}
        </div>

        {visibleQuests.length ? (
          <div className="px-2 pb-2">
            {visibleQuests.map((task) => {
              const done = isTaskDone(task, today);
              const habit = habitInfo(task);
              const dueCopy =
                !done && task.frequency === "one-time" && task.dueDate
                  ? task.dueDate < today
                    ? "Overdue"
                    : task.dueDate === today
                      ? "Due today"
                      : null
                  : null;
              const distance = distanceForTask(
                task,
                done ? streakDays : projectedStreakDays
              );
              const meta = [
                FREQUENCY_LABEL[task.frequency] ?? "Quest",
                dueCopy,
                habit.isHabit ? "Habit" : null,
                `${task.xpReward} XP`,
              ]
                .filter(Boolean)
                .join(", ");

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  aria-pressed={done}
                  aria-label={`${done ? "Mark as not done" : "Complete"}: ${task.title}. ${meta}`}
                  className={cn(
                    "group flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition-colors hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/35",
                    done && "opacity-55"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-[1.45rem] shrink-0 place-items-center rounded-full border transition-colors",
                      done
                        ? "border-[#E9B84A] bg-[#E9B84A] text-[#241804]"
                        : "border-white/20 bg-white/[0.025] text-transparent group-hover:border-[#E9B84A]/60"
                    )}
                  >
                    <Check className="size-3" strokeWidth={2.8} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate text-[0.82rem] font-medium text-[#EEE4D0]",
                        done && "text-[#8C806C] line-through decoration-[#8C806C]/60"
                      )}
                    >
                      {task.title}
                    </span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.58rem] text-[#7D7260]">
                      <span>{FREQUENCY_LABEL[task.frequency] ?? "Quest"}</span>
                      {dueCopy && (
                        <>
                          <span aria-hidden>·</span>
                          <span className={dueCopy === "Overdue" ? "text-[#E9A28C]" : "text-[#C9A85B]"}>
                            {dueCopy}
                          </span>
                        </>
                      )}
                      {habit.isHabit && (
                        <>
                          <span aria-hidden>·</span>
                          <span className="text-[#C9A85B]">Habit</span>
                        </>
                      )}
                      <span aria-hidden>·</span>
                      <span>{task.xpReward} XP</span>
                    </span>
                  </span>

                  <span
                    className={cn(
                      "shrink-0 text-right text-[0.66rem] font-semibold tabular-nums",
                      done ? "text-[#7B705E]" : "text-[#D8B66A]"
                    )}
                  >
                    +{formatDistance(distance)}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-3 px-5 pb-4 pt-1.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] text-[#D8B66A]">
              <Plus className="size-4" strokeWidth={2} />
            </span>
            <p className="min-w-0 flex-1 text-[0.78rem] font-medium text-[#E8DDC8]">
              No quests due today
            </p>
            <button
              type="button"
              onClick={onAdd}
              className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-[#E9B84A]/25 px-4 text-[0.66rem] font-semibold text-[#D8B66A] transition-colors hover:bg-[#E9B84A]/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
            >
              Add quest
            </button>
          </div>
        )}
      </div>
    </section>
  );
}