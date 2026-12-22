import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Kanban,
  List,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import type {
  Episode,
  Language,
  ProductionStage,
  WorkspaceCategory,
} from '../../types/workspace';
import type { Translations } from '../../i18n/translations';
import { PRODUCTION_STAGES } from '../../db/database';
import { resolveCategoryLabel } from '../../utils/categoryHelpers';

interface CalendarViewProps {
  episodes: Episode[];
  categories: WorkspaceCategory[];
  language: Language;
  t: Translations;
  onOpenEpisode: (id: string) => void;
  onCreateEpisode: (defaults?: Partial<Episode>) => void;
  onUpdateEpisode: (episode: Episode) => void;
}

const STAGES: ProductionStage[] = PRODUCTION_STAGES;

export const CalendarView: React.FC<CalendarViewProps> = ({
  episodes,
  categories,
  language,
  t,
  onOpenEpisode,
  onCreateEpisode,
  onUpdateEpisode,
}) => {
  const [viewMode, setViewMode] = useState<'calendar' | 'board' | 'list'>('calendar');
  const [search, setSearch] = useState('');
  const [filterStage, setFilterStage] = useState('all');
  const [dragEpisodeId, setDragEpisodeId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<ProductionStage | null>(null);

  const today = new Date();
  const [calendarMonth, setCalendarMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...episodes]
      .filter((ep) => {
        if (filterStage !== 'all' && ep.stage !== filterStage) return false;
        if (
          q &&
          !ep.title.toLowerCase().includes(q) &&
          !ep.series.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.targetDate || '9999-99-99').localeCompare(b.targetDate || '9999-99-99'));
  }, [episodes, search, filterStage]);

  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();
  const firstDayIndex = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const calendarCells: Array<number | null> = [
    ...Array(firstDayIndex).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const monthLabel = calendarMonth.toLocaleDateString(
    language === 'fa' ? 'fa-IR' : 'en-US',
    { month: 'long', year: 'numeric' }
  );

  return (
    <div className="px-4 sm:px-8 py-6 space-y-5 max-w-[1440px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
            {t.calendar.title}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {t.calendar.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onCreateEpisode({
              stage: 'scheduled',
              targetDate: new Date().toISOString().slice(0, 10),
            })
          }
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-neutral-900 text-white hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-900 dark:hover:bg-neutral-200 text-xs font-medium whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.calendar.scheduleVideo}</span>
        </button>
      </div>

      {/* View Switcher & Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-neutral-200 dark:border-[#2a2a2a]">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#242424] w-fit">
          {(
            [
              {
                id: 'calendar',
                label: t.calendar.views.calendar,
                icon: <CalendarIcon className="w-3.5 h-3.5" />,
              },
              { id: 'board', label: t.calendar.views.board, icon: <Kanban className="w-3.5 h-3.5" /> },
              { id: 'list', label: t.calendar.views.list, icon: <List className="w-3.5 h-3.5" /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === tab.id
                  ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[190px]">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.search}
              className="w-full ps-8 pe-3 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-900 dark:text-neutral-100 focus:outline-none"
            />
          </div>

          <select
            value={filterStage}
            onChange={(e) => setFilterStage(e.target.value)}
            className="px-2.5 py-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#202020] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
          >
            <option value="all">
              {t.episodes.fields.stage}: {t.common.all}
            </option>
            {STAGES.map((st) => (
              <option key={st} value={st}>
                {t.stages[st]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* VIEW 1: CALENDAR */}
      {viewMode === 'calendar' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-[#2e2e2e]">
            <div>
              <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                {monthLabel}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.episodes.clickDayToAdd}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month - 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                }
                className="px-2.5 py-1 rounded-md border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                {t.common.today}
              </button>
              <button
                type="button"
                onClick={() => setCalendarMonth(new Date(year, month + 1, 1))}
                className="p-1.5 rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <ChevronRight className="w-4 h-4 rtl:rotate-180" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-[#2e2e2e] bg-neutral-50 dark:bg-[#232323] text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d, i) => {
              const faDays = [
                'یک‌شنبه',
                'دوشنبه',
                'سه‌شنبه',
                'چهارشنبه',
                'پنج‌شنبه',
                'جمعه',
                'شنبه',
              ];
              return (
                <div key={d} className="py-2 px-2 text-center">
                  {language === 'fa' ? faDays[i] : d}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y rtl:divide-x-reverse divide-neutral-200/70 dark:divide-[#2a2a2a]">
            {calendarCells.map((dayNum, idx) => {
              if (dayNum === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[100px] bg-neutral-50/40 dark:bg-[#1a1a1a]"
                  />
                );
              }
              const isoDay = `${year}-${String(month + 1).padStart(2, '0')}-${String(
                dayNum
              ).padStart(2, '0')}`;
              const dayEpisodes = filtered.filter((ep) => ep.targetDate === isoDay);
              const isToday = isoDay === today.toISOString().slice(0, 10);

              return (
                <div
                  key={isoDay}
                  onClick={() => onCreateEpisode({ targetDate: isoDay, stage: 'scheduled' })}
                  className="min-h-[104px] p-1.5 hover:bg-neutral-50 dark:hover:bg-[#242424] transition-colors cursor-pointer flex flex-col gap-1"
                >
                  <span
                    className={`text-xs font-mono-tabular px-1.5 py-0.5 rounded w-fit ${
                      isToday
                        ? 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {dayNum}
                  </span>

                  <div className="space-y-1">
                    {dayEpisodes.map((ep) => (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenEpisode(ep.id);
                        }}
                        className="w-full text-start px-1.5 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#2a2a2a] hover:border-amber-600/60 text-[11px] font-medium text-neutral-800 dark:text-neutral-100 truncate"
                      >
                        {ep.title || t.common.untitled}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 2: BOARD */}
      {viewMode === 'board' && (
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-flow-col auto-cols-[265px] gap-4 min-w-max">
            {STAGES.map((stage) => {
              const colItems = filtered.filter((ep) => ep.stage === stage);
              const isOver = dragOverStage === stage;
              return (
                <div
                  key={stage}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverStage !== stage) setDragOverStage(stage);
                  }}
                  onDragLeave={() => setDragOverStage((prev) => (prev === stage ? null : prev))}
                  onDrop={() => {
                    if (dragEpisodeId) {
                      const ep = episodes.find((item) => item.id === dragEpisodeId);
                      if (ep) {
                        onUpdateEpisode({ ...ep, stage, updatedAt: Date.now() });
                      }
                      setDragEpisodeId(null);
                    }
                    setDragOverStage(null);
                  }}
                  className={`rounded-lg border p-2.5 min-h-[380px] flex flex-col transition-colors ${
                    isOver
                      ? 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-500 dark:border-amber-600'
                      : 'bg-[#f7f7f5] dark:bg-[#202020] border-neutral-200/80 dark:border-[#2c2c2c]'
                  }`}
                >
                  <div className="flex items-center justify-between px-1.5 pb-2.5">
                    <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                      {t.stages[stage]} ({colItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => onCreateEpisode({ stage })}
                      className="p-1 rounded text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-2 flex-1">
                    {colItems.map((ep) => (
                      <div
                        key={ep.id}
                        draggable
                        onDragStart={() => setDragEpisodeId(ep.id)}
                        onDragEnd={() => {
                          setDragEpisodeId(null);
                          setDragOverStage(null);
                        }}
                        onClick={() => onOpenEpisode(ep.id)}
                        className="rounded-lg border border-neutral-200 dark:border-[#303030] bg-white dark:bg-[#252525] p-3 cursor-grab active:cursor-grabbing hover:border-neutral-300 dark:hover:border-neutral-600"
                      >
                        <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 line-clamp-2">
                          {ep.title || t.common.untitled}
                        </div>
                        <div className="mt-1.5 text-xs font-mono-tabular text-neutral-500 dark:text-neutral-400">
                          {ep.targetDate || t.calendar.unscheduled}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 3: CHRONOLOGICAL LIST */}
      {viewMode === 'list' && (
        <div className="rounded-lg border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] divide-y divide-neutral-200/70 dark:divide-[#2a2a2a]">
          {filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-neutral-500 dark:text-neutral-400">
              {t.calendar.noScheduled}
            </div>
          ) : (
            filtered.map((ep) => (
              <div
                key={ep.id}
                onClick={() => onOpenEpisode(ep.id)}
                className="p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-neutral-50 dark:hover:bg-[#252525] cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-24 shrink-0 text-xs font-mono-tabular font-medium text-neutral-600 dark:text-neutral-300">
                    {ep.targetDate || t.calendar.unscheduled}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {ep.title || t.common.untitled}
                    </div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {t.formats[ep.format]} · {resolveCategoryLabel(ep.era, categories, t.eras, '—')}
                      {ep.series ? ` · ${ep.series}` : ''}
                    </div>
                  </div>
                </div>

                <div
                  className="shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <select
                    value={ep.stage}
                    onChange={(e) =>
                      onUpdateEpisode({
                        ...ep,
                        stage: e.target.value as ProductionStage,
                        updatedAt: Date.now(),
                      })
                    }
                    className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#242424] text-xs text-neutral-700 dark:text-neutral-200 focus:outline-none"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        {t.stages[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
