import { formatEventDates } from "./events.js";
import { eventCover, slugify } from "./photos.js";

const WIDTH = 1500;
const HEIGHT = 1875;
const PAD = 94;
const BG = "#100C08";
const PAPER = "#F7EFE1";
const INK = "#2A2015";
const CREAM = "#F4E8D2";
const GOLD = "#D5B26A";
const MUTED = "#A2927C";
const SERIF = '"Iowan Old Style", "Palatino Linotype", "Book Antiqua", Georgia, serif';
const MONO = '"Courier New", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

const ROTATIONS = [-0.045, 0.024, -0.014, 0.036, -0.026, 0.018, -0.032, 0.029, -0.02];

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

function clipLine(context, text, maxWidth) {
  if (context.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 1 && context.measureText(clipped + "…").width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped.trimEnd() + "…";
}

function fitTitle(context, title, maxWidth) {
  let size = 112;
  let lines = [];
  for (;;) {
    context.font = `600 ${size}px ${SERIF}`;
    lines = wrapText(context, title, maxWidth);
    if (lines.length <= 2 || size <= 56) break;
    size -= 4;
  }

  if (lines.length > 2) {
    lines = lines.slice(0, 2);
    context.font = `600 ${size}px ${SERIF}`;
    lines[1] = clipLine(context, lines[1], maxWidth);
  }
  return { size, lines: lines.map((line) => clipLine(context, line, maxWidth)) };
}

function setLetterSpacing(context, value) {
  if ("letterSpacing" in context) context.letterSpacing = value;
}

function roundRectPath(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  if (typeof context.roundRect === "function") {
    context.roundRect(x, y, width, height, r);
    return;
  }
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function drawCover(context, image, x, y, width, height, radius = 0, filter = "") {
  if (!image) {
    context.save();
    context.fillStyle = "#D8CCB8";
    context.fillRect(x, y, width, height);
    context.restore();
    return;
  }

  context.save();
  if (filter && "filter" in context) context.filter = filter;
  context.beginPath();
  if (radius > 0) roundRectPath(context, x, y, width, height, radius);
  else context.rect(x, y, width, height);
  context.clip();

  const scale = Math.max(width / image.width, height / image.height);
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.width - sourceWidth) / 2;
  const sourceY = (image.height - sourceHeight) / 2;
  context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height);
  context.restore();
}

function drawSparkle(context, x, y, size, color, alpha = 1) {
  context.save();
  context.translate(x, y);
  context.globalAlpha = alpha;
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, -size);
  context.quadraticCurveTo(size * 0.12, -size * 0.12, size, 0);
  context.quadraticCurveTo(size * 0.12, size * 0.12, 0, size);
  context.quadraticCurveTo(-size * 0.12, size * 0.12, -size, 0);
  context.quadraticCurveTo(-size * 0.12, -size * 0.12, 0, -size);
  context.closePath();
  context.fill();
  context.restore();
}

function drawTape(context, width, height) {
  context.save();
  context.rotate(-0.035);
  context.beginPath();
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  context.moveTo(-halfWidth + 4, -halfHeight);
  for (let step = 1; step <= 8; step += 1) {
    const x = -halfWidth + (width * step) / 8;
    context.lineTo(x, -halfHeight + (step % 2 === 0 ? 0 : 1.5));
  }
  context.lineTo(halfWidth - 2, halfHeight);
  for (let step = 7; step >= 0; step -= 1) {
    const x = -halfWidth + (width * step) / 8;
    context.lineTo(x, halfHeight + (step % 2 === 0 ? 0 : -1.5));
  }
  context.closePath();
  context.fillStyle = "rgba(233, 220, 195, 0.58)";
  context.fill();
  context.strokeStyle = "rgba(76, 59, 36, 0.18)";
  context.lineWidth = 1;
  context.stroke();

  context.strokeStyle = "rgba(255, 255, 255, 0.12)";
  context.lineWidth = 1;
  for (let line = -halfHeight + 4; line < halfHeight; line += 6) {
    context.beginPath();
    context.moveTo(-halfWidth + 3, line);
    context.lineTo(halfWidth - 3, line + 2);
    context.stroke();
  }
  context.strokeStyle = "rgba(65, 49, 30, 0.12)";
  context.beginPath();
  context.moveTo(-halfWidth + 4, -halfHeight + 1);
  context.lineTo(halfWidth - 4, -halfHeight + 1);
  context.stroke();
  context.restore();
}

