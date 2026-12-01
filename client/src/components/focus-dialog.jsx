import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, X } from "lucide-react";

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { DialogBackdrop, dialogShellClass } from "@/components/dialog-kit";
import { todayISO } from "@/lib/date";
import { isTaskDone } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const PRESETS = [15, 25, 50];
const DEFAULT_CUSTOM = { hours: 0, minutes: 30, seconds: 0 };
const CUSTOM_STORAGE_KEY = "vq-focus-custom";
const RADIUS = 62;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

function clampUnit(value, max) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(max, Math.max(0, Math.floor(number)));
}

function partsToSeconds({ hours = 0, minutes = 0, seconds = 0 }) {
  return hours * 3600 + minutes * 60 + seconds;
}

function loadCustomTime() {
  try {
    const saved = JSON.parse(localStorage.getItem(CUSTOM_STORAGE_KEY));
    if (!saved || typeof saved !== "object") return { ...DEFAULT_CUSTOM };
    return {
      hours: clampUnit(saved.hours, 23),
      minutes: clampUnit(saved.minutes, 59),
      seconds: clampUnit(saved.seconds, 59),
    };
  } catch {
    return { ...DEFAULT_CUSTOM };
  }
}

function formatClock(totalSeconds) {
  const total = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function TimeField({ unit, label, value, max, disabled, onChange }) {
  return (
    <label className="flex items-center gap-1">
      <input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={2}
        value={String(value).padStart(2, "0")}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").slice(-2);
          onChange(digits ? Math.min(max, Number(digits)) : 0);
        }}
        onFocus={(event) => event.currentTarget.select()}
        onKeyDown={(event) => {
          if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
          event.preventDefault();
          const step = event.key === "ArrowUp" ? 1 : -1;
          onChange(Math.min(max, Math.max(0, value + step)));
        }}
        disabled={disabled}
        aria-label={label}
        className="h-10 w-10 rounded-xl border border-white/[0.09] bg-black/20 text-center font-sans text-[1.1rem] tabular-nums text-[#F7EFDD] outline-none transition-colors focus:border-[#E9B84A]/45 focus:ring-2 focus:ring-[#E9B84A]/15 disabled:opacity-45"
      />
      <span
        aria-hidden
        className="text-[0.55rem] font-semibold uppercase tracking-[0.12em] text-[#6E6555]"
      >
        {unit}
      </span>
    </label>
  );
}

