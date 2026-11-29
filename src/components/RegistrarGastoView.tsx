import { useState } from 'react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  CATEGORY_ORDER,
  CURRENT_DAY_OF_MONTH,
  type ExpenseCategory,
  type MovementItem,
  TOTAL_DAYS_IN_MONTH,
  formatCOP,
  formatIsoDateLabel,
  getBudgetSummary,
} from '../data/budgetData';
import { CategoryIcon, getCategoryIconStyle } from './CategoryIcon';

interface RegistrarGastoViewProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onSaveExpense: (
    newExpense: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => void;
  onCancel: () => void;
}

const QUICK_AMOUNTS = [10_000, 20_000, 50_000, 100_000];

export function RegistrarGastoView({
  movements,
  baseMonthlyBudget,
  onSaveExpense,
  onCancel,
}: RegistrarGastoViewProps) {
  const [amountInput, setAmountInput] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Alimentación');
  const [description, setDescription] = useState('');
  const [day, setDay] = useState<number>(CURRENT_DAY_OF_MONTH);
  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    day?: string;
  }>({});

  const { availableBalance } = getBudgetSummary(movements, baseMonthlyBudget);

  const parsedAmount = Number(amountInput.replace(/[^\d]/g, ''));
  const isValidAmountPreview = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const projectedBalance = isValidAmountPreview
    ? availableBalance - parsedAmount
    : availableBalance;

  const handleAmountChange = (raw: string) => {
    const digitsOnly = raw.replace(/[^\d]/g, '');
    setAmountInput(digitsOnly);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: typeof errors = {};

    if (!Number.isFinite(parsedAmount) || parsedAmount < 500) {
      nextErrors.amount =
        'Ingresa un monto válido en COP (mínimo $500 COP).';
    } else if (parsedAmount > 50_000_000) {
      nextErrors.amount =
        'El monto ingresado supera el límite permitido por registro.';
    }

    const cleanDescription = description.trim();
    if (cleanDescription.length < 2) {
      nextErrors.description =
        'Escribe una descripción corta (ej. Almuerzo, transporte).';
    }

    if (!Number.isInteger(day) || day < 1 || day > TOTAL_DAYS_IN_MONTH) {
      nextErrors.day = 'Selecciona un día válido de noviembre.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const isoDate = `2026-11-${String(day).padStart(2, '0')}`;

    onSaveExpense({
      day,
      isoDate,
      dateLabel: formatIsoDateLabel(isoDate),
      description: cleanDescription,
      category,
      amount: parsedAmount,
    });
  };

  return (
    <div className="space-y-4">
      <section className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-subtile text-xs font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Volver al Dashboard</span>
          </button>
          <div>
            <h2 className="text-lg font-semibold text-white">
              Registrar nuevo gasto
            </h2>
            <p className="text-xs text-slate-400">
              Anota lo que acabas de pagar en menos de 30 segundos
            </p>
          </div>
        </div>
      </section>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        <section className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label
                htmlFor="expense-amount"
                className="text-sm font-medium text-white"
              >
                1. ¿Cuánto pagaste? (COP)
              </label>
              {isValidAmountPreview && (
                <span className="font-mono text-xs text-emerald-300 tabular-nums">
                  {formatCOP(parsedAmount)}
                </span>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-xl font-bold text-slate-400">
                $
              </span>
              <input
                id="expense-amount"
                type="text"
                inputMode="numeric"
                autoFocus
                value={
                  amountInput
                    ? Number(amountInput)
                        .toString()
                        .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
                    : ''
                }
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="35.000"
                className="w-full pl-9 pr-16 py-3.5 rounded-xl glass-subtile font-mono text-2xl font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-400">
                COP
              </span>
            </div>

            {errors.amount && (
              <p className="mt-1.5 text-xs text-rose-300" role="alert">
                {errors.amount}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {QUICK_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(preset));
                    setErrors((prev) => ({ ...prev, amount: undefined }));
                  }}
                  className="px-3 py-1.5 rounded-lg glass-subtile hover:bg-white/10 font-mono text-xs text-slate-200 transition-colors cursor-pointer"
                >
                  +{formatCOP(preset, false)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="expense-description"
              className="block text-sm font-medium text-white mb-2"
            >
              2. ¿En qué fue el gasto?
            </label>
            <input
              id="expense-description"
              type="text"
              maxLength={80}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              placeholder="Ej: Almuerzo, café, recarga transporte, supermercado..."
              className="w-full px-4 py-3 rounded-xl glass-subtile text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
            />
            {errors.description && (
              <p className="mt-1.5 text-xs text-rose-300" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="expense-day"
              className="block text-sm font-medium text-white mb-2"
            >
              3. Fecha del movimiento
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="expense-day"
                value={day}
                onChange={(e) => setDay(Number(e.target.value))}
                className="px-4 py-2.5 rounded-xl glass-subtile bg-[#16113a] text-sm text-white focus:outline-none focus:border-[#5B3DF5] cursor-pointer"
              >
                {Array.from({ length: CURRENT_DAY_OF_MONTH }, (_, i) => {
                  const d = CURRENT_DAY_OF_MONTH - i;
                  return (
                    <option key={d} value={d} className="bg-[#130e36] text-white">
                      {d} de noviembre de 2026{' '}
                      {d === CURRENT_DAY_OF_MONTH ? '(Hoy)' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
            {errors.day && (
              <p className="mt-1.5 text-xs text-rose-300" role="alert">
                {errors.day}
              </p>
            )}
          </div>
        </section>

        <section className="lg:col-span-5 glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-sm font-medium text-white mb-3">
              4. Elige una categoría
            </p>
            <div className="space-y-2">
              {CATEGORY_ORDER.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`w-full text-left rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#5B3DF5]/30 border border-[#5B3DF5]/80 text-white'
                        : 'glass-strip text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${getCategoryIconStyle(
                          cat
                        )}`}
                      >
                        <CategoryIcon category={cat} className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-medium truncate">{cat}</span>
                    </div>
                    {isSelected && (
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-300 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-white/10">
            <div className="glass-strip-mint rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
              <span className="text-emerald-200">
                Saldo disponible resultante
              </span>
              <span
                className={`font-mono font-bold tabular-nums ${
                  projectedBalance < 0 ? 'text-rose-300' : 'text-emerald-300'
                }`}
              >
                {formatCOP(projectedBalance)}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-3 rounded-xl text-xs font-medium glass-subtile text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all cursor-pointer whitespace-nowrap"
              >
                Guardar gasto
              </button>
            </div>
          </div>
        </section>
      </form>
    </div>
  );
}
