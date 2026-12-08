/**
 * The whiteboard's model and the geometry behind it. No browser APIs here, so it is unit-tested
 * (tests/unit.test.ts).
 *
 * Every item is drawn in its own local coordinates and placed on the board by a transform:
 * rotate by `r`, scale by `s`, then move to (`x`, `y`). Moving, resizing and rotating one item or
 * a whole selection only ever changes those four numbers, so ink is never resampled and nothing
 * degrades however often it is turned.
 */

export type Point = { x: number; y: number };
export type Xform = { x: number; y: number; r: number; s: number };
export type Box = { minX: number; minY: number; maxX: number; maxY: number };

type Common = Xform & { id: string; color: string };

/**
 * Freehand ink. `points` is a flat list (x0, y0, x1, y1, ...) in local coordinates. A highlighter
 * mark is a stroke with `highlight` set: it is drawn so what is under it shows through.
 */
export type Stroke = Common & { kind: "stroke"; width: number; points: number[]; highlight?: boolean };
/** A straight line from (points[0], points[1]) to (points[2], points[3]), local coordinates. */
export type Line = Common & { kind: "line"; width: number; points: number[] };
/** Text, centred on its origin. `w` and `h` are measured when the text is written. */
export type TextItem = Common & { kind: "text"; text: string; size: number; w: number; h: number };
/** A picture, centred on its origin. The file itself is stored separately under `imageId`. */
export type ImageItem = Common & { kind: "image"; imageId: string; w: number; h: number };

export type Item = Stroke | Line | TextItem | ImageItem;

export const LINE_HEIGHT = 1.25;

