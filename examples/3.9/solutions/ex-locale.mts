// file: examples/3.9/solutions/ex-locale.mts
// Solution of the exercise "Independent: the best language" (Section 3.9.13).
export const LOCALES = ["en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

// "ja-JP,ja;q=0.9,en;q=0.8" -> "ja". The highest q that names a known language.
function fromAcceptLanguage(header: string | null): Locale {
  const ranked = (header ?? "")
    .split(",")
    .map((part, index) => {
      const [tag = "", ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      const language = tag.trim().toLowerCase().split("-")[0] ?? "";
      return { language, q: Number(q?.slice(2) ?? 1), index };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q || a.index - b.index);
  return ranked.map((entry) => entry.language).find(isLocale) ?? "en";
}

// A valid `locale` cookie wins, then Accept-Language, then English.
export function pickLocale(cookie: string | undefined, header: string | null): Locale {
  if (cookie !== undefined && isLocale(cookie)) return cookie;
  return fromAcceptLanguage(header);
}
