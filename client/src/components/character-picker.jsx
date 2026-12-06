import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Lock, Sparkles } from "lucide-react";

import CharacterAvatar from "@/components/character-avatar";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  dialogShellClass,
} from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import {
  CHARACTERS,
  buffText,
  characterById,
  characterStats,
  formatDistance,
  unlockProgress,
  unlockedCharacterIdsFor,
} from "@/lib/journey";
import { celebrationDuration, preloadAvatarFrames } from "@/lib/avatar-frames";
import { cn } from "@/lib/utils";

export default function CharacterPicker({ open, onOpenChange }) {
  const { currentUser, userTasks, selectJourneyCharacter, preferences } = useApp();
  const stats = useMemo(
    () => characterStats({ user: currentUser, tasks: userTasks ?? [] }),
    [currentUser, userTasks]
  );
  const unlocked = useMemo(
    () => unlockedCharacterIdsFor(currentUser, userTasks ?? []),
    [currentUser, userTasks]
  );
  const currentId = currentUser?.journey?.characterId ?? CHARACTERS[0].id;
  const [selectedId, setSelectedId] = useState(currentId);
  const [celebratingId, setCelebratingId] = useState(null);
  const [celebratingTick, setCelebratingTick] = useState(0);
  const previewTokenRef = useRef(0);
  const reducedMotion =
    Boolean(preferences?.reduceMotion) ||
    (typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches);

  useEffect(() => {
    if (open) {
      setSelectedId(currentId);
      setCelebratingId(null);
    }
  }, [currentId, open]);

  useEffect(() => {
    if (!celebratingId) return undefined;
    const timer = window.setTimeout(
      () => setCelebratingId(null),
      reducedMotion ? 900 : celebrationDuration(celebratingId)
    );
    return () => window.clearTimeout(timer);
  }, [celebratingId, celebratingTick, reducedMotion]);

  async function preview(character) {
    const token = previewTokenRef.current + 1;
    previewTokenRef.current = token;
    setSelectedId(character.id);
    setCelebratingId(null);

    await preloadAvatarFrames(character.id);
    if (token !== previewTokenRef.current) return;

    setCelebratingId(character.id);
    setCelebratingTick((tick) => tick + 1);
  }

  const selected = characterById(selectedId);
  const selectedProgress = unlockProgress(selected.unlock, stats);
  const nextLocked = CHARACTERS.find((character) => !unlocked.includes(character.id));

  async function choose() {
    if (await selectJourneyCharacter(selected.id)) onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(dialogShellClass, "max-h-[calc(100svh-2rem)] overflow-y-auto overscroll-contain sm:max-w-[25rem]")}
      >
        <DialogBackdrop />

        <div className="relative">
          <DialogHeaderBlock title="Choose your runner" />

          <div className="px-6 pt-5">
            <div className="vq-picker-stage relative flex h-[9.5rem] items-end justify-center overflow-hidden rounded-[1.4rem] border border-[#24190E]/20 pb-[0.16rem]">
              <span aria-hidden className="vq-picker-ground" />
              <CharacterAvatar
                key={`${selected.id}-${celebratingTick}`}
                characterId={selected.id}
                celebrating={celebratingId === selected.id}
                reducedMotion={reducedMotion}
                className="relative z-10 h-[10rem] w-[7.5rem]"
                label={selected.name}
              />
              <span className="absolute right-4 top-3 z-10 rounded-full border border-[#24190E]/20 bg-[#E7D5B0]/75 px-2 py-1 text-[0.625rem] font-medium tabular-nums text-[#2B1E0F]">
                {formatDistance(stats.meters)}
              </span>
            </div>

            <div className="mt-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[1.05rem] font-semibold text-[#F5ECD9]">{selected.name}</p>
                <p className="mt-0.5 text-[0.75rem] leading-relaxed text-[#8E8371]">{selected.description}</p>
                <p className="mt-1.5 flex items-start gap-1.5 text-[0.75rem] font-medium text-[#E9C46A]">
                  <span className="min-w-0">
                    {selected.buffName} · {buffText(selected)}
                  </span>
                </p>
                {!selectedProgress.met && !unlocked.includes(selected.id) && (
                  <p className="mt-1 text-[0.75rem] leading-relaxed text-[#8E8371]">
                    Unlock: {selectedProgress.label}
                  </p>
                )}
              </div>
              <span className="mt-0.5 shrink-0 rounded-full border border-[#E9B84A]/20 bg-[#E9B84A]/[0.08] px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-[#C9A85B]">
                {unlocked.includes(selected.id)
                  ? selected.id === currentId
                    ? "Equipped"
                    : "Ready"
                  : "Locked"}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2 min-[360px]:grid-cols-2">
              {CHARACTERS.map((character) => {
                const isLocked = !unlocked.includes(character.id);
                const isSelected = selectedId === character.id;

                return (
                  <button
                    key={character.id}
                    type="button"
                    disabled={isLocked}
                    onClick={() => preview(character)}
                    aria-pressed={isSelected}
                    className={cn(
                      "group relative flex min-h-[5.4rem] items-center gap-2.5 overflow-hidden rounded-[1.1rem] border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45",
                      isSelected
                        ? "border-[#E9B84A]/55 bg-[#E9B84A]/[0.09]"
                        : "border-white/[0.07] bg-[#0A0704]/70 hover:border-white/[0.16]",
                      isLocked && "cursor-not-allowed opacity-55"
                    )}
                  >
                    <span className="grid size-12 shrink-0 place-items-center overflow-hidden rounded-[0.8rem] bg-[#D8C39A]">
                      <CharacterAvatar
                        characterId={character.id}
                        animated={false}
                        className="h-12 w-9"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[0.8125rem] font-semibold text-[#EDE3CF]">
                        {character.name}
                      </span>
                      <span className="block truncate text-[0.625rem] font-medium text-[#C9A85B]">
                        {character.buffName}
                      </span>
                      <span className="mt-1 flex items-center gap-1 text-[0.625rem] leading-tight text-[#8B8170]">
                        {isLocked ? (
                          <>
                            <Lock className="size-2.5 shrink-0" strokeWidth={2.2} />
                            {unlockProgress(character.unlock, stats).label}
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

            <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.025] px-3 py-2.5 text-[0.75rem] leading-relaxed text-[#8E8371]">
              {nextLocked ? (
                <Lock className="size-3.5 shrink-0 text-[#C9A85B]" strokeWidth={1.9} />
              ) : (
                <Check className="size-3.5 shrink-0 text-[#C9A85B]" strokeWidth={2.2} />
              )}
              {nextLocked
                ? `Next runner: ${nextLocked.name} · ${unlockProgress(nextLocked.unlock, stats).label}`
                : "All runners unlocked"}
            </div>
          </div>

          <div className="sticky bottom-0 z-20 mt-3 flex items-center gap-2 rounded-b-[1.75rem] border-t border-white/[0.07] bg-[#0E0A06] px-6 pb-5 pt-3">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="h-12 shrink-0 rounded-full border border-white/10 px-5 text-[0.875rem] font-medium text-[#B9AD97] transition-colors hover:border-white/20 hover:bg-white/[0.04] hover:text-[#F6EEDC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/40"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={choose}
              disabled={!unlocked.includes(selected.id)}
              className="vq-gold-button h-12 flex-1 rounded-full text-[0.9375rem] font-semibold disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60"
            >
              Choose {selected.name}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
