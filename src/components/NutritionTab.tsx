import React from 'react';
import {
  Apple,
  Ban,
  CheckCircle2,
  Clock,
  Egg,
  HeartPulse,
  Sparkles,
  Sun,
  Utensils,
} from 'lucide-react';
import { LongevityPlan } from '../types';

interface NutritionTabProps {
  plan: LongevityPlan;
}

export const NutritionTab: React.FC<NutritionTabProps> = ({ plan }) => {
  const { profileSnapshot } = plan;

  const dietBadge =
    profileSnapshot.dietCategory === 'vegetarian'
      ? 'Vegetarian'
      : `Non-Veg (${profileSnapshot.allowedMeats.join(', ')})`;

  const eggBadge =
    profileSnapshot.eggPreference === 'whole-eggs'
      ? 'Whole Eggs Allowed'
      : profileSnapshot.eggPreference === 'egg-whites-only'
      ? 'Egg Whites Only'
      : 'Strictly Egg-Free';

  return (
    <div className="space-y-8">
      {/* Diet Profile Summary Banner */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Utensils className="w-5 h-5 text-emerald-600" /> Personalized Longevity Meal Plan
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Crafted for Age {profileSnapshot.age}, tailored strictly to your dietary rules and current medical markers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5">
            <Apple className="w-3.5 h-3.5" /> {dietBadge}
          </span>
          <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold inline-flex items-center gap-1.5">
            <Egg className="w-3.5 h-3.5" /> {eggBadge}
          </span>
        </div>
      </div>

      {/* Meal Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {plan.meals.map((meal, index) => (
          <div
            key={index}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-extrabold uppercase tracking-wide">
                  {meal.mealType}
                </span>
                <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {meal.suggestedTiming}
                </span>
              </div>

              <h3 className="text-lg font-bold text-slate-900">{meal.dishTitle}</h3>

              <ul className="space-y-1.5">
                {meal.ingredientsAndPortions.map((ing, i) => (
                  <li key={i} className="text-sm text-slate-700 flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0" />
                    <span>{ing}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100">
              <div className="text-xs text-slate-600">
                <span className="font-bold text-slate-800">Key Nutrients: </span>
                {meal.nutritionHighlights}
              </div>

              <div className="rounded-xl bg-emerald-50/80 border border-emerald-100 p-3 text-xs text-emerald-900 flex items-start gap-2">
                <HeartPulse className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Medical & Longevity Benefit: </span>
                  {meal.medicalBenefitNote}
                </div>
              </div>

              {meal.alternativeOption && (
                <div className="text-xs text-slate-500 bg-slate-50 rounded-xl px-3 py-2">
                  <span className="font-semibold text-slate-700">Swap Option: </span>
                  {meal.alternativeOption}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Prioritize vs Limit Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Prioritize */}
        <div className="bg-white rounded-3xl border border-emerald-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" /> Superfoods to Prioritize Daily
          </h3>
          <div className="space-y-3">
            {plan.foodsToPrioritize.map((item, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-sm font-bold text-slate-900">{item.food}</div>
                <div className="text-xs text-slate-600 mt-0.5">{item.reason}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Limit or Avoid */}
        <div className="bg-white rounded-3xl border border-rose-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-extrabold text-rose-900 flex items-center gap-2">
            <Ban className="w-5 h-5 text-rose-600" /> Foods to Limit or Avoid
          </h3>
          <div className="space-y-3">
            {plan.foodsToLimitOrAvoid.map((item, i) => (
              <div key={i} className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-100">
                <div className="text-sm font-bold text-slate-900">{item.food}</div>
                <div className="text-xs text-slate-600 mt-0.5">{item.reason}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Vitamin D, B12, Sunlight & Micronutrient Guidance */}
      {plan.supplementAndSunlightGuidance.length > 0 && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-3xl border border-amber-200/80 p-6 space-y-4">
          <h3 className="text-base font-extrabold text-amber-950 flex items-center gap-2">
            <Sun className="w-5 h-5 text-amber-600" /> Sunlight, Vitamin D, Vitamin B12 & Micronutrient Strategy
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plan.supplementAndSunlightGuidance.map((g, idx) => (
              <div key={idx} className="bg-white/90 rounded-2xl p-4 border border-amber-200/60 space-y-1.5">
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-600" /> {g.topic}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed">{g.advice}</p>
                <p className="text-[11px] text-slate-400 italic">{g.disclaimer}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
