export type ActionResult<T = void> = { ok: true; data: T } | { ok: false; error: string };

export const ok = <T>(data: T): ActionResult<T> => ({ ok: true, data });
export const done = (): ActionResult<void> => ({ ok: true, data: undefined });
export const fail = (error: string): ActionResult<never> => ({ ok: false, error });
