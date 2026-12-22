import {
  clearChannelData,
  createDefaultPropertiesForChannel,
  createDefaultViewsForChannel,
  createId,
  db,
} from '../db/database';
import type {
  Channel,
  CompetitorVideo,
  WorkspaceExportBundle,
} from '../types/workspace';

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function slugifyName(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9\u0600-\u06FF]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'channel'
  );
}

export async function exportWorkspaceAsJSON(): Promise<void> {
  const [
    channels,
    categories,
    promptTemplates,
    ideas,
    episodes,
    sources,
    assets,
    competitors,
    competitorVideos,
    analytics,
    timelineEvents,
    tasks,
    notes,
    propertyDefs,
    savedViews,
    templates,
    customDatabases,
    customRecords,
    settings,
  ] = await Promise.all([
    db.channels.toArray(),
    db.categories.toArray(),
    db.promptTemplates.toArray(),
    db.ideas.toArray(),
    db.episodes.toArray(),
    db.sources.toArray(),
    db.assets.toArray(),
    db.competitors.toArray(),
    db.competitorVideos.toArray(),
    db.analytics.toArray(),
    db.timelineEvents.toArray(),
    db.tasks.toArray(),
    db.notes.toArray(),
    db.propertyDefs.toArray(),
    db.savedViews.toArray(),
    db.templates.toArray(),
    db.customDatabases.toArray(),
    db.customRecords.toArray(),
    db.settings.toArray(),
  ]);

  const bundle: WorkspaceExportBundle = {
    schemaVersion: 6,
    exportedAt: new Date().toISOString(),
    app: 'Creator Studio HQ',
    scope: 'workspace',
    data: {
      channels,
      categories,
      promptTemplates,
      ideas,
      episodes,
      sources,
      assets,
      competitors,
      competitorVideos,
      analytics,
      timelineEvents,
      tasks,
      notes,
      propertyDefs,
      savedViews,
      templates,
      customDatabases,
      customRecords,
      settings,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `creator-studio-hq-workspace-${stamp}.json`,
    JSON.stringify(bundle, null, 2),
    'application/json;charset=utf-8'
  );
}

export async function exportChannelAsJSON(channelId: string): Promise<void> {
  const channel = await db.channels.get(channelId);
  if (!channel) return;

  const [
    categories,
    promptTemplates,
    ideas,
    episodes,
    sources,
    assets,
    competitors,
    competitorVideos,
    analytics,
    timelineEvents,
    tasks,
    notes,
    propertyDefs,
    savedViews,
    templates,
    customDatabases,
    customRecords,
    settings,
  ] = await Promise.all([
    db.categories.where('channelId').equals(channelId).toArray(),
    db.promptTemplates.where('channelId').equals(channelId).toArray(),
    db.ideas.where('channelId').equals(channelId).toArray(),
    db.episodes.where('channelId').equals(channelId).toArray(),
    db.sources.where('channelId').equals(channelId).toArray(),
    db.assets.where('channelId').equals(channelId).toArray(),
    db.competitors.where('channelId').equals(channelId).toArray(),
    db.competitorVideos.where('workspaceChannelId').equals(channelId).toArray(),
    db.analytics.where('channelId').equals(channelId).toArray(),
    db.timelineEvents.where('channelId').equals(channelId).toArray(),
    db.tasks.where('channelId').equals(channelId).toArray(),
    db.notes.where('channelId').equals(channelId).toArray(),
    db.propertyDefs.where('channelId').equals(channelId).toArray(),
    db.savedViews.where('channelId').equals(channelId).toArray(),
    db.templates.where('channelId').equals(channelId).toArray(),
    db.customDatabases.where('channelId').equals(channelId).toArray(),
    db.customRecords.where('channelId').equals(channelId).toArray(),
    db.settings.toArray(),
  ]);

  const bundle: WorkspaceExportBundle = {
    schemaVersion: 6,
    exportedAt: new Date().toISOString(),
    app: 'Creator Studio HQ',
    scope: 'channel',
    sourceChannelId: channelId,
    data: {
      channels: [channel],
      categories,
      promptTemplates,
      ideas,
      episodes,
      sources,
      assets,
      competitors,
      competitorVideos,
      analytics,
      timelineEvents,
      tasks,
      notes,
      propertyDefs,
      savedViews,
      templates,
      customDatabases,
      customRecords,
      settings,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(
    `channel-${slugifyName(channel.name)}-${stamp}.json`,
    JSON.stringify(bundle, null, 2),
    'application/json;charset=utf-8'
  );
}

export function parseWorkspaceJSON(rawText: string): WorkspaceExportBundle {
  const parsed = JSON.parse(rawText) as Partial<WorkspaceExportBundle>;
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.data ||
    !Array.isArray(parsed.data.episodes) ||
    !Array.isArray(parsed.data.sources) ||
    !Array.isArray(parsed.data.timelineEvents) ||
    !Array.isArray(parsed.data.tasks) ||
    !Array.isArray(parsed.data.notes)
  ) {
    throw new Error('Invalid History Creator HQ backup schema');
  }
  return parsed as WorkspaceExportBundle;
}

const ALL_TX_TABLES = [
  db.channels,
  db.categories,
  db.promptTemplates,
  db.ideas,
  db.episodes,
  db.sources,
  db.assets,
  db.competitors,
  db.competitorVideos,
  db.analytics,
  db.timelineEvents,
  db.tasks,
  db.notes,
  db.propertyDefs,
  db.savedViews,
  db.templates,
  db.customDatabases,
  db.customRecords,
  db.settings,
];

function stampChannelIdOnArray<T extends { channelId?: string }>(
  items: T[],
  fallbackChannelId: string,
  forceOverride = false
): Array<T & { channelId: string }> {
  return items.map((item) => ({
    ...item,
    channelId: forceOverride || !item.channelId ? fallbackChannelId : item.channelId,
  }));
}

export async function importChannelBackup(
  bundle: WorkspaceExportBundle,
  mode: 'replace' | 'merge' | 'as_new_channel',
  targetChannelId?: string
): Promise<string> {
  const {
    channels = [],
    categories = [],
    promptTemplates = [],
    ideas = [],
    episodes,
    sources,
    assets = [],
    competitors = [],
    competitorVideos = [],
    analytics = [],
    timelineEvents,
    tasks,
    notes,
    propertyDefs = [],
    savedViews = [],
    templates = [],
    customDatabases = [],
    customRecords = [],
    settings,
  } = bundle.data;

  const now = Date.now();
  const sourceChannelMeta = channels[0];
  const fallbackSettings = Array.isArray(settings) && settings[0] ? settings[0] : undefined;

  if (mode === 'as_new_channel') {
    const newChannelId = createId('ch');
    const newChannel: Channel = sourceChannelMeta
      ? {
          ...sourceChannelMeta,
          id: newChannelId,
          pinned: false,
          archived: false,
          createdAt: now,
          updatedAt: now,
        }
      : {
          id: newChannelId,
          name: fallbackSettings?.channelName || 'Imported Channel',
          creatorName: fallbackSettings?.creatorName || 'Creator Studio',
          logo: '',
          banner: 'slate',
          description: '',
          language: fallbackSettings?.language ?? 'en',
          country: '',
          niche: '',
          url: '',
          timezone: 'UTC',
          currency: 'USD',
          publishingSchedule: {
            cadence: '1 video / week',
            publishDays: ['Fri'],
            publishTime: '17:00',
            notes: '',
          },
          contentStrategy: '',
          pinned: false,
          archived: false,
          createdAt: now,
          updatedAt: now,
        };

    const idMap = new Map<string, string>();
    const mapId = (oldId: string, prefix: string): string => {
      if (!oldId) return '';
      if (!idMap.has(oldId)) idMap.set(oldId, createId(prefix));
      return idMap.get(oldId)!;
    };
    const remapRef = (oldId: string): string => (oldId ? idMap.get(oldId) ?? '' : '');
    const remapCategoryRef = (oldId: string): string => (oldId ? idMap.get(oldId) ?? oldId : '');

    categories.forEach((c) => mapId(c.id, 'cat'));
    episodes.forEach((e) => mapId(e.id, 'ep'));
    sources.forEach((s) => mapId(s.id, 'src'));
    competitors.forEach((c) => mapId(c.id, 'cmp'));
    customDatabases.forEach((d) => mapId(d.id, 'cdb'));
    propertyDefs.forEach((p) => mapId(p.id, 'prop'));

    await db.transaction('rw', ALL_TX_TABLES, async () => {
      await db.channels.put(newChannel);
      if (categories.length) {
        await db.categories.bulkPut(
          categories.map((c) => ({ ...c, id: mapId(c.id, 'cat'), channelId: newChannelId }))
        );
      }
      if (promptTemplates.length) {
        await db.promptTemplates.bulkPut(
          promptTemplates.map((pt) => ({
            ...pt,
            id: createId('ptpl'),
            channelId: newChannelId,
          }))
        );
      }
      await db.sources.bulkPut(
        sources.map((s) => ({
          ...s,
          id: mapId(s.id, 'src'),
          channelId: newChannelId,
          era: remapCategoryRef(s.era),
        }))
      );
      await db.episodes.bulkPut(
        episodes.map((e) => ({
          ...e,
          id: mapId(e.id, 'ep'),
          channelId: newChannelId,
          era: remapCategoryRef(e.era),
          sourceIds: e.sourceIds.map(remapRef).filter(Boolean),
        }))
      );
      await db.ideas.bulkPut(
        ideas.map((i) => ({
          ...i,
          id: createId('idea'),
          channelId: newChannelId,
          historicalPeriod: remapCategoryRef(i.historicalPeriod),
          linkedEpisodeId: remapRef(i.linkedEpisodeId),
        }))
      );
      await db.assets.bulkPut(
        assets.map((a) => ({
          ...a,
          id: createId('ast'),
          channelId: newChannelId,
          episodeId: remapRef(a.episodeId),
        }))
      );
      await db.competitors.bulkPut(
        competitors.map((c) => ({ ...c, id: mapId(c.id, 'cmp'), channelId: newChannelId }))
      );
      await db.competitorVideos.bulkPut(
        competitorVideos.map((v) => ({
          ...v,
          id: createId('cmv'),
          workspaceChannelId: newChannelId,
          channelId: remapRef(v.channelId),
        }))
      );
      await db.analytics.bulkPut(
        analytics.map((a) => ({
          ...a,
          id: createId('anl'),
          channelId: newChannelId,
          episodeId: remapRef(a.episodeId),
        }))
      );
      await db.timelineEvents.bulkPut(
        timelineEvents.map((ev) => ({
          ...ev,
          id: createId('evt'),
          channelId: newChannelId,
          era: remapCategoryRef(ev.era),
          linkedEpisodeIds: ev.linkedEpisodeIds.map(remapRef).filter(Boolean),
        }))
      );
      await db.tasks.bulkPut(
        tasks.map((tsk) => ({
          ...tsk,
          id: createId('tsk'),
          channelId: newChannelId,
          episodeId: remapRef(tsk.episodeId),
        }))
      );
      await db.notes.bulkPut(
        notes.map((n) => ({ ...n, id: createId('note'), channelId: newChannelId }))
      );
      await db.customDatabases.bulkPut(
        customDatabases.map((d) => ({ ...d, id: mapId(d.id, 'cdb'), channelId: newChannelId }))
      );
      await db.customRecords.bulkPut(
        customRecords.map((r) => ({
          ...r,
          id: createId('crec'),
          channelId: newChannelId,
          databaseId: remapRef(r.databaseId),
        }))
      );
      await db.propertyDefs.bulkPut(
        propertyDefs.length
          ? propertyDefs.map((p) => ({
              ...p,
              id: mapId(p.id, 'prop'),
              channelId: newChannelId,
              databaseId: idMap.get(p.databaseId) ?? p.databaseId,
              relationTargetDb: p.relationTargetDb
                ? idMap.get(p.relationTargetDb) ?? p.relationTargetDb
                : undefined,
              rollupRelationPropId: p.rollupRelationPropId
                ? idMap.get(p.rollupRelationPropId) ?? p.rollupRelationPropId
                : undefined,
            }))
          : createDefaultPropertiesForChannel(newChannelId)
      );
      await db.savedViews.bulkPut(
        savedViews.length
          ? savedViews.map((v) => ({
              ...v,
              id: createId('view'),
              channelId: newChannelId,
              databaseId: idMap.get(v.databaseId) ?? v.databaseId,
            }))
          : createDefaultViewsForChannel(newChannelId)
      );
      await db.templates.bulkPut(
        templates.map((tpl) => ({ ...tpl, id: createId('tpl'), channelId: newChannelId }))
      );
    });

    return newChannelId;
  }

  // Replacing or merging into an explicit existing channel
  const destChannelId = targetChannelId || sourceChannelMeta?.id || 'ch_default';
  if (mode === 'replace') {
    await clearChannelData(destChannelId);
  }

  await db.transaction('rw', ALL_TX_TABLES, async () => {
    const existingTarget = await db.channels.get(destChannelId);
    if (!existingTarget && sourceChannelMeta) {
      await db.channels.put({ ...sourceChannelMeta, id: destChannelId, updatedAt: now });
    } else if (existingTarget && mode === 'replace' && sourceChannelMeta) {
      await db.channels.put({ ...sourceChannelMeta, id: destChannelId, updatedAt: now });
    }

    if (categories.length) {
      await db.categories.bulkPut(
        categories.map((c) => ({ ...c, channelId: destChannelId }))
      );
    }
    if (promptTemplates.length) {
      await db.promptTemplates.bulkPut(
        promptTemplates.map((pt) => ({ ...pt, channelId: destChannelId }))
      );
    }
    await db.ideas.bulkPut(stampChannelIdOnArray(ideas, destChannelId, true));
    await db.episodes.bulkPut(stampChannelIdOnArray(episodes, destChannelId, true));
    await db.sources.bulkPut(stampChannelIdOnArray(sources, destChannelId, true));
    await db.assets.bulkPut(stampChannelIdOnArray(assets, destChannelId, true));
    await db.competitors.bulkPut(stampChannelIdOnArray(competitors, destChannelId, true));
    await db.competitorVideos.bulkPut(
      competitorVideos.map((v) => ({ ...v, workspaceChannelId: destChannelId }))
    );
    await db.analytics.bulkPut(stampChannelIdOnArray(analytics, destChannelId, true));
    await db.timelineEvents.bulkPut(stampChannelIdOnArray(timelineEvents, destChannelId, true));
    await db.tasks.bulkPut(stampChannelIdOnArray(tasks, destChannelId, true));
    await db.notes.bulkPut(stampChannelIdOnArray(notes, destChannelId, true));
    await db.propertyDefs.bulkPut(stampChannelIdOnArray(propertyDefs, destChannelId, true));
    await db.savedViews.bulkPut(stampChannelIdOnArray(savedViews, destChannelId, true));
    await db.templates.bulkPut(stampChannelIdOnArray(templates, destChannelId, true));
    await db.customDatabases.bulkPut(stampChannelIdOnArray(customDatabases, destChannelId, true));
    await db.customRecords.bulkPut(stampChannelIdOnArray(customRecords, destChannelId, true));
  });

  return destChannelId;
}

export async function importWorkspaceBundle(
  bundle: WorkspaceExportBundle,
  mode: 'replace' | 'merge',
  fallbackActiveChannelId?: string
): Promise<string | undefined> {
  // If importing a channel-scoped backup OR legacy single-channel backup into merge/new channel
  if (bundle.scope === 'channel') {
    return importChannelBackup(
      bundle,
      mode === 'replace' ? 'replace' : 'merge',
      fallbackActiveChannelId
    );
  }

  const {
    channels = [],
    categories = [],
    promptTemplates = [],
    ideas = [],
    episodes,
    sources,
    assets = [],
    competitors = [],
    competitorVideos = [],
    analytics = [],
    timelineEvents,
    tasks,
    notes,
    propertyDefs = [],
    savedViews = [],
    templates = [],
    customDatabases = [],
    customRecords = [],
    settings,
  } = bundle.data;

  const now = Date.now();
  const hasChannels = Array.isArray(channels) && channels.length > 0;
  const legacySettings = Array.isArray(settings) && settings.length > 0 ? settings[0] : undefined;
  const fallbackChannelId =
    (hasChannels ? channels[0].id : undefined) ||
    fallbackActiveChannelId ||
    legacySettings?.activeChannelId ||
    'ch_default';

  const resolvedChannels: Channel[] = hasChannels
    ? channels
    : [
        {
          id: fallbackChannelId,
          name: legacySettings?.channelName || 'Creator Studio HQ',
          creatorName: legacySettings?.creatorName || 'Creator Studio',
          logo: '',
          banner: 'slate',
          description: '',
          language: legacySettings?.language ?? 'en',
          country: '',
          niche: '',
          url: '',
          timezone: 'UTC',
          currency: 'USD',
          publishingSchedule: {
            cadence: '1 video / week',
            publishDays: ['Fri'],
            publishTime: '17:00',
            notes: '',
          },
          contentStrategy: '',
          pinned: true,
          archived: false,
          createdAt: now,
          updatedAt: now,
        },
      ];

  await db.transaction('rw', ALL_TX_TABLES, async () => {
    if (mode === 'replace') {
      await db.channels.clear();
      await db.categories.clear();
      await db.promptTemplates.clear();
      await db.ideas.clear();
      await db.episodes.clear();
      await db.sources.clear();
      await db.assets.clear();
      await db.competitors.clear();
      await db.competitorVideos.clear();
      await db.analytics.clear();
      await db.timelineEvents.clear();
      await db.tasks.clear();
      await db.notes.clear();
      await db.propertyDefs.clear();
      await db.savedViews.clear();
      await db.templates.clear();
      await db.customDatabases.clear();
      await db.customRecords.clear();
    }

    await db.channels.bulkPut(resolvedChannels);
    if (categories.length) {
      await db.categories.bulkPut(
        categories.map((c) => ({
          ...c,
          channelId: c.channelId === null ? null : c.channelId || fallbackChannelId,
        }))
      );
    }
    if (promptTemplates.length) {
      await db.promptTemplates.bulkPut(
        promptTemplates.map((pt) => ({
          ...pt,
          channelId: pt.channelId === null ? null : pt.channelId || fallbackChannelId,
        }))
      );
    }
    if (ideas.length) await db.ideas.bulkPut(stampChannelIdOnArray(ideas, fallbackChannelId));
    if (episodes.length)
      await db.episodes.bulkPut(stampChannelIdOnArray(episodes, fallbackChannelId));
    if (sources.length) await db.sources.bulkPut(stampChannelIdOnArray(sources, fallbackChannelId));
    if (assets.length) await db.assets.bulkPut(stampChannelIdOnArray(assets, fallbackChannelId));
    if (competitors.length)
      await db.competitors.bulkPut(stampChannelIdOnArray(competitors, fallbackChannelId));
    if (competitorVideos.length) {
      await db.competitorVideos.bulkPut(
        competitorVideos.map((v: CompetitorVideo) => ({
          ...v,
          workspaceChannelId: v.workspaceChannelId || fallbackChannelId,
        }))
      );
    }
    if (analytics.length)
      await db.analytics.bulkPut(stampChannelIdOnArray(analytics, fallbackChannelId));
    if (timelineEvents.length)
      await db.timelineEvents.bulkPut(stampChannelIdOnArray(timelineEvents, fallbackChannelId));
    if (tasks.length) await db.tasks.bulkPut(stampChannelIdOnArray(tasks, fallbackChannelId));
    if (notes.length) await db.notes.bulkPut(stampChannelIdOnArray(notes, fallbackChannelId));
    if (propertyDefs.length)
      await db.propertyDefs.bulkPut(stampChannelIdOnArray(propertyDefs, fallbackChannelId));
    if (savedViews.length)
      await db.savedViews.bulkPut(stampChannelIdOnArray(savedViews, fallbackChannelId));
    if (templates.length)
      await db.templates.bulkPut(stampChannelIdOnArray(templates, fallbackChannelId));
    if (customDatabases.length)
      await db.customDatabases.bulkPut(stampChannelIdOnArray(customDatabases, fallbackChannelId));
    if (customRecords.length)
      await db.customRecords.bulkPut(stampChannelIdOnArray(customRecords, fallbackChannelId));

    if (mode === 'replace') {
      const nextActiveId = resolvedChannels[0]?.id ?? fallbackChannelId;
      await db.settings.put({
        ...(legacySettings ?? {
          id: 'singleton',
          channelName: resolvedChannels[0]?.name || 'History Creator HQ',
          creatorName: resolvedChannels[0]?.creatorName || 'Editorial Studio',
          language: resolvedChannels[0]?.language ?? 'en',
          theme: 'light',
          customVideoProperties: [],
          seeded: true,
          updatedAt: now,
        }),
        id: 'singleton',
        activeChannelId: nextActiveId,
        seeded: true,
        updatedAt: now,
      });
    }
  });

  return resolvedChannels[0]?.id ?? fallbackChannelId;
}

function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportDatabaseAsCSV(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | undefined | null>>
): void {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  triggerDownload(filename, csvContent, 'text/csv;charset=utf-8;');
}
