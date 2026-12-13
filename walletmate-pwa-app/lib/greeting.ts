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
const LINES: Record<Language, Record<DayPeriod, string[]>> = {
  vi: {
    morning: [
      "Chào buổi sáng, {name}!",
      "Sáng nay ví vẫn ổn chứ, {name}?",
      "Dậy rồi à {name}, cà phê chưa?",
      "Một ngày mới, một trang chi tiêu mới!",
      "Sáng tốt lành nha {name}!",
    ],
    noon: [
      "Trưa rồi, ăn gì chưa {name}?",
      "Bữa trưa nay bao nhiêu đây {name}?",
      "Nghỉ trưa xíu đi {name}!",
      "Chào buổi trưa, {name}!",
    ],
    afternoon: [
      "Chào buổi chiều, {name}!",
      "Chiều rồi, trà sữa không {name}?",
      "Cố lên {name}, sắp hết ngày rồi!",
      "Chiều nay ví còn khoẻ chứ?",
    ],
    evening: [
      "Chào buổi tối, {name}!",
      "Tối nay tổng kết chi tiêu nhé {name}?",
      "Về nhà chưa {name}? Nghỉ ngơi thôi!",
      "Một ngày vất vả rồi, {name}!",
    ],
    night: [
      "Khuya rồi đó {name}, ngủ sớm nha!",
      "Cú đêm {name} chào bạn!",
      "Đêm nay đừng chốt đơn nha {name}!",
      "Ngủ ngon nha {name}!",
    ],
  },
  en: {
    morning: [
      "Good morning, {name}!",
      "Rise and shine, {name}!",
      "Coffee first, budget second, {name}?",
      "A fresh day, a fresh page!",
      "Morning, {name}! Let's make it count.",
    ],
    noon: [
      "Lunch time, {name}!",
      "What's on the lunch menu, {name}?",
      "Take a little break, {name}!",
      "Good noon, {name}!",
    ],
    afternoon: [
      "Good afternoon, {name}!",
      "Bubble tea o'clock, {name}?",
      "Almost there, {name}, keep going!",
      "How's the wallet this afternoon?",
    ],
    evening: [
      "Good evening, {name}!",
      "Time to wrap up the day, {name}?",
      "Home yet, {name}? Time to relax!",
      "Long day, {name}. You did great!",
    ],
    night: [
      "It's late, {name}. Get some sleep!",
      "Hello there, night owl {name}!",
      "No midnight shopping, {name}!",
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
