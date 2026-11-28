import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { DEFAULT_XP } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "one-time", label: "Once" },
];

export default function QuestDialog({ open, onOpenChange, task = null }) {
  const { addTask, updateTask } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setFrequency(task?.frequency ?? "daily");
    setDueDate(task?.dueDate ?? "");
    setError("");
  }, [open, task]);

  function handleSubmit(event) {
    event.preventDefault();
    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Give your quest a name.");
      return;
    }

    const payload = {
      title: cleanTitle,
      description: description.trim(),
      frequency,
      dueDate: frequency === "one-time" ? dueDate || null : null,
      xpReward: DEFAULT_XP[frequency],
    };

    if (task) {
      updateTask(task.id, payload);
      toast.success("Quest updated");
    } else {
      addTask({
        ...payload,
        taskType: frequency === "daily" ? "habit" : "routine",
      });
    }

    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[calc(100%-2rem)] gap-0 rounded-[1.5rem] border-[#E9B84A]/20 bg-[#100C07] p-6 text-[#F6EEDC] sm:max-w-[22rem]">
        <DialogHeader>
          <DialogTitle className="text-[1.15rem] font-semibold tracking-[-0.01em] text-[#F7EFDD]">
            {task ? "Edit quest" : "New quest"}
          </DialogTitle>
          <DialogDescription className="text-sm text-[#958A77]">
            {task ? "Adjust the details and keep going." : "One small step for today."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
          <div>
            <label htmlFor="quest-title" className="sr-only">
              Quest name
            </label>
            <input
              id="quest-title"
              type="text"
              autoFocus
              autoComplete="off"
              maxLength={80}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
              }}
              placeholder="e.g. Walk for 20 minutes"
              className="h-12 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 text-[0.95rem] text-[#F6EEDC] outline-none transition-colors placeholder:text-[#6F6656] focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20"
            />
            {error && (
              <p role="alert" className="mt-2 pl-1 text-xs text-[#E9A28C]">
                {error}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="quest-description" className="sr-only">
              Quest description
            </label>
            <textarea
              id="quest-description"
              rows={2}
              maxLength={160}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Add a short note (optional)"
              className="w-full resize-none rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-[0.9rem] leading-relaxed text-[#F6EEDC] outline-none transition-colors placeholder:text-[#6F6656] focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20"
            />
          </div>

          <fieldset>
            <legend className="mb-2 text-[0.7rem] font-semibold uppercase tracking-[0.16em] text-[#8F8574]">
              Repeat
            </legend>
            <div className="grid grid-cols-3 gap-2">
              {FREQUENCY_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setFrequency(option.value)}
                  aria-pressed={frequency === option.value}
                  className={cn(
                    "h-11 rounded-full border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/50",
                    frequency === option.value
                      ? "border-[#E9B84A] bg-[#E9B84A] text-[#1A1204]"
                      : "border-white/10 bg-white/[0.03] text-[#B9AD97] hover:border-white/20 hover:text-[#F0E6D2]"
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </fieldset>

          {frequency === "one-time" && (
            <div>
              <label
                htmlFor="quest-due-date"
                className="mb-2 block text-[0.68rem] font-medium uppercase tracking-[0.14em] text-[#8F8574]"
              >
                Due date{" "}
                <span className="normal-case tracking-normal text-[#6F6656]">
                  (optional)
                </span>
              </label>
              <input
                id="quest-due-date"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-[0.82rem] text-[#F6EEDC] outline-none transition-colors focus:border-[#E9B84A]/50 focus:ring-2 focus:ring-[#E9B84A]/20 [color-scheme:dark]"
              />
            </div>
          )}

          <button
            type="submit"
            className="mt-1 h-12 w-full rounded-full border border-[#F2D27C]/15 bg-gradient-to-b from-[#A5811D] to-[#7A5808] text-base font-semibold text-[#120D02] shadow-[inset_0_1px_0_rgba(255,244,205,0.26),0_18px_40px_-18px_rgba(214,150,24,0.5)] transition-all duration-300 hover:from-[#B08A22] hover:to-[#856210] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100C07]"
          >
            {task ? "Save changes" : "Add quest"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
