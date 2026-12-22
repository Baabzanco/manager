import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Pencil,
  Plus,
  Search,
  Settings2,
  Trash2,
} from 'lucide-react';
import type { WorkspaceCategory } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import {
  isGeneralCategory,
  resolveCategoryById,
} from '../../utils/categoryHelpers';
import {
  CategoryEditorModal,
  CategoryManagerModal,
  type CategoryUsageStats,
} from './CategoryModal';

interface CategorySelectProps {
  value: string;
  onChange: (categoryId: string) => void;
  activeChannelId: string;
  categories: WorkspaceCategory[]; // ONLY channel-specific + general
  allCategories: WorkspaceCategory[];
  usageByCategoryId?: Record<string, CategoryUsageStats>;
  t: Translations;
  onSaveCategory: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  allowEmpty?: boolean;
  emptyLabel?: string;
  compact?: boolean;
}

export const CategorySelect: React.FC<CategorySelectProps> = ({
  value,
  onChange,
  activeChannelId,
  categories,
  allCategories,
  usageByCategoryId = {},
  t,
  onSaveCategory,
  onDeleteCategory,
  allowEmpty = false,
  emptyLabel,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [editorState, setEditorState] = useState<{
    open: boolean;
    editing: WorkspaceCategory | null;
  }>({ open: false, editing: null });
  const [managerOpen, setManagerOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const selected = useMemo(
    () => resolveCategoryById(value, categories, t.eras),
    [value, categories, t.eras]
  );

  const q = query.trim().toLowerCase();
  const channelCats = useMemo(
    () =>
      categories.filter(
        (c) => !isGeneralCategory(c) && (!q || c.name.toLowerCase().includes(q))
      ),
    [categories, q]
  );
  const generalCats = useMemo(
    () =>
      categories.filter(
        (c) => isGeneralCategory(c) && (!q || c.name.toLowerCase().includes(q))
      ),
    [categories, q]
  );

  const handleSaveFromDropdown = async (cat: WorkspaceCategory, isNew: boolean) => {
    await onSaveCategory(cat, isNew);
    // Immediately select newly created category right inside the form
    if (isNew) {
      onChange(cat.id);
    }
  };

  const renderItem = (cat: WorkspaceCategory) => {
    const isActive = cat.id === value;
    const isGen = isGeneralCategory(cat);
    return (
      <div
        key={cat.id}
        className={`group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
          isActive
            ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100'
            : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/60 text-neutral-700 dark:text-neutral-200'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            onChange(cat.id);
            setOpen(false);
            setQuery('');
          }}
          className="flex items-center gap-2 min-w-0 flex-1 text-start"
        >
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: cat.color ?? '#64748b' }}
          />
          {cat.icon && <span className="text-xs shrink-0">{cat.icon}</span>}
          <span className="text-xs font-medium truncate">{cat.name}</span>
          {isGen && (
            <Globe className="w-3 h-3 text-sky-600/80 dark:text-sky-400/80 shrink-0" />
          )}
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          {isActive && (
            <Check className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 me-0.5" />
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              setEditorState({ open: true, editing: cat });
            }}
            title={t.common.edit}
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 hover:bg-neutral-200/70 dark:hover:bg-neutral-700 transition-opacity"
          >
            <Pencil className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(false);
              setManagerOpen(true);
            }}
            title={t.categories.deleteCategory}
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-opacity"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-neutral-900 dark:text-neutral-100 hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors focus:outline-none ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-1.5 text-sm'
        }`}
      >
        <span className="flex items-center gap-2 min-w-0 flex-1 text-start">
          {selected ? (
            <>
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: selected.color ?? '#64748b' }}
              />
              {selected.icon && <span className="text-xs shrink-0">{selected.icon}</span>}
              <span className="truncate">{selected.name}</span>
            </>
          ) : (
            <span className="text-neutral-400 truncate">
              {emptyLabel || t.categories.selectPlaceholder}
            </span>
          )}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-neutral-400 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          role="listbox"
          className="absolute z-40 start-0 end-0 mt-1.5 min-w-[230px] rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] shadow-xl overflow-hidden animate-notion-pop"
        >
          {categories.length > 5 && (
            <div className="flex items-center gap-1.5 px-2.5 py-2 border-b border-neutral-200/80 dark:border-neutral-700/80">
              <Search className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.categories.searchPlaceholder}
                className="w-full bg-transparent text-xs text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
              />
            </div>
          )}

          <div className="max-h-56 overflow-y-auto p-1 space-y-2">
            {allowEmpty && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-1.5 rounded-md text-start text-xs text-neutral-500 hover:bg-neutral-50 dark:hover:bg-neutral-800/60 ${
                  !value ? 'bg-neutral-100 dark:bg-neutral-800 font-medium' : ''
                }`}
              >
                {emptyLabel || t.categories.unassigned}
              </button>
            )}

            {channelCats.length > 0 && (
              <div className="space-y-0.5">
                <div className="px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-400">
                  {t.categories.channelBadge}
                </div>
                {channelCats.map(renderItem)}
              </div>
            )}

            {generalCats.length > 0 && (
              <div className="space-y-0.5">
                <div className="px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-600/80 dark:text-sky-400/80 flex items-center gap-1">
                  <Globe className="w-2.5 h-2.5" />
                  <span>{t.categories.generalBadge}</span>
                </div>
                {generalCats.map(renderItem)}
              </div>
            )}

            {channelCats.length === 0 && generalCats.length === 0 && (
              <div className="px-3 py-3 text-center text-[11px] text-neutral-400">
                {t.categories.noCategories}
              </div>
            )}
          </div>

          <div className="border-t border-neutral-200 dark:border-neutral-700/80 bg-neutral-50/80 dark:bg-[#1e1e1e] p-1 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setEditorState({ open: true, editing: null });
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium text-amber-800 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 transition-colors text-start"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" />
              <span>{t.categories.newCategoryShort}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                setManagerOpen(true);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/60 dark:hover:bg-neutral-800 transition-colors text-start"
            >
              <Settings2 className="w-3.5 h-3.5 shrink-0" />
              <span>{t.categories.manageCategories}</span>
            </button>
          </div>
        </div>
      )}

      <CategoryEditorModal
        open={editorState.open}
        initialCategory={editorState.editing}
        scopeChannelId={editorState.editing ? editorState.editing.channelId ?? null : activeChannelId}
        allCategories={allCategories}
        t={t}
        onSave={handleSaveFromDropdown}
        onClose={() => setEditorState({ open: false, editing: null })}
      />

      <CategoryManagerModal
        open={managerOpen}
        activeChannelId={activeChannelId}
        categories={categories}
        allCategories={allCategories}
        usageByCategoryId={usageByCategoryId}
        t={t}
        onSaveCategory={onSaveCategory}
        onDeleteCategory={onDeleteCategory}
        onClose={() => setManagerOpen(false)}
      />
    </div>
  );
};
