import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Image as ImageIcon,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  FileAttachment,
  ProductionAsset,
  SceneStatus,
  VideoScene,
} from '../../../types/workspace';
import type { Translations } from '../../../i18n/translations';
import { createId } from '../../../db/database';

interface ScenePlannerTabProps {
  scenes: VideoScene[];
  promptAssets: ProductionAsset[];
  t: Translations;
  onChange: (next: VideoScene[]) => void;
  onToast: (msg: string) => void;
}

const SCENE_STATUSES: SceneStatus[] = [
  'planned',
  'prompt_ready',
  'generated',
  'approved',
  'on_timeline',
];

export const ScenePlannerTab: React.FC<ScenePlannerTabProps> = ({
  scenes,
  promptAssets,
  t,
  onChange,
  onToast,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const renumber = (list: VideoScene[]): VideoScene[] =>
    list.map((s, idx) => ({ ...s, sceneNumber: idx + 1 }));

  const handleAddScene = () => {
    const next: VideoScene = {
      id: createId('scn'),
      sceneNumber: scenes.length + 1,
      timestamp: '',
      narration: '',
      imagePrompt: '',
      status: 'planned',
      notes: '',
    };
    onChange([...scenes, next]);
  };

  const updateScene = (id: string, patch: Partial<VideoScene>) => {
    onChange(scenes.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const moveScene = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= scenes.length) return;
    const copy = [...scenes];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(renumber(copy));
  };

  const duplicateScene = (scene: VideoScene) => {
    const idx = scenes.findIndex((s) => s.id === scene.id);
    const clone: VideoScene = {
      ...scene,
      id: createId('scn'),
    };
    const copy = [...scenes];
    copy.splice(idx + 1, 0, clone);
    onChange(renumber(copy));
    onToast(t.notion.duplicated);
  };

  const deleteScene = (id: string) => {
    onChange(renumber(scenes.filter((s) => s.id !== id)));
  };

  const handleUploadImage = (sceneId: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const attachment: FileAttachment = {
          id: createId('img'),
          name: file.name,
          url: reader.result,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        };
        updateScene(sceneId, {
          imageFile: attachment,
          status:
            scenes.find((s) => s.id === sceneId)?.status === 'planned' ||
            scenes.find((s) => s.id === sceneId)?.status === 'prompt_ready'
              ? 'generated'
              : scenes.find((s) => s.id === sceneId)?.status ?? 'generated',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCopyPrompt = async (id: string, text: string) => {
    if (!text.trim()) return;
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const sceneStatusClass = (st: SceneStatus) => {
    switch (st) {
      case 'on_timeline':
      case 'approved':
        return 'text-emerald-700 dark:text-emerald-400';
      case 'generated':
        return 'text-sky-700 dark:text-sky-400';
      case 'prompt_ready':
        return 'text-amber-700 dark:text-amber-400';
      default:
        return 'text-neutral-600 dark:text-neutral-400';
    }
  };

  const doneCount = scenes.filter(
    (s) => s.status === 'approved' || s.status === 'on_timeline'
  ).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {t.production.scenePlannerSection}
          </h3>
          <p className="text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 mt-0.5">
            {doneCount} / {scenes.length} {t.production.sceneStatuses.approved}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddScene}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.production.addScene}</span>
        </button>
      </div>

      {scenes.length === 0 ? (
        <div className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg space-y-3">
          <div>{t.common.emptyTitle}</div>
          <button
            type="button"
            onClick={handleAddScene}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.production.addScene}</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {scenes.map((scene, idx) => (
            <div
              key={scene.id}
              className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020] p-4 space-y-3"
            >
              {/* Scene Header Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-neutral-200/70 dark:border-[#2c2c2c]">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-mono-tabular font-semibold text-neutral-900 dark:text-neutral-100">
                    {t.production.sceneNumber} {String(scene.sceneNumber).padStart(2, '0')}
                  </span>

                  <input
                    type="text"
                    value={scene.timestamp}
                    onChange={(e) => updateScene(scene.id, { timestamp: e.target.value })}
                    placeholder="00:00"
                    aria-label={t.production.timestamp}
                    className="w-20 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#262626] text-xs font-mono-tabular text-neutral-800 dark:text-neutral-100 focus:outline-none"
                  />

                  <select
                    value={scene.status}
                    onChange={(e) =>
                      updateScene(scene.id, { status: e.target.value as SceneStatus })
                    }
                    aria-label={t.production.sceneStatus}
                    className={`px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#262626] text-xs font-medium focus:outline-none ${sceneStatusClass(
                      scene.status
                    )}`}
                  >
                    {SCENE_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {t.production.sceneStatuses[st]}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveScene(idx, -1)}
                    disabled={idx === 0}
                    title={t.editor.moveUp}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 disabled:opacity-30"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveScene(idx, 1)}
                    disabled={idx === scenes.length - 1}
                    title={t.editor.moveDown}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 disabled:opacity-30"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateScene(scene)}
                    title={t.common.duplicate}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteScene(scene.id)}
                    title={t.common.delete}
                    className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Scene Body Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-7 space-y-3">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.production.narration}
                    </span>
                    <textarea
                      rows={2}
                      value={scene.narration}
                      onChange={(e) => updateScene(scene.id, { narration: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs leading-relaxed text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
                    />
                  </label>

                  <div className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                        {t.production.imagePrompt}
                      </span>
                      <div className="flex items-center gap-2">
                        {promptAssets.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => {
                              const found = promptAssets.find((p) => p.id === e.target.value);
                              if (found) {
                                updateScene(scene.id, {
                                  imagePrompt: found.promptText || found.title,
                                  status:
                                    scene.status === 'planned' ? 'prompt_ready' : scene.status,
                                });
                              }
                            }}
                            className="px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#262626] text-[11px] text-neutral-600 dark:text-neutral-300 focus:outline-none max-w-[180px]"
                          >
                            <option value="">{t.production.importPromptFromManager}...</option>
                            {promptAssets.map((pa) => (
                              <option key={pa.id} value={pa.id}>
                                {pa.title || t.common.untitled}
                              </option>
                            ))}
                          </select>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(scene.id, scene.imagePrompt)}
                          className="inline-flex items-center gap-1 text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100"
                        >
                          {copiedId === scene.id ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedId === scene.id ? t.common.copied : t.common.copy}</span>
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={3}
                      value={scene.imagePrompt}
                      onChange={(e) => updateScene(scene.id, { imagePrompt: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs font-mono-tabular leading-relaxed text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
                    />
                  </div>
                </div>

                {/* Image File Upload + Preview */}
                <div className="md:col-span-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                      {t.production.imageFile}
                    </span>
                    <input
                      ref={(el) => {
                        fileInputRefs.current[scene.id] = el;
                      }}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        handleUploadImage(scene.id, e.target.files?.[0]);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRefs.current[scene.id]?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#262626] text-[11px] font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
                    >
                      <Upload className="w-3 h-3" />
                      <span>{t.production.uploadSceneImage}</span>
                    </button>
                  </div>

                  {scene.imageFile?.url ? (
                    <div className="rounded-md overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
                      <div className="aspect-video w-full overflow-hidden">
                        <img
                          src={scene.imageFile.url}
                          alt={scene.imageFile.name || `Scene ${scene.sceneNumber}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 text-[11px] bg-white dark:bg-[#242424] border-t border-neutral-200 dark:border-neutral-700">
                        <span className="truncate text-neutral-600 dark:text-neutral-300">
                          {scene.imageFile.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateScene(scene.id, { imageFile: undefined })}
                          className="text-neutral-400 hover:text-red-600 shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="aspect-video rounded-md border border-dashed border-neutral-200 dark:border-neutral-700 bg-white/70 dark:bg-[#242424] flex flex-col items-center justify-center gap-1.5 text-neutral-400 p-3">
                      <ImageIcon className="w-5 h-5" />
                      <span className="text-[11px] text-center">{t.notion.noFiles}</span>
                    </div>
                  )}

                  <input
                    type="text"
                    value={scene.imageFile?.url?.startsWith('data:') ? '' : scene.imageFile?.url ?? ''}
                    onChange={(e) => {
                      const url = e.target.value;
                      if (!url) {
                        updateScene(scene.id, { imageFile: undefined });
                      } else {
                        updateScene(scene.id, {
                          imageFile: {
                            id: scene.imageFile?.id || createId('img'),
                            name: url.split('/').pop() || 'scene-image',
                            url,
                          },
                        });
                      }
                    }}
                    placeholder={t.editor.imageUrl}
                    className="w-full px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-[11px] font-mono-tabular text-neutral-700 dark:text-neutral-300 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
