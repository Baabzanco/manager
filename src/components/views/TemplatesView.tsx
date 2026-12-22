import React, { useState } from 'react';
import { Plus, Copy, Trash2, Sparkles, FileText, Image as ImageIcon } from 'lucide-react';
import type {
  CoverId,
  PageTemplate,
  VideoFormat,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId } from '../../db/database';
import { BlockEditor } from '../editor/BlockEditor';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface TemplatesViewProps {
  templates: PageTemplate[];
  t: Translations;
  onSaveTemplate: (tpl: PageTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onUseTemplate: (tpl: PageTemplate) => void;
  onToast: (msg: string) => void;
}

const COVERS: CoverId[] = ['none', 'relief', 'atlas', 'library', 'slate', 'parchment'];
const TARGETS: Array<PageTemplate['targetDatabase']> = ['episodes', 'ideas', 'notes', 'custom'];
const FORMATS: VideoFormat[] = ['documentary', 'essay', 'map_explainer', 'short'];

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  t,
  onSaveTemplate,
  onDeleteTemplate,
  onUseTemplate,
  onToast,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const activeTemplate =
    templates.find((tpl) => tpl.id === selectedId) ?? templates[0] ?? null;

  const handleCreate = () => {
    const now = Date.now();
    const tpl: PageTemplate = {
      id: createId('tpl'),
      name: '',
      targetDatabase: 'episodes',
      description: '',
      coverId: 'relief',
      defaultFormat: 'documentary',
      blocks: [
        { id: createId('blk'), type: 'heading', meta: '2', content: '' },
        { id: createId('blk'), type: 'paragraph', content: '' },
      ],
      createdAt: now,
      updatedAt: now,
    };
    onSaveTemplate(tpl);
    setSelectedId(tpl.id);
  };

  const handleDuplicate = (tpl: PageTemplate) => {
    const now = Date.now();
    const copy: PageTemplate = {
      ...tpl,
      id: createId('tpl'),
      name: `${tpl.name || t.common.untitled} (${t.common.copy})`,
      blocks: tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
      createdAt: now,
      updatedAt: now,
    };
    onSaveTemplate(copy);
    setSelectedId(copy.id);
    onToast(t.notion.duplicated);
  };

  const patchActive = (patch: Partial<PageTemplate>) => {
    if (!activeTemplate) return;
    onSaveTemplate({
      ...activeTemplate,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.templates.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.templates.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCreate}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.templates.newTemplate}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
          {templates.length === 0 ? (
            <div className="p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.templates.emptyState}
            </div>
          ) : (
            <ul className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a]">
              {templates.map((tpl) => {
                const isSelected = activeTemplate?.id === tpl.id;
                return (
                  <li key={tpl.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(tpl.id)}
                      className={`w-full p-3.5 text-start transition-colors space-y-1 ${
                        isSelected
                          ? 'bg-neutral-100 dark:bg-[#2a2a2a]'
                          : 'hover:bg-neutral-50 dark:hover:bg-[#242424]'
                      }`}
                    >
                      <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                        {tpl.name || t.common.untitled}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                        <span>{t.templates.targets[tpl.targetDatabase]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">{tpl.blocks.length} blocks</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="lg:col-span-8 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden min-h-[480px]">
          {!activeTemplate ? (
            <div className="h-[480px] flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
              <FileText className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
              <p>{t.templates.emptyState}</p>
            </div>
          ) : (
            <div>
              {activeTemplate.coverId !== 'none' && (
                <div
                  className={`relative h-28 w-full overflow-hidden ${
                    COVER_ASSETS[activeTemplate.coverId]?.gradient
                  }`}
                >
                  {COVER_ASSETS[activeTemplate.coverId]?.image && (
                    <img
                      src={COVER_ASSETS[activeTemplate.coverId].image}
                      alt={activeTemplate.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              )}

              <div className="p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/70 dark:border-[#2a2a2a]">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activeTemplate.targetDatabase}
                      onChange={(e) =>
                        patchActive({
                          targetDatabase: e.target.value as PageTemplate['targetDatabase'],
                        })
                      }
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none"
                    >
                      {TARGETS.map((tgt) => (
                        <option key={tgt} value={tgt}>
                          {t.templates.targets[tgt]}
                        </option>
                      ))}
                    </select>

                    {activeTemplate.targetDatabase === 'episodes' && (
                      <select
                        value={activeTemplate.defaultFormat || 'documentary'}
                        onChange={(e) =>
                          patchActive({ defaultFormat: e.target.value as VideoFormat })
                        }
                        className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none"
                      >
                        {FORMATS.map((fmt) => (
                          <option key={fmt} value={fmt}>
                            {t.formats[fmt]}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="inline-flex items-center gap-1">
                      <ImageIcon className="w-3.5 h-3.5 text-neutral-400" />
                      <select
                        value={activeTemplate.coverId}
                        onChange={(e) => patchActive({ coverId: e.target.value as CoverId })}
                        className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
                      >
                        {COVERS.map((c) => (
                          <option key={c} value={c}>
                            {t.episodes.covers[c]}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onUseTemplate(activeTemplate)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.templates.useTemplate}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicate(activeTemplate)}
                      className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      title={t.common.duplicate}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(activeTemplate.id)}
                      className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      title={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={activeTemplate.name}
                  onChange={(e) => patchActive({ name: e.target.value })}
                  placeholder={t.common.untitled}
                  className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />

                <input
                  type="text"
                  value={activeTemplate.description}
                  onChange={(e) => patchActive({ description: e.target.value })}
                  placeholder={t.templates.description}
                  className="w-full bg-transparent text-sm text-neutral-600 dark:text-neutral-400 placeholder:text-neutral-400 focus:outline-none"
                />

                <div className="pt-3 border-t border-neutral-200/70 dark:border-[#2a2a2a]">
                  <BlockEditor
                    blocks={activeTemplate.blocks}
                    onChange={(nextBlocks) => patchActive({ blocks: nextBlocks })}
                    t={t}
                    showWordStats={false}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTargetId) {
            onDeleteTemplate(deleteTargetId);
            if (selectedId === deleteTargetId) setSelectedId(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
