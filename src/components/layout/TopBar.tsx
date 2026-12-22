import React from 'react';
import { Keyboard, Menu, PanelLeftOpen, Plus, Search } from 'lucide-react';
import type { Channel, CustomDatabase, NavSection } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { ChannelAvatar } from '../channels/ChannelAvatar';

interface TopBarProps {
  activeSection: NavSection;
  customDatabases: CustomDatabase[];
  activeChannel: Channel | null;
  channelName: string;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileSidebar: () => void;
  onOpenSearch: () => void;
  onOpenShortcuts: () => void;
  onPrimaryAction?: () => void;
  primaryActionLabel?: string;
  t: Translations;
}

export const TopBar: React.FC<TopBarProps> = ({
  activeSection,
  customDatabases,
  activeChannel,
  channelName,
  sidebarCollapsed,
  onToggleSidebar,
  onOpenMobileSidebar,
  onOpenSearch,
  onOpenShortcuts,
  onPrimaryAction,
  primaryActionLabel,
  t,
}) => {
  const sectionTitle = activeSection.startsWith('db:')
    ? customDatabases.find((d) => d.id === activeSection.slice(3))?.name ||
      t.sidebar.customDatabases
    : t.nav[activeSection as Exclude<NavSection, `db:${string}`>];

  const isGlobalView = activeSection === 'all_channels';

  return (
    <header className="sticky top-0 z-20 h-12 px-4 sm:px-6 flex items-center justify-between gap-4 bg-white/95 dark:bg-[#191919]/95 backdrop-blur-sm border-b border-neutral-200/85 dark:border-[#2a2a2a]">
      {/* Left Zone: Sidebar Toggle + Breadcrumb */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-1.5 -ms-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        {sidebarCollapsed && (
          <button
            type="button"
            onClick={onToggleSidebar}
            title={t.ui.expandSidebar}
            aria-label={t.ui.expandSidebar}
            className="hidden lg:inline-flex p-1.5 -ms-1 rounded-md text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors shrink-0"
          >
            <PanelLeftOpen className="w-4 h-4 rtl:rotate-180" />
          </button>
        )}

        <nav className="flex items-center gap-2 text-sm min-w-0" aria-label="Breadcrumb">
          {!isGlobalView && activeChannel && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400 min-w-0">
              <ChannelAvatar channel={activeChannel} size="xs" />
              <span className="truncate max-w-[160px]">{activeChannel.name}</span>
            </span>
          )}
          {!isGlobalView && !activeChannel && (
            <span className="hidden sm:inline text-neutral-500 dark:text-neutral-400 truncate max-w-[160px]">
              {channelName || t.appName}
            </span>
          )}
          {isGlobalView && (
            <span className="hidden sm:inline text-neutral-500 dark:text-neutral-400 truncate max-w-[160px]">
              {t.appName}
            </span>
          )}
          <span
            className="hidden sm:inline text-neutral-300 dark:text-neutral-600"
            aria-hidden="true"
          >
            /
          </span>
          <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
            {sectionTitle}
          </span>
        </nav>
      </div>

      {/* Right Zone: Search + Shortcuts + Primary CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className={`${
            sidebarCollapsed ? 'inline-flex' : 'inline-flex sm:hidden'
          } items-center gap-2 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700/80 text-xs text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors`}
          aria-label={t.common.search}
        >
          <Search className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">{t.common.search}</span>
          <kbd
            dir="ltr"
            className="hidden sm:inline font-mono-tabular text-[10px] px-1 py-0.5 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-500"
          >
            {t.searchShortcut}
          </kbd>
        </button>

        <button
          type="button"
          onClick={onOpenShortcuts}
          title={t.ui.shortcutsButton}
          aria-label={t.ui.shortcutsTitle}
          className="hidden sm:inline-flex items-center justify-center p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
        >
          <Keyboard className="w-4 h-4" />
        </button>

        {onPrimaryAction && primaryActionLabel && (
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-medium bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{primaryActionLabel}</span>
          </button>
        )}
      </div>
    </header>
  );
};
