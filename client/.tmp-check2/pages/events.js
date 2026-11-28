import { useEffect, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Bell, Check, ChevronLeft, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import AppShell from "@/components/app-shell";
import EventDialog from "@/components/event-dialog";
import NotificationsDialog from "@/components/notifications-dialog";
import ProfileDialog from "@/components/profile-dialog";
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
import { buildNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";
function formatShortDate(iso) {
  if (!iso) return "";
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "";
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
}
function formatEventDates(event) {
  const start = formatShortDate(event.startDate);
  if (!start) return "Date to be decided";
  const end = formatShortDate(event.endDate);
  if (end && end !== start) return start + " \u2013 " + end;
  return start;
}
function EventCard({ event, onToggleItem, onEdit, onDelete }) {
  return /* @__PURE__ */ React.createElement("article", { className: "rounded-[1.6rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 pb-7 transition-colors hover:border-[#E9B84A]/60" }, /* @__PURE__ */ React.createElement("div", { className: "flex items-start justify-between gap-3" }, /* @__PURE__ */ React.createElement("div", { className: "min-w-0" }, /* @__PURE__ */ React.createElement("h2", { className: "line-clamp-2 text-[1.55rem] font-semibold leading-[1.15] tracking-[-0.025em] text-[#F7EFDD]" }, event.title), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-[0.92rem] font-medium text-[#A99D88]" }, formatEventDates(event))), /* @__PURE__ */ React.createElement(DropdownMenu, null, /* @__PURE__ */ React.createElement(DropdownMenuTrigger, { asChild: true }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      "aria-label": "Options for " + event.title,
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
        onSelect: () => onEdit(event),
        className: "gap-2 rounded-xl px-3 py-2 text-[0.82rem] focus:bg-white/[0.06] focus:text-[#F7EFDD]"
      },
      /* @__PURE__ */ React.createElement(Pencil, { className: "size-3.5" }),
      "Edit event"
    ),
    /* @__PURE__ */ React.createElement(
      DropdownMenuItem,
      {
        variant: "destructive",
        onSelect: () => onDelete(event),
        className: "gap-2 rounded-xl px-3 py-2 text-[0.82rem] text-[#E9A28C] focus:bg-[#E9A28C]/10 focus:text-[#E9A28C]"
      },
      /* @__PURE__ */ React.createElement(Trash2, { className: "size-3.5" }),
      "Delete"
    )
  ))), (event.items?.length ?? 0) > 0 ? /* @__PURE__ */ React.createElement("div", { className: "mt-8 grid gap-1.5" }, event.items.map((item) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: item.id,
      type: "button",
      onClick: () => onToggleItem(event.id, item.id),
      "aria-pressed": item.done,
      "aria-label": (item.done ? "Mark as not done: " : "Complete: ") + item.text,
      className: "flex w-full items-center gap-2.5 rounded-lg py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/35"
    },
    /* @__PURE__ */ React.createElement(
      "span",
      {
        "aria-hidden": true,
        className: cn(
          "grid size-[18px] shrink-0 place-items-center rounded-[0.35rem] border transition-colors",
          item.done ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]" : "border-[#3B3429] bg-[#070503]"
        )
      },
      item.done && /* @__PURE__ */ React.createElement(Check, { className: "size-3", strokeWidth: 3 })
    ),
    /* @__PURE__ */ React.createElement(
      "span",
      {
        className: cn(
          "min-w-0 flex-1 truncate text-[0.95rem] leading-snug",
          item.done ? "text-[#8A8170] line-through decoration-[#8A8170]/50" : "text-[#F2E9D7]"
        )
      },
      item.text
    )
  ))) : /* @__PURE__ */ React.createElement("p", { className: "mt-8 text-[0.82rem] text-[#7F7565]" }, "No checklist items yet."));
}
export default function Events() {
  const { currentUser, userTasks, userEvents, toggleEventItem, deleteEvent } = useApp();
  const navigate = useNavigate();
  const [activeNav, setActiveNav] = useState("events");
  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Events \xB7 VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);
  const events = [...userEvents].sort((a, b) => {
    const aDate = a.startDate || "9999-12-31";
    const bDate = b.startDate || "9999-12-31";
    return aDate.localeCompare(bDate);
  });
  const notifications = buildNotifications(userTasks, userEvents);
  function handleNavigate(id) {
    if (id === "home") {
      navigate("/dashboard");
      return;
    }
    if (id === "quests") {
      navigate("/quests");
      return;
    }
    if (id === "events") {
      window.scrollTo({ top: 0, behavior: "smooth" });
      setActiveNav("events");
      return;
    }
    if (id === "profile") {
      setActiveNav("profile");
      setProfileOpen(true);
    }
  }
  function openEdit(event) {
    setEditEvent(event);
    setEditOpen(true);
  }
  if (!currentUser) return /* @__PURE__ */ React.createElement(Navigate, { to: "/login", replace: true });
  return /* @__PURE__ */ React.createElement(AppShell, { active: activeNav, onNavigate: handleNavigate, onAdd: () => setAddOpen(true) }, /* @__PURE__ */ React.createElement("header", { className: "flex items-center gap-3" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => navigate("/dashboard"),
      "aria-label": "Back to dashboard",
      className: "grid size-11 shrink-0 place-items-center rounded-full bg-[#F6EEDC]/[0.07] text-[#F6EEDC] transition-colors hover:bg-[#F6EEDC]/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    /* @__PURE__ */ React.createElement(ChevronLeft, { className: "size-[22px]", strokeWidth: 2 })
  ), /* @__PURE__ */ React.createElement("h1", { className: "min-w-0 flex-1 truncate text-[clamp(2.3rem,10vw,2.75rem)] font-semibold leading-none tracking-[-0.045em] text-[#F7EFDD]" }, "Events"), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      onClick: () => setNotificationsOpen(true),
      "aria-label": "Notifications",
      className: "-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
    },
    /* @__PURE__ */ React.createElement(Bell, { className: "size-[22px]", strokeWidth: 1.7 })
  )), events.length === 0 ? /* @__PURE__ */ React.createElement("div", { className: "mt-8 rounded-[1.6rem] border border-dashed border-[#E9B84A]/20 px-6 py-10 text-center" }, /* @__PURE__ */ React.createElement("p", { className: "text-sm font-medium text-[#D8CDB6]" }, "Nothing planned yet"), /* @__PURE__ */ React.createElement("p", { className: "mt-1 text-xs text-[#8B8170]" }, "Trips, exams, and birthdays will show up here.")) : /* @__PURE__ */ React.createElement("div", { className: "mt-8 grid gap-4" }, events.map((event) => /* @__PURE__ */ React.createElement(
    EventCard,
    {
      key: event.id,
      event,
      onToggleItem: toggleEventItem,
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
        if (!open) setActiveNav("events");
      }
    }
  ), /* @__PURE__ */ React.createElement(EventDialog, { open: addOpen, onOpenChange: setAddOpen }), /* @__PURE__ */ React.createElement(EventDialog, { open: editOpen, event: editEvent, onOpenChange: setEditOpen }), /* @__PURE__ */ React.createElement(
    Dialog,
    {
      open: Boolean(deleteTarget),
      onOpenChange: (open) => {
        if (!open) setDeleteTarget(null);
      }
    },
    /* @__PURE__ */ React.createElement(DialogContent, { className: "max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]" }, /* @__PURE__ */ React.createElement(DialogHeader, null, /* @__PURE__ */ React.createElement(DialogTitle, { className: "text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]" }, "Delete event?"), /* @__PURE__ */ React.createElement(DialogDescription, { className: "text-sm leading-relaxed text-[#958A77]" }, deleteTarget ? "\u201C" + deleteTarget.title + "\u201D will be removed. This can\u2019t be undone." : "")), /* @__PURE__ */ React.createElement("div", { className: "mt-5 grid grid-cols-2 gap-2" }, /* @__PURE__ */ React.createElement(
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
          deleteEvent(deleteTarget.id);
          setDeleteTarget(null);
        },
        className: "h-11 rounded-full border border-[#E9A28C]/30 bg-[#E9A28C]/10 text-sm font-semibold text-[#E9A28C] transition-colors hover:bg-[#E9A28C]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
      },
      "Delete"
    )))
  ));
}
