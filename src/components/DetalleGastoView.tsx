import { ArrowLeft, Pencil } from 'lucide-react';
import {
  type MovementItem,
  TOTAL_DAYS_IN_MONTH,
  formatCOP,
  formatPercentage,
  getBudgetSummary,
  getCategoryTotals,
} from '../data/budgetData';
import { CategoryIcon, getCategoryIconStyle } from './CategoryIcon';

interface DetalleGastoViewProps {
  movement: MovementItem | null;
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onBack: () => void;
}

export function DetalleGastoView({
  movement,
  movements,
  baseMonthlyBudget,
  onBack,
}: DetalleGastoViewProps) {
  const hasExpenses = movements.some((m) => m.type === 'expense');

  // Empty Detalle state: soft text only, no button
  if (!hasExpenses || !movement) {
    return (
      <section
        aria-label="Detalle sin gasto seleccionado"
        className="glass-card rounded-2xl p-10 sm:p-16 flex items-center justify-center text-center min-h-[340px]"
      >
        <p className="text-sm sm:text-base text-slate-400 font-normal">
          Selecciona un gasto en Movimientos para ver el detalle
        </p>
      </section>
    );
  }

  const { monthlyBudget, totalSpent, availableBalance } = getBudgetSummary(
    movements,
    baseMonthlyBudget
  );
  const isIncome = movement.type === 'income';

  const categoryData = !isIncome
    ? getCategoryTotals(movements).find((c) => c.category === movement.category)
    : null;

  const percentOfBudget =
    monthlyBudget > 0 ? (movement.amount / monthlyBudget) * 100 : 0;
  const percentOfTotalSpent =
    !isIncome && totalSpent > 0 ? (movement.amount / totalSpent) * 100 : 0;

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-subtile text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Volver</span>
          </button>
          <div>
            <h2 className="text-lg font-semibold text-white">
              {isIncome ? 'Detalle del Ingreso' : 'Detalle del Gasto'}
            </h2>
            <p className="text-xs text-slate-400">
              Información completa del movimiento seleccionado
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled
          aria-disabled="true"
          title="Edición no disponible en esta demostración"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium glass-subtile text-slate-400 opacity-60 cursor-not-allowed whitespace-nowrap"
        >
          <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Editar</span>
        </button>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 glass-card rounded-2xl p-6 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <span
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${getCategoryIconStyle(
                  movement.category,
                  movement.type
                )}`}
              >
                <CategoryIcon
                  category={movement.category}
                  type={movement.type}
                  className="w-5 h-5"
                />
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-medium ${
                    isIncome ? 'text-emerald-300' : 'text-violet-300'
                  }`}
                >
                  {isIncome ? `Ingreso · ${movement.category}` : movement.category}
                </p>
                <h3 className="text-xl font-semibold text-white mt-0.5">
                  {movement.description}
                </h3>
              </div>
            </div>

            <div className="glass-subtile rounded-2xl p-5">
              <span className="text-xs text-slate-400 block">
                {isIncome ? 'Valor del ingreso' : 'Monto registrado'}
              </span>
              <p
                className={`font-mono text-3xl sm:text-4xl font-bold tabular-nums mt-1 ${
                  isIncome ? 'text-emerald-300' : 'text-white'
                }`}
              >
                {isIncome
                  ? `+${formatCOP(movement.amount)}`
                  : formatCOP(movement.amount)}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Fecha</span>
              <span className="font-medium text-white">
                {movement.isoDate} ({movement.dateLabel})
              </span>
            </div>

            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Categoría</span>
              <span className="font-medium text-white">{movement.category}</span>
            </div>

            {movement.paymentMethod ? (
              <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Medio de pago</span>
                <span className="font-medium text-white">
                  {movement.paymentMethod}
                </span>
              </div>
            ) : (
              <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">Día del mes</span>
                <span className="font-mono font-medium text-white tabular-nums">
                  Día {movement.day} de {TOTAL_DAYS_IN_MONTH}
                </span>
              </div>
            )}

            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Referencia</span>
              <span className="font-mono text-slate-200">{movement.id}</span>
            </div>

            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Tipo</span>
              <span
                className={`font-medium ${
                  isIncome ? 'text-emerald-300' : 'text-violet-300'
                }`}
              >
                {isIncome ? 'Ingreso mensual' : 'Gasto mensual'}
              </span>
            </div>

            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-400">Estado</span>
              <span className="font-medium text-emerald-300">
                Contabilizado en el mes
              </span>
            </div>
          </div>

          {movement.notes && (
            <div className="glass-subtile rounded-xl px-4 py-3 text-xs">
              <span className="text-slate-400 block mb-1">Observaciones</span>
              <p className="text-slate-200 whitespace-pre-line leading-relaxed">
                {movement.notes}
              </p>
            </div>
          )}
        </section>

        <section className="lg:col-span-5 glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <h3 className="text-base font-semibold text-white">
              Impacto en tu presupuesto
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {isIncome
                ? 'Aporte de este ingreso al presupuesto disponible'
                : 'Cómo incide este gasto sobre tu mes actual'}
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-slate-300">
                    Porcentaje frente al presupuesto disponible
                  </span>
                  <span className="font-mono font-semibold text-white tabular-nums">
                    {formatPercentage(percentOfBudget)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    style={{ width: `${Math.min(100, percentOfBudget)}%` }}
                    className={`h-full rounded-full ${
                      isIncome
                        ? 'bg-gradient-to-r from-emerald-400 to-cyan-400'
                        : 'bg-gradient-to-r from-[#5B3DF5] to-indigo-400'
                    }`}
                  />
                </div>
              </div>

              {!isIncome && (
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-300">
                      Participación en lo gastado del mes
                    </span>
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                      {formatPercentage(percentOfTotalSpent)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, percentOfTotalSpent)}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-white/10">
            {!isIncome && (
              <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">
                  Total en {movement.category}
                </span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {formatCOP(categoryData?.total ?? movement.amount)}
                </span>
              </div>
            )}

            <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">Presupuesto del mes</span>
              <span className="font-mono font-semibold text-white tabular-nums">
                {formatCOP(monthlyBudget)}
              </span>
            </div>

            <div className="glass-strip-mint rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-emerald-200 font-medium">
                Saldo disponible del mes
              </span>
              <span className="font-mono font-semibold text-emerald-300 tabular-nums">
                {formatCOP(availableBalance)}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
