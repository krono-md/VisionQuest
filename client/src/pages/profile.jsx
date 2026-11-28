import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Award,
  Bell,
  CalendarDays,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  LogOut,
  Rocket,
  Target,
  Trophy,
  Wrench,
  Zap,
} from "lucide-react";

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
import { useApp } from "@/context/app-context";
import {
  BADGES,
  XP_PER_LEVEL,
  computeStreak,
  levelFromXP,
} from "@/lib/gamification";
import { buildNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";

const BADGE_ICONS = {
  "first-task": Rocket,
  "streak-3": Flame,
  "streak-7": Zap,
  "streak-30": Trophy,
  "level-5": Compass,
  "level-10": Crown,
  "tasks-10": Wrench,
  "tasks-50": Target,
  "first-event": CalendarDays,
  "event-ready": CheckCircle2,
};

const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

function formatMemberSince(iso) {
  if (!iso) return "recently";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "recently";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function Stat({ value, label }) {
  return (
    <div className="rounded-[1.35rem] border border-[#E9B84A]/30 bg-[#0B0804]/50 px-2 py-5 text-center">
      <p className="text-[1.75rem] font-semibold leading-none tracking-[-0.035em] text-[#F7EFDD]">
        {value}
      </p>
      <p className="mt-2 text-[0.76rem] leading-tight text-[#A99D88]">{label}</p>
    </div>
  );
}

function BadgeHex({ badge, earned, onSelect }) {
  const Icon = BADGE_ICONS[badge.id] ?? Award;

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-haspopup="dialog"
      aria-label={
        badge.name +
        (earned ? ", earned. " : ", locked. ") +
        badge.description
      }
      title={badge.name + ": " + badge.description}
      className="group shrink-0 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0905]"
    >
      <span
        aria-hidden
        style={{ clipPath: HEX_CLIP }}
        className={cn(
          "grid h-[5.2rem] w-[4.55rem] place-items-center transition-transform duration-200 group-hover:-translate-y-0.5",
          earned
            ? "bg-[linear-gradient(180deg,#F3CE72_0%,#DDAE39_100%)] text-[#201502]"
            : "bg-[linear-gradient(180deg,#D5D1C8_0%,#BDB8AE_100%)] text-[#777064]"
        )}
      >
        <Icon
          className={cn("size-6", earned ? "opacity-90" : "opacity-65")}
          strokeWidth={1.8}
        />
      </span>
    </button>
  );
}

function BadgeHoneycomb({ earned, onSelectBadge }) {
  const rows = [];
  for (let index = 0; index < BADGES.length; ) {
    const size = rows.length % 2 === 0 ? 3 : 2;
    rows.push(BADGES.slice(index, index + size));
    index += size;
  }

  return (
    <div className="mt-6 flex flex-col items-center">
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className={cn(
            "flex items-center justify-center gap-1.5",
            rowIndex > 0 && "-mt-[1.15rem]"
          )}
        >
          {row.map((badge) => (
            <BadgeHex
              key={badge.id}
              badge={badge}
              earned={earned.has(badge.id)}
              onSelect={() => onSelectBadge(badge)}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function Profile() {
  const { currentUser, userTasks, userEvents, logout } = useApp();
  const navigate = useNavigate();

  const [addOpen, setAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState(null);

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Profile · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  if (!currentUser) return <Navigate to="/login" replace />;

  const level = levelFromXP(currentUser.totalXP ?? 0);
  const xp = (currentUser.totalXP ?? 0) % XP_PER_LEVEL;
  const completions = userTasks.reduce(
    (total, task) => total + (task.completedDates?.length ?? 0),
    0
  );
  const bestStreak = userTasks.reduce(
    (best, task) =>
      Math.max(best, computeStreak(task.completedDates ?? [], task.frequency).longest),
    0
  );
  const earned = new Set(currentUser.unlockedBadges ?? []);
  const badgeCount = BADGES.filter((badge) => earned.has(badge.id)).length;
  const initials =
    currentUser.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "V";
  const notifications = buildNotifications(userTasks, userEvents);
  const selectedEarned = selectedBadge ? earned.has(selectedBadge.id) : false;
  const SelectedIcon = selectedBadge
    ? BADGE_ICONS[selectedBadge.id] ?? Award
    : Award;

  function handleNavigate(id) {
    if (id === "profile") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    navigate(id === "home" ? "/dashboard" : "/" + id);
  }

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <AppShell active="profile" onNavigate={handleNavigate} onAdd={() => setAddOpen(true)}>
      <header className="flex justify-end">
        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label="Notifications"
          className="-mr-2 grid size-11 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
        >
          <Bell className="size-[22px]" strokeWidth={1.7} />
        </button>
      </header>

      <div className="mt-5 flex justify-center">
        <div className="relative">
          <div
            aria-hidden
            className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.26),transparent_68%)] blur-2xl"
          />
          <div className="relative grid size-[7.6rem] place-items-center rounded-full border-[3px] border-[#E9B84A] bg-[#0D0905] p-[3px] shadow-[0_0_40px_-10px_rgba(233,184,74,0.4)]">
            <div className="grid size-full place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_20%,#3B2D1B,#17110A_58%,#090603)]">
              {currentUser.avatar ? (
                <img
                  src={currentUser.avatar}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <span className="text-[2.4rem] font-semibold tracking-[-0.04em] text-[#E9B84A]">
                  {initials}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <section className="mt-2 rounded-[1.8rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)]">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="break-words text-[1.7rem] font-semibold leading-tight tracking-[-0.035em] text-[#F7EFDD]">
              {currentUser.name}
            </h1>
            <p className="mt-1 break-all text-[0.88rem] leading-snug text-[#A99D88]">
              {currentUser.email}
            </p>
            <p className="mt-0.5 text-[0.78rem] text-[#8B8170]">
              Member since {formatMemberSince(currentUser.createdAt)}
            </p>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-[1.12rem] font-semibold uppercase tracking-[0.02em] text-[#F7EFDD]">
              Level {level}
            </p>
            <p className="mt-1 text-[0.8rem] text-[#948A78]">
              {xp} / {XP_PER_LEVEL} XP
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <Stat value={bestStreak + "d"} label="Best streak" />
          <Stat value={completions} label="Completions" />
          <Stat value={badgeCount + "/" + BADGES.length} label="Badges" />
        </div>
      </section>

      <section className="mt-6 rounded-[1.8rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 pb-8">
        <h2 className="text-[1.25rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]">
          Badges
        </h2>
        <BadgeHoneycomb earned={earned} onSelectBadge={setSelectedBadge} />
      </section>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-11 items-center gap-2 rounded-full px-5 text-xs font-medium text-[#8F8574] transition-colors hover:bg-white/[0.03] hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
        >
          <LogOut className="size-3.5" />
          Log out
        </button>
      </div>

      <Dialog
        open={Boolean(selectedBadge)}
        onOpenChange={(open) => {
          if (!open) setSelectedBadge(null);
        }}
      >
        <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
          {selectedBadge && (
            <>
              <div className="flex items-center gap-4">
                <span
                  aria-hidden
                  style={{ clipPath: HEX_CLIP }}
                  className={cn(
                    "grid h-[5.8rem] w-[5.1rem] shrink-0 place-items-center",
                    selectedEarned
                      ? "bg-[linear-gradient(180deg,#F3CE72_0%,#DDAE39_100%)] text-[#201502]"
                      : "bg-[linear-gradient(180deg,#D5D1C8_0%,#BDB8AE_100%)] text-[#777064]"
                  )}
                >
                  <SelectedIcon className="size-8" strokeWidth={1.7} />
                </span>

                <DialogHeader className="min-w-0 flex-1 pr-5 text-left">
                  <DialogTitle className="text-[1.2rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
                    {selectedBadge.name}
                  </DialogTitle>
                  <DialogDescription className="text-sm leading-relaxed text-[#958A77]">
                    {selectedBadge.description}
                  </DialogDescription>
                </DialogHeader>
              </div>

              <p
                className={cn(
                  "mt-5 inline-flex w-fit items-center rounded-full px-3 py-1 text-[0.72rem] font-semibold",
                  selectedEarned
                    ? "bg-[#E9B84A]/12 text-[#E9C46A]"
                    : "bg-white/[0.04] text-[#8B8170]"
                )}
              >
                {selectedEarned ? "Earned" : "Not earned yet"}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

      <QuestDialog open={addOpen} onOpenChange={setAddOpen} />
    </AppShell>
  );
}
