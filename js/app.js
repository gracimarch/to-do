/* ====================================================
   EstudioPlan · App Logic
   Aplicación de organización de estudio para Marti
   Usa Firestore para persistencia de tareas por usuario
   ==================================================== */

// ===== FIRESTORE IMPORTS (cargados dinámicamente) =====
let firestoreMethods = null;

async function loadFirestore() {
    if (firestoreMethods) return firestoreMethods;
    const mod = await import("https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js");
    firestoreMethods = {
        collection: mod.collection,
        addDoc: mod.addDoc,
        updateDoc: mod.updateDoc,
        deleteDoc: mod.deleteDoc,
        doc: mod.doc,
        query: mod.query,
        where: mod.where,
        getDocs: mod.getDocs,
        orderBy: mod.orderBy,
        setDoc: mod.setDoc,
    };
    return firestoreMethods;
}

// ===== CONSTANTS =====
const QUOTES = [
    '"El éxito es la suma de pequeños esfuerzos repetidos día tras día." – Robert Collier',
    '"No importa lo lento que vayas, siempre y cuando no te detengas." – Confucio',
    '"La educación es el arma más poderosa para cambiar el mundo." – Nelson Mandela',
    '"Cada logro comienza con la decisión de intentarlo."',
    '"Estudiar no es llenar un vacío, es encender una llama." – William Butler Yeats',
    '"El único lugar donde el éxito viene antes que el trabajo es en el diccionario."',
    '"Hoy es un gran día para aprender algo nuevo."',
    '"Cada página que estudies te acerca más a tus sueños."',
    '"Cree en vos misma y todo será posible."',
    '"Los pequeños pasos también cuentan."',
];

const PRIORITY_LABELS = {
    low: 'Baja',
    medium: 'Media',
    high: 'Alta',
};

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

// ===== DOM ELEMENTS =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const DOM = {
    sidebar: $('#sidebar'),
    sidebarClose: $('#sidebar-close'),
    sidebarOverlay: $('#sidebar-overlay'),
    sidebarToggleCollapse: $('#sidebar-toggle-collapse'),
    menuToggle: $('#menu-toggle'),
    mainContent: $('#main-content'),

    pageTitle: $('#page-title'),
    pageDate: $('#page-date'),
    btnAddTask: $('#btn-add-task'),

    greetingText: $('#greeting-text'),
    greetingSub: $('#greeting-sub'),
    progressPercentage: $('#progress-percentage'),
    progressBar: $('#progress-bar'),
    progressDetail: $('#progress-detail'),
    statToday: $('#stat-today'),
    statPending: $('#stat-pending'),
    statCompleted: $('#stat-completed'),

    tasksTitle: $('#tasks-title'),
    tasksList: $('#tasks-list'),
    emptyState: $('#empty-state'),
    btnEmptyAdd: $('#btn-empty-add'),

    modalOverlay: $('#modal-overlay'),
    modal: $('#modal'),
    modalTitle: $('#modal-title'),
    modalClose: $('#modal-close'),
    taskForm: $('#task-form'),
    taskTitleInput: $('#task-title'),
    taskDescInput: $('#task-description'),
    taskDateInput: $('#task-date'),
    taskPriorityInput: $('#task-priority'),
    taskIdInput: $('#task-id'),
    btnCancel: $('#btn-cancel'),
    btnSave: $('#btn-save'),

    deleteModalOverlay: $('#delete-modal-overlay'),
    deleteModalClose: $('#delete-modal-close'),
    btnDeleteCancel: $('#btn-delete-cancel'),
    btnDeleteConfirm: $('#btn-delete-confirm'),

    toastContainer: $('#toast-container'),
    motivationalQuote: $('#motivational-quote'),

    // Preferences modal
    prefsModalOverlay: $('#preferences-modal-overlay'),
    prefsModalClose: $('#preferences-modal-close'),
    prefName: $('#pref-name'),
    prefEmail: $('#pref-email'),
    prefStartWeek: $('#pref-start-week'),
    themePicker: $('#theme-picker'),
    btnPrefsCancel: $('#btn-prefs-cancel'),
    btnPrefsSave: $('#btn-prefs-save'),
    btnPreferences: $('#btn-preferences'),
};

