import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CheckSquare,
  Copy,
  Download,
  MoreHorizontal,
  Plus,
  SlidersHorizontal,
  Square,
  Trash2,
} from 'lucide-react';
import type {
  CustomDatabase,
  CustomPropertyDef,
  DatabaseViewLayout,
  Episode,
  ProductionTask,
  SavedDatabaseView,
  TaskCategory,
  TaskPriority,
  TaskStatus,
  ViewFilterRule,
  ViewSortRule,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { createId } from '../../db/database';
import { exportDatabaseAsCSV } from '../../utils/exportImport';
import {
  applyFilters,
  applySorts,
  groupRecords,
  stringifyPropertyValue,
  type WorkspaceDataset,
} from '../../utils/notionEngine';
import { DatabaseToolbar, type DatabaseFieldOption } from '../database/DatabaseToolbar';
import { PropertyDisplay } from '../database/PropertyControls';
import { PropertyManagerModal } from '../database/PropertyManagerModal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { ContextMenu, type ContextMenuItem } from '../common/ContextMenu';

interface TasksViewProps {
  tasks: ProductionTask[];
  episodes: Episode[];
  customProperties: CustomPropertyDef[];
  allCustomDatabases: CustomDatabase[];
  savedViews: SavedDatabaseView[];
  dataset: WorkspaceDataset;
  t: Translations;
  onSaveTask: (task: ProductionTask) => void;
  onDeleteTask: (id: string) => void;
  onOpenEpisode: (id: string) => void;
  onAddProperty: (prop: CustomPropertyDef) => void;
  onDeleteProperty: (id: string) => void;
  onSaveView: (view: SavedDatabaseView) => void;
  onDeleteView: (id: string) => void;
  onToast: (msg: string) => void;
}

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];
const PRIORITIES: TaskPriority[] = ['high', 'medium', 'low'];
const CATEGORIES: TaskCategory[] = [
  'research',
  'writing',
  'audio',
  'visuals',
  'editing',
  'publishing',
];

