import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  FileAudio,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  AssetStatus,
  Channel,
  Episode,
  FileAttachment,
  ProductionAsset,
  PromptTemplate,
  VideoScene,
  VoiceoverInfo,
  VoiceoverStatus,
} from '../../../types/workspace';
import type { Translations } from '../../../i18n/translations';
import { createId } from '../../../db/database';
import { renderPromptTemplate } from '../../../utils/promptTemplateHelpers';

interface VoiceAndPromptsTabProps {
  episodeId: string;
  activeChannel?: Channel | null;
  episode?: Episode | null;
  categoryName?: string;
  promptTemplates?: PromptTemplate[];
  voiceoverInfo: VoiceoverInfo;
  voiceoverFiles: FileAttachment[];
  episodeAssets: ProductionAsset[];
  t: Translations;
  onChangeVoiceoverInfo: (next: VoiceoverInfo) => void;
  onChangeVoiceoverFiles: (next: FileAttachment[]) => void;
  onSaveAsset: (asset: ProductionAsset) => void;
  onDeleteAsset: (id: string) => void;
  onCreateSceneFromPrompt: (scene: VideoScene) => void;
  onToast: (msg: string) => void;
}

const VO_STATUSES: VoiceoverStatus[] = ['not_started', 'recording', 'recorded', 'mastered'];
const ASSET_STATUSES: AssetStatus[] = ['needed', 'draft', 'ready', 'approved'];