// ===== STATE =====
let tasks = [];
let currentView = 'today';
let currentFilter = 'all';
let taskToDelete = null;
let calendarMethods = null;

// Current theme and user email
let currentTheme = 'theme-blue';
let currentUserEmail = '';
let currentStartOfWeek = 'sunday';

// ===== THEME SYSTEM =====

/** Valid themes list */
const VALID_THEMES = [
    'theme-green', 'theme-blue', 'theme-pink', 'theme-beige',
    'theme-dark', 'theme-purple', 'theme-coral', 'theme-mint'
];

/**
 * Aplica un tema visual al body y lo guarda en localStorage.
 * @param {string} themeId - ID del tema (ej: 'theme-blue')
 */
function applyTheme(themeId) {
    if (!VALID_THEMES.includes(themeId)) themeId = 'theme-blue';
    
    // Quitar todos los temas
    VALID_THEMES.forEach(t => document.body.classList.remove(t));
    
    // Aplicar el nuevo tema
    document.body.classList.add(themeId);
    currentTheme = themeId;
    
    // Guardar en localStorage para carga rápida
    localStorage.setItem('todo-theme', themeId);
    
    // Actualizar swatches activos en el picker
    updateThemePickerUI(themeId);
}

/** Actualiza la UI del theme picker para mostrar el tema activo */
function updateThemePickerUI(themeId) {
    if (!DOM.themePicker) return;
    DOM.themePicker.querySelectorAll('.theme-swatch').forEach(sw => {
        sw.classList.toggle('active', sw.dataset.theme === themeId);
    });
}

// Aplicar tema desde localStorage inmediatamente (antes de que cargue Firestore)
(function () {
    const savedTheme = localStorage.getItem('todo-theme');
    if (savedTheme && VALID_THEMES.includes(savedTheme)) {
        document.body.classList.add(savedTheme);
    }
    
    // Aplicar estado de la barra lateral (colapsada/abierta)
    if (localStorage.getItem('sidebar-collapsed') === 'true') {
        document.body.classList.add('sidebar-collapsed');
    }
})();

// Firebase references (set by auth.js via initApp)
let db = null;
let currentUserId = null;

// ===== UTILITIES =====

/** Format date for display */
function formatDate(dateStr) {
    const d = new Date(dateStr + 'T12:00:00');
    const today = getToday();
    const tomorrow = getTomorrow();

    if (dateStr === today) return 'Hoy';
    if (dateStr === tomorrow) return 'Mañana';

    return d.toLocaleDateString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
    });
}

/** Get local YYYY-MM-DD accurately avoiding UTC offset shifts */
function getLocalISODate(d) {
    const offset = d.getTimezoneOffset() * 60000;
    return new Date(d.getTime() - offset).toISOString().split('T')[0];
}

/** Get today as YYYY-MM-DD */
function getToday() {
    return getLocalISODate(new Date());
}

/** Get tomorrow as YYYY-MM-DD */
function getTomorrow() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return getLocalISODate(d);
}

/** Get end of week as YYYY-MM-DD */
function getEndOfWeek() {
    const d = new Date();
    const day = d.getDay(); // 0 (Dom) to 6 (Sab)
    let diff = 0;
    
    if (currentStartOfWeek === 'monday') {
        const currentDay = day === 0 ? 7 : day;
        diff = 7 - currentDay;
    } else {
        diff = 6 - day; // week ends on Saturday
    }
    
    d.setDate(d.getDate() + diff);
    return getLocalISODate(d);
}

/** Check if a date is before today */
function isOverdue(dateStr) {
    return dateStr < getToday();
}

