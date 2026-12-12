// file: examples/3.9/i18n-app/src/i18n/dictionaries.ts
import { lang } from "next/root-params";
import { notFound } from "next/navigation";

const dictionaries = {
  en: () => import("./en.json").then((module) => module.default),
  ja: () => import("./ja.json").then((module) => module.default),
};

export type Locale = keyof typeof dictionaries;

export const hasLocale = (value: string): value is Locale => value in dictionaries;

export const getDictionary = async () => {
  const locale = await lang();
  if (!hasLocale(locale)) notFound();
  return dictionaries[locale]();
};
