import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  linkWithPopup,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  unlink,
  updateProfile,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { VALID_THEME_IDS } from '../constants/editorial';
import { normalizeLang, useI18n } from './I18nContext';

const AuthContext = createContext(null);

const VALID_LAYOUTS = ['sidebar', 'bento'];
const VALID_MODES = ['light', 'dark'];

export function normalizeThemeAndMode(themeId, mode) {
  if (themeId === 'theme-dark') {
    return { tema: 'theme-green', modoTema: 'dark' };
  }
  const safeTheme = VALID_THEME_IDS.includes(themeId) ? themeId : 'theme-blue';
  const safeMode = VALID_MODES.includes(mode) ? mode : 'light';
  return { tema: safeTheme, modoTema: safeMode };
}

export function applyThemeClass(themeId, mode = localStorage.getItem('todo-mode')) {
  const { tema, modoTema } = normalizeThemeAndMode(themeId, mode);
  VALID_THEME_IDS.forEach((t) => document.body.classList.remove(t));
  document.body.classList.remove('theme-dark');
  document.body.classList.add(tema);
  document.body.classList.toggle('mode-dark', modoTema === 'dark');
  localStorage.setItem('todo-theme', tema);
  localStorage.setItem('todo-mode', modoTema);
  return { tema, modoTema };
}

export function normalizeLayout(layout) {
  return VALID_LAYOUTS.includes(layout) ? layout : 'bento';
}

