import React, { useEffect } from 'react';
import { Keyboard, X } from 'lucide-react';
import type { Translations } from '../../i18n/translations';

interface ShortcutsModalProps {
  open: boolean;
  t: Translations;
  onClose: () => void;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, t, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const workspaceShortcuts: Array<{ label: string; keys: string[] }> = [
    { label: t.ui.shortcuts.cmdPalette, keys: ['⌘ / Ctrl', 'K'] },
    { label: t.ui.shortcuts.toggleSidebar, keys: ['⌘ / Ctrl', '\\'] },
    { label: t.ui.shortcuts.toggleTheme, keys: ['⌘ / Ctrl', '⇧', 'L'] },
    { label: t.ui.shortcuts.newItem, keys: ['N'] },
    { label: t.ui.shortcuts.showShortcuts, keys: ['?'] },
    { label: t.ui.shortcuts.closeModal, keys: ['Esc'] },
  ];

  const navigationChords: Array<{ label: string; keys: string[] }> = [
    { label: t.ui.shortcuts.goDashboard, keys: ['G', 'D'] },
    { label: t.ui.shortcuts.goIdeas, keys: ['G', 'I'] },
    { label: t.ui.shortcuts.goEpisodes, keys: ['G', 'V'] },
    { label: t.ui.shortcuts.goCalendar, keys: ['G', 'C'] },
    { label: t.ui.shortcuts.goSources, keys: ['G', 'R'] },
    { label: t.ui.shortcuts.goAnalytics, keys: ['G', 'A'] },
    { label: t.ui.shortcuts.goTasks, keys: ['G', 'T'] },
    { label: t.ui.shortcuts.goSettings, keys: ['G', 'S'] },
  ];

  const renderKeyCaps = (keys: string[]) => (
    <span className="inline-flex items-center gap-1 shrink-0" dir="ltr">
      {keys.map((k, idx) => (
        <React.Fragment key={`${k}-${idx}`}>
          {idx > 0 && <span className="text-[10px] text-neutral-400">+</span>}
          <kbd className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded border border-neutral-200 dark:border-[#383838] bg-neutral-50 dark:bg-[#2a2a2a] text-neutral-700 dark:text-neutral-200 shadow-[0_1px_0_rgba(0,0,0,0.04)]">
            {k}
          </kbd>
        </React.Fragment>
      ))}
    </span>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.ui.shortcutsTitle}
    >
      <div
        className="w-full max-w-2xl rounded-xl border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#202020] shadow-2xl overflow-hidden animate-notion-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-lg bg-neutral-100 dark:bg-[#2a2a2a] text-neutral-700 dark:text-neutral-200">
              <Keyboard className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {t.ui.shortcutsTitle}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {t.ui.shortcutsSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6 max-h-[70vh] overflow-y-auto">
          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">
              {t.ui.shortcuts.groupWorkspace}
            </h3>
            <ul className="space-y-2.5">
              {workspaceShortcuts.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 text-xs text-neutral-700 dark:text-neutral-300"
                >
                  <span className="truncate">{item.label}</span>
                  {renderKeyCaps(item.keys)}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400 dark:text-neutral-500 mb-3">
              {t.ui.shortcuts.groupNavigation}
            </h3>
            <ul className="space-y-2.5">
              {navigationChords.map((item) => (
                <li
                  key={item.label}
                  className="flex items-center justify-between gap-3 text-xs text-neutral-700 dark:text-neutral-300"
                >
                  <span className="truncate">{item.label}</span>
                  {renderKeyCaps(item.keys)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
