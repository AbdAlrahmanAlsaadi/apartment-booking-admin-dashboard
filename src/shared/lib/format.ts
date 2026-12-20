let locale = "ar-SY";
let lang: "ar" | "en" = "ar";

/** Called by LanguageProvider so numbers/dates follow the UI language. */
export function setFormatLocale(next: "ar" | "en") {
  lang = next;
  locale = next === "ar" ? "ar-SY" : "en-US";
}

export const fmtNum = (n: number) => new Intl.NumberFormat(locale).format(n);
export const fmtMoney = (n: number, currency = "SYP") =>
  `${new Intl.NumberFormat(locale).format(n)} ${currency === "SYP" ? (lang === "ar" ? "ل.س" : "SYP") : currency}`;
export const fmtDate = (iso: string) =>
  new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" }).format(new Date(iso));
export const fmtDateTime = (iso: string) =>
  new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((s) => s[0]).join("");
