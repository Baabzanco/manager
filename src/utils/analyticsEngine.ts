import type {
  AnalyticsDataSource,
  AnalyticsSnapshot,
  ChannelCurrency,
  Episode,
  HistoricalEra,
  SnapshotWindow,
} from '../types/workspace';
import { createId } from '../db/database';

const WINDOW_RANK: Record<SnapshotWindow, number> = {
  '24h': 1,
  '7d': 2,
  '28d': 3,
};

export function getSnapshotDataSource(snap: AnalyticsSnapshot): AnalyticsDataSource {
  return snap.dataSource === 'external_api' ? 'external_api' : 'manual';
}

export function parseDurationSeconds(durationStr: string): number {
  if (!durationStr || typeof durationStr !== 'string') return 0;
  const trimmed = durationStr.trim();
  if (!trimmed) return 0;
  const parts = trimmed.split(':').map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  if (parts.length === 1) {
    return parts[0] * 60;
  }
  return 0;
}

export function formatDurationSeconds(totalSeconds: number): string {
  if (!totalSeconds || totalSeconds <= 0) return '00:00';
  const rounded = Math.round(totalSeconds);
  const hrs = Math.floor(rounded / 3600);
  const mins = Math.floor((rounded % 3600) / 60);
  const secs = rounded % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * When viewing 'all' windows, pick the latest cumulative snapshot per episode
 * (28d > 7d > 24h, then latest recordedDate) so totals never double-count milestones.
 */
export function selectRepresentativeSnapshots(
  snapshots: AnalyticsSnapshot[],
  windowFilter: 'all' | SnapshotWindow
): AnalyticsSnapshot[] {
  if (windowFilter !== 'all') {
    return snapshots.filter((s) => s.window === windowFilter);
  }

  const byEpisode = new Map<string, AnalyticsSnapshot>();
  const unassigned: AnalyticsSnapshot[] = [];

  for (const snap of snapshots) {
    if (!snap.episodeId) {
      unassigned.push(snap);
      continue;
    }
    const prev = byEpisode.get(snap.episodeId);
    if (!prev) {
      byEpisode.set(snap.episodeId, snap);
      continue;
    }
    const rankDiff = WINDOW_RANK[snap.window] - WINDOW_RANK[prev.window];
    if (rankDiff > 0 || (rankDiff === 0 && snap.recordedDate >= prev.recordedDate)) {
      byEpisode.set(snap.episodeId, snap);
    }
  }

  return [...byEpisode.values(), ...unassigned];
}

export interface AnalyticsSummary {
  representativeCount: number;
  totalSnapshotsCount: number;
  manualSnapshotsCount: number;
  externalSnapshotsCount: number;
  totalViews: number;
  totalSubscribersGained: number;
  totalWatchHours: number;
  totalImpressions: number;
  avgCtrPercent: number;
  avgDurationSeconds: number;
  avgDurationFormatted: string;
  avgPercentageViewed: number;
  totalEstimatedRevenue: number;
}

export function computeAnalyticsSummary(
  snapshots: AnalyticsSnapshot[],
  windowFilter: 'all' | SnapshotWindow
): AnalyticsSummary {
  const manualSnapshotsCount = snapshots.filter(
    (s) => getSnapshotDataSource(s) === 'manual'
  ).length;
  const externalSnapshotsCount = snapshots.filter(
    (s) => getSnapshotDataSource(s) === 'external_api'
  ).length;

  const rep = selectRepresentativeSnapshots(snapshots, windowFilter);
  if (rep.length === 0) {
    return {
      representativeCount: 0,
      totalSnapshotsCount: snapshots.length,
      manualSnapshotsCount,
      externalSnapshotsCount,
      totalViews: 0,
      totalSubscribersGained: 0,
      totalWatchHours: 0,
      totalImpressions: 0,
      avgCtrPercent: 0,
      avgDurationSeconds: 0,
      avgDurationFormatted: '—',
      avgPercentageViewed: 0,
      totalEstimatedRevenue: 0,
    };
  }

  let totalViews = 0;
  let totalSubscribersGained = 0;
  let totalWatchHours = 0;
  let totalImpressions = 0;
  let totalEstimatedRevenue = 0;
  let ctrSum = 0;
  let ctrCount = 0;
  let retSum = 0;
  let retCount = 0;
  let durSum = 0;
  let durCount = 0;

  for (const s of rep) {
    totalViews += Number(s.views) || 0;
    totalSubscribersGained += Number(s.subscribersGained) || 0;
    totalWatchHours += Number(s.watchHours) || 0;
    totalImpressions += Number(s.impressions) || 0;
    totalEstimatedRevenue += Number(s.estimatedRevenue) || 0;

    if (typeof s.ctrPercent === 'number' && !Number.isNaN(s.ctrPercent)) {
      ctrSum += s.ctrPercent;
      ctrCount += 1;
    }
    if (typeof s.retentionPercent === 'number' && !Number.isNaN(s.retentionPercent)) {
      retSum += s.retentionPercent;
      retCount += 1;
    }
    const sec = parseDurationSeconds(s.avgViewDuration);
    if (sec > 0) {
      durSum += sec;
      durCount += 1;
    }
  }

  const avgDurationSeconds = durCount > 0 ? durSum / durCount : 0;

  return {
    representativeCount: rep.length,
    totalSnapshotsCount: snapshots.length,
    manualSnapshotsCount,
    externalSnapshotsCount,
    totalViews,
    totalSubscribersGained,
    totalWatchHours,
    totalImpressions,
    avgCtrPercent: ctrCount > 0 ? ctrSum / ctrCount : 0,
    avgDurationSeconds,
    avgDurationFormatted: durCount > 0 ? formatDurationSeconds(avgDurationSeconds) : '—',
    avgPercentageViewed: retCount > 0 ? retSum / retCount : 0,
    totalEstimatedRevenue,
  };
}

export interface TimeSeriesPoint {
  id: string;
  label: string;
  recordedDate: string;
  episodeTitle: string;
  window: SnapshotWindow;
  dataSource: AnalyticsDataSource;
  views: number;
  watchHours: number;
  subscribersGained: number;
  estimatedRevenue: number;
  cumViews: number;
  cumWatchHours: number;
  cumSubscribers: number;
  cumRevenue: number;
}

export function buildTimeSeries(
  snapshots: AnalyticsSnapshot[],
  episodes: Episode[],
  untitledLabel: string
): TimeSeriesPoint[] {
  const sorted = [...snapshots].sort((a, b) => {
    const cmp = (a.recordedDate || '').localeCompare(b.recordedDate || '');
    if (cmp !== 0) return cmp;
    return WINDOW_RANK[a.window] - WINDOW_RANK[b.window];
  });

  let cumViews = 0;
  let cumWatchHours = 0;
  let cumSubscribers = 0;
  let cumRevenue = 0;

  return sorted.map((s) => {
    const ep = episodes.find((e) => e.id === s.episodeId);
    const views = Number(s.views) || 0;
    const watchHours = Number(s.watchHours) || 0;
    const subscribersGained = Number(s.subscribersGained) || 0;
    const estimatedRevenue = Number(s.estimatedRevenue) || 0;

    cumViews += views;
    cumWatchHours += watchHours;
    cumSubscribers += subscribersGained;
    cumRevenue += estimatedRevenue;

    return {
      id: s.id,
      label: s.recordedDate ? `${s.recordedDate} (${s.window})` : s.window,
      recordedDate: s.recordedDate || '—',
      episodeTitle: ep?.title || untitledLabel,
      window: s.window,
      dataSource: getSnapshotDataSource(s),
      views,
      watchHours,
      subscribersGained,
      estimatedRevenue,
      cumViews,
      cumWatchHours,
      cumSubscribers,
      cumRevenue,
    };
  });
}

export interface CategoryBreakdownItem {
  key: string;
  label: string;
  views: number;
  watchHours: number;
  subscribersGained: number;
  estimatedRevenue: number;
  impressions: number;
  avgCtrPercent: number;
  avgPercentageViewed: number;
  recordCount: number;
  manualCount: number;
  externalCount: number;
}

export function buildCategoryBreakdown(
  representativeSnapshots: AnalyticsSnapshot[],
  episodes: Episode[],
  dimension: 'civilization' | 'topic',
  eraLabels: Record<string, string>,
  unassignedLabel: string
): CategoryBreakdownItem[] {
  const buckets = new Map<
    string,
    {
      views: number;
      watchHours: number;
      subscribersGained: number;
      estimatedRevenue: number;
      impressions: number;
      ctrSum: number;
      retSum: number;
      recordCount: number;
      manualCount: number;
      externalCount: number;
    }
  >();

  for (const snap of representativeSnapshots) {
    const ep = episodes.find((e) => e.id === snap.episodeId);
    const category =
      dimension === 'civilization'
        ? ep?.civilization?.trim() || (ep && ep.era ? eraLabels[ep.era] || ep.era : '') || unassignedLabel
        : ep?.topic?.trim() || ep?.series?.trim() || unassignedLabel;

    const current = buckets.get(category) ?? {
      views: 0,
      watchHours: 0,
      subscribersGained: 0,
      estimatedRevenue: 0,
      impressions: 0,
      ctrSum: 0,
      retSum: 0,
      recordCount: 0,
      manualCount: 0,
      externalCount: 0,
    };

    current.views += Number(snap.views) || 0;
    current.watchHours += Number(snap.watchHours) || 0;
    current.subscribersGained += Number(snap.subscribersGained) || 0;
    current.estimatedRevenue += Number(snap.estimatedRevenue) || 0;
    current.impressions += Number(snap.impressions) || 0;
    current.ctrSum += Number(snap.ctrPercent) || 0;
    current.retSum += Number(snap.retentionPercent) || 0;
    current.recordCount += 1;
    if (getSnapshotDataSource(snap) === 'external_api') {
      current.externalCount += 1;
    } else {
      current.manualCount += 1;
    }

    buckets.set(category, current);
  }

  return Array.from(buckets.entries())
    .map(([key, b]) => ({
      key,
      label: key,
      views: b.views,
      watchHours: b.watchHours,
      subscribersGained: b.subscribersGained,
      estimatedRevenue: b.estimatedRevenue,
      impressions: b.impressions,
      avgCtrPercent: b.recordCount > 0 ? b.ctrSum / b.recordCount : 0,
      avgPercentageViewed: b.recordCount > 0 ? b.retSum / b.recordCount : 0,
      recordCount: b.recordCount,
      manualCount: b.manualCount,
      externalCount: b.externalCount,
    }))
    .sort((a, b) => b.views - a.views);
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function toNum(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,%\s,]/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.max(0, num) : 0;
}

/**
 * Parses a real user-uploaded YouTube Studio Analytics CSV export.
 * Explicitly tags imported snapshots as 'external_api' ('YouTube Studio CSV').
 */
export function parseYouTubeAnalyticsCsv(
  csvText: string,
  episodes: Episode[]
): AnalyticsSnapshot[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const findIdx = (...candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h.includes(c)));

  const idxTitle = findIdx('video title', 'content', 'title');
  const idxDate = findIdx('publish time', 'date', 'recorded');
  const idxViews = findIdx('views');
  const idxWatch = findIdx('watch time', 'watch hours');
  const idxSubs = findIdx('subscribers');
  const idxImpr = findIdx('impressions');
  const idxCtr = findIdx('click-through rate', 'ctr');
  const idxAvgDur = findIdx('average view duration', 'avg duration');
  const idxAvgPct = findIdx('average percentage viewed', 'retention');
  const idxRev = findIdx('estimated revenue', 'revenue');
  const idxLikes = findIdx('likes');

  if (idxViews === -1 && idxWatch === -1) return [];

  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  const imported: AnalyticsSnapshot[] = [];

  for (let i = 1; i < lines.length; i++) {
    const row = parseCsvLine(lines[i]);
    if (row.length < 2) continue;

    const rawTitle = idxTitle >= 0 ? row[idxTitle] : '';
    if (rawTitle.toLowerCase() === 'total') continue;

    const views = idxViews >= 0 ? toNum(row[idxViews]) : 0;
    const watchHours = idxWatch >= 0 ? toNum(row[idxWatch]) : 0;
    if (views === 0 && watchHours === 0) continue;

    const matchedEp = rawTitle
      ? episodes.find(
          (e) =>
            e.title.toLowerCase().includes(rawTitle.toLowerCase()) ||
            rawTitle.toLowerCase().includes(e.title.toLowerCase())
        )
      : undefined;

    const rawDate = idxDate >= 0 ? row[idxDate] : '';
    const isoMatch = rawDate.match(/\d{4}-\d{2}-\d{2}/);

    imported.push({
      id: createId('anl'),
      episodeId: matchedEp?.id ?? '',
      window: '28d',
      recordedDate: isoMatch ? isoMatch[0] : today,
      views,
      watchHours,
      impressions: idxImpr >= 0 ? toNum(row[idxImpr]) : 0,
      ctrPercent: idxCtr >= 0 ? toNum(row[idxCtr]) : 0,
      avgViewDuration: idxAvgDur >= 0 && row[idxAvgDur] ? row[idxAvgDur] : '00:00',
      retentionPercent: idxAvgPct >= 0 ? toNum(row[idxAvgPct]) : 0,
      estimatedRevenue: idxRev >= 0 ? toNum(row[idxRev]) : 0,
      likes: idxLikes >= 0 ? toNum(row[idxLikes]) : 0,
      subscribersGained: idxSubs >= 0 ? toNum(row[idxSubs]) : 0,
      dataSource: 'external_api',
      externalProvider: 'YouTube Studio CSV',
      notes: rawTitle && !matchedEp ? `Imported title: ${rawTitle}` : '',
      createdAt: now,
      updatedAt: now,
    });
  }

  return imported;
}

const CURRENCY_SYMBOLS: Record<ChannelCurrency, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  AED: 'AED ',
  IRR: 'IRR ',
};

export function formatChannelCurrency(
  amount: number,
  currency: ChannelCurrency = 'USD'
): string {
  const num = Number(amount) || 0;
  if (currency === 'IRR') {
    return `${Math.round(num).toLocaleString()} IRR`;
  }
  const symbol = CURRENCY_SYMBOLS[currency] ?? '$';
  return `${symbol}${num.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

