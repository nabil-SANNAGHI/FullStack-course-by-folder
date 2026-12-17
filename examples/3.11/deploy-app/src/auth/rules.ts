export const SIGN_IN = "/sign-in";

const PREFIXES = ["/backoffice", "/staff"];
const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);
const NAME = /^[a-z][a-z0-9-]{0,30}$/;

// A prefix and anything below it; "/staffer" is not under "/staff".
export function isProtected(pathname: string): boolean {
  return PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

// Optimistic (Section 3.8.8): is there something shaped like a token? No lookup.
export function isWellFormed(token: string | undefined): boolean {
  return token !== undefined && /^[\w-]{1,64}$/.test(token);
}

// The tenant cookie, or "public" when it is missing or not a plain name.
export function resolveTenant(cookieValue: string | undefined): string {
  return cookieValue !== undefined && NAME.test(cookieValue) ? cookieValue : "public";
}

// Fail fast: a write to /api/orders without a key is refused before the handler runs.
export function rejectsWrite(method: string, pathname: string, hasKey: boolean): boolean {
  const orders = pathname === "/api/orders" || pathname.startsWith("/api/orders/");
  return orders && WRITES.has(method) && !hasKey;
}
