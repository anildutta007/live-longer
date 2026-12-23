import { GoogleGenAI, Type, Schema } from '@google/genai';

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

const CATALOG_PROMPT_LIST = [
  '- "cat-cow": Cat-Cow Spinal Mobility Flow (Mobility & Joints — All ages 15–90+)',
  '- "hip-flexor-stretch": Kneeling Hip Flexor Opener (Mobility & Joints — Ages 18–75)',
  '- "thoracic-rotation": Open-Book Thoracic Spine Rotation (Mobility & Joints — All ages)',
  '- "ankle-mobility": Wall Ankle Dorsiflexion Drill (Mobility & Joints — All ages)',
  '- "shoulder-rolls-wall-angels": Wall Angels Shoulder & Posture Mobility (Posture & Core — All ages)',
  '- "neck-chin-tucks": Cervical Chin Tucks (Posture & Core — All ages)',
  '- "chair-sit-to-stand": Chair Sit-to-Stand Functional Strength (Strength & Bone Density — Ages 45–95+)',
  '- "bodyweight-squat": Controlled Bodyweight Squat (Strength & Bone Density — Ages 15–70)',
  '- "glute-bridge": Floor Glute Bridge (Strength & Bone Density — All ages)',
  '- "wall-pushup": Joint-Friendly Wall Push-Ups (Strength & Bone Density — All ages)',
  '- "bird-dog": Bird-Dog Spinal & Core Stabilizer (Posture & Core — Ages 18–85)',
  '- "dead-bug": Dead Bug Deep Core Stability (Posture & Core — Ages 18–80)',
  '- "single-leg-balance": Single-Leg Balance & Fall Prevention (Balance & Fall Prevention — All ages)',
  '- "heel-to-toe-walk": Tandem Heel-to-Toe Balance Walk (Balance & Fall Prevention — Ages 50–95+)',
  '- "calf-heel-raises": Standing Calf & Soleus Heel Raises (Strength & Bone Density — All ages)',
  '- "step-ups": Low Step-Ups for Knee & Hip Strength (Strength & Bone Density — Ages 20–85)',
  '- "brisk-walking-zone2": Zone 2 Brisk Longevity Walk (Cardio & Metabolic — All ages)',
  '- "post-meal-walk": 10-Minute Post-Meal Glucose-Clearing Walk (Cardio & Metabolic — All ages, ideal for Pre-Diabetes & Diabetes)',
  '- "seated-marching": Seated Chair Marching Cardio (Cardio & Metabolic — Ages 55–95+ or knee-pain days)',
  '- "resistance-band-row": Seated Resistance Band Posture Row (Strength & Bone Density — All ages)',
  '- "hamstring-stretch": Safe Seated Hamstring & Posterior Stretch (Mobility & Joints — All ages)',
  '- "worlds-greatest-stretch": World\'s Greatest Full-Body Mobility Stretch (Mobility & Joints — Ages 15–60)',
  '- "deep-squat-hold": Supported Deep Squat Hip Opener (Mobility & Joints — Ages 15–70)',
  '- "diaphragmatic-breathing": Diaphragmatic Vagus-Nerve Breathwork (Recovery & Breathing — All ages)',
].join('\n');

