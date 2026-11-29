import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { type User as FirebaseUser, onAuthStateChanged, signOut } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Search,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  type AssistantChatMessage,
  AssistantDrawer,
} from './components/AssistantDrawer';
import { AuthScreen } from './components/AuthScreen';
import { BudgetProgressCard } from './components/BudgetProgressCard';
import { CategoryDonutCard } from './components/CategoryDonutCard';
import {
  type ChartMode,
  DailyExpenseChart,
} from './components/DailyExpenseChart';
import { DetalleGastoView } from './components/DetalleGastoView';
import { FinancialSummary } from './components/FinancialSummary';
import { MonthlyMetricsCard } from './components/MonthlyMetricsCard';
import { MovimientosView } from './components/MovimientosView';
import { OnboardingBudgetModal } from './components/OnboardingBudgetModal';
import { RecentTransactions } from './components/RecentTransactions';
import { RegistrarGastoView } from './components/RegistrarGastoView';
import { RegistrarIngresoView } from './components/RegistrarIngresoView';
import { type ScreenName, Sidebar } from './components/Sidebar';
import {
  CURRENT_DAY_OF_MONTH,
  CURRENT_ISO_DATE,
  type ExpenseCategory,
  MONTH_NAME,
  type MovementItem,
  TOTAL_DAYS_IN_MONTH,
  formatCOP,
} from './data/budgetData';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

interface UserProfileDoc {
  uid: string;
  displayName: string;
  monthlyBudget: number;
  budgetConfigured: boolean;
}

