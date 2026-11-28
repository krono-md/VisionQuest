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
  Zap
} from "lucide-react";
import AppShell from "@/components/app-shell";
import NotificationsDialog from "@/components/notifications-dialog";
import QuestDialog from "@/components/quest-dialog";
import { useApp } from "@/context/app-context";
import {
  BADGES,
  XP_PER_LEVEL,
  computeStreak,
  levelFromXP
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
  "event-ready": CheckCircle2
};
const HEX_CLIP = "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";
function formatMemberSince(iso) {
  if (!iso) return "recently";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "recently";
  return date.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
}
function Stat({ value, label }) {
  return /* @__PURE__ */ React.createElement("div", { className: "rounded-[1.35rem] border border-[#E9B84A]/30 bg-[#0B0804]/50 px-2 py-5 text-center" }, /* @__PURE__ */ React.createElement("p", { className: "text-[1.75rem] font-semibold leading-none tracking-[-0.035em] text-[#F7EFDD]" }, value), /* @__PURE__ */ React.createElement("p", { className: "mt-2 text-[0.76rem] leading-tight text-[#A99D88]" }, label));
}
function BadgeHex({ badge, earned }) {
  const Icon = BADGE_ICONS[badge.id] ?? Award;
  const label = badge.name + (earned ? " \u2014 earned" : " \u2014 locked");
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "img",
      "aria-label": label,
      title: badge.name + ": " + badge.description,
      style: { clipPath: HEX_CLIP },
      className: cn(
        "grid h-[5.2rem] w-[4.55rem] shrink-0 place-items-center transition-colors",
        earned ? "bg-[linear-gradient(180deg,#F3CE72_0%,#DDAE39_100%)] text-[#201502]" : "bg-[linear-gradient(180deg,#D5D1C8_0%,#BDB8AE_100%)] text-[#777064]"
      )
    },
    /* @__PURE__ */ React.createElement(
      Icon,
      {
        "aria-hidden": true,
        className: cn("size-6", earned ? "opacity-90" : "opacity-65"),
        strokeWidth: 1.8
      }
    )
  );
}
function BadgeHoneycomb({ earned }) {
  const rows = [];
  for (let index = 0; index < BADGES.length; ) {
    const size = rows.length % 2 === 0 ? 3 : 2;
    rows.push(BADGES.slice(index, index + size));
    index += size;
  }
  return /* @__PURE__ */ React.createElement("div", { className: "mt-6 flex flex-col items-center" }, rows.map((row, rowIndex) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: rowIndex,
      className: cn(
        "flex items-center justify-center gap-1.5",
        rowIndex > 0 && "-mt-[1.15rem]"
      )
    },
    row.map((badge) => /* @__PURE__ */ React.createElement(BadgeHex, { key: badge.id, badge, earned: earned.has(badge.id) }))
  )));
}
export default function Profile() {
  const { currentUser, userTasks, userEvents, logout } = useApp();
  const navigate = useNavigate();
  const [addOpen, setAddOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Profile \xB7 VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);
  if (!currentUser) return /* @__PURE__ */ React.createElement(Navigate, { to: "/login", replace: true });
  const level = levelFromXP(currentUser.totalXP ?? 0);
  const xp = (currentUser.totalXP ?? 0) % XP_PER_LEVEL;
  const completions = userTasks.reduce(
    (total, task) => total + (task.completedDates?.length ?? 0),
    0
  );
  const bestStreak = userTasks.reduce(
    (best, task) => Math.max(best, computeStreak(task.completedDates ?? [], task.frequency).longest),
    0
  );
  const earned = new Set(currentUser.unlockedBadges ?? []);
  const badgeCount = BADGES.filter((badge) => earned.has(badge.id)).length;
  const initials = currentUser.name?.trim().split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase() || "V";
  const notifications = buildNotifications(userTasks, userEvents);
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
  return /* @__PURE__ */ React.createElement(AppShell, { active: "profile", onNavigate: handleNavigate, onAdd: () => setAddOpen(true) }, /* @__PURE__ */ React.createElement("header", { className: "flex justify-end" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => setNotificationsOpen(true),
      "aria-label": "Notifications",
      className: "-mr-2 grid size-11 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    /* @__PURE__ */ React.createElement(Bell, { className: "size-[22px]", strokeWidth: 1.7 })
  )), /* @__PURE__ */ React.createElement("div", { className: "mt-5 flex justify-center" }, /* @__PURE__ */ React.createElement("div", { className: "relative" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      "aria-hidden": true,
      className: "absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(233,184,74,0.26),transparent_68%)] blur-2xl"
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "relative grid size-[7.6rem] place-items-center rounded-full border-[3px] border-[#E9B84A] bg-[#0D0905] p-[3px] shadow-[0_0_40px_-10px_rgba(233,184,74,0.4)]" }, /* @__PURE__ */ React.createElement("div", { className: "grid size-full place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_20%,#3B2D1B,#17110A_58%,#090603)]" }, currentUser.avatar ? /* @__PURE__ */ React.createElement(
    "img",
    {
      src: currentUser.avatar,
      alt: "",
      className: "size-full object-cover"
    }
  ) : /* @__PURE__ */ React.createElement("span", { className: "text-[2.4rem] font-semibold tracking-[-0.04em] text-[#E9B84A]" }, initials))))), /* @__PURE__ */ React.createElement("section", { className: "mt-2 rounded-[1.8rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 shadow-[inset_0_1px_0_rgba(255,244,205,0.04)]" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-start justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "min-w-0" }, /* @__PURE__ */ React.createElement("h1", { className: "truncate text-[1.7rem] font-semibold leading-tight tracking-[-0.035em] text-[#F7EFDD]" }, currentUser.name), /* @__PURE__ */ React.createElement("p", { className: "mt-1 truncate text-[0.88rem] text-[#A99D88]" }, currentUser.email), /* @__PURE__ */ React.createElement("p", { className: "mt-0.5 text-[0.78rem] text-[#8B8170]" }, "Member since ", formatMemberSince(currentUser.createdAt))), /* @__PURE__ */ React.createElement("div", { className: "shrink-0 text-right" }, /* @__PURE__ */ React.createElement("p", { className: "text-[1.12rem] font-semibold uppercase tracking-[0.02em] text-[#F7EFDD]" }, "Level ", level), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-[0.8rem] text-[#948A78]" }, xp, " / ", XP_PER_LEVEL, " XP"))), /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid grid-cols-3 gap-2.5" }, /* @__PURE__ */ React.createElement(Stat, { value: bestStreak + "d", label: "Best streak" }), /* @__PURE__ */ React.createElement(Stat, { value: completions, label: "Completions" }), /* @__PURE__ */ React.createElement(Stat, { value: badgeCount + "/" + BADGES.length, label: "Badges" }))), /* @__PURE__ */ React.createElement("section", { className: "mt-6 rounded-[1.8rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 pb-8" }, /* @__PURE__ */ React.createElement("h2", { className: "text-[1.25rem] font-semibold tracking-[-0.02em] text-[#F3EBD9]" }, "Badges"), /* @__PURE__ */ React.createElement(BadgeHoneycomb, { earned })), /* @__PURE__ */ React.createElement("div", { className: "mt-6 flex justify-center" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: handleLogout,
      className: "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-[#8F8574] transition-colors hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
    },
    /* @__PURE__ */ React.createElement(LogOut, { className: "size-3.5" }),
    "Log out"
  )), /* @__PURE__ */ React.createElement(
    NotificationsDialog,
    {
      open: notificationsOpen,
      onOpenChange: setNotificationsOpen,
      notifications
    }
  ), /* @__PURE__ */ React.createElement(QuestDialog, { open: addOpen, onOpenChange: setAddOpen }));
}
