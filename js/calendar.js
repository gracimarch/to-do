/* ====================================================
   To Do · Calendar Module
   Maneja la lógica, renderizado e interacción del calendario mensual
   ==================================================== */

// Variables de estado del calendario
let currentDate = new Date(); // Fecha que determina mes y año expuesto
let today = new Date();       // Fecha actual real
let allTasks = [];
let weekStart = 'sunday';
let reRenderTasksCallback = null;
let updateDependenciesCallback = null;

// Nombres de los meses y días
const MONTH_NAMES = [
    'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
    'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];
const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

// Referencias al DOM del calendario
const DOM_CALENDAR = {
    section: document.createElement('section'),
    modal: document.createElement('div')
};

// ==========================================
// 1. INICIALIZACIÓN
// ==========================================
export function initCalendar(tasks, callbacks, startOfWeek = 'sunday') {
    allTasks = tasks;
    weekStart = startOfWeek;
    if (callbacks) {
        reRenderTasksCallback = callbacks.onTasksUpdated || null;
        updateDependenciesCallback = callbacks.onNeedsContextUpdate || null;
    }

    injectCalendarHTML();
    injectModalHTML();

    // Setup listeners
    document.getElementById('calendar-prev')?.addEventListener('click', () => changeMonth(-1));
    document.getElementById('calendar-next')?.addEventListener('click', () => changeMonth(1));
    document.getElementById('cal-btn-today')?.addEventListener('click', () => {
        currentDate = new Date();
        renderCalendar();
    });

    renderCalendar();
}

// Para actualizar la data externa sin recargar 
export function updateCalendarTasks(tasks, startOfWeek = null) {
    allTasks = tasks;
    if (startOfWeek) {
        weekStart = startOfWeek;
    }
    renderCalendar(); // Re-render de la vista de calendario
}

// ==========================================
// 2. INYECCIÓN DEL HTML (DOM Builder)
// ==========================================
function injectCalendarHTML() {
    const mainContent = document.getElementById('main-content');

    // Si ya existe, no lo creamos de nuevo
    if (document.getElementById('calendar-section')) return;

    const calendarSectionHTML = `
        <div class="calendar-layout-grid">
            <div class="calendar-main-column">
                <div class="calendar-header">
                    <div class="calendar-title-group">
                        <h2 class="calendar-title" id="calendar-month-year">...</h2>
                    </div>
                    <div class="calendar-actions">
                        <button class="cal-btn" id="cal-btn-today">Hoy</button>
                        <button class="cal-btn cal-nav-btn" id="calendar-prev" aria-label="Mes anterior"><i class="fa-solid fa-chevron-left"></i></button>
                        <button class="cal-btn cal-nav-btn" id="calendar-next" aria-label="Mes siguiente"><i class="fa-solid fa-chevron-right"></i></button>
                    </div>
                </div>
                <div class="calendar-grid">
                    <div class="calendar-weekdays">
                        ${DAY_NAMES.map(day => `<div class="weekday">${day}</div>`).join('')}
                    </div>
                    <div class="calendar-days" id="calendar-days">
                        <!-- Se inyecta con JS -->
                    </div>
                </div>
            </div>
            <div class="calendar-side-column">
                <h3 class="cal-side-title">Próximas tareas</h3>
                <div id="cal-upcoming-tasks-list" class="cal-upcoming-list">
                    <!-- Se inyecta con JS -->
                </div>
            </div>
        </div>
    `;

    DOM_CALENDAR.section.id = 'calendar-section';
    DOM_CALENDAR.section.className = 'calendar-section';
    DOM_CALENDAR.section.style.display = 'none'; // Por defecto oculto
    DOM_CALENDAR.section.innerHTML = calendarSectionHTML;

    mainContent.appendChild(DOM_CALENDAR.section);
}

function injectModalHTML() {
    if (document.getElementById('calendar-day-modal-overlay')) return;

    const modalHTML = `
        <div class="modal modal-calendar-day" id="calendar-day-modal" role="dialog" aria-modal="true">
            <div class="modal-header">
                <h2 class="modal-title" id="calendar-day-modal-title">Tareas del día</h2>
                <button class="modal-close" id="calendar-day-modal-close" aria-label="Cerrar modal">✕</button>
            </div>
            <div class="calendar-day-tasks-list" id="calendar-day-tasks-list">
                <!-- Tareas -->
            </div>
            <div class="form-actions" style="margin-top: 20px;">
                <button class="btn btn-save" id="btn-calendar-add-task">+ Añadir tarea para este día</button>
            </div>
        </div>
    `;

    DOM_CALENDAR.modal.id = 'calendar-day-modal-overlay';
    DOM_CALENDAR.modal.className = 'modal-overlay';
    DOM_CALENDAR.modal.innerHTML = modalHTML;
    document.body.appendChild(DOM_CALENDAR.modal);

    document.getElementById('calendar-day-modal-close').addEventListener('click', closeDayModal);
    DOM_CALENDAR.modal.addEventListener('click', (e) => {
        if (e.target === DOM_CALENDAR.modal) closeDayModal();
    });
}

// ==========================================
// 3. LOGICA Y RENDERIZADO DEL MES
// ==========================================
function changeMonth(delta) {
    currentDate.setMonth(currentDate.getMonth() + delta);
    renderCalendar();
}

function renderCalendar() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    let firstDayIndex = new Date(year, month, 1).getDay(); // 0(Dom) a 6(Sab)
    if (weekStart === 'monday') {
        firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    }
    
    const lastDateObj = new Date(year, month + 1, 0);
    const lastDate = lastDateObj.getDate();

    // Cabecera
    document.getElementById('calendar-month-year').textContent = `${MONTH_NAMES[month]} ${year}`;

    // Update days header based on weekStart
    const dayNamesArray = weekStart === 'monday'
        ? ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']
        : ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    
    const weekdaysContainer = document.querySelector('.calendar-weekdays');
    if (weekdaysContainer) {
        weekdaysContainer.innerHTML = dayNamesArray.map(day => `<div class="weekday">${day}</div>`).join('');
    }

    const daysContainer = document.getElementById('calendar-days');
    if (!daysContainer) return;

    let daysHTML = '';

    // Días del mes anterior (espacios grises)
    const prevMonthLastDateObj = new Date(year, month, 0);
    const prevMonthLastDate = prevMonthLastDateObj.getDate();

    for (let x = firstDayIndex; x > 0; x--) {
        const pDate = prevMonthLastDate - x + 1;
        daysHTML += `<div class="calendar-day other-month"><span class="day-number">${pDate}</span></div>`;
    }

    // Días del mes
    for (let i = 1; i <= lastDate; i++) {
        // Formatear a YYYY-MM-DD para comparar fácil
        const loopDate = new Date(year, month, i);
        // Evitamos zona horaria tricky construyendo el string manual:
        const yStr = loopDate.getFullYear();
        const mStr = String(loopDate.getMonth() + 1).padStart(2, '0');
        const dStr = String(loopDate.getDate()).padStart(2, '0');
        const dateString = `${yStr}-${mStr}-${dStr}`;

        // Chequear si es hoy
        const isToday =
            today.getDate() === i &&
            today.getMonth() === month &&
            today.getFullYear() === year;

        // Buscar tareas para esta fecha
        const dayTasks = allTasks.filter(t => t.date === dateString);

        let indicatorsHTML = '';
        if (dayTasks.length > 0) {
            const MAX_PILLS = 3;
            // Ordenar: no completadas primero, luego prioridad Alta, Media, Baja
            const sortedTasks = [...dayTasks].sort((a, b) => {
                if (a.completed !== b.completed) return a.completed ? 1 : -1;
                const p = { high: 0, medium: 1, low: 2 };
                return p[a.priority] - p[b.priority];
            });

            const visibleTasks = sortedTasks.slice(0, MAX_PILLS);
            const hiddenCount = sortedTasks.length - MAX_PILLS;

            const pills = visibleTasks.map(t => {
                const statusClass = t.completed ? 'completed' : `priority-${t.priority}`;
                const safeTitle = t.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
                return `<div class="cal-task-pill ${statusClass}" title="${safeTitle}">${safeTitle}</div>`;
            }).join('');

            const morePill = hiddenCount > 0 ? `<div class="cal-task-pill more-pill">+${hiddenCount} más</div>` : '';
            indicatorsHTML = `<div class="cal-pills-container">\n${pills}\n${morePill}</div>`;
        }

        const todayClass = isToday ? 'is-today' : '';
        const hasTasksClass = dayTasks.length > 0 ? 'has-tasks' : '';

        daysHTML += `
            <div class="calendar-day ${todayClass} ${hasTasksClass}" data-date="${dateString}">
                <span class="day-number">${i}</span>
                ${indicatorsHTML}
            </div>
        `;
    }

    const totalCells = firstDayIndex + lastDate;
    const remainingCells = totalCells % 7 === 0 ? 0 : 7 - (totalCells % 7);

    // Días del mes siguiente
    for (let j = 1; j <= remainingCells; j++) {
        daysHTML += `<div class="calendar-day other-month"><span class="day-number">${j}</span></div>`;
    }

    daysContainer.innerHTML = daysHTML;

    document.querySelectorAll('.calendar-day').forEach(dayEl => {
        if (!dayEl.classList.contains('other-month')) {
            dayEl.addEventListener('click', () => {
                openDayModal(dayEl.dataset.date);
            });
        }
    });

    renderUpcomingTasks();
}

