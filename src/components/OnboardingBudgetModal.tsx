import { useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, LogOut, Sparkles, Wallet } from 'lucide-react';
import { formatCOP } from '../data/budgetData';

interface OnboardingBudgetModalProps {
  initialName: string;
  userEmail: string | null;
  onSaveBudget: (displayName: string, monthlyBudget: number) => Promise<void>;
  onSignOut: () => void;
}

const BUDGET_PRESETS = [1_500_000, 2_500_000, 3_200_000, 5_000_000];

export function OnboardingBudgetModal({
  initialName,
  userEmail,
  onSaveBudget,
  onSignOut,
}: OnboardingBudgetModalProps) {
  const [nameInput, setNameInput] = useState(initialName);
  const [amountInput, setAmountInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const digitsOnly = amountInput.replace(/[^\d]/g, '');
  const numericBudget = digitsOnly ? Number(digitsOnly) : 0;

  const formattedDisplay = digitsOnly
    ? Number(digitsOnly)
        .toString()
        .replace(/\B(?=(\d{3})+(?!\d))/g, '.')
    : '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    const cleanName = nameInput.trim() || 'Usuario';
    if (!Number.isFinite(numericBudget) || numericBudget <= 0) {
      setError('Ingresa un presupuesto mensual mayor a $0 COP.');
      return;
    }
    if (numericBudget > 1_000_000_000) {
      setError('El presupuesto supera el límite máximo permitido.');
      return;
    }

    setError(null);
    setIsSaving(true);
    try {
      await onSaveBudget(cleanName.slice(0, 60), Math.round(numericBudget));
    } catch {
      setError('No se pudo guardar tu presupuesto inicial. Intenta de nuevo.');
      setIsSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#09061a] text-slate-50 flex items-center justify-center p-4 sm:p-6">
      {/* Ambient Radial Mesh Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 -left-24 w-[520px] h-[520px] rounded-full bg-[#5B3DF5]/35 blur-[130px]" />
        <div className="absolute -top-24 right-0 w-[460px] h-[460px] rounded-full bg-cyan-400/25 blur-[120px]" />
        <div className="absolute -bottom-36 left-1/4 w-[560px] h-[420px] rounded-full bg-emerald-400/25 blur-[135px]" />
        <div className="absolute -bottom-24 -right-24 w-[500px] h-[500px] rounded-full bg-purple-600/35 blur-[130px]" />
      </div>

      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        aria-labelledby="onboarding-budget-heading"
        className="relative z-10 w-full max-w-[480px] glass-shell rounded-3xl p-6 sm:p-8"
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#5B3DF5]/25 border border-[#5B3DF5]/40 text-violet-300 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1
                id="onboarding-budget-heading"
                className="font-display text-lg font-bold text-white"
              >
                Configura tu presupuesto mensual
              </h1>
              <p className="text-xs text-slate-300 mt-0.5">
                {userEmail
                  ? `Cuenta: ${userEmail}`
                  : 'Primer inicio en tu cuenta personal'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-subtile text-[11px] font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Salir</span>
          </button>
        </div>

        <div className="glass-strip-mint rounded-2xl px-4 py-3 mb-5 flex items-start gap-2.5 text-xs text-emerald-100">
          <Sparkles
            className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            Tu cuenta empieza desde cero. Define cuánto dinero planeas destinar este mes para calcular tu saldo disponible en pesos colombianos (COP).
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="onboarding-name"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              ¿Cómo te gustaría que te llamemos?
            </label>
            <input
              id="onboarding-name"
              type="text"
              maxLength={60}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Tu nombre"
              className="w-full px-4 py-2.5 rounded-xl glass-subtile text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
            />
          </div>

          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <label
                htmlFor="onboarding-budget"
                className="text-xs font-medium text-slate-200"
              >
                Presupuesto mensual (COP) <span className="text-rose-400">*</span>
              </label>
              {numericBudget > 0 && (
                <span className="font-mono text-xs text-emerald-300 tabular-nums">
                  {formatCOP(numericBudget)}
                </span>
              )}
            </div>

            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-mono text-xl font-bold text-slate-400">
                $
              </span>
              <input
                id="onboarding-budget"
                type="text"
                inputMode="numeric"
                autoFocus
                value={formattedDisplay}
                onChange={(e) => {
                  setAmountInput(e.target.value.replace(/[^\d]/g, ''));
                  if (error) setError(null);
                }}
                placeholder="3.200.000"
                className="w-full pl-9 pr-16 py-3.5 rounded-xl glass-subtile font-mono text-2xl font-bold text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-400">
                COP
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setAmountInput(String(preset));
                    setError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg glass-subtile hover:bg-white/10 font-mono text-xs text-slate-200 transition-colors cursor-pointer"
                >
                  {formatCOP(preset, false)}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-300" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isSaving}
            className="w-full h-11 mt-2 rounded-xl bg-[#5B3DF5] hover:bg-[#6d52ff] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-[#5B3DF5]/35 transition-all cursor-pointer disabled:opacity-60"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {isSaving ? 'Guardando presupuesto...' : 'Comenzar con este presupuesto'}
            </span>
          </button>
        </form>
      </motion.section>
    </div>
  );
}
