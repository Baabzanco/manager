import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  CheckSquare,
  Square,
  Plus,
  Film,
  Calendar,
  Activity,
  FileText,
  Lightbulb,
  Edit3,
  Clock,
} from 'lucide-react';
import type {
  AnalyticsSnapshot,
  Channel,
  ContentIdea,
  CoverId,
  Episode,
  NavSection,
  ProductionAsset,
  ProductionTask,
  ResearchSource,
  WorkspaceNote,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS } from '../../db/database';
import { ChannelAvatar } from '../channels/ChannelAvatar';

interface OverviewViewProps {
  activeChannel: Channel | null;
  ideas: ContentIdea[];
  episodes: Episode[];
  sources: ResearchSource[];
  assets: ProductionAsset[];
  analytics: AnalyticsSnapshot[];
  tasks: ProductionTask[];
  notes: WorkspaceNote[];
  t: Translations;
  onNavigate: (section: NavSection) => void;
  onEditChannel?: (channel: Channel) => void;
  onOpenEpisode: (id: string) => void;
  onOpenIdea: (id: string) => void;
  onOpenSource: (id: string) => void;
  onOpenAsset: (id: string) => void;
  onCreateEpisode: () => void;
  onCreateIdea: () => void;
  onToggleTask: (task: ProductionTask) => void;
  onOpenNote: (id: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  activeChannel,
  ideas,
  episodes,
  sources,
  assets,
  tasks,
  notes,
  t,
  onNavigate,
  onEditChannel,
  onOpenEpisode,
  onOpenIdea,
  onOpenSource,
  onOpenAsset,
  onCreateEpisode,
  onCreateIdea,
  onToggleTask,
  onOpenNote,
}) => {
  const activeEpisodes = episodes.filter(
    (e) => e.stage !== 'published' && e.stage !== 'analytics_review'
  );
  const publishedCount = episodes.filter(
    (e) => e.stage === 'published' || e.stage === 'analytics_review'
  ).length;
  const openTasks = tasks.filter((tsk) => tsk.status !== 'done');

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortedOpenTasks = [...openTasks]
    .sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority])
    .slice(0, 6);

  const upcomingQueue = [...activeEpisodes]
    .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'))
    .slice(0, 5);

  const recentActivity = useMemo(() => {
    const events: Array<{
      id: string;
      module: string;
      title: string;
      updatedAt: number;
      onClick: () => void;
    }> = [];

    episodes.forEach((ep) =>
      events.push({
        id: `ep-${ep.id}`,
        module: t.nav.episodes,
        title: ep.title || t.common.untitled,
        updatedAt: ep.updatedAt,
        onClick: () => onOpenEpisode(ep.id),
      })
    );
    ideas.forEach((idea) =>
      events.push({
        id: `idea-${idea.id}`,
        module: t.nav.ideas,
        title: idea.title || t.common.untitled,
        updatedAt: idea.updatedAt,
        onClick: () => onOpenIdea(idea.id),
      })
    );
    sources.forEach((src) =>
      events.push({
        id: `src-${src.id}`,
        module: t.nav.sources,
        title: src.title || t.common.untitled,
        updatedAt: src.updatedAt,
        onClick: () => onOpenSource(src.id),
      })
    );
    assets.forEach((ast) =>
      events.push({
        id: `ast-${ast.id}`,
        module: t.nav.assets,
        title: ast.title || t.common.untitled,
        updatedAt: ast.updatedAt,
        onClick: () => onOpenAsset(ast.id),
      })
    );
    notes.forEach((note) =>
      events.push({
        id: `note-${note.id}`,
        module: t.nav.notes,
        title: note.title || t.common.untitled,
        updatedAt: note.updatedAt,
        onClick: () => onOpenNote(note.id),
      })
    );

    return events.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 7);
  }, [
    episodes,
    ideas,
    sources,
    assets,
    notes,
    t,
    onOpenEpisode,
    onOpenIdea,
    onOpenSource,
    onOpenAsset,
    onOpenNote,
  ]);

  const recentNotes = [...notes].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 4);

  const metrics = [
    {
      label: t.overview.inProduction,
      value: activeEpisodes.length,
      onClick: () => onNavigate('episodes'),
    },
    {
      label: t.overview.publishedVideos,
      value: publishedCount,
      onClick: () => onNavigate('analytics'),
    },
    {
      label: t.overview.ideasBacklog,
      value: ideas.length,
      onClick: () => onNavigate('ideas'),
    },
    {
      label: t.overview.openTasks,
      value: openTasks.length,
      onClick: () => onNavigate('tasks'),
    },
  ];

  const bannerKey = activeChannel?.banner || 'library';
  const isPresetBanner = bannerKey in COVER_ASSETS;
  const bannerImage = isPresetBanner
    ? COVER_ASSETS[bannerKey as CoverId]?.image
    : bannerKey || COVER_ASSETS.library.image;
  const bannerGradient = isPresetBanner
    ? COVER_ASSETS[bannerKey as CoverId]?.gradient
    : COVER_ASSETS.slate.gradient;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-7 space-y-8">
      {/* Studio Editorial Banner */}
      <section className="rounded-xl overflow-hidden border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020]">
        <div className={`relative h-40 sm:h-48 w-full overflow-hidden ${bannerGradient}`}>
          {bannerImage && (
            <img
              src={bannerImage}
              alt={activeChannel?.name || t.overview.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-80"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
          <div className="absolute bottom-0 inset-x-0 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              {activeChannel && (
                <div className="hidden sm:block pt-0.5">
                  <ChannelAvatar channel={activeChannel} size="lg" />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight text-balance truncate">
                    {activeChannel?.name || t.overview.title}
                  </h1>
                  {activeChannel && onEditChannel && (
                    <button
                      type="button"
                      onClick={() => onEditChannel(activeChannel)}
                      title={t.channels.editChannel}
                      className="p-1 rounded-md text-neutral-300 hover:text-white hover:bg-white/15 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {activeChannel && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-amber-200/90 font-medium">
                    {activeChannel.niche && <span>{activeChannel.niche}</span>}
                    {activeChannel.publishingSchedule?.cadence && (
                      <>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {activeChannel.publishingSchedule.cadence}
                        </span>
                      </>
                    )}
                    <span>·</span>
                    <span className="font-mono-tabular">
                      {activeChannel.language.toUpperCase()} · {activeChannel.currency}
                    </span>
                  </div>
                )}
                <p className="mt-1 text-xs sm:text-sm text-neutral-200 max-w-2xl line-clamp-2">
                  {activeChannel?.description || t.overview.subtitle}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-start sm:self-auto">
              <button
                type="button"
                onClick={onCreateIdea}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white/15 text-white hover:bg-white/25 backdrop-blur-xs text-xs font-medium transition-colors whitespace-nowrap"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{t.overview.newIdea}</span>
              </button>
              <button
                type="button"
                onClick={onCreateEpisode}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white text-neutral-900 hover:bg-neutral-100 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>{t.overview.newEpisode}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Clean 4-column studio stats strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-neutral-200 dark:divide-[#2e2e2e]">
          {metrics.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={m.onClick}
              className="p-4 sm:px-5 text-start hover:bg-neutral-50 dark:hover:bg-[#262626] transition-colors"
            >
              <div className="text-xs text-neutral-500 dark:text-neutral-400">{m.label}</div>
              <div className="mt-1 text-2xl font-semibold font-mono-tabular text-neutral-900 dark:text-neutral-100">
                {m.value}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Upcoming Publications & Pending Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Film className="w-4 h-4 text-neutral-500" />
              <span>{t.overview.upcomingPublications}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 whitespace-nowrap"
            >
              <span>{t.overview.viewAll}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingQueue.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noUpcoming}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg bg-white dark:bg-[#202020]">
              {upcomingQueue.map((ep) => (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => onOpenEpisode(ep.id)}
                  className="w-full p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-[#262626] transition-colors first:rounded-t-lg last:rounded-b-lg"
                >
                  <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                    {ep.title || t.common.untitled}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="font-medium text-amber-800 dark:text-amber-400">
                      {t.stages[ep.stage]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{t.formats[ep.format]}</span>
                    {ep.series && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{ep.series}</span>
                      </>
                    )}
                    {ep.targetDate && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Calendar className="w-3 h-3" />
                          {ep.targetDate}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-neutral-500" />
              <span>{t.overview.priorityTasks}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 whitespace-nowrap"
            >
              <span>{t.overview.viewAll}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {sortedOpenTasks.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noTasksDue}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg bg-white dark:bg-[#202020]">
              {sortedOpenTasks.map((task) => {
                const ep = episodes.find((e) => e.id === task.episodeId);
                return (
                  <div
                    key={task.id}
                    className="flex items-start gap-2.5 p-3 hover:bg-neutral-50 dark:hover:bg-[#262626] transition-colors first:rounded-t-lg last:rounded-b-lg"
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(task)}
                      className="mt-0.5 text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400 shrink-0"
                    >
                      <Square className="w-4 h-4" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-neutral-800 dark:text-neutral-200 leading-snug">
                        {task.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-neutral-500 dark:text-neutral-400">
                        <span
                          className={
                            task.priority === 'high'
                              ? 'text-red-700 dark:text-red-400 font-medium'
                              : ''
                          }
                        >
                          {t.taskPriorities[task.priority]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{t.taskCategories[task.category]}</span>
                        {ep && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[140px]">{ep.series || ep.title}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Activity & Channel Wiki */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <Activity className="w-4 h-4 text-neutral-500" />
              <span>{t.overview.recentActivity}</span>
            </h2>
          </div>

          {recentActivity.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noActivity}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg bg-white dark:bg-[#202020]">
              {recentActivity.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-start hover:bg-neutral-50 dark:hover:bg-[#262626] first:rounded-t-lg last:rounded-b-lg"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {item.title}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {item.module}
                    </div>
                  </div>
                  <span className="text-xs font-mono-tabular text-neutral-400 shrink-0">
                    {new Date(item.updatedAt).toLocaleDateString()}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
              <FileText className="w-4 h-4 text-neutral-500" />
              <span>{t.overview.recentNotes}</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notes')}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 whitespace-nowrap"
            >
              <span>{t.overview.viewAll}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentNotes.length === 0 ? (
            <div className="py-8 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noNotes}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {recentNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => onOpenNote(note.id)}
                  className="text-start rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] p-4 hover:bg-neutral-50 dark:hover:bg-[#262626] transition-colors flex flex-col justify-between min-h-[104px]"
                >
                  <div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {note.category || t.nav.notes}
                    </div>
                    <div className="mt-1 text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                      {note.title || t.common.untitled}
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-neutral-400 dark:text-neutral-500 font-mono-tabular">
                    {new Date(note.updatedAt).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
