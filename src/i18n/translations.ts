import type {
  AnalyticsDataSource,
  AssetStatus,
  AssetType,
  DemandLevel,
  EditingChecklistCategory,
  FactCheckStatus,
  HistoricalEra,
  IdeaStatus,
  Language,
  ProductionStage,
  PromptTemplateCategory,
  PublishVisibility,
  SceneStatus,
  SnapshotWindow,
  SourceType,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  VerificationStatus,
  VideoFormat,
  VoiceoverStatus,
} from '../types/workspace';

export interface Translations {
  appName: string;
  localFirstBadge: string;
  searchPlaceholder: string;
  searchShortcut: string;
  quickSearchTitle: string;
  noSearchResults: string;
  nav: {
    all_channels: string;
    overview: string;
    ideas: string;
    episodes: string;
    calendar: string;
    sources: string;
    assets: string;
    competitors: string;
    analytics: string;
    tasks: string;
    timeline: string;
    notes: string;
    templates: string;
    settings: string;
  };
  sidebar: {
    workspace: string;
    databases: string;
    customDatabases: string;
    newDatabase: string;
    databaseNamePlaceholder: string;
    reference: string;
    quickCreate: string;
    pinned: string;
    noPinned: string;
    lightMode: string;
    darkMode: string;
    languageLabel: string;
    savedLocally: string;
  };
  common: {
    new: string;
    save: string;
    saved: string;
    cancel: string;
    delete: string;
    edit: string;
    close: string;
    duplicate: string;
    archive: string;
    unarchive: string;
    archived: string;
    activeOnly: string;
    showArchived: string;
    fullPage: string;
    sidePeek: string;
    fromTemplate: string;
    blankPage: string;
    exportCsv: string;
    exportJson: string;
    importJson: string;
    search: string;
    filterAll: string;
    clearFilters: string;
    emptyTitle: string;
    confirmDeleteTitle: string;
    confirmDeleteBody: string;
    untitled: string;
    open: string;
    pin: string;
    unpin: string;
    copy: string;
    copied: string;
    today: string;
    prev: string;
    next: string;
    actions: string;
    all: string;
    none: string;
    words: string;
    estReadTime: string;
    minutesShort: string;
    add: string;
  };
  overview: {
    title: string;
    subtitle: string;
    inProduction: string;
    publishedVideos: string;
    ideasBacklog: string;
    openTasks: string;
    upcomingPublications: string;
    priorityTasks: string;
    recentActivity: string;
    recentNotes: string;
    viewAll: string;
    newEpisode: string;
    newIdea: string;
    newSource: string;
    newTask: string;
    noUpcoming: string;
    noTasksDue: string;
    noActivity: string;
    noNotes: string;
    updatedLabel: string;
  };
  ideas: {
    title: string;
    subtitle: string;
    newIdea: string;
    views: {
      table: string;
      cards: string;
    };
    fields: {
      title: string;
      civilization: string;
      period: string;
      storyAngle: string;
      demand: string;
      competition: string;
      priority: string;
      status: string;
      notes: string;
      linkedVideo: string;
    };
    promoteToVideo: string;
    promotedSuccess: string;
    emptyState: string;
  };
  episodes: {
    title: string;
    subtitle: string;
    newEpisode: string;
    views: {
      board: string;
      table: string;
      calendar: string;
    };
    fields: {
      title: string;
      series: string;
      civilization: string;
      topic: string;
      era: string;
      stage: string;
      format: string;
      targetDate: string;
      duration: string;
      hook: string;
      thumbnail: string;
      youtubeUrl: string;
      sources: string;
      cover: string;
      customProperties: string;
    };
    manageProperties: string;
    propertyNamePlaceholder: string;
    propertyTypeText: string;
    propertyTypeSelect: string;
    propertyOptionsPlaceholder: string;
    addProperty: string;
    tabs: {
      script: string;
      sources: string;
      assets: string;
      tasks: string;
      analytics: string;
    };
    covers: {
      none: string;
      relief: string;
      atlas: string;
      library: string;
      slate: string;
      parchment: string;
    };
    attachSource: string;
    detachSource: string;
    noLinkedSources: string;
    addEpisodeTask: string;
    noEpisodeTasks: string;
    emptyState: string;
    moveStage: string;
    scheduledFor: string;
    clickDayToAdd: string;
  };
  calendar: {
    title: string;
    subtitle: string;
    scheduleVideo: string;
    views: {
      calendar: string;
      board: string;
      list: string;
    };
    unscheduled: string;
    noScheduled: string;
  };
  sources: {
    title: string;
    subtitle: string;
    newSource: string;
    views: {
      table: string;
      cards: string;
    };
    fields: {
      title: string;
      author: string;
      type: string;
      era: string;
      region: string;
      yearPeriod: string;
      verification: string;
      reliability: string;
      url: string;
      citation: string;
      keyQuotes: string;
      notes: string;
      usedIn: string;
    };
    copyCitation: string;
    emptyState: string;
  };
  assets: {
    title: string;
    subtitle: string;
    newAsset: string;
    fields: {
      title: string;
      type: string;
      status: string;
      video: string;
      promptText: string;
      fileRef: string;
      notes: string;
    };
    copyPrompt: string;
    emptyState: string;
  };
  competitors: {
    title: string;
    subtitle: string;
    newChannel: string;
    newVideo: string;
    tabs: {
      channels: string;
      videos: string;
    };
    fields: {
      channelName: string;
      url: string;
      subscribers: string;
      frequency: string;
      coreTopics: string;
      notes: string;
      videoTitle: string;
      topic: string;
      views: string;
      publishedDate: string;
      takeaways: string;
      channel: string;
    };
    turnIntoIdea: string;
    ideaCreated: string;
    emptyChannels: string;
    emptyVideos: string;
  };
  analytics: {
    title: string;
    subtitle: string;
    newSnapshot: string;
    comparisonTitle: string;
    snapshotsTitle: string;
    kpis: {
      totalViews: string;
      subsGained: string;
      watchHours: string;
      impressions: string;
      avgCtr: string;
      avgDuration: string;
      avgPctViewed: string;
      estimatedRevenue: string;
      latestWindowNote: string;
    };
    charts: {
      viewsOverTime: string;
      watchHours: string;
      subscriberGrowth: string;
      revenue: string;
      byCivilization: string;
      byTopic: string;
      metricLabel: string;
      noData: string;
      cumulative: string;
      perSnapshot: string;
      snapshotsCount: string;
    };
    provenance: {
      bannerTitle: string;
      manualCount: string;
      externalCount: string;
      externalNotConnected: string;
      externalDesc: string;
      filterAll: string;
      importCsv: string;
      importSuccess: string;
      importEmpty: string;
    };
    dataSources: Record<AnalyticsDataSource, string>;
    fields: {
      video: string;
      window: string;
      recordedDate: string;
      views: string;
      watchHours: string;
      impressions: string;
      ctr: string;
      avgDuration: string;
      retention: string;
      revenue: string;
      likes: string;
      subsGained: string;
      dataSource: string;
      notes: string;
    };
    emptyState: string;
  };
  timeline: {
    title: string;
    subtitle: string;
    newEvent: string;
    views: {
      chronological: string;
      table: string;
    };
    fields: {
      yearSort: string;
      yearSortHelp: string;
      yearLabel: string;
      title: string;
      era: string;
      region: string;
      significance: string;
      linkedEpisodes: string;
    };
    spinEpisode: string;
    episodeCreatedFromEvent: string;
    emptyState: string;
  };
  tasks: {
    title: string;
    subtitle: string;
    quickAddPlaceholder: string;
    addTask: string;
    fields: {
      title: string;
      status: string;
      priority: string;
      category: string;
      dueDate: string;
      episode: string;
      notes: string;
    };
    generalChannelTask: string;
    emptyState: string;
  };
  notes: {
    title: string;
    subtitle: string;
    newNote: string;
    categoryPlaceholder: string;
    emptyState: string;
    selectOrCreate: string;
  };
  editor: {
    addBlock: string;
    headingLevel: string;
    addItem: string;
    linkTitle: string;
    linkUrl: string;
    openLink: string;
    imageUrl: string;
    uploadImage: string;
    imageCaption: string;
    addRow: string;
    addCol: string;
    removeRow: string;
    blocks: {
      heading: string;
      paragraph: string;
      bullet_list: string;
      numbered_list: string;
      quote: string;
      callout: string;
      checklist: string;
      timestamp: string;
      link: string;
      image: string;
      table: string;
      divider: string;
    };
    placeholders: {
      heading: string;
      paragraph: string;
      listItem: string;
      quote: string;
      callout: string;
      checklist: string;
      timestamp: string;
      timecode: string;
    };
    moveUp: string;
    moveDown: string;
    deleteBlock: string;
  };
  notion: {
    propertyTypes: {
      text: string;
      number: string;
      select: string;
      multi_select: string;
      date: string;
      checkbox: string;
      url: string;
      status: string;
      files: string;
      relation: string;
      rollup: string;
    };
    operators: {
      contains: string;
      equals: string;
      not_equals: string;
      gt: string;
      lt: string;
      is_empty: string;
      is_not_empty: string;
      is_true: string;
      is_false: string;
    };
    viewsLabel: string;
    saveView: string;
    updateView: string;
    viewNamePlaceholder: string;
    deleteView: string;
    filters: string;
    addFilter: string;
    sort: string;
    addSort: string;
    asc: string;
    desc: string;
    groupBy: string;
    noGrouping: string;
    gallery: string;
    list: string;
    propertyTypeLabel: string;
    relationTarget: string;
    rollupSource: string;
    rollupField: string;
    rollupAgg: string;
    aggCount: string;
    aggSum: string;
    aggAvg: string;
    aggList: string;
    uploadFile: string;
    addFileUrl: string;
    fileNamePlaceholder: string;
    selectRecords: string;
    noFiles: string;
    newRecord: string;
    deleteDatabase: string;
    confirmDeleteDb: string;
    customDbSubtitle: string;
    builtinSources: string;
    builtinTasks: string;
    builtinAssets: string;
    recordTitlePlaceholder: string;
    duplicated: string;
    archivedToast: string;
    restoredToast: string;
  };
  templates: {
    title: string;
    subtitle: string;
    newTemplate: string;
    useTemplate: string;
    applyTemplate: string;
    templateApplied: string;
    targetDb: string;
    description: string;
    emptyState: string;
    targets: {
      episodes: string;
      ideas: string;
      notes: string;
      custom: string;
    };
  };
  promptTemplates: {
    tabPageTemplates: string;
    tabPromptTemplates: string;
    newPromptTemplate: string;
    name: string;
    description: string;
    category: string;
    scope: string;
    scopeChannel: string;
    scopeGeneral: string;
    contentLabel: string;
    variablesLabel: string;
    previewLabel: string;
    emptyState: string;
    insertTemplate: string;
    duplicatePrompt: string;
    categories: Record<PromptTemplateCategory, string>;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    channelName: string;
    creatorName: string;
    appearanceSection: string;
    themeLabel: string;
    languageLabel: string;
    customPropsSection: string;
    customPropsDesc: string;
    backupSection: string;
    backupDescription: string;
    exportFullJson: string;
    importFullJson: string;
    importModeTitle: string;
    importModeDesc: string;
    importReplace: string;
    importMerge: string;
    csvSection: string;
    csvDescription: string;
    dangerSection: string;
    resetSample: string;
    resetSampleDesc: string;
    clearAll: string;
    clearAllDesc: string;
    confirmResetTitle: string;
    confirmResetBody: string;
    confirmClearTitle: string;
    confirmClearBody: string;
    importSuccess: string;
    importError: string;
    exportSuccess: string;
    resetSuccess: string;
    clearSuccess: string;
    channelBackupSection: string;
    channelBackupDesc: string;
    exportChannelJson: string;
    importChannelJson: string;
    importAsNewChannel: string;
    channelDangerSection: string;
    resetChannelSample: string;
    resetChannelSampleDesc: string;
    clearChannelData: string;
    clearChannelDataDesc: string;
    confirmResetChannelBody: string;
    confirmClearChannelBody: string;
  };
  channels: {
    switchChannel: string;
    allChannelsOverview: string;
    activeChannels: string;
    archivedChannels: string;
    newChannel: string;
    editChannel: string;
    manageChannels: string;
    duplicateChannel: string;
    duplicateWithData: string;
    duplicateEmptyStructure: string;
    archiveChannel: string;
    restoreChannel: string;
    deleteChannel: string;
    confirmDeleteTitle: string;
    confirmDeleteBody: string;
    deletedToast: string;
    createdToast: string;
    duplicatedToast: string;
    switchedToast: string;
    isolationErrorToast: string;
    noArchived: string;
    fields: {
      name: string;
      creatorName: string;
      logo: string;
      uploadLogo: string;
      banner: string;
      bannerUrl: string;
      description: string;
      language: string;
      country: string;
      niche: string;
      url: string;
      timezone: string;
      currency: string;
      cadence: string;
      publishDays: string;
      publishTime: string;
      scheduleNotes: string;
      contentStrategy: string;
      targetAudience: string;
      contentStyle: string;
      toneOfVoice: string;
    };
    scheduleSection: string;
    days: Record<string, string>;
  };
  allChannels: {
    title: string;
    subtitle: string;
    totalChannels: string;
    totalInProduction: string;
    totalPublished: string;
    totalViews: string;
    totalWatchHours: string;
    totalSubsGained: string;
    totalRevenue: string;
    totalOpenTasks: string;
    comparisonTitle: string;
    openWorkspace: string;
    crossUpcomingTitle: string;
    crossTasksTitle: string;
    columns: {
      channel: string;
      nicheLang: string;
      schedule: string;
      pipeline: string;
      published: string;
      views: string;
      watchHours: string;
      subs: string;
      revenue: string;
      avgCtr: string;
    };
  };
  categories: {
    label: string;
    sectionSubtitle: string;
    selectPlaceholder: string;
    searchPlaceholder: string;
    channelSection: string;
    channelSectionDesc: string;
    generalSection: string;
    generalSectionDesc: string;
    generalBadge: string;
    channelBadge: string;
    addCategory: string;
    addGeneralCategory: string;
    editCategory: string;
    manageCategories: string;
    deleteCategory: string;
    newCategoryShort: string;
    noCategories: string;
    noGeneralCategories: string;
    nameLabel: string;
    namePlaceholder: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    colorLabel: string;
    iconLabel: string;
    duplicateError: string;
    createdToast: string;
    updatedToast: string;
    deletedToast: string;
    usageCount: string;
    ideasLabel: string;
    videosLabel: string;
    sourcesLabel: string;
    eventsLabel: string;
    deleteConfirmTitle: string;
    deleteConfirmBody: string;
    deleteHasLinksWarning: string;
    reassignLabel: string;
    clearAssignment: string;
    unassigned: string;
    allCategories: string;
  };
  production: {
    pipelineFlow: string;
    dragHint: string;
    tabs: {
      brief: string;
      script: string;
      research: string;
      voicePrompts: string;
      scenes: string;
      editThumb: string;
      seo: string;
      analytics: string;
    };
    briefSection: string;
    briefPlaceholder: string;
    storyAngle: string;
    storyAnglePlaceholder: string;
    altTitlesSection: string;
    altTitleLabel: string;
    useAsPrimary: string;
    chars: string;
    thumbnailConceptsSection: string;
    addThumbnailConcept: string;
    conceptLabel: string;
    overlayText: string;
    visualComposition: string;
    thumbnailImage: string;
    primarySelected: string;
    hookSection: string;
    hookPlaceholder: string;
    spokenEstimate: string;
    secondsShort: string;
    scriptSection: string;
    timelineSection: string;
    addTimelineBeat: string;
    yearOrDate: string;
    historicalEvent: string;
    location: string;
    factCheckSection: string;
    addFactCheck: string;
    claimLabel: string;
    sourceRefLabel: string;
    factStatuses: Record<FactCheckStatus, string>;
    quickAddSource: string;
    sourceTitlePlaceholder: string;
    sourceAuthorPlaceholder: string;
    sourceUrlPlaceholder: string;
    voiceoverSection: string;
    narrator: string;
    toneAndPacing: string;
    micSetup: string;
    recordingDate: string;
    durationEstimate: string;
    voStatus: string;
    voStatuses: Record<VoiceoverStatus, string>;
    audioAttachments: string;
    uploadAudio: string;
    addAudioUrl: string;
    aiPromptManager: string;
    addPrompt: string;
    promptTitlePlaceholder: string;
    promptTextPlaceholder: string;
    sendToScene: string;
    scenePlannerSection: string;
    addScene: string;
    sceneNumber: string;
    timestamp: string;
    narration: string;
    imagePrompt: string;
    imageFile: string;
    uploadSceneImage: string;
    sceneStatus: string;
    sceneStatuses: Record<SceneStatus, string>;
    importPromptFromManager: string;
    editingChecklistSection: string;
    loadStandardChecklist: string;
    addChecklistItem: string;
    checklistCategories: Record<EditingChecklistCategory, string>;
    seoSection: string;
    seoTitle: string;
    description: string;
    chaptersSection: string;
    addChapter: string;
    copyChapters: string;
    syncChaptersFromScript: string;
    tagsSection: string;
    addTagPlaceholder: string;
    copyTags: string;
    playlist: string;
    visibility: string;
    publishTime: string;
    visibilities: Record<PublishVisibility, string>;
    logSnapshot: string;
    postPublishNotes: string;
  };
  stages: Record<ProductionStage, string>;
  formats: Record<VideoFormat, string>;
  eras: Record<string, string>;
  demandLevels: Record<DemandLevel, string>;
  ideaStatuses: Record<IdeaStatus, string>;
  sourceTypes: Record<SourceType, string>;
  verifications: Record<VerificationStatus, string>;
  assetTypes: Record<AssetType, string>;
  assetStatuses: Record<AssetStatus, string>;
  snapshotWindows: Record<SnapshotWindow, string>;
  taskStatuses: Record<TaskStatus, string>;
  taskPriorities: Record<TaskPriority, string>;
  taskCategories: Record<TaskCategory, string>;
  ui: {
    collapseSidebar: string;
    expandSidebar: string;
    shortcutsTitle: string;
    shortcutsSubtitle: string;
    shortcutsButton: string;
    rightClickHint: string;
    contextMenu: {
      openPage: string;
      pin: string;
      unpin: string;
      duplicate: string;
      promoteToVideo: string;
      markDone: string;
      markTodo: string;
      archive: string;
      restore: string;
      delete: string;
    };
    commandActions: {
      quickActionsTitle: string;
      recordsTitle: string;
      goToPrefix: string;
      newVideo: string;
      newIdea: string;
      toggleTheme: string;
      toggleLanguage: string;
      toggleSidebar: string;
      openShortcuts: string;
      footerNavigate: string;
      footerSelect: string;
      footerClose: string;
    };
    shortcuts: {
      groupNavigation: string;
      groupWorkspace: string;
      cmdPalette: string;
      toggleSidebar: string;
      toggleTheme: string;
      newItem: string;
      showShortcuts: string;
      closeModal: string;
      goDashboard: string;
      goIdeas: string;
      goEpisodes: string;
      goCalendar: string;
      goSources: string;
      goAnalytics: string;
      goTasks: string;
      goSettings: string;
    };
  };
}