let counter = 0;
export function newId(): string {
  counter += 1;
  return `${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

/* ------------------------------------------------------------------------------------------ */
/* Transforms                                                                                  */
/* ------------------------------------------------------------------------------------------ */

export function toWorld(p: Point, t: Xform): Point {
  const cos = Math.cos(t.r);
  const sin = Math.sin(t.r);
  return { x: t.x + t.s * (cos * p.x - sin * p.y), y: t.y + t.s * (sin * p.x + cos * p.y) };
}

export function toLocal(p: Point, t: Xform): Point {
  const cos = Math.cos(t.r);
  const sin = Math.sin(t.r);
  const dx = p.x - t.x;
  const dy = p.y - t.y;
  return { x: (cos * dx + sin * dy) / t.s, y: (-sin * dx + cos * dy) / t.s };
}

/** Turns an item by `angle` and scales it by `k`, both about the board point `pivot`. */
export function aboutPivot<T extends Xform>(item: T, pivot: Point, angle: number, k: number): T {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = item.x - pivot.x;
  const dy = item.y - pivot.y;
  return {
    ...item,
    x: pivot.x + k * (cos * dx - sin * dy),
    y: pivot.y + k * (sin * dx + cos * dy),
    r: normaliseAngle(item.r + angle),
    s: item.s * k,
  };
}

export function normaliseAngle(a: number): number {
  const full = Math.PI * 2;
  let out = a % full;
  if (out > Math.PI) out -= full;
  if (out <= -Math.PI) out += full;
  return out;
}

/** Rounds an angle to the nearest 15 degrees, for turning with Shift held. */
export function snapAngle(a: number, step = Math.PI / 12): number {
  return Math.round(a / step) * step;
}

/* ------------------------------------------------------------------------------------------ */
/* Bounds                                                                                      */
/* ------------------------------------------------------------------------------------------ */

function pointsBox(points: number[], pad: number): Box {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < points.length; i += 2) {
    minX = Math.min(minX, points[i]);
    maxX = Math.max(maxX, points[i]);
    minY = Math.min(minY, points[i + 1]);
    maxY = Math.max(maxY, points[i + 1]);
  }
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
}

/** The item's box in its own coordinates. */
export function localBox(item: Item): Box {
  if (item.kind === "stroke" || item.kind === "line") return pointsBox(item.points, item.width / 2);
  return { minX: -item.w / 2, minY: -item.h / 2, maxX: item.w / 2, maxY: item.h / 2 };
}

/** The four corners of the item's box on the board: top-left, top-right, bottom-right, bottom-left. */
export function corners(item: Item): Point[] {
  const b = localBox(item);
  return [
    { x: b.minX, y: b.minY },
    { x: b.maxX, y: b.minY },
    { x: b.maxX, y: b.maxY },
    { x: b.minX, y: b.maxY },
  ].map((p) => toWorld(p, item));
}

/** The smallest upright box on the board that holds the item. */
export function worldBox(item: Item): Box {
  return boxOf(corners(item));
}

export function boxOf(points: Point[]): Box {
  return {
    minX: Math.min(...points.map((p) => p.x)),
    minY: Math.min(...points.map((p) => p.y)),
    maxX: Math.max(...points.map((p) => p.x)),
    maxY: Math.max(...points.map((p) => p.y)),
  };
}

export function unionBox(boxes: Box[]): Box | null {
  if (boxes.length === 0) return null;
  return {
    minX: Math.min(...boxes.map((b) => b.minX)),
    minY: Math.min(...boxes.map((b) => b.minY)),
    maxX: Math.max(...boxes.map((b) => b.maxX)),
    maxY: Math.max(...boxes.map((b) => b.maxY)),
  };
}

export function boxesTouch(a: Box, b: Box): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;
}

/* ------------------------------------------------------------------------------------------ */
/* Hit testing                                                                                 */
/* ------------------------------------------------------------------------------------------ */

function segmentDistance(p: Point, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / length));
  return Math.hypot(p.x - (ax + t * dx), p.y - (ay + t * dy));
}

/** Distance from a local point to a polyline. */
export function polylineDistance(p: Point, points: number[]): number {
  if (points.length < 2) return Infinity;
  if (points.length === 2) return Math.hypot(p.x - points[0], p.y - points[1]);
  let best = Infinity;
  for (let i = 0; i + 3 < points.length; i += 2) {
    best = Math.min(best, segmentDistance(p, points[i], points[i + 1], points[i + 2], points[i + 3]));
  }
  return best;
}

/** Whether a board point touches the item. `tolerance` is in board units. */
export function hits(item: Item, world: Point, tolerance: number): boolean {
  const p = toLocal(world, item);
  const tol = tolerance / item.s;
  if (item.kind === "stroke" || item.kind === "line") {
    return polylineDistance(p, item.points) <= item.width / 2 + tol;
  }
  return Math.abs(p.x) <= item.w / 2 + tol && Math.abs(p.y) <= item.h / 2 + tol;
}

/** The topmost item under a board point, if any. */
export function itemAt(items: Item[], world: Point, tolerance: number): Item | undefined {
  for (let i = items.length - 1; i >= 0; i -= 1) {
    if (hits(items[i], world, tolerance)) return items[i];
  }
  return undefined;
}

/** Whether the item reaches into an upright box on the board (for selecting by dragging a box). */
export function touchesBox(item: Item, box: Box): boolean {
  if (!boxesTouch(worldBox(item), box)) return false;
  if (item.kind === "text" || item.kind === "image") return true;
  // Ink counts only where there is ink, not anywhere in its bounding box.
  const points = densify(item.points, 4 / item.s);
  for (let i = 0; i < points.length; i += 2) {
    const p = toWorld({ x: points[i], y: points[i + 1] }, item);
    if (p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY) return true;
  }
  return false;
}

/* ------------------------------------------------------------------------------------------ */
/* Ink                                                                                         */
/* ------------------------------------------------------------------------------------------ */

/** Adds points so no two neighbours are more than `step` apart. */
export function densify(points: number[], step: number): number[] {
  if (points.length <= 2 || step <= 0) return points.slice();
  const out = [points[0], points[1]];
  for (let i = 2; i + 1 < points.length; i += 2) {
    const ax = points[i - 2];
    const ay = points[i - 1];
    const bx = points[i];
    const by = points[i + 1];
    const parts = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
    for (let j = 1; j <= parts; j += 1) {
      out.push(ax + ((bx - ax) * j) / parts, ay + ((by - ay) * j) / parts);
    }
  }
  return out;
}

/**
 * Turns a list of board points into a stroke placed at their centre, so the stroke's own
 * coordinates stay small and it turns about its middle.
 */
export function makeStroke(worldPoints: number[], color: string, width: number, kind: "stroke" | "line" = "stroke"): Stroke | Line {
  const box = pointsBox(worldPoints, 0);
  const cx = (box.minX + box.maxX) / 2;
  const cy = (box.minY + box.maxY) / 2;
  const points = worldPoints.map((v, i) => (i % 2 === 0 ? v - cx : v - cy));
  return { id: newId(), kind, x: cx, y: cy, r: 0, s: 1, color, width, points };
}

/**
 * Rubs out ink under a round eraser at `center` with radius `radius` (both in board units).
 * Strokes and lines that it touches are cut where it passes; what is left of each becomes one
 * or more strokes. Text and pictures are left alone: those are removed with the select tool.
 * Returns the same array when nothing changed.
 */
export function erase(items: Item[], center: Point, radius: number): Item[] {
  let changed = false;
  const out: Item[] = [];
  for (const item of items) {
    if (item.kind !== "stroke" && item.kind !== "line") {
      out.push(item);
      continue;
    }
    const local = toLocal(center, item);
    const r = radius / item.s + item.width / 2;
    if (polylineDistance(local, item.points) > r) {
      out.push(item);
      continue;
    }
    changed = true;
    const dense = densify(item.points, Math.max(0.5, r / 3));
    let run: number[] = [];
    const flush = () => {
      if (run.length >= 4) out.push({ ...item, id: newId(), kind: "stroke", points: run });
      run = [];
    };
    for (let i = 0; i < dense.length; i += 2) {
      if (Math.hypot(dense[i] - local.x, dense[i + 1] - local.y) <= r) flush();
      else run.push(dense[i], dense[i + 1]);
    }
    flush();
  }
  return changed ? out : items;
}

/** Points along the eraser's path from `a` to `b`, close enough that nothing is skipped. */
export function sweep(a: Point, b: Point, radius: number): Point[] {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / Math.max(0.5, radius / 2)));
  return Array.from({ length: steps }, (_, i) => ({
    x: a.x + ((b.x - a.x) * (i + 1)) / steps,
    y: a.y + ((b.y - a.y) * (i + 1)) / steps,
  }));
}

/** Holds a line to the nearest 45 degrees, for drawing with Shift held. */
export function snapLine(from: Point, to: Point): Point {
  const angle = snapAngle(Math.atan2(to.y - from.y, to.x - from.x), Math.PI / 4);
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  return { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
}

/** A copy of the items, moved by (dx, dy), with new ids. */
export function duplicate(items: Item[], dx: number, dy: number): Item[] {
  return items.map((item) => ({ ...item, id: newId(), x: item.x + dx, y: item.y + dy }));
}

/* ------------------------------------------------------------------------------------------ */
/* Pages                                                                                       */
/* ------------------------------------------------------------------------------------------ */

/** One exported page, in board units: A4 landscape proportions, about a screen's worth of board. */
export const PAGE = { w: 1200, h: 848 } as const;
/** Space left around what is drawn. */
export const PAGE_PAD = 32;

/**
 * Where to cut a board into pages. A board that fits on one page is one page, cropped to what is
 * drawn. A bigger one is a grid of whole pages centred on the drawing, in reading order, leaving
 * out any page with nothing on it.
 */
export function pageRects(items: Item[]): Box[] {
  const content = unionBox(items.map(worldBox));
  if (!content) return [];
  const box = {
    minX: content.minX - PAGE_PAD,
    minY: content.minY - PAGE_PAD,
    maxX: content.maxX + PAGE_PAD,
    maxY: content.maxY + PAGE_PAD,
  };
  const w = box.maxX - box.minX;
  const h = box.maxY - box.minY;
  if (w <= PAGE.w && h <= PAGE.h) return [box];
  const cols = Math.ceil(w / PAGE.w);
  const rows = Math.ceil(h / PAGE.h);
  const left = box.minX - (cols * PAGE.w - w) / 2;
  const top = box.minY - (rows * PAGE.h - h) / 2;
  const boxes = items.map(worldBox);
  const pages: Box[] = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const page = {
        minX: left + col * PAGE.w,
        minY: top + row * PAGE.h,
        maxX: left + (col + 1) * PAGE.w,
        maxY: top + (row + 1) * PAGE.h,
      };
      if (boxes.some((b) => boxesTouch(b, page))) pages.push(page);
    }
  }
  return pages;
}

/**
 * Whether a scroll came from a mouse wheel rather than two fingers on a trackpad. Browsers do not
 * say, so this goes by how they report each: a trackpad's legacy wheelDeltaY is exactly -3 times
 * deltaY in Chrome, Edge and Safari, and Firefox reports a mouse wheel in lines.
 */
export function isMouseWheel(e: { deltaMode: number; deltaX: number; deltaY: number; wheelDeltaY?: number }): boolean {
  if (e.deltaMode !== 0) return true;
  if (e.deltaX !== 0) return false;
  const legacy = e.wheelDeltaY;
  if (typeof legacy === "number" && legacy !== 0) return legacy !== -3 * e.deltaY;
  return false;
}

/** One page of a board: its own drawing, on a sheet that is upright or sideways. */
export type Page = { id: string; landscape: boolean; items: Item[] };

/** A page's size in board units: an A4 sheet, sideways or upright. */
export function pageSize(landscape: boolean): { w: number; h: number } {
  return landscape ? { w: PAGE.w, h: PAGE.h } : { w: PAGE.h, h: PAGE.w };
}

export const blankPage = (landscape = true): Page => ({ id: newId(), landscape, items: [] });

/**
 * A board from before pages: one endless sheet. It becomes sideways pages the way it used to be
 * cut for export, each item on the page that holds its middle, so nothing moves on the sheet it
 * is on. A drawing that fits on one page is set in the middle of it.
 */
export function pagesFromItems(items: Item[]): Page[] {
  const rects = pageRects(items);
  if (rects.length === 0) return [blankPage()];
  if (rects.length === 1) {
    const r = rects[0];
    const dx = PAGE.w / 2 - (r.minX + r.maxX) / 2;
    const dy = PAGE.h / 2 - (r.minY + r.maxY) / 2;
    return [{ id: newId(), landscape: true, items: items.map((i) => ({ ...i, x: i.x + dx, y: i.y + dy })) }];
  }
  const pages: Page[] = rects.map(() => ({ id: newId(), landscape: true, items: [] }));
  for (const item of items) {
    // The page holding the item's middle, or else the nearest one.
    let best = 0;
    let bestDistance = Infinity;
    rects.forEach((r, i) => {
      const dx = Math.max(r.minX - item.x, 0, item.x - r.maxX);
      const dy = Math.max(r.minY - item.y, 0, item.y - r.maxY);
      const distance = dx * dx + dy * dy;
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    });
    pages[best].items.push({ ...item, x: item.x - rects[best].minX, y: item.y - rects[best].minY });
  }
  return pages.filter((p) => p.items.length > 0);
}
