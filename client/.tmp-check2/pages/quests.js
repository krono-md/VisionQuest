import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronLeft, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import AppShell from "@/components/app-shell";
import NotificationsDialog from "@/components/notifications-dialog";
import ProfileDialog from "@/components/profile-dialog";
import QuestDialog from "@/components/quest-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { useApp } from "@/context/app-context";
import { todayISO } from "@/lib/date";
import { buildNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";
const FILTERS = [
  { value: "all", label: "All" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "one-time", label: "One-time" },
  { value: "habits", label: "Habits" }
];
const FREQUENCY_LABEL = {
  daily: "Daily",
  weekly: "Weekly",
  "one-time": "One-time"
};
function isQuestDone(task, today) {
  if (task.frequency === "one-time") return task.completedDates.length > 0;
  return task.completedDates.includes(today);
}
function QuestCard({ task, done, onToggle, onEdit, onDelete }) {
  return /* @__PURE__ */ React.createElement(
    "article",
    {
      className: cn(
        "rounded-[1.6rem] border bg-[#0D0905]/75 p-4 transition-colors",
        done ? "border-[#E9B84A]/20" : "border-[#E9B84A]/45 hover:border-[#E9B84A]/60"
      )
    },
    /* @__PURE__ */ React.createElement("div", { className: "flex items-start gap-3.5" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: onToggle,
        "aria-pressed": done,
        "aria-label": (done ? "Mark as not done: " : "Complete: ") + task.title,
        className: cn(
          "mt-0.5 grid size-11 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
          done ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]" : "border-[#6D6454] bg-[#0B0804] hover:border-[#E9B84A]/60"
        )
      },
      done && /* @__PURE__ */ React.createElement(Check, { className: "size-4", strokeWidth: 3 })
    ), /* @__PURE__ */ React.createElement("div", { className: "min-w-0 flex-1 pt-0.5" }, /* @__PURE__ */ React.createElement(
      "h2",
      {
        className: cn(
          "line-clamp-2 text-[1.18rem] font-semibold leading-tight tracking-[-0.01em]",
          done ? "text-[#8E8574] line-through decoration-[#8E8574]/40" : "text-[#F7EFDD]"
        )
      },
      task.title
    ), task.description && /* @__PURE__ */ React.createElement("p", { className: "mt-1 line-clamp-2 text-[0.86rem] leading-snug text-[#9A8F7B]" }, task.description), /* @__PURE__ */ React.createElement("div", { className: "mt-3 flex flex-wrap items-center gap-2" }, /* @__PURE__ */ React.createElement("span", { className: "rounded-full bg-white/[0.06] px-2.5 py-1 text-[0.7rem] font-medium text-[#D6C9B2]" }, FREQUENCY_LABEL[task.frequency] || "Daily"), /* @__PURE__ */ React.createElement(
      "span",
      {
        className: cn(
          "rounded-full px-2.5 py-1 text-[0.7rem] font-semibold",
          done ? "bg-white/[0.03] text-[#7E7565]" : "bg-[#E9B84A]/12 text-[#E0B04A]"
        )
      },
      "+",
      task.xpReward,
      "XP"
    ))), /* @__PURE__ */ React.createElement(DropdownMenu, null, /* @__PURE__ */ React.createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        "aria-label": "Options for " + task.title,
        className: "-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-[#CFC2AA] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
      },
      /* @__PURE__ */ React.createElement(MoreHorizontal, { className: "size-[18px]" })
    )), /* @__PURE__ */ React.createElement(
      DropdownMenuContent,
      {
        align: "end",
        sideOffset: 6,
        className: "w-44 rounded-2xl border-[#E9B84A]/20 bg-[#130E08] p-1.5 text-[#F6EEDC] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.9)]"
      },
      /* @__PURE__ */ React.createElement(
        DropdownMenuItem,
        {
          onSelect: () => onEdit(task),
          className: "gap-2 rounded-xl px-3 py-2 text-[0.82rem] focus:bg-white/[0.06] focus:text-[#F7EFDD]"
        },
        /* @__PURE__ */ React.createElement(Pencil, { className: "size-3.5" }),
        "Edit quest"
      ),
      /* @__PURE__ */ React.createElement(
        DropdownMenuItem,
        {
          variant: "destructive",
          onSelect: () => onDelete(task),
          className: "gap-2 rounded-xl px-3 py-2 text-[0.82rem] text-[#E9A28C] focus:bg-[#E9A28C]/10 focus:text-[#E9A28C]"
        },
        /* @__PURE__ */ React.createElement(Trash2, { className: "size-3.5" }),
        "Delete"
      )
    )))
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
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Quests \xB7 VisionQuest";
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
      setActiveNav("profile");
      setProfileOpen(true);
    }
  }
  function openEdit(task) {
    setEditTask(task);
    setEditOpen(true);
  }
  if (!currentUser) return /* @__PURE__ */ React.createElement(Navigate, { to: "/login", replace: true });
  const activeFilter = FILTERS.find((item) => item.value === filter);
  return /* @__PURE__ */ React.createElement(AppShell, { active: activeNav, onNavigate: handleNavigate, onAdd: () => setAddOpen(true) }, /* @__PURE__ */ React.createElement("header", { className: "flex items-center gap-3" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => navigate("/dashboard"),
      "aria-label": "Back to dashboard",
      className: "grid size-11 shrink-0 place-items-center rounded-full bg-[#F6EEDC]/[0.07] text-[#F6EEDC] transition-colors hover:bg-[#F6EEDC]/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    /* @__PURE__ */ React.createElement(ChevronLeft, { className: "size-[22px]", strokeWidth: 2 })
  ), /* @__PURE__ */ React.createElement("h1", { className: "min-w-0 flex-1 truncate text-[clamp(2.3rem,10vw,2.75rem)] font-semibold leading-none tracking-[-0.045em] text-[#F7EFDD]" }, "Quests"), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => setNotificationsOpen(true),
      "aria-label": "Notifications",
      className: "-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    /* @__PURE__ */ React.createElement(Bell, { className: "size-[22px]", strokeWidth: 1.7 })
  )), /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "group",
      "aria-label": "Filter quests",
      className: "mt-7 grid grid-cols-5 gap-1 rounded-full border border-[#E9B84A]/35 bg-[#0B0804]/50 p-1.5"
    },
    FILTERS.map((item) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: item.value,
        type: "button",
        onClick: () => setFilter(item.value),
        "aria-pressed": filter === item.value,
        className: cn(
          "h-10 rounded-full text-[0.72rem] font-semibold tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 sm:text-[0.8rem]",
          filter === item.value ? "bg-[#2B251B] text-[#F7EFDD] shadow-[inset_0_1px_0_rgba(255,244,205,0.07)]" : "text-[#CFC2AA] hover:text-[#F7EFDD]"
        )
      },
      item.label
    ))
  ), filteredTasks.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "mt-5 rounded-[1.6rem] border border-dashed border-[#E9B84A]/20 px-6 py-10 text-center" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-medium text-[#D8CDB6]" }, filter === "all" ? "Nothing on the board yet" : filter === "habits" ? "No habits yet" : "No " + activeFilter.label.toLowerCase() + " quests"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-[#8B8170]" }, filter === "all" ? "Tap + to add your first quest." : "Try another filter, or add a new quest.")) : /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid gap-3.5" }, filteredTasks.map((task) => /* @__PURE__ */ React.createElement(
    QuestCard,
    {
      key: task.id,
      task,
      done: isQuestDone(task, today),
      onToggle: () => toggleTaskComplete(task.id),
      onEdit: openEdit,
      onDelete: setDeleteTarget
    }
  ))), /* @__PURE__ */ React.createElement(
    NotificationsDialog,
    {
      open: notificationsOpen,
      onOpenChange: setNotificationsOpen,
      notifications
    }
  ), /* @__PURE__ */ React.createElement(
    ProfileDialog,
    {
      open: profileOpen,
      onOpenChange: (open) => {
        setProfileOpen(open);
        if (!open) setActiveNav("quests");
      }
    }
  ), /* @__PURE__ */ React.createElement(QuestDialog, { open: addOpen, onOpenChange: setAddOpen }), /* @__PURE__ */ React.createElement(QuestDialog, { open: editOpen, task: editTask, onOpenChange: setEditOpen }), /* @__PURE__ */ React.createElement(
    Dialog,
    {
      open: Boolean(deleteTarget),
      onOpenChange: (open) => {
        if (!open) setDeleteTarget(null);
      }
    },
    /* @__PURE__ */ React.createElement(DialogContent, { className: "max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]" }, /* @__PURE__ */ React.createElement(DialogHeader, null, /* @__PURE__ */ React.createElement(DialogTitle, { className: "text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]" }, "Delete quest?"), /* @__PURE__ */ React.createElement(DialogDescription, { className: "text-sm leading-relaxed text-[#958A77]" }, deleteTarget ? "\u201C" + deleteTarget.title + "\u201D will be removed. This can\u2019t be undone." : "")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setDeleteTarget(null),
        className: "h-11 rounded-full border border-white/10 text-sm font-medium text-[#D9CDB6] transition-colors hover:border-white/20 hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
      },
      "Cancel"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          deleteTask(deleteTarget.id);
          setDeleteTarget(null);
        },
        className: "h-11 rounded-full border border-[#E9A28C]/30 bg-[#E9A28C]/10 text-sm font-semibold text-[#E9A28C] transition-colors hover:bg-[#E9A28C]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
      },
      "Delete"
    )))
  ));
}
