import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Sun,
  Moon,
  Languages,
  FileSpreadsheet,
  SlidersHorizontal,
  Plus,
  Edit3,
  Globe,
  Folder,
  Pencil,
} from 'lucide-react';
import type {
  AnalyticsSnapshot,
  Channel,
  ChannelCurrency,
  CompetitorChannel,
  ContentIdea,
  CustomDatabase,
  CustomPropertyDef,
  Episode,
  Language,
  ProductionAsset,
  ProductionTask,
  ResearchSource,
  ThemeMode,
  TimelineEvent,
  WorkspaceCategory,
  WorkspaceExportBundle,
  WorkspaceSettings,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import {
  exportChannelAsJSON,
  exportDatabaseAsCSV,
  exportWorkspaceAsJSON,
  importChannelBackup,
  importWorkspaceBundle,
  parseWorkspaceJSON,
} from '../../utils/exportImport';
import {
  clearAllWorkspaceData,
  clearChannelData,
  resetChannelToSample,
  resetWorkspaceToSample,
} from '../../db/database';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PropertyManagerModal } from '../database/PropertyManagerModal';
import { ChannelAvatar } from '../channels/ChannelAvatar';
import {
  CategoryEditorModal,
  type CategoryUsageStats,
} from '../categories/CategoryModal';
import {
  getGeneralCategories,
  resolveCategoryLabel,
} from '../../utils/categoryHelpers';

