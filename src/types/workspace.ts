export type Language = 'en' | 'fa';
export type ThemeMode = 'light' | 'dark';
export type ChannelCurrency = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'AED' | 'IRR';

export interface PublishingSchedule {
  cadence: string;
  publishDays: string[];
  publishTime: string;
  notes: string;
}

export interface WorkspaceCategory {
  id: string;
  channelId?: string | null; // null or undefined => General / public category
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  createdAt: number;
  updatedAt: number;
}

export interface Channel {
  id: string;
  name: string;
  creatorName: string;
  logo?: string;
  banner?: CoverId | string;
  description: string;
  language: Language;
  country: string;
  niche: string;
  url: string;
  timezone: string;
  currency: ChannelCurrency;
  publishingSchedule: PublishingSchedule;
  contentStrategy: string;
  targetAudience?: string;
  contentStyle?: string;
  toneOfVoice?: string;
  pinned?: boolean;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

export type PromptTemplateScope = 'channel' | 'general';
export type PromptTemplateCategory =
  | 'script'
  | 'thumbnail'
  | 'visual'
  | 'seo'
  | 'research'
  | 'idea'
  | 'custom';

export interface PromptTemplate {
  id: string;
  channelId?: string | null; // null or undefined => General (only when user explicitly chooses)
  name: string;
  description?: string;
  category?: PromptTemplateCategory;
  template: string;
  createdAt: number;
  updatedAt: number;
}

export type BuiltinDatabaseId =
  | 'ideas'
  | 'episodes'
  | 'sources'
  | 'assets'
  | 'competitors'
  | 'tasks'
  | 'timeline';

export type NavSection =
  | 'all_channels'
  | 'overview'
  | 'ideas'
  | 'episodes'
  | 'calendar'
  | 'sources'
  | 'assets'
  | 'competitors'
  | 'analytics'
  | 'tasks'
  | 'timeline'
  | 'notes'
  | 'templates'
  | 'settings'
  | `db:${string}`;

export type ProductionStage =
  | 'idea'
  | 'researching'
  | 'scripting'
  | 'fact_check'
  | 'voiceover'
  | 'visual_generation'
  | 'editing'
  | 'thumbnail_seo'
  | 'scheduled'
  | 'published'
  | 'analytics_review';

export type VideoFormat = 'documentary' | 'essay' | 'short' | 'map_explainer';

export type LegacyHistoricalEra =
  | 'antiquity'
  | 'classical'
  | 'medieval'
  | 'early_modern'
  | 'modern';

export type HistoricalEra = string;

export type CoverId = 'none' | 'relief' | 'atlas' | 'library' | 'slate' | 'parchment';

// Rich-text editor blocks
export type BlockType =
  | 'heading'
  | 'paragraph'
  | 'bullet_list'
  | 'numbered_list'
  | 'checklist'
  | 'quote'
  | 'callout'
  | 'timestamp'
  | 'link'
  | 'image'
  | 'table'
  | 'divider';

export interface DocBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
  meta?: string; // heading level ('1'|'2'|'3'), timecode ('04:10'), or link URL
  items?: string[]; // for bullet_list & numbered_list
  tableData?: {
    headers: string[];
    rows: string[][];
  };
  imageUrl?: string; // URL or dataURL persisted in IndexedDB
  imageCaption?: string;
}

// Notion Property Types
export type NotionPropertyType =
  | 'text'
  | 'number'
  | 'select'
  | 'multi_select'
  | 'date'
  | 'checkbox'
  | 'url'
  | 'status'
  | 'files'
  | 'relation'
  | 'rollup';

export interface FileAttachment {
  id: string;
  name: string;
  url: string; // external URL or base64 data URL
  sizeLabel?: string;
}

export type PropertyValue =
  | string
  | number
  | boolean
  | string[]
  | FileAttachment[];

export type RollupAggregation = 'count' | 'sum' | 'avg' | 'list';

export interface CustomPropertyDef {
  id: string;
  channelId?: string;
  databaseId: string; // e.g. 'episodes', 'ideas', 'sources', 'assets', 'tasks', or custom db id
  name: string;
  type: NotionPropertyType;
  options?: string[]; // for select, multi_select, status
  relationTargetDb?: string; // for relation: target databaseId
  rollupRelationPropId?: string; // for rollup: which relation property (or built-in relation key)
  rollupTargetPropKey?: string; // for rollup: target property key or '__title'
  rollupAggregation?: RollupAggregation;
}

// Saved Database Views (Filters, Sorts, Grouping, Layout)
export type DatabaseViewLayout = 'table' | 'board' | 'calendar' | 'gallery' | 'list';

export type FilterOperator =
  | 'contains'
  | 'equals'
  | 'not_equals'
  | 'gt'
  | 'lt'
  | 'is_empty'
  | 'is_not_empty'
  | 'is_true'
  | 'is_false';

