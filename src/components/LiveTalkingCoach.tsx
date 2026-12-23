import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellOff,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  PlayCircle,
  Radio,
  Send,
  SlidersHorizontal,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CoachVoiceSettings,
  DailyProgress,
  LongevityPlan,
  ReminderIntervalMinutes,
  UserProfile,
} from '../types';
import {
  buildLocalFallbackSpeech,
  evaluateScheduleAtTime,
  formatRelativeMinutes,
} from '../utils/timeCoach';
import {
  getAvailableEnglishVoices,
  isSpeechRecognitionSupported,
  speakCoachMessage,
  startVoiceRecognition,
  stopSpeaking,
  triggerBrowserNotification,
} from '../utils/speech';
import { fetchLiveCoachCheckIn } from '../services/geminiService';

interface LiveTalkingCoachProps {
  profile: UserProfile;
  plan: LongevityPlan;
  progress: DailyProgress;
  voiceSettings: CoachVoiceSettings;
  onUpdateVoiceSettings: (next: CoachVoiceSettings) => void;
  onMarkTasksCompleted: (taskIds: string[]) => void;
  onAddWaterGlasses: (delta: number) => void;
  onJumpToExercises: () => void;
}

export const LiveTalkingCoach: React.FC<LiveTalkingCoachProps> = ({
  profile,
  plan,
  progress,
  voiceSettings,
  onUpdateVoiceSettings,
  onMarkTasksCompleted,
  onAddWaterGlasses,
  onJumpToExercises,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const [coachTranscript, setCoachTranscript] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [isListening, setIsListening] = useState<boolean>(false);
  const [interimVoiceText, setInterimVoiceText] = useState<string>('');
  const [quickReplyInput, setQuickReplyInput] = useState<string>('');
  const [micError, setMicError] = useState<string | null>(null);
  const [showVoiceTuning, setShowVoiceTuning] = useState<boolean>(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [secondsUntilNextReminder, setSecondsUntilNextReminder] = useState<number>(
    voiceSettings.reminderIntervalMinutes * 60
  );

  const stopRecognitionRef = useRef<(() => void) | null>(null);
  const announcedTaskIdsTodayRef = useRef<Set<string>>(new Set());
  const hasRunInitialGreetingRef = useRef<boolean>(false);

  // Load browser TTS voices
  useEffect(() => {
    const loadVoices = () => setVoices(getAvailableEnglishVoices());
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      stopSpeaking();
      stopRecognitionRef.current?.();
    };
  }, []);

  // Tick real-time clock every 10 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 10_000);
    return () => clearInterval(timer);
  }, []);

  const evaluation = useMemo(
    () => evaluateScheduleAtTime(plan, progress, now),
    [plan, progress, now]
  );

  const speakOut = useCallback(
    (text: string, playChime = false) => {
      if (!voiceSettings.voiceEnabled) return;
      speakCoachMessage(text, {
        voiceURI: voiceSettings.preferredVoiceURI,
        rate: voiceSettings.speechRate,
        playChime,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      });
    },
    [voiceSettings.voiceEnabled, voiceSettings.preferredVoiceURI, voiceSettings.speechRate]
  );

  const runCoachCheckIn = useCallback(
    async (
      triggerReason:
        | 'scheduled-reminder'
        | 'exact-task-time'
        | 'manual-checkin'
        | 'user-voice-reply',
      userVoiceReply?: string,
      playChime = false
    ) => {
      setIsThinking(true);
      setMicError(null);
      const currentEval = evaluateScheduleAtTime(plan, progress, new Date());

      try {
        const aiResult = await fetchLiveCoachCheckIn({
          profile,
          evaluation: currentEval,
          progress,
          triggerReason,
          userVoiceReply,
        });

        if (aiResult.completedTaskIdsToMark.length > 0) {
          onMarkTasksCompleted(aiResult.completedTaskIdsToMark);
        }
        if (aiResult.waterGlassesToAdd > 0) {
          onAddWaterGlasses(aiResult.waterGlassesToAdd);
        }

        setCoachTranscript(aiResult.spokenMessage);
        speakOut(aiResult.spokenMessage, playChime);

        if (
          voiceSettings.browserNotificationsEnabled &&
          (triggerReason === 'scheduled-reminder' || triggerReason === 'exact-task-time')
        ) {
          void triggerBrowserNotification(
            `Live Longer Coach (${currentEval.currentTimeLabel})`,
            aiResult.spokenMessage
          );
        }
      } catch {
        // Instant resilient local fallback so the talking coach NEVER goes silent
        const fallback = buildLocalFallbackSpeech(profile, currentEval, progress);
        setCoachTranscript(fallback);
        speakOut(fallback, playChime);
      } finally {
        setIsThinking(false);
        if (voiceSettings.reminderIntervalMinutes > 0) {
          setSecondsUntilNextReminder(voiceSettings.reminderIntervalMinutes * 60);
        }
      }
    },
    [
      plan,
      progress,
      profile,
      onMarkTasksCompleted,
      onAddWaterGlasses,
      speakOut,
      voiceSettings.browserNotificationsEnabled,
      voiceSettings.reminderIntervalMinutes,
    ]
  );

  // Initial time-of-day briefing when plan opens
  useEffect(() => {
    if (hasRunInitialGreetingRef.current) return;
    hasRunInitialGreetingRef.current = true;

    const initialText = buildLocalFallbackSpeech(profile, evaluation, progress);
    setCoachTranscript(initialText);

    if (voiceSettings.autoCheckInOnLoad) {
      void runCoachCheckIn('manual-checkin', undefined, false);
    }
  }, [profile, evaluation, progress, voiceSettings.autoCheckInOnLoad, runCoachCheckIn]);

  // Reset countdown when reminder interval setting changes
  useEffect(() => {
    setSecondsUntilNextReminder(voiceSettings.reminderIntervalMinutes * 60);
  }, [voiceSettings.reminderIntervalMinutes]);

  // Regular interval countdown timer (every 1 second)
  useEffect(() => {
    if (voiceSettings.reminderIntervalMinutes <= 0) return;

    const interval = setInterval(() => {
      setSecondsUntilNextReminder((prev) => {
        if (prev <= 1) {
          void runCoachCheckIn('scheduled-reminder', undefined, true);
          return voiceSettings.reminderIntervalMinutes * 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [voiceSettings.reminderIntervalMinutes, runCoachCheckIn]);

  // Watch for exact task arrival time (within 1 minute of scheduled time)
  useEffect(() => {
    for (const ev of evaluation.dueNowItems) {
      if (
        Math.abs(ev.minutesDelta) <= 1 &&
        !announcedTaskIdsTodayRef.current.has(ev.item.id)
      ) {
        announcedTaskIdsTodayRef.current.add(ev.item.id);
        void runCoachCheckIn('exact-task-time', undefined, true);
        break;
      }
    }
  }, [evaluation.dueNowItems, runCoachCheckIn]);

  const handleToggleMute = () => {
    const nextEnabled = !voiceSettings.voiceEnabled;
    if (!nextEnabled) {
      stopSpeaking();
      setIsSpeaking(false);
    }
    onUpdateVoiceSettings({ ...voiceSettings, voiceEnabled: nextEnabled });
  };

  const handleToggleNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (!voiceSettings.browserNotificationsEnabled) {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateVoiceSettings({ ...voiceSettings, browserNotificationsEnabled: true });
      }
    } else {
      onUpdateVoiceSettings({ ...voiceSettings, browserNotificationsEnabled: false });
    }
  };

  const handleMicToggle = () => {
    if (isListening) {
      stopRecognitionRef.current?.();
      setIsListening(false);
      return;
    }

    setMicError(null);
    setInterimVoiceText('');
    setIsListening(true);

    const stopper = startVoiceRecognition({
      onInterim: (txt) => setInterimVoiceText(txt),
      onTranscript: (finalText) => {
        setInterimVoiceText('');
        void runCoachCheckIn('user-voice-reply', finalText, false);
      },
      onEnd: () => {
        setIsListening(false);
      },
      onError: (msg) => {
        setMicError(msg);
        setIsListening(false);
      },
    });

    stopRecognitionRef.current = stopper;
  };

  const handleQuickCompleteWithPraise = (taskId: string, taskTitle: string) => {
    onMarkTasksCompleted([taskId]);
    const praise = `Awesome job completing ${taskTitle}, ${profile.name}! I've checked that off your schedule for today.`;
    setCoachTranscript(praise);
    speakOut(praise, false);
  };

  const formatCountdown = (totalSecs: number): string => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
  };

  const attentionItems = [...evaluation.dueNowItems, ...evaluation.overdueItems];

  return (
    <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-emerald-950 to-teal-950 text-white shadow-xl border border-emerald-500/25 overflow-hidden">
      {/* Top Status Bar */}
      <div className="px-5 sm:px-7 py-3.5 bg-black/25 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-400" />
          </span>
          <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">
            Live Talking Personal Coach
          </span>
          <span className="text-white/30">&bull;</span>
          <span className="text-xs font-semibold text-emerald-100 inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-emerald-400" />
            {evaluation.currentTimeLabel} ({evaluation.greetingPeriod})
          </span>
        </div>

        {/* Auto-Reminder Interval & Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white/10 border border-white/15 rounded-xl px-2.5 py-1">
            <Radio className="w-3.5 h-3.5 text-emerald-300" />
            <select
              value={voiceSettings.reminderIntervalMinutes}
              onChange={(e) =>
                onUpdateVoiceSettings({
                  ...voiceSettings,
                  reminderIntervalMinutes: Number(e.target.value) as ReminderIntervalMinutes,
                })
              }
              className="bg-transparent text-xs font-bold text-white outline-none cursor-pointer"
              aria-label="Regular voice reminder interval"
            >
              <option value={15} className="text-slate-900">
                Remind every 15m
              </option>
              <option value={30} className="text-slate-900">
                Remind every 30m
              </option>
              <option value={60} className="text-slate-900">
                Remind every 60m
              </option>
              <option value={0} className="text-slate-900">
                Task times only
              </option>
            </select>
            {voiceSettings.reminderIntervalMinutes > 0 && (
              <span className="text-[11px] font-mono text-emerald-300 pl-1 border-l border-white/15">
                {formatCountdown(secondsUntilNextReminder)}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleToggleNotifications}
            className={`p-1.5 rounded-xl border text-xs transition-colors ${
              voiceSettings.browserNotificationsEnabled
                ? 'bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                : 'bg-white/10 border-white/15 text-slate-300 hover:bg-white/15'
            }`}
            title={
              voiceSettings.browserNotificationsEnabled
                ? 'Desktop reminder notifications ON'
                : 'Enable desktop reminder notifications'
            }
          >
            {voiceSettings.browserNotificationsEnabled ? (
              <Bell className="w-4 h-4" />
            ) : (
              <BellOff className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleToggleMute}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
              voiceSettings.voiceEnabled
                ? 'bg-emerald-500/25 border-emerald-400/40 text-emerald-200'
                : 'bg-rose-500/25 border-rose-400/40 text-rose-200'
            }`}
            title={voiceSettings.voiceEnabled ? 'Mute voice output' : 'Unmute voice output'}
          >
            {voiceSettings.voiceEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5" /> Voice ON
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" /> Muted
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShowVoiceTuning(!showVoiceTuning)}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200"
            title="Voice & speed settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional Voice Selection & Speed Drawer */}
      {showVoiceTuning && (
        <div className="px-5 sm:px-7 py-3 bg-black/35 border-b border-white/10 flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-emerald-200 font-semibold">Coach Voice:</span>
            <select
              value={voiceSettings.preferredVoiceURI}
              onChange={(e) =>
                onUpdateVoiceSettings({
                  ...voiceSettings,
                  preferredVoiceURI: e.target.value,
                })
              }
              className="bg-slate-800 border border-white/20 rounded-lg px-2.5 py-1 text-white max-w-[230px]"
            >
              <option value="">Auto (Best Natural Voice)</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-emerald-200 font-semibold">Speed:</span>
            {[0.9, 1.0, 1.1].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() =>
                  onUpdateVoiceSettings({ ...voiceSettings, speechRate: rate })
                }
                className={`px-2.5 py-1 rounded-lg font-bold ${
                  voiceSettings.speechRate === rate
                    ? 'bg-emerald-500 text-slate-950'
                    : 'bg-white/10 text-white hover:bg-white/20'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Talking Agent Console */}
      <div className="p-5 sm:p-7 space-y-6">
        <div className="flex flex-col md:flex-row items-start gap-5">
          {/* Animated Talking Coach Avatar */}
          <div className="flex items-center gap-4 shrink-0">
            <div
              className={`relative w-16 h-16 rounded-2xl flex items-center justify-center shadow-lg transition-all ${
                isSpeaking
                  ? 'bg-gradient-to-br from-emerald-400 to-teal-500 ring-4 ring-emerald-400/35 scale-105'
                  : isListening
                  ? 'bg-gradient-to-br from-rose-500 to-amber-500 ring-4 ring-rose-400/40 animate-pulse'
                  : 'bg-gradient-to-br from-emerald-600 to-teal-700'
              }`}
            >
              {isSpeaking ? (
                <div className="flex items-end gap-1 h-7">
                  <span className="w-1.5 bg-slate-950 rounded-full animate-bounce h-4" />
                  <span
                    className="w-1.5 bg-slate-950 rounded-full animate-bounce h-7"
                    style={{ animationDelay: '120ms' }}
                  />
                  <span
                    className="w-1.5 bg-slate-950 rounded-full animate-bounce h-5"
                    style={{ animationDelay: '240ms' }}
                  />
                  <span
                    className="w-1.5 bg-slate-950 rounded-full animate-bounce h-6"
                    style={{ animationDelay: '360ms' }}
                  />
                </div>
              ) : isListening ? (
                <Mic className="w-7 h-7 text-white" />
              ) : (
                <Sparkles className="w-7 h-7 text-white" />
              )}
            </div>
          </div>

          {/* Spoken Message Bubble & Action Buttons */}
          <div className="flex-1 min-w-0 space-y-4 w-full">
            <div className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 p-4 sm:p-5 relative">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                  {isThinking
                    ? 'Inspecting your schedule & clock...'
                    : isSpeaking
                    ? 'Coach is speaking aloud...'
                    : isListening
                    ? 'Listening to you — speak now...'
                    : `Time-of-Day Briefing (${evaluation.currentTimeLabel})`}
                </span>

                {isSpeaking && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking();
                      setIsSpeaking(false);
                    }}
                    className="text-xs font-bold text-rose-300 hover:text-rose-200 inline-flex items-center gap-1 bg-rose-500/20 px-2.5 py-1 rounded-lg"
                  >
                    <Square className="w-3 h-3 fill-current" /> Stop Voice
                  </button>
                )}
              </div>

              <p className="text-sm sm:text-base text-white/95 leading-relaxed font-medium">
                {isListening && interimVoiceText
                  ? `"${interimVoiceText}..."`
                  : coachTranscript ||
                    `Tap "Check In & Speak Now" and I will review every task assigned up to ${evaluation.currentTimeLabel}!`}
              </p>
            </div>

            {/* Interactive Controls Row: Check-In Now + Talk Back Mic + Text Reply */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <button
                type="button"
                disabled={isThinking}
                onClick={() => void runCoachCheckIn('manual-checkin', undefined, true)}
                className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all shrink-0"
              >
                <Volume2 className="w-4 h-4" />
                {isThinking ? 'Checking Schedule...' : 'Check In & Speak Status Now'}
              </button>

              {isSpeechRecognitionSupported() && (
                <button
                  type="button"
                  disabled={isThinking}
                  onClick={handleMicToggle}
                  className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 border transition-all shrink-0 ${
                    isListening
                      ? 'bg-rose-500 border-rose-400 text-white animate-pulse'
                      : 'bg-white/10 hover:bg-white/20 border-white/20 text-white'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-4 h-4" /> Stop Listening
                    </>
                  ) : (
                    <>
                      <Mic className="w-4 h-4 text-emerald-300" /> Talk Back to Coach
                    </>
                  )}
                </button>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!quickReplyInput.trim() || isThinking) return;
                  const txt = quickReplyInput.trim();
                  setQuickReplyInput('');
                  void runCoachCheckIn('user-voice-reply', txt, false);
                }}
                className="flex-1 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={quickReplyInput}
                  onChange={(e) => setQuickReplyInput(e.target.value)}
                  placeholder='Tell coach e.g. "I finished breakfast & 2 glasses of water"'
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/20 placeholder:text-emerald-200/50 text-white text-xs sm:text-sm outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={isThinking || !quickReplyInput.trim()}
                  className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white transition-colors"
                  title="Send update to coach"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

            {micError && (
              <p className="text-xs text-amber-300 bg-amber-500/15 border border-amber-400/30 rounded-xl px-3 py-2">
                {micError}
              </p>
            )}
          </div>
        </div>

        {/* Real-Time Time-of-Day Audit Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
            <div className="text-[11px] font-bold uppercase text-rose-300">
              Overdue by {evaluation.currentTimeLabel}
            </div>
            <div className="text-2xl font-extrabold mt-0.5 text-white">
              {evaluation.overdueItems.length}
            </div>
            <div className="text-[11px] text-emerald-200/70">
              {evaluation.overdueItems.length === 0
                ? 'Nothing missed!'
                : 'Needs your attention'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
            <div className="text-[11px] font-bold uppercase text-amber-300">
              Due Right Now
            </div>
            <div className="text-2xl font-extrabold mt-0.5 text-white">
              {evaluation.dueNowItems.length}
            </div>
            <div className="text-[11px] text-emerald-200/70 truncate">
              {evaluation.dueNowItems[0]?.item.title || 'Window clear'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
            <div className="text-[11px] font-bold uppercase text-emerald-300">
              Completed Today
            </div>
            <div className="text-2xl font-extrabold mt-0.5 text-white">
              {evaluation.completedItems.length}
              <span className="text-sm font-medium text-white/60">
                /{evaluation.evaluatedItems.length}
              </span>
            </div>
            <div className="text-[11px] text-emerald-200/70">Scheduled tasks done</div>
          </div>

          <div className="rounded-2xl bg-white/5 border border-white/10 p-3.5">
            <div className="text-[11px] font-bold uppercase text-sky-300">
              Hydration Pace
            </div>
            <div className="text-2xl font-extrabold mt-0.5 text-white">
              {progress.waterGlasses}
              <span className="text-sm font-medium text-white/60">
                /{evaluation.expectedWaterByNow} due
              </span>
            </div>
            <div className="text-[11px] text-emerald-200/70">
              Target by {evaluation.currentTimeLabel}
            </div>
          </div>
        </div>

        {/* Immediate Action Cards for Due-Now & Overdue Tasks */}
        {attentionItems.length > 0 && (
          <div className="space-y-2.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" /> Tasks Assigned for Current / Earlier Time Still Unchecked ({attentionItems.length})
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {attentionItems.slice(0, 4).map((ev) => {
                const isMovement =
                  ev.item.category === 'exercise' || ev.item.category === 'mobility';
                return (
                  <div
                    key={ev.item.id}
                    className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                      ev.status === 'due-now'
                        ? 'bg-emerald-500/15 border-emerald-400/40'
                        : 'bg-amber-500/10 border-amber-400/30'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded ${
                            ev.status === 'due-now'
                              ? 'bg-emerald-400 text-slate-950'
                              : 'bg-amber-400 text-slate-950'
                          }`}
                        >
                          {ev.status === 'due-now' ? 'DUE NOW' : 'OVERDUE'}
                        </span>
                        <span className="text-xs font-bold text-emerald-100">
                          {ev.item.timeOfDay} ({formatRelativeMinutes(ev.minutesDelta)})
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white truncate mt-1">
                        {ev.item.title}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {isMovement && (
                        <button
                          type="button"
                          onClick={onJumpToExercises}
                          className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white"
                          title="Watch exercise video"
                        >
                          <PlayCircle className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handleQuickCompleteWithPraise(ev.item.id, ev.item.title)
                        }
                        className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Done
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
