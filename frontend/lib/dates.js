// Everything here uses Kigali time (UTC+2, no daylight saving).

const KIGALI = "Africa/Kigali";
const KIGALI_OFFSET_MS = 2 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The next days, starting with today in Kigali. Call it inside an effect.
export function nextDays(count = 14) {
  const nowKigali = new Date(Date.now() + KIGALI_OFFSET_MS);
  const start = Date.UTC(
    nowKigali.getUTCFullYear(),
    nowKigali.getUTCMonth(),
    nowKigali.getUTCDate()
  );
  const weekday = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  });
  const month = new Intl.DateTimeFormat("en-GB", {
    month: "short",
    timeZone: "UTC",
  });

  return Array.from({ length: count }, (_, i) => {
    const d = new Date(start + i * DAY_MS);
    return {
      value: d.toISOString().slice(0, 10),
      weekday: weekday.format(d),
      day: d.getUTCDate(),
      month: month.format(d),
    };
  });
}

// "2026-11-27" becomes "Friday 27 November 2026"
export function formatLongDate(isoDate) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

// Turns a moment from the API (UTC) into Kigali date and time parts.
export function formatKigaliDateTime(iso) {
  const d = new Date(iso);
  const part = (options) =>
    new Intl.DateTimeFormat("en-GB", { timeZone: KIGALI, ...options }).format(d);

  return {
    date: part({
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }),
    time: part({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    day: part({ day: "numeric" }),
    month: part({ month: "short" }),
  };
}
