import { DailyProgress, DailyScheduleItem, LongevityPlan, UserProfile } from '../types';

export type TaskClockStatus = 'completed' | 'overdue' | 'due-now' | 'upcoming';

export interface EvaluatedScheduleItem {
  item: DailyScheduleItem;
  scheduledMinutes: number;
  status: TaskClockStatus;
  minutesDelta: number; // positive = in future, negative = in past
}

export interface ScheduleTimeEvaluation {
  nowMinutes: number;
  currentTimeLabel: string;
  greetingPeriod: 'Morning' | 'Afternoon' | 'Evening' | 'Night';
  evaluatedItems: EvaluatedScheduleItem[];
  overdueItems: EvaluatedScheduleItem[];
  dueNowItems: EvaluatedScheduleItem[];
  upcomingNext: EvaluatedScheduleItem | null;
  completedItems: EvaluatedScheduleItem[];
  expectedWaterByNow: number;
}

const PERIOD_FALLBACK_MINUTES: Record<DailyScheduleItem['period'], number> = {
  Morning: 7 * 60 + 30,
  'Mid-Morning': 10 * 60 + 30,
  Afternoon: 13 * 60 + 30,
  Evening: 18 * 60,
  Night: 21 * 60 + 30,
};

export function parseTimeToMinutes(
  timeStr: string,
  fallbackPeriod: DailyScheduleItem['period'] = 'Morning'
): number {
  if (!timeStr) return PERIOD_FALLBACK_MINUTES[fallbackPeriod];

  // Take the start time if a range like "07:00 AM - 07:30 AM" or "7:00-7:30 AM" is given
  const cleaned = timeStr.trim();

  // Match 12-hour format e.g. "07:30 AM", "7 AM", "12:15 pm", or start of range "7:00 - 7:30 AM"
  const ampmMatch = cleaned.match(/(\d{1,2})(?::(\d{2}))?\s*(?:-[^a-zA-Z]*)?(AM|PM|am|pm)/);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const mins = ampmMatch[2] ? parseInt(ampmMatch[2], 10) : 0;
    const meridiem = ampmMatch[3].toUpperCase();
    if (meridiem === 'PM' && hours < 12) hours += 12;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    return Math.min(1439, Math.max(0, hours * 60 + mins));
  }

  // Match 24-hour format e.g. "14:30" or "07:00"
  const h24Match = cleaned.match(/(\d{1,2}):(\d{2})/);
  if (h24Match) {
    const hours = parseInt(h24Match[1], 10);
    const mins = parseInt(h24Match[2], 10);
    if (hours >= 0 && hours < 24 && mins >= 0 && mins < 60) {
      return hours * 60 + mins;
    }
  }

  return PERIOD_FALLBACK_MINUTES[fallbackPeriod];
}

export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

export function formatRelativeMinutes(minutesDelta: number): string {
  const abs = Math.abs(minutesDelta);
  if (abs < 5) return 'Right now';
  if (abs < 60) {
    return minutesDelta < 0 ? `${abs}m ago` : `in ${abs}m`;
  }
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  const chunk = m > 0 ? `${h}h ${m}m` : `${h}h`;
  return minutesDelta < 0 ? `${chunk} ago` : `in ${chunk}`;
}

export function evaluateScheduleAtTime(
  plan: LongevityPlan,
  progress: DailyProgress,
  now: Date = new Date()
): ScheduleTimeEvaluation {
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const hour = now.getHours();

  const greetingPeriod: ScheduleTimeEvaluation['greetingPeriod'] =
    hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 21 ? 'Evening' : 'Night';

  const evaluatedItems: EvaluatedScheduleItem[] = plan.dailySchedule
    .map((item) => {
      const scheduledMinutes = parseTimeToMinutes(item.timeOfDay, item.period);
      const minutesDelta = scheduledMinutes - nowMinutes;
      const isCompleted = progress.completedScheduleIds.includes(item.id);

      let status: TaskClockStatus;
      if (isCompleted) {
        status = 'completed';
      } else if (minutesDelta >= -25 && minutesDelta <= 30) {
        // Within 25 mins past to 30 mins ahead = active current window!
        status = 'due-now';
      } else if (minutesDelta < -25) {
        status = 'overdue';
      } else {
        status = 'upcoming';
      }

      return {
        item,
        scheduledMinutes,
        status,
        minutesDelta,
      };
    })
    .sort((a, b) => a.scheduledMinutes - b.scheduledMinutes);

  const overdueItems = evaluatedItems.filter((x) => x.status === 'overdue');
  const dueNowItems = evaluatedItems.filter((x) => x.status === 'due-now');
  const completedItems = evaluatedItems.filter((x) => x.status === 'completed');
  const upcomingItems = evaluatedItems.filter((x) => x.status === 'upcoming');

  // Expected hydration pace between 7:00 AM (420m) and 9:00 PM (1260m) = 8 glasses across 840 mins
  let expectedWaterByNow = 0;
  if (nowMinutes >= 420) {
    expectedWaterByNow = Math.min(8, Math.max(1, Math.round(((nowMinutes - 420) / 840) * 8)));
  }

  return {
    nowMinutes,
    currentTimeLabel: formatTimeLabel(now),
    greetingPeriod,
    evaluatedItems,
    overdueItems,
    dueNowItems,
    upcomingNext: upcomingItems[0] || null,
    completedItems,
    expectedWaterByNow,
  };
}

export function buildLocalFallbackSpeech(
  profile: UserProfile,
  evaluation: ScheduleTimeEvaluation,
  progress: DailyProgress
): string {
  const greeting =
    evaluation.greetingPeriod === 'Night'
      ? `Good evening, ${profile.name}.`
      : `Good ${evaluation.greetingPeriod.toLowerCase()}, ${profile.name}.`;

  const parts: string[] = [`${greeting} It is currently ${evaluation.currentTimeLabel}.`];

  if (evaluation.overdueItems.length === 0 && evaluation.dueNowItems.length === 0) {
    if (evaluation.completedItems.length > 0) {
      parts.push(
        `Fantastic consistency! You have completed all ${evaluation.completedItems.length} scheduled tasks up to this hour.`
      );
    }
    if (evaluation.upcomingNext) {
      parts.push(
        `Your next task is ${evaluation.upcomingNext.item.title} at ${evaluation.upcomingNext.item.timeOfDay}.`
      );
    }
  } else {
    if (evaluation.dueNowItems.length > 0) {
      const current = evaluation.dueNowItems[0].item;
      parts.push(
        `Right now on your schedule is ${current.title} (${current.timeOfDay}). ${current.whyItMattersForYou}`
      );
    }

    if (evaluation.overdueItems.length > 0) {
      const missedNames = evaluation.overdueItems
        .slice(-2)
        .map((x) => `${x.item.title} from ${x.item.timeOfDay}`)
        .join(' and ');
      parts.push(
        `I also noticed ${
          evaluation.overdueItems.length === 1
            ? 'one earlier task is still unchecked'
            : `${evaluation.overdueItems.length} earlier tasks are still unchecked`
        }, including ${missedNames}. Let me know if you already completed them so I can check them off, or try to fit them in soon!`
      );
    }
  }

  if (progress.waterGlasses < evaluation.expectedWaterByNow) {
    parts.push(
      `Also, grab a glass of water — you are at ${progress.waterGlasses} glasses so far, and aiming for ${evaluation.expectedWaterByNow} by this time keeps your joints hydrated.`
    );
  }

  return parts.join(' ');
}