function renderUpcomingTasks() {
    const container = document.getElementById('cal-upcoming-tasks-list');
    if (!container) return;

    // Get today's date string YYYY-MM-DD
    const yStr = today.getFullYear();
    const mStr = String(today.getMonth() + 1).padStart(2, '0');
    const dStr = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yStr}-${mStr}-${dStr}`;

    // Get tomorrow's date string
    const tmw = new Date(today);
    tmw.setDate(tmw.getDate() + 1);
    const tmwY = tmw.getFullYear();
    const tmwM = String(tmw.getMonth() + 1).padStart(2, '0');
    const tmwD = String(tmw.getDate()).padStart(2, '0');
    const tomorrowStr = `${tmwY}-${tmwM}-${tmwD}`;

    // Filter pending tasks from today onwards
    let upcoming = allTasks.filter(t => !t.completed && t.date >= todayStr);

    // Sort by date, then priority
    const P_ORDER = { high: 0, medium: 1, low: 2 };
    upcoming.sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return P_ORDER[a.priority] - P_ORDER[b.priority];
    });

    // Limit to 10 max
    upcoming = upcoming.slice(0, 10);

    if (upcoming.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="padding: 20px 10px; margin: 0; display: block;">
                <p class="empty-text">No hay tareas próximas.</p>
            </div>
        `;
        return;
    }

    let html = '';
    let currentGroup = '';

    upcoming.forEach(task => {
        let groupTitle = '';
        if (task.date === todayStr) groupTitle = 'Hoy';
        else if (task.date === tomorrowStr) groupTitle = 'Mañana';
        else {
            const parts = task.date.split('-');
            const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
            const cap = str => str.charAt(0).toUpperCase() + str.slice(1);
            groupTitle = cap(dObj.toLocaleDateString('es-AR', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', ''));
        }

        if (groupTitle !== currentGroup) {
            html += `<div class="cal-side-group-title">${groupTitle}</div>`;
            currentGroup = groupTitle;
        }

        const safeTitle = task.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");
        const formattedDate = new Date(task.date + 'T12:00:00').toLocaleDateString('es-AR', { month: 'short', day: '2-digit' });

        html += `
            <div class="cal-upcoming-card priority-${task.priority}" title="Ver tareas del día" data-date="${task.date}">
                <div class="cal-card-title">${safeTitle}</div>
                <div class="cal-card-date">${formattedDate}</div>
            </div>
        `;
    });

    container.innerHTML = html;

    // Add listeners to upcoming cards so clicking them opens the day modal
    container.querySelectorAll('.cal-upcoming-card').forEach(card => {
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
            // Ir al mes correspondiente al hacer click puede ser util pero para mantener simple,
            // si cambiamos currentDate y llamamos renderCalendar reseteamos la vista:
            const parts = card.dataset.date.split('-');
            currentDate = new Date(parts[0], parts[1] - 1, 1);
            renderCalendar(); // esto actualiza la grilla de fondo al mes de la tarea
            openDayModal(card.dataset.date);
        });
    });
}