export const translations: Record<Language, Translations> = {
  en: {
    appName: 'Creator Studio HQ',
    localFirstBadge: 'Local IndexedDB',
    searchPlaceholder: 'Search videos, ideas, sources, prompts, competitors...',
    searchShortcut: '⌘K',
    quickSearchTitle: 'Quick Workspace Search',
    noSearchResults: 'No matching items found across your workspace.',
    nav: {
      all_channels: 'All Channels Overview',
      overview: 'Dashboard',
      ideas: 'Content Ideas',
      episodes: 'Video Production',
      calendar: 'Content Calendar',
      sources: 'Research Library',
      assets: 'Assets & Prompts',
      competitors: 'Competitor Research',
      analytics: 'Analytics',
      tasks: 'Tasks',
      timeline: 'Key Milestones',
      notes: 'Channel Wiki',
      templates: 'Templates & Prompts',
      settings: 'Settings & Backup',
    },
    sidebar: {
      workspace: 'Workspace',
      databases: 'Channel Modules',
      customDatabases: 'Custom Databases',
      newDatabase: 'New Database',
      databaseNamePlaceholder: 'Database name...',
      reference: 'Reference & Docs',
      quickCreate: 'Quick Create',
      pinned: 'Pinned Pages',
      noPinned: 'Pin a video or wiki page for quick access.',
      lightMode: 'Light',
      darkMode: 'Dark',
      languageLabel: 'فارسی (RTL)',
      savedLocally: 'Auto-saved locally',
    },
    common: {
      new: 'New',
      save: 'Save',
      saved: 'Saved',
      cancel: 'Cancel',
      delete: 'Delete',
      edit: 'Edit',
      close: 'Close',
      duplicate: 'Duplicate',
      archive: 'Archive',
      unarchive: 'Restore',
      archived: 'Archived',
      activeOnly: 'Active',
      showArchived: 'Show Archived',
      fullPage: 'Full Page',
      sidePeek: 'Side Peek',
      fromTemplate: 'From Template',
      blankPage: 'Blank Page',
      exportCsv: 'Export CSV',
      exportJson: 'Export JSON',
      importJson: 'Import JSON',
      search: 'Search...',
      filterAll: 'All',
      clearFilters: 'Clear filters',
      emptyTitle: 'Nothing here yet',
      confirmDeleteTitle: 'Delete this item?',
      confirmDeleteBody: 'This action permanently removes the item from your local workspace database.',
      untitled: 'Untitled',
      open: 'Open',
      pin: 'Pin to sidebar',
      unpin: 'Unpin',
      copy: 'Copy',
      copied: 'Copied',
      today: 'Today',
      prev: 'Previous',
      next: 'Next',
      actions: 'Actions',
      all: 'All',
      none: 'None',
      words: 'words',
      estReadTime: 'narration',
      minutesShort: 'min',
      add: 'Add',
    },
    overview: {
      title: 'Dashboard',
      subtitle: 'Channel overview, active production statistics, upcoming publications, pending tasks, and recent workspace activity.',
      inProduction: 'Videos in Production',
      publishedVideos: 'Published Videos',
      ideasBacklog: 'Content Ideas',
      openTasks: 'Pending Tasks',
      upcomingPublications: 'Upcoming Publications',
      priorityTasks: 'Pending Tasks',
      recentActivity: 'Recent Activity',
      recentNotes: 'Channel Wiki & Pinned Guides',
      viewAll: 'View all',
      newEpisode: 'New Video',
      newIdea: 'New Idea',
      newSource: 'Add Source',
      newTask: 'Add Task',
      noUpcoming: 'No upcoming scheduled publications.',
      noTasksDue: 'All production tasks are completed.',
      noActivity: 'No recent activity recorded yet.',
      noNotes: 'Create your first channel guide or production template.',
      updatedLabel: 'Updated',
    },
    ideas: {
      title: 'Content Ideas',
      subtitle: 'Capture and score video concepts by topic, category, angle, audience demand, and competition.',
      newIdea: 'New Idea',
      views: {
        table: 'Table',
        cards: 'Cards',
      },
      fields: {
        title: 'Idea Title',
        civilization: 'Subtopic / Series',
        period: 'Category',
        storyAngle: 'Angle / Hook',
        demand: 'Demand',
        competition: 'Competition',
        priority: 'Priority',
        status: 'Status',
        notes: 'Research & Angle Notes',
        linkedVideo: 'Production Video',
      },
      promoteToVideo: 'Promote to Video Production',
      promotedSuccess: 'Idea promoted to Video Production.',
      emptyState: 'No content ideas match your current search or filters.',
    },
    episodes: {
      title: 'Video Production',
      subtitle: 'Complete video database with customizable properties, stage pipeline, script blocks, linked sources, assets, and tasks.',
      newEpisode: 'New Video',
      views: {
        board: 'Board',
        table: 'Table',
        calendar: 'Calendar',
      },
      fields: {
        title: 'Video Title',
        series: 'Series / Playlist',
        civilization: 'Subtopic / Region',
        topic: 'Video Topic',
        era: 'Category',
        stage: 'Stage',
        format: 'Format',
        targetDate: 'Publish Date',
        duration: 'Est. Runtime (min)',
        hook: 'Opening Hook',
        thumbnail: 'Thumbnail Concept',
        youtubeUrl: 'YouTube URL',
        sources: 'Linked Sources',
        cover: 'Page Cover',
        customProperties: 'Custom Properties',
      },
      manageProperties: 'Customize Properties',
      propertyNamePlaceholder: 'Property name (e.g., Fact-Checker)',
      propertyTypeText: 'Text',
      propertyTypeSelect: 'Select',
      propertyOptionsPlaceholder: 'Comma-separated options (e.g., Light, Heavy)',
      addProperty: 'Add Property',
      tabs: {
        script: 'Script & Outline',
        sources: 'Sources',
        assets: 'Assets & Prompts',
        tasks: 'Tasks',
        analytics: 'Analytics',
      },
      covers: {
        none: 'No Cover',
        relief: 'Warm Editorial',
        atlas: 'Ocean Horizon',
        library: 'Deep Studio',
        slate: 'Dark Slate',
        parchment: 'Warm Neutral',
      },
      attachSource: 'Link a source from library...',
      detachSource: 'Unlink',
      noLinkedSources: 'No sources linked to this video yet.',
      addEpisodeTask: 'Add a task for this video...',
      noEpisodeTasks: 'No tasks linked to this video yet.',
      emptyState: 'No videos match your current filters.',
      moveStage: 'Move stage',
      scheduledFor: 'Scheduled releases',
      clickDayToAdd: 'Click any date to schedule a video.',
    },
    calendar: {
      title: 'Content Calendar',
      subtitle: 'Plan and inspect your channel release schedule across Calendar, Board, and List views.',
      scheduleVideo: 'Schedule Video',
      views: {
        calendar: 'Calendar',
        board: 'Board',
        list: 'List',
      },
      unscheduled: 'Unscheduled',
      noScheduled: 'No videos match your calendar filters.',
    },
    sources: {
      title: 'Research Library',
      subtitle: 'Catalog books, articles, primary references, URLs, notes, and reliability ratings.',
      newSource: 'Add Source',
      views: {
        table: 'Table',
        cards: 'Reading Cards',
      },
      fields: {
        title: 'Source Title',
        author: 'Author / Publisher',
        type: 'Source Type',
        era: 'Category',
        region: 'Subtopic / Scope',
        yearPeriod: 'Publication Date / Year',
        verification: 'Verification',
        reliability: 'Reliability Rating',
        url: 'Source URL / Reference',
        citation: 'Formatted Citation',
        keyQuotes: 'Key Quotes & Excerpts',
        notes: 'Research Notes',
        usedIn: 'Used In Videos',
      },
      copyCitation: 'Copy Citation',
      emptyState: 'No research sources match your search or filters.',
    },
    assets: {
      title: 'Assets & Prompts',
      subtitle: 'Organize AI image prompts, generated images, voiceovers, music stems, thumbnails, and editing project files.',
      newAsset: 'New Asset / Prompt',
      fields: {
        title: 'Asset / Prompt Name',
        type: 'Asset Type',
        status: 'Status',
        video: 'Linked Video',
        promptText: 'AI Prompt Text',
        fileRef: 'File Path / Asset Reference',
        notes: 'Production Notes',
      },
      copyPrompt: 'Copy Prompt',
      emptyState: 'No assets or prompts match your filters.',
    },
    competitors: {
      title: 'Competitor Research',
      subtitle: 'Benchmark peer channels, standout videos, view counts, winning topics, and publishing cadences.',
      newChannel: 'Add Channel',
      newVideo: 'Log Competitor Video',
      tabs: {
        channels: 'Channels',
        videos: 'Successful Videos',
      },
      fields: {
        channelName: 'Channel Name',
        url: 'Channel URL',
        subscribers: 'Subscribers',
        frequency: 'Publishing Frequency',
        coreTopics: 'Core Topics & Format',
        notes: 'Channel Notes',
        videoTitle: 'Video Title',
        topic: 'Topic / Angle',
        views: 'Views',
        publishedDate: 'Published Date',
        takeaways: 'Hook & Packaging Takeaways',
        channel: 'Channel',
      },
      turnIntoIdea: 'Create Content Idea',
      ideaCreated: 'Added topic to Content Ideas.',
      emptyChannels: 'No competitor channels logged yet.',
      emptyVideos: 'No competitor videos logged yet.',
    },
    analytics: {
      title: 'Analytics',
      subtitle: 'Track video performance across 24h, 7d, and 28d snapshots—all totals and averages computed directly from your stored records.',
      newSnapshot: 'Log Manual Snapshot',
      comparisonTitle: '24h · 7d · 28d Performance Progression',
      snapshotsTitle: 'Stored Performance Snapshots',
      kpis: {
        totalViews: 'Total Views',
        subsGained: 'Subscribers Gained',
        watchHours: 'Watch Hours',
        impressions: 'Impressions',
        avgCtr: 'Average CTR',
        avgDuration: 'Avg View Duration',
        avgPctViewed: 'Avg % Viewed',
        estimatedRevenue: 'Estimated Revenue',
        latestWindowNote: 'Totals reflect each video’s latest snapshot (or the active window filter) to prevent double-counting 24h/7d/28d milestones.',
      },
      charts: {
        viewsOverTime: 'Views Over Time',
        watchHours: 'Watch Hours',
        subscriberGrowth: 'Subscriber Growth',
        revenue: 'Estimated Revenue',
        byCivilization: 'Performance by Category',
        byTopic: 'Performance by Video Topic',
        metricLabel: 'Metric',
        noData: 'Log snapshots to populate this chart from real stored data.',
        cumulative: 'Cumulative',
        perSnapshot: 'Snapshot',
        snapshotsCount: 'snapshots',
      },
      provenance: {
        bannerTitle: 'Data Provenance & External Sync',
        manualCount: 'Manual Entries',
        externalCount: 'External Integration',
        externalNotConnected: 'No External API Synced',
        externalDesc: 'Manual entries are stored locally in IndexedDB. External integration remains disconnected with zero fabricated numbers unless you import a YouTube Studio CSV export.',
        filterAll: 'All Sources',
        importCsv: 'Import YouTube CSV',
        importSuccess: 'Imported external CSV analytics records.',
        importEmpty: 'No valid analytics rows found in CSV (needs Views or Watch Hours column).',
      },
      dataSources: {
        manual: 'Manual Entry',
        external_api: 'External Integration',
      },
      fields: {
        video: 'Video',
        window: 'Snapshot Window',
        recordedDate: 'Recorded Date',
        views: 'Views',
        watchHours: 'Watch Hours',
        impressions: 'Impressions',
        ctr: 'CTR (%)',
        avgDuration: 'Avg View Duration',
        retention: 'Avg % Viewed',
        revenue: 'Est. Revenue ($)',
        likes: 'Likes',
        subsGained: 'Subscribers Gained',
        dataSource: 'Data Source',
        notes: 'Observations',
      },
      emptyState: 'No analytics snapshots logged yet.',
    },
    timeline: {
      title: 'Key Milestones',
      subtitle: 'Chronological tracker of events, launches, releases, and milestones linked to your video pipeline.',
      newEvent: 'Add Milestone',
      views: {
        chronological: 'Chronological',
        table: 'Table',
      },
      fields: {
        yearSort: 'Sort Order / Year (Numeric)',
        yearSortHelp: 'Use a numeric year or index to sort items (e.g., 2026 or negative numbers for earlier dates).',
        yearLabel: 'Display Date / Label',
        title: 'Milestone Title',
        era: 'Category',
        region: 'Scope / Location',
        significance: 'Key Takeaway / Impact',
        linkedEpisodes: 'Linked Videos',
      },
      spinEpisode: 'Create Video in Production',
      episodeCreatedFromEvent: 'New video created in Video Production and linked to this milestone.',
      emptyState: 'No milestones recorded for this filter.',
    },
    tasks: {
      title: 'Tasks',
      subtitle: 'Manage production tasks with priorities, deadlines, departments, and direct video relations.',
      quickAddPlaceholder: 'Add a new task (e.g., Verify facts, Export graphics)...',
      addTask: 'Add Task',
      fields: {
        title: 'Task',
        status: 'Status',
        priority: 'Priority',
        category: 'Department',
        dueDate: 'Deadline',
        episode: 'Linked Video',
        notes: 'Notes',
      },
      generalChannelTask: 'General Channel Task',
      emptyState: 'No tasks match your current filters.',
    },
    notes: {
      title: 'Channel Wiki',
      subtitle: 'Document editorial standards, narration guides, sponsor templates, and seasonal roadmaps.',
      newNote: 'New Page',
      categoryPlaceholder: 'Category (e.g., Style Guide)',
      emptyState: 'No pages yet. Create your first wiki page.',
      selectOrCreate: 'Select a page from the list or create a new one.',
    },
    editor: {
      addBlock: 'Add block',
      headingLevel: 'Cycle H1 / H2 / H3',
      addItem: 'Add item',
      linkTitle: 'Link label...',
      linkUrl: 'https://...',
      openLink: 'Open',
      imageUrl: 'Paste image URL...',
      uploadImage: 'Upload image',
      imageCaption: 'Image caption or credit...',
      addRow: 'Add row',
      addCol: 'Add column',
      removeRow: 'Remove row',
      blocks: {
        heading: 'Heading',
        paragraph: 'Text',
        bullet_list: 'Bullet List',
        numbered_list: 'Numbered List',
        quote: 'Source Quote',
        callout: 'Review Note',
        checklist: 'Checklist',
        timestamp: 'Chapter / Timecode',
        link: 'Link',
        image: 'Image',
        table: 'Table',
        divider: 'Divider',
      },
      placeholders: {
        heading: 'Section heading...',
        paragraph: 'Write narration, context, or production notes...',
        listItem: 'List item...',
        quote: 'Paste reference quote and attribution...',
        callout: 'Fact-check reminder, note, or visual cue...',
        checklist: 'Shot list or verification item...',
        timestamp: 'Chapter title or scene cue...',
        timecode: '00:00',
      },
      moveUp: 'Move up',
      moveDown: 'Move down',
      deleteBlock: 'Remove block',
    },
    notion: {
      propertyTypes: {
        text: 'Text',
        number: 'Number',
        select: 'Select',
        multi_select: 'Multi-select',
        date: 'Date',
        checkbox: 'Checkbox',
        url: 'URL',
        status: 'Status',
        files: 'Files',
        relation: 'Relation',
        rollup: 'Rollup',
      },
      operators: {
        contains: 'Contains',
        equals: 'Equals',
        not_equals: 'Does not equal',
        gt: 'Greater than',
        lt: 'Less than',
        is_empty: 'Is empty',
        is_not_empty: 'Is not empty',
        is_true: 'Checked',
        is_false: 'Unchecked',
      },
      viewsLabel: 'Saved Views',
      saveView: 'Save View',
      updateView: 'Save Changes',
      viewNamePlaceholder: 'View name (e.g., Ready to Edit)...',
      deleteView: 'Delete View',
      filters: 'Filter',
      addFilter: 'Add filter',
      sort: 'Sort',
      addSort: 'Add sort',
      asc: 'Ascending',
      desc: 'Descending',
      groupBy: 'Group',
      noGrouping: 'No grouping',
      gallery: 'Gallery',
      list: 'List',
      propertyTypeLabel: 'Property Type',
      relationTarget: 'Related Database',
      rollupSource: 'Relation Field',
      rollupField: 'Target Property',
      rollupAgg: 'Calculate',
      aggCount: 'Count items',
      aggSum: 'Sum numbers',
      aggAvg: 'Average',
      aggList: 'List values',
      uploadFile: 'Upload file',
      addFileUrl: 'Add file URL',
      fileNamePlaceholder: 'File label...',
      selectRecords: 'Link records...',
      noFiles: 'No files attached',
      newRecord: 'New Record',
      deleteDatabase: 'Delete Database',
      confirmDeleteDb: 'Delete this custom database and all its records?',
      customDbSubtitle: 'Custom Notion-style database with customizable properties, relations, rollups, and rich pages.',
      builtinSources: 'Linked Sources (Built-in)',
      builtinTasks: 'Linked Tasks (Built-in)',
      builtinAssets: 'Linked Assets (Built-in)',
      recordTitlePlaceholder: 'Record title...',
      duplicated: 'Record duplicated.',
      archivedToast: 'Moved to archive.',
      restoredToast: 'Restored from archive.',
    },
    templates: {
      title: 'Templates & Prompts',
      subtitle: 'Reusable blueprints for video scripts, research briefs, wiki pages, and dynamic prompt templates.',
      newTemplate: 'New Template',
      useTemplate: 'Use Template',
      applyTemplate: 'Insert Template Blocks',
      templateApplied: 'Template blocks applied to page.',
      targetDb: 'Target Database',
      description: 'Template Description',
      emptyState: 'No page templates yet. Create your first reusable blueprint.',
      targets: {
        episodes: 'Video Production',
        ideas: 'Content Ideas',
        notes: 'Channel Wiki',
        custom: 'Custom Databases',
      },
    },
    promptTemplates: {
      tabPageTemplates: 'Page Templates',
      tabPromptTemplates: 'Prompt Templates',
      newPromptTemplate: 'New Prompt Template',
      name: 'Template Name',
      description: 'Description',
      category: 'Prompt Type',
      scope: 'Scope',
      scopeChannel: 'Active Channel',
      scopeGeneral: 'General (All Channels)',
      contentLabel: 'Prompt Body (supports {{variables}})',
      variablesLabel: 'Insert Variable',
      previewLabel: 'Live Preview',
      emptyState: 'No prompt templates yet. Create reusable prompts with dynamic variables for any niche.',
      insertTemplate: 'Insert from Prompt Template',
      duplicatePrompt: 'Duplicate Prompt',
      categories: {
        script: 'Script',
        thumbnail: 'Thumbnail',
        visual: 'Visual / Scene',
        seo: 'SEO & Metadata',
        research: 'Research',
        idea: 'Idea Generation',
        custom: 'Custom',
      },
    },
    settings: {
      title: 'Settings & Backup',
      subtitle: 'Customize channel identity, custom video properties, theme, language direction, and JSON/CSV exports.',
      profileSection: 'Channel Identity',
      channelName: 'Channel Name',
      creatorName: 'Studio / Creator Name',
      appearanceSection: 'Appearance & Language',
      themeLabel: 'Interface Theme',
      languageLabel: 'Language & Direction',
      customPropsSection: 'Customizable Video Properties',
      customPropsDesc: 'Define custom fields that appear inside every Video Production page and table.',
      backupSection: 'Workspace Backup (JSON)',
      backupDescription: 'Export your entire local IndexedDB workspace as a portable JSON file, or restore from a backup.',
      exportFullJson: 'Export Workspace JSON',
      importFullJson: 'Import Workspace JSON',
      importModeTitle: 'Choose Import Mode',
      importModeDesc: 'Select how to apply the imported JSON backup to your current workspace.',
      importReplace: 'Replace Current Workspace',
      importMerge: 'Merge with Existing Data',
      csvSection: 'Database Exports (CSV)',
      csvDescription: 'Download individual databases for this channel as UTF-8 CSV spreadsheets.',
      dangerSection: 'Full Multi-Channel Workspace Reset',
      resetSample: 'Restore All Sample Channels',
      resetSampleDesc: 'Replace every channel and record across the entire app with the starter sample channels.',
      clearAll: 'Wipe Entire Workspace',
      clearAllDesc: 'Delete all channels and data across the entire app to start from a single blank channel.',
      confirmResetTitle: 'Restore sample workspace?',
      confirmResetBody: 'This replaces all channels and local records with the built-in multi-channel sample dataset.',
      confirmClearTitle: 'Clear entire workspace?',
      confirmClearBody: 'All channels and local records will be permanently deleted unless you exported a JSON backup first.',
      importSuccess: 'Backup imported successfully.',
      importError: 'Invalid JSON backup file. Please verify the file format.',
      exportSuccess: 'Export downloaded.',
      resetSuccess: 'Workspace restored to sample data.',
      clearSuccess: 'Cleared successfully.',
      channelBackupSection: 'Active Channel Backup & Restore (JSON)',
      channelBackupDesc: 'Export or restore only the active channel without affecting any other channel workspace.',
      exportChannelJson: 'Backup Active Channel',
      importChannelJson: 'Restore Channel Backup',
      importAsNewChannel: 'Import as New Channel',
      channelDangerSection: 'Active Channel Data Management',
      resetChannelSample: 'Reset This Channel to Sample',
      resetChannelSampleDesc: 'Replace only the active channel’s records with starter sample content.',
      clearChannelData: 'Clear This Channel’s Records',
      clearChannelDataDesc: 'Remove all videos, ideas, sources, tasks, and analytics inside this channel only.',
      confirmResetChannelBody: 'Only the active channel’s records will be replaced. Other channels remain untouched.',
      confirmClearChannelBody: 'All records inside the active channel will be permanently removed. Other channels remain untouched.',
    },
    channels: {
      switchChannel: 'Switch Channel',
      allChannelsOverview: 'All Channels Overview',
      activeChannels: 'Channels',
      archivedChannels: 'Archived Channels',
      newChannel: 'New Channel',
      editChannel: 'Channel Profile & Settings',
      manageChannels: 'Manage Channels',
      duplicateChannel: 'Duplicate Channel',
      duplicateWithData: 'Duplicate channel & all its records',
      duplicateEmptyStructure: 'Duplicate settings & empty workspace only',
      archiveChannel: 'Archive Channel',
      restoreChannel: 'Restore Channel',
      deleteChannel: 'Delete Channel',
      confirmDeleteTitle: 'Permanently delete channel?',
      confirmDeleteBody: 'This permanently deletes the channel and ALL videos, ideas, sources, assets, tasks, notes, and analytics belonging to it.',
      deletedToast: 'Channel deleted.',
      createdToast: 'New channel workspace created.',
      duplicatedToast: 'Channel duplicated cleanly.',
      switchedToast: 'Switched channel workspace.',
      isolationErrorToast: 'Blocked cross-channel edit to protect data isolation.',
      noArchived: 'No archived channels.',
      fields: {
        name: 'Channel Name',
        creatorName: 'Studio / Host Name',
        logo: 'Channel Logo (URL or Upload)',
        uploadLogo: 'Upload Logo',
        banner: 'Banner Style / Custom Image',
        bannerUrl: 'Or paste custom banner image URL...',
        description: 'Channel Description',
        language: 'Channel Language & Direction',
        country: 'Country / Target Region',
        niche: 'Channel Niche / Topic',
        url: 'YouTube Channel URL',
        timezone: 'Timezone',
        currency: 'Revenue Currency',
        cadence: 'Publishing Cadence',
        publishDays: 'Publish Days',
        publishTime: 'Default Publish Time',
        scheduleNotes: 'Schedule & Cadence Notes',
        contentStrategy: 'Editorial Content Strategy',
        targetAudience: 'Target Audience',
        contentStyle: 'Content Style',
        toneOfVoice: 'Tone of Voice',
      },
      scheduleSection: 'Publishing Schedule & Strategy',
      days: {
        Mon: 'Mon',
        Tue: 'Tue',
        Wed: 'Wed',
        Thu: 'Thu',
        Fri: 'Fri',
        Sat: 'Sat',
        Sun: 'Sun',
      },
    },
    allChannels: {
      title: 'All Channels Overview',
      subtitle: 'Combined studio analytics, performance comparisons, and upcoming releases across all isolated YouTube channel workspaces.',
      totalChannels: 'Active Channels',
      totalInProduction: 'In Production (All)',
      totalPublished: 'Published Videos (All)',
      totalViews: 'Combined Views',
      totalWatchHours: 'Combined Watch Hours',
      totalSubsGained: 'Combined Subscribers Gained',
      totalRevenue: 'Combined Est. Revenue',
      totalOpenTasks: 'Open Tasks (All)',
      comparisonTitle: 'Channel-by-Channel Performance & Pipeline',
      openWorkspace: 'Open Workspace',
      crossUpcomingTitle: 'Upcoming Releases Across Channels',
      crossTasksTitle: 'High-Priority Tasks Across Channels',
      columns: {
        channel: 'Channel',
        nicheLang: 'Niche & Language',
        schedule: 'Schedule',
        pipeline: 'In Production',
        published: 'Published',
        views: 'Views',
        watchHours: 'Watch Hours',
        subs: 'Subs Gained',
        revenue: 'Est. Revenue',
        avgCtr: 'Avg CTR',
      },
    },
    categories: {
      label: 'Category',
      sectionSubtitle: 'Create, edit, and organize channel-private categories or shared General categories usable across every channel.',
      selectPlaceholder: 'Select category...',
      searchPlaceholder: 'Search categories...',
      channelSection: 'Channel Categories',
      channelSectionDesc: 'Categories created here are private to the active channel and never appear in other channels.',
      generalSection: 'General Categories (All Channels)',
      generalSectionDesc: 'Shared categories available inside every channel workspace alongside channel-specific categories.',
      generalBadge: 'General',
      channelBadge: 'Channel',
      addCategory: 'Add Category',
      addGeneralCategory: 'Add General Category',
      editCategory: 'Edit Category',
      manageCategories: 'Manage Categories',
      deleteCategory: 'Delete Category',
      newCategoryShort: 'Add new category...',
      noCategories: 'No custom categories for this channel yet.',
      noGeneralCategories: 'No general categories defined yet.',
      nameLabel: 'Category Name',
      namePlaceholder: 'e.g., Tutorials, News, Deep Dives, Reviews...',
      descriptionLabel: 'Description (optional)',
      descriptionPlaceholder: 'Short note about what belongs in this category',
      colorLabel: 'Color',
      iconLabel: 'Icon',
      duplicateError: 'A category with this name already exists in this scope.',
      createdToast: 'Category created.',
      updatedToast: 'Category updated.',
      deletedToast: 'Category deleted.',
      usageCount: 'items',
      ideasLabel: 'ideas',
      videosLabel: 'videos',
      sourcesLabel: 'sources',
      eventsLabel: 'events',
      deleteConfirmTitle: 'Delete category?',
      deleteConfirmBody: 'This category will be permanently removed.',
      deleteHasLinksWarning: 'Some records are currently linked to this category. Choose what to do with them before deleting:',
      reassignLabel: 'Move linked records to',
      clearAssignment: 'Leave unassigned (clear category)',
      unassigned: 'Unassigned',
      allCategories: 'All Categories',
    },
    production: {
      pipelineFlow: 'Visual Production Pipeline',
      dragHint: 'Drag video cards across pipeline stages to update status.',
      tabs: {
        brief: 'Brief & Titles',
        script: 'Hook & Script',
        research: 'Timeline & Sources',
        voicePrompts: 'Voice & AI Prompts',
        scenes: 'Scene Planner',
        editThumb: 'Thumbnails & Edit',
        seo: 'SEO & Schedule',
        analytics: 'Analytics',
      },
      briefSection: 'Video Brief & Core Thesis',
      briefPlaceholder: 'Summarize what the viewer will learn, key stakes, and narrative arc...',
      storyAngle: 'Content Angle',
      storyAnglePlaceholder: 'Unique angle or central question driving this video...',
      altTitlesSection: 'Three Alternative Titles (A/B Ideas)',
      altTitleLabel: 'Title Option',
      useAsPrimary: 'Set Primary',
      chars: 'chars',
      thumbnailConceptsSection: 'Thumbnail Concepts',
      addThumbnailConcept: 'Add Concept',
      conceptLabel: 'Concept Name',
      overlayText: 'Overlay Text (2–4 words)',
      visualComposition: 'Visual Composition & Focal Subject',
      thumbnailImage: 'Reference / Draft Thumbnail',
      primarySelected: 'Selected Primary',
      hookSection: 'Opening Hook (First 30–60 Seconds)',
      hookPlaceholder: 'Write the exact spoken hook that earns attention in the first 30 seconds...',
      spokenEstimate: 'Spoken estimate',
      secondsShort: 'sec',
      scriptSection: 'Full Video Script',
      timelineSection: 'Video Outline & Key Beats',
      addTimelineBeat: 'Add Key Beat',
      yearOrDate: 'Date / Beat Label',
      historicalEvent: 'Key Event / Section',
      location: 'Context / Location',
      factCheckSection: 'Fact-Checking Notes',
      addFactCheck: 'Add Verification Note',
      claimLabel: 'Claim / Statistic / Point',
      sourceRefLabel: 'Source Reference',
      factStatuses: {
        verified: 'Verified',
        needs_check: 'Needs Check',
        disputed: 'Needs Debate / Context',
      },
      quickAddSource: 'Quick-Add Research Source with Link',
      sourceTitlePlaceholder: 'Source title...',
      sourceAuthorPlaceholder: 'Author / Archive...',
      sourceUrlPlaceholder: 'https://...',
      voiceoverSection: 'Voiceover Direction & Recording Info',
      narrator: 'Narrator / Voice',
      toneAndPacing: 'Tone & Pacing Notes',
      micSetup: 'Mic / Voice Model',
      recordingDate: 'Recording Date',
      durationEstimate: 'Target Runtime',
      voStatus: 'Voiceover Status',
      voStatuses: {
        not_started: 'Not Started',
        recording: 'Recording',
        recorded: 'Recorded',
        mastered: 'Mastered',
      },
      audioAttachments: 'Audio File Attachments (Voiceover & Stems)',
      uploadAudio: 'Upload Audio File',
      addAudioUrl: 'Attach Audio URL',
      aiPromptManager: 'AI Image Generation Prompt Manager',
      addPrompt: 'New AI Image Prompt',
      promptTitlePlaceholder: 'Prompt label (e.g., Opening Scene Wide Shot)...',
      promptTextPlaceholder: 'Detailed visual prompt, lighting, composition, lens, aspect ratio...',
      sendToScene: 'Create Scene from Prompt',
      scenePlannerSection: 'Visual Scene Planner',
      addScene: 'Add Scene',
      sceneNumber: 'Scene #',
      timestamp: 'Timestamp',
      narration: 'Narration Line',
      imagePrompt: 'Image Prompt',
      imageFile: 'Scene Image File',
      uploadSceneImage: 'Upload Image',
      sceneStatus: 'Production Status',
      sceneStatuses: {
        planned: 'Planned',
        prompt_ready: 'Prompt Ready',
        generated: 'Generated',
        approved: 'Approved',
        on_timeline: 'On Timeline',
      },
      importPromptFromManager: 'Insert from Prompt Manager',
      editingChecklistSection: 'Editing & Post-Production Checklist',
      loadStandardChecklist: 'Load Standard Checklist',
      addChecklistItem: 'Add checklist step...',
      checklistCategories: {
        assembly: 'Rough Cut & Assembly',
        motion_maps: 'Visuals & Motion Graphics',
        audio_mix: 'Sound Design & Mix',
        color_grade: 'Color & Visual Polish',
        qa_export: 'QA & Export',
      },
      seoSection: 'YouTube SEO, Metadata & Publishing Schedule',
      seoTitle: 'Final SEO Display Title',
      description: 'Video Description',
      chaptersSection: 'YouTube Chapters',
      addChapter: 'Add Chapter',
      copyChapters: 'Copy Chapters',
      syncChaptersFromScript: 'Import from Script/Scenes',
      tagsSection: 'Search Tags',
      addTagPlaceholder: 'Type tag and press Enter...',
      copyTags: 'Copy All Tags',
      playlist: 'Target Playlist',
      visibility: 'Visibility',
      publishTime: 'Publish Time',
      visibilities: {
        public: 'Public',
        unlisted: 'Unlisted',
        private: 'Private',
        scheduled: 'Scheduled Premiere / Drop',
      },
      logSnapshot: 'Log Analytics Snapshot',
      postPublishNotes: 'Post-Publication Retrospective & Optimization Notes',
    },
    stages: {
      idea: 'Idea',
      researching: 'Research',
      scripting: 'Script',
      fact_check: 'Fact Check',
      voiceover: 'Voiceover',
      visual_generation: 'Visual Generation',
      editing: 'Editing',
      thumbnail_seo: 'Thumbnail & SEO',
      scheduled: 'Scheduled',
      published: 'Published',
      analytics_review: 'Analytics Review',
    },
    formats: {
      documentary: 'Deep Dive / Feature',
      essay: 'Video Essay',
      short: 'Short / Reel',
      map_explainer: 'Visual Explainer',
    },
    eras: {
      antiquity: 'Ancient & Antiquity',
      classical: 'Classical Era',
      medieval: 'Medieval Era',
      early_modern: 'Early Modern',
      modern: 'Modern History',
    },
    demandLevels: {
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    ideaStatuses: {
      backlog: 'Backlog',
      evaluating: 'Evaluating',
      approved: 'Approved',
      in_production: 'In Production',
      archived: 'Archived',
    },
    sourceTypes: {
      primary: 'Primary Source',
      book: 'Book',
      paper: 'Article / Paper',
      archive: 'Report / Dataset',
      documentary: 'Video / Reference',
    },
    verifications: {
      verified: 'Verified',
      cross_check: 'Cross-Check Needed',
      unverified: 'Unverified',
    },
    assetTypes: {
      ai_prompt: 'AI Image Prompt',
      generated_image: 'Generated Image',
      voiceover: 'Voiceover',
      music: 'Music / Audio',
      thumbnail: 'Thumbnail',
      project_file: 'Project File',
    },
    assetStatuses: {
      needed: 'Needed',
      draft: 'Draft',
      ready: 'Ready',
      approved: 'Approved',
    },
    snapshotWindows: {
      '24h': '24 Hours',
      '7d': '7 Days',
      '28d': '28 Days',
    },
    taskStatuses: {
      todo: 'To Do',
      in_progress: 'In Progress',
      done: 'Done',
    },
    taskPriorities: {
      high: 'High',
      medium: 'Medium',
      low: 'Low',
    },
    taskCategories: {
      research: 'Research',
      writing: 'Scriptwriting',
      audio: 'Audio & Voice',
      visuals: 'Visuals & Graphics',
      editing: 'Video Editing',
      publishing: 'Publishing',
    },
    ui: {
      collapseSidebar: 'Collapse sidebar (⌘\\)',
      expandSidebar: 'Expand sidebar (⌘\\)',
      shortcutsTitle: 'Keyboard Shortcuts',
      shortcutsSubtitle: 'Navigate databases, trigger quick actions, and work faster without leaving the keyboard.',
      shortcutsButton: 'Keyboard shortcuts (?)',
      rightClickHint: 'Right-click cards or rows for quick actions',
      contextMenu: {
        openPage: 'Open page',
        pin: 'Pin to sidebar',
        unpin: 'Unpin from sidebar',
        duplicate: 'Duplicate',
        promoteToVideo: 'Promote to Video Production',
        markDone: 'Mark as done',
        markTodo: 'Mark as to-do',
        archive: 'Move to archive',
        restore: 'Restore from archive',
        delete: 'Delete permanently',
      },
      commandActions: {
        quickActionsTitle: 'Quick Actions & Navigation',
        recordsTitle: 'Workspace Pages & Records',
        goToPrefix: 'Go to',
        newVideo: 'Create new video in production',
        newIdea: 'Create new content idea',
        toggleTheme: 'Toggle light / dark theme',
        toggleLanguage: 'Switch language (EN / FA)',
        toggleSidebar: 'Toggle sidebar',
        openShortcuts: 'View keyboard shortcuts',
        footerNavigate: 'Navigate',
        footerSelect: 'Open / Run',
        footerClose: 'Close',
      },
      shortcuts: {
        groupNavigation: 'Navigation Chords (Press G, then key)',
        groupWorkspace: 'Workspace & Actions',
        cmdPalette: 'Open Command Palette',
        toggleSidebar: 'Collapse / expand sidebar',
        toggleTheme: 'Switch light / dark theme',
        newItem: 'New item in active view',
        showShortcuts: 'Open this shortcuts guide',
        closeModal: 'Close open dialog or drawer',
        goDashboard: 'Go to Dashboard',
        goIdeas: 'Go to Content Ideas',
        goEpisodes: 'Go to Video Production',
        goCalendar: 'Go to Content Calendar',
        goSources: 'Go to Research Library',
        goAnalytics: 'Go to Analytics',
        goTasks: 'Go to Tasks',
        goSettings: 'Go to Settings & Backup',
      },
    },
  },
  fa: {
    appName: 'استودیو مدیریت کانال‌ها',
    localFirstBadge: 'ذخیره محلی IndexedDB',
    searchPlaceholder: 'جستجو در ویدیوها، ایده‌ها، منابع، پرامپت‌ها، رقبا...',
    searchShortcut: '⌘K',
    quickSearchTitle: 'جستجوی سریع فضای کار',
    noSearchResults: 'موردی مطابق جستجوی شما یافت نشد.',
    nav: {
      all_channels: 'نمای کلی همه کانال‌ها',
      overview: 'داشبورد',
      ideas: 'ایده‌های محتوا',
      episodes: 'تولید ویدیو',
      calendar: 'تقویم محتوا',
      sources: 'کتابخانه پژوهش',
      assets: 'فایل‌ها و پرامپت‌ها',
      competitors: 'تحلیل رقبا',
      analytics: 'آمار و تحلیل',
      tasks: 'وظایف',
      timeline: 'رویدادها و نقاط عطف',
      notes: 'ویکی کانال',
      templates: 'الگوها و پرامپت‌ها',
      settings: 'تنظیمات و پشتیبان‌گیری',
    },
    sidebar: {
      workspace: 'فضای کار',
      databases: 'ماژول‌های کانال',
      customDatabases: 'پایگاه‌های داده سفارشی',
      newDatabase: 'پایگاه داده جدید',
      databaseNamePlaceholder: 'نام پایگاه داده...',
      reference: 'مراجع و اسناد',
      quickCreate: 'ایجاد سریع',
      pinned: 'صفحات سنجاق‌شده',
      noPinned: 'ویدیو یا صفحه‌ای را برای دسترسی سریع سنجاق کنید.',
      lightMode: 'روشن',
      darkMode: 'تاریک',
      languageLabel: 'English (LTR)',
      savedLocally: 'ذخیره خودکار در مرورگر',
    },
    common: {
      new: 'جدید',
      save: 'ذخیره',
      saved: 'ذخیره شد',
      cancel: 'لغو',
      delete: 'حذف',
      edit: 'ویرایش',
      close: 'بستن',
      duplicate: 'تکثیر',
      archive: 'بایگانی',
      unarchive: 'بازگردانی',
      archived: 'بایگانی‌شده',
      activeOnly: 'فعال',
      showArchived: 'نمایش بایگانی',
      fullPage: 'صفحه کامل',
      sidePeek: 'نمای کناری',
      fromTemplate: 'از الگو',
      blankPage: 'صفحه خالی',
      exportCsv: 'خروجی CSV',
      exportJson: 'خروجی JSON',
      importJson: 'ورودی JSON',
      search: 'جستجو...',
      filterAll: 'همه',
      clearFilters: 'پاک کردن فیلترها',
      emptyTitle: 'هنوز موردی ثبت نشده است',
      confirmDeleteTitle: 'این مورد حذف شود؟',
      confirmDeleteBody: 'این عملیات مورد انتخاب‌شده را برای همیشه از پایگاه داده محلی حذف می‌کند.',
      untitled: 'بدون عنوان',
      open: 'باز کردن',
      pin: 'سنجاق به نوار کناری',
      unpin: 'برداشتن سنجاق',
      copy: 'کپی',
      copied: 'کپی شد',
      today: 'امروز',
      prev: 'قبلی',
      next: 'بعدی',
      actions: 'عملیات',
      all: 'همه',
      none: 'هیچ‌کدام',
      words: 'کلمه',
      estReadTime: 'زمان روایت',
      minutesShort: 'دقیقه',
      add: 'افزودن',
    },
    overview: {
      title: 'داشبورد',
      subtitle: 'نمای کلی کانال، آمار تولید، انتشارهای پیش‌رو، وظایف باز و فعالیت‌های اخیر فضای کار.',
      inProduction: 'ویدیوهای در حال تولید',
      publishedVideos: 'ویدیوهای منتشرشده',
      ideasBacklog: 'ایده‌های محتوا',
      openTasks: 'وظایف باز',
      upcomingPublications: 'انتشارهای پیش‌رو',
      priorityTasks: 'وظایف اولویت‌دار',
      recentActivity: 'فعالیت‌های اخیر',
      recentNotes: 'راهنماها و ویکی کانال',
      viewAll: 'مشاهده همه',
      newEpisode: 'ویدیوی جدید',
      newIdea: 'ایده جدید',
      newSource: 'افزودن منبع',
      newTask: 'افزودن وظیفه',
      noUpcoming: 'ویدیویی در صف انتشار پیش‌رو زمان‌بندی نشده است.',
      noTasksDue: 'تمامی وظایف تولید انجام شده‌اند.',
      noActivity: 'هنوز فعالیتی ثبت نشده است.',
      noNotes: 'اولین راهنمای کانال یا الگوی تولید خود را بسازید.',
      updatedLabel: 'به‌روزرسانی',
    },
    ideas: {
      title: 'ایده‌های محتوا',
      subtitle: 'ثبت و ارزیابی ایده‌های ویدیو بر اساس موضوع، دسته‌بندی، زاویه محتوا، تقاضا، رقابت و اولویت.',
      newIdea: 'ایده جدید',
      views: {
        table: 'جدول',
        cards: 'کارت‌ها',
      },
      fields: {
        title: 'عنوان ایده',
        civilization: 'زیرموضوع / سری',
        period: 'دسته‌بندی',
        storyAngle: 'زاویه محتوا / قلاب',
        demand: 'تقاضا',
        competition: 'رقابت',
        priority: 'اولویت',
        status: 'وضعیت',
        notes: 'یادداشت‌های ایده',
        linkedVideo: 'ویدیوی متصل',
      },
      promoteToVideo: 'انتقال به خط تولید ویدیو',
      promotedSuccess: 'ایده با موفقیت به تولید ویدیو منتقل شد.',
      emptyState: 'هیچ ایده‌ای مطابق جستجو یا فیلترهای فعلی یافت نشد.',
    },
    episodes: {
      title: 'تولید ویدیو',
      subtitle: 'پایگاه داده کامل ویدیوها با ویژگی‌های قابل سفارشی‌سازی، مراحل تولید، فیلم‌نامه، منابع و دارایی‌ها.',
      newEpisode: 'ویدیوی جدید',
      views: {
        board: 'بورد کانبان',
        table: 'جدول',
        calendar: 'تقویم',
      },
      fields: {
        title: 'عنوان ویدیو',
        series: 'مجموعه / پلی‌لیست',
        civilization: 'زیرموضوع / محدوده',
        topic: 'موضوع ویدیو',
        era: 'دسته‌بندی',
        stage: 'مرحله تولید',
        format: 'قالب ویدیو',
        targetDate: 'تاریخ انتشار',
        duration: 'مدت تقریبی (دقیقه)',
        hook: 'قلاب آغازین',
        thumbnail: 'ایده تامنیل',
        youtubeUrl: 'لینک یوتیوب',
        sources: 'منابع متصل',
        cover: 'کاور صفحه',
        customProperties: 'ویژگی‌های سفارشی',
      },
      manageProperties: 'سفارشی‌سازی ویژگی‌ها',
      propertyNamePlaceholder: 'نام ویژگی (مثلاً: ناظر علمی)',
      propertyTypeText: 'متن',
      propertyTypeSelect: 'انتخابی',
      propertyOptionsPlaceholder: 'گزینه‌ها با ویرگول (مثلاً: سبک، سنگین)',
      addProperty: 'افزودن ویژگی',
      tabs: {
        script: 'فیلم‌نامه و ساختار',
        sources: 'منابع',
        assets: 'فایل‌ها و پرامپت‌ها',
        tasks: 'وظایف',
        analytics: 'آمار',
      },
      covers: {
        none: 'بدون کاور',
        relief: 'سرمقاله‌ای گرم',
        atlas: 'افق آبی',
        library: 'استودیو تیره',
        slate: 'تیره مینیمال',
        parchment: 'خنثی گرم',
      },
      attachSource: 'اتصال منبع از کتابخانه...',
      detachSource: 'قطع اتصال',
      noLinkedSources: 'هنوز منبعی به این ویدیو متصل نشده است.',
      addEpisodeTask: 'افزودن وظیفه برای این ویدیو...',
      noEpisodeTasks: 'هنوز وظیفه‌ای برای این ویدیو ثبت نشده است.',
      emptyState: 'هیچ ویدیویی مطابق فیلترهای فعلی یافت نشد.',
      moveStage: 'تغییر مرحله',
      scheduledFor: 'انتشارهای برنامه‌ریزی‌شده',
      clickDayToAdd: 'برای زمان‌بندی ویدیوی جدید روی هر تاریخ کلیک کنید.',
    },
    calendar: {
      title: 'تقویم محتوا',
      subtitle: 'برنامه‌ریزی و بررسی زمان‌بندی انتشار ویدیوها در نماهای تقویم، بورد و فهرست.',
      scheduleVideo: 'زمان‌بندی ویدیو',
      views: {
        calendar: 'تقویم',
        board: 'بورد',
        list: 'فهرست',
      },
      unscheduled: 'بدون تاریخ',
      noScheduled: 'ویدیویی مطابق فیلترهای تقویم یافت نشد.',
    },
    sources: {
      title: 'کتابخانه پژوهش',
      subtitle: 'ثبت کتاب‌ها، مقالات، منابع مرجع، لینک‌ها، یادداشت‌ها و امتیاز اعتبار.',
      newSource: 'افزودن منبع',
      views: {
        table: 'جدول',
        cards: 'کارت‌های مطالعه',
      },
      fields: {
        title: 'عنوان منبع',
        author: 'نویسنده / ناشر',
        type: 'نوع منبع',
        era: 'دسته‌بندی',
        region: 'زیرموضوع / دامنه',
        yearPeriod: 'تاریخ انتشار / سال',
        verification: 'راستی‌آزمایی',
        reliability: 'امتیاز اعتبار',
        url: 'لینک منبع / مرجع',
        citation: 'ارجاع استاندارد',
        keyQuotes: 'نقل‌قول‌های کلیدی',
        notes: 'یادداشت‌های پژوهشی',
        usedIn: 'استفاده در ویدیوها',
      },
      copyCitation: 'کپی ارجاع',
      emptyState: 'هیچ منبعی مطابق جستجو یا فیلترها یافت نشد.',
    },
    assets: {
      title: 'فایل‌ها و پرامپت‌ها',
      subtitle: 'مدیریت پرامپت‌های تصویر هوش مصنوعی، تصاویر تولیدشده، صداگذاری، موسیقی، تامنیل و فایل‌های پروژه.',
      newAsset: 'دارایی / پرامپت جدید',
      fields: {
        title: 'عنوان دارایی / پرامپت',
        type: 'نوع دارایی',
        status: 'وضعیت',
        video: 'ویدیوی مرتبط',
        promptText: 'متن پرامپت هوش مصنوعی',
        fileRef: 'مسیر فایل / ارجاع دارایی',
        notes: 'یادداشت‌های تولید',
      },
      copyPrompt: 'کپی پرامپت',
      emptyState: 'هیچ دارایی یا پرامپتی مطابق فیلترها یافت نشد.',
    },
    competitors: {
      title: 'تحلیل رقبا',
      subtitle: 'بررسی کانال‌های رقیب، ویدیوهای موفق، بازدیدها، موضوعات پربازده و نرخ انتشار.',
      newChannel: 'افزودن کانال',
      newVideo: 'ثبت ویدیوی رقیب',
      tabs: {
        channels: 'کانال‌ها',
        videos: 'ویدیوهای موفق',
      },
      fields: {
        channelName: 'نام کانال',
        url: 'لینک کانال',
        subscribers: 'مشترکین',
        frequency: 'نرخ انتشار',
        coreTopics: 'موضوعات اصلی و سبک',
        notes: 'تحلیل کانال',
        videoTitle: 'عنوان ویدیو',
        topic: 'موضوع / زاویه',
        views: 'بازدید',
        publishedDate: 'تاریخ انتشار',
        takeaways: 'نکات کلیدی قلاب و بسته‌بندی',
        channel: 'کانال',
      },
      turnIntoIdea: 'ساخت ایده محتوا',
      ideaCreated: 'موضوع به پایگاه ایده‌های محتوا اضافه شد.',
      emptyChannels: 'هنوز کانال رقیبی ثبت نشده است.',
      emptyVideos: 'هنوز ویدیوی رقیبی ثبت نشده است.',
    },
    analytics: {
      title: 'آمار و تحلیل',
      subtitle: 'رصد عملکرد ویدیوها در بازه‌های ۲۴ ساعت، ۷ روز و ۲۸ روز پس از انتشار؛ تمام مجموع‌ها و میانگین‌ها مستقیماً از رکوردهای ذخیره‌شده محاسبه می‌شوند.',
      newSnapshot: 'ثبت دستی آمار',
      comparisonTitle: 'روند عملکرد ۲۴ ساعت · ۷ روز · ۲۸ روز',
      snapshotsTitle: 'اسنپ‌شات‌های ثبت‌شده عملکرد',
      kpis: {
        totalViews: 'مجموع بازدید',
        subsGained: 'مشترک جدید',
        watchHours: 'ساعت تماشا',
        impressions: 'نمایش (Impressions)',
        avgCtr: 'میانگین CTR',
        avgDuration: 'میانگین مدت تماشا',
        avgPctViewed: 'میانگین درصد دیده‌شده',
        estimatedRevenue: 'درآمد تخمینی',
        latestWindowNote: 'برای جلوگیری از شمارش چندباره بازه‌های ۲۴ ساعت/۷ روز/۲۸ روز یک ویدیو، مجموع‌ها بر اساس آخرین بازه هر ویدیو (یا فیلتر بازه فعال) محاسبه می‌شوند.',
      },
      charts: {
        viewsOverTime: 'روند بازدید در طول زمان',
        watchHours: 'ساعت تماشا',
        subscriberGrowth: 'رشد مشترکین',
        revenue: 'درآمد تخمینی',
        byCivilization: 'عملکرد بر اساس دسته‌بندی',
        byTopic: 'عملکرد بر اساس موضوع ویدیو',
        metricLabel: 'شاخص',
        noData: 'برای نمایش نمودار از داده‌های واقعی، اسنپ‌شات ثبت کنید.',
        cumulative: 'تجمعی',
        perSnapshot: 'مقطع زمانی',
        snapshotsCount: 'اسنپ‌شات',
      },
      provenance: {
        bannerTitle: 'منبع داده و شفافیت آمار',
        manualCount: 'ورودی دستی',
        externalCount: 'اتصال خارجی',
        externalNotConnected: 'API خارجی متصل نیست',
        externalDesc: 'داده‌های دستی در پایگاه محلی IndexedDB ذخیره می‌شوند. هیچ آمار خارجی ساختگی تولید نمی‌شود؛ فقط در صورت ورود فایل CSV یوتیوب استودیو، داده‌های خارجی ثبت می‌شوند.',
        filterAll: 'همه منابع',
        importCsv: 'ورود فایل CSV یوتیوب',
        importSuccess: 'داده‌های خارجی از فایل CSV با موفقیت وارد شدند.',
        importEmpty: 'ردیف معتبری در فایل CSV یافت نشد.',
      },
      dataSources: {
        manual: 'ثبت دستی',
        external_api: 'اتصال خارجی',
      },
      fields: {
        video: 'ویدیو',
        window: 'بازه زمانی',
        recordedDate: 'تاریخ ثبت',
        views: 'بازدید',
        watchHours: 'ساعت تماشا',
        impressions: 'نمایش (Impressions)',
        ctr: 'نرخ کلیک (CTR %)',
        avgDuration: 'میانگین زمان تماشا',
        retention: 'میانگین درصد تماشا (%)',
        revenue: 'درآمد تخمینی ($)',
        likes: 'لایک',
        subsGained: 'مشترک جدید',
        dataSource: 'منبع داده',
        notes: 'تحلیل و مشاهدات',
      },
      emptyState: 'هنوز گزارش آماری ثبت نشده است.',
    },
    timeline: {
      title: 'رویدادها و نقاط عطف',
      subtitle: 'مرجع زمانی رویدادها، انتشارها و نقاط عطف کلیدی متصل به خط تولید ویدیوهای شما.',
      newEvent: 'افزودن رویداد',
      views: {
        chronological: 'ترتیب زمانی',
        table: 'جدول',
      },
      fields: {
        yearSort: 'ترتیب / سال عددی',
        yearSortHelp: 'برای مرتب‌سازی از عدد یا سال استفاده کنید (مثلاً 2026 یا اعداد منفی برای تاریخ‌های قبل).',
        yearLabel: 'برچسب تاریخ / زمان',
        title: 'عنوان رویداد / نقطه عطف',
        era: 'دسته‌بندی',
        region: 'محدوده / دامنه',
        significance: 'اهمیت و نتیجه کلیدی',
        linkedEpisodes: 'ویدیوهای مرتبط',
      },
      spinEpisode: 'ساخت ویدیو در خط تولید',
      episodeCreatedFromEvent: 'ویدیوی جدید در بخش تولید ایجاد و به این رویداد متصل شد.',
      emptyState: 'رویدادی برای این فیلتر ثبت نشده است.',
    },
    tasks: {
      title: 'وظایف',
      subtitle: 'مدیریت وظایف تولید با اولویت، سررسید، دپارتمان و اتصال مستقیم به ویدیوها.',
      quickAddPlaceholder: 'افزودن وظیفه جدید (مثلاً: بررسی داده‌ها، طراحی گرافیک)...',
      addTask: 'افزودن',
      fields: {
        title: 'عنوان وظیفه',
        status: 'وضعیت',
        priority: 'اولویت',
        category: 'بخش',
        dueDate: 'سررسید',
        episode: 'ویدیوی مرتبط',
        notes: 'توضیحات',
      },
      generalChannelTask: 'وظیفه عمومی کانال',
      emptyState: 'هیچ وظیفه‌ای با فیلترهای فعلی یافت نشد.',
    },
    notes: {
      title: 'ویکی کانال',
      subtitle: 'تدوین استانداردهای روایت، راهنمای ارجاع‌دهی، قالب توضیحات و برنامه فصلی کانال.',
      newNote: 'صفحه جدید',
      categoryPlaceholder: 'دسته‌بندی (مثلاً: راهنمای سبک)',
      emptyState: 'هنوز یادداشتی ثبت نشده است. اولین صفحه خود را بسازید.',
      selectOrCreate: 'یک صفحه از فهرست انتخاب کنید یا صفحه جدیدی بسازید.',
    },
    editor: {
      addBlock: 'افزودن بلوک',
      headingLevel: 'تغییر سطح تیتر H1/H2/H3',
      addItem: 'افزودن مورد',
      linkTitle: 'عنوان لینک...',
      linkUrl: 'https://...',
      openLink: 'باز کردن',
      imageUrl: 'آدرس اینترنتی تصویر...',
      uploadImage: 'آپلود تصویر',
      imageCaption: 'توضیح تصویر یا منبع...',
      addRow: 'سطر جدید',
      addCol: 'ستون جدید',
      removeRow: 'حذف سطر',
      blocks: {
        heading: 'تیتر بخش',
        paragraph: 'متن',
        bullet_list: 'فهرست نقطه‌ای',
        numbered_list: 'فهرست شماره‌دار',
        quote: 'نقل‌قول مرجع',
        callout: 'یادداشت بررسی',
        checklist: 'چک‌لیست',
        timestamp: 'فصل / زمان‌بندی',
        link: 'لینک',
        image: 'تصویر',
        table: 'جدول',
        divider: 'خط جداکننده',
      },
      placeholders: {
        heading: 'عنوان بخش...',
        paragraph: 'متن روایت، توضیحات یا یادداشت‌های تولید را بنویسید...',
        listItem: 'متن مورد فهرست...',
        quote: 'متن نقل‌قول و نام منبع را وارد کنید...',
        callout: 'نکته راستی‌آزمایی، تذکر یا راهنمای تصویر...',
        checklist: 'مورد تصویربرداری یا بررسی...',
        timestamp: 'عنوان فصل یا نشانه صحنه...',
        timecode: '00:00',
      },
      moveUp: 'انتقال به بالا',
      moveDown: 'انتقال به پایین',
      deleteBlock: 'حذف بلوک',
    },
    notion: {
      propertyTypes: {
        text: 'متن',
        number: 'عدد',
        select: 'انتخاب تکی',
        multi_select: 'چندانتخابی',
        date: 'تاریخ',
        checkbox: 'تیک (چک‌باکس)',
        url: 'لینک (URL)',
        status: 'وضعیت',
        files: 'فایل‌ها',
        relation: 'ارتباط (Relation)',
        rollup: 'تجمیع (Rollup)',
      },
      operators: {
        contains: 'شامل باشد',
        equals: 'برابر باشد',
        not_equals: 'برابر نباشد',
        gt: 'بزرگ‌تر از',
        lt: 'کوچک‌تر از',
        is_empty: 'خالی باشد',
        is_not_empty: 'خالی نباشد',
        is_true: 'تیک‌خورده',
        is_false: 'تیک‌نخورده',
      },
      viewsLabel: 'نماهای ذخیره‌شده',
      saveView: 'ذخیره نما',
      updateView: 'به‌روزرسانی نما',
      viewNamePlaceholder: 'نام نما (مثلاً: آماده تدوین)...',
      deleteView: 'حذف نما',
      filters: 'فیلتر',
      addFilter: 'افزودن فیلتر',
      sort: 'مرتب‌سازی',
      addSort: 'افزودن مرتب‌سازی',
      asc: 'صعودی',
      desc: 'نزولی',
      groupBy: 'گروه‌بندی',
      noGrouping: 'بدون گروه‌بندی',
      gallery: 'گالری',
      list: 'فهرست',
      propertyTypeLabel: 'نوع ویژگی',
      relationTarget: 'پایگاه داده هدف',
      rollupSource: 'فیلد ارتباط',
      rollupField: 'ویژگی هدف',
      rollupAgg: 'محاسبه',
      aggCount: 'تعداد موارد',
      aggSum: 'مجموع اعداد',
      aggAvg: 'میانگین',
      aggList: 'فهرست مقادیر',
      uploadFile: 'آپلود فایل',
      addFileUrl: 'افزودن لینک فایل',
      fileNamePlaceholder: 'نام فایل...',
      selectRecords: 'انتخاب رکوردها...',
      noFiles: 'فایلی پیوست نشده است',
      newRecord: 'رکورد جدید',
      deleteDatabase: 'حذف پایگاه داده',
      confirmDeleteDb: 'آیا این پایگاه داده سفارشی و تمامی رکوردهای آن حذف شود؟',
      customDbSubtitle: 'پایگاه داده سفارشی به سبک نوشن با ویژگی‌های دلخواه، ارتباط‌ها، رول‌آپ و صفحات غنی.',
      builtinSources: 'منابع متصل (داخلی)',
      builtinTasks: 'وظایف متصل (داخلی)',
      builtinAssets: 'دارایی‌های متصل (داخلی)',
      recordTitlePlaceholder: 'عنوان رکورد...',
      duplicated: 'رکورد تکثیر شد.',
      archivedToast: 'به بایگانی منتقل شد.',
      restoredToast: 'از بایگانی بازگردانی شد.',
    },
    templates: {
      title: 'الگوها و پرامپت‌ها',
      subtitle: 'الگوهای قابل استفاده مجدد برای فیلم‌نامه، پژوهش، صفحات ویکی و پرامپت‌های پویا برای هر موضوعی.',
      newTemplate: 'الگوی جدید',
      useTemplate: 'ساخت با الگو',
      applyTemplate: 'درج بلوک‌های الگو',
      templateApplied: 'بلوک‌های الگو به صفحه اضافه شدند.',
      targetDb: 'پایگاه داده هدف',
      description: 'توضیحات الگو',
      emptyState: 'هنوز الگویی ساخته نشده است. اولین الگوی خود را ایجاد کنید.',
      targets: {
        episodes: 'تولید ویدیو',
        ideas: 'ایده‌های محتوا',
        notes: 'ویکی کانال',
        custom: 'پایگاه‌های سفارشی',
      },
    },
    promptTemplates: {
      tabPageTemplates: 'الگوهای صفحه',
      tabPromptTemplates: 'الگوهای پرامپت',
      newPromptTemplate: 'الگوی پرامپت جدید',
      name: 'نام الگو',
      description: 'توضیحات',
      category: 'نوع پرامپت',
      scope: 'محدوده دسترسی',
      scopeChannel: 'کانال فعال',
      scopeGeneral: 'عمومی (همه کانال‌ها)',
      contentLabel: 'متن پرامپت (با پشتیبانی از {{متغیرها}})',
      variablesLabel: 'درج متغیر پویا',
      previewLabel: 'پیش‌نمایش زنده',
      emptyState: 'هنوز الگوی پرامپتی ثبت نشده است. پرامپت‌های قابل استفاده مجدد برای هر موضوعی بسازید.',
      insertTemplate: 'درج از الگوی پرامپت',
      duplicatePrompt: 'تکثیر پرامپت',
      categories: {
        script: 'فیلم‌نامه',
        thumbnail: 'تامنیل',
        visual: 'تصویر / صحنه',
        seo: 'سئو و متادیتا',
        research: 'پژوهش',
        idea: 'ایده‌پردازی',
        custom: 'سفارشی',
      },
    },
    settings: {
      title: 'تنظیمات و پشتیبان‌گیری',
      subtitle: 'تنظیم هویت کانال، ویژگی‌های سفارشی ویدیوها، پوسته، زبان و خروجی JSON/CSV.',
      profileSection: 'هویت کانال',
      channelName: 'نام کانال',
      creatorName: 'نام استودیو / سازنده',
      appearanceSection: 'ظاهر و زبان',
      themeLabel: 'پوسته رابط کاربری',
      languageLabel: 'زبان و جهت صفحه',
      customPropsSection: 'ویژگی‌های سفارشی ویدیوها',
      customPropsDesc: 'فیلدهای دلخواهی تعریف کنید که در صفحه و جدول تولید ویدیو نمایش داده شوند.',
      backupSection: 'پشتیبان‌گیری کامل فضای کار (JSON)',
      backupDescription: 'از کل پایگاه داده محلی فایل JSON قابل حمل بگیرید یا فایل پشتیبان را بازیابی کنید.',
      exportFullJson: 'دانلود پشتیبان JSON',
      importFullJson: 'بازیابی فایل JSON',
      importModeTitle: 'انتخاب روش بازیابی',
      importModeDesc: 'نحوه اعمال اطلاعات فایل JSON روی فضای کار فعلی را مشخص کنید.',
      importReplace: 'جایگزینی کامل فضای کار فعلی',
      importMerge: 'ادغام با داده‌های موجود',
      csvSection: 'خروجی جدول‌های داده (CSV)',
      csvDescription: 'دریافت خروجی CSV کانال فعلی با پشتیبانی کامل فارسی (UTF-8) برای اکسل و گوگل شیت.',
      dangerSection: 'بازنشانی کامل کل فضای کار چندکاناله',
      resetSample: 'بازگردانی همه کانال‌های نمونه',
      resetSampleDesc: 'جایگزینی تمام کانال‌ها و داده‌ها در کل برنامه با مجموعه نمونه چندکاناله.',
      clearAll: 'پاکسازی کامل کل برنامه',
      clearAllDesc: 'حذف تمامی کانال‌ها و اطلاعات برای شروع با یک کانال خالی.',
      confirmResetTitle: 'بازگردانی داده‌های نمونه؟',
      confirmResetBody: 'تمام کانال‌ها و داده‌های فعلی شما با مجموعه نمونه اولیه جایگزین خواهند شد.',
      confirmClearTitle: 'پاکسازی کامل فضای کار؟',
      confirmClearBody: 'تمامی کانال‌ها و اطلاعات محلی برای همیشه حذف می‌شوند مگر اینکه خروجی JSON گرفته باشید.',
      importSuccess: 'فایل پشتیبان با موفقیت وارد شد.',
      importError: 'فایل JSON معتبر نیست. لطفاً ساختار فایل را بررسی کنید.',
      exportSuccess: 'خروجی دانلود شد.',
      resetSuccess: 'فضای کار به داده‌های نمونه بازگردانی شد.',
      clearSuccess: 'عملیات پاکسازی انجام شد.',
      channelBackupSection: 'پشتیبان‌گیری و بازیابی مستقل همین کانال (JSON)',
      channelBackupDesc: 'تنها از همین کانال خروجی بگیرید یا فایل پشتیبان آن را بدون تغییر در سایر کانال‌ها بازیابی کنید.',
      exportChannelJson: 'پشتیبان همین کانال',
      importChannelJson: 'بازیابی برای کانال',
      importAsNewChannel: 'ورود به عنوان کانال جدید',
      channelDangerSection: 'مدیریت داده‌های همین کانال',
      resetChannelSample: 'بازنشانی این کانال به نمونه',
      resetChannelSampleDesc: 'جایگزینی فقط داده‌های کانال فعال بدون دست زدن به کانال‌های دیگر.',
      clearChannelData: 'پاکسازی رکوردهای این کانال',
      clearChannelDataDesc: 'حذف تمامی ویدیوها، ایده‌ها، منابع، وظایف و آمار فقط در کانال فعال.',
      confirmResetChannelBody: 'تنها اطلاعات کانال فعال جایگزین می‌شود و سایر کانال‌ها دست‌نخورده باقی می‌مانند.',
      confirmClearChannelBody: 'تمامی اطلاعات کانال فعال حذف می‌شود و سایر کانال‌ها بدون تغییر می‌مانند.',
    },
    channels: {
      switchChannel: 'تغییر کانال',
      allChannelsOverview: 'نمای کلی همه کانال‌ها',
      activeChannels: 'کانال‌های فعال',
      archivedChannels: 'کانال‌های بایگانی‌شده',
      newChannel: 'کانال جدید',
      editChannel: 'پروفایل و تنظیمات کانال',
      manageChannels: 'مدیریت کانال‌ها',
      duplicateChannel: 'تکثیر کانال',
      duplicateWithData: 'تکثیر کانال به همراه تمامی داده‌ها',
      duplicateEmptyStructure: 'تکثیر ساختار و تنظیمات (بدون داده‌ها)',
      archiveChannel: 'بایگانی کانال',
      restoreChannel: 'بازیابی کانال',
      deleteChannel: 'حذف همیشگی کانال',
      confirmDeleteTitle: 'حذف کامل این کانال؟',
      confirmDeleteBody: 'این کار کانال و تمامی ویدیوها، ایده‌ها، منابع، دارایی‌ها، وظایف و آمار متعلق به آن را برای همیشه حذف می‌کند.',
      deletedToast: 'کانال حذف شد.',
      createdToast: 'فضای کار کانال جدید ساخته شد.',
      duplicatedToast: 'کانال با موفقیت تکثیر شد.',
      switchedToast: 'فضای کار کانال تغییر یافت.',
      isolationErrorToast: 'برای حفظ ایزوله‌سازی داده‌ها، از ویرایش متقاطع بین کانال‌ها جلوگیری شد.',
      noArchived: 'کانال بایگانی‌شده‌ای وجود ندارد.',
      fields: {
        name: 'نام کانال',
        creatorName: 'نام استودیو / مجری',
        logo: 'لوگوی کانال (لینک یا آپلود)',
        uploadLogo: 'آپلود لوگو',
        banner: 'بنر کانال / تصویر سفارشی',
        bannerUrl: 'یا لینک تصویر بنر سفارشی...',
        description: 'توضیحات کانال',
        language: 'زبان و جهت کانال',
        country: 'کشور / مخاطب هدف',
        niche: 'حوزه / موضوع کانال',
        url: 'آدرس کانال یوتیوب',
        timezone: 'منطقه زمانی',
        currency: 'واحد پول درآمد',
        cadence: 'تناوب انتشار',
        publishDays: 'روزهای انتشار',
        publishTime: 'ساعت پیش‌فرض انتشار',
        scheduleNotes: 'یادداشت برنامه انتشار',
        contentStrategy: 'استراتژی محتوا و خط تحریریه',
        targetAudience: 'مخاطب هدف',
        contentStyle: 'سبک محتوا',
        toneOfVoice: 'لحن بیان',
      },
      scheduleSection: 'برنامه زمان‌بندی انتشار و استراتژی',
      days: {
        Mon: 'دوشنبه',
        Tue: 'سه‌شنبه',
        Wed: 'چهارشنبه',
        Thu: 'پنج‌شنبه',
        Fri: 'جمعه',
        Sat: 'شنبه',
        Sun: 'یک‌شنبه',
      },
    },
    allChannels: {
      title: 'نمای کلی همه کانال‌ها',
      subtitle: 'آمار تجمیعی، مقایسه عملکرد کانال‌به‌کانال و زمان‌بندی انتشار در تمامی فضاهای کاری مستقل.',
      totalChannels: 'کانال‌های فعال',
      totalInProduction: 'در حال تولید (کل)',
      totalPublished: 'ویدیوهای منتشرشده (کل)',
      totalViews: 'مجموع بازدید کل',
      totalWatchHours: 'مجموع ساعت تماشا',
      totalSubsGained: 'مجموع مشترکین جدید',
      totalRevenue: 'مجموع درآمد تخمینی',
      totalOpenTasks: 'وظایف باز (کل)',
      comparisonTitle: 'مقایسه عملکرد و خط تولید کانال به کانال',
      openWorkspace: 'ورود به فضای کار',
      crossUpcomingTitle: 'انتشارهای پیش رو در همه کانال‌ها',
      crossTasksTitle: 'وظایف اولویت‌دار در همه کانال‌ها',
      columns: {
        channel: 'کانال',
        nicheLang: 'حوزه و زبان',
        schedule: 'برنامه انتشار',
        pipeline: 'در حال تولید',
        published: 'منتشرشده',
        views: 'بازدید',
        watchHours: 'ساعت تماشا',
        subs: 'مشترک جدید',
        revenue: 'درآمد تخمینی',
        avgCtr: 'میانگین CTR',
      },
    },
    categories: {
      label: 'دسته‌بندی',
      sectionSubtitle: 'دسته‌بندی‌های اختصاصی هر کانال یا دسته‌بندی‌های عمومی قابل استفاده در همه کانال‌ها را ایجاد، ویرایش و مدیریت کنید.',
      selectPlaceholder: 'انتخاب دسته‌بندی...',
      searchPlaceholder: 'جستجو در دسته‌بندی‌ها...',
      channelSection: 'دسته‌بندی‌های اختصاصی این کانال',
      channelSectionDesc: 'دسته‌بندی‌هایی که اینجا می‌سازید فقط در همین کانال نمایش داده می‌شوند و در کانال‌های دیگر دیده نمی‌شوند.',
      generalSection: 'دسته‌بندی‌های عمومی (مشترک در همه کانال‌ها)',
      generalSectionDesc: 'این دسته‌بندی‌ها در تمام کانال‌ها در کنار دسته‌بندی‌های اختصاصی همان کانال قابل انتخاب هستند.',
      generalBadge: 'عمومی',
      channelBadge: 'اختصاصی',
      addCategory: 'افزودن دسته‌بندی',
      addGeneralCategory: 'افزودن دسته‌بندی عمومی',
      editCategory: 'ویرایش دسته‌بندی',
      manageCategories: 'مدیریت دسته‌بندی‌ها',
      deleteCategory: 'حذف دسته‌بندی',
      newCategoryShort: 'افزودن دسته‌بندی جدید...',
      noCategories: 'هنوز دسته‌بندی اختصاصی برای این کانال ثبت نشده است.',
      noGeneralCategories: 'هنوز دسته‌بندی عمومی تعریف نشده است.',
      nameLabel: 'نام دسته‌بندی',
      namePlaceholder: 'مثلاً: آموزش، اخبار، بررسی تخصصی، تحلیل...',
      descriptionLabel: 'توضیحات (اختیاری)',
      descriptionPlaceholder: 'توضیح کوتاه درباره محتوای این دسته‌بندی',
      colorLabel: 'رنگ',
      iconLabel: 'آیکون',
      duplicateError: 'دسته‌بندی دیگری با همین نام در این بخش وجود دارد.',
      createdToast: 'دسته‌بندی جدید ایجاد شد.',
      updatedToast: 'دسته‌بندی به‌روزرسانی شد.',
      deletedToast: 'دسته‌بندی حذف شد.',
      usageCount: 'مورد',
      ideasLabel: 'ایده',
      videosLabel: 'ویدیو',
      sourcesLabel: 'منبع',
      eventsLabel: 'رویداد',
      deleteConfirmTitle: 'حذف دسته‌بندی؟',
      deleteConfirmBody: 'این دسته‌بندی برای همیشه حذف خواهد شد.',
      deleteHasLinksWarning: 'برخی ایده‌ها یا ویدیوها به این دسته‌بندی متصل هستند. پیش از حذف، تکلیف آن‌ها را مشخص کنید:',
      reassignLabel: 'انتقال موارد مرتبط به',
      clearAssignment: 'حذف ارتباط (بدون دسته‌بندی)',
      unassigned: 'بدون دسته‌بندی',
      allCategories: 'همه دسته‌بندی‌ها',
    },
    production: {
      pipelineFlow: 'خط تولید بصری ویدیو',
      dragHint: 'کارت‌های ویدیو را بین مراحل تولید بکشید و رها کنید.',
      tabs: {
        brief: 'خلاصه و عنوان‌ها',
        script: 'قلاب و فیلم‌نامه',
        research: 'گاه‌شمار و منابع',
        voicePrompts: 'صداگذاری و پرامپت AI',
        scenes: 'برنامه‌ریز صحنه‌ها',
        editThumb: 'تامنیل و تدوین',
        seo: 'سئو و زمان‌بندی',
        analytics: 'آمار انتشار',
      },
      briefSection: 'خلاصه ویدیو و ایده محوری',
      briefPlaceholder: 'مخاطب چه چیزی یاد می‌گیرد، اهمیت موضوع و ساختار کلی ویدیو...',
      storyAngle: 'زاویه محتوا',
      storyAnglePlaceholder: 'پرسش اصلی یا زاویه متفاوت این ویدیو...',
      altTitlesSection: 'سه عنوان جایگزین (تست A/B)',
      altTitleLabel: 'گزینه عنوان',
      useAsPrimary: 'انتخاب به عنوان عنوان اصلی',
      chars: 'کاراکتر',
      thumbnailConceptsSection: 'ایده‌های تامنیل',
      addThumbnailConcept: 'افزودن ایده تامنیل',
      conceptLabel: 'نام کانسپت',
      overlayText: 'متن روی تامنیل (۲ تا ۴ کلمه)',
      visualComposition: 'ترکیب‌بندی بصری و سوژه کانونی',
      thumbnailImage: 'تصویر مرجع / پیش‌نویس تامنیل',
      primarySelected: 'انتخاب اصلی',
      hookSection: 'قلاب آغازین (۳۰ تا ۶۰ ثانیه نخست)',
      hookPlaceholder: 'متن دقیق شروع ویدیو که در ۳۰ ثانیه اول مخاطب را نگه می‌دارد...',
      spokenEstimate: 'زمان تقریبی خوانش',
      secondsShort: 'ثانیه',
      scriptSection: 'متن کامل فیلم‌نامه ویدیو',
      timelineSection: 'ساختار و بخش‌های کلیدی ویدیو',
      addTimelineBeat: 'افزودن نقطه / بخش کلیدی',
      yearOrDate: 'زمان / برچسب',
      historicalEvent: 'رویداد / نکته کلیدی',
      location: 'محدوده / زمینه',
      factCheckSection: 'یادداشت‌های راستی‌آزمایی و بررسی دقت',
      addFactCheck: 'افزودن مورد بررسی',
      claimLabel: 'ادعا / آمار / نکته کلیدی',
      sourceRefLabel: 'ارجاع به منبع',
      factStatuses: {
        verified: 'تاییدشده',
        needs_check: 'نیازمند بررسی',
        disputed: 'نیازمند توضیح / اختلاف‌نظر',
      },
      quickAddSource: 'افزودن سریع منبع پژوهشی با لینک',
      sourceTitlePlaceholder: 'عنوان منبع...',
      sourceAuthorPlaceholder: 'نویسنده / آرشیو...',
      sourceUrlPlaceholder: 'https://...',
      voiceoverSection: 'اطلاعات صداگذاری و هدایت روایت',
      narrator: 'گوینده / راوی',
      toneAndPacing: 'لحن، ریتم و یادداشت اجرا',
      micSetup: 'میکروفون / مدل صدا',
      recordingDate: 'تاریخ ضبط',
      durationEstimate: 'مدت زمان هدف',
      voStatus: 'وضعیت صداگذاری',
      voStatuses: {
        not_started: 'شروع نشده',
        recording: 'در حال ضبط',
        recorded: 'ضبط شده',
        mastered: 'مسترینگ و نهایی',
      },
      audioAttachments: 'فایل‌های صوتی پیوست (نریشن و استم‌ها)',
      uploadAudio: 'آپلود فایل صوتی',
      addAudioUrl: 'افزودن لینک صوتی',
      aiPromptManager: 'مدیریت پرامپت‌های تولید تصویر با هوش مصنوعی',
      addPrompt: 'پرامپت تصویر جدید',
      promptTitlePlaceholder: 'عنوان پرامپت (مثلاً نمای باز صحنه آغازین)...',
      promptTextPlaceholder: 'توضیحات دقیق تصویر، نورپردازی، ترکیب‌بندی، لنز و نسبت تصویر...',
      sendToScene: 'ساخت صحنه از این پرامپت',
      scenePlannerSection: 'برنامه‌ریز بصری صحنه‌ها',
      addScene: 'افزودن صحنه',
      sceneNumber: 'شماره صحنه',
      timestamp: 'تایم‌کد',
      narration: 'متن روایت (نریشن)',
      imagePrompt: 'پرامپت تصویر',
      imageFile: 'فایل تصویر صحنه',
      uploadSceneImage: 'آپلود تصویر',
      sceneStatus: 'وضعیت تولید',
      sceneStatuses: {
        planned: 'برنامه‌ریزی‌شده',
        prompt_ready: 'پرامپت آماده',
        generated: 'تولیدشده',
        approved: 'تاییدشده',
        on_timeline: 'در تایم‌لاین تدوین',
      },
      importPromptFromManager: 'درج از مدیر پرامپت‌ها',
      editingChecklistSection: 'چک‌لیست تدوین و پس‌تولید',
      loadStandardChecklist: 'بارگذاری چک‌لیست استاندارد',
      addChecklistItem: 'افزودن مورد تدوین...',
      checklistCategories: {
        assembly: 'مونتاژ اولیه و ساختار',
        motion_maps: 'تصویرسازی و موشن‌گرافیک',
        audio_mix: 'صداگذاری و میکس نهایی',
        color_grade: 'اصلاح رنگ و جلوه بصری',
        qa_export: 'بازبینی کیفیت و خروجی',
      },
      seoSection: 'سئو یوتیوب، توضیحات و زمان‌بندی انتشار',
      seoTitle: 'عنوان نهایی سئو شده',
      description: 'توضیحات ویدیو (Description)',
      chaptersSection: 'فصل‌های ویدیو (Chapters)',
      addChapter: 'افزودن فصل',
      copyChapters: 'کپی فصل‌ها',
      syncChaptersFromScript: 'استخراج از فیلم‌نامه / صحنه‌ها',
      tagsSection: 'برچسب‌های جستجو (Tags)',
      addTagPlaceholder: 'تگ را بنویسید و Enter بزنید...',
      copyTags: 'کپی همه تگ‌ها',
      playlist: 'پلی‌لیست مقصد',
      visibility: 'وضعیت نمایش',
      publishTime: 'ساعت انتشار',
      visibilities: {
        public: 'عمومی (Public)',
        unlisted: 'فهرست‌نشده (Unlisted)',
        private: 'خصوصی (Private)',
        scheduled: 'زمان‌بندی انتشار',
      },
      logSnapshot: 'ثبت گزارش آماری جدید',
      postPublishNotes: 'تحلیل پس از انتشار و یادداشت‌های بهینه‌سازی',
    },
    stages: {
      idea: 'ایده',
      researching: 'پژوهش',
      scripting: 'فیلم‌نامه',
      fact_check: 'راستی‌آزمایی',
      voiceover: 'صداگذاری',
      visual_generation: 'تولید تصویر',
      editing: 'تدوین',
      thumbnail_seo: 'تامنیل و سئو',
      scheduled: 'زمان‌بندی‌شده',
      published: 'منتشرشده',
      analytics_review: 'تحلیل عملکرد',
    },
    formats: {
      documentary: 'ویدیوی عمیق / ویژه',
      essay: 'مقاله ویدیویی',
      short: 'ویدیوی کوتاه',
      map_explainer: 'توضیح بصری',
    },
    eras: {
      antiquity: 'باستان و عهد قدیم',
      classical: 'دوران کلاسیک',
      medieval: 'سده‌های میانه',
      early_modern: 'آغاز دوران جدید',
      modern: 'تاریخ معاصر',
    },
    demandLevels: {
      high: 'زیاد',
      medium: 'متوسط',
      low: 'کم',
    },
    ideaStatuses: {
      backlog: 'فهرست ایده',
      evaluating: 'در حال بررسی',
      approved: 'تاییدشده',
      in_production: 'در حال تولید',
      archived: 'بایگانی',
    },
    sourceTypes: {
      primary: 'منبع دست‌اول',
      book: 'کتاب',
      paper: 'مقاله علمی',
      archive: 'گزارش / مجموعه داده',
      documentary: 'ویدیو / مرجع',
    },
    verifications: {
      verified: 'تاییدشده',
      cross_check: 'نیازمند بررسی متقابل',
      unverified: 'تاییدنشده',
    },
    assetTypes: {
      ai_prompt: 'پرامپت تصویر AI',
      generated_image: 'تصویر تولیدشده',
      voiceover: 'فایل صداگذاری',
      music: 'موسیقی / افکت',
      thumbnail: 'تامنیل',
      project_file: 'فایل پروژه',
    },
    assetStatuses: {
      needed: 'مورد نیاز',
      draft: 'پیش‌نویس',
      ready: 'آماده',
      approved: 'تاییدشده',
    },
    snapshotWindows: {
      '24h': '۲۴ ساعت',
      '7d': '۷ روز',
      '28d': '۲۸ روز',
    },
    taskStatuses: {
      todo: 'انجام نشده',
      in_progress: 'در حال انجام',
      done: 'انجام شده',
    },
    taskPriorities: {
      high: 'بالا',
      medium: 'متوسط',
      low: 'پایین',
    },
    taskCategories: {
      research: 'پژوهش',
      writing: 'نگارش',
      audio: 'صدا و روایت',
      visuals: 'تصویرسازی و گرافیک',
      editing: 'تدوین',
      publishing: 'انتشار',
    },
    ui: {
      collapseSidebar: 'بستن نوار کناری (⌘\\)',
      expandSidebar: 'باز کردن نوار کناری (⌘\\)',
      shortcutsTitle: 'میانبرهای صفحه‌کلید',
      shortcutsSubtitle: 'جابه‌جایی سریع میان بخش‌ها و اجرای دستورات بدون نیاز به موس.',
      shortcutsButton: 'میانبرهای صفحه‌کلید (?)',
      rightClickHint: 'برای دسترسی به گزینه‌های سریع روی کارت‌ها یا ردیف‌ها کلیک راست کنید',
      contextMenu: {
        openPage: 'باز کردن صفحه',
        pin: 'سنجاق در نوار کناری',
        unpin: 'حذف سنجاق از نوار کناری',
        duplicate: 'تکثیر (کپی)',
        promoteToVideo: 'انتقال به خط تولید ویدیو',
        markDone: 'علامت زدن به عنوان انجام‌شده',
        markTodo: 'تغییر به انجام‌نشده',
        archive: 'انتقال به بایگانی',
        restore: 'بازیابی از بایگانی',
        delete: 'حذف همیشگی',
      },
      commandActions: {
        quickActionsTitle: 'اقدامات سریع و ناوبری',
        recordsTitle: 'صفحات و رکوردهای فضای کاری',
        goToPrefix: 'برو به',
        newVideo: 'ساخت ویدیوی جدید در خط تولید',
        newIdea: 'ثبت ایده محتوای جدید',
        toggleTheme: 'تغییر پوسته روشن / تاریک',
        toggleLanguage: 'تغییر زبان (فارسی / انگلیسی)',
        toggleSidebar: 'باز و بسته کردن نوار کناری',
        openShortcuts: 'نمایش راهنمای میانبرها',
        footerNavigate: 'حرکت',
        footerSelect: 'اجرا / باز کردن',
        footerClose: 'بستن',
      },
      shortcuts: {
        groupNavigation: 'میانبرهای ناوبری (ابتدا G، سپس کلید دوم)',
        groupWorkspace: 'عملیات و فضای کاری',
        cmdPalette: 'باز کردن جستجو و دستورات سریع',
        toggleSidebar: 'باز و بسته کردن نوار کناری',
        toggleTheme: 'تغییر پوسته روشن / تاریک',
        newItem: 'ساخت آیتم جدید در بخش فعلی',
        showShortcuts: 'نمایش پنجره میانبرها',
        closeModal: 'بستن پنجره یا منوی فعال',
        goDashboard: 'رفتن به داشبورد',
        goIdeas: 'رفتن به بانک ایده‌ها',
        goEpisodes: 'رفتن به تولید ویدیو',
        goCalendar: 'رفتن به تقویم محتوا',
        goSources: 'رفتن به کتابخانه پژوهش',
        goAnalytics: 'رفتن به تحلیل عملکرد',
        goTasks: 'رفتن به وظایف',
        goSettings: 'رفتن به تنظیمات و پشتیبان‌گیری',
      },
    },
  },
};
