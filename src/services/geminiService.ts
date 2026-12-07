import { GoogleGenAI, Type, Schema } from '@google/genai';
import { ChatMessage, LongevityPlan, UserProfile } from '../types';
import { VERIFIED_EXERCISE_CATALOG, resolveCatalogVideo } from '../data/exerciseCatalog';

const MODEL_NAME = 'gemini-2.5-flash';

const LONGEVITY_PLAN_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    ageStageHeadline: {
      type: Type.STRING,
      description: 'Short inspiring headline for the user age stage (e.g., "Age 52 Vitality, Insulin & Joint Longevity Protocol")',
    },
    executiveSummary: {
      type: Type.STRING,
      description: '2-3 sentences summarizing how this daily plan addresses their specific age, diet, and medical conditions to keep them disease-free and mobile.',
    },
    keyMedicalAlerts: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-4 specific medical & nutritional synergy notes tailored to their selected conditions and diet (e.g., Vegetarian + B12 strategy, High Cholesterol egg/fiber rules, Post-meal walks for Pre-diabetes/Diabetes, Morning sun for Vitamin D).',
    },
    dailySchedule: {
      type: Type.ARRAY,
      description: '8-10 chronological daily routine blocks from waking up to bedtime.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          timeOfDay: { type: Type.STRING, description: 'e.g., "07:00 AM"' },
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
          linkedExerciseId: {
            type: Type.STRING,
            description: 'Optional catalogExerciseId if this block involves an exercise',
          },
        },
        required: ['id', 'timeOfDay', 'period', 'title', 'category', 'description', 'whyItMattersForYou'],
      },
    },
    exercises: {
      type: Type.ARRAY,
      description: '5-7 personalized exercises chosen from the verified catalogExerciseId list, tailored to the user age, mobility level, and medical conditions.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          catalogExerciseId: {
            type: Type.STRING,
            description: 'MUST be one of the provided verified catalog IDs (e.g., "cat-cow", "chair-sit-to-stand", "post-meal-walk", "glute-bridge", "single-leg-balance", etc.)',
          },
          name: { type: Type.STRING },
          category: { type: Type.STRING },
          setsAndReps: { type: Type.STRING },
          frequency: { type: Type.STRING },
          intensity: { type: Type.STRING, enum: ['Gentle', 'Moderate', 'Vigorous'] },
          whyRecommendedForAgeAndHealth: { type: Type.STRING },
          stepByStepForm: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-5 clear step-by-step coaching cues',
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
      description: '5-6 full daily meals (Early Morning, Breakfast, Mid-Morning, Lunch, Evening Snack, Dinner) strictly honoring Diet Category, Allowed Meats, Egg Preference, and Medical Conditions.',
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
      description: '4-6 long-term habits and age-appropriate preventive screenings to stay disease-free and mobile for decades.',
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

function formatProfileContext(profile: UserProfile): string {
  const meatInfo =
    profile.dietCategory === 'vegetarian'
      ? 'STRICTLY VEGETARIAN (NO meat, NO poultry, NO fish/seafood whatsoever).'
      : `NON-VEGETARIAN — ONLY allowed meats/seafood: [${profile.allowedMeats.join(', ')}]. NEVER suggest any meat outside this list!`;

  const eggInfo =
    profile.eggPreference === 'whole-eggs'
      ? 'Eats whole eggs (note: if High Cholesterol is present, limit egg yolks appropriately and emphasize soluble fiber or balance with egg whites).'
      : profile.eggPreference === 'egg-whites-only'
      ? 'Eats EGG WHITES ONLY (NO egg yolks).'
      : 'STRICTLY NO EGGS (completely egg-free in all meals and alternatives).';

  const condList =
    profile.medicalConditions.length > 0
      ? profile.medicalConditions.join(', ')
      : 'None reported (focus on proactive primary disease prevention & lifelong mobility)';

  return `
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
`.trim();
}

export async function generatePersonalizedLongevityPlan(
  profile: UserProfile,
  apiKey: string
): Promise<LongevityPlan> {
  if (!apiKey.trim()) {
    throw new Error('Missing Gemini API Key. Please add your Gemini API key in Settings.');
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  const catalogPromptList = VERIFIED_EXERCISE_CATALOG.map(
    (c) => `- "${c.id}": ${c.name} (${c.category} — ${c.goodForAges})`
  ).join('\n');

  const prompt = `
You are an elite Preventive Longevity Physician, Physical Therapist, and Clinical Nutritionist.
Create a deeply personalized, practical, medically sound daily health, nutrition, and lifelong mobility plan for this user so they can live a long, mobile, disease-free life.

${formatProfileContext(profile)}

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
${catalogPromptList}
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: LONGEVITY_PLAN_SCHEMA,
      temperature: 0.4,
    },
  });

  const rawText = response.text;
  if (!rawText) {
    throw new Error('Gemini returned an empty response. Please try again.');
  }

  const parsed = JSON.parse(rawText) as Omit<LongevityPlan, 'generatedAt' | 'profileSnapshot'>;

  // Hydrate each recommended exercise with its verified YouTube video ID
  const hydratedExercises = parsed.exercises.map((ex, idx) => {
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
  userQuestion: string,
  apiKey: string
): Promise<string> {
  if (!apiKey.trim()) {
    throw new Error('Please add your Gemini API key in Settings first.');
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  const recentContext = history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
    .join('\n');

  const prompt = `
You are the user's personal AI Longevity, Nutrition & Mobility Coach inside the "Live Longer" app.
Answer concisely, warmly, and practically using clean bullet points where helpful. Always respect their exact age, diet rules (Veg/Non-Veg, allowed meats, egg rule), and medical conditions. Remind them to consult their physician for medication changes or acute pain.

${formatProfileContext(profile)}

CURRENT PLAN HEADLINE: ${plan.ageStageHeadline}

RECENT CONVERSATION:
${recentContext || '(Start of conversation)'}

USER QUESTION:
${userQuestion}
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      temperature: 0.5,
    },
  });

  return response.text || 'I could not generate a reply right now. Please try asking again.';
}
