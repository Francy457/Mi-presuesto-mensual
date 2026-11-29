import { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

type AuthMode = 'login' | 'register';

function mapAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: string }).code ?? '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.';
    case 'auth/email-already-in-use':
      return 'Ya existe una cuenta registrada con este correo. Inicia sesión para continuar.';
    case 'auth/weak-password':
      return 'La contraseña debe tener al menos 6 caracteres.';
    case 'auth/invalid-email':
      return 'Por favor ingresa un correo electrónico válido.';
    case 'auth/popup-closed-by-user':
      return 'Cerraste la ventana de Google antes de completar el inicio de sesión.';
    case 'auth/popup-blocked':
      return 'El navegador bloqueó la ventana emergente de Google. Permite ventanas emergentes e intenta de nuevo.';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con correo y contraseña aún no está habilitado en Firebase Console (Authentication → Sign-in method).';
    case 'auth/too-many-requests':
      return 'Demasiados intentos seguidos. Espera un momento antes de volver a intentarlo.';
    default:
      return err instanceof Error && err.message
        ? err.message
        : 'No fue posible iniciar sesión. Inténtalo de nuevo.';
  }
}

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);

  const handleModeChange = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isGoogleLoading) return;

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setErrorMessage('Por favor ingresa un correo electrónico válido.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (mode === 'register') {
      if (password !== confirmPassword) {
        setErrorMessage('Las contraseñas no coinciden.');
        return;
      }
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else {
        const cred = await createUserWithEmailAndPassword(
          auth,
          cleanEmail,
          password
        );
        const cleanName = displayName.trim();
        if (cleanName) {
          await updateProfile(cred.user, {
            displayName: cleanName.slice(0, 60),
          });
        }
      }
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (isSubmitting || isGoogleLoading) return;
    setErrorMessage(null);
    setIsGoogleLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setIsGoogleLoading(false);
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

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-[440px] glass-shell rounded-3xl p-6 sm:p-8"
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3.5 mb-6">
          <div
            className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#5B3DF5] via-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-[#5B3DF5]/35 shrink-0"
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
          <div>
            <h1 className="font-display text-lg font-bold text-white leading-tight">
              Mi Presupuesto Mensual
            </h1>
            <p className="text-xs text-slate-300 mt-0.5">
              Tu control financiero personal en COP
            </p>
          </div>
        </div>

        {/* Mode Switcher */}
        <div
          role="tablist"
          aria-label="Opciones de acceso"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl glass-subtile mb-5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => handleModeChange('login')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'login'
                ? 'bg-[#5B3DF5] text-white shadow-md shadow-[#5B3DF5]/35'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            onClick={() => handleModeChange('register')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              mode === 'register'
                ? 'bg-[#5B3DF5] text-white shadow-md shadow-[#5B3DF5]/35'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {/* Quick Google Sign-In */}
        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={isSubmitting || isGoogleLoading}
          className="w-full h-11 rounded-xl glass-subtile hover:bg-white/10 border border-white/15 flex items-center justify-center gap-2.5 text-xs font-semibold text-white transition-all cursor-pointer disabled:opacity-60"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.4c-.2 1.2-.9 2.3-2 3l3.2 2.5c1.9-1.7 3-4.3 3-7.4 0-.7-.1-1.4-.2-2H12z"
            />
            <path
              fill="#34A853"
              d="M12 21.6c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.2H3.1v2.6C4.7 19.3 8.1 21.6 12 21.6z"
            />
            <path
              fill="#FBBC05"
              d="M6.4 13.4c-.2-.6-.3-1.2-.3-1.9s.1-1.3.3-1.9V7H3.1C2.4 8.4 2 9.9 2 11.5s.4 3.1 1.1 4.5l3.3-2.6z"
            />
            <path
              fill="#4285F4"
              d="M12 5.4c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.4 14.7 1.4 12 1.4 8.1 1.4 4.7 3.7 3.1 7l3.3 2.6c.8-2.4 3-4.2 5.6-4.2z"
            />
          </svg>
          <span>
            {isGoogleLoading ? 'Conectando con Google...' : 'Entrar rápido con Google'}
          </span>
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/10" />
          <span className="text-[11px] text-slate-400">o usa tu correo</span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        {/* Email & Password Form */}
        <form onSubmit={(e) => void handleEmailAuth(e)} noValidate className="space-y-3.5">
          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-slate-200 mb-1.5"
              >
                Nombre (opcional)
              </label>
              <div className="relative">
                <User
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-name"
                  type="text"
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ej: Natalia"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-subtile text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
                />
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              Correo electrónico
            </label>
            <div className="relative">
              <Mail
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="tu@correo.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-subtile text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-200 mb-1.5"
            >
              Contraseña
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="auth-password"
                type="password"
                autoComplete={
                  mode === 'login' ? 'current-password' : 'new-password'
                }
                required
                minLength={6}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="Mínimo 6 caracteres"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-subtile text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label
                htmlFor="auth-confirm-password"
                className="block text-xs font-medium text-slate-200 mb-1.5"
              >
                Confirmar contraseña
              </label>
              <div className="relative">
                <Lock
                  className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  id="auth-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Repite tu contraseña"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-subtile text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-[#5B3DF5]"
                />
              </div>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || isGoogleLoading}
            className="w-full h-11 mt-1 rounded-xl bg-[#5B3DF5] hover:bg-[#6d52ff] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-lg shadow-[#5B3DF5]/35 transition-all cursor-pointer disabled:opacity-60"
          >
            {mode === 'login' ? (
              <>
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting ? 'Ingresando...' : 'Iniciar sesión'}
                </span>
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {isSubmitting ? 'Creando cuenta...' : 'Crear cuenta y empezar'}
                </span>
              </>
            )}
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
          <span>
            Cada cuenta guarda su propio presupuesto y movimientos de forma privada.
          </span>
        </div>
      </motion.div>
    </div>
  );
}
