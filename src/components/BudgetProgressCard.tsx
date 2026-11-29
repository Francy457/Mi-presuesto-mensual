import { ChevronRight } from 'lucide-react';
import {
  type MovementItem,
  formatCOP,
  formatPercentage,
  getBudgetSummary,
} from '../data/budgetData';

interface BudgetProgressCardProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onToggleChartMode: () => void;
}

export function BudgetProgressCard({
  movements,
  baseMonthlyBudget,
  onToggleChartMode,
}: BudgetProgressCardProps) {
  const {
    monthlyBudget,
    totalSpent,
    availableBalance,
    spentPercentage,
    availablePercentage,
  } = getBudgetSummary(movements, baseMonthlyBudget);

  const size = 126;
  const center = size / 2;
  const radius = 44;
  const strokeWidth = 18;
  const circumference = 2 * Math.PI * radius;
  const spentArc = (spentPercentage / 100) * circumference;

  return (
    <section
      aria-labelledby="progreso-presupuesto-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <h2
            id="progreso-presupuesto-heading"
            className="text-base font-semibold text-white"
          >
            Progreso del Mes
          </h2>
          <button
            type="button"
            onClick={onToggleChartMode}
            aria-label="Alternar vista del gráfico"
            className="w-7 h-7 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 my-3">
          <div className="relative w-[112px] h-[112px] shrink-0">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full h-full -rotate-90"
              role="img"
              aria-label={`Progreso de gasto: ${formatPercentage(spentPercentage)} gastado`}
            >
              <defs>
                <linearGradient id="violetGaugeGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#5B3DF5" />
                  <stop offset="100%" stopColor="#a855f7" />
                </linearGradient>
              </defs>
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="url(#violetGaugeGrad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${spentArc} ${circumference}`}
              />
              <circle
                cx={center}
                cy={center}
                r={24}
                fill="rgba(255,255,255,0.03)"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth={1}
              />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-violet-300 font-medium">
              % Gastado vs. Disponible
            </p>
            <p className="font-mono text-2xl sm:text-[26px] font-bold text-white tabular-nums mt-0.5">
              {formatPercentage(spentPercentage)}
            </p>
            <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {formatPercentage(availablePercentage)} disponible
            </p>
          </div>
        </div>

        <div className="mb-4">
          <div
            role="progressbar"
            aria-label="Porcentaje gastado frente a porcentaje disponible"
            aria-valuenow={Math.round(spentPercentage)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden flex"
          >
            <div
              style={{ width: `${spentPercentage}%` }}
              className="h-full bg-gradient-to-r from-[#5B3DF5] to-purple-400"
            />
            <div className="w-0.5 h-full bg-[#130e36] shrink-0" aria-hidden="true" />
            <div
              style={{ width: `${availablePercentage}%` }}
              className="h-full bg-gradient-to-r from-emerald-400 to-cyan-400"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="glass-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">Presupuesto disponible</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {formatCOP(monthlyBudget)}
          </span>
        </div>

        <div className="glass-strip-mint rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-emerald-200 font-medium">Saldo disponible</span>
          <span className="font-mono font-semibold text-emerald-300 tabular-nums">
            {formatCOP(availableBalance)}
          </span>
        </div>

        <div className="glass-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">Total gastado</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {formatCOP(totalSpent)}
          </span>
        </div>
      </div>
    </section>
  );
}