/** Get greeting based on time of day */
function getGreeting(userName) {
    const hour = new Date().getHours();
    const name = userName || 'Usuario';
    if (hour < 12) return `¡Buen día, ${name}!`;
    if (hour < 18) return `¡Buenas tardes, ${name}!`;
    return `¡Buenas noches, ${name}!`;
}

/** Get subtitle based on time */
function getGreetingSub() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Empecemos el día con energía';
    if (hour < 18) return 'Seguí así, vas muy bien';
    return 'Un último esfuerzo antes de descansar';
}

// ===== FIRESTORE CRUD =====

/** Load all tasks for current user from Firestore */
async function loadTasksFromFirestore() {
    if (!db || !currentUserId) return;
    try {
        const fs = await loadFirestore();
        const q = fs.query(
            fs.collection(db, 'tasks'),
            fs.where('userId', '==', currentUserId)
        );
        const snapshot = await fs.getDocs(q);
        tasks = [];
        snapshot.forEach((docSnap) => {
            tasks.push({ id: docSnap.id, ...docSnap.data() });
        });
        renderAll();
    } catch (error) {
        console.error('Error loading tasks:', error);
        showToast('Error al cargar tareas', '<i class="fa-solid fa-circle-xmark"></i>');
    }
}

/** Add a new task to Firestore */
async function addTask(taskData) {
    if (!db || !currentUserId) return;
    try {
        const fs = await loadFirestore();
        const docRef = await fs.addDoc(fs.collection(db, 'tasks'), {
            userId: currentUserId,
            title: taskData.title.trim(),
            description: taskData.description.trim(),
            date: taskData.date,
            priority: taskData.priority,
            completed: false,
            createdAt: new Date().toISOString(),
        });
        // Add locally for instant UI update
        tasks.push({
            id: docRef.id,
            userId: currentUserId,
            title: taskData.title.trim(),
            description: taskData.description.trim(),
            date: taskData.date,
            priority: taskData.priority,
            completed: false,
            createdAt: new Date().toISOString(),
        });
        renderAll();
    } catch (error) {
        console.error('Error adding task:', error);
        showToast('Error al guardar tarea', '<i class="fa-solid fa-circle-xmark"></i>');
    }
}

/** Update an existing task in Firestore */
async function updateTask(id, taskData) {
    if (!db) return;
    try {
        const fs = await loadFirestore();
        await fs.updateDoc(fs.doc(db, 'tasks', id), {
            title: taskData.title.trim(),
            description: taskData.description.trim(),
            date: taskData.date,
            priority: taskData.priority,
        });
        // Update locally
        const index = tasks.findIndex((t) => t.id === id);
        if (index !== -1) {
            tasks[index] = { ...tasks[index], ...taskData };
        }
        renderAll();
    } catch (error) {
        console.error('Error updating task:', error);
        showToast('Error al actualizar tarea', '<i class="fa-solid fa-circle-xmark"></i>');
    }
}

/** Delete a task from Firestore */
async function deleteTask(id) {
    if (!db) return;
    try {
        const fs = await loadFirestore();
        await fs.deleteDoc(fs.doc(db, 'tasks', id));
        tasks = tasks.filter((t) => t.id !== id);
        renderAll();
    } catch (error) {
        console.error('Error deleting task:', error);
        showToast('Error al eliminar tarea', '<i class="fa-solid fa-circle-xmark"></i>');
    }
}

/** Toggle task completed status in Firestore */
async function toggleTask(id) {
    if (!db) return;
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const newCompleted = !task.completed;
    try {
        const fs = await loadFirestore();
        await fs.updateDoc(fs.doc(db, 'tasks', id), {
            completed: newCompleted,
        });
        task.completed = newCompleted;
        renderAll();
    } catch (error) {
        console.error('Error toggling task:', error);
        showToast('Error al actualizar tarea', '<i class="fa-solid fa-circle-xmark"></i>');
    }
    return task;
}

