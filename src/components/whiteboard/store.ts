import type { Item } from "./geometry";

/**
 * Boards are kept in this browser (IndexedDB), so drawing never waits on the network and costs
 * the site nothing. Each board belongs to the tutor who made it: a second tutor signing in on the
 * same computer does not see it. To share a board with a student, it is sent to their materials
 * as a picture.
 */

export type Camera = { x: number; y: number; z: number };

export type Board = {
  id: string;
  owner: string;
  name: string;
  items: Item[];
  camera: Camera;
  updatedAt: number;
};

const DB = "tutorapp-whiteboard";
const BOARDS = "boards";
const IMAGES = "images";

let opened: Promise<IDBDatabase> | null = null;

function db(): Promise<IDBDatabase> {
  opened ??= new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(BOARDS)) {
        database.createObjectStore(BOARDS, { keyPath: "id" }).createIndex("owner", "owner");
      }
      if (!database.objectStoreNames.contains(IMAGES)) database.createObjectStore(IMAGES, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      opened = null;
      reject(request.error ?? new Error("This browser can't store whiteboards."));
    };
  });
  return opened;
}

function run<T>(store: string, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return db().then(
    (database) =>
      new Promise<T>((resolve, reject) => {
        const request = work(database.transaction(store, mode).objectStore(store));
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
  );
}

/** The tutor's boards, most recently changed first. */
export async function listBoards(owner: string): Promise<Board[]> {
  const boards = await run<Board[]>(BOARDS, "readonly", (s) => s.index("owner").getAll(owner));
  return boards.sort((a, b) => b.updatedAt - a.updatedAt);
}

export function saveBoard(board: Board): Promise<IDBValidKey> {
  return run(BOARDS, "readwrite", (s) => s.put(board));
}

/** Removes a board and the pictures that only it used. */
export async function deleteBoard(board: Board, others: Board[]): Promise<void> {
  await run(BOARDS, "readwrite", (s) => s.delete(board.id));
  const used = new Set(others.flatMap((b) => b.items.flatMap((i) => (i.kind === "image" ? [i.imageId] : []))));
  for (const item of board.items) {
    if (item.kind === "image" && !used.has(item.imageId)) {
      await run(IMAGES, "readwrite", (s) => s.delete(item.imageId)).catch(() => undefined);
    }
  }
}

export function saveImage(id: string, blob: Blob): Promise<IDBValidKey> {
  return run(IMAGES, "readwrite", (s) => s.put({ id, blob }));
}

export async function loadImage(id: string): Promise<Blob | null> {
  const row = await run<{ id: string; blob: Blob } | undefined>(IMAGES, "readonly", (s) => s.get(id));
  return row?.blob ?? null;
}
