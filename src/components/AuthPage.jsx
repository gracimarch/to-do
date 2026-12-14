import React, { useState } from 'react';
import {
  BookOpen,
  Check,
  ChartBar,
  Cloud,
  MailCheck,
  TriangleAlert,
} from '@animateicons/react/lucide';
import { useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import '../styles/auth.css';

const ERROR_MESSAGES = {
  es: {
    'auth/user-not-found': 'No se encontró una cuenta con ese email.',
    'auth/wrong-password': 'Contraseña incorrecta.',
    'auth/invalid-credential': 'Email o contraseña incorrectos.',
    'auth/email-already-in-use': 'Ya existe una cuenta con ese email.',
    'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
    'auth/invalid-email': 'El email ingresado no es válido.',
    'auth/too-many-requests':
      'Demasiados intentos. Esperá unos minutos e intentá de nuevo.',
    'auth/network-request-failed': 'Error de red. Verificá tu conexión.',
    'auth/popup-closed-by-user':
      'Se cerró la ventana de Google antes de completar.',
    'auth/popup-blocked':
      'El navegador bloqueó la ventana emergente de Google. Permitila e intentá de nuevo.',
    'auth/operation-not-allowed':
      'Este método de inicio de sesión no está habilitado en Firebase.',
    'auth/account-exists-with-different-credential':
      'Ya existe una cuenta con ese email usando otro método.',
  },
  en: {
    'auth/user-not-found': 'No account found with that email.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/email-already-in-use': 'An account with that email already exists.',
    'auth/weak-password': 'Password must be at least 6 characters.',
    'auth/invalid-email': 'The entered email is not valid.',
    'auth/too-many-requests':
      'Too many attempts. Please wait a few minutes and try again.',
    'auth/network-request-failed': 'Network error. Check your connection.',
    'auth/popup-closed-by-user':
      'Google sign-in popup was closed before completing.',
    'auth/popup-blocked':
      'Browser blocked the Google popup. Please allow popups and try again.',
    'auth/operation-not-allowed':
      'This sign-in method is not enabled in Firebase.',
    'auth/account-exists-with-different-credential':
      'An account already exists with this email using another sign-in method.',
  },
};

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.08.73-2.46 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.14 7.21 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.03 14.02A7.18 7.18 0 0 1 4.65 12c0-.7.13-1.38.38-2.02V6.84H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.16l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.5-3.5C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.86 1.04 6.84l3.99 3.14c.98-2.94 3.73-5.23 6.97-5.23Z"
      />
    </svg>
  );
}

