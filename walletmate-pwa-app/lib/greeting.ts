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
// Keep these short: the greeting is one line of wide dot-matrix type.
const LINES: Record<Language, Record<DayPeriod, string[]>> = {
  vi: {
    morning: [
      "Chào sáng, {name}!",
      "Ví ổn chứ, {name}?",
      "Cà phê chưa, {name}?",
      "Ngày mới vui nha!",
    ],
    noon: [
      "Ăn trưa chưa, {name}?",
      "Nghỉ trưa đi {name}!",
      "Chào trưa, {name}!",
    ],
    afternoon: [
      "Chào chiều, {name}!",
      "Trà sữa không {name}?",
      "Cố lên {name}!",
      "Ví còn khoẻ chứ?",
    ],
    evening: [
      "Chào tối, {name}!",
      "Tổng kết chứ {name}?",
      "Nghỉ ngơi đi {name}!",
    ],
    night: [
      "Ngủ sớm nha {name}!",
      "Chào cú đêm {name}!",
      "Đừng chốt đơn nha!",
      "Ngủ ngon nha {name}!",
    ],
  },
  en: {
    morning: [
      "Good morning, {name}!",
      "Rise and shine, {name}!",
      "Coffee first, {name}?",
      "A fresh page!",
    ],
    noon: ["Lunch time, {name}!", "Take a break, {name}!", "Hi there, {name}!"],
    afternoon: [
      "Good afternoon, {name}!",
      "Boba time, {name}?",
      "Keep going, {name}!",
      "Wallet ok?",
    ],
    evening: [
      "Good evening, {name}!",
      "Wrap up, {name}?",
      "Home yet, {name}?",
      "Nice work, {name}!",
    ],
    night: [
      "Go to sleep, {name}!",
      "Hey, night owl!",
      "No late shopping!",
      "Sweet dreams, {name}!",
    ],
  },
};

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
