import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  MoreHorizontal,
  Pin,
  PinOff,
  Plus,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  CustomDatabase,
  CustomPropertyDef,
  DatabaseViewLayout,
  Episode,
  Language,
  PageTemplate,
  ProductionStage,
  SavedDatabaseView,
  ViewFilterRule,
  ViewSortRule,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId, PRODUCTION_STAGES } from '../../db/database';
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
import { PropertyDisplay } from '../database/PropertyControls';
import { PropertyManagerModal } from '../database/PropertyManagerModal';
import { ContextMenu, type ContextMenuItem } from '../common/ContextMenu';
import { resolveCategoryById, resolveCategoryLabel } from '../../utils/categoryHelpers';

interface EpisodesViewProps {
  episodes: Episode[];
  categories: WorkspaceCategory[];
  customProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  templates: PageTemplate[];
  dataset: WorkspaceDataset;
  language: Language;
  t: Translations;
  onOpenEpisode: (id: string) => void;
  onCreateEpisode: (defaults?: Partial<Episode>) => void;
  onCreateFromTemplate: (tpl: PageTemplate) => void;
  onUpdateEpisode: (episode: Episode) => void;
  onDuplicateEpisode: (episode: Episode) => void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const STAGES: ProductionStage[] = PRODUCTION_STAGES;

export const EpisodesView: React.FC<EpisodesViewProps> = ({
  episodes,
  categories,
  customProperties,
  allCustomDatabases,
  savedViews,
  templates,
  dataset,
  language,
  t,
  onOpenEpisode,
  onCreateEpisode,
  onCreateFromTemplate,
  onUpdateEpisode,
  onDuplicateEpisode,
  onAddProperty,
  onDeleteProperty,
  onSaveView,
  onDeleteView,
  onToast,
}) => {
  const [layout, setLayout] = useState<DatabaseViewLayout>('board');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [sorts, setSorts] = useState<ViewSortRule[]>([
    { id: 'init_sort', propertyKey: 'targetDate', direction: 'asc' },
  ]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);

  const [dragEpisodeId, setDragEpisodeId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProductionStage | null>(null);
  const [showPropModal, setShowPropModal] = useState(false);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const epSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === 'episodes'),
    [savedViews]
  );

