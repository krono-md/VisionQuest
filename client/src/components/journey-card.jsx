import { useEffect, useRef, useState } from "react";
import { Ban, Check, Flame, MapPin, Palette, Plus, Sparkles } from "lucide-react";

import RunScene from "@/components/run-scene";
import { useApp } from "@/context/app-context";
import { journeyOverride, nextBiome } from "@/lib/biomes";
import { todayISO } from "@/lib/date";
import { habitInfo, xpEarnedOn } from "@/lib/gamification";
import {
  characterById,
  distanceForTask,
  distanceMultiplier,
  formatDistance,
  formatDistanceGain,
  journeyAwards,
  nextMilestone,
  todayDistanceForUser,
  totalDistanceForUser,
  activeBuff,
  buffedQuestAward,
} from "@/lib/journey";
import { CELEBRATION_MS, runDurationForMeters } from "@/lib/journey-run";
import { isTaskDone } from "@/lib/tasks";
import { collectibleIcon } from "@/lib/collectible-icons";
import { rarityById } from "@/lib/collectibles";
import { cn } from "@/lib/utils";

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

const COLLECTIBLE_BANNER_MS = 3200;

function LootIcon({ item }) {
  const Icon = collectibleIcon(item);
  return (
    <Icon
      aria-hidden="true"
      className="size-[1.05em] shrink-0"
      style={{ color: "var(--loot-color)" }}
    />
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
  // Quest days follow the user's zone, which the server reports as `today`.
  const today = currentUser?.today || todayISO();
  const totalMeters = totalDistanceForUser(currentUser);
  const todayMeters = todayDistanceForUser(currentUser);
  const earnedToday =
    currentUser?.xpToday?.date === today
      ? Math.max(0, Number(currentUser.xpToday.earned) || 0)
      : xpEarnedOn(userTasks ?? [], today);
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
  const buff = activeBuff(currentUser);
  const pendingCount = tasks.filter((task) => !isTaskDone(task)).length;
  const [visibleTaskIds, setVisibleTaskIds] = useState(() => tasks.slice(0, 3).map((task) => task.id));
  const [displayTotal, setDisplayTotal] = useState(totalMeters);
  const [runState, setRunState] = useState("idle");
  const [runSpec, setRunSpec] = useState(null);
  const [gain, setGain] = useState(null);
  const [regionBanner, setRegionBanner] = useState(null);
  const [collectibleBanner, setCollectibleBanner] = useState(null);
  const regionBannerTimer = useRef(0);
  const collectibleBannerTimer = useRef(0);
  const visibleQuests = visibleTaskIds
    .map((id) => tasks.find((task) => task.id === id))
    .filter(Boolean);
  const progress = nextMilestone(displayTotal);
  const journeyOverrideValue = journeyOverride();
  const regionOffsetRef = useRef(null);
  if (journeyOverrideValue != null && runSpec?.from != null && regionOffsetRef.current == null) {
    regionOffsetRef.current = journeyOverrideValue - runSpec.from;
  }
  const regionTotal =
    journeyOverrideValue == null
      ? displayTotal
      : regionOffsetRef.current == null
        ? journeyOverrideValue
        : displayTotal + regionOffsetRef.current;
  const nextRegion = nextBiome(regionTotal);
  const isRunning = runState === "running";
  const isCelebrating = runState === "celebrating";
  const timerRef = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(regionBannerTimer.current);
      window.clearTimeout(collectibleBannerTimer.current);
    },
    []
  );

  function handleRegionEnter(region) {
    setRegionBanner(region);
    window.clearTimeout(regionBannerTimer.current);
    regionBannerTimer.current = window.setTimeout(() => setRegionBanner(null), 3200);
  }

  function showCollectibleBanner(award) {
    window.clearTimeout(collectibleBannerTimer.current);

    if (award?.drop) {
      setCollectibleBanner({ kind: "drop", drop: award.drop });
    } else if (award?.collectibleCapped) {
      setCollectibleBanner({ kind: "cap" });
    } else {
      setCollectibleBanner(null);
      return;
    }

    collectibleBannerTimer.current = window.setTimeout(
      () => setCollectibleBanner(null),
      COLLECTIBLE_BANNER_MS
    );
  }

  useEffect(() => {
    if (lastAward) return;
    window.clearTimeout(collectibleBannerTimer.current);
    setCollectibleBanner(null);
    setDisplayTotal(totalMeters);
    setGain(null);
    setRunState("idle");
    setRunSpec(null);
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

    if (!lastAward.meters) {
      clearLastAward();
      return undefined;
    }

    if (Date.now() - (lastAward.receivedAt ?? lastAward.createdAt) > 20000) {
      clearLastAward();
      return undefined;
    }

    const before = lastAward.totalBefore;
    const after = lastAward.totalAfter;
    setGain(lastAward);
    showCollectibleBanner(lastAward);

    function settle() {
      window.clearTimeout(timerRef.current);
      setDisplayTotal(after);
      setRunState("celebrating");
      timerRef.current = window.setTimeout(() => {
        setRunState("idle");
        setGain(null);
        setRunSpec(null);
        clearLastAward();
      }, CELEBRATION_MS);
    }

    if (preferences.reduceMotion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setDisplayTotal(after);
      setRunState("celebrating");
      setRunSpec(null);
      timerRef.current = window.setTimeout(() => {
        setRunState("idle");
        setGain(null);
        clearLastAward();
      }, 900);
      return () => window.clearTimeout(timerRef.current);
    }

    setDisplayTotal(before);
    setRunState("running");
    setRunSpec({
      id: lastAward.id ?? `${before}-${after}`,
      from: before,
      to: after,
      durationMs: runDurationForMeters(lastAward.meters),
    });

    return () => window.clearTimeout(timerRef.current);
  }, [lastAward?.id]);

  function handleProgress(value) {
    if (!lastAward) return;
    const shown = lastAward.totalBefore + (lastAward.totalAfter - lastAward.totalBefore) * value;
    setDisplayTotal(Math.round(shown));
  }

  function handleRunEnd() {
    if (!lastAward) return;
    window.clearTimeout(timerRef.current);
    setDisplayTotal(lastAward.totalAfter);
    setRunState("celebrating");
    timerRef.current = window.setTimeout(() => {
      setRunState("idle");
      setGain(null);
      setRunSpec(null);
      clearLastAward();
    }, CELEBRATION_MS);
  }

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
      className="relative overflow-hidden rounded-[1.75rem] border border-[#E9B84A]/20 bg-[#0B0804] shadow-[0_28px_80px_-42px_rgba(233,184,74,0.36)]"
    >
      <div
        className={cn(
          "vq-journey-stage relative h-[12rem] overflow-hidden sm:h-[12.5rem]",
          isRunning && "is-running",
          isCelebrating && "is-celebrating"
        )}
      >
        <RunScene
          variant="card"
          characterId={character.id}
          meters={displayTotal}
          run={runSpec}
          celebrating={isCelebrating}
          reduceMotion={Boolean(
            preferences.reduceMotion ||
              window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
          )}
          onProgress={handleProgress}
          onRunEnd={handleRunEnd}
          onRegionEnter={handleRegionEnter}
          className="absolute inset-0"
        />

        <div className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-4 pt-3.5 sm:px-5">
          {regionBanner ? (
            <span
              role="status"
              aria-live="polite"
              className="vq-journey-milestone flex min-h-8 items-center gap-1.5 rounded-full border border-[#E9B84A]/45 bg-[#F0E3C7] px-2.5 py-1 text-[0.6875rem] font-semibold leading-tight text-[#2B1E0F]"
            >
              <Sparkles className="size-3 shrink-0" strokeWidth={2.2} />
              Entering {regionBanner.name}
            </span>
          ) : isCelebrating && milestone ? (
            <span
              role="status"
              aria-live="polite"
              className="vq-journey-milestone flex min-h-8 items-center gap-1.5 rounded-full border border-[#E9B84A]/45 bg-[#F0E3C7] px-2.5 py-1 text-[0.6875rem] font-semibold leading-tight text-[#2B1E0F]"
            >
              <MapPin className="size-3 shrink-0" strokeWidth={2.2} />
              {milestone.name}
            </span>
          ) : nextRegion ? (
            <span className="flex min-h-8 max-w-full items-center gap-1.5 rounded-full border border-[#24190E]/20 bg-[#E7D5B0]/55 px-2.5 py-1 text-[0.6875rem] font-medium leading-tight text-[#2B1E0F]">
              <Sparkles className="size-3 shrink-0 max-[359px]:hidden" strokeWidth={2} />
              {nextRegion.name} · {formatDistance(Math.max(nextRegion.unlockAt - regionTotal, 0))} to go
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onCustomize}
            className="flex h-11 items-center gap-1.5 rounded-full border border-[#24190E]/20 bg-[#E7D5B0]/55 px-3 text-[0.66rem] font-medium text-[#2B1E0F] transition-colors hover:border-[#24190E]/40 hover:bg-[#E7D5B0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#24190E]/35"
          >
            <Palette className="size-3.5" strokeWidth={1.9} />
            Change
          </button>
        </div>

        {gain && (
          <span
            key={gain.id}
            className="vq-journey-gain absolute right-5 top-[4.7rem] z-30 whitespace-nowrap text-[0.76rem] font-semibold tabular-nums text-[#2B1E0F]"
          >
            {formatDistanceGain(gain.meters)}
          </span>
        )}

        {collectibleBanner?.kind === "drop" && (
          <span
            key={collectibleBanner.drop.itemId}
            role="status"
            aria-live="polite"
            className="vq-cutscene-loot absolute bottom-3 left-4 z-30 inline-flex min-h-8 max-w-[calc(100%-2rem)] items-center gap-1.5 rounded-full px-2.5 text-[0.7rem] font-semibold"
            style={{ "--loot-color": rarityById(collectibleBanner.drop.rarity).color }}
          >
            <LootIcon item={collectibleBanner.drop} />
            <span className="truncate">{collectibleBanner.drop.name}</span>
            <span className="vq-cutscene-loot-rarity shrink-0">
              {rarityById(collectibleBanner.drop.rarity).name}
            </span>
          </span>
        )}

        {collectibleBanner?.kind === "cap" && (
          <span
            role="status"
            aria-live="polite"
            className="absolute bottom-3 left-4 z-30 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-[#E9B84A]/35 bg-[#140F08]/90 px-2.5 text-[0.625rem] font-semibold text-[#D8B66A] backdrop-blur-sm"
          >
            <Ban className="size-3" strokeWidth={2.2} aria-hidden="true" />
            Daily collectible cap reached
          </span>
        )}

      </div>

      <div className="px-5 pt-4">
        <div className="flex flex-col items-start gap-3 min-[380px]:flex-row min-[380px]:items-start min-[380px]:justify-between min-[380px]:gap-4">
          <div className="w-full min-w-0 min-[380px]:w-auto">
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
            <p className="mt-1.5 text-[0.7rem] text-[#8F8574]">Total distance</p>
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
              <span className="mt-0.5 block text-[0.6875rem] leading-tight text-[#8D8069]">
                {streakLabel}
              </span>
            </span>
          </button>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between gap-4 text-[0.6875rem] text-[#8F8574] max-[399px]:flex-col max-[399px]:items-start max-[399px]:gap-1">
            <span className="truncate max-[399px]:max-w-full">{previousLabel}</span>
            <span className="shrink-0 tabular-nums text-[#B99A5B]">
              {progress.next ? `${formatDistance(progress.remaining)} to next` : "All markers cleared"}
            </span>
            <span className="truncate text-right max-[399px]:max-w-full max-[399px]:text-left">{nextLabel}</span>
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
            <h2 className="text-[0.88rem] font-semibold tracking-[-0.01em] text-[#E8DDC8]">
              Today’s quests
            </h2>
            <span className="text-[0.6875rem] text-[#8F8574]">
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

              const distance = done
                ? (journeyAwards(currentUser)[task.id]?.[today]?.meters ??
                  distanceForTask(task, streakDays))
                : buffedQuestAward({
                    task,
                    earnedToday,
                    streakDays: projectedStreakDays,
                    buff,
                  }).meters;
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
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[0.6875rem] text-[#8F8574]">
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
                      "shrink-0 text-right text-[0.7rem] font-semibold tabular-nums",
                      done ? "text-[#8F8574]" : "text-[#D8B66A]"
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