export default function AuthPage() {
  const {
    user,
    needsVerification,
    login,
    loginWithGoogle,
    register,
    resendVerificationEmail,
    checkEmailVerified,
    logout,
  } = useAuth();
  const { t, lang } = useI18n();

  const [isLoginMode, setIsLoginMode] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const errorMap = ERROR_MESSAGES[lang] || ERROR_MESSAGES.es;

  const toggleMode = () => {
    setIsLoginMode((prev) => !prev);
    setError('');
    setInfoMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');

    if (!isLoginMode && password !== confirmPassword) {
      setError(t('passwordsMismatch'));
      return;
    }

    setSubmitting(true);
    try {
      if (isLoginMode) {
        await login(email.trim(), password);
      } else {
        await register(name, email.trim(), password);
      }
    } catch (err) {
      setError(
        errorMap[err.code] ||
          (lang === 'en'
            ? 'An error occurred. Please try again.'
            : 'Ocurrió un error. Intentá de nuevo.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfoMessage('');
    setGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      console.error('Google auth error:', err);
      setError(
        errorMap[err.code] ||
          (lang === 'en'
            ? 'Could not continue with Google.'
            : 'No se pudo continuar con Google. Verificá que esté habilitado en Firebase.')
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      await resendVerificationEmail();
      setInfoMessage(t('verifyResent'));
    } catch (err) {
      setError(
        errorMap[err.code] ||
          (lang === 'en'
            ? 'Could not resend the email. Please wait a moment.'
            : 'No se pudo reenviar el correo. Esperá un momento e intentá de nuevo.')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckVerified = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      const ok = await checkEmailVerified();
      if (!ok) {
        setError(t('verifyNotYet'));
      }
    } catch {
      setError(
        lang === 'en'
          ? 'Could not verify status. Please try again.'
          : 'No pudimos verificar el estado. Intentá de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-editorial-panel">
        <div className="auth-brand">
          <span className="brand-mark">
            <BookOpen size={17} />
          </span>
          <span className="brand-name">{t('appName')}</span>
        </div>

        <div className="auth-editorial-body">
          <p className="auth-kicker">{t('authKicker')}</p>
          <h1 className="auth-headline">
            {t('authHeadlinePrefix')} <em>{t('authHeadlineEm')}</em>{' '}
            {t('authHeadlineSuffix')}
          </h1>
          <p className="auth-lead">{t('authLead')}</p>

          <div className="auth-pillars">
            <div className="auth-pillar">
              <Check size={17} className="auth-pillar-icon" />
              <span>{t('authPillar1')}</span>
            </div>
            <div className="auth-pillar">
              <ChartBar size={17} className="auth-pillar-icon" />
              <span>{t('authPillar2')}</span>
            </div>
            <div className="auth-pillar">
              <Cloud size={17} className="auth-pillar-icon" />
              <span>{t('authPillar3')}</span>
            </div>
          </div>
        </div>

        <p className="auth-footnote">{t('authFootnote')}</p>
      </aside>

      <main className="auth-form-panel">
        <div className="auth-form-box">
          <div className="auth-mobile-brand">
            <span className="brand-mark">
              <BookOpen size={17} />
            </span>
            <span className="brand-name">{t('appName')}</span>
          </div>

          {user && needsVerification ? (
            <div className="verify-box">
              <div className="verify-icon">
                <MailCheck size={28} />
              </div>
              <h2 className="auth-title">{t('verifyTitle')}</h2>
              <p className="auth-subtitle" style={{ marginTop: '8px' }}>
                {t('verifySubtitle', { email: user.email })}
              </p>
              <p className="verify-hint">{t('verifyHint')}</p>

              {error && (
                <div className="auth-error" role="alert">
                  <TriangleAlert size={16} />
                  <span>{error}</span>
                </div>
              )}

              {infoMessage && (
                <div className="auth-info" role="status">
                  <Check size={16} />
                  <span>{infoMessage}</span>
                </div>
              )}

              <div className="form-stack" style={{ marginTop: '20px' }}>
                <button
                  type="button"
                  className="btn-primary auth-submit"
                  onClick={handleCheckVerified}
                  disabled={submitting}
                >
                  {submitting ? t('checking') : t('iveVerified')}
                </button>

                <button
                  type="button"
                  className="btn-secondary auth-submit"
                  onClick={handleResend}
                  disabled={submitting}
                >
                  {t('resendVerification')}
                </button>

                <button
                  type="button"
                  className="auth-toggle-btn"
                  style={{ marginTop: '8px' }}
                  onClick={logout}
                >
                  {t('useAnotherAccount')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="auth-form-header">
                <h2 className="auth-title">
                  {isLoginMode ? t('loginTitle') : t('registerTitle')}
                </h2>
                <p className="auth-subtitle">
                  {isLoginMode ? t('loginSubtitle') : t('registerSubtitle')}
                </p>
              </div>

              <button
                type="button"
                className="btn-google"
                onClick={handleGoogle}
                disabled={googleLoading || submitting}
              >
                <GoogleMark />
                <span>
                  {googleLoading ? t('connecting') : t('continueWithGoogle')}
                </span>
              </button>

              <div className="auth-divider">
                <span>{t('orWithEmail')}</span>
              </div>

              <form className="form-stack" onSubmit={handleSubmit}>
                {!isLoginMode && (
                  <div className="form-field">
                    <label htmlFor="auth-name" className="form-label">
                      {t('nameLabel')}
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      className="form-input"
                      placeholder={t('namePlaceholder')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      autoComplete="given-name"
                    />
                  </div>
                )}

                <div className="form-field">
                  <label htmlFor="auth-email" className="form-label">
                    {t('emailLabel')}
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    className="form-input"
                    placeholder="you@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="auth-password" className="form-label">
                    {t('passwordInputLabel')}
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    className="form-input"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete={
                      isLoginMode ? 'current-password' : 'new-password'
                    }
                  />
                </div>

                {!isLoginMode && (
                  <div className="form-field">
                    <label
                      htmlFor="auth-confirm-password"
                      className="form-label"
                    >
                      {t('confirmPasswordLabel')}
                    </label>
                    <input
                      id="auth-confirm-password"
                      type="password"
                      className="form-input"
                      placeholder="••••••••"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      autoComplete="new-password"
                    />
                  </div>
                )}

                {error && (
                  <div className="auth-error" role="alert">
                    <TriangleAlert size={16} />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-primary auth-submit"
                  disabled={submitting || googleLoading}
                >
                  {submitting
                    ? t('loading')
                    : isLoginMode
                      ? t('loginTitle')
                      : t('registerTitle')}
                </button>
              </form>

              <div className="auth-toggle">
                <span>
                  {isLoginMode ? t('noAccount') : t('hasAccount')}
                </span>
                <button
                  type="button"
                  className="auth-toggle-btn"
                  onClick={toggleMode}
                >
                  {isLoginMode ? t('createAccount') : t('loginTitle')}
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
