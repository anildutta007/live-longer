import React, { useState } from 'react';
import {
  Activity,
  Apple,
  Beef,
  Check,
  Egg,
  HeartPulse,
  Sparkles,
  Sun,
  User,
  AlertCircle,
  KeyRound,
} from 'lucide-react';
import {
  DietCategory,
  EggPreference,
  MeatType,
  MedicalCondition,
  MobilityLevel,
  UserProfile,
} from '../types';

interface ProfileWizardProps {
  initialProfile: UserProfile | null;
  hasApiKey: boolean;
  onOpenSettings: () => void;
  onSubmitProfile: (profile: UserProfile) => void;
  isGenerating: boolean;
  onCancelEdit?: () => void;
}

const MEAT_OPTIONS: { id: MeatType; label: string; badge: string }[] = [
  { id: 'fish-seafood', label: 'Fish & Seafood', badge: 'Omega-3 Rich' },
  { id: 'chicken', label: 'Chicken', badge: 'Lean Protein' },
  { id: 'turkey', label: 'Turkey / Poultry', badge: 'Lean Protein' },
  { id: 'mutton-lamb', label: 'Mutton / Lamb', badge: 'Red Meat' },
  { id: 'beef', label: 'Beef', badge: 'Red Meat' },
  { id: 'pork', label: 'Pork', badge: 'Red Meat' },
];

const EGG_OPTIONS: { id: EggPreference; label: string; sub: string }[] = [
  { id: 'whole-eggs', label: 'Yes — Whole Eggs', sub: 'Yolk + White (Vit D & B12)' },
  { id: 'egg-whites-only', label: 'Egg Whites Only', sub: 'Zero cholesterol protein' },
  { id: 'no-eggs', label: 'No Eggs', sub: 'Strictly egg-free diet' },
];

const MEDICAL_OPTIONS: {
  id: MedicalCondition;
  label: string;
  description: string;
  tagColor: string;
}[] = [
  {
    id: 'high-cholesterol',
    label: 'High Cholesterol',
    description: 'Elevated LDL / triglycerides — focus on soluble fiber, healthy fats & heart health',
    tagColor: 'border-amber-300 bg-amber-50/70 text-amber-900',
  },
  {
    id: 'vitamin-d-deficiency',
    label: 'Lack of Vitamin D',
    description: 'Bone density, immunity & muscle function — focus on safe morning sun & Vit D intake',
    tagColor: 'border-orange-300 bg-orange-50/70 text-orange-900',
  },
  {
    id: 'vitamin-b12-deficiency',
    label: 'Lack of Vitamin B12',
    description: 'Nerve health, energy & cognition — focus on B12-rich or fortified foods & absorption',
    tagColor: 'border-purple-300 bg-purple-50/70 text-purple-900',
  },
  {
    id: 'pre-diabetic',
    label: 'Pre-Diabetic',
    description: 'Insulin sensitivity & glucose spikes — focus on low-GI meals & post-meal movement',
    tagColor: 'border-sky-300 bg-sky-50/70 text-sky-900',
  },
  {
    id: 'diabetic',
    label: 'Diabetic',
    description: 'Active blood sugar management — strict glycemic balance, fiber pairing & muscle glucose uptake',
    tagColor: 'border-rose-300 bg-rose-50/70 text-rose-900',
  },
  {
    id: 'hypertension',
    label: 'High Blood Pressure',
    description: 'Sodium awareness, potassium-rich foods, Zone 2 cardio & calming breathwork',
    tagColor: 'border-indigo-300 bg-indigo-50/70 text-indigo-900',
  },
  {
    id: 'joint-stiffness',
    label: 'Joint Pain / Stiffness',
    description: 'Extra joint-friendly low-impact mobility routines for knees, hips, spine & shoulders',
    tagColor: 'border-teal-300 bg-teal-50/70 text-teal-900',
  },
];

