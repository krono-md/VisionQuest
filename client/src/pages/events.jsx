import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Bell, Check, Images, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import { CommandTrigger } from "@/components/command-palette";
import EventCalendar from "@/components/event-calendar";
import EventDialog from "@/components/event-dialog";
import NotificationsDialog from "@/components/notifications-dialog";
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
import { dayDiff, formatDateLong, todayISO } from "@/lib/date";
import { eventCoversDate, eventHasStarted, formatEventDates } from "@/lib/events";
import { eventCover } from "@/lib/photos";
import { buildNotifications } from "@/lib/notifications";
import { cn } from "@/lib/utils";

function eventTiming(event, today) {
  if (!event.startDate) return null;
  const end = event.endDate || event.startDate;
  if (end < today) return "Past";
  if (event.startDate > today) {
    const days = dayDiff(today, event.startDate);
    if (days === 1) return "Tomorrow";
    if (days <= 7) return "In " + days + " days";
    return null;
  }
  return "Happening now";
}

function EventCard({ event, today, highlighted = false, onToggleItem, onEdit, onDelete, onOpenAlbum }) {
  const timing = eventTiming(event, today);
  const started = eventHasStarted(event, today);
  const cover = eventCover(event);
  const stripPhotos = cover
    ? [cover, ...event.photos.filter((photo) => photo.id !== cover.id)].slice(0, 4)
    : (event.photos ?? []).slice(0, 4);
  const totalItems = event.items?.length ?? 0;
  const doneItems = event.items?.filter((item) => item.done).length ?? 0;
  const progress = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <article
      id={`event-${event.id}`}
      className={cn(
        "flex flex-col scroll-mt-7 rounded-[1.6rem] border border-[#E9B84A]/45 bg-[#0D0905]/75 p-5 pb-7 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-[#E9B84A]/60 hover:shadow-[0_22px_48px_-34px_rgba(233,184,74,0.6)] md:scroll-mt-24",
        highlighted && "ring-2 ring-[#E9B84A]/60 ring-offset-2 ring-offset-[#0A0703]"
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="line-clamp-2 text-[1.55rem] font-semibold leading-[1.15] tracking-[-0.025em] text-[#F7EFDD]">
            {event.title}
          </h2>
          <p className="mt-1 text-[0.92rem] font-medium text-[#A99D88]">
            {formatEventDates(event)}
            {timing && <span className="text-[#C9A85B]"> · {timing}</span>}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {started && (
            <button
              type="button"
              onClick={() => onOpenAlbum(event.id)}
              aria-label={"Photos for " + event.title}
              className="-my-0.5 grid size-11 place-items-center rounded-full text-[#CFC2AA] transition-colors hover:bg-white/[0.06] hover:text-[#F7EFDD] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
            >
              <Images className="size-[18px]" strokeWidth={1.8} />
            </button>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={"Options for " + event.title}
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
              onSelect={() => onEdit(event)}
              className="min-h-11 gap-2 rounded-xl px-3 py-2 text-[0.82rem] focus:bg-white/[0.06] focus:text-[#F7EFDD]"
            >
              <Pencil className="size-3.5" />
              Edit event
            </DropdownMenuItem>
            <DropdownMenuItem
              variant="destructive"
              onSelect={() => onDelete(event)}
              className="min-h-11 gap-2 rounded-xl px-3 py-2 text-[0.82rem] text-[#E9A28C] focus:bg-[#E9A28C]/10 focus:text-[#E9A28C]"
            >
              <Trash2 className="size-3.5" />
              Delete
            </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {totalItems > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-[#8B8170]">
              Checklist
            </span>
            <span
              aria-live="polite"
              className="text-[0.75rem] tabular-nums text-[#A99D88]"
            >
              {doneItems} of {totalItems}
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`${event.title} checklist`}
            aria-valuemin={0}
            aria-valuemax={totalItems}
            aria-valuenow={doneItems}
            aria-valuetext={`${doneItems} of ${totalItems} complete`}
            className="mt-2 h-[3px] overflow-hidden rounded-full bg-white/[0.06]"
          >
            <div
              className="vq-meter-fill h-full rounded-full bg-[linear-gradient(90deg,#B98222,#F1CE71)] transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {totalItems > 0 && (
        <div className="mt-4 grid gap-1.5">
          {event.items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onToggleItem(event.id, item.id)}
              aria-pressed={item.done}
              aria-label={(item.done ? "Mark as not done: " : "Complete: ") + item.text}
              className="flex min-h-11 w-full items-center gap-2.5 rounded-lg py-1.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/35"
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-[18px] shrink-0 place-items-center rounded-[0.35rem] border transition-colors",
                  item.done
                    ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                    : "border-[#3B3429] bg-[#070503]"
                )}
              >
                {item.done && <Check className="vq-check-in size-3" strokeWidth={3} />}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 break-words text-[0.95rem] leading-snug",
                  item.done
                    ? "text-[#8A8170] line-through decoration-[#8A8170]/50"
                    : "text-[#F2E9D7]"
                )}
              >
                {item.text}
              </span>
            </button>
          ))}
        </div>
      )}

      {event.photos?.length > 0 && (
        <button
          type="button"
          onClick={() => onOpenAlbum(event.id)}
          aria-label={"Photos for " + event.title}
          className="mt-5 flex w-full gap-1 overflow-hidden rounded-[0.9rem] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
        >
          {stripPhotos.map((photo) => (
            <img
              key={photo.id}
              src={photo.thumbSrc}
              alt=""
              loading="lazy"
              draggable={false}
              className="h-24 min-w-0 flex-1 object-cover"
            />
          ))}
        </button>
      )}

      {totalItems === 0 && (
        <div className="mt-auto pt-7">
          <p className="text-[0.82rem] text-[#8F8574]">No checklist items yet.</p>
          <button
            type="button"
            onClick={() => onEdit(event)}
            aria-label={`Add checklist to ${event.title}`}
            className="mt-3 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-[#E9B84A]/25 px-3.5 text-[0.75rem] font-semibold text-[#D8B66A] transition-colors hover:bg-[#E9B84A]/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
          >
            <Plus className="size-3.5" strokeWidth={2.2} />
            Add checklist
          </button>
        </div>
      )}
    </article>
  );
}

