import { useEffect, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DialogBackdrop,
  DialogHeaderBlock,
  FormError,
  dialogShellClass,
} from "@/components/dialog-kit";
import { useApp } from "@/context/app-context";
import { notify } from "@/lib/notify";
import { cn } from "@/lib/utils";

const AVATAR_SIZE = 320;
const MAX_FILE_BYTES = 12 * 1024 * 1024;

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("unreadable"));
    };
    image.src = url;
  });
}

async function makeAvatar(file) {
  const image = await loadImage(file);
  const canvas = document.createElement("canvas");
  canvas.width = AVATAR_SIZE;
  canvas.height = AVATAR_SIZE;

  const context = canvas.getContext("2d");
  if (!context) throw new Error("unavailable");

  const scale = Math.max(
    AVATAR_SIZE / image.naturalWidth,
    AVATAR_SIZE / image.naturalHeight
  );
  const width = image.naturalWidth * scale;
  const height = image.naturalHeight * scale;

  context.fillStyle = "#0D0905";
  context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
  context.imageSmoothingQuality = "high";
  context.drawImage(
    image,
    (AVATAR_SIZE - width) / 2,
    (AVATAR_SIZE - height) / 2,
    width,
    height
  );

  return canvas.toDataURL("image/jpeg", 0.86);
}

export default function AvatarDialog({ open, onOpenChange, user, initials }) {
  const { updateAvatar } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const inputRef = useRef(null);
  const avatar = user?.avatar;

  useEffect(() => {
    if (!open) {
      setBusy(false);
      setError(null);
    }
  }, [open]);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("That image is too large.");
      return;
    }

    setError(null);
    try {
      const dataUrl = await makeAvatar(file);
      const saved = await updateAvatar(dataUrl);
      if (!saved) {
        // The toast already explained what went wrong.
        setError("That photo couldn’t be saved. Try again.");
        return;
      }
      onOpenChange(false);
      notify({ title: "Profile photo updated", icon: Camera });
    } catch {
      setError("That image couldn’t be read.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className={cn(dialogShellClass, "overflow-hidden")}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          event.currentTarget.focus();
        }}
      >
        <DialogBackdrop />

        <DialogHeaderBlock title="Profile picture" />
        <DialogDescription className="sr-only">
          Upload or remove your profile picture.
        </DialogDescription>

        <div className="relative px-6 pb-6 pt-5">
          <div className="flex justify-center">
            <div className="relative">
              <div className="grid size-[7.5rem] place-items-center rounded-full border-2 border-[#E9B84A]/70 bg-[#0D0905] p-[3px] shadow-[0_0_42px_-10px_rgba(233,184,74,0.5)]">
                <div className="grid size-full place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_20%,#3B2D1B,#17110A_58%,#090603)]">
                  {avatar ? (
                    <img
                      src={avatar}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="text-[2.2rem] font-semibold tracking-[-0.04em] text-[#E9B84A]">
                      {initials}
                    </span>
                  )}
                </div>
              </div>

              {busy && (
                <div className="absolute inset-0 grid place-items-center rounded-full bg-black/55">
                  <span className="size-5 animate-spin rounded-full border-2 border-[#E9B84A]/25 border-t-[#E9B84A]" />
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 flex flex-col items-stretch gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={busy}
              className="vq-gold-button h-12 w-full rounded-full text-[0.95rem] font-semibold transition-opacity disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E4B94A]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0E0A06]"
            >
              {avatar ? "Replace photo" : "Upload photo"}
            </button>

            {avatar && (
              <button
                type="button"
                onClick={async () => {
            setError(null);
            setBusy(true);
            const saved = await updateAvatar(null);
            setBusy(false);
            if (!saved) return;
            onOpenChange(false);
            notify({ title: "Profile photo removed", icon: Trash2, tone: "neutral" });
          }}
                disabled={busy}
                className="h-10 rounded-full text-[0.8rem] font-medium text-[#8F8574] transition-colors hover:text-[#E9A28C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9A28C]/40 disabled:opacity-50"
              >
                Remove photo
              </button>
            )}
          </div>

          {error && <FormError>{error}</FormError>}

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="sr-only"
            tabIndex={-1}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
