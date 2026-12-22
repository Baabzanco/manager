import React, { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Copy,
  Trash2,
  Sparkles,
  FileText,
  Image as ImageIcon,
  Wand2,
  Globe,
  FolderKanban,
  Check,
} from 'lucide-react';
import type {
  Channel,
  CoverId,
  Language,
  PageTemplate,
  PromptTemplate,
  PromptTemplateCategory,
  VideoFormat,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, createId } from '../../db/database';
import {
  isGeneralPromptTemplate,
  PROMPT_TEMPLATE_VARIABLES,
  renderPromptTemplate,
} from '../../utils/promptTemplateHelpers';
import { BlockEditor } from '../editor/BlockEditor';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface TemplatesViewProps {
  templates: PageTemplate[];
  promptTemplates: PromptTemplate[];
  activeChannel: Channel | null;
  activeChannelId: string;
  categories: WorkspaceCategory[];
  language: Language;
  t: Translations;
  onSaveTemplate: (tpl: PageTemplate) => void;
  onDeleteTemplate: (id: string) => void;
  onUseTemplate: (tpl: PageTemplate) => void;
  onSavePromptTemplate: (tpl: PromptTemplate) => void;
  onDeletePromptTemplate: (id: string) => void;
  onToast: (msg: string) => void;
}

