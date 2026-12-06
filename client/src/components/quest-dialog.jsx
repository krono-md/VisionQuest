import { useEffect, useRef, useState } from "react";
import { CalendarRange, Sun, Target, Zap } from "lucide-react";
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
  fieldTextareaClass,
} from "@/components/dialog-kit";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { DEFAULT_XP } from "@/lib/gamification";
import { cn } from "@/lib/utils";

const REPEAT_OPTIONS = [
  { value: "daily", label: "Daily", Icon: Sun },
  { value: "weekly", label: "Weekly", Icon: CalendarRange },
  { value: "one-time", label: "Once", Icon: Target },
];

export default function QuestDialog({ open, onOpenChange, task = null }) {
  const { addTask, updateTask } = useApp();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [frequency, setFrequency] = useState("daily");
  const [dueDate, setDueDate] = useState("");
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const titleRef = useRef(null);
  const rewardXp =
    task && frequency === task.frequency && Number.isFinite(Number(task.xpReward))
      ? Number(task.xpReward)
      : DEFAULT_XP[frequency];

  useEffect(() => {
    if (!open) return;
    setTitle(task?.title ?? "");
    setDescription(task?.description ?? "");
    setFrequency(task?.frequency ?? "daily");
    setDueDate(task?.dueDate ?? "");
    setError("");
    setFormError("");
    setSaving(false);
  }, [open, task]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const cleanTitle = title.trim();

    if (!cleanTitle) {
      setError("Give your quest a name.");
      titleRef.current?.focus();
      return;
    }

    const payload = {
      title: cleanTitle,
      description: description.trim(),
      frequency,
      dueDate: frequency === "one-time" ? dueDate || null : null,
      xpReward: rewardXp,
    };

    setFormError("");
    setSaving(true);

    try {
      const saved = task
        ? await updateTask(task.id, payload)
        : await addTask({
            ...payload,
            taskType: frequency === "daily" ? "habit" : "routine",
          });

      if (!saved) {
        setFormError(
          task
            ? "Couldn’t save your changes. Check your connection and try again."
            : "Couldn’t add this quest. Check your connection and try again."
        );
        return;
      }

      if (task) notify({ title: "Quest updated" });
      onOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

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

        <DialogHeaderBlock title={task ? "Edit quest" : "New quest"} />

        <form onSubmit={handleSubmit} className="relative mt-5 grid gap-4 px-6">
          <div>
            <FieldLabel htmlFor="quest-title">Quest name</FieldLabel>
            <input
              ref={titleRef}
              id="quest-title"
              type="text"
              autoFocus
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "quest-title-error" : undefined}
              autoComplete="off"
              maxLength={80}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                setError("");
                setFormError("");
              }}
              placeholder="e.g. Walk for 20 minutes"
              className={fieldInputClass}
            />
            <FormError id="quest-title-error">{error}</FormError>
          </div>

          <div>
            <FieldLabel htmlFor="quest-description" optional>Note</FieldLabel>
            <textarea
              id="quest-description"
              rows={2}
              maxLength={160}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Walk around house"
              className={cn(fieldTextareaClass, "min-h-[4.25rem]")}
            />
          </div>

          <fieldset className="min-w-0 border-0 p-0">
            <legend className={fieldLabelClass}>Repeat</legend>

            <div className="grid grid-cols-3 gap-2">
              {REPEAT_OPTIONS.map(({ value, label, Icon }) => {
                const selected = frequency === value;

                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      setFrequency(value);

                      if (value === "one-time") {
                        requestAnimationFrame(() => {
                          document
                            .querySelector('[data-slot="dialog-content"]')
                            ?.scrollTo({
                              top: Number.MAX_SAFE_INTEGER,
                              behavior: "smooth",
                            });
                        });
                      }
                    }}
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
                    <span className="text-[0.72rem] font-semibold leading-none">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <p className="flex items-center gap-1.5 text-[0.7rem] text-[#8F8574]">
            <Zap aria-hidden className="size-3 shrink-0 text-[#C9A85B]" strokeWidth={2} />
            Earns
            <span className="font-semibold text-[#C9A85B]">
              +{rewardXp} XP
            </span>
            {frequency === "one-time" ? "when completed." : "each completion."}
          </p>

          {frequency === "one-time" && (
            <DateField
              id="quest-due-date"
              label="Due date"
              optional
              value={dueDate}
              onChange={setDueDate}
              placeholder="No due date"
            />
          )}

          <FormError id="quest-form-error">{formError}</FormError>

          <DialogActions
            onCancel={() => onOpenChange(false)}
            submitLabel={saving ? "Saving…" : task ? "Save changes" : "Add quest"}
            pending={saving}
          />
        </form>
      </DialogContent>
    </Dialog>
  );
}
