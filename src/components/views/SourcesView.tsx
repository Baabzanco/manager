import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Download,
  ExternalLink,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CustomDatabase,
  CustomPropertyDef,
  DatabaseViewLayout,
  Episode,
  ResearchSource,
  SavedDatabaseView,
  SourceType,
  VerificationStatus,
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
  groupRecords,
  stringifyPropertyValue,
  type WorkspaceDataset,
} from '../../utils/notionEngine';
import { DatabaseToolbar, type DatabaseFieldOption } from '../database/DatabaseToolbar';
import { PropertyDisplay, PropertyEditor } from '../database/PropertyControls';
import { PropertyManagerModal } from '../database/PropertyManagerModal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { CategorySelect } from '../categories/CategorySelect';
import type { CategoryUsageStats } from '../categories/CategoryModal';
import { resolveCategoryById, resolveCategoryLabel } from '../../utils/categoryHelpers';

interface SourcesViewProps {
  activeChannelId: string;
  sources: ResearchSource[];
  episodes: Episode[];
  categories: WorkspaceCategory[];
  allCategories: WorkspaceCategory[];
  usageByCategoryId?: Record<string, CategoryUsageStats>;
  customProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  dataset: WorkspaceDataset;
  selectedSourceId: string | null;
  onSelectSource: (id: string | null) => void;
  t: Translations;
  onSaveSource: (source: ResearchSource) => void;
  onDeleteSource: (id: string) => void;
  onSaveCategory: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const SOURCE_TYPES: SourceType[] = ['primary', 'book', 'paper', 'archive', 'documentary'];
const VERIFICATIONS: VerificationStatus[] = ['verified', 'cross_check', 'unverified'];

export const SourcesView: React.FC<SourcesViewProps> = ({
  activeChannelId,
  sources,
  episodes,
  categories,
  allCategories,
  usageByCategoryId,
  customProperties,
  allCustomDatabases,
  savedViews,
  dataset,
  selectedSourceId,
  onSelectSource,
  t,
  onSaveSource,
  onDeleteSource,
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
    { id: 'src_s1', propertyKey: 'updatedAt', direction: 'desc' },
  ]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [showPropModal, setShowPropModal] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const srcSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === 'sources'),
    [savedViews]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.sources.fields.title },
      { key: 'author', label: t.sources.fields.author },
      { key: 'sourceType', label: t.sources.fields.type },
      { key: 'era', label: t.sources.fields.era },
      { key: 'verification', label: t.sources.fields.verification },
      { key: 'reliabilityRating', label: t.sources.fields.reliability },
      { key: 'region', label: t.sources.fields.region },
      ...customProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [customProperties, t]
  );

  const activeSource = useMemo(
    () => sources.find((s) => s.id === selectedSourceId) ?? null,
    [sources, selectedSourceId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = sources.filter((s) => {
      if (showArchived ? !s.archived : Boolean(s.archived)) return false;
      if (
        q &&
        !s.title.toLowerCase().includes(q) &&
        !s.author.toLowerCase().includes(q) &&
        !s.region.toLowerCase().includes(q) &&
        !s.keyQuotes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    const afterFilters = applyFilters(
      base as unknown as Array<Record<string, unknown>>,
      filters,
      customProperties,
      dataset
    );
    return applySorts(
      afterFilters,
      sorts,
      customProperties,
      dataset
    ) as unknown as ResearchSource[];
  }, [sources, showArchived, search, filters, sorts, customProperties, dataset]);

  const grouped = useMemo(
    () =>
      groupRecords(
        filtered,
        groupBy,
        customProperties,
        dataset,
        t.common.none,
        (key, raw) => {
          if (key === 'sourceType') return t.sourceTypes[raw as SourceType] ?? raw;
          if (key === 'era') return resolveCategoryLabel(raw, categories, t.eras, t.common.none);
          if (key === 'verification') return t.verifications[raw as VerificationStatus] ?? raw;
          return raw;
        }
      ) as Array<{ key: string; label: string; items: ResearchSource[] }>,
    [filtered, groupBy, customProperties, dataset, categories, t]
  );

  const handleCreateSource = () => {
    const now = Date.now();
    const newSource: ResearchSource = {
      id: createId('src'),
      title: '',
      author: '',
      sourceType: 'primary',
      era: categories[0]?.id ?? '',
      region: '',
      yearPeriod: '',
      verification: 'cross_check',
      reliabilityRating: 4,
      url: '',
      citation: '',
      keyQuotes: '',
      notes: '',
      customProperties: {},
      createdAt: now,
      updatedAt: now,
    };
    onSaveSource(newSource);
    onSelectSource(newSource.id);
  };

  const handleDuplicate = (src: ResearchSource) => {
    const now = Date.now();
    onSaveSource({
      ...src,
      id: createId('src'),
      title: `${src.title || t.common.untitled} (${t.common.copy})`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    onToast(t.notion.duplicated);
  };

  const handleToggleArchive = (src: ResearchSource) => {
    const nextArch = !src.archived;
    onSaveSource({ ...src, archived: nextArch, updatedAt: Date.now() });
    onToast(nextArch ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? srcSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: 'sources',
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

  const copyCitation = (src: ResearchSource) => {
    const text = src.citation || `${src.author} — ${src.title}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(src.id);
    onToast(t.common.copied);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `research-library-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.sources.fields.title,
        t.sources.fields.author,
        t.sources.fields.type,
        t.sources.fields.era,
        t.sources.fields.region,
        t.sources.fields.yearPeriod,
        t.sources.fields.verification,
        t.sources.fields.reliability,
        t.sources.fields.citation,
        t.sources.fields.url,
        t.sources.fields.keyQuotes,
        ...customProperties.map((p) => p.name),
      ],
      filtered.map((s) => [
        s.id,
        s.title,
        s.author,
        t.sourceTypes[s.sourceType],
        resolveCategoryLabel(s.era, categories, t.eras, ''),
        s.region,
        s.yearPeriod,
        t.verifications[s.verification],
        `${s.reliabilityRating ?? 3}/5`,
        s.citation,
        s.url,
        s.keyQuotes,
        ...customProperties.map((p) =>
          stringifyPropertyValue(s.customProperties?.[p.id], p, dataset)
        ),
      ])
    );
    onToast(t.settings.exportSuccess);
  };

  const verificationColor = (v: VerificationStatus) => {
    if (v === 'verified') return 'text-emerald-700 dark:text-emerald-400';
    if (v === 'cross_check') return 'text-amber-700 dark:text-amber-400';
    return 'text-neutral-500 dark:text-neutral-400';
  };

  const linkedEpisodesFor = (sourceId: string) =>
    episodes.filter((ep) => ep.sourceIds.includes(sourceId));

  const renderTable = (items: ResearchSource[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 text-start">{t.sources.fields.title}</th>
          <th className="py-2.5 px-3 text-start">{t.sources.fields.author}</th>
          <th className="py-2.5 px-3 text-start">{t.sources.fields.type}</th>
          <th className="py-2.5 px-3 text-start">{t.sources.fields.era}</th>
          <th className="py-2.5 px-3 text-start">{t.sources.fields.verification}</th>
          <th className="py-2.5 px-3 text-end">{t.sources.fields.reliability}</th>
          <th className="py-2.5 px-3 text-end">{t.sources.fields.usedIn}</th>
          {customProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((src) => {
          const count = linkedEpisodesFor(src.id).length;
          return (
            <tr
              key={src.id}
              onClick={() => onSelectSource(src.id)}
              className="hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors cursor-pointer"
            >
              <td className="py-2.5 px-3.5 font-medium text-neutral-900 dark:text-neutral-100 max-w-[260px]">
                <div className="truncate">{src.title || t.common.untitled}</div>
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 max-w-[180px] truncate">
                {src.author || '—'}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {t.sourceTypes[src.sourceType]}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {(() => {
                  const cat = resolveCategoryById(src.era, categories, t.eras);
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
              <td
                className={`py-2.5 px-3 text-xs font-medium whitespace-nowrap ${verificationColor(
                  src.verification
                )}`}
              >
                {t.verifications[src.verification]}
              </td>
              <td className="py-2.5 px-3 text-xs font-mono-tabular font-medium text-neutral-800 dark:text-neutral-200 text-end whitespace-nowrap">
                {src.reliabilityRating ?? 3} / 5
              </td>
              <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 text-end">
                {count}
              </td>
              {customProperties.map((prop) => (
                <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                  <PropertyDisplay
                    prop={prop}
                    value={src.customProperties?.[prop.id]}
                    record={src as unknown as Record<string, unknown>}
                    dataset={dataset}
                    t={t}
                  />
                </td>
              ))}
              <td
                className="py-2.5 px-3.5 text-end whitespace-nowrap"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(src)}
                    title={t.common.duplicate}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(src)}
                    title={src.archived ? t.common.unarchive : t.common.archive}
                    className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                  >
                    {src.archived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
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
            {t.sources.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.sources.subtitle}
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
            onClick={handleCreateSource}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.sources.newSource}</span>
          </button>
        </div>
      </div>

      <DatabaseToolbar
        t={t}
        layouts={['table', 'gallery']}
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
        savedViews={srcSavedViews}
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
              {t.sources.emptyState}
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

      {layout === 'gallery' && (
        <>
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.sources.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((src) => (
                <div
                  key={src.id}
                  onClick={() => onSelectSource(src.id)}
                  className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] p-4 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                      <span>{t.sourceTypes[src.sourceType]}</span>
                      <span aria-hidden="true">·</span>
                      <span className={verificationColor(src.verification)}>
                        {t.verifications[src.verification]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{src.reliabilityRating ?? 3}/5</span>
                    </div>
                    <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100 leading-snug">
                      {src.title || t.common.untitled}
                    </h3>
                    <div className="text-xs text-neutral-600 dark:text-neutral-300">
                      {src.author} {src.yearPeriod ? `· ${src.yearPeriod}` : ''}
                    </div>
                    {src.keyQuotes && (
                      <p className="text-xs font-serif-editorial italic text-neutral-600 dark:text-neutral-300 line-clamp-3 pt-1">
                        “{src.keyQuotes}”
                      </p>
                    )}
                  </div>

                  <div
                    className="pt-2.5 border-t border-neutral-100 dark:border-[#2b2b2b] flex items-center justify-between text-xs text-neutral-500"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span>{resolveCategoryLabel(src.era, categories, t.eras, '—')}</span>
                    <button
                      type="button"
                      onClick={() => copyCitation(src)}
                      className="inline-flex items-center gap-1 text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
                    >
                      {copiedId === src.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{t.sources.copyCitation}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Source Detail Drawer */}
      {activeSource && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[1px]"
          onClick={() => onSelectSource(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-2xl h-full bg-white dark:bg-[#191919] border-s border-neutral-200 dark:border-[#2e2e2e] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {t.nav.sources}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copyCitation(activeSource)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{t.sources.copyCitation}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(activeSource)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={activeSource.archived ? t.common.unarchive : t.common.archive}
                >
                  {activeSource.archived ? (
                    <ArchiveRestore className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(activeSource.id)}
                  className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSource(null)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <input
                type="text"
                value={activeSource.title}
                onChange={(e) =>
                  onSaveSource({ ...activeSource, title: e.target.value, updatedAt: Date.now() })
                }
                placeholder={t.sources.fields.title}
                className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.author}</span>
                  <input
                    type="text"
                    value={activeSource.author}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        author: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.type}</span>
                  <select
                    value={activeSource.sourceType}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        sourceType: e.target.value as SourceType,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {SOURCE_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {t.sourceTypes[st]}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.era}</span>
                  <CategorySelect
                    value={activeSource.era}
                    onChange={(nextCatId) =>
                      onSaveSource({
                        ...activeSource,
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
                  <span className="text-xs text-neutral-500">{t.sources.fields.verification}</span>
                  <select
                    value={activeSource.verification}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        verification: e.target.value as VerificationStatus,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {VERIFICATIONS.map((v) => (
                      <option key={v} value={v}>
                        {t.verifications[v]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.reliability}</span>
                  <select
                    value={activeSource.reliabilityRating ?? 3}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        reliabilityRating: Number(e.target.value),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} / 5
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.region}</span>
                  <input
                    type="text"
                    value={activeSource.region}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        region: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                <label className="sm:col-span-2 flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.sources.fields.yearPeriod}</span>
                  <input
                    type="text"
                    value={activeSource.yearPeriod}
                    onChange={(e) =>
                      onSaveSource({
                        ...activeSource,
                        yearPeriod: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                {customProperties.map((prop) => (
                  <div key={prop.id} className="flex flex-col gap-1">
                    <span className="text-xs text-neutral-500">{prop.name}</span>
                    <PropertyEditor
                      prop={prop}
                      value={activeSource.customProperties?.[prop.id]}
                      record={activeSource as unknown as Record<string, unknown>}
                      dataset={dataset}
                      onChange={(val) =>
                        onSaveSource({
                          ...activeSource,
                          customProperties: {
                            ...(activeSource.customProperties ?? {}),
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
                <span className="text-xs text-neutral-500">{t.sources.fields.url}</span>
                <div className="flex items-center gap-2">
                  <input
                    type="url"
                    value={activeSource.url}
                    onChange={(e) =>
                      onSaveSource({ ...activeSource, url: e.target.value, updatedAt: Date.now() })
                    }
                    placeholder="https://..."
                    className="flex-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                  {activeSource.url && (
                    <a
                      href={activeSource.url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.sources.fields.citation}</span>
                <textarea
                  rows={2}
                  value={activeSource.citation}
                  onChange={(e) =>
                    onSaveSource({
                      ...activeSource,
                      citation: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.sources.fields.keyQuotes}</span>
                <textarea
                  rows={3}
                  value={activeSource.keyQuotes}
                  onChange={(e) =>
                    onSaveSource({
                      ...activeSource,
                      keyQuotes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] font-serif-editorial italic text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.sources.fields.notes}</span>
                <textarea
                  rows={4}
                  value={activeSource.notes}
                  onChange={(e) =>
                    onSaveSource({
                      ...activeSource,
                      notes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>

              <div className="pt-2 border-t border-neutral-200 dark:border-[#2e2e2e]">
                <div className="text-xs font-medium text-neutral-500 mb-2">
                  {t.sources.fields.usedIn}
                </div>
                {linkedEpisodesFor(activeSource.id).length === 0 ? (
                  <p className="text-xs text-neutral-400">{t.common.none}</p>
                ) : (
                  <ul className="space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                    {linkedEpisodesFor(activeSource.id).map((ep) => (
                      <li key={ep.id}>• {ep.title || t.common.untitled}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      <PropertyManagerModal
        open={showPropModal}
        databaseId="sources"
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
            onDeleteSource(deleteTargetId);
            if (selectedSourceId === deleteTargetId) onSelectSource(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
