import { useEffect, useRef, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";

import RunScene from "@/components/run-scene";
import { useApp } from "@/context/app-context";
import {
  characterById,
  formatDistance,
  formatDistanceGain,
  nextMilestone,
} from "@/lib/journey";
import { rarityById } from "@/lib/collectibles";
import { CELEBRATION_MS, runDurationForMeters } from "@/lib/journey-run";
import { cn } from "@/lib/utils";
import { collectibleIcon } from "@/lib/collectible-icons";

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
  const [runSpec, setRunSpec] = useState(null);
  const dialogRef = useRef(null);
  const continueRef = useRef(null);
  const totalRef = useRef(null);
  const progressRef = useRef(null);
  const previousRef = useRef(null);
  const nextRef = useRef(null);
  const timerRef = useRef(0);
  const before = award?.totalBefore ?? 0;
  const after = award?.totalAfter ?? before;
  const xp = Number(task?.xpReward) || 0;
  const [regionBanner, setRegionBanner] = useState(null);
  const regionBannerTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(regionBannerTimer.current), []);

  function handleRegionEnter(region) {
    setRegionBanner(region);
    window.clearTimeout(regionBannerTimer.current);
    regionBannerTimer.current = window.setTimeout(() => setRegionBanner(null), 3200);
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

  useEffect(() => {
    if (!award) return undefined;

    if (reduceMotion) {
      setDisplayTotal(after);
      updateHud(1);
      setPhase("complete");
      return undefined;
    }

    setDisplayTotal(before);
    setPhase("running");
    updateHud(0);
    setRunSpec({
      id: award.id ?? `${before}-${after}`,
      from: before,
      to: after,
      durationMs: runDurationForMeters(award.meters ?? 0),
    });

    return () => window.clearTimeout(timerRef.current);
  }, [award?.id, before, after, reduceMotion]);

  function handleRunEnd() {
    updateHud(1);
    setDisplayTotal(after);
    setPhase("celebrating");
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setPhase("complete"), CELEBRATION_MS);
  }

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
      <RunScene
        variant="cutscene"
        characterId={character.id}
        meters={displayTotal}
        run={runSpec}
        celebrating={phase === "celebrating" || (reduceMotion && phase === "complete")}
        reduceMotion={reduceMotion}
        onProgress={updateHud}
        onRunEnd={handleRunEnd}
        onRegionEnter={handleRegionEnter}
        className="vq-cutscene-canvas"
      />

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
              {regionBanner && (
                <span className="vq-cutscene-region">
                  Entering {regionBanner.name}
                </span>
              )}
              {award.collectibleCapped && (
                <span className="vq-cutscene-milestone">Daily collectible cap reached</span>
              )}
              {award.drop && (
                <span
                  className="vq-cutscene-loot"
                  style={{ "--loot-color": rarityById(award.drop.rarity).color }}
                >
                  <LootIcon item={award.drop} />
                  {award.drop.name}
                  <span className="vq-cutscene-loot-rarity">
                    {rarityById(award.drop.rarity).name}
                  </span>
                </span>
              )}
            </div>
          </div>

          <button type="button" onClick={onClose} className="vq-cutscene-skip">
            Skip
            <span aria-hidden="true">Esc</span>
          </button>
        </header>

        <div className="vq-cutscene-stage" aria-hidden="true" />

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