export function AuthProvider({ children }) {
  const { setLang } = useI18n();
  const [user, setUser] = useState(null);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [linkedProviders, setLinkedProviders] = useState([]);
  const [profile, setProfile] = useState(() => {
    const { tema, modoTema } = normalizeThemeAndMode(
      localStorage.getItem('todo-theme'),
      localStorage.getItem('todo-mode')
    );
    return {
      nombre: 'Usuario',
      email: '',
      tema,
      modoTema,
      inicioSemana: 'sunday',
      layout: normalizeLayout(localStorage.getItem('todo-layout')),
      idioma: normalizeLang(localStorage.getItem('todo-lang')),
      pomodoroSettings: { focus: 25, break: 5 },
    };
  });
  const [loading, setLoading] = useState(true);

  const loadUserProfile = useCallback(async (firebaseUser) => {
    let userName = firebaseUser.displayName || 'Usuario';
    let userTheme = 'theme-blue';
    let userMode = 'light';
    let userStartWeek = 'sunday';
    let userLayout = 'bento';
    let userLang = normalizeLang(localStorage.getItem('todo-lang'));
    let pomodoroSettings = { focus: 25, break: 5 };

    try {
      const userDocRef = doc(db, 'usuarios', firebaseUser.uid);
      const snap = await getDoc(userDocRef);

      if (snap.exists()) {
        const data = snap.data();
        userName = data.nombre || userName;
        userTheme = data.tema || 'theme-blue';
        userMode = data.modoTema || (data.tema === 'theme-dark' ? 'dark' : 'light');
        userStartWeek = data.inicioSemana || 'sunday';
        userLayout = normalizeLayout(data.estiloLayout);
        if (data.idioma) userLang = normalizeLang(data.idioma);
        if (data.pomodoroSettings?.focus && data.pomodoroSettings?.break) {
          pomodoroSettings = data.pomodoroSettings;
        }
      } else {
        const namePart = firebaseUser.email?.split('@')[0] || 'Usuario';
        userName =
          firebaseUser.displayName ||
          namePart.charAt(0).toUpperCase() + namePart.slice(1);
        await setDoc(userDocRef, {
          nombre: userName,
          email: firebaseUser.email,
          tema: 'theme-blue',
          modoTema: 'light',
          estiloLayout: 'bento',
          idioma: userLang,
        });
      }
    } catch (err) {
      console.error('Error al cargar perfil de usuario:', err);
    }

    const applied = applyThemeClass(userTheme, userMode);
    localStorage.setItem('todo-layout', userLayout);
    setLang(userLang);
    setProfile({
      nombre: userName,
      email: firebaseUser.email || '',
      tema: applied.tema,
      modoTema: applied.modoTema,
      inicioSemana: userStartWeek,
      layout: userLayout,
      idioma: userLang,
      pomodoroSettings,
    });
  }, [setLang]);

  useEffect(() => {
    applyThemeClass(
      localStorage.getItem('todo-theme'),
      localStorage.getItem('todo-mode')
    );

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const usesPassword = firebaseUser.providerData.some(
          (p) => p.providerId === 'password'
        );
        const unverified = usesPassword && !firebaseUser.emailVerified;

        setUser(firebaseUser);
        setLinkedProviders(
          firebaseUser.providerData.map((p) => p.providerId)
        );
        setNeedsVerification(unverified);

        if (!unverified) {
          await loadUserProfile(firebaseUser);
        }
      } else {
        setUser(null);
        setLinkedProviders([]);
        setNeedsVerification(false);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [loadUserProfile]);

  const login = useCallback(async (email, password) => {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    if (!cred.user.emailVerified) {
      setNeedsVerification(true);
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  }, []);

  const register = useCallback(async (name, email, password) => {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    const cleanName = name.trim() || email.split('@')[0];
    await updateProfile(cred.user, { displayName: cleanName });
    await setDoc(doc(db, 'usuarios', cred.user.uid), {
      nombre: cleanName,
      email,
      tema: 'theme-green',
      estiloLayout: 'bento',
    });
    auth.languageCode = 'es';
    await sendEmailVerification(cred.user);
    setNeedsVerification(true);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    auth.languageCode = 'es';
    await sendEmailVerification(auth.currentUser);
  }, []);

  const checkEmailVerified = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    const verified = Boolean(auth.currentUser.emailVerified);
    if (verified) {
      setNeedsVerification(false);
      await loadUserProfile(auth.currentUser);
    }
    return verified;
  }, [loadUserProfile]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updatePreferences = useCallback(
    async ({ nombre, tema, modoTema, inicioSemana, layout, idioma }) => {
      if (!user) return;
      const cleanName = (nombre || '').trim() || 'Usuario';
      const applied = applyThemeClass(tema, modoTema);
      const safeLayout = normalizeLayout(layout);
      const safeStartWeek = inicioSemana === 'monday' ? 'monday' : 'sunday';
      const safeLang = normalizeLang(idioma);
      localStorage.setItem('todo-layout', safeLayout);
      setLang(safeLang);
      await setDoc(
        doc(db, 'usuarios', user.uid),
        {
          nombre: cleanName,
          tema: applied.tema,
          modoTema: applied.modoTema,
          inicioSemana: safeStartWeek,
          estiloLayout: safeLayout,
          idioma: safeLang,
        },
        { merge: true }
      );
      if (auth.currentUser && auth.currentUser.displayName !== cleanName) {
        updateProfile(auth.currentUser, { displayName: cleanName }).catch(
          () => {}
        );
      }
      setProfile((prev) => ({
        ...prev,
        nombre: cleanName,
        tema: applied.tema,
        modoTema: applied.modoTema,
        inicioSemana: safeStartWeek,
        layout: safeLayout,
        idioma: safeLang,
      }));
    },
    [user, setLang]
  );

  const updatePomodoroSettings = useCallback(
    async (pomodoroSettings) => {
      if (!user) return;
      await setDoc(
        doc(db, 'usuarios', user.uid),
        { pomodoroSettings },
        { merge: true }
      );
      setProfile((prev) => ({ ...prev, pomodoroSettings }));
    },
    [user]
  );

  const linkGoogleAccount = useCallback(async () => {
    if (!auth.currentUser) return;
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const result = await linkWithPopup(auth.currentUser, provider);
    setLinkedProviders(result.user.providerData.map((p) => p.providerId));
  }, []);

  const unlinkGoogleAccount = useCallback(async () => {
    if (!auth.currentUser) return;
    const updatedUser = await unlink(auth.currentUser, 'google.com');
    setLinkedProviders(updatedUser.providerData.map((p) => p.providerId));
  }, []);

  const sendPasswordReset = useCallback(async () => {
    const email = auth.currentUser?.email;
    if (!email) throw new Error('No hay un email asociado a esta cuenta.');
    auth.languageCode = 'es';
    await sendPasswordResetEmail(auth, email);
  }, []);

  const deleteAccount = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    const uid = current.uid;

    const deleteUserCollection = async (colName) => {
      const q = query(collection(db, colName), where('userId', '==', uid));
      const snap = await getDocs(q);
      await Promise.all(snap.docs.map((d) => deleteDoc(d.ref)));
    };

    try {
      await deleteUserCollection('tasks');
      await deleteUserCollection('notas');
      await deleteDoc(doc(db, 'usuarios', uid));
      await deleteUser(current);
    } catch (err) {
      if (
        err.code === 'auth/requires-recent-login' &&
        current.providerData.some((p) => p.providerId === 'google.com')
      ) {
        const provider = new GoogleAuthProvider();
        await reauthenticateWithPopup(current, provider);
        await deleteUser(current);
        return;
      }
      throw err;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        needsVerification,
        linkedProviders,
        login,
        loginWithGoogle,
        register,
        resendVerificationEmail,
        checkEmailVerified,
        logout,
        updatePreferences,
        updatePomodoroSettings,
        linkGoogleAccount,
        unlinkGoogleAccount,
        sendPasswordReset,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
