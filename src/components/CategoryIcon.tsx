import {
  Bus,
  Clapperboard,
  Lightbulb,
  ShoppingBag,
  Utensils,
} from 'lucide-react';
import type {
  ExpenseCategory,
  IncomeCategory,
  MovementType,
} from '../data/budgetData';

interface CategoryIconProps {
  category: ExpenseCategory | IncomeCategory;
  type?: MovementType;
  className?: string;
}

export function CategoryIcon({
  category,
  type = 'expense',
  className = 'w-4 h-4',
}: CategoryIconProps) {
  if (type === 'income') {
    return (
      <span className="text-sm leading-none select-none" aria-hidden="true">
        💰
      </span>
    );
  }

  switch (category) {
    case 'Alimentación':
      return <Utensils className={className} aria-hidden="true" />;
    case 'Transporte':
      return <Bus className={className} aria-hidden="true" />;
    case 'Servicios públicos':
      return <Lightbulb className={className} aria-hidden="true" />;
    case 'Ropa y compras personales':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'Entretenimiento y ocio':
      return <Clapperboard className={className} aria-hidden="true" />;
    default:
      return <ShoppingBag className={className} aria-hidden="true" />;
  }
}

export function getCategoryIconStyle(
  category: ExpenseCategory | IncomeCategory,
  type: MovementType = 'expense'
): string {
  if (type === 'income') {
    return 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40';
  }

  switch (category) {
    case 'Alimentación':
      return 'bg-emerald-400/15 text-emerald-300 border border-emerald-400/25';
    case 'Transporte':
      return 'bg-indigo-400/15 text-indigo-300 border border-indigo-400/25';
    case 'Servicios públicos':
      return 'bg-cyan-400/15 text-cyan-300 border border-cyan-400/25';
    case 'Ropa y compras personales':
      return 'bg-purple-400/15 text-purple-300 border border-purple-400/25';
    case 'Entretenimiento y ocio':
      return 'bg-violet-400/15 text-violet-300 border border-violet-400/25';
    default:
      return 'bg-slate-400/15 text-slate-300 border border-slate-400/25';
  }
}
