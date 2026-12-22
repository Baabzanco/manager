import React, { useMemo, useState } from 'react';
import {
  Clock,
  Table2,
  Plus,
  Search,
  Download,
  Film,
  Trash2,
  X,
} from 'lucide-react';
import type { Episode, TimelineEvent, WorkspaceCategory } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import { exportDatabaseAsCSV } from '../../utils/exportImport';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CategorySelect } from '../categories/CategorySelect';
import type { CategoryUsageStats } from '../categories/CategoryModal';
import { resolveCategoryLabel } from '../../utils/categoryHelpers';

interface TimelineViewProps {
  activeChannelId: string;
  events: TimelineEvent[];
  episodes: Episode[];
  categories: WorkspaceCategory[];
  allCategories: WorkspaceCategory[];
  usageByCategoryId?: Record<string, CategoryUsageStats>;
  t: Translations;
  onSaveEvent: (evt: TimelineEvent) => void;
  onDeleteEvent: (id: string) => void;
  onSpinEpisodeFromEvent: (evt: TimelineEvent) => void;
  onOpenEpisode: (id: string) => void;
  onSaveCategory: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onToast: (msg: string) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  activeChannelId,
  events,
  episodes,
  categories,
  allCategories,
  usageByCategoryId,
  t,
  onSaveEvent,
  onDeleteEvent,
  onSpinEpisodeFromEvent,
  onOpenEpisode,
  onSaveCategory,
  onDeleteCategory,
  onToast,
}) => {
  const [viewMode, setViewMode] = useState<'chronological' | 'table'>('chronological');
  const [search, setSearch] = useState('');
  const [filterEra, setFilterEra] = useState<string>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const activeEvent = useMemo(
    () => events.find((e) => e.id === editingId) ?? null,
    [events, editingId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...events]
      .filter((e) => {
        if (filterEra !== 'all' && e.era !== filterEra) return false;
        if (
          q &&
          !e.title.toLowerCase().includes(q) &&
          !e.yearLabel.toLowerCase().includes(q) &&
          !e.region.toLowerCase().includes(q) &&
          !e.significance.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.yearSort - b.yearSort);
  }, [events, search, filterEra]);

  const handleCreateEvent = () => {
    const now = Date.now();
    const evt: TimelineEvent = {
      id: createId('evt'),
      yearSort: new Date().getFullYear(),
      yearLabel: String(new Date().getFullYear()),
      title: '',
      era: categories[0]?.id ?? '',
      region: '',
      significance: '',
      linkedEpisodeIds: [],
      createdAt: now,
      updatedAt: now,
    };
    onSaveEvent(evt);
    setEditingId(evt.id);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `key-milestones-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.timeline.fields.yearSort,
        t.timeline.fields.yearLabel,
        t.timeline.fields.title,
        t.timeline.fields.era,
        t.timeline.fields.region,
        t.timeline.fields.significance,
      ],
      filtered.map((evt) => [
        evt.id,
        evt.yearSort,
        evt.yearLabel,
        evt.title,
        resolveCategoryLabel(evt.era, categories, t.eras, ''),
        evt.region,
        evt.significance,
      ])
    );
    onToast(t.settings.exportSuccess);
  };

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.timeline.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.timeline.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleCreateEvent}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.timeline.newEvent}</span>
          </button>
        </div>
      </div>

      {/* View Switcher & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#242424] w-fit">
          <button
            type="button"
            onClick={() => setViewMode('chronological')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'chronological'
                ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{t.timeline.views.chronological}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              viewMode === 'table'
                ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>{t.timeline.views.table}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full ps-8 pe-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
          </div>

          <select
            value={filterEra}
            onChange={(e) => setFilterEra(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
          >
            <option value="all">
              {t.timeline.fields.era}: {t.common.all}
            </option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.icon ? `${cat.icon} ` : ''}{cat.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chronological View */}
      {viewMode === 'chronological' && (
        <>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.timeline.emptyState}
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg bg-white dark:bg-[#1e1e1e]">
              {filtered.map((evt) => {
                const linkedEps = episodes.filter((ep) => evt.linkedEpisodeIds.includes(ep.id));
                return (
                  <div
                    key={evt.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start gap-4 hover:bg-neutral-50/70 dark:hover:bg-[#242424] transition-colors"
                  >
                    {/* Date column */}
                    <div className="sm:w-32 shrink-0">
                      <div className="text-base font-semibold font-mono-tabular text-amber-800 dark:text-amber-400">
                        {evt.yearLabel}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                        {resolveCategoryLabel(evt.era, categories, t.eras, '—')}
                      </div>
                    </div>

                    {/* Content column */}
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setEditingId(evt.id)}
                          className="text-start text-base font-semibold text-neutral-900 dark:text-neutral-100 hover:underline"
                        >
                          {evt.title || t.common.untitled}
                        </button>
                      </div>

                      {evt.region && (
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {evt.region}
                        </div>
                      )}

                      {evt.significance && (
                        <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-relaxed">
                          {evt.significance}
                        </p>
                      )}

                      <div className="pt-2 flex flex-wrap items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => setEditingId(evt.id)}
                          className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 font-medium"
                        >
                          {t.common.edit}
                        </button>
                        <span className="text-neutral-300 dark:text-neutral-700" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onSpinEpisodeFromEvent(evt)}
                          className="inline-flex items-center gap-1 text-amber-800 dark:text-amber-400 hover:underline font-medium"
                        >
                          <Film className="w-3.5 h-3.5" />
                          <span>{t.timeline.spinEpisode}</span>
                        </button>

                        {linkedEps.map((ep) => (
                          <React.Fragment key={ep.id}>
                            <span
                              className="text-neutral-300 dark:text-neutral-700"
                              aria-hidden="true"
                            >
                              ·
                            </span>
                            <button
                              type="button"
                              onClick={() => onOpenEpisode(ep.id)}
                              className="text-neutral-600 dark:text-neutral-300 hover:underline truncate max-w-[220px]"
                            >
                              {ep.title}
                            </button>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.timeline.emptyState}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3.5 text-start">{t.timeline.fields.yearLabel}</th>
                    <th className="py-2.5 px-3 text-start">{t.timeline.fields.title}</th>
                    <th className="py-2.5 px-3 text-start">{t.timeline.fields.era}</th>
                    <th className="py-2.5 px-3 text-start">{t.timeline.fields.region}</th>
                    <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
                  {filtered.map((evt) => (
                    <tr
                      key={evt.id}
                      onClick={() => setEditingId(evt.id)}
                      className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
                    >
                      <td className="py-2.5 px-3.5 font-mono-tabular text-xs font-semibold text-amber-800 dark:text-amber-400 whitespace-nowrap">
                        {evt.yearLabel}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-neutral-900 dark:text-neutral-100">
                        {evt.title || t.common.untitled}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                        {resolveCategoryLabel(evt.era, categories, t.eras, '—')}
                      </td>
                      <td className="py-2.5 px-3 text-xs text-neutral-500 dark:text-neutral-400">
                        {evt.region || '—'}
                      </td>
                      <td
                        className="py-2.5 px-3.5 text-end whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => onSpinEpisodeFromEvent(evt)}
                          className="text-xs text-amber-800 dark:text-amber-400 hover:underline font-medium"
                        >
                          {t.timeline.spinEpisode}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Event Editor Modal */}
      {activeEvent && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
          onClick={() => setEditingId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500">{t.nav.timeline}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(activeEvent.id)}
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.timeline.fields.title}</span>
                <input
                  type="text"
                  value={activeEvent.title}
                  onChange={(e) =>
                    onSaveEvent({
                      ...activeEvent,
                      title: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.timeline.fields.yearLabel}</span>
                  <input
                    type="text"
                    value={activeEvent.yearLabel}
                    onChange={(e) =>
                      onSaveEvent({
                        ...activeEvent,
                        yearLabel: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.timeline.fields.yearSort}</span>
                  <input
                    type="number"
                    value={activeEvent.yearSort}
                    onChange={(e) =>
                      onSaveEvent({
                        ...activeEvent,
                        yearSort: Number(e.target.value) || 0,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>
              </div>
              <p className="text-[11px] text-neutral-500">{t.timeline.fields.yearSortHelp}</p>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.timeline.fields.era}</span>
                  <CategorySelect
                    value={activeEvent.era}
                    onChange={(nextCatId) =>
                      onSaveEvent({
                        ...activeEvent,
                        era: nextCatId,
                        updatedAt: Date.now(),
                      })
                    }
                    activeChannelId={activeChannelId}
                    categories={categories}
                    allCategories={allCategories}
                    usageByCategoryId={usageByCategoryId}
                    t={t}
                    onSaveCategory={onSaveCategory}
                    onDeleteCategory={onDeleteCategory}
                    allowEmpty
                  />
                </div>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.timeline.fields.region}</span>
                  <input
                    type="text"
                    value={activeEvent.region}
                    onChange={(e) =>
                      onSaveEvent({
                        ...activeEvent,
                        region: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.timeline.fields.significance}</span>
                <textarea
                  rows={3}
                  value={activeEvent.significance}
                  onChange={(e) =>
                    onSaveEvent({
                      ...activeEvent,
                      significance: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>
            </div>

            <div className="pt-2 flex items-center justify-between border-t border-neutral-200 dark:border-[#2a2a2a]">
              <button
                type="button"
                onClick={() => {
                  onSpinEpisodeFromEvent(activeEvent);
                  setEditingId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-400 hover:underline"
              >
                <Film className="w-3.5 h-3.5" />
                <span>{t.timeline.spinEpisode}</span>
              </button>

              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="px-4 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTargetId) {
            onDeleteEvent(deleteTargetId);
            if (editingId === deleteTargetId) setEditingId(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
