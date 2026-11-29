import { useState } from 'react';
import {
  CURRENT_DAY_OF_MONTH,
  type ExpenseCategory,
  type MovementItem,
  TOTAL_DAYS_IN_MONTH,
  formatCOP,
  formatShortCOP,
  getBudgetSummary,
} from '../data/budgetData';

export type ChartMode = 'daily' | 'cumulative';

interface DailyExpenseChartProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  selectedDay: number;
  onSelectDay: (day: number) => void;
  selectedCategory: ExpenseCategory | null;
  chartMode: ChartMode;
  onChangeChartMode: (mode: ChartMode) => void;
}

export function DailyExpenseChart({
  movements,
  baseMonthlyBudget,
  selectedDay,
  onSelectDay,
  selectedCategory,
  chartMode,
  onChangeChartMode,
}: DailyExpenseChartProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const { monthlyBudget } = getBudgetSummary(movements, baseMonthlyBudget);

  const filteredExpenses = movements
    .filter((m) => m.type === 'expense')
    .filter((e) => (selectedCategory ? e.category === selectedCategory : true));

  let runningCumulative = 0;
  const series = Array.from({ length: TOTAL_DAYS_IN_MONTH }, (_, idx) => {
    const day = idx + 1;
    const dayExpenses = filteredExpenses.filter((e) => e.day === day);
    const dailyAmount = dayExpenses.reduce((sum, e) => sum + e.amount, 0);
    const isFutureDay = day > CURRENT_DAY_OF_MONTH;

    if (!isFutureDay) {
      runningCumulative += dailyAmount;
    }

    return {
      day,
      dateLabel: `${day} nov 2026`,
      dailyAmount,
      cumulativeAmount: runningCumulative,
      expenses: dayExpenses,
      isFutureDay,
    };
  });

  const activeDay = hoveredDay ?? selectedDay;
  const activePoint =
    series.find((p) => p.day === activeDay) ?? series[CURRENT_DAY_OF_MONTH - 1];

  const svgWidth = 360;
  const svgHeight = 165;
  const padLeft = 38;
  const padRight = 10;
  const padTop = 14;
  const padBottom = 22;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const maxDailyInSeries = Math.max(
    200_000,
    ...series.map((s) => s.dailyAmount)
  );
  const dailyStep = Math.ceil(maxDailyInSeries / 2 / 50_000) * 50_000;
  const maxDailyValue = dailyStep * 2;
  const dailyTicks = [0, dailyStep, maxDailyValue];

  const maxCumValue = Math.max(
    monthlyBudget,
    series[CURRENT_DAY_OF_MONTH - 1]?.cumulativeAmount ?? monthlyBudget
  );
  const cumulativeTicks = [0, Math.round(maxCumValue / 2), maxCumValue];

  const slotWidth = plotWidth / series.length;
  const barWidth = Math.max(4, slotWidth * 0.62);

  const getCumulativeY = (val: number) =>
    padTop + plotHeight - (val / maxCumValue) * plotHeight;
  const getCumulativeX = (index: number) =>
    padLeft + index * slotWidth + slotWidth / 2;

  const activeCumulativePoints = series.filter((d) => !d.isFutureDay);
  const linePath = activeCumulativePoints
    .map((point, idx) => {
      const x = getCumulativeX(point.day - 1);
      const y = getCumulativeY(point.cumulativeAmount);
      return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');

  const areaPath =
    activeCumulativePoints.length > 0
      ? `${linePath} L ${getCumulativeX(activeCumulativePoints.length - 1).toFixed(1)} ${(
          padTop + plotHeight
        ).toFixed(1)} L ${getCumulativeX(0).toFixed(1)} ${(padTop + plotHeight).toFixed(1)} Z`
      : '';

  const xAxisLabels = [1, 5, 10, 15, 20, 25, 30];

  const totalFiltered = filteredExpenses.reduce((s, e) => s + e.amount, 0);
  const todayAmount = series[CURRENT_DAY_OF_MONTH - 1]?.dailyAmount ?? 0;

  return (
    <section
      aria-labelledby="grafico-gastos-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2
              id="grafico-gastos-heading"
              className="text-base font-semibold text-white truncate"
            >
              Gastos Diarios
            </h2>
            <p className="text-[11px] text-slate-400 truncate">
              {selectedCategory ? selectedCategory : 'Noviembre 2026 · Día 1 al 29'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Modo del gráfico"
            className="inline-flex items-center p-0.5 rounded-lg glass-subtile shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'daily'}
              onClick={() => onChangeChartMode('daily')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'daily'
                  ? 'bg-[#5B3DF5] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Por día
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chartMode === 'cumulative'}
              onClick={() => onChangeChartMode('cumulative')}
              className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                chartMode === 'cumulative'
                  ? 'bg-[#5B3DF5] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Acum.
            </button>
          </div>
        </div>

        <div className="glass-subtile rounded-xl px-3 py-2 mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-emerald-300">
              {activePoint.dateLabel}
            </p>
            <p className="text-[11px] text-slate-300 truncate">
              {activePoint.isFutureDay
                ? 'Día pendiente'
                : activePoint.expenses.length > 0
                ? `${activePoint.expenses[activePoint.expenses.length - 1].description}${
                    activePoint.expenses.length > 1
                      ? ` (+${activePoint.expenses.length - 1} más)`
                      : ''
                  }`
                : 'Sin gastos registrados'}
            </p>
          </div>
          <p className="font-mono text-sm font-bold text-white tabular-nums shrink-0">
            {chartMode === 'daily'
              ? formatCOP(activePoint.dailyAmount)
              : formatCOP(activePoint.cumulativeAmount)}
          </p>
        </div>

        <div className="w-full">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-auto select-none"
            role="img"
            aria-label="Gráfico de gastos diarios del mes"
            onMouseLeave={() => setHoveredDay(null)}
          >
            <defs>
              <linearGradient id="neonBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#a855f7" />
                <stop offset="100%" stopColor="#5B3DF5" />
              </linearGradient>
              <linearGradient id="neonBarActiveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22f3a6" />
                <stop offset="100%" stopColor="#06b6d4" />
              </linearGradient>
              <linearGradient id="neonAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22f3a6" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#5B3DF5" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {(chartMode === 'daily' ? dailyTicks : cumulativeTicks).map(
              (tick) => {
                const ratio =
                  chartMode === 'daily'
                    ? tick / maxDailyValue
                    : tick / maxCumValue;
                const y = padTop + plotHeight - ratio * plotHeight;
                const isCeiling =
                  chartMode === 'cumulative' && tick === maxCumValue;

                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={svgWidth - padRight}
                      y2={y}
                      stroke={
                        isCeiling
                          ? 'rgba(34, 243, 166, 0.5)'
                          : 'rgba(255, 255, 255, 0.08)'
                      }
                      strokeWidth={1}
                      strokeDasharray={tick === 0 ? undefined : '3 3'}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      className={`text-[9px] font-mono tabular-nums ${
                        isCeiling ? 'fill-emerald-300' : 'fill-slate-400'
                      }`}
                    >
                      {formatShortCOP(tick)}
                    </text>
                  </g>
                );
              }
            )}

            {chartMode === 'daily' &&
              series.map((point, index) => {
                const xCenter = padLeft + index * slotWidth + slotWidth / 2;
                const barX = xCenter - barWidth / 2;
                const rawBarHeight =
                  (point.dailyAmount / maxDailyValue) * plotHeight;
                const barHeight =
                  point.dailyAmount > 0 ? Math.max(4, rawBarHeight) : 2;
                const barY = padTop + plotHeight - barHeight;
                const isActive = point.day === activeDay;

                return (
                  <g
                    key={point.day}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredDay(point.day)}
                    onClick={() => onSelectDay(point.day)}
                  >
                    <rect
                      x={padLeft + index * slotWidth}
                      y={padTop}
                      width={slotWidth}
                      height={plotHeight + padBottom}
                      fill="transparent"
                    />
                    {point.isFutureDay ? (
                      <rect
                        x={barX}
                        y={padTop + plotHeight - 4}
                        width={barWidth}
                        height={4}
                        rx={1.5}
                        fill="rgba(255,255,255,0.08)"
                      />
                    ) : (
                      <rect
                        x={barX}
                        y={barY}
                        width={barWidth}
                        height={barHeight}
                        rx={2}
                        fill={
                          point.dailyAmount === 0
                            ? isActive
                              ? 'rgba(255,255,255,0.28)'
                              : 'rgba(255,255,255,0.1)'
                            : isActive
                            ? 'url(#neonBarActiveGrad)'
                            : 'url(#neonBarGrad)'
                        }
                      />
                    )}
                  </g>
                );
              })}

            {chartMode === 'cumulative' && (
              <g>
                {areaPath && <path d={areaPath} fill="url(#neonAreaGrad)" />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#22f3a6"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {series.map((point, index) => {
                  if (point.isFutureDay) return null;
                  const cx = getCumulativeX(index);
                  const cy = getCumulativeY(point.cumulativeAmount);
                  const isActive = point.day === activeDay;

                  return (
                    <g
                      key={point.day}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredDay(point.day)}
                      onClick={() => onSelectDay(point.day)}
                    >
                      <rect
                        x={padLeft + index * slotWidth}
                        y={padTop}
                        width={slotWidth}
                        height={plotHeight + padBottom}
                        fill="transparent"
                      />
                      {(point.dailyAmount > 0 || isActive) && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isActive ? 4 : 2}
                          fill={isActive ? '#ffffff' : '#22f3a6'}
                          stroke={isActive ? '#22f3a6' : 'none'}
                          strokeWidth={1.5}
                        />
                      )}
                    </g>
                  );
                })}
              </g>
            )}

            {series.map((point, index) => {
              const showTick =
                xAxisLabels.includes(point.day) || point.day === activeDay;
              if (!showTick) return null;
              const xCenter = padLeft + index * slotWidth + slotWidth / 2;
              return (
                <text
                  key={`x-${point.day}`}
                  x={xCenter}
                  y={svgHeight - 6}
                  textAnchor="middle"
                  className={`text-[9px] font-mono tabular-nums ${
                    point.day === activeDay
                      ? 'fill-emerald-300 font-semibold'
                      : 'fill-slate-400'
                  }`}
                >
                  {point.day}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-3">
        <div className="glass-subtile rounded-xl px-2.5 py-2 text-center">
          <span className="text-[10px] text-slate-400 block">Hoy (29 nov)</span>
          <span className="font-mono text-xs font-semibold text-emerald-300 tabular-nums mt-0.5 block">
            {formatCOP(todayAmount, false)}
          </span>
        </div>
        <div className="glass-subtile rounded-xl px-2.5 py-2 text-center">
          <span className="text-[10px] text-slate-400 block">
            {selectedCategory ? 'En categoría' : 'Total gastado'}
          </span>
          <span className="font-mono text-xs font-semibold text-white tabular-nums mt-0.5 block">
            {formatCOP(totalFiltered, false)}
          </span>
        </div>
        <div className="glass-subtile rounded-xl px-2.5 py-2 text-center">
          <span className="text-[10px] text-slate-400 block">Gastos</span>
          <span className="font-mono text-xs font-semibold text-violet-300 tabular-nums mt-0.5 block">
            {filteredExpenses.length}
          </span>
        </div>
      </div>
    </section>
  );
}
