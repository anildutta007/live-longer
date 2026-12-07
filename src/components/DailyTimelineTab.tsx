import React from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Droplets,
  Dumbbell,
  Moon,
  PlayCircle,
  Sun,
  Utensils,
  AlertTriangle,
} from 'lucide-react';
import { DailyProgress, DailyScheduleItem, LongevityPlan } from '../types';

interface DailyTimelineTabProps {
  plan: LongevityPlan;
  progress: DailyProgress;
  onToggleScheduleItem: (id: string) => void;
  onSetWaterGlasses: (glasses: number) => void;
  onJumpToExercises: () => void;
}

function getCategoryStyle(category: DailyScheduleItem['category']) {
  switch (category) {
    case 'mobility':
      return {
        icon: Dumbbell,
        badge: 'Mobility & Joints',
        classes: 'bg-teal-100 text-teal-800 border-teal-200',
      };
    case 'exercise':
      return {
        icon: Dumbbell,
        badge: 'Strength & Cardio',
        classes: 'bg-emerald-100 text-emerald-800 border-emerald-200',
      };
    case 'nutrition':
      return {
        icon: Utensils,
        badge: 'Therapeutic Meal',
        classes: 'bg-amber-100 text-amber-800 border-amber-200',
      };
    case 'sunlight-hydration':
      return {
        icon: Sun,
        badge: 'Sunlight & Hydration',
        classes: 'bg-orange-100 text-orange-800 border-orange-200',
      };
    case 'recovery':
    default:
      return {
        icon: Moon,
        badge: 'Sleep & Recovery',
        classes: 'bg-indigo-100 text-indigo-800 border-indigo-200',
      };
  }
}

export const DailyTimelineTab: React.FC<DailyTimelineTabProps> = ({
  plan,
  progress,
  onToggleScheduleItem,
  onSetWaterGlasses,
  onJumpToExercises,
}) => {
  const completedCount = progress.completedScheduleIds.length;
  const totalCount = plan.dailySchedule.length;
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Executive Summary & Age Headline */}
      <div className="bg-gradient-to-br from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-400/20 text-emerald-200 text-xs font-bold">
              Age {plan.profileSnapshot.age} Blueprint &bull; {plan.ageStageHeadline}
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold">
              Hello {plan.profileSnapshot.name}, here is your Daily Longevity Plan
            </h2>
            <p className="text-emerald-100/90 text-sm leading-relaxed">
              {plan.executiveSummary}
            </p>
          </div>

          {/* Daily Completion Ring / Card */}
          <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 shrink-0 min-w-[190px]">
            <div className="text-xs text-emerald-200 font-semibold">Today&apos;s Routine</div>
            <div className="text-3xl font-extrabold mt-1">
              {completedCount}
              <span className="text-base font-medium text-emerald-200"> / {totalCount}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-white/15 mt-2.5 overflow-hidden">
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="text-[11px] text-emerald-200 mt-1.5">
              Tap items below as you complete them
            </div>
          </div>
        </div>

        {/* Key Medical Alerts */}
        {plan.keyMedicalAlerts.length > 0 && (
          <div className="mt-6 pt-5 border-t border-white/15 grid grid-cols-1 md:grid-cols-2 gap-3">
            {plan.keyMedicalAlerts.map((alert, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 bg-white/10 rounded-xl px-3.5 py-2.5 text-xs text-emerald-50"
              >
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <span>{alert}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hydration Quick Tracker */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
            <Droplets className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Joint Lubrication & Metabolic Hydration
            </h3>
            <p className="text-xs text-slate-500">
              Aim for 8 glasses of water spread steadily across the day ({progress.waterGlasses}/8 today)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((g) => {
            const filled = g <= progress.waterGlasses;
            return (
              <button
                key={g}
                type="button"
                onClick={() => onSetWaterGlasses(g === progress.waterGlasses ? g - 1 : g)}
                className={`w-8 h-8 rounded-xl text-xs font-bold transition-all ${
                  filled
                    ? 'bg-sky-500 text-white shadow-sm shadow-sky-500/30'
                    : 'bg-slate-100 text-slate-500 hover:bg-sky-50'
                }`}
                title={`Log ${g} glass${g > 1 ? 'es' : ''}`}
              >
                {g}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Timeline Checklist */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Clock className="w-4 h-4 text-emerald-600" /> Hour-by-Hour Daily Flow
          </h3>
          <span className="text-xs text-slate-500">Saved automatically on this device</span>
        </div>

        {plan.dailySchedule.map((item) => {
          const isDone = progress.completedScheduleIds.includes(item.id);
          const style = getCategoryStyle(item.category);
          const Icon = style.icon;
          const isMovement = item.category === 'exercise' || item.category === 'mobility';

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 sm:p-5 transition-all ${
                isDone
                  ? 'bg-emerald-50/50 border-emerald-200/80 opacity-85'
                  : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <button
                  type="button"
                  onClick={() => onToggleScheduleItem(item.id)}
                  className="mt-0.5 text-emerald-600 hover:scale-110 transition-transform shrink-0"
                  aria-label={isDone ? 'Mark incomplete' : 'Mark complete'}
                >
                  {isDone ? (
                    <CheckCircle2 className="w-6 h-6 fill-emerald-600 text-white" />
                  ) : (
                    <Circle className="w-6 h-6 text-slate-300 hover:text-emerald-500" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="text-xs font-extrabold text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                      {item.timeOfDay}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg border inline-flex items-center gap-1 ${style.classes}`}
                    >
                      <Icon className="w-3 h-3" /> {style.badge}
                    </span>
                  </div>

                  <h4
                    className={`text-base font-bold ${
                      isDone ? 'line-through text-slate-500' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </h4>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-emerald-800 bg-emerald-50/80 px-3 py-1.5 rounded-xl border border-emerald-100">
                      <span className="font-bold">Why it helps you:</span> {item.whyItMattersForYou}
                    </p>

                    {isMovement && (
                      <button
                        type="button"
                        onClick={onJumpToExercises}
                        className="text-xs font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100/70 hover:bg-emerald-100 transition-colors"
                      >
                        <PlayCircle className="w-3.5 h-3.5" /> Watch Exercise Videos
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