const COVERS: CoverId[] = ['none', 'slate', 'parchment', 'library', 'atlas', 'relief'];
const TARGETS: Array<PageTemplate['targetDatabase']> = ['episodes', 'ideas', 'notes', 'custom'];
const FORMATS: VideoFormat[] = ['documentary', 'essay', 'map_explainer', 'short'];
const PROMPT_CATEGORIES: PromptTemplateCategory[] = [
  'script',
  'thumbnail',
  'visual',
  'seo',
  'research',
  'idea',
  'custom',
];

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  templates,
  promptTemplates,
  activeChannel,
  activeChannelId,
  categories,
  language,
  t,
  onSaveTemplate,
  onDeleteTemplate,
  onUseTemplate,
  onSavePromptTemplate,
  onDeletePromptTemplate,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'pages' | 'prompts'>('pages');

  // Page Templates state
  const [selectedId, setSelectedId] = useState<string | null>(templates[0]?.id ?? null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  // Prompt Templates state
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(
    promptTemplates[0]?.id ?? null
  );
  const [deletePromptTargetId, setDeletePromptTargetId] = useState<string | null>(null);
  const [copiedPreview, setCopiedPreview] = useState(false);
  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeTemplate =
    templates.find((tpl) => tpl.id === selectedId) ?? templates[0] ?? null;

  const activePrompt =
    promptTemplates.find((tpl) => tpl.id === selectedPromptId) ??
    promptTemplates[0] ??
    null;

  const previewText = useMemo(() => {
    if (!activePrompt) return '';
    return renderPromptTemplate(activePrompt.template, {
      channel: activeChannel,
      categoryName: categories[0]?.name ?? '',
      topicOverride: activeChannel?.niche || '',
    });
  }, [activePrompt, activeChannel, categories]);

  // Page Template handlers
  const handleCreate = () => {
    const now = Date.now();
    const tpl: PageTemplate = {
      id: createId('tpl'),
      name: '',
      targetDatabase: 'episodes',
      description: '',
      coverId: 'slate',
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

  // Prompt Template handlers
  const handleCreatePrompt = () => {
    const now = Date.now();
    const tpl: PromptTemplate = {
      id: createId('ptpl'),
      channelId: activeChannelId,
      name: '',
      description: '',
      category: 'script',
      template:
        'Channel: {{channel_name}} ({{channel_niche}})\nTitle: {{video_title}}\nAudience: {{target_audience}}\nTone: {{tone_of_voice}}\n\nWrite a clear, engaging script outline in {{content_language}}.',
      createdAt: now,
      updatedAt: now,
    };
    onSavePromptTemplate(tpl);
    setSelectedPromptId(tpl.id);
  };

  const handleDuplicatePrompt = (tpl: PromptTemplate) => {
    const now = Date.now();
    const copy: PromptTemplate = {
      ...tpl,
      id: createId('ptpl'),
      name: `${tpl.name || t.common.untitled} (${t.common.copy})`,
      createdAt: now,
      updatedAt: now,
    };
    onSavePromptTemplate(copy);
    setSelectedPromptId(copy.id);
    onToast(t.notion.duplicated);
  };

  const patchActivePrompt = (patch: Partial<PromptTemplate>) => {
    if (!activePrompt) return;
    onSavePromptTemplate({
      ...activePrompt,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const handleInsertVariable = (token: string) => {
    if (!activePrompt) return;
    const el = promptTextareaRef.current;
    if (!el) {
      patchActivePrompt({
        template: activePrompt.template ? `${activePrompt.template} ${token}` : token,
      });
      return;
    }
    const start = el.selectionStart ?? activePrompt.template.length;
    const end = el.selectionEnd ?? activePrompt.template.length;
    const nextText =
      activePrompt.template.slice(0, start) +
      token +
      activePrompt.template.slice(end);
    patchActivePrompt({ template: nextText });
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + token.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const handleCopyPreview = () => {
    if (!previewText) return;
    navigator.clipboard?.writeText(previewText).catch(() => {});
    setCopiedPreview(true);
    onToast(t.common.copied);
    window.setTimeout(() => setCopiedPreview(false), 1600);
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
          onClick={activeTab === 'pages' ? handleCreate : handleCreatePrompt}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>
            {activeTab === 'pages'
              ? t.templates.newTemplate
              : t.promptTemplates.newPromptTemplate}
          </span>
        </button>
      </div>

      {/* Tab switcher */}
      <div className="inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#232323] border border-neutral-200 dark:border-[#2e2e2e]">
        <button
          type="button"
          onClick={() => setActiveTab('pages')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            activeTab === 'pages'
              ? 'bg-white dark:bg-[#2e2e2e] text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>{t.promptTemplates.tabPageTemplates}</span>
          <span className="font-mono-tabular text-[11px] opacity-65">
            {templates.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('prompts')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
            activeTab === 'prompts'
              ? 'bg-white dark:bg-[#2e2e2e] text-neutral-900 dark:text-neutral-100 shadow-xs'
              : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5" />
          <span>{t.promptTemplates.tabPromptTemplates}</span>
          <span className="font-mono-tabular text-[11px] opacity-65">
            {promptTemplates.length}
          </span>
        </button>
      </div>

      {activeTab === 'pages' ? (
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
            {promptTemplates.length === 0 ? (
              <div className="p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
                {t.promptTemplates.emptyState}
              </div>
            ) : (
              <ul className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a]">
                {promptTemplates.map((tpl) => {
                  const isSelected = activePrompt?.id === tpl.id;
                  const isGen = isGeneralPromptTemplate(tpl);
                  return (
                    <li key={tpl.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedPromptId(tpl.id)}
                        className={`w-full p-3.5 text-start transition-colors space-y-1 ${
                          isSelected
                            ? 'bg-neutral-100 dark:bg-[#2a2a2a]'
                            : 'hover:bg-neutral-50 dark:hover:bg-[#242424]'
                        }`}
                      >
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {tpl.name || t.common.untitled}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5 flex-wrap">
                          <span>
                            {t.promptTemplates.categories[tpl.category ?? 'custom']}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            {isGen ? (
                              <Globe className="w-3 h-3" />
                            ) : (
                              <FolderKanban className="w-3 h-3" />
                            )}
                            {isGen
                              ? t.promptTemplates.scopeGeneral
                              : t.promptTemplates.scopeChannel}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="lg:col-span-8 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden min-h-[480px]">
            {!activePrompt ? (
              <div className="h-[480px] flex flex-col items-center justify-center gap-3 p-6 text-center text-sm text-neutral-500 dark:text-neutral-400">
                <Wand2 className="w-8 h-8 text-neutral-300 dark:text-neutral-600" />
                <p>{t.promptTemplates.emptyState}</p>
              </div>
            ) : (
              <div className="p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-neutral-200/70 dark:border-[#2a2a2a]">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={activePrompt.category ?? 'custom'}
                      onChange={(e) =>
                        patchActivePrompt({
                          category: e.target.value as PromptTemplateCategory,
                        })
                      }
                      aria-label={t.promptTemplates.category}
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none"
                    >
                      {PROMPT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t.promptTemplates.categories[cat]}
                        </option>
                      ))}
                    </select>

                    <select
                      value={isGeneralPromptTemplate(activePrompt) ? 'general' : 'channel'}
                      onChange={(e) =>
                        patchActivePrompt({
                          channelId:
                            e.target.value === 'general' ? null : activeChannelId,
                        })
                      }
                      aria-label={t.promptTemplates.scope}
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-800 dark:text-neutral-200 focus:outline-none"
                    >
                      <option value="channel">
                        {t.promptTemplates.scopeChannel}
                        {activeChannel?.name ? ` (${activeChannel.name})` : ''}
                      </option>
                      <option value="general">{t.promptTemplates.scopeGeneral}</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDuplicatePrompt(activePrompt)}
                      className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                      title={t.promptTemplates.duplicatePrompt}
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletePromptTargetId(activePrompt.id)}
                      className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                      title={t.common.delete}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  value={activePrompt.name}
                  onChange={(e) => patchActivePrompt({ name: e.target.value })}
                  placeholder={t.promptTemplates.name}
                  className="w-full bg-transparent text-2xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
                />

                <input
                  type="text"
                  value={activePrompt.description ?? ''}
                  onChange={(e) => patchActivePrompt({ description: e.target.value })}
                  placeholder={t.promptTemplates.description}
                  className="w-full bg-transparent text-sm text-neutral-600 dark:text-neutral-400 placeholder:text-neutral-400 focus:outline-none"
                />

                <div className="space-y-2">
                  <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    {t.promptTemplates.variablesLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {PROMPT_TEMPLATE_VARIABLES.map((v) => (
                      <button
                        key={v.key}
                        type="button"
                        onClick={() => handleInsertVariable(v.token)}
                        title={language === 'fa' ? v.descriptionFa : v.descriptionEn}
                        className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] hover:bg-neutral-100 dark:hover:bg-[#2e2e2e] font-mono text-[11px] text-neutral-700 dark:text-neutral-200 transition-colors"
                      >
                        {v.token}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400">
                    {t.promptTemplates.contentLabel}
                  </label>
                  <textarea
                    ref={promptTextareaRef}
                    rows={8}
                    value={activePrompt.template}
                    onChange={(e) => patchActivePrompt({ template: e.target.value })}
                    dir="auto"
                    className="w-full rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] px-3 py-2.5 text-sm font-mono leading-relaxed text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
                  />
                </div>

                <div className="space-y-2 pt-3 border-t border-neutral-200/70 dark:border-[#2a2a2a]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                      {t.promptTemplates.previewLabel}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyPreview}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#2a2a2a]"
                    >
                      {copiedPreview ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedPreview ? t.common.copied : t.common.copy}</span>
                    </button>
                  </div>
                  <pre
                    dir="auto"
                    className="whitespace-pre-wrap rounded-md border border-neutral-200/80 dark:border-[#2e2e2e] bg-neutral-50/70 dark:bg-[#181818] p-3.5 text-xs leading-relaxed text-neutral-800 dark:text-neutral-200 font-sans"
                  >
                    {previewText || '—'}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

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

      <ConfirmDialog
        open={Boolean(deletePromptTargetId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deletePromptTargetId) {
            onDeletePromptTemplate(deletePromptTargetId);
            if (selectedPromptId === deletePromptTargetId) setSelectedPromptId(null);
          }
          setDeletePromptTargetId(null);
        }}
        onCancel={() => setDeletePromptTargetId(null)}
      />
    </div>
  );
};
