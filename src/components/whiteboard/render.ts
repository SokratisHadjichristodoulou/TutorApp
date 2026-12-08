import { LINE_HEIGHT, pageSize, worldBox, type Item, type Page } from "./geometry";
import { buildPdf } from "./pdf";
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
    // A highlighter tints what is under it, like ink on paper: dark writing stays dark and readable.
    if (item.kind === "stroke" && item.highlight) ctx.globalCompositeOperation = "multiply";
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

/** The page as it is on screen: a white sheet on the desk, its dot grid, then every item on it. */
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
    /** The sheet, in board units from (0, 0). */
    page: { w: number; h: number };
    hidden?: string | null;
  },
) {
  const { camera: c, dpr, width, height, page } = opts;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  // The desk around the sheet.
  ctx.fillStyle = "oklch(0.95 0.006 165)";
  ctx.fillRect(0, 0, width, height);

  // The sheet, with a soft shadow, in screen pixels.
  const left = -c.x * c.z;
  const top = -c.y * c.z;
  const pw = page.w * c.z;
  const ph = page.h * c.z;
  ctx.save();
  ctx.shadowColor = "rgba(20, 40, 32, 0.14)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(left, top, pw, ph);
  ctx.restore();
  // A half-pixel edge, so the paper holds its shape where the shadow is faint.
  ctx.strokeStyle = "rgba(20, 40, 32, 0.07)";
  ctx.lineWidth = 1;
  ctx.strokeRect(left - 0.5, top - 0.5, pw + 1, ph + 1);

  // Nothing is drawn off the sheet: what shows is what goes into the PDF.
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, pw, ph);
  ctx.clip();

  // A dot grid that is easy to write along, and thins out when zoomed out so it never turns into
  // a grey wash. Round dots, 2px across at normal zoom, in one path so drawing them stays cheap.
  let gap = 24;
  while (gap * c.z < 14) gap *= 2;
  ctx.fillStyle = "oklch(0.8 0.012 165)";
  const radius = Math.max(0.75, Math.min(1.25, c.z));
  const startX = Math.max(gap, Math.floor(c.x / gap) * gap);
  const startY = Math.max(gap, Math.floor(c.y / gap) * gap);
  const endX = Math.min(page.w, c.x + width / c.z);
  const endY = Math.min(page.h, c.y + height / c.z);
  ctx.beginPath();
  for (let x = startX; x < endX; x += gap) {
    for (let y = startY; y < endY; y += gap) {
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
  ctx.restore();
}

/**
 * Every page of a board as one PDF: each page on an A4 sheet, upright or sideways as it is on
 * screen, drawn sharp enough to print. Empty pages are kept: the tutor added them.
 */
export async function exportPdf(pages: Page[], pictures: Pictures, font: string): Promise<Blob> {
  const scale = 2;
  const rendered = [];
  for (const page of pages) {
    const size = pageSize(page.landscape);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(size.w * scale);
    canvas.height = Math.round(size.h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser can't make the PDF.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.beginPath();
    ctx.rect(0, 0, size.w, size.h);
    ctx.clip();
    for (const item of page.items) drawItem(ctx, item, pictures, font);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("This browser can't make the PDF.");
    rendered.push({
      jpeg: new Uint8Array(await blob.arrayBuffer()),
      width: canvas.width,
      height: canvas.height,
      landscape: page.landscape,
    });
  }
  return new Blob([buildPdf(rendered) as BlobPart], { type: "application/pdf" });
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
