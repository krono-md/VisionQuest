import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Popover as PopoverPrimitive } from "radix-ui";
import {
  Award,
  Bell,
  CalendarDays,
  Camera,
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

import AvatarDialog from "@/components/avatar-dialog";
import NotificationsDialog from "@/components/notifications-dialog";
import { StreakHeatmap, StreakMilestoneProgress } from "@/components/streak-card";
import { useApp } from "@/context/app-context";
import { todayISO } from "@/lib/date";
import {
  BADGES,
  XP_PER_LEVEL,
  computeActivityStreak,
  completionCounts,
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

function useWideBadgePreview() {
  const [wide, setWide] = useState(() =>
    typeof window === "undefined"
      ? true
      : window.matchMedia("(min-width: 768px)").matches
  );

  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return wide;
}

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
    <div className="px-1 text-center">
      <p className="text-[1.55rem] font-semibold leading-none tracking-[-0.035em] text-[#F7EFDD] tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-[0.68rem] leading-tight text-[#9D927E]">{label}</p>
    </div>
  );
}

function BadgeGlyph({ badge, earned, className, iconClassName }) {
  const Icon = BADGE_ICONS[badge.id] ?? Award;

  return (
    <span
      aria-hidden
      style={{ clipPath: HEX_CLIP }}
      className={cn(
        "relative block shrink-0",
        earned ? "bg-[#F7D98B]" : "bg-[#E9B84A]/15",
        className
      )}
    >
      <span
        style={{ clipPath: HEX_CLIP }}
        className={cn(
          "absolute inset-[1.5px] grid place-items-center",
          earned
            ? "bg-[linear-gradient(180deg,#F2C95F_0%,#C89415_100%)] text-[#201502]"
            : "bg-[linear-gradient(180deg,#211B12_0%,#0F0B06_100%)] text-[#8A7F6B]"
        )}
      >
        <Icon
          className={cn(iconClassName, earned ? "opacity-90" : "opacity-80")}
          strokeWidth={1.8}
        />
      </span>
    </span>
  );
}

