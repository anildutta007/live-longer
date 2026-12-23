export type DietCategory = 'vegetarian' | 'non-vegetarian';

export type EggPreference = 'whole-eggs' | 'egg-whites-only' | 'no-eggs';

export type MeatType =
  | 'chicken'
  | 'fish-seafood'
  | 'turkey'
  | 'mutton-lamb'
  | 'beef'
  | 'pork';

export type MedicalCondition =
  | 'high-cholesterol'
  | 'vitamin-d-deficiency'
  | 'vitamin-b12-deficiency'
  | 'pre-diabetic'
  | 'diabetic'
  | 'hypertension'
  | 'joint-stiffness';

export type MobilityLevel = 'very-active' | 'moderately-active' | 'sedentary-stiff' | 'limited-mobility';

export interface UserProfile {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  mobilityLevel: MobilityLevel;
  dietCategory: DietCategory;
  allowedMeats: MeatType[];
  eggPreference: EggPreference;
  allergiesOrNotes: string;
  medicalConditions: MedicalCondition[];
  otherMedicalNotes: string;
  updatedAt: string;
}

export interface CuratedVideoEntry {
  id: string;
  name: string;
  category: 'Mobility & Joints' | 'Strength & Bone Density' | 'Balance & Fall Prevention' | 'Cardio & Metabolic' | 'Posture & Core' | 'Recovery & Breathing';
  videoId: string;
  videoTitle: string;
  channelName: string;
  defaultDurationOrReps: string;
  targetAreas: string[];
  goodForAges: string;
}

export interface DailyScheduleItem {
  id: string;
  timeOfDay: string;
  period: 'Morning' | 'Mid-Morning' | 'Afternoon' | 'Evening' | 'Night';
  title: string;
  category: 'mobility' | 'nutrition' | 'exercise' | 'sunlight-hydration' | 'recovery';
  description: string;
  whyItMattersForYou: string;
  linkedExerciseId?: string;
}

export interface ExerciseRecommendation {
  id: string;
  catalogExerciseId: string;
  name: string;
  category: string;
  setsAndReps: string;
  frequency: string;
  intensity: 'Gentle' | 'Moderate' | 'Vigorous';
  whyRecommendedForAgeAndHealth: string;
  stepByStepForm: string[];
  safetyPrecautions: string;
  youtubeVideoId?: string;
  youtubeSearchQuery: string;
}

export interface MealPlanItem {
  mealType: 'Early Morning' | 'Breakfast' | 'Mid-Morning' | 'Lunch' | 'Evening Snack' | 'Dinner';
  suggestedTiming: string;
  dishTitle: string;
  ingredientsAndPortions: string[];
  nutritionHighlights: string;
  medicalBenefitNote: string;
  alternativeOption: string;
}

export interface LongevityPillar {
  title: string;
  category: 'Mobility Preservation' | 'Disease Prevention' | 'Biomarker & Screening' | 'Sleep & Stress';
  actionableHabit: string;
  scientificRationale: string;
  frequency: string;
}

export interface LongevityPlan {
  generatedAt: string;
  profileSnapshot: UserProfile;
  ageStageHeadline: string;
  executiveSummary: string;
  keyMedicalAlerts: string[];
  dailySchedule: DailyScheduleItem[];
  exercises: ExerciseRecommendation[];
  meals: MealPlanItem[];
  foodsToPrioritize: { food: string; reason: string }[];
  foodsToLimitOrAvoid: { food: string; reason: string }[];
  supplementAndSunlightGuidance: { topic: string; advice: string; disclaimer: string }[];
  longevityBlueprint: LongevityPillar[];
}

export interface DailyProgress {
  date: string; // YYYY-MM-DD
  completedScheduleIds: string[];
  completedExerciseIds: string[];
  waterGlasses: number;
  notes: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export type ReminderIntervalMinutes = 0 | 15 | 30 | 60;

export interface CoachVoiceSettings {
  voiceEnabled: boolean;
  reminderIntervalMinutes: ReminderIntervalMinutes;
  autoCheckInOnLoad: boolean;
  preferredVoiceURI: string;
  speechRate: number;
  browserNotificationsEnabled: boolean;
}

