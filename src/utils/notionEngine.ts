import type {
  AnalyticsSnapshot,
  ContentIdea,
  CustomDatabase,
  CustomPropertyDef,
  CustomRecord,
  DocBlock,
  Episode,
  FileAttachment,
  ProductionAsset,
  ProductionTask,
  PropertyValue,
  ResearchSource,
  ViewFilterRule,
  ViewSortRule,
} from '../types/workspace';

export interface WorkspaceDataset {
  ideas: ContentIdea[];
  episodes: Episode[];
  sources: ResearchSource[];
  assets: ProductionAsset[];
  tasks: ProductionTask[];
  analytics: AnalyticsSnapshot[];
  customDatabases: CustomDatabase[];
  customRecords: CustomRecord[];
  propertyDefs: CustomPropertyDef[];
}

export function extractBlocksText(blocks: DocBlock[] = []): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.content) parts.push(b.content);
    if (b.imageCaption) parts.push(b.imageCaption);
    if (Array.isArray(b.items)) parts.push(...b.items);
    if (b.tableData) {
      parts.push(...b.tableData.headers);
      for (const row of b.tableData.rows) {
        parts.push(...row);
      }
    }
  }
  return parts.join(' ').trim();
}

export interface TargetRecordOption {
  id: string;
  title: string;
  subtitle?: string;
}

export function getTargetRecordOptions(
  targetDb: string,
  data: WorkspaceDataset
): TargetRecordOption[] {
  if (targetDb === 'episodes') {
    return data.episodes
      .filter((e) => !e.archived)
      .map((e) => ({ id: e.id, title: e.title || 'Untitled', subtitle: e.series }));
  }
  if (targetDb === 'ideas') {
    return data.ideas
      .filter((i) => !i.archived)
      .map((i) => ({ id: i.id, title: i.title || 'Untitled', subtitle: i.civilization }));
  }
  if (targetDb === 'sources') {
    return data.sources
      .filter((s) => !s.archived)
      .map((s) => ({ id: s.id, title: s.title || 'Untitled', subtitle: s.author }));
  }
  if (targetDb === 'assets') {
    return data.assets
      .filter((a) => !a.archived)
      .map((a) => ({ id: a.id, title: a.title || 'Untitled', subtitle: a.assetType }));
  }
  if (targetDb === 'tasks') {
    return data.tasks
      .filter((t) => !t.archived)
      .map((t) => ({ id: t.id, title: t.title || 'Untitled', subtitle: t.status }));
  }
  return data.customRecords
    .filter((r) => r.databaseId === targetDb && !r.archived)
    .map((r) => ({ id: r.id, title: r.title || 'Untitled' }));
}

function resolveAnyRecordById(
  targetDb: string,
  id: string,
  data: WorkspaceDataset
): Record<string, unknown> | null {
  if (targetDb === 'episodes') return (data.episodes.find((e) => e.id === id) as unknown as Record<string, unknown>) ?? null;
  if (targetDb === 'ideas') return (data.ideas.find((i) => i.id === id) as unknown as Record<string, unknown>) ?? null;
  if (targetDb === 'sources') return (data.sources.find((s) => s.id === id) as unknown as Record<string, unknown>) ?? null;
  if (targetDb === 'assets') return (data.assets.find((a) => a.id === id) as unknown as Record<string, unknown>) ?? null;
  if (targetDb === 'tasks') return (data.tasks.find((t) => t.id === id) as unknown as Record<string, unknown>) ?? null;
  return (data.customRecords.find((r) => r.id === id) as unknown as Record<string, unknown>) ?? null;
}

