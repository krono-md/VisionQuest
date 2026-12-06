import { useEffect, useRef, useState } from "react";
import {
  Cake,
  CalendarDays,
  Check,
  GraduationCap,
  Heart,
  Plane,
  Plus,
  Users,
  X,
} from "lucide-react";
import { notify } from "@/lib/notify";

import DateField from "@/components/date-field";
import {
  DialogActions,
  DialogBackdrop,
  DialogHeaderBlock,
  FieldLabel,
  FormError,
  dialogShellClass,
  fieldInputClass,
  fieldLabelClass,
} from "@/components/dialog-kit";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { todayISO } from "@/lib/date";
import { EVENT_TYPES } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const TYPE_ICONS = {
  Birthday: Cake,
  Trip: Plane,
  Exam: GraduationCap,
  Wedding: Heart,
  Meeting: Users,
  Other: CalendarDays,
};

function makeItemId() {
  return globalThis.crypto?.randomUUID?.() ?? "item-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

export default function EventDialog({ open, onOpenChange, event = null, initialDate = null }) {
  const { addEvent, updateEvent } = useApp();
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("Other");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setEventType(event?.eventType ?? "Other");
    setStartDate(event?.startDate ?? initialDate ?? todayISO());
    setEndDate(event?.endDate ?? "");
    setItems((event?.items ?? []).map((item) => ({ ...item })));
    setError(null);
    setFormError("");
    setSaving(false);
  }, [open, event, initialDate]);

  function updateItem(id, patch) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((current) => [...current, { id: makeItemId(), text: "", done: false }]);
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function handleStartChange(next) {
    setStartDate(next);
    if (endDate && next && endDate < next) setEndDate("");
    setError(null);
  }

  async function handleSubmit(eventObject) {
    eventObject.preventDefault();
    if (saving) return;

    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError({ field: "title", message: "Give your event a name." });
      titleRef.current?.focus();
      return;
    }
    if (!startDate) {
      setError({ field: "date", target: "event-start", message: "Add a start date." });
      document.getElementById("event-start")?.focus();
      return;
    }
    if (endDate && endDate < startDate) {
      setError({
        field: "date",
        target: "event-end",
        message: "The end date can’t be before the start date.",
      });
      document.getElementById("event-end")?.focus();
      return;
    }

    const cleanItems = items
      .map((item) => ({ ...item, text: item.text.trim() }))
      .filter((item) => item.text)
      .map((item) => ({
        id: item.id || makeItemId(),
        text: item.text,
        done: Boolean(item.done),
      }));

    const payload = {
      title: cleanTitle,
      eventType,
      description: event?.description ?? "",
      startDate,
      endDate: endDate || null,
      items: cleanItems,
    };

    setFormError("");
    setSaving(true);

    try {
      const saved = event
        ? await updateEvent(event.id, payload, event.items ?? [])
        : await addEvent(payload);

      if (!saved) {
        setFormError(
          event
            ? "Couldn’t save your changes. Check your connection and try again."
            : "Couldn’t add this event. Check your connection and try again."
        );
        return;
      }

      if (event) notify({ title: "Event updated" });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  const doneCount = items.filter((item) => item.done).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={dialogShellClass}
        onOpenAutoFocus={(focusEvent) => {
          focusEvent.preventDefault();
          focusEvent.currentTarget.querySelector("input")?.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock title={event ? "Edit event" : "New event"} />

        <form onSubmit={handleSubmit} className="relative mt-5 grid min-w-0 grid-cols-1 gap-4 px-6">
          <div>
            <FieldLabel htmlFor="event-title">Event name</FieldLabel>
            <input
              ref={titleRef}
              id="event-title"
              type="text"
              autoFocus
              aria-invalid={error?.field === "title" ? true : undefined}
              aria-describedby={error?.field === "title" ? "event-title-error" : undefined}
              autoComplete="off"
              maxLength={80}
              value={title}
              onChange={(inputEvent) => {
                setTitle(inputEvent.target.value);
                setError(null);
                setFormError("");
              }}
              placeholder="e.g. Mt. Fuji Hiking"
              className={fieldInputClass}
            />
            <FormError id="event-title-error">
              {error?.field === "title" ? error.message : null}
            </FormError>
          </div>

          <fieldset className="min-w-0 border-0 p-0">
            <legend className={fieldLabelClass}>Type</legend>

            <div className="grid grid-cols-3 gap-2">
              {EVENT_TYPES.map((type) => {
                const Icon = TYPE_ICONS[type] ?? CalendarDays;
                const selected = eventType === type;

                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setEventType(type)}
                    aria-pressed={selected}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50",
                      selected
                        ? "border-[#F3D488]/70 bg-[linear-gradient(180deg,#F7DC97_0%,#E6B94D_55%,#CD9820_100%)] text-[#241804] shadow-[0_10px_24px_-14px_rgba(233,184,74,0.9)]"
                        : "border-white/[0.08] bg-white/[0.03] text-[#B9AD97] hover:border-white/15 hover:bg-white/[0.05]"
                    )}
                  >
                    <Icon
                      aria-hidden
                      className={cn(
                        "size-[15px]",
                        selected ? "text-[#2A1C05]" : "text-[#C9A85B]"
                      )}
                      strokeWidth={1.9}
                    />
                    <span className="text-[0.75rem] font-semibold leading-none">{type}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <DateField
              id="event-start"
              label="Starts"
              value={startDate}
              onChange={handleStartChange}
              placeholder="Pick a day"
              invalid={error?.target === "event-start"}
              describedBy={error?.target === "event-start" ? "event-date-error" : undefined}
            />

            <DateField
              id="event-end"
              label="Ends"
              optional
              value={endDate}
              onChange={(next) => {
                setEndDate(next);
                setError(null);
              }}
              min={startDate || null}
              placeholder="No end date"
              invalid={error?.target === "event-end"}
              describedBy={error?.target === "event-end" ? "event-date-error" : undefined}
            />

            <FormError id="event-date-error">
              {error?.field === "date" ? error.message : null}
            </FormError>
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-3">
              <span className={cn(fieldLabelClass, "mb-0")}>Checklist</span>
              <span className="text-[0.6875rem] font-medium tabular-nums text-[#8F8574]">
                {items.length ? doneCount + " / " + items.length + " ready" : "Optional"}
              </span>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-2">
              {items.map((item, index) => (
                <div
                  key={item.id}
                  className="flex min-w-0 items-center gap-1 rounded-2xl border border-white/[0.07] bg-[#0B0804]/60 pl-1.5 pr-1 transition-colors focus-within:border-[#E9B84A]/30"
                >
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { done: !item.done })}
                    aria-pressed={item.done}
                    aria-label={(item.done ? "Mark as not done: " : "Mark as done: ") + (item.text || "item")}
                    className={cn(
                      "grid size-11 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40",
                      item.done
                        ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                        : "border-[#6D6454] text-transparent hover:border-[#E9B84A]/60"
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} aria-hidden />
                  </button>

                  <input
                    type="text"
                    value={item.text}
                    maxLength={100}
                    onChange={(inputEvent) => updateItem(item.id, { text: inputEvent.target.value })}
                    placeholder={`Item ${index + 1}`}
                    aria-label={`Checklist item ${index + 1}`}
                    className="h-11 min-w-0 flex-1 bg-transparent text-base text-[#F2E9D7] outline-none placeholder:text-[#8F8574]"
                  />

                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove checklist item"
                    className="grid size-11 shrink-0 place-items-center rounded-full text-[#8F8574] transition-colors hover:bg-white/[0.06] hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addItem}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[#E9B84A]/25 text-[0.78rem] font-medium text-[#C9A85B] transition-colors hover:border-[#E9B84A]/45 hover:bg-[#E9B84A]/[0.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              <Plus className="size-3.5" strokeWidth={2.2} aria-hidden />
              Add checklist item
            </button>
          </div>

          <FormError id="event-form-error">{formError}</FormError>

          <DialogActions
            onCancel={() => onOpenChange(false)}
            submitLabel={saving ? "Saving…" : event ? "Save changes" : "Add event"}
            pending={saving}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
