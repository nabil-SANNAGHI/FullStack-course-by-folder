// file: examples/3.9/exercises/ex-locale.mts
// Starter for the exercise "Independent: the best language" (Section 3.9.13).
export const LOCALES = ["en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

// "ja-JP,ja;q=0.9,en;q=0.8" -> "ja". Starter: only the first tag, exactly as written.
function fromAcceptLanguage(header: string | null): Locale {
  const first = (header ?? "").split(",")[0]?.trim() ?? "";
  return isLocale(first) ? first : "en";
}

// A valid `locale` cookie wins, then Accept-Language, then English.
export function pickLocale(cookie: string | undefined, header: string | null): Locale {
  if (cookie !== undefined && isLocale(cookie)) return cookie;
  return fromAcceptLanguage(header);
}
