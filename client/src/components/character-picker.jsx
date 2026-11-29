import { useEffect, useMemo, useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";

import ShapeRunner from "@/components/shape-runner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import {
  CHARACTERS,
  characterById,
  formatDistance,
  totalDistanceForUser,
  unlockedCharacterIds,
} from "@/lib/journey";
import { cn } from "@/lib/utils";

export default function CharacterPicker({ open, onOpenChange }) {
  const { currentUser, selectJourneyCharacter } = useApp();
  const totalMeters = totalDistanceForUser(currentUser);
  const unlocked = useMemo(() => unlockedCharacterIds(totalMeters), [totalMeters]);
  const currentId = currentUser?.journey?.characterId ?? CHARACTERS[0].id;
  const [selectedId, setSelectedId] = useState(currentId);

  useEffect(() => {
    if (open) setSelectedId(currentId);
  }, [currentId, open]);

  const selected = characterById(selectedId);
  const nextLocked = CHARACTERS.filter((character) => character.unlockAt && totalMeters < character.unlockAt)[0];

  function choose() {
    if (selectJourneyCharacter(selected.id)) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(dialogShellClass, "max-h-[calc(100svh-2rem)] overflow-y-auto overscroll-contain sm:max-w-[25rem]")}
      >
        <DialogBackdrop />

        <div className="relative">
          <DialogHeaderBlock
            eyebrow="Trail companion"
            title="Choose your runner"
            description="A small silhouette to keep you company on the road. Your profile photo stays yours."
          />

          <div className="px-6 pt-5">
            <div className="vq-picker-stage relative flex h-[9.5rem] items-end justify-center overflow-hidden rounded-[1.4rem] border border-[#E9B84A]/20">
              <span aria-hidden className="vq-picker-glow" />
              <span aria-hidden className="vq-picker-ground" />
              <ShapeRunner
                characterId={selected.id}
                className="relative z-10 h-[8.7rem] w-auto"
                label={selected.name}
              />
              <span className="absolute left-4 top-3 z-10 text-[0.58rem] font-semibold uppercase tracking-[0.22em] text-[#C6A45E]">
                Your runner
              </span>
              <span className="absolute right-4 top-3 z-10 rounded-full border border-[#E9B84A]/20 bg-[#0A0704]/60 px-2 py-1 text-[0.58rem] font-medium tabular-nums text-[#C9A85B]">
                {formatDistance(totalMeters)}
              </span>
            </div>

            <div className="mt-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[1.05rem] font-semibold text-[#F5ECD9]">{selected.name}</p>
                <p className="mt-0.5 text-[0.73rem] leading-relaxed text-[#8E8371]">{selected.description}</p>
              </div>
              <span className="mt-0.5 shrink-0 rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.08] px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.12em] text-[#C9A85B]">
                {unlocked.includes(selected.id) ? "Ready" : "Locked"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {CHARACTERS.map((character) => {
                const isLocked = !unlocked.includes(character.id);
                const isSelected = selectedId === character.id;

                return (
                  <button
                    key={character.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => setSelectedId(character.id)}
                    aria-pressed={isSelected}
                    className={cn(
                      "group relative flex min-h-[5.4rem] items-center gap-2.5 overflow-hidden rounded-[1.1rem] border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45",
                      isSelected
                        ? "border-[#E9B84A]/55 bg-[#E9B84A]/[0.09]"
                        : "border-white/[0.07] bg-[#0A0704]/70 hover:border-white/[0.16]",
                      isLocked && "cursor-not-allowed opacity-55"
                    )}
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-[0.8rem] bg-white/[0.025]">
                      <ShapeRunner characterId={character.id} className="h-[3.3rem] w-auto" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.78rem] font-semibold text-[#EDE3CF]">
                        {character.name}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-[0.58rem] leading-tight text-[#8B8170]">
                        {isLocked ? (
                          <>
                            <Lock className="size-2.5 shrink-0" strokeWidth={2.2} />
                            {character.unlockAt ? formatDistance(character.unlockAt) : "Locked"}
                          </>
                        ) : isSelected ? (
                          <>
                            <Check className="size-2.5 shrink-0 text-[#E9C46A]" strokeWidth={2.5} />
                            Selected
                          </>
                        ) : (
                          "Tap to preview"
                        )}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 text-[0.66rem] leading-relaxed text-[#8E8371]">
              <Sparkles className="size-3.5 shrink-0 text-[#C9A85B]" strokeWidth={1.9} />
              {nextLocked
                ? `Next runner unlocks at ${formatDistance(nextLocked.unlockAt)}.`
                : "All runners unlocked. Keep moving."}
            </div>
          </div>

          <div className="flex items-center gap-2 px-6 pb-6 pt-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-12 shrink-0 rounded-full border border-white/10 px-5 text-[0.86rem] font-medium text-[#B9AD97] transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={choose}
              disabled={!unlocked.includes(selected.id)}
              className="vq-gold-button h-12 flex-1 rounded-full text-[0.92rem] font-semibold disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60"
            >
              Choose {selected.name}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}