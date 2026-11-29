import { useState } from 'react';
import { ArrowLeft, ChevronRight, ListOrdered, PlusCircle, TrendingUp } from 'lucide-react';
import {
  type ExpenseCategory,
  type MovementItem,
  type MovementType,
  MONTH_NAME,
  formatCOP,
  sortMovementsChronologicalDesc,
} from '../data/budgetData';
import { CategoryIcon, getCategoryIconStyle } from './CategoryIcon';

interface MovimientosViewProps {
  movements: MovementItem[];
  selectedCategory: ExpenseCategory | null;
  searchQuery: string;
  onSelectMovement: (movement: MovementItem) => void;
  onBackToDashboard: () => void;
  onOpenRegistrarGasto: () => void;
  onOpenRegistrarIngreso: () => void;
  onResetFilters: () => void;
}

export function MovimientosView({
  movements,
  selectedCategory,
  searchQuery,
  onSelectMovement,
  onBackToDashboard,
  onOpenRegistrarGasto,
  onOpenRegistrarIngreso,
  onResetFilters,
}: MovimientosViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | MovementType>('all');
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const hasExpenses = movements.some((m) => m.type === 'expense');

  // Empty Movimientos state when no expenses are registered
  if (!hasExpenses) {
    return (
      <section
        aria-labelledby="movimientos-vacio-heading"
        className="glass-card rounded-2xl p-8 sm:p-12 flex flex-col items-center justify-center text-center min-h-[380px]"
      >
        <div
          className="w-14 h-14 rounded-2xl glass-subtile flex items-center justify-center text-violet-300 mb-5"
          aria-hidden="true"
        >
          <ListOrdered className="w-6 h-6" />
        </div>

        <h2
          id="movimientos-vacio-heading"
          className="font-display text-xl sm:text-2xl font-semibold text-white"
        >
          Tus gastos van a vivir aquí
        </h2>
        <p className="text-sm text-slate-300 mt-2 max-w-md leading-relaxed">
          cada vez que pagues algo, lo registras y aparece en esta lista
        </p>

        <button
          type="button"
          onClick={onOpenRegistrarGasto}
          className="mt-6 h-11 inline-flex items-center justify-center gap-2 px-6 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all duration-150 cursor-pointer whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Registrar gasto</span>
        </button>
      </section>
    );
  }

  const sortedMovements = sortMovementsChronologicalDesc(movements).filter(
    (movement) => {
      if (typeFilter !== 'all' && movement.type !== typeFilter) {
        return false;
      }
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

  const totalExpenses = sortedMovements
    .filter((m) => m.type === 'expense')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalIncomes = sortedMovements
    .filter((m) => m.type === 'income')
    .reduce((sum, i) => sum + i.amount, 0);

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="w-9 h-9 rounded-xl glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Volver al Dashboard"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Movimientos de {MONTH_NAME}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5 tabular-nums">
              {sortedMovements.length} registro{sortedMovements.length === 1 ? '' : 's'} · Gastos{' '}
              <span className="font-mono font-semibold text-white">
                {formatCOP(totalExpenses)}
              </span>
              {totalIncomes > 0 && (
                <>
                  {' · '}Ingresos{' '}
                  <span className="font-mono font-semibold text-emerald-300">
                    +{formatCOP(totalIncomes)}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="Filtrar por tipo de movimiento"
            className="inline-flex items-center p-0.5 rounded-xl glass-subtile"
          >
            {(
              [
                { id: 'all', label: 'Todos' },
                { id: 'expense', label: 'Gastos' },
                { id: 'income', label: 'Ingresos' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                onClick={() => setTypeFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-[#5B3DF5] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {(selectedCategory || normalizedQuery || typeFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                onResetFilters();
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-medium glass-subtile text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              Limpiar filtro
            </button>
          )}

          <button
            type="button"
            onClick={onOpenRegistrarIngreso}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-emerald-200 glass-strip-mint hover:brightness-110 transition-all cursor-pointer whitespace-nowrap"
          >
            <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Nuevo ingreso</span>
          </button>

          <button
            type="button"
            onClick={onOpenRegistrarGasto}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all cursor-pointer whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Registrar nuevo gasto</span>
          </button>
        </div>
      </section>

      <section
        aria-label="Lista cronológica de movimientos del mes"
        className="glass-card rounded-2xl p-5"
      >
        {sortedMovements.length === 0 ? (
          <div className="glass-subtile rounded-xl p-8 text-center">
            <p className="text-sm text-slate-200">
              No hay movimientos que coincidan con tu búsqueda.
            </p>
            <button
              type="button"
              onClick={() => {
                setTypeFilter('all');
                onResetFilters();
              }}
              className="mt-3 px-4 py-2 rounded-xl text-xs font-medium text-white bg-[#5B3DF5] cursor-pointer"
            >
              Mostrar todos los movimientos
            </button>
          </div>
        ) : (
          <ul className="space-y-2">
            {sortedMovements.map((movement) => {
              const isIncome = movement.type === 'income';
              return (
                <li key={movement.id}>
                  <button
                    type="button"
                    onClick={() => onSelectMovement(movement)}
                    className={`w-full text-left rounded-xl px-4 py-3 flex items-center justify-between gap-3 transition-all cursor-pointer group ${
                      isIncome
                        ? 'glass-strip-mint hover:brightness-110'
                        : 'glass-strip hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${getCategoryIconStyle(
                          movement.category,
                          movement.type
                        )}`}
                      >
                        <CategoryIcon
                          category={movement.category}
                          type={movement.type}
                          className="w-4 h-4"
                        />
                      </span>

                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {movement.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400 mt-0.5">
                          <span className={isIncome ? 'text-emerald-300 font-medium' : ''}>
                            {isIncome ? `Ingreso · ${movement.category}` : movement.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{movement.dateLabel}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                          isIncome ? 'text-emerald-300' : 'text-white'
                        }`}
                      >
                        {isIncome
                          ? `+${formatCOP(movement.amount)}`
                          : formatCOP(movement.amount)}
                      </span>
                      <ChevronRight
                        className="w-4 h-4 text-slate-400 group-hover:text-white transition-colors"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
