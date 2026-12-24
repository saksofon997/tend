import type { Locale } from "@/lib/i18n/dictionaries";
import type { ReminderEmphasis, TendItemType, TendStatus } from "@tend/domain";

export interface ReminderCopyInput {
  name: string;
  type: TendItemType;
  status: TendStatus;
  daysSinceLastTended: number | null;
  emphasis: ReminderEmphasis;
}

export function buildReminderCopy(reminder: ReminderCopyInput, locale: Locale = "en"): string {
  if (locale === "sr") {
    if (reminder.type === "must" && reminder.status === "needs_attention") {
      return `${reminder.name} je označeno kao must i traži pažnju.`;
    }

    const days = reminder.daysSinceLastTended;

    if (days === null) {
      return `${reminder.name} još nije tendovano.`;
    }

    if (days === 0) {
      return `${reminder.name} je tendovano danas, ali i dalje može da traži pažnju.`;
    }

    if (days === 1) {
      return `${reminder.name} je poslednji put tendovano juče.`;
    }

    return `${reminder.name} je poslednji put tendovano pre ${days} dana.`;
  }

  if (reminder.type === "must" && reminder.status === "needs_attention") {
    return `${reminder.name} is marked as a must and needs attention.`;
  }

  const days = reminder.daysSinceLastTended;

  if (days === null) {
    return `${reminder.name} has never been tended.`;
  }

  if (days === 0) {
    return `${reminder.name} was tended today, but could still use attention.`;
  }

  if (days === 1) {
    return `${reminder.name} was last tended yesterday.`;
  }

  return `${reminder.name} was last tended ${days} days ago.`;
}
