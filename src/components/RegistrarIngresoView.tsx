import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import {
  CURRENT_ISO_DATE,
  INCOME_CATEGORIES,
  type IncomeCategory,
  type MovementItem,
  PAYMENT_METHODS,
  type PaymentMethod,
  formatCOP,
  formatIsoDateLabel,
  getBudgetSummary,
} from '../data/budgetData';

interface RegistrarIngresoViewProps {
  movements: MovementItem[];
  baseMonthlyBudget: number;
  onSaveIncome: (
    newIncome: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => void;
  onCancel: () => void;
}

export function RegistrarIngresoView({
  movements,
  baseMonthlyBudget,
  onSaveIncome,
  onCancel,
}: RegistrarIngresoViewProps) {
  const [rawAmountInput, setRawAmountInput] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncomeCategory | ''>('Salario');
  const [isoDate, setIsoDate] = useState<string>(CURRENT_ISO_DATE);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>(
    'Cuenta bancaria'
  );
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessOverlay, setShowSuccessOverlay] = useState(false);

  const [errors, setErrors] = useState<{
    amount?: string;
    description?: string;
    category?: string;
    isoDate?: string;
    paymentMethod?: string;
  }>({});

  const { availableBalance, monthlyBudget } = getBudgetSummary(
    movements,
    baseMonthlyBudget
  );

  // Parse numeric amount allowing detection of negative sign or zero for friendly validation
  const hasNegativeSign = rawAmountInput.trim().startsWith('-');
  const digitsOnly = rawAmountInput.replace(/[^\d]/g, '');
  const numericAmount = digitsOnly ? Number(digitsOnly) : 0;
  const signedAmount = hasNegativeSign ? -numericAmount : numericAmount;

  const formattedDisplayValue = (() => {
    if (!rawAmountInput) return '';
    if (rawAmountInput.trim() === '-') return '-';
    if (!digitsOnly) return '';
    const formatted = Number(digitsOnly)
      .toString()
      .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return hasNegativeSign ? `-$${formatted}` : `$${formatted}`;
  })();

  const isPositivePreview = signedAmount > 0;
  const projectedBalance = isPositivePreview
    ? availableBalance + signedAmount
    : availableBalance;
  const projectedBudget = isPositivePreview
    ? monthlyBudget + signedAmount
    : monthlyBudget;

