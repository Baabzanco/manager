import React, { useState } from 'react';
import {
  LayoutDashboard,
  Lightbulb,
  Film,
  Calendar,
  BookOpen,
  Sparkles,
  Telescope,
  BarChart3,
  CheckSquare,
  Clock,
  FileText,
  Settings,
  Search,
  Sun,
  Moon,
  Languages,
  Pin,
  PinOff,
  X,
  Compass,
  Plus,
  Database,
  LayoutTemplate,
  PanelLeftClose,
  Keyboard,
  ExternalLink,
  Check,
  ChevronsUpDown,
  Layers,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  Channel,
  CustomDatabase,
  Episode,
  Language,
  NavSection,
  ThemeMode,
  WorkspaceNote,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { ContextMenu, type ContextMenuItem } from '../common/ContextMenu';
import { ChannelAvatar } from '../channels/ChannelAvatar';

interface SidebarProps {
  openMobile: boolean;
  onCloseMobile: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  channels: Channel[];
  activeChannel: Channel | null;
  onSwitchChannel: (channelId: string) => void;
  onOpenCreateChannel: () => void;
  onOpenEditChannel: (channel: Channel) => void;
  channelName: string;
  creatorName: string;
  theme: ThemeMode;
  language: Language;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
  onQuickCreate: (kind: 'idea' | 'episode' | 'task' | 'source' | 'asset') => void;
  customDatabases: CustomDatabase[];
  customRecordCounts: Record<string, number>;
  onCreateCustomDatabase: (name: string) => void;
  counts: {
    ideas: number;
    episodes: number;
    sources: number;
    assets: number;
    competitors: number;
    analytics: number;
    timeline: number;
    openTasks: number;
    notes: number;
    templates: number;
  };
  pinnedEpisodes: Episode[];
  pinnedNotes: WorkspaceNote[];
  onOpenEpisode: (id: string) => void;
  onOpenNote: (id: string) => void;
  onUnpinEpisode: (ep: Episode) => void;
  onUnpinNote: (note: WorkspaceNote) => void;
  t: Translations;
}

export const Sidebar: React.FC<SidebarProps> = ({
  openMobile,
  onCloseMobile,
  collapsed,
  onToggleCollapse,
  activeSection,
  onNavigate,
  channels,
  activeChannel,
  onSwitchChannel,
  onOpenCreateChannel,
  onOpenEditChannel,
  channelName,
  creatorName,
  theme,
  language,
  onToggleTheme,
  onToggleLanguage,
  onOpenSearch,
  onOpenShortcuts,
  onQuickCreate,
  customDatabases,
  customRecordCounts,
  onCreateCustomDatabase,
  counts,
  pinnedEpisodes,
  pinnedNotes,
  onOpenEpisode,
  onOpenNote,
  onUnpinEpisode,
  onUnpinNote,
  t,
}) => {
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const [addingDb, setAddingDb] = useState(false);
  const [newDbName, setNewDbName] = useState('');
  const [pinMenu, setPinMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  const primaryModules: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'overview',
      label: t.nav.overview,
      icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'ideas',
      label: t.nav.ideas,
      icon: <Lightbulb className="w-4 h-4 shrink-0" />,
      count: counts.ideas,
    },
    {
      id: 'episodes',
      label: t.nav.episodes,
      icon: <Film className="w-4 h-4 shrink-0" />,
      count: counts.episodes,
    },
    {
      id: 'calendar',
      label: t.nav.calendar,
      icon: <Calendar className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'sources',
      label: t.nav.sources,
      icon: <BookOpen className="w-4 h-4 shrink-0" />,
      count: counts.sources,
    },
    {
      id: 'assets',
      label: t.nav.assets,
      icon: <Sparkles className="w-4 h-4 shrink-0" />,
      count: counts.assets,
    },
    {
      id: 'competitors',
      label: t.nav.competitors,
      icon: <Telescope className="w-4 h-4 shrink-0" />,
      count: counts.competitors,
    },
    {
      id: 'analytics',
      label: t.nav.analytics,
      icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      count: counts.analytics,
    },
    {
      id: 'tasks',
      label: t.nav.tasks,
      icon: <CheckSquare className="w-4 h-4 shrink-0" />,
      count: counts.openTasks,
    },
  ];

  const referenceItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    {
      id: 'timeline',
      label: t.nav.timeline,
      icon: <Clock className="w-4 h-4 shrink-0" />,
      count: counts.timeline,
    },
    {
      id: 'notes',
      label: t.nav.notes,
      icon: <FileText className="w-4 h-4 shrink-0" />,
      count: counts.notes,
    },
    {
      id: 'templates',
      label: t.nav.templates,
      icon: <LayoutTemplate className="w-4 h-4 shrink-0" />,
      count: counts.templates,
    },
    {
      id: 'settings',
      label: t.nav.settings,
      icon: <Settings className="w-4 h-4 shrink-0" />,
    },
  ];

  const handleNavClick = (section: NavSection) => {
    onNavigate(section);
    onCloseMobile();
  };

  const handleSubmitNewDb = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newDbName.trim();
    if (!trimmed) return;
    onCreateCustomDatabase(trimmed);
    setNewDbName('');
    setAddingDb(false);
    onCloseMobile();
  };

  const renderNavItem = (item: {
    id: NavSection;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }) => {
    const active = activeSection === item.id;
    return (
      <li key={item.id}>
        <button
          type="button"
          onClick={() => handleNavClick(item.id)}
          className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-[13px] transition-colors ${
            active
              ? 'bg-neutral-200/80 dark:bg-[#2c2c2c] text-neutral-900 dark:text-neutral-100 font-medium'
              : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-[#282828]'
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span
              className={
                active
                  ? 'text-amber-800 dark:text-amber-400'
                  : 'text-neutral-500 dark:text-neutral-400'
              }
            >
              {item.icon}
            </span>
            <span className="truncate">{item.label}</span>
          </span>
          {typeof item.count === 'number' && (
            <span className="text-[11px] font-mono-tabular text-neutral-500 dark:text-neutral-400 shrink-0">
              {item.count}
            </span>
          )}
        </button>
      </li>
    );
  };

  const sidebarContent = (
    <aside className="group/sidebar flex flex-col h-full w-[256px] bg-[#f7f7f5] dark:bg-[#202020] border-e border-neutral-200 dark:border-[#2f2f2f] select-none">
      {/* Channel Switcher + Collapse Toggle */}
      <div className="relative px-3 pt-3 pb-2">
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => setSwitcherOpen((prev) => !prev)}
            aria-expanded={switcherOpen}
            title={t.channels.switchChannel}
            className="flex items-center justify-between gap-2 min-w-0 flex-1 text-start rounded-md px-1.5 py-1 hover:bg-neutral-200/70 dark:hover:bg-neutral-800/80 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              {activeChannel ? (
                <ChannelAvatar channel={activeChannel} size="sm" />
              ) : (
                <span className="flex items-center justify-center w-6 h-6 rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 shrink-0">
                  <Compass className="w-3.5 h-3.5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
                  {activeChannel?.name || channelName || t.appName}
                </div>
                <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                  {activeChannel?.niche || activeChannel?.creatorName || creatorName}
                </div>
              </div>
            </div>
            <ChevronsUpDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            title={t.ui.collapseSidebar}
            aria-label={t.ui.collapseSidebar}
            className="hidden lg:inline-flex p-1.5 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 opacity-75 group-hover/sidebar:opacity-100 transition-all shrink-0"
          >
            <PanelLeftClose className="w-4 h-4 rtl:rotate-180" />
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-md text-neutral-500 hover:bg-neutral-200/70 dark:hover:bg-neutral-800 shrink-0"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {switcherOpen && (
          <>
            <div
              className="fixed inset-0 z-20"
              onClick={() => setSwitcherOpen(false)}
              aria-hidden="true"
            />
            <div className="absolute start-3 end-3 top-14 z-30 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] shadow-xl p-1.5 space-y-1 text-xs animate-notion-pop">
              <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>{t.channels.activeChannels}</span>
                <span className="font-mono-tabular">{channels.length}</span>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-0.5">
                {channels.map((ch) => {
                  const isCurrent = ch.id === activeChannel?.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSwitcherOpen(false);
                        onSwitchChannel(ch.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md text-start transition-colors ${
                        isCurrent
                          ? 'bg-neutral-100 dark:bg-neutral-800 font-medium text-neutral-900 dark:text-neutral-100'
                          : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <ChannelAvatar channel={ch} size="xs" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate">{ch.name}</div>
                          <div className="text-[10px] text-neutral-400 truncate font-mono-tabular">
                            {ch.language.toUpperCase()} · {ch.currency}
                          </div>
                        </div>
                      </div>
                      {isCurrent && (
                        <Check className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 border-t border-neutral-200/80 dark:border-neutral-700/80 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    handleNavClick('all_channels');
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-start"
                >
                  <Layers className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <span>{t.channels.allChannelsOverview}</span>
                </button>

                {activeChannel && (
                  <button
                    type="button"
                    onClick={() => {
                      setSwitcherOpen(false);
                      onOpenEditChannel(activeChannel);
                      onCloseMobile();
                    }}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200 text-start"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                    <span>{t.channels.editChannel}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setSwitcherOpen(false);
                    onOpenCreateChannel();
                    onCloseMobile();
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 text-amber-800 dark:text-amber-400 font-medium text-start"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.channels.newChannel}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Quick Search + Quick Create */}
      <div className="px-3 py-1.5 space-y-1.5 relative">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onOpenSearch();
              onCloseMobile();
            }}
            className="flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md border border-neutral-200/80 dark:border-neutral-700/80 bg-white/85 dark:bg-[#262626] text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200 transition-colors min-w-0"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{t.common.search}</span>
            </span>
            <kbd
              dir="ltr"
              className="font-mono-tabular text-[10px] px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500 shrink-0"
            >
              {t.searchShortcut}
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setQuickMenuOpen((prev) => !prev)}
            title={t.sidebar.quickCreate}
            className="p-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        {quickMenuOpen && (
          <div className="rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] shadow-lg p-1.5 space-y-0.5 text-xs animate-notion-pop">
            <div className="px-2 py-1 text-[10px] font-medium text-neutral-400">
              {t.sidebar.quickCreate}
            </div>
            {(
              [
                { kind: 'episode', label: t.episodes.newEpisode, icon: <Film className="w-3.5 h-3.5" /> },
                { kind: 'idea', label: t.ideas.newIdea, icon: <Lightbulb className="w-3.5 h-3.5" /> },
                { kind: 'task', label: t.tasks.addTask, icon: <CheckSquare className="w-3.5 h-3.5" /> },
                { kind: 'source', label: t.sources.newSource, icon: <BookOpen className="w-3.5 h-3.5" /> },
                { kind: 'asset', label: t.assets.newAsset, icon: <Sparkles className="w-3.5 h-3.5" /> },
              ] as const
            ).map((act) => (
              <button
                key={act.kind}
                type="button"
                onClick={() => {
                  setQuickMenuOpen(false);
                  onQuickCreate(act.kind);
                  onCloseMobile();
                }}
                className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-start"
              >
                {act.icon}
                <span>{act.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Main Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-2 space-y-4">
        {/* Global All-Channels Overview Shortcut */}
        <ul className="space-y-0.5">
          {renderNavItem({
            id: 'all_channels',
            label: t.nav.all_channels,
            icon: <Layers className="w-4 h-4 shrink-0" />,
            count: channels.length,
          })}
        </ul>

        <div>
          <div className="px-2 pb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {t.sidebar.databases}
          </div>
          <ul className="space-y-0.5">{primaryModules.map(renderNavItem)}</ul>
        </div>

        {/* Custom Databases */}
        <div>
          <div className="flex items-center justify-between px-2 pb-1">
            <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {t.sidebar.customDatabases}
            </span>
            <button
              type="button"
              onClick={() => setAddingDb((prev) => !prev)}
              title={t.sidebar.newDatabase}
              className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {addingDb && (
            <form onSubmit={handleSubmitNewDb} className="px-1.5 pb-1.5 space-y-1">
              <input
                type="text"
                autoFocus
                value={newDbName}
                onChange={(e) => setNewDbName(e.target.value)}
                placeholder={t.sidebar.databaseNamePlaceholder}
                className="w-full px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#262626] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setAddingDb(false);
                    setNewDbName('');
                  }}
                  className="px-2 py-0.5 rounded text-[11px] text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
                >
                  {t.common.cancel}
                </button>
                <button
                  type="submit"
                  className="px-2 py-0.5 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium"
                >
                  {t.common.add}
                </button>
              </div>
            </form>
          )}

          <ul className="space-y-0.5">
            {customDatabases.map((cdb) =>
              renderNavItem({
                id: `db:${cdb.id}`,
                label: cdb.name || t.common.untitled,
                icon: <Database className="w-4 h-4 shrink-0" />,
                count: customRecordCounts[cdb.id] ?? 0,
              })
            )}
          </ul>
        </div>

        <div>
          <div className="px-2 pb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {t.sidebar.reference}
          </div>
          <ul className="space-y-0.5">{referenceItems.map(renderNavItem)}</ul>
        </div>

        {/* Pinned Pages (supports right-click context menu) */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {t.sidebar.pinned}
          </div>
          {pinnedEpisodes.length === 0 && pinnedNotes.length === 0 ? (
            <p className="px-2.5 py-1 text-xs text-neutral-400 dark:text-neutral-500 leading-relaxed">
              {t.sidebar.noPinned}
            </p>
          ) : (
            <ul className="space-y-0.5">
              {pinnedEpisodes.map((ep) => (
                <li key={ep.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenEpisode(ep.id);
                      onCloseMobile();
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setPinMenu({
                        x: e.clientX,
                        y: e.clientY,
                        items: [
                          {
                            id: 'open',
                            label: t.ui.contextMenu.openPage,
                            icon: <ExternalLink className="w-3.5 h-3.5" />,
                            onSelect: () => {
                              onOpenEpisode(ep.id);
                              onCloseMobile();
                            },
                          },
                          {
                            id: 'unpin',
                            label: t.ui.contextMenu.unpin,
                            icon: <PinOff className="w-3.5 h-3.5" />,
                            onSelect: () => onUnpinEpisode(ep),
                          },
                        ],
                      });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-[#282828] transition-colors text-start"
                  >
                    <Pin className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                    <span className="truncate">{ep.title || t.common.untitled}</span>
                  </button>
                </li>
              ))}
              {pinnedNotes.map((note) => (
                <li key={note.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenNote(note.id);
                      onCloseMobile();
                    }}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      setPinMenu({
                        x: e.clientX,
                        y: e.clientY,
                        items: [
                          {
                            id: 'open',
                            label: t.ui.contextMenu.openPage,
                            icon: <ExternalLink className="w-3.5 h-3.5" />,
                            onSelect: () => {
                              onOpenNote(note.id);
                              onCloseMobile();
                            },
                          },
                          {
                            id: 'unpin',
                            label: t.ui.contextMenu.unpin,
                            icon: <PinOff className="w-3.5 h-3.5" />,
                            onSelect: () => onUnpinNote(note),
                          },
                        ],
                      });
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-[#282828] transition-colors text-start"
                  >
                    <FileText className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    <span className="truncate">{note.title || t.common.untitled}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </nav>

      {/* Bottom Controls: Theme, Language & Shortcuts */}
      <div className="p-3 border-t border-neutral-200 dark:border-[#2f2f2f] space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-[#262626] text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            {theme === 'light' ? (
              <>
                <Moon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.sidebar.darkMode}</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.sidebar.lightMode}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleLanguage}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700/80 bg-white dark:bg-[#262626] text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <Languages className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{language === 'en' ? 'فارسی' : 'English'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between px-1 pt-0.5 text-[11px] text-neutral-400 dark:text-neutral-500">
          <span className="truncate">{t.sidebar.savedLocally}</span>
          <button
            type="button"
            onClick={onOpenShortcuts}
            title={t.ui.shortcutsButton}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-neutral-200/70 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 transition-colors shrink-0"
          >
            <Keyboard className="w-3 h-3" />
            <span className="font-mono-tabular text-[10px]">?</span>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      <div
        className={`hidden lg:block h-screen sticky top-0 shrink-0 transition-[width,opacity] duration-200 ease-out overflow-hidden ${
          collapsed ? 'w-0 opacity-0 pointer-events-none' : 'w-[256px] opacity-100'
        }`}
      >
        {sidebarContent}
      </div>

      {openMobile && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{sidebarContent}</div>
        </div>
      )}

      <ContextMenu
        open={Boolean(pinMenu)}
        x={pinMenu?.x ?? 0}
        y={pinMenu?.y ?? 0}
        items={pinMenu?.items ?? []}
        onClose={() => setPinMenu(null)}
      />
    </>
  );
};
