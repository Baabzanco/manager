import React, { useMemo, useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  Check,
  Copy,
  Download,
  Paperclip,
  Plus,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AssetStatus,
  AssetType,
  CustomDatabase,
  CustomPropertyDef,
  DatabaseViewLayout,
  Episode,
  FileAttachment,
  ProductionAsset,
  SavedDatabaseView,
  ViewFilterRule,
  ViewSortRule,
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

interface AssetsViewProps {
  assets: ProductionAsset[];
  episodes: Episode[];
  customProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  dataset: WorkspaceDataset;
  selectedAssetId: string | null;
  onSelectAsset: (id: string | null) => void;
  t: Translations;
  onSaveAsset: (asset: ProductionAsset) => void;
  onDeleteAsset: (id: string) => void;
  onOpenEpisode: (id: string) => void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const ASSET_TYPES: AssetType[] = [
  'ai_prompt',
  'generated_image',
  'voiceover',
  'music',
  'thumbnail',
  'project_file',
];

const ASSET_STATUSES: AssetStatus[] = ['needed', 'draft', 'ready', 'approved'];

export const AssetsView: React.FC<AssetsViewProps> = ({
  assets,
  episodes,
  customProperties,
  allCustomDatabases,
  savedViews,
  dataset,
  selectedAssetId,
  onSelectAsset,
  t,
  onSaveAsset,
  onDeleteAsset,
  onOpenEpisode,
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
    { id: 'ast_s1', propertyKey: 'updatedAt', direction: 'desc' },
  ]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [showPropModal, setShowPropModal] = useState(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const astSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === 'assets'),
    [savedViews]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.assets.fields.title },
      { key: 'assetType', label: t.assets.fields.type },
      { key: 'status', label: t.assets.fields.status },
      { key: 'episodeId', label: t.assets.fields.video },
      ...customProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [customProperties, t]
  );

  const activeAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? null,
    [assets, selectedAssetId]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = assets.filter((a) => {
      if (showArchived ? !a.archived : Boolean(a.archived)) return false;
      if (
        q &&
        !a.title.toLowerCase().includes(q) &&
        !a.promptText.toLowerCase().includes(q) &&
        !a.fileRef.toLowerCase().includes(q) &&
        !a.notes.toLowerCase().includes(q)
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
    ) as unknown as ProductionAsset[];
  }, [assets, showArchived, search, filters, sorts, customProperties, dataset]);

  const grouped = useMemo(
    () =>
      groupRecords(
        filtered,
        groupBy,
        customProperties,
        dataset,
        t.common.none,
        (key, raw) => {
          if (key === 'assetType') return t.assetTypes[raw as AssetType] ?? raw;
          if (key === 'status') return t.assetStatuses[raw as AssetStatus] ?? raw;
          if (key === 'episodeId') {
            return episodes.find((e) => e.id === raw)?.title || raw;
          }
          return raw;
        }
      ) as Array<{ key: string; label: string; items: ProductionAsset[] }>,
    [filtered, groupBy, customProperties, dataset, t, episodes]
  );

  const handleCreate = (preset?: Partial<ProductionAsset>) => {
    const now = Date.now();
    const asset: ProductionAsset = {
      id: createId('ast'),
      title: '',
      assetType: 'ai_prompt',
      status: 'draft',
      episodeId: '',
      promptText: '',
      fileRef: '',
      files: [],
      notes: '',
      customProperties: {},
      createdAt: now,
      updatedAt: now,
      ...preset,
    };
    onSaveAsset(asset);
    onSelectAsset(asset.id);
  };

  const handleDuplicate = (asset: ProductionAsset) => {
    const now = Date.now();
    onSaveAsset({
      ...asset,
      id: createId('ast'),
      title: `${asset.title || t.common.untitled} (${t.common.copy})`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    onToast(t.notion.duplicated);
  };

  const handleToggleArchive = (asset: ProductionAsset) => {
    const nextArch = !asset.archived;
    onSaveAsset({ ...asset, archived: nextArch, updatedAt: Date.now() });
    onToast(nextArch ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? astSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: 'assets',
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

  const copyPrompt = (asset: ProductionAsset) => {
    const txt = asset.promptText || asset.fileRef || asset.title;
    navigator.clipboard?.writeText(txt);
    setCopiedId(asset.id);
    onToast(t.common.copied);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleAssetFileUpload = (asset: ProductionAsset, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const kb = Math.max(1, Math.round(file.size / 1024));
        const att: FileAttachment = {
          id: createId('file'),
          name: file.name,
          url: reader.result,
          sizeLabel: `${kb} KB`,
        };
        onSaveAsset({
          ...asset,
          fileRef: asset.fileRef || file.name,
          files: [...(asset.files ?? []), att],
          updatedAt: Date.now(),
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `assets-prompts-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.assets.fields.title,
        t.assets.fields.type,
        t.assets.fields.status,
        t.assets.fields.video,
        t.assets.fields.fileRef,
        t.assets.fields.promptText,
        t.assets.fields.notes,
        ...customProperties.map((p) => p.name),
      ],
      filtered.map((a) => {
        const ep = episodes.find((e) => e.id === a.episodeId);
        return [
          a.id,
          a.title,
          t.assetTypes[a.assetType],
          t.assetStatuses[a.status],
          ep ? ep.title : '',
          a.fileRef,
          a.promptText,
          a.notes,
          ...customProperties.map((p) =>
            stringifyPropertyValue(a.customProperties?.[p.id], p, dataset)
          ),
        ];
      })
    );
    onToast(t.settings.exportSuccess);
  };

  const statusTone = (st: AssetStatus) => {
    if (st === 'approved' || st === 'ready') return 'text-emerald-700 dark:text-emerald-400 font-medium';
    if (st === 'draft') return 'text-amber-700 dark:text-amber-400';
    return 'text-neutral-500 dark:text-neutral-400';
  };

  const getPreviewImage = (asset: ProductionAsset): string | null => {
    const imgFile = asset.files?.find((f) => f.url.startsWith('data:image/'));
    if (imgFile) return imgFile.url;
    if (/^https?:\/\/.+\.(png|jpg|jpeg|webp|gif)/i.test(asset.fileRef)) return asset.fileRef;
    return null;
  };

  const renderTable = (items: ProductionAsset[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 text-start">{t.assets.fields.title}</th>
          <th className="py-2.5 px-3 text-start">{t.assets.fields.type}</th>
          <th className="py-2.5 px-3 text-start">{t.assets.fields.status}</th>
          <th className="py-2.5 px-3 text-start">{t.assets.fields.video}</th>
          <th className="py-2.5 px-3 text-start">{t.assets.fields.fileRef}</th>
          {customProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((asset) => {
          const ep = episodes.find((e) => e.id === asset.episodeId);
          return (
            <tr
              key={asset.id}
              onClick={() => onSelectAsset(asset.id)}
              className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
            >
              <td className="py-2.5 px-3.5 max-w-[260px]">
                <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                  {asset.title || t.common.untitled}
                </div>
                {asset.promptText && (
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                    {asset.promptText}
                  </div>
                )}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {t.assetTypes[asset.assetType]}
              </td>
              <td className={`py-2.5 px-3 text-xs whitespace-nowrap ${statusTone(asset.status)}`}>
                {t.assetStatuses[asset.status]}
              </td>
              <td
                className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 max-w-[180px] truncate"
                onClick={(e) => e.stopPropagation()}
              >
                {ep ? (
                  <button
                    type="button"
                    onClick={() => onOpenEpisode(ep.id)}
                    className="hover:underline truncate max-w-full text-start"
                  >
                    {ep.title || t.common.untitled}
                  </button>
                ) : (
                  '—'
                )}
              </td>
              <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 max-w-[160px] truncate">
                {asset.fileRef || '—'}
              </td>
              {customProperties.map((prop) => (
                <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                  <PropertyDisplay
                    prop={prop}
                    value={asset.customProperties?.[prop.id]}
                    record={asset as unknown as Record<string, unknown>}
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
                  {asset.promptText && (
                    <button
                      type="button"
                      onClick={() => copyPrompt(asset)}
                      className="inline-flex items-center gap-1 text-xs text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white"
                    >
                      {copiedId === asset.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{t.assets.copyPrompt}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDuplicate(asset)}
                    title={t.common.duplicate}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(asset)}
                    title={asset.archived ? t.common.unarchive : t.common.archive}
                    className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                  >
                    {asset.archived ? (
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
            {t.assets.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.assets.subtitle}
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
            <span>{t.assets.newAsset}</span>
          </button>
        </div>
      </div>

      <DatabaseToolbar
        t={t}
        layouts={['table', 'gallery', 'board']}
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
        savedViews={astSavedViews}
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
              {t.assets.emptyState}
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
            <div className="py-12 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
              {t.assets.emptyState}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtered.map((asset) => {
                const preview = getPreviewImage(asset);
                return (
                  <div
                    key={asset.id}
                    onClick={() => onSelectAsset(asset.id)}
                    className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#202020] overflow-hidden hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors cursor-pointer flex flex-col justify-between"
                  >
                    {preview && (
                      <div className="h-32 w-full bg-neutral-100 dark:bg-neutral-900 overflow-hidden">
                        <img
                          src={preview}
                          alt={asset.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-4 space-y-2 flex-1">
                      <div className="text-xs flex items-center gap-1.5 text-neutral-500">
                        <span>{t.assetTypes[asset.assetType]}</span>
                        <span>·</span>
                        <span className={statusTone(asset.status)}>
                          {t.assetStatuses[asset.status]}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 line-clamp-2">
                        {asset.title || t.common.untitled}
                      </h3>
                      {asset.promptText && (
                        <p className="text-xs font-mono-tabular text-neutral-500 line-clamp-2">
                          {asset.promptText}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {layout === 'board' && (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[260px] gap-4 min-w-max">
            {ASSET_STATUSES.map((st) => {
              const colItems = filtered.filter((a) => a.status === st);
              return (
                <div
                  key={st}
                  className="flex flex-col rounded-lg bg-[#f7f7f5] dark:bg-[#202020] border border-neutral-200/80 dark:border-[#2c2c2c] p-2.5 min-h-[340px]"
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {t.assetStatuses[st]}{' '}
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
                    {colItems.map((asset) => (
                      <div
                        key={asset.id}
                        onClick={() => onSelectAsset(asset.id)}
                        className="rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 hover:border-neutral-300 dark:hover:border-neutral-600 cursor-pointer space-y-1.5"
                      >
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                          {asset.title || t.common.untitled}
                        </div>
                        <div className="text-xs text-neutral-500">
                          {t.assetTypes[asset.assetType]}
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

      {/* Asset Drawer */}
      {activeAsset && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/45 backdrop-blur-[1px]"
          onClick={() => onSelectAsset(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-xl h-full bg-white dark:bg-[#191919] border-s border-neutral-200 dark:border-[#2e2e2e] shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
              <span className="text-xs font-medium text-neutral-500">{t.assets.title}</span>
              <div className="flex items-center gap-1.5">
                {activeAsset.promptText && (
                  <button
                    type="button"
                    onClick={() => copyPrompt(activeAsset)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-700 dark:text-neutral-200"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t.assets.copyPrompt}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleToggleArchive(activeAsset)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  title={activeAsset.archived ? t.common.unarchive : t.common.archive}
                >
                  {activeAsset.archived ? (
                    <ArchiveRestore className="w-4 h-4" />
                  ) : (
                    <Archive className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(activeAsset.id)}
                  className="p-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAsset(null)}
                  className="p-1.5 rounded-md text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              <input
                type="text"
                value={activeAsset.title}
                onChange={(e) =>
                  onSaveAsset({ ...activeAsset, title: e.target.value, updatedAt: Date.now() })
                }
                placeholder={t.assets.fields.title}
                className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.assets.fields.type}</span>
                  <select
                    value={activeAsset.assetType}
                    onChange={(e) =>
                      onSaveAsset({
                        ...activeAsset,
                        assetType: e.target.value as AssetType,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {ASSET_TYPES.map((tp) => (
                      <option key={tp} value={tp}>
                        {t.assetTypes[tp]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.assets.fields.status}</span>
                  <select
                    value={activeAsset.status}
                    onChange={(e) =>
                      onSaveAsset({
                        ...activeAsset,
                        status: e.target.value as AssetStatus,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    {ASSET_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.assetStatuses[st]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sm:col-span-2 flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.assets.fields.video}</span>
                  <select
                    value={activeAsset.episodeId}
                    onChange={(e) =>
                      onSaveAsset({
                        ...activeAsset,
                        episodeId: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  >
                    <option value="">{t.common.none}</option>
                    {episodes.map((ep) => (
                      <option key={ep.id} value={ep.id}>
                        {ep.title || t.common.untitled}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="sm:col-span-2 flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.assets.fields.fileRef}</span>
                  <input
                    type="text"
                    value={activeAsset.fileRef}
                    onChange={(e) =>
                      onSaveAsset({
                        ...activeAsset,
                        fileRef: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    placeholder="e.g., thumbnails/ep04-v2.png or https://..."
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                </label>

                {customProperties.map((prop) => (
                  <div key={prop.id} className="flex flex-col gap-1">
                    <span className="text-xs text-neutral-500">{prop.name}</span>
                    <PropertyEditor
                      prop={prop}
                      value={activeAsset.customProperties?.[prop.id]}
                      record={activeAsset as unknown as Record<string, unknown>}
                      dataset={dataset}
                      onChange={(val) =>
                        onSaveAsset({
                          ...activeAsset,
                          customProperties: {
                            ...(activeAsset.customProperties ?? {}),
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

              {/* Local File Attachments (IndexedDB persisted) */}
              <div className="space-y-2 pt-2 border-t border-neutral-200 dark:border-[#2a2a2a]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-500">
                    {t.notion.propertyTypes.files}
                  </span>
                  <input
                    ref={uploadInputRef}
                    type="file"
                    onChange={(e) => handleAssetFileUpload(activeAsset, e.target.files?.[0])}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{t.notion.uploadFile}</span>
                  </button>
                </div>

                {(activeAsset.files ?? []).length > 0 && (
                  <div className="space-y-1.5">
                    {(activeAsset.files ?? []).map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs"
                      >
                        <a
                          href={f.url}
                          download={f.name}
                          className="inline-flex items-center gap-1.5 text-neutral-800 dark:text-neutral-200 hover:underline truncate"
                        >
                          <Paperclip className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                          <span className="truncate">{f.name}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveAsset({
                              ...activeAsset,
                              files: (activeAsset.files ?? []).filter((x) => x.id !== f.id),
                              updatedAt: Date.now(),
                            })
                          }
                          className="text-neutral-400 hover:text-red-500"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.assets.fields.promptText}</span>
                <textarea
                  rows={4}
                  value={activeAsset.promptText}
                  onChange={(e) =>
                    onSaveAsset({
                      ...activeAsset,
                      promptText: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none leading-relaxed"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.assets.fields.notes}</span>
                <textarea
                  rows={4}
                  value={activeAsset.notes}
                  onChange={(e) =>
                    onSaveAsset({
                      ...activeAsset,
                      notes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      <PropertyManagerModal
        open={showPropModal}
        databaseId="assets"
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
            onDeleteAsset(deleteTargetId);
            if (selectedAssetId === deleteTargetId) onSelectAsset(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