export interface ViewFilterRule {
  id: string;
  propertyKey: string;
  operator: FilterOperator;
  value: string;
}

export interface ViewSortRule {
  id: string;
  propertyKey: string;
  direction: 'asc' | 'desc';
}

export interface SavedDatabaseView {
  id: string;
  channelId?: string;
  databaseId: string;
  name: string;
  layout: DatabaseViewLayout;
  filters: ViewFilterRule[];
  sorts: ViewSortRule[];
  groupBy: string; // '' or propertyKey
  showArchived: boolean;
  createdAt: number;
  updatedAt: number;
}

// Reusable Page Templates
export interface PageTemplate {
  id: string;
  channelId?: string;
  name: string;
  targetDatabase: 'episodes' | 'notes' | 'ideas' | 'custom';
  description: string;
  coverId: CoverId;
  defaultSeries?: string;
  defaultFormat?: VideoFormat;
  defaultEra?: HistoricalEra;
  blocks: DocBlock[];
  createdAt: number;
  updatedAt: number;
}

// User-created Custom Notion Databases & Records
export interface CustomDatabase {
  id: string;
  channelId?: string;
  name: string;
  description: string;
  createdAt: number;
  updatedAt: number;
}

export interface CustomRecord {
  id: string;
  channelId?: string;
  databaseId: string;
  title: string;
  coverId: CoverId;
  properties: Record<string, PropertyValue>;
  blocks: DocBlock[];
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 2. Content Ideas
export type DemandLevel = 'high' | 'medium' | 'low';
export type IdeaStatus = 'backlog' | 'evaluating' | 'approved' | 'in_production' | 'archived';

export interface ContentIdea {
  id: string;
  channelId?: string;
  title: string;
  civilization: string;
  historicalPeriod: HistoricalEra;
  storyAngle: string;
  demand: DemandLevel;
  competition: DemandLevel;
  priority: DemandLevel;
  status: IdeaStatus;
  notes: string;
  linkedEpisodeId: string;
  customProperties?: Record<string, PropertyValue>;
  blocks?: DocBlock[];
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 3. Video Production (Full 12-Section System)
export interface ThumbnailConceptItem {
  id: string;
  label: string;
  overlayText: string;
  visualComposition: string;
  imageUrl?: string;
  selected?: boolean;
}

export interface HistoricalBeatItem {
  id: string;
  yearLabel: string;
  event: string;
  location: string;
  notes: string;
}

export type FactCheckStatus = 'verified' | 'needs_check' | 'disputed';

export interface FactCheckNote {
  id: string;
  claim: string;
  status: FactCheckStatus;
  sourceRef: string;
  notes: string;
}

export type VoiceoverStatus = 'not_started' | 'recording' | 'recorded' | 'mastered';

export interface VoiceoverInfo {
  narrator: string;
  toneAndPacing: string;
  micSetup: string;
  recordingDate: string;
  durationEstimate: string;
  status: VoiceoverStatus;
  notes: string;
}

export type SceneStatus =
  | 'planned'
  | 'prompt_ready'
  | 'generated'
  | 'approved'
  | 'on_timeline';

export interface VideoScene {
  id: string;
  sceneNumber: number;
  timestamp: string;
  narration: string;
  imagePrompt: string;
  imageFile?: FileAttachment;
  status: SceneStatus;
  notes?: string;
}

export type EditingChecklistCategory =
  | 'assembly'
  | 'motion_maps'
  | 'audio_mix'
  | 'color_grade'
  | 'qa_export';

export interface EditingChecklistItem {
  id: string;
  label: string;
  category: EditingChecklistCategory;
  done: boolean;
}

export interface SeoChapter {
  id: string;
  timestamp: string;
  title: string;
}

export type PublishVisibility = 'public' | 'unlisted' | 'private' | 'scheduled';

export interface VideoSeoMetadata {
  seoTitle: string;
  description: string;
  chapters: SeoChapter[];
  tags: string[];
  playlist: string;
  visibility: PublishVisibility;
  publishTime: string;
}

export interface Episode {
  id: string;
  channelId?: string;
  title: string;
  series: string;
  civilization?: string;
  topic?: string;
  era: HistoricalEra;
  stage: ProductionStage;
  format: VideoFormat;
  targetDate: string;
  durationMinutes: number;
  brief?: string;
  storyAngle?: string;
  alternativeTitles?: string[];
  hook: string;
  thumbnailConcept: string;
  thumbnailConcepts?: ThumbnailConceptItem[];
  historicalTimeline?: HistoricalBeatItem[];
  factCheckNotes?: FactCheckNote[];
  voiceoverInfo?: VoiceoverInfo;
  voiceoverFiles?: FileAttachment[];
  scenes?: VideoScene[];
  editingChecklist?: EditingChecklistItem[];
  seo?: VideoSeoMetadata;
  postPublishNotes?: string;
  youtubeUrl: string;
  coverId: CoverId;
  sourceIds: string[];
  customProperties?: Record<string, PropertyValue>;
  blocks: DocBlock[];
  pinned: boolean;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 5. Research Library
export type SourceType = 'primary' | 'book' | 'paper' | 'archive' | 'documentary';
export type VerificationStatus = 'verified' | 'cross_check' | 'unverified';

export interface ResearchSource {
  id: string;
  channelId?: string;
  title: string;
  author: string;
  sourceType: SourceType;
  era: HistoricalEra;
  region: string;
  yearPeriod: string;
  verification: VerificationStatus;
  reliabilityRating: number; // 1 to 5
  url: string;
  citation: string;
  keyQuotes: string;
  notes: string;
  customProperties?: Record<string, PropertyValue>;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 6. Assets & Prompts
export type AssetType =
  | 'ai_prompt'
  | 'generated_image'
  | 'voiceover'
  | 'music'
  | 'thumbnail'
  | 'project_file';

export type AssetStatus = 'needed' | 'draft' | 'ready' | 'approved';

export interface ProductionAsset {
  id: string;
  channelId?: string;
  title: string;
  assetType: AssetType;
  status: AssetStatus;
  episodeId: string;
  promptText: string;
  fileRef: string;
  files?: FileAttachment[];
  notes: string;
  customProperties?: Record<string, PropertyValue>;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 7. Competitor Research
export interface CompetitorChannel {
  id: string;
  channelId?: string;
  name: string;
  url: string;
  subscribers: string;
  publishingFrequency: string;
  coreTopics: string;
  notes: string;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface CompetitorVideo {
  id: string;
  workspaceChannelId?: string;
  channelId: string; // references CompetitorChannel.id
  title: string;
  topic: string;
  views: number;
  publishedDate: string;
  videoUrl: string;
  takeaways: string;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 8. Analytics (24h, 7d, 28d snapshots)
export type SnapshotWindow = '24h' | '7d' | '28d';
export type AnalyticsDataSource = 'manual' | 'external_api';

export interface AnalyticsSnapshot {
  id: string;
  channelId?: string;
  episodeId: string;
  window: SnapshotWindow;
  recordedDate: string;
  views: number;
  watchHours?: number;
  impressions?: number;
  ctrPercent: number;
  avgViewDuration: string;
  retentionPercent: number; // Average percentage viewed (%)
  estimatedRevenue?: number;
  likes: number;
  subscribersGained: number;
  dataSource?: AnalyticsDataSource;
  externalProvider?: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}

export interface TimelineEvent {
  id: string;
  channelId?: string;
  yearSort: number;
  yearLabel: string;
  title: string;
  era: HistoricalEra;
  region: string;
  significance: string;
  linkedEpisodeIds: string[];
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

// 9. Tasks
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskCategory =
  | 'research'
  | 'writing'
  | 'audio'
  | 'visuals'
  | 'editing'
  | 'publishing';

export interface ProductionTask {
  id: string;
  channelId?: string;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  category: TaskCategory;
  dueDate: string;
  episodeId: string;
  notes: string;
  customProperties?: Record<string, PropertyValue>;
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceNote {
  id: string;
  channelId?: string;
  title: string;
  category: string;
  coverId: CoverId;
  pinned: boolean;
  blocks: DocBlock[];
  archived?: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceSettings {
  id: 'singleton';
  activeChannelId?: string;
  channelName: string;
  creatorName: string;
  language: Language;
  theme: ThemeMode;
  customVideoProperties: CustomPropertyDef[]; // kept for compatibility, plus propertyDefs table!
  seeded: boolean;
  updatedAt: number;
}

export interface WorkspaceExportBundle {
  schemaVersion: number;
  exportedAt: string;
  app: 'Creator Studio HQ' | 'History Creator HQ';
  scope?: 'workspace' | 'channel';
  sourceChannelId?: string;
  data: {
    channels?: Channel[];
    categories?: WorkspaceCategory[];
    promptTemplates?: PromptTemplate[];
    ideas?: ContentIdea[];
    episodes: Episode[];
    sources: ResearchSource[];
    assets?: ProductionAsset[];
    competitors?: CompetitorChannel[];
    competitorVideos?: CompetitorVideo[];
    analytics?: AnalyticsSnapshot[];
    timelineEvents: TimelineEvent[];
    tasks: ProductionTask[];
    notes: WorkspaceNote[];
    propertyDefs?: CustomPropertyDef[];
    savedViews?: SavedDatabaseView[];
    templates?: PageTemplate[];
    customDatabases?: CustomDatabase[];
    customRecords?: CustomRecord[];
    settings: WorkspaceSettings[];
  };
}
