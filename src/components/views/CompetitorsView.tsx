import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  ExternalLink,
  Lightbulb,
  Trash2,
  X,
} from 'lucide-react';
import type { CompetitorChannel, CompetitorVideo } from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import { exportDatabaseAsCSV } from '../../utils/exportImport';
import { ConfirmDialog } from '../common/ConfirmDialog';

interface CompetitorsViewProps {
  channels: CompetitorChannel[];
  videos: CompetitorVideo[];
  t: Translations;
  onSaveChannel: (channel: CompetitorChannel) => void;
  onDeleteChannel: (id: string) => void;
  onSaveVideo: (video: CompetitorVideo) => void;
  onDeleteVideo: (id: string) => void;
  onTurnTopicIntoIdea: (video: CompetitorVideo) => void;
  onToast: (msg: string) => void;
}

export const CompetitorsView: React.FC<CompetitorsViewProps> = ({
  channels,
  videos,
  t,
  onSaveChannel,
  onDeleteChannel,
  onSaveVideo,
  onDeleteVideo,
  onTurnTopicIntoIdea,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<'channels' | 'videos'>('channels');
  const [search, setSearch] = useState('');
  const [editingChannelId, setEditingChannelId] = useState<string | null>(null);
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'channel' | 'video';
    id: string;
  } | null>(null);

  const activeChannel = useMemo(
    () => channels.find((c) => c.id === editingChannelId) ?? null,
    [channels, editingChannelId]
  );

  const activeVideo = useMemo(
    () => videos.find((v) => v.id === editingVideoId) ?? null,
    [videos, editingVideoId]
  );

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...channels]
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.coreTopics.toLowerCase().includes(q) ||
          c.notes.toLowerCase().includes(q)
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [channels, search]);

  const filteredVideos = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...videos]
      .filter(
        (v) =>
          !q ||
          v.title.toLowerCase().includes(q) ||
          v.topic.toLowerCase().includes(q) ||
          v.takeaways.toLowerCase().includes(q)
      )
      .sort((a, b) => b.views - a.views);
  }, [videos, search]);

  const handleAddChannel = () => {
    const now = Date.now();
    const ch: CompetitorChannel = {
      id: createId('cmp'),
      name: '',
      url: '',
      subscribers: '',
      publishingFrequency: '',
      coreTopics: '',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    onSaveChannel(ch);
    setActiveTab('channels');
    setEditingChannelId(ch.id);
  };

  const handleAddVideo = () => {
    const now = Date.now();
    const vid: CompetitorVideo = {
      id: createId('cmv'),
      channelId: channels[0]?.id ?? '',
      title: '',
      topic: '',
      views: 0,
      publishedDate: new Date().toISOString().slice(0, 10),
      videoUrl: '',
      takeaways: '',
      createdAt: now,
      updatedAt: now,
    };
    onSaveVideo(vid);
    setActiveTab('videos');
    setEditingVideoId(vid.id);
  };

  const handleExportCSV = () => {
    if (activeTab === 'channels') {
      exportDatabaseAsCSV(
        `competitor-channels-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'ID',
          t.competitors.fields.channelName,
          t.competitors.fields.subscribers,
          t.competitors.fields.frequency,
          t.competitors.fields.coreTopics,
          t.competitors.fields.url,
          t.competitors.fields.notes,
        ],
        filteredChannels.map((c) => [
          c.id,
          c.name,
          c.subscribers,
          c.publishingFrequency,
          c.coreTopics,
          c.url,
          c.notes,
        ])
      );
    } else {
      exportDatabaseAsCSV(
        `competitor-videos-${new Date().toISOString().slice(0, 10)}.csv`,
        [
          'ID',
          t.competitors.fields.channel,
          t.competitors.fields.videoTitle,
          t.competitors.fields.topic,
          t.competitors.fields.views,
          t.competitors.fields.publishedDate,
          t.competitors.fields.takeaways,
        ],
        filteredVideos.map((v) => {
          const ch = channels.find((c) => c.id === v.channelId);
          return [
            v.id,
            ch?.name ?? '',
            v.title,
            v.topic,
            v.views,
            v.publishedDate,
            v.takeaways,
          ];
        })
      );
    }
    onToast(t.settings.exportSuccess);
  };

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.competitors.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.competitors.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
          <button
            type="button"
            onClick={handleAddChannel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.competitors.newChannel}</span>
          </button>
          <button
            type="button"
            onClick={handleAddVideo}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.competitors.newVideo}</span>
          </button>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#242424] w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('channels')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'channels'
                ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {t.competitors.tabs.channels} ({channels.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('videos')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'videos'
                ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            {t.competitors.tabs.videos} ({videos.length})
          </button>
        </div>

        <div className="relative min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.common.search}
            className="w-full ps-8 pe-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
        </div>
      </div>

      {/* Channels Tab */}
      {activeTab === 'channels' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]">
          {filteredChannels.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.competitors.emptyChannels}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3.5 text-start">{t.competitors.fields.channelName}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.subscribers}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.frequency}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.coreTopics}</th>
                    <th className="py-2.5 px-3.5 text-end">{t.competitors.tabs.videos}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
                  {filteredChannels.map((ch) => {
                    const count = videos.filter((v) => v.channelId === ch.id).length;
                    return (
                      <tr
                        key={ch.id}
                        onClick={() => setEditingChannelId(ch.id)}
                        className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
                      >
                        <td className="py-2.5 px-3.5 font-medium text-neutral-900 dark:text-neutral-100">
                          <div className="flex items-center gap-2">
                            <span>{ch.name || t.common.untitled}</span>
                            {ch.url && (
                              <a
                                href={ch.url}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                          {ch.subscribers || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                          {ch.publishingFrequency || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-neutral-500 dark:text-neutral-400 max-w-[340px] truncate">
                          {ch.coreTopics || '—'}
                        </td>
                        <td className="py-2.5 px-3.5 text-xs font-mono-tabular text-neutral-500 text-end">
                          {count}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Successful Videos Tab */}
      {activeTab === 'videos' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]">
          {filteredVideos.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.competitors.emptyVideos}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3.5 text-start">{t.competitors.fields.videoTitle}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.channel}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.topic}</th>
                    <th className="py-2.5 px-3 text-end">{t.competitors.fields.views}</th>
                    <th className="py-2.5 px-3 text-start">{t.competitors.fields.publishedDate}</th>
                    <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
                  {filteredVideos.map((v) => {
                    const ch = channels.find((c) => c.id === v.channelId);
                    return (
                      <tr
                        key={v.id}
                        onClick={() => setEditingVideoId(v.id)}
                        className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
                      >
                        <td className="py-2.5 px-3.5 max-w-[300px]">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                            {v.title || t.common.untitled}
                          </div>
                          {v.takeaways && (
                            <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                              {v.takeaways}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                          {ch?.name || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                          {v.topic || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular font-medium text-neutral-900 dark:text-neutral-100 text-end whitespace-nowrap">
                          {v.views.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                          {v.publishedDate || '—'}
                        </td>
                        <td
                          className="py-2.5 px-3.5 text-end whitespace-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onTurnTopicIntoIdea(v)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 dark:text-amber-400 hover:underline"
                          >
                            <Lightbulb className="w-3.5 h-3.5" />
                            <span>{t.competitors.turnIntoIdea}</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Channel Edit Modal */}
      {activeChannel && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45"
          onClick={() => setEditingChannelId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500">
                {t.competitors.tabs.channels}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'channel', id: activeChannel.id })}
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingChannelId(null)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.channelName}</span>
                <input
                  type="text"
                  value={activeChannel.name}
                  onChange={(e) =>
                    onSaveChannel({
                      ...activeChannel,
                      name: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-medium focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">
                    {t.competitors.fields.subscribers}
                  </span>
                  <input
                    type="text"
                    value={activeChannel.subscribers}
                    onChange={(e) =>
                      onSaveChannel({
                        ...activeChannel,
                        subscribers: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">
                    {t.competitors.fields.frequency}
                  </span>
                  <input
                    type="text"
                    value={activeChannel.publishingFrequency}
                    onChange={(e) =>
                      onSaveChannel({
                        ...activeChannel,
                        publishingFrequency: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.url}</span>
                <input
                  type="url"
                  value={activeChannel.url}
                  onChange={(e) =>
                    onSaveChannel({
                      ...activeChannel,
                      url: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs font-mono-tabular focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.coreTopics}</span>
                <input
                  type="text"
                  value={activeChannel.coreTopics}
                  onChange={(e) =>
                    onSaveChannel({
                      ...activeChannel,
                      coreTopics: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.notes}</span>
                <textarea
                  rows={3}
                  value={activeChannel.notes}
                  onChange={(e) =>
                    onSaveChannel({
                      ...activeChannel,
                      notes: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setEditingChannelId(null)}
                className="px-4 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Competitor Video Edit Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45"
          onClick={() => setEditingVideoId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-lg rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500">
                {t.competitors.tabs.videos}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteTarget({ kind: 'video', id: activeVideo.id })}
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingVideoId(null)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.videoTitle}</span>
                <input
                  type="text"
                  value={activeVideo.title}
                  onChange={(e) =>
                    onSaveVideo({ ...activeVideo, title: e.target.value, updatedAt: Date.now() })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-medium focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.competitors.fields.channel}</span>
                  <select
                    value={activeVideo.channelId}
                    onChange={(e) =>
                      onSaveVideo({
                        ...activeVideo,
                        channelId: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                  >
                    <option value="">{t.common.none}</option>
                    {channels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || t.common.untitled}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.competitors.fields.topic}</span>
                  <input
                    type="text"
                    value={activeVideo.topic}
                    onChange={(e) =>
                      onSaveVideo({
                        ...activeVideo,
                        topic: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.competitors.fields.views}</span>
                  <input
                    type="number"
                    min={0}
                    value={activeVideo.views}
                    onChange={(e) =>
                      onSaveVideo({
                        ...activeVideo,
                        views: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">
                    {t.competitors.fields.publishedDate}
                  </span>
                  <input
                    type="date"
                    value={activeVideo.publishedDate}
                    onChange={(e) =>
                      onSaveVideo({
                        ...activeVideo,
                        publishedDate: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.competitors.fields.takeaways}</span>
                <textarea
                  rows={3}
                  value={activeVideo.takeaways}
                  onChange={(e) =>
                    onSaveVideo({
                      ...activeVideo,
                      takeaways: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                />
              </label>
            </div>

            <div className="flex justify-between items-center pt-1">
              <button
                type="button"
                onClick={() => {
                  onTurnTopicIntoIdea(activeVideo);
                  setEditingVideoId(null);
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-400 hover:underline"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{t.competitors.turnIntoIdea}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditingVideoId(null)}
                className="px-4 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTarget?.kind === 'channel') {
            onDeleteChannel(deleteTarget.id);
            if (editingChannelId === deleteTarget.id) setEditingChannelId(null);
          } else if (deleteTarget?.kind === 'video') {
            onDeleteVideo(deleteTarget.id);
            if (editingVideoId === deleteTarget.id) setEditingVideoId(null);
          }
          setDeleteTarget(null);
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
