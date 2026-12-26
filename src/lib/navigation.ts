/**
 * Full page loads, used after the session cookies change so every server
 * layout sees the new session (a client-side route change wouldn't).
 * Kept in one place so tests can replace them.
 */
export function loadPage(href: string): void {
  window.location.assign(href);
}

export function reloadPage(): void {
  window.location.reload();
}
