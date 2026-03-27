import { doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js";

const DOM = {
    card: document.getElementById('pomodoro-card'),
    status: document.getElementById('pomodoro-status'),
    time: document.getElementById('pomodoro-time'),
    progress: document.getElementById('pomodoro-progress'),
    btnToggle: document.getElementById('btn-pomodoro-toggle'),
    toggleIcon: document.getElementById('pomo-toggle-icon'),
    toggleText: document.getElementById('pomo-toggle-text'),
    btnReset: document.getElementById('btn-pomodoro-reset'),
    count: document.getElementById('pomodoro-count'),

    btnSettings: document.getElementById('btn-pomodoro-settings'),
    modalOverlay: document.getElementById('pomodoro-modal-overlay'),
    modalClose: document.getElementById('pomodoro-modal-close'),
    btnCancel: document.getElementById('btn-pomodoro-cancel'),
    btnSave: document.getElementById('btn-pomodoro-save'),
    form: document.getElementById('pomodoro-form'),
    focusInput: document.getElementById('pomo-focus-input'),
    breakInput: document.getElementById('pomo-break-input')
};

let db = null;
let userId = null;
let settings = {
    focus: 25,
    break: 5
};
let mode = 'focus';
let timeLeft = settings.focus * 60;
let isRunning = false;
let intervalId = null;
let completedCycles = 0;
let targetTime = null;

function savePomodoroState() {
    localStorage.setItem('todo-pomodoro-state', JSON.stringify({
        mode,
        timeLeft,
        isRunning,
        completedCycles,
        lastTick: Date.now()
    }));
}

const CIRCUMFERENCE = 452.39;

// Sweet notification chime
const notificationSound = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
notificationSound.volume = 0.5;

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (Math.floor(seconds) % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function updateRing() {
    const totalTime = mode === 'focus' ? settings.focus * 60 : settings.break * 60;
    const progress = timeLeft / totalTime;
    const offset = CIRCUMFERENCE - (progress * CIRCUMFERENCE);
    DOM.progress.style.strokeDashoffset = offset;
}

function updateUI() {
    DOM.time.textContent = formatTime(timeLeft);
    updateRing();

    if (mode === 'focus') {
        DOM.card.classList.remove('mode-break');
        DOM.card.classList.add('mode-focus');
        DOM.status.textContent = 'Modo enfoque';
    } else {
        DOM.card.classList.remove('mode-focus');
        DOM.card.classList.add('mode-break');
        DOM.status.textContent = 'Modo descanso';
    }

    if (isRunning) {
        DOM.toggleIcon.innerHTML = '<i class="fa-solid fa-pause"></i>';
        DOM.toggleText.textContent = 'Pausar';
        DOM.btnReset.disabled = false;
    } else {
        DOM.toggleIcon.innerHTML = '<i class="fa-solid fa-play"></i>';
        DOM.toggleText.textContent = 'Iniciar';
        const total = mode === 'focus' ? settings.focus * 60 : settings.break * 60;
        DOM.btnReset.disabled = timeLeft === total;
    }

    savePomodoroState();
}

function switchMode() {
    notificationSound.play().catch(e => console.log('Audio autoplay permit pending:', e));

    if (mode === 'focus') {
        completedCycles++;
        DOM.count.textContent = completedCycles;
        mode = 'break';
        timeLeft = settings.break * 60;
    } else {
        mode = 'focus';
        timeLeft = settings.focus * 60;
    }
    if (isRunning) {
        targetTime = Date.now() + (timeLeft * 1000);
    }
    updateUI();
}

// Recalcula el tiempo real basándose en targetTime.
// Se llama al volver a la pestaña o en cada tick del intervalo.
function syncTimeFromTarget() {
    if (!isRunning || targetTime === null) return;

    const now = Date.now();
    const remaining = Math.max(0, Math.round((targetTime - now) / 1000));

    if (remaining <= 0) {
        timeLeft = 0;
        switchMode();
    } else {
        timeLeft = remaining;
        updateUI();
    }
}

function toggleTimer() {
    if (isRunning) {
        clearInterval(intervalId);
        isRunning = false;
        targetTime = null;
    } else {
        isRunning = true;
        targetTime = Date.now() + (timeLeft * 1000);
        // Usamos 500ms para que la UI se resincronice rápido al volver a la pestaña
        intervalId = setInterval(() => {
            if (!isRunning) return;
            syncTimeFromTarget();
        }, 500);
    }
    updateUI();
}

function resetTimer() {
    if (isRunning) {
        clearInterval(intervalId);
        isRunning = false;
        targetTime = null;
    }
    timeLeft = mode === 'focus' ? settings.focus * 60 : settings.break * 60;
    updateUI();
}

// Config Handlers
function openSettings() {
    DOM.focusInput.value = settings.focus;
    DOM.breakInput.value = settings.break;
    DOM.modalOverlay.classList.add('active');
}

function closeSettings() {
    DOM.modalOverlay.classList.remove('active');
}

async function saveSettings(e) {
    if (e) e.preventDefault();
    const newFocus = parseInt(DOM.focusInput.value, 10);
    const newBreak = parseInt(DOM.breakInput.value, 10);

    if (newFocus > 0 && newBreak > 0) {
        DOM.btnSave.classList.add('loading');
        DOM.btnSave.disabled = true;

        try {
            settings.focus = newFocus;
            settings.break = newBreak;

            // Push settings to Firestore if logged in
            if (db && userId) {
                const userRef = doc(db, 'usuarios', userId);
                await updateDoc(userRef, { pomodoroSettings: settings });
            }

            resetTimer();
            closeSettings();

            if (window.showToast) {
                window.showToast('Tiempos actualizados', '<i class="fa-solid fa-check"></i>');
            }
        } catch (err) {
            console.error("Could not sync pomodoro config:", err);
            if (window.showToast) {
                window.showToast('Error al guardar tiempos', '<i class="fa-solid fa-circle-xmark"></i>');
            }
        } finally {
            DOM.btnSave.classList.remove('loading');
            DOM.btnSave.disabled = false;
        }
    }
}

// Exports
export async function initPomodoro(firestoreDb, uid) {
    console.log("[Pomodoro] Initialization started for user:", uid);
    db = firestoreDb;
    userId = uid;

    // Check if DOM elements were found
    if (!DOM.btnToggle) {
        console.error("[Pomodoro] DOM elements not found! Are IDs correct?");
        return;
    }

    if (!DOM.btnToggle.hasAttribute('data-bound')) {
        console.log("[Pomodoro] Binding event listeners...");
        DOM.btnToggle.setAttribute('data-bound', 'true');

        DOM.btnToggle.addEventListener('click', toggleTimer);
        DOM.btnReset.addEventListener('click', resetTimer);
        DOM.btnSettings.addEventListener('click', openSettings);
        DOM.modalClose.addEventListener('click', closeSettings);
        DOM.btnCancel.addEventListener('click', closeSettings);
        DOM.form.addEventListener('submit', saveSettings);

        DOM.modalOverlay.addEventListener('click', (e) => {
            if (e.target === DOM.modalOverlay) closeSettings();
        });

        // -------------------------------------------------------
        // FIX: Page Visibility API
        // -------------------------------------------------------
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible' && isRunning) {
                syncTimeFromTarget();
            }
        });

    } else {
        console.log("[Pomodoro] Event listeners already bound.");
    }

    if (db && userId) {
        try {
            const userRef = doc(db, 'usuarios', userId);
            const snap = await getDoc(userRef);
            if (snap.exists() && snap.data().pomodoroSettings) {
                const savedConf = snap.data().pomodoroSettings;
                if (savedConf.focus && savedConf.break) {
                    settings.focus = savedConf.focus;
                    settings.break = savedConf.break;
                    console.log("[Pomodoro] Loaded settings from Firestore:", settings);
                }
            } else {
                console.log("[Pomodoro] No saved settings, using defaults.");
            }
        } catch (e) {
            console.warn("[Pomodoro] Could not retrieve config from cloud:", e);
        }
    }

    // Restaurar el estado local del temporizador
    try {
        const savedStateStr = localStorage.getItem('todo-pomodoro-state');
        if (savedStateStr) {
            const savedState = JSON.parse(savedStateStr);
            mode = savedState.mode || 'focus';
            completedCycles = savedState.completedCycles || 0;
            DOM.count.textContent = completedCycles;

            timeLeft = savedState.timeLeft;
            isRunning = false;
            updateUI();
        } else {
            resetTimer();
        }
    } catch (e) {
        console.warn("[Pomodoro] Could not load saved local state:", e);
        resetTimer();
    }

    console.log("[Pomodoro] Initialization complete.");
}

export function clearPomodoro() {
    if (isRunning) {
        clearInterval(intervalId);
        isRunning = false;
    }
    db = null;
    userId = null;
    mode = 'focus';
    completedCycles = 0;
    DOM.count.textContent = '0';
    localStorage.removeItem('todo-pomodoro-state');
    resetTimer();
}