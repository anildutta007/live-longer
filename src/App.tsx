import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  ChatMessage,
  CoachVoiceSettings,
  DailyProgress,
  LongevityPlan,
  UserProfile,
} from './types';
import {
  calculateStreakDays,
  loadChatHistory,
  loadLongevityPlan,
  loadTodayProgress,
  loadUserProfile,
  loadVoiceSettings,
  saveChatHistory,
  saveLongevityPlan,
  saveTodayProgress,
  saveUserProfile,
  saveVoiceSettings,
} from './utils/storage';
import { generatePersonalizedLongevityPlan } from './services/geminiService';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import { ProfileWizard } from './components/ProfileWizard';
import { LiveTalkingCoach } from './components/LiveTalkingCoach';
import { DailyTimelineTab } from './components/DailyTimelineTab';
import { ExerciseVideosTab } from './components/ExerciseVideosTab';
import { NutritionTab } from './components/NutritionTab';
import { LongevityCoachTab } from './components/LongevityCoachTab';

type ActiveTab = 'timeline' | 'exercises' | 'nutrition' | 'longevity';

export const App: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile | null>(() => loadUserProfile());
  const [plan, setPlan] = useState<LongevityPlan | null>(() => loadLongevityPlan());
  const [progress, setProgress] = useState<DailyProgress>(() => loadTodayProgress());
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => loadChatHistory());
  const [voiceSettings, setVoiceSettings] = useState<CoachVoiceSettings>(() =>
    loadVoiceSettings()
  );

  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [isEditingProfile, setIsEditingProfile] = useState<boolean>(!loadLongevityPlan());
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const streakDays = useMemo(() => calculateStreakDays(), [progress]);

  const completionPercent = useMemo(() => {
    if (!plan) return 0;
    const total = plan.dailySchedule.length + plan.exercises.length;
    if (total === 0) return 0;
    const done =
      progress.completedScheduleIds.length + progress.completedExerciseIds.length;
    return Math.min(100, Math.round((done / total) * 100));
  }, [plan, progress]);

  const runPlanGeneration = async (targetProfile: UserProfile) => {
    setIsGenerating(true);
    setErrorBanner(null);
    try {
      const freshPlan = await generatePersonalizedLongevityPlan(targetProfile);
      saveLongevityPlan(freshPlan);
      setPlan(freshPlan);
      setIsEditingProfile(false);
      setActiveTab('timeline');
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : 'Failed to generate plan right now. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmitProfile = async (updatedProfile: UserProfile) => {
    saveUserProfile(updatedProfile);
    setProfile(updatedProfile);
    await runPlanGeneration(updatedProfile);
  };

  const handleRegeneratePlan = () => {
    if (!profile) return;
    void runPlanGeneration(profile);
  };

  const handleToggleScheduleItem = (id: string) => {
    const exists = progress.completedScheduleIds.includes(id);
    const updated: DailyProgress = {
      ...progress,
      completedScheduleIds: exists
        ? progress.completedScheduleIds.filter((x) => x !== id)
        : [...progress.completedScheduleIds, id],
    };
    setProgress(updated);
    saveTodayProgress(updated);
  };

  const handleMarkTasksCompleted = (taskIds: string[]) => {
    if (taskIds.length === 0) return;
    setProgress((prev) => {
      const merged = Array.from(new Set([...prev.completedScheduleIds, ...taskIds]));
      const updated: DailyProgress = {
        ...prev,
        completedScheduleIds: merged,
      };
      saveTodayProgress(updated);
      return updated;
    });
  };

  const handleAddWaterGlasses = (delta: number) => {
    if (delta <= 0) return;
    setProgress((prev) => {
      const updated: DailyProgress = {
        ...prev,
        waterGlasses: Math.max(0, Math.min(12, prev.waterGlasses + delta)),
      };
      saveTodayProgress(updated);
      return updated;
    });
  };

  const handleToggleExerciseDone = (exerciseId: string) => {
    const exists = progress.completedExerciseIds.includes(exerciseId);
    const updated: DailyProgress = {
      ...progress,
      completedExerciseIds: exists
        ? progress.completedExerciseIds.filter((x) => x !== exerciseId)
        : [...progress.completedExerciseIds, exerciseId],
    };
    setProgress(updated);
    saveTodayProgress(updated);
  };

  const handleSetWaterGlasses = (glasses: number) => {
    const updated: DailyProgress = {
      ...progress,
      waterGlasses: Math.max(0, Math.min(12, glasses)),
    };
    setProgress(updated);
    saveTodayProgress(updated);
  };

  const handleUpdateVoiceSettings = (next: CoachVoiceSettings) => {
    setVoiceSettings(next);
    saveVoiceSettings(next);
  };

  const handleUpdateChat = (messages: ChatMessage[]) => {
    setChatHistory(messages);
    saveChatHistory(messages);
  };

  const handleResetAll = () => {
    setProfile(null);
    setPlan(null);
    setProgress(loadTodayProgress());
    setChatHistory([]);
    setVoiceSettings(loadVoiceSettings());
    setIsEditingProfile(true);
    setErrorBanner(null);
  };

  const tabs: { id: ActiveTab; label: string; icon: React.ElementType; count?: string }[] = [
    {
      id: 'timeline',
      label: 'Daily Routine',
      icon: CalendarCheck,
      count: plan
        ? `${progress.completedScheduleIds.length}/${plan.dailySchedule.length}`
        : undefined,
    },
    {
      id: 'exercises',
      label: 'Exercise Videos',
      icon: PlayCircle,
      count: plan
        ? `${progress.completedExerciseIds.length}/${plan.exercises.length}`
        : undefined,
    },
    {
      id: 'nutrition',
      label: 'Food & Diet Plan',
      icon: Utensils,
    },
    {
      id: 'longevity',
      label: 'Disease-Free Future & Q&A',
      icon: ShieldCheck,
    },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header
        profile={profile}
        hasPlan={Boolean(plan)}
        streakDays={streakDays}
        completionPercent={completionPercent}
        isGenerating={isGenerating}
        onEditProfile={() => setIsEditingProfile(true)}
        onRegeneratePlan={handleRegeneratePlan}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Generating Overlay */}
      {isGenerating && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border border-emerald-100 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-pulse">
              <Sparkles className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              Activating Your Talking Longevity Coach...
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gemini AI is building your time-of-day routine, matching physical-therapy exercise videos for Age {profile?.age}, and preparing your live talking coach.
            </p>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 w-2/3 animate-pulse rounded-full" />
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {errorBanner && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start gap-3 text-rose-900 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorBanner}</span>
          </div>
        )}

        {isEditingProfile || !plan || !profile ? (
          <ProfileWizard
            initialProfile={profile}
            onSubmitProfile={handleSubmitProfile}
            isGenerating={isGenerating}
            onCancelEdit={plan ? () => setIsEditingProfile(false) : undefined}
          />
        ) : (
          <>
            {/* Always-On Live Talking Time-of-Day Personal Coach */}
            <LiveTalkingCoach
              profile={profile}
              plan={plan}
              progress={progress}
              voiceSettings={voiceSettings}
              onUpdateVoiceSettings={handleUpdateVoiceSettings}
              onMarkTasksCompleted={handleMarkTasksCompleted}
              onAddWaterGlasses={handleAddWaterGlasses}
              onJumpToExercises={() => setActiveTab('exercises')}
            />

            {/* Navigation Tabs */}
            <nav className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm flex overflow-x-auto gap-1.5">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 min-w-fit px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-all ${
                      active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                    {tab.count && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] ${
                          active
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tab.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Active Tab View */}
            {activeTab === 'timeline' && (
              <DailyTimelineTab
                plan={plan}
                progress={progress}
                voiceSettings={voiceSettings}
                onToggleScheduleItem={handleToggleScheduleItem}
                onSetWaterGlasses={handleSetWaterGlasses}
                onJumpToExercises={() => setActiveTab('exercises')}
              />
            )}

            {activeTab === 'exercises' && (
              <ExerciseVideosTab
                plan={plan}
                progress={progress}
                onToggleExerciseDone={handleToggleExerciseDone}
              />
            )}

            {activeTab === 'nutrition' && <NutritionTab plan={plan} />}

            {activeTab === 'longevity' && (
              <LongevityCoachTab
                profile={profile}
                plan={plan}
                chatHistory={chatHistory}
                onUpdateChatHistory={handleUpdateChat}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-5 px-4 text-center text-xs text-slate-400">
        Live Longer &mdash; Live Talking Time-of-Day Longevity, Nutrition &amp; Mobility Coach &bull; Private Local Browser Storage &bull; Not a substitute for professional medical diagnosis
      </footer>

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onResetAll={handleResetAll}
      />
    </div>
  );
};

export default App;
