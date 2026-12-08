// dateFormats.json is a verbatim copy of @refrens/fence/businesses/dateFormats.json.
// ceres has no @refrens dependencies, so it is vendored the way batchColumns.json is.
// It is a second copy: when fence adds or renames a format, update this file too.
import dateFormats from "./dateFormats.json";

// Exported so the tests can prove it matches every token the fence formats use: a token
// this misses is printed as a literal, so "DD.MM.YYYY" would render "DD.12.2026".
export const TOKEN = /YYYY|YY|MMM|MM|DD/g;
const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/**
 * A business's stored format key as a moment format string, or undefined when it has
 * chosen none (or the key is unknown).
 * @param key
 */
export const resolveBusinessDateFormat = (key?: unknown): string | undefined =>
  dateFormats.find((entry) => entry.key === key)?.moment;

/* The fence list holds moment spellings. ceres has no date library, so the five tokens the
   fifteen formats use are rendered from Intl parts and everything else is a literal. */
/**
 *
 * @param d
 * @param format
 * @param timeZone
 */
export const renderBusinessDate = (
  d: Date,
  format: string,
  timeZone?: string
): string => {
  const parts = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  }).formatToParts(d);
  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return format.replace(TOKEN, (token) => {
    if (token === "YYYY") return get("year");
    if (token === "YY") return get("year").slice(-2);
    if (token === "MMM") return MONTHS_SHORT[Number(get("month")) - 1] ?? "";
    if (token === "MM") return get("month");
    return get("day");
  });
};

/* The owning business's moment format string, or undefined when it has chosen none.
   Read from `window.ceresBusinessDateFormat`, which main/index.ts sets from the
   FLATTENED payload. Never read it off `window.ceresInvoiceData`: that global holds the
   MAPPED payload, and a mapper may nest `owner` or drop it. Read per call, not at module
   load, so a value set after first use is still seen. */
/**
 *
 */
export const currentBusinessDateFormat = (): string | undefined =>
  typeof window === "undefined"
    ? undefined
    : (window as any).ceresBusinessDateFormat;