const MOBILITY_OPTIONS: { id: MobilityLevel; label: string; sub: string }[] = [
  { id: 'very-active', label: 'Very Active', sub: 'Regular exercise, good flexibility' },
  { id: 'moderately-active', label: 'Moderately Active', sub: 'Walks or light activity a few times/week' },
  { id: 'sedentary-stiff', label: 'Desk-Bound / Stiff', sub: 'Long sitting hours, tight hips/back' },
  { id: 'limited-mobility', label: 'Gentle / Chair-Assisted', sub: 'Prefer low-impact & supported movements' },
];

function getAgeInsight(age: number): string {
  if (age < 30) {
    return 'Peak Foundation Years: Build peak bone mass, metabolic flexibility, posture habits & joint range of motion.';
  }
  if (age < 45) {
    return 'Vitality & Muscle Preservation Stage: Counteract desk stiffness, protect insulin sensitivity, and maintain lean muscle.';
  }
  if (age < 60) {
    return 'Longevity Inflection Stage: Crucial decade for cardiovascular health, joint lubrication, tendon strength & visceral fat control.';
  }
  if (age < 75) {
    return 'Active Independence Stage: Prioritize balance, sarcopenia prevention, bone density, daily joint mobility & steady blood glucose.';
  }
  return 'Golden Mobility & Fall-Prevention Stage: Gentle daily joint motion, sit-to-stand strength, balance confidence & nutrient absorption.';
}