  const epTemplates = useMemo(
    () => templates.filter((tpl) => tpl.targetDatabase === 'episodes'),
    [templates]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.episodes.fields.title },
      { key: 'stage', label: t.episodes.fields.stage },
      { key: 'format', label: t.episodes.fields.format },
      { key: 'era', label: t.episodes.fields.era },
      { key: 'series', label: t.episodes.fields.series },
      { key: 'targetDate', label: t.episodes.fields.targetDate },
      { key: 'durationMinutes', label: t.episodes.fields.duration },
      ...customProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [customProperties, t]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = episodes.filter((ep) => {
      if (showArchived ? !ep.archived : Boolean(ep.archived)) return false;
      if (q) {
        const blockTxt = extractBlocksText(ep.blocks).toLowerCase();
        if (
          !ep.title.toLowerCase().includes(q) &&
          !ep.series.toLowerCase().includes(q) &&
          !ep.hook.toLowerCase().includes(q) &&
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
    const afterSorts = applySorts(afterFilters, sorts, customProperties, dataset);
    return afterSorts as unknown as Episode[];
  }, [episodes, showArchived, search, filters, sorts, customProperties, dataset]);

  const groupedTable = useMemo(
    () =>
      groupRecords(
        filtered,
        groupBy,
        customProperties,
        dataset,
        t.common.none,
        (key, raw) => {
          if (key === 'stage') return t.stages[raw as ProductionStage] ?? raw;
          if (key === 'format') return t.formats[raw as keyof typeof t.formats] ?? raw;
          if (key === 'era') return resolveCategoryLabel(raw, categories, t.eras, t.common.none);
          return raw;
        }
      ) as Array<{ key: string; label: string; items: Episode[] }>,
    [filtered, groupBy, customProperties, dataset, categories, t]
  );

  const handleStageChange = (ep: Episode, nextStage: ProductionStage) => {
    if (ep.stage === nextStage) return;
    onUpdateEpisode({ ...ep, stage: nextStage, updatedAt: Date.now() });
  };

  const handleToggleArchive = (ep: Episode) => {
    const nextArchived = !ep.archived;
    onUpdateEpisode({ ...ep, archived: nextArchived, updatedAt: Date.now() });
    onToast(nextArchived ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const handleTogglePin = (ep: Episode) => {
    onUpdateEpisode({ ...ep, pinned: !ep.pinned, updatedAt: Date.now() });
  };

  const openEpisodeMenu = (ep: Episode, x: number, y: number) => {
    setContextMenu({
      x,
      y,
      items: [
        {
          id: 'open',
          label: t.ui.contextMenu.openPage,
          icon: <ExternalLink className="w-3.5 h-3.5" />,
          onSelect: () => onOpenEpisode(ep.id),
        },
        {
          id: 'pin',
          label: ep.pinned ? t.ui.contextMenu.unpin : t.ui.contextMenu.pin,
          icon: ep.pinned ? (
            <PinOff className="w-3.5 h-3.5" />
          ) : (
            <Pin className="w-3.5 h-3.5" />
          ),
          onSelect: () => handleTogglePin(ep),
        },
        {
          id: 'duplicate',
          label: t.ui.contextMenu.duplicate,
          icon: <Copy className="w-3.5 h-3.5" />,
          onSelect: () => onDuplicateEpisode(ep),
        },
        {
          id: 'archive',
          label: ep.archived ? t.ui.contextMenu.restore : t.ui.contextMenu.archive,
          icon: ep.archived ? (
            <ArchiveRestore className="w-3.5 h-3.5" />
          ) : (
            <Archive className="w-3.5 h-3.5" />
          ),
          dividerBefore: true,
          onSelect: () => handleToggleArchive(ep),
        },
      ],
    });
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? epSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: 'episodes',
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

  const handleSelectSavedView = (sv: SavedDatabaseView) => {
    setActiveViewId(sv.id);
    setLayout(sv.layout);
    setFilters(sv.filters);
    setSorts(sv.sorts);
    setGroupBy(sv.groupBy);
    setShowArchived(sv.showArchived);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `video-production-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.episodes.fields.title,
        t.episodes.fields.series,
        t.episodes.fields.stage,
        t.episodes.fields.format,
        t.episodes.fields.era,
        t.episodes.fields.targetDate,
        t.episodes.fields.duration,
        ...customProperties.map((p) => p.name),
        t.episodes.fields.hook,
        t.episodes.fields.youtubeUrl,
      ],
      filtered.map((ep) => [
        ep.id,
        ep.title,
        ep.series,
        t.stages[ep.stage],
        t.formats[ep.format],
        resolveCategoryLabel(ep.era, categories, t.eras, ''),
        ep.targetDate,
        ep.durationMinutes,
        ...customProperties.map((p) =>
          stringifyPropertyValue(ep.customProperties?.[p.id], p, dataset)
        ),
        ep.hook,
        ep.youtubeUrl,
      ])
    );
    onToast(t.settings.exportSuccess);
  };

  const stageDotTextColor = (stage: ProductionStage) => {
    switch (stage) {
      case 'published':
      case 'analytics_review':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'scheduled':
      case 'thumbnail_seo':
        return 'text-sky-700 dark:text-sky-400';
      case 'fact_check':
      case 'voiceover':
      case 'visual_generation':
      case 'editing':
        return 'text-amber-700 dark:text-amber-400';
      default:
        return 'text-neutral-600 dark:text-neutral-400';
    }
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells: Array<number | null> = [
    ...Array(firstDayIndex).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthLabel = calendarMonth.toLocaleDateString(
    language === 'fa' ? 'fa-IR' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  const renderTableRows = (items: Episode[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 text-start">{t.episodes.fields.title}</th>
          <th className="py-2.5 px-3 text-start whitespace-nowrap">{t.episodes.fields.stage}</th>
          <th className="py-2.5 px-3 text-start whitespace-nowrap">{t.episodes.fields.format}</th>
          <th className="py-2.5 px-3 text-start whitespace-nowrap">{t.episodes.fields.era}</th>
          <th className="py-2.5 px-3 text-start whitespace-nowrap">{t.episodes.fields.series}</th>
          <th className="py-2.5 px-3 text-start whitespace-nowrap">
            {t.episodes.fields.targetDate}
          </th>
          {customProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3 text-end whitespace-nowrap">{t.episodes.fields.duration}</th>
          <th className="py-2.5 px-3.5 text-end whitespace-nowrap">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((ep) => (
          <tr
            key={ep.id}
            onClick={() => onOpenEpisode(ep.id)}
            onContextMenu={(e) => {
              e.preventDefault();
              openEpisodeMenu(ep, e.clientX, e.clientY);
            }}
            className="hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors cursor-pointer"
          >
            <td className="py-2.5 px-3.5 font-medium text-neutral-900 dark:text-neutral-100 max-w-[260px]">
              <div className="truncate">{ep.title || t.common.untitled}</div>
            </td>
            <td
              className="py-2.5 px-3 whitespace-nowrap"
              onClick={(e) => e.stopPropagation()}
            >
              <select
                value={ep.stage}
                onChange={(e) => handleStageChange(ep, e.target.value as ProductionStage)}
                className={`bg-transparent text-xs font-medium focus:outline-none cursor-pointer ${stageDotTextColor(
                  ep.stage
                )}`}
              >
                {STAGES.map((st) => (
                  <option key={st} value={st} className="bg-white dark:bg-[#222222]">
                    {t.stages[st]}
                  </option>
                ))}
              </select>
            </td>
            <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
              {t.formats[ep.format]}
            </td>
            <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
              {(() => {
                const cat = resolveCategoryById(ep.era, categories, t.eras);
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
            <td className="py-2.5 px-3 text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
              {ep.series || '—'}
            </td>
            <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
              {ep.targetDate || '—'}
            </td>
            {customProperties.map((prop) => (
              <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                <PropertyDisplay
                  prop={prop}
                  value={ep.customProperties?.[prop.id]}
                  record={ep as unknown as Record<string, unknown>}
                  dataset={dataset}
                  t={t}
                />
              </td>
            ))}
            <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-600 dark:text-neutral-300 text-end whitespace-nowrap">
              {ep.durationMinutes} {t.common.minutesShort}
            </td>
            <td
              className="py-2.5 px-3.5 text-end whitespace-nowrap"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onDuplicateEpisode(ep)}
                  title={t.common.duplicate}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(ep)}
                  title={ep.archived ? t.common.unarchive : t.common.archive}
                  className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                >
                  {ep.archived ? (
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    openEpisodeMenu(ep, rect.left, rect.bottom + 4);
                  }}
                  aria-label={t.common.actions}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                >
                  <MoreHorizontal className="w-3.5 h-3.5" />
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.episodes.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.episodes.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 relative">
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

          <div className="relative inline-flex">
            <button
              type="button"
              onClick={() => onCreateEpisode()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-s-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.episodes.newEpisode}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTemplateMenu((p) => !p)}
              title={t.common.fromTemplate}
              className="px-2 py-1.5 rounded-e-md border-s border-neutral-700 dark:border-neutral-300 bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {showTemplateMenu && (
              <div className="absolute top-full end-0 mt-1.5 w-60 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] shadow-xl p-1.5 z-30 text-xs space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowTemplateMenu(false);
                    onCreateEpisode();
                  }}
                  className="w-full text-start px-2.5 py-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 font-medium text-neutral-800 dark:text-neutral-200"
                >
                  {t.common.blankPage}
                </button>
                {epTemplates.length > 0 && (
                  <div className="pt-1 mt-1 border-t border-neutral-200 dark:border-neutral-700">
                    <div className="px-2.5 py-1 text-[10px] font-medium text-neutral-400">
                      {t.common.fromTemplate}
                    </div>
                    {epTemplates.map((tpl) => (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => {
                          setShowTemplateMenu(false);
                          onCreateFromTemplate(tpl);
                        }}
                        className="w-full text-start px-2.5 py-1.5 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 truncate"
                      >
                        {tpl.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notion Database Toolbar */}
      <DatabaseToolbar
        t={t}
        layouts={['board', 'table', 'gallery', 'calendar']}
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
        savedViews={epSavedViews}
        activeSavedViewId={activeViewId}
        onSelectSavedView={handleSelectSavedView}
        onSaveCurrentView={handleSaveCurrentView}
        onDeleteSavedView={(id) => {
          onDeleteView(id);
          if (activeViewId === id) setActiveViewId(null);
        }}
      />

      {/* BOARD VIEW (11-Stage Visual Production Pipeline) */}
      {layout === 'board' && (
        <div className="space-y-4">
          {/* Visual Pipeline Stage Strip (supports drop targets too) */}
          <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#202020] p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                {t.production.pipelineFlow}
              </span>
              <span className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.production.dragHint}
              </span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {STAGES.map((stage, idx) => {
                const stageCount = filtered.filter((ep) => ep.stage === stage).length;
                const isOver = dragOverStage === stage;
                return (
                  <React.Fragment key={stage}>
                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverStage !== stage) setDragOverStage(stage);
                      }}
                      onDragLeave={() => setDragOverStage((prev) => (prev === stage ? null : prev))}
                      onDrop={() => {
                        if (dragEpisodeId) {
                          const ep = episodes.find((item) => item.id === dragEpisodeId);
                          if (ep) handleStageChange(ep, stage);
                          setDragEpisodeId(null);
                        }
                        setDragOverStage(null);
                      }}
                      className={`px-2.5 py-1.5 rounded-md border text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors ${
                        isOver
                          ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                          : 'border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] text-neutral-400">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className={`font-medium ${stageDotTextColor(stage)}`}>
                        {t.stages[stage]}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-neutral-500">
                        {stageCount}
                      </span>
                    </div>
                    {idx < STAGES.length - 1 && (
                      <span
                        className="text-neutral-400 dark:text-neutral-600 text-xs shrink-0"
                        aria-hidden="true"
                      >
                        {language === 'fa' ? '←' : '→'}
                      </span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          <div className="overflow-x-auto pb-4">
            <div className="grid grid-flow-col auto-cols-[268px] gap-3.5 min-w-max">
              {STAGES.map((stage, idx) => {
                const colEpisodes = filtered.filter((ep) => ep.stage === stage);
                const isOver = dragOverStage === stage;
                return (
                  <div
                    key={stage}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverStage !== stage) setDragOverStage(stage);
                    }}
                    onDragLeave={() => setDragOverStage((prev) => (prev === stage ? null : prev))}
                    onDrop={() => {
                      if (dragEpisodeId) {
                        const ep = episodes.find((item) => item.id === dragEpisodeId);
                        if (ep) handleStageChange(ep, stage);
                        setDragEpisodeId(null);
                      }
                      setDragOverStage(null);
                    }}
                    className={`flex flex-col rounded-lg border p-2.5 min-h-[430px] transition-colors ${
                      isOver
                        ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-500 dark:border-amber-600'
                        : 'bg-[#f7f7f5] dark:bg-[#202020] border-neutral-200/80 dark:border-[#2c2c2c]'
                    }`}
                  >
                    <div className="flex items-center justify-between px-1.5 pb-2.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-[11px] font-mono-tabular text-neutral-400 shrink-0">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className={`text-xs font-semibold truncate ${stageDotTextColor(stage)}`}>
                          {t.stages[stage]}
                        </span>
                        <span className="text-xs font-mono-tabular text-neutral-400 shrink-0">
                          {colEpisodes.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onCreateEpisode({ stage })}
                        className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-2.5 flex-1">
                      {colEpisodes.map((ep) => {
                        const sceneCount = ep.scenes?.length ?? 0;
                        const editDone =
                          ep.editingChecklist?.filter((c) => c.done).length ?? 0;
                        const editTotal = ep.editingChecklist?.length ?? 0;

                        return (
                          <div
                            key={ep.id}
                            draggable
                            onDragStart={() => setDragEpisodeId(ep.id)}
                            onDragEnd={() => {
                              setDragEpisodeId(null);
                              setDragOverStage(null);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              openEpisodeMenu(ep, e.clientX, e.clientY);
                            }}
                            className={`group rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-grab active:cursor-grabbing ${
                              dragEpisodeId === ep.id ? 'opacity-50' : ''
                            }`}
                            onClick={() => onOpenEpisode(ep.id)}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="text-sm font-medium text-neutral-900 dark:text-neutral-100 leading-snug line-clamp-2">
                                {ep.title || t.common.untitled}
                              </h3>
                              <div className="flex items-center gap-1 shrink-0">
                                {ep.pinned && (
                                  <Pin className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 mt-0.5" />
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    openEpisodeMenu(ep, rect.left, rect.bottom + 4);
                                  }}
                                  aria-label={t.common.actions}
                                  className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                  <MoreHorizontal className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="mt-2 text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span>{t.formats[ep.format]}</span>
                              <span aria-hidden="true">·</span>
                              <span>{resolveCategoryLabel(ep.era, categories, t.eras, '—')}</span>
                              {sceneCount > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">
                                    {sceneCount} {t.production.tabs.scenes}
                                  </span>
                                </>
                              )}
                              {editTotal > 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">
                                    {editDone}/{editTotal}
                                  </span>
                                </>
                              )}
                            </div>

                            <div
                              className="mt-3 pt-2 border-t border-neutral-100 dark:border-[#303030] flex items-center justify-between gap-2 text-xs"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span className="font-mono-tabular text-neutral-500 dark:text-neutral-400">
                                {ep.targetDate || `${ep.durationMinutes}${t.common.minutesShort}`}
                              </span>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onDuplicateEpisode(ep)}
                                  title={t.common.duplicate}
                                  className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 opacity-0 group-hover:opacity-100"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                                <select
                                  aria-label={t.episodes.moveStage}
                                  value={ep.stage}
                                  onChange={(e) =>
                                    handleStageChange(ep, e.target.value as ProductionStage)
                                  }
                                  className="bg-transparent text-[11px] text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 focus:outline-none cursor-pointer max-w-[115px] truncate"
                                >
                                  {STAGES.map((st) => (
                                    <option
                                      key={st}
                                      value={st}
                                      className="bg-white dark:bg-[#222222]"
                                    >
                                      {t.stages[st]}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TABLE VIEW */}
      {layout === 'table' && (
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e]">
              {t.episodes.emptyState}
            </div>
          ) : (
            groupedTable.map((grp) => (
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
                <div className="overflow-x-auto">{renderTableRows(grp.items)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* GALLERY VIEW */}
      {layout === 'gallery' && (
        <>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.episodes.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((ep) => {
                const cov = COVER_ASSETS[ep.coverId || 'none'];
                return (
                  <div
                    key={ep.id}
                    onClick={() => onOpenEpisode(ep.id)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      openEpisodeMenu(ep, e.clientX, e.clientY);
                    }}
                    className="group rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] overflow-hidden hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer flex flex-col"
                  >
                    <div className={`relative h-32 w-full overflow-hidden ${cov.gradient}`}>
                      {cov.image && (
                        <img
                          src={cov.image}
                          alt={ep.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="text-xs flex items-center gap-1.5">
                          <span className={`font-medium ${stageDotTextColor(ep.stage)}`}>
                            {t.stages[ep.stage]}
                          </span>
                          <span className="text-neutral-400">·</span>
                          <span className="text-neutral-500">{t.formats[ep.format]}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                          {ep.title || t.common.untitled}
                        </h3>
                        {ep.hook && (
                          <p className="text-xs text-neutral-500 dark:text-neutral-400 line-clamp-2">
                            {ep.hook}
                          </p>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-neutral-100 dark:border-[#2c2c2c] flex items-center justify-between text-xs text-neutral-500">
                        <span className="font-mono-tabular">
                          {ep.targetDate || `${ep.durationMinutes}${t.common.minutesShort}`}
                        </span>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onDuplicateEpisode(ep)}
                            title={t.common.duplicate}
                            className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleArchive(ep)}
                            title={ep.archived ? t.common.unarchive : t.common.archive}
                            className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                          >
                            {ep.archived ? (
                              <ArchiveRestore className="w-3.5 h-3.5" />
                            ) : (
                              <Archive className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* CALENDAR VIEW */}
      {layout === 'calendar' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {monthLabel}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.episodes.clickDayToAdd}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                }
                className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t.common.today}
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
              const faDays = [
                'یک‌شنبه',
                'دوشنبه',
                'سه‌شنبه',
                'چهارشنبه',
                'پنج‌شنبه',
                'جمعه',
                'شنبه',
              ];
              return (
                <div key={d} className="py-2 px-2 text-center">
                  {language === 'fa' ? faDays[i] : d}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y rtl:divide-x-reverse divide-neutral-200/70 dark:divide-[#2a2a2a]">
            {calendarCells.map((dayNum, idx) => {
              if (dayNum === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[96px] bg-neutral-50/40 dark:bg-[#1a1a1a]"
                  />
                );
              }
              const isoDay = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                dayNum
              ).padStart(2, '0')}`;
              const dayEpisodes = filtered.filter((ep) => ep.targetDate === isoDay);
              const isToday = isoDay === today.toISOString().slice(0, 10);

              return (
                <div
                  key={isoDay}
                  onClick={() => onCreateEpisode({ targetDate: isoDay, stage: 'scheduled' })}
                  className="min-h-[100px] p-1.5 hover:bg-neutral-50 dark:hover:bg-[#242424] transition-colors cursor-pointer flex flex-col gap-1"
                >
                  <span
                    className={`text-xs font-mono-tabular px-1.5 py-0.5 rounded w-fit ${
                      isToday
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {dayNum}
                  </span>

                  <div className="space-y-1">
                    {dayEpisodes.map((ep) => (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenEpisode(ep.id);
                        }}
                        className="w-full text-start px-1.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#2a2a2a] hover:border-amber-600/60 text-[11px] font-medium text-neutral-800 dark:text-neutral-100 truncate"
                      >
                        {ep.title || t.common.untitled}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Customize Video Properties Modal */}
      <PropertyManagerModal
        open={showPropModal}
        databaseId="episodes"
        properties={customProperties}
        customDatabases={allCustomDatabases}
        t={t}
        onAddProperty={onAddProperty}
        onDeleteProperty={onDeleteProperty}
        onClose={() => setShowPropModal(false)}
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
