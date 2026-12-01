const MAX_INPUT_BYTES = 40 * 1024 * 1024;
const FULL_EDGE = 1800;
const THUMB_EDGE = 520;

async function loadSource(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, close: () => bitmap.close?.() };
    } catch {
      // Fall through to an <img> for formats the bitmap decoder rejects.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("That photo could not be read."));
      img.src = url;
    });
    return { source: image, close: () => URL.revokeObjectURL(url) };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function renderJpeg(source, maxEdge, quality) {
  const scale = Math.min(1, maxEdge / Math.max(source.width, source.height));
  const width = Math.max(1, Math.round(source.width * scale));
  const height = Math.max(1, Math.round(source.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  context.fillStyle = "#0B0804";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, 0, 0, width, height);
  return { data: canvas.toDataURL("image/jpeg", quality), width, height };
}

export async function prepareEventPhoto(file) {
  if (!file || !file.type.startsWith("image/")) {
    throw new Error("Pick an image file.");
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error("That photo is over 40 MB.");
  }

  const { source, close } = await loadSource(file);
  try {
    const full = renderJpeg(source, FULL_EDGE, 0.86);
    const thumb = renderJpeg(source, THUMB_EDGE, 0.72);
    return {
      photo: full.data,
      thumb: thumb.data,
      width: full.width,
      height: full.height,
    };
  } finally {
    close();
  }
}

export function eventCover(event) {
  const photos = event?.photos ?? [];
  if (!photos.length) return null;
  return photos.find((photo) => photo.id === event.coverPhotoId) ?? photos[0];
}

export function slugify(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
