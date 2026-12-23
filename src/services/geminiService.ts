import { ChatMessage, DailyProgress, LongevityPlan, UserProfile } from '../types';
import { resolveCatalogVideo } from '../data/exerciseCatalog';
import { ScheduleTimeEvaluation } from '../utils/timeCoach';
import {
  buildClinicalFallbackPlan,
  buildLocalCoachQaReply,
  evaluateLocalVoiceReply,
} from '../utils/smartFallbackEngine';

export async function generatePersonalizedLongevityPlan(
  profile: UserProfile
): Promise<LongevityPlan> {
  try {
    const res = await fetch('/api/generate-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ profile }),
    });

    const data = await res.json().catch(() => null);

    if (!res.ok || !data?.dailySchedule || !data?.exercises) {
      // Seamless automatic failover to Clinical Personalization Engine when Gemini hits 403/503/429
      return buildClinicalFallbackPlan(profile);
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
  } catch {
    return buildClinicalFallbackPlan(profile);
  }
}

export async function askLongevityCoach(
  profile: UserProfile,
  plan: LongevityPlan,
  history: ChatMessage[],
  userQuestion: string
): Promise<string> {
  try {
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
    if (!res.ok || !data?.reply) {
      return buildLocalCoachQaReply(profile, userQuestion);
    }

    return data.reply;
  } catch {
    return buildLocalCoachQaReply(profile, userQuestion);
  }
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

  try {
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
      return evaluateLocalVoiceReply({ profile, evaluation, progress, userVoiceReply });
    }

    return {
      spokenMessage: data.spokenMessage,
      completedTaskIdsToMark: Array.isArray(data.completedTaskIdsToMark)
        ? data.completedTaskIdsToMark
        : [],
      waterGlassesToAdd:
        typeof data.waterGlassesToAdd === 'number' ? data.waterGlassesToAdd : 0,
    };
  } catch {
    return evaluateLocalVoiceReply({ profile, evaluation, progress, userVoiceReply });
  }
}
