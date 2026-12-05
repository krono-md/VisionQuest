import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ImagePlus,
  LayoutGrid,
  Loader2,
  Plus,
  Star,
  Trash2,
  X,
} from "lucide-react";

import EventCollage from "@/components/event-collage";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useApp } from "@/context/app-context";
import { formatEventDates } from "@/lib/events";
import { notify } from "@/lib/notify";
import { prepareEventPhoto, eventCover } from "@/lib/photos";

export default function EventAlbum() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const { currentUser, userEvents, addEventPhoto, deleteEventPhoto, setEventCover } = useApp();

  const event = userEvents.find((item) => item.id === eventId);
  const photos = event?.photos ?? [];
  const cover = eventCover(event);
  const rest = cover ? photos.filter((photo) => photo.id !== cover.id) : [];

  const [busy, setBusy] = useState(0);
  const [viewerId, setViewerId] = useState(null);
  const [collageOpen, setCollageOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileRef = useRef(null);
  const viewerTriggerRef = useRef(null);
  const backRef = useRef(null);
  const deleteTriggerRef = useRef(null);
  const confirmCancelRef = useRef(null);
  const confirmDeleteRef = useRef(null);

  const viewerIndex = viewerId ? photos.findIndex((photo) => photo.id === viewerId) : -1;
  const viewer = viewerIndex >= 0 ? photos[viewerIndex] : null;
  const viewerIsCover = Boolean(viewer && cover?.id === viewer.id);

  useEffect(() => {
    document.title = event ? `${event.title} · Album · VisionQuest` : "VisionQuest";
  }, [event?.title]);

  useEffect(() => {
    if (!confirmDelete) return undefined;
    const frame = requestAnimationFrame(() => confirmCancelRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [confirmDelete]);

  useEffect(() => {
    if (!viewer) return undefined;

    function handleKey(keyEvent) {
      if (!viewer || confirmDelete || photos.length < 2) return;
      if (keyEvent.key === "ArrowRight") {
        setViewerId(photos[(viewerIndex + 1) % photos.length].id);
      } else if (keyEvent.key === "ArrowLeft") {
        setViewerId(photos[(viewerIndex - 1 + photos.length) % photos.length].id);
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [viewer, confirmDelete, photos, viewerIndex]);

  if (!currentUser) return <Navigate to="/login" replace />;
  if (!event) return <Navigate to="/events" replace />;

  function openPicker() {
    fileRef.current?.click();
  }

  async function handleFiles(fileList) {
    const files = Array.from(fileList ?? []);
    if (!files.length) return;
    if (fileRef.current) fileRef.current.value = "";

    setBusy(files.length);
    for (const file of files) {
      try {
        const payload = await prepareEventPhoto(file);
        await addEventPhoto(event.id, payload);
      } catch (error) {
        notify({
          title: "Photo not added",
          description: error?.message ?? "That photo could not be read.",
          tone: "neutral",
        });
      } finally {
        setBusy((count) => Math.max(0, count - 1));
      }
    }
  }

  function step(direction) {
    if (!photos.length) return;
    const next = (viewerIndex + direction + photos.length) % photos.length;
    setViewerId(photos[next].id);
  }

  async function handleCover() {
    if (!viewer || viewerIsCover) return;
    await setEventCover(event.id, viewer.id);
  }

  async function handleDeletePhoto() {
    if (!viewer) return;
    const updated = await deleteEventPhoto(event.id, viewer.id);
    if (updated) {
      setViewerId(null);
      setConfirmDelete(false);
    }
  }

  function cancelDeleteConfirm() {
    setConfirmDelete(false);
    requestAnimationFrame(() => deleteTriggerRef.current?.focus());
  }

  function handleConfirmKeyDown(keyEvent) {
    if (keyEvent.key !== "Tab") return;
    const focusables = [confirmCancelRef.current, confirmDeleteRef.current].filter(Boolean);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (keyEvent.shiftKey && document.activeElement === first) {
      keyEvent.preventDefault();
      last.focus();
    } else if (!keyEvent.shiftKey && document.activeElement === last) {
      keyEvent.preventDefault();
      first.focus();
    }
  }

  const dates = formatEventDates(event);

  return (
    <>
      <header className="flex items-center justify-between gap-3">
        <button
          ref={backRef}
          type="button"
          onClick={() => navigate("/events")}
          aria-label="Back to events"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-[#F6EEDC]/[0.07] text-[#F6EEDC] transition-colors hover:bg-[#F6EEDC]/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/50"
        >
          <ArrowLeft className="size-[21px]" strokeWidth={2} />
        </button>

        <div className="flex items-center gap-2">
          {photos.length > 0 && (
            <button
              type="button"
              onClick={() => setCollageOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-[#E9B84A]/30 bg-[#E9B84A]/[0.08] px-4 text-[0.8125rem] font-semibold text-[#EBCB86] transition-colors hover:bg-[#E9B84A]/[0.13] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
            >
              <LayoutGrid className="size-[15px]" strokeWidth={2} />
              Collage
            </button>
          )}
          <button
            type="button"
            onClick={openPicker}
            disabled={busy > 0 || photos.length >= 80}
            aria-label="Add photos"
            className="grid size-11 place-items-center rounded-full bg-[#F6EEDC]/[0.07] text-[#F6EEDC] transition-colors hover:bg-[#F6EEDC]/[0.11] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
          >
            {busy > 0 ? (
              <Loader2 className="size-5 animate-spin" strokeWidth={1.8} />
            ) : (
              <Plus className="size-5" strokeWidth={1.9} />
            )}
          </button>
        </div>
      </header>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        aria-hidden="true"
        tabIndex={-1}
        className="sr-only"
        onChange={(changeEvent) => handleFiles(changeEvent.target.files)}
      />

      {cover ? (
        <button
          type="button"
          onClick={() => setViewerId(cover.id)}
          aria-label={`Open cover photo from ${event.title}`}
          onClickCapture={(clickEvent) => {
            viewerTriggerRef.current = clickEvent.currentTarget;
          }}
          className="relative -mx-5 mt-4 block w-[calc(100%+2.5rem)] overflow-hidden text-left sm:-mx-6 sm:w-[calc(100%+3rem)] md:mx-0 md:w-full md:rounded-[2rem]"
        >
          <img
            src={cover.src}
            alt=""
            className="h-[clamp(19rem,54svh,32rem)] w-full object-cover"
            draggable={false}
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,5,2,0.1)_30%,rgba(8,5,2,0.86)_100%)]"
          />
          <div className="absolute inset-x-0 bottom-0 px-5 pb-6 sm:px-6">
            <p className="text-[0.63rem] font-semibold uppercase tracking-[0.2em] text-[#F1DCA4]/85">
              {dates}
            </p>
            <h1 className="mt-1.5 text-[clamp(1.9rem,8vw,2.35rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-[#FBF4E4]">
              {event.title}
            </h1>
          </div>
        </button>
      ) : (
        <section className="mt-4 overflow-hidden rounded-[2rem] border border-white/[0.07] bg-[radial-gradient(120%_100%_at_15%_0%,rgba(233,184,74,0.16),transparent_55%),linear-gradient(165deg,#17110A,#0B0804)] px-6 pb-6 pt-6 md:grid md:grid-cols-[minmax(0,1fr)_18rem] md:items-center md:gap-10 md:p-8 lg:p-10">
          <div>
            <p className="text-[0.63rem] font-semibold uppercase tracking-[0.2em] text-[#D9BB77]/85">
              {dates}
            </p>
            <h1 className="mt-2 text-[clamp(2rem,9vw,2.5rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-[#FBF4E4]">
              {event.title}
            </h1>
            <p className="mt-4 max-w-sm text-[0.82rem] leading-6 text-[#9A8F7B]">
              Photos stay with this event, so the day is easy to find again.
            </p>
          </div>

          <button
            type="button"
            onClick={openPicker}
            disabled={busy > 0}
            className="mt-8 flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 rounded-[1.35rem] border border-dashed border-[#E9B84A]/25 bg-white/[0.015] text-[#D9C6A0] transition-colors hover:border-[#E9B84A]/40 hover:bg-[#E9B84A]/[0.04] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40 md:mt-0 md:aspect-square"
          >
            <span className="grid size-14 place-items-center rounded-full bg-[#E9B84A]/10 text-[#E9C46A]">
              {busy > 0 ? (
                <Loader2 className="size-6 animate-spin" strokeWidth={1.7} />
              ) : (
                <ImagePlus className="size-6" strokeWidth={1.6} />
              )}
            </span>
            <span className="text-[0.78rem] font-medium tracking-[-0.01em]">
              {busy > 0 ? "Adding photos" : "Add photos"}
            </span>
          </button>
        </section>
      )}

      {photos.length > 0 && rest.length === 0 && (
        <button
          type="button"
          onClick={openPicker}
          disabled={busy > 0 || photos.length >= 80}
          className="mt-2.5 flex h-24 w-full items-center justify-center gap-2 rounded-[1rem] border border-dashed border-[#E9B84A]/25 text-[#CDB78B] transition-colors hover:border-[#E9B84A]/40 hover:bg-[#E9B84A]/[0.04] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
        >
          {busy > 0 ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={1.8} />
          ) : (
            <ImagePlus className="size-4" strokeWidth={1.8} />
          )}
          <span className="text-[0.75rem] font-medium">Add photos</span>
        </button>
      )}

      {rest.length > 0 && (
        <div className="mt-2.5 columns-2 gap-2 [column-fill:balance] md:mt-4 md:columns-3 md:gap-3 xl:columns-4">
          {rest.map((photo) => {
            const photoIndex = photos.findIndex((item) => item.id === photo.id);
            return (
              <button
                key={photo.id}
                type="button"
                onClick={(clickEvent) => {
                  viewerTriggerRef.current = clickEvent.currentTarget;
                  setViewerId(photo.id);
                }}
                aria-label={`Open photo ${photoIndex + 1} of ${photos.length} from ${event.title}`}
                className="mb-2 block w-full break-inside-avoid overflow-hidden rounded-[1rem] bg-[#120D08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/50"
                style={{ aspectRatio: `${photo.width} / ${photo.height}` }}
              >
                <img
                  src={photo.thumbSrc}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="size-full object-cover"
                />
              </button>
            );
          })}

          <button
            type="button"
            onClick={openPicker}
            disabled={busy > 0 || photos.length >= 80}
            aria-label="Add photos"
            className="mb-2 grid aspect-square w-full break-inside-avoid place-items-center rounded-[1rem] border border-dashed border-[#E9B84A]/25 text-[#CDB78B] transition-colors hover:border-[#E9B84A]/40 hover:bg-[#E9B84A]/[0.04] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
          >
            {busy > 0 ? (
              <Loader2 className="size-5 animate-spin" strokeWidth={1.8} />
            ) : (
              <ImagePlus className="size-5" strokeWidth={1.7} />
            )}
          </button>
        </div>
      )}

      <Dialog
        open={Boolean(viewer)}
        onOpenChange={(open) => {
          if (!open) {
            setViewerId(null);
            setConfirmDelete(false);
          }
        }}
      >
        <DialogContent
          showCloseButton={false}
          aria-modal="true"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            const target = viewerTriggerRef.current;
            if (target?.isConnected) target.focus();
            else backRef.current?.focus();
          }}
          onEscapeKeyDown={(event) => {
            if (confirmDelete) {
              event.preventDefault();
              cancelDeleteConfirm();
            }
          }}
          className="inset-0 top-0 left-0 z-[75] flex h-svh max-h-none w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-0 bg-[#060402]/97 p-0 text-[#F2E8D6] shadow-none backdrop-blur-sm sm:max-w-none"
        >
          {viewer && (
            <>
              <DialogTitle className="sr-only">
                Photo {viewerIndex + 1} of {photos.length}
              </DialogTitle>
              <DialogDescription className="sr-only">
                {event.title}
              </DialogDescription>

              <div className="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
              <button
                type="button"
                onClick={() => setViewerId(null)}
                aria-label="Close photo"
                className="grid size-11 place-items-center rounded-full bg-white/[0.06] text-[#F2E8D6] transition-colors hover:bg-white/[0.11] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
              >
                <X className="size-5" strokeWidth={1.8} />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCover}
                  disabled={viewerIsCover}
                  aria-label={viewerIsCover ? "Cover photo" : "Make cover photo"}
                  className={`grid size-11 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45 ${viewerIsCover ? "text-[#E9B84A]" : "text-[#D8CDB6] hover:bg-white/[0.06]"}`}
                >
                  <Star className="size-5" strokeWidth={1.8} fill={viewerIsCover ? "currentColor" : "none"} />
                </button>
                <button
                  ref={deleteTriggerRef}
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  aria-label="Delete photo"
                  className="grid size-11 place-items-center rounded-full text-[#D8CDB6] transition-colors hover:bg-white/[0.06] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
                >
                  <Trash2 className="size-5" strokeWidth={1.8} />
                </button>
              </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center overflow-hidden px-3">
              <img
                src={viewer.src}
                alt={`Photo ${viewerIndex + 1} of ${photos.length} from ${event.title}`}
                className="max-h-[calc(100svh-9.5rem)] max-w-full object-contain"
                draggable={false}
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => step(-1)}
                    aria-label="Previous photo"
                    className="absolute left-2 grid size-10 place-items-center rounded-full bg-black/35 text-white/80 backdrop-blur transition-colors hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
                  >
                    <ChevronLeft className="size-5" strokeWidth={2} />
                  </button>
                  <button
                    type="button"
                    onClick={() => step(1)}
                    aria-label="Next photo"
                    className="absolute right-2 grid size-10 place-items-center rounded-full bg-black/35 text-white/80 backdrop-blur transition-colors hover:bg-black/55 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/45"
                  >
                    <ChevronRight className="size-5" strokeWidth={2} />
                  </button>
                </>
              )}
            </div>

            <div className="h-[max(1.5rem,env(safe-area-inset-bottom))]" />

            {confirmDelete && (
              <div className="absolute inset-0 z-10 grid place-items-center bg-black/65 px-6">
                <div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="delete-photo-title"
                  aria-describedby="delete-photo-description"
                  onKeyDown={handleConfirmKeyDown}
                  className="w-full max-w-xs rounded-[1.6rem] border border-white/[0.09] bg-[#14100B] p-5 shadow-[0_30px_70px_-20px_rgba(0,0,0,0.95)]"
                >
                  <p
                    id="delete-photo-title"
                    className="text-[0.98rem] font-semibold tracking-[-0.02em] text-[#F4EAD8]"
                  >
                    Delete this photo?
                  </p>
                  <p
                    id="delete-photo-description"
                    className="mt-1 text-[0.8125rem] leading-relaxed text-[#948875]"
                  >
                    This cannot be undone.
                  </p>
                  <div className="mt-5 flex gap-2">
                    <button
                      ref={confirmCancelRef}
                      type="button"
                      onClick={cancelDeleteConfirm}
                      className="h-11 flex-1 rounded-full border border-white/[0.1] text-[0.78rem] font-semibold text-[#D8CDB6] transition-colors hover:bg-white/[0.05] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9B84A]/40"
                    >
                      Cancel
                    </button>
                    <button
                      ref={confirmDeleteRef}
                      type="button"
                      onClick={handleDeletePhoto}
                      className="h-11 flex-1 rounded-full bg-[#E7A08E] text-[0.78rem] font-semibold text-[#1C0F09] transition-colors hover:bg-[#EFAF9E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7A08E]/50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {collageOpen && (
        <EventCollage event={event} photos={photos} onClose={() => setCollageOpen(false)} />
      )}
    </>
  );
}