interface SettingsViewProps {
  settings: WorkspaceSettings;
  activeChannel: Channel | null;
  activeChannelId: string;
  categories: WorkspaceCategory[];
  channelCategories: WorkspaceCategory[];
  allCategories: WorkspaceCategory[];
  usageByCategoryId: Record<string, CategoryUsageStats>;
  ideas: ContentIdea[];
  episodes: Episode[];
  sources: ResearchSource[];
  assets: ProductionAsset[];
  competitors: CompetitorChannel[];
  analytics: AnalyticsSnapshot[];
  timelineEvents: TimelineEvent[];
  tasks: ProductionTask[];
  episodeProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  t: Translations;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
  onSaveChannel: (channel: Channel) => void;
  onSaveCategory: (cat: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onOpenEditChannel: (channel: Channel) => void;
  onOpenNewChannel: () => void;
  onSwitchChannel: (channelId: string) => void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onToast: (text: string, variant?: 'success' | 'error') => void;
}

const CURRENCIES: ChannelCurrency[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'AED', 'IRR'];
const TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'Asia/Tehran',
  'Asia/Dubai',
  'Asia/Tokyo',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  activeChannel,
  activeChannelId,
  categories,
  channelCategories,
  allCategories,
  usageByCategoryId,
  ideas,
  episodes,
  sources,
  assets,
  competitors,
  analytics,
  timelineEvents,
  tasks,
  episodeProperties,
  allCustomDatabases,
  t,
  onUpdateSettings,
  onSaveChannel,
  onSaveCategory,
  onDeleteCategory,
  onOpenEditChannel,
  onOpenNewChannel,
  onSwitchChannel,
  onAddProperty,
  onDeleteProperty,
  onToast,
}) => {
  const workspaceFileInputRef = useRef<HTMLInputElement>(null);
  const channelFileInputRef = useRef<HTMLInputElement>(null);

  const [pendingImport, setPendingImport] = useState<{
    bundle: WorkspaceExportBundle;
    scope: 'channel' | 'workspace';
  } | null>(null);

  const [confirmAction, setConfirmAction] = useState<
    'resetWorkspace' | 'clearWorkspace' | 'resetChannel' | 'clearChannel' | null
  >(null);
  const [propManagerOpen, setPropManagerOpen] = useState(false);

  const [catEditor, setCatEditor] = useState<{
    open: boolean;
    editing: WorkspaceCategory | null;
    scopeChannelId: string | null;
  }>({ open: false, editing: null, scopeChannelId: activeChannelId || null });
  const [deleteCatTarget, setDeleteCatTarget] = useState<WorkspaceCategory | null>(null);
  const [reassignCatToId, setReassignCatToId] = useState('');

  const generalCategories = getGeneralCategories(allCategories);

  const patchActiveChannel = (patch: Partial<Channel>) => {
    if (!activeChannel) return;
    onSaveChannel({
      ...activeChannel,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const handleExportWorkspaceJSON = async () => {
    await exportWorkspaceAsJSON();
    onToast(t.settings.exportSuccess);
  };

  const handleExportChannelJSON = async () => {
    if (!activeChannel) return;
    await exportChannelAsJSON(activeChannel.id);
    onToast(t.settings.exportSuccess);
  };

  const handleFileChosen = async (
    e: React.ChangeEvent<HTMLInputElement>,
    scope: 'channel' | 'workspace'
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = parseWorkspaceJSON(text);
      setPendingImport({ bundle, scope });
    } catch {
      onToast(t.settings.importError, 'error');
    }
  };

  const handleConfirmImport = async (mode: 'replace' | 'merge' | 'as_new_channel') => {
    if (!pendingImport) return;
    try {
      if (pendingImport.scope === 'channel') {
        const resultId = await importChannelBackup(
          pendingImport.bundle,
          mode,
          activeChannel?.id
        );
        if (mode === 'as_new_channel') {
          onSwitchChannel(resultId);
        }
      } else {
        await importWorkspaceBundle(
          pendingImport.bundle,
          mode === 'replace' ? 'replace' : 'merge',
          activeChannel?.id
        );
      }
      setPendingImport(null);
      onToast(t.settings.importSuccess);
    } catch {
      onToast(t.settings.importError, 'error');
    }
  };

  const stamp = new Date().toISOString().slice(0, 10);

  const csvExports = [
    {
      label: t.nav.ideas,
      count: ideas.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `content-ideas-${stamp}.csv`,
          [
            'ID',
            t.ideas.fields.title,
            t.ideas.fields.civilization,
            t.ideas.fields.period,
            t.ideas.fields.storyAngle,
            t.ideas.fields.demand,
            t.ideas.fields.competition,
            t.ideas.fields.priority,
            t.ideas.fields.status,
          ],
          ideas.map((i) => [
            i.id,
            i.title,
            i.civilization,
            resolveCategoryLabel(i.historicalPeriod, categories, t.eras, ''),
            i.storyAngle,
            t.demandLevels[i.demand],
            t.demandLevels[i.competition],
            t.demandLevels[i.priority],
            t.ideaStatuses[i.status],
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.episodes,
      count: episodes.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `video-production-${stamp}.csv`,
          [
            'ID',
            t.episodes.fields.title,
            t.episodes.fields.series,
            t.episodes.fields.stage,
            t.episodes.fields.format,
            t.episodes.fields.era,
            t.episodes.fields.targetDate,
            t.episodes.fields.duration,
          ],
          episodes.map((ep) => [
            ep.id,
            ep.title,
            ep.series,
            t.stages[ep.stage],
            t.formats[ep.format],
            resolveCategoryLabel(ep.era, categories, t.eras, ''),
            ep.targetDate,
            ep.durationMinutes,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.sources,
      count: sources.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `research-library-${stamp}.csv`,
          [
            'ID',
            t.sources.fields.title,
            t.sources.fields.author,
            t.sources.fields.type,
            t.sources.fields.era,
            t.sources.fields.reliability,
            t.sources.fields.citation,
          ],
          sources.map((s) => [
            s.id,
            s.title,
            s.author,
            t.sourceTypes[s.sourceType],
            resolveCategoryLabel(s.era, categories, t.eras, ''),
            `${s.reliabilityRating ?? 3}/5`,
            s.citation,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.assets,
      count: assets.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `assets-prompts-${stamp}.csv`,
          [
            'ID',
            t.assets.fields.title,
            t.assets.fields.type,
            t.assets.fields.status,
            t.assets.fields.fileRef,
            t.assets.fields.promptText,
          ],
          assets.map((a) => [
            a.id,
            a.title,
            t.assetTypes[a.assetType],
            t.assetStatuses[a.status],
            a.fileRef,
            a.promptText,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.competitors,
      count: competitors.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `competitors-${stamp}.csv`,
          [
            'ID',
            t.competitors.fields.channelName,
            t.competitors.fields.subscribers,
            t.competitors.fields.frequency,
            t.competitors.fields.coreTopics,
          ],
          competitors.map((c) => [
            c.id,
            c.name,
            c.subscribers,
            c.publishingFrequency,
            c.coreTopics,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.analytics,
      count: analytics.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `analytics-${stamp}.csv`,
          [
            'ID',
            t.analytics.fields.window,
            t.analytics.fields.recordedDate,
            t.analytics.fields.dataSource,
            t.analytics.fields.views,
            t.analytics.fields.watchHours,
            t.analytics.fields.impressions,
            t.analytics.fields.ctr,
            t.analytics.fields.retention,
            t.analytics.fields.subsGained,
            t.analytics.fields.revenue,
          ],
          analytics.map((a) => [
            a.id,
            t.snapshotWindows[a.window],
            a.recordedDate,
            t.analytics.dataSources[a.dataSource === 'external_api' ? 'external_api' : 'manual'],
            a.views,
            a.watchHours ?? 0,
            a.impressions ?? 0,
            a.ctrPercent,
            a.retentionPercent,
            a.subscribersGained,
            a.estimatedRevenue ?? 0,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.tasks,
      count: tasks.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `tasks-${stamp}.csv`,
          [
            'ID',
            t.tasks.fields.title,
            t.tasks.fields.status,
            t.tasks.fields.priority,
            t.tasks.fields.category,
            t.tasks.fields.dueDate,
          ],
          tasks.map((tsk) => [
            tsk.id,
            tsk.title,
            t.taskStatuses[tsk.status],
            t.taskPriorities[tsk.priority],
            t.taskCategories[tsk.category],
            tsk.dueDate,
          ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
    {
      label: t.nav.timeline,
      count: timelineEvents.length,
      onClick: () => {
        exportDatabaseAsCSV(
          `timeline-${stamp}.csv`,
          [
            'ID',
            t.timeline.fields.yearSort,
            t.timeline.fields.yearLabel,
            t.timeline.fields.title,
            t.timeline.fields.era,
            t.timeline.fields.region,
          ],
          [...timelineEvents]
            .sort((a, b) => a.yearSort - b.yearSort)
            .map((e) => [
              e.id,
              e.yearSort,
              e.yearLabel,
              e.title,
              resolveCategoryLabel(e.era, categories, t.eras, ''),
              e.region,
            ])
        );
        onToast(t.settings.exportSuccess);
      },
    },
  ];

  return (
    <div className="px-4 sm:px-8 py-6 max-w-3xl mx-auto space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.settings.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.settings.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewChannel}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.channels.newChannel}</span>
        </button>
      </div>

      {/* Active Channel Identity & Strategy */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {activeChannel && <ChannelAvatar channel={activeChannel} size="sm" />}
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.settings.profileSection}
            </h2>
          </div>
          {activeChannel && (
            <button
              type="button"
              onClick={() => onOpenEditChannel(activeChannel)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{t.channels.editChannel}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-neutral-500">{t.settings.channelName}</span>
            <input
              type="text"
              value={activeChannel ? activeChannel.name : settings.channelName}
              onChange={(e) => {
                if (activeChannel) {
                  patchActiveChannel({ name: e.target.value });
                } else {
                  onUpdateSettings({ channelName: e.target.value });
                }
              }}
              className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-neutral-500">{t.settings.creatorName}</span>
            <input
              type="text"
              value={activeChannel ? activeChannel.creatorName : settings.creatorName}
              onChange={(e) => {
                if (activeChannel) {
                  patchActiveChannel({ creatorName: e.target.value });
                } else {
                  onUpdateSettings({ creatorName: e.target.value });
                }
              }}
              className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          {activeChannel && (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.niche}
                </span>
                <input
                  type="text"
                  value={activeChannel.niche}
                  onChange={(e) => patchActiveChannel({ niche: e.target.value })}
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.country}
                </span>
                <input
                  type="text"
                  value={activeChannel.country}
                  onChange={(e) => patchActiveChannel({ country: e.target.value })}
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.currency}
                </span>
                <select
                  value={activeChannel.currency}
                  onChange={(e) =>
                    patchActiveChannel({ currency: e.target.value as ChannelCurrency })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.timezone}
                </span>
                <select
                  value={activeChannel.timezone}
                  onChange={(e) => patchActiveChannel({ timezone: e.target.value })}
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                >
                  {TIMEZONES.map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.cadence}
                </span>
                <input
                  type="text"
                  value={activeChannel.publishingSchedule?.cadence ?? ''}
                  onChange={(e) =>
                    patchActiveChannel({
                      publishingSchedule: {
                        ...(activeChannel.publishingSchedule ?? {
                          cadence: '',
                          publishDays: [],
                          publishTime: '17:00',
                          notes: '',
                        }),
                        cadence: e.target.value,
                      },
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.url}
                </span>
                <input
                  type="url"
                  value={activeChannel.url}
                  onChange={(e) => patchActiveChannel({ url: e.target.value })}
                  placeholder="https://youtube.com/@..."
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="sm:col-span-2 flex flex-col gap-1.5">
                <span className="text-xs font-medium text-neutral-500">
                  {t.channels.fields.contentStrategy}
                </span>
                <textarea
                  rows={2}
                  value={activeChannel.contentStrategy ?? ''}
                  onChange={(e) => patchActiveChannel({ contentStrategy: e.target.value })}
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
                />
              </label>
            </>
          )}
        </div>
      </section>

      {/* Appearance & Language */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {t.settings.appearanceSection}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <div className="text-xs font-medium text-neutral-500">{t.settings.themeLabel}</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#252525] w-fit">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onUpdateSettings({ theme: mode })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    settings.theme === mode
                      ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  {mode === 'light' ? (
                    <Sun className="w-3.5 h-3.5" />
                  ) : (
                    <Moon className="w-3.5 h-3.5" />
                  )}
                  <span>{mode === 'light' ? t.sidebar.lightMode : t.sidebar.darkMode}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-neutral-500">{t.settings.languageLabel}</div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#252525] w-fit">
              {(['en', 'fa'] as Language[]).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => {
                    onUpdateSettings({ language: lang });
                    if (activeChannel) {
                      patchActiveChannel({ language: lang });
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    settings.language === lang
                      ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400'
                  }`}
                >
                  <Languages className="w-3.5 h-3.5" />
                  <span>{lang === 'en' ? 'English (LTR)' : 'فارسی (RTL)'}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Channel-Specific & General Categories Management */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-5">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.categories.manageCategories}
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t.categories.sectionSubtitle}
          </p>
        </div>

        {/* Active Channel Categories */}
        {activeChannel && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>{t.categories.channelSection}</span>
                <span className="font-mono-tabular text-neutral-400">
                  ({channelCategories.length})
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setCatEditor({
                    open: true,
                    editing: null,
                    scopeChannelId: activeChannelId,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium hover:opacity-90"
              >
                <Plus className="w-3 h-3" />
                <span>{t.categories.addCategory}</span>
              </button>
            </div>

            {channelCategories.length === 0 ? (
              <div className="py-4 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-700 rounded-lg">
                {t.categories.noCategories}
              </div>
            ) : (
              <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
                {channelCategories.map((cat) => {
                  const usage = usageByCategoryId[cat.id] ?? {
                    ideas: 0,
                    videos: 0,
                    sources: 0,
                    events: 0,
                    total: 0,
                  };
                  return (
                    <div
                      key={cat.id}
                      className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color ?? '#64748b' }}
                        />
                        <span className="text-sm shrink-0">{cat.icon || '📁'}</span>
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {cat.name}
                          </div>
                          <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                            {cat.description ? `${cat.description} · ` : ''}
                            <span className="font-mono-tabular">
                              {usage.ideas} {t.categories.ideasLabel} · {usage.videos}{' '}
                              {t.categories.videosLabel}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setCatEditor({
                              open: true,
                              editing: cat,
                              scopeChannelId: activeChannelId,
                            })
                          }
                          title={t.common.edit}
                          className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteCatTarget(cat);
                            const alt = categories.find((c) => c.id !== cat.id);
                            setReassignCatToId(alt?.id ?? '');
                          }}
                          title={t.common.delete}
                          className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* General Categories (Shared across all channels) */}
        <div className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
              <span>{t.categories.generalSection}</span>
              <span className="font-mono-tabular text-neutral-400">
                ({generalCategories.length})
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setCatEditor({
                  open: true,
                  editing: null,
                  scopeChannelId: null,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              <Plus className="w-3 h-3" />
              <span>{t.categories.addGeneralCategory}</span>
            </button>
          </div>

          {generalCategories.length === 0 ? (
            <div className="py-4 text-center text-xs text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-700 rounded-lg">
              {t.categories.noCategories}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
              {generalCategories.map((cat) => {
                const usage = usageByCategoryId[cat.id] ?? {
                  ideas: 0,
                  videos: 0,
                  sources: 0,
                  events: 0,
                  total: 0,
                };
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color ?? '#64748b' }}
                      />
                      <span className="text-sm shrink-0">{cat.icon || '📁'}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {cat.name}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100/80 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 shrink-0">
                            {t.categories.generalBadge}
                          </span>
                        </div>
                        <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                          {cat.description ? `${cat.description} · ` : ''}
                          <span className="font-mono-tabular">
                            {usage.ideas} {t.categories.ideasLabel} · {usage.videos}{' '}
                            {t.categories.videosLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setCatEditor({
                            open: true,
                            editing: cat,
                            scopeChannelId: null,
                          })
                        }
                        title={t.common.edit}
                        className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteCatTarget(cat);
                          const alt = categories.find((c) => c.id !== cat.id);
                          setReassignCatToId(alt?.id ?? '');
                        }}
                        title={t.common.delete}
                        className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Inline Safe Delete Panel for Categories */}
        {deleteCatTarget && (
          <div className="rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-3 text-xs">
            <div className="font-semibold text-red-900 dark:text-red-300">
              {t.categories.deleteConfirmTitle} ({deleteCatTarget.name})
            </div>
            {(usageByCategoryId[deleteCatTarget.id]?.total ?? 0) > 0 ? (
              <div className="space-y-2">
                <p className="text-red-800/90 dark:text-red-200/90">
                  {t.categories.deleteHasLinksWarning} (
                  {usageByCategoryId[deleteCatTarget.id]?.total ?? 0} {t.categories.usageCount})
                </p>
                <label className="flex flex-col gap-1">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {t.categories.reassignLabel}
                  </span>
                  <select
                    value={reassignCatToId}
                    onChange={(e) => setReassignCatToId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100"
                  >
                    {categories
                      .filter((c) => c.id !== deleteCatTarget.id)
                      .map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.icon ? `${opt.icon} ` : ''}
                          {opt.name}
                        </option>
                      ))}
                    <option value="">{t.categories.clearAssignment}</option>
                  </select>
                </label>
              </div>
            ) : (
              <p className="text-red-800/80 dark:text-red-200/80">
                {t.categories.deleteConfirmBody}
              </p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteCatTarget(null)}
                className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs font-medium text-neutral-700 dark:text-neutral-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteCategory(deleteCatTarget.id, reassignCatToId);
                  setDeleteCatTarget(null);
                }}
                className="px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 text-xs font-medium"
              >
                {t.categories.deleteCategory}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Customizable Video Properties */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.settings.customPropsSection}
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
              {t.settings.customPropsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPropManagerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.episodes.manageProperties}</span>
          </button>
        </div>

        <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
          {episodeProperties.map((prop) => (
            <div key={prop.id} className="flex items-center justify-between p-3 text-sm">
              <div className="min-w-0">
                <span className="font-medium text-neutral-900 dark:text-neutral-100">
                  {prop.name}
                </span>
                <span className="ms-2 text-xs text-neutral-500">
                  ({t.notion.propertyTypes[prop.type]}
                  {prop.options && prop.options.length > 0
                    ? `: ${prop.options.join(', ')}`
                    : ''}
                  )
                </span>
              </div>
              <button
                type="button"
                onClick={() => onDeleteProperty(prop.id)}
                className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Independent Active Channel Backup & Restore */}
      {activeChannel && (
        <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
          <div>
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.settings.channelBackupSection}
            </h2>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t.settings.channelBackupDesc}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportChannelJSON}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-800 text-white hover:bg-amber-900 dark:bg-amber-500 dark:text-neutral-900 dark:hover:bg-amber-400 text-xs font-medium transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>{t.settings.exportChannelJson}</span>
            </button>

            <input
              ref={channelFileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => handleFileChosen(e, 'channel')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => channelFileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium transition-colors"
            >
              <Upload className="w-4 h-4" />
              <span>{t.settings.importChannelJson}</span>
            </button>
          </div>
        </section>
      )}

      {/* Full Multi-Channel Workspace JSON Backup & Import */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.settings.backupSection}
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400 leading-relaxed">
            {t.settings.backupDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportWorkspaceJSON}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>{t.settings.exportFullJson}</span>
          </button>

          <input
            ref={workspaceFileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => handleFileChosen(e, 'workspace')}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => workspaceFileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>{t.settings.importFullJson}</span>
          </button>
        </div>
      </section>

      {/* CSV Exports (Scoped to Active Channel) */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <div>
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.settings.csvSection}
          </h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t.settings.csvDescription}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {csvExports.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border border-neutral-200 dark:border-neutral-700/80 hover:bg-neutral-50 dark:hover:bg-[#252525] text-xs font-medium text-neutral-800 dark:text-neutral-200 transition-colors"
            >
              <span className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-neutral-500" />
                <span>{item.label}</span>
              </span>
              <span className="font-mono-tabular text-neutral-500">{item.count}</span>
            </button>
          ))}
        </div>
      </section>

      {/* Active Channel Data Management */}
      {activeChannel && (
        <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.settings.channelDangerSection}
          </h2>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-neutral-100 dark:border-[#2a2a2a]">
            <div>
              <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                {t.settings.resetChannelSample}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.settings.resetChannelSampleDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('resetChannel')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.settings.resetChannelSample}</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <div>
              <div className="text-sm font-medium text-red-700 dark:text-red-400">
                {t.settings.clearChannelData}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.settings.clearChannelDataDesc}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setConfirmAction('clearChannel')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{t.settings.clearChannelData}</span>
            </button>
          </div>
        </section>
      )}

      {/* Full Multi-Channel Workspace Reset */}
      <section className="p-5 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] space-y-4">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {t.settings.dangerSection}
        </h2>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-2 border-b border-neutral-100 dark:border-[#2a2a2a]">
          <div>
            <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
              {t.settings.resetSample}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              {t.settings.resetSampleDesc}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAction('resetWorkspace')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t.settings.resetSample}</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div>
            <div className="text-sm font-medium text-red-700 dark:text-red-400">
              {t.settings.clearAll}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              {t.settings.clearAllDesc}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAction('clearWorkspace')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.settings.clearAll}</span>
          </button>
        </div>
      </section>

      {/* Import Mode Dialog */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#202020] shadow-xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.settings.importModeTitle}
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {t.settings.importModeDesc}
            </p>
            <div className="text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 bg-neutral-50 dark:bg-[#262626] p-3 rounded-lg space-y-1">
              {pendingImport.bundle.data.channels && (
                <div>
                  {t.channels.activeChannels}: {pendingImport.bundle.data.channels.length}
                </div>
              )}
              <div>
                {t.nav.ideas}: {pendingImport.bundle.data.ideas?.length ?? 0}
              </div>
              <div>
                {t.nav.episodes}: {pendingImport.bundle.data.episodes.length}
              </div>
              <div>
                {t.nav.sources}: {pendingImport.bundle.data.sources.length}
              </div>
              <div>
                {t.nav.assets}: {pendingImport.bundle.data.assets?.length ?? 0}
              </div>
              <div>
                {t.nav.tasks}: {pendingImport.bundle.data.tasks.length}
              </div>
              <div>
                {t.sidebar.customDatabases}: {pendingImport.bundle.data.customDatabases?.length ?? 0}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300"
              >
                {t.common.cancel}
              </button>
              {pendingImport.scope === 'channel' && (
                <button
                  type="button"
                  onClick={() => handleConfirmImport('as_new_channel')}
                  className="px-3 py-2 rounded-md border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-xs font-medium text-amber-900 dark:text-amber-300"
                >
                  {t.settings.importAsNewChannel}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleConfirmImport('merge')}
                className="px-3 py-2 rounded-md border border-neutral-300 dark:border-neutral-600 bg-neutral-100 dark:bg-neutral-800 text-xs font-medium text-neutral-900 dark:text-neutral-100"
              >
                {t.settings.importMerge}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmImport('replace')}
                className="px-3 py-2 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
              >
                {t.settings.importReplace}
              </button>
            </div>
          </div>
        </div>
      )}

      <PropertyManagerModal
        open={propManagerOpen}
        databaseId="episodes"
        properties={episodeProperties}
        customDatabases={allCustomDatabases}
        t={t}
        onAddProperty={onAddProperty}
        onDeleteProperty={onDeleteProperty}
        onClose={() => setPropManagerOpen(false)}
      />

      <CategoryEditorModal
        open={catEditor.open}
        initialCategory={catEditor.editing}
        scopeChannelId={catEditor.scopeChannelId}
        allCategories={allCategories}
        t={t}
        onSave={onSaveCategory}
        onClose={() =>
          setCatEditor({ open: false, editing: null, scopeChannelId: activeChannelId || null })
        }
      />

      <ConfirmDialog
        open={confirmAction === 'resetChannel'}
        title={t.settings.resetChannelSample}
        description={t.settings.confirmResetChannelBody}
        confirmLabel={t.settings.resetChannelSample}
        cancelLabel={t.common.cancel}
        destructive={false}
        onConfirm={async () => {
          if (activeChannel) {
            await resetChannelToSample(activeChannel.id);
          }
          setConfirmAction(null);
          onToast(t.settings.resetSuccess);
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === 'clearChannel'}
        title={t.settings.clearChannelData}
        description={t.settings.confirmClearChannelBody}
        confirmLabel={t.settings.clearChannelData}
        cancelLabel={t.common.cancel}
        onConfirm={async () => {
          if (activeChannel) {
            await clearChannelData(activeChannel.id);
          }
          setConfirmAction(null);
          onToast(t.settings.clearSuccess);
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === 'resetWorkspace'}
        title={t.settings.confirmResetTitle}
        description={t.settings.confirmResetBody}
        confirmLabel={t.settings.resetSample}
        cancelLabel={t.common.cancel}
        destructive={false}
        onConfirm={async () => {
          await resetWorkspaceToSample();
          setConfirmAction(null);
          onToast(t.settings.resetSuccess);
        }}
        onCancel={() => setConfirmAction(null)}
      />

      <ConfirmDialog
        open={confirmAction === 'clearWorkspace'}
        title={t.settings.confirmClearTitle}
        description={t.settings.confirmClearBody}
        confirmLabel={t.settings.clearAll}
        cancelLabel={t.common.cancel}
        onConfirm={async () => {
          await clearAllWorkspaceData();
          setConfirmAction(null);
          onToast(t.settings.clearSuccess);
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};

