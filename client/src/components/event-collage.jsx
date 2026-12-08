import { useEffect, useRef, useState } from "react";
import { Download, Loader2, X } from "lucide-react";

import { downloadCollage, renderEventCollage } from "@/lib/collage";

export default function EventCollage({ event, photos, onClose, returnFocusRef }) {
  const dialogRef = useRef(null);
  const closeButtonRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const hostRef = useRef(null);
  const canvasRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    setReady(false);
    setFailed(false);

    renderEventCollage({ event, photos })
      .then((canvas) => {
        if (!alive || !hostRef.current) return;
        hostRef.current.replaceChildren(canvas);
        canvasRef.current = canvas;
        setReady(true);
      })
      .catch(() => {
        if (!alive) return;
        setReady(false);
        setFailed(true);
      });

    return () => {
      alive = false;
    };
  }, [event.id, event.title, event.coverPhotoId, photos.length]);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    // StrictMode runs effects twice in dev: mount -> cleanup -> mount.
    // The cleanup must not treat a remount as a user close, and the
    // remount must not call showModal() on an already-open dialog
    // (it throws InvalidStateError). Track ownership explicitly:
    // only the final unmount closes, and only an unopened dialog opens.
    let closedByUser = false;

    function handleClose() {
      closedByUser = true;
      const trigger = returnFocusRef?.current;
      if (trigger?.isConnected) trigger.focus({ preventScroll: true });
      onCloseRef.current?.();
    }

    dialog.addEventListener("close", handleClose);
    if (!dialog.open) dialog.showModal();
    closeButtonRef.current?.focus({ preventScroll: true });

    return () => {
      dialog.removeEventListener("close", handleClose);
      // Only close (without firing handleClose) if this dialog is
      // actually leaving the tree, not on a StrictMode remount.
      if (!closedByUser && !dialog.isConnected) {
        try { dialog.close(); } catch { /* already closed */ }
      }
    };
  }, []);

  function closeDialog() {
    dialogRef.current?.close();
  }

  async function handleSave() {
    if (!canvasRef.current || saving) return;
    setSaving(true);
    try {
      await downloadCollage(canvasRef.current, event);
    } finally {
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-label="Event collage"
      className="vq-collage-dialog fixed inset-0 z-[80] m-0 h-svh w-screen max-h-none max-w-none flex-col border-0 bg-[#070503] p-0 text-[#F6EEDC] overscroll-contain [&[open]]:flex"
    >
      <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <button
          ref={closeButtonRef}
          type="button"
          onClick={closeDialog}
          aria-label="Close collage"
          className="grid size-11 place-items-center rounded-full bg-white/[0.06] text-[#E9DFCC] transition-colors hover:bg-white/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
        >
          <X className="size-5" strokeWidth={1.8} />
        </button>
        <button
          type="button"
          onClick={handleSave}
          disabled={!ready || saving}
          aria-label="Save collage"
          className="grid size-11 place-items-center rounded-full bg-[#E9B84A] text-[#171006] transition-[transform,opacity] duration-200 hover:scale-[1.03] disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
        >
          {saving ? (
            <Loader2 className="size-5 animate-spin" strokeWidth={2} />
          ) : (
            <Download className="size-5" strokeWidth={2} />
          )}
        </button>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
        onClick={(clickEvent) => {
          if (clickEvent.target === clickEvent.currentTarget) closeDialog();
        }}
      >
        <div
          ref={hostRef}
          className="shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)] [&>canvas]:h-auto [&>canvas]:max-h-[calc(100svh-8.5rem)] [&>canvas]:w-auto [&>canvas]:max-w-full [&>canvas]:rounded-[3px]"
        />
        {!ready && !failed && (
          <div className="absolute inset-0 grid place-items-center">
            <Loader2 className="size-6 animate-spin text-[#E9B84A]/70" strokeWidth={1.8} />
          </div>
        )}
        {failed && (
          <p className="text-[0.78rem] text-[#9D907B]">Couldn't build the collage.</p>
        )}
      </div>
    </dialog>
  );
}