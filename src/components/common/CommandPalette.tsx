import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Film,
  Lightbulb,
  BookOpen,
  Sparkles,
  Telescope,
  Clock,
  CheckSquare,
  FileText,
  Database,
  LayoutTemplate,
  LayoutDashboard,
  Calendar,
  BarChart3,
  Settings,
  Sun,
  Moon,
  Languages,
  PanelLeft,
  Keyboard,
  Plus,
  X,
  ArrowRight,
  Layers,
} from 'lucide-react';
import type {
  Channel,
  CompetitorChannel,
  ContentIdea,
  CustomDatabase,
  CustomRecord,
  Episode,
  NavSection,
  PageTemplate,
  ProductionAsset,
  ProductionTask,
  ResearchSource,
  ThemeMode,
  TimelineEvent,
  WorkspaceCategory,
  WorkspaceNote,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { extractBlocksText } from '../../utils/notionEngine';
import { resolveCategoryLabel } from '../../utils/categoryHelpers';

export type SearchResultKind =
  | 'episode'
  | 'idea'
  | 'source'
  | 'asset'
  | 'competitor'
  | 'event'
  | 'task'
  | 'note'
  | 'customRecord'
  | 'template';

export type PaletteQuickAction =
  | 'newEpisode'
  | 'newIdea'
  | 'toggleTheme'
  | 'toggleLanguage'
  | 'toggleSidebar'
  | 'openShortcuts';

interface PaletteEntry {
  key: string;
  group: 'action' | 'record';
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  shortcut?: string;
  onRun: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  theme: ThemeMode;
  t: Translations;
  channels: Channel[];
  activeChannelId: string;
  categories?: WorkspaceCategory[];
  onSwitchChannel: (channelId: string) => void;
  ideas: ContentIdea[];
  episodes: Episode[];
  sources: ResearchSource[];
  assets: ProductionAsset[];
  competitors: CompetitorChannel[];
  timelineEvents: TimelineEvent[];
  tasks: ProductionTask[];
  notes: WorkspaceNote[];
  customDatabases: CustomDatabase[];
  customRecords: CustomRecord[];
  templates: PageTemplate[];
  onClose: () => void;
  onSelect: (kind: SearchResultKind, id: string, meta?: string) => void;
  onNavigate: (section: NavSection) => void;
  onQuickAction: (action: PaletteQuickAction) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  theme,
  t,
  channels,
  activeChannelId,
  categories = [],
  onSwitchChannel,
  ideas,
  episodes,
  sources,
  assets,
  competitors,
  timelineEvents,
  tasks,
  notes,
  customDatabases,
  customRecords,
  templates,
  onClose,
  onSelect,
  onNavigate,
  onQuickAction,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const entries = useMemo<PaletteEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const iconCls = 'w-4 h-4 text-neutral-500 dark:text-neutral-400 shrink-0';

    const quickActions: PaletteEntry[] = [
      {
        key: 'act:new-ep',
        group: 'action',
        title: t.ui.commandActions.newVideo,
        subtitle: t.nav.episodes,
        icon: <Plus className={iconCls} />,
        onRun: () => onQuickAction('newEpisode'),
      },
      {
        key: 'act:new-idea',
        group: 'action',
        title: t.ui.commandActions.newIdea,
        subtitle: t.nav.ideas,
        icon: <Plus className={iconCls} />,
        onRun: () => onQuickAction('newIdea'),
      },
      {
        key: 'act:theme',
        group: 'action',
        title: t.ui.commandActions.toggleTheme,
        subtitle: theme === 'light' ? t.sidebar.darkMode : t.sidebar.lightMode,
        icon: theme === 'light' ? <Moon className={iconCls} /> : <Sun className={iconCls} />,
        shortcut: '⌘⇧L',
        onRun: () => onQuickAction('toggleTheme'),
      },
      {
        key: 'act:lang',
        group: 'action',
        title: t.ui.commandActions.toggleLanguage,
        subtitle: t.sidebar.languageLabel,
        icon: <Languages className={iconCls} />,
        onRun: () => onQuickAction('toggleLanguage'),
      },
      {
        key: 'act:sidebar',
        group: 'action',
        title: t.ui.commandActions.toggleSidebar,
        subtitle: t.sidebar.workspace,
        icon: <PanelLeft className={iconCls} />,
        shortcut: '⌘\\',
        onRun: () => onQuickAction('toggleSidebar'),
      },
      {
        key: 'act:shortcuts',
        group: 'action',
        title: t.ui.commandActions.openShortcuts,
        subtitle: t.ui.shortcutsTitle,
        icon: <Keyboard className={iconCls} />,
        shortcut: '?',
        onRun: () => onQuickAction('openShortcuts'),
      },
    ];

    const navTargets: Array<{
      section: NavSection;
      label: string;
      icon: React.ReactNode;
      shortcut?: string;
    }> = [
      { section: 'all_channels', label: t.nav.all_channels, icon: <Layers className={iconCls} /> },
      { section: 'overview', label: t.nav.overview, icon: <LayoutDashboard className={iconCls} />, shortcut: 'G D' },
      { section: 'ideas', label: t.nav.ideas, icon: <Lightbulb className={iconCls} />, shortcut: 'G I' },
      { section: 'episodes', label: t.nav.episodes, icon: <Film className={iconCls} />, shortcut: 'G V' },
      { section: 'calendar', label: t.nav.calendar, icon: <Calendar className={iconCls} />, shortcut: 'G C' },
      { section: 'sources', label: t.nav.sources, icon: <BookOpen className={iconCls} />, shortcut: 'G R' },
      { section: 'assets', label: t.nav.assets, icon: <Sparkles className={iconCls} /> },
      { section: 'competitors', label: t.nav.competitors, icon: <Telescope className={iconCls} /> },
      { section: 'analytics', label: t.nav.analytics, icon: <BarChart3 className={iconCls} />, shortcut: 'G A' },
      { section: 'tasks', label: t.nav.tasks, icon: <CheckSquare className={iconCls} />, shortcut: 'G T' },
      { section: 'timeline', label: t.nav.timeline, icon: <Clock className={iconCls} /> },
      { section: 'notes', label: t.nav.notes, icon: <FileText className={iconCls} /> },
      { section: 'templates', label: t.nav.templates, icon: <LayoutTemplate className={iconCls} /> },
      { section: 'settings', label: t.nav.settings, icon: <Settings className={iconCls} />, shortcut: 'G S' },
      ...customDatabases.map((db) => ({
        section: `db:${db.id}` as NavSection,
        label: db.name || t.common.untitled,
        icon: <Database className={iconCls} />,
      })),
    ];

    for (const nav of navTargets) {
      quickActions.push({
        key: `nav:${nav.section}`,
        group: 'action',
        title: `${t.ui.commandActions.goToPrefix} ${nav.label}`,
        subtitle: t.sidebar.workspace,
        icon: nav.icon,
        shortcut: nav.shortcut,
        onRun: () => onNavigate(nav.section),
      });
    }

    for (const ch of channels) {
      if (ch.id === activeChannelId) continue;
      quickActions.push({
        key: `ch:${ch.id}`,
        group: 'action',
        title: `${t.channels.switchChannel}: ${ch.name}`,
        subtitle: `${ch.niche || ch.creatorName} · ${ch.language.toUpperCase()}`,
        icon: <Layers className={iconCls} />,
        onRun: () => onSwitchChannel(ch.id),
      });
    }

    const filteredActions = q
      ? quickActions.filter(
          (a) =>
            a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
        )
      : quickActions.slice(0, 6);

    const recordItems: PaletteEntry[] = [];

    for (const ep of episodes) {
      const blocksText = extractBlocksText(ep.blocks).toLowerCase();
      const catLabel = resolveCategoryLabel(ep.era, categories, t.eras, '');
      if (
        !q ||
        ep.title.toLowerCase().includes(q) ||
        ep.series.toLowerCase().includes(q) ||
        ep.hook.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q) ||
        blocksText.includes(q)
      ) {
        recordItems.push({
          key: `episode:${ep.id}`,
          group: 'record',
          title: ep.title || t.common.untitled,
          subtitle: `${t.nav.episodes} · ${t.stages[ep.stage]}${catLabel ? ` · ${catLabel}` : ''}${ep.archived ? ` · ${t.common.archived}` : ''}`,
          icon: <Film className={iconCls} />,
          onRun: () => onSelect('episode', ep.id),
        });
      }
    }

    for (const idea of ideas) {
      const blocksText = extractBlocksText(idea.blocks ?? []).toLowerCase();
      const catLabel = resolveCategoryLabel(idea.historicalPeriod, categories, t.eras, '');
      if (
        !q ||
        idea.title.toLowerCase().includes(q) ||
        idea.civilization.toLowerCase().includes(q) ||
        idea.storyAngle.toLowerCase().includes(q) ||
        idea.notes.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q) ||
        blocksText.includes(q)
      ) {
        recordItems.push({
          key: `idea:${idea.id}`,
          group: 'record',
          title: idea.title || t.common.untitled,
          subtitle: `${t.nav.ideas} · ${idea.civilization || catLabel || t.ideaStatuses[idea.status]}`,
          icon: <Lightbulb className={iconCls} />,
          onRun: () => onSelect('idea', idea.id),
        });
      }
    }

    for (const src of sources) {
      const catLabel = resolveCategoryLabel(src.era, categories, t.eras, '');
      if (
        !q ||
        src.title.toLowerCase().includes(q) ||
        src.author.toLowerCase().includes(q) ||
        src.region.toLowerCase().includes(q) ||
        src.notes.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q)
      ) {
        recordItems.push({
          key: `source:${src.id}`,
          group: 'record',
          title: src.title || t.common.untitled,
          subtitle: `${t.nav.sources} · ${src.author || catLabel || t.sourceTypes[src.sourceType]}`,
          icon: <BookOpen className={iconCls} />,
          onRun: () => onSelect('source', src.id),
        });
      }
    }

    for (const ast of assets) {
      if (
        !q ||
        ast.title.toLowerCase().includes(q) ||
        ast.promptText.toLowerCase().includes(q) ||
        ast.fileRef.toLowerCase().includes(q)
      ) {
        recordItems.push({
          key: `asset:${ast.id}`,
          group: 'record',
          title: ast.title || t.common.untitled,
          subtitle: `${t.nav.assets} · ${t.assetTypes[ast.assetType]}`,
          icon: <Sparkles className={iconCls} />,
          onRun: () => onSelect('asset', ast.id),
        });
      }
    }

    for (const cmp of competitors) {
      if (!q || cmp.name.toLowerCase().includes(q) || cmp.coreTopics.toLowerCase().includes(q)) {
        recordItems.push({
          key: `competitor:${cmp.id}`,
          group: 'record',
          title: cmp.name || t.common.untitled,
          subtitle: `${t.nav.competitors} · ${cmp.subscribers}`,
          icon: <Telescope className={iconCls} />,
          onRun: () => onSelect('competitor', cmp.id),
        });
      }
    }

    for (const evt of timelineEvents) {
      const catLabel = resolveCategoryLabel(evt.era, categories, t.eras, '');
      if (
        !q ||
        evt.title.toLowerCase().includes(q) ||
        evt.yearLabel.toLowerCase().includes(q) ||
        evt.region.toLowerCase().includes(q) ||
        catLabel.toLowerCase().includes(q)
      ) {
        recordItems.push({
          key: `event:${evt.id}`,
          group: 'record',
          title: evt.title,
          subtitle: `${t.nav.timeline} · ${evt.yearLabel}${catLabel ? ` · ${catLabel}` : ''}`,
          icon: <Clock className={iconCls} />,
          onRun: () => onSelect('event', evt.id),
        });
      }
    }

    for (const task of tasks) {
      if (!q || task.title.toLowerCase().includes(q) || task.notes.toLowerCase().includes(q)) {
        recordItems.push({
          key: `task:${task.id}`,
          group: 'record',
          title: task.title,
          subtitle: `${t.nav.tasks} · ${t.taskStatuses[task.status]}`,
          icon: <CheckSquare className={iconCls} />,
          onRun: () => onSelect('task', task.id),
        });
      }
    }

    for (const note of notes) {
      const blocksText = extractBlocksText(note.blocks).toLowerCase();
      if (
        !q ||
        note.title.toLowerCase().includes(q) ||
        note.category.toLowerCase().includes(q) ||
        blocksText.includes(q)
      ) {
        recordItems.push({
          key: `note:${note.id}`,
          group: 'record',
          title: note.title || t.common.untitled,
          subtitle: `${t.nav.notes} · ${note.category || t.common.none}`,
          icon: <FileText className={iconCls} />,
          onRun: () => onSelect('note', note.id),
        });
      }
    }

    for (const rec of customRecords) {
      const dbMeta = customDatabases.find((d) => d.id === rec.databaseId);
      const blocksText = extractBlocksText(rec.blocks).toLowerCase();
      const propsText = Object.values(rec.properties ?? {})
        .map((v) => (Array.isArray(v) ? v.join(' ') : String(v ?? '')))
        .join(' ')
        .toLowerCase();
      if (
        !q ||
        rec.title.toLowerCase().includes(q) ||
        blocksText.includes(q) ||
        propsText.includes(q)
      ) {
        recordItems.push({
          key: `customRecord:${rec.id}`,
          group: 'record',
          title: rec.title || t.common.untitled,
          subtitle: `${dbMeta?.name || t.sidebar.customDatabases}${rec.archived ? ` · ${t.common.archived}` : ''}`,
          icon: <Database className={iconCls} />,
          onRun: () => onSelect('customRecord', rec.id, rec.databaseId),
        });
      }
    }

    for (const tpl of templates) {
      const blocksText = extractBlocksText(tpl.blocks).toLowerCase();
      if (
        !q ||
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        blocksText.includes(q)
      ) {
        recordItems.push({
          key: `template:${tpl.id}`,
          group: 'record',
          title: tpl.name || t.common.untitled,
          subtitle: `${t.nav.templates} · ${t.templates.targets[tpl.targetDatabase]}`,
          icon: <LayoutTemplate className={iconCls} />,
          onRun: () => onSelect('template', tpl.id),
        });
      }
    }

    return [...filteredActions.slice(0, 8), ...recordItems.slice(0, 18)];
  }, [
    query,
    theme,
    channels,
    activeChannelId,
    categories,
    ideas,
    episodes,
    sources,
    assets,
    competitors,
    timelineEvents,
    tasks,
    notes,
    customDatabases,
    customRecords,
    templates,
    t,
    onSelect,
    onNavigate,
    onSwitchChannel,
    onQuickAction,
  ]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (entries.length ? (prev + 1) % entries.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        entries.length ? (prev - 1 + entries.length) % entries.length : 0
      );
    } else if (e.key === 'Enter' && entries[activeIndex]) {
      e.preventDefault();
      entries[activeIndex].onRun();
      onClose();
    }
  };

  const actionEntries = entries.filter((e) => e.group === 'action');
  const recordEntries = entries.filter((e) => e.group === 'record');

  const renderEntryButton = (item: PaletteEntry, idx: number) => {
    const isActive = idx === activeIndex;
    return (
      <button
        key={item.key}
        type="button"
        onMouseEnter={() => setActiveIndex(idx)}
        onClick={() => {
          item.onRun();
          onClose();
        }}
        className={`w-full flex items-center justify-between gap-3 px-4 py-2 text-start transition-colors ${
          isActive
            ? 'bg-neutral-100 dark:bg-neutral-800/90'
            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/40'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {item.icon}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
              {item.title}
            </div>
            <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {item.subtitle}
            </div>
          </div>
        </div>
        {item.shortcut ? (
          <kbd
            dir="ltr"
            className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#2a2a2a] text-neutral-500 shrink-0"
          >
            {item.shortcut}
          </kbd>
        ) : (
          isActive && <ArrowRight className="w-3.5 h-3.5 text-neutral-400 rtl:rotate-180 shrink-0" />
        )}
      </button>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[11vh] px-4 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.quickSearchTitle}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#202020] shadow-2xl overflow-hidden animate-notion-pop"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-neutral-200 dark:border-[#2e2e2e]">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[54vh] overflow-y-auto py-1.5">
          {entries.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.noSearchResults}
            </div>
          ) : (
            <>
              {actionEntries.length > 0 && (
                <div className="pb-1">
                  <div className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                    {t.ui.commandActions.quickActionsTitle}
                  </div>
                  {actionEntries.map((item, i) => renderEntryButton(item, i))}
                </div>
              )}

              {recordEntries.length > 0 && (
                <div className={actionEntries.length > 0 ? 'pt-1 border-t border-neutral-200/70 dark:border-[#2d2d2d]' : ''}>
                  <div className="px-4 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500">
                    {t.ui.commandActions.recordsTitle}
                  </div>
                  {recordEntries.map((item, i) =>
                    renderEntryButton(item, actionEntries.length + i)
                  )}
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-4 py-2 border-t border-neutral-200 dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#1b1b1b] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono-tabular px-1 py-0.5 rounded bg-white dark:bg-[#282828] border border-neutral-200 dark:border-[#383838] text-[10px]">
                ↑↓
              </kbd>
              <span>{t.ui.commandActions.footerNavigate}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd className="font-mono-tabular px-1 py-0.5 rounded bg-white dark:bg-[#282828] border border-neutral-200 dark:border-[#383838] text-[10px]">
                ↵
              </kbd>
              <span>{t.ui.commandActions.footerSelect}</span>
            </span>
          </div>
          <span className="inline-flex items-center gap-1">
            <kbd className="font-mono-tabular px-1 py-0.5 rounded bg-white dark:bg-[#282828] border border-neutral-200 dark:border-[#383838] text-[10px]">
              Esc
            </kbd>
            <span>{t.ui.commandActions.footerClose}</span>
          </span>
        </div>
      </div>
    </div>
  );
};
