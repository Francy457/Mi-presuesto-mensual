export type ExpenseCategory =
  | 'Alimentación'
  | 'Transporte'
  | 'Servicios públicos'
  | 'Ropa y compras personales'
  | 'Entretenimiento y ocio';

export type IncomeCategory =
  | 'Salario'
  | 'Trabajo independiente'
  | 'Negocio'
  | 'Inversiones'
  | 'Regalo'
  | 'Bonificación'
  | 'Reembolso'
  | 'Otro';

export type PaymentMethod =
  | 'Efectivo'
  | 'Cuenta bancaria'
  | 'Nequi'
  | 'Daviplata'
  | 'Tarjeta'
  | 'Otro';

export type MovementType = 'expense' | 'income';

export interface MovementItem {
  id: string;
  type: MovementType;
  day: number;
  isoDate: string;
  dateLabel: string;
  description: string;
  category: ExpenseCategory | IncomeCategory;
  amount: number;
  paymentMethod?: PaymentMethod;
  notes?: string;
  createdOrder?: number;
}

export interface DailySeriesPoint {
  day: number;
  dateLabel: string;
  dailyAmount: number;
  cumulativeAmount: number;
  expenses: MovementItem[];
  isFutureDay: boolean;
}

export interface CategorySummary {
  category: ExpenseCategory;
  total: number;
  percentageOfSpent: number;
  colorClass: string;
  barColor: string;
}

export const MONTH_NAME = 'Noviembre 2026';
export const TOTAL_DAYS_IN_MONTH = 30;
export const CURRENT_DAY_OF_MONTH = 29;
export const CURRENT_ISO_DATE = '2026-11-29';
export const MONTHLY_BUDGET = 3_200_000;

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'Salario',
  'Trabajo independiente',
  'Negocio',
  'Inversiones',
  'Regalo',
  'Bonificación',
  'Reembolso',
  'Otro',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'Efectivo',
  'Cuenta bancaria',
  'Nequi',
  'Daviplata',
  'Tarjeta',
  'Otro',
];

export const CATEGORY_ORDER: ExpenseCategory[] = [
  'Alimentación',
  'Servicios públicos',
  'Entretenimiento y ocio',
  'Ropa y compras personales',
  'Transporte',
];