export const ProfileWizard: React.FC<ProfileWizardProps> = ({
  initialProfile,
  hasApiKey,
  onOpenSettings,
  onSubmitProfile,
  isGenerating,
  onCancelEdit,
}) => {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [age, setAge] = useState<number>(initialProfile?.age ?? 48);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(
    initialProfile?.gender ?? 'male'
  );
  const [mobilityLevel, setMobilityLevel] = useState<MobilityLevel>(
    initialProfile?.mobilityLevel ?? 'moderately-active'
  );
  const [dietCategory, setDietCategory] = useState<DietCategory>(
    initialProfile?.dietCategory ?? 'vegetarian'
  );
  const [allowedMeats, setAllowedMeats] = useState<MeatType[]>(
    initialProfile?.allowedMeats ?? ['chicken', 'fish-seafood']
  );
  const [eggPreference, setEggPreference] = useState<EggPreference>(
    initialProfile?.eggPreference ?? 'whole-eggs'
  );
  const [allergiesOrNotes, setAllergiesOrNotes] = useState(
    initialProfile?.allergiesOrNotes ?? ''
  );
  const [medicalConditions, setMedicalConditions] = useState<MedicalCondition[]>(
    initialProfile?.medicalConditions ?? []
  );
  const [otherMedicalNotes, setOtherMedicalNotes] = useState(
    initialProfile?.otherMedicalNotes ?? ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const toggleMeat = (meat: MeatType) => {
    setAllowedMeats((prev) =>
      prev.includes(meat) ? prev.filter((m) => m !== meat) : [...prev, meat]
    );
  };

  const toggleCondition = (cond: MedicalCondition) => {
    setMedicalConditions((prev) => {
      // If selecting diabetic, remove pre-diabetic and vice versa for clarity
      if (cond === 'diabetic' && !prev.includes('diabetic')) {
        return [...prev.filter((c) => c !== 'pre-diabetic'), 'diabetic'];
      }
      if (cond === 'pre-diabetic' && !prev.includes('pre-diabetic')) {
        return [...prev.filter((c) => c !== 'diabetic'), 'pre-diabetic'];
      }
      return prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!age || age < 12 || age > 115) {
      setValidationError('Please enter a valid age between 12 and 115.');
      return;
    }
    if (dietCategory === 'non-vegetarian' && allowedMeats.length === 0) {
      setValidationError(
        'You selected Non-Vegetarian — please select at least one type of meat you eat (or switch to Vegetarian).'
      );
      return;
    }
    setValidationError(null);

    const profile: UserProfile = {
      name: name.trim() || 'Friend',
      age,
      gender,
      mobilityLevel,
      dietCategory,
      allowedMeats: dietCategory === 'non-vegetarian' ? allowedMeats : [],
      eggPreference,
      allergiesOrNotes: allergiesOrNotes.trim(),
      medicalConditions,
      otherMedicalNotes: otherMedicalNotes.trim(),
      updatedAt: new Date().toISOString(),
    };

    onSubmitProfile(profile);
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-3xl shadow-xl border border-slate-200/80 overflow-hidden">
        {/* Hero Header */}
        <div className="bg-gradient-to-br from-emerald-700 via-teal-700 to-cyan-800 px-6 py-8 sm:px-10 text-white">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Personalized AI Longevity & Mobility Blueprint
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Design Your Disease-Free, Mobile Life
          </h1>
          <p className="text-emerald-100/90 text-sm sm:text-base mt-2 max-w-2xl">
            Tell us your age, dietary preferences, and current health markers. Gemini AI will craft a daily schedule with video-guided mobility exercises, therapeutic meals, and long-term preventive habits.
          </p>
        </div>

        {!hasApiKey && (
          <div className="mx-6 sm:mx-10 mt-6 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <KeyRound className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-amber-900">
                <span className="font-bold">Gemini API Key Needed:</span> Add your Google Gemini API key so the AI coach can generate your personalized plan.
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="shrink-0 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors"
            >
              Add Gemini API Key
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 sm:p-10 space-y-10">
          {/* SECTION 1: AGE & MOBILITY BASELINE */}
          <section className="space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">1. About You & Your Age</h2>
                <p className="text-xs text-slate-500">
                  Your biological priorities for bone, muscle, and mobility shift every decade.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Your First Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Anil"
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Your Age (Years) *
                </label>
                <input
                  type="number"
                  min={12}
                  max={115}
                  required
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                  Gender
                </label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm bg-white"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other / Prefer not to say</option>
                </select>
              </div>
            </div>

            {/* Dynamic Age Insight Banner */}
            {age >= 12 && age <= 115 && (
              <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 p-4 flex items-start gap-3">
                <Sun className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-emerald-950">
                  <span className="font-bold">Age {age} Focus: </span>
                  {getAgeInsight(age)}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2.5">
                Current Activity & Mobility Level
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {MOBILITY_OPTIONS.map((opt) => {
                  const active = mobilityLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMobilityLevel(opt.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all flex items-start justify-between ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div>
                        <div className="text-sm font-bold text-slate-900">{opt.label}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{opt.sub}</div>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          active ? 'bg-emerald-600 text-white' : 'border border-slate-300'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION 2: DIETARY PREFERENCES, MEAT TYPES & EGGS */}
          <section className="space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <div className="p-2 rounded-xl bg-teal-100 text-teal-700">
                <Apple className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  2. Diet Preference, Meat Choices & Eggs
                </h2>
                <p className="text-xs text-slate-500">
                  Every meal and nutrient source will strictly respect what you eat.
                </p>
              </div>
            </div>

            {/* Veg vs Non-Veg */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2">
                Primary Diet Type *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDietCategory('vegetarian')}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 ${
                    dietCategory === 'vegetarian'
                      ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <Apple className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-slate-900 text-sm">Vegetarian</div>
                    <div className="text-xs text-slate-500">
                      Plant-based foods, legumes, dairy, nuts & grains (no meat or fish)
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDietCategory('non-vegetarian')}
                  className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 ${
                    dietCategory === 'non-vegetarian'
                      ? 'border-emerald-600 bg-emerald-50 ring-2 ring-emerald-500/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Beef className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-slate-900 text-sm">Non-Vegetarian</div>
                    <div className="text-xs text-slate-500">
                      Includes your selected meats, poultry, or fish alongside plant foods
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Conditional Meat Selector when Non-Veg */}
            {dietCategory === 'non-vegetarian' && (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 sm:p-5 space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                  Which kinds of meat / seafood do you eat? (Select all that apply) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {MEAT_OPTIONS.map((meat) => {
                    const selected = allowedMeats.includes(meat.id);
                    return (
                      <button
                        key={meat.id}
                        type="button"
                        onClick={() => toggleMeat(meat.id)}
                        className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                          selected
                            ? 'border-emerald-600 bg-white shadow-sm ring-2 ring-emerald-500/20'
                            : 'border-slate-200 bg-white/60 hover:bg-white'
                        }`}
                      >
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-slate-900">
                            {meat.label}
                          </div>
                          <div className="text-[11px] text-slate-500">{meat.badge}</div>
                        </div>
                        <div
                          className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-emerald-600 text-white'
                              : 'border border-slate-300 bg-slate-50'
                          }`}
                        >
                          {selected && <Check className="w-3.5 h-3.5" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Eggs Preference (Asked explicitly for everyone!) */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-2 flex items-center gap-1.5">
                <Egg className="w-3.5 h-3.5 text-amber-600" /> Do You Eat Eggs? *
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {EGG_OPTIONS.map((egg) => {
                  const active = eggPreference === egg.id;
                  return (
                    <button
                      key={egg.id}
                      type="button"
                      onClick={() => setEggPreference(egg.id)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{egg.label}</span>
                        {active && (
                          <span className="w-4 h-4 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{egg.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Any Food Allergies, Cuisine Preference, or Dislikes? (Optional)
              </label>
              <input
                type="text"
                value={allergiesOrNotes}
                onChange={(e) => setAllergiesOrNotes(e.target.value)}
                placeholder="e.g., Indian home-style meals, lactose intolerant, no mushrooms, allergic to peanuts..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm"
              />
            </div>
          </section>

          {/* SECTION 3: CURRENT MEDICAL ISSUES */}
          <section className="space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-100 text-rose-700">
                  <HeartPulse className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    3. Current Medical Conditions & Deficiencies
                  </h2>
                  <p className="text-xs text-slate-500">
                    Select any current conditions so your food & exercise plan actively addresses them.
                  </p>
                </div>
              </div>
              {medicalConditions.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMedicalConditions([])}
                  className="text-xs text-slate-500 hover:text-slate-800 underline"
                >
                  Clear ({medicalConditions.length})
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {MEDICAL_OPTIONS.map((cond) => {
                const selected = medicalConditions.includes(cond.id);
                return (
                  <button
                    key={cond.id}
                    type="button"
                    onClick={() => toggleCondition(cond.id)}
                    className={`p-4 rounded-2xl border text-left transition-all flex items-start justify-between gap-3 ${
                      selected
                        ? `${cond.tagColor} ring-2 ring-emerald-600/30 border-emerald-600`
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{cond.label}</div>
                      <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {cond.description}
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                        selected
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-300 bg-slate-50'
                      }`}
                    >
                      {selected && <Check className="w-3.5 h-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>

            {medicalConditions.length === 0 && (
              <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/70 rounded-xl px-4 py-2.5">
                No conditions selected — your plan will focus on <strong>100% proactive disease prevention & peak mobility longevity</strong>.
              </p>
            )}

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Other Medical Details, Lab Values, or Physical Limitations (Optional)
              </label>
              <textarea
                rows={2}
                value={otherMedicalNotes}
                onChange={(e) => setOtherMedicalNotes(e.target.value)}
                placeholder="e.g., Mild lower back stiffness in mornings, taking statin, HbA1c 6.0%, recovering from right shoulder strain..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm"
              />
            </div>
          </section>

          {validationError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-800 text-sm">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* SUBMIT FOOTER */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-400 max-w-md">
              Educational wellness & longevity guidance — always consult your physician before starting intensive regimens or modifying prescribed medications.
            </p>
            <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
              {onCancelEdit && (
                <button
                  type="button"
                  onClick={onCancelEdit}
                  disabled={isGenerating}
                  className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={isGenerating}
                className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-emerald-600/20 transition-all inline-flex items-center justify-center gap-2.5"
              >
                {isGenerating ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    Crafting Your AI Longevity Plan...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate My Personalized Plan
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
