import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Dumbbell,
  ExternalLink,
  Library,
  Play,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { DailyProgress, LongevityPlan } from '../types';
import { VERIFIED_EXERCISE_CATALOG, resolveCatalogVideo } from '../data/exerciseCatalog';

interface ExerciseVideosTabProps {
  plan: LongevityPlan;
  progress: DailyProgress;
  onToggleExerciseDone: (exerciseId: string) => void;
}

export const ExerciseVideosTab: React.FC<ExerciseVideosTabProps> = ({
  plan,
  progress,
  onToggleExerciseDone,
}) => {
  // Open the first exercise's embedded player automatically so video is front & center
  const [playingIds, setPlayingIds] = useState<Record<string, boolean>>(() => {
    const first = plan.exercises[0]?.id;
    return first ? { [first]: true } : {};
  });

  const [showLibrary, setShowLibrary] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<string>('All');
  const [libraryPlayingId, setLibraryPlayingId] = useState<string | null>(null);

  const togglePlay = (id: string) => {
    setPlayingIds((prev) => ({ ...prev, [id]: true }));
  };

  const categories = [
    'All',
    'Mobility & Joints',
    'Strength & Bone Density',
    'Balance & Fall Prevention',
    'Cardio & Metabolic',
    'Posture & Core',
    'Recovery & Breathing',
  ];

  const filteredCatalog =
    libraryFilter === 'All'
      ? VERIFIED_EXERCISE_CATALOG
      : VERIFIED_EXERCISE_CATALOG.filter((c) => c.category === libraryFilter);

  const doneCount = progress.completedExerciseIds.length;

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-600" /> Age {plan.profileSnapshot.age} Mobility & Strength Video Guides
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Watch each embedded physical-therapy demonstration video, follow the form cues, and check off completed movements.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold shrink-0">
          Completed Today: {doneCount} / {plan.exercises.length}
        </div>
      </div>

      {/* Personalized AI Exercise Cards with Embedded YouTube Players */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {plan.exercises.map((ex) => {
          const catalogMatch = resolveCatalogVideo(ex.catalogExerciseId, ex.name);
          const videoId = ex.youtubeVideoId || catalogMatch?.videoId;
          const isPlaying = Boolean(playingIds[ex.id]);
          const isDone = progress.completedExerciseIds.includes(ex.id);
          const youtubeUrl = videoId
            ? `https://www.youtube.com/watch?v=${videoId}`
            : `https://www.youtube.com/results?search_query=${encodeURIComponent(
                ex.youtubeSearchQuery || ex.name
              )}`;

          return (
            <div
              key={ex.id}
              className={`rounded-3xl border overflow-hidden transition-all flex flex-col justify-between ${
                isDone
                  ? 'bg-emerald-50/40 border-emerald-300 shadow-sm'
                  : 'bg-white border-slate-200 shadow-md'
              }`}
            >
              <div>
                {/* Embedded YouTube Video Area */}
                <div className="relative aspect-video bg-slate-900 w-full overflow-hidden">
                  {videoId ? (
                    isPlaying ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
                        title={`${ex.name} demonstration video`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => togglePlay(ex.id)}
                        className="group relative w-full h-full block text-left"
                        aria-label={`Play ${ex.name} demonstration video`}
                      >
                        <img
                          src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`}
                          alt={ex.name}
                          className="w-full h-full object-cover opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-900/25 to-transparent" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-16 h-16 rounded-full bg-emerald-600 group-hover:bg-emerald-500 text-white flex items-center justify-center shadow-xl shadow-slate-950/50 group-hover:scale-110 transition-transform">
                            <Play className="w-7 h-7 fill-white ml-0.5" />
                          </div>
                        </div>
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white text-xs">
                          <span className="font-semibold truncate pr-2">
                            {catalogMatch?.videoTitle || ex.name}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-black/60 text-[11px] shrink-0">
                            Tap to Play Video
                          </span>
                        </div>
                      </button>
                    )
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-white">
                      <p className="text-sm font-semibold mb-3">{ex.name}</p>
                      <a
                        href={youtubeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        Watch Demo on YouTube <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}
                </div>

                {/* Content Body */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-lg bg-teal-100 text-teal-800 text-[11px] font-bold">
                          {ex.category}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                            ex.intensity === 'Gentle'
                              ? 'bg-sky-100 text-sky-800'
                              : ex.intensity === 'Moderate'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {ex.intensity} Intensity
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-slate-900">{ex.name}</h3>
                      <p className="text-xs font-bold text-emerald-700 mt-0.5">
                        {ex.setsAndReps} &bull; {ex.frequency}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleExerciseDone(ex.id)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-all ${
                        isDone
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-slate-50 border-slate-200 hover:border-emerald-400 text-slate-700'
                      }`}
                    >
                      {isDone ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Done
                        </>
                      ) : (
                        <>
                          <Circle className="w-4 h-4" /> Mark Done
                        </>
                      )}
                    </button>
                  </div>

                  {/* Why recommended for age/health */}
                  <div className="rounded-2xl bg-emerald-50/80 border border-emerald-100 p-3.5 text-xs text-emerald-950">
                    <span className="font-bold inline-flex items-center gap-1 text-emerald-800">
                      <Sparkles className="w-3.5 h-3.5" /> Personalized Benefit:{' '}
                    </span>
                    {ex.whyRecommendedForAgeAndHealth}
                  </div>

                  {/* Step-by-step form */}
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                      Step-by-Step Form Cues
                    </h4>
                    <ol className="space-y-1.5">
                      {ex.stepByStepForm.map((step, sIdx) => (
                        <li key={sIdx} className="text-xs sm:text-sm text-slate-700 flex gap-2.5">
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                            {sIdx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>
              </div>

              {/* Footer Safety + Direct YouTube Link */}
              <div className="px-5 sm:px-6 pb-5 pt-2 space-y-3">
                <div className="rounded-xl bg-amber-50/80 border border-amber-200/70 p-3 flex items-start gap-2 text-xs text-amber-900">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Safety Tip: </span>
                    {ex.safetyPrecautions}
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>
                    {catalogMatch ? `Demo by ${catalogMatch.channelName}` : 'Physical Therapy Demo'}
                  </span>
                  <a
                    href={youtubeUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 hover:underline font-semibold inline-flex items-center gap-1"
                  >
                    Open in YouTube <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bonus: Full 24-Exercise Verified Mobility Library */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Library className="w-5 h-5 text-teal-600" /> Bonus Mobility & Longevity Video Library (24 Verified Demos)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Want extra stretches or gentle joint movements today? Browse all 24 physical-therapy video guides.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLibrary(!showLibrary)}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors shrink-0"
          >
            {showLibrary ? 'Hide Extra Library' : 'Explore All 24 Videos'}
          </button>
        </div>

        {showLibrary && (
          <div className="space-y-5 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setLibraryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    libraryFilter === cat
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCatalog.map((entry) => {
                const active = libraryPlayingId === entry.id;
                return (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50 flex flex-col justify-between"
                  >
                    <div className="aspect-video bg-slate-900 relative">
                      {active ? (
                        <iframe
                          className="w-full h-full"
                          src={`https://www.youtube.com/embed/${entry.videoId}?autoplay=1&rel=0`}
                          title={entry.name}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setLibraryPlayingId(entry.id)}
                          className="w-full h-full relative group block"
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${entry.videoId}/hqdefault.jpg`}
                            alt={entry.name}
                            className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                            <div className="w-12 h-12 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                              <Play className="w-5 h-5 fill-white ml-0.5" />
                            </div>
                          </div>
                        </button>
                      )}
                    </div>
                    <div className="p-4 space-y-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-700 bg-teal-100 px-2 py-0.5 rounded">
                        {entry.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">{entry.name}</h4>
                      <p className="text-xs text-slate-600">{entry.defaultDurationOrReps}</p>
                      <p className="text-[11px] text-slate-400">{entry.goodForAges}</p>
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