export const INITIAL_MOVEMENTS: MovementItem[] = [
  {
    id: 'exp-01',
    type: 'expense',
    day: 1,
    isoDate: '2026-11-01',
    dateLabel: '1 nov 2026',
    description: 'Mercado quincenal de despensa',
    category: 'Alimentación',
    amount: 185_000,
    createdOrder: 1,
  },
  {
    id: 'exp-02',
    type: 'expense',
    day: 2,
    isoDate: '2026-11-02',
    dateLabel: '2 nov 2026',
    description: 'Recarga tarjeta de transporte',
    category: 'Transporte',
    amount: 35_000,
    createdOrder: 2,
  },
  {
    id: 'exp-03',
    type: 'expense',
    day: 3,
    isoDate: '2026-11-03',
    dateLabel: '3 nov 2026',
    description: 'Almuerzo ejecutivo',
    category: 'Alimentación',
    amount: 22_000,
    createdOrder: 3,
  },
  {
    id: 'exp-04',
    type: 'expense',
    day: 4,
    isoDate: '2026-11-04',
    dateLabel: '4 nov 2026',
    description: 'Servicio de internet hogar',
    category: 'Servicios públicos',
    amount: 98_000,
    createdOrder: 4,
  },
  {
    id: 'exp-05',
    type: 'expense',
    day: 5,
    isoDate: '2026-11-05',
    dateLabel: '5 nov 2026',
    description: 'Café y panadería de barrio',
    category: 'Alimentación',
    amount: 14_500,
    createdOrder: 5,
  },
  {
    id: 'exp-06',
    type: 'expense',
    day: 6,
    isoDate: '2026-11-06',
    dateLabel: '6 nov 2026',
    description: 'Traslado urbano en vehículo',
    category: 'Transporte',
    amount: 28_000,
    createdOrder: 6,
  },
  {
    id: 'exp-07',
    type: 'expense',
    day: 7,
    isoDate: '2026-11-07',
    dateLabel: '7 nov 2026',
    description: 'Entradas de cine y crispetas',
    category: 'Entretenimiento y ocio',
    amount: 64_000,
    createdOrder: 7,
  },
  {
    id: 'exp-08',
    type: 'expense',
    day: 8,
    isoDate: '2026-11-08',
    dateLabel: '8 nov 2026',
    description: 'Frutas y verduras en plaza',
    category: 'Alimentación',
    amount: 52_000,
    createdOrder: 8,
  },
  {
    id: 'exp-09',
    type: 'expense',
    day: 10,
    isoDate: '2026-11-10',
    dateLabel: '10 nov 2026',
    description: 'Factura de energía eléctrica',
    category: 'Servicios públicos',
    amount: 142_000,
    createdOrder: 9,
  },
  {
    id: 'exp-10',
    type: 'expense',
    day: 11,
    isoDate: '2026-11-11',
    dateLabel: '11 nov 2026',
    description: 'Camisa básica de algodón',
    category: 'Ropa y compras personales',
    amount: 119_000,
    createdOrder: 10,
  },
  {
    id: 'exp-11',
    type: 'expense',
    day: 12,
    isoDate: '2026-11-12',
    dateLabel: '12 nov 2026',
    description: 'Almuerzo y jugo natural',
    category: 'Alimentación',
    amount: 24_000,
    createdOrder: 11,
  },
  {
    id: 'exp-12',
    type: 'expense',
    day: 13,
    isoDate: '2026-11-13',
    dateLabel: '13 nov 2026',
    description: 'Recarga tarjeta de transporte',
    category: 'Transporte',
    amount: 30_000,
    createdOrder: 12,
  },
  {
    id: 'exp-13',
    type: 'expense',
    day: 14,
    isoDate: '2026-11-14',
    dateLabel: '14 nov 2026',
    description: 'Cena con amigos',
    category: 'Entretenimiento y ocio',
    amount: 78_000,
    createdOrder: 13,
  },
  {
    id: 'exp-14',
    type: 'expense',
    day: 15,
    isoDate: '2026-11-15',
    dateLabel: '15 nov 2026',
    description: 'Factura de acueducto y gas',
    category: 'Servicios públicos',
    amount: 115_000,
    createdOrder: 14,
  },
  {
    id: 'exp-15',
    type: 'expense',
    day: 16,
    isoDate: '2026-11-16',
    dateLabel: '16 nov 2026',
    description: 'Mercado de mitad de mes',
    category: 'Alimentación',
    amount: 168_000,
    createdOrder: 15,
  },
  {
    id: 'exp-16',
    type: 'expense',
    day: 18,
    isoDate: '2026-11-18',
    dateLabel: '18 nov 2026',
    description: 'Artículos de cuidado personal',
    category: 'Ropa y compras personales',
    amount: 46_500,
    createdOrder: 16,
  },
  {
    id: 'exp-17',
    type: 'expense',
    day: 19,
    isoDate: '2026-11-19',
    dateLabel: '19 nov 2026',
    description: 'Pasaje transporte intermunicipal',
    category: 'Transporte',
    amount: 38_500,
    createdOrder: 17,
  },
  {
    id: 'exp-18',
    type: 'expense',
    day: 20,
    isoDate: '2026-11-20',
    dateLabel: '20 nov 2026',
    description: 'Tarde de bolos',
    category: 'Entretenimiento y ocio',
    amount: 48_000,
    createdOrder: 18,
  },
  {
    id: 'exp-19',
    type: 'expense',
    day: 21,
    isoDate: '2026-11-21',
    dateLabel: '21 nov 2026',
    description: 'Domicilio cena de fin de semana',
    category: 'Alimentación',
    amount: 44_000,
    createdOrder: 19,
  },
  {
    id: 'exp-20',
    type: 'expense',
    day: 22,
    isoDate: '2026-11-22',
    dateLabel: '22 nov 2026',
    description: 'Libro de lectura y papelería',
    category: 'Entretenimiento y ocio',
    amount: 58_000,
    createdOrder: 20,
  },
  {
    id: 'exp-21',
    type: 'expense',
    day: 24,
    isoDate: '2026-11-24',
    dateLabel: '24 nov 2026',
    description: 'Factura de telefonía móvil',
    category: 'Servicios públicos',
    amount: 55_000,
    createdOrder: 21,
  },
  {
    id: 'exp-22',
    type: 'expense',
    day: 25,
    isoDate: '2026-11-25',
    dateLabel: '25 nov 2026',
    description: 'Almuerzo corriente del día',
    category: 'Alimentación',
    amount: 19_000,
    createdOrder: 22,
  },
  {
    id: 'exp-23',
    type: 'expense',
    day: 26,
    isoDate: '2026-11-26',
    dateLabel: '26 nov 2026',
    description: 'Tenis deportivos en descuento',
    category: 'Ropa y compras personales',
    amount: 175_000,
    createdOrder: 23,
  },
  {
    id: 'exp-24',
    type: 'expense',
    day: 27,
    isoDate: '2026-11-27',
    dateLabel: '27 nov 2026',
    description: 'Recarga tarjeta de transporte',
    category: 'Transporte',
    amount: 32_000,
    createdOrder: 24,
  },
  {
    id: 'exp-25',
    type: 'expense',
    day: 28,
    isoDate: '2026-11-28',
    dateLabel: '28 nov 2026',
    description: 'Boletas de teatro local',
    category: 'Entretenimiento y ocio',
    amount: 95_000,
    createdOrder: 25,
  },
  {
    id: 'exp-26',
    type: 'expense',
    day: 29,
    isoDate: '2026-11-29',
    dateLabel: '29 nov 2026',
    description: 'Compra de supermercado domingo',
    category: 'Alimentación',
    amount: 124_000,
    createdOrder: 26,
  },
];

