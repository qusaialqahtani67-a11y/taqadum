import "server-only";
import type { Locale } from "@/lib/i18n/config";

const dictionaries = {
  ar: () => import("@/messages/ar.json").then((m) => m.default),
  en: () => import("@/messages/en.json").then((m) => m.default),
};

export type Dictionary = Awaited<ReturnType<(typeof dictionaries)["en"]>>;

export function getDictionary(locale: Locale): Promise<Dictionary> {
  return dictionaries[locale]();
}
