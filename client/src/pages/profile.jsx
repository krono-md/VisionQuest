import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import {
  Award,
  Backpack,
  Bell,
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  Flame,
  Gem,
  LogOut,
  Pencil,
  Rocket,
  Settings2,
  Sparkles,
  Star,
  Target,
  Trophy,
  Wrench,
  Zap,
} from "lucide-react";

import AvatarDialog from "@/components/avatar-dialog";
import EditProfileDialog from "@/components/edit-profile-dialog";
import { CommandTrigger } from "@/components/command-palette";
import NotificationsDialog from "@/components/notifications-dialog";
import SettingsDialog from "@/components/settings-dialog";
import StreakDetailDialog from "@/components/streak-detail-dialog";
import { useApp } from "@/context/app-context";
import {
  BADGES,
  XP_PER_LEVEL,
  completionCounts,
  levelFromXP,
} from "@/lib/gamification";
import { collectibleIcon } from "@/lib/collectible-icons";
import {
  COLLECTIBLES,
  RARITIES,
  collectiblesOf,
  totalCollected,
} from "@/lib/collectibles";
import { todayISO } from "@/lib/date";
import { userActivityStreak } from "@/lib/journey";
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
  "first-photo": Camera,
  "collector-10": Backpack,
  "rare-finder": Gem,
  "legend-finder": Star,
  "mythic-finder": Sparkles,
};

const HEX_CLIP =
  "polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)";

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
    <div className="px-0 text-center min-[360px]:px-1">
      <p className="text-[1.55rem] font-semibold leading-none tracking-[-0.035em] text-[#F7EFDD] tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-[0.6875rem] leading-tight text-[#9D927E] min-[360px]:text-[0.75rem]">{label}</p>
    </div>
  );
}

function HexShell({ unlocked, children, className }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative block h-full w-full shrink-0",
        unlocked
          ? "drop-shadow-[0_10px_22px_rgba(233,184,74,0.18)]"
          : "drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]",
        className
      )}
    >
      <span
        aria-hidden
        style={{ clipPath: HEX_CLIP }}
        className={cn(
          "absolute inset-0",
          unlocked
            ? "bg-[linear-gradient(155deg,rgba(255,232,171,0.9),rgba(233,184,74,0.4)_42%,rgba(255,244,205,0.1))]"
            : "bg-[linear-gradient(155deg,rgba(255,244,205,0.2),rgba(233,184,74,0.08)_55%,rgba(255,255,255,0.03))]"
        )}
      />
      <span
        aria-hidden
        style={{ clipPath: HEX_CLIP }}
        className={cn(
          "absolute inset-[1.5px] grid place-items-center overflow-hidden backdrop-blur-[7px]",
          unlocked
            ? "bg-[linear-gradient(160deg,rgba(255,242,205,0.14),rgba(233,184,74,0.07)_46%,rgba(8,6,2,0.42))] text-[#FFDFA0] shadow-[inset_0_1px_0_rgba(255,244,205,0.22),inset_0_0_26px_rgba(233,184,74,0.08)]"
            : "bg-[linear-gradient(155deg,rgba(255,244,205,0.055),rgba(12,9,5,0.62))] text-[#837763] shadow-[inset_0_1px_0_rgba(255,255,255,0.045)]"
        )}
      >
        {unlocked && (
          <span
            aria-hidden
            className="absolute size-[70%] rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.3),transparent_68%)]"
          />
        )}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(180deg,rgba(255,255,255,0.06),transparent)]"
        />
        {children}
      </span>
    </span>
  );
}

function BadgeFront({ badge, unlocked }) {
  const Icon = BADGE_ICONS[badge.id] ?? Award;

  return (
    <HexShell
      unlocked={unlocked}
      className="transition-[filter] duration-300 group-hover:brightness-110"
    >
      <Icon
        className={cn(
          "vq-badge-hex-icon relative",
          unlocked ? "opacity-95" : "opacity-70"
        )}
        strokeWidth={unlocked ? 1.75 : 1.7}
      />
    </HexShell>
  );
}

