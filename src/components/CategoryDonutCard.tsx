import { ChevronRight } from 'lucide-react';
import {
  type ExpenseCategory,
  type MovementItem,
  formatCOP,
  getBudgetSummary,
  getCategoryTotals,
} from '../data/budgetData';

interface CategoryDonutCardProps {
  movements: MovementItem[];
  selectedCategory: ExpenseCategory | null;
  onSelectCategory: (category: ExpenseCategory | null) => void;
}

const SHORT_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  Alimentación: 'Alimentación',
  'Servicios públicos': 'Servicios',
  'Entretenimiento y ocio': 'Ocio y cine',
  'Ropa y compras personales': 'Ropa y compras',
  Transporte: 'Transporte',
};

export function CategoryDonutCard({
  movements,
  selectedCategory,
  onSelectCategory,
}: CategoryDonutCardProps) {
  const categories = getCategoryTotals(movements);
  const { totalSpent } = getBudgetSummary(movements);

  const activeCategoryData = selectedCategory
    ? categories.find((c) => c.category === selectedCategory)
    : null;

  const centerAmount = activeCategoryData ? activeCategoryData.total : totalSpent;
  const centerLabel = activeCategoryData
    ? SHORT_CATEGORY_LABELS[activeCategoryData.category]
    : 'Total Gastado';

  const size = 160;
  const center = size / 2;
  const radius = 58;
  const strokeWidth = 20;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <section
      aria-labelledby="gasto-categorias-heading"
      className="glass-card rounded-2xl p-5 flex flex-col justify-between"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="gasto-categorias-heading"
          className="text-base font-semibold text-white"
        >
          Gastos por Categoría
        </h2>
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          aria-label="Mostrar todas las categorías"
          className="w-7 h-7 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="my-3 flex items-center justify-center">
        <div className="relative w-[156px] h-[156px] flex items-center justify-center">
          <svg
            viewBox={`0 0 ${size} ${size}`}
            className="w-full h-full -rotate-90"
            role="img"
            aria-label="Gráfico circular de gastos por categoría"
          >
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke="rgba(255,255,255,0.06)"
              strokeWidth={strokeWidth}
            />
            {categories.map((cat) => {
              if (cat.total <= 0) return null;
              const segmentLength =
                (cat.percentageOfSpent / 100) * circumference;
              const dashArray = `${Math.max(4, segmentLength - 3)} ${circumference}`;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segmentLength;

              const isDimmed =
                selectedCategory !== null && selectedCategory !== cat.category;

              return (
                <circle
                  key={cat.category}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={cat.barColor}
                  strokeWidth={
                    selectedCategory === cat.category
                      ? strokeWidth + 3
                      : strokeWidth
                  }
                  strokeLinecap="round"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  opacity={isDimmed ? 0.28 : 1}
                  className="transition-all duration-200 cursor-pointer"
                  onClick={() =>
                    onSelectCategory(
                      selectedCategory === cat.category ? null : cat.category
                    )
                  }
                />
              );
            })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4 pointer-events-none">
            <span className="font-mono text-sm font-bold text-white tabular-nums">
              {formatCOP(centerAmount, false)}
            </span>
            <span className="text-[11px] text-slate-300 mt-0.5 leading-tight">
              {centerLabel}
            </span>
            <span className="text-[10px] font-mono text-slate-400">COP</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-2">
        {categories.map((cat, idx) => {
          const isSelected = selectedCategory === cat.category;
          const colSpan = idx < 3 ? 'col-span-2' : 'col-span-3';
          return (
            <button
              key={cat.category}
              type="button"
              onClick={() =>
                onSelectCategory(isSelected ? null : cat.category)
              }
              className={`${colSpan} rounded-xl px-2.5 py-2 text-center transition-all cursor-pointer ${
                isSelected
                  ? 'bg-[#5B3DF5]/30 border border-[#5B3DF5]/70'
                  : 'glass-subtile hover:bg-white/8'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5">
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: cat.barColor }}
                  aria-hidden="true"
                />
                <span className="text-[10px] text-slate-300 truncate">
                  {SHORT_CATEGORY_LABELS[cat.category]}
                </span>
              </div>
              <p className="font-mono text-xs font-semibold text-white tabular-nums mt-0.5">
                {formatCOP(cat.total, false)}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
