import { GoogleGenAI } from '@google/genai';

export const config = {
  maxDuration: 60,
};

const MODEL_NAME = 'gemini-3.5-flash-lite';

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
        error:
          'Server Gemini API key is not configured yet. Set GEMINI_API_KEY in Vercel Environment Variables (or .env.local for local dev).',
      })
    );
    return;
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const { profile, planHeadline, history = [], userQuestion } = body || {};

    if (!profile || !userQuestion) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Missing profile or question.' }));
      return;
    }

    const meatInfo =
      profile.dietCategory === 'vegetarian'
        ? 'STRICTLY VEGETARIAN (NO meat, NO poultry, NO fish/seafood).'
        : `NON-VEGETARIAN — ONLY allowed meats/seafood: [${(profile.allowedMeats || []).join(', ')}].`;

    const eggInfo =
      profile.eggPreference === 'whole-eggs'
        ? 'Eats whole eggs'
        : profile.eggPreference === 'egg-whites-only'
        ? 'Eats EGG WHITES ONLY (no yolks)'
        : 'STRICTLY NO EGGS';

    const condList =
      profile.medicalConditions && profile.medicalConditions.length > 0
        ? profile.medicalConditions.join(', ')
        : 'None reported (preventive focus)';

    const recentContext = Array.isArray(history)
      ? history
          .slice(-8)
          .map((m: { role: string; text: string }) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
          .join('\n')
      : '';

    const prompt = `
You are the user's personal AI Longevity, Nutrition & Mobility Coach inside the "Live Longer" app.
Answer concisely, warmly, and practically using clean bullet points where helpful. Always respect their exact age, diet rules (Veg/Non-Veg, allowed meats, egg rule), and medical conditions. Remind them to consult their physician for medication changes or acute pain.

USER PROFILE:
- Name: ${profile.name}
- Age: ${profile.age} years old
- Gender: ${profile.gender}
- Mobility Baseline: ${profile.mobilityLevel}
- Diet Rule: ${meatInfo}
- Egg Rule: ${eggInfo}
- Food Allergies / Notes: ${profile.allergiesOrNotes || 'None'}
- Medical Conditions: ${condList}
- Other Medical Notes: ${profile.otherMedicalNotes || 'None'}

CURRENT PLAN HEADLINE: ${planHeadline || ''}

RECENT CONVERSATION:
${recentContext || '(Start of conversation)'}

USER QUESTION:
${userQuestion}
`.trim();

    const ai = new GoogleGenAI({ apiKey: serverApiKey });
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: { temperature: 0.5 },
    });

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        reply: response.text || 'I could not generate a reply right now. Please try again.',
      })
    );
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to query Gemini Coach on server.',
      })
    );
  }
}
