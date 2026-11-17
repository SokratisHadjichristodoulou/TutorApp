import { LINE_HEIGHT, boxesTouch, pageRects, unionBox, worldBox, type Item } from "./geometry";
import type { Camera } from "./store";

/** Pictures by their stored id, once the browser has decoded them. */
export type Pictures = Map<string, CanvasImageSource>;

let measurer: CanvasRenderingContext2D | null = null;

/** Width and height of a block of text at `size`, as the board draws it. */
export function measureText(text: string, size: number, font: string): { w: number; h: number } {
  measurer ??= document.createElement("canvas").getContext("2d");
  const lines = text.split("\n");
  let w = size * 0.6;
  if (measurer) {
    measurer.font = `${size}px ${font}`;
    for (const line of lines) w = Math.max(w, measurer.measureText(line).width);
  }
  return { w: Math.ceil(w) + 2, h: Math.ceil(lines.length * size * LINE_HEIGHT) };
}

function tracePoints(ctx: CanvasRenderingContext2D, p: number[]) {
  ctx.moveTo(p[0], p[1]);
  if (p.length === 4) {
    ctx.lineTo(p[2], p[3]);
    return;
  }
  // Through the midpoints, with each recorded point as a control point: smooth ink, no corners.
  for (let i = 2; i + 3 < p.length; i += 2) {
    ctx.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  ctx.lineTo(p[p.length - 2], p[p.length - 1]);
}

export function drawItem(ctx: CanvasRenderingContext2D, item: Item, pictures: Pictures, font: string) {
  ctx.save();
  ctx.translate(item.x, item.y);
  ctx.rotate(item.r);
  ctx.scale(item.s, item.s);
  if (item.kind === "stroke" || item.kind === "line") {
    ctx.strokeStyle = item.color;
    ctx.fillStyle = item.color;
    if (item.points.length === 2) {
      ctx.beginPath();
      ctx.arc(item.points[0], item.points[1], item.width / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.lineWidth = item.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      tracePoints(ctx, item.points);
      ctx.stroke();
    }
  } else if (item.kind === "text") {
    ctx.fillStyle = item.color;
    ctx.font = `${item.size}px ${font}`;
    ctx.textBaseline = "top";
    const lead = item.size * LINE_HEIGHT;
    item.text.split("\n").forEach((line, i) => {
      ctx.fillText(line, -item.w / 2 + 1, -item.h / 2 + i * lead + (lead - item.size) / 2);
    });
  } else {
    const picture = pictures.get(item.imageId);
    if (picture) {
      ctx.drawImage(picture, -item.w / 2, -item.h / 2, item.w, item.h);
    } else {
      // Still loading, or lost: keep its place visible.
      ctx.fillStyle = "oklch(0.955 0.012 165)";
      ctx.fillRect(-item.w / 2, -item.h / 2, item.w, item.h);
    }
  }
  ctx.restore();
}

/** The board as it is on screen: the dot grid, then every item, bottom to top. */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  opts: {
    items: Item[];
    pictures: Pictures;
    font: string;
    camera: Camera;
    width: number;
    height: number;
    dpr: number;
    hidden?: string | null;
  },
) {
  const { camera: c, dpr, width, height } = opts;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  // A dot grid that is easy to write along, and thins out when zoomed out so it never turns into
  // a grey wash. Round dots, 2px across at normal zoom, in one path so drawing them stays cheap.
  let gap = 24;
  while (gap * c.z < 14) gap *= 2;
  ctx.fillStyle = "oklch(0.72 0.02 165)";
  const radius = Math.max(0.75, Math.min(1.25, c.z));
  const startX = Math.floor(c.x / gap) * gap;
  const startY = Math.floor(c.y / gap) * gap;
  ctx.beginPath();
  for (let x = startX; (x - c.x) * c.z < width; x += gap) {
    for (let y = startY; (y - c.y) * c.z < height; y += gap) {
      const px = (x - c.x) * c.z;
      const py = (y - c.y) * c.z;
      ctx.moveTo(px + radius, py);
      ctx.arc(px, py, radius, 0, Math.PI * 2);
    }
  }
  ctx.fill();

  ctx.setTransform(dpr * c.z, 0, 0, dpr * c.z, -c.x * c.z * dpr, -c.y * c.z * dpr);
  const view = { minX: c.x, minY: c.y, maxX: c.x + width / c.z, maxY: c.y + height / c.z };
  for (const item of opts.items) {
    if (item.id === opts.hidden) continue;
    const b = worldBox(item);
    if (b.maxX < view.minX || b.minX > view.maxX || b.maxY < view.minY || b.minY > view.maxY) continue;
    drawItem(ctx, item, opts.pictures, opts.font);
  }
}

/** The whole board as a PNG on white, cropped to what is drawn on it. Null for an empty board. */
export async function exportPng(items: Item[], pictures: Pictures, font: string): Promise<Blob | null> {
  const box = unionBox(items.map(worldBox));
  if (!box) return null;
  const pad = 32;
  const w = box.maxX - box.minX + pad * 2;
  const h = box.maxY - box.minY + pad * 2;
  // Sharp on a phone screen, and never a huge file.
  const scale = Math.min(2, 4096 / Math.max(w, h));
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (pad - box.minX) * scale, (pad - box.minY) * scale);
  for (const item of items) drawItem(ctx, item, pictures, font);
  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}

/**
 * The board as pictures, one per page (see `pageRects`): a small board is one picture cropped to
 * what is drawn, a big one is cut into page-sized pictures numbered "2 / 3" in the corner, so
 * every part stays readable. Empty for an empty board.
 */
export async function exportPages(items: Item[], pictures: Pictures, font: string): Promise<Blob[]> {
  const pages = pageRects(items);
  if (pages.length <= 1) {
    const one = await exportPng(items, pictures, font);
    return one ? [one] : [];
  }
  const scale = 2;
  const blobs: Blob[] = [];
  for (const [index, page] of pages.entries()) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round((page.maxX - page.minX) * scale);
    canvas.height = Math.round((page.maxY - page.minY) * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, -page.minX * scale, -page.minY * scale);
    for (const item of items) {
      if (boxesTouch(worldBox(item), page)) drawItem(ctx, item, pictures, font);
    }
    // The page number, small and grey, in the bottom corner.
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "oklch(0.6 0.02 165)";
    ctx.font = `${13 * scale}px ${font}`;
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.fillText(`${index + 1} / ${pages.length}`, canvas.width - 14 * scale, canvas.height - 10 * scale);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (blob) blobs.push(blob);
  }
  return blobs;
}

/**
 * A pasted or chosen picture, made no larger than the board needs: at most 2400px on its long
 * side. Keeps PNG (and transparency) for PNG and GIF; everything else becomes JPEG.
 */
export async function preparePicture(file: Blob): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const max = 2400;
  const k = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * k));
  const height = Math.max(1, Math.round(bitmap.height * k));
  if (k === 1 && file.size < 3_000_000) {
    bitmap.close();
    return { blob: file, width, height };
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const png = file.type === "image/png" || file.type === "image/gif";
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, png ? "image/png" : "image/jpeg", 0.9),
  );
  return { blob: blob ?? file, width, height };
}