// ===== FILTERING =====

function getFilteredTasks() {
    let filtered = [...tasks];
    const today = getToday();
    const tomorrow = getTomorrow();
    const endOfWeek = getEndOfWeek();

    // Filter by view
    switch (currentView) {
        case 'today':
            filtered = filtered.filter((t) => t.date === today);
            break;
        case 'tomorrow':
            filtered = filtered.filter((t) => t.date === tomorrow);
            break;
        case 'week':
            filtered = filtered.filter((t) => t.date >= today && t.date <= endOfWeek);
            break;
        case 'completed':
            filtered = filtered.filter((t) => t.completed);
            break;
        case 'pending':
            filtered = filtered.filter((t) => !t.completed);
            break;
        case 'all':
        default:
            break;
    }

    // Filter by status pills (only when not already filtered by completed/pending view)
    if (currentView !== 'completed' && currentView !== 'pending') {
        switch (currentFilter) {
            case 'pending':
                filtered = filtered.filter((t) => !t.completed);
                break;
            case 'completed':
                filtered = filtered.filter((t) => t.completed);
                break;
        }
    }

    // Sort: incomplete first, then by priority, then by date
    filtered.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (PRIORITY_ORDER[a.priority] !== PRIORITY_ORDER[b.priority]) {
            return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        }
        return a.date.localeCompare(b.date);
    });

    return filtered;
}

// ===== RENDERING =====