function deriveInitialName(user: FirebaseUser): string {
  const fromProfile = user.displayName?.trim();
  if (fromProfile) return fromProfile.slice(0, 60);
  const emailPrefix = user.email?.split('@')[0]?.trim();
  if (emailPrefix) return emailPrefix.slice(0, 60);
  return 'Usuario';
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [userProfile, setUserProfile] = useState<UserProfileDoc | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [movements, setMovements] = useState<MovementItem[]>([]);
  const [activeScreen, setActiveScreen] = useState<ScreenName>('dashboard');
  const [previousScreen, setPreviousScreen] = useState<ScreenName>('dashboard');
  const [selectedMovementId, setSelectedMovementId] = useState<string | null>(
    null
  );

  const [selectedDay, setSelectedDay] = useState<number>(CURRENT_DAY_OF_MONTH);
  const [selectedCategory, setSelectedCategory] =
    useState<ExpenseCategory | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [chartMode, setChartMode] = useState<ChartMode>('daily');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [userName, setUserName] = useState('Usuario');
  const [assistantMessages, setAssistantMessages] = useState<
    AssistantChatMessage[]
  >([]);

  // Subscribe to Firebase Authentication state and reset per-user state on switch
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setCurrentUser(firebaseUser);
      setAuthReady(true);

      // Reset all account-scoped state immediately when account changes or signs out
      setUserProfile(null);
      setProfileLoaded(false);
      setMovements([]);
      setSelectedMovementId(null);
      setSelectedCategory(null);
      setSearchQuery('');
      setSelectedDay(CURRENT_DAY_OF_MONTH);
      setSavedNotice(null);
      setAssistantMessages([]);
      setIsAssistantOpen(false);
      setActiveScreen('dashboard');
      setPreviousScreen('dashboard');
      setFatalError(null);
      setUserName(firebaseUser ? deriveInitialName(firebaseUser) : 'Usuario');
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to current user's profile & monthly budget document
  useEffect(() => {
    if (!authReady || !currentUser) return;

    const profilePath = `users/${currentUser.uid}`;
    const profileRef = doc(db, 'users', currentUser.uid);

    const unsubscribe = onSnapshot(
      profileRef,
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as Partial<UserProfileDoc>;
          const loadedProfile: UserProfileDoc = {
            uid: String(data.uid ?? currentUser.uid),
            displayName: String(
              data.displayName ?? deriveInitialName(currentUser)
            ),
            monthlyBudget: Number(data.monthlyBudget ?? 0),
            budgetConfigured: Boolean(data.budgetConfigured),
          };
          setUserProfile(loadedProfile);
          setUserName(loadedProfile.displayName);
        } else {
          setUserProfile(null);
        }
        setProfileLoaded(true);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, profilePath);
        } catch (wrapped) {
          setFatalError(
            wrapped instanceof Error ? wrapped : new Error(String(wrapped))
          );
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser]);

  // Subscribe to current user's private movements subcollection
  useEffect(() => {
    if (!authReady || !currentUser || !userProfile?.budgetConfigured) {
      setMovements([]);
      return;
    }

    const movementsPath = `users/${currentUser.uid}/movements`;
    const movementsQuery = query(
      collection(db, 'users', currentUser.uid, 'movements'),
      where('uid', '==', currentUser.uid)
    );

    const unsubscribe = onSnapshot(
      movementsQuery,
      (snapshot) => {
        const loaded: MovementItem[] = snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            type: d.type === 'income' ? 'income' : 'expense',
            day: Number(d.day ?? CURRENT_DAY_OF_MONTH),
            isoDate: String(d.isoDate ?? CURRENT_ISO_DATE),
            dateLabel: String(d.dateLabel ?? ''),
            description: String(d.description ?? ''),
            category: d.category as MovementItem['category'],
            amount: Number(d.amount ?? 0),
            ...(d.paymentMethod
              ? { paymentMethod: d.paymentMethod as MovementItem['paymentMethod'] }
              : {}),
            ...(d.notes ? { notes: String(d.notes) } : {}),
            createdOrder: Number(d.createdOrder ?? 0),
          };
        });
        setMovements(loaded);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.LIST, movementsPath);
        } catch (wrapped) {
          setFatalError(
            wrapped instanceof Error ? wrapped : new Error(String(wrapped))
          );
        }
      }
    );

    return () => unsubscribe();
  }, [authReady, currentUser, userProfile?.budgetConfigured]);

  if (fatalError) {
    throw fatalError;
  }

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Error al cerrar sesión:', err);
    }
  };

  const handleSaveInitialBudget = async (
    displayName: string,
    monthlyBudget: number
  ) => {
    if (!currentUser) return;
    const profilePath = `users/${currentUser.uid}`;
    const cleanName = (displayName.trim() || 'Usuario').slice(0, 60);
    const boundedBudget = Math.min(1_000_000_000, Math.max(1, Math.round(monthlyBudget)));

    try {
      await setDoc(doc(db, 'users', currentUser.uid), {
        uid: currentUser.uid,
        displayName: cleanName,
        monthlyBudget: boundedBudget,
        budgetConfigured: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setUserName(cleanName);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, profilePath);
      } catch (wrapped) {
        setFatalError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
      throw error;
    }
  };

  const handleCommitUserName = async (nextName: string) => {
    if (!currentUser || !userProfile?.budgetConfigured) return;
    const cleanName = (nextName.trim() || 'Usuario').slice(0, 60);
    setUserName(cleanName);
    if (cleanName === userProfile.displayName) return;

    const profilePath = `users/${currentUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), {
        displayName: cleanName,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.UPDATE, profilePath);
      } catch (wrapped) {
        setFatalError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
    }
  };

  const persistMovement = async (
    type: 'expense' | 'income',
    draft: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ): Promise<MovementItem | null> => {
    if (!currentUser) return null;

    const nextOrder =
      movements.reduce((max, item) => Math.max(max, item.createdOrder ?? 0), 0) +
      1;

    const colRef = collection(db, 'users', currentUser.uid, 'movements');
    const newDocRef = doc(colRef);
    const movementPath = `users/${currentUser.uid}/movements/${newDocRef.id}`;

    const cleanDescription = draft.description.trim().slice(0, 120) || 'Movimiento';
    const cleanDateLabel = draft.dateLabel.trim().slice(0, 32) || draft.isoDate;
    const cleanIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(draft.isoDate)
      ? draft.isoDate
      : CURRENT_ISO_DATE;
    const cleanDay = Math.min(31, Math.max(1, Math.round(draft.day)));
    const cleanAmount = Math.min(500_000_000, Math.max(1, Math.round(draft.amount)));
    const cleanNotes = draft.notes?.trim().slice(0, 300);

    const firestorePayload: Record<string, unknown> = {
      uid: currentUser.uid,
      type,
      day: cleanDay,
      isoDate: cleanIsoDate,
      dateLabel: cleanDateLabel,
      description: cleanDescription,
      category: draft.category,
      amount: cleanAmount,
      createdOrder: nextOrder,
      createdAt: serverTimestamp(),
    };

    if (draft.paymentMethod) {
      firestorePayload.paymentMethod = draft.paymentMethod;
    }
    if (cleanNotes) {
      firestorePayload.notes = cleanNotes;
    }

    try {
      await setDoc(newDocRef, firestorePayload);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.CREATE, movementPath);
      } catch (wrapped) {
        setFatalError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped))
        );
      }
      return null;
    }

    return {
      ...draft,
      id: newDocRef.id,
      type,
      day: cleanDay,
      isoDate: cleanIsoDate,
      dateLabel: cleanDateLabel,
      description: cleanDescription,
      amount: cleanAmount,
      ...(cleanNotes ? { notes: cleanNotes } : {}),
      createdOrder: nextOrder,
    };
  };

  if (!authReady) {
    return (
      <div className="min-h-screen w-full bg-[#09061a] text-slate-200 flex items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-4 text-xs font-medium">
          Cargando sesión...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <AuthScreen />;
  }

  if (!profileLoaded) {
    return (
      <div className="min-h-screen w-full bg-[#09061a] text-slate-200 flex items-center justify-center p-6">
        <div className="glass-card rounded-2xl px-6 py-4 text-xs font-medium">
          Cargando tu presupuesto...
        </div>
      </div>
    );
  }

  if (!userProfile || !userProfile.budgetConfigured || userProfile.monthlyBudget <= 0) {
    return (
      <OnboardingBudgetModal
        initialName={deriveInitialName(currentUser)}
        userEmail={currentUser.email}
        onSaveBudget={handleSaveInitialBudget}
        onSignOut={() => void handleSignOut()}
      />
    );
  }

  const baseMonthlyBudget = userProfile.monthlyBudget;
  const hasExpenses = movements.some((m) => m.type === 'expense');

  const selectedMovement = selectedMovementId
    ? movements.find((m) => m.id === selectedMovementId) ?? null
    : null;

  const handleNavigate = (screen: ScreenName) => {
    if (screen === 'detalle' && activeScreen !== 'detalle') {
      setPreviousScreen(
        activeScreen === 'registrar' || activeScreen === 'registrar-ingreso'
          ? 'dashboard'
          : activeScreen
      );
    }
    setActiveScreen(screen);
  };

  const handleOpenDetail = (movement: MovementItem, fromScreen: ScreenName) => {
    setSelectedMovementId(movement.id);
    setPreviousScreen(fromScreen);
    setActiveScreen('detalle');
  };

  const handleSaveExpense = async (
    draft: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => {
    const created = await persistMovement('expense', draft);
    if (!created) return;

    setSelectedDay(created.day);
    setSelectedCategory(null);
    setSearchQuery('');
    setSavedNotice(
      `Gasto registrado en el resumen del mes: ${created.description} (${formatCOP(
        created.amount
      )})`
    );
    setActiveScreen('dashboard');
  };

  const handleSaveExpenseFromAssistant = async (
    draft: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => {
    const created = await persistMovement('expense', draft);
    if (!created) return;

    setSelectedDay(created.day);
    setSelectedCategory(null);
    setSearchQuery('');
    setSavedNotice(
      `Gasto registrado por el asistente: ${created.description} (${formatCOP(
        created.amount
      )})`
    );
  };

  const handleSaveIncome = async (
    draft: Omit<MovementItem, 'id' | 'createdOrder' | 'type'>
  ) => {
    const created = await persistMovement('income', draft);
    if (!created) return;

    setSelectedMovementId(created.id);
    setSelectedCategory(null);
    setSearchQuery('');
    setSavedNotice(
      `✅ Ingreso registrado correctamente: ${created.description} (+${formatCOP(
        created.amount
      )})`
    );
    setActiveScreen('dashboard');
  };

  const handleResetFilters = () => {
    setSelectedCategory(null);
    setSearchQuery('');
    setSelectedDay(CURRENT_DAY_OF_MONTH);
  };

  const stepDay = (delta: number) => {
    setSelectedDay((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > CURRENT_DAY_OF_MONTH) return CURRENT_DAY_OF_MONTH;
      return next;
    });
  };

  const hasActiveFilters =
    selectedCategory !== null ||
    searchQuery.trim().length > 0 ||
    selectedDay !== CURRENT_DAY_OF_MONTH;

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#09061a] text-slate-50 flex items-center justify-center p-3 sm:p-5 lg:p-7">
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

      {/* Main Outer Glass Frame */}
      <div className="relative z-10 w-full max-w-[1380px] glass-shell rounded-3xl p-4 sm:p-5 lg:p-6 flex flex-col lg:flex-row gap-5">
        {/* Left Floating Glass Sidebar */}
        <Sidebar
          activeScreen={activeScreen}
          onNavigate={handleNavigate}
          movements={movements}
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onResetFilters={handleResetFilters}
          hasActiveFilters={hasActiveFilters}
          userName={userName}
          userEmail={currentUser.email}
          onSignOut={() => void handleSignOut()}
        />

        {/* Right Main Viewport */}
        <div className="flex-1 min-w-0 flex flex-col gap-5">
          {/* Top Bar inside Glass Shell — Balanced Search, Stepper & Period Context */}
          <header className="flex flex-wrap items-center justify-between gap-3 px-1 pb-1 border-b border-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-slate-300 absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar movimiento..."
                  aria-label="Buscar movimiento o categoría"
                  className="w-44 sm:w-56 pl-9 pr-3 py-1.5 rounded-full glass-subtile text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-[#5B3DF5]"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Restablecer filtros"
                  aria-label="Restablecer filtros"
                  className="w-8 h-8 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepDay(-1)}
                  title="Día anterior"
                  aria-label="Día anterior"
                  className="w-8 h-8 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => stepDay(1)}
                  title="Día siguiente"
                  aria-label="Día siguiente"
                  className="w-8 h-8 rounded-full glass-subtile flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 whitespace-nowrap">
              <h1 className="font-display font-semibold text-white">
                Mi Presupuesto Mensual
              </h1>
              <span className="text-slate-600" aria-hidden="true">
                /
              </span>
              <div>
                <span className="text-slate-400">Periodo:</span>{' '}
                <span className="font-semibold text-white">{MONTH_NAME}</span>
                <span className="mx-1.5 text-slate-500" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-slate-200 tabular-nums">
                  Día {selectedDay} de {TOTAL_DAYS_IN_MONTH}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsAssistantOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-md shadow-[#5B3DF5]/35 transition-all cursor-pointer whitespace-nowrap"
              >
                <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Asistente</span>
              </button>
            </div>
          </header>

          {/* Session Confirmation Banner */}
          {savedNotice && activeScreen === 'dashboard' && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              role="status"
              className="glass-strip-mint rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <CheckCircle2
                  className="w-4 h-4 text-emerald-300 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-emerald-100 truncate">{savedNotice}</span>
              </div>
              <button
                type="button"
                onClick={() => setSavedNotice(null)}
                aria-label="Cerrar aviso"
                className="text-emerald-200 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.div>
          )}

          {/* Smooth Screen Transitions */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeScreen}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeScreen === 'dashboard' && (
                <main>
                  {/* Top Row: 3 Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
                    <div className="flex [&>section]:flex-1">
                      <FinancialSummary
                        movements={movements}
                        baseMonthlyBudget={baseMonthlyBudget}
                        onInspectProgress={() =>
                          setChartMode((m) =>
                            m === 'daily' ? 'cumulative' : 'daily'
                          )
                        }
                      />
                    </div>

                    <div className="flex [&>section]:flex-1">
                      <CategoryDonutCard
                        movements={movements}
                        selectedCategory={selectedCategory}
                        onSelectCategory={setSelectedCategory}
                      />
                    </div>

                    <div className="flex [&>section]:flex-1 md:col-span-2 xl:col-span-1">
                      <BudgetProgressCard
                        movements={movements}
                        baseMonthlyBudget={baseMonthlyBudget}
                        onToggleChartMode={() =>
                          setChartMode((m) =>
                            m === 'daily' ? 'cumulative' : 'daily'
                          )
                        }
                      />
                    </div>
                  </div>

                  {/* Quick Actions Container or Empty Dashboard Callout */}
                  {!hasExpenses ? (
                    <div className="mt-6 sm:mt-7">
                      <section
                        aria-labelledby="dashboard-vacio-heading"
                        className="glass-card rounded-2xl px-6 py-10 sm:py-12 flex flex-col items-center justify-center text-center"
                      >
                        <div
                          className="w-12 h-12 rounded-2xl glass-subtile flex items-center justify-center text-violet-300 mb-4"
                          aria-hidden="true"
                        >
                          <PlusCircle className="w-5 h-5" />
                        </div>

                        <h2
                          id="dashboard-vacio-heading"
                          className="font-display text-lg sm:text-xl font-semibold text-white"
                        >
                          Aún no hay gastos este mes
                        </h2>
                        <p className="text-sm text-slate-300 mt-1.5 max-w-md">
                          Registra el primero y empieza a ver en qué se va la plata
                        </p>

                        <div className="mt-6 flex flex-col sm:flex-row items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleNavigate('registrar')}
                            className="h-11 inline-flex items-center justify-center gap-2 px-6 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all duration-150 cursor-pointer whitespace-nowrap"
                          >
                            <PlusCircle
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Registrar tu primer gasto</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleNavigate('registrar-ingreso')}
                            className="h-11 inline-flex items-center justify-center gap-2 px-5 rounded-xl text-xs font-semibold text-emerald-200 glass-strip-mint hover:brightness-110 shadow-md shadow-emerald-950/30 transition-all duration-150 cursor-pointer whitespace-nowrap"
                          >
                            <TrendingUp
                              className="w-4 h-4 shrink-0"
                              aria-hidden="true"
                            />
                            <span>Registrar ingreso</span>
                          </button>
                        </div>
                      </section>
                    </div>
                  ) : (
                    <>
                      {/* Quick Actions Container centered below the 3 summary cards (24px–28px spacing) */}
                      <div className="my-6 sm:my-7 flex justify-center">
                        <section
                          aria-labelledby="acciones-rapidas-heading"
                          className="glass-card rounded-2xl px-5 py-4 sm:px-7 sm:py-4 w-full sm:w-auto flex flex-col items-center gap-3"
                        >
                          <h2
                            id="acciones-rapidas-heading"
                            className="text-xs font-medium text-slate-300 tracking-wide text-center"
                          >
                            Acciones rápidas
                          </h2>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full sm:w-[440px]">
                            <button
                              type="button"
                              onClick={() => handleNavigate('registrar-ingreso')}
                              className="h-11 w-full inline-flex items-center justify-center gap-2 px-5 rounded-xl text-xs font-semibold text-emerald-200 glass-strip-mint hover:brightness-110 shadow-md shadow-emerald-950/30 transition-all duration-150 cursor-pointer whitespace-nowrap"
                            >
                              <TrendingUp
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Registrar ingreso</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleNavigate('registrar')}
                              className="h-11 w-full inline-flex items-center justify-center gap-2 px-5 rounded-xl text-xs font-semibold text-white bg-[#5B3DF5] hover:bg-[#6d52ff] shadow-lg shadow-[#5B3DF5]/35 transition-all duration-150 cursor-pointer whitespace-nowrap"
                            >
                              <PlusCircle
                                className="w-4 h-4 shrink-0"
                                aria-hidden="true"
                              />
                              <span>Registrar gasto</span>
                            </button>
                          </div>
                        </section>
                      </div>

                      {/* Bottom Row: 3 Detail & Analytics Cards */}
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
                        <div className="flex [&>section]:flex-1">
                          <MonthlyMetricsCard
                            movements={movements}
                            baseMonthlyBudget={baseMonthlyBudget}
                            onFocusToday={() =>
                              setSelectedDay(CURRENT_DAY_OF_MONTH)
                            }
                          />
                        </div>

                        <div className="flex [&>section]:flex-1">
                          <DailyExpenseChart
                            movements={movements}
                            baseMonthlyBudget={baseMonthlyBudget}
                            selectedDay={selectedDay}
                            onSelectDay={setSelectedDay}
                            selectedCategory={selectedCategory}
                            chartMode={chartMode}
                            onChangeChartMode={setChartMode}
                          />
                        </div>

                        <div className="flex [&>section]:flex-1 md:col-span-2 xl:col-span-1">
                          <RecentTransactions
                            movements={movements}
                            selectedDay={selectedDay}
                            onOpenDetail={(movement) =>
                              handleOpenDetail(movement, 'dashboard')
                            }
                            onOpenAllMovements={() =>
                              handleNavigate('movimientos')
                            }
                            selectedCategory={selectedCategory}
                            searchQuery={searchQuery}
                            onResetFilters={handleResetFilters}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </main>
              )}

              {activeScreen === 'movimientos' && (
                <main>
                  <MovimientosView
                    movements={movements}
                    selectedCategory={selectedCategory}
                    searchQuery={searchQuery}
                    onSelectMovement={(movement) =>
                      handleOpenDetail(movement, 'movimientos')
                    }
                    onBackToDashboard={() => handleNavigate('dashboard')}
                    onOpenRegistrarGasto={() => handleNavigate('registrar')}
                    onOpenRegistrarIngreso={() =>
                      handleNavigate('registrar-ingreso')
                    }
                    onResetFilters={handleResetFilters}
                  />
                </main>
              )}

              {activeScreen === 'detalle' && (
                <main>
                  <DetalleGastoView
                    movement={selectedMovement}
                    movements={movements}
                    baseMonthlyBudget={baseMonthlyBudget}
                    onBack={() => handleNavigate(previousScreen)}
                  />
                </main>
              )}

              {activeScreen === 'registrar' && (
                <main>
                  <RegistrarGastoView
                    movements={movements}
                    baseMonthlyBudget={baseMonthlyBudget}
                    onSaveExpense={(draft) => void handleSaveExpense(draft)}
                    onCancel={() => handleNavigate('dashboard')}
                  />
                </main>
              )}

              {activeScreen === 'registrar-ingreso' && (
                <main>
                  <RegistrarIngresoView
                    movements={movements}
                    baseMonthlyBudget={baseMonthlyBudget}
                    onSaveIncome={(draft) => void handleSaveIncome(draft)}
                    onCancel={() => handleNavigate('dashboard')}
                  />
                </main>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Natural-Language Budget Assistant Drawer */}
      <AssistantDrawer
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        userName={userName}
        onChangeUserName={setUserName}
        onCommitUserName={(name) => void handleCommitUserName(name)}
        baseMonthlyBudget={baseMonthlyBudget}
        movements={movements}
        messages={assistantMessages}
        onAddMessage={(msg) =>
          setAssistantMessages((prev) => [...prev, msg])
        }
        onRegisterExpense={(draft) =>
          void handleSaveExpenseFromAssistant(draft)
        }
      />
    </div>
  );
}
