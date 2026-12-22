import React, { useState } from 'react';
import {
  Archive,
  ArrowUpDown,
  Bookmark,
  Calendar as CalendarIcon,
  Filter,
  Kanban,
  LayoutGrid,
  Layers,
  List,
  Plus,
  Search,
  Table2,
  Trash2,
  X,
} from 'lucide-react';
import type {
  DatabaseViewLayout,
  FilterOperator,
  SavedDatabaseView,
  ViewFilterRule,
  ViewSortRule,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';

export interface DatabaseFieldOption {
  key: string;
  label: string;
}

interface DatabaseToolbarProps {
  t: Translations;
  layouts: DatabaseViewLayout[];
  activeLayout: DatabaseViewLayout;
  onChangeLayout: (layout: DatabaseViewLayout) => void;
  search: string;
  onSearchChange: (q: string) => void;
  fieldOptions: DatabaseFieldOption[];
  filters: ViewFilterRule[];
  onFiltersChange: (next: ViewFilterRule[]) => void;
  sorts: ViewSortRule[];
  onSortsChange: (next: ViewSortRule[]) => void;
  groupBy: string;
  onGroupByChange: (fieldKey: string) => void;
  showArchived: boolean;
  onToggleShowArchived: () => void;
  savedViews: SavedDatabaseView[];
  activeSavedViewId: string | null;
  onSelectSavedView: (view: SavedDatabaseView) => void;
  onSaveCurrentView: (name: string, existingViewId?: string | null) => void;
  onDeleteSavedView: (id: string) => void;
}

const OPERATORS: FilterOperator[] = [
  'contains',
  'equals',
  'not_equals',
  'gt',
  'lt',
  'is_empty',
  'is_not_empty',
  'is_true',
  'is_false',
];

export const DatabaseToolbar: React.FC<DatabaseToolbarProps> = ({
  t,
  layouts,
  activeLayout,
  onChangeLayout,
  search,
  onSearchChange,
  fieldOptions,
  filters,
  onFiltersChange,
  sorts,
  onSortsChange,
  groupBy,
  onGroupByChange,
  showArchived,
  onToggleShowArchived,
  savedViews,
  activeSavedViewId,
  onSelectSavedView,
  onSaveCurrentView,
  onDeleteSavedView,
}) => {
  const [openPanel, setOpenPanel] = useState<'filter' | 'sort' | 'saveView' | null>(null);
  const [newViewName, setNewViewName] = useState('');

  const layoutLabel = (layout: DatabaseViewLayout) => {
    switch (layout) {
      case 'board':
        return t.episodes.views.board;
      case 'table':
        return t.episodes.views.table;
      case 'calendar':
        return t.episodes.views.calendar;
      case 'gallery':
        return t.notion.gallery;
      case 'list':
        return t.notion.list;
    }
  };

  const layoutIcon = (layout: DatabaseViewLayout) => {
    switch (layout) {
      case 'board':
        return <Kanban className="w-3.5 h-3.5" />;
      case 'table':
        return <Table2 className="w-3.5 h-3.5" />;
      case 'calendar':
        return <CalendarIcon className="w-3.5 h-3.5" />;
      case 'gallery':
        return <LayoutGrid className="w-3.5 h-3.5" />;
      case 'list':
        return <List className="w-3.5 h-3.5" />;
    }
  };

  const addFilterRule = () => {
    const firstKey = fieldOptions[0]?.key || 'title';
    onFiltersChange([
      ...filters,
      { id: createId('flt'), propertyKey: firstKey, operator: 'contains', value: '' },
    ]);
  };

  const addSortRule = () => {
    const firstKey = fieldOptions[0]?.key || 'title';
    onSortsChange([
      ...sorts,
      { id: createId('srt'), propertyKey: firstKey, direction: 'asc' },
    ]);
  };

  const handleSaveViewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newViewName.trim()) return;
    onSaveCurrentView(newViewName.trim(), null);
    setNewViewName('');
    setOpenPanel(null);
  };

  return (
    <div className="space-y-2.5 pb-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
      {/* Saved Views Strip */}
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="inline-flex items-center gap-1 text-neutral-400 me-1">
          <Bookmark className="w-3.5 h-3.5" />
          <span>{t.notion.viewsLabel}:</span>
        </span>
        {savedViews.map((sv) => {
          const isActive = activeSavedViewId === sv.id;
          return (
            <div
              key={sv.id}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 transition-colors ${
                isActive
                  ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-medium'
                  : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectSavedView(sv)}
                className="whitespace-nowrap"
              >
                {sv.name}
              </button>
              <button
                type="button"
                onClick={() => onDeleteSavedView(sv.id)}
                title={t.notion.deleteView}
                className={`opacity-65 hover:opacity-100 ${
                  isActive ? 'text-current' : 'text-neutral-400 hover:text-red-500'
                }`}
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        {activeSavedViewId && (
          <button
            type="button"
            onClick={() => {
              const curr = savedViews.find((v) => v.id === activeSavedViewId);
              if (curr) onSaveCurrentView(curr.name, curr.id);
            }}
            className="px-2 py-1 rounded-md text-amber-800 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 font-medium whitespace-nowrap"
          >
            {t.notion.updateView}
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpenPanel(openPanel === 'saveView' ? null : 'saveView')}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-dashed border-neutral-300 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
        >
          <Plus className="w-3 h-3" />
          <span>{t.notion.saveView}</span>
        </button>
      </div>

      {/* Main Layout + Filter/Sort/Group/Search Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#242424] w-fit overflow-x-auto max-w-full">
          {layouts.map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => onChangeLayout(layout)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeLayout === layout
                  ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`}
            >
              {layoutIcon(layout)}
              <span>{layoutLabel(layout)}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[180px]">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t.common.search}
              className="w-full ps-8 pe-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => setOpenPanel(openPanel === 'filter' ? null : 'filter')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
              filters.length > 0 || openPanel === 'filter'
                ? 'border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>
              {t.notion.filters}
              {filters.length > 0 ? ` (${filters.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOpenPanel(openPanel === 'sort' ? null : 'sort')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
              sorts.length > 0 || openPanel === 'sort'
                ? 'border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300'
                : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span>
              {t.notion.sort}
              {sorts.length > 0 ? ` (${sorts.length})` : ''}
            </span>
          </button>

          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs">
            <Layers className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
            <select
              aria-label={t.notion.groupBy}
              value={groupBy}
              onChange={(e) => onGroupByChange(e.target.value)}
              className="bg-transparent text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none cursor-pointer"
            >
              <option value="">{t.notion.noGrouping}</option>
              {fieldOptions.map((f) => (
                <option key={f.key} value={f.key} className="bg-white dark:bg-[#222222]">
                  {t.notion.groupBy}: {f.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onToggleShowArchived}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
              showArchived
                ? 'border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-900'
                : 'border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-neutral-700 dark:text-neutral-300'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            <span>{showArchived ? t.common.archived : t.common.showArchived}</span>
          </button>
        </div>
      </div>

      {/* Expandable Filter Panel */}
      {openPanel === 'filter' && (
        <div className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-[#f9f9f8] dark:bg-[#202020] space-y-2">
          {filters.map((rule) => (
            <div key={rule.id} className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={rule.propertyKey}
                onChange={(e) =>
                  onFiltersChange(
                    filters.map((f) =>
                      f.id === rule.id ? { ...f, propertyKey: e.target.value } : f
                    )
                  )
                }
                className="px-2 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919]"
              >
                {fieldOptions.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                value={rule.operator}
                onChange={(e) =>
                  onFiltersChange(
                    filters.map((f) =>
                      f.id === rule.id
                        ? { ...f, operator: e.target.value as FilterOperator }
                        : f
                    )
                  )
                }
                className="px-2 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919]"
              >
                {OPERATORS.map((op) => (
                  <option key={op} value={op}>
                    {t.notion.operators[op]}
                  </option>
                ))}
              </select>

              {!['is_empty', 'is_not_empty', 'is_true', 'is_false'].includes(rule.operator) && (
                <input
                  type="text"
                  value={rule.value}
                  onChange={(e) =>
                    onFiltersChange(
                      filters.map((f) => (f.id === rule.id ? { ...f, value: e.target.value } : f))
                    )
                  }
                  placeholder="..."
                  className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] focus:outline-none"
                />
              )}

              <button
                type="button"
                onClick={() => onFiltersChange(filters.filter((f) => f.id !== rule.id))}
                className="p-1.5 rounded text-neutral-400 hover:text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={addFilterRule}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.notion.addFilter}</span>
            </button>
            {filters.length > 0 && (
              <button
                type="button"
                onClick={() => onFiltersChange([])}
                className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                {t.common.clearFilters}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Expandable Sort Panel */}
      {openPanel === 'sort' && (
        <div className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-[#f9f9f8] dark:bg-[#202020] space-y-2">
          {sorts.map((rule) => (
            <div key={rule.id} className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={rule.propertyKey}
                onChange={(e) =>
                  onSortsChange(
                    sorts.map((s) =>
                      s.id === rule.id ? { ...s, propertyKey: e.target.value } : s
                    )
                  )
                }
                className="px-2 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919]"
              >
                {fieldOptions.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                value={rule.direction}
                onChange={(e) =>
                  onSortsChange(
                    sorts.map((s) =>
                      s.id === rule.id
                        ? { ...s, direction: e.target.value as 'asc' | 'desc' }
                        : s
                    )
                  )
                }
                className="px-2 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919]"
              >
                <option value="asc">{t.notion.asc}</option>
                <option value="desc">{t.notion.desc}</option>
              </select>

              <button
                type="button"
                onClick={() => onSortsChange(sorts.filter((s) => s.id !== rule.id))}
                className="p-1.5 rounded text-neutral-400 hover:text-red-500"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={addSortRule}
              className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.notion.addSort}</span>
            </button>
            {sorts.length > 0 && (
              <button
                type="button"
                onClick={() => onSortsChange([])}
                className="text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
              >
                {t.common.clearFilters}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Save View Form */}
      {openPanel === 'saveView' && (
        <form
          onSubmit={handleSaveViewSubmit}
          className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-[#f9f9f8] dark:bg-[#202020] flex flex-wrap items-center gap-2 text-xs"
        >
          <input
            type="text"
            value={newViewName}
            onChange={(e) => setNewViewName(e.target.value)}
            placeholder={t.notion.viewNamePlaceholder}
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] focus:outline-none"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-medium"
          >
            {t.common.save}
          </button>
        </form>
      )}
    </div>
  );
};
