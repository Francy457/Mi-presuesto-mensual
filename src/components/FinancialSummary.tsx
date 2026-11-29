import { ArrowUpRight, ChevronRight } from 'lucide-react';
import {
  type MovementItem,
  formatCOP,
  formatPercentage,
  getBudgetSummary,
} from '../data/budgetData';

interface FinancialSummaryProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onInspectProgress: () => void;
}

export function FinancialSummary({
  movements,
  baseMonthlyBudget,
  onInspectProgress,
}: FinancialSummaryProps) {
  const {
    monthlyBudget,
    totalIncomeAdded,
    availableBalance,
    spentPercentage,
    availablePercentage,
    elapsedMonthPercentage,
  } = getBudgetSummary(movements, baseMonthlyBudget);

  const isOverBudget = availableBalance < 0;

  return (
    <section
      aria-labelledby="saldo-disponible-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2
            id="saldo-disponible-heading"
            className="text-base font-semibold text-white"
          >
            Saldo Disponible
          </h2>
          <button
            type="button"
            onClick={onInspectProgress}
            aria-label="Alternar vista del gráfico"
            className="w-7 h-7 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <p
          className={`font-mono text-2xl sm:text-[30px] font-bold tracking-tight tabular-nums leading-tight ${
            isOverBudget ? 'text-rose-300' : 'text-white'
          }`}
        >
          {formatCOP(availableBalance)}
        </p>

        <div className="mt-2 flex items-center gap-1.5 text-xs">
          <ArrowUpRight
            className={`w-3.5 h-3.5 shrink-0 ${
              isOverBudget ? 'text-rose-400' : 'text-emerald-400'
            }`}
            aria-hidden="true"
          />
          <span
            className={`font-mono font-semibold tabular-nums ${
              isOverBudget ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {formatPercentage(availablePercentage)}
          </span>
          <span className="text-slate-300">
            {isOverBudget ? 'presupuesto superado' : 'disponible del presupuesto'}
          </span>
        </div>

        <div className="mt-5 pt-4 border-t border-white/10">
          <div className="flex items-baseline justify-between gap-2">
            <p className="font-mono text-lg font-semibold text-white tabular-nums">
              {formatCOP(monthlyBudget)}
            </p>
            {totalIncomeAdded > 0 && (
              <span className="font-mono text-[11px] font-semibold text-emerald-400 tabular-nums">
                +{formatCOP(totalIncomeAdded, false)} ingresos
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Presupuesto disponible del mes
          </p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2.5 mt-5">
        <div className="glass-subtile rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[11px] text-slate-300 leading-tight">
            Gastado
          </span>
          <div className="mt-2">
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {formatPercentage(spentPercentage)}
            </span>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${spentPercentage}%` }}
                className="h-full rounded-full bg-gradient-to-r from-[#5B3DF5] to-purple-400"
              />
            </div>
          </div>
        </div>

        <div className="glass-subtile rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[11px] text-slate-300 leading-tight">
            Disponible
          </span>
          <div className="mt-2">
            <span className="font-mono text-sm font-bold text-emerald-300 tabular-nums">
              {formatPercentage(availablePercentage)}
            </span>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${availablePercentage}%` }}
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
              />
            </div>
          </div>
        </div>

        <div className="glass-subtile rounded-xl p-3 flex flex-col justify-between">
          <span className="text-[11px] text-slate-300 leading-tight">
            Mes corrido
          </span>
          <div className="mt-2">
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {formatPercentage(elapsedMonthPercentage)}
            </span>
            <div className="mt-1.5 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                style={{ width: `${elapsedMonthPercentage}%` }}
                className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-400"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
