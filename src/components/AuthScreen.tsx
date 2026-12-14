import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import {
  formatFirebaseAuthError,
  registerWithEmail,
  resendVerificationEmail,
  sendPasswordReset,
  signInWithApple,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from '../firebase';

interface AuthScreenProps {
  pendingVerificationUser?: User | null;
  onVerificationReloaded?: () => Promise<void>;
}

export function AuthScreen({
  pendingVerificationUser,
  onVerificationReloaded,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loadingProvider, setLoadingProvider] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogle = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoadingProvider('google');
    try {
      await signInWithGoogle();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleApple = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    setLoadingProvider('apple');
    try {
      await signInWithApple();
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim()) {
      setErrorMsg('Introduce un correo electrónico válido.');
      return;
    }

    setLoadingProvider('email');
    try {
      if (mode === 'reset') {
        await sendPasswordReset(email);
        setInfoMsg('Te hemos enviado un enlace para restablecer tu contraseña.');
        setMode('login');
      } else if (mode === 'register') {
        if (!name.trim()) {
          setErrorMsg('Introduce tu nombre para mostrarte en el hogar.');
          setLoadingProvider(null);
          return;
        }
        await registerWithEmail(name, email, password);
        setInfoMsg(
          'Cuenta creada. Revisa tu bandeja de entrada para verificar tu correo electrónico.'
        );
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setLoadingProvider(null);
    }
  };

  if (pendingVerificationUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 space-y-6">
          <div className="space-y-2">
            <span className="text-lg font-bold tracking-tight text-slate-900 font-display">
              Click&amp;Clean
            </span>
            <h1 className="text-xl font-semibold text-slate-900 font-display">
              Verifica tu correo electrónico
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hemos enviado un enlace de verificación a{' '}
              <span className="font-medium text-slate-900">
                {pendingVerificationUser.email}
              </span>
              . Confírmalo para proteger y sincronizar los datos de tu hogar.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={loadingProvider !== null}
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                setLoadingProvider('verify-reload');
                try {
                  if (onVerificationReloaded) await onVerificationReloaded();
                } catch (err) {
                  setErrorMsg(formatFirebaseAuthError(err));
                } finally {
                  setLoadingProvider(null);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {loadingProvider === 'verify-reload' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4" />
              )}
              Ya he verificado mi correo
            </button>

            <button
              type="button"
              disabled={loadingProvider !== null}
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                setLoadingProvider('resend');
                try {
                  await resendVerificationEmail();
                  setInfoMsg('Correo de verificación reenviado.');
                } catch (err) {
                  setErrorMsg(formatFirebaseAuthError(err));
                } finally {
                  setLoadingProvider(null);
                }
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <MailCheck className="w-4 h-4" />
              Reenviar enlace de verificación
            </button>

            <button
              type="button"
              onClick={() => void signOutUser()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Cambiar de cuenta
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left column: Value proposition */}
        <div className="lg:col-span-5 bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <span className="text-xl font-bold tracking-tight font-display">
              Click&amp;Clean
            </span>
            <div className="space-y-3">
              <h1 className="text-2xl sm:text-3xl font-semibold font-display leading-tight text-balance">
                Organiza tu casa sin discusiones y desde cualquier dispositivo
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Reparte tareas de forma equitativa, rota turnos semanales, comparte la lista de la compra y controla las facturas en equipo.
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-6 text-xs text-slate-300">
            <p>Sincronización en tiempo real entre convivientes</p>
            <p>Código de invitación privado para tu piso, pareja o familia</p>
            <p>Acceso rápido con Google / Gmail, Apple o correo</p>
          </div>
        </div>

        {/* Right column: Sign-in options */}
        <div className="lg:col-span-7 p-8 sm:p-10 space-y-6">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 font-display">
              {mode === 'login'
                ? 'Inicia sesión en tu hogar'
                : mode === 'register'
                ? 'Crea tu cuenta en Click&Clean'
                : 'Recuperar contraseña'}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Elige tu proveedor para acceder o sincronizar tu casa compartida.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-start gap-2.5 text-xs text-emerald-700 leading-relaxed"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {/* OAuth Providers: Google/Gmail & Apple */}
          <div className="space-y-3">
            <button
              type="button"
              disabled={loadingProvider !== null}
              onClick={handleGoogle}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-60"
            >
              {loadingProvider === 'google' ? (
                <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
              )}
              <span>Continuar con Google / Gmail</span>
            </button>

            <button
              type="button"
              disabled={loadingProvider !== null}
              onClick={handleApple}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors disabled:opacity-60"
            >
              {loadingProvider === 'apple' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4 shrink-0 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                </svg>
              )}
              <span>Continuar con Apple</span>
            </button>
          </div>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink-0 mx-3 text-xs text-slate-400">
              o con correo electrónico
            </span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          {/* Email / Password Form */}
          <form onSubmit={handleEmailSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-slate-700 mb-1">
                  Tu nombre
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ej. Sofía"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-slate-700 mb-1">
                Correo electrónico
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="block text-xs font-medium text-slate-700">
                    Contraseña
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null);
                        setInfoMsg(null);
                        setMode('reset');
                      }}
                      className="text-xs text-blue-600 hover:text-blue-700"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loadingProvider !== null}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-60"
            >
              {loadingProvider === 'email' && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login'
                ? 'Entrar con correo'
                : mode === 'register'
                ? 'Crear cuenta'
                : 'Enviar enlace de recuperación'}
            </button>
          </form>

          <div className="text-xs text-slate-500 text-center pt-1">
            {mode === 'login' ? (
              <>
                ¿Primera vez aquí?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setMode('register');
                  }}
                  className="font-medium text-blue-600 hover:text-blue-700"
                >
                  Crear cuenta con correo
                </button>
              </>
            ) : (
              <>
                ¿Ya tienes cuenta?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    setMode('login');
                  }}
                  className="font-medium text-blue-600 hover:text-blue-700"
                >
                  Iniciar sesión
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
