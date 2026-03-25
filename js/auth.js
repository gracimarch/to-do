/* ====================================================
   EstudioPlan · Auth Module
   Inicializa Firebase, maneja autenticación y protege
   el acceso a index.html. Si no hay sesión → login.html
   ==================================================== */

import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut }
    from "https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc }
    from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";
import { initPomodoro, clearPomodoro } from './pomodoro.js';

// ===== FIREBASE CONFIG =====
const firebaseConfig = {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: "",
    measurementId: ""
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// ===== SESSION GUARD =====
// Si no hay usuario autenticado, redirigir al login
onAuthStateChanged(auth, async (user) => {
    if (user) {
        // Usuario autenticado → inicializar la app con Firestore
        console.log('Usuario autenticado:', user.email);

        // Obtener datos del usuario desde Firestore
        let userName = 'Usuario';
        let userTheme = 'theme-blue';
        let userStartWeek = 'sunday';
        try {
            const userDocRef = doc(db, 'usuarios', user.uid);
            const userDocSnap = await getDoc(userDocRef);

            if (userDocSnap.exists()) {
                const userData = userDocSnap.data();
                userName = userData.nombre || 'Usuario';
                userTheme = userData.tema || 'theme-blue';
                userStartWeek = userData.inicioSemana || 'sunday';
            } else {
                // Usuario nuevo sin documento → crear con valores por defecto
                const namePart = user.email.split('@')[0];
                userName = namePart.charAt(0).toUpperCase() + namePart.slice(1);

                // Guardar para futuras sesiones
                await setDoc(userDocRef, {
                    nombre: userName,
                    email: user.email,
                    tema: 'theme-blue'
                });
            }
        } catch (error) {
            console.error('Error al obtener el nombre de usuario:', error);
        }

        // Aplicar tema inmediatamente (antes de que initApp cargue todo)
        if (typeof window.applyTheme === 'function') {
            window.applyTheme(userTheme);
        }

        if (typeof window.initApp === 'function') {
            window.initApp(db, user.uid, userName, user.email, userTheme, userStartWeek);
        }
        try {
            initPomodoro(db, user.uid);
        } catch (e) {
            console.warn(e);
        }
    } else {
        // No hay sesión → redirigir al login
        console.log('Sin sesión, redirigiendo al login...');
        try {
            clearPomodoro();
        } catch (e) {
            console.warn(e);
        }
        window.location.href = 'login.html';
    }
});

// ===== LOGOUT =====
// Exponer función de logout para el botón del sidebar
window.logoutUser = async function () {
    try {
        await signOut(auth);
        // onAuthStateChanged se encarga de redirigir
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
    }
};