const CATEGORY_STYLES: Record<ExpenseCategory, { colorClass: string; barColor: string }> = {
  Alimentación: {
    colorClass: 'text-emerald-300',
    barColor: '#22f3a6',
  },
  'Servicios públicos': {
    colorClass: 'text-cyan-300',
    barColor: '#22d3ee',
  },
  'Entretenimiento y ocio': {
    colorClass: 'text-violet-300',
    barColor: '#a855f7',
  },
  'Ropa y compras personales': {
    colorClass: 'text-purple-300',
    barColor: '#7c3aed',
  },
  Transporte: {
    colorClass: 'text-indigo-300',
    barColor: '#6366f1',
  },
};

export function formatCOP(value: number, includeSuffix = true): string {
  const isNegative = value < 0;
  const formattedNumber = Math.abs(Math.round(value))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const sign = isNegative ? '-' : '';
  return includeSuffix ? `${sign}$${formattedNumber} COP` : `${sign}$${formattedNumber}`;
}

export function formatShortCOP(value: number): string {
  if (value >= 1_000_000) {
    const millions = (value / 1_000_000).toFixed(1).replace('.', ',');
    return `$${millions}M`;
  }
  if (value >= 1_000) {
    return `$${Math.round(value / 1_000)}k`;
  }
  return `$${value}`;
}

export function formatPercentage(value: number): string {
  return `${value.toFixed(1).replace('.', ',')}%`;
}

const MONTH_ABBR_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

export function formatIsoDateLabel(isoDate: string): string {
  if (isoDate === CURRENT_ISO_DATE) {
    return 'Hoy';
  }
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const monthIdx = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const monthAbbr = MONTH_ABBR_ES[monthIdx] ?? 'nov';
  return `${day} ${monthAbbr} ${year}`;
}

export function sortMovementsChronologicalDesc(movements: MovementItem[]): MovementItem[] {
  return [...movements].sort((a, b) => {
    if (b.isoDate !== a.isoDate) return b.isoDate.localeCompare(a.isoDate);
    return (b.createdOrder ?? 0) - (a.createdOrder ?? 0);
  });
}

export function getBudgetSummary(
  movements: MovementItem[] = INITIAL_MOVEMENTS,
  baseMonthlyBudget: number = MONTHLY_BUDGET
) {
  const expenses = movements.filter((m) => m.type === 'expense');
  const incomes = movements.filter((m) => m.type === 'income');

  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);
  const totalIncomeAdded = incomes.reduce((sum, item) => sum + item.amount, 0);
  const effectiveBudget = baseMonthlyBudget + totalIncomeAdded;
  const availableBalance = effectiveBudget - totalSpent;

  const spentPercentage =
    effectiveBudget > 0 ? Math.min(100, (totalSpent / effectiveBudget) * 100) : 0;
  const availablePercentage = Math.max(0, 100 - spentPercentage);
  const elapsedMonthPercentage = (CURRENT_DAY_OF_MONTH / TOTAL_DAYS_IN_MONTH) * 100;

  const dailyAmounts: number[] = [];
  let daysWithoutExpenses = 0;
  for (let d = 1; d <= CURRENT_DAY_OF_MONTH; d++) {
    const sumDay = expenses.filter((e) => e.day === d).reduce((s, e) => s + e.amount, 0);
    dailyAmounts.push(sumDay);
    if (sumDay === 0) daysWithoutExpenses++;
  }

  const maxDailySpent = dailyAmounts.length > 0 ? Math.max(...dailyAmounts) : 0;
  const minExpenseAmount =
    expenses.length > 0 ? Math.min(...expenses.map((e) => e.amount)) : 0;

  return {
    initialBudget: baseMonthlyBudget,
    totalIncomeAdded,
    monthlyBudget: effectiveBudget,
    totalSpent,
    availableBalance,
    spentPercentage,
    availablePercentage,
    elapsedMonthPercentage,
    daysRemaining: TOTAL_DAYS_IN_MONTH - CURRENT_DAY_OF_MONTH,
    dailyAverageSpent: Math.round(totalSpent / CURRENT_DAY_OF_MONTH),
    maxDailySpent,
    minExpenseAmount,
    daysWithoutExpenses,
    expenseCount: expenses.length,
    incomeCount: incomes.length,
    totalCount: movements.length,
  };
}

export function getCategoryTotals(movements: MovementItem[] = INITIAL_MOVEMENTS): CategorySummary[] {
  const expenses = movements.filter((m) => m.type === 'expense');
  const totalSpent = expenses.reduce((sum, item) => sum + item.amount, 0);

  return CATEGORY_ORDER.map((category) => {
    const total = expenses
      .filter((item) => item.category === category)
      .reduce((sum, item) => sum + item.amount, 0);
    const percentageOfSpent = totalSpent > 0 ? (total / totalSpent) * 100 : 0;

    return {
      category,
      total,
      percentageOfSpent,
      ...CATEGORY_STYLES[category],
    };
  }).sort((a, b) => b.total - a.total);
}
