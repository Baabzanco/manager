import Dexie, { type Table } from 'dexie';
import type {
  AnalyticsSnapshot,
  Channel,
  CompetitorChannel,
  CompetitorVideo,
  ContentIdea,
  CoverId,
  CustomDatabase,
  CustomPropertyDef,
  CustomRecord,
  Episode,
  LegacyHistoricalEra,
  PageTemplate,
  ProductionAsset,
  ProductionStage,
  ProductionTask,
  PromptTemplate,
  ResearchSource,
  SavedDatabaseView,
  TimelineEvent,
  WorkspaceCategory,
  WorkspaceNote,
  WorkspaceSettings,
} from '../types/workspace';
import {
  LEGACY_ERA_COLORS,
  LEGACY_ERA_ICONS,
  LEGACY_ERA_KEYS,
  LEGACY_ERA_LABELS_EN,
  LEGACY_ERA_LABELS_FA,
} from '../utils/categoryHelpers';

export const DEFAULT_CHANNEL_ID = 'ch_chronicle_map';
export const SECOND_CHANNEL_ID = 'ch_tarikh_persia';

export const PRODUCTION_STAGES: ProductionStage[] = [
  'idea',
  'researching',
  'scripting',
  'fact_check',
  'voiceover',
  'visual_generation',
  'editing',
  'thumbnail_seo',
  'scheduled',
  'published',
  'analytics_review',
];

export const COVER_ASSETS: Record<CoverId, { image?: string; gradient: string }> = {
  none: {
    gradient: 'bg-neutral-100 dark:bg-neutral-800/60',
  },
  relief: {
    image: '/src/assets/images/cover_ancient_relief_1797939169982.jpg',
    gradient: 'bg-gradient-to-br from-stone-700 via-stone-800 to-neutral-900',
  },
  atlas: {
    image: '/src/assets/images/cover_cartography_atlas_1797939169332.jpg',
    gradient: 'bg-gradient-to-br from-amber-900/80 via-stone-800 to-neutral-900',
  },
  library: {
    image: '/src/assets/images/cover_archival_library_1797939169406.jpg',
    gradient: 'bg-gradient-to-br from-neutral-800 via-stone-900 to-neutral-950',
  },
  slate: {
    gradient: 'bg-gradient-to-r from-slate-800 via-slate-700 to-zinc-800',
  },
  parchment: {
    gradient:
      'bg-gradient-to-r from-stone-300 via-amber-100/70 to-stone-200 dark:from-stone-800 dark:via-amber-950/50 dark:to-stone-900',
  },
};

export const DEFAULT_CUSTOM_VIDEO_PROPERTIES: CustomPropertyDef[] = [
  { id: 'prop_narrator', databaseId: 'episodes', name: 'Host / Narrator', type: 'text' },
  {
    id: 'prop_map_level',
    databaseId: 'episodes',
    name: 'Production Complexity',
    type: 'select',
    options: ['Simple', 'Standard', 'Advanced'],
  },
  {
    id: 'prop_tags',
    databaseId: 'episodes',
    name: 'Tags',
    type: 'multi_select',
    options: ['Evergreen', 'Trending', 'Deep Dive', 'Tutorial', 'Review'],
  },
  {
    id: 'prop_fact_checked',
    databaseId: 'episodes',
    name: 'Verified',
    type: 'checkbox',
  },
  {
    id: 'prop_sources_rollup',
    databaseId: 'episodes',
    name: 'Sources Count',
    type: 'rollup',
    relationTargetDb: 'sources',
    rollupRelationPropId: '__builtin_sources',
    rollupTargetPropKey: '__title',
    rollupAggregation: 'count',
  },
  {
    id: 'prop_tasks_rollup',
    databaseId: 'episodes',
    name: 'Linked Tasks',
    type: 'rollup',
    relationTargetDb: 'tasks',
    rollupRelationPropId: '__builtin_tasks',
    rollupTargetPropKey: '__title',
    rollupAggregation: 'count',
  },
];

