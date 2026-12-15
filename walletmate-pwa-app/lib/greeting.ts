import type { Language } from "@/lib/i18n/translations";

export type DayPeriod = "morning" | "noon" | "afternoon" | "evening" | "night";

export function dayPeriod(hour: number): DayPeriod {
  if (hour >= 5 && hour < 11) return "morning";
  if (hour >= 11 && hour < 13) return "noon";
  if (hour >= 13 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 22) return "evening";
  return "night";
}

/** `{name}` is replaced with the user's name (or dropped when unknown). */
// Keep these short: the greeting is one line of big dot-matrix type. The
// greeting shrinks to fit when a name makes a line long, but a short base keeps
// the type large for most names.
const LINES: Record<Language, Record<DayPeriod, string[]>> = {
  vi: {
    morning: ["Chào {name}!", "Cà phê chưa?", "Ngày mới nha!", "Sáng vui nha!"],
    noon: ["Ăn trưa chưa?", "Nghỉ tí nha!", "Chào {name}!"],
    afternoon: [
      "Chào {name}!",
      "Trà sữa hông?",
      "Cố lên {name}!",
      "Ví ổn chứ?",
    ],
    evening: [
      "Chào {name}!",
      "Tổng kết nha?",
      "Nghỉ đi {name}!",
      "Hôm nay ổn?",
    ],
    night: ["Ngủ sớm nha!", "Cú đêm ơi!", "Đừng chốt đơn!", "Ngủ ngon nha!"],
  },
  en: {
    morning: [
      "Morning, {name}!",
      "Rise & shine!",
      "Coffee time?",
      "Fresh page!",
    ],
    noon: ["Lunch time!", "Break time?", "Hi, {name}!"],
    afternoon: ["Hey {name}!", "Boba time?", "Keep going!", "Wallet ok?"],
    evening: ["Hi, {name}!", "Wrap up?", "Nice work!", "Home yet?"],
    night: ["Sleep tight!", "Night owl!", "No late buys!", "Sweet dreams!"],
  },
};

/**
 * The part of a name to greet with: the given name, which is last in
 * Vietnamese names and first in English ones. A single word stays as is.
 */
export function shortName(name: string | null | undefined, language: Language) {
  const words = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (words.length === 0) return null;
  return language === "vi" ? words[words.length - 1] : words[0];
}

/** Characters in a greeting, counting a letter with accents as one. */
export function lineLength(line: string) {
  return [...line.normalize("NFC")].length;
}

export function fillName(line: string, name?: string | null) {
  const clean = name?.trim();
  if (clean) return line.replace("{name}", clean);
  // Drop the name and the separator around it.
  return line
    .replace(/,?\s*\{name\}/, "")
    .replace(/\{name\}\s*/, "")
    .replace(/\s+([!?.])/g, "$1");
}

export function pickGreeting(
  period: DayPeriod,
  language: Language,
  random: () => number = Math.random,
) {
  const lines = LINES[language][period];
  return { line: lines[Math.floor(random() * lines.length)] };
}
