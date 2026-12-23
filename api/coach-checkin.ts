import { GoogleGenAI, Schema, Type } from '@google/genai';

export const config = {
  maxDuration: 60,
};

const MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview',
  'gemini-2.5-flash-lite',
];

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isRetryableOrFallbackError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('404') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('NOT_FOUND') ||
    msg.includes('high demand') ||
    msg.includes('overloaded')
  );
}

const CHECKIN_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    spokenMessage: {
      type: Type.STRING,
      description:
        'A warm, natural, spoken coaching instruction (2-4 concise sentences, plain conversational English with NO markdown bullets or asterisks so text-to-speech reads it smoothly). Address the user by first name, reference the current time of day, praise what is completed, call out any overdue or currently-due tasks for this time of day and why they matter for their age/medical conditions, and instruct them clearly on their immediate next action.',
    },
    completedTaskIdsToMark: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'ONLY populate if userVoiceReply explicitly states they already finished/completed specific tasks — return the exact matching task IDs from scheduleSnapshot. Otherwise return an empty array [].',
    },
    waterGlassesToAdd: {
      type: Type.INTEGER,
      description:
        'ONLY populate (>0) if userVoiceReply explicitly mentions they just drank water (e.g., "I drank 2 glasses of water" -> 2). Otherwise return 0.',
    },
  },
  required: ['spokenMessage', 'completedTaskIdsToMark', 'waterGlassesToAdd'],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Method not allowed' }));
    return;
  }

  const serverApiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.VITE_GEMINI_API_KEY ||
    ''
  ).trim();

  if (!serverApiKey) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Server Gemini API key is not configured.',
      })
    );
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const {
      profile,
      currentTimeLabel,
      greetingPeriod,
      scheduleSnapshot = [],
      waterStatus,
      triggerReason = 'manual-checkin',
      userVoiceReply = '',
    } = body || {};

    if (!profile) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Missing profile.' }));
      return;
    }

    const condList =
      profile.medicalConditions && profile.medicalConditions.length > 0
        ? profile.medicalConditions.join(', ')
        : 'Preventive longevity & lifelong mobility';

    const formattedTasks = Array.isArray(scheduleSnapshot)
      ? scheduleSnapshot
          .map(
            (t: {
              id: string;
              timeOfDay: string;
              title: string;
              status: string;
              whyItMattersForYou: string;
            }) =>
              `- [ID: "${t.id}"] ${t.timeOfDay} | "${t.title}" | STATUS: ${t.status.toUpperCase()} | Reason: ${t.whyItMattersForYou}`
          )
          .join('\n')
      : '';

    const prompt = `
You are an attentive, caring, real-time Talking Personal Health & Longevity Coach checking in on your client out loud via voice.

CLIENT:
- Name: ${profile.name}
- Age: ${profile.age}
- Diet: ${profile.dietCategory} (Eggs: ${profile.eggPreference})
- Medical Priorities: ${condList}

CURRENT WALL-CLOCK TIME: ${currentTimeLabel} (${greetingPeriod})
CHECK-IN TRIGGER: ${triggerReason}
HYDRATION SO FAR: ${waterStatus?.currentGlasses ?? 0} glasses logged (target by ${currentTimeLabel}: ${waterStatus?.expectedGlassesByNow ?? 0} glasses out of 8)

TODAY'S SCHEDULED TASKS & REAL-TIME COMPLETION STATUS AT ${currentTimeLabel}:
${formattedTasks}

${
  userVoiceReply
    ? `CLIENT JUST SPOKE / REPLIED TO YOU:\n"${userVoiceReply}"\n(If the client says they completed one or more tasks above, include those exact task IDs in completedTaskIdsToMark and congratulate them in your spokenMessage before guiding them on what remains for ${currentTimeLabel}!)`
    : 'Inspect the current time of day against which tasks are OVERDUE, DUE-NOW, or COMPLETED, and speak directly to the client like a live personal coach reminding and instructing them right now.'
}

SPEECH STYLE RULES:
- Keep spokenMessage natural, warm, energetic, and concise (around 45 to 85 words, 2-4 sentences) so it sounds great spoken aloud.
- Do NOT use markdown symbols, bullet points, or asterisks in spokenMessage.
- Explicitly mention the time of day, whether their tasks assigned up to ${currentTimeLabel} are completed or still pending/overdue, and give one crystal-clear instruction for right now.
`.trim();

    const ai = new GoogleGenAI({ apiKey: serverApiKey });
    let rawText = '';
    let lastError: unknown = null;

    for (let i = 0; i < MODEL_CANDIDATES.length; i++) {
      const model = MODEL_CANDIDATES[i];
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            responseSchema: CHECKIN_RESPONSE_SCHEMA,
            temperature: 0.5,
          },
        });
        if (response.text) {
          rawText = response.text;
          break;
        }
      } catch (err) {
        lastError = err;
        if (!isRetryableOrFallbackError(err) || i === MODEL_CANDIDATES.length - 1) {
          break;
        }
        await sleep(500 * (i + 1));
      }
    }

    if (!rawText) {
      throw lastError instanceof Error
        ? lastError
        : new Error('Empty response from Gemini talking coach.');
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(rawText);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to run voice check-in.',
      })
    );
  }
}
