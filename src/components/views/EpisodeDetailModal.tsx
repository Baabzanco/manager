import React, { useRef, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowRightLeft,
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Maximize2,
  Minimize2,
  Pin,
  Plus,
  Square,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AnalyticsSnapshot,
  Channel,
  ChannelCurrency,
  CoverId,
  CustomPropertyDef,
  EditingChecklistCategory,
  EditingChecklistItem,
  Episode,
  FactCheckNote,
  FactCheckStatus,
  HistoricalBeatItem,
  PageTemplate,
  ProductionAsset,
  ProductionStage,
  ProductionTask,
  PromptTemplate,
  PropertyValue,
  ResearchSource,
  ThumbnailConceptItem,
  VideoFormat,
  VideoScene,
  VideoSeoMetadata,
  VoiceoverInfo,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { COVER_ASSETS, PRODUCTION_STAGES, createId } from '../../db/database';
import { BlockEditor } from '../editor/BlockEditor';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PropertyEditor } from '../database/PropertyControls';
import type { WorkspaceDataset } from '../../utils/notionEngine';
import { ScenePlannerTab } from './episode-tabs/ScenePlannerTab';
import { VoiceAndPromptsTab } from './episode-tabs/VoiceAndPromptsTab';
import { PostAnalyticsTab, SeoTab } from './episode-tabs/SeoAndAnalyticsTab';
import { CategorySelect } from '../categories/CategorySelect';
import type { CategoryUsageStats } from '../categories/CategoryModal';
import { resolveCategoryLabel } from '../../utils/categoryHelpers';