export function evaluateRollup(
  record: Record<string, unknown>,
  propDef: CustomPropertyDef,
  data: WorkspaceDataset
): string | number {
  const relKey = propDef.rollupRelationPropId;
  const targetDb = propDef.relationTargetDb || '';
  const targetField = propDef.rollupTargetPropKey || '__title';
  const agg = propDef.rollupAggregation || 'count';

  let relatedItems: Array<Record<string, unknown>> = [];

  if (relKey === '__builtin_sources') {
    const sourceIds = Array.isArray(record.sourceIds) ? (record.sourceIds as string[]) : [];
    relatedItems = data.sources
      .filter((s) => sourceIds.includes(s.id))
      .map((s) => s as unknown as Record<string, unknown>);
  } else if (relKey === '__builtin_tasks') {
    const epId = String(record.id || '');
    relatedItems = data.tasks
      .filter((t) => t.episodeId === epId && !t.archived)
      .map((t) => t as unknown as Record<string, unknown>);
  } else if (relKey === '__builtin_assets') {
    const epId = String(record.id || '');
    relatedItems = data.assets
      .filter((a) => a.episodeId === epId && !a.archived)
      .map((a) => a as unknown as Record<string, unknown>);
  } else if (relKey === '__builtin_analytics') {
    const epId = String(record.id || '');
    relatedItems = data.analytics
      .filter((a) => a.episodeId === epId)
      .map((a) => a as unknown as Record<string, unknown>);
  } else if (relKey) {
    const customProps =
      (record.customProperties as Record<string, PropertyValue> | undefined) ??
      (record.properties as Record<string, PropertyValue> | undefined) ??
      {};
    const rawRel = customProps[relKey];
    const relIds = Array.isArray(rawRel) ? (rawRel as string[]) : typeof rawRel === 'string' && rawRel ? [rawRel] : [];
    relatedItems = relIds
      .map((id) => resolveAnyRecordById(targetDb, id, data))
      .filter((x): x is Record<string, unknown> => x !== null);
  }

  if (agg === 'count') {
    return relatedItems.length;
  }

  const values = relatedItems.map((item) => {
    if (targetField === '__title') return item.title ?? item.name ?? '';
    const customProps =
      (item.customProperties as Record<string, PropertyValue> | undefined) ??
      (item.properties as Record<string, PropertyValue> | undefined);
    if (customProps && targetField in customProps) {
      return customProps[targetField];
    }
    return item[targetField];
  });

  if (agg === 'sum' || agg === 'avg') {
    const nums = values.map((v) => Number(v)).filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return 0;
    const total = nums.reduce((a, b) => a + b, 0);
    return agg === 'sum' ? total : Number((total / nums.length).toFixed(1));
  }

  return values
    .map((v) => (Array.isArray(v) ? v.join(', ') : String(v ?? '')))
    .filter(Boolean)
    .join(', ');
}

export function getRecordPropValue(
  record: Record<string, unknown>,
  propertyKey: string,
  customPropDefs: CustomPropertyDef[],
  data: WorkspaceDataset
): PropertyValue | undefined {
  if (propertyKey.startsWith('prop_')) {
    const def = customPropDefs.find((p) => p.id === propertyKey);
    if (def?.type === 'rollup') {
      return evaluateRollup(record, def, data);
    }
    const customProps =
      (record.customProperties as Record<string, PropertyValue> | undefined) ??
      (record.properties as Record<string, PropertyValue> | undefined);
    return customProps?.[propertyKey];
  }
  return record[propertyKey] as PropertyValue | undefined;
}

export function stringifyPropertyValue(
  val: PropertyValue | undefined,
  propDef?: CustomPropertyDef,
  data?: WorkspaceDataset
): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) {
    if (val.length === 0) return '';
    if (typeof val[0] === 'object' && val[0] !== null && 'name' in val[0]) {
      return (val as FileAttachment[]).map((f) => f.name).join(', ');
    }
    const ids = val as string[];
    if (propDef?.type === 'relation' && propDef.relationTargetDb && data) {
      const opts = getTargetRecordOptions(propDef.relationTargetDb, data);
      return ids
        .map((id) => opts.find((o) => o.id === id)?.title ?? id)
        .join(', ');
    }
    return ids.join(', ');
  }
  return '';
}