function frameMetrics(width) {
  const inset = Math.max(16, Math.round(width * 0.052));
  const caption = Math.max(48, Math.round(width * 0.17));
  return { width, height: width + caption, inset, caption, photo: width - inset * 2 };
}

function drawPolaroid(context, image, frame) {
  const { x, y, width, height, inset, caption, photo, rotation, index } = frame;
  context.save();
  context.translate(x + width / 2, y + height / 2);
  context.rotate(rotation);

  context.save();
  context.shadowColor = "rgba(0, 0, 0, 0.55)";
  context.shadowBlur = Math.max(24, width * 0.18);
  context.shadowOffsetY = Math.max(12, width * 0.06);
  context.fillStyle = PAPER;
  context.fillRect(-width / 2, -height / 2, width, height);
  context.restore();

  context.strokeStyle = "rgba(48, 34, 20, 0.18)";
  context.lineWidth = 1;
  context.strokeRect(-width / 2 + 0.5, -height / 2 + 0.5, width - 1, height - 1);

  const photoX = -width / 2 + inset;
  const photoY = -height / 2 + inset;
  drawCover(context, image, photoX, photoY, photo, photo, 3, "saturate(0.94) contrast(1.03)");
  context.strokeStyle = "rgba(30, 21, 12, 0.22)";
  context.lineWidth = 2;
  context.strokeRect(photoX, photoY, photo, photo);

  const captionY = photoY + photo + caption * 0.55;
  context.fillStyle = INK;
  context.textAlign = "left";
  context.font = `700 ${Math.max(17, Math.round(width * 0.056))}px ${MONO}`;
  setLetterSpacing(context, "2px");
  context.fillText("NO. " + String(index + 1).padStart(2, "0"), photoX, captionY);

  context.textAlign = "right";
  context.fillStyle = "rgba(42, 32, 21, 0.52)";
  context.font = `600 ${Math.max(13, Math.round(width * 0.038))}px ${MONO}`;
  setLetterSpacing(context, "1px");
  context.fillText("VQ", -photoX, captionY);
  drawSparkle(context, -photoX - 23, captionY - 3, Math.max(4, width * 0.015), GOLD, 0.9);

  context.save();
  context.translate(0, -height / 2 + height * 0.012);
  drawTape(context, width * 0.3, Math.max(20, width * 0.062));
  context.restore();

  context.restore();
}

function planRows(count) {
  const rows = {
    1: [1],
    2: [2],
    3: [2, 1],
    4: [2, 2],
    5: [3, 2],
    6: [3, 3],
    7: [3, 2, 2],
    8: [3, 3, 2],
    9: [3, 3, 3],
  };
  return rows[count] ?? [3, 3, 3];
}

