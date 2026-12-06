import { useEffect, useState } from "react";

import { celebrationFor } from "@/lib/avatar-frames";
import { characterById, DEFAULT_CHARACTER_ID } from "@/lib/journey";
import { cn } from "@/lib/utils";

export default function CharacterAvatar({
  characterId = DEFAULT_CHARACTER_ID,
  celebrating = false,
  animated = true,
  reducedMotion = false,
  className,
  label,
}) {
  const character = characterById(characterId);
  const celebration = celebrationFor(character.id);
  const { frames, stepMs } = celebration;
  const [frameIndex, setFrameIndex] = useState(0);

  useEffect(() => {
    setFrameIndex(0);
    if (!celebrating || reducedMotion) return undefined;

    const timers = frames.slice(1).map((_, index) =>
      window.setTimeout(() => setFrameIndex(index + 1), (index + 1) * stepMs)
    );

    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [celebrating, character.id, reducedMotion, frames, stepMs]);

  return (
    <span
      className={cn(
        "vq-avatar",
        animated && "vq-avatar--animated",
        animated && celebrating && "is-celebrating",
        className
      )}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <img
        src={`/avatars/kenney/${character.id}-idle.png`}
        alt=""
        width="192"
        height="256"
        draggable={false}
        decoding="async"
        className="vq-avatar-frame vq-avatar-idle"
      />
      {animated &&
        frames.map((frame, index) => (
          <img
            key={`${frame}-${index}`}
            src={`/avatars/kenney/${character.id}-${frame}.png`}
            alt=""
            width="192"
            height="256"
            draggable={false}
            decoding="async"
            className={cn(
              "vq-avatar-frame vq-avatar-cheer",
              celebrating && index === frameIndex && "is-active"
            )}
          />
        ))}
    </span>
  );
}