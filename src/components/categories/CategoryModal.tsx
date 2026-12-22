import React, { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, X, Globe, Folder } from 'lucide-react';
import type { WorkspaceCategory } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import {
  CATEGORY_COLOR_PALETTE,
  CATEGORY_ICON_PRESETS,
  isDuplicateCategoryName,
  isGeneralCategory,
} from '../../utils/categoryHelpers';

export interface CategoryUsageStats {
  ideas: number;
  videos: number;
  sources: number;
  events: number;
  total: number;
}

interface CategoryEditorModalProps {
  open: boolean;
  /** null when creating new category */
  initialCategory: WorkspaceCategory | null;
  /** channelId to assign on creation; null creates a General category */
  scopeChannelId: string | null;
  allCategories: WorkspaceCategory[];
  t: Translations;
  onSave: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onClose: () => void;
}

export const CategoryEditorModal: React.FC<CategoryEditorModalProps> = ({
  open,
  initialCategory,
  scopeChannelId,
  allCategories,
  t,
  onSave,
  onClose,
}) => {
  const isNew = !initialCategory;
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(CATEGORY_COLOR_PALETTE[0].hex);
  const [icon, setIcon] = useState('📁');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialCategory) {
      setName(initialCategory.name);
      setDescription(initialCategory.description ?? '');
      setColor(initialCategory.color ?? CATEGORY_COLOR_PALETTE[0].hex);
      setIcon(initialCategory.icon ?? '📁');
    } else {
      setName('');
      setDescription('');
      setColor(CATEGORY_COLOR_PALETTE[Math.floor(Math.random() * CATEGORY_COLOR_PALETTE.length)].hex);
      setIcon('📁');
    }
    setError('');
  }, [open, initialCategory]);

  if (!open) return null;

  const effectiveChannelId = isNew
    ? scopeChannelId
    : initialCategory.channelId ?? null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = name.trim();
    if (!trimmed) {
      setError(t.categories.namePlaceholder);
      return;
    }
    if (isDuplicateCategoryName(trimmed, effectiveChannelId, allCategories, initialCategory?.id)) {
      setError(t.categories.duplicateError);
      return;
    }
    const now = Date.now();
    const cat: WorkspaceCategory = {
      id: initialCategory?.id ?? createId('cat'),
      channelId: effectiveChannelId,
      name: trimmed,
      description: description.trim() || undefined,
      color,
      icon,
      createdAt: initialCategory?.createdAt ?? now,
      updatedAt: now,
    };
    await onSave(cat, isNew);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/55 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={isNew ? t.categories.addCategory : t.categories.editCategory}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-xl border border-neutral-200 dark:border-[#323232] bg-white dark:bg-[#1f1f1f] shadow-2xl overflow-hidden animate-notion-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 truncate">
              {isNew ? t.categories.addCategory : t.categories.editCategory}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 shrink-0">
              {effectiveChannelId ? (
                <>
                  <Folder className="w-2.5 h-2.5" />
                  <span>{t.categories.channelBadge}</span>
                </>
              ) : (
                <>
                  <Globe className="w-2.5 h-2.5" />
                  <span>{t.categories.generalBadge}</span>
                </>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-400">
              {t.categories.nameLabel} *
            </span>
            <input
              type="text"
              autoFocus
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder={t.categories.namePlaceholder}
              className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-amber-700 dark:focus:border-amber-500"
            />
            {error && (
              <span className="text-[11px] text-red-600 dark:text-red-400">{error}</span>
            )}
          </label>

          <label className="flex flex-col gap-1">
            <span className="font-medium text-neutral-600 dark:text-neutral-400">
              {t.categories.descriptionLabel}
            </span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.categories.descriptionPlaceholder}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-400 block">
              {t.categories.colorLabel}
            </span>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_PALETTE.map((c) => {
                const selected = color === c.hex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setColor(c.hex)}
                    title={c.label}
                    className={`w-6 h-6 rounded-full transition-transform ${
                      selected ? 'ring-2 ring-offset-2 ring-neutral-900 dark:ring-neutral-100 dark:ring-offset-[#1f1f1f] scale-110' : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="font-medium text-neutral-600 dark:text-neutral-400 block">
              {t.categories.iconLabel}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_PRESETS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setIcon(ic)}
                  className={`w-7 h-7 rounded-md flex items-center justify-center text-sm border transition-colors ${
                    icon === ic
                      ? 'border-neutral-900 dark:border-neutral-100 bg-neutral-100 dark:bg-neutral-800'
                      : 'border-neutral-200 dark:border-neutral-700/70 hover:bg-neutral-50 dark:hover:bg-neutral-800/50'
                  }`}
                >
                  {ic}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-[#2e2e2e]">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface CategoryManagerModalProps {
  open: boolean;
  activeChannelId: string;
  categories: WorkspaceCategory[]; // Available categories (channel + general)
  allCategories: WorkspaceCategory[];
  usageByCategoryId: Record<string, CategoryUsageStats>;
  t: Translations;
  onSaveCategory: (cat: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onClose: () => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  open,
  activeChannelId,
  categories,
  allCategories,
  usageByCategoryId,
  t,
  onSaveCategory,
  onDeleteCategory,
  onClose,
}) => {
  const [editorState, setEditorState] = useState<{
    open: boolean;
    editing: WorkspaceCategory | null;
    scopeChannelId: string | null;
  }>({ open: false, editing: null, scopeChannelId: activeChannelId });
  const [deleteTarget, setDeleteTarget] = useState<WorkspaceCategory | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  if (!open) return null;

  const channelCats = categories.filter((c) => !isGeneralCategory(c));
  const generalCats = categories.filter(isGeneralCategory);

  const openDeleteDialog = (cat: WorkspaceCategory) => {
    setDeleteTarget(cat);
    const alt = categories.find((c) => c.id !== cat.id);
    setReassignToId(alt?.id ?? '');
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await onDeleteCategory(deleteTarget.id, reassignToId);
    setDeleteTarget(null);
  };

  const renderRow = (cat: WorkspaceCategory) => {
    const usage = usageByCategoryId[cat.id] ?? {
      ideas: 0,
      videos: 0,
      sources: 0,
      events: 0,
      total: 0,
    };
    const isGen = isGeneralCategory(cat);
    return (
      <div
        key={cat.id}
        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg border border-neutral-200/80 dark:border-[#2e2e2e] bg-neutral-50/60 dark:bg-[#242424]"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: cat.color ?? '#64748b' }}
          />
          <span className="text-sm shrink-0">{cat.icon || '📁'}</span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                {cat.name}
              </span>
              {isGen && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-100/80 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 shrink-0">
                  {t.categories.generalBadge}
                </span>
              )}
            </div>
            <div className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {cat.description ? `${cat.description} · ` : ''}
              <span className="font-mono-tabular">
                {usage.ideas} {t.categories.ideasLabel} · {usage.videos} {t.categories.videosLabel}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              setEditorState({
                open: true,
                editing: cat,
                scopeChannelId: isGen ? null : activeChannelId,
              })
            }
            title={t.common.edit}
            className="p-1.5 rounded text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/60 dark:hover:bg-neutral-700/60"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => openDeleteDialog(cat)}
            title={t.common.delete}
            className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const targetUsage = deleteTarget
    ? usageByCategoryId[deleteTarget.id]?.total ?? 0
    : 0;
  const replacementOptions = deleteTarget
    ? categories.filter((c) => c.id !== deleteTarget.id)
    : [];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.categories.manageCategories}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
    >
      <div
        className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-xl border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#1f1f1f] shadow-2xl overflow-hidden animate-notion-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-neutral-200 dark:border-[#2e2e2e]">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            {t.categories.manageCategories}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            aria-label={t.common.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Active Channel Categories */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Folder className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                <span>{t.categories.channelSection}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setEditorState({
                    open: true,
                    editing: null,
                    scopeChannelId: activeChannelId,
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium hover:opacity-90"
              >
                <Plus className="w-3 h-3" />
                <span>{t.categories.addCategory}</span>
              </button>
            </div>
            {channelCats.length === 0 ? (
              <p className="text-xs text-neutral-500 py-3 text-center border border-dashed border-neutral-200 dark:border-neutral-700 rounded-lg">
                {t.categories.noCategories}
              </p>
            ) : (
              <div className="space-y-1.5">{channelCats.map(renderRow)}</div>
            )}
          </div>

          {/* General Categories */}
          {generalCats.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-neutral-200 dark:border-[#2e2e2e]">
              <div className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 flex items-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                <span>{t.categories.generalSection}</span>
              </div>
              <div className="space-y-1.5">{generalCats.map(renderRow)}</div>
            </div>
          )}
        </div>

        {/* Inline Safe Delete Confirmation Panel */}
        {deleteTarget && (
          <div className="border-t border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 p-4 space-y-3 text-xs">
            <div className="font-semibold text-red-900 dark:text-red-300">
              {t.categories.deleteConfirmTitle} ({deleteTarget.name})
            </div>
            {targetUsage > 0 ? (
              <div className="space-y-2">
                <p className="text-red-800/90 dark:text-red-200/90">
                  {t.categories.deleteHasLinksWarning} ({targetUsage} {t.categories.usageCount})
                </p>
                <label className="flex flex-col gap-1">
                  <span className="font-medium text-neutral-700 dark:text-neutral-300">
                    {t.categories.reassignLabel}
                  </span>
                  <select
                    value={reassignToId}
                    onChange={(e) => setReassignToId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100"
                  >
                    {replacementOptions.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.icon ? `${opt.icon} ` : ''}{opt.name}
                      </option>
                    ))}
                    <option value="">{t.categories.clearAssignment}</option>
                  </select>
                </label>
              </div>
            ) : (
              <p className="text-red-800/80 dark:text-red-200/80">
                {t.categories.deleteConfirmBody}
              </p>
            )}
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-3 py-1.5 rounded-md border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs font-medium text-neutral-700 dark:text-neutral-200"
              >
                {t.common.cancel}
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-3 py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 text-xs font-medium"
              >
                {t.categories.deleteCategory}
              </button>
            </div>
          </div>
        )}
      </div>

      <CategoryEditorModal
        open={editorState.open}
        initialCategory={editorState.editing}
        scopeChannelId={editorState.scopeChannelId}
        allCategories={allCategories}
        t={t}
        onSave={onSaveCategory}
        onClose={() => setEditorState({ open: false, editing: null, scopeChannelId: activeChannelId })}
      />
    </div>
  );
};