function BadgeBack({ badge, unlocked }) {
  return (
    <HexShell unlocked={unlocked}>
      <span className="absolute inset-0 bg-[#090602]/45" />
      <span className="vq-badge-back">
        <span
          className={cn(
            "vq-badge-back-status inline-flex items-center gap-1",
            unlocked ? "text-[#F2D48C]" : "text-[#B7AA95]"
          )}
        >
          <span
            className={cn(
              "size-1 rounded-full",
              unlocked ? "bg-[#E9C46A]" : "bg-[#8A7F6B]"
            )}
          />
          {unlocked ? "Earned" : "Locked"}
        </span>
        <span
          className={cn(
            "vq-badge-back-title",
            unlocked ? "text-[#FFF8E8]" : "text-[#E8DDC9]"
          )}
        >
          {badge.name}
        </span>
        <span
          className={cn(
            "vq-badge-back-desc",
            unlocked ? "text-[#D8CBB5]" : "text-[#C4B59E]"
          )}
        >
          {badge.description}
        </span>
      </span>
    </HexShell>
  );
}

function BadgeHex({ badge, unlocked, pinned, onTogglePinned }) {
  const [hovered, setHovered] = useState(false);
  const flipped = hovered || pinned;

  function handleClick() {
    if (pinned) setHovered(false);
    onTogglePinned(badge.id);
  }

  return (
    <button
      type="button"
      data-badge-hex
      onClick={handleClick}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      aria-expanded={pinned}
      aria-label={`${badge.name}, ${unlocked ? "earned" : "locked"}. ${badge.description}`}
      className="group vq-badge-hex relative shrink-0 cursor-pointer touch-manipulation select-none rounded-[1.2rem] transition-transform duration-300 ease-out hover:z-10 hover:-translate-y-1 hover:scale-[1.03] focus-visible:z-10 focus-visible:outline-none active:scale-100"
    >
      <span
        aria-hidden
        style={{ clipPath: HEX_CLIP }}
        className="pointer-events-none absolute -inset-[3px] opacity-0 transition-opacity duration-200 group-focus-visible:opacity-100"
      >
        <span className="absolute inset-0 bg-[#F1CB72]" />
        <span
          className="absolute inset-[2px] bg-[#0D0905]"
          style={{ clipPath: HEX_CLIP }}
        />
      </span>

      <span
        aria-hidden
        className="vq-flip block h-full w-full"
        data-flipped={flipped ? "true" : "false"}
      >
        <span className="vq-flip-inner">
          <span className="vq-flip-face vq-flip-front">
            <BadgeFront badge={badge} unlocked={unlocked} />
          </span>
          <span className="vq-flip-face vq-flip-back">
            <BadgeBack badge={badge} unlocked={unlocked} />
          </span>
        </span>
      </span>
    </button>
  );
}

