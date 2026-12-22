/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  createId,
  db,
  DEFAULT_CUSTOM_VIDEO_PROPERTIES,
  DEFAULT_CHANNEL_ID,
  deleteChannelAndAllData,
  duplicateChannelWithData,
  ensureSeeded,
  initializeNewChannelData,
  createDefaultPropertiesForChannel,
  createDefaultViewsForChannel,
} from './db/database';
import { translations } from './i18n/translations';
import type {
  AnalyticsSnapshot,
  Channel,
  CompetitorChannel,
  CompetitorVideo,
  ContentIdea,
  CustomDatabase,
  CustomPropertyDef,
  CustomRecord,
  Episode,
  NavSection,
  PageTemplate,
  ProductionAsset,
  ProductionTask,
  PromptTemplate,
  ResearchSource,
  SavedDatabaseView,
  TimelineEvent,
  WorkspaceCategory,
  WorkspaceNote,
  WorkspaceSettings,
} from './types/workspace';
import {
  getAvailableCategories,
  getChannelCategories,
  isDuplicateCategoryName,
} from './utils/categoryHelpers';
import { getAvailablePromptTemplates } from './utils/promptTemplateHelpers';
import type { CategoryUsageStats } from './components/categories/CategoryModal';
import type { WorkspaceDataset } from './utils/notionEngine';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import {
  CommandPalette,
  type PaletteQuickAction,
  type SearchResultKind,
} from './components/common/CommandPalette';
import { ShortcutsModal } from './components/common/ShortcutsModal';
import { ToastContainer, type ToastMessage } from './components/common/Toast';
import { OverviewView } from './components/views/OverviewView';
import { IdeasView } from './components/views/IdeasView';
import { EpisodesView } from './components/views/EpisodesView';
import { EpisodeDetailModal } from './components/views/EpisodeDetailModal';
import { CalendarView } from './components/views/CalendarView';
import { SourcesView } from './components/views/SourcesView';
import { AssetsView } from './components/views/AssetsView';
import { CompetitorsView } from './components/views/CompetitorsView';
import { AnalyticsView } from './components/views/AnalyticsView';
import { TimelineView } from './components/views/TimelineView';
import { TasksView } from './components/views/TasksView';
import { NotesView } from './components/views/NotesView';
import { TemplatesView } from './components/views/TemplatesView';
import { CustomDatabaseView } from './components/views/CustomDatabaseView';
import { SettingsView } from './components/views/SettingsView';
import { AllChannelsView } from './components/views/AllChannelsView';
import { ChannelEditorModal } from './components/channels/ChannelEditorModal';

const FALLBACK_SETTINGS: WorkspaceSettings = {
  id: 'singleton',
  activeChannelId: DEFAULT_CHANNEL_ID,
  channelName: 'Creator Studio HQ',
  creatorName: 'Editorial Studio',
  language: 'en',
  theme: 'light',
  customVideoProperties: DEFAULT_CUSTOM_VIDEO_PROPERTIES,
  seeded: false,
  updatedAt: 0,
};

