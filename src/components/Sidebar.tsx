import {
  FileText,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  PlusCircle,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  type ExpenseCategory,
  type MovementItem,
  getCategoryTotals,
} from '../data/budgetData';
import { CategoryIcon } from './CategoryIcon';

export type ScreenName =
  | 'dashboard'
  | 'movimientos'
  | 'detalle'
  | 'registrar'
  | 'registrar-ingreso';

interface SidebarProps {
  activeScreen: ScreenName;
  onNavigate: (screen: ScreenName) => void;
  movements: MovementItem[];
  selectedCategory: ExpenseCategory | null;
  onSelectCategory: (category: ExpenseCategory | null) => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  userName: string;
  userEmail: string | null;
  onSignOut: () => void;
}

export function Sidebar({
  activeScreen,
  onNavigate,
  movements,
  selectedCategory,
  onSelectCategory,
  onResetFilters,
  hasActiveFilters,
  userName,
  userEmail,
  onSignOut,
}: SidebarProps) {
  const categories = getCategoryTotals(movements);

  const navItems: {
    id: ScreenName;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'movimientos', label: 'Movimientos', icon: ListOrdered },
    { id: 'detalle', label: 'Detalle', icon: FileText },
    { id: 'registrar', label: 'Registrar gasto', icon: PlusCircle },
    { id: 'registrar-ingreso', label: 'Registrar ingreso', icon: TrendingUp },
  ];

  return (
    <aside className="w-full lg:w-[236px] shrink-0 glass-card rounded-2xl p-4 flex flex-col justify-between gap-6">
      <div>
        <div className="flex items-center gap-3 px-2 pt-1 pb-6">
          <div
            className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5B3DF5] via-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-[#5B3DF5]/35 shrink-0"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="w-5 h-5 text-white"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M4 7h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7Z" />
              <path d="M4 7V5a1 1 0 0 1 1-1h11" />
              <path d="M15 12h5" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-white leading-tight truncate">
              Mi Presupuesto
            </p>
            <p className="text-[11px] text-slate-400 truncate mt-0.5">
              Mensual · COP
            </p>
          </div>
        </div>

        <div className="mb-6">
          <p className="px-3 text-[11px] font-medium text-slate-400 mb-2">
            Pantallas
          </p>
          <nav aria-label="Navegación de pantallas" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScreen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-[#5B3DF5] text-white shadow-lg shadow-[#5B3DF5]/35'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="px-3 text-[11px] font-medium text-slate-400 mb-2">
            Categorías de gasto
          </p>
          <div className="space-y-1">
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.category;
              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() =>
                    onSelectCategory(isSelected ? null : cat.category)
                  }
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white/10 text-white font-medium border border-[#5B3DF5]/50'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.barColor }}
                    aria-hidden="true"
                  />
                  <CategoryIcon
                    category={cat.category}
                    className="w-3.5 h-3.5 shrink-0 text-slate-400"
                  />
                  <span className="truncate">{cat.category}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="glass-subtile rounded-2xl p-4">
          <p className="text-xs font-semibold text-white">Regla del Presupuesto</p>
          <p className="text-[11px] text-slate-300/90 mt-1 leading-relaxed">
            Saldo = Presupuesto + Ingresos − Gastos
          </p>
          <button
            type="button"
            onClick={
              hasActiveFilters
                ? onResetFilters
                : () => onNavigate('registrar-ingreso')
            }
            className="mt-3 w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-md shadow-[#5B3DF5]/35 transition-all cursor-pointer whitespace-nowrap"
          >
            {hasActiveFilters ? (
              <>
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Restablecer filtros</span>
              </>
            ) : (
              <>
                <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Registrar ingreso</span>
              </>
            )}
          </button>
        </div>

        <div className="glass-strip rounded-2xl p-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">
              {userName}
            </p>
            {userEmail && (
              <p className="text-[10px] text-slate-400 truncate">
                {userEmail}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onSignOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="w-8 h-8 rounded-xl glass-subtile hover:bg-rose-500/20 hover:border-rose-400/35 text-slate-300 hover:text-rose-200 inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