export default function FocusDialog({ task, open, onOpenChange, onComplete }) {
  const [duration, setDuration] = useState(25 * 60);
  const [remaining, setRemaining] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [customOpen, setCustomOpen] = useState(false);
  const [custom, setCustom] = useState(loadCustomTime);
  const endAtRef = useRef(0);

  const done = task ? isTaskDone(task, todayISO()) : false;
  const finished = remaining === 0;
  const activePreset = PRESETS.find((value) => value * 60 === duration);
  const elapsed = duration > 0 ? (duration - remaining) / duration : 0;
  const progress = Math.max(0, Math.min(1, elapsed));

  useEffect(() => {
    if (!open) return;
    setDuration(25 * 60);
    setRemaining(25 * 60);
    setRunning(false);
    setCustomOpen(false);
    endAtRef.current = 0;
  }, [open, task?.id]);

  useEffect(() => {
    if (!open || !running) return undefined;

    const tick = () => {
      const next = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(next);
      if (next === 0) setRunning(false);
    };

    tick();
    const interval = window.setInterval(tick, 250);

    return () => window.clearInterval(interval);
  }, [open, running]);

  function selectPreset(nextMinutes) {
    if (running) return;
    const nextDuration = nextMinutes * 60;
    setCustomOpen(false);
    setDuration(nextDuration);
    setRemaining(nextDuration);
  }

  function selectCustom() {
    if (running) return;
    const nextDuration = partsToSeconds(custom);
    setCustomOpen(true);
    setDuration(nextDuration);
    setRemaining(nextDuration);
  }

  function updateCustom(unit, value) {
    if (running) return;
    const next = { ...custom, [unit]: value };
    const nextDuration = partsToSeconds(next);
    setCustom(next);
    setDuration(nextDuration);
    setRemaining(nextDuration);
    try {
      localStorage.setItem(CUSTOM_STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* Storage can be unavailable in private browsing. */
    }
  }

  function toggleTimer() {
    if (running) {
      const next = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000));
      setRemaining(next);
      setRunning(false);
      return;
    }

    if (remaining <= 0) return;
    endAtRef.current = Date.now() + remaining * 1000;
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setRemaining(duration);
    endAtRef.current = 0;
  }

  function handleComplete() {
    if (!task || done) return;
    onComplete?.(task.id);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(
          dialogShellClass,
          "max-h-[calc(100svh-2rem)] overflow-y-auto overscroll-contain sm:max-w-[23.5rem]"
        )}
      >
        <DialogBackdrop />

        <DialogDescription className="sr-only">
          A focus timer for {task?.title ?? "this quest"}.
        </DialogDescription>

        <div className="relative px-6 pb-6 pt-6">
          <div className="flex items-start justify-between gap-4">
            <DialogTitle className="font-heading text-[1.6rem] font-semibold leading-[1.05] tracking-[-0.035em] text-[#F7EFDD]">
              Focus
            </DialogTitle>

            <DialogClose asChild>
              <button
                type="button"
                className="-mr-1 -mt-0.5 grid size-9 shrink-0 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-[#A99D88] transition-colors hover:border-white/20 hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
              >
                <X className="size-[15px]" strokeWidth={2.2} />
                <span className="sr-only">Close</span>
              </button>
            </DialogClose>
          </div>

          <div className="mt-7">
            <p className="text-[1.15rem] font-semibold leading-snug tracking-[-0.02em] text-[#F3EBD9]">
              {task?.title}
            </p>
            <p className="mt-1 text-[0.72rem] text-[#8F8574]">
              {FREQUENCY_LABEL[task?.frequency] || "Daily"}
              <span className="text-[#6E6555]"> · </span>
              +{task?.xpReward ?? 0} XP
            </p>
          </div>

          <div className="relative mx-auto mt-6 grid size-[13.5rem] place-items-center">
            {running && (
              <div
                aria-hidden
                className="vq-focus-breathe absolute inset-3 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.16),transparent_66%)]"
              />
            )}

            <svg
              viewBox="0 0 144 144"
              className="absolute inset-0 size-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="72"
                cy="72"
                r={RADIUS}
                fill="none"
                stroke="rgba(246,238,220,0.08)"
                strokeWidth="3"
              />
              <circle
                cx="72"
                cy="72"
                r={RADIUS}
                fill="none"
                stroke="#E9B84A"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={CIRCUMFERENCE}
                strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
                className="transition-[stroke-dashoffset] duration-300 ease-linear"
              />
            </svg>

            <div className="relative text-center" aria-label={`${formatClock(remaining)} remaining`}>
              <span
                className={cn(
                  "block font-sans font-medium leading-none tracking-[-0.04em] tabular-nums text-[#F7EFDD]",
                  duration >= 3600 ? "text-[2.15rem]" : "text-[2.75rem]"
                )}
              >
                {formatClock(remaining)}
              </span>
              <span className="mt-2 block text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-[#8F8574]">
                {duration === 0
                  ? "Set time"
                  : finished
                    ? "Time"
                    : running
                      ? "In progress"
                      : "Ready"}
              </span>
            </div>
          </div>

          <div className="mt-5 flex justify-center gap-1.5">
            {PRESETS.map((value) => {
              const active = !customOpen && activePreset === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => selectPreset(value)}
                  disabled={running}
                  aria-pressed={active}
                  className={cn(
                    "h-8 rounded-full border px-3 text-[0.68rem] font-medium tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 disabled:cursor-not-allowed disabled:opacity-45",
                    active
                      ? "border-[#E9B84A]/45 bg-[#E9B84A]/10 text-[#E9C46A]"
                      : "border-white/[0.08] text-[#8F8574] hover:border-white/20 hover:text-[#D8CDB6]"
                  )}
                >
                  {value} min
                </button>
              );
            })}

            <button
              type="button"
              onClick={selectCustom}
              disabled={running}
              aria-pressed={customOpen}
              className={cn(
                "h-8 rounded-full border px-3 text-[0.68rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 disabled:cursor-not-allowed disabled:opacity-45",
                customOpen
                  ? "border-[#E9B84A]/45 bg-[#E9B84A]/10 text-[#E9C46A]"
                  : "border-white/[0.08] text-[#8F8574] hover:border-white/20 hover:text-[#D8CDB6]"
              )}
            >
              Custom
            </button>
          </div>

          {customOpen && (
            <div
              role="group"
              aria-label="Custom timer duration"
              className="mt-3 rounded-2xl border border-white/[0.08] bg-white/[0.025] px-3 py-2.5"
            >
              <div className="flex items-center justify-center gap-1.5">
                <TimeField
                  unit="h"
                  label="Hours"
                  value={custom.hours}
                  max={23}
                  disabled={running}
                  onChange={(value) => updateCustom("hours", value)}
                />
                <span aria-hidden className="text-[0.9rem] text-[#6E6555]">
                  :
                </span>
                <TimeField
                  unit="m"
                  label="Minutes"
                  value={custom.minutes}
                  max={59}
                  disabled={running}
                  onChange={(value) => updateCustom("minutes", value)}
                />
                <span aria-hidden className="text-[0.9rem] text-[#6E6555]">
                  :
                </span>
                <TimeField
                  unit="s"
                  label="Seconds"
                  value={custom.seconds}
                  max={59}
                  disabled={running}
                  onChange={(value) => updateCustom("seconds", value)}
                />
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTimer}
              disabled={finished}
              className={cn(
                "flex h-11 flex-1 items-center justify-center gap-2 rounded-full text-[0.86rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 disabled:cursor-not-allowed disabled:opacity-45",
                running
                  ? "border border-white/10 text-[#D8CDB6] hover:border-white/20 hover:bg-white/[0.04]"
                  : "vq-gold-button"
              )}
            >
              {running ? (
                <Pause className="size-3.5" strokeWidth={2.4} />
              ) : (
                <Play className="size-3.5" strokeWidth={2.4} />
              )}
              {duration === 0
                ? "Set a time"
                : running
                  ? "Pause"
                  : remaining < duration
                    ? "Resume"
                    : "Begin"}
            </button>

            <button
              type="button"
              onClick={reset}
              disabled={running || remaining === duration}
              aria-label="Reset timer"
              className="grid size-11 shrink-0 place-items-center rounded-full border border-white/10 text-[#A99D88] transition-colors hover:border-white/20 hover:text-[#F3EBD9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40 disabled:cursor-not-allowed disabled:opacity-35"
            >
              <RotateCcw className="size-4" strokeWidth={2} />
            </button>
          </div>

          <div className="mt-6 border-t border-white/[0.07] pt-4">
            <button
              type="button"
              onClick={handleComplete}
              disabled={done}
              className={cn(
                "flex h-12 w-full items-center justify-center rounded-full text-[0.9rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0A06]",
                done
                  ? "border border-[#E9B84A]/20 text-[#8F8574]"
                  : "vq-gold-button focus-visible:ring-[#E4B94A]/60"
              )}
            >
              {done ? "Quest complete" : "Complete quest"}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
