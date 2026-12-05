import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Bell, Check, ChevronLeft, Flame, MoreHorizontal, Pencil, Timer, Trash2 } from "lucide-react";

import { CommandTrigger } from "@/components/command-palette";
import FocusDialog from "@/components/focus-dialog";
import NotificationsDialog from "@/components/notifications-dialog";
import QuestDialog from "@/components/quest-dialog";
import QuestRunCutscene from "@/components/quest-run-cutscene";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DialogActions,
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/context/app-context";
import { usePageAdd } from "@/context/shell-context";
import { dayDiff, todayISO } from "@/lib/date";
import { computeStreak, habitInfo } from "@/lib/gamification";
import { buildNotifications } from "@/lib/notifications";
import { isTaskDone, sortTasksByUrgency } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "one-time", label: "One-time" },
  { value: "habits", label: "Habits" },
];

const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time",
};

function dueLabel(iso, today) {
  if (!iso) return null;
  const days = dayDiff(today, iso);
  if (days < 0) return { text: "Overdue", overdue: true };
  if (days === 0) return { text: "Due today", overdue: false };
  if (days === 1) return { text: "Due tomorrow", overdue: false };
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return {
    text:
      "Due " +
      date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: year === new Date().getFullYear() ? undefined : "numeric",
      }),
    overdue: false,
  };
}

