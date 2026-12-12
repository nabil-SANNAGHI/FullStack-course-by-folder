// file: examples/3.8/proxy-app/src/auth/rules.ts
export const SIGN_IN = "/sign-in";

export type Decision = { action: "allow" } | { action: "redirect"; to: string };

export function isProtected(pathname: string): boolean {
  return pathname === "/backoffice" || pathname.startsWith("/backoffice/");
}

// Optimistic: only "is something that looks like a token here?"; no lookup.
export function isWellFormed(token: string | undefined): boolean {
  return token !== undefined && /^[\w-]{1,64}$/.test(token);
}

export function decide(
  pathname: string,
  token: string | undefined,
  guarded: (path: string) => boolean = isProtected,
): Decision {
  if (pathname === SIGN_IN) return { action: "allow" };
  if (guarded(pathname) && !isWellFormed(token)) {
    return { action: "redirect", to: SIGN_IN };
  }
  return { action: "allow" };
}
