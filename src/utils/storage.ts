import {
  ChatMessage,
  CoachVoiceSettings,
  DailyProgress,
  LongevityPlan,
  UserProfile,
} from '../types';

const KEYS = {
  PROFILE: 'livelonger_user_profile_v1',
  PLAN: 'livelonger_current_plan_v1',
  PROGRESS_MAP: 'livelonger_daily_progress_v1',
  CHAT_HISTORY: 'livelonger_chat_history_v1',
  VOICE_SETTINGS: 'livelonger_voice_settings_v1',
};

export function getTodayKey(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function loadUserProfile(): UserProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.PROFILE);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

export function saveUserProfile(profile: UserProfile): void {
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
}

export function loadLongevityPlan(): LongevityPlan | null {
  try {
    const raw = localStorage.getItem(KEYS.PLAN);
    return raw ? (JSON.parse(raw) as LongevityPlan) : null;
  } catch {
    return null;
  }
}

export function saveLongevityPlan(plan: LongevityPlan): void {
  localStorage.setItem(KEYS.PLAN, JSON.stringify(plan));
}

export function loadAllProgress(): Record<string, DailyProgress> {
  try {
    const raw = localStorage.getItem(KEYS.PROGRESS_MAP);
    return raw ? (JSON.parse(raw) as Record<string, DailyProgress>) : {};
  } catch {
    return {};
  }
}

export function loadTodayProgress(): DailyProgress {
  const today = getTodayKey();
  const all = loadAllProgress();
  return (
    all[today] || {
      date: today,
      completedScheduleIds: [],
      completedExerciseIds: [],
      waterGlasses: 0,
      notes: '',
    }
  );
}

export function saveTodayProgress(progress: DailyProgress): void {
  const all = loadAllProgress();
  all[progress.date] = progress;
  localStorage.setItem(KEYS.PROGRESS_MAP, JSON.stringify(all));
}

export function calculateStreakDays(): number {
  const all = loadAllProgress();
  let streak = 0;
  const cursor = new Date();

  for (let i = 0; i < 365; i++) {
    const yyyy = cursor.getFullYear();
    const mm = String(cursor.getMonth() + 1).padStart(2, '0');
    const dd = String(cursor.getDate()).padStart(2, '0');
    const key = `${yyyy}-${mm}-${dd}`;
    const entry = all[key];
    const hasActivity =
      entry &&
      (entry.completedScheduleIds.length > 0 ||
        entry.completedExerciseIds.length > 0 ||
        entry.waterGlasses >= 4);

    if (hasActivity) {
      streak++;
    } else if (i > 0) {
      break;
    }
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function loadChatHistory(): ChatMessage[] {
  try {
    const raw = localStorage.getItem(KEYS.CHAT_HISTORY);
    return raw ? (JSON.parse(raw) as ChatMessage[]) : [];
  } catch {
    return [];
  }
}

export function saveChatHistory(messages: ChatMessage[]): void {
  localStorage.setItem(KEYS.CHAT_HISTORY, JSON.stringify(messages.slice(-40)));
}

export function clearAllLocalData(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
}

export const DEFAULT_VOICE_SETTINGS: CoachVoiceSettings = {
  voiceEnabled: true,
  reminderIntervalMinutes: 30,
  autoCheckInOnLoad: true,
  preferredVoiceURI: '',
  speechRate: 1.0,
  browserNotificationsEnabled: false,
};

export function loadVoiceSettings(): CoachVoiceSettings {
  try {
    const raw = localStorage.getItem(KEYS.VOICE_SETTINGS);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    return { ...DEFAULT_VOICE_SETTINGS, ...(JSON.parse(raw) as Partial<CoachVoiceSettings>) };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

export function saveVoiceSettings(settings: CoachVoiceSettings): void {
  localStorage.setItem(KEYS.VOICE_SETTINGS, JSON.stringify(settings));
}