  const handleAmountChange = (val: string) => {
    const trimmed = val.trim();
    const negative = trimmed.startsWith('-');
    const cleanDigits = val.replace(/[^\d]/g, '');
    setRawAmountInput(negative ? `-${cleanDigits}` : cleanDigits);
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const nextErrors: typeof errors = {};

    if (!digitsOnly || signedAmount === 0) {
      nextErrors.amount =
        'Por favor ingresa un valor mayor a $0 COP para registrar el ingreso.';
    } else if (signedAmount < 0) {
      nextErrors.amount =
        'No se permiten valores negativos. Ingresa un monto positivo.';
    } else if (signedAmount > 500_000_000) {
      nextErrors.amount =
        'El monto supera el límite permitido para un registro individual.';
    }

    const cleanDescription = description.trim();
    if (!cleanDescription) {
      nextErrors.description =
        'Por favor escribe una descripción para identificar este ingreso.';
    }

    if (!category) {
      nextErrors.category = 'Selecciona una categoría válida.';
    }

    if (!isoDate) {
      nextErrors.isoDate = 'Selecciona la fecha en que recibiste el ingreso.';
    }

    if (!paymentMethod) {
      nextErrors.paymentMethod = 'Selecciona el medio de pago.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setIsSaving(true);
    setShowSuccessOverlay(true);

    const dayNumber = Number(isoDate.split('-')[2]) || 29;

    window.setTimeout(() => {
      onSaveIncome({
        day: Math.min(30, Math.max(1, dayNumber)),
        isoDate,
        dateLabel: formatIsoDateLabel(isoDate),
        description: cleanDescription,
        category: category as IncomeCategory,
        amount: signedAmount,
        paymentMethod: paymentMethod as PaymentMethod,
        notes: notes.trim() || undefined,
      });
    }, 650);
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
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
              Registrar Nuevo Ingreso
            </h2>
            <p className="text-xs text-slate-400">
              Agrega un ingreso recibido en el mes para aumentar tu presupuesto disponible
            </p>
          </div>
        </div>
      </section>

      {/* Success Save Animation Banner */}
      {showSuccessOverlay && (
        <motion.div
          initial={{ opacity: 0, y: -8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25 }}
          role="status"
          className="glass-strip-mint rounded-2xl px-5 py-4 flex items-center gap-3 text-sm font-medium text-emerald-100"
        >
          <CheckCircle2
            className="w-5 h-5 text-emerald-300 shrink-0"
            aria-hidden="true"
          />
          <span>✅ Ingreso registrado correctamente. Actualizando Dashboard...</span>
        </motion.div>
      )}

      {/* Income Registration Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Left Column: Valor, Descripción, Categoría, Fecha, Medio de pago */}
        <section className="lg:col-span-7 glass-card rounded-2xl p-6 space-y-5">
          {/* 💰 Valor del ingreso (obligatorio) */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-2">
              <label
                htmlFor="income-amount"
                className="text-sm font-medium text-white"
              >
                💰 Valor del ingreso <span className="text-rose-400">*</span>
              </label>
              {isPositivePreview && (
                <span className="font-mono text-xs text-emerald-300 tabular-nums">
                  {formatCOP(signedAmount)}
                </span>
              )}
            </div>

            <div className="relative">
              <input
                id="income-amount"
                type="text"
                inputMode="numeric"
                autoFocus
                value={formattedDisplayValue}
                onChange={(e) => handleAmountChange(e.target.value)}
                placeholder="$850.000"
                aria-invalid={Boolean(errors.amount)}
                className={`w-full pl-4 pr-16 py-3.5 rounded-xl glass-subtile font-mono text-2xl font-bold text-white placeholder:text-slate-500 focus:outline-none transition-colors ${
                  errors.amount
                    ? 'border-rose-400/70'
                    : 'focus:border-[#5B3DF5]'
                }`}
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
          </div>

          {/* 📝 Descripción */}
          <div>
            <label
              htmlFor="income-description"
              className="block text-sm font-medium text-white mb-2"
            >
              📝 Descripción <span className="text-rose-400">*</span>
            </label>
            <input
              id="income-description"
              type="text"
              maxLength={90}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) {
                  setErrors((prev) => ({ ...prev, description: undefined }));
                }
              }}
              placeholder="Ej: Salario, Freelance, Venta de computador, Bonificación, Reembolso"
              aria-invalid={Boolean(errors.description)}
              className={`w-full px-4 py-3 rounded-xl glass-subtile text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors ${
                errors.description
                  ? 'border-rose-400/70'
                  : 'focus:border-[#5B3DF5]'
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs text-rose-300" role="alert">
                {errors.description}
              </p>
            )}
          </div>

          {/* 📂 Categoría + 📅 Fecha del ingreso */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="income-category"
                className="block text-sm font-medium text-white mb-2"
              >
                📂 Categoría <span className="text-rose-400">*</span>
              </label>
              <select
                id="income-category"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value as IncomeCategory);
                  if (errors.category) {
                    setErrors((prev) => ({ ...prev, category: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.category)}
                className="w-full px-4 py-3 rounded-xl glass-subtile bg-[#16113a] text-sm text-white focus:outline-none focus:border-[#5B3DF5] cursor-pointer"
              >
                {INCOME_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} className="bg-[#130e36] text-white">
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && (
                <p className="mt-1.5 text-xs text-rose-300" role="alert">
                  {errors.category}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="income-date"
                className="block text-sm font-medium text-white mb-2"
              >
                📅 Fecha del ingreso <span className="text-rose-400">*</span>
              </label>
              <input
                id="income-date"
                type="date"
                value={isoDate}
                onChange={(e) => {
                  setIsoDate(e.target.value);
                  if (errors.isoDate) {
                    setErrors((prev) => ({ ...prev, isoDate: undefined }));
                  }
                }}
                aria-invalid={Boolean(errors.isoDate)}
                className="w-full px-4 py-3 rounded-xl glass-subtile bg-[#16113a] text-sm text-white focus:outline-none focus:border-[#5B3DF5] cursor-pointer [color-scheme:dark]"
              />
              {errors.isoDate && (
                <p className="mt-1.5 text-xs text-rose-300" role="alert">
                  {errors.isoDate}
                </p>
              )}
            </div>
          </div>

          {/* 🏦 Medio de pago */}
          <div>
            <label
              htmlFor="income-payment-method"
              className="block text-sm font-medium text-white mb-2"
            >
              🏦 Medio de pago <span className="text-rose-400">*</span>
            </label>
            <select
              id="income-payment-method"
              value={paymentMethod}
              onChange={(e) => {
                setPaymentMethod(e.target.value as PaymentMethod);
                if (errors.paymentMethod) {
                  setErrors((prev) => ({ ...prev, paymentMethod: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.paymentMethod)}
              className="w-full px-4 py-3 rounded-xl glass-subtile bg-[#16113a] text-sm text-white focus:outline-none focus:border-[#5B3DF5] cursor-pointer"
            >
              {PAYMENT_METHODS.map((method) => (
                <option
                  key={method}
                  value={method}
                  className="bg-[#130e36] text-white"
                >
                  {method}
                </option>
              ))}
            </select>
            {errors.paymentMethod && (
              <p className="mt-1.5 text-xs text-rose-300" role="alert">
                {errors.paymentMethod}
              </p>
            )}
          </div>
        </section>

        {/* Right Column: Observaciones, Budget Impact Preview & Action Buttons */}
        <section className="lg:col-span-5 glass-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="income-notes"
                className="block text-sm font-medium text-white mb-2"
              >
                📝 Observaciones{' '}
                <span className="text-xs font-normal text-slate-400">
                  (opcional)
                </span>
              </label>
              <textarea
                id="income-notes"
                rows={4}
                maxLength={280}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notas adicionales, detalle de factura o referencia del ingreso..."
                className="w-full px-4 py-3 rounded-xl glass-subtile text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5] resize-none"
              />
            </div>

            {/* Real-time Impact Preview */}
            <div className="space-y-2.5 pt-2">
              <p className="text-xs font-medium text-slate-300">
                Actualización proyectada del presupuesto
              </p>

              <div className="glass-strip rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-300">Presupuesto actualizado</span>
                <span className="font-mono font-semibold text-white tabular-nums">
                  {formatCOP(projectedBudget)}
                </span>
              </div>

              <div className="glass-strip-mint rounded-xl px-4 py-3 flex items-center justify-between gap-2 text-xs">
                <span className="text-emerald-200 font-medium">
                  Nuevo saldo disponible
                </span>
                <span className="font-mono font-bold text-emerald-300 tabular-nums">
                  {formatCOP(projectedBalance)}
                </span>
              </div>
            </div>
          </div>

          {/* Primary & Cancel Buttons */}
          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2.5 pt-4 border-t border-white/10">
            <button
              type="button"
              onClick={onCancel}
              disabled={isSaving}
              className="px-5 py-3 rounded-xl text-xs font-medium bg-slate-600/50 hover:bg-slate-600/75 text-slate-200 hover:text-white transition-all duration-150 cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              Cancelar
            </button>

            <motion.button
              type="submit"
              disabled={isSaving}
              whileHover={isSaving ? undefined : { scale: 1.015 }}
              whileTap={isSaving ? undefined : { scale: 0.985 }}
              className="flex-1 px-5 py-3 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/40 transition-all duration-150 cursor-pointer whitespace-nowrap disabled:opacity-80"
            >
              {isSaving ? 'Guardando ingreso...' : 'Guardar ingreso'}
            </motion.button>
          </div>
        </section>
      </form>
    </div>
  );
}
