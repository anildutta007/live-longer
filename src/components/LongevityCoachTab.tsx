import React, { useState } from 'react';
import {
  Activity,
  Bot,
  MessageSquareHeart,
  Send,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { ChatMessage, LongevityPlan, UserProfile } from '../types';
import { askLongevityCoach } from '../services/geminiService';

interface LongevityCoachTabProps {
  profile: UserProfile;
  plan: LongevityPlan;
  apiKey: string;
  chatHistory: ChatMessage[];
  onUpdateChatHistory: (messages: ChatMessage[]) => void;
  onOpenSettings: () => void;
}

export const LongevityCoachTab: React.FC<LongevityCoachTabProps> = ({
  profile,
  plan,
  apiKey,
  chatHistory,
  onUpdateChatHistory,
  onOpenSettings,
}) => {
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const starterPrompts = [
    `What preventive lab tests should I track yearly at age ${profile.age}?`,
    `Give me a quick 5-minute morning stiffness routine for my joints.`,
    `Suggest 3 quick evening snacks that fit my exact diet and medical profile.`,
    `How do I protect my knees, spine, and balance over the next 20 years?`,
  ];

  const handleSend = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isSending) return;

    if (!apiKey.trim()) {
      onOpenSettings();
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...chatHistory, userMsg];
    onUpdateChatHistory(nextHistory);
    setInput('');
    setError(null);
    setIsSending(true);

    try {
      const reply = await askLongevityCoach(profile, plan, nextHistory, trimmed, apiKey);
      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateChatHistory([...nextHistory, botMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reach Gemini Coach.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Future Disease-Free & Mobility Longevity Pillars */}
      <div className="space-y-4">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" /> Your Future Disease-Free & Lifelong Mobility Blueprint
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            High-leverage habits and preventive screenings designed for Age {profile.age} so you stay strong, sharp, and independent for decades.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {plan.longevityBlueprint.map((pillar, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold inline-flex items-center gap-1">
                    <Stethoscope className="w-3.5 h-3.5" /> {pillar.category}
                  </span>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-lg">
                    {pillar.frequency}
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{pillar.title}</h3>
                <p className="text-sm text-slate-700 font-medium leading-relaxed">
                  {pillar.actionableHabit}
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-500">
                <span className="font-bold text-slate-700">Why it prevents decline: </span>
                {pillar.scientificRationale}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Interactive AI Longevity Coach */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-700 to-teal-700 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <MessageSquareHeart className="w-5 h-5" />
            <div>
              <h3 className="text-base font-bold">Ask Your Gemini Longevity Coach</h3>
              <p className="text-xs text-emerald-100">
                Knows your age ({profile.age}), diet rules, egg preference, and medical conditions
              </p>
            </div>
          </div>
          {chatHistory.length > 0 && (
            <button
              type="button"
              onClick={() => onUpdateChatHistory([])}
              className="text-xs text-emerald-100 hover:text-white inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-white/10"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Chat
            </button>
          )}
        </div>

        <div className="p-6 space-y-4">
          {/* Starter Prompts */}
          <div className="flex flex-wrap gap-2">
            {starterPrompts.map((p, i) => (
              <button
                key={i}
                type="button"
                disabled={isSending}
                onClick={() => handleSend(p)}
                className="text-left text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200/80 transition-colors inline-flex items-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>{p}</span>
              </button>
            ))}
          </div>

          {/* Messages Feed */}
          <div className="max-h-96 overflow-y-auto space-y-3 py-2">
            {chatHistory.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-sm">
                Tap a question above or ask anything about meals, blood work, joint mobility, or healthy aging!
              </div>
            ) : (
              chatHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-2xl rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-emerald-600 text-white rounded-br-sm'
                        : 'bg-slate-100 text-slate-800 border border-slate-200 rounded-bl-sm'
                    }`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="text-[11px] font-bold text-emerald-700 mb-1 flex items-center gap-1">
                        <Bot className="w-3.5 h-3.5" /> Gemini Longevity Coach
                      </div>
                    )}
                    {msg.text}
                  </div>
                </div>
              ))
            )}
            {isSending && (
              <div className="flex justify-start">
                <div className="bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3 text-xs font-semibold text-slate-600 inline-flex items-center gap-2">
                  <Activity className="w-4 h-4 text-emerald-600 animate-spin" />
                  Thinking with your health profile...
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
              {error}
            </div>
          )}

          {/* Input Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-center gap-2 pt-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about foods, exercises, lab values, or joint soreness..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 outline-none text-sm"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Ask</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
