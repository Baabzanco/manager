import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRight,
  Copy,
  Download,
  ExternalLink,
  Film,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ContentIdea,
  CustomDatabase,
  CustomPropertyDef,
  DatabaseViewLayout,
  DemandLevel,
  Episode,
  IdeaStatus,
  SavedDatabaseView,
  ViewFilterRule,
  ViewSortRule,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import { exportDatabaseAsCSV } from '../../utils/exportImport';
import {
  applyFilters,
  applySorts,
  extractBlocksText,
  groupRecords,
  stringifyPropertyValue,
  type WorkspaceDataset,
} from '../../utils/notionEngine';
import { DatabaseToolbar, type DatabaseFieldOption } from '../database/DatabaseToolbar';
import { PropertyDisplay, PropertyEditor } from '../database/PropertyControls';
import { PropertyManagerModal } from '../database/PropertyManagerModal';
import { BlockEditor } from '../editor/BlockEditor';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ContextMenu, type ContextMenuItem } from '../common/ContextMenu';
import { CategorySelect } from '../categories/CategorySelect';
import type { CategoryUsageStats } from '../categories/CategoryModal';
import { resolveCategoryById, resolveCategoryLabel } from '../../utils/categoryHelpers';

interface IdeasViewProps {
  activeChannelId: string;
  ideas: ContentIdea[];
  episodes: Episode[];
  categories: WorkspaceCategory[];
  allCategories: WorkspaceCategory[];
  usageByCategoryId?: Record<string, CategoryUsageStats>;
  customProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  dataset: WorkspaceDataset;
  selectedIdeaId: string | null;
  onSelectIdea: (id: string | null) => void;
  t: Translations;
  onSaveIdea: (idea: ContentIdea) => void;
  onDeleteIdea: (id: string) => void;
  onPromoteToVideo: (idea: ContentIdea) => void;
  onOpenEpisode: (id: string) => void;
  onSaveCategory: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const LEVELS: DemandLevel[] = ['high', 'medium', 'low'];
const STATUSES: IdeaStatus[] = ['backlog', 'evaluating', 'approved', 'in_production', 'archived'];

export const IdeasView: React.FC<IdeasViewProps> = ({
  activeChannelId,
  ideas,
  episodes,
  categories,
  allCategories,
  usageByCategoryId,
  customProperties,
  allCustomDatabases,
  savedViews,
  dataset,
  selectedIdeaId,
  onSelectIdea,
  t,
  onSaveIdea,
  onDeleteIdea,
  onPromoteToVideo,
  onOpenEpisode,
  onSaveCategory,
  onDeleteCategory,
  onAddProperty,
  onDeleteProperty,
  onSaveView,
  onDeleteView,
  onToast,
}) => {
  const [layout, setLayout] = useState<DatabaseViewLayout>('table');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [sorts, setSorts] = useState<ViewSortRule[]>([
    { id: 'idea_s1', propertyKey: 'updatedAt', direction: 'desc' },
  ]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [showPropModal, setShowPropModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [dragIdeaId, setDragIdeaId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<IdeaStatus | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  const ideaSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === 'ideas'),
    [savedViews]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.ideas.fields.title },
      { key: 'civilization', label: t.ideas.fields.civilization },
      { key: 'historicalPeriod', label: t.ideas.fields.period },
      { key: 'demand', label: t.ideas.fields.demand },
      { key: 'competition', label: t.ideas.fields.competition },
      { key: 'priority', label: t.ideas.fields.priority },
      { key: 'status', label: t.ideas.fields.status },
      ...customProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [customProperties, t]
  );

  const activeIdea = useMemo(
    () => ideas.find((i) => i.id === selectedIdeaId) ?? null,
    [ideas, selectedIdeaId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = ideas.filter((item) => {
      if (showArchived ? !item.archived : Boolean(item.archived)) return false;
      if (q) {
        const blockTxt = extractBlocksText(item.blocks).toLowerCase();
        if (
          !item.title.toLowerCase().includes(q) &&
          !item.civilization.toLowerCase().includes(q) &&
          !item.storyAngle.toLowerCase().includes(q) &&
          !item.notes.toLowerCase().includes(q) &&
          !blockTxt.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    const afterFilters = applyFilters(
      base as unknown as Array<Record<string, unknown>>,
      filters,
      customProperties,
      dataset
    );
    return applySorts(afterFilters, sorts, customProperties, dataset) as unknown as ContentIdea[];
  }, [ideas, showArchived, search, filters, sorts, customProperties, dataset]);

  const grouped = useMemo(
    () =>
      groupRecords(
        filtered,
        groupBy,
        customProperties,
        dataset,
        t.common.none,
        (key, raw) => {
          if (key === 'historicalPeriod') {
            return resolveCategoryLabel(raw, categories, t.eras, t.common.none);
          }
          if (key === 'status') return t.ideaStatuses[raw as IdeaStatus] ?? raw;
          if (key === 'demand' || key === 'competition' || key === 'priority') {
            return t.demandLevels[raw as DemandLevel] ?? raw;
          }
          return raw;
        }
      ) as Array<{ key: string; label: string; items: ContentIdea[] }>,
    [filtered, groupBy, customProperties, dataset, categories, t]
  );

  const handleCreate = (preset?: Partial<ContentIdea>) => {
    const now = Date.now();
    const idea: ContentIdea = {
      id: createId('idea'),
      title: '',
      civilization: '',
      historicalPeriod: categories[0]?.id ?? '',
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
      ...preset,
    };
    onSaveIdea(idea);
    onSelectIdea(idea.id);
  };

  const handleDuplicate = (idea: ContentIdea) => {
    const now = Date.now();
    onSaveIdea({
      ...idea,
      id: createId('idea'),
      title: `${idea.title || t.common.untitled} (${t.common.copy})`,
      linkedEpisodeId: '',
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    onToast(t.notion.duplicated);
  };

  const handleToggleArchive = (idea: ContentIdea) => {
    const nextArch = !idea.archived;
    onSaveIdea({ ...idea, archived: nextArch, updatedAt: Date.now() });
    onToast(nextArch ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const handleStatusChange = (idea: ContentIdea, status: IdeaStatus) => {
    if (idea.status === status) return;
    onSaveIdea({ ...idea, status, updatedAt: Date.now() });
  };

  const openIdeaMenu = (idea: ContentIdea, x: number, y: number) => {
    const linkedEp = episodes.find((e) => e.id === idea.linkedEpisodeId);
    setContextMenu({
      x,
      y,
      items: [
        {
          id: 'open',
          label: t.ui.contextMenu.openPage,
          icon: <ExternalLink className="w-3.5 h-3.5" />,
          onSelect: () => onSelectIdea(idea.id),
        },
        linkedEp
          ? {
              id: 'open-ep',
              label: t.common.open,
              icon: <Film className="w-3.5 h-3.5" />,
              onSelect: () => onOpenEpisode(linkedEp.id),
            }
          : {
              id: 'promote',
              label: t.ui.contextMenu.promoteToVideo,
              icon: <Film className="w-3.5 h-3.5" />,
              onSelect: () => onPromoteToVideo(idea),
            },
        {
          id: 'duplicate',
          label: t.ui.contextMenu.duplicate,
          icon: <Copy className="w-3.5 h-3.5" />,
          onSelect: () => handleDuplicate(idea),
        },
        {
          id: 'archive',
          label: idea.archived ? t.ui.contextMenu.restore : t.ui.contextMenu.archive,
          icon: idea.archived ? (
            <ArchiveRestore className="w-3.5 h-3.5" />
          ) : (
            <Archive className="w-3.5 h-3.5" />
          ),
          dividerBefore: true,
          onSelect: () => handleToggleArchive(idea),
        },
        {
          id: 'delete',
          label: t.ui.contextMenu.delete,
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onSelect: () => setDeleteTargetId(idea.id),
        },
      ],
    });
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? ideaSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: 'ideas',
      name,
      layout,
      filters,
      sorts,
      groupBy,
      showArchived,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };
    onSaveView(view);
    setActiveViewId(view.id);
    onToast(t.common.saved);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `content-ideas-${new Date().toISOString().slice(0, 10)}.csv`,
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
        ...customProperties.map((p) => p.name),
      ],
      filtered.map((i) => [
        i.id,
        i.title,
        i.civilization,
        resolveCategoryLabel(i.historicalPeriod, categories, t.eras, ''),
        i.storyAngle,
        t.demandLevels[i.demand],
        t.demandLevels[i.competition],
        t.demandLevels[i.priority],
        t.ideaStatuses[i.status],
        ...customProperties.map((p) =>
          stringifyPropertyValue(i.customProperties?.[p.id], p, dataset)
        ),
      ])
    );
    onToast(t.settings.exportSuccess);
  };

  const levelTone = (lvl: DemandLevel, inverse = false) => {
    if (inverse) {
      if (lvl === 'low') return 'text-emerald-700 dark:text-emerald-400 font-medium';
      if (lvl === 'high') return 'text-red-700 dark:text-red-400';
      return 'text-neutral-600 dark:text-neutral-300';
    }
    if (lvl === 'high') return 'text-emerald-700 dark:text-emerald-400 font-medium';
    if (lvl === 'medium') return 'text-amber-700 dark:text-amber-400';
    return 'text-neutral-500 dark:text-neutral-400';
  };

  const renderTable = (items: ContentIdea[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 text-start">{t.ideas.fields.title}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.civilization}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.period}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.demand}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.competition}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.priority}</th>
          <th className="py-2.5 px-3 text-start">{t.ideas.fields.status}</th>
          {customProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((idea) => {
          const linkedEp = episodes.find((e) => e.id === idea.linkedEpisodeId);
          return (
            <tr
              key={idea.id}
              onClick={() => onSelectIdea(idea.id)}
              onContextMenu={(e) => {
                e.preventDefault();
                openIdeaMenu(idea, e.clientX, e.clientY);
              }}
              className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
            >
              <td className="py-2.5 px-3.5 max-w-[260px]">
                <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                  {idea.title || t.common.untitled}
                </div>
                {idea.storyAngle && (
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {idea.storyAngle}
                  </div>
                )}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {idea.civilization || '—'}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {(() => {
                  const cat = resolveCategoryById(idea.historicalPeriod, categories, t.eras);
                  if (!cat) return '—';
                  return (
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color ?? '#64748b' }}
                      />
                      {cat.icon && <span>{cat.icon}</span>}
                      <span>{cat.name}</span>
                    </span>
                  );
                })()}
              </td>
              <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${levelTone(idea.demand)}`}>
                {t.demandLevels[idea.demand]}
              </td>
              <td
                className={`py-2.5 px-3 text-xs whitespace-nowrap ${levelTone(
                  idea.competition,
                  true
                )}`}
              >
                {t.demandLevels[idea.competition]}
              </td>
              <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${levelTone(idea.priority)}`}>
                {t.demandLevels[idea.priority]}
              </td>
              <td
                className="py-2.5 px-3 text-xs whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <select
                  value={idea.status}
                  onChange={(e) =>
                    onSaveIdea({
                      ...idea,
                      status: e.target.value as IdeaStatus,
                      updatedAt: Date.now(),
                    })
                  }
                  className="bg-transparent text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-white dark:bg-[#222222]">
                      {t.ideaStatuses[s]}
                    </option>
                  ))}
                </select>
              </td>
              {customProperties.map((prop) => (
                <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                  <PropertyDisplay
                    prop={prop}
                    value={idea.customProperties?.[prop.id]}
                    record={idea as unknown as Record<string, unknown>}
                    dataset={dataset}
                    t={t}
                  />
                </td>
              ))}
              <td
                className="py-2.5 px-3.5 text-end whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center gap-1.5">
                  {linkedEp ? (
                    <button
                      type="button"
                      onClick={() => onOpenEpisode(linkedEp.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:underline"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{t.common.open}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onPromoteToVideo(idea)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-400 hover:underline"
                    >
                      <span>{t.ideas.promoteToVideo}</span>
                      <ArrowRight className="w-3 h-3 rtl:rotate-180" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDuplicate(idea)}
                    title={t.common.duplicate}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(idea)}
                    title={idea.archived ? t.common.unarchive : t.common.archive}
                    className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                  >
                    {idea.archived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      openIdeaMenu(idea, rect.left, rect.bottom + 4);
                    }}
                    aria-label={t.common.actions}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.ideas.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.ideas.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPropModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.episodes.manageProperties}</span>
          </button>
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
            onClick={() => handleCreate()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.ideas.newIdea}</span>
          </button>
        </div>
      </div>

      <DatabaseToolbar
        t={t}
        layouts={['table', 'board', 'gallery']}
        activeLayout={layout}
        onChangeLayout={setLayout}
        search={search}
        onSearchChange={setSearch}
        fieldOptions={fieldOptions}
        filters={filters}
        onFiltersChange={setFilters}
        sorts={sorts}
        onSortsChange={setSorts}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        showArchived={showArchived}
        onToggleShowArchived={() => setShowArchived((p) => !p)}
        savedViews={ideaSavedViews}
        activeSavedViewId={activeViewId}
        onSelectSavedView={(sv) => {
          setActiveViewId(sv.id);
          setLayout(sv.layout);
          setFilters(sv.filters);
          setSorts(sv.sorts);
          setGroupBy(sv.groupBy);
          setShowArchived(sv.showArchived);
        }}
        onSaveCurrentView={handleSaveCurrentView}
        onDeleteSavedView={(id) => {
          onDeleteView(id);
          if (activeViewId === id) setActiveViewId(null);
        }}
      />

      {layout === 'table' && (
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e]">
              {t.ideas.emptyState}
            </div>
          ) : (
            grouped.map((grp) => (
              <div
                key={grp.key}
                className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]"
              >
                {groupBy && (
                  <div className="px-3.5 py-2 bg-neutral-50 dark:bg-[#232323] border-b border-neutral-200 dark:border-[#2e2e2e] text-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center gap-2">
                    <span>{grp.label}</span>
                    <span className="font-mono-tabular text-neutral-400">{grp.items.length}</span>
                  </div>
                )}
                <div className="overflow-x-auto">{renderTable(grp.items)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {layout === 'board' && (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[260px] gap-4 min-w-max">
            {STATUSES.map((st) => {
              const colItems = filtered.filter((i) => i.status === st);
              const isOver = dragOverStatus === st;
              return (
                <div
                  key={st}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStatus !== st) setDragOverStatus(st);
                  }}
                  onDragLeave={() => setDragOverStatus((prev) => (prev === st ? null : prev))}
                  onDrop={() => {
                    if (dragIdeaId) {
                      const found = ideas.find((item) => item.id === dragIdeaId);
                      if (found) handleStatusChange(found, st);
                      setDragIdeaId(null);
                    }
                    setDragOverStatus(null);
                  }}
                  className={`flex flex-col rounded-lg border p-2.5 min-h-[360px] transition-colors ${
                    isOver
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-500 dark:border-amber-600'
                      : 'bg-[#f7f7f5] dark:bg-[#202020] border-neutral-200/80 dark:border-[#2c2c2c]'
                  }`}
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {t.ideaStatuses[st]}{' '}
                      <span className="font-mono-tabular text-neutral-400 ms-1">
                        {colItems.length}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCreate({ status: st })}
                      className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="space-y-2 flex-1">
                    {colItems.map((idea) => (
                      <div
                        key={idea.id}
                        draggable
                        onDragStart={() => setDragIdeaId(idea.id)}
                        onDragEnd={() => {
                          setDragIdeaId(null);
                          setDragOverStatus(null);
                        }}
                        onClick={() => onSelectIdea(idea.id)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          openIdeaMenu(idea, e.clientX, e.clientY);
                        }}
                        className={`group rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 hover:border-neutral-300 dark:hover:border-neutral-600 cursor-grab active:cursor-grabbing space-y-1.5 transition-colors ${
                          dragIdeaId === idea.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                            {idea.title || t.common.untitled}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              openIdeaMenu(idea, rect.left, rect.bottom + 4);
                            }}
                            aria-label={t.common.actions}
                            className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-neutral-500">
                          {idea.civilization ||
                            resolveCategoryLabel(idea.historicalPeriod, categories, t.eras, '—')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {layout === 'gallery' && (
        <>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.ideas.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((idea) => (
                <div
                  key={idea.id}
                  onClick={() => onSelectIdea(idea.id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openIdeaMenu(idea, e.clientX, e.clientY);
                  }}
                  className="group rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] p-4 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                      <span>
                        {idea.civilization ||
                          resolveCategoryLabel(idea.historicalPeriod, categories, t.eras, '—')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{t.ideaStatuses[idea.status]}</span>
                    </div>
                    <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                      {idea.title || t.common.untitled}
                    </h3>
                    {idea.storyAngle && (
                      <p className="text-xs text-neutral-600 dark:text-neutral-300 line-clamp-2">
                        {idea.storyAngle}
                      </p>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-neutral-100 dark:border-[#2c2c2c] flex items-center justify-between text-xs text-neutral-500">
                    <span>
                      {t.ideas.fields.demand}:{' '}
                      <strong className={levelTone(idea.demand)}>
                        {t.demandLevels[idea.demand]}
                      </strong>{' '}
                      · {t.ideas.fields.competition}:{' '}
                      <strong className={levelTone(idea.competition, true)}>
                        {t.demandLevels[idea.competition]}
                      </strong>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Detail Drawer */}
      {activeIdea && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[1px]"
          onClick={() => onSelectIdea(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl h-full bg-white dark:bg-[#191919] border-s border-neutral-200 dark:border-[#2e2e2e] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
              <span className="text-xs font-medium text-neutral-500">{t.ideas.title}</span>
              <div className="flex items-center gap-1.5">
                {!activeIdea.linkedEpisodeId && (
                  <button
                    type="button"
                    onClick={() => onPromoteToVideo(activeIdea)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
                  >
                    <Film className="w-3.5 h-3.5" />
                    <span>{t.ideas.promoteToVideo}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDuplicate(activeIdea)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={t.common.duplicate}
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(activeIdea)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={activeIdea.archived ? t.common.unarchive : t.common.archive}
                >
                  {activeIdea.archived ? (
                    <ArchiveRestore className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(activeIdea.id)}
                  className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectIdea(null)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <input
                type="text"
                value={activeIdea.title}
                onChange={(e) =>
                  onSaveIdea({ ...activeIdea, title: e.target.value, updatedAt: Date.now() })
                }
                placeholder={t.ideas.fields.title}
                className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.ideas.fields.civilization}</span>
                  <input
                    type="text"
                    value={activeIdea.civilization}
                    onChange={(e) =>
                      onSaveIdea({
                        ...activeIdea,
                        civilization: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                <div className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.ideas.fields.period}</span>
                  <CategorySelect
                    value={activeIdea.historicalPeriod}
                    onChange={(nextCatId) =>
                      onSaveIdea({
                        ...activeIdea,
                        historicalPeriod: nextCatId,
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
                  <span className="text-xs text-neutral-500">{t.ideas.fields.demand}</span>
                  <select
                    value={activeIdea.demand}
                    onChange={(e) =>
                      onSaveIdea({
                        ...activeIdea,
                        demand: e.target.value as DemandLevel,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {t.demandLevels[l]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.ideas.fields.competition}</span>
                  <select
                    value={activeIdea.competition}
                    onChange={(e) =>
                      onSaveIdea({
                        ...activeIdea,
                        competition: e.target.value as DemandLevel,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {t.demandLevels[l]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.ideas.fields.priority}</span>
                  <select
                    value={activeIdea.priority}
                    onChange={(e) =>
                      onSaveIdea({
                        ...activeIdea,
                        priority: e.target.value as DemandLevel,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {t.demandLevels[l]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.ideas.fields.status}</span>
                  <select
                    value={activeIdea.status}
                    onChange={(e) =>
                      onSaveIdea({
                        ...activeIdea,
                        status: e.target.value as IdeaStatus,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {t.ideaStatuses[s]}
                      </option>
                    ))}
                  </select>
                </label>

                {customProperties.map((prop) => (
                  <div key={prop.id} className="flex flex-col gap-1">
                    <span className="text-xs text-neutral-500">{prop.name}</span>
                    <PropertyEditor
                      prop={prop}
                      value={activeIdea.customProperties?.[prop.id]}
                      record={activeIdea as unknown as Record<string, unknown>}
                      dataset={dataset}
                      onChange={(val) =>
                        onSaveIdea({
                          ...activeIdea,
                          customProperties: {
                            ...(activeIdea.customProperties ?? {}),
                            [prop.id]: val,
                          },
                          updatedAt: Date.now(),
                        })
                      }
                      t={t}
                    />
                  </div>
                ))}
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.ideas.fields.storyAngle}</span>
                <textarea
                  rows={2}
                  value={activeIdea.storyAngle}
                  onChange={(e) =>
                    onSaveIdea({
                      ...activeIdea,
                      storyAngle: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.ideas.fields.notes}</span>
                <textarea
                  rows={3}
                  value={activeIdea.notes}
                  onChange={(e) =>
                    onSaveIdea({
                      ...activeIdea,
                      notes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <div className="pt-3 border-t border-neutral-200 dark:border-[#2a2a2a]">
                <BlockEditor
                  blocks={activeIdea.blocks ?? []}
                  onChange={(nextBlocks) =>
                    onSaveIdea({
                      ...activeIdea,
                      blocks: nextBlocks,
                      updatedAt: Date.now(),
                    })
                  }
                  t={t}
                  showWordStats={false}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <PropertyManagerModal
        open={showPropModal}
        databaseId="ideas"
        properties={customProperties}
        customDatabases={allCustomDatabases}
        t={t}
        onAddProperty={onAddProperty}
        onDeleteProperty={onDeleteProperty}
        onClose={() => setShowPropModal(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTargetId) {
            onDeleteIdea(deleteTargetId);
            if (selectedIdeaId === deleteTargetId) onSelectIdea(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />

      <ContextMenu
        open={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        items={contextMenu?.items ?? []}
        onClose={() => setContextMenu(null)}
      />
    </div>
  );
};
