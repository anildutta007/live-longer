import { ChatMessage, LongevityPlan, UserProfile } from '../types';
import { resolveCatalogVideo } from '../data/exerciseCatalog';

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