export default function Events() {
  const { currentUser, preferences, userTasks, userEvents, toggleEventItem, deleteEvent } =
    useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const focusedEventId = searchParams.get("event");
  const wantsNewEvent = searchParams.get("new") === "event";

  const [addOpen, setAddOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [highlightedEventId, setHighlightedEventId] = useState(null);
  const [viewMode, setViewMode] = useState("list");
  // Quest/event days follow the user's zone, projected by the server.
  const today = currentUser?.today || todayISO();
  const [selectedDate, setSelectedDate] = useState(today);
  const [addDate, setAddDate] = useState(null);
  const addContextRef = useRef({ viewMode, selectedDate });
  addContextRef.current = { viewMode, selectedDate };

  function openAdd(date = today) {
    setAddDate(date);
    setAddOpen(true);
  }

  usePageAdd({
    addLabel: "Add event",
    onAdd: () => {
      const context = addContextRef.current;
      openAdd(context.viewMode === "month" ? context.selectedDate : today);
    },
  });

  useEffect(() => {
    const previousTitle = document.title;
    document.title = "Events · VisionQuest";
    return () => {
      document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    if (!wantsNewEvent) return;
    openAdd(viewMode === "month" ? selectedDate : today);
    const next = new URLSearchParams(searchParams);
    next.delete("new");
    setSearchParams(next, { replace: true });
  }, [wantsNewEvent]);

  const events = [...userEvents].sort((a, b) => {
    const aEnd = a.endDate || a.startDate || "9999-12-31";
    const bEnd = b.endDate || b.startDate || "9999-12-31";
    const aPast = aEnd < today;
    const bPast = bEnd < today;
    if (aPast !== bPast) return aPast ? 1 : -1;
    if (aPast) return bEnd.localeCompare(aEnd);
    const aStart = a.startDate || "9999-12-31";
    const bStart = b.startDate || "9999-12-31";
    return aStart.localeCompare(bStart);
  });

  useEffect(() => {
    if (!focusedEventId || viewMode !== "month") return;
    const focused = userEvents.find((event) => event.id === focusedEventId);
    if (focused?.startDate) setSelectedDate(focused.startDate);
  }, [focusedEventId, viewMode]);

  useEffect(() => {
    if (!focusedEventId) {
      setHighlightedEventId(null);
      return undefined;
    }

    setHighlightedEventId(focusedEventId);
    let secondFrame = 0;
    const frame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => {
        const target = document.getElementById(`event-${focusedEventId}`);
        if (!target) return;
        const reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)"
        ).matches;
        target.scrollIntoView({
          behavior: reduceMotion ? "auto" : "smooth",
          block: "center",
        });
      });
    });
    const timer = window.setTimeout(() => setHighlightedEventId(null), 3200);

    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(secondFrame);
      window.clearTimeout(timer);
    };
  }, [focusedEventId, viewMode]);

  const selectedEvents = events.filter((event) => eventCoversDate(event, selectedDate));
  const notifications = buildNotifications(userTasks, userEvents);
  const hasAttention =
    preferences.notificationDot && notifications.some((item) => item.attention);
  const attentionCount = notifications.filter((item) => item.attention).length;

  function openEdit(event) {
    setEditEvent(event);
    setEditOpen(true);
  }

  if (!currentUser) return <Navigate to="/login" replace />;

  return (
    <>
      <header className="flex items-center gap-3">
        <h1 className="min-w-0 flex-1 truncate text-[clamp(2.3rem,10vw,2.75rem)] font-semibold leading-none tracking-[-0.045em] text-[#F7EFDD]">
          Events
        </h1>

        <CommandTrigger className="md:hidden" />

        <button
          type="button"
          onClick={() => setNotificationsOpen(true)}
          aria-label={hasAttention ? `Notifications, ${attentionCount} unread` : "Notifications"}
          className="relative -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-[#F0E6D2] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50 md:hidden"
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

      <div className="mt-5 flex items-center gap-1.5" role="group" aria-label="Event view">
        <button
          type="button"
          onClick={() => setViewMode("list")}
          aria-pressed={viewMode === "list"}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full border px-4 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
            viewMode === "list"
              ? "border-[#E9B84A]/35 bg-[#E9B84A]/[0.08] text-[#F1D28D]"
              : "border-white/[0.08] text-[#8F8574] hover:border-white/[0.14] hover:text-[#D8CDB6]"
          )}
        >
          List
        </button>
        <button
          type="button"
          onClick={() => setViewMode("month")}
          aria-pressed={viewMode === "month"}
          className={cn(
            "inline-flex min-h-11 items-center rounded-full border px-4 text-[0.8125rem] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
            viewMode === "month"
              ? "border-[#E9B84A]/35 bg-[#E9B84A]/[0.08] text-[#F1D28D]"
              : "border-white/[0.08] text-[#8F8574] hover:border-white/[0.14] hover:text-[#D8CDB6]"
          )}
        >
          Month
        </button>
      </div>

      {viewMode === "month" ? (
        <div className="mt-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start lg:gap-6">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            <EventCalendar
              events={events}
              selectedDate={selectedDate}
              onSelectDate={setSelectedDate}
              today={today}
            />
          </div>

          <section
            className="mt-5 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:mt-0"
            aria-labelledby="selected-day-heading"
          >
            <div className="flex items-start justify-between gap-3">
              <h2
                id="selected-day-heading"
                className="min-w-0 flex-1 text-[1rem] font-semibold leading-snug tracking-[-0.02em] text-[#EDE3CF]"
              >
                {formatDateLong(selectedDate)}
              </h2>
              <button
                type="button"
                onClick={() => openAdd(selectedDate)}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-[#E9B84A]/25 px-3.5 text-[0.75rem] font-semibold text-[#D8B66A] transition-colors hover:bg-[#E9B84A]/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
              >
                <Plus className="size-3.5" strokeWidth={2.2} />
                Add event
              </button>
            </div>

            {selectedEvents.length ? (
              <div className="mt-4 grid gap-4">
                {selectedEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    today={today}
                    highlighted={highlightedEventId === event.id}
                    onToggleItem={toggleEventItem}
                    onEdit={openEdit}
                    onDelete={setDeleteTarget}
                    onOpenAlbum={(id) => navigate(`/events/${id}/album`)}
                  />
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-2xl border border-dashed border-white/[0.08] px-4 py-6 text-center text-[0.8rem] text-[#8F8574]">
                No events on this day.
              </p>
            )}
          </section>
        </div>
      ) : events.length === 0 ? (
        <div className="mt-6 rounded-[1.6rem] border border-dashed border-[#E9B84A]/20 px-6 py-10 text-center">
          <p className="text-sm font-medium text-[#D8CDB6]">Nothing planned yet</p>
          <button
            type="button"
            onClick={() => openAdd()}
            className="vq-gold-button mt-5 inline-flex h-11 items-center justify-center rounded-full px-5 text-xs font-semibold"
          >
            Plan an event
          </button>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-2">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              today={today}
              highlighted={highlightedEventId === event.id}
              onToggleItem={toggleEventItem}
              onEdit={openEdit}
              onDelete={setDeleteTarget}
              onOpenAlbum={(id) => navigate(`/events/${id}/album`)}
            />
          ))}
        </div>
      )}

      <NotificationsDialog
        open={notificationsOpen}
        onOpenChange={setNotificationsOpen}
        notifications={notifications}
      />

      <EventDialog
        open={addOpen}
        initialDate={addDate}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open) setAddDate(null);
        }}
      />
      <EventDialog open={editOpen} event={editEvent} onOpenChange={setEditOpen} />

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent showCloseButton={false} className={dialogShellClass}>
          <DialogBackdrop />

          <DialogHeaderBlock
            eyebrow="Remove event"
            title="Delete this event?"
            description={
              deleteTarget?.photos?.length
                ? "Its photo album will be removed too. You can undo this right after."
                : "You can undo this right after."
            }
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
              submitLabel="Delete event"
              submitType="button"
              onSubmit={() => {
                if (deleteTarget) deleteEvent(deleteTarget.id);
                setDeleteTarget(null);
              }}
              tone="danger"
            />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