function layoutFrames(count, area) {
  const rows = planRows(count);
  const maxCols = Math.max(...rows);
  const overlapRatio = maxCols >= 3 ? 0.16 : 0.18;
  let width = count === 1
    ? Math.min(900, Math.round(area.width * 0.7))
    : Math.round(area.width / (maxCols - (maxCols - 1) * overlapRatio));
  let metrics = frameMetrics(width);
  let rowGap = Math.max(22, Math.round(width * 0.06));
  let totalHeight = rows.length * metrics.height + (rows.length - 1) * rowGap;

  while (totalHeight > area.height && width > 250) {
    width -= 4;
    metrics = frameMetrics(width);
    rowGap = Math.max(20, Math.round(width * 0.06));
    totalHeight = rows.length * metrics.height + (rows.length - 1) * rowGap;
  }

  const startY = area.y + Math.max(0, (area.height - totalHeight) / 2);
  const frames = [];
  let index = 0;
  const nudgeX = [0, 7, -5, 4, -3];
  const nudgeY = [0, -5, 5, -2, 3];

  const overlap = Math.round(width * overlapRatio);

  rows.forEach((columns, rowIndex) => {
    const rowWidth = columns * width - (columns - 1) * overlap;
    let x = area.x + (area.width - rowWidth) / 2;
    const y = startY + rowIndex * (metrics.height + rowGap);

    for (let column = 0; column < columns; column += 1) {
      frames.push({
        x: x + nudgeX[index % nudgeX.length],
        y: y + nudgeY[index % nudgeY.length],
        width,
        height: metrics.height,
        inset: metrics.inset,
        caption: metrics.caption,
        photo: metrics.photo,
        rotation: ROTATIONS[index % ROTATIONS.length],
        index,
      });
      x += width - overlap;
      index += 1;
    }
  });

  return frames;
}

function dateLabel(event) {
  const text = formatEventDates(event);
  if (!event?.startDate) return text;
  const year = String(event.startDate).slice(0, 4);
  return text.includes(year) ? text : `${text}, ${year}`;
}

function drawHeader(context, event, count) {
  const maxWidth = WIDTH - PAD * 2;
  const { size, lines } = fitTitle(context, event.title, maxWidth);
  const lineHeight = Math.round(size * 1.02);

  drawSparkle(context, PAD, 105, 7, GOLD, 0.95);
  context.fillStyle = GOLD;
  setLetterSpacing(context, "7px");
  context.font = `600 21px ${MONO}`;
  context.fillText("MEMORIES FROM", PAD + 24, 116);
  setLetterSpacing(context, "0px");

  context.fillStyle = CREAM;
  context.font = `600 ${size}px ${SERIF}`;
  let titleY = 244;
  lines.forEach((line, index) => {
    if (index > 0) titleY += lineHeight;
    context.fillText(line, PAD, titleY);
  });

  const dateY = titleY + 62;
  context.fillStyle = MUTED;
  context.font = `600 23px ${MONO}`;
  setLetterSpacing(context, "4px");
  context.fillText(dateLabel(event).toUpperCase(), PAD, dateY);

  context.textAlign = "right";
  context.fillStyle = "rgba(213, 178, 106, 0.78)";
  context.font = `600 20px ${MONO}`;
  setLetterSpacing(context, "3px");
  context.fillText(`${String(count).padStart(2, "0")} ${count === 1 ? "FRAME" : "FRAMES"}`, WIDTH - PAD, dateY);
  context.textAlign = "left";
  setLetterSpacing(context, "0px");

  const ruleY = dateY + 30;
  const rule = context.createLinearGradient(PAD, 0, WIDTH - PAD, 0);
  rule.addColorStop(0, "rgba(213, 178, 106, 0.42)");
  rule.addColorStop(0.55, "rgba(213, 178, 106, 0.12)");
  rule.addColorStop(1, "rgba(213, 178, 106, 0)");
  context.fillStyle = rule;
  context.fillRect(PAD, ruleY, WIDTH - PAD * 2, 1);

  return ruleY + 34;
}

function drawFooter(context) {
  const y = HEIGHT - 92;
  const rule = context.createLinearGradient(PAD, 0, WIDTH - PAD, 0);
  rule.addColorStop(0, "rgba(213, 178, 106, 0.32)");
  rule.addColorStop(0.6, "rgba(213, 178, 106, 0.08)");
  rule.addColorStop(1, "rgba(213, 178, 106, 0.02)");
  context.fillStyle = rule;
  context.fillRect(PAD, y, WIDTH - PAD * 2, 1);

  context.fillStyle = GOLD;
  context.font = `600 20px ${MONO}`;
  setLetterSpacing(context, "5px");
  context.fillText("VISIONQUEST", PAD, y + 38);

  context.textAlign = "right";
  context.fillStyle = MUTED;
  context.font = `600 17px ${MONO}`;
  setLetterSpacing(context, "3px");
  context.fillText("MADE TO REMEMBER", WIDTH - PAD, y + 38);
  context.textAlign = "left";
  setLetterSpacing(context, "0px");
}

