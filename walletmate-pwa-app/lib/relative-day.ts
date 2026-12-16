/**
 * Spoken-style label for a day near today: "hôm qua", "thứ 3 tuần trước",
 * "Last Tue". Weeks start on Monday, as in Vietnam. Dates outside last,
 * this and next week fall back to the date itself (dd/MM, plus the year
 * when it is not this year).
 */

type Language = "vi" | "en";

const VI_DAYS = [
  "chủ nhật",
  "thứ 2",
  "thứ 3",
  "thứ 4",
  "thứ 5",
  "thứ 6",
  "thứ 7",
];
const EN_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 86_400_000;

/** Days since 1970-01-01 for a YYYY-MM-DD string, or null if malformed. */
function dayNumber(iso: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(ms) ? null : Math.round(ms / DAY_MS);
}

/** Monday-based weekday: 0 = Monday … 6 = Sunday. */
function mondayIndex(day: number): number {
  // 1970-01-01 was a Thursday (index 3).
  return (((day + 3) % 7) + 7) % 7;
}

export function relativeDay(
  iso: string,
  today: string,
  language: Language,
): string {
  const day = dayNumber(iso);
  const now = dayNumber(today);
  if (day === null || now === null) return iso;

  const diff = day - now;
  const vi = language === "vi";
  if (diff === 0) return vi ? "hôm nay" : "Today";
  if (diff === -1) return vi ? "hôm qua" : "Yesterday";
  if (diff === 1) return vi ? "ngày mai" : "Tomorrow";

  // Whole weeks between the Mondays of the two dates.
  const weeks = (day - mondayIndex(day) - (now - mondayIndex(now))) / 7;
  const sundayFirst = (mondayIndex(day) + 1) % 7;
  if (weeks >= -1 && weeks <= 1) {
    if (vi) {
      const suffix = ["tuần trước", "tuần này", "tuần sau"][weeks + 1];
      return `${VI_DAYS[sundayFirst]} ${suffix}`;
    }
    const prefix = ["Last", "This", "Next"][weeks + 1];
    return `${prefix} ${EN_DAYS[sundayFirst]}`;
  }

  const [year, month, date] = iso.split("-");
  const sameYear = year === today.slice(0, 4);
  return sameYear ? `${date}/${month}` : `${date}/${month}/${year}`;
}
