import type {
  LegacyHistoricalEra,
  WorkspaceCategory,
} from '../types/workspace';

export const LEGACY_ERA_KEYS: LegacyHistoricalEra[] = [
  'antiquity',
  'classical',
  'medieval',
  'early_modern',
  'modern',
];

export const LEGACY_ERA_LABELS_EN: Record<LegacyHistoricalEra, string> = {
  antiquity: 'Ancient & Antiquity',
  classical: 'Classical Era',
  medieval: 'Medieval Era',
  early_modern: 'Early Modern',
  modern: 'Modern History',
};

export const LEGACY_ERA_LABELS_FA: Record<LegacyHistoricalEra, string> = {
  antiquity: 'باستان و عهد قدیم',
  classical: 'دوران کلاسیک',
  medieval: 'سده‌های میانه',
  early_modern: 'آغاز دوران جدید',
  modern: 'تاریخ معاصر',
};

export const LEGACY_ERA_COLORS: Record<LegacyHistoricalEra, string> = {
  antiquity: '#b45309',
  classical: '#0369a1',
  medieval: '#6d28d9',
  early_modern: '#047857',
  modern: '#be123c',
};

export const LEGACY_ERA_ICONS: Record<LegacyHistoricalEra, string> = {
  antiquity: '🏛️',
  classical: '📜',
  medieval: '⚔️',
  early_modern: '🧭',
  modern: '🌍',
};

export const CATEGORY_COLOR_PALETTE: Array<{ id: string; hex: string; label: string }> = [
  { id: 'amber', hex: '#b45309', label: 'Amber' },
  { id: 'sky', hex: '#0369a1', label: 'Blue' },
  { id: 'emerald', hex: '#047857', label: 'Green' },
  { id: 'violet', hex: '#6d28d9', label: 'Violet' },
  { id: 'rose', hex: '#be123c', label: 'Rose' },
  { id: 'orange', hex: '#c2410c', label: 'Orange' },
  { id: 'teal', hex: '#0f766e', label: 'Teal' },
  { id: 'slate', hex: '#475569', label: 'Slate' },
];

export const CATEGORY_ICON_PRESETS: string[] = [
  '📁',
  '🏛️',
  '📜',
  '⚔️',
  '🧭',
  '🌍',
  '🗺️',
  '👑',
  '🔬',
  '🤖',
  '💡',
  '📰',
  '🎬',
  '🏺',
  '📚',
  '⭐',
];

export function isGeneralCategory(cat: WorkspaceCategory): boolean {
  return cat.channelId === null || cat.channelId === undefined || cat.channelId === '';
}

export function getChannelCategories(
  allCategories: WorkspaceCategory[],
  channelId: string
): WorkspaceCategory[] {
  return allCategories
    .filter((cat) => Boolean(channelId) && cat.channelId === channelId)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function getGeneralCategories(
  allCategories: WorkspaceCategory[]
): WorkspaceCategory[] {
  return allCategories
    .filter(isGeneralCategory)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Returns ONLY categories selectable inside the active channel:
 * 1. Channel-specific categories belonging to `activeChannelId`
 * 2. General (shared) categories where `channelId === null`
 */
export function getAvailableCategories(
  allCategories: WorkspaceCategory[],
  activeChannelId: string
): WorkspaceCategory[] {
  const specific = getChannelCategories(allCategories, activeChannelId);
  const general = getGeneralCategories(allCategories);
  return [...specific, ...general];
}

export function isDuplicateCategoryName(
  name: string,
  scopeChannelId: string | null,
  allCategories: WorkspaceCategory[],
  excludeId?: string
): boolean {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return false;
  const targetIsGeneral = !scopeChannelId;
  return allCategories.some((cat) => {
    if (excludeId && cat.id === excludeId) return false;
    const catIsGeneral = isGeneralCategory(cat);
    const sameScope = targetIsGeneral
      ? catIsGeneral
      : !catIsGeneral && cat.channelId === scopeChannelId;
    if (!sameScope) return false;
    return cat.name.trim().toLowerCase() === normalized;
  });
}

export function resolveCategoryById(
  value: string | undefined | null,
  categories: WorkspaceCategory[],
  legacyFallbacks?: Record<string, string>
): WorkspaceCategory | null {
  if (!value) return null;
  const exact = categories.find((c) => c.id === value);
  if (exact) return exact;

  // Fallback for migrated IDs like cat_<ch>_classical matching legacy 'classical'
  if (legacyFallbacks && value in legacyFallbacks) {
    return {
      id: value,
      channelId: null,
      name: legacyFallbacks[value],
      color: LEGACY_ERA_COLORS[value as LegacyHistoricalEra] ?? '#64748b',
      icon: LEGACY_ERA_ICONS[value as LegacyHistoricalEra] ?? '📁',
      createdAt: 0,
      updatedAt: 0,
    };
  }
  return null;
}

export function resolveCategoryLabel(
  value: string | undefined | null,
  categories: WorkspaceCategory[],
  legacyFallbacks?: Record<string, string>,
  unassignedLabel = '—'
): string {
  if (!value) return unassignedLabel;
  const found = resolveCategoryById(value, categories, legacyFallbacks);
  if (found) return found.name;
  return unassignedLabel;
}