export function createId(prefix = 'item'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultPropertiesForChannel(channelId: string): CustomPropertyDef[] {
  return DEFAULT_CUSTOM_VIDEO_PROPERTIES.map((prop) => ({
    ...prop,
    id: `${prop.id}_${channelId}`,
    channelId,
  }));
}

export function isLegacyEraKey(value: unknown): value is LegacyHistoricalEra {
  return typeof value === 'string' && (LEGACY_ERA_KEYS as readonly string[]).includes(value);
}

export function createDefaultCategoriesForChannel(
  channelId: string,
  language: 'en' | 'fa'
): WorkspaceCategory[] {
  const now = Date.now();
  const labels = language === 'fa' ? LEGACY_ERA_LABELS_FA : LEGACY_ERA_LABELS_EN;
  return LEGACY_ERA_KEYS.map((key) => ({
    id: `cat_${channelId}_${key}`,
    channelId,
    name: labels[key],
    description: undefined,
    color: LEGACY_ERA_COLORS[key],
    icon: LEGACY_ERA_ICONS[key],
    createdAt: now,
    updatedAt: now,
  }));
}

/**
 * General categories are never forced onto the workspace by default.
 * Users explicitly create General categories only when they want shared tags across channels.
 */
export function createDefaultGeneralCategories(): WorkspaceCategory[] {
  return [];
}

export function createDefaultViewsForChannel(channelId: string): SavedDatabaseView[] {
  const now = Date.now();
  return [
    {
      id: createId('view'),
      channelId,
      databaseId: 'episodes',
      name: 'Pipeline Board',
      layout: 'board',
      filters: [],
      sorts: [{ id: createId('srt'), propertyKey: 'targetDate', direction: 'asc' }],
      groupBy: 'stage',
      showArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('view'),
      channelId,
      databaseId: 'episodes',
      name: 'All Videos Table',
      layout: 'table',
      filters: [],
      sorts: [{ id: createId('srt'), propertyKey: 'targetDate', direction: 'asc' }],
      groupBy: '',
      showArchived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('view'),
      channelId,
      databaseId: 'episodes',
      name: 'Release Calendar',
      layout: 'calendar',
      filters: [],
      sorts: [],
      groupBy: '',
      showArchived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

class HistoryCreatorDB extends Dexie {
  channels!: Table<Channel, string>;
  categories!: Table<WorkspaceCategory, string>;
  promptTemplates!: Table<PromptTemplate, string>;
  ideas!: Table<ContentIdea, string>;
  episodes!: Table<Episode, string>;
  sources!: Table<ResearchSource, string>;
  assets!: Table<ProductionAsset, string>;
  competitors!: Table<CompetitorChannel, string>;
  competitorVideos!: Table<CompetitorVideo, string>;
  analytics!: Table<AnalyticsSnapshot, string>;
  timelineEvents!: Table<TimelineEvent, string>;
  tasks!: Table<ProductionTask, string>;
  notes!: Table<WorkspaceNote, string>;
  propertyDefs!: Table<CustomPropertyDef, string>;
  savedViews!: Table<SavedDatabaseView, string>;
  templates!: Table<PageTemplate, string>;
  customDatabases!: Table<CustomDatabase, string>;
  customRecords!: Table<CustomRecord, string>;
  settings!: Table<WorkspaceSettings, string>;

  constructor() {
    super('HistoryCreatorHQ_DB');
    this.version(1).stores({
      episodes: 'id, stage, era, format, targetDate, series, pinned, updatedAt',
      sources: 'id, sourceType, era, verification, author, updatedAt',
      timelineEvents: 'id, yearSort, era, region, updatedAt',
      tasks: 'id, status, priority, category, dueDate, episodeId, updatedAt',
      notes: 'id, category, pinned, updatedAt',
      settings: 'id',
    });
    this.version(2)
      .stores({
        ideas: 'id, civilization, historicalPeriod, demand, competition, priority, status, updatedAt',
        episodes: 'id, stage, era, format, targetDate, series, pinned, updatedAt',
        sources: 'id, sourceType, era, verification, reliabilityRating, author, updatedAt',
        assets: 'id, assetType, status, episodeId, updatedAt',
        competitors: 'id, name, updatedAt',
        competitorVideos: 'id, channelId, views, publishedDate, updatedAt',
        analytics: 'id, episodeId, window, recordedDate, updatedAt',
        timelineEvents: 'id, yearSort, era, region, updatedAt',
        tasks: 'id, status, priority, category, dueDate, episodeId, updatedAt',
        notes: 'id, category, pinned, updatedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        await tx
          .table('sources')
          .toCollection()
          .modify((src: ResearchSource) => {
            if (typeof src.reliabilityRating !== 'number') {
              src.reliabilityRating =
                src.verification === 'verified' ? 5 : src.verification === 'cross_check' ? 3 : 2;
            }
          });
      });
    this.version(3).stores({
      ideas: 'id, civilization, historicalPeriod, demand, competition, priority, status, archived, updatedAt',
      episodes: 'id, stage, era, format, targetDate, series, pinned, archived, updatedAt',
      sources: 'id, sourceType, era, verification, reliabilityRating, author, archived, updatedAt',
      assets: 'id, assetType, status, episodeId, archived, updatedAt',
      competitors: 'id, name, archived, updatedAt',
      competitorVideos: 'id, channelId, views, publishedDate, archived, updatedAt',
      analytics: 'id, episodeId, window, recordedDate, updatedAt',
      timelineEvents: 'id, yearSort, era, region, archived, updatedAt',
      tasks: 'id, status, priority, category, dueDate, episodeId, archived, updatedAt',
      notes: 'id, category, pinned, archived, updatedAt',
      propertyDefs: 'id, databaseId, type',
      savedViews: 'id, databaseId, layout, updatedAt',
      templates: 'id, targetDatabase, updatedAt',
      customDatabases: 'id, name, updatedAt',
      customRecords: 'id, databaseId, archived, updatedAt',
      settings: 'id',
    });
    this.version(4)
      .stores({
        channels: 'id, name, language, niche, pinned, archived, updatedAt',
        ideas: 'id, channelId, civilization, historicalPeriod, demand, competition, priority, status, archived, updatedAt',
        episodes: 'id, channelId, stage, era, format, targetDate, series, pinned, archived, updatedAt',
        sources: 'id, channelId, sourceType, era, verification, reliabilityRating, author, archived, updatedAt',
        assets: 'id, channelId, assetType, status, episodeId, archived, updatedAt',
        competitors: 'id, channelId, name, archived, updatedAt',
        competitorVideos: 'id, workspaceChannelId, channelId, views, publishedDate, archived, updatedAt',
        analytics: 'id, channelId, episodeId, window, recordedDate, updatedAt',
        timelineEvents: 'id, channelId, yearSort, era, region, archived, updatedAt',
        tasks: 'id, channelId, status, priority, category, dueDate, episodeId, archived, updatedAt',
        notes: 'id, channelId, category, pinned, archived, updatedAt',
        propertyDefs: 'id, channelId, databaseId, type',
        savedViews: 'id, channelId, databaseId, layout, updatedAt',
        templates: 'id, channelId, targetDatabase, updatedAt',
        customDatabases: 'id, channelId, name, updatedAt',
        customRecords: 'id, channelId, databaseId, archived, updatedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const existingSettings = (await tx.table('settings').get('singleton')) as
          | WorkspaceSettings
          | undefined;
        const channelsCount = await tx.table('channels').count();
        const epCount = await tx.table('episodes').count();
        const ideasCount = await tx.table('ideas').count();

        if (channelsCount === 0 && (existingSettings || epCount > 0 || ideasCount > 0)) {
          const now = Date.now();
          const migratedChannelId = existingSettings?.activeChannelId || 'ch_default';
          const defaultChannel: Channel = {
            id: migratedChannelId,
            name: existingSettings?.channelName || 'History Creator HQ',
            creatorName: existingSettings?.creatorName || 'Editorial Studio',
            logo: '',
            banner: 'library',
            description: 'Migrated YouTube channel workspace.',
            language: existingSettings?.language ?? 'en',
            country: 'United States',
            niche: 'History Documentaries',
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
          };
          await tx.table('channels').put(defaultChannel);

          const channelScopedTables = [
            'ideas',
            'episodes',
            'sources',
            'assets',
            'competitors',
            'analytics',
            'timelineEvents',
            'tasks',
            'notes',
            'propertyDefs',
            'savedViews',
            'templates',
            'customDatabases',
            'customRecords',
          ];

          for (const tbl of channelScopedTables) {
            await tx
              .table(tbl)
              .toCollection()
              .modify((rec: { channelId?: string }) => {
                if (!rec.channelId) {
                  rec.channelId = migratedChannelId;
                }
              });
          }

          await tx
            .table('competitorVideos')
            .toCollection()
            .modify((rec: { workspaceChannelId?: string }) => {
              if (!rec.workspaceChannelId) {
                rec.workspaceChannelId = migratedChannelId;
              }
            });

          if (existingSettings) {
            await tx.table('settings').put({
              ...existingSettings,
              activeChannelId: migratedChannelId,
              updatedAt: now,
            });
          }
        }
      });
    this.version(5)
      .stores({
        channels: 'id, name, language, niche, pinned, archived, updatedAt',
        categories: 'id, channelId, name, updatedAt',
        ideas: 'id, channelId, civilization, historicalPeriod, demand, competition, priority, status, archived, updatedAt',
        episodes: 'id, channelId, stage, era, format, targetDate, series, pinned, archived, updatedAt',
        sources: 'id, channelId, sourceType, era, verification, reliabilityRating, author, archived, updatedAt',
        assets: 'id, channelId, assetType, status, episodeId, archived, updatedAt',
        competitors: 'id, channelId, name, archived, updatedAt',
        competitorVideos: 'id, workspaceChannelId, channelId, views, publishedDate, archived, updatedAt',
        analytics: 'id, channelId, episodeId, window, recordedDate, updatedAt',
        timelineEvents: 'id, channelId, yearSort, era, region, archived, updatedAt',
        tasks: 'id, channelId, status, priority, category, dueDate, episodeId, archived, updatedAt',
        notes: 'id, channelId, category, pinned, archived, updatedAt',
        propertyDefs: 'id, channelId, databaseId, type',
        savedViews: 'id, channelId, databaseId, layout, updatedAt',
        templates: 'id, channelId, targetDatabase, updatedAt',
        customDatabases: 'id, channelId, name, updatedAt',
        customRecords: 'id, channelId, databaseId, archived, updatedAt',
        settings: 'id',
      })
      .upgrade(async (tx) => {
        const now = Date.now();
        const channels = (await tx.table('channels').toArray()) as Channel[];
        const channelLangMap = new Map<string, 'en' | 'fa'>();
        for (const ch of channels) {
          channelLangMap.set(ch.id, ch.language === 'fa' ? 'fa' : 'en');
        }

        const catTable = tx.table('categories');
        const ensureChannelCat = async (chId: string, eraKey: LegacyHistoricalEra) => {
          const id = `cat_${chId}_${eraKey}`;
          const exists = await catTable.get(id);
          if (!exists) {
            const lang = channelLangMap.get(chId) ?? 'en';
            const labels = lang === 'fa' ? LEGACY_ERA_LABELS_FA : LEGACY_ERA_LABELS_EN;
            await catTable.put({
              id,
              channelId: chId,
              name: labels[eraKey],
              color: LEGACY_ERA_COLORS[eraKey],
              icon: LEGACY_ERA_ICONS[eraKey],
              createdAt: now,
              updatedAt: now,
            } satisfies WorkspaceCategory);
          }
          return id;
        };

        const ensureGeneralCat = async (eraKey: LegacyHistoricalEra) => {
          const exists = await catTable.get(eraKey);
          if (!exists) {
            await catTable.put({
              id: eraKey,
              channelId: null,
              name: LEGACY_ERA_LABELS_EN[eraKey],
              color: LEGACY_ERA_COLORS[eraKey],
              icon: LEGACY_ERA_ICONS[eraKey],
              createdAt: now,
              updatedAt: now,
            } satisfies WorkspaceCategory);
          }
          return eraKey;
        };

        // Pre-create starter categories for every existing channel
        for (const ch of channels) {
          for (const key of LEGACY_ERA_KEYS) {
            await ensureChannelCat(ch.id, key);
          }
        }

        const migrateTable = async (tableName: string, field: 'historicalPeriod' | 'era') => {
          const rows = (await tx.table(tableName).toArray()) as Array<
            Record<string, unknown> & { id: string; channelId?: string }
          >;
          for (const row of rows) {
            const currentVal = row[field];
            if (!isLegacyEraKey(currentVal)) continue;
            if (row.channelId && channelLangMap.has(row.channelId)) {
              const nextId = await ensureChannelCat(row.channelId, currentVal);
              await tx.table(tableName).update(row.id, { [field]: nextId });
            } else {
              // Missing or unknown channelId: do not guess — preserve as General category
              await ensureGeneralCat(currentVal);
            }
          }
        };

        await migrateTable('ideas', 'historicalPeriod');
        await migrateTable('episodes', 'era');
        await migrateTable('sources', 'era');
        await migrateTable('timelineEvents', 'era');
      });
    this.version(6).stores({
      channels: 'id, name, language, niche, pinned, archived, updatedAt',
      categories: 'id, channelId, name, updatedAt',
      promptTemplates: 'id, channelId, category, name, updatedAt',
      ideas: 'id, channelId, civilization, historicalPeriod, demand, competition, priority, status, archived, updatedAt',
      episodes: 'id, channelId, stage, era, format, targetDate, series, pinned, archived, updatedAt',
      sources: 'id, channelId, sourceType, era, verification, reliabilityRating, author, archived, updatedAt',
      assets: 'id, channelId, assetType, status, episodeId, archived, updatedAt',
      competitors: 'id, channelId, name, archived, updatedAt',
      competitorVideos: 'id, workspaceChannelId, channelId, views, publishedDate, archived, updatedAt',
      analytics: 'id, channelId, episodeId, window, recordedDate, updatedAt',
      timelineEvents: 'id, channelId, yearSort, era, region, archived, updatedAt',
      tasks: 'id, channelId, status, priority, category, dueDate, episodeId, archived, updatedAt',
      notes: 'id, channelId, category, pinned, archived, updatedAt',
      propertyDefs: 'id, channelId, databaseId, type',
      savedViews: 'id, channelId, databaseId, layout, updatedAt',
      templates: 'id, channelId, targetDatabase, updatedAt',
      customDatabases: 'id, channelId, name, updatedAt',
      customRecords: 'id, channelId, databaseId, archived, updatedAt',
      settings: 'id',
    });
  }
}

export const db = new HistoryCreatorDB();

export function getSeedData() {
  const now = Date.now();
  const day = 86400000;
  const isoOffset = (daysFromNow: number) => {
    const d = new Date(now + daysFromNow * day);
    return d.toISOString().slice(0, 10);
  };

  const sources: ResearchSource[] = [
    {
      id: 'src_arrian_anabasis',
      title: 'The Anabasis of Alexander (Books III–IV)',
      author: 'Arrian of Nicomedia (trans. P.A. Brunt)',
      sourceType: 'primary',
      era: 'classical',
      region: 'Persia / Mediterranean',
      yearPeriod: '2nd Century CE (covering 330 BCE)',
      verification: 'verified',
      reliabilityRating: 5,
      url: 'https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Arrian/home.html',
      citation: 'Arrian, Anabasis Alexandri, Book III.18.11–12 (Loeb Classical Library).',
      keyQuotes:
        'He burnt the Persian palace, though Parmenion urged him to preserve it, arguing it was not wise to destroy what was now his own property.',
      notes:
        'Crucial contrast between Arrian (political reprisal account) and Diodorus Siculus / Plutarch (banquet/Thais narrative). Cite both perspectives in the documentary.',
      createdAt: now - 12 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'src_briant_cyrus',
      title: 'From Cyrus to Alexander: A History of the Persian Empire',
      author: 'Pierre Briant',
      sourceType: 'book',
      era: 'antiquity',
      region: 'Achaemenid Empire',
      yearPeriod: '550–330 BCE',
      verification: 'verified',
      reliabilityRating: 5,
      url: '',
      citation:
        'Briant, P. (2002). From Cyrus to Alexander: A History of the Persian Empire. Eisenbrauns.',
      keyQuotes:
        'The Persepolis Fortification Tablets reveal an intricate administrative apparatus sustaining royal courts, artisans, and provincial garrisons across the plateau.',
      notes:
        'Essential modern academic synthesis. Check Chapter 11 for the logistics of the Royal Road and treasury reserves at Susa and Persepolis.',
      createdAt: now - 10 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'src_al_masudi',
      title: 'Muruj al-Dhahab (The Meadows of Gold)',
      author: 'Al-Masudi',
      sourceType: 'primary',
      era: 'medieval',
      region: 'Abbasid Caliphate / Baghdad',
      yearPeriod: '10th Century CE',
      verification: 'verified',
      reliabilityRating: 4,
      url: '',
      citation: 'Al-Masudi, Muruj al-Dhahab wa-Maadin al-Jawhar, Vol. IV.',
      keyQuotes:
        'Scholarly translations at Bayt al-Hikma drew manuscripts from Syriac, Sanskrit, and Greek traditions into a living scientific enterprise.',
      notes:
        'Cross-reference with Dimitri Gutas "Greek Thought, Arabic Culture" to avoid over-romanticizing the translation movement.',
      createdAt: now - 9 * day,
      updatedAt: now - 4 * day,
    },
    {
      id: 'src_pigafetta',
      title: 'The First Voyage Round the World',
      author: 'Antonio Pigafetta',
      sourceType: 'primary',
      era: 'early_modern',
      region: 'Atlantic / Pacific Oceans',
      yearPeriod: '1519–1522 CE',
      verification: 'cross_check',
      reliabilityRating: 4,
      url: '',
      citation: 'Pigafetta, A. (1525). Relazione del primo viaggio intorno al mondo.',
      keyQuotes:
        'We remained three months and twenty days without taking in any fresh provisions; we ate biscuit that was no longer biscuit, but powder of biscuits swarming with worms.',
      notes:
        'Primary eyewitness journal of the Magellan-Elcano expedition. Verify crew mortality counts against Seville Casa de Contratación manifests.',
      createdAt: now - 7 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'src_silk_road_map',
      title: 'Caravanserai Networks of Khorasan & Transoxiana (Archival Survey)',
      author: 'UNESCO Silk Roads Archaeological Archive',
      sourceType: 'archive',
      era: 'medieval',
      region: 'Central Asia & Khorasan',
      yearPeriod: '11th–15th Century CE',
      verification: 'verified',
      reliabilityRating: 5,
      url: '',
      citation: 'UNESCO Silk Roads Programme — Ribat-i Sharaf & Daye Hatun Architectural Dossier.',
      keyQuotes:
        'Spaced roughly 30 kilometers apart—a single day’s camel march—fortified caravanserais functioned as banks, hostels, and intelligence hubs.',
      notes: 'Great architectural floorplans to recreate in our map explainer sequence.',
      createdAt: now - 6 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const ideas: ContentIdea[] = [
    {
      id: 'idea_royal_road',
      title: 'How Persian Couriers Delivered Messages 2,700 km in Seven Days',
      civilization: 'Achaemenid Persia',
      historicalPeriod: 'antiquity',
      storyAngle: 'Logistics & communication engineering: relay stations vs. snow and terrain',
      demand: 'high',
      competition: 'low',
      priority: 'high',
      status: 'approved',
      notes: 'Pair Herodotus VIII.98 quote with elevation profile map across Anatolia to Susa.',
      linkedEpisodeId: '',
      createdAt: now - 9 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'idea_persepolis_fire',
      title: 'Why Alexander Burned Persepolis: Accident or Calculated Revenge?',
      civilization: 'Achaemenid Persia / Macedon',
      historicalPeriod: 'classical',
      storyAngle: 'Forensic comparison of rival ancient chronicles and charred archaeology',
      demand: 'high',
      competition: 'medium',
      priority: 'high',
      status: 'in_production',
      notes: 'Already promoted to Production Pipeline.',
      linkedEpisodeId: 'ep_persepolis_330',
      createdAt: now - 14 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'idea_qanat_engineering',
      title: 'Qanats: How Ancient Desert Engineers Built Gravity Aqueducts Underground',
      civilization: 'Ancient Iran & Near East',
      historicalPeriod: 'antiquity',
      storyAngle: 'Subsurface surveying without laser levels or pumps—how it lasted 3,000 years',
      demand: 'high',
      competition: 'low',
      priority: 'medium',
      status: 'evaluating',
      notes: 'Need cross-section diagrams showing mother well and sloping tunnel gradient.',
      linkedEpisodeId: '',
      createdAt: now - 6 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'idea_venice_spices',
      title: 'The Mamluk-Venetian Spice Monopoly Before Vasco da Gama',
      civilization: 'Venice & Mamluk Egypt',
      historicalPeriod: 'medieval',
      storyAngle: 'Economic history: why pepper cost more than silver in 15th-century Bruges',
      demand: 'medium',
      competition: 'low',
      priority: 'medium',
      status: 'backlog',
      notes: 'Great follow-up to the Silk Road caravanserai video.',
      linkedEpisodeId: '',
      createdAt: now - 4 * day,
      updatedAt: now - 4 * day,
    },
  ];

  const episodes: Episode[] = [
    {
      id: 'ep_persepolis_330',
      title: 'The Last Night of Persepolis: Why Alexander Burned the Persian Capital',
      series: 'Ancient Empires',
      civilization: 'Achaemenid Persia',
      topic: 'Military & Sieges',
      era: 'classical',
      stage: 'scripting',
      format: 'documentary',
      targetDate: isoOffset(9),
      durationMinutes: 28,
      brief:
        'A forensic historical documentary examining how Persepolis functioned as the ceremonial treasury of the Achaemenid Empire, why Alexander the Great held it intact for four months, and why the palace complex suddenly burned in May 330 BCE.',
      storyAngle:
        'Forensic clash of rival chronicles: Arrian’s deliberate political signal vs. Diodorus & Plutarch’s drunken symposium—tested against 1930s Oriental Institute charcoal archaeology.',
      alternativeTitles: [
        'Why Alexander the Great Really Burned Persepolis (330 BCE)',
        'The Night Persepolis Fell: Accident or Calculated Revenge?',
        '120,000 Talents of Silver: Inside the Fall of Persepolis',
      ],
      hook: 'In the spring of 330 BCE, 120,000 talents of silver sat in the Persepolis treasury—yet within weeks, the cedar roofs of the Apadana were ash.',
      thumbnailConcept:
        'Split composition: charred limestone column at dusk on left, intact Apadana relief glowing with torchlight on right. Minimal serif title: "330 BCE".',
      thumbnailConcepts: [
        {
          id: 'thc_1',
          label: 'Concept A — Split Fire & Stone',
          overlayText: '330 BCE',
          visualComposition:
            'Split composition: charred limestone column at dusk on left, intact Apadana relief glowing with torchlight on right.',
          imageUrl: '/src/assets/images/cover_ancient_relief_1797939169982.jpg',
          selected: true,
        },
        {
          id: 'thc_2',
          label: 'Concept B — Map & Treasure',
          overlayText: 'WHY IT BURNED',
          visualComposition:
            'Top-down burnt parchment map of Fars with glowing silver coins and crimson flame vignette.',
          selected: false,
        },
      ],
      historicalTimeline: [
        {
          id: 'ht_1',
          yearLabel: '518 BCE',
          event: 'Darius I begins monumental terrace construction at Parsa (Persepolis).',
          location: 'Marvdasht Plain, Fars',
          notes: 'Verify foundation plaques in gold and silver from Apadana.',
        },
        {
          id: 'ht_2',
          yearLabel: 'Jan 330 BCE',
          event: 'Alexander forces the Persian Gates and enters Persepolis unopposed.',
          location: 'Persian Gates / Persepolis',
          notes: 'Cross-reference Ariobarzanes defense duration.',
        },
        {
          id: 'ht_3',
          yearLabel: 'May 330 BCE',
          event: 'Fire consumes the Palace of Xerxes, Treasury, and Apadana cedar roofs.',
          location: 'Persepolis Royal Terrace',
          notes: 'Coincides with dismissal of Greek allied contingents.',
        },
      ],
      factCheckNotes: [
        {
          id: 'fcn_1',
          claim: 'Treasury bullion weighed ~120,000 talents (~3,000+ metric tons of silver).',
          status: 'verified',
          sourceRef: 'Diodorus Siculus XVII.71.1 / Briant Ch. 11',
          notes: 'Note ancient chroniclers likely combined Susa and Persepolis reserves; clarify in script.',
        },
        {
          id: 'fcn_2',
          claim: 'Charcoal ash layer measured up to 1 meter deep in the Hundred Columns Hall.',
          status: 'verified',
          sourceRef: 'Erich Schmidt Oriental Institute Excavation Report',
          notes: 'Confirmed by melted bronze arrowheads and cracked limestone column bases.',
        },
        {
          id: 'fcn_3',
          claim: 'Thais of Athens physically lit the first torch during the banquet.',
          status: 'disputed',
          sourceRef: 'Plutarch Alex. 38 vs. Arrian III.18.11',
          notes: 'Present explicitly as Cleitarchus tradition vs. Ptolemy/Aristobulus tradition.',
        },
      ],
      voiceoverInfo: {
        narrator: 'Studio Host',
        toneAndPacing: 'Measured, cinematic documentary cadence (~135 wpm). Pause 1.5s before primary quotes.',
        micSetup: 'Shure SM7B + Cloudlifter / 48kHz 24-bit WAV',
        recordingDate: isoOffset(3),
        durationEstimate: '28:00',
        status: 'not_started',
        notes: 'Pronunciation guide: Parsa (PAR-sah), Apadana (ah-pah-DAH-nah), Ariobarzanes.',
      },
      voiceoverFiles: [],
      scenes: [
        {
          id: 'scn_1',
          sceneNumber: 1,
          timestamp: '00:00',
          narration:
            'In the spring of 330 BCE, 120,000 talents of silver sat inside the Persepolis treasury—yet within weeks, the cedar roofs of the Apadana collapsed in ash.',
          imagePrompt:
            'Wide cinematic historical reconstruction of ancient Persepolis Apadana stone terrace at twilight, cedar pillars and carved limestone reliefs lit by warm bronze braziers, atmospheric smoke, Leica 35mm documentary lighting --ar 16:9',
          imageFile: {
            id: 'simg_1',
            name: 'apadana-twilight-concept.jpg',
            url: '/src/assets/images/cover_ancient_relief_1797939169982.jpg',
          },
          status: 'approved',
          notes: 'Slow 6% push-in + subtle ember dust overlay.',
        },
        {
          id: 'scn_2',
          sceneNumber: 2,
          timestamp: '02:15',
          narration:
            'To understand why Persepolis burned, we first have to trace Alexander’s winter march from Susa through the snowy bottleneck of the Persian Gates.',
          imagePrompt:
            'Top-down antique parchment relief map of Zagros Mountains and ancient Persia in winter snow, crisp cartographic contour lines, muted brass compass, warm studio rim lighting --ar 16:9',
          imageFile: {
            id: 'simg_2',
            name: 'zagros-march-map.jpg',
            url: '/src/assets/images/cover_cartography_atlas_1797939169332.jpg',
          },
          status: 'generated',
          notes: 'Overlay animated marching arrows in DaVinci Fusion.',
        },
        {
          id: 'scn_3',
          sceneNumber: 3,
          timestamp: '08:40',
          narration:
            'Five centuries later, the Roman historian Arrian insisted the fire was no accident—it was a cold political message sent back to Greece.',
          imagePrompt:
            'Dramatic editorial still life of ancient Greek and Latin parchment scrolls beside a bronze oil lamp on dark stone, moody chiaroscuro window shadows --ar 16:9',
          status: 'prompt_ready',
          notes: 'Pair with Chronicle Comparison table lower-third.',
        },
      ],
      editingChecklist: [
        { id: 'ec_1', label: 'Lock voiceover narrative cut & room tone bed', category: 'assembly', done: true },
        { id: 'ec_2', label: 'Animate Susa → Persian Gates 3D terrain route', category: 'motion_maps', done: false },
        { id: 'ec_3', label: 'Add primary source quote callouts (Arrian & Diodorus)', category: 'motion_maps', done: false },
        { id: 'ec_4', label: 'Mix ambient fire crackle & oud stem at -22dB LUFS', category: 'audio_mix', done: false },
        { id: 'ec_5', label: 'Apply warm archival film LUT & check 4K export loudness (-14 LUFS)', category: 'qa_export', done: false },
      ],
      seo: {
        seoTitle: 'The Last Night of Persepolis: Why Alexander Burned the Persian Capital (330 BCE)',
        description:
          'In May 330 BCE, the ceremonial capital of the Achaemenid Persian Empire went up in flames. Was it a drunken accident during a Macedonian banquet, or a calculated political act?\n\nIn this documentary, we compare Arrian, Diodorus Siculus, and Plutarch alongside modern archaeological excavations of the Persepolis Treasury and Apadana.',
        chapters: [
          { id: 'ch_1', timestamp: '00:00', title: 'The Ashes of 330 BCE' },
          { id: 'ch_2', timestamp: '02:15', title: 'From Susa to the Persian Gates' },
          { id: 'ch_3', timestamp: '08:40', title: 'Arrian vs. Diodorus: Two Rival Accounts' },
          { id: 'ch_4', timestamp: '18:20', title: 'What the Excavations Revealed' },
        ],
        tags: ['Persepolis', 'Alexander the Great', 'Achaemenid Empire', 'Ancient History', 'Persian History', 'History Documentary'],
        playlist: 'Ancient Empires & Fall of Capitals',
        visibility: 'scheduled',
        publishTime: '17:00',
      },
      postPublishNotes: '',
      youtubeUrl: '',
      coverId: 'relief',
      sourceIds: ['src_arrian_anabasis', 'src_briant_cyrus'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Heavy 3D',
        prop_tags: ['Archaeology', 'Warfare'],
        prop_fact_checked: true,
      },
      pinned: true,
      blocks: [
        { id: 'blk_1', type: 'heading', meta: '2', content: 'Cold Open & Hook (00:00 – 02:15)' },
        {
          id: 'blk_2',
          type: 'paragraph',
          content:
            'Begin with the physical archaeology: excavators in the 1930s found a layer of charcoal three feet deep across the Treasury and Throne Hall—and melted bronze arrowheads fused into stone.',
        },
        {
          id: 'blk_3',
          type: 'quote',
          content:
            '“He burnt the Persian palace, though Parmenion urged him to preserve it, arguing it was not wise to destroy what was now his own property.” — Arrian, Anabasis III.18',
        },
        {
          id: 'blk_4',
          type: 'table',
          content: 'Chronicle Comparison Matrix',
          tableData: {
            headers: ['Ancient Historian', 'Century Written', 'Stated Cause of Fire'],
            rows: [
              ['Arrian', '2nd Century CE', 'Calculated political reprisal for Athens'],
              ['Diodorus Siculus', '1st Century BCE', 'Symposium banquet instigated by Thais'],
              ['Plutarch', '1st–2nd Century CE', 'Spontaneous torch procession after wine'],
            ],
          },
        },
        {
          id: 'blk_5',
          type: 'timestamp',
          meta: '08:40',
          content: 'Chapter 2: The Two Rival Accounts (Arrian vs. Diodorus Siculus)',
        },
        {
          id: 'blk_6',
          type: 'checklist',
          checked: true,
          content: 'Locate high-res public domain plan of the Apadana terrace',
        },
        {
          id: 'blk_7',
          type: 'checklist',
          checked: false,
          content: 'Animate marching route from Susa through the Persian Gates',
        },
      ],
      createdAt: now - 10 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'ep_caravanserai_silk',
      title: 'How Medieval Caravanserais Powered the Silk Road Economy',
      series: 'Trade & Logistics',
      civilization: 'Seljuk & Timurid Persia',
      topic: 'Trade & Logistics',
      era: 'medieval',
      stage: 'thumbnail_seo',
      format: 'map_explainer',
      targetDate: isoOffset(4),
      durationMinutes: 18,
      brief:
        'Explains the architectural, financial, and logistical genius of fortified caravanserais spaced every 30 km across Khorasan and Transoxiana.',
      storyAngle:
        'Before hotels or modern customs existed, medieval empires built state-funded desert fortresses where merchants slept free for three days.',
      alternativeTitles: [
        'The Ancient Desert Network That Made the Silk Road Possible',
        'Why Caravanserais Were Built Exactly 30 Kilometers Apart',
        'Inside a Medieval Silk Road Fortress: How Trade Survived the Desert',
      ],
      hook: 'Before modern hotels, banks, or customs houses existed, merchants crossed deserts using a network spaced exactly one camel-day apart.',
      thumbnailConcept:
        'Top-down isometric stone courtyard of Ribat-i Sharaf at twilight with warm lantern glow and subtle trade route line.',
      thumbnailConcepts: [
        {
          id: 'thc_c1',
          label: 'Concept A — 30 KM Route Map',
          overlayText: '1 CAMEL DAY',
          visualComposition:
            'Top-down isometric stone courtyard of Ribat-i Sharaf at twilight with warm lantern glow and dotted Silk Road trail.',
          imageUrl: '/src/assets/images/cover_cartography_atlas_1797939169332.jpg',
          selected: true,
        },
      ],
      scenes: [
        {
          id: 'scn_c1',
          sceneNumber: 1,
          timestamp: '00:00',
          narration: 'Every thirty kilometers across the Karakum and Khorasan steppes, brick arches rose out of the sand like desert harbors.',
          imagePrompt: 'Isometric cutaway architectural illustration of Ribat-i Sharaf Persian caravanserai at dusk, glowing courtyard lanterns, camel caravan arriving --ar 16:9',
          status: 'on_timeline',
        },
      ],
      editingChecklist: [
        { id: 'ecc_1', label: 'Color grade animated map overlays', category: 'color_grade', done: true },
        { id: 'ecc_2', label: 'Verify YouTube chapter timestamps against final render', category: 'qa_export', done: true },
      ],
      seo: {
        seoTitle: 'How Medieval Caravanserais Powered the Silk Road Economy',
        description: 'How Seljuk and Timurid caravanserais turned barren trade routes into secure commercial highways.',
        chapters: [
          { id: 'chc_1', timestamp: '00:00', title: 'The 30-Kilometer Rule' },
          { id: 'chc_2', timestamp: '05:15', title: 'Inside Ribat-i Sharaf' },
        ],
        tags: ['Silk Road', 'Caravanserai', 'Medieval Trade', 'Khorasan', 'Economic History'],
        playlist: 'Trade & Logistics in History',
        visibility: 'scheduled',
        publishTime: '16:00',
      },
      youtubeUrl: '',
      coverId: 'atlas',
      sourceIds: ['src_silk_road_map'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Heavy 3D',
        prop_tags: ['Trade', 'Architecture'],
        prop_fact_checked: true,
      },
      pinned: true,
      blocks: [
        { id: 'blk_c1', type: 'heading', meta: '2', content: 'Act I: The 30-Kilometer Rule' },
        {
          id: 'blk_c2',
          type: 'paragraph',
          content:
            'Explain why 30 km was the physiological limit of a loaded Bactrian camel caravan and how Seljuk & Timurid rulers turned desert defense into state infrastructure.',
        },
        {
          id: 'blk_c3',
          type: 'bullet_list',
          content: '',
          items: [
            'Perimeter stone walls with corner bastions against steppe raids',
            'Vaulted winter stables surrounding a central open courtyard',
            'Free three-day hospitality funded by royal waqf endowments',
          ],
        },
        {
          id: 'blk_c4',
          type: 'timestamp',
          meta: '05:15',
          content: 'Inside Ribat-i Sharaf: Stables, Vaults, and Multilingual Translators',
        },
      ],
      createdAt: now - 15 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'ep_house_of_wisdom',
      title: 'Baghdad 830 CE: Myth vs. Reality of the House of Wisdom',
      series: 'Intellectual History',
      civilization: 'Abbasid Caliphate',
      topic: 'Intellectual History',
      era: 'medieval',
      stage: 'fact_check',
      format: 'essay',
      targetDate: isoOffset(18),
      durationMinutes: 22,
      brief:
        'Separates modern pop-history myths about Baghdad’s Bayt al-Hikma from what medieval Arabic sources and manuscript colophons actually show.',
      storyAngle:
        'Why the Greco-Arabic translation movement succeeded—not inside a single Hogwarts-like academy, but across competing Abbasid patronage networks.',
      alternativeTitles: [
        'The Truth About Baghdad’s House of Wisdom (830 CE)',
        'Was the House of Wisdom Actually a University?',
        'How Baghdad Preserved and Transformed Ancient Science',
      ],
      hook: 'Everything you think you know about Bayt al-Hikma as a "medieval university" might be a 20th-century myth—the real story is even more fascinating.',
      thumbnailConcept:
        'Aged Arabic astronomical astrolabe beside Greek & Persian manuscripts on dark walnut wood.',
      youtubeUrl: '',
      coverId: 'library',
      sourceIds: ['src_al_masudi'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Standard',
        prop_tags: ['Biography'],
        prop_fact_checked: false,
      },
      pinned: false,
      blocks: [
        { id: 'blk_h1', type: 'heading', meta: '2', content: 'Core Thesis' },
        {
          id: 'blk_h2',
          type: 'paragraph',
          content:
            'Contrast popular myths with Dimitri Gutas and Al-Masudi: Bayt al-Hikma began as a royal Sasanian-style palace library and translation bureau, while broader scientific work flourished across private Baghdadi salons.',
        },
      ],
      createdAt: now - 8 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'ep_magellan_pacific',
      title: '98 Days Without Sight of Land: Crossing the Pacific in 1520',
      series: 'Age of Exploration',
      civilization: 'Early Modern Iberia',
      topic: 'Maritime Exploration',
      era: 'early_modern',
      stage: 'visual_generation',
      format: 'documentary',
      targetDate: isoOffset(12),
      durationMinutes: 25,
      brief:
        'Follows Pigafetta’s eyewitness diary across the endless Pacific Ocean when European cartographers dramatically underestimated the Earth’s size.',
      storyAngle:
        'How one catastrophic geographical miscalculation turned a planned quick spice shortcut into a 98-day ordeal of scurvy and starvation.',
      alternativeTitles: [
        'The 98-Day Pacific Crossing That Nearly Killed Magellan’s Crew',
        'Why Magellan’s Crew Thought the Pacific Would Take 3 Days',
        'Surviving 1520: Inside Pigafetta’s Pacific Journal',
      ],
      hook: 'Magellan thought the Pacific was a narrow sea. When he finally exited the strait, he had miscalculated the Earth’s circumference by nearly 10,000 miles.',
      thumbnailConcept:
        '16th-century caravel silhouette against a vast dark ocean horizon with antique compass rose overlay.',
      voiceoverInfo: {
        narrator: 'Studio Host',
        toneAndPacing: 'Somber, intimate diary reading pace during Pacific entries.',
        micSetup: 'Shure SM7B / 48kHz WAV',
        recordingDate: isoOffset(-2),
        durationEstimate: '25:00',
        status: 'recorded',
        notes: 'Master take approved; de-essed.',
      },
      youtubeUrl: '',
      coverId: 'atlas',
      sourceIds: ['src_pigafetta'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Standard',
        prop_tags: ['Trade'],
        prop_fact_checked: true,
      },
      pinned: false,
      blocks: [
        { id: 'blk_m1', type: 'heading', meta: '2', content: 'Narration Pacing Notes' },
        {
          id: 'blk_m2',
          type: 'paragraph',
          content:
            'Slow down the reading cadence during Pigafetta’s starvation entries. Use ambient wood creaking and wind foley underneath.',
        },
      ],
      createdAt: now - 14 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'ep_cyrus_cylinder',
      title: 'What the Cyrus Cylinder Actually Says (Line-by-Line Translation)',
      series: 'Primary Sources Decoded',
      civilization: 'Achaemenid Persia',
      topic: 'Primary Sources',
      era: 'antiquity',
      stage: 'analytics_review',
      format: 'essay',
      targetDate: isoOffset(-30),
      durationMinutes: 16,
      brief:
        'Reads the 45 lines of Akkadian cuneiform on the Cyrus Cylinder in their authentic 539 BCE Babylonian context.',
      storyAngle:
        'Bridging modern human-rights interpretations and genuine Neo-Babylonian royal cylinder inscriptions.',
      alternativeTitles: [
        'What the Cyrus Cylinder Actually Says (Akkadian Translation)',
        '539 BCE: Decoding the Cyrus Cylinder Line by Line',
        'Why Babylon Opened Its Gates to Cyrus the Great',
      ],
      hook: 'Often called the world’s first charter of human rights—but what does the Akkadian cuneiform on the clay barrel actually declare?',
      thumbnailConcept:
        'Macro photograph of Akkadian cuneiform clay cylinder with highlighted translated lines.',
      postPublishNotes:
        '7-day CTR climbed from 6.1% to 7.4% after simplifying thumbnail text to "LINE BY LINE". Strong retention spike at 04:00 cuneiform breakdown.',
      youtubeUrl: 'https://youtube.com/watch?v=example-cyrus',
      coverId: 'relief',
      sourceIds: ['src_briant_cyrus'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Light',
        prop_tags: ['Archaeology'],
        prop_fact_checked: true,
      },
      pinned: false,
      blocks: [
        { id: 'blk_cy1', type: 'heading', meta: '2', content: 'Post-Publish Retrospective' },
        {
          id: 'blk_cy2',
          type: 'paragraph',
          content:
            'Strong retention at the 04:00 cuneiform breakdown. Audience requested a follow-up on the Behistun Inscription.',
        },
      ],
      createdAt: now - 35 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'ep_behistun_code',
      title: 'Behistun: The Rosetta Stone of Cuneiform',
      series: 'Primary Sources Decoded',
      civilization: 'Achaemenid Persia',
      topic: 'Archaeology & Epigraphy',
      era: 'antiquity',
      stage: 'idea',
      format: 'short',
      targetDate: isoOffset(26),
      durationMinutes: 3,
      brief:
        'Short documentary breakdown of how Henry Rawlinson copied Darius the Great’s cliffside trilingual inscription in 1835.',
      storyAngle: 'Before cuneiform could be read anywhere in Mesopotamia, one cliff in western Iran held the cipher.',
      alternativeTitles: [
        'Behistun: The Forgotten Rosetta Stone of Mesopotamia',
        'How One Cliffside Inscription Unlocked 3,000 Years of History',
        'Darius’s 100-Meter Cliff Message Nobody Could Read',
      ],
      hook: 'Carved 100 meters up a sheer cliff in western Iran, Darius the Great left a trilingual inscription no one could read for two millennia.',
      thumbnailConcept: 'Cliff face illustration with three cuneiform script layers.',
      youtubeUrl: '',
      coverId: 'slate',
      sourceIds: ['src_briant_cyrus'],
      customProperties: {
        prop_narrator: 'Studio Host',
        prop_map_level: 'Light',
        prop_tags: ['Archaeology'],
        prop_fact_checked: false,
      },
      pinned: false,
      blocks: [
        {
          id: 'blk_b1',
          type: 'paragraph',
          content:
            'Focus on Henry Rawlinson dangling from ropes in 1835 to make paper squeezes of the Old Persian text.',
        },
      ],
      createdAt: now - 3 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const assets: ProductionAsset[] = [
    {
      id: 'ast_1',
      title: 'Apadana Terrace Dusk Torchlight — Midjourney Prompt',
      assetType: 'ai_prompt',
      status: 'ready',
      episodeId: 'ep_persepolis_330',
      promptText:
        'Wide cinematic historical reconstruction of ancient Persepolis Apadana stone terrace at twilight, cedar pillars and carved limestone reliefs lit by warm bronze braziers, atmospheric dust, Leica 35mm documentary lighting, no modern elements --ar 16:9',
      fileRef: 'prompts/persepolis-apadana-v3.txt',
      notes: 'Use for Chapter 1 opening establishing shot.',
      createdAt: now - 5 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'ast_2',
      title: 'Ribat-i Sharaf Isometric Courtyard Thumbnail v2',
      assetType: 'thumbnail',
      status: 'approved',
      episodeId: 'ep_caravanserai_silk',
      promptText: '',
      fileRef: 'thumbnails/caravanserai-v2-4k.png',
      notes: 'Passed mobile legibility test at 160px width.',
      createdAt: now - 4 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'ast_3',
      title: 'Magellan Pacific Narration Master (WAV 48kHz)',
      assetType: 'voiceover',
      status: 'draft',
      episodeId: 'ep_magellan_pacific',
      promptText: '',
      fileRef: 'audio/magellan-vo-raw-take2.wav',
      notes: 'Needs de-essing around 09:40 Pigafetta quotation.',
      createdAt: now - 3 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'ast_4',
      title: 'Ambient Oud & Frame Drum Score (Loopable Stem)',
      assetType: 'music',
      status: 'ready',
      episodeId: 'ep_caravanserai_silk',
      promptText: '',
      fileRef: 'music/khorasan-desert-oud-stem.wav',
      notes: 'Licensed royalty-free stem; fade under narration at -22dB.',
      createdAt: now - 6 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'ast_5',
      title: 'Caravanserai 3D Route Map Resolve Timeline',
      assetType: 'project_file',
      status: 'ready',
      episodeId: 'ep_caravanserai_silk',
      promptText: '',
      fileRef: 'projects/ep_caravanserai_v14.drp',
      notes: 'Includes Fusion 3D terrain pass and bilingual Persian/English city labels.',
      createdAt: now - 2 * day,
      updatedAt: now - 1 * day,
    },
  ];

  const competitors: CompetitorChannel[] = [
    {
      id: 'cmp_fall_civilizations',
      name: 'Fall of Civilizations',
      url: 'https://youtube.com/@FallofCivilizations',
      subscribers: '1.45M',
      publishingFrequency: '1 every 3–4 months',
      coreTopics: 'Long-form immersive collapses of ancient empires (2–4 hours)',
      notes: 'Benchmark for atmospheric sound design, primary-source voice acting, and calm pacing.',
      createdAt: now - 20 * day,
      updatedAt: now - 5 * day,
    },
    {
      id: 'cmp_kings_generals',
      name: 'Kings and Generals',
      url: 'https://youtube.com/@KingsandGenerals',
      subscribers: '3.5M',
      publishingFrequency: '3 videos / week',
      coreTopics: 'Animated tactical battle maps, Silk Road & medieval campaigns',
      notes: 'Strong top-down map iconography and clear faction color-coding.',
      createdAt: now - 18 * day,
      updatedAt: now - 4 * day,
    },
    {
      id: 'cmp_toldinstone',
      name: 'toldinstone',
      url: 'https://youtube.com/@toldinstone',
      subscribers: '620K',
      publishingFrequency: '2 videos / month',
      coreTopics: 'Archaeology, everyday life in antiquity, architectural history',
      notes: 'Great model for 15–22 min tight historical mysteries with high CTR thumbnails.',
      createdAt: now - 15 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const competitorVideos: CompetitorVideo[] = [
    {
      id: 'cmv_1',
      channelId: 'cmp_fall_civilizations',
      title: 'The Sumerians - Fall of the First Cities',
      topic: 'Bronze Age Mesopotamia',
      views: 8400000,
      publishedDate: '2023-06-14',
      videoUrl: '',
      takeaways: 'Opens with archaeological excavation discovery before diving into tablet translations.',
      createdAt: now - 12 * day,
      updatedAt: now - 5 * day,
    },
    {
      id: 'cmv_2',
      channelId: 'cmp_kings_generals',
      title: 'How the Silk Road Actually Worked',
      topic: 'Eurasian Trade Logistics',
      views: 2150000,
      publishedDate: '2024-02-19',
      videoUrl: '',
      takeaways: 'Clear route overlays explaining relay trade rather than single merchants traveling end-to-end.',
      createdAt: now - 10 * day,
      updatedAt: now - 4 * day,
    },
    {
      id: 'cmv_3',
      channelId: 'cmp_toldinstone',
      title: 'What Was Inside a Roman Apartment Building?',
      topic: 'Ancient Urban Architecture',
      views: 1380000,
      publishedDate: '2024-09-08',
      videoUrl: '',
      takeaways: 'Question-driven title + clean cross-section illustration drove massive browse traffic.',
      createdAt: now - 8 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const analytics: AnalyticsSnapshot[] = [
    {
      id: 'anl_cyrus_24h',
      episodeId: 'ep_cyrus_cylinder',
      window: '24h',
      recordedDate: isoOffset(-29),
      views: 14200,
      watchHours: 2177,
      impressions: 158000,
      ctrPercent: 7.4,
      avgViewDuration: '09:12',
      retentionPercent: 57.5,
      estimatedRevenue: 78.4,
      likes: 1180,
      subscribersGained: 310,
      dataSource: 'manual',
      notes: 'Strong subscriber browse push in first 24 hours.',
      createdAt: now - 29 * day,
      updatedAt: now - 29 * day,
    },
    {
      id: 'anl_cyrus_7d',
      episodeId: 'ep_cyrus_cylinder',
      window: '7d',
      recordedDate: isoOffset(-23),
      views: 68500,
      watchHours: 10046,
      impressions: 825000,
      ctrPercent: 6.8,
      avgViewDuration: '08:48',
      retentionPercent: 55.0,
      estimatedRevenue: 382.6,
      likes: 4920,
      subscribersGained: 1450,
      dataSource: 'manual',
      notes: 'Suggested traffic picked up after day 3 alongside Achaemenid topics.',
      createdAt: now - 23 * day,
      updatedAt: now - 23 * day,
    },
    {
      id: 'anl_cyrus_28d',
      episodeId: 'ep_cyrus_cylinder',
      window: '28d',
      recordedDate: isoOffset(-2),
      views: 184300,
      watchHours: 26365,
      impressions: 2410000,
      ctrPercent: 6.3,
      avgViewDuration: '08:35',
      retentionPercent: 53.6,
      estimatedRevenue: 1045.8,
      likes: 11400,
      subscribersGained: 3820,
      dataSource: 'manual',
      notes: 'Steady evergreen search growth for "Cyrus Cylinder translation".',
      createdAt: now - 2 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const timelineEvents: TimelineEvent[] = [
    {
      id: 'evt_539bce',
      yearSort: -539,
      yearLabel: '539 BCE',
      title: 'Cyrus the Great Enters Babylon & Issues the Cyrus Cylinder',
      era: 'antiquity',
      region: 'Mesopotamia / Persia',
      significance:
        'Marked the transition from Neo-Babylonian rule to the Achaemenid Empire and established an imperial model of local religious autonomy.',
      linkedEpisodeIds: ['ep_cyrus_cylinder'],
      createdAt: now - 20 * day,
      updatedAt: now - 10 * day,
    },
    {
      id: 'evt_520bce',
      yearSort: -520,
      yearLabel: '520 BCE',
      title: 'Carving of the Behistun Trilingual Inscription',
      era: 'antiquity',
      region: 'Kermanshah, Persia',
      significance:
        'Darius I recorded his accession in Old Persian, Elamite, and Babylonian—later enabling scholars to decipher cuneiform.',
      linkedEpisodeIds: ['ep_behistun_code'],
      createdAt: now - 18 * day,
      updatedAt: now - 3 * day,
    },
    {
      id: 'evt_330bce',
      yearSort: -330,
      yearLabel: '330 BCE',
      title: 'Battle of the Persian Gates & Burning of Persepolis',
      era: 'classical',
      region: 'Fars, Persia',
      significance: 'End of Achaemenid dynastic rule and turning point of Alexander’s Asian campaign.',
      linkedEpisodeIds: ['ep_persepolis_330'],
      createdAt: now - 15 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'evt_830ce',
      yearSort: 830,
      yearLabel: '830 CE',
      title: 'Peak of Abbasid Translation Movement under Caliph al-Ma’mun',
      era: 'medieval',
      region: 'Baghdad',
      significance:
        'Systematic Arabic translation of Greek, Syriac, Pahlavi, and Sanskrit scientific and philosophical works.',
      linkedEpisodeIds: ['ep_house_of_wisdom'],
      createdAt: now - 12 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'evt_1114ce',
      yearSort: 1114,
      yearLabel: '1114 CE',
      title: 'Construction of Ribat-i Sharaf Caravanserai along the Khorasan Road',
      era: 'medieval',
      region: 'Khorasan / Silk Road',
      significance:
        'Iconic Seljuk fortified waystation linking Nishapur and Merv along the northern Silk Road corridor.',
      linkedEpisodeIds: ['ep_caravanserai_silk'],
      createdAt: now - 10 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'evt_1520ce',
      yearSort: 1520,
      yearLabel: '1520 CE',
      title: 'Magellan Expedition Navigates the Strait & Enters the Pacific',
      era: 'early_modern',
      region: 'Patagonia / Pacific Ocean',
      significance:
        'First documented European crossing of the Pacific Ocean, transforming global cartography.',
      linkedEpisodeIds: ['ep_magellan_pacific'],
      createdAt: now - 9 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const tasks: ProductionTask[] = [
    {
      id: 'tsk_1',
      title: 'Verify Arrian vs. Diodorus bibliography citations for Persepolis script',
      status: 'in_progress',
      priority: 'high',
      category: 'research',
      dueDate: isoOffset(2),
      episodeId: 'ep_persepolis_330',
      notes: 'Double check Loeb volume page numbers before locking narration.',
      createdAt: now - 5 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'tsk_2',
      title: 'Export 4K map animation of Khorasan caravanserai spacing',
      status: 'todo',
      priority: 'high',
      category: 'visuals',
      dueDate: isoOffset(1),
      episodeId: 'ep_caravanserai_silk',
      notes: 'Use parchment palette and 18px labels so mobile viewers can read city names.',
      createdAt: now - 4 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'tsk_3',
      title: 'Record clean voiceover take for Magellan Act II & III',
      status: 'todo',
      priority: 'medium',
      category: 'audio',
      dueDate: isoOffset(3),
      episodeId: 'ep_magellan_pacific',
      notes: 'Check mic gain (-16 LUFS target after mastering).',
      createdAt: now - 4 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'tsk_4',
      title: 'Design two thumbnail variations for Caravanserai release',
      status: 'in_progress',
      priority: 'medium',
      category: 'publishing',
      dueDate: isoOffset(2),
      episodeId: 'ep_caravanserai_silk',
      notes: 'Test warm lantern contrast vs. daylight courtyard silhouette.',
      createdAt: now - 3 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'tsk_5',
      title: 'Audit primary source links in Channel Description template',
      status: 'done',
      priority: 'low',
      category: 'publishing',
      dueDate: isoOffset(-2),
      episodeId: '',
      notes: 'Updated standard Chicago citation block for pinned comment.',
      createdAt: now - 8 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const notes: WorkspaceNote[] = [
    {
      id: 'note_style_guide',
      title: 'Channel Editorial & Citation Standards',
      category: 'Style Guide',
      coverId: 'library',
      pinned: true,
      blocks: [
        { id: 'nb_1', type: 'heading', meta: '2', content: '1. Primary Sources First' },
        {
          id: 'nb_2',
          type: 'paragraph',
          content:
            'Whenever an episode makes a specific historical claim about motives, troop counts, or dates, explicitly state which ancient chronicle or archaeological corpus it comes from—and where historians disagree.',
        },
        {
          id: 'nb_3',
          type: 'callout',
          content:
            'Never present dramatic reconstruction as settled fact. Use phrasing like “According to Arrian, writing four centuries later...”',
        },
        { id: 'nb_4', type: 'heading', meta: '2', content: '2. Narration Rhythm & Map Clarity' },
        {
          id: 'nb_5',
          type: 'checklist',
          checked: true,
          content: 'Target narration pace: 130–140 words per minute',
        },
        {
          id: 'nb_6',
          type: 'checklist',
          checked: true,
          content: 'Every map transition includes a clear scale bar and century label',
        },
      ],
      createdAt: now - 25 * day,
      updatedAt: now - 5 * day,
    },
    {
      id: 'note_series_roadmap',
      title: '2026–2027 Season Arc: Crossroads of Antiquity',
      category: 'Planning',
      coverId: 'parchment',
      pinned: false,
      blocks: [
        { id: 'nb_r1', type: 'heading', meta: '2', content: 'Four-Part Documentary Arc' },
        {
          id: 'nb_r2',
          type: 'paragraph',
          content:
            'Connect the Royal Road, Persepolis, the Silk Road caravanserais, and Abbasid Baghdad into an interconnected seasonal playlist exploring how ideas, silver, and languages moved across Eurasia.',
        },
      ],
      createdAt: now - 15 * day,
      updatedAt: now - 4 * day,
    },
  ];

  const templates: PageTemplate[] = [
    {
      id: 'tpl_documentary',
      name: 'Long-Form History Documentary',
      targetDatabase: 'episodes',
      description: 'Five-act documentary structure with cold open, source quote, comparison table, and production checklist.',
      coverId: 'relief',
      defaultFormat: 'documentary',
      blocks: [
        { id: 'tp_1', type: 'heading', meta: '2', content: 'Act I — Cold Open & Archaeological Hook' },
        {
          id: 'tp_2',
          type: 'paragraph',
          content: 'Open with a physical artifact, site excavation, or eyewitness moment before pulling back to the wider century.',
        },
        { id: 'tp_3', type: 'timestamp', meta: '02:30', content: 'Act II — Geopolitical & Cultural Context' },
        { id: 'tp_4', type: 'quote', content: 'Insert primary chronicle quotation and translator attribution here...' },
        {
          id: 'tp_5',
          type: 'table',
          content: 'Chronology & Actors',
          tableData: {
            headers: ['Date', 'Key Figure / Faction', 'Turning Point'],
            rows: [
              ['', '', ''],
              ['', '', ''],
            ],
          },
        },
        { id: 'tp_6', type: 'callout', content: 'Fact-Check & Historiography Note: Mention where modern scholars disagree.' },
        { id: 'tp_7', type: 'checklist', checked: false, content: 'Verify all map borders match the target decade' },
        { id: 'tp_8', type: 'checklist', checked: false, content: 'Prepare pinned comment bibliography' },
      ],
      createdAt: now - 14 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'tpl_map_explainer',
      name: 'Map Explainer Blueprint',
      targetDatabase: 'episodes',
      description: 'Geography-first script layout built around terrain, trade routes, and animated map cues.',
      coverId: 'atlas',
      defaultFormat: 'map_explainer',
      blocks: [
        { id: 'tpm_1', type: 'heading', meta: '2', content: 'Geographic Premise' },
        { id: 'tpm_2', type: 'paragraph', content: 'Explain the terrain constraint (mountain pass, monsoon wind, desert spacing) driving the history.' },
        {
          id: 'tpm_3',
          type: 'numbered_list',
          content: '',
          items: ['Establishing continental zoom', 'Regional elevation & climate layer', 'Route animation with scale bar'],
        },
      ],
      createdAt: now - 12 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'tpl_primary_source',
      name: 'Primary Source Deep-Dive',
      targetDatabase: 'episodes',
      description: 'Line-by-line analysis template for inscriptions, letters, chronicles, and legal codes.',
      coverId: 'library',
      defaultFormat: 'essay',
      blocks: [
        { id: 'tps_1', type: 'heading', meta: '2', content: 'Artifact Provenance & Material' },
        { id: 'tps_2', type: 'paragraph', content: 'Where was it found, what language/script is it written in, and who commissioned it?' },
        { id: 'tps_3', type: 'quote', content: 'Key passage translated word-for-word...' },
      ],
      createdAt: now - 10 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const savedViews: SavedDatabaseView[] = [
    {
      id: 'view_ep_default',
      databaseId: 'episodes',
      name: 'Pipeline Board',
      layout: 'board',
      filters: [],
      sorts: [{ id: 's1', propertyKey: 'targetDate', direction: 'asc' }],
      groupBy: 'stage',
      showArchived: false,
      createdAt: now - 10 * day,
      updatedAt: now - 10 * day,
    },
    {
      id: 'view_ep_table',
      databaseId: 'episodes',
      name: 'All Videos Table',
      layout: 'table',
      filters: [],
      sorts: [{ id: 's2', propertyKey: 'targetDate', direction: 'asc' }],
      groupBy: '',
      showArchived: false,
      createdAt: now - 10 * day,
      updatedAt: now - 10 * day,
    },
    {
      id: 'view_ep_gallery',
      databaseId: 'episodes',
      name: 'Cover Gallery',
      layout: 'gallery',
      filters: [],
      sorts: [{ id: 's3', propertyKey: 'updatedAt', direction: 'desc' }],
      groupBy: '',
      showArchived: false,
      createdAt: now - 10 * day,
      updatedAt: now - 10 * day,
    },
    {
      id: 'view_ep_cal',
      databaseId: 'episodes',
      name: 'Release Calendar',
      layout: 'calendar',
      filters: [],
      sorts: [],
      groupBy: '',
      showArchived: false,
      createdAt: now - 10 * day,
      updatedAt: now - 10 * day,
    },
  ];

  const customDatabases: CustomDatabase[] = [
    {
      id: 'cdb_artifacts',
      name: 'Museum Artifacts & B-Roll',
      description: 'Track public-domain museum objects, archival plates, and license statuses for documentary B-roll.',
      createdAt: now - 7 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const customProperties: CustomPropertyDef[] = [
    ...DEFAULT_CUSTOM_VIDEO_PROPERTIES,
    {
      id: 'prop_art_museum',
      databaseId: 'cdb_artifacts',
      name: 'Museum / Collection',
      type: 'text',
    },
    {
      id: 'prop_art_license',
      databaseId: 'cdb_artifacts',
      name: 'License Status',
      type: 'status',
      options: ['Public Domain (CC0)', 'Attribution Required', 'Pending Clearance'],
    },
    {
      id: 'prop_art_episode',
      databaseId: 'cdb_artifacts',
      name: 'Related Video',
      type: 'relation',
      relationTargetDb: 'episodes',
    },
    {
      id: 'prop_art_date',
      databaseId: 'cdb_artifacts',
      name: 'Acquired Date',
      type: 'date',
    },
  ];

  const customRecords: CustomRecord[] = [
    {
      id: 'crec_1',
      databaseId: 'cdb_artifacts',
      title: 'Persepolis Apadana East Stairway Tribute Reliefs (High-Res Plate)',
      coverId: 'relief',
      properties: {
        prop_art_museum: 'Oriental Institute / National Museum of Iran Archive',
        prop_art_license: 'Public Domain (CC0)',
        prop_art_episode: ['ep_persepolis_330'],
        prop_art_date: isoOffset(-5),
      },
      blocks: [
        {
          id: 'crb_1',
          type: 'paragraph',
          content: '4K TIFF plate cropped for slow Ken Burns pan during Chapter 1.',
        },
      ],
      createdAt: now - 5 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const defaultChannel: Channel = {
    id: DEFAULT_CHANNEL_ID,
    name: 'Chronicle & Map',
    creatorName: 'Editorial Studio',
    logo: '',
    banner: 'library',
    description:
      'Long-form documentary deep dives into ancient empires, primary chronicles, and Eurasian trade networks.',
    language: 'en',
    country: 'United States',
    niche: 'Ancient & Eurasian History',
    url: 'https://youtube.com/@ChronicleAndMap',
    timezone: 'America/New_York',
    currency: 'USD',
    publishingSchedule: {
      cadence: '2 videos / month',
      publishDays: ['Tue', 'Fri'],
      publishTime: '17:00',
      notes: 'Primary documentaries on Friday; map explainers on Tuesday.',
    },
    contentStrategy:
      'Primary-source-first documentaries anchored in archaeological evidence and bespoke 3D terrain maps.',
    pinned: true,
    archived: false,
    createdAt: now - 40 * day,
    updatedAt: now,
  };

  const secondChannel: Channel = {
    id: SECOND_CHANNEL_ID,
    name: 'تاریخ و تمدن',
    creatorName: 'استودیو روایت تاریخ',
    logo: '',
    banner: 'atlas',
    description:
      'مستندهای فارسی با محوریت مهندسی باستان، تاریخ ایران، جاده ابریشم و خوانش اسناد دست‌اول.',
    language: 'fa',
    country: 'Iran',
    niche: 'تاریخ ایران و تمدن‌های باستان',
    url: 'https://youtube.com/@TarikhVaTamaddon',
    timezone: 'Asia/Tehran',
    currency: 'USD',
    publishingSchedule: {
      cadence: '۱ ویدیو در هفته',
      publishDays: ['Sun', 'Wed'],
      publishTime: '20:00',
      notes: 'انتشار مستند اصلی چهارشنبه‌ها و ویدئوهای کوتاه یکشنبه‌ها به وقت تهران.',
    },
    contentStrategy:
      'روایت مستند با تمرکز بر نقشه‌نگاری تاریخی، مقایسه منابع فارسی و یونانی و پرهیز از افسانه‌پردازی.',
    pinned: false,
    archived: false,
    createdAt: now - 25 * day,
    updatedAt: now - 1 * day,
  };

  const secondIdeas: ContentIdea[] = [
    {
      id: 'idea_fa_qanat',
      channelId: SECOND_CHANNEL_ID,
      title: 'قنات: چگونه مهندسان ایران باستان بدون پمپ، آب را از دل کویر عبور دادند؟',
      civilization: 'ایران باستان',
      historicalPeriod: 'antiquity',
      storyAngle: 'تحلیل مهندسی شیب‌بندی زیرزمینی و چاه مادر با مقاطع سه‌بعدی',
      demand: 'high',
      competition: 'low',
      priority: 'high',
      status: 'approved',
      notes: 'مقایسه متون پولیبیوس درباره قنات‌های اشکانی با نمونه‌های یزد و گناباد.',
      linkedEpisodeId: '',
      createdAt: now - 8 * day,
      updatedAt: now - 2 * day,
    },
    {
      id: 'idea_fa_jundishapur',
      channelId: SECOND_CHANNEL_ID,
      title: 'گندی‌شاپور: حقیقت تاریخی و افسانه‌های مدرن درباره مرکز علمی ساسانی',
      civilization: 'شاهنشاهی ساسانی',
      historicalPeriod: 'classical',
      storyAngle: 'جداسازی شواهد باستان‌شناختی از اغراق‌های متاخر در تاریخ‌نگاری علم',
      demand: 'medium',
      competition: 'low',
      priority: 'medium',
      status: 'evaluating',
      notes: 'ارجاع به پژوهش‌های تورج دریایی و شواهد سکه و مهرهای اداری.',
      linkedEpisodeId: '',
      createdAt: now - 5 * day,
      updatedAt: now - 1 * day,
    },
  ];

  const secondSources: ResearchSource[] = [
    {
      id: 'src_fa_herodotus',
      channelId: SECOND_CHANNEL_ID,
      title: 'تواریخ هرودوت — کتاب هشتم (توصیف چاپارخانه جاده شاهی)',
      author: 'هرودوت (ترجمه وحید مازندرانی)',
      sourceType: 'primary',
      era: 'antiquity',
      region: 'هخامنشیان / آناتولی تا شوش',
      yearPeriod: 'سده پنجم پیش از میلاد',
      verification: 'verified',
      reliabilityRating: 5,
      url: '',
      citation: 'هرودوت، تواریخ، کتاب ۸ بند ۹۸.',
      keyQuotes: 'نه برف، نه باران، نه گرما و نه تاریکی شب نمی‌تواند پیک‌های شاهی را از پیمودن سریع‌ترین مسیر بازدارد.',
      notes: 'مقایسه روایت هرودوت با الواح باروی تخت جمشید درباره جیره‌بندی اسب‌ها و پیک‌ها.',
      createdAt: now - 12 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const secondEpisodes: Episode[] = [
    {
      id: 'ep_fa_royal_road',
      channelId: SECOND_CHANNEL_ID,
      title: 'جاده شاهی هخامنشی: اینترنت فیزیکی دنیای باستان چگونه کار می‌کرد؟',
      series: 'لجستیک امپراتوری‌ها',
      civilization: 'ایران هخامنشی',
      topic: 'تجارت و ارتباطات',
      era: 'antiquity',
      stage: 'editing',
      format: 'map_explainer',
      targetDate: isoOffset(6),
      durationMinutes: 19,
      brief:
        'بررسی دقیق ۲۷۰۰ کیلومتر مسیر سارد تا شوش، ایستگاه‌های چاپار و نقش الواح گلی تخت جمشید در مدیریت تدارکات امپراتوری.',
      storyAngle: 'مقایسه سیستم رله اسب‌های تازه با پیک‌های منفرد در جهان باستان.',
      alternativeTitles: [
        'چطور نامه شاهنشاه در ۷ روز از شوش به دریای اژه می‌رسید؟',
        'راز سرعت چاپارخانه هخامنشی: جاده شاهی روی نقشه واقعی',
        '۲۷۰۰ کیلومتر در ۷ روز: سیستم ارتباطی ایران باستان',
      ],
      hook: 'در سده پنجم پیش از میلاد، پیمودن راه میان شوش و سارد برای یک کاروان عادی سه ماه طول می‌کشید؛ اما پیک‌های چاپار همین مسیر را در هفت روز طی می‌کردند.',
      thumbnailConcept: 'نقشه برجسته آناتولی تا شوش با خط مسیر طلایی و متن بزرگ «۷ روز».',
      thumbnailConcepts: [
        {
          id: 'thc_fa1',
          label: 'طرح اول — نقشه و اسب‌سوار',
          overlayText: '۲۷۰۰ کیلومتر در ۷ روز',
          visualComposition: 'نقشه تاریخی سارد تا شوش با خط نورانی و مهر استوانه‌ای هخامنشی',
          imageUrl: '/src/assets/images/cover_cartography_atlas_1797939169332.jpg',
          selected: true,
        },
      ],
      scenes: [
        {
          id: 'scn_fa1',
          sceneNumber: 1,
          timestamp: '00:00',
          narration: 'از تالارهای شوش تا ساحل اژه در سارد، جاده‌ای کشیده شده بود که نبض اداری بزرگ‌ترین امپراتوری وقت را تنظیم می‌کرد.',
          imagePrompt: 'Cinematic ancient Persian courier galloping along Anatolian mountain stone road at dawn, warm golden light, map relief contours overlay --ar 16:9',
          status: 'approved',
        },
      ],
      seo: {
        seoTitle: 'جاده شاهی هخامنشی: پیام‌ها چطور در ۷ روز ۲۷۰۰ کیلومتر را طی می‌کردند؟',
        description: 'تحلیل نقشه، اسناد الواح باروی تخت جمشید و روایت هرودوت درباره چاپارخانه و جاده شاهی داریوش بزرگ.',
        chapters: [
          { id: 'ch_fa1', timestamp: '00:00', title: 'سه ماه یا هفت روز؟' },
          { id: 'ch_fa2', timestamp: '04:20', title: 'مهندسی ایستگاه‌های تعویض اسب' },
        ],
        tags: ['جاده شاهی', 'هخامنشیان', 'تاریخ ایران', 'چاپار', 'نقشه تاریخی'],
        playlist: 'لجستیک امپراتوری‌ها',
        visibility: 'scheduled',
        publishTime: '20:00',
      },
      youtubeUrl: '',
      coverId: 'atlas',
      sourceIds: ['src_fa_herodotus'],
      customProperties: {},
      pinned: true,
      blocks: [
        { id: 'blk_fa1', type: 'heading', meta: '2', content: 'مقدمه و قلاب آغازین' },
        {
          id: 'blk_fa2',
          type: 'paragraph',
          content: 'شروع با مقایسه زمان سفر کاروان‌های بازرگانی (۹۰ روز) و سیستم پیک رله (۷ تا ۹ روز).',
        },
      ],
      createdAt: now - 11 * day,
      updatedAt: now - 1 * day,
    },
    {
      id: 'ep_fa_nakhjavan_bridge',
      channelId: SECOND_CHANNEL_ID,
      title: 'پل‌های خسرو و ساسانیان بر دجله: مهندسی سنگ و ساروج',
      series: 'مهندسی در تاریخ ایران',
      civilization: 'شاهنشاهی ساسانی',
      topic: 'معماری و مهندسی',
      era: 'classical',
      stage: 'published',
      format: 'documentary',
      targetDate: isoOffset(-18),
      durationMinutes: 21,
      brief: 'بررسی بند امیر، پل دختر و پل‌های ساسانی در خوزستان و بین‌النهرین.',
      storyAngle: 'مقاومت ساروج در برابر سیلاب‌های فصلی زاگرس.',
      hook: 'بیش از هزار و هفتصد سال است که پایه‌های این پل‌ها برابر خروشان‌ترین رودخانه‌های زاگرس ایستادگی کرده‌اند.',
      thumbnailConcept: 'طاق سنگی پل ساسانی در مه صبحگاهی با برش مهندسی پایه.',
      youtubeUrl: 'https://youtube.com/watch?v=example-sasanian-bridge',
      coverId: 'relief',
      sourceIds: [],
      customProperties: {},
      pinned: false,
      blocks: [
        { id: 'blk_fa_b1', type: 'paragraph', content: 'تحلیل عملکرد پل‌بند شوشتر و ترکیبات ملات ساروج.' },
      ],
      createdAt: now - 24 * day,
      updatedAt: now - 4 * day,
    },
  ];

  const secondAnalytics: AnalyticsSnapshot[] = [
    {
      id: 'anl_fa_bridge_7d',
      channelId: SECOND_CHANNEL_ID,
      episodeId: 'ep_fa_nakhjavan_bridge',
      window: '7d',
      recordedDate: isoOffset(-11),
      views: 42800,
      watchHours: 6890,
      impressions: 512000,
      ctrPercent: 7.9,
      avgViewDuration: '09:39',
      retentionPercent: 58.2,
      estimatedRevenue: 118.4,
      likes: 3420,
      subscribersGained: 1120,
      dataSource: 'manual',
      notes: 'استقبال بسیار خوب مخاطبان فارسی‌زبان از انیمیشن مقطع پایه پل.',
      createdAt: now - 11 * day,
      updatedAt: now - 11 * day,
    },
  ];

  const secondTasks: ProductionTask[] = [
    {
      id: 'tsk_fa_1',
      channelId: SECOND_CHANNEL_ID,
      title: 'خروجی نهایی انیمیشن مسیر ۱۱۱ ایستگاه جاده شاهی به زبان فارسی',
      status: 'in_progress',
      priority: 'high',
      category: 'visuals',
      dueDate: isoOffset(2),
      episodeId: 'ep_fa_royal_road',
      notes: 'فونت وزیرمتن بولد برای نام شهرهای سارد، نینوا و شوش روی نقشه.',
      createdAt: now - 3 * day,
      updatedAt: now - 1 * day,
    },
  ];

  const secondNotes: WorkspaceNote[] = [
    {
      id: 'note_fa_style',
      channelId: SECOND_CHANNEL_ID,
      title: 'استانداردهای نگارش و مستندسازی کانال فارسی',
      category: 'راهنمای تولید',
      coverId: 'parchment',
      pinned: true,
      blocks: [
        { id: 'nfa_1', type: 'heading', meta: '2', content: 'اصول ارجاع‌دهی دقیق' },
        {
          id: 'nfa_2',
          type: 'paragraph',
          content: 'برای هر ادعای آماری یا نقل‌قول تاریخی، نام منبع اصلی و قرن نگارش آن در زیرنویس نمایش داده شود.',
        },
      ],
      createdAt: now - 18 * day,
      updatedAt: now - 5 * day,
    },
  ];

  const secondTimeline: TimelineEvent[] = [
    {
      id: 'evt_fa_500bce',
      channelId: SECOND_CHANNEL_ID,
      yearSort: -500,
      yearLabel: '۵۰۰ پیش از میلاد',
      title: 'تکمیل شبکه جاده شاهی از شوش تا سارد در دوره داریوش بزرگ',
      era: 'antiquity',
      region: 'فلات ایران و آناتولی',
      significance: 'ایجاد سریع‌ترین سامانه ارتباطی و تدارکاتی امپراتوری هخامنشی.',
      linkedEpisodeIds: ['ep_fa_royal_road'],
      createdAt: now - 10 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const secondCompetitors: CompetitorChannel[] = [
    {
      id: 'cmp_fa_tarikh',
      channelId: SECOND_CHANNEL_ID,
      name: 'Iranian Heritage Docs',
      url: 'https://youtube.com',
      subscribers: '290K',
      publishingFrequency: '۲ ویدیو در ماه',
      coreTopics: 'معماری تاریخی، شهرهای کهن و تاریخ ساسانی و هخامنشی',
      notes: 'استفاده موثر از تصویرسازی‌های آرام و صدای نریشن شمرده.',
      createdAt: now - 12 * day,
      updatedAt: now - 4 * day,
    },
  ];

  const secondCompetitorVideos: CompetitorVideo[] = [
    {
      id: 'cmv_fa_1',
      workspaceChannelId: SECOND_CHANNEL_ID,
      channelId: 'cmp_fa_tarikh',
      title: 'سیستم آبرسانی باستانی شوشتر چطور کار می‌کرد؟',
      topic: 'مهندسی آب در تاریخ ایران',
      views: 640000,
      publishedDate: '2024-11-12',
      videoUrl: '',
      takeaways: 'استفاده از مدل سه‌بعدی جریان آب در ۳۰ ثانیه نخست.',
      createdAt: now - 7 * day,
      updatedAt: now - 3 * day,
    },
  ];

  const secondCustomDbs: CustomDatabase[] = [
    {
      id: 'cdb_fa_inscriptions',
      channelId: SECOND_CHANNEL_ID,
      name: 'کتیبه‌ها و اسناد موزه',
      description: 'فهرست کتیبه‌ها، مهرها و نقش‌برجسته‌های مورد استفاده در مستندهای فارسی.',
      createdAt: now - 6 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const secondCustomRecords: CustomRecord[] = [
    {
      id: 'crec_fa_1',
      channelId: SECOND_CHANNEL_ID,
      databaseId: 'cdb_fa_inscriptions',
      title: 'لوح باروی تخت جمشید PF 1368 (سفرنامه پیک شاهی)',
      coverId: 'relief',
      properties: {},
      blocks: [
        {
          id: 'crb_fa1',
          type: 'paragraph',
          content: 'سند جیره راهی پیک رسمی میان شوش و سارد به خط میخی عیلامی.',
        },
      ],
      createdAt: now - 5 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const secondTemplates: PageTemplate[] = [
    {
      id: 'tpl_fa_doc',
      channelId: SECOND_CHANNEL_ID,
      name: 'الگوی مستند تاریخ و نقشه (فارسی)',
      targetDatabase: 'episodes',
      description: 'ساختار پنج‌پرده‌ای با قلاب ۳۰ ثانیه‌ای، نقل‌قول منبع دست‌اول و زمان‌بندی صحنه‌ها.',
      coverId: 'atlas',
      defaultFormat: 'documentary',
      blocks: [
        { id: 'tp_fa1', type: 'heading', meta: '2', content: 'پرده اول — قلاب و پرسش مرکزی' },
        { id: 'tp_fa2', type: 'quote', content: 'متن منبع دست‌اول و نام مورخ...' },
      ],
      createdAt: now - 10 * day,
      updatedAt: now - 2 * day,
    },
  ];

  const defaultSettings: WorkspaceSettings = {
    id: 'singleton',
    activeChannelId: DEFAULT_CHANNEL_ID,
    channelName: defaultChannel.name,
    creatorName: defaultChannel.creatorName,
    language: 'en',
    theme: 'light',
    customVideoProperties: DEFAULT_CUSTOM_VIDEO_PROPERTIES,
    seeded: true,
    updatedAt: now,
  };

  const seedCategories: WorkspaceCategory[] = [
    ...createDefaultCategoriesForChannel(DEFAULT_CHANNEL_ID, 'en'),
    ...createDefaultCategoriesForChannel(SECOND_CHANNEL_ID, 'fa'),
    ...createDefaultGeneralCategories(),
  ];

  const mapSeedEra = (channelId: string, value: string) =>
    isLegacyEraKey(value) ? `cat_${channelId}_${value}` : value;

  return {
    channels: [defaultChannel, secondChannel],
    categories: seedCategories,
    ideas: [
      ...ideas.map((x) => ({
        ...x,
        channelId: DEFAULT_CHANNEL_ID,
        historicalPeriod: mapSeedEra(DEFAULT_CHANNEL_ID, x.historicalPeriod),
      })),
      ...secondIdeas.map((x) => ({
        ...x,
        historicalPeriod: mapSeedEra(SECOND_CHANNEL_ID, x.historicalPeriod),
      })),
    ],
    episodes: [
      ...episodes.map((x) => ({
        ...x,
        channelId: DEFAULT_CHANNEL_ID,
        era: mapSeedEra(DEFAULT_CHANNEL_ID, x.era),
      })),
      ...secondEpisodes.map((x) => ({
        ...x,
        era: mapSeedEra(SECOND_CHANNEL_ID, x.era),
      })),
    ],
    sources: [
      ...sources.map((x) => ({
        ...x,
        channelId: DEFAULT_CHANNEL_ID,
        era: mapSeedEra(DEFAULT_CHANNEL_ID, x.era),
      })),
      ...secondSources.map((x) => ({
        ...x,
        era: mapSeedEra(SECOND_CHANNEL_ID, x.era),
      })),
    ],
    assets: assets.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
    competitors: [
      ...competitors.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...secondCompetitors,
    ],
    competitorVideos: [
      ...competitorVideos.map((x) => ({ ...x, workspaceChannelId: DEFAULT_CHANNEL_ID })),
      ...secondCompetitorVideos,
    ],
    analytics: [
      ...analytics.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...secondAnalytics,
    ],
    timelineEvents: [
      ...timelineEvents.map((x) => ({
        ...x,
        channelId: DEFAULT_CHANNEL_ID,
        era: mapSeedEra(DEFAULT_CHANNEL_ID, x.era),
      })),
      ...secondTimeline.map((x) => ({
        ...x,
        era: mapSeedEra(SECOND_CHANNEL_ID, x.era),
      })),
    ],
    tasks: [...tasks.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })), ...secondTasks],
    notes: [...notes.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })), ...secondNotes],
    propertyDefs: [
      ...customProperties.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...createDefaultPropertiesForChannel(SECOND_CHANNEL_ID),
    ],
    savedViews: [
      ...savedViews.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...createDefaultViewsForChannel(SECOND_CHANNEL_ID),
    ],
    templates: [
      ...templates.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...secondTemplates,
    ],
    customDatabases: [
      ...customDatabases.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...secondCustomDbs,
    ],
    customRecords: [
      ...customRecords.map((x) => ({ ...x, channelId: DEFAULT_CHANNEL_ID })),
      ...secondCustomRecords,
    ],
    settings: defaultSettings,
  };
}

const ALL_DATA_TABLES = [
  () => db.channels,
  () => db.categories,
  () => db.promptTemplates,
  () => db.ideas,
  () => db.episodes,
  () => db.sources,
  () => db.assets,
  () => db.competitors,
  () => db.competitorVideos,
  () => db.analytics,
  () => db.timelineEvents,
  () => db.tasks,
  () => db.notes,
  () => db.propertyDefs,
  () => db.savedViews,
  () => db.templates,
  () => db.customDatabases,
  () => db.customRecords,
  () => db.settings,
];

export function getNeutralStarterSeedData() {
  const now = Date.now();
  const chTechId = 'ch_tech_signal';
  const chLearnId = 'ch_daily_lab';

  const channels: Channel[] = [
    {
      id: chTechId,
      name: 'Signal & Systems',
      creatorName: 'Alex Morgan',
      logo: '',
      banner: 'slate',
      description: 'Practical explainers covering software, hardware, and everyday workflows.',
      language: 'en',
      country: 'United States',
      niche: 'Technology & Productivity',
      url: '',
      timezone: 'UTC',
      currency: 'USD',
      publishingSchedule: {
        cadence: '1 video / week',
        publishDays: ['Wed'],
        publishTime: '16:00',
        notes: 'Publish main video mid-week with follow-up Shorts.',
      },
      contentStrategy: 'Clear, structured breakdowns focused on practical takeaways.',
      targetAudience: 'Builders, creators, and curious tech users',
      contentStyle: 'Structured visual explainers',
      toneOfVoice: 'Clear, analytical, and approachable',
      pinned: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: chLearnId,
      name: 'آزمایشگاه زندگی',
      creatorName: 'استودیو دانش',
      logo: '',
      banner: 'library',
      description: 'ویدیوهای آموزشی و تحلیلی درباره علم، ابزارهای روزمره و مهارت‌های کاربردی.',
      language: 'fa',
      country: 'Iran',
      niche: 'آموزش و سبک زندگی',
      url: '',
      timezone: 'Asia/Tehran',
      currency: 'USD',
      publishingSchedule: {
        cadence: '۱ ویدیو در هفته',
        publishDays: ['Thu'],
        publishTime: '19:00',
        notes: 'انتشار ویدیوی اصلی عصر پنجشنبه.',
      },
      contentStrategy: 'توضیح ساده مفاهیم پیچیده با مثال‌های واقعی و کاربردی.',
      targetAudience: 'مخاطبان علاقه‌مند به یادگیری و رشد شخصی',
      contentStyle: 'آموزشی و داستان‌محور',
      toneOfVoice: 'صمیمی، دقیق و قابل فهم',
      pinned: false,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const categories: WorkspaceCategory[] = [
    { id: 'cat_tech_ai', channelId: chTechId, name: 'AI & Software', color: '#0284c7', icon: '💻', createdAt: now, updatedAt: now },
    { id: 'cat_tech_reviews', channelId: chTechId, name: 'Product Reviews', color: '#7c3aed', icon: '🎬', createdAt: now, updatedAt: now },
    { id: 'cat_tech_tutorials', channelId: chTechId, name: 'Tutorials', color: '#059669', icon: '🧭', createdAt: now, updatedAt: now },
    { id: 'cat_learn_edu', channelId: chLearnId, name: 'آموزش کاربردی', color: '#059669', icon: '📚', createdAt: now, updatedAt: now },
    { id: 'cat_learn_sci', channelId: chLearnId, name: 'علم و فناوری', color: '#0284c7', icon: '💡', createdAt: now, updatedAt: now },
    { id: 'cat_learn_rev', channelId: chLearnId, name: 'تحلیل و بررسی', color: '#b45309', icon: '🎯', createdAt: now, updatedAt: now },
  ];

  const promptTemplates: PromptTemplate[] = [
    {
      id: 'ptpl_general_script',
      channelId: chTechId,
      name: 'Video Script Outline',
      description: 'Reusable structure for outlining any video script',
      category: 'script',
      template:
        'Write a crisp {{video_duration}} YouTube script outline for "{{video_title}}" on {{channel_name}} ({{channel_niche}}).\nTopic: {{topic}} | Category: {{category}}\nAudience: {{target_audience}}\nStyle & Tone: {{content_style}}, {{tone_of_voice}}\nLanguage: {{content_language}}\nExtra instructions: {{additional_instructions}}',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ptpl_learn_fa_hook',
      channelId: chLearnId,
      name: 'قلاب شروع ویدیو',
      description: 'طراحی قلاب ۳۰ ثانیه‌ای برای موضوعات مختلف کانال',
      category: 'script',
      template:
        'سه قلاب شروع ۳۰ ثانیه‌ای برای ویدیوی «{{video_title}}» در کانال {{channel_name}} ({{channel_niche}}) بنویس.\nموضوع: {{topic}} | دسته‌بندی: {{category}}\nمخاطب: {{target_audience}}\nسبک و لحن: {{content_style}}، {{tone_of_voice}}\nزبان خروجی: {{content_language}}\nتوضیحات تکمیلی: {{additional_instructions}}',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const ideas: ContentIdea[] = [
    {
      id: 'idea_neutral_1',
      channelId: chTechId,
      title: 'How Local-First Apps Beat Cloud Tools for Speed',
      civilization: 'Software Architecture',
      historicalPeriod: 'cat_tech_ai',
      storyAngle: 'Compare real latency and offline reliability across everyday creator apps.',
      demand: 'high',
      competition: 'medium',
      priority: 'high',
      status: 'approved',
      notes: '',
      linkedEpisodeId: 'ep_neutral_1',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'idea_neutral_2',
      channelId: chLearnId,
      title: 'چرا تمرکز عمیق سخت‌تر شده و چطور آن را برگردانیم؟',
      civilization: 'مدیریت زمان',
      historicalPeriod: 'cat_learn_edu',
      storyAngle: 'بررسی ساده عادت‌های دیجیتال و سه راهکار عملی برای تمرکز روزانه.',
      demand: 'high',
      competition: 'medium',
      priority: 'high',
      status: 'evaluating',
      notes: '',
      linkedEpisodeId: '',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const episodes: Episode[] = [
    {
      id: 'ep_neutral_1',
      channelId: chTechId,
      title: 'How Local-First Apps Beat Cloud Tools for Speed',
      series: 'Architecture Series',
      civilization: 'Software Architecture',
      topic: 'Local-First Software',
      era: 'cat_tech_ai',
      stage: 'scripting',
      format: 'essay',
      targetDate: new Date(now + 7 * 86400000).toISOString().slice(0, 10),
      durationMinutes: 14,
      hook: 'Why waiting 800ms for every click slowly drains creative flow.',
      thumbnailConcept: 'Split screen: instant local app vs spinning cloud loader',
      youtubeUrl: '',
      coverId: 'slate',
      sourceIds: [],
      customProperties: {},
      blocks: [
        { id: createId('blk'), type: 'heading', meta: '2', content: 'Hook & Core Promise' },
        { id: createId('blk'), type: 'paragraph', content: 'Show the real-world difference between local reads and round-trip cloud calls.' },
      ],
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ep_neutral_2',
      channelId: chLearnId,
      title: 'راهنمای ساخت عادت‌های ماندگار در ۳۰ روز',
      series: 'مهارت‌های روزمره',
      civilization: 'توسعه فردی',
      topic: 'عادت‌سازی',
      era: 'cat_learn_edu',
      stage: 'researching',
      format: 'essay',
      targetDate: new Date(now + 10 * 86400000).toISOString().slice(0, 10),
      durationMinutes: 12,
      hook: 'اکثر برنامه‌های ۳۰ روزه در روز هفتم متوقف می‌شوند؛ این یکی فرق دارد.',
      thumbnailConcept: 'تقویم ساده با ۷ تیک سبز و یک علامت توقف',
      youtubeUrl: '',
      coverId: 'library',
      sourceIds: [],
      customProperties: {},
      blocks: [
        { id: createId('blk'), type: 'heading', meta: '2', content: 'مقدمه و زاویه دید' },
        { id: createId('blk'), type: 'paragraph', content: 'سه اشتباه رایج در شروع عادت جدید و جایگزین عملی هرکدام.' },
      ],
      pinned: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const defaultSettings: WorkspaceSettings = {
    id: 'singleton',
    activeChannelId: chTechId,
    channelName: channels[0].name,
    creatorName: channels[0].creatorName,
    language: 'en',
    theme: 'light',
    customVideoProperties: DEFAULT_CUSTOM_VIDEO_PROPERTIES,
    seeded: true,
    updatedAt: now,
  };

  return {
    channels,
    categories,
    promptTemplates,
    ideas,
    episodes,
    sources: [] as ResearchSource[],
    assets: [] as ProductionAsset[],
    competitors: [] as CompetitorChannel[],
    competitorVideos: [] as CompetitorVideo[],
    analytics: [] as AnalyticsSnapshot[],
    timelineEvents: [] as TimelineEvent[],
    tasks: [] as ProductionTask[],
    notes: [] as WorkspaceNote[],
    propertyDefs: [
      ...createDefaultPropertiesForChannel(chTechId),
      ...createDefaultPropertiesForChannel(chLearnId),
    ],
    savedViews: [
      ...createDefaultViewsForChannel(chTechId),
      ...createDefaultViewsForChannel(chLearnId),
    ],
    templates: [] as PageTemplate[],
    customDatabases: [] as CustomDatabase[],
    customRecords: [] as CustomRecord[],
    settings: defaultSettings,
  };
}

export async function ensureSeeded(): Promise<WorkspaceSettings> {
  const existingSettings = await db.settings.get('singleton');
  const seed = getSeedData();

  const [channelsCount, epCount, tplCount, propCount, viewCount, cdbCount] = await Promise.all([
    db.channels.count(),
    db.episodes.count(),
    db.templates.count(),
    db.propertyDefs.count(),
    db.savedViews.count(),
    db.customDatabases.count(),
  ]);

  if (existingSettings?.seeded && channelsCount > 0 && epCount > 0) {
    // Safety net: ensure every existing record has a channelId and categories are seeded/migrated
    const fallbackChannelId =
      existingSettings.activeChannelId ||
      (await db.channels.toCollection().first())?.id ||
      DEFAULT_CHANNEL_ID;
    const [orphanCount, catsCount, legacyIdeaCount, legacyEpCount, legacySrcCount, legacyEvtCount] =
      await Promise.all([
        db.episodes.filter((e) => !e.channelId).count(),
        db.categories.count(),
        db.ideas.filter((i) => isLegacyEraKey(i.historicalPeriod)).count(),
        db.episodes.filter((e) => isLegacyEraKey(e.era)).count(),
        db.sources.filter((s) => isLegacyEraKey(s.era)).count(),
        db.timelineEvents.filter((t) => isLegacyEraKey(t.era)).count(),
      ]);

    const needsLegacyMigration =
      catsCount === 0 || legacyIdeaCount + legacyEpCount + legacySrcCount + legacyEvtCount > 0;

    if (orphanCount === 0 && !needsLegacyMigration) {
      return existingSettings;
    }

    await db.transaction(
      'rw',
      ALL_DATA_TABLES.map((fn) => fn()),
      async () => {
        if (orphanCount > 0) {
          const scoped = [
            db.ideas,
            db.episodes,
            db.sources,
            db.assets,
            db.competitors,
            db.analytics,
            db.timelineEvents,
            db.tasks,
            db.notes,
            db.propertyDefs,
            db.savedViews,
            db.templates,
            db.customDatabases,
            db.customRecords,
          ];
          for (const tbl of scoped) {
            await (tbl as any).toCollection().modify((rec: { channelId?: string }) => {
              if (!rec.channelId) rec.channelId = fallbackChannelId;
            });
          }
          await db.competitorVideos.toCollection().modify((rec: CompetitorVideo) => {
            if (!rec.workspaceChannelId) rec.workspaceChannelId = fallbackChannelId;
          });
        }

        if (needsLegacyMigration) {
          const now = Date.now();
          const channels = await db.channels.toArray();
          const channelLangMap = new Map<string, 'en' | 'fa'>();
          for (const ch of channels) {
            channelLangMap.set(ch.id, ch.language === 'fa' ? 'fa' : 'en');
          }

          const ensureChCat = async (chId: string, eraKey: LegacyHistoricalEra) => {
            const id = `cat_${chId}_${eraKey}`;
            if (!(await db.categories.get(id))) {
              const lang = channelLangMap.get(chId) ?? 'en';
              const labels = lang === 'fa' ? LEGACY_ERA_LABELS_FA : LEGACY_ERA_LABELS_EN;
              await db.categories.put({
                id,
                channelId: chId,
                name: labels[eraKey],
                color: LEGACY_ERA_COLORS[eraKey],
                icon: LEGACY_ERA_ICONS[eraKey],
                createdAt: now,
                updatedAt: now,
              });
            }
            return id;
          };

          const ensureGenCat = async (eraKey: LegacyHistoricalEra) => {
            if (!(await db.categories.get(eraKey))) {
              await db.categories.put({
                id: eraKey,
                channelId: null,
                name: LEGACY_ERA_LABELS_EN[eraKey],
                color: LEGACY_ERA_COLORS[eraKey],
                icon: LEGACY_ERA_ICONS[eraKey],
                createdAt: now,
                updatedAt: now,
              });
            }
            return eraKey;
          };

          const fixRecords = async (
            table: any,
            field: 'historicalPeriod' | 'era'
          ) => {
            const rows = (await table.toArray()) as Array<
              Record<string, unknown> & { id: string; channelId?: string }
            >;
            for (const row of rows) {
              const val = row[field];
              if (!isLegacyEraKey(val)) continue;
              if (row.channelId && channelLangMap.has(row.channelId)) {
                const nextId = await ensureChCat(row.channelId, val);
                await table.update(row.id, { [field]: nextId });
              } else {
                await ensureGenCat(val);
              }
            }
          };

          await fixRecords(db.ideas, 'historicalPeriod');
          await fixRecords(db.episodes, 'era');
          await fixRecords(db.sources, 'era');
          await fixRecords(db.timelineEvents, 'era');
        }
      }
    );
    return existingSettings;
  }

  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
      // If existing user had data before channels table existed, migrate cleanly into ch_default
      if (channelsCount === 0 && (existingSettings || epCount > 0)) {
        const now = Date.now();
        const migratedId = existingSettings?.activeChannelId || 'ch_default';
        const migratedChannel: Channel = {
          id: migratedId,
          name: existingSettings?.channelName || 'History Creator HQ',
          creatorName: existingSettings?.creatorName || 'Editorial Studio',
          logo: '',
          banner: 'library',
          description: '',
          language: existingSettings?.language ?? 'en',
          country: 'United States',
          niche: 'History Documentaries',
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
        };
        await db.channels.put(migratedChannel);

        const scoped = [
          db.ideas,
          db.episodes,
          db.sources,
          db.assets,
          db.competitors,
          db.analytics,
          db.timelineEvents,
          db.tasks,
          db.notes,
          db.propertyDefs,
          db.savedViews,
          db.templates,
          db.customDatabases,
          db.customRecords,
        ];
        for (const tbl of scoped) {
          await (tbl as any).toCollection().modify((rec: { channelId?: string }) => {
            if (!rec.channelId) rec.channelId = migratedId;
          });
        }
        await db.competitorVideos.toCollection().modify((rec: CompetitorVideo) => {
          if (!rec.workspaceChannelId) rec.workspaceChannelId = migratedId;
        });
        await db.settings.put({
          ...seed.settings,
          ...existingSettings,
          activeChannelId: migratedId,
          seeded: true,
          updatedAt: now,
        });
        return;
      }

      // Brand-new workspace install: seed clean topic-agnostic multi-niche channels
      const neutralSeed = getNeutralStarterSeedData();
      if (channelsCount === 0) await db.channels.bulkPut(neutralSeed.channels);
      if ((await db.categories.count()) === 0) await db.categories.bulkPut(neutralSeed.categories);
      if ((await db.promptTemplates.count()) === 0)
        await db.promptTemplates.bulkPut(neutralSeed.promptTemplates);
      if ((await db.ideas.count()) === 0) await db.ideas.bulkPut(neutralSeed.ideas);
      if (epCount === 0) await db.episodes.bulkPut(neutralSeed.episodes);
      if (propCount === 0) await db.propertyDefs.bulkPut(neutralSeed.propertyDefs);
      if (viewCount === 0) await db.savedViews.bulkPut(neutralSeed.savedViews);

      const mergedSettings: WorkspaceSettings = existingSettings
        ? {
            ...neutralSeed.settings,
            ...existingSettings,
            activeChannelId: existingSettings.activeChannelId || neutralSeed.channels[0].id,
            customVideoProperties:
              existingSettings.customVideoProperties ?? DEFAULT_CUSTOM_VIDEO_PROPERTIES,
            seeded: true,
          }
        : neutralSeed.settings;
      await db.settings.put(mergedSettings);
    }
  );

  return (await db.settings.get('singleton')) ?? seed.settings;
}

export async function initializeNewChannelData(channel: Channel): Promise<void> {
  const defaultProps = createDefaultPropertiesForChannel(channel.id);
  const defaultViews = createDefaultViewsForChannel(channel.id);
  const starterNote: WorkspaceNote = {
    id: createId('note'),
    channelId: channel.id,
    title:
      channel.language === 'fa'
        ? `راهنمای تولید محتوا — ${channel.name}`
        : `Channel Guide — ${channel.name}`,
    category: channel.language === 'fa' ? 'راهنمای کانال' : 'Channel Guide',
    coverId: typeof channel.banner === 'string' && channel.banner in COVER_ASSETS
      ? (channel.banner as CoverId)
      : 'slate',
    pinned: true,
    blocks: [
      {
        id: createId('blk'),
        type: 'heading',
        meta: '2',
        content: channel.name,
      },
      {
        id: createId('blk'),
        type: 'paragraph',
        content: channel.contentStrategy || channel.description || '',
      },
    ],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  // Topic-agnostic: new channels start with zero forced historical categories.
  // Users create their own channel-specific categories inline or in Settings.
  await db.transaction(
    'rw',
    [db.channels, db.propertyDefs, db.savedViews, db.notes],
    async () => {
      await db.channels.put(channel);
      await db.propertyDefs.bulkPut(defaultProps);
      await db.savedViews.bulkPut(defaultViews);
      await db.notes.put(starterNote);
    }
  );
}

export async function duplicateChannelWithData(
  sourceChannelId: string,
  includeData: boolean,
  copySuffix = 'Copy'
): Promise<Channel | null> {
  const source = await db.channels.get(sourceChannelId);
  if (!source) return null;

  const now = Date.now();
  const newChannelId = createId('ch');
  const clonedChannel: Channel = {
    ...source,
    id: newChannelId,
    name: `${source.name} (${copySuffix})`,
    pinned: false,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };

  if (!includeData) {
    await initializeNewChannelData(clonedChannel);
    return clonedChannel;
  }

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
  ] = await Promise.all([
    db.categories.where('channelId').equals(sourceChannelId).toArray(),
    db.promptTemplates.where('channelId').equals(sourceChannelId).toArray(),
    db.ideas.where('channelId').equals(sourceChannelId).toArray(),
    db.episodes.where('channelId').equals(sourceChannelId).toArray(),
    db.sources.where('channelId').equals(sourceChannelId).toArray(),
    db.assets.where('channelId').equals(sourceChannelId).toArray(),
    db.competitors.where('channelId').equals(sourceChannelId).toArray(),
    db.competitorVideos.where('workspaceChannelId').equals(sourceChannelId).toArray(),
    db.analytics.where('channelId').equals(sourceChannelId).toArray(),
    db.timelineEvents.where('channelId').equals(sourceChannelId).toArray(),
    db.tasks.where('channelId').equals(sourceChannelId).toArray(),
    db.notes.where('channelId').equals(sourceChannelId).toArray(),
    db.propertyDefs.where('channelId').equals(sourceChannelId).toArray(),
    db.savedViews.where('channelId').equals(sourceChannelId).toArray(),
    db.templates.where('channelId').equals(sourceChannelId).toArray(),
    db.customDatabases.where('channelId').equals(sourceChannelId).toArray(),
    db.customRecords.where('channelId').equals(sourceChannelId).toArray(),
  ]);

  const idMap = new Map<string, string>();
  const mapId = (oldId: string, prefix: string): string => {
    if (!oldId) return '';
    if (!idMap.has(oldId)) idMap.set(oldId, createId(prefix));
    return idMap.get(oldId)!;
  };
  const remapRef = (oldId: string): string => (oldId ? idMap.get(oldId) ?? '' : '');
  const remapCategoryRef = (oldId: string): string => (oldId ? idMap.get(oldId) ?? oldId : '');

  // Pre-register primary IDs so cross-table FKs resolve cleanly
  categories.forEach((c) => mapId(c.id, 'cat'));
  episodes.forEach((e) => mapId(e.id, 'ep'));
  sources.forEach((s) => mapId(s.id, 'src'));
  competitors.forEach((c) => mapId(c.id, 'cmp'));
  customDatabases.forEach((d) => mapId(d.id, 'cdb'));
  customRecords.forEach((r) => mapId(r.id, 'crec'));
  propertyDefs.forEach((p) => mapId(p.id, 'prop'));

  const remapCustomPropMap = (props?: Record<string, CustomRecord['properties'][string]>) => {
    if (!props) return undefined;
    const out: Record<string, CustomRecord['properties'][string]> = {};
    for (const [k, v] of Object.entries(props)) {
      const nextKey = idMap.get(k) ?? k;
      if (Array.isArray(v)) {
        out[nextKey] = v.map((item) =>
          typeof item === 'string' && idMap.has(item) ? idMap.get(item)! : item
        ) as typeof v;
      } else {
        out[nextKey] = v;
      }
    }
    return out;
  };

  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
      await db.channels.put(clonedChannel);
      await db.categories.bulkPut(
        categories.map((c) => ({
          ...c,
          id: mapId(c.id, 'cat'),
          channelId: newChannelId,
          createdAt: now,
          updatedAt: now,
        }))
      );
      if (promptTemplates.length) {
        await db.promptTemplates.bulkPut(
          promptTemplates.map((pt) => ({
            ...pt,
            id: createId('ptpl'),
            channelId: newChannelId,
            createdAt: now,
            updatedAt: now,
          }))
        );
      }
      await db.sources.bulkPut(
        sources.map((s) => ({
          ...s,
          id: mapId(s.id, 'src'),
          channelId: newChannelId,
          era: remapCategoryRef(s.era),
          customProperties: remapCustomPropMap(s.customProperties),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.episodes.bulkPut(
        episodes.map((ep) => ({
          ...ep,
          id: mapId(ep.id, 'ep'),
          channelId: newChannelId,
          era: remapCategoryRef(ep.era),
          sourceIds: ep.sourceIds.map(remapRef).filter(Boolean),
          customProperties: remapCustomPropMap(ep.customProperties),
          blocks: ep.blocks.map((b) => ({ ...b, id: createId('blk') })),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.ideas.bulkPut(
        ideas.map((i) => ({
          ...i,
          id: mapId(i.id, 'idea'),
          channelId: newChannelId,
          historicalPeriod: remapCategoryRef(i.historicalPeriod),
          linkedEpisodeId: remapRef(i.linkedEpisodeId),
          customProperties: remapCustomPropMap(i.customProperties),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.assets.bulkPut(
        assets.map((a) => ({
          ...a,
          id: mapId(a.id, 'ast'),
          channelId: newChannelId,
          episodeId: remapRef(a.episodeId),
          customProperties: remapCustomPropMap(a.customProperties),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.competitors.bulkPut(
        competitors.map((c) => ({
          ...c,
          id: mapId(c.id, 'cmp'),
          channelId: newChannelId,
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.competitorVideos.bulkPut(
        competitorVideos.map((v) => ({
          ...v,
          id: createId('cmv'),
          workspaceChannelId: newChannelId,
          channelId: remapRef(v.channelId),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.analytics.bulkPut(
        analytics.map((s) => ({
          ...s,
          id: createId('anl'),
          channelId: newChannelId,
          episodeId: remapRef(s.episodeId),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.timelineEvents.bulkPut(
        timelineEvents.map((ev) => ({
          ...ev,
          id: createId('evt'),
          channelId: newChannelId,
          era: remapCategoryRef(ev.era),
          linkedEpisodeIds: ev.linkedEpisodeIds.map(remapRef).filter(Boolean),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.tasks.bulkPut(
        tasks.map((tsk) => ({
          ...tsk,
          id: createId('tsk'),
          channelId: newChannelId,
          episodeId: remapRef(tsk.episodeId),
          customProperties: remapCustomPropMap(tsk.customProperties),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.notes.bulkPut(
        notes.map((n) => ({
          ...n,
          id: createId('note'),
          channelId: newChannelId,
          blocks: n.blocks.map((b) => ({ ...b, id: createId('blk') })),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.customDatabases.bulkPut(
        customDatabases.map((d) => ({
          ...d,
          id: mapId(d.id, 'cdb'),
          channelId: newChannelId,
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.customRecords.bulkPut(
        customRecords.map((r) => ({
          ...r,
          id: mapId(r.id, 'crec'),
          channelId: newChannelId,
          databaseId: remapRef(r.databaseId),
          properties: remapCustomPropMap(r.properties) ?? {},
          blocks: r.blocks.map((b) => ({ ...b, id: createId('blk') })),
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.propertyDefs.bulkPut(
        propertyDefs.map((p) => ({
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
      );
      await db.savedViews.bulkPut(
        savedViews.map((v) => ({
          ...v,
          id: createId('view'),
          channelId: newChannelId,
          databaseId: idMap.get(v.databaseId) ?? v.databaseId,
          createdAt: now,
          updatedAt: now,
        }))
      );
      await db.templates.bulkPut(
        templates.map((t) => ({
          ...t,
          id: createId('tpl'),
          channelId: newChannelId,
          blocks: t.blocks.map((b) => ({ ...b, id: createId('blk') })),
          createdAt: now,
          updatedAt: now,
        }))
      );
    }
  );

  return clonedChannel;
}

export async function deleteChannelAndAllData(channelId: string): Promise<string | null> {
  let nextActiveChannelId: string | null = null;
  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
      await db.channels.delete(channelId);
      await db.categories.where('channelId').equals(channelId).delete();
      await db.promptTemplates.where('channelId').equals(channelId).delete();
      await db.ideas.where('channelId').equals(channelId).delete();
      await db.episodes.where('channelId').equals(channelId).delete();
      await db.sources.where('channelId').equals(channelId).delete();
      await db.assets.where('channelId').equals(channelId).delete();
      await db.competitors.where('channelId').equals(channelId).delete();
      await db.competitorVideos.where('workspaceChannelId').equals(channelId).delete();
      await db.analytics.where('channelId').equals(channelId).delete();
      await db.timelineEvents.where('channelId').equals(channelId).delete();
      await db.tasks.where('channelId').equals(channelId).delete();
      await db.notes.where('channelId').equals(channelId).delete();
      await db.propertyDefs.where('channelId').equals(channelId).delete();
      await db.savedViews.where('channelId').equals(channelId).delete();
      await db.templates.where('channelId').equals(channelId).delete();
      await db.customDatabases.where('channelId').equals(channelId).delete();
      await db.customRecords.where('channelId').equals(channelId).delete();

      const remaining = await db.channels.toArray();
      const next = remaining.find((c) => !c.archived) ?? remaining[0] ?? null;
      nextActiveChannelId = next?.id ?? null;

      const currentSettings = await db.settings.get('singleton');
      if (currentSettings && currentSettings.activeChannelId === channelId) {
        await db.settings.put({
          ...currentSettings,
          activeChannelId: nextActiveChannelId ?? '',
          channelName: next?.name ?? '',
          creatorName: next?.creatorName ?? '',
          language: next?.language ?? currentSettings.language,
          updatedAt: Date.now(),
        });
      }
    }
  );
  return nextActiveChannelId;
}

export async function clearChannelData(channelId: string): Promise<void> {
  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
      // Only delete this channel's private categories & prompt templates; never delete General (channelId: null)
      await db.categories.where('channelId').equals(channelId).delete();
      await db.promptTemplates.where('channelId').equals(channelId).delete();
      await db.ideas.where('channelId').equals(channelId).delete();
      await db.episodes.where('channelId').equals(channelId).delete();
      await db.sources.where('channelId').equals(channelId).delete();
      await db.assets.where('channelId').equals(channelId).delete();
      await db.competitors.where('channelId').equals(channelId).delete();
      await db.competitorVideos.where('workspaceChannelId').equals(channelId).delete();
      await db.analytics.where('channelId').equals(channelId).delete();
      await db.timelineEvents.where('channelId').equals(channelId).delete();
      await db.tasks.where('channelId').equals(channelId).delete();
      await db.notes.where('channelId').equals(channelId).delete();
      await db.propertyDefs.where('channelId').equals(channelId).delete();
      await db.savedViews.where('channelId').equals(channelId).delete();
      await db.templates.where('channelId').equals(channelId).delete();
      await db.customDatabases.where('channelId').equals(channelId).delete();
      await db.customRecords.where('channelId').equals(channelId).delete();
    }
  );
}

export async function resetChannelToSample(channelId: string): Promise<void> {
  const seed = getSeedData();
  const targetChannel = await db.channels.get(channelId);
  const templateChannelId =
    targetChannel?.language === 'fa' ? SECOND_CHANNEL_ID : DEFAULT_CHANNEL_ID;
  const now = Date.now();

  const remapSample = <T extends { id: string; channelId?: string }>(items: T[], prefix: string) =>
    items
      .filter((item) => item.channelId === templateChannelId)
      .map((item) => ({
        ...item,
        id: `${item.id}_${channelId.slice(-4)}_${prefix}`,
        channelId,
      }));

  await clearChannelData(channelId);

  // Clone primary sample records cleanly for this channelId with remapped links
  const baseCats = seed.categories.filter((c) => c.channelId === templateChannelId);
  const baseEps = seed.episodes.filter((e) => e.channelId === templateChannelId);
  const baseIdeas = seed.ideas.filter((i) => i.channelId === templateChannelId);
  const baseSources = seed.sources.filter((s) => s.channelId === templateChannelId);
  const baseAssets = seed.assets.filter((a) => a.channelId === templateChannelId);
  const baseComps = seed.competitors.filter((c) => c.channelId === templateChannelId);
  const baseCompVids = seed.competitorVideos.filter(
    (v) => v.workspaceChannelId === templateChannelId
  );
  const baseAnalytics = seed.analytics.filter((a) => a.channelId === templateChannelId);
  const baseTimeline = seed.timelineEvents.filter((e) => e.channelId === templateChannelId);
  const baseTasks = seed.tasks.filter((t) => t.channelId === templateChannelId);
  const baseNotes = seed.notes.filter((n) => n.channelId === templateChannelId);
  const baseTemplates = seed.templates.filter((t) => t.channelId === templateChannelId);
  const baseCdbs = seed.customDatabases.filter((d) => d.channelId === templateChannelId);
  const baseCrecs = seed.customRecords.filter((r) => r.channelId === templateChannelId);

  const idMap = new Map<string, string>();
  const mapIt = (oldId: string, prefix: string) => {
    if (!oldId) return '';
    if (!idMap.has(oldId)) idMap.set(oldId, createId(prefix));
    return idMap.get(oldId)!;
  };
  const remapCat = (oldId: string) => (oldId ? idMap.get(oldId) ?? oldId : '');
  baseCats.forEach((c) => mapIt(c.id, 'cat'));
  baseEps.forEach((e) => mapIt(e.id, 'ep'));
  baseSources.forEach((s) => mapIt(s.id, 'src'));
  baseComps.forEach((c) => mapIt(c.id, 'cmp'));
  baseCdbs.forEach((d) => mapIt(d.id, 'cdb'));

  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
      await db.categories.bulkPut(
        baseCats.map((c) => ({ ...c, id: mapIt(c.id, 'cat'), channelId, updatedAt: now }))
      );
      await db.sources.bulkPut(
        baseSources.map((s) => ({
          ...s,
          id: mapIt(s.id, 'src'),
          channelId,
          era: remapCat(s.era),
          updatedAt: now,
        }))
      );
      await db.episodes.bulkPut(
        baseEps.map((e) => ({
          ...e,
          id: mapIt(e.id, 'ep'),
          channelId,
          era: remapCat(e.era),
          sourceIds: e.sourceIds.map((sid) => idMap.get(sid) ?? '').filter(Boolean),
          updatedAt: now,
        }))
      );
      await db.ideas.bulkPut(
        baseIdeas.map((i) => ({
          ...i,
          id: createId('idea'),
          channelId,
          historicalPeriod: remapCat(i.historicalPeriod),
          linkedEpisodeId: idMap.get(i.linkedEpisodeId) ?? '',
          updatedAt: now,
        }))
      );
      await db.assets.bulkPut(
        baseAssets.map((a) => ({
          ...a,
          id: createId('ast'),
          channelId,
          episodeId: idMap.get(a.episodeId) ?? '',
          updatedAt: now,
        }))
      );
      await db.competitors.bulkPut(
        baseComps.map((c) => ({ ...c, id: mapIt(c.id, 'cmp'), channelId, updatedAt: now }))
      );
      await db.competitorVideos.bulkPut(
        baseCompVids.map((v) => ({
          ...v,
          id: createId('cmv'),
          workspaceChannelId: channelId,
          channelId: idMap.get(v.channelId) ?? '',
          updatedAt: now,
        }))
      );
      await db.analytics.bulkPut(
        baseAnalytics.map((a) => ({
          ...a,
          id: createId('anl'),
          channelId,
          episodeId: idMap.get(a.episodeId) ?? '',
          updatedAt: now,
        }))
      );
      await db.timelineEvents.bulkPut(
        baseTimeline.map((ev) => ({
          ...ev,
          id: createId('evt'),
          channelId,
          era: remapCat(ev.era),
          linkedEpisodeIds: ev.linkedEpisodeIds.map((id) => idMap.get(id) ?? '').filter(Boolean),
          updatedAt: now,
        }))
      );
      await db.tasks.bulkPut(
        baseTasks.map((tsk) => ({
          ...tsk,
          id: createId('tsk'),
          channelId,
          episodeId: idMap.get(tsk.episodeId) ?? '',
          updatedAt: now,
        }))
      );
      await db.notes.bulkPut(
        baseNotes.map((n) => ({ ...n, id: createId('note'), channelId, updatedAt: now }))
      );
      await db.customDatabases.bulkPut(
        baseCdbs.map((d) => ({ ...d, id: mapIt(d.id, 'cdb'), channelId, updatedAt: now }))
      );
      await db.customRecords.bulkPut(
        baseCrecs.map((r) => ({
          ...r,
          id: createId('crec'),
          channelId,
          databaseId: idMap.get(r.databaseId) ?? '',
          updatedAt: now,
        }))
      );
      await db.propertyDefs.bulkPut(createDefaultPropertiesForChannel(channelId));
      await db.savedViews.bulkPut(createDefaultViewsForChannel(channelId));
      await db.templates.bulkPut(
        remapSample(baseTemplates, 'tpl').map((tpl) => ({ ...tpl, id: createId('tpl') }))
      );
    }
  );
}

export async function resetWorkspaceToSample(): Promise<void> {
  const currentSettings = await db.settings.get('singleton');
  const neutralSeed = getNeutralStarterSeedData();
  const preservedSettings: WorkspaceSettings = {
    ...neutralSeed.settings,
    activeChannelId: neutralSeed.channels[0].id,
    language: currentSettings?.language ?? 'en',
    theme: currentSettings?.theme ?? 'light',
    updatedAt: Date.now(),
  };

  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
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

      await db.channels.bulkPut(neutralSeed.channels);
      await db.categories.bulkPut(neutralSeed.categories);
      await db.promptTemplates.bulkPut(neutralSeed.promptTemplates);
      await db.ideas.bulkPut(neutralSeed.ideas);
      await db.episodes.bulkPut(neutralSeed.episodes);
      await db.propertyDefs.bulkPut(neutralSeed.propertyDefs);
      await db.savedViews.bulkPut(neutralSeed.savedViews);
      await db.settings.put(preservedSettings);
    }
  );
}

export async function clearAllWorkspaceData(): Promise<void> {
  const currentSettings = await db.settings.get('singleton');
  const now = Date.now();
  const starterChannel: Channel = {
    id: createId('ch'),
    name: currentSettings?.channelName || 'My YouTube Channel',
    creatorName: currentSettings?.creatorName || 'Creator Studio',
    logo: '',
    banner: 'slate',
    description: '',
    language: currentSettings?.language ?? 'en',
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
    targetAudience: '',
    contentStyle: '',
    toneOfVoice: '',
    pinned: true,
    archived: false,
    createdAt: now,
    updatedAt: now,
  };

  await db.transaction(
    'rw',
    ALL_DATA_TABLES.map((fn) => fn()),
    async () => {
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

      await db.channels.put(starterChannel);
      await db.propertyDefs.bulkPut(createDefaultPropertiesForChannel(starterChannel.id));
      await db.savedViews.bulkPut(createDefaultViewsForChannel(starterChannel.id));
      if (currentSettings) {
        await db.settings.put({
          ...currentSettings,
          activeChannelId: starterChannel.id,
          channelName: starterChannel.name,
          creatorName: starterChannel.creatorName,
          seeded: true,
          updatedAt: now,
        });
      }
    }
  );
}

