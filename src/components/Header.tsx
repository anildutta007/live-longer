import React from 'react';
import {
  Flame,
  HeartPulse,
  KeyRound,
  RefreshCw,
  Settings,
  UserPen,
} from 'lucide-react';
import { UserProfile } from '../types';

interface HeaderProps {
  profile: UserProfile | null;
  hasPlan: boolean;
  hasApiKey: boolean;
  streakDays: number;
  completionPercent: number;
  isGenerating: boolean;
  onEditProfile: () => void;
  onRegeneratePlan: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  profile,
  hasPlan,
  hasApiKey,
  streakDays,
  completionPercent,
  isGenerating,
  onEditProfile,
  onRegeneratePlan,
  onOpenSettings,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        {/* Brand */}
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 text-white flex items-center justify-center shadow-md shadow-emerald-600/20">
            <HeartPulse className="w-5 h-5" />
          </div>
          <div>
            <div className="font-extrabold text-slate-900 tracking-tight leading-none text-base sm:text-lg">
              Live Longer
            </div>
            <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
              Longevity &bull; Nutrition &bull; Mobility
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {profile && hasPlan && (
            <>
              {/* Streak & Daily Progress Pill */}
              <div className="hidden md:flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1 text-amber-600">
                  <Flame className="w-3.5 h-3.5 fill-amber-500" />
                  {streakDays}d streak
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-emerald-700">{completionPercent}% today</span>
              </div>

              <button
                type="button"
                onClick={onEditProfile}
                disabled={isGenerating}
                className="px-3 py-2 rounded-xl border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                title="Edit Age, Diet or Medical Profile"
              >
                <UserPen className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">
                  {profile.name} ({profile.age}y)
                </span>
              </button>

              <button
                type="button"
                onClick={onRegeneratePlan}
                disabled={isGenerating}
                className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                title="Generate a fresh AI daily plan"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Refresh Plan</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              hasApiKey
                ? 'border-slate-200 hover:bg-slate-50 text-slate-700'
                : 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900'
            }`}
            title="Gemini API Key & Local Storage Settings"
          >
            {hasApiKey ? (
              <Settings className="w-4 h-4 text-slate-600" />
            ) : (
              <>
                <KeyRound className="w-3.5 h-3.5 text-amber-600" />
                <span>API Key</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
