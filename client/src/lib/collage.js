import { formatEventDates } from "./events.js";
import { eventCover, slugify } from "./photos.js";

const WIDTH = 1500;
const HEIGHT = 1875;
const PAD = 84;
const GAP = 16;
const PAPER = "#F3EBDD";
const INK = "#211A12";
const MUTED = "#897B63";
const FONT = '"Inter Variable", Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Photo could not be loaded."));
    image.src = src;
  });
}

function selectedPhotos(event, photos) {
  const cover = eventCover(event);
  const ordered = cover ? [cover, ...photos.filter((photo) => photo.id !== cover.id)] : photos;
  return ordered.slice(0, 9);
}

function wrapText(context, text, maxWidth) {
  const words = String(text ?? "").trim().split(/\s+/);
  const lines = [];
  let line = "";

  for (const word of words) {
    const next = line ? line + " " + word : word;
    if (context.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitTitle(context, title, maxWidth) {
  let size = 100;
  let lines = [];
  for (;;) {
    context.font = `600 ${size}px ${FONT}`;
    lines = wrapText(context, title, maxWidth);
    if (lines.length <= 2 || size <= 48) break;
    size -= 4;
  }

  if (lines.length > 2) {
    lines = lines.slice(0, 2);
    let last = lines[1];
    while (last.length > 1 && context.measureText(last + "…").width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[1] = last.trimEnd() + "…";
  }
  return { size, lines };
}

function planRows(count) {
  if (count <= 1) return [1];
  if (count === 2) return [1, 1];
  if (count === 3) return [1, 2];
  if (count === 4) return [2, 2];
  if (count === 5) return [3, 2];
  if (count === 6) return [3, 3];
  if (count === 7) return [3, 2, 2];
  if (count === 8) return [3, 3, 2];
  return [3, 3, 3];
}

function drawCover(context, image, x, y, width, height) {
  if (!image) {
    context.fillStyle = "#DED3BF";
    context.fillRect(x, y, width, height);
    return;
  }
  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;

  context.save();
  context.beginPath();
  if (typeof context.roundRect === "function") {
    context.roundRect(x, y, width, height, 7);
  } else {
    context.rect(x, y, width, height);
  }
  context.clip();
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height
  );
  context.restore();
}

export async function renderEventCollage({ event, photos }) {
  await document.fonts?.ready;
  if (document.fonts?.load) {
    await Promise.allSettled([
      document.fonts.load('600 100px "Inter Variable"'),
      document.fonts.load('600 34px "Inter Variable"'),
    ]);
  }

  const selected = selectedPhotos(event, photos);
  const loaded = await Promise.all(selected.map((photo) => loadImage(photo.src).catch(() => null)));

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  context.fillStyle = PAPER;
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.textBaseline = "alphabetic";

  const maxWidth = WIDTH - PAD * 2;
  const { size, lines } = fitTitle(context, event.title, maxWidth);
  context.fillStyle = INK;
  const lineHeight = Math.round(size * 1.03);
  let titleBottom = 178;
  lines.forEach((line, index) => {
    context.fillText(line, PAD, 178 + index * lineHeight);
    titleBottom = 178 + index * lineHeight;
  });

  const top = titleBottom + 48;
  const footer = 126;
  const area = { x: PAD, y: top, width: maxWidth, height: HEIGHT - footer - top };
  if (loaded.length === 1) {
    const image = loaded[0];
    const scale = image
      ? Math.min(area.width / image.width, area.height / image.height)
      : 1;
    const width = image ? image.width * scale : area.width;
    const height = image ? image.height * scale : area.height;
    drawCover(
      context,
      image,
      area.x + (area.width - width) / 2,
      area.y + (area.height - height) / 2,
      width,
      height
    );
  } else if (loaded.length === 2 && !loaded.every((image) => !image || image.width >= image.height)) {
    // A pair of portrait or mixed photos reads better side by side than as two
    // panoramic slices. Center the block in the page matte.
    const cellWidth = (area.width - GAP) / 2;
    const cellHeight = Math.min(area.height, Math.round((cellWidth * 4) / 3));
    const rowY = area.y + Math.round((area.height - cellHeight) / 2);
    loaded.forEach((image, index) => {
      drawCover(
        context,
        image,
        area.x + index * (cellWidth + GAP),
        rowY,
        cellWidth,
        cellHeight
      );
    });
  } else {
    const rows = planRows(loaded.length);
    const rowHeight = (area.height - GAP * (rows.length - 1)) / rows.length;

    let cursor = 0;
    rows.forEach((count, rowIndex) => {
      const rowY = area.y + rowIndex * (rowHeight + GAP);
      const cellWidth = (area.width - GAP * (count - 1)) / count;
      for (let column = 0; column < count; column += 1) {
        drawCover(
          context,
          loaded[cursor],
          area.x + column * (cellWidth + GAP),
          rowY,
          cellWidth,
          rowHeight
        );
        cursor += 1;
      }
    });
  }

  const dateText = formatEventDates(event);
  const dated = /\b(19|20)\d{2}\b/.test(dateText)
    ? dateText
    : `${dateText}, ${new Date().getFullYear()}`;
  context.fillStyle = MUTED;
  context.font = `600 34px ${FONT}`;
  context.letterSpacing = "5px";
  context.fillText(dated.toUpperCase(), PAD, HEIGHT - 48);
  context.letterSpacing = "0px";

  return canvas;
}

function isIosDevice() {
  if (typeof navigator === "undefined") return false;
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function canvasToBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export the collage."));
    }, "image/jpeg", 0.94);
  });
}

export async function downloadCollage(canvas, event) {
  const blob = await canvasToBlob(canvas);
  const filename = `${slugify(event.title) || "event"}-collage.jpg`;

  // iOS Safari often opens blob URLs instead of downloading them. The native
  // share sheet gives iPhone users a reliable "Save Image" path.
  if (isIosDevice() && typeof navigator.share === "function") {
    try {
      const file = new File([blob], filename, { type: "image/jpeg" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: event.title });
        return;
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      // Fall through to the normal download if sharing is unavailable.
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
