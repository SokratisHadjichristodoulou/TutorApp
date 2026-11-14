/**
 * The two things a page used to ask the server for, now done in the browser:
 * `refresh()` re-reads the data of the page on screen, `redirect()` goes to another page.
 */

const listeners = new Set<() => void>();

/** Called after every change, and once a minute by pages that show a countdown. */
export function refresh(): void {
  for (const listener of [...listeners]) listener();
}

export function onRefresh(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Leaves for another page and never comes back: `return redirect("/today")`. The promise stays
 * pending on purpose, so the button that started it keeps its busy state until the page changes.
 *
 * This loads the new page as a document instead of going through the app's router: the router
 * would wait for the action that called this to finish, and it never does. Pages are static
 * files, so this is quick, and it only happens on sign-in, sign-out and a few rare moments.
 */
export function redirect(path: string): Promise<never> {
  window.location.replace(path);
  return new Promise<never>(() => {});
}
