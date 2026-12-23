import { ChatMessage, DailyProgress, LongevityPlan, UserProfile } from '../types';
import { resolveCatalogVideo } from '../data/exerciseCatalog';
import { ScheduleTimeEvaluation } from '../utils/timeCoach';

export async function generatePersonalizedLongevityPlan(
  profile: UserProfile
): Promise<LongevityPlan> {
  const res = await fetch('/api/generate-plan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ profile }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      data?.error || 'Could not generate your plan right now. Please try again in a moment.'
    );
  }

  const parsed = data as Omit<LongevityPlan, 'generatedAt' | 'profileSnapshot'>;

  const hydratedExercises = (parsed.exercises || []).map((ex, idx) => {
    const matched = resolveCatalogVideo(ex.catalogExerciseId, ex.name);
    return {
      ...ex,
      id: ex.id || `ex-${idx + 1}`,
      youtubeVideoId: matched?.videoId,
    };
  });

  return {
    ...parsed,
    exercises: hydratedExercises,
    generatedAt: new Date().toISOString(),
    profileSnapshot: profile,
  };
}

export async function askLongevityCoach(
  profile: UserProfile,
  plan: LongevityPlan,
  history: ChatMessage[],
  userQuestion: string
): Promise<string> {
  const res = await fetch('/api/ask-coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profile,
      planHeadline: plan.ageStageHeadline,
      history,
      userQuestion,
    }),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(
      data?.error || 'Could not reach the AI Longevity Coach right now. Please try again.'
    );
  }

  return data?.reply || 'I could not generate a reply right now. Please try asking again.';
}

export interface LiveCoachCheckInResult {
  spokenMessage: string;
  completedTaskIdsToMark: string[];
  waterGlassesToAdd: number;
}

export async function fetchLiveCoachCheckIn(params: {
  profile: UserProfile;
  evaluation: ScheduleTimeEvaluation;
  progress: DailyProgress;
  triggerReason: 'scheduled-reminder' | 'exact-task-time' | 'manual-checkin' | 'user-voice-reply';
  userVoiceReply?: string;
}): Promise<LiveCoachCheckInResult> {
  const { profile, evaluation, progress, triggerReason, userVoiceReply } = params;

  const scheduleSnapshot = evaluation.evaluatedItems.map((ev) => ({
    id: ev.item.id,
    timeOfDay: ev.item.timeOfDay,
    title: ev.item.title,
    category: ev.item.category,
    status: ev.status,
    whyItMattersForYou: ev.item.whyItMattersForYou,
  }));

  const res = await fetch('/api/coach-checkin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profile,
      currentTimeLabel: evaluation.currentTimeLabel,
      greetingPeriod: evaluation.greetingPeriod,
      scheduleSnapshot,
      waterStatus: {
        currentGlasses: progress.waterGlasses,
        expectedGlassesByNow: evaluation.expectedWaterByNow,
      },
      triggerReason,
      userVoiceReply: userVoiceReply || '',
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.spokenMessage) {
    throw new Error(data?.error || 'Voice check-in endpoint unavailable');
  }

  return {
    spokenMessage: data.spokenMessage,
    completedTaskIdsToMark: Array.isArray(data.completedTaskIdsToMark)
      ? data.completedTaskIdsToMark
      : [],
    waterGlassesToAdd:
      typeof data.waterGlassesToAdd === 'number' ? data.waterGlassesToAdd : 0,
  };
}