function addGrain(context) {
  const tile = 160;
  const noise = document.createElement("canvas");
  noise.width = tile;
  noise.height = tile;
  const noiseContext = noise.getContext("2d");
  const image = noiseContext.createImageData(tile, tile);
  let seed = 18750101;

  for (let index = 0; index < image.data.length; index += 4) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const value = 170 + (seed >>> 24) * 0.3;
    image.data[index] = value;
    image.data[index + 1] = value;
    image.data[index + 2] = value;
    image.data[index + 3] = (seed >>> 16) & 22;
  }

  noiseContext.putImageData(image, 0, 0);
  context.save();
  context.globalAlpha = 0.5;
  context.fillStyle = context.createPattern(noise, "repeat");
  context.fillRect(0, 0, WIDTH, HEIGHT);
  context.restore();
}

function drawBackground(context, coverImage) {
  context.fillStyle = BG;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  if (coverImage) {
    context.save();
    context.globalAlpha = 0.52;
    drawCover(context, coverImage, 0, 0, WIDTH, HEIGHT, 0, "blur(18px) saturate(0.68) sepia(0.16)");
    context.restore();
  }

  const shade = context.createLinearGradient(0, 0, 0, HEIGHT);
  shade.addColorStop(0, "rgba(13, 9, 5, 0.3)");
  shade.addColorStop(0.5, "rgba(13, 9, 5, 0.58)");
  shade.addColorStop(1, "rgba(13, 9, 5, 0.9)");
  context.fillStyle = shade;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = context.createRadialGradient(WIDTH * 0.12, -40, 0, WIDTH * 0.12, -40, WIDTH * 0.75);
  glow.addColorStop(0, "rgba(207, 158, 77, 0.2)");
  glow.addColorStop(0.55, "rgba(207, 158, 77, 0.05)");
  glow.addColorStop(1, "rgba(207, 158, 77, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  addGrain(context);

  const vignette = context.createRadialGradient(WIDTH / 2, HEIGHT * 0.45, WIDTH * 0.16, WIDTH / 2, HEIGHT * 0.45, WIDTH * 0.82);
  vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.42)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.strokeStyle = "rgba(213, 178, 106, 0.16)";
  context.lineWidth = 1.5;
  context.strokeRect(36.5, 36.5, WIDTH - 73, HEIGHT - 73);
}

export async function renderEventCollage({ event, photos }) {
  await document.fonts?.ready;
  if (document.fonts?.load) {
    await Promise.allSettled([
      document.fonts.load('600 100px "Inter Variable"'),
      document.fonts.load('600 24px "Inter Variable"'),
    ]);
  }

  const selected = selectedPhotos(event, photos);
  const loaded = await Promise.all(selected.map((photo) => loadImage(photo.src).catch(() => null)));

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.setAttribute("role", "img");
  canvas.setAttribute(
    "aria-label",
    `${event.title || "Event"} collage with ${selected.length} ${selected.length === 1 ? "photo" : "photos"}`
  );
  const context = canvas.getContext("2d");
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.textBaseline = "alphabetic";

  drawBackground(context, loaded[0] ?? null);
  const headerBottom = drawHeader(context, event, selected.length);
  const area = {
    x: PAD,
    y: headerBottom + 24,
    width: WIDTH - PAD * 2,
    height: HEIGHT - 150 - (headerBottom + 24),
  };
  const frames = layoutFrames(selected.length, area);
  frames.forEach((frame) => drawPolaroid(context, loaded[frame.index] ?? null, frame));
  drawFooter(context);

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

  if (isIosDevice() && typeof navigator.share === "function") {
    try {
      const file = new File([blob], filename, { type: "image/jpeg" });
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: event.title });
        return;
      }
    } catch (error) {
      if (error?.name === "AbortError") return;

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