const LONGEVITY_PLAN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    ageStageHeadline: { type: Type.STRING },
    executiveSummary: { type: Type.STRING },
    keyMedicalAlerts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    dailySchedule: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          timeOfDay: { type: Type.STRING },
          period: {
            type: Type.STRING,
            enum: ['Morning', 'Mid-Morning', 'Afternoon', 'Evening', 'Night'],
          },
          title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['mobility', 'nutrition', 'exercise', 'sunlight-hydration', 'recovery'],
          },
          description: { type: Type.STRING },
          whyItMattersForYou: { type: Type.STRING },
          linkedExerciseId: { type: Type.STRING },
        },
        required: ['id', 'timeOfDay', 'period', 'title', 'category', 'description', 'whyItMattersForYou'],
      },
    },
    exercises: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          catalogExerciseId: { type: Type.STRING },
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          setsAndReps: { type: Type.STRING },
          frequency: { type: Type.STRING },
          intensity: { type: Type.STRING, enum: ['Gentle', 'Moderate', 'Vigorous'] },
          whyRecommendedForAgeAndHealth: { type: Type.STRING },
          stepByStepForm: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          safetyPrecautions: { type: Type.STRING },
          youtubeSearchQuery: { type: Type.STRING },
        },
        required: [
          'id',
          'catalogExerciseId',
          'name',
          'category',
          'setsAndReps',
          'frequency',
          'intensity',
          'whyRecommendedForAgeAndHealth',
          'stepByStepForm',
          'safetyPrecautions',
          'youtubeSearchQuery',
        ],
      },
    },
    meals: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          mealType: {
            type: Type.STRING,
            enum: ['Early Morning', 'Breakfast', 'Mid-Morning', 'Lunch', 'Evening Snack', 'Dinner'],
          },
          suggestedTiming: { type: Type.STRING },
          dishTitle: { type: Type.STRING },
          ingredientsAndPortions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          nutritionHighlights: { type: Type.STRING },
          medicalBenefitNote: { type: Type.STRING },
          alternativeOption: { type: Type.STRING },
        },
        required: [
          'mealType',
          'suggestedTiming',
          'dishTitle',
          'ingredientsAndPortions',
          'nutritionHighlights',
          'medicalBenefitNote',
          'alternativeOption',
        ],
      },
    },
    foodsToPrioritize: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          food: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['food', 'reason'],
      },
    },
    foodsToLimitOrAvoid: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          food: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ['food', 'reason'],
      },
    },
    supplementAndSunlightGuidance: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          advice: { type: Type.STRING },
          disclaimer: { type: Type.STRING },
        },
        required: ['topic', 'advice', 'disclaimer'],
      },
    },
    longevityBlueprint: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['Mobility Preservation', 'Disease Prevention', 'Biomarker & Screening', 'Sleep & Stress'],
          },
          actionableHabit: { type: Type.STRING },
          scientificRationale: { type: Type.STRING },
          frequency: { type: Type.STRING },
        },
        required: ['title', 'category', 'actionableHabit', 'scientificRationale', 'frequency'],
      },
    },
  },
  required: [
    'ageStageHeadline',
    'executiveSummary',
    'keyMedicalAlerts',
    'dailySchedule',
    'exercises',
    'meals',
    'foodsToPrioritize',
    'foodsToLimitOrAvoid',
    'supplementAndSunlightGuidance',
    'longevityBlueprint',
  ],
};

interface ProfilePayload {
  name: string;
  age: number;
  gender: string;
  mobilityLevel: string;
  dietCategory: 'vegetarian' | 'non-vegetarian';
  allowedMeats: string[];
  eggPreference: 'whole-eggs' | 'egg-whites-only' | 'no-eggs';
  allergiesOrNotes: string;
  medicalConditions: string[];
  otherMedicalNotes: string;
}

