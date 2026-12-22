import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Download,
  Info,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AnalyticsDataSource,
  AnalyticsSnapshot,
  ChannelCurrency,
  Episode,
  SnapshotWindow,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import { exportDatabaseAsCSV } from '../../utils/exportImport';
import { ConfirmDialog } from '../common/ConfirmDialog';
import {
  buildCategoryBreakdown,
  buildTimeSeries,
  computeAnalyticsSummary,
  formatChannelCurrency,
  getSnapshotDataSource,
  parseYouTubeAnalyticsCsv,
  selectRepresentativeSnapshots,
} from '../../utils/analyticsEngine';
import {
  CategoryBreakdownCard,
  TimeSeriesChartCard,
} from '../analytics/AnalyticsCharts';

interface AnalyticsViewProps {
  snapshots: AnalyticsSnapshot[];
  episodes: Episode[];
  categories: WorkspaceCategory[];
  currency?: ChannelCurrency;
  t: Translations;
  onSaveSnapshot: (snap: AnalyticsSnapshot) => void;
  onDeleteSnapshot: (id: string) => void;
  onOpenEpisode: (id: string) => void;
  onToast: (msg: string, variant?: 'success' | 'error') => void;
}

const WINDOWS: SnapshotWindow[] = ['24h', '7d', '28d'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  snapshots,
  episodes,
  categories,
  currency = 'USD',
  t,
  onSaveSnapshot,
  onDeleteSnapshot,
  onOpenEpisode,
  onToast,
}) => {
  const [filterWindow, setFilterWindow] = useState<'all' | SnapshotWindow>('all');
  const [filterEpisode, setFilterEpisode] = useState('all');
  const [filterSource, setFilterSource] = useState<'all' | AnalyticsDataSource>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);

  const activeSnapshot = useMemo(
    () => snapshots.find((s) => s.id === editingId) ?? null,
    [snapshots, editingId]
  );

  // Base scope filtered by episode + provenance source (before window selection)
  const scopedSnapshots = useMemo(() => {
    return snapshots.filter((s) => {
      if (filterEpisode !== 'all' && s.episodeId !== filterEpisode) return false;
      if (filterSource !== 'all' && getSnapshotDataSource(s) !== filterSource) return false;
      return true;
    });
  }, [snapshots, filterEpisode, filterSource]);

  const filteredSnapshots = useMemo(() => {
    return [...scopedSnapshots]
      .filter((s) => (filterWindow === 'all' ? true : s.window === filterWindow))
      .sort((a, b) => (b.recordedDate || '').localeCompare(a.recordedDate || ''));
  }, [scopedSnapshots, filterWindow]);

  const summary = useMemo(
    () => computeAnalyticsSummary(scopedSnapshots, filterWindow),
    [scopedSnapshots, filterWindow]
  );

  const representativeSnapshots = useMemo(
    () => selectRepresentativeSnapshots(scopedSnapshots, filterWindow),
    [scopedSnapshots, filterWindow]
  );

  const timeSeriesPoints = useMemo(
    () => buildTimeSeries(filteredSnapshots, episodes, t.common.untitled),
    [filteredSnapshots, episodes, t.common.untitled]
  );

  const categoryLabels = useMemo(() => {
    const map: Record<string, string> = { ...t.eras };
    for (const c of categories) {
      map[c.id] = c.name;
    }
    return map;
  }, [categories, t.eras]);

  const civilizationBreakdown = useMemo(
    () =>
      buildCategoryBreakdown(
        representativeSnapshots,
        episodes,
        'civilization',
        categoryLabels,
        t.common.none
      ),
    [representativeSnapshots, episodes, categoryLabels, t.common.none]
  );

  const topicBreakdown = useMemo(
    () =>
      buildCategoryBreakdown(
        representativeSnapshots,
        episodes,
        'topic',
        categoryLabels,
        t.common.none
      ),
    [representativeSnapshots, episodes, categoryLabels, t.common.none]
  );

  // Build 24h / 7d / 28d progression per video
  const comparisonRows = useMemo(() => {
    const map = new Map<
      string,
      {
        episodeId: string;
        episodeTitle: string;
        s24h?: AnalyticsSnapshot;
        s7d?: AnalyticsSnapshot;
        s28d?: AnalyticsSnapshot;
      }
    >();

    for (const snap of scopedSnapshots) {
      const key = snap.episodeId || 'unassigned';
      if (!map.has(key)) {
        const ep = episodes.find((e) => e.id === snap.episodeId);
        map.set(key, {
          episodeId: key,
          episodeTitle: ep?.title || t.common.untitled,
        });
      }
      const row = map.get(key)!;
      if (snap.window === '24h') row.s24h = snap;
      if (snap.window === '7d') row.s7d = snap;
      if (snap.window === '28d') row.s28d = snap;
    }

    return Array.from(map.values());
  }, [scopedSnapshots, episodes, t.common.untitled]);

  const handleCreateSnapshot = (
    windowDefault: SnapshotWindow = '24h',
    episodeOverrideId?: string
  ) => {
    const now = Date.now();
    const publishedOrFirst =
      episodes.find((e) => e.stage === 'published' || e.stage === 'analytics_review')?.id ??
      episodes[0]?.id ??
      '';
    const snap: AnalyticsSnapshot = {
      id: createId('anl'),
      episodeId:
        episodeOverrideId ?? (filterEpisode !== 'all' ? filterEpisode : publishedOrFirst),
      window: windowDefault,
      recordedDate: new Date().toISOString().slice(0, 10),
      views: 0,
      watchHours: 0,
      impressions: 0,
      ctrPercent: 0,
      avgViewDuration: '08:00',
      retentionPercent: 0,
      estimatedRevenue: 0,
      likes: 0,
      subscribersGained: 0,
      dataSource: 'manual',
      notes: '',
      createdAt: now,
      updatedAt: now,
    };
    onSaveSnapshot(snap);
    setEditingId(snap.id);
  };

  const handleImportExternalCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const imported = parseYouTubeAnalyticsCsv(text, episodes);
    if (imported.length === 0) {
      onToast(t.analytics.provenance.importEmpty, 'error');
      return;
    }
    for (const snap of imported) {
      onSaveSnapshot(snap);
    }
    onToast(`${t.analytics.provenance.importSuccess} (${imported.length})`);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `video-analytics-snapshots-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.analytics.fields.video,
        t.analytics.fields.window,
        t.analytics.fields.recordedDate,
        t.analytics.fields.dataSource,
        t.analytics.fields.views,
        t.analytics.fields.watchHours,
        t.analytics.fields.impressions,
        t.analytics.fields.ctr,
        t.analytics.fields.avgDuration,
        t.analytics.fields.retention,
        t.analytics.fields.subsGained,
        t.analytics.fields.revenue,
        t.analytics.fields.likes,
        t.analytics.fields.notes,
      ],
      filteredSnapshots.map((s) => {
        const ep = episodes.find((e) => e.id === s.episodeId);
        return [
          s.id,
          ep?.title ?? '',
          t.snapshotWindows[s.window],
          s.recordedDate,
          t.analytics.dataSources[getSnapshotDataSource(s)],
          s.views,
          s.watchHours ?? 0,
          s.impressions ?? 0,
          s.ctrPercent,
          s.avgViewDuration,
          s.retentionPercent,
          s.subscribersGained,
          s.estimatedRevenue ?? 0,
          s.likes,
          s.notes,
        ];
      })
    );
    onToast(t.settings.exportSuccess);
  };

  const kpiCards = [
    { label: t.analytics.kpis.totalViews, value: summary.totalViews.toLocaleString() },
    {
      label: t.analytics.kpis.subsGained,
      value: `+${summary.totalSubscribersGained.toLocaleString()}`,
    },
    {
      label: t.analytics.kpis.watchHours,
      value: summary.totalWatchHours.toLocaleString(undefined, { maximumFractionDigits: 1 }),
    },
    { label: t.analytics.kpis.impressions, value: summary.totalImpressions.toLocaleString() },
    { label: t.analytics.kpis.avgCtr, value: `${summary.avgCtrPercent.toFixed(1)}%` },
    { label: t.analytics.kpis.avgDuration, value: summary.avgDurationFormatted },
    {
      label: t.analytics.kpis.avgPctViewed,
      value: `${summary.avgPercentageViewed.toFixed(1)}%`,
    },
    {
      label: t.analytics.kpis.estimatedRevenue,
      value: formatChannelCurrency(summary.totalEstimatedRevenue, currency),
    },
  ];

  return (
    <div className="px-4 sm:px-8 py-6 space-y-6 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.analytics.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.analytics.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleImportExternalCsv}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.analytics.provenance.importCsv}</span>
          </button>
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
            onClick={() => handleCreateSnapshot('24h')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.analytics.newSnapshot}</span>
          </button>
        </div>
      </div>

      {/* Data Provenance Strip (Manual vs External Integration) */}
      <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50/60 dark:bg-[#202020] px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs">
          <Database className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-neutral-900 dark:text-neutral-100">
              {t.analytics.provenance.bannerTitle}
            </div>
            <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
              {t.analytics.provenance.externalDesc}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono-tabular shrink-0 border-t md:border-t-0 pt-2 md:pt-0 border-neutral-200 dark:border-[#2e2e2e]">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-600 dark:bg-amber-400" />
            <span className="text-neutral-600 dark:text-neutral-300">
              {t.analytics.provenance.manualCount}:
            </span>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              {summary.manualSnapshotsCount}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                summary.externalSnapshotsCount > 0
                  ? 'bg-sky-600 dark:bg-sky-400'
                  : 'bg-neutral-300 dark:bg-neutral-600'
              }`}
            />
            <span className="text-neutral-600 dark:text-neutral-300">
              {t.analytics.provenance.externalCount}:
            </span>
            <span className="font-semibold text-neutral-900 dark:text-neutral-100">
              {summary.externalSnapshotsCount > 0
                ? summary.externalSnapshotsCount
                : t.analytics.provenance.externalNotConnected}
            </span>
          </div>
        </div>
      </div>

      {/* Filters Bar (Window + Provenance Source + Episode) */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#242424] w-fit">
            <button
              type="button"
              onClick={() => setFilterWindow('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filterWindow === 'all'
                  ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {t.common.all}
            </button>
            {WINDOWS.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setFilterWindow(w)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filterWindow === w
                    ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400'
                }`}
              >
                {t.snapshotWindows[w]}
              </button>
            ))}
          </div>

          <select
            value={filterSource}
            onChange={(e) =>
              setFilterSource(e.target.value as 'all' | AnalyticsDataSource)
            }
            aria-label={t.analytics.fields.dataSource}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
          >
            <option value="all">{t.analytics.provenance.filterAll}</option>
            <option value="manual">{t.analytics.dataSources.manual}</option>
            <option value="external_api">{t.analytics.dataSources.external_api}</option>
          </select>
        </div>

        <select
          value={filterEpisode}
          onChange={(e) => setFilterEpisode(e.target.value)}
          className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none max-w-[300px]"
        >
          <option value="all">
            {t.analytics.fields.video}: {t.common.all}
          </option>
          {episodes.map((ep) => (
            <option key={ep.id} value={ep.id}>
              {ep.title || t.common.untitled}
            </option>
          ))}
        </select>
      </div>

      {/* 8-Metric Automatic Summary Strip */}
      <section className="space-y-2">
        <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-neutral-200/80 dark:divide-[#2c2c2c]">
          {kpiCards.slice(0, 4).map((k) => (
            <div key={k.label} className="p-4">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">{k.label}</div>
              <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-neutral-900 dark:text-neutral-100">
                {k.value}
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] divide-y sm:divide-y-0 sm:divide-x rtl:sm:divide-x-reverse divide-neutral-200/80 dark:divide-[#2c2c2c]">
          {kpiCards.slice(4, 8).map((k) => (
            <div key={k.label} className="p-4">
              <div className="text-xs text-neutral-500 dark:text-neutral-400">{k.label}</div>
              <div className="mt-1 text-xl sm:text-2xl font-bold font-mono-tabular text-neutral-900 dark:text-neutral-100">
                {k.value}
              </div>
            </div>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-[11px] text-neutral-500 dark:text-neutral-400">
          <Info className="w-3.5 h-3.5 shrink-0" />
          <span>{t.analytics.kpis.latestWindowNote}</span>
        </p>
      </section>

      {/* 6 Interactive Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TimeSeriesChartCard
          title={t.analytics.charts.viewsOverTime}
          points={timeSeriesPoints}
          valueSelector={(p) => p.views}
          cumulativeSelector={(p) => p.cumViews}
          formatValue={(v) => Math.round(v).toLocaleString()}
          chartKind="area"
          accentClass="text-amber-800 dark:text-amber-400"
          strokeHex="#b45309"
          fillHex="#d97706"
          t={t}
        />

        <TimeSeriesChartCard
          title={t.analytics.charts.watchHours}
          points={timeSeriesPoints}
          valueSelector={(p) => p.watchHours}
          cumulativeSelector={(p) => p.cumWatchHours}
          formatValue={(v) => v.toLocaleString(undefined, { maximumFractionDigits: 1 })}
          chartKind="bar"
          accentClass="text-stone-800 dark:text-stone-200"
          strokeHex="#57534e"
          fillHex="#78716c"
          t={t}
        />

        <TimeSeriesChartCard
          title={t.analytics.charts.subscriberGrowth}
          points={timeSeriesPoints}
          valueSelector={(p) => p.subscribersGained}
          cumulativeSelector={(p) => p.cumSubscribers}
          formatValue={(v) => `+${Math.round(v).toLocaleString()}`}
          chartKind="area"
          accentClass="text-emerald-700 dark:text-emerald-400"
          strokeHex="#059669"
          fillHex="#10b981"
          t={t}
        />

        <TimeSeriesChartCard
          title={t.analytics.charts.revenue}
          points={timeSeriesPoints}
          valueSelector={(p) => p.estimatedRevenue}
          cumulativeSelector={(p) => p.cumRevenue}
          formatValue={(v) => formatChannelCurrency(v, currency)}
          chartKind="bar"
          accentClass="text-sky-700 dark:text-sky-400"
          strokeHex="#0369a1"
          fillHex="#0ea5e9"
          t={t}
        />

        <CategoryBreakdownCard
          title={t.analytics.charts.byCivilization}
          items={civilizationBreakdown}
          barColorClass="bg-amber-700 dark:bg-amber-500"
          currency={currency}
          t={t}
        />

        <CategoryBreakdownCard
          title={t.analytics.charts.byTopic}
          items={topicBreakdown}
          barColorClass="bg-emerald-700 dark:bg-emerald-500"
          currency={currency}
          t={t}
        />
      </section>

      {/* 24h · 7d · 28d Progression Comparison */}
      <section className="space-y-2.5">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {t.analytics.comparisonTitle}
        </h2>

        <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]">
          {comparisonRows.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.analytics.emptyState}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3.5 text-start">{t.analytics.fields.video}</th>
                    <th className="py-2.5 px-3 text-end">{t.snapshotWindows['24h']}</th>
                    <th className="py-2.5 px-3 text-end">{t.snapshotWindows['7d']}</th>
                    <th className="py-2.5 px-3.5 text-end">{t.snapshotWindows['28d']}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.episodeId}
                      className="hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors"
                    >
                      <td className="py-3 px-3.5 font-medium text-neutral-900 dark:text-neutral-100 max-w-[300px]">
                        <button
                          type="button"
                          onClick={() =>
                            row.episodeId !== 'unassigned' && onOpenEpisode(row.episodeId)
                          }
                          className="text-start hover:underline truncate max-w-full"
                        >
                          {row.episodeTitle}
                        </button>
                      </td>
                      {([
                        { win: '24h' as SnapshotWindow, snap: row.s24h },
                        { win: '7d' as SnapshotWindow, snap: row.s7d },
                        { win: '28d' as SnapshotWindow, snap: row.s28d },
                      ]).map(({ win, snap }) => (
                        <td
                          key={win}
                          className="py-3 px-3.5 text-end font-mono-tabular text-xs whitespace-nowrap"
                        >
                          {snap ? (
                            <button
                              type="button"
                              onClick={() => setEditingId(snap.id)}
                              className="text-end hover:underline"
                            >
                              <div className="font-semibold text-neutral-900 dark:text-neutral-100">
                                {snap.views.toLocaleString()} {t.analytics.fields.views}
                              </div>
                              <div className="text-neutral-500 dark:text-neutral-400">
                                {snap.ctrPercent}% CTR · {snap.retentionPercent}% ·{' '}
                                {t.analytics.dataSources[getSnapshotDataSource(snap)]}
                              </div>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                handleCreateSnapshot(
                                  win,
                                  row.episodeId === 'unassigned' ? '' : row.episodeId
                                )
                              }
                              className="text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200"
                              title={t.analytics.newSnapshot}
                            >
                              + {t.snapshotWindows[win]}
                            </button>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Stored Performance Snapshots Table */}
      <section className="space-y-2.5">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
          {t.analytics.snapshotsTitle} ({filteredSnapshots.length})
        </h2>

        <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]">
          {filteredSnapshots.length === 0 ? (
            <div className="py-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.analytics.emptyState}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                    <th className="py-2.5 px-3.5 text-start">{t.analytics.fields.video}</th>
                    <th className="py-2.5 px-3 text-start">{t.analytics.fields.window}</th>
                    <th className="py-2.5 px-3 text-start">{t.analytics.fields.dataSource}</th>
                    <th className="py-2.5 px-3 text-start">{t.analytics.fields.recordedDate}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.views}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.watchHours}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.impressions}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.ctr}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.avgDuration}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.retention}</th>
                    <th className="py-2.5 px-3 text-end">{t.analytics.fields.subsGained}</th>
                    <th className="py-2.5 px-3.5 text-end">{t.analytics.fields.revenue}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
                  {filteredSnapshots.map((s) => {
                    const ep = episodes.find((e) => e.id === s.episodeId);
                    const srcKind = getSnapshotDataSource(s);
                    return (
                      <tr
                        key={s.id}
                        onClick={() => setEditingId(s.id)}
                        className="hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
                      >
                        <td className="py-2.5 px-3.5 font-medium text-neutral-900 dark:text-neutral-100 max-w-[240px] truncate">
                          {ep?.title || t.common.untitled}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-medium text-amber-800 dark:text-amber-400 whitespace-nowrap">
                          {t.snapshotWindows[s.window]}
                        </td>
                        <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-300">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                srcKind === 'external_api'
                                  ? 'bg-sky-600 dark:bg-sky-400'
                                  : 'bg-amber-600 dark:bg-amber-400'
                              }`}
                            />
                            <span>
                              {srcKind === 'external_api' && s.externalProvider
                                ? s.externalProvider
                                : t.analytics.dataSources[srcKind]}
                            </span>
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                          {s.recordedDate}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 text-end">
                          {s.views.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 text-end">
                          {(s.watchHours ?? 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 text-end">
                          {(s.impressions ?? 0).toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 text-end">
                          {s.ctrPercent}%
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 text-end">
                          {s.avgViewDuration || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-neutral-700 dark:text-neutral-300 text-end">
                          {s.retentionPercent}%
                        </td>
                        <td className="py-2.5 px-3 text-xs font-mono-tabular text-emerald-700 dark:text-emerald-400 text-end">
                          +{s.subscribersGained.toLocaleString()}
                        </td>
                        <td className="py-2.5 px-3.5 text-xs font-mono-tabular text-neutral-900 dark:text-neutral-100 text-end">
                          {formatChannelCurrency(s.estimatedRevenue ?? 0, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Edit Snapshot Modal */}
      {activeSnapshot && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/45"
          onClick={() => setEditingId(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  {t.analytics.title}
                </span>
                <span className="text-neutral-400">·</span>
                <span className="inline-flex items-center gap-1.5 text-neutral-500 dark:text-neutral-400">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      getSnapshotDataSource(activeSnapshot) === 'external_api'
                        ? 'bg-sky-600 dark:bg-sky-400'
                        : 'bg-amber-600 dark:bg-amber-400'
                    }`}
                  />
                  {t.analytics.dataSources[getSnapshotDataSource(activeSnapshot)]}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDeleteTargetId(activeSnapshot.id)}
                  className="p-1.5 rounded text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="p-1.5 rounded text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.analytics.fields.video}</span>
                <select
                  value={activeSnapshot.episodeId}
                  onChange={(e) =>
                    onSaveSnapshot({
                      ...activeSnapshot,
                      episodeId: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                >
                  <option value="">{t.common.none}</option>
                  {episodes.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.title || t.common.untitled}
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.window}</span>
                  <select
                    value={activeSnapshot.window}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        window: e.target.value as SnapshotWindow,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm focus:outline-none"
                  >
                    {WINDOWS.map((w) => (
                      <option key={w} value={w}>
                        {t.snapshotWindows[w]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1 sm:col-span-2">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.recordedDate}</span>
                  <input
                    type="date"
                    value={activeSnapshot.recordedDate}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        recordedDate: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.views}</span>
                  <input
                    type="number"
                    min={0}
                    value={activeSnapshot.views}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        views: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.watchHours}</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    value={activeSnapshot.watchHours ?? 0}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        watchHours: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.impressions}</span>
                  <input
                    type="number"
                    min={0}
                    value={activeSnapshot.impressions ?? 0}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        impressions: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.ctr}</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={activeSnapshot.ctrPercent}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        ctrPercent: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.avgDuration}</span>
                  <input
                    type="text"
                    value={activeSnapshot.avgViewDuration}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        avgViewDuration: e.target.value,
                        updatedAt: Date.now(),
                      })
                    }
                    placeholder="08:45"
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.retention}</span>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    max={100}
                    value={activeSnapshot.retentionPercent}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        retentionPercent: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.subsGained}</span>
                  <input
                    type="number"
                    min={0}
                    value={activeSnapshot.subscribersGained}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        subscribersGained: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">
                    {t.analytics.fields.revenue} ({currency})
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min={0}
                    value={activeSnapshot.estimatedRevenue ?? 0}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        estimatedRevenue: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-xs text-neutral-500">{t.analytics.fields.likes}</span>
                  <input
                    type="number"
                    min={0}
                    value={activeSnapshot.likes}
                    onChange={(e) =>
                      onSaveSnapshot({
                        ...activeSnapshot,
                        likes: Math.max(0, Number(e.target.value) || 0),
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-sm font-mono-tabular focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1">
                <span className="text-xs text-neutral-500">{t.analytics.fields.notes}</span>
                <textarea
                  rows={3}
                  value={activeSnapshot.notes}
                  onChange={(e) =>
                    onSaveSnapshot({
                      ...activeSnapshot,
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
                onClick={() => setEditingId(null)}
                className="px-4 py-1.5 rounded-md bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 text-xs font-medium"
              >
                {t.common.close}
              </button>
            </div>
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
            onDeleteSnapshot(deleteTargetId);
            if (editingId === deleteTargetId) setEditingId(null);
          }
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />
    </div>
  );
};
