import React, { useEffect, useState } from 'react';
import {
  Check,
  KeyRound,
  Moon,
  Palette,
  Sun,
  Trash2,
  TriangleAlert,
  User,
  X,
} from '@animateicons/react/lucide';
import { THEMES } from '../constants/editorial';
import { applyThemeClass, useAuth } from '../contexts/AuthContext';
import { useI18n } from '../contexts/I18nContext';
import { useToast } from '../contexts/ToastContext';

function GoogleSmallIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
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

const ACCOUNT_ERRORS = {
  es: {
    'auth/credential-already-in-use':
      'Esa cuenta de Google ya está asociada a otro usuario.',
    'auth/provider-already-linked': 'Tu cuenta ya está conectada con Google.',
    'auth/popup-closed-by-user':
      'Cerraste la ventana de Google antes de finalizar.',
    'auth/popup-blocked':
      'El navegador bloqueó la ventana emergente. Permitila e intentá de nuevo.',
    'auth/requires-recent-login':
      'Por seguridad, cerrá sesión y volvé a ingresar antes de hacer este cambio.',
    'auth/operation-not-allowed':
      'El proveedor de Google no está habilitado en Firebase Console.',
  },
  en: {
    'auth/credential-already-in-use':
      'That Google account is already linked to another user.',
    'auth/provider-already-linked':
      'Your account is already connected with Google.',
    'auth/popup-closed-by-user':
      'You closed the Google popup before completing.',
    'auth/popup-blocked':
      'Browser blocked the popup. Allow popups and try again.',
    'auth/requires-recent-login':
      'For security, sign out and sign back in before making this change.',
    'auth/operation-not-allowed':
      'Google provider is not enabled in Firebase Console.',
  },
};