function QuestCard({ task, done, today, highlighted, onToggle, onEdit, onDelete, onFocus }) {
  const due = task.frequency === "one-time" ? dueLabel(task.dueDate, today) : null;
  const streak = computeStreak(task.completedDates ?? [], task.frequency);
  const habit = habitInfo(task);

  return (
    <article
      id={`quest-${task.id}`}
      className={cn(
        "scroll-mt-7 rounded-[1.6rem] border bg-[#0D0905]/75 p-4 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5",
        done
          ? "border-[#E9B84A]/20 hover:shadow-[0_18px_40px_-32px_rgba(233,184,74,0.6)]"
          : "border-[#E9B84A]/45 hover:border-[#E9B84A]/60 hover:shadow-[0_18px_40px_-30px_rgba(233,184,74,0.55)]",
        highlighted && "border-[#E9C46A]/70 ring-2 ring-[#E9B84A]/35 ring-offset-2 ring-offset-[#0A0703]"
      )}
    >
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={done}
          aria-label={(done ? "Mark as not done: " : "Complete: ") + task.title}
          className={cn(
            "vq-quest-check mt-0.5 grid size-11 shrink-0 place-items-center rounded-full border transition-[transform,border-color,background-color,box-shadow] duration-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
            done
              ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204] shadow-[0_0_20px_rgba(233,184,74,0.24)]"
              : "border-[#6D6454] bg-[#0B0804] hover:border-[#E9B84A]/60"
          )}
        >
          {done && <Check className="vq-check-in size-4" strokeWidth={3} />}
        </button>

        <div className="min-w-0 flex-1 pt-0.5">
          <h2
            className={cn(
              "line-clamp-2 text-[1.18rem] font-semibold leading-tight tracking-[-0.01em]",
              done
                ? "text-[#8E8574] line-through decoration-[#8E8574]/40"
                : "text-[#F7EFDD]"
            )}
          >
            {task.title}
          </h2>

          {task.description && (
            <p className="mt-1 line-clamp-2 text-[0.86rem] leading-snug text-[#9A8F7B]">
              {task.description}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[0.7rem] font-medium text-[#D6C9B2]">
              {FREQUENCY_LABEL[task.frequency] || "Daily"}
            </span>
            {habit.isHabit && (
              <span
                title={`Earned after ${habit.target} consecutive ${
                  task.frequency === "weekly" ? "weeks" : "days"
                }`}
                className="rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/10 px-2.5 py-1 text-[0.7rem] font-semibold text-[#E9C46A]"
              >
                Habit
              </span>
            )}
            {streak.current > 1 && (
              <span
                title={`${streak.current}-${task.frequency === "weekly" ? "week" : "day"} streak on this quest`}
                className="inline-flex items-center gap-1 rounded-full bg-[#E9B84A]/10 px-2.5 py-1 text-[0.7rem] font-semibold text-[#E9C46A]"
              >
                <Flame className="size-3" fill="currentColor" strokeWidth={0} aria-hidden />
                {streak.current}
                {task.frequency === "weekly" ? "w" : "d"} streak
              </span>
            )}
            <span
              className={cn(
                "rounded-full px-2.5 py-1 text-[0.7rem] font-semibold",
                done
                  ? "bg-white/[0.03] text-[#8F8574]"
                  : "bg-[#E9B84A]/12 text-[#E0B04A]"
              )}
            >
              +{task.xpReward}XP
            </span>
            {due && (
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[0.7rem] font-medium",
                  due.overdue && !done
                    ? "bg-[#E9A28C]/10 text-[#E9A28C]"
                    : "bg-white/[0.04] text-[#A99D88]"
                )}
              >
                {done ? "Completed" : due.text}
              </span>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!done && (
            <button
              type="button"
              onClick={() => onFocus(task)}
              aria-label={"Start a focus session for " + task.title}
              title="Focus session"
              className="-mr-1 grid size-11 place-items-center rounded-full text-[#B7A98D] transition-colors hover:bg-[#E9B84A]/10 hover:text-[#E9C46A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 active:scale-95"
            >
              <Timer className="size-[17px]" strokeWidth={1.9} />
            </button>
          )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={"Options for " + task.title}
              className="-mr-1 -mt-0.5 grid size-11 shrink-0 place-items-center rounded-full text-[#CFC2AA] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
            >
              <MoreHorizontal className="size-[18px]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            sideOffset={6}
            className="w-44 rounded-2xl border-[#E9B84A]/20 bg-[#130E08] p-1.5 text-[#F6EEDC] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
          >
            <DropdownMenuItem
              onSelect={() => onEdit(task)}
              className="gap-2 rounded-xl px-3 py-2 text-[0.82rem] focus:bg-white/[0.06] focus:text-[#F7EFDD]"
            >
              <Pencil className="size-3.5" />
              Edit quest
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onDelete(task)}
              className="gap-2 rounded-xl px-3 py-2 text-[0.82rem] text-[#E9A28C] focus:bg-[#E9A28C]/10 focus:text-[#E9A28C]"
            >
              <Trash2 className="size-3.5" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      </div>
    </article>
  );
}

export default function Quests() {
  const {
    currentUser,
    preferences,
    userTasks,
    userEvents,
    toggleTaskComplete,
    deleteTask,
    lastAward,
    clearLastAward,
  } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedTaskId = searchParams.get("quest");
  const wantsNewQuest = searchParams.get("new") === "quest";

  const [filter, setFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [focusTask, setFocusTask] = useState(null);
  const [focusOpen, setFocusOpen] = useState(false);
  const [highlightedTaskId, setHighlightedTaskId] = useState(null);
  const [cutscene, setCutscene] = useState(null);
  const pendingCutsceneRef = useRef(null);

  useEffect(() => {
    const pending = pendingCutsceneRef.current;
    if (!pending || !lastAward || lastAward.id === pending.previousAwardId) return;

    pendingCutsceneRef.current = null;
    if (!lastAward.meters) return;
    setCutscene({
      award: lastAward,
      task: { ...pending.task, xpReward: lastAward.xpAwarded ?? pending.task.xpReward },
    });
  }, [lastAward]);

  usePageAdd({ addLabel: "Add quest", onAdd: () => setAddOpen(true) });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Quests · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!focusedTaskId) return undefined;

    setFilter("all");
    setHighlightedTaskId(focusedTaskId);

    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(`quest-${focusedTaskId}`);
      if (!target) return;
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "center",
      });
    });
    const timer = window.setTimeout(() => {
      setHighlightedTaskId(null);
      const next = new URLSearchParams(searchParams);
      next.delete("quest");
      setSearchParams(next, { replace: true });
    }, 3200);

    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [focusedTaskId]);

  useEffect(() => {
    if (!wantsNewQuest) return;
    setAddOpen(true);
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [wantsNewQuest]);

  const today = currentUser?.today || todayISO();

  const filteredTasks = sortTasksByUrgency(
    userTasks.filter((task) => {
      if (filter === "habits") return habitInfo(task).isHabit;
      if (filter === "all") return true;
      return task.frequency === filter;
    }),
    today
  );

  const notifications = buildNotifications(userTasks, userEvents);
  const hasAttention =
    preferences.notificationDot && notifications.some((item) => item.attention);
  const attentionCount = notifications.filter((item) => item.attention).length;

  function openEdit(task) {
    setEditTask(task);
    setEditOpen(true);
  }

  function toggleQuest(task) {
    if (isTaskDone(task, today)) {
      pendingCutsceneRef.current = null;
      toggleTaskComplete(task.id);
      return;
    }

    pendingCutsceneRef.current = {
      task: { id: task.id, title: task.title, xpReward: task.xpReward },
      previousAwardId: lastAward?.id ?? null,
    };
    toggleTaskComplete(task.id);
  }

  function closeCutscene() {
    const awardId = cutscene?.award?.id;
    setCutscene(null);
    if (awardId && lastAward?.id === awardId) clearLastAward();
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  const activeFilter = FILTERS.find((item) => item.value === filter);

  return (
    <>
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          aria-label="Back to dashboard"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F6EEDC]/[0.07] text-[#F6EEDC] transition-colors hover:bg-[#F6EEDC]/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
        >
          <ChevronLeft className="size-[22px]" strokeWidth={2} />
        </button>

        <h1 className="min-w-0 flex-1 truncate text-[clamp(2.3rem,10vw,2.75rem)] font-semibold leading-none tracking-[-0.045em] text-[#F7EFDD]">
          Quests
        </h1>

        <CommandTrigger />

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={hasAttention ? `Notifications, ${attentionCount} unread` : "Notifications"}
          className="relative -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
        >
          <Bell className="size-[22px]" strokeWidth={1.7} />
          {hasAttention && (
            <span
              aria-hidden
              className="absolute right-2.5 top-2.5 size-1.5 rounded-full bg-[#E9B84A] ring-2 ring-[#0A0703]"
            />
          )}
        </button>
      </header>

      <div
        role="group"
        aria-label="Filter quests"
        className="mt-7 grid grid-cols-5 gap-1 rounded-full border border-[#E9B84A]/35 bg-[#0B0804]/50 p-1.5"
      >
        {FILTERS.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={cn(
              "h-11 rounded-full text-[0.72rem] font-semibold tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 sm:text-[0.8rem]",
              filter === item.value
                ? "bg-[#2B251B] text-[#F7EFDD] shadow-[inset_0_1px_0_rgba(255,244,205,0.07)]"
                : "text-[#CFC2AA] hover:text-[#F7EFDD]"
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="mt-5 rounded-[1.6rem] border border-dashed border-[#E9B84A]/20 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#D8CDB6]">
            {filter === "all"
              ? "Nothing on the board yet"
              : filter === "habits"
                ? "No habits yet"
                : "No " + activeFilter.label.toLowerCase() + " quests"}
          </p>
          {filter === "habits" && (
            <p className="mx-auto mt-2 max-w-[19rem] text-[0.72rem] leading-relaxed text-[#8B8170]">
              Complete a daily quest three days in a row, or a weekly quest three
              weeks in a row.
            </p>
          )}
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="vq-gold-button mt-5 inline-flex h-11 items-center justify-center rounded-full px-5 text-xs font-semibold"
          >
            Add a quest
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-3.5">
          {filteredTasks.map((task) => (
            <QuestCard
              key={task.id}
              task={task}
              done={isTaskDone(task, today)}
              today={today}
              highlighted={highlightedTaskId === task.id}
              onToggle={() => toggleQuest(task)}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onFocus={(nextTask) => {
                setFocusTask(nextTask);
                setFocusOpen(true);
              }}
            />
          ))}
        </div>
      )}

      {!cutscene && (
        <FocusDialog
          task={focusTask}
          open={focusOpen}
          onOpenChange={setFocusOpen}
          onComplete={(taskId) => {
            const task = userTasks.find((item) => item.id === taskId);
            setFocusOpen(false);
            if (task) toggleQuest(task);
          }}
        />
      )}

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

      <QuestDialog open={addOpen} onOpenChange={setAddOpen} />
      <QuestDialog open={editOpen} task={editTask} onOpenChange={setEditOpen} />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent showCloseButton={false} className={dialogShellClass}>
          <DialogBackdrop />

          <DialogHeaderBlock
            eyebrow="Remove quest"
            title="Delete this quest?"
            description="You can undo this right after."
          />

          <div className="relative px-6 pt-5">
            <div className="flex items-start gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
              <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rotate-45 bg-[#E9A28C]/70" />
              <p className="min-w-0 text-[0.9rem] font-medium leading-snug text-[#F2E9D7]">
                {deleteTarget?.title}
              </p>
            </div>

            <DialogActions
              onCancel={() => setDeleteTarget(null)}
              submitLabel="Delete quest"
              submitType="button"
              onSubmit={() => {
                if (deleteTarget) deleteTask(deleteTarget.id);
                setDeleteTarget(null);
              }}
              tone="danger"
            />
          </div>
        </DialogContent>
      </Dialog>

      {cutscene && (
        <QuestRunCutscene
          award={cutscene.award}
          task={cutscene.task}
          onClose={closeCutscene}
        />
      )}
    </>
  );
}
