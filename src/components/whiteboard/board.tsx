"use client";

import clsx from "clsx";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eraser,
  Highlighter,
  ImagePlus,
  Minus,
  MousePointer2,
  Pencil,
  Plus,
  RectangleHorizontal,
  RectangleVertical,
  Redo2,
  Send,
  Trash,
  Type,
  Undo2,
} from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Button, IconButton } from "@/components/ui/button";
import { ConfirmDialog, Dialog, DialogActions, FormError } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { Menu, MenuContent, MenuItem, MenuLabel, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { putWithProgress } from "@/components/upload";
import { finishUpload, startUpload } from "@/lib/actions/materials";
import { listGroups, listStudents } from "@/lib/data/queries";
import type { Student } from "@/lib/db/schema";
import { requireReadyTutor } from "@/lib/session";
import {
  aboutPivot,
  blankPage,
  boxOf,
  corners,
  duplicate,
  erase,
  itemAt,
  makeStroke,
  newId,
  pageSize,
  snapAngle,
  snapLine,
  sweep,
  toWorld,
  touchesBox,
  unionBox,
  worldBox,
  type Item,
  type Page,
  type Point,
  type TextItem,
  isMouseWheel,
} from "./geometry";
import { drawScene, exportPdf, measureText, preparePicture, type Pictures } from "./render";
import { deleteBoard, listBoards, loadImage, saveBoard, saveImage, type Board as BoardDoc, type Camera } from "./store";

type Tool = "select" | "pen" | "highlighter" | "line" | "text" | "eraser";

const INKS = [
  { name: "Black", value: "#1d2925" },
  { name: "Blue", value: "#2459c7" },
  { name: "Red", value: "#d1342b" },
  { name: "Green", value: "#1e8a4d" },
  { name: "Orange", value: "#e07812" },
  { name: "Purple", value: "#7b3fc5" },
];
/** Highlighter colours: light, so writing under them stays readable. */
const HIGHLIGHTS = [
  { name: "Yellow", value: "#ffe94d" },
  { name: "Green", value: "#a8ee8c" },
  { name: "Pink", value: "#ffaad6" },
  { name: "Blue", value: "#a3d9ff" },
  { name: "Orange", value: "#ffc47e" },
];
const HIGHLIGHT_SIZES = [
  { name: "Thin", value: 12 },
  { name: "Medium", value: 20 },
  { name: "Wide", value: 32 },
];
const PEN_SIZES = [
  { name: "Fine", value: 2 },
  { name: "Medium", value: 4 },
  { name: "Bold", value: 8 },
];
const TEXT_SIZES = [
  { name: "Small", value: 18 },
  { name: "Medium", value: 28 },
  { name: "Large", value: 44 },
];
const ERASER_SIZES = [
  { name: "Small", value: 12 },
  { name: "Medium", value: 28 },
  { name: "Large", value: 56 },
];
const TOOLS: { tool: Tool; label: string; key: string; icon: ReactNode }[] = [
  { tool: "select", label: "Select", key: "V", icon: <MousePointer2 className="size-5" aria-hidden="true" /> },
  { tool: "pen", label: "Pen", key: "P", icon: <Pencil className="size-5" aria-hidden="true" /> },
  {
    tool: "highlighter",
    label: "Highlighter, hold Shift for a straight line",
    key: "H",
    icon: <Highlighter className="size-5" aria-hidden="true" />,
  },
  { tool: "line", label: "Straight line", key: "L", icon: <Minus className="size-5 -rotate-45" aria-hidden="true" /> },
  { tool: "text", label: "Text", key: "T", icon: <Type className="size-5" aria-hidden="true" /> },
  { tool: "eraser", label: "Eraser", key: "E", icon: <Eraser className="size-5" aria-hidden="true" /> },
];
/** The tools with colours or sizes to choose. */
const HAS_OPTIONS = new Set<Tool>(["pen", "highlighter", "line", "text", "eraser"]);

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 8;
const HANDLE = 6; // half the size of a resize handle, in screen pixels
const ROTATE_OFFSET = 28; // how far the turn handle sits above the selection, in screen pixels
const SELECTION = "oklch(0.44 0.14 262)";
const CLIP_MARK = "tutorapp-whiteboard-items";

type Gesture =
  | { type: "draw"; id: number; points: number[]; highlight: boolean }
  | { type: "line"; id: number; from: Point; to: Point }
  | { type: "erase"; id: number; last: Point; before: Item[] }
  | { type: "move"; id: number; start: Point; before: Item[]; ids: Set<string>; moved: boolean }
  | { type: "scale"; id: number; pivot: Point; start: Point; before: Item[]; ids: Set<string> }
  | { type: "rotate"; id: number; center: Point; startAngle: number; before: Item[]; ids: Set<string> }
  | { type: "marquee"; id: number; start: Point; now: Point; base: string[] }
  | { type: "pan"; id: number; last: Point }
  | { type: "pinch"; startDist: number; startZoom: number; anchor: Point };

type Editing = { item: TextItem; isNew: boolean };

/** What the toolbar shows, copied out of the refs after each change. */
type View = {
  boardId: string | null;
  boardName: string;
  /** Items on the page in view. */
  count: number;
  /** Items on every page. */
  total: number;
  page: number;
  pages: number;
  landscape: boolean;
  selected: number;
  inkSelected: boolean;
  /** Everything selected that can be recoloured is a highlighter mark. */
  highlightSelected: boolean;
  canUndo: boolean;
  canRedo: boolean;
  camera: Camera;
};

const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/** The selection's frame on the board: a turned box for one item, an upright box for several. */
function frameOf(items: Item[]): { corners: Point[]; center: Point } | null {
  if (items.length === 0) return null;
  const pts =
    items.length === 1
      ? corners(items[0])
      : (() => {
          const b = unionBox(items.map(worldBox))!;
          return [
            { x: b.minX, y: b.minY },
            { x: b.maxX, y: b.minY },
            { x: b.maxX, y: b.maxY },
            { x: b.minX, y: b.maxY },
          ];
        })();
  return {
    corners: pts,
    center: { x: pts.reduce((a, p) => a + p.x, 0) / 4, y: pts.reduce((a, p) => a + p.y, 0) / 4 },
  };
}

function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

/**
 * The tutor's whiteboard: draw with a pen, rule straight lines, write text, paste or drop in
 * pictures, rub out ink, and select anything to move, resize, turn, recolour, copy or delete it.
 * A board is a set of pages, one in view at a time, each upright or sideways; pages are added
 * when the tutor wants one. Boards are saved in this browser as you go. Right-drag moves around,
 * the mouse wheel zooms. Download and "Send" give one PDF of every page.
 */
export function Whiteboard() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // What is drawn. Kept in refs so drawing at 120 frames a second never re-renders React.
  const itemsRef = useRef<Item[]>([]);
  const cameraRef = useRef<Camera>({ x: 0, y: 0, z: 1 });
  const selectedRef = useRef<string[]>([]);
  const pastRef = useRef<Item[][]>([]);
  const futureRef = useRef<Item[][]>([]);
  const gestureRef = useRef<Gesture | null>(null);
  const pointersRef = useRef(new Map<number, Point & { type: string }>());
  const hoverRef = useRef<Point | null>(null);
  const picturesRef = useRef<Pictures>(new Map());
  const sizeRef = useRef({ width: 0, height: 0, dpr: 1 });
  const fontRef = useRef("sans-serif");
  const frameRef = useRef(0);
  const spaceRef = useRef(false);
  const penSeenRef = useRef(false);
  const clipboardRef = useRef<Item[]>([]);
  const boardRef = useRef<BoardDoc | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  // The board's pages. The one in view keeps its items in itemsRef while it is open, and its
  // Undo in pastRef and futureRef; each other page's Undo waits in historyRef.
  const pagesRef = useRef<Page[]>([blankPage()]);
  const pageRef = useRef(0);
  const historyRef = useRef(new Map<string, { past: Item[][]; future: Item[][] }>());
  // Set when a page opens before the board knows its own size: it is fitted once it does.
  const needsFitRef = useRef(false);

  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(INKS[0].value);
  const [highlightColor, setHighlightColor] = useState(HIGHLIGHTS[0].value);
  const [highlightSize, setHighlightSize] = useState(HIGHLIGHT_SIZES[1].value);
  // The colours and sizes open when a tool is pressed, and close once its writing starts.
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [penSize, setPenSize] = useState(PEN_SIZES[1].value);
  const [textSize, setTextSize] = useState(TEXT_SIZES[1].value);
  const [eraserSize, setEraserSize] = useState(ERASER_SIZES[1].value);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [boards, setBoards] = useState<BoardDoc[] | null>(null);
  const [owner, setOwner] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [font, setFont] = useState("sans-serif");
  const toolRef = useRef(tool);
  const editingRef = useRef(editing);
  const settingsRef = useRef({ color, penSize, textSize, eraserSize, highlightColor, highlightSize });
  useLayoutEffect(() => {
    toolRef.current = tool;
    editingRef.current = editing;
    settingsRef.current = { color, penSize, textSize, eraserSize, highlightColor, highlightSize };
  });

  const snapshot = useCallback((): View => {
    const ids = new Set(selectedRef.current);
    const pages = pagesRef.current;
    const index = pageRef.current;
    return {
      boardId: boardRef.current?.id ?? null,
      boardName: boardRef.current?.name ?? "Whiteboard",
      count: itemsRef.current.length,
      total: pages.reduce((sum, p, i) => sum + (i === index ? itemsRef.current.length : p.items.length), 0),
      page: index,
      pages: pages.length,
      landscape: pages[index]?.landscape ?? true,
      selected: ids.size,
      inkSelected: toolRef.current === "select" && itemsRef.current.some((i) => ids.has(i.id) && i.kind !== "image"),
      highlightSelected: itemsRef.current.some((i) => ids.has(i.id) && i.kind !== "image") &&
        itemsRef.current.every((i) => !ids.has(i.id) || i.kind === "image" || (i.kind === "stroke" && i.highlight === true)),
      canUndo: pastRef.current.length > 0,
      canRedo: futureRef.current.length > 0,
      camera: cameraRef.current,
    };
  }, []);
  const [view, setView] = useState<View>({
    boardId: null,
    boardName: "Whiteboard",
    count: 0,
    total: 0,
    page: 0,
    pages: 1,
    landscape: true,
    selected: 0,
    inkSelected: false,
    highlightSelected: false,
    canUndo: false,
    canRedo: false,
    camera: { x: 0, y: 0, z: 1 },
  });
  /** Copies what the toolbar shows out of the refs. Cheap; called after each change. */
  const bump = useCallback(() => setView(snapshot()), [snapshot]);

  /* ---------------------------------------------------------------------------------------- */
  /* Drawing                                                                                   */
  /* ---------------------------------------------------------------------------------------- */

  const toWorldPoint = useCallback((sx: number, sy: number): Point => {
    const c = cameraRef.current;
    return { x: sx / c.z + c.x, y: sy / c.z + c.y };
  }, []);
  const toScreen = useCallback((p: Point): Point => {
    const c = cameraRef.current;
    return { x: (p.x - c.x) * c.z, y: (p.y - c.y) * c.z };
  }, []);

  const selectedItems = useCallback(() => {
    const ids = new Set(selectedRef.current);
    return itemsRef.current.filter((i) => ids.has(i.id));
  }, []);

  /** Screen positions of the selection's corners and turn handle. */
  const handles = useCallback(() => {
    const frame = frameOf(selectedItems());
    if (!frame) return null;
    const screen = frame.corners.map(toScreen);
    const top = { x: (screen[0].x + screen[1].x) / 2, y: (screen[0].y + screen[1].y) / 2 };
    const c = toScreen(frame.center);
    const len = Math.hypot(top.x - c.x, top.y - c.y) || 1;
    const rotate = { x: top.x + ((top.x - c.x) / len) * ROTATE_OFFSET, y: top.y + ((top.y - c.y) / len) * ROTATE_OFFSET };
    return { frame, screen, top, rotate };
  }, [selectedItems, toScreen]);

  const draw = useCallback(() => {
    frameRef.current = 0;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const { width, height, dpr } = sizeRef.current;
    const camera = cameraRef.current;
    const gesture = gestureRef.current;
    const s = settingsRef.current;

    drawScene(ctx, {
      items: itemsRef.current,
      pictures: picturesRef.current,
      font: fontRef.current,
      camera,
      width,
      height,
      dpr,
      page: pageSize(pagesRef.current[pageRef.current]?.landscape ?? true),
      hidden: editingRef.current?.item.id,
    });

    // What is being drawn right now, on top, in board coordinates.
    ctx.setTransform(dpr * camera.z, 0, 0, dpr * camera.z, -camera.x * camera.z * dpr, -camera.y * camera.z * dpr);
    if (gesture?.type === "draw" || gesture?.type === "line") {
      const pts = gesture.type === "draw" ? gesture.points : [gesture.from.x, gesture.from.y, gesture.to.x, gesture.to.y];
      const highlight = gesture.type === "draw" && gesture.highlight;
      const ink = highlight ? s.highlightColor : s.color;
      const width = (highlight ? s.highlightSize : s.penSize) / camera.z;
      const sheet = pageSize(pagesRef.current[pageRef.current]?.landscape ?? true);
      ctx.save();
      // Like the finished ink: only on the sheet, and a highlighter tints what is under it.
      ctx.beginPath();
      ctx.rect(0, 0, sheet.w, sheet.h);
      ctx.clip();
      if (highlight) ctx.globalCompositeOperation = "multiply";
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      if (pts.length === 2) {
        ctx.arc(pts[0], pts[1], width / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(pts[0], pts[1]);
        for (let i = 2; i + 3 < pts.length; i += 2) {
          ctx.quadraticCurveTo(pts[i], pts[i + 1], (pts[i] + pts[i + 2]) / 2, (pts[i + 1] + pts[i + 3]) / 2);
        }
        ctx.lineTo(pts[pts.length - 2], pts[pts.length - 1]);
        ctx.stroke();
      }
      ctx.restore();
    }

    // The selection, the box being dragged and the eraser, in screen pixels.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.strokeStyle = SELECTION;
    ctx.lineWidth = 1.5;
    const h = toolRef.current === "select" && !editingRef.current ? handles() : null;
    if (h) {
      const many = selectedRef.current.length > 1;
      if (many) {
        ctx.save();
        ctx.setLineDash([3, 3]);
        ctx.globalAlpha = 0.6;
        for (const item of selectedItems()) {
          const pts = corners(item).map(toScreen);
          ctx.beginPath();
          pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
          ctx.closePath();
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.beginPath();
      h.screen.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.moveTo(h.top.x, h.top.y);
      ctx.lineTo(h.rotate.x, h.rotate.y);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      for (const p of h.screen) {
        ctx.fillRect(p.x - HANDLE, p.y - HANDLE, HANDLE * 2, HANDLE * 2);
        ctx.strokeRect(p.x - HANDLE, p.y - HANDLE, HANDLE * 2, HANDLE * 2);
      }
      ctx.beginPath();
      ctx.arc(h.rotate.x, h.rotate.y, HANDLE + 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    if (gesture?.type === "marquee") {
      const a = toScreen(gesture.start);
      const b = toScreen(gesture.now);
      ctx.fillStyle = "oklch(0.44 0.14 262 / 0.08)";
      ctx.fillRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
      ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));
    }
    if (toolRef.current === "eraser" && hoverRef.current) {
      const p = toScreen(hoverRef.current);
      ctx.strokeStyle = "oklch(0.43 0.03 165)";
      ctx.lineWidth = 1;
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, s.eraserSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }, [handles, selectedItems, toScreen]);

  const redraw = useCallback(() => {
    if (!frameRef.current) frameRef.current = requestAnimationFrame(draw);
  }, [draw]);

  /* ---------------------------------------------------------------------------------------- */
  /* Saving and history                                                                        */
  /* ---------------------------------------------------------------------------------------- */

  /** Every page, the one in view with what is on it now. */
  const currentPages = useCallback(
    (): Page[] => pagesRef.current.map((p, i) => (i === pageRef.current ? { ...p, items: itemsRef.current } : p)),
    [],
  );

  const flushSave = useCallback(() => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = null;
    const board = boardRef.current;
    if (!board) return;
    pagesRef.current = currentPages();
    const next = { ...board, pages: pagesRef.current, page: pageRef.current, camera: cameraRef.current, updatedAt: Date.now() };
    boardRef.current = next;
    saveBoard(next).catch(() => toast.error("This board couldn't be saved in this browser."));
    setBoards((list) => list?.map((b) => (b.id === next.id ? next : b)) ?? list);
  }, [currentPages]);

  const scheduleSave = useCallback(() => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(flushSave, 500);
  }, [flushSave]);

  /** Makes `next` the board's content, remembering what was there for Undo. */
  const commit = useCallback(
    (next: Item[], before: Item[] = itemsRef.current) => {
      if (next === before) return;
      pastRef.current.push(before);
      if (pastRef.current.length > 200) pastRef.current.shift();
      futureRef.current = [];
      itemsRef.current = next;
      const alive = new Set(next.map((i) => i.id));
      selectedRef.current = selectedRef.current.filter((id) => alive.has(id));
      scheduleSave();
      bump();
      redraw();
    },
    [bump, redraw, scheduleSave],
  );

  const undo = useCallback(() => {
    const previous = pastRef.current.pop();
    if (!previous) return;
    futureRef.current.push(itemsRef.current);
    itemsRef.current = previous;
    const alive = new Set(previous.map((i) => i.id));
    selectedRef.current = selectedRef.current.filter((id) => alive.has(id));
    scheduleSave();
    bump();
    redraw();
  }, [bump, redraw, scheduleSave]);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push(itemsRef.current);
    itemsRef.current = next;
    scheduleSave();
    bump();
    redraw();
  }, [bump, redraw, scheduleSave]);

  const select = useCallback(
    (ids: string[]) => {
      selectedRef.current = ids;
      bump();
      redraw();
    },
    [bump, redraw],
  );

  /* ---------------------------------------------------------------------------------------- */
  /* Boards                                                                                    */
  /* ---------------------------------------------------------------------------------------- */

  const ensurePicture = useCallback(
    async (imageId: string) => {
      if (picturesRef.current.has(imageId)) return;
      const blob = await loadImage(imageId).catch(() => null);
      if (!blob) return;
      try {
        picturesRef.current.set(imageId, await createImageBitmap(blob));
        redraw();
      } catch {
        // An unreadable picture keeps its grey placeholder.
      }
    },
    [redraw],
  );

  /** The whole page in view, as large as it fits between the tools above and the page bar below. */
  const fitPage = useCallback(() => {
    const { width, height } = sizeRef.current;
    if (!width || !height) {
      needsFitRef.current = true;
      return;
    }
    needsFitRef.current = false;
    const size = pageSize(pagesRef.current[pageRef.current]?.landscape ?? true);
    // A phone has two rows along the top.
    const top = width < 640 ? 124 : 72;
    const bottom = 72;
    const side = 24;
    const z = clampZoom(Math.min((width - side * 2) / size.w, (height - top - bottom) / size.h, 2));
    cameraRef.current = {
      x: size.w / 2 - width / 2 / z,
      y: size.h / 2 - (top + (height - top - bottom) / 2) / z,
      z,
    };
    scheduleSave();
    bump();
    redraw();
  }, [bump, redraw, scheduleSave]);

  const openBoard = useCallback(
    (board: BoardDoc) => {
      flushSave();
      boardRef.current = board;
      pagesRef.current = board.pages;
      pageRef.current = board.page;
      itemsRef.current = board.pages[board.page].items;
      historyRef.current = new Map();
      pastRef.current = [];
      futureRef.current = [];
      selectedRef.current = [];
      for (const page of board.pages)
        for (const item of page.items) if (item.kind === "image") void ensurePicture(item.imageId);
      setEditing(null);
      fitPage();
    },
    [ensurePicture, fitPage, flushSave],
  );

  const newBoard = useCallback(
    (forOwner: string, count: number): BoardDoc => ({
      id: newId(),
      owner: forOwner,
      name: `Board ${count + 1}`,
      pages: [blankPage()],
      page: 0,
      camera: { x: 0, y: 0, z: 1 },
      updatedAt: Date.now(),
    }),
    [],
  );

  useEffect(() => {
    let live = true;
    fontRef.current = getComputedStyle(document.body).fontFamily || "sans-serif";
    setFont(fontRef.current);
    requireReadyTutor()
      .then(async (tutor) => {
        const list = await listBoards(tutor.userId);
        if (!live) return;
        const first = list[0] ?? newBoard(tutor.userId, 0);
        if (list.length === 0) await saveBoard(first);
        setOwner(tutor.userId);
        setBoards(list.length ? list : [first]);
        openBoard(first);
      })
      .catch(() => live && setLoadError("This browser can't keep whiteboards. Try another browser, or leave private browsing."));
    return () => {
      live = false;
    };
  }, [newBoard, openBoard]);

  // Save before the tab is hidden or closed: the last strokes must not be lost.
  useEffect(() => {
    const hide = () => document.visibilityState === "hidden" && flushSave();
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", flushSave);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", flushSave);
      flushSave();
    };
  }, [flushSave]);

  /* ---------------------------------------------------------------------------------------- */
  /* Size                                                                                      */
  /* ---------------------------------------------------------------------------------------- */

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      sizeRef.current = { width: rect.width, height: rect.height, dpr };
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      canvas.style.width = `${rect.width}px`;
      canvas.style.height = `${rect.height}px`;
      if (needsFitRef.current) fitPage();
      draw();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);
    resize();
    return () => observer.disconnect();
  }, [draw, fitPage]);

  /* ---------------------------------------------------------------------------------------- */
  /* Camera                                                                                    */
  /* ---------------------------------------------------------------------------------------- */

  const zoomAt = useCallback(
    (screen: Point, z: number) => {
      const c = cameraRef.current;
      const next = clampZoom(z);
      const world = { x: screen.x / c.z + c.x, y: screen.y / c.z + c.y };
      cameraRef.current = { x: world.x - screen.x / next, y: world.y - screen.y / next, z: next };
      scheduleSave();
      bump();
      redraw();
    },
    [bump, redraw, scheduleSave],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const { width, height } = sizeRef.current;
      zoomAt({ x: width / 2, y: height / 2 }, cameraRef.current.z * factor);
    },
    [zoomAt],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // What the last scroll came from, kept for a moment so one scroll is never half zoom and
    // half move.
    let device: { mouse: boolean; at: number } | null = null;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const at = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      // A trackpad pinch arrives as a wheel with Ctrl held; so does Ctrl + mouse wheel.
      if (e.ctrlKey || e.metaKey) {
        zoomAt(at, cameraRef.current.z * Math.exp(-e.deltaY * (e.deltaMode === 1 ? 0.05 : 0.01)));
        return;
      }
      // A mouse wheel zooms about the pointer, a notch at a time. Two fingers on a trackpad
      // still move the board: zooming there would make a trackpad hard to use.
      if (!device || e.timeStamp - device.at > 250) device = { mouse: isMouseWheel(e), at: e.timeStamp };
      device.at = e.timeStamp;
      if (device.mouse) {
        if (e.deltaY !== 0) zoomAt(at, cameraRef.current.z * Math.pow(1.15, -Math.sign(e.deltaY)));
        return;
      }
      const c = cameraRef.current;
      const k = e.deltaMode === 1 ? 16 : 1;
      const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
      const dy = e.shiftKey && !e.deltaX ? 0 : e.deltaY;
      cameraRef.current = { ...c, x: c.x + (dx * k) / c.z, y: c.y + (dy * k) / c.z };
      scheduleSave();
      if (editingRef.current) bump();
      redraw();
    };
    canvas.addEventListener("wheel", wheel, { passive: false });
    return () => canvas.removeEventListener("wheel", wheel);
  }, [bump, redraw, scheduleSave, zoomAt]);

  /* ---------------------------------------------------------------------------------------- */
  /* Text                                                                                      */
  /* ---------------------------------------------------------------------------------------- */

  const startText = useCallback(
    (item: TextItem, isNew: boolean) => {
      selectedRef.current = [];
      setEditing({ item, isNew });
      redraw();
    },
    [redraw],
  );

  /** Keeps the text's top-left corner where it is while it grows or shrinks. */
  const retext = useCallback((item: TextItem, text: string): TextItem => {
    const { w, h } = measureText(text, item.size, fontRef.current);
    const topLeft = toWorld({ x: -item.w / 2, y: -item.h / 2 }, item);
    const moved = toWorld({ x: w / 2, y: h / 2 }, { ...item, x: 0, y: 0 });
    return { ...item, text, w, h, x: topLeft.x + moved.x, y: topLeft.y + moved.y };
  }, []);

  const finishText = useCallback(() => {
    const current = editingRef.current;
    if (!current) return;
    setEditing(null);
    editingRef.current = null;
    const { item, isNew } = current;
    const empty = item.text.trim() === "";
    const items = itemsRef.current;
    if (isNew) {
      if (!empty) commit([...items, item]);
    } else if (empty) {
      commit(items.filter((i) => i.id !== item.id));
    } else {
      const old = items.find((i) => i.id === item.id);
      if (old && old.kind === "text" && old.text !== item.text) {
        commit(items.map((i) => (i.id === item.id ? item : i)));
      }
    }
    redraw();
  }, [commit, redraw]);

  /* ---------------------------------------------------------------------------------------- */
  /* Pictures and the clipboard                                                                */
  /* ---------------------------------------------------------------------------------------- */

  const centerOfView = useCallback((): Point => {
    const { width, height } = sizeRef.current;
    return toWorldPoint(width / 2, height / 2);
  }, [toWorldPoint]);

  const insertPictures = useCallback(
    async (files: File[], at?: Point) => {
      const pictures = files.filter((f) => f.type.startsWith("image/"));
      if (pictures.length === 0) return;
      const added: Item[] = [];
      const { width: vw, height: vh } = sizeRef.current;
      const z = cameraRef.current.z;
      const sheet = pageSize(pagesRef.current[pageRef.current]?.landscape ?? true);
      let place = at ?? centerOfView();
      // Off the sheet, a picture goes in the middle of the page instead.
      if (place.x < 0 || place.y < 0 || place.x > sheet.w || place.y > sheet.h) place = { x: sheet.w / 2, y: sheet.h / 2 };
      for (const file of pictures) {
        try {
          const { blob, width, height } = await preparePicture(file);
          const imageId = newId();
          await saveImage(imageId, blob);
          picturesRef.current.set(imageId, await createImageBitmap(blob));
          // At most 60% of the view, and never blown up past its own size.
          const s = Math.min(Math.min(1, (0.6 * vw) / width, (0.6 * vh) / height) / z, (0.9 * sheet.w) / width, (0.9 * sheet.h) / height);
          added.push({ id: newId(), kind: "image", imageId, w: width, h: height, x: place.x, y: place.y, r: 0, s, color: "" });
          place = { x: place.x + 24 / z, y: place.y + 24 / z };
        } catch {
          toast.error(`${file.name || "That picture"} couldn't be added.`);
        }
      }
      if (added.length === 0) return;
      commit([...itemsRef.current, ...added]);
      setTool("select");
      select(added.map((i) => i.id));
    },
    [centerOfView, commit, select],
  );

  const copySelection = useCallback(() => {
    const chosen = selectedItems();
    if (chosen.length === 0) return false;
    clipboardRef.current = chosen;
    navigator.clipboard?.writeText(CLIP_MARK).catch(() => undefined);
    return true;
  }, [selectedItems]);

  const pasteCopied = useCallback(() => {
    if (clipboardRef.current.length === 0) return;
    const z = cameraRef.current.z;
    const copies = duplicate(clipboardRef.current, 24 / z, 24 / z);
    clipboardRef.current = copies;
    commit([...itemsRef.current, ...copies]);
    setTool("select");
    select(copies.map((i) => i.id));
  }, [commit, select]);

  const deleteSelection = useCallback(() => {
    const ids = new Set(selectedRef.current);
    if (ids.size === 0) return;
    commit(itemsRef.current.filter((i) => !ids.has(i.id)));
    select([]);
  }, [commit, select]);

  /** Recolours the selection: a pen colour goes to ink and text, a highlighter colour to highlights. */
  const recolorSelection = useCallback(
    (value: string, highlight: boolean) => {
      const ids = new Set(selectedRef.current);
      if (ids.size === 0) return;
      const isHighlight = (i: Item) => i.kind === "stroke" && i.highlight === true;
      commit(
        itemsRef.current.map((i) =>
          ids.has(i.id) && i.kind !== "image" && isHighlight(i) === highlight ? { ...i, color: value } : i,
        ),
      );
    },
    [commit],
  );

  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      if (typing(e.target) || !boardRef.current) return;
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.some((f) => f.type.startsWith("image/"))) {
        e.preventDefault();
        void insertPictures(files);
        return;
      }
      const text = e.clipboardData?.getData("text/plain") ?? "";
      if (text === CLIP_MARK && clipboardRef.current.length) {
        e.preventDefault();
        pasteCopied();
      } else if (text.trim()) {
        // Pasted words become text on the board.
        e.preventDefault();
        const size = settingsRef.current.textSize / cameraRef.current.z;
        const { w, h } = measureText(text.trimEnd(), size, fontRef.current);
        const at = centerOfView();
        const item: TextItem = { id: newId(), kind: "text", text: text.trimEnd(), size, w, h, x: at.x, y: at.y, r: 0, s: 1, color: settingsRef.current.color };
        commit([...itemsRef.current, item]);
        setTool("select");
        select([item.id]);
      } else if (clipboardRef.current.length) {
        e.preventDefault();
        pasteCopied();
      }
    };
    const copy = (e: ClipboardEvent) => {
      if (typing(e.target) || toolRef.current !== "select") return;
      if (copySelection()) {
        e.preventDefault();
        e.clipboardData?.setData("text/plain", CLIP_MARK);
      }
    };
    const cut = (e: ClipboardEvent) => {
      if (typing(e.target) || toolRef.current !== "select") return;
      if (copySelection()) {
        e.preventDefault();
        e.clipboardData?.setData("text/plain", CLIP_MARK);
        deleteSelection();
      }
    };
    document.addEventListener("paste", paste);
    document.addEventListener("copy", copy);
    document.addEventListener("cut", cut);
    return () => {
      document.removeEventListener("paste", paste);
      document.removeEventListener("copy", copy);
      document.removeEventListener("cut", cut);
    };
  }, [centerOfView, commit, copySelection, deleteSelection, insertPictures, pasteCopied, select]);

  /* ---------------------------------------------------------------------------------------- */
  /* Keyboard                                                                                  */
  /* ---------------------------------------------------------------------------------------- */

  const chooseTool = useCallback(
    (next: Tool) => {
      if (editingRef.current) finishText();
      setTool(next);
      toolRef.current = next;
      if (next !== "select") selectedRef.current = [];
      bump();
      redraw();
    },
    [bump, finishText, redraw],
  );

  /* ---------------------------------------------------------------------------------------- */
  /* Pages                                                                                     */
  /* ---------------------------------------------------------------------------------------- */

  /** Opens page `index`, keeping the Undo of the page it leaves for when it comes back. */
  const showPage = useCallback(
    (index: number, pages: Page[] = currentPages()) => {
      if (index < 0 || index >= pages.length) return;
      const leaving = pagesRef.current[pageRef.current];
      if (leaving) historyRef.current.set(leaving.id, { past: pastRef.current, future: futureRef.current });
      pagesRef.current = pages;
      pageRef.current = index;
      itemsRef.current = pages[index].items;
      const kept = historyRef.current.get(pages[index].id);
      pastRef.current = kept?.past ?? [];
      futureRef.current = kept?.future ?? [];
      selectedRef.current = [];
      gestureRef.current = null;
      fitPage();
    },
    [currentPages, fitPage],
  );

  const goToPage = useCallback(
    (index: number) => {
      if (editingRef.current) finishText();
      if (index === pageRef.current) return;
      showPage(index);
    },
    [finishText, showPage],
  );

  /** A blank page right after this one, the same way round, and opens it. */
  const addPage = useCallback(() => {
    if (editingRef.current) finishText();
    const pages = currentPages();
    const at = pageRef.current + 1;
    const next = [...pages.slice(0, at), blankPage(pages[pageRef.current]?.landscape ?? true), ...pages.slice(at)];
    pagesRef.current = next;
    showPage(at, next);
  }, [currentPages, finishText, showPage]);

  const deletePage = useCallback(() => {
    if (editingRef.current) finishText();
    const pages = currentPages();
    if (pages.length <= 1) return;
    const gone = pages[pageRef.current];
    historyRef.current.delete(gone.id);
    const next = pages.filter((p) => p.id !== gone.id);
    // Nothing of the deleted page is kept for Undo on the page that opens instead.
    pagesRef.current = next;
    pageRef.current = Math.min(pageRef.current, next.length - 1);
    const index = pageRef.current;
    const kept = historyRef.current.get(next[index].id);
    itemsRef.current = next[index].items;
    pastRef.current = kept?.past ?? [];
    futureRef.current = kept?.future ?? [];
    selectedRef.current = [];
    fitPage();
  }, [currentPages, finishText, fitPage]);

  /** Turns the page in view sideways (landscape) or upright (portrait). */
  const setLandscape = useCallback(
    (landscape: boolean) => {
      const pages = currentPages();
      const page = pages[pageRef.current];
      if (!page || page.landscape === landscape) return;
      pagesRef.current = pages.map((p, i) => (i === pageRef.current ? { ...p, landscape } : p));
      const size = pageSize(landscape);
      // Nothing is lost: what no longer fits is kept, and shows again if the page turns back.
      const off = page.items.some((item) => {
        const b = worldBox(item);
        return b.maxX > size.w + 1 || b.maxY > size.h + 1;
      });
      if (off) toast("Part of this page is off the sheet now. Move it back on, or turn the page back.");
      fitPage();
    },
    [currentPages, fitPage],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typing(e.target) || editingRef.current || document.querySelector("[role=dialog]")) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (key === " " && !e.repeat) {
        spaceRef.current = true;
        if (canvasRef.current) canvasRef.current.style.cursor = "grab";
        e.preventDefault();
        return;
      }
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        redo();
      } else if (mod && key === "a") {
        e.preventDefault();
        chooseTool("select");
        select(itemsRef.current.map((i) => i.id));
      } else if (mod && key === "d") {
        e.preventDefault();
        if (copySelection()) pasteCopied();
      } else if ((key === "delete" || key === "backspace") && selectedRef.current.length) {
        e.preventDefault();
        deleteSelection();
      } else if (key === "escape") {
        select([]);
        setOptionsOpen(false);
      } else if (key.startsWith("arrow") && selectedRef.current.length) {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) / cameraRef.current.z;
        const dx = key === "arrowleft" ? -step : key === "arrowright" ? step : 0;
        const dy = key === "arrowup" ? -step : key === "arrowdown" ? step : 0;
        const ids = new Set(selectedRef.current);
        commit(itemsRef.current.map((i) => (ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i)));
      } else if (!mod && !e.altKey) {
        const picked = TOOLS.find((t) => t.key.toLowerCase() === key);
        if (picked) chooseTool(picked.tool);
        else if (key === "i") fileRef.current?.click();
        else if (key === "=" || key === "+") zoomBy(1.25);
        else if (key === "-") zoomBy(0.8);
        else if (key === "0") fitPage();
        else if (key === "pagedown") goToPage(pageRef.current + 1);
        else if (key === "pageup") goToPage(pageRef.current - 1);
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") {
        spaceRef.current = false;
        if (canvasRef.current) canvasRef.current.style.cursor = "";
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [chooseTool, commit, copySelection, deleteSelection, fitPage, goToPage, pasteCopied, redo, select, undo, zoomBy]);

  /* ---------------------------------------------------------------------------------------- */
  /* Pointer                                                                                   */
  /* ---------------------------------------------------------------------------------------- */

  const local = (e: { clientX: number; clientY: number }): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const cursorFor = useCallback(
    (screen: Point): string => {
      const t = toolRef.current;
      if (spaceRef.current) return "grab";
      if (t === "pen" || t === "line") return penCursor(settingsRef.current.color);
      if (t === "highlighter") return highlighterCursor(settingsRef.current.highlightColor);
      if (t === "eraser") return "none";
      if (t === "text") return "text";
      const h = handles();
      if (h) {
        if (Math.hypot(screen.x - h.rotate.x, screen.y - h.rotate.y) <= HANDLE + 6) return "grab";
        const i = h.screen.findIndex((p) => Math.abs(screen.x - p.x) <= HANDLE + 4 && Math.abs(screen.y - p.y) <= HANDLE + 4);
        if (i >= 0) {
          const c = toScreen(h.frame.center);
          const angle = Math.atan2(h.screen[i].y - c.y, h.screen[i].x - c.x);
          const octant = Math.round(((angle + Math.PI) / Math.PI) * 4) % 4;
          return ["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"][octant];
        }
      }
      const world = toWorldPoint(screen.x, screen.y);
      return itemAt(itemsRef.current, world, 6 / cameraRef.current.z) ? "move" : "default";
    },
    [handles, toScreen, toWorldPoint],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    // Nothing to draw on until the saved board has loaded, or opening it would wipe the ink.
    if (!boardRef.current) return;
    const screen = local(e);
    pointersRef.current.set(e.pointerId, { ...screen, type: e.pointerType });
    if (e.pointerType === "pen") penSeenRef.current = true;
    // Writing starts: the colours and sizes get out of the way until the tool is pressed again.
    setOptionsOpen(false);

    // Two fingers: pinch to zoom and drag to move around. Whatever one finger started is dropped.
    const touches = [...pointersRef.current.values()].filter((p) => p.type === "touch");
    if (e.pointerType === "touch" && touches.length === 2) {
      const g = gestureRef.current;
      if (g && "before" in g) {
        itemsRef.current = g.before;
      }
      const mid = { x: (touches[0].x + touches[1].x) / 2, y: (touches[0].y + touches[1].y) / 2 };
      gestureRef.current = {
        type: "pinch",
        startDist: Math.hypot(touches[0].x - touches[1].x, touches[0].y - touches[1].y) || 1,
        startZoom: cameraRef.current.z,
        anchor: toWorldPoint(mid.x, mid.y),
      };
      redraw();
      return;
    }
    if (gestureRef.current) return;
    if (editingRef.current) {
      finishText();
      if (toolRef.current === "text") return;
    }
    canvas.setPointerCapture(e.pointerId);

    const world = toWorldPoint(screen.x, screen.y);
    const z = cameraRef.current.z;
    const id = e.pointerId;
    // With a stylus in use, a resting palm or finger moves the board instead of drawing.
    const fingerWithPen = e.pointerType === "touch" && penSeenRef.current;
    // The middle or right mouse button drags the board around, whatever the tool.
    if (spaceRef.current || e.button === 1 || e.button === 2 || fingerWithPen) {
      gestureRef.current = { type: "pan", id, last: screen };
      canvas.style.cursor = "grabbing";
      return;
    }
    if (e.button !== 0) return;
    const t = toolRef.current;
    // Writing starts on the sheet: off it, nothing would show or go into the PDF.
    const sheet = pageSize(pagesRef.current[pageRef.current]?.landscape ?? true);
    const onSheet = world.x >= 0 && world.y >= 0 && world.x <= sheet.w && world.y <= sheet.h;
    if ((t === "pen" || t === "highlighter" || t === "line" || t === "text") && !onSheet) {
      gestureRef.current = null;
      return;
    }

    if (t === "pen" || t === "highlighter") {
      gestureRef.current = { type: "draw", id, points: [world.x, world.y], highlight: t === "highlighter" };
    } else if (t === "line") {
      gestureRef.current = { type: "line", id, from: world, to: world };
    } else if (t === "eraser") {
      const before = itemsRef.current;
      itemsRef.current = erase(before, world, settingsRef.current.eraserSize / 2 / z);
      gestureRef.current = { type: "erase", id, last: world, before };
    } else if (t === "text") {
      const hit = itemAt(itemsRef.current, world, 4 / z);
      if (hit?.kind === "text") {
        startText(hit, false);
      } else {
        const size = settingsRef.current.textSize / z;
        const { w, h } = measureText("", size, fontRef.current);
        startText(
          { id: newId(), kind: "text", text: "", size, w, h, x: world.x + w / 2, y: world.y + h / 2 - size * 0.6, r: 0, s: 1, color: settingsRef.current.color },
          true,
        );
      }
      e.preventDefault();
    } else {
      // Select: a handle first, then an item, then the inside of the selection, then empty board.
      const h = handles();
      const before = itemsRef.current;
      const ids = new Set(selectedRef.current);
      if (h && Math.hypot(screen.x - h.rotate.x, screen.y - h.rotate.y) <= HANDLE + 6) {
        const c = h.frame.center;
        gestureRef.current = { type: "rotate", id, center: c, startAngle: Math.atan2(world.y - c.y, world.x - c.x), before, ids };
        return;
      }
      const corner = h ? h.screen.findIndex((p) => Math.abs(screen.x - p.x) <= HANDLE + 4 && Math.abs(screen.y - p.y) <= HANDLE + 4) : -1;
      if (h && corner >= 0) {
        gestureRef.current = { type: "scale", id, pivot: h.frame.corners[(corner + 2) % 4], start: h.frame.corners[corner], before, ids };
        return;
      }
      const hit = itemAt(before, world, 6 / z);
      if (hit && e.detail >= 2 && hit.kind === "text") {
        e.preventDefault();
        startText(hit, false);
        return;
      }
      if (hit) {
        if (e.shiftKey) {
          select(ids.has(hit.id) ? [...ids].filter((x) => x !== hit.id) : [...ids, hit.id]);
          return;
        }
        if (!ids.has(hit.id)) select([hit.id]);
        gestureRef.current = { type: "move", id, start: world, before, ids: new Set(selectedRef.current), moved: false };
        return;
      }
      if (h && pointInPolygon(world, h.frame.corners)) {
        gestureRef.current = { type: "move", id, start: world, before, ids, moved: false };
        return;
      }
      gestureRef.current = { type: "marquee", id, start: world, now: world, base: e.shiftKey ? [...ids] : [] };
      if (!e.shiftKey) select([]);
    }
    redraw();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const screen = local(e);
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { ...screen, type: e.pointerType });
    }
    const g = gestureRef.current;
    const world = toWorldPoint(screen.x, screen.y);
    hoverRef.current = world;

    if (!g) {
      if (canvasRef.current && e.pointerType === "mouse") canvasRef.current.style.cursor = cursorFor(screen);
      if (toolRef.current === "eraser") redraw();
      return;
    }
    if (g.type === "pinch") {
      const touches = [...pointersRef.current.values()].filter((p) => p.type === "touch");
      if (touches.length < 2) return;
      const mid = { x: (touches[0].x + touches[1].x) / 2, y: (touches[0].y + touches[1].y) / 2 };
      const z = clampZoom(g.startZoom * (Math.hypot(touches[0].x - touches[1].x, touches[0].y - touches[1].y) / g.startDist));
      cameraRef.current = { x: g.anchor.x - mid.x / z, y: g.anchor.y - mid.y / z, z };
      scheduleSave();
      bump();
      redraw();
      return;
    }
    if ("id" in g && g.id !== e.pointerId) return;
    const z = cameraRef.current.z;

    if (g.type === "pan") {
      const c = cameraRef.current;
      cameraRef.current = { ...c, x: c.x - (screen.x - g.last.x) / c.z, y: c.y - (screen.y - g.last.y) / c.z };
      g.last = screen;
      scheduleSave();
    } else if (g.type === "draw" && g.highlight && e.shiftKey) {
      // Shift held: a straight highlight from where it started, level along a line of text.
      const end = snapLine({ x: g.points[0], y: g.points[1] }, world);
      g.points = [g.points[0], g.points[1], end.x, end.y];
    } else if (g.type === "draw") {
      // Every sample the device reported since the last frame, not just the last one: smooth curves.
      const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
      for (const ev of events.length ? events : [e.nativeEvent]) {
        const p = local(ev);
        const w = toWorldPoint(p.x, p.y);
        const n = g.points.length;
        if (Math.hypot(w.x - g.points[n - 2], w.y - g.points[n - 1]) >= 0.75 / z) g.points.push(w.x, w.y);
      }
    } else if (g.type === "line") {
      g.to = e.shiftKey ? snapLine(g.from, world) : world;
    } else if (g.type === "erase") {
      const r = settingsRef.current.eraserSize / 2 / z;
      let items = itemsRef.current;
      for (const p of sweep(g.last, world, r)) items = erase(items, p, r);
      itemsRef.current = items;
      g.last = world;
    } else if (g.type === "move") {
      const dx = world.x - g.start.x;
      const dy = world.y - g.start.y;
      if (!g.moved && Math.hypot(dx, dy) * z < 3) return;
      g.moved = true;
      itemsRef.current = g.before.map((i) => (g.ids.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i));
    } else if (g.type === "scale") {
      const d = { x: g.start.x - g.pivot.x, y: g.start.y - g.pivot.y };
      const along = ((world.x - g.pivot.x) * d.x + (world.y - g.pivot.y) * d.y) / (d.x * d.x + d.y * d.y || 1);
      const k = Math.max(0.05, along);
      itemsRef.current = g.before.map((i) => (g.ids.has(i.id) ? aboutPivot(i, g.pivot, 0, k) : i));
    } else if (g.type === "rotate") {
      let angle = Math.atan2(world.y - g.center.y, world.x - g.center.x) - g.startAngle;
      if (e.shiftKey) {
        const only = g.ids.size === 1 ? g.before.find((i) => g.ids.has(i.id)) : undefined;
        angle = only ? snapAngle(only.r + angle) - only.r : snapAngle(angle);
      }
      itemsRef.current = g.before.map((i) => (g.ids.has(i.id) ? aboutPivot(i, g.center, angle, 1) : i));
    } else if (g.type === "marquee") {
      g.now = world;
      const box = boxOf([g.start, world]);
      const inside = itemsRef.current.filter((i) => touchesBox(i, box)).map((i) => i.id);
      selectedRef.current = [...new Set([...g.base, ...inside])];
    }
    redraw();
  };

  const endPointer = (e: React.PointerEvent<HTMLCanvasElement>, cancelled = false) => {
    pointersRef.current.delete(e.pointerId);
    const g = gestureRef.current;
    if (!g) return;
    if (g.type === "pinch") {
      // Lifting one of two fingers ends the pinch; the other finger does nothing until lifted.
      if ([...pointersRef.current.values()].filter((p) => p.type === "touch").length < 2) gestureRef.current = null;
      return;
    }
    if (g.id !== e.pointerId) return;
    gestureRef.current = null;
    const settings = settingsRef.current;
    const z = cameraRef.current.z;

    if (cancelled && "before" in g) {
      itemsRef.current = g.before;
    } else if (g.type === "draw" && !cancelled && g.highlight) {
      const mark = makeStroke(g.points, settings.highlightColor, settings.highlightSize / z);
      commit([...itemsRef.current, { ...mark, kind: "stroke", highlight: true }]);
    } else if (g.type === "draw" && !cancelled) {
      commit([...itemsRef.current, makeStroke(g.points, settings.color, settings.penSize / z)]);
    } else if (g.type === "line" && !cancelled) {
      if (Math.hypot(g.to.x - g.from.x, g.to.y - g.from.y) * z >= 3) {
        commit([...itemsRef.current, makeStroke([g.from.x, g.from.y, g.to.x, g.to.y], settings.color, settings.penSize / z, "line")]);
      }
    } else if (g.type === "erase" || g.type === "scale" || g.type === "rotate") {
      const changed = itemsRef.current;
      itemsRef.current = g.before;
      commit(changed, g.before);
    } else if (g.type === "move") {
      const changed = itemsRef.current;
      itemsRef.current = g.before;
      if (g.moved) commit(changed, g.before);
    } else if (g.type === "pan") {
      if (canvasRef.current) canvasRef.current.style.cursor = spaceRef.current ? "grab" : "";
    }
    bump();
    redraw();
  };

  /* ---------------------------------------------------------------------------------------- */
  /* Board actions                                                                             */
  /* ---------------------------------------------------------------------------------------- */

  const [renaming, setRenaming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sending, setSending] = useState(false);

  const { camera, count, total, selected, inkSelected, highlightSelected } = view;

  const [deletingPage, setDeletingPage] = useState(false);
  const [exporting, setExporting] = useState(false);

  /** Every page of the board, as one PDF. */
  const makePdf = useCallback(async () => {
    flushSave();
    return exportPdf(pagesRef.current, picturesRef.current, fontRef.current);
  }, [flushSave]);

  const download = async () => {
    setExporting(true);
    try {
      const pdf = await makePdf();
      const url = URL.createObjectURL(pdf);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${boardRef.current?.name ?? "Whiteboard"}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      const n = pagesRef.current.length;
      toast.success(n === 1 ? "Downloaded as a PDF" : `Downloaded as a PDF of ${n} pages`);
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : "The PDF couldn't be made. Try again.");
    } finally {
      setExporting(false);
    }
  };

  const switchTo = (next: BoardDoc) => {
    if (next.id === boardRef.current?.id) return;
    openBoard(next);
  };

  const createBoard = () => {
    if (!owner) return;
    const fresh = newBoard(owner, boards?.length ?? 0);
    void saveBoard(fresh);
    setBoards((list) => [fresh, ...(list ?? [])]);
    openBoard(fresh);
  };

  const removeBoard = async () => {
    const current = boardRef.current;
    if (!current || !owner || !boards) return;
    const rest = boards.filter((b) => b.id !== current.id);
    boardRef.current = null;
    await deleteBoard(current, rest).catch(() => undefined);
    const next = rest[0] ?? newBoard(owner, 0);
    if (rest.length === 0) await saveBoard(next);
    setBoards(rest.length ? rest : [next]);
    setDeleting(false);
    openBoard(next);
  };

  const renameBoard = (name: string) => {
    const current = boardRef.current;
    if (!current) return;
    boardRef.current = { ...current, name };
    flushSave();
    bump();
    setRenaming(false);
  };

  if (loadError) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-ink-2">
        <p className="max-w-[44ch]">{loadError}</p>
      </div>
    );
  }

  const editingItem = editing?.item;
  const editScreen = editingItem
    ? { x: (editingItem.x - camera.x) * camera.z, y: (editingItem.y - camera.y) * camera.z }
    : null;
  const zoomShown = Math.round(camera.z * 100);

  return (
    <div className="relative h-full w-full overflow-hidden bg-surface" data-whiteboard="" data-ready={view.boardId ? "" : undefined} data-items={count} data-selected={selected} data-page={view.page + 1} data-pages={view.pages}>
      <div
        ref={wrapRef}
        className="absolute inset-0"
        onDragOver={(e) => {
          if ([...e.dataTransfer.items].some((i) => i.kind === "file")) e.preventDefault();
        }}
        onDrop={(e) => {
          const files = Array.from(e.dataTransfer.files);
          if (files.length === 0) return;
          e.preventDefault();
          const p = local(e);
          void insertPictures(files, toWorldPoint(p.x, p.y));
        }}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={`Whiteboard ${view.boardName}, ${count} ${count === 1 ? "item" : "items"}`}
          className="block touch-none select-none"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endPointer(e)}
          onPointerCancel={(e) => endPointer(e, true)}
          onPointerLeave={() => {
            hoverRef.current = null;
            if (toolRef.current === "eraser") redraw();
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
      </div>

      {editingItem && editScreen ? (
        <TextEditor
          item={editingItem}
          screen={editScreen}
          zoom={camera.z}
          font={font}
          onChange={(text) => setEditing((current) => (current ? { ...current, item: retext(current.item, text) } : current))}
          onDone={finishText}
        />
      ) : null}

      {/* Along the top: the tools on the left, the board itself on the right. The strip between
          them lets the pen through to the board. */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-start justify-between gap-2">
        <div className="pointer-events-auto relative z-10">
          <div role="toolbar" aria-label="Tools" aria-orientation="horizontal" className="flex gap-1 glass rounded-[14px] p-1 shadow-pop [--glass-blur:12px]">
            {TOOLS.map((t) => (
              <ToolButton
                key={t.tool}
                label={`${t.label} (${t.key})`}
                active={tool === t.tool}
                expanded={tool === t.tool && optionsOpen && HAS_OPTIONS.has(t.tool) ? true : undefined}
                onClick={() => {
                  // Pressing the tool in use opens or closes its colours and sizes.
                  if (tool === t.tool) setOptionsOpen((open) => !open);
                  else {
                    chooseTool(t.tool);
                    setOptionsOpen(true);
                  }
                }}
              >
                {t.icon}
              </ToolButton>
            ))}
            <ToolButton label="Add a picture (I), or paste one" active={false} onClick={() => fileRef.current?.click()}>
              <ImagePlus className="size-5" aria-hidden="true" />
            </ToolButton>
          </div>

          <Options>
            {(optionsOpen && tool === "highlighter") || (inkSelected && highlightSelected) ? (
              <Swatches
                label="Highlighter colour"
                inks={HIGHLIGHTS}
                value={highlightColor}
                onChange={(value) => {
                  setHighlightColor(value);
                  if (toolRef.current === "select") recolorSelection(value, true);
                }}
              />
            ) : (optionsOpen && (tool === "pen" || tool === "line" || tool === "text")) || inkSelected ? (
              <Swatches
                value={color}
                onChange={(value) => {
                  setColor(value);
                  if (toolRef.current === "select") recolorSelection(value, false);
                }}
              />
            ) : null}
            {!optionsOpen ? null : tool === "highlighter" ? (
              <Sizes label="Highlighter width" sizes={HIGHLIGHT_SIZES} value={highlightSize} onChange={setHighlightSize} bars />
            ) : tool === "pen" || tool === "line" ? (
              <Sizes label="Thickness" sizes={PEN_SIZES} value={penSize} onChange={setPenSize} dots />
            ) : tool === "text" ? (
              <Sizes label="Text size" sizes={TEXT_SIZES} value={textSize} onChange={setTextSize} letters />
            ) : tool === "eraser" ? (
              <Sizes label="Eraser size" sizes={ERASER_SIZES} value={eraserSize} onChange={setEraserSize} dots />
            ) : null}
            {tool === "select" && selected > 0 ? (
              <div className="flex gap-1">
                <IconButton
                  label="Duplicate (Ctrl+D)"
                  onClick={() => {
                    if (copySelection()) pasteCopied();
                  }}
                >
                  <Copy className="size-5" aria-hidden="true" />
                </IconButton>
                <IconButton label="Delete (Delete)" onClick={deleteSelection}>
                  <Trash className="size-5" aria-hidden="true" />
                </IconButton>
              </div>
            ) : null}
          </Options>
        </div>

      {/* The board itself: which board, undo, zoom, and getting it out. */}
        <div className="pointer-events-auto flex flex-wrap items-start justify-end gap-2">
          <div className="flex items-center gap-1 glass rounded-[14px] p-1 shadow-pop [--glass-blur:12px]">
            <Menu>
              <MenuTrigger className="flex h-11 max-w-[40vw] cursor-pointer items-center gap-1.5 rounded-control px-3 font-semibold hover:bg-sunken sm:h-9 sm:max-w-56">
                <span className="truncate">{view.boardName}</span>
                <ChevronDown className="size-4 shrink-0 text-ink-2" aria-hidden="true" />
              </MenuTrigger>
              <MenuContent align="start">
                {boards && boards.length > 1 ? (
                  <>
                    <MenuLabel>Your boards</MenuLabel>
                    {boards.map((b) => (
                      <MenuItem key={b.id} onClick={() => switchTo(b)}>
                        <span className={clsx("truncate", b.id === view.boardId && "font-semibold")}>{b.name}</span>
                      </MenuItem>
                    ))}
                    <MenuSeparator />
                  </>
                ) : null}
                <MenuItem onClick={createBoard}>
                  <Plus className="size-4" aria-hidden="true" />
                  New board
                </MenuItem>
                <MenuItem onClick={() => setRenaming(true)}>Rename board</MenuItem>
                <MenuItem disabled={count === 0} onClick={() => commit([])}>
                  Clear this page
                </MenuItem>
                <MenuSeparator />
                <MenuItem danger onClick={() => setDeleting(true)}>
                  Delete board
                </MenuItem>
              </MenuContent>
            </Menu>
            <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink/12" />
            <IconButton label="Undo (Ctrl+Z)" disabled={!view.canUndo} onClick={undo}>
              <Undo2 className="size-5" aria-hidden="true" />
            </IconButton>
            <IconButton label="Redo (Ctrl+Shift+Z)" disabled={!view.canRedo} onClick={redo}>
              <Redo2 className="size-5" aria-hidden="true" />
            </IconButton>
            <span aria-hidden="true" className="mx-1 hidden h-5 w-px bg-ink/12 sm:block" />
            <div className="hidden items-center sm:flex">
              <IconButton label="Zoom out (-)" onClick={() => zoomBy(0.8)}>
                <Minus className="size-4" aria-hidden="true" />
              </IconButton>
              <button
                type="button"
                title="Fit the page (0)"
                onClick={fitPage}
                className="h-9 min-w-14 cursor-pointer rounded-control px-1 text-meta font-semibold text-ink-2 tabular-nums hover:bg-sunken hover:text-ink"
              >
                {zoomShown}%
              </button>
              <IconButton label="Zoom in (+)" onClick={() => zoomBy(1.25)}>
                <Plus className="size-4" aria-hidden="true" />
              </IconButton>
            </div>
          </div>
          <div className="flex items-center gap-1 glass rounded-[14px] p-1 shadow-pop [--glass-blur:12px]">
            <IconButton label="Download as a PDF" disabled={total === 0 || exporting} onClick={() => void download()}>
              <Download className="size-5" aria-hidden="true" />
            </IconButton>
            <Button size="sm" icon={<Send className="size-4" aria-hidden="true" />} disabled={total === 0} onClick={() => setSending(true)}>
              <span>
                Send<span className="max-sm:sr-only"> the board</span>
              </span>
            </Button>
          </div>
        </div>
      </div>

      {count === 0 && !editing ? (
        <p className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-ink-3 select-none">
          {view.pages > 1 ? "A blank page. Draw, write, or paste a picture." : "Draw, write, or paste a picture to start."}
        </p>
      ) : null}

      {/* The pages: one in view at a time, each sideways or upright, all of them in the PDF. */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center">
        <div
          role="toolbar"
          aria-label="Pages"
          className="pointer-events-auto flex items-center gap-0.5 glass rounded-[14px] p-1 shadow-pop [--glass-blur:12px] sm:gap-1"
        >
          <IconButton label="Previous page (Page Up)" disabled={view.page === 0} onClick={() => goToPage(view.page - 1)}>
            <ChevronLeft className="size-5" aria-hidden="true" />
          </IconButton>
          <span aria-live="polite" className="min-w-10 px-1 text-center text-meta font-semibold text-ink-2 tabular-nums sm:min-w-24">
            <span className="max-sm:hidden">Page </span>
            {view.page + 1}
            <span className="max-sm:hidden"> of </span>
            <span className="sm:hidden">/</span>
            {view.pages}
          </span>
          <IconButton label="Next page (Page Down)" disabled={view.page === view.pages - 1} onClick={() => goToPage(view.page + 1)}>
            <ChevronRight className="size-5" aria-hidden="true" />
          </IconButton>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink/12" />
          <ToolButton label="Portrait page (upright)" active={!view.landscape} quiet onClick={() => setLandscape(false)}>
            <RectangleVertical className="size-5" aria-hidden="true" />
          </ToolButton>
          <ToolButton label="Landscape page (sideways)" active={view.landscape} quiet onClick={() => setLandscape(true)}>
            <RectangleHorizontal className="size-5" aria-hidden="true" />
          </ToolButton>
          <IconButton
            label="Delete this page"
            disabled={view.pages <= 1}
            onClick={() => (count > 0 ? setDeletingPage(true) : deletePage())}
          >
            <Trash className="size-5" aria-hidden="true" />
          </IconButton>
          <span aria-hidden="true" className="mx-1 h-5 w-px bg-ink/12" />
          <Button size="sm" variant="ghost" icon={<Plus className="size-4" aria-hidden="true" />} onClick={addPage}>
            <span className="max-sm:sr-only">Add page</span>
          </Button>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          void insertPictures(files);
        }}
      />

      <RenameDialog key={`${view.boardId}-${renaming}`} open={renaming} onOpenChange={setRenaming} name={view.boardName} onSave={renameBoard} />
      <ConfirmDialog
        open={deleting}
        onOpenChange={setDeleting}
        title={`Delete ${view.boardName}?`}
        confirmLabel="Delete board"
        onConfirm={() => void removeBoard()}
      >
        Everything on it is removed from this browser. PDFs already sent to a student stay in their
        materials.
      </ConfirmDialog>
      <ConfirmDialog
        open={deletingPage}
        onOpenChange={setDeletingPage}
        title={`Delete page ${view.page + 1}?`}
        confirmLabel="Delete page"
        onConfirm={() => {
          deletePage();
          setDeletingPage(false);
        }}
      >
        Everything on it is removed. This can&apos;t be undone.
      </ConfirmDialog>
      {sending ? (
        <SendDialog boardName={view.boardName} pageCount={view.pages} onClose={() => setSending(false)} pdf={makePdf} />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Parts                                                                                       */
/* ------------------------------------------------------------------------------------------ */

function ToolButton({
  label,
  active,
  expanded,
  quiet,
  onClick,
  children,
}: {
  label: string;
  active: boolean;
  /** A setting rather than a tool (the page's orientation): chosen in a soft fill, not green. */
  quiet?: boolean;
  /** For a tool with colours or sizes: whether they are showing. */
  expanded?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={active}
      aria-expanded={expanded}
      onClick={onClick}
      className={clsx(
        "inline-flex size-11 cursor-pointer items-center justify-center rounded-control transition-[scale] duration-150 ease-out active:scale-[0.95] sm:size-10",
        // The tool in use is stamped solid green, so it reads at a glance over any drawing.
        active
          ? quiet
            ? "bg-sunken-2 text-ink ring-1 ring-ink/15 ring-inset"
            : "bg-primary text-on-primary"
          : "text-ink-2 hover:bg-sunken hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

/** The colours and sizes, dropped down under the tools while the tool is being chosen. */
function Options({ children }: { children: ReactNode }) {
  const parts = (Array.isArray(children) ? children : [children]).filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <div
      role="group"
      aria-label="Colour and size"
      className="absolute top-full left-0 mt-2 flex max-w-[calc(100vw-1.5rem)] origin-top-left flex-wrap items-center gap-x-3 gap-y-1 glass rounded-[14px] p-1.5 shadow-pop [--glass-blur:12px] transition-[opacity,scale] duration-150 ease-out starting:opacity-0 motion-safe:starting:scale-95"
    >
      {children}
    </div>
  );
}

/** A small pen for the pointer, its tip where the ink goes, drawn in the colour it writes. */
function penCursor(ink: string): string {
  const path =
    "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM15 5l4 4";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${path}" stroke="#fff" stroke-width="4"/>` +
    `<path d="${path}" stroke="${ink}" stroke-width="2"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 22, crosshair`;
}

/** A small highlighter for the pointer, its chisel tip filled with the colour it marks in. */
function highlighterCursor(mark: string): string {
  const body = "M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4";
  const tip = "M9 11l-6 6v3h9l3-3z";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${body}" stroke="#fff" stroke-width="4"/><path d="${tip}" stroke="#fff" stroke-width="4"/>` +
    `<path d="${tip}" fill="${mark}" stroke="#1d2925" stroke-width="1.75"/>` +
    `<path d="${body}" stroke="#1d2925" stroke-width="1.75"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 3 20, crosshair`;
}

function Swatches({
  value,
  onChange,
  inks = INKS,
  label = "Colour",
}: {
  value: string;
  onChange: (value: string) => void;
  inks?: { name: string; value: string }[];
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-6 gap-1">
      {inks.map((ink) => (
        <button
          key={ink.value}
          type="button"
          role="radio"
          aria-checked={value === ink.value}
          aria-label={ink.name}
          title={ink.name}
          onClick={() => onChange(ink.value)}
          className="flex size-8 cursor-pointer items-center justify-center rounded-full"
        >
          <span
            className={clsx("size-5 rounded-full transition-[scale] duration-150 ease-out", value === ink.value && "scale-110 ring-2 ring-offset-2 ring-ink-3")}
            style={{ background: ink.value }}
          />
        </button>
      ))}
    </div>
  );
}

function Sizes({
  label,
  sizes,
  value,
  onChange,
  dots,
  letters,
  bars,
}: {
  label: string;
  sizes: { name: string; value: number }[];
  value: number;
  onChange: (value: number) => void;
  dots?: boolean;
  letters?: boolean;
  /** Short flat bars, for the highlighter's widths. */
  bars?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {sizes.map((size, i) => (
        <button
          key={size.value}
          type="button"
          role="radio"
          aria-checked={value === size.value}
          aria-label={size.name}
          title={size.name}
          onClick={() => onChange(size.value)}
          className={clsx(
            "flex size-9 cursor-pointer items-center justify-center rounded-control transition-[scale] duration-150 ease-out active:scale-[0.95]",
            value === size.value ? "bg-sunken-2 text-ink ring-1 ring-ink/15 ring-inset" : "text-ink-2 hover:bg-sunken",
          )}
        >
          {dots ? (
            <span className="rounded-full bg-current" style={{ width: 4 + i * 5, height: 4 + i * 5 }} />
          ) : letters ? (
            <span className="font-semibold" style={{ fontSize: 11 + i * 4 }}>
              A
            </span>
          ) : bars ? (
            <span className="w-5 rounded-[2px] bg-current opacity-60" style={{ height: 3 + i * 4 }} />
          ) : null}
        </button>
      ))}
    </div>
  );
}

/** Writing on the board happens in a real text box laid exactly over where the text will be. */
function TextEditor({
  item,
  screen,
  zoom,
  font,
  onChange,
  onDone,
}: {
  item: TextItem;
  screen: Point;
  zoom: number;
  font: string;
  onChange: (text: string) => void;
  onDone: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  // Focus at once, so the first letters typed land in the text and not on a tool shortcut. The
  // pointer that opened this cannot steal focus back: the board cancels its default action.
  useLayoutEffect(() => {
    const area = ref.current;
    if (!area) return;
    area.focus({ preventScroll: true });
    area.setSelectionRange(area.value.length, area.value.length);
  }, []);
  const k = item.s * zoom;
  return (
    <textarea
      ref={ref}
      aria-label="Text on the board"
      value={item.text}
      spellCheck={false}
      wrap="off"
      onChange={(e) => onChange(e.target.value)}
      onBlur={onDone}
      onKeyDown={(e) => {
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
          e.preventDefault();
          onDone();
        }
      }}
      className="absolute z-10 resize-none overflow-hidden border-0 bg-transparent p-0 outline-1 outline-offset-4 outline-dashed outline-upcoming"
      style={{
        left: screen.x,
        top: screen.y,
        width: Math.max(item.w, item.size) * k + 4,
        height: item.h * k,
        transform: `translate(-50%, -50%) rotate(${item.r}rad)`,
        transformOrigin: "center",
        font: `${item.size * k}px/${1.25} ${font}`,
        color: item.color,
        whiteSpace: "pre",
        paddingLeft: k,
      }}
    />
  );
}

function RenameDialog({
  open,
  onOpenChange,
  name,
  onSave,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  name: string;
  onSave: (name: string) => void;
}) {
  const [value, setValue] = useState(name);
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Rename board">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const clean = value.trim().slice(0, 80);
          if (clean) onSave(clean);
        }}
      >
        <Field label="Name" htmlFor="board-name">
          <Input id="board-name" value={value} maxLength={80} onChange={(e) => setValue(e.target.value)} autoFocus required />
        </Field>
        <DialogActions>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit">Save</Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

/**
 * Puts the board into a student's materials, or a group's, where their pages show it: one PDF
 * with every page.
 */
function SendDialog({
  boardName,
  pageCount,
  onClose,
  pdf,
}: {
  boardName: string;
  pageCount: number;
  onClose: () => void;
  pdf: () => Promise<Blob>;
}) {
  const [students, setStudents] = useState<Student[] | null>(null);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  // "s:<id>" for a student, "g:<id>" for a group.
  const [to, setTo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    requireReadyTutor()
      .then((tutor) => Promise.all([listStudents(tutor.userId), listGroups(tutor.userId)]))
      .then(([list, groupList]) => {
        if (!live) return;
        setStudents(list);
        setGroups(groupList.map((g) => ({ id: g.id, name: g.name })));
        setTo((current) => current || (list[0] ? `s:${list[0].id}` : groupList[0] ? `g:${groupList[0].id}` : ""));
      })
      .catch(() => live && setError("Your students couldn't be loaded. Try again."));
    return () => {
      live = false;
    };
  }, []);

  const send = async () => {
    const [kind, id] = to.split(":");
    const name = kind === "g" ? groups.find((g) => g.id === id)?.name : students?.find((s) => s.id === id)?.name;
    if (!id || !name) return;
    const owner = kind === "g" ? { groupId: id } : { studentId: id };
    setError(null);
    setProgress(0);
    try {
      const blob = await pdf();
      const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(new Date());
      const fileName = `${boardName} ${day}.pdf`;
      const started = await startUpload({ ...owner, fileName, size: blob.size, contentType: "application/pdf" });
      if (!started.ok) throw new Error(started.error);
      await putWithProgress(started.data.url, new File([blob], fileName, { type: "application/pdf" }), started.data.contentType, setProgress);
      const finished = await finishUpload({ ...owner, key: started.data.key, fileName, contentType: started.data.contentType });
      if (!finished.ok) throw new Error(finished.error);
      const what = pageCount === 1 ? "Sent" : `Sent ${pageCount} pages`;
      toast.success(kind === "g" ? `${what} to the ${name} group's materials` : `${what} to ${name}'s materials`);
      onClose();
    } catch (e) {
      setProgress(null);
      setError(e instanceof Error && e.message ? e.message : "The board couldn't be sent. Try again.");
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && progress === null && onClose()}
      title="Send the board"
      description={
        pageCount === 1
          ? "It goes into their materials as a PDF, and shows on their page."
          : `It goes into their materials as one PDF of all ${pageCount} pages, and shows on their page.`
      }
    >
      <div className="flex flex-col gap-4">
        <FormError message={error} />
        {students && students.length === 0 && groups.length === 0 ? (
          <p className="text-ink-2">Add a student first, then send them the board.</p>
        ) : (
          <Field label="Send to" htmlFor="send-to">
            <Select id="send-to" value={to} disabled={!students} onChange={(e) => setTo(e.target.value)}>
              <optgroup label="Students">
                {(students ?? []).map((s) => (
                  <option key={s.id} value={`s:${s.id}`}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              {groups.length > 0 ? (
                <optgroup label="Groups: every student in it">
                  {groups.map((g) => (
                    <option key={g.id} value={`g:${g.id}`}>
                      {g.name}
                    </option>
                  ))}
                </optgroup>
              ) : null}
            </Select>
          </Field>
        )}
      </div>
      <DialogActions>
        <Button variant="secondary" onClick={onClose} disabled={progress !== null}>
          Cancel
        </Button>
        <Button onClick={send} loading={progress !== null} disabled={!to}>
          {progress !== null ? `Sending ${Math.round(progress * 100)}%` : "Send"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