export function applyFilters<T extends object>(
  records: T[],
  filters: ViewFilterRule[],
  customPropDefs: CustomPropertyDef[],
  data: WorkspaceDataset
): T[] {
  if (!filters.length) return records;
  return records.filter((rec) => {
    for (const rule of filters) {
      const def = customPropDefs.find((p) => p.id === rule.propertyKey);
      const raw = getRecordPropValue(
        rec as Record<string, unknown>,
        rule.propertyKey,
        customPropDefs,
        data
      );
      const str = stringifyPropertyValue(raw, def, data).toLowerCase();
      const target = rule.value.trim().toLowerCase();

      switch (rule.operator) {
        case 'is_empty':
          if (Array.isArray(raw) ? raw.length > 0 : str !== '') return false;
          break;
        case 'is_not_empty':
          if (Array.isArray(raw) ? raw.length === 0 : str === '') return false;
          break;
        case 'is_true':
          if (raw !== true && str !== 'true') return false;
          break;
        case 'is_false':
          if (raw === true || str === 'true') return false;
          break;
        case 'equals':
          if (Array.isArray(raw)) {
            const arr = raw.map((x) => (typeof x === 'string' ? x.toLowerCase() : ''));
            if (!arr.includes(target) && str !== target) return false;
          } else if (str !== target) {
            return false;
          }
          break;
        case 'not_equals':
          if (str === target) return false;
          break;
        case 'gt': {
          const a = Number(raw);
          const b = Number(rule.value);
          if (Number.isNaN(a) || Number.isNaN(b) || a <= b) return false;
          break;
        }
        case 'lt': {
          const a = Number(raw);
          const b = Number(rule.value);
          if (Number.isNaN(a) || Number.isNaN(b) || a >= b) return false;
          break;
        }
        case 'contains':
        default:
          if (target && !str.includes(target)) return false;
          break;
      }
    }
    return true;
  });
}

export function applySorts<T extends object>(
  records: T[],
  sorts: ViewSortRule[],
  customPropDefs: CustomPropertyDef[],
  data: WorkspaceDataset
): T[] {
  if (!sorts.length) return records;
  const copy = [...records];
  copy.sort((a, b) => {
    for (const s of sorts) {
      const def = customPropDefs.find((p) => p.id === s.propertyKey);
      const va = getRecordPropValue(a as Record<string, unknown>, s.propertyKey, customPropDefs, data);
      const vb = getRecordPropValue(b as Record<string, unknown>, s.propertyKey, customPropDefs, data);

      let cmp = 0;
      if (typeof va === 'number' && typeof vb === 'number') {
        cmp = va - vb;
      } else if (typeof va === 'boolean' || typeof vb === 'boolean') {
        cmp = Number(Boolean(va)) - Number(Boolean(vb));
      } else {
        const sa = stringifyPropertyValue(va, def, data);
        const sb = stringifyPropertyValue(vb, def, data);
        cmp = sa.localeCompare(sb);
      }

      if (cmp !== 0) {
        return s.direction === 'asc' ? cmp : -cmp;
      }
    }
    return 0;
  });
  return copy;
}

export function groupRecords<T extends object>(
  records: T[],
  groupBy: string,
  customPropDefs: CustomPropertyDef[],
  data: WorkspaceDataset,
  emptyLabel: string,
  labelResolver?: (key: string, rawVal: string) => string
): Array<{ key: string; label: string; items: T[] }> {
  if (!groupBy) {
    return [{ key: '__all', label: '', items: records }];
  }

  const def = customPropDefs.find((p) => p.id === groupBy);
  const map = new Map<string, { label: string; items: T[] }>();

  for (const rec of records) {
    const raw = getRecordPropValue(rec as Record<string, unknown>, groupBy, customPropDefs, data);
    const valStr = stringifyPropertyValue(raw, def, data);
    const key = valStr || '__empty';
    const label = !valStr
      ? emptyLabel
      : labelResolver
        ? labelResolver(groupBy, valStr)
        : valStr;

    const bucket = map.get(key);
    if (bucket) {
      bucket.items.push(rec);
    } else {
      map.set(key, { label, items: [rec] });
    }
  }

  return Array.from(map.entries()).map(([key, val]) => ({
    key,
    label: val.label,
    items: val.items,
  }));
}