function BadgeHoneycomb({ unlockedIds }) {
  const [pinnedId, setPinnedId] = useState(null);

  useEffect(() => {
    if (!pinnedId) return;

    function dismiss(event) {
      if (
        !(event.target instanceof Element) ||
        !event.target.closest("[data-badge-hex]")
      ) {
        setPinnedId(null);
      }
    }

    function dismissOnEscape(event) {
      if (event.key === "Escape") setPinnedId(null);
    }

    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [pinnedId]);

  const rows = [];
  for (let index = 0; index < BADGES.length; ) {
    const size = rows.length % 2 === 0 ? 3 : 2;
    rows.push(BADGES.slice(index, index + size));
    index += size;
  }

  return (
    <div className="mt-7 flex w-full flex-col items-center">
      {rows.map((row, rowIndex) => {
        // Rows of 2 hexes nest into the valleys of the row above; rows of 3 or 1
        // sit on the same vertical axes. A row that lands on the same axes as the
        // row above it cannot interlock, so it needs a plain stacked gap instead.
        const nested =
          rowIndex > 0 &&
          rows[rowIndex - 1].length % 2 !== row.length % 2;

        return (
          <div
            key={rowIndex}
            className={cn(
              "vq-badge-row flex w-full items-center justify-center",
              !nested && rowIndex > 0 && "vq-badge-row--stacked"
            )}
          >
            {row.map((badge) => (
              <BadgeHex
                key={badge.id}
                badge={badge}
                unlocked={unlockedIds.has(badge.id)}
                pinned={pinnedId === badge.id}
                onTogglePinned={(id) =>
                  setPinnedId((current) => (current === id ? null : id))
                }
              />
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default function Profile() {
  const { currentUser, preferences, userTasks, userEvents, logout } = useApp();
  const navigate = useNavigate();

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [avatarOpen, setAvatarOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);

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
  const today = currentUser.today || todayISO();
  const activityCounts = completionCounts(userTasks);
  const streak = userActivityStreak(currentUser, userTasks, today);
  const collection = collectiblesOf(currentUser);
  const collectedTotal = totalCollected(currentUser);
  const unlocked = new Set(currentUser.unlockedBadges ?? []);
  const badgeCount = BADGES.filter((badge) => unlocked.has(badge.id)).length;
  const initials =
    currentUser.name
      ?.trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join("")
      .toUpperCase() || "V";
  const notifications = buildNotifications(userTasks, userEvents);
  const hasAttention =
    preferences.notificationDot && notifications.some((item) => item.attention);
  const attentionCount = notifications.filter((item) => item.attention).length;

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <>
      <header className="flex justify-end md:hidden">
        <CommandTrigger />
        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={hasAttention ? `Notifications, ${attentionCount} unread` : "Notifications"}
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

      <div className="mt-1 grid grid-cols-[minmax(0,1fr)] md:grid-cols-[minmax(0,1.08fr)_minmax(18rem,0.92fr)] md:items-start md:gap-6">
        <div className="min-w-0">
          <div className="relative">
            <div
              aria-hidden
              className="pointer-events-none absolute left-1/2 top-3 h-40 w-60 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.18),transparent_70%)] blur-2xl"
            />
            <div className="relative z-10 flex justify-center">
          <div className="relative">
            <div
              aria-hidden
              className="vq-avatar-orbit absolute -inset-3 rounded-full border border-[#E9B84A]/15"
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
            <span className="pointer-events-none absolute -bottom-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-[#E9B84A]/35 bg-[#171008] px-2.5 py-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-[#EAC46C] shadow-[0_6px_16px_rgba(0,0,0,0.5)]">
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
              <div className="flex items-center justify-between text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-[#8B8170]">
                <span>Progress</span>
                <span className="tabular-nums tracking-[0.04em] text-[#B8A98C]">
                  {xp} / {XP_PER_LEVEL} XP
                </span>
              </div>
              <div className="mt-2 h-[5px] overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="vq-meter-fill h-full rounded-full bg-[linear-gradient(90deg,#C89519,#F7DA91)] shadow-[0_0_12px_rgba(233,184,74,0.55)] transition-[width] duration-500"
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

            <div className="mt-3 flex justify-end">
              <button
                type="button"
                onClick={() => setStreakOpen(true)}
                aria-haspopup="dialog"
                className="group inline-flex min-h-11 items-center gap-0.5 rounded-full px-2.5 text-[0.65rem] font-semibold text-[#8B8170] transition-colors hover:text-[#E9C46A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/45"
              >
                Streak details
                <ChevronRight
                  className="size-3 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={2}
                  aria-hidden
                />
              </button>
            </div>
          </div>
        </section>
      </div>

      <section
        aria-label="Account actions"
        className="mt-4 grid grid-cols-3 divide-x divide-white/[0.06] overflow-hidden rounded-2xl border border-[#E9B84A]/20 bg-[#0C0905]/80 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)]"
      >
        <button
          type="button"
          onClick={() => setEditOpen(true)}
          className="group flex min-w-0 items-center justify-center gap-1.5 px-1.5 py-3.5 text-[0.72rem] font-medium text-[#D9CDB6] transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E4B94A]/45"
        >
          <Pencil
            className="size-3.5 shrink-0 text-[#C9A85B] transition-colors group-hover:text-[#E9C46A]"
            strokeWidth={1.9}
            aria-hidden
          />
          <span className="truncate">Edit profile</span>
        </button>

        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="group flex min-w-0 items-center justify-center gap-1.5 px-1.5 py-3.5 text-[0.72rem] font-medium text-[#D9CDB6] transition-colors hover:bg-white/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E4B94A]/45"
        >
          <Settings2
            className="size-3.5 shrink-0 text-[#C9A85B] transition-colors group-hover:text-[#E9C46A]"
            strokeWidth={1.9}
            aria-hidden
          />
          <span className="truncate">Settings</span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="group flex min-w-0 items-center justify-center gap-1.5 px-1.5 py-3.5 text-[0.72rem] font-medium text-[#D9A79A] transition-colors hover:bg-[#E9A28C]/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E9A28C]/45"
        >
          <LogOut
            className="size-3.5 shrink-0 text-[#D9A79A]"
            strokeWidth={1.9}
            aria-hidden
          />
          <span className="truncate">Log out</span>
        </button>
      </section>

      <section className="relative mt-7 overflow-hidden rounded-[2rem] border border-[#E9B84A]/20 bg-[#0C0905]/80 p-5 pb-10 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)]">
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-10 h-52 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.1),transparent_72%)] blur-2xl"
        />
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.025em] text-[#F3EBD9]">
              Badges
            </h2>
            <p className="mt-1 text-[0.75rem] leading-snug text-[#8B8170]">
              Tap a badge for details.
            </p>
          </div>
          <p className="rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] px-2.5 py-1 text-[0.75rem] font-medium tabular-nums text-[#9D927E]">
            <span className="text-[#E9C46A]">{badgeCount}</span> of {BADGES.length}
          </p>
        </div>
        <div className="relative mx-auto w-full max-w-[21rem]">
          <BadgeHoneycomb unlockedIds={unlocked} />
        </div>
        </section>
        </div>

        <section className="relative mt-7 overflow-hidden rounded-[2rem] border border-[#E9B84A]/20 bg-[#0C0905]/80 p-5 pb-8 shadow-[inset_0_1px_0_rgba(255,244,205,0.035)] md:sticky md:top-24 md:mt-0">
        <div className="relative flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[1.25rem] font-semibold tracking-[-0.025em] text-[#F3EBD9]">
              Trail Collection
            </h2>
            <p className="mt-1 text-[0.75rem] leading-snug text-[#8B8170]">
              Items your runner picks up on quests.
            </p>
          </div>
          <p className="rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.06] px-2.5 py-1 text-[0.75rem] font-medium tabular-nums text-[#9D927E]">
            <span className="text-[#E9C46A]">{collectedTotal}</span> of {COLLECTIBLES.length}
          </p>
        </div>
        {RARITIES.map((rarity) => {
          const items = COLLECTIBLES.filter((item) => item.rarity === rarity.id);
          const ownedInTier = items.filter((item) => (collection[item.id] ?? 0) > 0);
          return (
            <div key={rarity.id} className="relative mt-4">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden
                  className="size-2 rounded-full"
                  style={{ background: rarity.color }}
                />
                <span
                  className="text-[0.72rem] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: rarity.color }}
                >
                  {rarity.name}
                </span>
                <span className="text-[0.6875rem] tabular-nums text-[#8B8170]">
                  {ownedInTier.length} / {items.length}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {items.map((item) => {
                  const count = collection[item.id] ?? 0;
                  const Icon = collectibleIcon(item);
                  if (!count) {
                    return (
                      <span
                        key={item.id}
                        className="flex items-center gap-1 rounded-full border border-dashed border-white/[0.1] px-2.5 py-1 text-[0.75rem] text-[#5C5344]"
                      >
                        <span aria-hidden>?</span>
                        ???
                      </span>
                    );
                  }
                  return (
                    <span
                      key={item.id}
                      title={item.flavor}
                      className="flex items-center gap-1 rounded-full border px-2.5 py-1 text-[0.75rem] font-medium text-[#EDE3CF]"
                      style={{ borderColor: `${rarity.color}66`, background: `${rarity.color}14` }}
                    >
                      <Icon
                        aria-hidden="true"
                        className="size-3.5 shrink-0"
                        style={{ color: rarity.color }}
                      />
                      {item.name}
                      {count > 1 && (
                        <span className="tabular-nums text-[#9D927E]">×{count}</span>
                      )}
                    </span>
                  );
                })}
              </div>
            </div>
          );
        })}
        </section>
      </div>

      <StreakDetailDialog
        open={streakOpen}
        onOpenChange={setStreakOpen}
        counts={activityCounts}
        streak={streak}
        tasks={userTasks}
        today={today}
      />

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

      <EditProfileDialog open={editOpen} onOpenChange={setEditOpen} />
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </>
  );
}