// ==========================================
// 4. MODAL DEL DÍA
// ==========================================
let currentDayOpened = null;

function openDayModal(dateString) {
    currentDayOpened = dateString;

    // Formatear titulo amigable
    const parts = dateString.split('-');
    const dObj = new Date(parts[0], parts[1] - 1, parts[2]);
    const formattedTitle = dObj.toLocaleDateString('es-AR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
    });

    document.getElementById('calendar-day-modal-title').textContent = formattedTitle.charAt(0).toUpperCase() + formattedTitle.slice(1);

    renderDayModalTasks();

    DOM_CALENDAR.modal.classList.add('active');
    document.body.style.overflow = 'hidden';

    // Para crear tarea rápido en esa fecha
    const btnAdd = document.getElementById('btn-calendar-add-task');
    // Removemos viejos listeners para que no se apilen (clonando el nodo)
    const newBtnAdd = btnAdd.cloneNode(true);
    btnAdd.parentNode.replaceChild(newBtnAdd, btnAdd);

    newBtnAdd.addEventListener('click', () => {
        closeDayModal();
        if (updateDependenciesCallback && updateDependenciesCallback.openAddModal) {
            // Forzamos la fecha al abrir el general form
            updateDependenciesCallback.openAddModal(dateString);
        }
    });
}