export default function App() {
  const [ready, setReady] = useState(false);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('hcq_sidebar_collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [openEpisodeId, setOpenEpisodeId] = useState<string | null>(null);
  const [selectedIdeaId, setSelectedIdeaId] = useState<string | null>(null);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Channel Editor Modal State
  const [channelModalState, setChannelModalState] = useState<{
    open: boolean;
    initialChannel: Channel | null;
  }>({ open: false, initialChannel: null });

  useEffect(() => {
    let mounted = true;
    ensureSeeded().then(() => {
      if (mounted) setReady(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const settingsRecord = useLiveQuery(() => db.settings.get('singleton'), []);
  const allChannels = useLiveQuery(() => db.channels.toArray(), []) ?? [];
  const rawCategories = useLiveQuery(() => db.categories.toArray(), []) ?? [];
  const rawIdeas = useLiveQuery(() => db.ideas.toArray(), []) ?? [];
  const rawEpisodes = useLiveQuery(() => db.episodes.toArray(), []) ?? [];
  const rawSources = useLiveQuery(() => db.sources.toArray(), []) ?? [];
  const rawAssets = useLiveQuery(() => db.assets.toArray(), []) ?? [];
  const rawCompetitors = useLiveQuery(() => db.competitors.toArray(), []) ?? [];
  const rawCompetitorVideos = useLiveQuery(() => db.competitorVideos.toArray(), []) ?? [];
  const rawAnalytics = useLiveQuery(() => db.analytics.toArray(), []) ?? [];
  const rawTimelineEvents = useLiveQuery(() => db.timelineEvents.toArray(), []) ?? [];
  const rawTasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const rawNotes = useLiveQuery(() => db.notes.toArray(), []) ?? [];
  const rawPropertyDefs = useLiveQuery(() => db.propertyDefs.toArray(), []) ?? [];
  const rawSavedViews = useLiveQuery(() => db.savedViews.toArray(), []) ?? [];
  const rawTemplates = useLiveQuery(() => db.templates.toArray(), []) ?? [];
  const rawPromptTemplates = useLiveQuery(() => db.promptTemplates.toArray(), []) ?? [];
  const rawCustomDatabases = useLiveQuery(() => db.customDatabases.toArray(), []) ?? [];
  const rawCustomRecords = useLiveQuery(() => db.customRecords.toArray(), []) ?? [];

  const settings = settingsRecord ?? FALLBACK_SETTINGS;

  const activeChannels = useMemo(
    () => allChannels.filter((c) => !c.archived),
    [allChannels]
  );

  const activeChannel = useMemo(() => {
    return (
      activeChannels.find((c) => c.id === settings.activeChannelId) ??
      activeChannels[0] ??
      allChannels[0] ??
      null
    );
  }, [activeChannels, allChannels, settings.activeChannelId]);

  const activeChannelId = activeChannel?.id ?? '';
  const language = activeChannel?.language ?? settings.language ?? 'en';
  const t = translations[language];

  // Strictly filter collections by activeChannelId
  const channelCategories = useMemo(
    () => getChannelCategories(rawCategories, activeChannelId),
    [rawCategories, activeChannelId]
  );
  const availableCategories = useMemo(
    () => getAvailableCategories(rawCategories, activeChannelId),
    [rawCategories, activeChannelId]
  );
  const defaultCategoryId = channelCategories[0]?.id ?? availableCategories[0]?.id ?? '';

  // Count usage across all records so General category counts are exact across channels
  const usageByCategoryId = useMemo<Record<string, CategoryUsageStats>>(() => {
    const map: Record<string, CategoryUsageStats> = {};
    const ensure = (id: string) => {
      if (!map[id]) {
        map[id] = { ideas: 0, videos: 0, sources: 0, events: 0, total: 0 };
      }
      return map[id];
    };
    for (const i of rawIdeas) {
      if (i.historicalPeriod) {
        const s = ensure(i.historicalPeriod);
        s.ideas += 1;
        s.total += 1;
      }
    }
    for (const ep of rawEpisodes) {
      if (ep.era) {
        const s = ensure(ep.era);
        s.videos += 1;
        s.total += 1;
      }
    }
    for (const src of rawSources) {
      if (src.era) {
        const s = ensure(src.era);
        s.sources += 1;
        s.total += 1;
      }
    }
    for (const evt of rawTimelineEvents) {
      if (evt.era) {
        const s = ensure(evt.era);
        s.events += 1;
        s.total += 1;
      }
    }
    return map;
  }, [rawIdeas, rawEpisodes, rawSources, rawTimelineEvents]);

  const sanitizeCategoryIdForChannel = useCallback(
    (categoryId: string): string => {
      if (!categoryId) return '';
      const found = rawCategories.find((c) => c.id === categoryId);
      if (!found) return categoryId;
      if (found.channelId && found.channelId !== activeChannelId) {
        return '';
      }
      return categoryId;
    },
    [rawCategories, activeChannelId]
  );

  const ideas = useMemo(
    () => rawIdeas.filter((i) => i.channelId === activeChannelId),
    [rawIdeas, activeChannelId]
  );
  const episodes = useMemo(
    () => rawEpisodes.filter((e) => e.channelId === activeChannelId),
    [rawEpisodes, activeChannelId]
  );
  const filteredSources = useMemo(
    () => rawSources.filter((s) => s.channelId === activeChannelId),
    [rawSources, activeChannelId]
  );
  const assets = useMemo(
    () => rawAssets.filter((a) => a.channelId === activeChannelId),
    [rawAssets, activeChannelId]
  );
  const competitors = useMemo(
    () => rawCompetitors.filter((c) => c.channelId === activeChannelId),
    [rawCompetitors, activeChannelId]
  );
  const competitorVideos = useMemo(
    () => rawCompetitorVideos.filter((v) => v.workspaceChannelId === activeChannelId),
    [rawCompetitorVideos, activeChannelId]
  );
  const analytics = useMemo(
    () => rawAnalytics.filter((a) => a.channelId === activeChannelId),
    [rawAnalytics, activeChannelId]
  );
  const timelineEvents = useMemo(
    () => rawTimelineEvents.filter((ev) => ev.channelId === activeChannelId),
    [rawTimelineEvents, activeChannelId]
  );
  const tasks = useMemo(
    () => rawTasks.filter((tsk) => tsk.channelId === activeChannelId),
    [rawTasks, activeChannelId]
  );
  const notes = useMemo(
    () => rawNotes.filter((n) => n.channelId === activeChannelId),
    [rawNotes, activeChannelId]
  );
  const propertyDefs = useMemo(
    () => rawPropertyDefs.filter((p) => p.channelId === activeChannelId),
    [rawPropertyDefs, activeChannelId]
  );
  const savedViews = useMemo(
    () => rawSavedViews.filter((v) => v.channelId === activeChannelId),
    [rawSavedViews, activeChannelId]
  );
  const templates = useMemo(
    () => rawTemplates.filter((tpl) => tpl.channelId === activeChannelId),
    [rawTemplates, activeChannelId]
  );
  const availablePromptTemplates = useMemo(
    () => getAvailablePromptTemplates(rawPromptTemplates, activeChannelId),
    [rawPromptTemplates, activeChannelId]
  );
  const customDatabases = useMemo(
    () => rawCustomDatabases.filter((cdb) => cdb.channelId === activeChannelId),
    [rawCustomDatabases, activeChannelId]
  );
  const customRecords = useMemo(
    () => rawCustomRecords.filter((r) => r.channelId === activeChannelId),
    [rawCustomRecords, activeChannelId]
  );

  const dataset = useMemo<WorkspaceDataset>(
    () => ({
      ideas,
      episodes,
      sources: filteredSources,
      assets,
      tasks,
      analytics,
      customDatabases,
      customRecords,
      propertyDefs,
    }),
    [ideas, episodes, filteredSources, assets, tasks, analytics, customDatabases, customRecords, propertyDefs]
  );

  const propsByDb = useMemo(() => {
    const map: Record<string, CustomPropertyDef[]> = {};
    for (const p of propertyDefs) {
      if (!map[p.databaseId]) map[p.databaseId] = [];
      map[p.databaseId].push(p);
    }
    return map;
  }, [propertyDefs]);

  const viewsByDb = useMemo(() => {
    const map: Record<string, SavedDatabaseView[]> = {};
    for (const v of savedViews) {
      if (!map[v.databaseId]) map[v.databaseId] = [];
      map[v.databaseId].push(v);
    }
    return map;
  }, [savedViews]);

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dir = language === 'fa' ? 'rtl' : 'ltr';
    root.lang = language;
  }, [settings.theme, language]);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem('hcq_sidebar_collapsed', next ? '1' : '0');
      } catch {
        // ignore storage restrictions
      }
      return next;
    });
  }, []);

  const pushToast = useCallback((text: string, variant: 'success' | 'error' = 'success') => {
    setToasts((prev) => [...prev, { id: createId('toast'), text, variant }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<WorkspaceSettings>) => {
    const current = (await db.settings.get('singleton')) ?? FALLBACK_SETTINGS;
    await db.settings.put({
      ...current,
      ...patch,
      id: 'singleton',
      seeded: true,
      updatedAt: Date.now(),
    });
  }, []);

  const handleToggleTheme = useCallback(() => {
    updateSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
  }, [settings.theme, updateSettings]);

  const handleToggleLanguage = useCallback(async () => {
    const nextLang = language === 'en' ? 'fa' : 'en';
    await updateSettings({ language: nextLang });
    if (activeChannel) {
      await db.channels.put({ ...activeChannel, language: nextLang, updatedAt: Date.now() });
    }
  }, [language, activeChannel, updateSettings]);

  const handleSwitchChannel = useCallback(
    async (targetChannelId: string) => {
      const target = allChannels.find((c) => c.id === targetChannelId);
      if (!target) return;
      await updateSettings({
        activeChannelId: target.id,
        channelName: target.name,
        creatorName: target.creatorName,
        language: target.language,
      });
      setOpenEpisodeId(null);
      setSelectedIdeaId(null);
      setSelectedSourceId(null);
      setSelectedAssetId(null);
      setSelectedNoteId(null);
      if (activeSection.startsWith('db:')) {
        setActiveSection('overview');
      }
      pushToast(t.channels.switchedToast);
    },
    [allChannels, activeSection, t, updateSettings, pushToast]
  );

  // Channel Management Handlers
  const handleSaveChannel = useCallback(
    async (channel: Channel, isNew: boolean) => {
      if (isNew) {
        await initializeNewChannelData(channel);
        await handleSwitchChannel(channel.id);
        pushToast(t.channels.createdToast);
      } else {
        await db.channels.put({ ...channel, updatedAt: Date.now() });
        if (channel.id === activeChannelId) {
          await updateSettings({
            channelName: channel.name,
            creatorName: channel.creatorName,
            language: channel.language,
          });
        }
        pushToast(t.common.saved);
      }
    },
    [activeChannelId, t, handleSwitchChannel, updateSettings, pushToast]
  );

  const handleDuplicateChannel = useCallback(
    async (sourceChannelId: string, includeData: boolean) => {
      const duplicated = await duplicateChannelWithData(
        sourceChannelId,
        includeData,
        t.common.copy
      );
      if (duplicated) {
        await handleSwitchChannel(duplicated.id);
        pushToast(t.channels.duplicatedToast);
      }
    },
    [t, handleSwitchChannel, pushToast]
  );

  const handleArchiveChannel = useCallback(
    async (channel: Channel, archived: boolean) => {
      await db.channels.put({ ...channel, archived, updatedAt: Date.now() });
      if (archived && channel.id === activeChannelId) {
        const remaining = activeChannels.filter((c) => c.id !== channel.id);
        if (remaining[0]) {
          await handleSwitchChannel(remaining[0].id);
        } else {
          setActiveSection('all_channels');
        }
      }
      pushToast(t.common.saved);
    },
    [activeChannelId, activeChannels, handleSwitchChannel, t, pushToast]
  );

  const handleDeleteChannel = useCallback(
    async (channelId: string) => {
      if (allChannels.length <= 1) {
        pushToast(t.channels.confirmDeleteBody, 'error');
        return;
      }
      const nextActiveId = await deleteChannelAndAllData(channelId);
      if (nextActiveId) {
        await handleSwitchChannel(nextActiveId);
      } else {
        setActiveSection('all_channels');
      }
      pushToast(t.channels.deletedToast);
    },
    [allChannels.length, t, handleSwitchChannel, pushToast]
  );

  const handleOpenChannelEpisode = useCallback((targetChannelId: string, episodeId: string) => {
    handleSwitchChannel(targetChannelId).then(() => {
      setActiveSection('episodes');
      setOpenEpisodeId(episodeId);
    });
  }, [handleSwitchChannel]);

  // Property Definitions & Saved Views CRUD
  const handleAddProperty = async (prop: CustomPropertyDef) => {
    await db.propertyDefs.put({ ...prop, channelId: activeChannelId });
  };

  const handleDeleteProperty = async (id: string) => {
    await db.propertyDefs.delete(id);
  };

  const handleSaveView = async (view: SavedDatabaseView) => {
    await db.savedViews.put({ ...view, channelId: activeChannelId });
  };

  const handleDeleteView = async (id: string) => {
    await db.savedViews.delete(id);
  };

  // Page Templates CRUD
  const handleSaveTemplate = async (tpl: PageTemplate) => {
    await db.templates.put({ ...tpl, channelId: activeChannelId });
  };

  const handleDeleteTemplate = async (id: string) => {
    await db.templates.delete(id);
  };

  // Prompt Templates CRUD (strict channel / general scope isolation)
  const handleSavePromptTemplate = useCallback(
    async (tpl: PromptTemplate) => {
      const normalizedChannelId = tpl.channelId ?? null;
      if (normalizedChannelId !== null && normalizedChannelId !== activeChannelId) {
        pushToast(t.channels.isolationErrorToast, 'error');
        return;
      }
      await db.promptTemplates.put({
        ...tpl,
        channelId: normalizedChannelId,
        updatedAt: Date.now(),
      });
    },
    [activeChannelId, t, pushToast]
  );

  const handleDeletePromptTemplate = useCallback(
    async (id: string) => {
      const target = rawPromptTemplates.find((p) => p.id === id);
      if (!target) return;
      if (target.channelId && target.channelId !== activeChannelId) {
        pushToast(t.channels.isolationErrorToast, 'error');
        return;
      }
      await db.promptTemplates.delete(id);
    },
    [activeChannelId, rawPromptTemplates, t, pushToast]
  );

  // Categories CRUD (strict scope isolation + safe delete/reassign)
  const handleSaveCategory = useCallback(
    async (cat: WorkspaceCategory, isNew: boolean) => {
      const normalizedChannelId = cat.channelId ?? null;
      if (normalizedChannelId !== null && normalizedChannelId !== activeChannelId) {
        pushToast(t.common.cancel, 'error');
        return;
      }
      if (
        isDuplicateCategoryName(
          cat.name,
          normalizedChannelId,
          rawCategories,
          isNew ? undefined : cat.id
        )
      ) {
        pushToast(t.categories.duplicateError, 'error');
        return;
      }
      const now = Date.now();
      await db.categories.put({
        ...cat,
        channelId: normalizedChannelId,
        name: cat.name.trim(),
        createdAt: isNew ? now : cat.createdAt ?? now,
        updatedAt: now,
      });
      pushToast(isNew ? t.categories.createdToast : t.categories.updatedToast);
    },
    [activeChannelId, rawCategories, t, pushToast]
  );

  const handleDeleteCategory = useCallback(
    async (id: string, reassignToId: string) => {
      const target = rawCategories.find((c) => c.id === id);
      if (!target) return;
      if (target.channelId && target.channelId !== activeChannelId) {
        pushToast(t.common.cancel, 'error');
        return;
      }
      const safeReassign = reassignToId ? sanitizeCategoryIdForChannel(reassignToId) : '';
      const now = Date.now();
      await db.transaction(
        'rw',
        [db.categories, db.ideas, db.episodes, db.sources, db.timelineEvents],
        async () => {
          await db.ideas
            .where('historicalPeriod')
            .equals(id)
            .modify({ historicalPeriod: safeReassign, updatedAt: now });
          await db.episodes
            .where('era')
            .equals(id)
            .modify({ era: safeReassign, updatedAt: now });
          await db.sources
            .where('era')
            .equals(id)
            .modify({ era: safeReassign, updatedAt: now });
          await db.timelineEvents
            .where('era')
            .equals(id)
            .modify({ era: safeReassign, updatedAt: now });
          await db.categories.delete(id);
        }
      );
      pushToast(t.categories.deletedToast);
    },
    [activeChannelId, rawCategories, sanitizeCategoryIdForChannel, t, pushToast]
  );

  // Ideas CRUD & Promotion
  const handleSaveIdea = async (idea: ContentIdea) => {
    await db.ideas.put({
      ...idea,
      channelId: activeChannelId,
      historicalPeriod: sanitizeCategoryIdForChannel(idea.historicalPeriod),
    });
  };

  const handleDeleteIdea = async (id: string) => {
    await db.ideas.delete(id);
  };

  const handleCreateIdea = async () => {
    const now = Date.now();
    const idea: ContentIdea = {
      id: createId('idea'),
      channelId: activeChannelId,
      title: '',
      civilization: '',
      historicalPeriod: defaultCategoryId,
      storyAngle: '',
      demand: 'medium',
      competition: 'low',
      priority: 'medium',
      status: 'backlog',
      notes: '',
      linkedEpisodeId: '',
      customProperties: {},
      blocks: [{ id: createId('blk'), type: 'paragraph', content: '' }],
      createdAt: now,
      updatedAt: now,
    };
    await db.ideas.put(idea);
    setActiveSection('ideas');
    setSelectedIdeaId(idea.id);
  };

  const handlePromoteIdeaToVideo = async (idea: ContentIdea) => {
    const now = Date.now();
    const newEp: Episode = {
      id: createId('ep'),
      channelId: activeChannelId,
      title: idea.title || '',
      series: idea.civilization || '',
      civilization: idea.civilization || '',
      era: idea.historicalPeriod,
      stage: 'researching',
      format: 'documentary',
      targetDate: '',
      durationMinutes: 22,
      hook: idea.storyAngle || '',
      thumbnailConcept: '',
      youtubeUrl: '',
      coverId: 'slate',
      sourceIds: [],
      customProperties: {},
      blocks:
        idea.blocks && idea.blocks.length > 0
          ? idea.blocks.map((b) => ({ ...b, id: createId('blk') }))
          : [
              { id: createId('blk'), type: 'heading', meta: '2', content: idea.storyAngle || '' },
              { id: createId('blk'), type: 'paragraph', content: idea.notes || '' },
            ],
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', [db.episodes, db.ideas], async () => {
      await db.episodes.put(newEp);
      await db.ideas.put({
        ...idea,
        channelId: activeChannelId,
        status: 'in_production',
        linkedEpisodeId: newEp.id,
        updatedAt: now,
      });
    });
    pushToast(t.ideas.promotedSuccess);
    setSelectedIdeaId(null);
    setActiveSection('episodes');
    setOpenEpisodeId(newEp.id);
  };

  // Episode CRUD & Templates
  const handleCreateEpisode = async (defaults?: Partial<Episode>) => {
    const now = Date.now();
    const newEp: Episode = {
      id: createId('ep'),
      channelId: activeChannelId,
      title: '',
      series: '',
      era: defaultCategoryId,
      stage: 'idea',
      format: 'documentary',
      targetDate: '',
      durationMinutes: 20,
      hook: '',
      thumbnailConcept: '',
      youtubeUrl: '',
      coverId: 'slate',
      sourceIds: [],
      customProperties: {},
      blocks: [
        { id: createId('blk'), type: 'heading', meta: '2', content: '' },
        { id: createId('blk'), type: 'paragraph', content: '' },
      ],
      pinned: false,
      createdAt: now,
      updatedAt: now,
      ...defaults,
    };
    await db.episodes.put(newEp);
    setOpenEpisodeId(newEp.id);
  };

  const handleCreateEpisodeFromTemplate = async (tpl: PageTemplate) => {
    await handleCreateEpisode({
      title: tpl.name ? `${tpl.name}` : '',
      series: tpl.defaultSeries || '',
      format: tpl.defaultFormat || 'documentary',
      era: tpl.defaultEra || defaultCategoryId,
      coverId: tpl.coverId || 'slate',
      blocks: tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
    });
    setActiveSection('episodes');
  };

  const handleDuplicateEpisode = async (episode: Episode) => {
    const now = Date.now();
    const copy: Episode = {
      ...episode,
      id: createId('ep'),
      channelId: activeChannelId,
      title: `${episode.title || t.common.untitled} (${t.common.copy})`,
      pinned: false,
      archived: false,
      alternativeTitles: episode.alternativeTitles ? [...episode.alternativeTitles] : undefined,
      thumbnailConcepts: episode.thumbnailConcepts
        ? episode.thumbnailConcepts.map((c) => ({ ...c, id: createId('thc') }))
        : undefined,
      historicalTimeline: episode.historicalTimeline
        ? episode.historicalTimeline.map((b) => ({ ...b, id: createId('hb') }))
        : undefined,
      factCheckNotes: episode.factCheckNotes
        ? episode.factCheckNotes.map((f) => ({ ...f, id: createId('fc') }))
        : undefined,
      voiceoverInfo: episode.voiceoverInfo ? { ...episode.voiceoverInfo } : undefined,
      voiceoverFiles: episode.voiceoverFiles
        ? episode.voiceoverFiles.map((f) => ({ ...f, id: createId('aud') }))
        : undefined,
      scenes: episode.scenes
        ? episode.scenes.map((s) => ({ ...s, id: createId('scn') }))
        : undefined,
      editingChecklist: episode.editingChecklist
        ? episode.editingChecklist.map((c) => ({ ...c, id: createId('chk') }))
        : undefined,
      seo: episode.seo
        ? {
            ...episode.seo,
            chapters: episode.seo.chapters.map((ch) => ({ ...ch, id: createId('ch') })),
            tags: [...episode.seo.tags],
          }
        : undefined,
      blocks: episode.blocks.map((b) => ({ ...b, id: createId('blk') })),
      customProperties: { ...(episode.customProperties ?? {}) },
      createdAt: now,
      updatedAt: now,
    };
    await db.episodes.put(copy);
    setOpenEpisodeId(copy.id);
    pushToast(t.notion.duplicated);
  };

  const handleUpdateEpisode = async (episode: Episode) => {
    await db.episodes.put({
      ...episode,
      channelId: activeChannelId,
      era: sanitizeCategoryIdForChannel(episode.era),
    });
  };

  const handleDeleteEpisode = async (id: string) => {
    await db.episodes.delete(id);
    if (openEpisodeId === id) setOpenEpisodeId(null);
  };

  // Source CRUD
  const handleSaveSource = async (source: ResearchSource) => {
    await db.sources.put({
      ...source,
      channelId: activeChannelId,
      era: sanitizeCategoryIdForChannel(source.era),
    });
  };

  const handleDeleteSource = async (id: string) => {
    await db.sources.delete(id);
    const affected = episodes.filter((ep) => ep.sourceIds.includes(id));
    for (const ep of affected) {
      await db.episodes.put({
        ...ep,
        sourceIds: ep.sourceIds.filter((sid) => sid !== id),
        updatedAt: Date.now(),
      });
    }
  };

  // Assets CRUD
  const handleSaveAsset = async (asset: ProductionAsset) => {
    await db.assets.put({ ...asset, channelId: activeChannelId });
  };

  const handleDeleteAsset = async (id: string) => {
    await db.assets.delete(id);
  };

  // Competitors CRUD
  const handleSaveCompetitor = async (channel: CompetitorChannel) => {
    await db.competitors.put({ ...channel, channelId: activeChannelId });
  };

  const handleDeleteCompetitor = async (id: string) => {
    await db.competitors.delete(id);
  };

  const handleSaveCompetitorVideo = async (video: CompetitorVideo) => {
    await db.competitorVideos.put({ ...video, workspaceChannelId: activeChannelId });
  };

  const handleDeleteCompetitorVideo = async (id: string) => {
    await db.competitorVideos.delete(id);
  };

  const handleTurnCompetitorVideoIntoIdea = async (video: CompetitorVideo) => {
    const now = Date.now();
    const idea: ContentIdea = {
      id: createId('idea'),
      channelId: activeChannelId,
      title: video.title,
      civilization: video.topic,
      historicalPeriod: defaultCategoryId,
      storyAngle: video.takeaways,
      demand: 'high',
      competition: 'medium',
      priority: 'medium',
      status: 'evaluating',
      notes: `Inspired by competitor video (${video.views.toLocaleString()} views).`,
      linkedEpisodeId: '',
      createdAt: now,
      updatedAt: now,
    };
    await db.ideas.put(idea);
    pushToast(t.competitors.ideaCreated);
  };

  // Analytics CRUD
  const handleSaveAnalytics = async (snap: AnalyticsSnapshot) => {
    await db.analytics.put({ ...snap, channelId: activeChannelId });
  };

  const handleDeleteAnalytics = async (id: string) => {
    await db.analytics.delete(id);
  };

  // Timeline CRUD
  const handleSaveEvent = async (evt: TimelineEvent) => {
    await db.timelineEvents.put({
      ...evt,
      channelId: activeChannelId,
      era: sanitizeCategoryIdForChannel(evt.era),
    });
  };

  const handleDeleteEvent = async (id: string) => {
    await db.timelineEvents.delete(id);
  };

  const handleSpinEpisodeFromEvent = async (evt: TimelineEvent) => {
    const now = Date.now();
    const newEp: Episode = {
      id: createId('ep'),
      channelId: activeChannelId,
      title: evt.title ? `${evt.title} (${evt.yearLabel})` : evt.yearLabel,
      series: evt.region || '',
      era: evt.era,
      stage: 'idea',
      format: 'documentary',
      targetDate: '',
      durationMinutes: 20,
      hook: evt.significance || '',
      thumbnailConcept: '',
      youtubeUrl: '',
      coverId: 'slate',
      sourceIds: [],
      customProperties: {},
      blocks: [
        { id: createId('blk'), type: 'heading', meta: '2', content: evt.yearLabel },
        { id: createId('blk'), type: 'paragraph', content: evt.significance || '' },
      ],
      pinned: false,
      createdAt: now,
      updatedAt: now,
    };
    await db.transaction('rw', [db.episodes, db.timelineEvents], async () => {
      await db.episodes.put(newEp);
      await db.timelineEvents.put({
        ...evt,
        channelId: activeChannelId,
        linkedEpisodeIds: [...evt.linkedEpisodeIds, newEp.id],
        updatedAt: now,
      });
    });
    pushToast(t.timeline.episodeCreatedFromEvent);
    setActiveSection('episodes');
    setOpenEpisodeId(newEp.id);
  };

  // Task CRUD
  const handleSaveTask = async (task: ProductionTask) => {
    await db.tasks.put({ ...task, channelId: activeChannelId });
  };

  const handleToggleTask = async (task: ProductionTask) => {
    await db.tasks.put({
      ...task,
      channelId: activeChannelId,
      status: task.status === 'done' ? 'todo' : 'done',
      updatedAt: Date.now(),
    });
  };

  const handleDeleteTask = async (id: string) => {
    await db.tasks.delete(id);
  };

  // Note CRUD
  const handleSaveNote = async (note: WorkspaceNote) => {
    await db.notes.put({ ...note, channelId: activeChannelId });
  };

  const handleDeleteNote = async (id: string) => {
    await db.notes.delete(id);
  };

  // Custom Databases & Records CRUD
  const handleCreateCustomDatabase = async (name: string) => {
    const now = Date.now();
    const cdb: CustomDatabase = {
      id: createId('cdb'),
      channelId: activeChannelId,
      name,
      description: '',
      createdAt: now,
      updatedAt: now,
    };
    const defaultStatusProp: CustomPropertyDef = {
      id: createId('prop'),
      channelId: activeChannelId,
      databaseId: cdb.id,
      name: 'Status',
      type: 'status',
      options: ['Draft', 'Active', 'Complete'],
    };
    await db.transaction('rw', [db.customDatabases, db.propertyDefs], async () => {
      await db.customDatabases.put(cdb);
      await db.propertyDefs.put(defaultStatusProp);
    });
    setActiveSection(`db:${cdb.id}`);
  };

  const handleSaveCustomDatabase = async (cdb: CustomDatabase) => {
    await db.customDatabases.put({ ...cdb, channelId: activeChannelId });
  };

  const handleDeleteCustomDatabase = async (id: string) => {
    await db.transaction(
      'rw',
      [db.customDatabases, db.customRecords, db.propertyDefs, db.savedViews],
      async () => {
        await db.customDatabases.delete(id);
        await db.customRecords.where('databaseId').equals(id).delete();
        await db.propertyDefs.where('databaseId').equals(id).delete();
        await db.savedViews.where('databaseId').equals(id).delete();
      }
    );
    if (activeSection === `db:${id}`) {
      setActiveSection('overview');
    }
  };

  const handleSaveCustomRecord = async (rec: CustomRecord) => {
    await db.customRecords.put({ ...rec, channelId: activeChannelId });
  };

  const handleDeleteCustomRecord = async (id: string) => {
    await db.customRecords.delete(id);
  };

  const handleUseTemplate = async (tpl: PageTemplate) => {
    const now = Date.now();
    if (tpl.targetDatabase === 'episodes') {
      await handleCreateEpisodeFromTemplate(tpl);
      return;
    }
    if (tpl.targetDatabase === 'ideas') {
      const idea: ContentIdea = {
        id: createId('idea'),
        channelId: activeChannelId,
        title: tpl.name || '',
        civilization: tpl.defaultSeries || '',
        historicalPeriod: tpl.defaultEra || defaultCategoryId,
        storyAngle: tpl.description || '',
        demand: 'medium',
        competition: 'low',
        priority: 'medium',
        status: 'backlog',
        notes: '',
        linkedEpisodeId: '',
        blocks: tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
        createdAt: now,
        updatedAt: now,
      };
      await db.ideas.put(idea);
      setActiveSection('ideas');
      setSelectedIdeaId(idea.id);
      return;
    }
    if (tpl.targetDatabase === 'notes') {
      const note: WorkspaceNote = {
        id: createId('note'),
        channelId: activeChannelId,
        title: tpl.name || '',
        category: tpl.defaultSeries || 'Editorial',
        coverId: tpl.coverId || 'slate',
        pinned: false,
        blocks: tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
        createdAt: now,
        updatedAt: now,
      };
      await db.notes.put(note);
      setActiveSection('notes');
      setSelectedNoteId(note.id);
      return;
    }
    let targetDb = customDatabases[0];
    if (!targetDb) {
      targetDb = {
        id: createId('cdb'),
        channelId: activeChannelId,
        name: tpl.name || t.sidebar.customDatabases,
        description: '',
        createdAt: now,
        updatedAt: now,
      };
      await db.customDatabases.put(targetDb);
    }
    const rec: CustomRecord = {
      id: createId('crec'),
      channelId: activeChannelId,
      databaseId: targetDb.id,
      title: tpl.name || '',
      coverId: tpl.coverId || 'slate',
      properties: {},
      blocks: tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
      createdAt: now,
      updatedAt: now,
    };
    await db.customRecords.put(rec);
    setActiveSection(`db:${targetDb.id}`);
  };

  // Quick Create from Sidebar
  const handleQuickCreate = async (kind: 'idea' | 'episode' | 'task' | 'source' | 'asset') => {
    const now = Date.now();
    if (kind === 'episode') {
      setActiveSection('episodes');
      await handleCreateEpisode();
    } else if (kind === 'idea') {
      await handleCreateIdea();
    } else if (kind === 'source') {
      const src: ResearchSource = {
        id: createId('src'),
        channelId: activeChannelId,
        title: '',
        author: '',
        sourceType: 'primary',
        era: defaultCategoryId,
        region: '',
        yearPeriod: '',
        verification: 'cross_check',
        reliabilityRating: 4,
        url: '',
        citation: '',
        keyQuotes: '',
        notes: '',
        createdAt: now,
        updatedAt: now,
      };
      await db.sources.put(src);
      setActiveSection('sources');
      setSelectedSourceId(src.id);
    } else if (kind === 'asset') {
      const ast: ProductionAsset = {
        id: createId('ast'),
        channelId: activeChannelId,
        title: '',
        assetType: 'ai_prompt',
        status: 'draft',
        episodeId: '',
        promptText: '',
        fileRef: '',
        notes: '',
        createdAt: now,
        updatedAt: now,
      };
      await db.assets.put(ast);
      setActiveSection('assets');
      setSelectedAssetId(ast.id);
    } else if (kind === 'task') {
      setActiveSection('tasks');
    }
  };

  const activeEpisode = useMemo(
    () => episodes.find((e) => e.id === openEpisodeId) ?? null,
    [episodes, openEpisodeId]
  );

  const activeIdeas = useMemo(() => ideas.filter((i) => !i.archived), [ideas]);
  const activeEpisodes = useMemo(() => episodes.filter((e) => !e.archived), [episodes]);
  const activeSources = useMemo(() => filteredSources.filter((s) => !s.archived), [filteredSources]);
  const activeAssets = useMemo(() => assets.filter((a) => !a.archived), [assets]);
  const activeTasks = useMemo(() => tasks.filter((tsk) => !tsk.archived), [tasks]);

  const pinnedEpisodes = useMemo(
    () => episodes.filter((e) => e.pinned && !e.archived),
    [episodes]
  );
  const pinnedNotes = useMemo(() => notes.filter((n) => n.pinned), [notes]);

  const customRecordCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of customRecords) {
      if (!r.archived) {
        map[r.databaseId] = (map[r.databaseId] ?? 0) + 1;
      }
    }
    return map;
  }, [customRecords]);

  const counts = useMemo(
    () => ({
      ideas: activeIdeas.length,
      episodes: activeEpisodes.length,
      sources: activeSources.length,
      assets: activeAssets.length,
      competitors: competitors.length,
      analytics: analytics.length,
      timeline: timelineEvents.length,
      openTasks: activeTasks.filter((tsk) => tsk.status !== 'done').length,
      notes: notes.length,
      templates: templates.length,
    }),
    [
      activeIdeas,
      activeEpisodes,
      activeSources,
      activeAssets,
      competitors,
      analytics,
      timelineEvents,
      activeTasks,
      notes,
      templates,
    ]
  );

  const handleCommandSelect = (kind: SearchResultKind, id: string, meta?: string) => {
    if (kind === 'episode') {
      setActiveSection('episodes');
      setOpenEpisodeId(id);
    } else if (kind === 'idea') {
      setActiveSection('ideas');
      setSelectedIdeaId(id);
    } else if (kind === 'source') {
      setActiveSection('sources');
      setSelectedSourceId(id);
    } else if (kind === 'asset') {
      setActiveSection('assets');
      setSelectedAssetId(id);
    } else if (kind === 'competitor') {
      setActiveSection('competitors');
    } else if (kind === 'event') {
      setActiveSection('timeline');
    } else if (kind === 'task') {
      setActiveSection('tasks');
    } else if (kind === 'note') {
      setActiveSection('notes');
      setSelectedNoteId(id);
    } else if (kind === 'template') {
      setActiveSection('templates');
    } else if (kind === 'customRecord' && meta) {
      setActiveSection(`db:${meta}`);
    }
  };

  const topBarAction = useMemo(() => {
    if (activeSection === 'overview' || activeSection === 'episodes') {
      return {
        label: t.episodes.newEpisode,
        handler: () => {
          setActiveSection('episodes');
          handleCreateEpisode();
        },
      };
    }
    if (activeSection === 'ideas') {
      return {
        label: t.ideas.newIdea,
        handler: handleCreateIdea,
      };
    }
    if (activeSection === 'calendar') {
      return {
        label: t.calendar.scheduleVideo,
        handler: () =>
          handleCreateEpisode({
            stage: 'scheduled',
            targetDate: new Date().toISOString().slice(0, 10),
          }),
      };
    }
    return undefined;
  }, [activeSection, t]);

  useEffect(() => {
    let chordPending = false;
    let chordTimer: number | undefined;

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target.isContentEditable
      );
    };

    const resetChord = () => {
      chordPending = false;
      if (chordTimer) {
        window.clearTimeout(chordTimer);
        chordTimer = undefined;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();

      if (mod && key === 'k') {
        e.preventDefault();
        setShortcutsOpen(false);
        setSearchOpen((prev) => !prev);
        return;
      }

      if (mod && (e.key === '\\' || e.code === 'Backslash')) {
        e.preventDefault();
        toggleSidebarCollapsed();
        return;
      }

      if (mod && e.shiftKey && key === 'l') {
        e.preventDefault();
        handleToggleTheme();
        return;
      }

      if (isEditableTarget(e.target) || mod || e.altKey) return;

      if (e.key === '?') {
        e.preventDefault();
        setSearchOpen(false);
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (searchOpen || shortcutsOpen) return;

      if (chordPending) {
        const navMap: Record<string, NavSection> = {
          d: 'overview',
          i: 'ideas',
          v: 'episodes',
          c: 'calendar',
          r: 'sources',
          a: 'analytics',
          t: 'tasks',
          s: 'settings',
        };
        const target = navMap[key];
        resetChord();
        if (target) {
          e.preventDefault();
          setActiveSection(target);
        }
        return;
      }

      if (key === 'g' && !e.shiftKey) {
        chordPending = true;
        chordTimer = window.setTimeout(resetChord, 900);
        return;
      }

      if (key === 'n' && !e.shiftKey && topBarAction) {
        e.preventDefault();
        topBarAction.handler();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      resetChord();
    };
  }, [
    toggleSidebarCollapsed,
    handleToggleTheme,
    searchOpen,
    shortcutsOpen,
    topBarAction,
  ]);

  const handlePaletteQuickAction = useCallback(
    (action: PaletteQuickAction) => {
      if (action === 'newEpisode') {
        setActiveSection('episodes');
        handleCreateEpisode();
      } else if (action === 'newIdea') {
        handleCreateIdea();
      } else if (action === 'toggleTheme') {
        handleToggleTheme();
      } else if (action === 'toggleLanguage') {
        handleToggleLanguage();
      } else if (action === 'toggleSidebar') {
        toggleSidebarCollapsed();
      } else if (action === 'openShortcuts') {
        setShortcutsOpen(true);
      }
    },
    [handleToggleTheme, handleToggleLanguage, toggleSidebarCollapsed]
  );

  const activeCustomDb = useMemo(
    () =>
      activeSection.startsWith('db:')
        ? customDatabases.find((d) => d.id === activeSection.slice(3)) ?? null
        : null,
    [activeSection, customDatabases]
  );

  if (!ready) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#191919] text-sm text-neutral-500">
        {t.appName}...
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-white dark:bg-[#191919] text-neutral-900 dark:text-[#ebebea]">
      <Sidebar
        openMobile={mobileSidebarOpen}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
        activeSection={activeSection}
        onNavigate={setActiveSection}
        channels={activeChannels}
        activeChannel={activeChannel}
        onSwitchChannel={handleSwitchChannel}
        onOpenCreateChannel={() => setChannelModalState({ open: true, initialChannel: null })}
        onOpenEditChannel={(ch) => setChannelModalState({ open: true, initialChannel: ch })}
        channelName={activeChannel?.name || settings.channelName}
        creatorName={activeChannel?.creatorName || settings.creatorName}
        theme={settings.theme}
        language={language}
        onToggleTheme={handleToggleTheme}
        onToggleLanguage={handleToggleLanguage}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenShortcuts={() => setShortcutsOpen(true)}
        onQuickCreate={handleQuickCreate}
        customDatabases={customDatabases}
        customRecordCounts={customRecordCounts}
        onCreateCustomDatabase={handleCreateCustomDatabase}
        counts={counts}
        pinnedEpisodes={pinnedEpisodes}
        pinnedNotes={pinnedNotes}
        onOpenEpisode={(id) => {
          setActiveSection('episodes');
          setOpenEpisodeId(id);
        }}
        onOpenNote={(id) => {
          setActiveSection('notes');
          setSelectedNoteId(id);
        }}
        onUnpinEpisode={(ep) =>
          handleUpdateEpisode({ ...ep, pinned: false, updatedAt: Date.now() })
        }
        onUnpinNote={(note) =>
          handleSaveNote({ ...note, pinned: false, updatedAt: Date.now() })
        }
        t={t}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          customDatabases={customDatabases}
          activeChannel={activeChannel}
          channelName={activeChannel?.name || settings.channelName}
          sidebarCollapsed={sidebarCollapsed}
          onToggleSidebar={toggleSidebarCollapsed}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onPrimaryAction={topBarAction?.handler}
          primaryActionLabel={topBarAction?.label}
          t={t}
        />

        <main className="flex-1 pb-12">
          {activeSection === 'all_channels' && (
            <AllChannelsView
              channels={allChannels}
              activeChannelId={activeChannelId}
              episodes={rawEpisodes}
              ideas={rawIdeas}
              analytics={rawAnalytics}
              tasks={rawTasks}
              t={t}
              onSwitchChannel={handleSwitchChannel}
              onOpenChannelEpisode={handleOpenChannelEpisode}
              onCreateChannel={() => setChannelModalState({ open: true, initialChannel: null })}
              onEditChannel={(ch) => setChannelModalState({ open: true, initialChannel: ch })}
              onDuplicateChannel={handleDuplicateChannel}
              onArchiveChannel={handleArchiveChannel}
              onDeleteChannel={handleDeleteChannel}
              onToast={pushToast}
            />
          )}

          {activeSection === 'overview' && (
            <OverviewView
              activeChannel={activeChannel}
              ideas={activeIdeas}
              episodes={activeEpisodes}
              sources={activeSources}
              assets={activeAssets}
              analytics={analytics}
              tasks={activeTasks}
              notes={notes}
              t={t}
              onNavigate={setActiveSection}
              onEditChannel={(ch) => setChannelModalState({ open: true, initialChannel: ch })}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onOpenIdea={(id) => {
                setActiveSection('ideas');
                setSelectedIdeaId(id);
              }}
              onOpenSource={(id) => {
                setActiveSection('sources');
                setSelectedSourceId(id);
              }}
              onOpenAsset={(id) => {
                setActiveSection('assets');
                setSelectedAssetId(id);
              }}
              onCreateEpisode={() => {
                setActiveSection('episodes');
                handleCreateEpisode();
              }}
              onCreateIdea={handleCreateIdea}
              onToggleTask={handleToggleTask}
              onOpenNote={(id) => {
                setActiveSection('notes');
                setSelectedNoteId(id);
              }}
            />
          )}

          {activeSection === 'ideas' && (
            <IdeasView
              ideas={ideas}
              episodes={activeEpisodes}
              activeChannelId={activeChannelId}
              categories={availableCategories}
              allCategories={rawCategories}
              usageByCategoryId={usageByCategoryId}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              customProperties={propsByDb.ideas ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb.ideas ?? []}
              dataset={dataset}
              selectedIdeaId={selectedIdeaId}
              onSelectIdea={setSelectedIdeaId}
              t={t}
              onSaveIdea={handleSaveIdea}
              onDeleteIdea={handleDeleteIdea}
              onPromoteToVideo={handlePromoteIdeaToVideo}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'episodes' && (
            <EpisodesView
              episodes={episodes}
              categories={availableCategories}
              customProperties={propsByDb.episodes ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb.episodes ?? []}
              templates={templates}
              dataset={dataset}
              language={language}
              t={t}
              onOpenEpisode={setOpenEpisodeId}
              onCreateEpisode={handleCreateEpisode}
              onCreateFromTemplate={handleCreateEpisodeFromTemplate}
              onUpdateEpisode={handleUpdateEpisode}
              onDuplicateEpisode={handleDuplicateEpisode}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'calendar' && (
            <CalendarView
              episodes={activeEpisodes}
              categories={availableCategories}
              language={language}
              t={t}
              onOpenEpisode={setOpenEpisodeId}
              onCreateEpisode={handleCreateEpisode}
              onUpdateEpisode={handleUpdateEpisode}
            />
          )}

          {activeSection === 'sources' && (
            <SourcesView
              sources={activeSources}
              episodes={activeEpisodes}
              activeChannelId={activeChannelId}
              categories={availableCategories}
              allCategories={rawCategories}
              usageByCategoryId={usageByCategoryId}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              customProperties={propsByDb.sources ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb.sources ?? []}
              dataset={dataset}
              selectedSourceId={selectedSourceId}
              onSelectSource={setSelectedSourceId}
              t={t}
              onSaveSource={handleSaveSource}
              onDeleteSource={handleDeleteSource}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'assets' && (
            <AssetsView
              assets={activeAssets}
              episodes={activeEpisodes}
              customProperties={propsByDb.assets ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb.assets ?? []}
              dataset={dataset}
              selectedAssetId={selectedAssetId}
              onSelectAsset={setSelectedAssetId}
              t={t}
              onSaveAsset={handleSaveAsset}
              onDeleteAsset={handleDeleteAsset}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'competitors' && (
            <CompetitorsView
              channels={competitors}
              videos={competitorVideos}
              t={t}
              onSaveChannel={handleSaveCompetitor}
              onDeleteChannel={handleDeleteCompetitor}
              onSaveVideo={handleSaveCompetitorVideo}
              onDeleteVideo={handleDeleteCompetitorVideo}
              onTurnTopicIntoIdea={handleTurnCompetitorVideoIntoIdea}
              onToast={pushToast}
            />
          )}

          {activeSection === 'analytics' && (
            <AnalyticsView
              snapshots={analytics}
              episodes={activeEpisodes}
              categories={availableCategories}
              currency={activeChannel?.currency ?? 'USD'}
              t={t}
              onSaveSnapshot={handleSaveAnalytics}
              onDeleteSnapshot={handleDeleteAnalytics}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onToast={pushToast}
            />
          )}

          {activeSection === 'timeline' && (
            <TimelineView
              events={timelineEvents}
              episodes={activeEpisodes}
              activeChannelId={activeChannelId}
              categories={availableCategories}
              allCategories={rawCategories}
              usageByCategoryId={usageByCategoryId}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              t={t}
              onSaveEvent={handleSaveEvent}
              onDeleteEvent={handleDeleteEvent}
              onSpinEpisodeFromEvent={handleSpinEpisodeFromEvent}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onToast={pushToast}
            />
          )}

          {activeSection === 'tasks' && (
            <TasksView
              tasks={activeTasks}
              episodes={activeEpisodes}
              customProperties={propsByDb.tasks ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb.tasks ?? []}
              dataset={dataset}
              t={t}
              onSaveTask={handleSaveTask}
              onDeleteTask={handleDeleteTask}
              onOpenEpisode={(id) => {
                setActiveSection('episodes');
                setOpenEpisodeId(id);
              }}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'notes' && (
            <NotesView
              notes={notes}
              selectedNoteId={selectedNoteId}
              onSelectNote={setSelectedNoteId}
              t={t}
              onSaveNote={handleSaveNote}
              onDeleteNote={handleDeleteNote}
            />
          )}

          {activeSection === 'templates' && (
            <TemplatesView
              templates={templates}
              promptTemplates={availablePromptTemplates}
              activeChannel={activeChannel}
              activeChannelId={activeChannelId}
              categories={availableCategories}
              language={language}
              t={t}
              onSaveTemplate={handleSaveTemplate}
              onDeleteTemplate={handleDeleteTemplate}
              onUseTemplate={handleUseTemplate}
              onSavePromptTemplate={handleSavePromptTemplate}
              onDeletePromptTemplate={handleDeletePromptTemplate}
              onToast={pushToast}
            />
          )}

          {activeCustomDb && (
            <CustomDatabaseView
              database={activeCustomDb}
              records={customRecords.filter((r) => r.databaseId === activeCustomDb.id)}
              properties={propsByDb[activeCustomDb.id] ?? []}
              allCustomDatabases={customDatabases}
              savedViews={viewsByDb[activeCustomDb.id] ?? []}
              templates={templates}
              dataset={dataset}
              language={language}
              t={t}
              onSaveDatabase={handleSaveCustomDatabase}
              onDeleteDatabase={handleDeleteCustomDatabase}
              onSaveRecord={handleSaveCustomRecord}
              onDeleteRecord={handleDeleteCustomRecord}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onSaveView={handleSaveView}
              onDeleteView={handleDeleteView}
              onToast={pushToast}
            />
          )}

          {activeSection === 'settings' && (
            <SettingsView
              settings={settings}
              activeChannel={activeChannel}
              activeChannelId={activeChannelId}
              categories={availableCategories}
              channelCategories={channelCategories}
              allCategories={rawCategories}
              usageByCategoryId={usageByCategoryId}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              ideas={ideas}
              episodes={episodes}
              sources={filteredSources}
              assets={assets}
              competitors={competitors}
              analytics={analytics}
              timelineEvents={timelineEvents}
              tasks={tasks}
              episodeProperties={propsByDb.episodes ?? []}
              allCustomDatabases={customDatabases}
              t={t}
              onUpdateSettings={updateSettings}
              onSaveChannel={async (ch, isNew = false) => handleSaveChannel(ch, isNew)}
              onOpenEditChannel={(ch) => setChannelModalState({ open: true, initialChannel: ch })}
              onOpenNewChannel={() => setChannelModalState({ open: true, initialChannel: null })}
              onSwitchChannel={handleSwitchChannel}
              onAddProperty={handleAddProperty}
              onDeleteProperty={handleDeleteProperty}
              onToast={pushToast}
            />
          )}
        </main>
      </div>

      {activeEpisode && (
        <EpisodeDetailModal
          episode={activeEpisode}
          activeChannel={activeChannel}
          activeChannelId={activeChannelId}
          categories={availableCategories}
          allCategories={rawCategories}
          usageByCategoryId={usageByCategoryId}
          onSaveCategory={handleSaveCategory}
          onDeleteCategory={handleDeleteCategory}
          customProperties={propsByDb.episodes ?? []}
          templates={templates}
          promptTemplates={availablePromptTemplates}
          dataset={dataset}
          sources={activeSources}
          assets={activeAssets}
          tasks={activeTasks}
          analytics={analytics}
          currency={activeChannel?.currency ?? 'USD'}
          t={t}
          onUpdate={handleUpdateEpisode}
          onDuplicate={handleDuplicateEpisode}
          onDelete={handleDeleteEpisode}
          onClose={() => setOpenEpisodeId(null)}
          onAddSource={handleSaveSource}
          onSaveAsset={handleSaveAsset}
          onDeleteAsset={handleDeleteAsset}
          onSaveSnapshot={handleSaveAnalytics}
          onDeleteSnapshot={handleDeleteAnalytics}
          onAddTask={handleSaveTask}
          onToggleTask={handleToggleTask}
          onToast={pushToast}
        />
      )}

      <ChannelEditorModal
        open={channelModalState.open}
        initialChannel={channelModalState.initialChannel}
        t={t}
        onSave={handleSaveChannel}
        onClose={() => setChannelModalState({ open: false, initialChannel: null })}
      />

      <CommandPalette
        open={searchOpen}
        theme={settings.theme}
        t={t}
        channels={activeChannels}
        activeChannelId={activeChannelId}
        categories={availableCategories}
        onSwitchChannel={handleSwitchChannel}
        ideas={ideas}
        episodes={episodes}
        sources={activeSources}
        assets={assets}
        competitors={competitors}
        timelineEvents={timelineEvents}
        tasks={activeTasks}
        notes={notes}
        customDatabases={customDatabases}
        customRecords={customRecords}
        templates={templates}
        onClose={() => setSearchOpen(false)}
        onSelect={handleCommandSelect}
        onNavigate={(section) => setActiveSection(section)}
        onQuickAction={handlePaletteQuickAction}
      />

      <ShortcutsModal
        open={shortcutsOpen}
        t={t}
        onClose={() => setShortcutsOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
