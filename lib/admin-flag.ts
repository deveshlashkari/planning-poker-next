/**
 * Client-side hint that this browser has logged in to /godmode.
 *
 * It is NOT a credential: the real check is the httpOnly admin cookie on the
 * server. The flag only lets regular users skip any admin-related network
 * requests, so nothing about the feature shows up in their devtools.
 */
const KEY = "pp_admin";

export function setAdminFlag(on: boolean) {
  if (typeof window === "undefined") return;
  try {
    if (on) window.localStorage.setItem(KEY, "1");
    else window.localStorage.removeItem(KEY);
  } catch {
    // storage unavailable
  }
}

export function hasAdminFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}
