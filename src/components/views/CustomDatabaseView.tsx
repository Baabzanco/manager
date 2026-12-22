import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CoverId,
  CustomDatabase,
  CustomPropertyDef,
  CustomRecord,
  DatabaseViewLayout,
  Language,
  PageTemplate,
  PropertyValue,
  SavedDatabaseView,
  ViewFilterRule,
  ViewSortRule,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId } from '../../db/database';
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

interface CustomDatabaseViewProps {
  database: CustomDatabase;
  records: CustomRecord[];
  properties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  templates: PageTemplate[];
  dataset: WorkspaceDataset;
  language: Language;
  t: Translations;
  onSaveDatabase: (dbItem: CustomDatabase) => void;
  onDeleteDatabase: (id: string) => void;
  onSaveRecord: (rec: CustomRecord) => void;
  onDeleteRecord: (id: string) => void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const COVERS: CoverId[] = ['none', 'relief', 'atlas', 'library', 'slate', 'parchment'];

export const CustomDatabaseView: React.FC<CustomDatabaseViewProps> = ({
  database,
  records,
  properties,
  allCustomDatabases,
  savedViews,
  templates,
  dataset,
  language,
  t,
  onSaveDatabase,
  onDeleteDatabase,
  onSaveRecord,
  onDeleteRecord,
  onAddProperty,
  onDeleteProperty,
  onSaveView,
  onDeleteView,
  onToast,
}) => {
  const [layout, setLayout] = useState<DatabaseViewLayout>('table');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [sorts, setSorts] = useState<ViewSortRule[]>([]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);

  const [openRecordId, setOpenRecordId] = useState<string | null>(null);
  const [fullPageMode, setFullPageMode] = useState(false);
  const [showPropModal, setShowPropModal] = useState(false);
  const [confirmDeleteRecId, setConfirmDeleteRecId] = useState<string | null>(null);
  const [confirmDeleteDb, setConfirmDeleteDb] = useState(false);

  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const dbRecords = useMemo(
    () => records.filter((r) => r.databaseId === database.id),
    [records, database.id]
  );

  const dbProperties = useMemo(
    () => properties.filter((p) => p.databaseId === database.id),
    [properties, database.id]
  );

  const dbSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === database.id),
    [savedViews, database.id]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.ideas.fields.title },
      ...dbProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [dbProperties, t]
  );

  const boardProp = useMemo(
    () =>
      dbProperties.find((p) => p.id === groupBy && (p.type === 'select' || p.type === 'status')) ??
      dbProperties.find((p) => p.type === 'status' || p.type === 'select') ??
      null,
    [dbProperties, groupBy]
  );

  const dateProp = useMemo(
    () => dbProperties.find((p) => p.type === 'date') ?? null,
    [dbProperties]
  );

  const processedRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = dbRecords.filter((rec) => {
      if (showArchived ? !rec.archived : Boolean(rec.archived)) return false;
      if (q) {
        const blockTxt = extractBlocksText(rec.blocks).toLowerCase();
        const propsTxt = dbProperties
          .map((p) => stringifyPropertyValue(rec.properties?.[p.id], p, dataset))
          .join(' ')
          .toLowerCase();
        if (
          !rec.title.toLowerCase().includes(q) &&
          !blockTxt.includes(q) &&
          !propsTxt.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
    const filtered = applyFilters(
      base as unknown as Array<Record<string, unknown>>,
      filters,
      dbProperties,
      dataset
    );
    const sorted = applySorts(filtered, sorts, dbProperties, dataset);
    return sorted as unknown as CustomRecord[];
  }, [dbRecords, showArchived, search, filters, sorts, dbProperties, dataset]);

  const grouped = useMemo(
    () =>
      groupRecords(
        processedRecords,
        groupBy,
        dbProperties,
        dataset,
        t.common.none
      ) as Array<{ key: string; label: string; items: CustomRecord[] }>,
    [processedRecords, groupBy, dbProperties, dataset, t.common.none]
  );

  const activeRecord = useMemo(
    () => dbRecords.find((r) => r.id === openRecordId) ?? null,
    [dbRecords, openRecordId]
  );

  const handleCreateRecord = (
    template?: PageTemplate,
    presetProps?: Record<string, PropertyValue>
  ) => {
    const now = Date.now();
    const rec: CustomRecord = {
      id: createId('crec'),
      databaseId: database.id,
      title: template ? template.name : '',
      coverId: template?.coverId ?? 'none',
      properties: presetProps ?? {},
      blocks: template
        ? template.blocks.map((b) => ({ ...b, id: createId('blk') }))
        : [{ id: createId('blk'), type: 'paragraph', content: '' }],
      createdAt: now,
      updatedAt: now,
    };
    onSaveRecord(rec);
    setOpenRecordId(rec.id);
  };

  const handleDuplicateRecord = (rec: CustomRecord) => {
    const now = Date.now();
    const copy: CustomRecord = {
      ...rec,
      id: createId('crec'),
      title: `${rec.title || t.common.untitled} (${t.common.copy})`,
      properties: { ...rec.properties },
      blocks: rec.blocks.map((b) => ({ ...b, id: createId('blk') })),
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    onSaveRecord(copy);
    onToast(t.notion.duplicated);
  };

  const handleToggleArchive = (rec: CustomRecord) => {
    const nextArchived = !rec.archived;
    onSaveRecord({ ...rec, archived: nextArchived, updatedAt: Date.now() });
    onToast(nextArchived ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? dbSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: database.id,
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
      `${database.name.toLowerCase().replace(/\s+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', t.common.untitled, ...dbProperties.map((p) => p.name)],
      processedRecords.map((r) => [
        r.id,
        r.title,
        ...dbProperties.map((p) => stringifyPropertyValue(r.properties?.[p.id], p, dataset)),
      ])
    );
    onToast(t.settings.exportSuccess);
  };

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells: Array<number | null> = [
    ...Array(firstDayIndex).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const availableLayouts: DatabaseViewLayout[] = ['table', 'gallery', 'board', 'calendar'];

  const renderRecordRows = (items: CustomRecord[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 text-start">{t.ideas.fields.title}</th>
          {dbProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3.5 text-end whitespace-nowrap">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((rec) => (
          <tr
            key={rec.id}
            onClick={() => setOpenRecordId(rec.id)}
            className="hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors cursor-pointer"
          >
            <td className="py-2.5 px-3.5 font-medium text-neutral-900 dark:text-neutral-100 max-w-[260px]">
              <div className="truncate">{rec.title || t.common.untitled}</div>
            </td>
            {dbProperties.map((prop) => (
              <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                <PropertyDisplay
                  prop={prop}
                  value={rec.properties?.[prop.id]}
                  record={rec as unknown as Record<string, unknown>}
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
                  onClick={() => handleDuplicateRecord(rec)}
                  title={t.common.duplicate}
                  className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(rec)}
                  title={rec.archived ? t.common.unarchive : t.common.archive}
                  className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                >
                  {rec.archived ? (
                    <ArchiveRestore className="w-3.5 h-3.5" />
                  ) : (
                    <Archive className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRecId(rec.id)}
                  title={t.common.delete}
                  className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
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
      {/* Editable Database Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex-1 min-w-0">
          <input
            type="text"
            value={database.name}
            onChange={(e) =>
              onSaveDatabase({ ...database, name: e.target.value, updatedAt: Date.now() })
            }
            className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
          <input
            type="text"
            value={database.description}
            onChange={(e) =>
              onSaveDatabase({ ...database, description: e.target.value, updatedAt: Date.now() })
            }
            placeholder={t.notion.customDbSubtitle}
            className="mt-1 w-full bg-transparent text-sm text-neutral-500 dark:text-neutral-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPropModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.episodes.manageProperties}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteDb(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.notion.deleteDatabase}</span>
          </button>
          <button
            type="button"
            onClick={() => handleCreateRecord()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.notion.newRecord}</span>
          </button>
        </div>
      </div>

      {/* Notion Database Toolbar */}
      <DatabaseToolbar
        t={t}
        layouts={availableLayouts}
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
        savedViews={dbSavedViews}
        activeSavedViewId={activeViewId}
        onSelectSavedView={handleSelectSavedView}
        onSaveCurrentView={handleSaveCurrentView}
        onDeleteSavedView={(id) => {
          onDeleteView(id);
          if (activeViewId === id) setActiveViewId(null);
        }}
      />

      {/* TABLE VIEW */}
      {layout === 'table' && (
        <div className="space-y-4">
          {processedRecords.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.common.emptyTitle}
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
                <div className="overflow-x-auto">{renderRecordRows(grp.items)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {/* GALLERY VIEW */}
      {layout === 'gallery' && (
        <>
          {processedRecords.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.common.emptyTitle}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {processedRecords.map((rec) => {
                const cov = COVER_ASSETS[rec.coverId || 'none'];
                return (
                  <div
                    key={rec.id}
                    onClick={() => setOpenRecordId(rec.id)}
                    className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] overflow-hidden hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer flex flex-col"
                  >
                    <div className={`h-28 w-full overflow-hidden ${cov.gradient}`}>
                      {cov.image && (
                        <img
                          src={cov.image}
                          alt={rec.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-4 space-y-2.5 flex-1 flex flex-col justify-between">
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                        {rec.title || t.common.untitled}
                      </h3>
                      <div className="space-y-1">
                        {dbProperties.slice(0, 3).map((prop) => (
                          <div key={prop.id} className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-neutral-400 truncate">{prop.name}</span>
                            <PropertyDisplay
                              prop={prop}
                              value={rec.properties?.[prop.id]}
                              record={rec as unknown as Record<string, unknown>}
                              dataset={dataset}
                              t={t}
                            />
                          </div>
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

      {/* BOARD VIEW */}
      {layout === 'board' && (
        <div className="overflow-x-auto pb-4">
          {!boardProp ? (
            <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.common.emptyTitle}
            </div>
          ) : (
            <div className="grid grid-flow-col auto-cols-[270px] gap-4 min-w-max">
              {[...(boardProp.options ?? []), ''].map((opt) => {
                const colItems = processedRecords.filter(
                  (r) => String(r.properties?.[boardProp.id] ?? '') === opt
                );
                return (
                  <div
                    key={opt || '__none'}
                    className="flex flex-col rounded-lg bg-[#f7f7f5] dark:bg-[#202020] border border-neutral-200/80 dark:border-[#2c2c2c] p-2.5 min-h-[360px]"
                  >
                    <div className="flex items-center justify-between px-1.5 pb-2.5">
                      <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        {opt || t.common.none}{' '}
                        <span className="font-mono-tabular text-neutral-400 ms-1">
                          {colItems.length}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCreateRecord(undefined, opt ? { [boardProp.id]: opt } : {})}
                        className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-2 flex-1">
                      {colItems.map((rec) => (
                        <div
                          key={rec.id}
                          onClick={() => setOpenRecordId(rec.id)}
                          className="rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 hover:border-neutral-300 dark:hover:border-neutral-600 cursor-pointer space-y-2"
                        >
                          <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                            {rec.title || t.common.untitled}
                          </div>
                          {dbProperties
                            .filter((p) => p.id !== boardProp.id)
                            .slice(0, 2)
                            .map((p) => (
                              <div key={p.id} className="text-xs text-neutral-500">
                                {p.name}:{' '}
                                <PropertyDisplay
                                  prop={p}
                                  value={rec.properties?.[p.id]}
                                  record={rec as unknown as Record<string, unknown>}
                                  dataset={dataset}
                                  t={t}
                                />
                              </div>
                            ))}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* CALENDAR VIEW */}
      {layout === 'calendar' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {calendarMonth.toLocaleDateString(language === 'fa' ? 'fa-IR' : 'en-US', {
                month: 'long',
                year: 'numeric',
              })}
            </h2>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 divide-x divide-y rtl:divide-x-reverse divide-neutral-200/70 dark:divide-[#2a2a2a]">
            {calendarCells.map((dayNum, idx) => {
              if (dayNum === null) {
                return <div key={`e-${idx}`} className="min-h-[88px] bg-neutral-50/40 dark:bg-[#1a1a1a]" />;
              }
              const isoDay = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const dayItems = processedRecords.filter((rec) => {
                if (dateProp) return String(rec.properties?.[dateProp.id] ?? '') === isoDay;
                return new Date(rec.createdAt).toISOString().slice(0, 10) === isoDay;
              });
              return (
                <div
                  key={isoDay}
                  onClick={() =>
                    handleCreateRecord(
                      undefined,
                      dateProp ? { [dateProp.id]: isoDay } : undefined
                    )
                  }
                  className="min-h-[88px] p-1.5 hover:bg-neutral-50 dark:hover:bg-[#242424] cursor-pointer space-y-1"
                >
                  <span className="text-xs font-mono-tabular text-neutral-500">{dayNum}</span>
                  {dayItems.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setOpenRecordId(rec.id);
                      }}
                      className="w-full text-start px-1.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#2a2a2a] text-[11px] font-medium truncate"
                    >
                      {rec.title || t.common.untitled}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RECORD PAGE MODAL (Full-Page or Side-Peek) */}
      {activeRecord && (
        <div
          className={`fixed inset-0 z-40 flex ${
            fullPageMode ? 'justify-center p-0 sm:p-4' : 'justify-end'
          } bg-black/45 backdrop-blur-[1px]`}
          onClick={() => setOpenRecordId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className={`${
              fullPageMode
                ? 'w-full max-w-5xl rounded-none sm:rounded-xl border border-neutral-200 dark:border-[#2e2e2e]'
                : 'w-full max-w-3xl border-s border-neutral-200 dark:border-[#2e2e2e]'
            } h-full bg-white dark:bg-[#191919] shadow-2xl flex flex-col overflow-hidden`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
              <span className="text-xs text-neutral-500 truncate">
                {database.name} / {activeRecord.title || t.common.untitled}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFullPageMode((p) => !p)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  {fullPageMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">
                    {fullPageMode ? t.common.sidePeek : t.common.fullPage}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDuplicateRecord(activeRecord)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={t.common.duplicate}
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleArchive(activeRecord)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={activeRecord.archived ? t.common.unarchive : t.common.archive}
                >
                  {activeRecord.archived ? (
                    <ArchiveRestore className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRecId(activeRecord.id)}
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  title={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setOpenRecordId(null)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              {activeRecord.coverId !== 'none' && (
                <div className={`h-36 w-full overflow-hidden ${COVER_ASSETS[activeRecord.coverId].gradient}`}>
                  {COVER_ASSETS[activeRecord.coverId].image && (
                    <img
                      src={COVER_ASSETS[activeRecord.coverId].image}
                      alt={activeRecord.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              )}

              <div className="max-w-3xl mx-auto px-6 py-7 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-3.5 h-3.5 text-neutral-400" />
                    <select
                      value={activeRecord.coverId}
                      onChange={(e) =>
                        onSaveRecord({
                          ...activeRecord,
                          coverId: e.target.value as CoverId,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222]"
                    >
                      {COVERS.map((c) => (
                        <option key={c} value={c}>
                          {t.episodes.covers[c]}
                        </option>
                      ))}
                    </select>
                  </div>

                  {templates.length > 0 && (
                    <select
                      value=""
                      onChange={(e) => {
                        const tpl = templates.find((x) => x.id === e.target.value);
                        if (!tpl) return;
                        onSaveRecord({
                          ...activeRecord,
                          coverId: tpl.coverId !== 'none' ? tpl.coverId : activeRecord.coverId,
                          blocks: [
                            ...activeRecord.blocks,
                            ...tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
                          ],
                          updatedAt: Date.now(),
                        });
                        onToast(t.templates.templateApplied);
                      }}
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222]"
                    >
                      <option value="">{t.templates.applyTemplate}...</option>
                      {templates.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <input
                  type="text"
                  value={activeRecord.title}
                  onChange={(e) =>
                    onSaveRecord({
                      ...activeRecord,
                      title: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  placeholder={t.notion.recordTitlePlaceholder}
                  className="w-full bg-transparent text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />

                {dbProperties.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-neutral-200 dark:border-[#2c2c2c]">
                    {dbProperties.map((prop) => (
                      <div key={prop.id} className="space-y-1">
                        <div className="text-xs font-medium text-neutral-500">{prop.name}</div>
                        <PropertyEditor
                          prop={prop}
                          value={activeRecord.properties?.[prop.id]}
                          record={activeRecord as unknown as Record<string, unknown>}
                          dataset={dataset}
                          onChange={(nextVal) =>
                            onSaveRecord({
                              ...activeRecord,
                              properties: {
                                ...(activeRecord.properties ?? {}),
                                [prop.id]: nextVal,
                              },
                              updatedAt: Date.now(),
                            })
                          }
                          t={t}
                        />
                      </div>
                    ))}
                  </div>
                )}

                <BlockEditor
                  blocks={activeRecord.blocks}
                  onChange={(nextBlocks) =>
                    onSaveRecord({
                      ...activeRecord,
                      blocks: nextBlocks,
                      updatedAt: Date.now(),
                    })
                  }
                  t={t}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <PropertyManagerModal
        open={showPropModal}
        databaseId={database.id}
        properties={dbProperties}
        customDatabases={allCustomDatabases}
        t={t}
        onAddProperty={onAddProperty}
        onDeleteProperty={onDeleteProperty}
        onClose={() => setShowPropModal(false)}
      />

      <ConfirmDialog
        open={Boolean(confirmDeleteRecId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (confirmDeleteRecId) {
            onDeleteRecord(confirmDeleteRecId);
            if (openRecordId === confirmDeleteRecId) setOpenRecordId(null);
          }
          setConfirmDeleteRecId(null);
        }}
        onCancel={() => setConfirmDeleteRecId(null)}
      />

      <ConfirmDialog
        open={confirmDeleteDb}
        title={t.notion.deleteDatabase}
        description={t.notion.confirmDeleteDb}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          setConfirmDeleteDb(false);
          onDeleteDatabase(database.id);
        }}
        onCancel={() => setConfirmDeleteDb(false)}
      />
    </div>
  );
};