function BadgeHex({
  badge,
  earned,
  open,
  side,
  fluid = false,
  onShow,
  onHide,
  onScheduleHide,
  onCancelHide,
  onToggle,
}) {
  const triggerRef = useRef(null);

  return (
    <PopoverPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onHide();
      }}
    >
      <PopoverPrimitive.Anchor asChild>
        <button
          ref={triggerRef}
          type="button"
          onClick={onToggle}
          onPointerEnter={(event) => {
            if (event.pointerType === "mouse") onShow();
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") onScheduleHide();
          }}
          onFocus={onShow}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              onScheduleHide();
            }
          }}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={
            badge.name +
            (earned ? ", earned. " : ", locked. ") +
            badge.description
          }
          className={cn(
            "group shrink-0 rounded-[1.2rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D0905]",
            fluid && "vq-badge-hex"
          )}
        >
          <BadgeGlyph
            badge={badge}
            earned={earned}
            className={cn(
              "transition-transform duration-300 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03] group-active:scale-100",
              fluid ? "h-full w-full" : "h-[5rem] w-[4.4rem]"
            )}
            iconClassName={fluid ? "vq-badge-hex-icon" : "size-6"}
          />
        </button>
      </PopoverPrimitive.Anchor>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          side={side}
          align="center"
          sideOffset={10}
          collisionPadding={12}
          onOpenAutoFocus={(event) => event.preventDefault()}
          onInteractOutside={(event) => {
            if (triggerRef.current?.contains(event.target)) {
              event.preventDefault();
            }
          }}
          onPointerEnter={onCancelHide}
          onPointerLeave={onScheduleHide}
          aria-label={
            badge.name +
            ". " +
            badge.description +
            ". " +
            (earned ? "Earned." : "Not earned yet.")
          }
          className="z-50 w-[15rem] max-w-[calc(100vw-1.5rem)] rounded-[1.15rem] border border-[#E9B84A]/25 bg-[#3A2C18]/60 p-3 text-[#F6EEDC] shadow-[0_24px_60px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.04] ring-inset backdrop-blur-2xl duration-150 outline-none data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
        >
          <div className="flex items-start gap-3">
            <BadgeGlyph
              badge={badge}
              earned={earned}
              className="h-[3.4rem] w-[3rem]"
              iconClassName="size-[1.1rem]"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[0.82rem] font-semibold leading-tight tracking-[-0.01em] text-[#F7EFDD]">
                {badge.name}
              </p>
              <p className="mt-1 text-[0.72rem] leading-snug text-[#A99D88]">
                {badge.description}
              </p>
              <span
                className={cn(
                  "mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[0.62rem] font-semibold",
                  earned
                    ? "bg-[#E9B84A]/12 text-[#E9C46A]"
                    : "bg-white/[0.05] text-[#B2A58F]"
                )}
              >
                <span
                  className={cn(
                    "size-1 rounded-full",
                    earned ? "bg-[#E9C46A]" : "bg-[#8A7F6B]"
                  )}
                />
                {earned ? "Earned" : "Not earned yet"}
              </span>
            </div>
          </div>
          <PopoverPrimitive.Arrow
            className="fill-[#3A2C18]/80"
            width={11}
            height={5}
          />
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

function BadgeHoneycomb({ earned }) {
  const [preview, setPreview] = useState(null);
  const closeTimer = useRef(null);
  const side = useWideBadgePreview() ? "right" : "top";

  useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    []
  );

  function cancelClose() {
    if (closeTimer.current) {
      clearTimeout(closeTimer.current);
      closeTimer.current = null;
    }
  }

  function showPreview(badge) {
    cancelClose();
    setPreview((current) =>
      current?.id === badge.id ? current : { id: badge.id, pinned: false }
    );
  }

  function hidePreview(badge) {
    cancelClose();
    setPreview((current) =>
      current?.id === badge.id ? null : current
    );
  }

  function scheduleClose() {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      setPreview((current) => (current?.pinned ? current : null));
    }, 160);
  }

  function togglePreview(badge) {
    cancelClose();
    setPreview((current) => {
      if (current?.id === badge.id) {
        return current.pinned ? null : { id: badge.id, pinned: true };
      }
      return { id: badge.id, pinned: true };
    });
  }

  const rows = [];
  for (let index = 0; index < BADGES.length; ) {
    const size = rows.length % 2 === 0 ? 3 : 2;
    rows.push(BADGES.slice(index, index + size));
    index += size;
  }

  return (
    <div className="mt-7 flex w-full flex-col items-center">
      {rows.map((row, rowIndex) => (
        <div
          key={rowIndex}
          className="vq-badge-row flex w-full items-center justify-center gap-2.5"
        >
          {row.map((badge) => (
            <BadgeHex
              key={badge.id}
              badge={badge}
              earned={earned.has(badge.id)}
              open={preview?.id === badge.id}
              side={side}
              fluid
              onShow={() => showPreview(badge)}
              onHide={() => hidePreview(badge)}
              onScheduleHide={scheduleClose}
              onCancelHide={cancelClose}
              onToggle={() => togglePreview(badge)}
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

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);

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
  const xpProgress = Math.min(100, Math.max(0, (xp / XP_PER_LEVEL) * 100));
  const completions = userTasks.reduce(
    (total, task) => total + (task.completedDates?.length ?? 0),
    0
  );
  const activityCounts = completionCounts(userTasks);
  const streak = computeActivityStreak(userTasks);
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
  const hasAttention = notifications.some((item) => item.attention);

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div className="pt-0.5">
          <p className="text-[0.64rem] font-semibold uppercase tracking-[0.28em] text-[#C6A45E]">
            Profile
          </p>
          <p className="mt-1.5 text-[0.8rem] leading-snug text-[#857C6C]">
            A snapshot of your journey.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label="Notifications"
          className="relative -mr-2 grid size-11 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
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

      <div className="relative mt-6">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-3 h-40 w-60 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.18),transparent_70%)] blur-2xl"
        />
        <div className="relative z-10 flex justify-center">
          <div className="relative">
            <div
              aria-hidden
              className="absolute -inset-3 rounded-full border border-[#E9B84A]/15"
            />
            <button
              type="button"
              onClick={() => setAvatarOpen(true)}
              aria-label="Change profile picture"
              className="group relative grid size-[6.9rem] place-items-center rounded-full border-2 border-[#E9B84A]/80 bg-[#0D0905] p-[3px] shadow-[0_0_46px_-8px_rgba(233,184,74,0.55)] transition-colors hover:border-[#F3D488] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0703]"
            >
              <span className="grid size-full place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_20%,#3B2D1B,#17110A_58%,#090603)]">
                {currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="text-[2.25rem] font-semibold tracking-[-0.04em] text-[#E9B84A]">
                    {initials}
                  </span>
                )}
              </span>
              <span
                aria-hidden
                className="absolute right-0 top-0 grid size-7 place-items-center rounded-full border border-[#E9B84A]/45 bg-[#171008] text-[#EAC46C] shadow-[0_4px_10px_rgba(0,0,0,0.55)] transition-colors group-hover:border-[#E9B84A]/80 group-hover:bg-[#221606]"
              >
                <Camera className="size-3.5" strokeWidth={1.9} />
              </span>
            </button>
            <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#E9B84A]/35 bg-[#171008] px-2.5 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.16em] text-[#EAC46C] shadow-[0_6px_16px_rgba(0,0,0,0.5)]">
              Level {level}
            </span>
          </div>
        </div>

        <section className="relative -mt-7 overflow-hidden rounded-[2rem] border border-[#E9B84A]/30 bg-[linear-gradient(180deg,rgba(31,22,10,0.94)_0%,rgba(12,9,5,0.94)_48%,rgba(10,7,3,0.96)_100%)] px-5 pb-5 pt-12 shadow-[0_26px_60px_-36px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,244,205,0.06)]">
          <div
            aria-hidden
            className="pointer-events-none absolute -right-14 -top-16 size-44 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.15),transparent_70%)] blur-2xl"
          />

          <div className="relative text-center">
            <h1 className="break-words px-2 text-[1.75rem] font-semibold leading-tight tracking-[-0.035em] text-[#F7EFDD]">
              {currentUser.name}
            </h1>
            <p className="mx-auto mt-1.5 max-w-[17rem] break-all text-[0.84rem] leading-snug text-[#A99D88]">
              {currentUser.email}
            </p>
            <p className="mt-1 text-[0.74rem] text-[#8B8170]">
              Member since {formatMemberSince(currentUser.createdAt)}
            </p>

            <div className="mx-auto mt-4 w-full max-w-[15.5rem]">
              <div className="flex items-center justify-between text-[0.62rem] font-medium uppercase tracking-[0.1em] text-[#8B8170]">
                <span>Progress</span>
                <span className="tabular-nums tracking-[0.04em] text-[#B8A98C]">
                  {xp} / {XP_PER_LEVEL} XP
                </span>
              </div>
              <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#C89519,#F7DA91)] shadow-[0_0_12px_rgba(233,184,74,0.55)] transition-[width] duration-500"
                  style={{ width: xpProgress + "%" }}
                />
              </div>
            </div>
          </div>

          <div className="relative mt-5 border-t border-white/[0.06] pt-4">
            <div className="grid grid-cols-3 divide-x divide-white/[0.07]">
              <Stat value={streak.current + "d"} label="Current streak" />
              <Stat value={streak.longest + "d"} label="Best streak" />
              <Stat value={completions} label="Completions" />
            </div>
          </div>
        </section>
      </div>

      <section className="mt-7 overflow-hidden rounded-[2rem] border border-[#E9B84A]/20 bg-[#0C0905]/80 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.025em] text-[#F3EBD9]">
              Streak
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#E9B84A]/25 bg-[#E9B84A]/10 px-3 py-1.5">
            <Flame
              className="vq-flame size-4 text-[#F1B842]"
              fill="currentColor"
              stroke="#3A2505"
              strokeWidth={1.2}
              aria-hidden
            />
            <span className="text-[0.92rem] font-semibold text-[#F5ECDA]">{streak.current}</span>
            <span className="text-[0.66rem] text-[#A99D88]">
              {streak.current === 1 ? "day" : "days"}
            </span>
          </div>
        </div>

        <StreakHeatmap counts={activityCounts} today={todayISO()} />
        <StreakMilestoneProgress current={streak.current} />
      </section>

      <section className="relative mt-7 overflow-hidden rounded-[2rem] border border-[#E9B84A]/20 bg-[#0C0905]/80 p-5 pb-10 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)]">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-10 h-52 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.1),transparent_72%)] blur-2xl"
        />
        <div className="relative flex items-center justify-between gap-3">
          <h2 className="text-[1.25rem] font-semibold tracking-[-0.025em] text-[#F3EBD9]">
            Badges
          </h2>
          <p className="rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] px-2.5 py-1 text-[0.7rem] font-medium tabular-nums text-[#9D927E]">
            <span className="text-[#E9C46A]">{badgeCount}</span> of {BADGES.length}
          </p>
        </div>
        <div className="relative">
          <BadgeHoneycomb earned={earned} />
        </div>
      </section>

      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex h-10 items-center gap-2 rounded-full border border-white/[0.07] px-4 text-xs font-medium text-[#8F8574] transition-colors hover:border-[#E9A28C]/25 hover:bg-[#E9A28C]/[0.05] hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
        >
          <LogOut className="size-3.5" />
          Log out
        </button>
      </div>

      <AvatarDialog
        open={avatarOpen}
        onOpenChange={setAvatarOpen}
        user={currentUser}
        initials={initials}
      />

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

    </>
  );
}
