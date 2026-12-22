import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AnalyticsSnapshot,
  ChannelCurrency,
  DocBlock,
  PublishVisibility,
  SeoChapter,
  SnapshotWindow,
  VideoScene,
  VideoSeoMetadata,
} from '../../../types/workspace';
import type { Translations } from '../../../i18n/translations';
import { createId } from '../../../db/database';

interface SeoTabProps {
  seo: VideoSeoMetadata;
  targetDate: string;
  youtubeUrl: string;
  blocks: DocBlock[];
  scenes: VideoScene[];
  t: Translations;
  onChangeSeo: (next: VideoSeoMetadata) => void;
  onChangeScheduleAndUrl: (patch: { targetDate?: string; youtubeUrl?: string }) => void;
  onToast: (msg: string) => void;
}

const VISIBILITIES: PublishVisibility[] = ['scheduled', 'public', 'unlisted', 'private'];

export const SeoTab: React.FC<SeoTabProps> = ({
  seo,
  targetDate,
  youtubeUrl,
  blocks,
  scenes,
  t,
  onChangeSeo,
  onChangeScheduleAndUrl,
  onToast,
}) => {
  const [tagInput, setTagInput] = useState('');
  const [copiedKey, setCopiedKey] = useState<'chapters' | 'tags' | null>(null);

  const patchSeo = (patch: Partial<VideoSeoMetadata>) => {
    onChangeSeo({ ...seo, ...patch });
  };

  const handleAddChapter = () => {
    const next: SeoChapter = {
      id: createId('ch'),
      timestamp: seo.chapters.length === 0 ? '00:00' : '',
      title: '',
    };
    patchSeo({ chapters: [...seo.chapters, next] });
  };

  const handleSyncChapters = () => {
    const imported: SeoChapter[] = [];
    const seen = new Set<string>();

    for (const blk of blocks) {
      if (blk.type === 'timestamp' && blk.meta && blk.content) {
        const key = `${blk.meta}-${blk.content}`;
        if (!seen.has(key)) {
          seen.add(key);
          imported.push({ id: createId('ch'), timestamp: blk.meta, title: blk.content });
        }
      }
    }
    for (const scn of scenes) {
      if (scn.timestamp) {
        const title = scn.narration.slice(0, 60).trim() || `Scene ${scn.sceneNumber}`;
        const key = `${scn.timestamp}-${title}`;
        if (!seen.has(key)) {
          seen.add(key);
          imported.push({ id: createId('ch'), timestamp: scn.timestamp, title });
        }
      }
    }

    if (imported.length === 0) return;
    patchSeo({ chapters: imported });
    onToast(t.common.saved);
  };

  const handleCopyChapters = async () => {
    const text = seo.chapters
      .filter((c) => c.timestamp || c.title)
      .map((c) => `${c.timestamp || '00:00'} ${c.title}`)
      .join('\n');
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopiedKey('chapters');
    setTimeout(() => setCopiedKey(null), 1400);
  };

  const handleAddTag = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const parts = tagInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (!parts.length) return;
      const merged = Array.from(new Set([...seo.tags, ...parts]));
      patchSeo({ tags: merged });
      setTagInput('');
    }
  };

  const handleCopyTags = async () => {
    if (!seo.tags.length) return;
    await navigator.clipboard.writeText(seo.tags.join(', '));
    setCopiedKey('tags');
    setTimeout(() => setCopiedKey(null), 1400);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t.production.seoSection}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500">{t.production.seoTitle}</span>
              <span className="text-[11px] font-mono-tabular text-neutral-400">
                {seo.seoTitle.length} {t.production.chars}
              </span>
            </div>
            <input
              type="text"
              value={seo.seoTitle}
              onChange={(e) => patchSeo({ seoTitle: e.target.value })}
              className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-sm text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">{t.production.playlist}</span>
            <input
              type="text"
              value={seo.playlist}
              onChange={(e) => patchSeo({ playlist: e.target.value })}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">{t.production.visibility}</span>
            <select
              value={seo.visibility}
              onChange={(e) => patchSeo({ visibility: e.target.value as PublishVisibility })}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            >
              {VISIBILITIES.map((v) => (
                <option key={v} value={v}>
                  {t.production.visibilities[v]}
                </option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">
              {t.episodes.fields.targetDate}
            </span>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => onChangeScheduleAndUrl({ targetDate: e.target.value })}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">{t.production.publishTime}</span>
            <input
              type="time"
              value={seo.publishTime}
              onChange={(e) => patchSeo({ publishTime: e.target.value })}
              className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </label>

          <div className="sm:col-span-2 flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">
              {t.episodes.fields.youtubeUrl}
            </span>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={youtubeUrl}
                onChange={(e) => onChangeScheduleAndUrl({ youtubeUrl: e.target.value })}
                placeholder="https://youtube.com/watch?v=..."
                className="flex-1 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
              {youtubeUrl && (
                <a
                  href={youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </div>

          <label className="sm:col-span-2 flex flex-col gap-1">
            <span className="text-xs font-medium text-neutral-500">{t.production.description}</span>
            <textarea
              rows={5}
              value={seo.description}
              onChange={(e) => patchSeo({ description: e.target.value })}
              className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-xs leading-relaxed text-neutral-900 dark:text-neutral-100 focus:outline-none resize-y"
            />
          </label>
        </div>
      </div>

      {/* Chapters */}
      <div className="space-y-3 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            {t.production.chaptersSection}
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleSyncChapters}
              className="px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {t.production.syncChaptersFromScript}
            </button>
            <button
              type="button"
              onClick={handleCopyChapters}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              {copiedKey === 'chapters' ? (
                <Check className="w-3 h-3 text-emerald-600" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
              <span>
                {copiedKey === 'chapters' ? t.common.copied : t.production.copyChapters}
              </span>
            </button>
            <button
              type="button"
              onClick={handleAddChapter}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-[11px] font-medium"
            >
              <Plus className="w-3 h-3" />
              <span>{t.production.addChapter}</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {seo.chapters.map((ch) => (
            <div key={ch.id} className="flex items-center gap-2">
              <input
                type="text"
                value={ch.timestamp}
                onChange={(e) =>
                  patchSeo({
                    chapters: seo.chapters.map((item) =>
                      item.id === ch.id ? { ...item, timestamp: e.target.value } : item
                    ),
                  })
                }
                placeholder="00:00"
                className="w-24 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs font-mono-tabular focus:outline-none"
              />
              <input
                type="text"
                value={ch.title}
                onChange={(e) =>
                  patchSeo({
                    chapters: seo.chapters.map((item) =>
                      item.id === ch.id ? { ...item, title: e.target.value } : item
                    ),
                  })
                }
                className="flex-1 px-2.5 py-1.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  patchSeo({ chapters: seo.chapters.filter((item) => item.id !== ch.id) })
                }
                className="p-1.5 text-neutral-400 hover:text-red-600"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Tags */}
      <div className="space-y-2.5 pt-4 border-t border-neutral-200 dark:border-[#2c2c2c]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
            {t.production.tagsSection} ({seo.tags.length})
          </span>
          <button
            type="button"
            onClick={handleCopyTags}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          >
            {copiedKey === 'tags' ? (
              <Check className="w-3 h-3 text-emerald-600" />
            ) : (
              <Copy className="w-3 h-3" />
            )}
            <span>{copiedKey === 'tags' ? t.common.copied : t.production.copyTags}</span>
          </button>
        </div>

        <input
          type="text"
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
          onKeyDown={handleAddTag}
          placeholder={t.production.addTagPlaceholder}
          className="w-full px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#242424] text-xs focus:outline-none"
        />

        {seo.tags.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-neutral-700 dark:text-neutral-300 pt-1">
            {seo.tags.map((tag) => (
              <span key={tag} className="inline-flex items-center gap-1">
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => patchSeo({ tags: seo.tags.filter((x) => x !== tag) })}
                  className="text-neutral-400 hover:text-red-600"
                  aria-label={t.common.delete}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

interface PostAnalyticsTabProps {
  episodeId: string;
  snapshots: AnalyticsSnapshot[];
  postPublishNotes: string;
  currency?: ChannelCurrency;
  t: Translations;
  onChangePostPublishNotes: (val: string) => void;
  onSaveSnapshot: (snap: AnalyticsSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
}

const WINDOWS: SnapshotWindow[] = ['24h', '7d', '28d'];

export const PostAnalyticsTab: React.FC<PostAnalyticsTabProps> = ({
  episodeId,
  snapshots,
  postPublishNotes,
  currency = 'USD',
  t,
  onChangePostPublishNotes,
  onSaveSnapshot,
  onDeleteSnapshot,
}) => {
  const handleAddSnapshot = (win: SnapshotWindow) => {
    const now = Date.now();
    onSaveSnapshot({
      id: createId('anl'),
      episodeId,
      window: win,
      recordedDate: new Date().toISOString().slice(0, 10),
      views: 0,
      watchHours: 0,
      impressions: 0,
      ctrPercent: 0,
      avgViewDuration: '08:30',
      retentionPercent: 0,
      estimatedRevenue: 0,
      likes: 0,
      subscribersGained: 0,
      dataSource: 'manual',
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          {t.episodes.tabs.analytics}
        </h3>
        <div className="flex flex-wrap items-center gap-1.5">
          {WINDOWS.map((win) => (
            <button
              key={win}
              type="button"
              onClick={() => handleAddSnapshot(win)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              <Plus className="w-3 h-3" />
              <span>{t.snapshotWindows[win]}</span>
            </button>
          ))}
        </div>
      </div>

      {snapshots.length === 0 ? (
        <div className="py-8 text-center text-sm text-neutral-500 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-lg">
          {t.analytics.emptyState}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {snapshots.map((snap) => {
            const srcKind = snap.dataSource === 'external_api' ? 'external_api' : 'manual';
            return (
              <div
                key={snap.id}
                className="p-4 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/40 dark:bg-[#202020] space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-amber-800 dark:text-amber-400">
                      {t.snapshotWindows[snap.window]}
                    </span>
                    <span className="text-neutral-400">·</span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          srcKind === 'external_api'
                            ? 'bg-sky-600 dark:bg-sky-400'
                            : 'bg-amber-600 dark:bg-amber-400'
                        }`}
                      />
                      {t.analytics.dataSources[srcKind]}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteSnapshot(snap.id)}
                    className="text-neutral-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <label className="flex flex-col gap-1 col-span-2">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.recordedDate}
                    </span>
                    <input
                      type="date"
                      value={snap.recordedDate}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          recordedDate: e.target.value,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">{t.analytics.fields.views}</span>
                    <input
                      type="number"
                      min={0}
                      value={snap.views}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          views: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.watchHours}
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      value={snap.watchHours ?? 0}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          watchHours: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.impressions}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={snap.impressions ?? 0}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          impressions: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">{t.analytics.fields.ctr}</span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={snap.ctrPercent}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          ctrPercent: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.avgDuration}
                    </span>
                    <input
                      type="text"
                      value={snap.avgViewDuration}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          avgViewDuration: e.target.value,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.retention}
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      min={0}
                      max={100}
                      value={snap.retentionPercent}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          retentionPercent: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.subsGained}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={snap.subscribersGained}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          subscribersGained: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] text-neutral-500">
                      {t.analytics.fields.revenue} ({currency})
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min={0}
                      value={snap.estimatedRevenue ?? 0}
                      onChange={(e) =>
                        onSaveSnapshot({
                          ...snap,
                          estimatedRevenue: Number(e.target.value) || 0,
                          updatedAt: Date.now(),
                        })
                      }
                      className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#252525] font-mono-tabular focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <label className="flex flex-col gap-1.5 pt-2 border-t border-neutral-200 dark:border-[#2c2c2c]">
        <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
          {t.production.postPublishNotes}
        </span>
        <textarea
          rows={4}
          value={postPublishNotes}
          onChange={(e) => onChangePostPublishNotes(e.target.value)}
          className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50/70 dark:bg-[#222222] text-sm text-neutral-800 dark:text-neutral-200 focus:outline-none resize-y"
        />
      </label>
    </div>
  );
};