function buildPrompt(profile: ProfilePayload): string {
  const meatInfo =
    profile.dietCategory === 'vegetarian'
      ? 'STRICTLY VEGETARIAN (NO meat, NO poultry, NO fish/seafood whatsoever).'
      : `NON-VEGETARIAN — ONLY allowed meats/seafood: [${profile.allowedMeats.join(', ')}]. NEVER suggest any meat outside this list!`;

  const eggInfo =
    profile.eggPreference === 'whole-eggs'
      ? 'Eats whole eggs (if High Cholesterol is present, limit egg yolks appropriately and pair with soluble fiber or egg whites).'
      : profile.eggPreference === 'egg-whites-only'
      ? 'Eats EGG WHITES ONLY (NO egg yolks).'
      : 'STRICTLY NO EGGS (completely egg-free in all meals and alternatives).';

  const condList =
    profile.medicalConditions && profile.medicalConditions.length > 0
      ? profile.medicalConditions.join(', ')
      : 'None reported (focus on proactive primary disease prevention & lifelong mobility)';

  return `
You are an elite Preventive Longevity Physician, Physical Therapist, and Clinical Nutritionist.
Create a deeply personalized, practical, medically sound daily health, nutrition, and lifelong mobility plan for this user so they can live a long, mobile, disease-free life.

USER PROFILE:
- Name: ${profile.name}
- Age: ${profile.age} years old
- Gender: ${profile.gender}
- Current Activity/Mobility Baseline: ${profile.mobilityLevel}
- Diet Rule: ${meatInfo}
- Egg Rule: ${eggInfo}
- Food Allergies / Preferences: ${profile.allergiesOrNotes || 'None specified'}
- Current Medical Conditions: ${condList}
- Additional Medical Notes: ${profile.otherMedicalNotes || 'None specified'}

CRITICAL RULES YOU MUST FOLLOW:
1. DIETARY ACCURACY IS SACRED:
   - Never violate their Vegetarian / Non-Vegetarian choice, their exact allowed meats list, or their Egg rule (whole-eggs vs egg-whites-only vs no-eggs) in ANY meal, swap option, or food list!
2. MEDICAL CONDITION TARGETING:
   - If "high-cholesterol" is selected: prioritize soluble fiber (oats, barley, psyllium, legumes, okra, apples), plant sterols, nuts/walnuts, olive/mustard oil or omega-3s; strictly limit saturated/trans fats, deep-fried foods, and ultra-processed carbs.
   - If "vitamin-d-deficiency" is selected: schedule safe morning sunlight exposure in the daily timeline, highlight Vit D food sources matching their diet (fortified dairy/plant milk, UV-exposed mushrooms, or fatty fish/egg yolk ONLY if allowed by their diet/egg rules), and give responsible Vit D3 + K2 / lab-testing guidance with physician disclaimer.
   - If "vitamin-b12-deficiency" is selected: explain why B12 is critical for nerves, balance & energy (especially for vegetarians or older adults with reduced gastric absorption), include diet-compliant B12 sources (fortified nutritional yeast, fortified dairy/plant milks, curd/paneer, or allowed fish/eggs/poultry), and advise checking serum B12 / methylcobalamin supplementation with their doctor.
   - If "pre-diabetic" or "diabetic" is selected: design low-glycemic-index meals (fiber + protein starter before complex carbs, zero sugary drinks/refined flour), include a 10-minute post-meal glucose-clearing walk ("post-meal-walk") and soleus/resistance work to maximize muscle glucose uptake.
3. AGE & MOBILITY APPROPRIATENESS:
   - Tailor exercise intensity, volume, fall-prevention balance work, joint lubrication, and preventive health screenings specifically to Age ${profile.age} and mobility baseline "${profile.mobilityLevel}".
4. VERIFIED EXERCISE VIDEO CATALOG:
   - Choose 6 exercises for the "exercises" array using ONLY catalogExerciseId values from this verified physical therapy video catalog so embedded YouTube video demos work seamlessly:
${CATALOG_PROMPT_LIST}
`.trim();
}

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
    const profile = body?.profile as ProfilePayload | undefined;

    if (!profile || !profile.age) {
      res.statusCode = 400;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Invalid user profile payload.' }));
      return;
    }

    const ai = new GoogleGenAI({ apiKey: serverApiKey });
    const prompt = buildPrompt(profile);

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
            responseSchema: LONGEVITY_PLAN_SCHEMA,
            temperature: 0.4,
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
        await sleep(600 * (i + 1));
      }
    }

    if (!rawText) {
      const errMsg = lastError instanceof Error ? lastError.message : '';
      if (errMsg.includes('503') || errMsg.includes('high demand')) {
        throw new Error(
          'Google Gemini servers are experiencing a brief traffic spike. Please wait 10 seconds and click Generate again.'
        );
      }
      throw lastError instanceof Error
        ? lastError
        : new Error('Gemini returned an empty plan response.');
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(rawText);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'Failed to generate plan on server.',
      })
    );
  }
}
