import React, { useState } from 'react';
import type { ChannelCurrency } from '../../types/workspace';
import {
  formatChannelCurrency,
  type CategoryBreakdownItem,
  type TimeSeriesPoint,
} from '../../utils/analyticsEngine';
import type { Translations } from '../../i18n/translations';

interface TimeSeriesChartCardProps {
  title: string;
  points: TimeSeriesPoint[];
  valueSelector: (pt: TimeSeriesPoint) => number;
  cumulativeSelector?: (pt: TimeSeriesPoint) => number;
  formatValue: (v: number) => string;
  chartKind: 'area' | 'bar';
  accentClass: string;
  strokeHex: string;
  fillHex: string;
  t: Translations;
}

export const TimeSeriesChartCard: React.FC<TimeSeriesChartCardProps> = ({
  title,
  points,
  valueSelector,
  cumulativeSelector,
  formatValue,
  chartKind,
  accentClass,
  strokeHex,
  fillHex,
  t,
}) => {
  const [cumulativeMode, setCumulativeMode] = useState(Boolean(cumulativeSelector));
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const getValue = (pt: TimeSeriesPoint) =>
    cumulativeMode && cumulativeSelector ? cumulativeSelector(pt) : valueSelector(pt);

  const activeIndex = hoverIdx !== null && points[hoverIdx] ? hoverIdx : points.length - 1;
  const activePoint = points[activeIndex] ?? null;

  const values = points.map(getValue);
  const maxVal = Math.max(1, ...values);

  const width = 520;
  const height = 190;
  const padL = 14;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const getX = (idx: number) => {
    if (points.length <= 1) return padL + plotW / 2;
    return padL + (idx / (points.length - 1)) * plotW;
  };
  const getY = (val: number) => padT + plotH - (val / maxVal) * plotH;

  const linePath = points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${getX(idx).toFixed(1)} ${getY(getValue(pt)).toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${getX(points.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] p-4 flex flex-col justify-between gap-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
          {activePoint ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xs">
              <span className={`text-lg font-bold font-mono-tabular ${accentClass}`}>
                {formatValue(getValue(activePoint))}
              </span>
              <span className="text-neutral-500 dark:text-neutral-400 truncate max-w-[200px]">
                {activePoint.recordedDate} · {t.snapshotWindows[activePoint.window]}
              </span>
              <span className="text-neutral-400 dark:text-neutral-500">
                ({t.analytics.dataSources[activePoint.dataSource]})
              </span>
            </div>
          ) : (
            <div className="mt-1 text-xs text-neutral-400">{t.analytics.charts.noData}</div>
          )}
        </div>

        {cumulativeSelector && points.length > 0 && (
          <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-neutral-100 dark:bg-[#262626] text-[11px]">
            <button
              type="button"
              onClick={() => setCumulativeMode(false)}
              className={`px-2 py-1 rounded transition-colors ${
                !cumulativeMode
                  ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 font-medium shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t.analytics.charts.perSnapshot}
            </button>
            <button
              type="button"
              onClick={() => setCumulativeMode(true)}
              className={`px-2 py-1 rounded transition-colors ${
                cumulativeMode
                  ? 'bg-white dark:bg-[#191919] text-neutral-900 dark:text-neutral-100 font-medium shadow-xs'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              {t.analytics.charts.cumulative}
            </button>
          </div>
        )}
      </div>

      {points.length === 0 ? (
        <div className="h-[190px] rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-xs text-neutral-400 px-4 text-center">
          {t.analytics.charts.noData}
        </div>
      ) : (
        <div dir="ltr" className="w-full">
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="w-full h-[190px] overflow-visible select-none"
            onMouseLeave={() => setHoverIdx(null)}
          >
            {/* Horizontal subtle grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const y = padT + plotH - ratio * plotH;
              return (
                <line
                  key={ratio}
                  x1={padL}
                  x2={width - padR}
                  y1={y}
                  y2={y}
                  stroke="currentColor"
                  className="text-neutral-200/70 dark:text-neutral-800"
                  strokeWidth={1}
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
              );
            })}

            {chartKind === 'area' ? (
              <>
                {points.length > 1 && (
                  <path d={areaPath} fill={fillHex} fillOpacity={0.14} />
                )}
                {points.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={strokeHex}
                    strokeWidth={2.25}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {points.map((pt, idx) => {
                  const cx = getX(idx);
                  const cy = getY(getValue(pt));
                  const isActive = idx === activeIndex;
                  return (
                    <g key={pt.id}>
                      {isActive && (
                        <line
                          x1={cx}
                          x2={cx}
                          y1={padT}
                          y2={padT + plotH}
                          stroke={strokeHex}
                          strokeOpacity={0.35}
                          strokeWidth={1}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive ? 5 : 3.5}
                        fill={pt.dataSource === 'external_api' ? '#0284c7' : strokeHex}
                        stroke="white"
                        strokeWidth={1.5}
                      />
                      <rect
                        x={cx - Math.max(14, plotW / Math.max(2, points.length * 2))}
                        y={padT}
                        width={Math.max(28, plotW / Math.max(1, points.length))}
                        height={plotH + padB}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(idx)}
                      />
                    </g>
                  );
                })}
              </>
            ) : (
              points.map((pt, idx) => {
                const slotW = plotW / Math.max(1, points.length);
                const barW = Math.min(44, Math.max(12, slotW * 0.62));
                const cx = padL + slotW * idx + slotW / 2;
                const val = getValue(pt);
                const barH = Math.max(3, (val / maxVal) * plotH);
                const y = padT + plotH - barH;
                const isActive = idx === activeIndex;

                return (
                  <g
                    key={pt.id}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoverIdx(idx)}
                  >
                    <rect
                      x={cx - barW / 2}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={4}
                      fill={pt.dataSource === 'external_api' ? '#0284c7' : strokeHex}
                      fillOpacity={isActive ? 0.95 : 0.72}
                    />
                  </g>
                );
              })
            )}

            {/* Start / End date axis captions */}
            <text
              x={padL}
              y={height - 6}
              className="fill-neutral-400 text-[10px] font-mono-tabular"
              textAnchor="start"
            >
              {points[0]?.recordedDate}
            </text>
            {points.length > 1 && (
              <text
                x={width - padR}
                y={height - 6}
                className="fill-neutral-400 text-[10px] font-mono-tabular"
                textAnchor="end"
              >
                {points[points.length - 1]?.recordedDate}
              </text>
            )}
          </svg>

          {activePoint && (
            <div className="mt-1 text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
              {activePoint.episodeTitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

type BreakdownMetric =
  | 'views'
  | 'watchHours'
  | 'subscribersGained'
  | 'estimatedRevenue'
  | 'avgCtrPercent'
  | 'avgPercentageViewed';

interface CategoryBreakdownCardProps {
  title: string;
  items: CategoryBreakdownItem[];
  barColorClass: string;
  currency?: ChannelCurrency;
  t: Translations;
}

export const CategoryBreakdownCard: React.FC<CategoryBreakdownCardProps> = ({
  title,
  items,
  barColorClass,
  currency = 'USD',
  t,
}) => {
  const [metric, setMetric] = useState<BreakdownMetric>('views');

  const getMetricValue = (item: CategoryBreakdownItem) => item[metric];
  const formatMetric = (val: number) => {
    switch (metric) {
      case 'estimatedRevenue':
        return formatChannelCurrency(val, currency);
      case 'avgCtrPercent':
      case 'avgPercentageViewed':
        return `${val.toFixed(1)}%`;
      default:
        return Math.round(val).toLocaleString();
    }
  };

  const sorted = [...items].sort((a, b) => getMetricValue(b) - getMetricValue(a));
  const maxVal = Math.max(0.0001, ...sorted.map(getMetricValue));

  return (
    <div className="rounded-xl border border-neutral-200 dark:border-[#2e2e2e] bg-white dark:bg-[#1e1e1e] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">{title}</h3>
        <select
          value={metric}
          onChange={(e) => setMetric(e.target.value as BreakdownMetric)}
          aria-label={t.analytics.charts.metricLabel}
          className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#252525] text-[11px] text-neutral-700 dark:text-neutral-200 focus:outline-none"
        >
          <option value="views">{t.analytics.fields.views}</option>
          <option value="watchHours">{t.analytics.fields.watchHours}</option>
          <option value="subscribersGained">{t.analytics.fields.subsGained}</option>
          <option value="estimatedRevenue">{t.analytics.fields.revenue}</option>
          <option value="avgCtrPercent">{t.analytics.fields.ctr}</option>
          <option value="avgPercentageViewed">{t.analytics.fields.retention}</option>
        </select>
      </div>

      {sorted.length === 0 ? (
        <div className="py-10 rounded-lg border border-dashed border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-xs text-neutral-400 px-4 text-center">
          {t.analytics.charts.noData}
        </div>
      ) : (
        <div className="space-y-3">
          {sorted.map((item) => {
            const val = getMetricValue(item);
            const pct = Math.max(3, Math.min(100, (val / maxVal) * 100));
            return (
              <div key={item.key} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {item.label}
                    </span>
                    <span className="text-[11px] text-neutral-400 font-mono-tabular shrink-0">
                      ({item.recordCount} {t.analytics.charts.snapshotsCount})
                    </span>
                  </div>
                  <span className="font-semibold font-mono-tabular text-neutral-900 dark:text-neutral-100 shrink-0">
                    {formatMetric(val)}
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-neutral-100 dark:bg-[#2a2a2a] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${barColorClass}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-neutral-500 dark:text-neutral-400 font-mono-tabular">
                  <span>{item.views.toLocaleString()} {t.analytics.fields.views}</span>
                  <span>·</span>
                  <span>{item.avgCtrPercent.toFixed(1)}% CTR</span>
                  <span>·</span>
                  <span>{item.avgPercentageViewed.toFixed(1)}%</span>
                  <span>·</span>
                  <span>
                    {item.manualCount} {t.analytics.dataSources.manual}
                    {item.externalCount > 0 ? ` / ${item.externalCount} ${t.analytics.dataSources.external_api}` : ''}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
