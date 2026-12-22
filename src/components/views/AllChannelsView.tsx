import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  Calendar,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Film,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AnalyticsSnapshot,
  Channel,
  ContentIdea,
  Episode,
  ProductionTask,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import {
  computeAnalyticsSummary,
  formatChannelCurrency,
} from '../../utils/analyticsEngine';
import { exportChannelAsJSON } from '../../utils/exportImport';
import { ChannelAvatar } from '../channels/ChannelAvatar';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface AllChannelsViewProps {
  channels: Channel[];
  activeChannelId: string;
  episodes: Episode[];
  ideas: ContentIdea[];
  analytics: AnalyticsSnapshot[];
  tasks: ProductionTask[];
  t: Translations;
  onSwitchChannel: (channelId: string) => void;
  onOpenChannelEpisode: (channelId: string, episodeId: string) => void;
  onCreateChannel: () => void;
  onEditChannel: (channel: Channel) => void;
  onDuplicateChannel: (channelId: string, includeData: boolean) => void;
  onArchiveChannel: (channel: Channel, archived: boolean) => void;
  onDeleteChannel: (channelId: string) => void;
  onToast: (msg: string) => void;
}

export const AllChannelsView: React.FC<AllChannelsViewProps> = ({
  channels,
  activeChannelId,
  episodes,
  ideas,
  analytics,
  tasks,
  t,
  onSwitchChannel,
  onOpenChannelEpisode,
  onCreateChannel,
  onEditChannel,
  onDuplicateChannel,
  onArchiveChannel,
  onDeleteChannel,
  onToast,
}) => {
  const [duplicateMenuId, setDuplicateMenuId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Channel | null>(null);

  const activeChannels = useMemo(
    () => channels.filter((c) => !c.archived),
    [channels]
  );
  const archivedChannels = useMemo(
    () => channels.filter((c) => Boolean(c.archived)),
    [channels]
  );

  const channelSummaries = useMemo(() => {
    return activeChannels.map((ch) => {
      const chEps = episodes.filter((e) => e.channelId === ch.id && !e.archived);
      const chIdeas = ideas.filter((i) => i.channelId === ch.id && !i.archived);
      const chTasks = tasks.filter((tsk) => tsk.channelId === ch.id && !tsk.archived);
      const chSnaps = analytics.filter((s) => s.channelId === ch.id);
      const summary = computeAnalyticsSummary(chSnaps, 'all');

      const inProduction = chEps.filter(
        (e) => e.stage !== 'published' && e.stage !== 'analytics_review'
      ).length;
      const published = chEps.filter(
        (e) => e.stage === 'published' || e.stage === 'analytics_review'
      ).length;
      const openTasksCount = chTasks.filter((tsk) => tsk.status !== 'done').length;

      return {
        channel: ch,
        inProduction,
        published,
        ideasCount: chIdeas.length,
        openTasksCount,
        summary,
      };
    });
  }, [activeChannels, episodes, ideas, tasks, analytics]);

  const globalTotals = useMemo(() => {
    let totalInProduction = 0;
    let totalPublished = 0;
    let totalViews = 0;
    let totalWatchHours = 0;
    let totalSubs = 0;
    let totalRevenueUsdApprox = 0;
    let totalOpenTasks = 0;

    for (const row of channelSummaries) {
      totalInProduction += row.inProduction;
      totalPublished += row.published;
      totalViews += row.summary.totalViews;
      totalWatchHours += row.summary.totalWatchHours;
      totalSubs += row.summary.totalSubscribersGained;
      totalRevenueUsdApprox += row.summary.totalEstimatedRevenue;
      totalOpenTasks += row.openTasksCount;
    }

    return {
      totalChannels: activeChannels.length,
      totalInProduction,
      totalPublished,
      totalViews,
      totalWatchHours,
      totalSubs,
      totalRevenueUsdApprox,
      totalOpenTasks,
    };
  }, [channelSummaries, activeChannels.length]);

  const crossUpcoming = useMemo(() => {
    const channelMap = new Map(channels.map((c) => [c.id, c]));
    return episodes
      .filter((e) => {
        if (e.archived) return false;
        const ch = e.channelId ? channelMap.get(e.channelId) : undefined;
        if (ch?.archived) return false;
        return e.stage !== 'published' && e.stage !== 'analytics_review';
      })
      .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'))
      .slice(0, 8)
      .map((ep) => ({
        episode: ep,
        channel: ep.channelId ? channelMap.get(ep.channelId) : undefined,
      }));
  }, [episodes, channels]);

  const crossTasks = useMemo(() => {
    const channelMap = new Map(channels.map((c) => [c.id, c]));
    const prioRank = { high: 0, medium: 1, low: 2 };
    return tasks
      .filter((tsk) => {
        if (tsk.archived || tsk.status === 'done') return false;
        const ch = tsk.channelId ? channelMap.get(tsk.channelId) : undefined;
        return !ch?.archived;
      })
      .sort((a, b) => prioRank[a.priority] - prioRank[b.priority])
      .slice(0, 8)
      .map((tsk) => ({
        task: tsk,
        channel: tsk.channelId ? channelMap.get(tsk.channelId) : undefined,
      }));
  }, [tasks, channels]);

  const globalKpis = [
    { label: t.allChannels.totalChannels, value: globalTotals.totalChannels.toLocaleString() },
    { label: t.allChannels.totalInProduction, value: globalTotals.totalInProduction.toLocaleString() },
    { label: t.allChannels.totalPublished, value: globalTotals.totalPublished.toLocaleString() },
    { label: t.allChannels.totalViews, value: globalTotals.totalViews.toLocaleString() },
    {
      label: t.allChannels.totalWatchHours,
      value: globalTotals.totalWatchHours.toLocaleString(undefined, { maximumFractionDigits: 1 }),
    },
    { label: t.allChannels.totalSubsGained, value: `+${globalTotals.totalSubs.toLocaleString()}` },
    {
      label: t.allChannels.totalRevenue,
      value: formatChannelCurrency(globalTotals.totalRevenueUsdApprox, 'USD'),
    },
    { label: t.allChannels.totalOpenTasks, value: globalTotals.totalOpenTasks.toLocaleString() },
  ];

  return (
    <div className="px-4 sm:px-8 py-6 space-y-8 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.allChannels.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400 max-w-3xl">
            {t.allChannels.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateChannel}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.channels.newChannel}</span>
        </button>
      </div>

      {/* Combined Global KPIs */}
      <section className="grid grid-cols-2 md:grid-cols-4 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] divide-x divide-y rtl:divide-x-reverse divide-neutral-200 dark:divide-[#2e2e2e] overflow-hidden">
        {globalKpis.map((kpi) => (
          <div key={kpi.label} className="p-4">
            <div className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {kpi.label}
            </div>
            <div className="mt-1 text-2xl font-bold font-mono-tabular text-neutral-900 dark:text-neutral-100">
              {kpi.value}
            </div>
          </div>
        ))}
      </section>

      {/* Channel-by-Channel Comparison Table */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {t.allChannels.comparisonTitle}
        </h2>

        <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-x-auto">
          <table className="w-full text-start border-collapse min-w-[980px]">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#232323] text-[11px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                <th className="py-2.5 px-4 text-start">{t.allChannels.columns.channel}</th>
                <th className="py-2.5 px-3 text-start">{t.allChannels.columns.nicheLang}</th>
                <th className="py-2.5 px-3 text-start">{t.allChannels.columns.schedule}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.pipeline}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.published}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.views}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.watchHours}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.subs}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.avgCtr}</th>
                <th className="py-2.5 px-3 text-end">{t.allChannels.columns.revenue}</th>
                <th className="py-2.5 px-4 text-end">{t.common.actions}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-xs">
              {channelSummaries.map((row) => {
                const { channel: ch, summary } = row;
                const isActive = ch.id === activeChannelId;
                return (
                  <tr
                    key={ch.id}
                    className={`hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors ${
                      isActive ? 'bg-amber-50/40 dark:bg-amber-950/10' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <ChannelAvatar channel={ch} size="md" />
                        <div className="min-w-0">
                          <div className="font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                            <span className="truncate max-w-[180px]">{ch.name}</span>
                            {ch.url && (
                              <a
                                href={ch.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                                title={ch.url}
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate max-w-[200px]">
                            {ch.creatorName} · {ch.country || ch.timezone}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="text-neutral-800 dark:text-neutral-200 truncate max-w-[170px]">
                        {ch.niche || '—'}
                      </div>
                      <div className="text-[11px] text-neutral-500 font-mono-tabular">
                        {ch.language === 'fa' ? 'فارسی (RTL)' : 'English (LTR)'} · {ch.currency}
                      </div>
                    </td>

                    <td className="py-3 px-3 text-neutral-600 dark:text-neutral-300">
                      <div>{ch.publishingSchedule?.cadence || '—'}</div>
                      {ch.publishingSchedule?.publishDays?.length ? (
                        <div className="text-[11px] text-neutral-400">
                          {ch.publishingSchedule.publishDays
                            .map((d) => t.channels.days[d] ?? d)
                            .join(', ')}{' '}
                          {ch.publishingSchedule.publishTime
                            ? `· ${ch.publishingSchedule.publishTime}`
                            : ''}
                        </div>
                      ) : null}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular font-medium text-neutral-900 dark:text-neutral-100">
                      {row.inProduction}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular text-neutral-700 dark:text-neutral-300">
                      {row.published}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular font-semibold text-neutral-900 dark:text-neutral-100">
                      {summary.totalViews.toLocaleString()}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular text-neutral-700 dark:text-neutral-300">
                      {summary.totalWatchHours.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular text-emerald-700 dark:text-emerald-400">
                      +{summary.totalSubscribersGained.toLocaleString()}
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular text-neutral-700 dark:text-neutral-300">
                      {summary.avgCtrPercent.toFixed(1)}%
                    </td>

                    <td className="py-3 px-3 text-end font-mono-tabular font-medium text-neutral-900 dark:text-neutral-100">
                      {formatChannelCurrency(summary.totalEstimatedRevenue, ch.currency)}
                    </td>

                    <td className="py-3 px-4 text-end">
                      <div className="inline-flex items-center justify-end gap-1 relative">
                        <button
                          type="button"
                          onClick={() => onSwitchChannel(ch.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#262626] hover:bg-neutral-100 dark:hover:bg-neutral-800 text-[11px] font-medium text-neutral-800 dark:text-neutral-200 whitespace-nowrap"
                        >
                          <span>{t.allChannels.openWorkspace}</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onEditChannel(ch)}
                          title={t.common.edit}
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={async () => {
                            await exportChannelAsJSON(ch.id);
                            onToast(t.settings.exportSuccess);
                          }}
                          title={t.settings.exportChannelJson}
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setDuplicateMenuId((prev) => (prev === ch.id ? null : ch.id))
                          }
                          title={t.channels.duplicateChannel}
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {duplicateMenuId === ch.id && (
                          <div className="absolute end-8 top-8 z-30 w-60 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] shadow-xl p-1 text-start text-xs">
                            <button
                              type="button"
                              onClick={() => {
                                setDuplicateMenuId(null);
                                onDuplicateChannel(ch.id, true);
                              }}
                              className="w-full px-2.5 py-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-start"
                            >
                              {t.channels.duplicateWithData}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDuplicateMenuId(null);
                                onDuplicateChannel(ch.id, false);
                              }}
                              className="w-full px-2.5 py-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-start"
                            >
                              {t.channels.duplicateEmptyStructure}
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => onArchiveChannel(ch, true)}
                          title={t.channels.archiveChannel}
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(ch)}
                          title={t.channels.deleteChannel}
                          className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Cross-channel Upcoming Publications & Priority Tasks (explicitly showing owning channel) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Film className="w-4 h-4 text-neutral-500" />
            <span>{t.allChannels.crossUpcomingTitle}</span>
          </h2>

          {crossUpcoming.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noUpcoming}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-xl bg-white dark:bg-[#1e1e1e]">
              {crossUpcoming.map(({ episode, channel }) => (
                <button
                  key={episode.id}
                  type="button"
                  onClick={() =>
                    channel && onOpenChannelEpisode(channel.id, episode.id)
                  }
                  className="w-full p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors first:rounded-t-xl last:rounded-b-xl flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {episode.title || t.common.untitled}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-500 dark:text-neutral-400">
                      {channel && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-200">
                          <ChannelAvatar channel={channel} size="xs" />
                          <span>{channel.name}</span>
                        </span>
                      )}
                      <span>·</span>
                      <span className="text-amber-800 dark:text-amber-400">
                        {t.stages[episode.stage]}
                      </span>
                      {episode.targetDate && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-mono-tabular">
                            <Calendar className="w-3 h-3" />
                            {episode.targetDate}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-neutral-500" />
            <span>{t.allChannels.crossTasksTitle}</span>
          </h2>

          {crossTasks.length === 0 ? (
            <div className="py-8 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.overview.noTasksDue}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-xl bg-white dark:bg-[#1e1e1e]">
              {crossTasks.map(({ task, channel }) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => channel && onSwitchChannel(channel.id)}
                  className="w-full p-3.5 text-start hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors first:rounded-t-xl last:rounded-b-xl flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {task.title}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-neutral-500 dark:text-neutral-400">
                      {channel && (
                        <span className="inline-flex items-center gap-1.5 font-medium text-neutral-800 dark:text-neutral-200">
                          <ChannelAvatar channel={channel} size="xs" />
                          <span>{channel.name}</span>
                        </span>
                      )}
                      <span>·</span>
                      <span
                        className={
                          task.priority === 'high'
                            ? 'text-red-700 dark:text-red-400 font-medium'
                            : ''
                        }
                      >
                        {t.taskPriorities[task.priority]}
                      </span>
                      <span>·</span>
                      <span>{t.taskCategories[task.category]}</span>
                      {task.dueDate && (
                        <>
                          <span>·</span>
                          <span className="font-mono-tabular">{task.dueDate}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Archived Channels */}
      {archivedChannels.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2a2a2a]">
          <h2 className="text-sm font-semibold text-neutral-600 dark:text-neutral-400">
            {t.channels.archivedChannels} ({archivedChannels.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {archivedChannels.map((ch) => (
              <div
                key={ch.id}
                className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/70 dark:bg-[#1e1e1e] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ChannelAvatar channel={ch} size="sm" />
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {ch.name}
                    </div>
                    <div className="text-[11px] text-neutral-500 truncate">{ch.niche}</div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onArchiveChannel(ch, false)}
                    title={t.channels.restoreChannel}
                    className="p-1.5 rounded border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ch)}
                    title={t.channels.deleteChannel}
                    className="p-1.5 rounded border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.channels.confirmDeleteTitle}
        description={
          deleteTarget
            ? `${deleteTarget.name} — ${t.channels.confirmDeleteBody}`
            : t.channels.confirmDeleteBody
        }
        confirmLabel={t.channels.deleteChannel}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTarget) {
            onDeleteChannel(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
