import { ChevronRight } from 'lucide-react';
import {
  type MovementItem,
  formatCOP,
  getBudgetSummary,
} from '../data/budgetData';

interface MonthlyMetricsCardProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onFocusToday: () => void;
}

export function MonthlyMetricsCard({
  movements,
  baseMonthlyBudget,
  onFocusToday,
}: MonthlyMetricsCardProps) {
  const {
    dailyAverageSpent,
    maxDailySpent,
    minExpenseAmount,
    daysWithoutExpenses,
    daysRemaining,
    expenseCount,
    incomeCount,
  } = getBudgetSummary(movements, baseMonthlyBudget);

  return (
    <section
      aria-labelledby="control-diario-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2
            id="control-diario-heading"
            className="text-base font-semibold text-white"
          >
            Control Diario
          </h2>
          <button
            type="button"
            onClick={onFocusToday}
            aria-label="Enfocar día actual en el gráfico"
            className="w-7 h-7 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p className="font-mono text-2xl sm:text-[30px] font-bold tracking-tight text-white tabular-nums leading-tight">
          {formatCOP(dailyAverageSpent)}
        </p>
        <p className="text-xs text-slate-300 mt-1">
          Promedio de gasto diario
        </p>

        <div className="mt-5 pt-4 border-t border-white/10">
          <p className="font-mono text-lg font-semibold text-white tabular-nums">
            {expenseCount} gastos{incomeCount > 0 ? ` · ${incomeCount} ingreso${incomeCount === 1 ? '' : 's'}` : ''}
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            Queda {daysRemaining} día para cerrar noviembre
          </p>
        </div>
      </div>

      <div className="space-y-2 mt-5">
        <div className="glass-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">Gasto máximo en un día</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {formatCOP(maxDailySpent)}
          </span>
        </div>

        <div className="glass-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">Gasto mínimo registrado</span>
          <span className="font-mono font-semibold text-white tabular-nums">
            {formatCOP(minExpenseAmount)}
          </span>
        </div>

        <div className="glass-strip rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
          <span className="text-slate-300">Días sin gastos</span>
          <span className="font-mono font-semibold text-emerald-300 tabular-nums">
            {daysWithoutExpenses} días
          </span>
        </div>
      </div>
    </section>
  );
}