interface EpisodeDetailModalProps {
  activeChannelId: string;
  activeChannel?: Channel | null;
  episode: Episode;
  categories: WorkspaceCategory[];
  allCategories: WorkspaceCategory[];
  usageByCategoryId?: Record<string, CategoryUsageStats>;
  promptTemplates?: PromptTemplate[];
  customProperties: CustomPropertyDef[];
  templates: PageTemplate[];
  dataset: WorkspaceDataset;
  sources: ResearchSource[];
  assets: ProductionAsset[];
  tasks: ProductionTask[];
  analytics: AnalyticsSnapshot[];
  currency?: ChannelCurrency;
  t: Translations;
  onUpdate: (episode: Episode) => void;
  onDuplicate: (episode: Episode) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
  onSaveCategory: (category: WorkspaceCategory, isNew: boolean) => Promise<void> | void;
  onDeleteCategory: (id: string, reassignToId: string) => Promise<void> | void;
  onAddSource: (source: ResearchSource) => void;
  onSaveAsset: (asset: ProductionAsset) => void;
  onDeleteAsset: (id: string) => void;
  onSaveSnapshot: (snap: AnalyticsSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onAddTask: (task: ProductionTask) => void;
  onToggleTask: (task: ProductionTask) => void;
  onToast: (msg: string) => void;
}

type ModalTab =
  | 'brief'
  | 'script'
  | 'research'
  | 'voicePrompts'
  | 'scenes'
  | 'editThumb'
  | 'seo'
  | 'analytics';

const FORMATS: VideoFormat[] = ['documentary', 'essay', 'map_explainer', 'short'];

const COVERS: CoverId[] = ['none', 'relief', 'atlas', 'library', 'slate', 'parchment'];

const FACT_STATUSES: FactCheckStatus[] = ['verified', 'needs_check', 'disputed'];

const CHECKLIST_CATEGORIES: EditingChecklistCategory[] = [
  'assembly',
  'motion_maps',
  'audio_mix',
  'color_grade',
  'qa_export',
];

const DEFAULT_VO: VoiceoverInfo = {
  narrator: '',
  toneAndPacing: '',
  micSetup: '',
  recordingDate: '',
  durationEstimate: '',
  status: 'not_started',
  notes: '',
};

const buildDefaultSeo = (episode: Episode): VideoSeoMetadata => ({
  seoTitle: episode.title || '',
  description: '',
  chapters: [],
  tags: [],
  playlist: episode.series || '',
  visibility: 'scheduled',
  publishTime: '16:00',
});

export const EpisodeDetailModal: React.FC<EpisodeDetailModalProps> = ({
  activeChannelId,
  activeChannel = null,
  episode,
  categories,
  allCategories,
  usageByCategoryId,
  promptTemplates = [],
  customProperties,
  templates,
  dataset,
  sources,
  assets,
  tasks,
  analytics,
  currency = 'USD',
  t,
  onUpdate,
  onDuplicate,
  onDelete,
  onClose,
  onSaveCategory,
  onDeleteCategory,
  onAddSource,
  onSaveAsset,
  onDeleteAsset,
  onSaveSnapshot,
  onDeleteSnapshot,
  onAddTask,
  onToggleTask,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<ModalTab>('brief');
  const [fullPageMode, setFullPageMode] = useState(true);
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Quick-add source state
  const [quickSrcTitle, setQuickSrcTitle] = useState('');
  const [quickSrcAuthor, setQuickSrcAuthor] = useState('');
  const [quickSrcUrl, setQuickSrcUrl] = useState('');

  // Editing checklist add state
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [newCheckCategory, setNewCheckCategory] =
    useState<EditingChecklistCategory>('assembly');

  const thumbUploadRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const patchEpisode = (patch: Partial<Episode>) => {
    onUpdate({
      ...episode,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const patchCustomProp = (propId: string, val: PropertyValue) => {
    patchEpisode({
      customProperties: {
        ...(episode.customProperties ?? {}),
        [propId]: val,
      },
    });
  };

  const altTitles: string[] = [
    episode.alternativeTitles?.[0] ?? '',
    episode.alternativeTitles?.[1] ?? '',
    episode.alternativeTitles?.[2] ?? '',
  ];

  const thumbnailConcepts: ThumbnailConceptItem[] =
    episode.thumbnailConcepts && episode.thumbnailConcepts.length > 0
      ? episode.thumbnailConcepts
      : episode.thumbnailConcept
      ? [
          {
            id: 'tc_legacy',
            label: 'Primary Concept',
            overlayText: '',
            visualComposition: episode.thumbnailConcept,
            selected: true,
          },
        ]
      : [];

  const historicalTimeline = episode.historicalTimeline ?? [];
  const factCheckNotes = episode.factCheckNotes ?? [];
  const voiceoverInfo = episode.voiceoverInfo ?? DEFAULT_VO;
  const voiceoverFiles = episode.voiceoverFiles ?? [];
  const scenes = episode.scenes ?? [];
  const editingChecklist = episode.editingChecklist ?? [];
  const seo = episode.seo ?? buildDefaultSeo(episode);

  const linkedSources = sources.filter((s) => episode.sourceIds.includes(s.id));
  const availableSources = sources.filter((s) => !episode.sourceIds.includes(s.id));
  const episodeAssets = assets.filter((a) => a.episodeId === episode.id && !a.archived);
  const promptAssets = episodeAssets.filter(
    (a) => a.assetType === 'ai_prompt' || a.assetType === 'generated_image'
  );
  const episodeTasks = tasks.filter((tsk) => tsk.episodeId === episode.id && !tsk.archived);
  const episodeSnapshots = analytics.filter((s) => s.episodeId === episode.id);
  const epTemplates = templates.filter((tpl) => tpl.targetDatabase === 'episodes');

  const hookWords = episode.hook.trim() ? episode.hook.trim().split(/\s+/).length : 0;
  const hookSeconds = hookWords > 0 ? Math.max(1, Math.round(hookWords / 2.2)) : 0;

  const handleSetAltTitle = (index: number, value: string) => {
    const next = [...altTitles];
    next[index] = value;
    patchEpisode({ alternativeTitles: next });
  };

  const handlePromoteAltTitle = (index: number) => {
    const chosen = altTitles[index]?.trim();
    if (!chosen) return;
    const prevPrimary = episode.title;
    const nextAlts = [...altTitles];
    nextAlts[index] = prevPrimary;
    patchEpisode({
      title: chosen,
      alternativeTitles: nextAlts,
    });
    onToast(t.common.saved);
  };

  // Thumbnail concepts CRUD
  const handleAddThumbnailConcept = () => {
    const item: ThumbnailConceptItem = {
      id: createId('thc'),
      label: `Concept ${String.fromCharCode(65 + thumbnailConcepts.length)}`,
      overlayText: '',
      visualComposition: '',
      selected: thumbnailConcepts.length === 0,
    };
    patchEpisode({ thumbnailConcepts: [...thumbnailConcepts, item] });
  };

  const handleUpdateThumbnailConcept = (
    id: string,
    patch: Partial<ThumbnailConceptItem>
  ) => {
    const next = thumbnailConcepts.map((c) => (c.id === id ? { ...c, ...patch } : c));
    const selected = next.find((c) => c.selected) ?? next[0];
    patchEpisode({
      thumbnailConcepts: next,
      thumbnailConcept: selected?.visualComposition ?? episode.thumbnailConcept,
    });
  };

  const handleSelectPrimaryThumbnail = (id: string) => {
    const next = thumbnailConcepts.map((c) => ({ ...c, selected: c.id === id }));
    const chosen = next.find((c) => c.id === id);
    patchEpisode({
      thumbnailConcepts: next,
      thumbnailConcept: chosen?.visualComposition || chosen?.overlayText || episode.thumbnailConcept,
    });
  };

  const handleDeleteThumbnailConcept = (id: string) => {
    patchEpisode({
      thumbnailConcepts: thumbnailConcepts.filter((c) => c.id !== id),
    });
  };

  const handleUploadThumbnailImage = (id: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleUpdateThumbnailConcept(id, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  // Historical Timeline CRUD
  const handleAddTimelineBeat = () => {
    const next: HistoricalBeatItem = {
      id: createId('hb'),
      yearLabel: '',
      event: '',
      location: '',
      notes: '',
    };
    patchEpisode({ historicalTimeline: [...historicalTimeline, next] });
  };

  const handleUpdateTimelineBeat = (id: string, patch: Partial<HistoricalBeatItem>) => {
    patchEpisode({
      historicalTimeline: historicalTimeline.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    });
  };

  const handleDeleteTimelineBeat = (id: string) => {
    patchEpisode({
      historicalTimeline: historicalTimeline.filter((b) => b.id !== id),
    });
  };

  // Fact-Check CRUD
  const handleAddFactCheck = () => {
    const next: FactCheckNote = {
      id: createId('fc'),
      claim: '',
      status: 'needs_check',
      sourceRef: '',
      notes: '',
    };
    patchEpisode({ factCheckNotes: [...factCheckNotes, next] });
  };

  const handleUpdateFactCheck = (id: string, patch: Partial<FactCheckNote>) => {
    patchEpisode({
      factCheckNotes: factCheckNotes.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const handleDeleteFactCheck = (id: string) => {
    patchEpisode({
      factCheckNotes: factCheckNotes.filter((f) => f.id !== id),
    });
  };

  // Sources link & quick add
  const handleAttachSource = (sourceId: string) => {
    if (!sourceId) return;
    if (!episode.sourceIds.includes(sourceId)) {
      patchEpisode({ sourceIds: [...episode.sourceIds, sourceId] });
    }
    setSelectedSourceId('');
  };

  const handleDetachSource = (sourceId: string) => {
    patchEpisode({ sourceIds: episode.sourceIds.filter((id) => id !== sourceId) });
  };

  const handleQuickAddSource = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSrcTitle.trim()) return;
    const now = Date.now();
    const newSrc: ResearchSource = {
      id: createId('src'),
      title: quickSrcTitle.trim(),
      author: quickSrcAuthor.trim(),
      sourceType: 'book',
      era: episode.era,
      region: episode.series || '',
      yearPeriod: '',
      verification: 'cross_check',
      reliabilityRating: 4,
      url: quickSrcUrl.trim(),
      citation: '',
      keyQuotes: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    onAddSource(newSrc);
    patchEpisode({ sourceIds: [...episode.sourceIds, newSrc.id] });
    setQuickSrcTitle('');
    setQuickSrcAuthor('');
    setQuickSrcUrl('');
    onToast(t.common.saved);
  };

  // Editing Checklist CRUD
  const handleLoadStandardChecklist = () => {
    const standard: EditingChecklistItem[] = [
      {
        id: createId('chk'),
        label: 'A-roll voiceover assembly & dead-air trim complete',
        category: 'assembly',
        done: false,
      },
      {
        id: createId('chk'),
        label: 'Animated route maps, date lower-thirds & territory overlays rendered',
        category: 'motion_maps',
        done: false,
      },
      {
        id: createId('chk'),
        label: 'All AI scene illustrations placed & Ken Burns motion keyframes smoothed',
        category: 'motion_maps',
        done: false,
      },
      {
        id: createId('chk'),
        label: 'SFX risers, ambient audio beds & music stems ducked (-14 LUFS)',
        category: 'audio_mix',
        done: false,
      },
      {
        id: createId('chk'),
        label: 'Color grade & visual style LUT matched across media and graphics',
        category: 'color_grade',
        done: false,
      },
      {
        id: createId('chk'),
        label: 'Full 4K master watch-through, audio sync & caption QA passed',
        category: 'qa_export',
        done: false,
      },
    ];
    patchEpisode({ editingChecklist: [...editingChecklist, ...standard] });
    onToast(t.common.saved);
  };

  const handleAddChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newCheckLabel.trim();
    if (!label) return;
    const item: EditingChecklistItem = {
      id: createId('chk'),
      label,
      category: newCheckCategory,
      done: false,
    };
    patchEpisode({ editingChecklist: [...editingChecklist, item] });
    setNewCheckLabel('');
  };

  const handleToggleChecklistItem = (id: string) => {
    patchEpisode({
      editingChecklist: editingChecklist.map((c) =>
        c.id === id ? { ...c, done: !c.done } : c
      ),
    });
  };

  const handleDeleteChecklistItem = (id: string) => {
    patchEpisode({
      editingChecklist: editingChecklist.filter((c) => c.id !== id),
    });
  };

  // Tasks quick add
  const handleAddQuickTask = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    const now = Date.now();
    onAddTask({
      id: createId('tsk'),
      title,
      status: 'todo',
      priority: 'medium',
      category: 'editing',
      dueDate: episode.targetDate || '',
      episodeId: episode.id,
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    setNewTaskTitle('');
  };

  const handleApplyTemplate = (templateId: string) => {
    const tpl = epTemplates.find((x) => x.id === templateId);
    if (!tpl) return;
    patchEpisode({
      coverId: tpl.coverId !== 'none' ? tpl.coverId : episode.coverId,
      format: tpl.defaultFormat ?? episode.format,
      blocks: [
        ...episode.blocks,
        ...tpl.blocks.map((b) => ({ ...b, id: createId('blk') })),
      ],
    });
    onToast(t.templates.templateApplied);
  };

  const checklistDone = editingChecklist.filter((c) => c.done).length;
  const checklistPct =
    editingChecklist.length > 0
      ? Math.round((checklistDone / editingChecklist.length) * 100)
      : 0;

  const coverInfo = COVER_ASSETS[episode.coverId || 'none'];
  const currentStageIdx = PRODUCTION_STAGES.indexOf(episode.stage);

  const tabs: { id: ModalTab; label: string }[] = [
    { id: 'brief', label: t.production.tabs.brief },
    { id: 'script', label: t.production.tabs.script },
    { id: 'research', label: `${t.production.tabs.research} (${linkedSources.length})` },
    { id: 'voicePrompts', label: `${t.production.tabs.voicePrompts} (${promptAssets.length})` },
    { id: 'scenes', label: `${t.production.tabs.scenes} (${scenes.length})` },
    {
      id: 'editThumb',
      label: `${t.production.tabs.editThumb} (${checklistDone}/${editingChecklist.length})`,
    },
    { id: 'seo', label: t.production.tabs.seo },
    { id: 'analytics', label: `${t.production.tabs.analytics} (${episodeSnapshots.length})` },
  ];

  return (
    <div
      className={`fixed inset-0 z-40 flex ${
        fullPageMode ? 'justify-center p-0 sm:p-4' : 'justify-end'
      } bg-black/45 backdrop-blur-[1px]`}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`${
          fullPageMode
            ? 'w-full max-w-6xl rounded-none sm:rounded-xl border border-neutral-200 dark:border-[#2e2e2e]'
            : 'w-full max-w-3xl border-s border-neutral-200 dark:border-[#2e2e2e]'
        } h-full bg-white dark:bg-[#191919] shadow-2xl flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Action Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-neutral-200 dark:border-[#2a2a2a] shrink-0">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 truncate">
            <span>{t.nav.episodes}</span>
            <span>/</span>
            <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">
              {episode.title || t.common.untitled}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFullPageMode((p) => !p)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
            >
              {fullPageMode ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">
                {fullPageMode ? t.common.sidePeek : t.common.fullPage}
              </span>
            </button>

            <button
              type="button"
              onClick={() => patchEpisode({ pinned: !episode.pinned })}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                episode.pinned
                  ? 'bg-amber-100/80 text-amber-900 dark:bg-amber-900/30 dark:text-amber-300'
                  : 'text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
              <span className="hidden md:inline">
                {episode.pinned ? t.common.unpin : t.common.pin}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onDuplicate(episode)}
              title={t.common.duplicate}
              className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                const nextArch = !episode.archived;
                patchEpisode({ archived: nextArch });
                onToast(nextArch ? t.notion.archivedToast : t.notion.restoredToast);
              }}
              title={episode.archived ? t.common.unarchive : t.common.archive}
              className="p-1.5 rounded-md text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {episode.archived ? (
                <ArchiveRestore className="w-3.5 h-3.5" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{t.common.delete}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Page Body */}
        <div className="flex-1 overflow-y-auto">
          {episode.coverId !== 'none' && (
            <div className={`relative h-32 sm:h-40 w-full overflow-hidden ${coverInfo.gradient}`}>
              {coverInfo.image && (
                <img
                  src={coverInfo.image}
                  alt={episode.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent" />
            </div>
          )}

          <div className="max-w-4xl mx-auto px-5 sm:px-10 py-6 space-y-5">
            {/* Cover + Template Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 text-neutral-500 dark:text-neutral-400">
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>{t.episodes.fields.cover}:</span>
                </span>
                <select
                  value={episode.coverId || 'none'}
                  onChange={(e) => patchEpisode({ coverId: e.target.value as CoverId })}
                  className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
                >
                  {COVERS.map((c) => (
                    <option key={c} value={c}>
                      {t.episodes.covers[c]}
                    </option>
                  ))}
                </select>
              </div>

              {epTemplates.length > 0 && (
                <select
                  value=""
                  onChange={(e) => handleApplyTemplate(e.target.value)}
                  className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
                >
                  <option value="">{t.templates.applyTemplate}...</option>
                  {epTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Editable Video Title */}
            <input
              type="text"
              value={episode.title}
              onChange={(e) => patchEpisode({ title: e.target.value })}
              placeholder={t.episodes.fields.title}
              className="w-full bg-transparent text-2xl sm:text-3xl font-bold text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
            />

            {/* Clickable 11-Stage Visual Pipeline Stepper */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400">
                <span className="font-medium">{t.production.pipelineFlow}</span>
                <span className="font-mono-tabular">
                  {String(currentStageIdx + 1).padStart(2, '0')} / {PRODUCTION_STAGES.length} ·{' '}
                  {t.stages[episode.stage]}
                </span>
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-1">
                {PRODUCTION_STAGES.map((st, idx) => {
                  const isCurrent = st === episode.stage;
                  const isPast = idx < currentStageIdx;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => patchEpisode({ stage: st })}
                      className={`px-2 py-1 rounded text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors border ${
                        isCurrent
                          ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 dark:border-neutral-100'
                          : isPast
                          ? 'bg-amber-50/80 text-amber-900 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/50'
                          : 'bg-neutral-50 dark:bg-[#222222] text-neutral-500 dark:text-neutral-400 border-neutral-200 dark:border-neutral-700 hover:text-neutral-900 dark:hover:text-neutral-100'
                      }`}
                    >
                      <span className="font-mono-tabular opacity-60 me-1">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      {t.stages[st]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Single-line 8-Tab Production Switcher */}
            <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-lg bg-neutral-100 dark:bg-[#242424]">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === tab.id
                      ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                      : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* TAB 1: Brief, Story Angle, 3 Alternative Titles & Core Properties (Items 1 & 2) */}
            {activeTab === 'brief' && (
              <div className="space-y-6">
                {/* 1. Video Brief & Story Angle */}
                <section className="space-y-3 p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020]">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {t.production.briefSection}
                    </span>
                    <textarea
                      rows={3}
                      value={episode.brief ?? ''}
                      onChange={(e) => patchEpisode({ brief: e.target.value })}
                      placeholder={t.production.briefPlaceholder}
                      className="w-full px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-sm leading-relaxed text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {t.production.storyAngle}
                    </span>
                    <textarea
                      rows={2}
                      value={episode.storyAngle ?? ''}
                      onChange={(e) => patchEpisode({ storyAngle: e.target.value })}
                      placeholder={t.production.storyAnglePlaceholder}
                      className="w-full px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-sm text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
                    />
                  </label>
                </section>

                {/* 2. Three Alternative Titles */}
                <section className="space-y-3 p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e]">
                  <h3 className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                    {t.production.altTitlesSection}
                  </h3>
                  <div className="space-y-2">
                    {[0, 1, 2].map((idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="text-xs font-mono-tabular text-neutral-400 w-6 shrink-0">
                          #{idx + 1}
                        </span>
                        <input
                          type="text"
                          value={altTitles[idx]}
                          onChange={(e) => handleSetAltTitle(idx, e.target.value)}
                          placeholder={`${t.production.altTitleLabel} ${idx + 1}...`}
                          className="flex-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
                        />
                        <span className="text-[11px] font-mono-tabular text-neutral-400 w-16 text-end shrink-0">
                          {altTitles[idx].length} {t.production.chars}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePromoteAltTitle(idx)}
                          disabled={!altTitles[idx].trim()}
                          title={t.production.useAsPrimary}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 whitespace-nowrap shrink-0"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          <span className="hidden sm:inline">{t.production.useAsPrimary}</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Core Properties + Custom Notion Properties */}
                <section className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5 py-4 border-y border-neutral-200 dark:border-[#2c2c2c] text-sm">
                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.stage}
                    </span>
                    <select
                      value={episode.stage}
                      onChange={(e) =>
                        patchEpisode({ stage: e.target.value as ProductionStage })
                      }
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    >
                      {PRODUCTION_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {t.stages[st]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.format}
                    </span>
                    <select
                      value={episode.format}
                      onChange={(e) =>
                        patchEpisode({ format: e.target.value as VideoFormat })
                      }
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    >
                      {FORMATS.map((fmt) => (
                        <option key={fmt} value={fmt}>
                          {t.formats[fmt]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.era}
                    </span>
                    <CategorySelect
                      value={episode.era}
                      onChange={(nextCatId) => patchEpisode({ era: nextCatId })}
                      activeChannelId={activeChannelId}
                      categories={categories}
                      allCategories={allCategories}
                      usageByCategoryId={usageByCategoryId}
                      t={t}
                      onSaveCategory={onSaveCategory}
                      onDeleteCategory={onDeleteCategory}
                      allowEmpty
                      compact
                    />
                  </div>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.series}
                    </span>
                    <input
                      type="text"
                      value={episode.series}
                      onChange={(e) => patchEpisode({ series: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.civilization}
                    </span>
                    <input
                      type="text"
                      value={episode.civilization ?? ''}
                      onChange={(e) => patchEpisode({ civilization: e.target.value })}
                      placeholder="e.g. Sub-topic, Theme, Region..."
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.topic}
                    </span>
                    <input
                      type="text"
                      value={episode.topic ?? ''}
                      onChange={(e) => patchEpisode({ topic: e.target.value })}
                      placeholder="e.g. Analysis, Tutorial, Review..."
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.targetDate}
                    </span>
                    <input
                      type="date"
                      value={episode.targetDate}
                      onChange={(e) => patchEpisode({ targetDate: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                      {t.episodes.fields.duration}
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={episode.durationMinutes}
                      onChange={(e) =>
                        patchEpisode({
                          durationMinutes: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                  </label>

                  {customProperties.map((prop) => (
                    <div key={prop.id} className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                        {prop.name}
                      </span>
                      <PropertyEditor
                        prop={prop}
                        value={episode.customProperties?.[prop.id]}
                        record={episode as unknown as Record<string, unknown>}
                        dataset={dataset}
                        onChange={(val) => patchCustomProp(prop.id, val)}
                        t={t}
                      />
                    </div>
                  ))}
                </section>
              </div>
            )}

            {/* TAB 2: Hook & Full Script Editor (Item 4) */}
            {activeTab === 'script' && (
              <div className="space-y-6">
                <section className="space-y-2 p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-amber-50/30 dark:bg-amber-950/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                      {t.production.hookSection}
                    </span>
                    <span className="text-[11px] font-mono-tabular text-neutral-500 dark:text-neutral-400">
                      {hookWords} {t.common.words} · ~{hookSeconds} {t.production.secondsShort}{' '}
                      {t.production.spokenEstimate}
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={episode.hook}
                    onChange={(e) => patchEpisode({ hook: e.target.value })}
                    placeholder={t.production.hookPlaceholder}
                    className="w-full px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-sm leading-relaxed text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
                  />
                </section>

                <section className="space-y-2">
                  <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.production.scriptSection}
                  </h3>
                  <BlockEditor
                    blocks={episode.blocks}
                    onChange={(nextBlocks) => patchEpisode({ blocks: nextBlocks })}
                    t={t}
                  />
                </section>
              </div>
            )}

            {/* TAB 3: Historical Timeline, Fact-Checking & Research Sources (Items 5 & 6) */}
            {activeTab === 'research' && (
              <div className="space-y-7">
                {/* 5A. Historical Timeline Beats */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {t.production.timelineSection}
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddTimelineBeat}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.production.addTimelineBeat}</span>
                    </button>
                  </div>

                  {historicalTimeline.length === 0 ? (
                    <div className="py-5 text-center text-xs text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
                      {t.common.emptyTitle}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {historicalTimeline.map((beat) => (
                        <div
                          key={beat.id}
                          className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020] space-y-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={beat.yearLabel}
                              onChange={(e) =>
                                handleUpdateTimelineBeat(beat.id, { yearLabel: e.target.value })
                              }
                              placeholder={t.production.yearOrDate}
                              className="w-28 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-mono-tabular focus:outline-none"
                            />
                            <input
                              type="text"
                              value={beat.event}
                              onChange={(e) =>
                                handleUpdateTimelineBeat(beat.id, { event: e.target.value })
                              }
                              placeholder={t.production.historicalEvent}
                              className="flex-1 min-w-[160px] px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-medium focus:outline-none"
                            />
                            <input
                              type="text"
                              value={beat.location}
                              onChange={(e) =>
                                handleUpdateTimelineBeat(beat.id, { location: e.target.value })
                              }
                              placeholder={t.production.location}
                              className="w-32 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteTimelineBeat(beat.id)}
                              className="p-1 text-neutral-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={beat.notes}
                            onChange={(e) =>
                              handleUpdateTimelineBeat(beat.id, { notes: e.target.value })
                            }
                            placeholder={t.tasks.fields.notes}
                            className="w-full px-2 py-1 rounded border border-neutral-200/80 dark:border-neutral-700/80 bg-white dark:bg-[#242424] text-xs text-neutral-600 dark:text-neutral-300 focus:outline-none"
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 5B. Fact-Checking Notes */}
                <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {t.production.factCheckSection}
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddFactCheck}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.production.addFactCheck}</span>
                    </button>
                  </div>

                  {factCheckNotes.length === 0 ? (
                    <div className="py-5 text-center text-xs text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
                      {t.common.emptyTitle}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {factCheckNotes.map((fc) => (
                        <div
                          key={fc.id}
                          className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020] space-y-2"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={fc.claim}
                              onChange={(e) =>
                                handleUpdateFactCheck(fc.id, { claim: e.target.value })
                              }
                              placeholder={t.production.claimLabel}
                              className="flex-1 min-w-[200px] px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-medium focus:outline-none"
                            />
                            <select
                              value={fc.status}
                              onChange={(e) =>
                                handleUpdateFactCheck(fc.id, {
                                  status: e.target.value as FactCheckStatus,
                                })
                              }
                              className={`px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-medium focus:outline-none ${
                                fc.status === 'verified'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : fc.status === 'disputed'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-rose-700 dark:text-rose-400'
                              }`}
                            >
                              {FACT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {t.production.factStatuses[st]}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => handleDeleteFactCheck(fc.id)}
                              className="p-1 text-neutral-400 hover:text-red-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              type="text"
                              value={fc.sourceRef}
                              onChange={(e) =>
                                handleUpdateFactCheck(fc.id, { sourceRef: e.target.value })
                              }
                              placeholder={t.production.sourceRefLabel}
                              className="px-2 py-1 rounded border border-neutral-200/80 dark:border-neutral-700/80 bg-white dark:bg-[#242424] text-xs focus:outline-none"
                            />
                            <input
                              type="text"
                              value={fc.notes}
                              onChange={(e) =>
                                handleUpdateFactCheck(fc.id, { notes: e.target.value })
                              }
                              placeholder={t.tasks.fields.notes}
                              className="px-2 py-1 rounded border border-neutral-200/80 dark:border-neutral-700/80 bg-white dark:bg-[#242424] text-xs focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 6. Research Sources with Links + Quick Add */}
                <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
                  <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                    {t.episodes.fields.sources} ({linkedSources.length})
                  </h3>

                  <select
                    value={selectedSourceId}
                    onChange={(e) => handleAttachSource(e.target.value)}
                    className="w-full px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-sm text-neutral-800 dark:text-neutral-200 focus:outline-none"
                  >
                    <option value="">{t.episodes.attachSource}</option>
                    {availableSources.map((src) => (
                      <option key={src.id} value={src.id}>
                        {src.title} — {src.author}
                      </option>
                    ))}
                  </select>

                  <form
                    onSubmit={handleQuickAddSource}
                    className="p-3 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/50 dark:bg-[#202020] space-y-2"
                  >
                    <div className="text-[11px] font-medium text-neutral-500">
                      {t.production.quickAddSource}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={quickSrcTitle}
                        onChange={(e) => setQuickSrcTitle(e.target.value)}
                        placeholder={t.production.sourceTitlePlaceholder}
                        className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs focus:outline-none"
                      />
                      <input
                        type="text"
                        value={quickSrcAuthor}
                        onChange={(e) => setQuickSrcAuthor(e.target.value)}
                        placeholder={t.production.sourceAuthorPlaceholder}
                        className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs focus:outline-none"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="url"
                          value={quickSrcUrl}
                          onChange={(e) => setQuickSrcUrl(e.target.value)}
                          placeholder={t.production.sourceUrlPlaceholder}
                          className="flex-1 min-w-0 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-mono-tabular focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium shrink-0"
                        >
                          {t.common.add}
                        </button>
                      </div>
                    </div>
                  </form>

                  {linkedSources.length === 0 ? (
                    <div className="py-6 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
                      {t.episodes.noLinkedSources}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {linkedSources.map((src) => (
                        <div
                          key={src.id}
                          className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#222222] space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                                {src.title}
                              </div>
                              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                                {src.author} · {t.sourceTypes[src.sourceType]} ·{' '}
                                <span className="font-mono-tabular">{src.reliabilityRating}/5</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {src.url && (
                                <a
                                  href={src.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-xs text-amber-800 dark:text-amber-400 hover:underline"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                  <span>{t.editor.openLink}</span>
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDetachSource(src.id)}
                                className="inline-flex items-center gap-1 text-xs text-neutral-500 hover:text-red-600"
                              >
                                <Link2 className="w-3.5 h-3.5" />
                                <span>{t.episodes.detachSource}</span>
                              </button>
                            </div>
                          </div>
                          {src.keyQuotes && (
                            <p className="text-xs text-neutral-600 dark:text-neutral-300 border-s-2 border-amber-600/40 ps-2.5 italic">
                              {src.keyQuotes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 4: Voiceover Info & AI Image Prompt Manager (Items 7 & 8) */}
            {activeTab === 'voicePrompts' && (
              <VoiceAndPromptsTab
                episodeId={episode.id}
                activeChannel={activeChannel}
                episode={episode}
                categoryName={resolveCategoryLabel(episode.era, categories, t.eras, '')}
                promptTemplates={promptTemplates}
                voiceoverInfo={voiceoverInfo}
                voiceoverFiles={voiceoverFiles}
                episodeAssets={episodeAssets}
                t={t}
                onChangeVoiceoverInfo={(next) => patchEpisode({ voiceoverInfo: next })}
                onChangeVoiceoverFiles={(next) => patchEpisode({ voiceoverFiles: next })}
                onSaveAsset={onSaveAsset}
                onDeleteAsset={onDeleteAsset}
                onCreateSceneFromPrompt={(scn) => {
                  patchEpisode({
                    scenes: [...scenes, { ...scn, sceneNumber: scenes.length + 1 }],
                  });
                  onToast(t.common.saved);
                  setActiveTab('scenes');
                }}
                onToast={onToast}
              />
            )}

            {/* TAB 5: Visual Scene Planner (Item 9) */}
            {activeTab === 'scenes' && (
              <ScenePlannerTab
                scenes={scenes}
                promptAssets={promptAssets}
                t={t}
                onChange={(next) => patchEpisode({ scenes: next })}
                onToast={onToast}
              />
            )}

            {/* TAB 6: Thumbnail Concepts, Editing Checklist & Tasks (Items 3 & 10) */}
            {activeTab === 'editThumb' && (
              <div className="space-y-8">
                {/* 3. Thumbnail Concepts */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                      {t.production.thumbnailConceptsSection}
                    </h3>
                    <button
                      type="button"
                      onClick={handleAddThumbnailConcept}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.production.addThumbnailConcept}</span>
                    </button>
                  </div>

                  {thumbnailConcepts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
                      {t.common.emptyTitle}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {thumbnailConcepts.map((tc) => (
                        <div
                          key={tc.id}
                          className={`p-3.5 rounded-lg border space-y-2.5 ${
                            tc.selected
                              ? 'border-amber-500/70 bg-amber-50/30 dark:bg-amber-950/15'
                              : 'border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <input
                              type="text"
                              value={tc.label}
                              onChange={(e) =>
                                handleUpdateThumbnailConcept(tc.id, { label: e.target.value })
                              }
                              placeholder={t.production.conceptLabel}
                              className="flex-1 min-w-0 bg-transparent text-xs font-semibold text-neutral-900 dark:text-neutral-100 focus:outline-none"
                            />
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleSelectPrimaryThumbnail(tc.id)}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium ${
                                  tc.selected
                                    ? 'bg-amber-700 text-white dark:bg-amber-600'
                                    : 'border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                                }`}
                              >
                                {tc.selected && <Check className="w-3 h-3" />}
                                <span>{t.production.primarySelected}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteThumbnailConcept(tc.id)}
                                className="p-1 text-neutral-400 hover:text-red-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={tc.overlayText}
                            onChange={(e) =>
                              handleUpdateThumbnailConcept(tc.id, { overlayText: e.target.value })
                            }
                            placeholder={t.production.overlayText}
                            className="w-full px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-bold tracking-tight focus:outline-none"
                          />

                          <textarea
                            rows={2}
                            value={tc.visualComposition}
                            onChange={(e) =>
                              handleUpdateThumbnailConcept(tc.id, {
                                visualComposition: e.target.value,
                              })
                            }
                            placeholder={t.production.visualComposition}
                            className="w-full px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs focus:outline-none resize-y"
                          />

                          {tc.imageUrl && (
                            <div className="aspect-video rounded overflow-hidden border border-neutral-200 dark:border-neutral-700">
                              <img
                                src={tc.imageUrl}
                                alt={tc.label}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <input
                              ref={(el) => {
                                thumbUploadRefs.current[tc.id] = el;
                              }}
                              type="file"
                              accept="image/*"
                              onChange={(e) => {
                                handleUploadThumbnailImage(tc.id, e.target.files?.[0]);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                            <button
                              type="button"
                              onClick={() => thumbUploadRefs.current[tc.id]?.click()}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-[11px] font-medium shrink-0"
                            >
                              <Upload className="w-3 h-3" />
                              <span>{t.production.thumbnailImage}</span>
                            </button>
                            <input
                              type="text"
                              value={tc.imageUrl?.startsWith('data:') ? '' : tc.imageUrl ?? ''}
                              onChange={(e) =>
                                handleUpdateThumbnailConcept(tc.id, { imageUrl: e.target.value })
                              }
                              placeholder={t.editor.imageUrl}
                              className="flex-1 min-w-0 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-[11px] font-mono-tabular focus:outline-none"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* 10. Editing Checklist */}
                <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                        {t.production.editingChecklistSection}
                      </h3>
                      <p className="text-xs font-mono-tabular text-neutral-500 mt-0.5">
                        {checklistDone} / {editingChecklist.length} ({checklistPct}%)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLoadStandardChecklist}
                      className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      {t.production.loadStandardChecklist}
                    </button>
                  </div>

                  {editingChecklist.length > 0 && (
                    <div className="h-1.5 w-full rounded-full bg-neutral-200 dark:bg-neutral-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all"
                        style={{ width: `${checklistPct}%` }}
                      />
                    </div>
                  )}

                  <form onSubmit={handleAddChecklistItem} className="flex flex-wrap items-center gap-2">
                    <select
                      value={newCheckCategory}
                      onChange={(e) =>
                        setNewCheckCategory(e.target.value as EditingChecklistCategory)
                      }
                      className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs focus:outline-none"
                    >
                      {CHECKLIST_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {t.production.checklistCategories[cat]}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newCheckLabel}
                      onChange={(e) => setNewCheckLabel(e.target.value)}
                      placeholder={t.production.addChecklistItem}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.common.add}</span>
                    </button>
                  </form>

                  {editingChecklist.length > 0 && (
                    <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
                      {editingChecklist.map((item) => (
                        <div key={item.id} className="flex items-center gap-3 p-2.5 text-xs">
                          <button
                            type="button"
                            onClick={() => handleToggleChecklistItem(item.id)}
                            className="text-neutral-400 hover:text-amber-700 shrink-0"
                          >
                            {item.done ? (
                              <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Square className="w-4 h-4" />
                            )}
                          </button>
                          <span
                            className={`flex-1 ${
                              item.done
                                ? 'line-through text-neutral-400'
                                : 'text-neutral-800 dark:text-neutral-200'
                            }`}
                          >
                            {item.label}
                          </span>
                          <span className="text-[11px] text-neutral-400 whitespace-nowrap">
                            {t.production.checklistCategories[item.category]}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteChecklistItem(item.id)}
                            className="text-neutral-400 hover:text-red-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Linked Episode Tasks */}
                <section className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
                  <h3 className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    {t.nav.tasks} ({episodeTasks.length})
                  </h3>
                  <form onSubmit={handleAddQuickTask} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder={t.episodes.addEpisodeTask}
                      className="flex-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.tasks.addTask}</span>
                    </button>
                  </form>

                  {episodeTasks.length > 0 && (
                    <div className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] border border-neutral-200 dark:border-[#2e2e2e] rounded-lg">
                      {episodeTasks.map((task) => {
                        const done = task.status === 'done';
                        return (
                          <div key={task.id} className="flex items-center gap-3 p-2.5 text-xs">
                            <button
                              type="button"
                              onClick={() => onToggleTask(task)}
                              className="text-neutral-400 hover:text-amber-700 shrink-0"
                            >
                              {done ? (
                                <CheckSquare className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                              ) : (
                                <Square className="w-4 h-4" />
                              )}
                            </button>
                            <span
                              className={`flex-1 ${
                                done
                                  ? 'line-through text-neutral-400'
                                  : 'text-neutral-800 dark:text-neutral-200'
                              }`}
                            >
                              {task.title}
                            </span>
                            <span className="text-[11px] text-neutral-400">
                              {t.taskPriorities[task.priority]}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            )}

            {/* TAB 7: SEO, Metadata, Chapters, Tags, Playlist & Publishing Schedule (Item 11) */}
            {activeTab === 'seo' && (
              <SeoTab
                seo={seo}
                targetDate={episode.targetDate}
                youtubeUrl={episode.youtubeUrl}
                blocks={episode.blocks}
                scenes={scenes}
                t={t}
                onChangeSeo={(nextSeo) => patchEpisode({ seo: nextSeo })}
                onChangeScheduleAndUrl={(patch) => patchEpisode(patch)}
                onToast={onToast}
              />
            )}

            {/* TAB 8: Post-Publication Analytics (Item 12) */}
            {activeTab === 'analytics' && (
              <PostAnalyticsTab
                episodeId={episode.id}
                snapshots={episodeSnapshots}
                postPublishNotes={episode.postPublishNotes ?? ''}
                currency={currency}
                t={t}
                onChangePostPublishNotes={(val) => patchEpisode({ postPublishNotes: val })}
                onSaveSnapshot={onSaveSnapshot}
                onDeleteSnapshot={onDeleteSnapshot}
              />
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          setConfirmDelete(false);
          onDelete(episode.id);
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
};