function closeDayModal() {
    DOM_CALENDAR.modal.classList.remove('active');
    document.body.style.overflow = '';
    currentDayOpened = null;
}

function renderDayModalTasks() {
    if (!currentDayOpened) return;
    const taskListDiv = document.getElementById('calendar-day-tasks-list');

    const dayTasks = allTasks.filter(t => t.date === currentDayOpened);

    // Ordenar: primero no completadas, luego prioridad Alta, Media, Baja
    const P_ORDER = { high: 0, medium: 1, low: 2 };
    dayTasks.sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return P_ORDER[a.priority] - P_ORDER[b.priority];
    });

    if (dayTasks.length === 0) {
        taskListDiv.innerHTML = `
            <div class="empty-state" style="padding: 30px 10px; margin: 0;">
                <div class="empty-icon" style="font-size: 30px;"><i class="fa-solid fa-umbrella-beach"></i></div>
                <h3 class="empty-title" style="font-size: 16px;">Día libre</h3>
                <p class="empty-text">No tienes tareas para este día.</p>
            </div>
        `;
        return;
    }

    let html = '';
    dayTasks.forEach(task => {
        // Aprovechamos los mismos estilos del listado principal
        const completedClass = task.completed ? 'completed' : '';
        const priorityLabels = { low: 'Baja', medium: 'Media', high: 'Alta' };

        // Función auxiliar inline (equivalente al escapeHtml pero simple)
        const safeTitle = task.title.replace(/</g, "&lt;").replace(/>/g, "&gt;");

        html += `
            <div class="task-item priority-${task.priority} ${completedClass}" style="animation: none;">
                <div class="task-checkbox cal-modal-checkbox" data-id="${task.id}">
                    ${task.completed ? '<i class="fa-solid fa-check"></i>' : ''}
                </div>
                <div class="task-info">
                    <div class="task-title">${safeTitle}</div>
                    <div class="task-meta">
                        <span class="task-priority-badge ${task.priority}">${priorityLabels[task.priority]}</span>
                    </div>
                </div>
            </div>
        `;
    });

    taskListDiv.innerHTML = html;

    // Asignar los toggles en el modal de forma similar a app.js
    taskListDiv.querySelectorAll('.cal-modal-checkbox').forEach(chk => {
        chk.addEventListener('click', async () => {
            const taskId = chk.dataset.id;
            chk.classList.add('loading');
            chk.style.pointerEvents = 'none';
            if (updateDependenciesCallback && updateDependenciesCallback.toggleTask) {
                await updateDependenciesCallback.toggleTask(taskId);
                // The toggle task will update `allTasks` and call `updateCalendarTasks()` from app.js
                // So we just need to re-render the modal content here locally
                renderDayModalTasks();
            }
        });
    });
}
