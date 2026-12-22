import React, { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type {
  CustomDatabase,
  CustomPropertyDef,
  NotionPropertyType,
  RollupAggregation,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';

interface PropertyManagerModalProps {
  open: boolean;
  databaseId: string;
  properties: CustomPropertyDef[];
  customDatabases: CustomDatabase[];
  t: Translations;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onClose: () => void;
}

const PROPERTY_TYPES: NotionPropertyType[] = [
  'text',
  'number',
  'select',
  'multi_select',
  'status',
  'date',
  'checkbox',
  'url',
  'files',
  'relation',
  'rollup',
];

const AGGREGATIONS: RollupAggregation[] = ['count', 'sum', 'avg', 'list'];

export const PropertyManagerModal: React.FC<PropertyManagerModalProps> = ({
  open,
  databaseId,
  properties,
  customDatabases,
  t,
  onAddProperty,
  onDeleteProperty,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<NotionPropertyType>('text');
  const [optionsText, setOptionsText] = useState('');
  const [relationTargetDb, setRelationTargetDb] = useState('episodes');
  const [rollupSourceKey, setRollupSourceKey] = useState('__builtin_sources');
  const [rollupTargetField, setRollupTargetField] = useState('__title');
  const [rollupAgg, setRollupAgg] = useState<RollupAggregation>('count');

  if (!open) return null;

  const relationPropsInThisDb = properties.filter((p) => p.type === 'relation');

  const databaseChoices = [
    { id: 'episodes', label: t.nav.episodes },
    { id: 'ideas', label: t.nav.ideas },
    { id: 'sources', label: t.nav.sources },
    { id: 'assets', label: t.nav.assets },
    { id: 'tasks', label: t.nav.tasks },
    ...customDatabases.map((c) => ({ id: c.id, label: c.name })),
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const needsOptions = type === 'select' || type === 'multi_select' || type === 'status';
    const options = needsOptions
      ? optionsText
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean)
      : undefined;

    let resolvedTargetDb: string | undefined;
    if (type === 'relation') {
      resolvedTargetDb = relationTargetDb;
    } else if (type === 'rollup') {
      if (rollupSourceKey === '__builtin_sources') resolvedTargetDb = 'sources';
      else if (rollupSourceKey === '__builtin_tasks') resolvedTargetDb = 'tasks';
      else if (rollupSourceKey === '__builtin_assets') resolvedTargetDb = 'assets';
      else {
        resolvedTargetDb =
          relationPropsInThisDb.find((p) => p.id === rollupSourceKey)?.relationTargetDb ||
          'episodes';
      }
    }

    const nextProp: CustomPropertyDef = {
      id: createId('prop'),
      databaseId,
      name: trimmed,
      type,
      options,
      relationTargetDb: resolvedTargetDb,
      rollupRelationPropId: type === 'rollup' ? rollupSourceKey : undefined,
      rollupTargetPropKey: type === 'rollup' ? rollupTargetField.trim() || '__title' : undefined,
      rollupAggregation: type === 'rollup' ? rollupAgg : undefined,
    };

    onAddProperty(nextProp);
    setName('');
    setOptionsText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-xl rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] shadow-2xl p-5 space-y-4 max-h-[88vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              {t.episodes.manageProperties}
            </h3>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {t.settings.customPropsDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
          {properties.length === 0 ? (
            <div className="p-4 text-xs text-center text-neutral-400">{t.common.emptyTitle}</div>
          ) : (
            properties.map((prop) => (
              <div key={prop.id} className="flex items-center justify-between p-3 text-sm">
                <div className="min-w-0">
                  <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                    {prop.name}
                  </div>
                  <div className="text-xs text-neutral-500 truncate">
                    {t.notion.propertyTypes[prop.type]}
                    {prop.options?.length ? ` · ${prop.options.join(', ')}` : ''}
                    {prop.type === 'relation' && prop.relationTargetDb
                      ? ` → ${
                          databaseChoices.find((d) => d.id === prop.relationTargetDb)?.label ??
                          prop.relationTargetDb
                        }`
                      : ''}
                    {prop.type === 'rollup' && prop.rollupAggregation
                      ? ` · ${prop.rollupAggregation}`
                      : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteProperty(prop.id)}
                  className="p-1.5 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-neutral-200 dark:border-[#2a2a2a]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.episodes.propertyNamePlaceholder}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value as NotionPropertyType)}
              className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            >
              {PROPERTY_TYPES.map((pt) => (
                <option key={pt} value={pt}>
                  {t.notion.propertyTypes[pt]}
                </option>
              ))}
            </select>
          </div>

          {(type === 'select' || type === 'multi_select' || type === 'status') && (
            <input
              type="text"
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder={t.episodes.propertyOptionsPlaceholder}
              className="w-full px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          )}

          {type === 'relation' && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] text-neutral-500">{t.notion.relationTarget}</span>
              <select
                value={relationTargetDb}
                onChange={(e) => setRelationTargetDb(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
              >
                {databaseChoices.map((dbOpt) => (
                  <option key={dbOpt.id} value={dbOpt.id}>
                    {dbOpt.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          {type === 'rollup' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-500">{t.notion.rollupSource}</span>
                <select
                  value={rollupSourceKey}
                  onChange={(e) => setRollupSourceKey(e.target.value)}
                  className="px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs focus:outline-none"
                >
                  {databaseId === 'episodes' && (
                    <>
                      <option value="__builtin_sources">{t.notion.builtinSources}</option>
                      <option value="__builtin_tasks">{t.notion.builtinTasks}</option>
                      <option value="__builtin_assets">{t.notion.builtinAssets}</option>
                    </>
                  )}
                  {relationPropsInThisDb.map((rp) => (
                    <option key={rp.id} value={rp.id}>
                      {rp.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-500">{t.notion.rollupField}</span>
                <input
                  type="text"
                  value={rollupTargetField}
                  onChange={(e) => setRollupTargetField(e.target.value)}
                  placeholder="__title"
                  className="px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-[11px] text-neutral-500">{t.notion.rollupAgg}</span>
                <select
                  value={rollupAgg}
                  onChange={(e) => setRollupAgg(e.target.value as RollupAggregation)}
                  className="px-2 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs focus:outline-none"
                >
                  {AGGREGATIONS.map((agg) => (
                    <option key={agg} value={agg}>
                      {agg === 'count'
                        ? t.notion.aggCount
                        : agg === 'sum'
                          ? t.notion.aggSum
                          : agg === 'avg'
                            ? t.notion.aggAvg
                            : t.notion.aggList}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
            >
              {t.episodes.addProperty}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
