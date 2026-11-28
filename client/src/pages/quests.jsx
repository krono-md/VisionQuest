import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronLeft, Flame, MoreHorizontal, Pencil, Trash2 } from "lucide-react";

import AppShell from "@/components/app-shell";
import NotificationsDialog from "@/components/notifications-dialog";
import QuestDialog from "@/components/quest-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/context/app-context";
import { dayDiff, todayISO } from "@/lib/date";
import { computeStreak } from "@/lib/gamification";
import { buildNotifications } from "@/lib/notifications";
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

function isQuestDone(task, today) {
  if (task.frequency === "one-time") return task.completedDates.length > 0;
  return task.completedDates.includes(today);
}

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

function QuestCard({ task, done, today, onToggle, onEdit, onDelete }) {
  const due = task.frequency === "one-time" ? dueLabel(task.dueDate, today) : null;
  const streak = computeStreak(task.completedDates ?? [], task.frequency);

  return (
    <article
      className={cn(
        "rounded-[1.6rem] border bg-[#0D0905]/75 p-4 transition-colors",
        done
          ? "border-[#E9B84A]/20"
          : "border-[#E9B84A]/45 hover:border-[#E9B84A]/60"
      )}
    >
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={onToggle}
          aria-pressed={done}
          aria-label={(done ? "Mark as not done: " : "Complete: ") + task.title}
          className={cn(
            "mt-0.5 grid size-11 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
            done
              ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
              : "border-[#6D6454] bg-[#0B0804] hover:border-[#E9B84A]/60"
          )}
        >
          {done && <Check className="size-4" strokeWidth={3} />}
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
                  ? "bg-white/[0.03] text-[#7E7565]"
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
                {due.text}
              </span>
            )}
          </div>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={"Options for " + task.title}
              className="-mr-1 -mt-0.5 grid size-10 shrink-0 place-items-center rounded-full text-[#CFC2AA] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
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
    </article>
  );
}

export default function Quests() {
  const { currentUser, userTasks, userEvents, toggleTaskComplete, deleteTask } = useApp();
  const navigate = useNavigate();

  const [activeNav, setActiveNav] = useState("quests");
  const [filter, setFilter] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Quests · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const today = todayISO();

  const filteredTasks = userTasks.filter((task) => {
    if (filter === "habits") return task.taskType === "habit";
    if (filter === "all") return true;
    return task.frequency === filter;
  });

  const notifications = buildNotifications(userTasks, userEvents);

  function handleNavigate(id) {
    if (id === "home") {
      navigate("/dashboard");
      return;
    }

    if (id === "quests") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActiveNav("quests");
      return;
    }

    if (id === "events") {
      navigate("/events");
      return;
    }

    if (id === "profile") {
      navigate("/profile");
    }
  }

  function openEdit(task) {
    setEditTask(task);
    setEditOpen(true);
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  const activeFilter = FILTERS.find((item) => item.value === filter);

  return (
    <AppShell
      active={activeNav}
      onNavigate={handleNavigate}
      onAdd={() => setAddOpen(true)}
      addLabel="Add quest"
    >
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

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label="Notifications"
          className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
        >
          <Bell className="size-[22px]" strokeWidth={1.7} />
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
          <p className="mt-1 text-xs text-[#8B8170]">
            {filter === "all"
              ? "Add one to start building momentum."
              : "Try another filter, or add a new quest."}
          </p>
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
              done={isQuestDone(task, today)}
              today={today}
              onToggle={() => toggleTaskComplete(task.id)}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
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
        <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
          <DialogHeader>
            <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
              Delete quest?
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-[#958A77]">
              {deleteTarget ? "\u201c" + deleteTarget.title + "\u201d will be removed. This can\u2019t be undone." : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="h-11 rounded-full border border-white/10 text-sm font-medium text-[#D9CDB6] transition-colors hover:border-white/20 hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                deleteTask(deleteTarget.id);
                setDeleteTarget(null);
              }}
              className="h-11 rounded-full border border-[#E9A28C]/30 bg-[#E9A28C]/10 text-sm font-semibold text-[#E9A28C] transition-colors hover:bg-[#E9A28C]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
            >
              Delete
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
}