function renderTasks() {
    const filtered = getFilteredTasks();
    DOM.tasksList.innerHTML = '';

    if (filtered.length === 0) {
        DOM.tasksList.style.display = 'none';
        DOM.emptyState.style.display = 'block';
        return;
    }

    DOM.tasksList.style.display = 'flex';
    DOM.emptyState.style.display = 'none';

    const today = getToday();

    filtered.forEach((task, i) => {
        const el = document.createElement('div');
        el.className = `task-item priority-${task.priority}`;
        if (task.completed) el.classList.add('completed');
        if (task.date === today && !task.completed) el.classList.add('today-highlight');
        if (isOverdue(task.date) && !task.completed) el.classList.add('overdue');
        el.style.animationDelay = `${i * 0.04}s`;

        const dateBadgeClass = isOverdue(task.date) && !task.completed ? 'overdue' : '';

        el.innerHTML = `
            <div class="task-checkbox" data-id="${task.id}" title="Marcar como ${task.completed ? 'pendiente' : 'completada'}">
                ${task.completed ? '<i class="fa-solid fa-check"></i>' : ''}
            </div>
            <div class="task-info">
                <div class="task-title">${escapeHtml(task.title)}</div>
                ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ''}
                <div class="task-meta">
                    <span class="task-date-badge ${dateBadgeClass}"><i class="fa-solid fa-calendar-day"></i> ${formatDate(task.date)}</span>
                    <span class="task-priority-badge ${task.priority}">${PRIORITY_LABELS[task.priority]}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="task-btn task-btn-edit" data-id="${task.id}" title="Editar"><i class="fa-solid fa-pen"></i></button>
                <button class="task-btn task-btn-delete" data-id="${task.id}" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
            </div>
        `;

        DOM.tasksList.appendChild(el);
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function updateStats() {
    const today = getToday();
    const todayTasks = tasks.filter((t) => t.date === today);
    const todayCompleted = todayTasks.filter((t) => t.completed).length;
    const totalPending = tasks.filter((t) => !t.completed).length;
    const totalCompleted = tasks.filter((t) => t.completed).length;

    // Stats
    DOM.statToday.textContent = todayTasks.length;
    DOM.statPending.textContent = totalPending;
    DOM.statCompleted.textContent = totalCompleted;

    // Progress bar
    const percentage = todayTasks.length > 0
        ? Math.round((todayCompleted / todayTasks.length) * 100)
        : 0;

    DOM.progressPercentage.textContent = `${percentage}%`;
    DOM.progressBar.style.width = `${percentage}%`;
    DOM.progressDetail.textContent = `${todayCompleted} de ${todayTasks.length} tareas completadas`;
}

function updatePageInfo() {
    const titles = {
        today: 'Hoy',
        calendar: 'Calendario Mensual',
        tomorrow: 'Mañana',
        week: 'Esta semana',
        all: 'Todas las tareas',
        completed: 'Completadas',
        pending: 'Pendientes',
    };

    const tasksTitles = {
        today: 'Tareas de hoy',
        calendar: 'Calendario Mensual',
        tomorrow: 'Tareas de mañana',
        week: 'Tareas de la semana',
        all: 'Todas las tareas',
        completed: 'Tareas completadas',
        pending: 'Tareas pendientes',
    };

    DOM.pageTitle.textContent = titles[currentView] || 'Hoy';
    DOM.tasksTitle.textContent = tasksTitles[currentView] || 'Tareas';

    const today = new Date();
    DOM.pageDate.textContent = today.toLocaleDateString('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });
}

// Store userName for greeting
let currentUserName = 'Marti';

function updateGreeting() {
    DOM.greetingText.innerHTML = getGreeting(currentUserName);
    DOM.greetingSub.innerHTML = getGreetingSub();
}

function updateQuote() {
    const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    DOM.motivationalQuote.querySelector('.quote-text').innerHTML = randomQuote;
}

// ===== PREFERENCES MODAL =====

function openPreferencesModal() {
    // Llenar datos actuales
    DOM.prefName.value = currentUserName || '';
    DOM.prefEmail.textContent = currentUserEmail || '—';
    DOM.prefStartWeek.value = currentStartOfWeek;
    updateThemePickerUI(currentTheme);
    
    showModal(DOM.prefsModalOverlay);
    closeSidebar();
    setTimeout(() => DOM.prefName.focus(), 200);
}

function closePreferencesModal() {
    hideModal(DOM.prefsModalOverlay);
}

async function savePreferences() {
    if (!db || !currentUserId) return;
    
    DOM.btnPrefsSave.classList.add('loading');
    DOM.btnPrefsSave.disabled = true;
    
    const newName = DOM.prefName.value.trim() || 'Usuario';
    
    // Obtener el tema seleccionado del picker
    const activeSwatch = DOM.themePicker.querySelector('.theme-swatch.active');
    const newTheme = activeSwatch ? activeSwatch.dataset.theme : currentTheme;
    const newStartOfWeek = DOM.prefStartWeek.value;
    
    try {
        const fs = await loadFirestore();
        await fs.updateDoc(fs.doc(db, 'usuarios', currentUserId), {
            nombre: newName,
            tema: newTheme,
            inicioSemana: newStartOfWeek,
        });
        
        // Actualizar estado local
        currentUserName = newName;
        currentStartOfWeek = newStartOfWeek;
        applyTheme(newTheme);
        
        // Actualizar vistas que dependen de estos datos
        if (calendarMethods) {
            calendarMethods.updateCalendarTasks(tasks, currentStartOfWeek);
        }
        renderTasks(); // getEndOfWeek can change task list view
        updatePageInfo();
        
        // Actualizar la UI del saludo
        updateGreeting();
        
        closePreferencesModal();
        showToast('Preferencias guardadas', '<i class="fa-solid fa-check"></i>');
    } catch (error) {
        console.error('Error saving preferences:', error);
        showToast('Error al guardar preferencias', '<i class="fa-solid fa-circle-xmark"></i>');
    } finally {
        DOM.btnPrefsSave.classList.remove('loading');
        DOM.btnPrefsSave.disabled = false;
    }
}

function renderAll() {
    updateGreeting();
    updatePageInfo();
    updateStats();
    renderTasks();
    if (calendarMethods) {
        calendarMethods.updateCalendarTasks(tasks);
    }
}

// ===== MODAL HANDLING =====

function openAddModal() {
    DOM.modalTitle.textContent = 'Nueva tarea';
    DOM.btnSave.textContent = 'Guardar tarea';
    DOM.taskForm.reset();
    DOM.taskIdInput.value = '';
    DOM.taskDateInput.value = getToday();
    DOM.taskPriorityInput.value = 'medium';
    showModal(DOM.modalOverlay);
    setTimeout(() => DOM.taskTitleInput.focus(), 200);
}

function openEditModal(taskId) {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    DOM.modalTitle.textContent = 'Editar tarea';
    DOM.btnSave.textContent = 'Actualizar';
    DOM.taskIdInput.value = task.id;
    DOM.taskTitleInput.value = task.title;
    DOM.taskDescInput.value = task.description;
    DOM.taskDateInput.value = task.date;
    DOM.taskPriorityInput.value = task.priority;
    showModal(DOM.modalOverlay);
    setTimeout(() => DOM.taskTitleInput.focus(), 200);
}

function showModal(overlay) {
    overlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function hideModal(overlay) {
    overlay.classList.remove('active');
    document.body.style.overflow = '';
}

function openDeleteModal(taskId) {
    taskToDelete = taskId;
    showModal(DOM.deleteModalOverlay);
}

// ===== TOAST =====

function showToast(message, icon = '<i class="fa-solid fa-check-circle"></i>') {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span> ${message}`;
    DOM.toastContainer.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-out');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// ===== SIDEBAR NAVIGATION =====

function setView(view) {
    currentView = view;
    currentFilter = 'all';
    
    localStorage.setItem('todo-view', view);

    // Update active nav
    $$('.nav-item').forEach((item) => {
        item.classList.toggle('active', item.dataset.view === view);
    });

    // Update active filter pill
    $$('.filter-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.dataset.filter === 'all');
    });

    const calendarSection = document.getElementById('calendar-section');
    const cardsSection = document.getElementById('dashboard-cards');
    const bottomGrid = document.querySelector('.dashboard-bottom-grid');
    const notesSection = document.getElementById('notes-section');

    if (view === 'calendar') {
        if (cardsSection) cardsSection.style.display = 'none';
        if (bottomGrid) bottomGrid.style.display = 'none';
        if (notesSection) notesSection.style.display = 'none';
        if (calendarSection) calendarSection.style.display = 'block';
    } else if (view === 'notes') {
        if (cardsSection) cardsSection.style.display = 'none';
        if (bottomGrid) bottomGrid.style.display = 'none';
        if (calendarSection) calendarSection.style.display = 'none';
        if (notesSection) notesSection.style.display = 'block';
    } else {
        if (cardsSection) cardsSection.style.display = 'grid';
        if (bottomGrid) bottomGrid.style.display = 'grid';
        if (calendarSection) calendarSection.style.display = 'none';
        if (notesSection) notesSection.style.display = 'none';
    }

    // Fix for ensuring correct grid display in desktop/mobile
    if (view !== 'calendar' && view !== 'notes') {
        if (window.innerWidth > 768) {
            if (bottomGrid) bottomGrid.style.display = 'grid';
            if (cardsSection) cardsSection.style.display = 'grid';
        } else {
            if (bottomGrid) bottomGrid.style.display = 'flex';
            if (cardsSection) cardsSection.style.display = 'flex';
        }
    }

    // Close sidebar on mobile
    closeSidebar();

    renderAll();
}

function openSidebar() {
    DOM.sidebar.classList.add('open');
    DOM.sidebarOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeSidebar() {
    DOM.sidebar.classList.remove('open');
    DOM.sidebarOverlay.classList.remove('active');
    document.body.style.overflow = '';
}

// ===== EVENT LISTENERS =====

function initEventListeners() {
    // Sidebar navigation
    $$('.nav-item').forEach((item) => {
        item.addEventListener('click', () => setView(item.dataset.view));
    });

    // Sidebar mobile
    DOM.menuToggle.addEventListener('click', openSidebar);
    DOM.sidebarClose.addEventListener('click', closeSidebar);
    DOM.sidebarOverlay.addEventListener('click', closeSidebar);

    // Sidebar collapse (desktop)
    if (DOM.sidebarToggleCollapse) {
        DOM.sidebarToggleCollapse.addEventListener('click', () => {
            const isCollapsed = document.body.classList.toggle('sidebar-collapsed');
            localStorage.setItem('sidebar-collapsed', isCollapsed);
        });
    }

    // Add task buttons
    DOM.btnAddTask.addEventListener('click', openAddModal);
    DOM.btnEmptyAdd.addEventListener('click', openAddModal);

    // Modal close
    DOM.modalClose.addEventListener('click', () => hideModal(DOM.modalOverlay));
    DOM.btnCancel.addEventListener('click', () => hideModal(DOM.modalOverlay));
    DOM.modalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.modalOverlay) hideModal(DOM.modalOverlay);
    });

    // Delete modal
    DOM.deleteModalClose.addEventListener('click', () => hideModal(DOM.deleteModalOverlay));
    DOM.btnDeleteCancel.addEventListener('click', () => hideModal(DOM.deleteModalOverlay));
    DOM.deleteModalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.deleteModalOverlay) hideModal(DOM.deleteModalOverlay);
    });

    DOM.btnDeleteConfirm.addEventListener('click', async () => {
        if (taskToDelete) {
            await deleteTask(taskToDelete);
            taskToDelete = null;
            hideModal(DOM.deleteModalOverlay);
            showToast('Tarea eliminada', '<i class="fa-solid fa-trash"></i>');
        }
    });

    // Form submit
    DOM.taskForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        DOM.btnSave.classList.add('loading');
        DOM.btnSave.disabled = true;

        const data = {
            title: DOM.taskTitleInput.value,
            description: DOM.taskDescInput.value,
            date: DOM.taskDateInput.value,
            priority: DOM.taskPriorityInput.value,
        };

        const editId = DOM.taskIdInput.value;

        try {
            if (editId) {
                await updateTask(editId, data);
                showToast('Tarea actualizada', '<i class="fa-solid fa-pen"></i>');
            } else {
                await addTask(data);
                showToast('¡Tarea agregada!', '<i class="fa-regular fa-star"></i>');
            }
            hideModal(DOM.modalOverlay);
        } catch (error) {
            console.error('Error guardando la tarea:', error);
            showToast('Error al guardar la tarea', '<i class="fa-solid fa-circle-xmark"></i>');
        } finally {
            DOM.btnSave.classList.remove('loading');
            DOM.btnSave.disabled = false;
        }
    });

    // Filter pills
    $$('.filter-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
            currentFilter = pill.dataset.filter;
            $$('.filter-pill').forEach((p) => p.classList.toggle('active', p === pill));
            renderTasks();
        });
    });

    // Task list event delegation
    DOM.tasksList.addEventListener('click', async (e) => {
        const checkbox = e.target.closest('.task-checkbox');
        const editBtn = e.target.closest('.task-btn-edit');
        const deleteBtn = e.target.closest('.task-btn-delete');

        if (checkbox) {
            checkbox.classList.add('loading');
            checkbox.style.pointerEvents = 'none';
            
            const task = await toggleTask(checkbox.dataset.id);
            
            // Clean up strictly in case the update fails and DOM isn't rebuilt
            checkbox.classList.remove('loading');
            checkbox.style.pointerEvents = '';

            // We should only show toast if it successfully toggled to completed, 
            // the toggleTask doesn't return strongly typed success but if renderAll succeeds it's fine.
            if (task && task.completed) {
                showToast('¡Tarea completada!', '<i class="fa-solid fa-check"></i>');
            }
        }

        if (editBtn) {
            openEditModal(editBtn.dataset.id);
        }

        if (deleteBtn) {
            openDeleteModal(deleteBtn.dataset.id);
        }
    });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            hideModal(DOM.modalOverlay);
            hideModal(DOM.deleteModalOverlay);
            hideModal(DOM.prefsModalOverlay);
            closeSidebar();
        }

        // Ctrl+N or Cmd+N to add new task
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            openAddModal();
        }
    });

    // Preferences modal
    DOM.btnPreferences.addEventListener('click', openPreferencesModal);
    DOM.prefsModalClose.addEventListener('click', closePreferencesModal);
    DOM.btnPrefsCancel.addEventListener('click', closePreferencesModal);
    DOM.prefsModalOverlay.addEventListener('click', (e) => {
        if (e.target === DOM.prefsModalOverlay) closePreferencesModal();
    });
    DOM.btnPrefsSave.addEventListener('click', savePreferences);

    // Theme picker: preview on click (antes de guardar)
    DOM.themePicker.querySelectorAll('.theme-swatch').forEach(swatch => {
        swatch.addEventListener('click', () => {
            DOM.themePicker.querySelectorAll('.theme-swatch').forEach(s => s.classList.remove('active'));
            swatch.classList.add('active');
            // Preview inmediato del tema
            applyTheme(swatch.dataset.theme);
        });
    });
}

// ===== INITIALIZATION (called by auth.js) =====

/**
 * Inicializa la app con la conexión a Firestore y el ID del usuario.
 * Llamado desde auth.js después de verificar la autenticación.
 * @param {Object} firestore - Instancia de Firestore
 * @param {string} userId - UID del usuario autenticado
 * @param {string} userName - Nombre del usuario a mostrar
 */
window.initApp = async function (firestore, userId, userName, userEmail, userTheme, userStartWeek) {
    db = firestore;
    currentUserId = userId;
    currentUserName = userName || 'Usuario';
    currentUserEmail = userEmail || '';
    currentStartOfWeek = userStartWeek || 'sunday';
    
    // Aplicar tema del usuario (desde Firestore)
    if (userTheme) {
        applyTheme(userTheme);
    }

    updateQuote();
    initEventListeners();

    // Set default date min to today
    DOM.taskDateInput.min = getToday();

    // Cargar tareas del usuario desde Firestore
    await loadTasksFromFirestore();

    try {
        const cal = await import('./calendar.js');
        calendarMethods = cal;
        cal.initCalendar(tasks, {
            onTasksUpdated: renderAll,
            onNeedsContextUpdate: {
                openAddModal: (date) => {
                    openAddModal();
                    if (date) DOM.taskDateInput.value = date;
                },
                toggleTask: toggleTask
            }
        }, currentStartOfWeek);
    } catch (e) {
        console.error("Error loading calendar: ", e);
    }
    
    // Iniciar Módulo de Notas
    try {
        const notesObj = await import('./notes.js');
        notesObj.initNotes(db, userId);
    } catch (e) {
        console.error("Error loading notes: ", e);
    }
    
    // Restaurar vista previa almacenada o usar 'today'
    const savedView = localStorage.getItem('todo-view') || 'today';
    setView(savedView);

    // Ocultar pantalla de carga global
    const globalLoader = document.getElementById('global-loader');
    if (globalLoader) {
        globalLoader.classList.add('hidden');
        // Remover del DOM despues de la animacion
        setTimeout(() => globalLoader.remove(), 500);
    }
};

/**
 * Limpia el estado de la app (llamado al cerrar sesión)
 */
window.clearApp = function () {
    tasks = [];
    currentUserId = null;
    db = null;
    currentUserEmail = '';
    
    import('./notes.js').then(n => n.clearNotes()).catch(e => {});
};

// Exponer applyTheme globalmente para auth.js
window.applyTheme = applyTheme;