export const TasksView: React.FC<TasksViewProps> = ({
  tasks,
  episodes,
  customProperties,
  allCustomDatabases,
  savedViews,
  dataset,
  t,
  onSaveTask,
  onDeleteTask,
  onOpenEpisode,
  onAddProperty,
  onDeleteProperty,
  onSaveView,
  onDeleteView,
  onToast,
}) => {
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('medium');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('research');
  const [quickEpisodeId, setQuickEpisodeId] = useState('');
  const [quickDueDate, setQuickDueDate] = useState('');

  const [layout, setLayout] = useState<DatabaseViewLayout>('table');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState<ViewFilterRule[]>([]);
  const [sorts, setSorts] = useState<ViewSortRule[]>([
    { id: 'tsk_s1', propertyKey: 'dueDate', direction: 'asc' },
  ]);
  const [groupBy, setGroupBy] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [activeViewId, setActiveViewId] = useState<string | null>(null);
  const [showPropModal, setShowPropModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<TaskStatus | null>(null);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    items: ContextMenuItem[];
  } | null>(null);

  const taskSavedViews = useMemo(
    () => savedViews.filter((v) => v.databaseId === 'tasks'),
    [savedViews]
  );

  const fieldOptions: DatabaseFieldOption[] = useMemo(
    () => [
      { key: 'title', label: t.tasks.fields.title },
      { key: 'status', label: t.tasks.fields.status },
      { key: 'priority', label: t.tasks.fields.priority },
      { key: 'category', label: t.tasks.fields.category },
      { key: 'dueDate', label: t.tasks.fields.dueDate },
      { key: 'episodeId', label: t.tasks.fields.episode },
      ...customProperties.map((p) => ({ key: p.id, label: p.name })),
    ],
    [customProperties, t]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = tasks.filter((tsk) => {
      if (showArchived ? !tsk.archived : Boolean(tsk.archived)) return false;
      if (q && !tsk.title.toLowerCase().includes(q) && !tsk.notes.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    const afterFilters = applyFilters(
      base as unknown as Array<Record<string, unknown>>,
      filters,
      customProperties,
      dataset
    );
    return applySorts(
      afterFilters,
      sorts,
      customProperties,
      dataset
    ) as unknown as ProductionTask[];
  }, [tasks, showArchived, search, filters, sorts, customProperties, dataset]);

  const grouped = useMemo(
    () =>
      groupRecords(
        filtered,
        groupBy,
        customProperties,
        dataset,
        t.common.none,
        (key, raw) => {
          if (key === 'status') return t.taskStatuses[raw as TaskStatus] ?? raw;
          if (key === 'priority') return t.taskPriorities[raw as TaskPriority] ?? raw;
          if (key === 'category') return t.taskCategories[raw as TaskCategory] ?? raw;
          if (key === 'episodeId') {
            return episodes.find((e) => e.id === raw)?.title || t.tasks.generalChannelTask;
          }
          return raw;
        }
      ) as Array<{ key: string; label: string; items: ProductionTask[] }>,
    [filtered, groupBy, customProperties, dataset, t, episodes]
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    const now = Date.now();
    onSaveTask({
      id: createId('tsk'),
      title,
      status: 'todo',
      priority: quickPriority,
      category: quickCategory,
      dueDate: quickDueDate,
      episodeId: quickEpisodeId,
      notes: '',
      customProperties: {},
      createdAt: now,
      updatedAt: now,
    });
    setQuickTitle('');
  };

  const handleDuplicate = (task: ProductionTask) => {
    const now = Date.now();
    onSaveTask({
      ...task,
      id: createId('tsk'),
      title: `${task.title} (${t.common.copy})`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    onToast(t.notion.duplicated);
  };

  const handleToggleArchive = (task: ProductionTask) => {
    const nextArch = !task.archived;
    onSaveTask({ ...task, archived: nextArch, updatedAt: Date.now() });
    onToast(nextArch ? t.notion.archivedToast : t.notion.restoredToast);
  };

  const openTaskMenu = (task: ProductionTask, x: number, y: number) => {
    const done = task.status === 'done';
    setContextMenu({
      x,
      y,
      items: [
        {
          id: 'toggle',
          label: done ? t.ui.contextMenu.markTodo : t.ui.contextMenu.markDone,
          icon: done ? (
            <Square className="w-3.5 h-3.5" />
          ) : (
            <CheckSquare className="w-3.5 h-3.5" />
          ),
          onSelect: () =>
            onSaveTask({
              ...task,
              status: done ? 'todo' : 'done',
              updatedAt: Date.now(),
            }),
        },
        {
          id: 'duplicate',
          label: t.ui.contextMenu.duplicate,
          icon: <Copy className="w-3.5 h-3.5" />,
          onSelect: () => handleDuplicate(task),
        },
        {
          id: 'archive',
          label: task.archived ? t.ui.contextMenu.restore : t.ui.contextMenu.archive,
          icon: task.archived ? (
            <ArchiveRestore className="w-3.5 h-3.5" />
          ) : (
            <Archive className="w-3.5 h-3.5" />
          ),
          dividerBefore: true,
          onSelect: () => handleToggleArchive(task),
        },
        {
          id: 'delete',
          label: t.ui.contextMenu.delete,
          icon: <Trash2 className="w-3.5 h-3.5" />,
          danger: true,
          onSelect: () => setDeleteTargetId(task.id),
        },
      ],
    });
  };

  const handleSaveCurrentView = (name: string, existingId?: string | null) => {
    const now = Date.now();
    const existing = existingId ? taskSavedViews.find((v) => v.id === existingId) : null;
    const view: SavedDatabaseView = {
      id: existing ? existing.id : createId('view'),
      databaseId: 'tasks',
      name,
      layout,
      filters,
      sorts,
      groupBy,
      showArchived,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };
    onSaveView(view);
    setActiveViewId(view.id);
    onToast(t.common.saved);
  };

  const handleExportCSV = () => {
    exportDatabaseAsCSV(
      `production-tasks-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'ID',
        t.tasks.fields.title,
        t.tasks.fields.status,
        t.tasks.fields.priority,
        t.tasks.fields.category,
        t.tasks.fields.dueDate,
        t.tasks.fields.episode,
        ...customProperties.map((p) => p.name),
      ],
      filtered.map((tsk) => {
        const ep = episodes.find((e) => e.id === tsk.episodeId);
        return [
          tsk.id,
          tsk.title,
          t.taskStatuses[tsk.status],
          t.taskPriorities[tsk.priority],
          t.taskCategories[tsk.category],
          tsk.dueDate,
          ep ? ep.title : t.tasks.generalChannelTask,
          ...customProperties.map((p) =>
            stringifyPropertyValue(tsk.customProperties?.[p.id], p, dataset)
          ),
        ];
      })
    );
    onToast(t.settings.exportSuccess);
  };

  const priorityColor = (p: TaskPriority) => {
    if (p === 'high') return 'text-red-700 dark:text-red-400 font-medium';
    if (p === 'medium') return 'text-amber-700 dark:text-amber-400';
    return 'text-neutral-500 dark:text-neutral-400';
  };

  const renderTable = (items: ProductionTask[]) => (
    <table className="w-full text-start border-collapse">
      <thead>
        <tr className="border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-xs font-medium text-neutral-500 dark:text-neutral-400">
          <th className="py-2.5 px-3.5 w-10" />
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.title}</th>
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.status}</th>
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.priority}</th>
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.category}</th>
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.episode}</th>
          <th className="py-2.5 px-3 text-start">{t.tasks.fields.dueDate}</th>
          {customProperties.map((prop) => (
            <th key={prop.id} className="py-2.5 px-3 text-start whitespace-nowrap">
              {prop.name}
            </th>
          ))}
          <th className="py-2.5 px-3.5 text-end">{t.common.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-neutral-200/70 dark:divide-[#2a2a2a] text-sm">
        {items.map((task) => {
          const done = task.status === 'done';
          const linkedEp = episodes.find((e) => e.id === task.episodeId);
          return (
            <tr
              key={task.id}
              onContextMenu={(e) => {
                e.preventDefault();
                openTaskMenu(task, e.clientX, e.clientY);
              }}
              className="hover:bg-neutral-50 dark:hover:bg-[#252525] transition-colors"
            >
              <td className="py-2.5 px-3.5">
                <button
                  type="button"
                  onClick={() =>
                    onSaveTask({
                      ...task,
                      status: done ? 'todo' : 'done',
                      updatedAt: Date.now(),
                    })
                  }
                  className="text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                  aria-label={task.title}
                >
                  {done ? (
                    <CheckSquare className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </td>
              <td className="py-2.5 px-3 min-w-[200px]">
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) =>
                    onSaveTask({
                      ...task,
                      title: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className={`w-full bg-transparent text-sm focus:outline-none ${
                    done
                      ? 'line-through text-neutral-400 dark:text-neutral-500'
                      : 'text-neutral-900 dark:text-neutral-100'
                  }`}
                />
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap">
                <select
                  value={task.status}
                  onChange={(e) =>
                    onSaveTask({
                      ...task,
                      status: e.target.value as TaskStatus,
                      updatedAt: Date.now(),
                    })
                  }
                  className="bg-transparent text-xs text-neutral-700 dark:text-neutral-300 focus:outline-none cursor-pointer"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s} className="bg-white dark:bg-[#222222]">
                      {t.taskStatuses[s]}
                    </option>
                  ))}
                </select>
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap">
                <select
                  value={task.priority}
                  onChange={(e) =>
                    onSaveTask({
                      ...task,
                      priority: e.target.value as TaskPriority,
                      updatedAt: Date.now(),
                    })
                  }
                  className={`bg-transparent text-xs focus:outline-none cursor-pointer ${priorityColor(
                    task.priority
                  )}`}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p} className="bg-white dark:bg-[#222222]">
                      {t.taskPriorities[p]}
                    </option>
                  ))}
                </select>
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                {t.taskCategories[task.category]}
              </td>
              <td className="py-2.5 px-3 text-xs text-neutral-600 dark:text-neutral-300 max-w-[160px] truncate">
                {linkedEp ? (
                  <button
                    type="button"
                    onClick={() => onOpenEpisode(linkedEp.id)}
                    className="hover:underline text-start truncate max-w-full"
                  >
                    {linkedEp.title || t.common.untitled}
                  </button>
                ) : (
                  <span className="text-neutral-400">{t.tasks.generalChannelTask}</span>
                )}
              </td>
              <td className="py-2.5 px-3 whitespace-nowrap">
                <input
                  type="date"
                  value={task.dueDate}
                  onChange={(e) =>
                    onSaveTask({
                      ...task,
                      dueDate: e.target.value,
                      updatedAt: Date.now(),
                    })
                  }
                  className="bg-transparent text-xs font-mono-tabular text-neutral-600 dark:text-neutral-300 focus:outline-none"
                />
              </td>
              {customProperties.map((prop) => (
                <td key={prop.id} className="py-2.5 px-3 whitespace-nowrap">
                  <PropertyDisplay
                    prop={prop}
                    value={task.customProperties?.[prop.id]}
                    record={task as unknown as Record<string, unknown>}
                    dataset={dataset}
                    t={t}
                  />
                </td>
              ))}
              <td className="py-2.5 px-3.5 text-end whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(task)}
                    title={t.common.duplicate}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleArchive(task)}
                    title={task.archived ? t.common.unarchive : t.common.archive}
                    className="p-1 rounded text-neutral-400 hover:text-amber-700 dark:hover:text-amber-400"
                  >
                    {task.archived ? (
                      <ArchiveRestore className="w-3.5 h-3.5" />
                    ) : (
                      <Archive className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(task.id)}
                    className="p-1 rounded text-neutral-400 hover:text-red-600 dark:hover:text-red-400"
                    aria-label={t.common.delete}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      openTaskMenu(task, rect.left, rect.bottom + 4);
                    }}
                    aria-label={t.common.actions}
                    className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                  >
                    <MoreHorizontal className="w-3.5 h-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-[1440px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.tasks.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.tasks.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPropModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{t.episodes.manageProperties}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.common.exportCsv}</span>
          </button>
        </div>
      </div>

      {/* Quick Add Form */}
      <form
        onSubmit={handleQuickAdd}
        className="p-3.5 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-[#f7f7f5] dark:bg-[#202020] space-y-2.5"
      >
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder={t.tasks.quickAddPlaceholder}
            className="flex-1 px-3 py-2 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] text-sm text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{t.tasks.addTask}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] text-neutral-700 dark:text-neutral-200 focus:outline-none"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {t.tasks.fields.priority}: {t.taskPriorities[p]}
              </option>
            ))}
          </select>

          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] text-neutral-700 dark:text-neutral-200 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t.taskCategories[c]}
              </option>
            ))}
          </select>

          <select
            value={quickEpisodeId}
            onChange={(e) => setQuickEpisodeId(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] text-neutral-700 dark:text-neutral-200 focus:outline-none max-w-[220px]"
          >
            <option value="">{t.tasks.generalChannelTask}</option>
            {episodes.map((ep) => (
              <option key={ep.id} value={ep.id}>
                {ep.title || t.common.untitled}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={quickDueDate}
            onChange={(e) => setQuickDueDate(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#191919] text-neutral-700 dark:text-neutral-200 font-mono-tabular focus:outline-none"
          />
        </div>
      </form>

      <DatabaseToolbar
        t={t}
        layouts={['table', 'board']}
        activeLayout={layout}
        onChangeLayout={setLayout}
        search={search}
        onSearchChange={setSearch}
        fieldOptions={fieldOptions}
        filters={filters}
        onFiltersChange={setFilters}
        sorts={sorts}
        onSortsChange={setSorts}
        groupBy={groupBy}
        onGroupByChange={setGroupBy}
        showArchived={showArchived}
        onToggleShowArchived={() => setShowArchived((p) => !p)}
        savedViews={taskSavedViews}
        activeSavedViewId={activeViewId}
        onSelectSavedView={(sv) => {
          setActiveViewId(sv.id);
          setLayout(sv.layout);
          setFilters(sv.filters);
          setSorts(sv.sorts);
          setGroupBy(sv.groupBy);
          setShowArchived(sv.showArchived);
        }}
        onSaveCurrentView={handleSaveCurrentView}
        onDeleteSavedView={(id) => {
          onDeleteView(id);
          if (activeViewId === id) setActiveViewId(null);
        }}
      />

      {layout === 'table' && (
        <div className="space-y-4">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e]">
              {t.tasks.emptyState}
            </div>
          ) : (
            grouped.map((grp) => (
              <div
                key={grp.key}
                className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] overflow-hidden bg-white dark:bg-[#1e1e1e]"
              >
                {groupBy && (
                  <div className="px-3.5 py-2 bg-neutral-50 dark:bg-[#232323] border-b border-neutral-200 dark:border-[#2e2e2e] text-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center gap-2">
                    <span>{grp.label}</span>
                    <span className="font-mono-tabular text-neutral-400">{grp.items.length}</span>
                  </div>
                )}
                <div className="overflow-x-auto">{renderTable(grp.items)}</div>
              </div>
            ))
          )}
        </div>
      )}

      {layout === 'board' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STATUSES.map((st) => {
            const colItems = filtered.filter((tsk) => tsk.status === st);
            const isOver = dragOverStatus === st;
            return (
              <div
                key={st}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverStatus !== st) setDragOverStatus(st);
                }}
                onDragLeave={() => setDragOverStatus((prev) => (prev === st ? null : prev))}
                onDrop={() => {
                  if (dragTaskId) {
                    const found = tasks.find((item) => item.id === dragTaskId);
                    if (found && found.status !== st) {
                      onSaveTask({ ...found, status: st, updatedAt: Date.now() });
                    }
                    setDragTaskId(null);
                  }
                  setDragOverStatus(null);
                }}
                className={`flex flex-col rounded-lg border p-2.5 min-h-[300px] transition-colors ${
                  isOver
                    ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-500 dark:border-amber-600'
                    : 'bg-[#f7f7f5] dark:bg-[#202020] border-neutral-200/80 dark:border-[#2c2c2c]'
                }`}
              >
                <div className="px-1.5 pb-2.5 text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  {t.taskStatuses[st]}{' '}
                  <span className="font-mono-tabular text-neutral-400 ms-1">
                    {colItems.length}
                  </span>
                </div>
                <div className="space-y-2 flex-1">
                  {colItems.map((task) => {
                    const linkedEp = episodes.find((e) => e.id === task.episodeId);
                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={() => setDragTaskId(task.id)}
                        onDragEnd={() => {
                          setDragTaskId(null);
                          setDragOverStatus(null);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          openTaskMenu(task, e.clientX, e.clientY);
                        }}
                        className={`group rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 space-y-2 cursor-grab active:cursor-grabbing hover:border-neutral-300 dark:hover:border-neutral-600 transition-colors ${
                          dragTaskId === task.id ? 'opacity-50' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                            {task.title}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              openTaskMenu(task, rect.left, rect.bottom + 4);
                            }}
                            aria-label={t.common.actions}
                            className="p-0.5 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="text-xs text-neutral-500 flex items-center justify-between gap-2">
                          <span className={priorityColor(task.priority)}>
                            {t.taskPriorities[task.priority]}
                          </span>
                          <span className="font-mono-tabular">{task.dueDate || '—'}</span>
                        </div>
                        {linkedEp && (
                          <button
                            type="button"
                            onClick={() => onOpenEpisode(linkedEp.id)}
                            className="text-[11px] text-amber-800 dark:text-amber-400 hover:underline truncate block max-w-full"
                          >
                            {linkedEp.title}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PropertyManagerModal
        open={showPropModal}
        databaseId="tasks"
        properties={customProperties}
        customDatabases={allCustomDatabases}
        t={t}
        onAddProperty={onAddProperty}
        onDeleteProperty={onDeleteProperty}
        onClose={() => setShowPropModal(false)}
      />

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title={t.common.confirmDeleteTitle}
        description={t.common.confirmDeleteBody}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={() => {
          if (deleteTargetId) onDeleteTask(deleteTargetId);
          setDeleteTargetId(null);
        }}
        onCancel={() => setDeleteTargetId(null)}
      />

      <ContextMenu
        open={Boolean(contextMenu)}
        x={contextMenu?.x ?? 0}
        y={contextMenu?.y ?? 0}
        items={contextMenu?.items ?? []}
        onClose={() => setContextMenu(null)}
      />
    </div>
  );
};
