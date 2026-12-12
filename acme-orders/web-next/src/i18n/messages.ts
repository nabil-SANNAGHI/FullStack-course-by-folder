import en from "./en.json";
import ja from "./ja.json";

export const LOCALES = ["en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];
export type MessageKey = keyof typeof en;

const catalogues: Record<Locale, Partial<Record<MessageKey, string>>> = { en, ja };

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

// The catalogue of `locale`, then English, then the key itself.
export function t(locale: Locale, key: MessageKey): string {
  return catalogues[locale][key] ?? en[key] ?? key;
}

// "ja-JP,ja;q=0.9,en;q=0.8" -> "ja"; the highest q that names a known language.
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
