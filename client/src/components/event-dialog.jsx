import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { todayISO } from "@/lib/date";
import { EVENT_TYPES } from "@/lib/gamification";
import { cn } from "@/lib/utils";

function makeItemId() {
  return globalThis.crypto?.randomUUID?.() ?? "item-" + Date.now() + "-" + Math.random().toString(36).slice(2);
}

export default function EventDialog({ open, onOpenChange, event = null }) {
  const { addEvent, updateEvent } = useApp();
  const [title, setTitle] = useState("");
  const [eventType, setEventType] = useState("Other");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [items, setItems] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setEventType(event?.eventType ?? "Other");
    setStartDate(event?.startDate ?? todayISO());
    setEndDate(event?.endDate ?? "");
    setItems((event?.items ?? []).map((item) => ({ ...item })));
    setError("");
  }, [open, event]);

  function updateItem(id, patch) {
    setItems((current) => current.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((current) => [...current, { id: makeItemId(), text: "", done: false }]);
  }

  function removeItem(id) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  function handleSubmit(eventObject) {
    eventObject.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Give your event a name.");
      return;
    }
    if (!startDate) {
      setError("Add a start date.");
      return;
    }
    if (endDate && endDate < startDate) {
      setError("The end date can't be before the start date.");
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

    if (event) {
      updateEvent(event.id, payload);
      toast.success("Event updated");
    } else {
      addEvent(payload);
    }

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[23rem]">
        <DialogHeader>
          <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
            {event ? "Edit event" : "New event"}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#958A77]">
            {event ? "Update the plan and its checklist." : "Something worth looking forward to."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <div>
            <label htmlFor="event-title" className="mb-2 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]">
              Event name
            </label>
            <input
              id="event-title"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={80}
              value={title}
              onChange={(inputEvent) => {
                setTitle(inputEvent.target.value);
                setError("");
              }}
              placeholder="e.g. Mt. Fuji Hiking"
              className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[0.92rem] text-[#F6EEDC] outline-none transition-colors placeholder:text-[#6F6656] focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20"
            />
          </div>

          <div>
            <label htmlFor="event-type" className="mb-2 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]">
              Type
            </label>
            <select
              id="event-type"
              value={eventType}
              onChange={(inputEvent) => setEventType(inputEvent.target.value)}
              className="h-11 w-full rounded-2xl border border-white/10 bg-[#0B0804] px-4 text-[0.92rem] text-[#F6EEDC] outline-none transition-colors focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20 [color-scheme:dark]"
            >
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="event-start" className="mb-2 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]">
                Starts
              </label>
              <input
                id="event-start"
                type="date"
                value={startDate}
                onChange={(inputEvent) => {
                  setStartDate(inputEvent.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-[0.82rem] text-[#F6EEDC] outline-none transition-colors focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20 [color-scheme:dark]"
              />
            </div>
            <div>
              <label htmlFor="event-end" className="mb-2 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]">
                Ends <span className="normal-case tracking-normal text-[#6F6656]">(optional)</span>
              </label>
              <input
                id="event-end"
                type="date"
                value={endDate}
                onChange={(inputEvent) => {
                  setEndDate(inputEvent.target.value);
                  setError("");
                }}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-[0.82rem] text-[#F6EEDC] outline-none transition-colors focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20 [color-scheme:dark]"
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="-mt-1 pl-1 text-xs text-[#E9A28C]">
              {error}
            </p>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]">
                Checklist
              </span>
              <button
                type="button"
                onClick={addItem}
                className="-my-2 inline-flex min-h-11 items-center gap-1 px-2 text-xs font-medium text-[#E0B04A] transition-colors hover:text-[#F2C75C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50"
              >
                <Plus className="size-3.5" />
                Add item
              </button>
            </div>

            <div className="grid gap-2">
              {items.map((item) => (
                <div key={item.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateItem(item.id, { done: !item.done })}
                    aria-pressed={item.done}
                    aria-label={(item.done ? "Mark as not done: " : "Mark as done: ") + (item.text || "item")}
                    className="grid size-10 shrink-0 place-items-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid size-5 place-items-center rounded-[0.35rem] border transition-colors",
                        item.done
                          ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                          : "border-[#6D6454] bg-[#0B0804]"
                      )}
                    >
                      {item.done && <Check className="size-3" strokeWidth={3} />}
                    </span>
                  </button>
                  <input
                    type="text"
                    value={item.text}
                    maxLength={100}
                    onChange={(inputEvent) => updateItem(item.id, { text: inputEvent.target.value })}
                    placeholder="Checklist item"
                    aria-label="Checklist item"
                    className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[0.84rem] text-[#F6EEDC] outline-none transition-colors placeholder:text-[#6F6656] focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20"
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label="Remove checklist item"
                    className="grid size-9 shrink-0 place-items-center rounded-full text-[#8F8574] transition-colors hover:bg-white/[0.05] hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40"
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {items.length === 0 && (
              <p className="rounded-2xl border border-dashed border-white/10 px-3 py-3 text-xs text-[#7F7565]">
                Add a few things to prepare.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="mt-1 h-12 w-full rounded-full border border-[#F2D27C]/15 bg-gradient-to-b from-[#A5811D] to-[#7A5808] text-base font-semibold text-[#120D02] shadow-[inset_0_1px_0_rgba(255,244,205,0.26),0_18px_40px_-18px_rgba(214,150,24,0.5)] transition-all duration-300 hover:from-[#B08A22] hover:to-[#856210] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100C07]"
          >
            {event ? "Save changes" : "Add event"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