export const VoiceAndPromptsTab: React.FC<VoiceAndPromptsTabProps> = ({
  episodeId,
  activeChannel = null,
  episode = null,
  categoryName = '',
  promptTemplates = [],
  voiceoverInfo,
  voiceoverFiles,
  episodeAssets,
  t,
  onChangeVoiceoverInfo,
  onChangeVoiceoverFiles,
  onSaveAsset,
  onDeleteAsset,
  onCreateSceneFromPrompt,
  onToast,
}) => {
  const audioInputRef = useRef<HTMLInputElement>(null);
  const [audioName, setAudioName] = useState('');
  const [audioUrl, setAudioUrl] = useState('');

  const [newPromptTitle, setNewPromptTitle] = useState('');
  const [newPromptText, setNewPromptText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const patchVo = (patch: Partial<VoiceoverInfo>) => {
    onChangeVoiceoverInfo({ ...voiceoverInfo, ...patch });
  };

  const handleUploadAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const attachment: FileAttachment = {
          id: createId('aud'),
          name: file.name,
          url: reader.result,
          sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        };
        onChangeVoiceoverFiles([...voiceoverFiles, attachment]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAttachAudioUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const url = audioUrl.trim();
    if (!url) return;
    onChangeVoiceoverFiles([
      ...voiceoverFiles,
      {
        id: createId('aud'),
        name: audioName.trim() || url.split('/').pop() || 'voiceover-audio',
        url,
      },
    ]);
    setAudioName('');
    setAudioUrl('');
  };

  const handleCreatePrompt = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromptTitle.trim() && !newPromptText.trim()) return;
    const now = Date.now();
    onSaveAsset({
      id: createId('ast'),
      title: newPromptTitle.trim() || t.common.untitled,
      assetType: 'ai_prompt',
      status: 'ready',
      episodeId,
      promptText: newPromptText.trim(),
      fileRef: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
    setNewPromptTitle('');
    setNewPromptText('');
    onToast(t.common.saved);
  };

  const handleCopy = async (id: string, text: string) => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1400);
  };

  const aiPrompts = episodeAssets.filter(
    (a) => a.assetType === 'ai_prompt' || a.assetType === 'generated_image'
  );
  const linkedVoiceAssets = episodeAssets.filter(
    (a) => a.assetType === 'voiceover' || a.assetType === 'music'
  );

  return (
    <div className="space-y-8">
      {/* Section 7: Voiceover Info & Audio File Attachments */}
      <section className="space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t.production.voiceoverSection}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020]">
          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-neutral-500">{t.production.narrator}</span>
            <input
              type="text"
              value={voiceoverInfo.narrator}
              onChange={(e) => patchVo({ narrator: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-neutral-500">{t.production.voStatus}</span>
            <select
              value={voiceoverInfo.status}
              onChange={(e) => patchVo({ status: e.target.value as VoiceoverStatus })}
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            >
              {VO_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {t.production.voStatuses[st]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-neutral-500">
              {t.production.recordingDate}
            </span>
            <input
              type="date"
              value={voiceoverInfo.recordingDate}
              onChange={(e) => patchVo({ recordingDate: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-2">
            <span className="text-[11px] font-medium text-neutral-500">{t.production.micSetup}</span>
            <input
              type="text"
              value={voiceoverInfo.micSetup}
              onChange={(e) => patchVo({ micSetup: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-[11px] font-medium text-neutral-500">
              {t.production.durationEstimate}
            </span>
            <input
              type="text"
              value={voiceoverInfo.durationEstimate}
              onChange={(e) => patchVo({ durationEstimate: e.target.value })}
              placeholder="24:00"
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1 sm:col-span-3">
            <span className="text-[11px] font-medium text-neutral-500">
              {t.production.toneAndPacing}
            </span>
            <textarea
              rows={2}
              value={voiceoverInfo.toneAndPacing}
              onChange={(e) => patchVo({ toneAndPacing: e.target.value })}
              className="px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
            />
          </label>
        </div>

        {/* Audio File Attachments */}
        <div className="space-y-3 p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
              {t.production.audioAttachments}
            </span>
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleUploadAudio}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => audioInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-800"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t.production.uploadAudio}</span>
            </button>
          </div>

          <form onSubmit={handleAttachAudioUrl} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={audioName}
              onChange={(e) => setAudioName(e.target.value)}
              placeholder={t.notion.fileNamePlaceholder}
              className="sm:w-44 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs focus:outline-none"
            />
            <input
              type="url"
              value={audioUrl}
              onChange={(e) => setAudioUrl(e.target.value)}
              placeholder={t.production.sourceUrlPlaceholder}
              className="flex-1 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular focus:outline-none"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium whitespace-nowrap"
            >
              {t.production.addAudioUrl}
            </button>
          </form>

          {voiceoverFiles.length === 0 && linkedVoiceAssets.length === 0 ? (
            <p className="text-xs text-neutral-400">{t.notion.noFiles}</p>
          ) : (
            <div className="space-y-2">
              {voiceoverFiles.map((file) => (
                <div
                  key={file.id}
                  className="p-2.5 rounded-md border border-neutral-200/80 dark:border-[#303030] bg-neutral-50/50 dark:bg-[#242424] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      <FileAudio className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                      <span className="truncate">{file.name}</span>
                      {file.sizeLabel && (
                        <span className="font-mono-tabular text-neutral-400">{file.sizeLabel}</span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onChangeVoiceoverFiles(voiceoverFiles.filter((f) => f.id !== file.id))
                      }
                      className="text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <audio controls src={file.url} className="w-full h-8" />
                </div>
              ))}
              {linkedVoiceAssets.map((ast) => (
                <div
                  key={ast.id}
                  className="flex items-center justify-between gap-2 p-2.5 rounded-md border border-neutral-200/80 dark:border-[#303030] text-xs"
                >
                  <span className="truncate font-medium text-neutral-800 dark:text-neutral-200">
                    {ast.title} · {t.assetTypes[ast.assetType]} · {t.assetStatuses[ast.status]}
                  </span>
                  <span className="font-mono-tabular text-neutral-400 truncate max-w-[180px]">
                    {ast.fileRef}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 8: AI Image Generation Prompt Manager */}
      <section className="space-y-4 pt-2 border-t border-neutral-200 dark:border-[#2c2c2c]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-700 dark:text-amber-400" />
            <span>{t.production.aiPromptManager}</span>
          </h3>
          <span className="text-xs font-mono-tabular text-neutral-500">
            {aiPrompts.length}
          </span>
        </div>

        <form
          onSubmit={handleCreatePrompt}
          className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/50 dark:bg-[#202020] space-y-2.5"
        >
          {promptTemplates.length > 0 && (
            <select
              value=""
              onChange={(e) => {
                const tpl = promptTemplates.find((x) => x.id === e.target.value);
                if (!tpl) return;
                setNewPromptTitle((prev) => prev || tpl.name);
                setNewPromptText(
                  renderPromptTemplate(tpl.template, {
                    channel: activeChannel,
                    episode,
                    categoryName,
                  })
                );
              }}
              className="w-full px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
            >
              <option value="">{t.promptTemplates.insertTemplate}...</option>
              {promptTemplates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {tpl.name} ({tpl.channelId ? t.promptTemplates.scopeChannel : t.promptTemplates.scopeGeneral})
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            value={newPromptTitle}
            onChange={(e) => setNewPromptTitle(e.target.value)}
            placeholder={t.production.promptTitlePlaceholder}
            className="w-full px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
          <textarea
            rows={2}
            value={newPromptText}
            onChange={(e) => setNewPromptText(e.target.value)}
            placeholder={t.production.promptTextPlaceholder}
            className="w-full px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] text-xs font-mono-tabular text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.production.addPrompt}</span>
            </button>
          </div>
        </form>

        {aiPrompts.length === 0 ? (
          <div className="py-6 text-center text-xs text-neutral-400 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
            {t.assets.emptyState}
          </div>
        ) : (
          <div className="space-y-2.5">
            {aiPrompts.map((ast) => (
              <div
                key={ast.id}
                className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#222222] space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <input
                    type="text"
                    value={ast.title}
                    onChange={(e) =>
                      onSaveAsset({ ...ast, title: e.target.value, updatedAt: Date.now() })
                    }
                    className="flex-1 min-w-[180px] bg-transparent text-sm font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={ast.status}
                      onChange={(e) =>
                        onSaveAsset({
                          ...ast,
                          status: e.target.value as AssetStatus,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#262626] text-[11px] focus:outline-none"
                    >
                      {ASSET_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {t.assetStatuses[st]}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => handleCopy(ast.id, ast.promptText)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      {copiedId === ast.id ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === ast.id ? t.common.copied : t.common.copy}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onCreateSceneFromPrompt({
                          id: createId('scn'),
                          sceneNumber: 0, // caller renumbers
                          timestamp: '',
                          narration: ast.title,
                          imagePrompt: ast.promptText,
                          status: 'prompt_ready',
                        });
                      }}
                      className="px-2 py-1 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium whitespace-nowrap"
                    >
                      {t.production.sendToScene}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteAsset(ast.id)}
                      className="p-1 text-neutral-400 hover:text-red-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={ast.promptText}
                  onChange={(e) =>
                    onSaveAsset({ ...ast, promptText: e.target.value, updatedAt: Date.now() })
                  }
                  className="w-full px-2.5 py-1.5 rounded border border-neutral-200/80 dark:border-neutral-700/80 bg-neutral-50/70 dark:bg-[#1b1b1b] text-xs font-mono-tabular text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
                />
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
