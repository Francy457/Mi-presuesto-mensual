import { ChevronRight } from 'lucide-react';
import {
  type ExpenseCategory,
  type MovementItem,
  formatCOP,
  sortMovementsChronologicalDesc,
} from '../data/budgetData';
import { CategoryIcon, getCategoryIconStyle } from './CategoryIcon';

interface RecentTransactionsProps {
  movements: MovementItem[];
  selectedDay: number;
  onOpenDetail: (movement: MovementItem) => void;
  onOpenAllMovements: () => void;
  selectedCategory: ExpenseCategory | null;
  searchQuery: string;
  onResetFilters: () => void;
}

export function RecentTransactions({
  movements,
  selectedDay,
  onOpenDetail,
  onOpenAllMovements,
  selectedCategory,
  searchQuery,
  onResetFilters,
}: RecentTransactionsProps) {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingMovements = sortMovementsChronologicalDesc(movements).filter(
    (movement) => {
      if (selectedCategory) {
        if (movement.type !== 'expense' || movement.category !== selectedCategory) {
          return false;
        }
      }
      if (normalizedQuery) {
        return (
          movement.description.toLowerCase().includes(normalizedQuery) ||
          movement.category.toLowerCase().includes(normalizedQuery) ||
          movement.dateLabel.toLowerCase().includes(normalizedQuery)
        );
      }
      return true;
    }
  );

  const recentFive = matchingMovements.slice(0, 5);

  return (
    <section
      aria-labelledby="ultimos-movimientos-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2
              id="ultimos-movimientos-heading"
              className="text-base font-semibold text-white truncate"
            >
              Últimos Movimientos
            </h2>
            <p className="text-[11px] text-slate-400">
              {selectedCategory || normalizedQuery
                ? `${recentFive.length} coincidencia${recentFive.length === 1 ? '' : 's'} recientes`
                : 'Los 5 movimientos más recientes'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAllMovements}
            aria-label="Ver lista completa de movimientos"
            title="Ver todos los movimientos"
            className="w-7 h-7 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {recentFive.length === 0 ? (
          <div className="glass-subtile rounded-xl p-5 text-center my-4">
            <p className="text-xs text-slate-300">
              No se encontraron movimientos para ese filtro.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-2.5 text-xs font-medium text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer"
            >
              Ver los 5 últimos movimientos
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {recentFive.map((movement) => {
              const isIncome = movement.type === 'income';
              const isSelected = movement.day === selectedDay;

              return (
                <li key={movement.id}>
                  <button
                    type="button"
                    onClick={() => onOpenDetail(movement)}
                    className={`w-full text-left rounded-xl px-3 py-2.5 flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                      isIncome
                        ? 'glass-strip-mint hover:brightness-110'
                        : isSelected
                        ? 'glass-strip-mint'
                        : 'glass-strip hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getCategoryIconStyle(
                          movement.category,
                          movement.type
                        )}`}
                      >
                        <CategoryIcon
                          category={movement.category}
                          type={movement.type}
                          className="w-3.5 h-3.5"
                        />
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">
                          {movement.description}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {isIncome
                            ? `${movement.dateLabel} · Ingreso`
                            : `${movement.category} · ${movement.dateLabel}`}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                        isIncome ? 'text-emerald-300' : 'text-white'
                      }`}
                    >
                      {isIncome
                        ? `+${formatCOP(movement.amount, false)}`
                        : formatCOP(movement.amount)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          {recentFive.length} de {movements.length} movimientos
        </span>
        <button
          type="button"
          onClick={onOpenAllMovements}
          className="text-xs font-medium text-violet-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          Ver todos →
        </button>
      </div>
    </section>
  );
}
