import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Flame, MapPin, Palette, Plus } from "lucide-react";

import ShapeRunner from "@/components/shape-runner";
import { useApp } from "@/context/app-context";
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

function easeOutCubic(value) {
  return 1 - Math.pow(1 - value, 3);
}

export default function JourneyCard({
  tasks,
  streak,
  onOpenStreak,
  onCustomize,
  onViewAll,
  onAdd,
}) {
  const { currentUser, preferences, lastAward, clearLastAward, toggleTaskComplete } = useApp();
  const totalMeters = totalDistanceForUser(currentUser);
  const todayMeters = todayDistanceForUser(currentUser);
  const streakDays = streak?.current ?? 0;
  const multiplier = distanceMultiplier(streakDays);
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
  const isTrailMoving = isRunning || isCelebrating;
  const isSettled = runState === "idle" && totalMeters > 0;
  const frameRef = useRef(0);
  const timerRef = useRef(0);

  useEffect(() => {
    if (!lastAward) setDisplayTotal(totalMeters);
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

    if (Date.now() - lastAward.createdAt > 8000) {
      clearLastAward();
      return undefined;
    }

    const before = lastAward.totalBefore;
    const after = lastAward.totalAfter;
    setGain(lastAward);

    if (preferences.reduceMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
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
    const duration = Math.min(1900, 1050 + lastAward.meters * 0.35);
    let startedAt = 0;

    function tick(now) {
      if (!startedAt) startedAt = now;
      const value = Math.min((now - startedAt) / duration, 1);
      setDisplayTotal(Math.round(before + (after - before) * easeOutCubic(value)));

      if (value < 1) {
        frameRef.current = window.requestAnimationFrame(tick);
        return;
      }

      setRunState("celebrating");
      timerRef.current = window.setTimeout(() => {
        setRunState("idle");
        setGain(null);
        clearLastAward();
      }, 780);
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
    <section className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-[#E9B84A]/20 bg-[#0B0804] shadow-[0_28px_80px_-42px_rgba(233,184,74,0.36)]">
      <div
        key={lastAward?.id ?? "idle"}
        className={cn(
          "vq-journey-stage relative h-[11.5rem] overflow-hidden sm:h-[12.5rem]",
          isTrailMoving && "is-running",
          isCelebrating && "is-celebrating",
          isSettled && "is-settled"
        )}
      >
        <svg
          aria-hidden="true"
          className="absolute inset-0 h-full w-full"
          viewBox="0 0 480 200"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="vq-journey-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#161009" />
              <stop offset=".58" stopColor="#2B1A0A" />
              <stop offset="1" stopColor="#4A2C0E" />
            </linearGradient>
            <radialGradient id="vq-journey-sun">
              <stop offset="0" stopColor="#F8DF95" stopOpacity=".95" />
              <stop offset=".55" stopColor="#D59A2A" stopOpacity=".42" />
              <stop offset="1" stopColor="#D59A2A" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="480" height="200" fill="url(#vq-journey-sky)" />
          <circle cx="381" cy="56" r="45" fill="url(#vq-journey-sun)" />
          <circle cx="381" cy="56" r="20" fill="#E9B84A" opacity=".24" />
          <g fill="#E9B84A" opacity=".55">
            <circle cx="58" cy="34" r="1.1" />
            <circle cx="96" cy="66" r=".8" />
            <circle cx="154" cy="30" r=".9" />
            <circle cx="224" cy="55" r=".75" />
            <circle cx="294" cy="28" r="1" />
            <circle cx="332" cy="83" r=".75" />
            <circle cx="440" cy="40" r=".9" />
          </g>
          <g key={lastAward?.id ?? "idle"} className="vq-journey-scroll">
            <path d="M-80 139C-18 108 47 118 104 137S216 157 276 132 390 112 560 140V200H-80Z" fill="#2A1B0A" />
            <path d="M-80 162C-16 139 54 149 118 166S228 178 305 159 424 147 560 166V200H-80Z" fill="#1B1107" />
            <path d="M-80 181C-4 169 70 174 148 181S286 190 382 178 474 174 560 182" fill="none" stroke="#D8A640" strokeOpacity=".28" strokeWidth="2" strokeDasharray="2 11" />
            <g fill="#D8A640" opacity=".28">
              <rect x="39" y="177" width="1.5" height="15" rx=".75" />
              <rect x="199" y="177" width="1.5" height="15" rx=".75" />
              <rect x="359" y="177" width="1.5" height="15" rx=".75" />
            </g>
          </g>
        </svg>

        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 px-4 pt-3.5 sm:px-5">
          <h2 className="flex items-center gap-2 text-[0.6rem] font-semibold uppercase tracking-[0.24em] text-[#D2B16C]">
            <span aria-hidden className="size-[5px] rotate-45 bg-[#D2B16C]/80" />
            Today’s trail
          </h2>

          <button
            type="button"
            onClick={onCustomize}
            className="flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-[#0A0704]/55 px-2.5 text-[0.62rem] font-medium text-[#C7B9A0] backdrop-blur-sm transition-colors hover:border-[#E9B84A]/35 hover:text-[#F2E5C9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
          >
            <Palette className="size-3" strokeWidth={1.9} />
            Change
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-[-0.15rem] z-10 flex justify-center">
          <ShapeRunner
            key={lastAward?.id ?? "idle"}
            characterId={character.id}
            running={isRunning}
            celebrating={isCelebrating}
            className="h-[9.2rem] w-auto sm:h-[10rem]"
          />
        </div>

        {gain && (
          <span
            key={gain.id}
            className="vq-journey-gain absolute bottom-[4.7rem] left-1/2 z-30 ml-12 whitespace-nowrap text-[0.76rem] font-semibold tabular-nums text-[#F2CE69]"
          >
            {formatDistanceGain(gain.meters)}
          </span>
        )}

        {isCelebrating && (
          <div aria-hidden className="vq-journey-sparks pointer-events-none absolute inset-0 z-10">
            {Array.from({ length: 7 }, (_, index) => (
              <span key={index} style={{ "--i": index }} className="vq-journey-spark" />
            ))}
          </div>
        )}

        {isCelebrating && milestone && (
          <div
            role="status"
            aria-live="polite"
            className="vq-journey-milestone absolute left-1/2 top-[3.2rem] z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#E9B84A]/35 bg-[#0A0704]/80 px-3 py-1.5 text-[0.64rem] font-semibold text-[#F2CE69] backdrop-blur-sm"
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
            <p className="mt-1.5 text-[0.62rem] uppercase tracking-[0.16em] text-[#7D7260]">
              total distance traveled
            </p>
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
                {multiplier}× bonus
              </span>
              <span className="mt-0.5 block text-[0.56rem] leading-tight text-[#8D8069]">
                {streakDays ? `${streakDays}-day streak` : "Start a streak"}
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
            <h3 className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[#C9B58B]">
              Today’s quests
            </h3>
            <span className="text-[0.6rem] text-[#7A705F]">
              {pendingCount ? `${pendingCount} left` : tasks.length ? "All clear" : "No quests"}
            </span>
          </div>
          {tasks.length > 3 && (
            <button
              type="button"
              onClick={onViewAll}
              className="flex items-center gap-0.5 text-[0.64rem] font-medium text-[#C4A45F] transition-colors hover:text-[#F2CE69] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
            >
              View all
              <ChevronRight className="size-3.5" strokeWidth={2} />
            </button>
          )}
        </div>

        {visibleQuests.length ? (
          <div className="px-2 pb-2">
            {visibleQuests.map((task) => {
              const done = isTaskDone(task);
              const distance = distanceForTask(task, streakDays);

              return (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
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
                    <span className="mt-0.5 flex items-center gap-1.5 text-[0.58rem] text-[#7D7260]">
                      <span>{FREQUENCY_LABEL[task.frequency] ?? "Quest"}</span>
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
            <div className="min-w-0 flex-1">
              <p className="text-[0.78rem] font-medium text-[#E8DDC8]">No quests due today</p>
              <p className="mt-0.5 text-[0.62rem] leading-relaxed text-[#7D7260]">
                Add one to keep the trail moving.
              </p>
            </div>
            <button
              type="button"
              onClick={onAdd}
              className="shrink-0 rounded-full border border-[#E9B84A]/25 px-3 py-1.5 text-[0.64rem] font-semibold text-[#D8B66A] transition-colors hover:bg-[#E9B84A]/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
            >
              Add quest
            </button>
          </div>
        )}
      </div>
    </section>
  );
}