export default function PreferencesModal({
  isOpen,
  profile,
  onClose,
  onSave,
  onPreviewLayout,
}) {
  const {
    linkedProviders,
    linkGoogleAccount,
    unlinkGoogleAccount,
    sendPasswordReset,
    deleteAccount,
  } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState('visual');
  const [nombre, setNombre] = useState(profile.nombre || '');
  const [inicioSemana, setInicioSemana] = useState(
    profile.inicioSemana || 'sunday'
  );
  const [tema, setTema] = useState(profile.tema || 'theme-blue');
  const [modoTema, setModoTema] = useState(profile.modoTema || 'light');
  const [layout, setLayout] = useState(profile.layout || 'bento');
  const [idioma, setIdioma] = useState(profile.idioma || lang || 'es');
  const [saving, setSaving] = useState(false);

  const [accountBusy, setAccountBusy] = useState(false);
  const [accountMsg, setAccountMsg] = useState('');
  const [accountError, setAccountError] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab('visual');
      setNombre(profile.nombre || '');
      setInicioSemana(profile.inicioSemana || 'sunday');
      setTema(profile.tema || 'theme-blue');
      setModoTema(profile.modoTema || 'light');
      setLayout(profile.layout || 'bento');
      setIdioma(profile.idioma || lang || 'es');
      setAccountMsg('');
      setAccountError('');
      setConfirmDeleteOpen(false);
      setDeleteConfirmText('');
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const isGoogleLinked = linkedProviders.includes('google.com');
  const hasPasswordProvider = linkedProviders.includes('password');
  const errMap = ACCOUNT_ERRORS[lang] || ACCOUNT_ERRORS.es;
  const themeNames = t('themes');
  const deleteWord = t('deleteConfirmWord');

  const handleCancel = () => {
    applyThemeClass(profile.tema, profile.modoTema);
    onPreviewLayout?.(profile.layout || 'bento');
    setLang(profile.idioma || 'es');
    onClose();
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setAccountError('');
    try {
      await onSave({ nombre, tema, modoTema, inicioSemana, layout, idioma });
      showToast(t('toastPrefsSaved'), 'check');
      onClose();
    } catch (err) {
      console.error('Error saving preferences:', err);
      const detail =
        err?.code === 'permission-denied'
          ? lang === 'en'
            ? 'Permission denied in Firestore.'
            : 'Permiso denegado en Firestore.'
          : err?.message || t('toastPrefsError');
      setAccountError(detail);
      showToast(t('toastPrefsError'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLinkGoogle = async () => {
    setAccountBusy(true);
    setAccountError('');
    setAccountMsg('');
    try {
      await linkGoogleAccount();
      setAccountMsg(
        lang === 'en'
          ? 'Google account connected successfully.'
          : 'Cuenta de Google conectada correctamente.'
      );
      showToast(t('toastGoogleLinked'), 'check');
    } catch (err) {
      console.error('Link Google error:', err);
      setAccountError(
        errMap[err.code] ||
          (lang === 'en'
            ? 'Could not connect Google.'
            : 'No se pudo conectar con Google.')
      );
    } finally {
      setAccountBusy(false);
    }
  };

  const handleUnlinkGoogle = async () => {
    setAccountBusy(true);
    setAccountError('');
    setAccountMsg('');
    try {
      await unlinkGoogleAccount();
      setAccountMsg(
        lang === 'en'
          ? 'Google account unlinked.'
          : 'Se desvinculó tu cuenta de Google.'
      );
      showToast(t('toastGoogleUnlinked'), 'check');
    } catch (err) {
      console.error('Unlink Google error:', err);
      setAccountError(
        errMap[err.code] ||
          (lang === 'en'
            ? 'Could not unlink Google.'
            : 'No se pudo desvincular Google.')
      );
    } finally {
      setAccountBusy(false);
    }
  };

  const handleResetPassword = async () => {
    setAccountBusy(true);
    setAccountError('');
    setAccountMsg('');
    try {
      await sendPasswordReset();
      setAccountMsg(
        lang === 'en'
          ? `We sent a password reset link to ${profile.email}. Check your inbox or spam.`
          : `Te enviamos un enlace para restablecer tu contraseña a ${profile.email}. Revisá tu bandeja de entrada o spam.`
      );
      showToast(t('toastPasswordResetSent'), 'check');
    } catch (err) {
      console.error('Password reset error:', err);
      setAccountError(
        errMap[err.code] ||
          (lang === 'en'
            ? 'Could not send password reset email.'
            : 'No se pudo enviar el correo de restablecimiento.')
      );
    } finally {
      setAccountBusy(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== deleteWord) return;
    setAccountBusy(true);
    setAccountError('');
    try {
      await deleteAccount();
      showToast(t('toastAccountDeleted'), 'trash');
      onClose();
    } catch (err) {
      console.error('Delete account error:', err);
      setAccountError(
        errMap[err.code] ||
          (lang === 'en'
            ? 'Could not delete account. Sign out, sign back in and try again.'
            : 'No se pudo eliminar la cuenta. Cerrá sesión, volvé a iniciar e intentá de nuevo.')
      );
    } finally {
      setAccountBusy(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && handleCancel()}
    >
      <div
        className="modal-card modal-prefs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="prefs-modal-title"
      >
        <div className="modal-header">
          <h2 className="modal-title" id="prefs-modal-title">
            {t('settings')}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={handleCancel}
            aria-label={t('close')}
          >
            <X size={18} />
          </button>
        </div>

        <div className="prefs-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'visual'}
            className={`prefs-tab ${activeTab === 'visual' ? 'active' : ''}`}
            onClick={() => setActiveTab('visual')}
          >
            <Palette size={15} />
            <span>{t('tabDisplay')}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'account'}
            className={`prefs-tab ${activeTab === 'account' ? 'active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            <User size={15} />
            <span>{t('tabAccount')}</span>
          </button>
        </div>

        <form className="modal-body" onSubmit={handleSave}>
          {activeTab === 'visual' && (
            <>
              <div className="prefs-group">
                <div className="prefs-group-title">{t('languageGroup')}</div>
                <div className="form-field">
                  <label htmlFor="pref-language" className="form-label">
                    {t('languageLabel')}
                  </label>
                  <select
                    id="pref-language"
                    className="form-select"
                    value={idioma}
                    onChange={(e) => {
                      const next = e.target.value;
                      setIdioma(next);
                      setLang(next);
                    }}
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div className="prefs-group">
                <div className="prefs-group-title">{t('calendarGroup')}</div>
                <div className="form-field">
                  <label htmlFor="pref-start-week" className="form-label">
                    {t('startOfWeekLabel')}
                  </label>
                  <select
                    id="pref-start-week"
                    className="form-select"
                    value={inicioSemana}
                    onChange={(e) => setInicioSemana(e.target.value)}
                  >
                    <option value="sunday">{t('sunday')}</option>
                    <option value="monday">{t('monday')}</option>
                  </select>
                </div>
              </div>

              <div className="prefs-group">
                <div className="prefs-group-title">{t('layoutStyleGroup')}</div>
                <div className="layout-picker">
                  <button
                    type="button"
                    className={`layout-option ${
                      layout === 'sidebar' ? 'active' : ''
                    }`}
                    onClick={() => {
                      setLayout('sidebar');
                      onPreviewLayout?.('sidebar');
                    }}
                  >
                    <div
                      className="layout-wireframe wf-sidebar"
                      aria-hidden="true"
                    >
                      <span className="wf-rail" />
                      <span className="wf-main">
                        <span className="wf-bar" />
                        <span className="wf-block" />
                      </span>
                    </div>
                    <span className="layout-option-label">
                      {t('layoutSidebar')}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`layout-option ${
                      layout === 'bento' ? 'active' : ''
                    }`}
                    onClick={() => {
                      setLayout('bento');
                      onPreviewLayout?.('bento');
                    }}
                  >
                    <div
                      className="layout-wireframe wf-bento"
                      aria-hidden="true"
                    >
                      <span className="wf-bento-wide" />
                      <span className="wf-bento-sm" />
                      <span className="wf-bento-tall" />
                      <span className="wf-bento-sq" />
                    </div>
                    <span className="layout-option-label">
                      {t('layoutBento')}
                    </span>
                  </button>
                </div>
              </div>

              <div className="prefs-group">
                <div className="prefs-group-title">{t('appearanceGroup')}</div>
                <div className="mode-picker">
                  <button
                    type="button"
                    className={`mode-option ${
                      modoTema === 'light' ? 'active' : ''
                    }`}
                    onClick={() => {
                      setModoTema('light');
                      applyThemeClass(tema, 'light');
                    }}
                  >
                    <Sun size={16} />
                    <span>{t('lightMode')}</span>
                  </button>
                  <button
                    type="button"
                    className={`mode-option ${
                      modoTema === 'dark' ? 'active' : ''
                    }`}
                    onClick={() => {
                      setModoTema('dark');
                      applyThemeClass(tema, 'dark');
                    }}
                  >
                    <Moon size={16} />
                    <span>{t('darkMode')}</span>
                  </button>
                </div>
              </div>

              <div className="prefs-group">
                <div className="prefs-group-title">{t('paletteGroup')}</div>
                <div className="theme-grid">
                  {THEMES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`theme-option ${
                        tema === item.id ? 'active' : ''
                      }`}
                      onClick={() => {
                        setTema(item.id);
                        applyThemeClass(item.id, modoTema);
                      }}
                    >
                      <div className="swatch-pair">
                        <span
                          className="swatch-dot"
                          style={{ backgroundColor: item.primary }}
                        />
                        <span
                          className="swatch-dot"
                          style={{ backgroundColor: item.secondary }}
                        />
                      </div>
                      <span className="swatch-name">
                        {themeNames[item.id] || item.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'account' && (
            <>
              <div className="prefs-group">
                <div className="prefs-group-title">{t('profileGroup')}</div>
                <div className="form-stack">
                  <div className="form-field">
                    <label htmlFor="pref-name" className="form-label">
                      {t('nameLabel')}
                    </label>
                    <input
                      id="pref-name"
                      type="text"
                      className="form-input"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                      maxLength={30}
                      placeholder={t('namePlaceholder')}
                    />
                  </div>

                  <div className="form-field">
                    <span className="form-label">{t('emailLabel')}</span>
                    <div className="prefs-email">{profile.email || '—'}</div>
                  </div>
                </div>
              </div>

              <div className="prefs-group">
                <div className="prefs-group-title">{t('connectionsGroup')}</div>

                <div className="account-action-row">
                  <div className="account-action-info">
                    <div className="account-action-title">
                      <GoogleSmallIcon />
                      <span>{t('googleAccount')}</span>
                    </div>
                    <p className="account-action-desc">
                      {isGoogleLinked
                        ? t('googleConnectedDesc')
                        : t('googleUnlinkedDesc')}
                    </p>
                  </div>

                  {isGoogleLinked ? (
                    hasPasswordProvider ? (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleUnlinkGoogle}
                        disabled={accountBusy}
                      >
                        {t('unlink')}
                      </button>
                    ) : (
                      <span className="connected-pill">
                        <Check size={13} />
                        {t('connected')}
                      </span>
                    )
                  ) : (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleLinkGoogle}
                      disabled={accountBusy}
                    >
                      {t('connect')}
                    </button>
                  )}
                </div>

                {hasPasswordProvider && (
                  <div className="account-action-row">
                    <div className="account-action-info">
                      <div className="account-action-title">
                        <KeyRound size={15} />
                        <span>{t('passwordLabel')}</span>
                      </div>
                      <p className="account-action-desc">
                        {t('passwordDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={handleResetPassword}
                      disabled={accountBusy || !profile.email}
                    >
                      {t('resetPasswordBtn')}
                    </button>
                  </div>
                )}

                {accountMsg && (
                  <div className="prefs-feedback success" role="status">
                    <Check size={15} />
                    <span>{accountMsg}</span>
                  </div>
                )}

                {accountError && (
                  <div className="prefs-feedback error" role="alert">
                    <TriangleAlert size={15} />
                    <span>{accountError}</span>
                  </div>
                )}
              </div>

              <div className="prefs-group danger-zone">
                <div className="prefs-group-title">{t('dangerZone')}</div>
                {!confirmDeleteOpen ? (
                  <div
                    className="account-action-row"
                    style={{ borderBottom: 'none', paddingBottom: 0 }}
                  >
                    <div className="account-action-info">
                      <div className="account-action-title">
                        <Trash2 size={15} />
                        <span>{t('deleteAccountTitle')}</span>
                      </div>
                      <p className="account-action-desc">
                        {t('deleteAccountDesc')}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => setConfirmDeleteOpen(true)}
                    >
                      {t('delete')}
                    </button>
                  </div>
                ) : (
                  <div className="delete-confirm-box">
                    <p className="delete-confirm-text">
                      {t('deleteConfirmPrompt')}
                    </p>
                    <input
                      type="text"
                      className="form-input"
                      placeholder={deleteWord}
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      autoComplete="off"
                    />
                    <div className="form-actions">
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setConfirmDeleteOpen(false);
                          setDeleteConfirmText('');
                        }}
                      >
                        {t('cancel')}
                      </button>
                      <button
                        type="button"
                        className="btn-danger"
                        disabled={
                          accountBusy ||
                          deleteConfirmText.trim().toUpperCase() !== deleteWord
                        }
                        onClick={handleDeleteAccount}
                      >
                        {accountBusy
                          ? t('deleting')
                          : t('confirmDeleteAccount')}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {accountError && activeTab === 'visual' && (
            <div
              className="prefs-feedback error"
              role="alert"
              style={{ marginBottom: '12px' }}
            >
              <TriangleAlert size={15} />
              <span>{accountError}</span>
            </div>
          )}

          <div className="form-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={handleCancel}
            >
              {t('cancel')}
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? t('saving') : t('saveChanges')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
