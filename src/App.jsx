import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pin, Plus } from '@animateicons/react/lucide';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import { ToastProvider, useToast } from './contexts/ToastContext';
import { useTasks } from './hooks/useTasks';
import { useNotes } from './hooks/useNotes';
import { usePomodoro } from './hooks/usePomodoro';
import { PRIORITY_ORDER } from './constants/editorial';
import {
  getEndOfWeek,
  getGreetingKey,
  getGreetingSubKey,
  getToday,
  getTomorrow,
} from './utils/dates';
import AuthPage from './components/AuthPage';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import BentoHeader from './components/BentoHeader';
import HoverButton from './components/HoverButton';
import DashboardSummary from './components/DashboardSummary';
import TaskList from './components/TaskList';
import PomodoroPanel from './components/PomodoroPanel';
import NoteCard from './components/NoteCard';
import NotesView from './components/NotesView';
import CalendarView from './components/CalendarView';
import TaskModal from './components/TaskModal';
import DeleteModal from './components/DeleteModal';
import PreferencesModal from './components/PreferencesModal';
import AmbientBackdrop from './components/AmbientBackdrop';

function Workspace() {
  const {
    user,
    profile,
    loading: authLoading,
    needsVerification,
    logout,
    updatePreferences,
    updatePomodoroSettings,
  } = useAuth();
  const { showToast } = useToast();
  const { t } = useI18n();

  const { tasks, addTask, updateTask, deleteTask, toggleTask } = useTasks(
    user?.uid
  );
  const {
    notes,
    pinnedNotes,
    createNote,
    updateNoteContent,
    togglePinNote,
    changeNoteColor,
    deleteNote,
  } = useNotes(user?.uid);

  const [currentView, setCurrentView] = useState(
    () => localStorage.getItem('todo-view') || 'today'
  );
  const [filter, setFilter] = useState('all');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem('sidebar-collapsed') === 'true'
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [defaultModalDate, setDefaultModalDate] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [previewLayout, setPreviewLayout] = useState(null);
  const pomodoro = usePomodoro(profile.pomodoroSettings);

  const activeLayout = previewLayout || profile.layout || 'bento';

  const quotes = t('quotes');
  const [quoteIdx] = useState(() =>
    Math.floor(Math.random() * quotes.length)
  );
  const bentoQuote = quotes[quoteIdx] || quotes[0];

  const handleSelectView = useCallback((view) => {
    setCurrentView(view);
    setFilter('all');
    localStorage.setItem('todo-view', view);
    setMobileMenuOpen(false);
  }, []);

  const handleToggleCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar-collapsed', String(next));
      return next;
    });
  }, []);

  const openNewTaskModal = useCallback((dateStr = null) => {
    setEditingTask(null);
    setDefaultModalDate(dateStr);
    setTaskModalOpen(true);
  }, []);

  const openEditTaskModal = useCallback((task) => {
    setEditingTask(task);
    setDefaultModalDate(null);
    setTaskModalOpen(true);
  }, []);

  // Global keyboard shortcuts (Escape & Ctrl/Cmd+N)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setTaskModalOpen(false);
        setDeleteTargetId(null);
        setPrefsOpen(false);
        setMobileMenuOpen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n' && user) {
        e.preventDefault();
        openNewTaskModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user, openNewTaskModal]);

  const counts = useMemo(() => {
    const today = getToday();
    const tomorrow = getTomorrow();
    const endOfWeek = getEndOfWeek(profile.inicioSemana);
    return {
      today: tasks.filter((t) => t.date === today && !t.completed).length,
      tomorrow: tasks.filter((t) => t.date === tomorrow && !t.completed).length,
      week: tasks.filter(
        (t) => t.date >= today && t.date <= endOfWeek && !t.completed
      ).length,
      all: tasks.length,
      notes: notes.length,
      completed: tasks.filter((t) => t.completed).length,
      pending: tasks.filter((t) => !t.completed).length,
    };
  }, [tasks, notes.length, profile.inicioSemana]);

  const filteredTasks = useMemo(() => {
    const today = getToday();
    const tomorrow = getTomorrow();
    const endOfWeek = getEndOfWeek(profile.inicioSemana);

    let list = [...tasks];
    switch (currentView) {
      case 'today':
        list = list.filter((t) => t.date === today);
        break;
      case 'tomorrow':
        list = list.filter((t) => t.date === tomorrow);
        break;
      case 'week':
        list = list.filter((t) => t.date >= today && t.date <= endOfWeek);
        break;
      case 'completed':
        list = list.filter((t) => t.completed);
        break;
      case 'pending':
        list = list.filter((t) => !t.completed);
        break;
      default:
        break;
    }

    if (currentView !== 'completed' && currentView !== 'pending') {
      if (filter === 'pending') list = list.filter((t) => !t.completed);
      if (filter === 'completed') list = list.filter((t) => t.completed);
    }

    list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const pDiff =
        (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1);
      if (pDiff !== 0) return pDiff;
      return a.date.localeCompare(b.date);
    });

    return list;
  }, [tasks, currentView, filter, profile.inicioSemana]);

  const handleSaveTask = async (data, editId) => {
    try {
      if (editId) {
        await updateTask(editId, data);
        showToast(t('toastTaskUpdated'), 'edit');
      } else {
        await addTask(data);
        showToast(t('toastTaskAdded'), 'check');
      }
    } catch (err) {
      console.error('Error saving task:', err);
      showToast(t('toastTaskSaveError'), 'error');
      throw err;
    }
  };

  const handleToggleTask = async (id) => {
    try {
      const updated = await toggleTask(id);
      if (updated?.completed) {
        showToast(t('toastTaskCompleted'), 'check');
      }
    } catch (err) {
      console.error('Error toggling task:', err);
      showToast(t('toastTaskToggleError'), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await deleteTask(deleteTargetId);
      showToast(t('toastTaskDeleted'), 'trash');
    } catch (err) {
      console.error('Error deleting task:', err);
      showToast(t('toastTaskDeleteError'), 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="global-loader" role="status" aria-label="Cargando">
        <span className="loader-mark">To Do</span>
        <div className="loader-bar" />
      </div>
    );
  }

  if (!user || needsVerification) {
    return <AuthPage />;
  }

  const isTaskDashboard =
    currentView !== 'calendar' && currentView !== 'notes';

  const todayStr = getToday();
  const todayTasksCount = tasks.filter((t) => t.date === todayStr).length;
  const todayCompletedCount = tasks.filter(
    (t) => t.date === todayStr && t.completed
  ).length;
  const todayPct =
    todayTasksCount > 0
      ? Math.round((todayCompletedCount / todayTasksCount) * 100)
      : 0;

  return (
    <div
      className={
        activeLayout === 'bento'
          ? 'bento-shell'
          : `app-shell ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`
      }
    >
      {activeLayout === 'sidebar' ? (
        <Sidebar
          currentView={currentView}
          onSelectView={handleSelectView}
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleCollapse}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenPreferences={() => {
            setPrefsOpen(true);
            setMobileMenuOpen(false);
          }}
          onLogout={logout}
          counts={counts}
        />
      ) : (
        <BentoHeader
          currentView={currentView}
          onSelectView={handleSelectView}
          onOpenPreferences={() => setPrefsOpen(true)}
          onLogout={logout}
          counts={counts}
        />
      )}

      <main className={activeLayout === 'bento' ? 'bento-main' : 'main-content'}>
        {activeLayout === 'sidebar' && (
          <TopBar
            currentView={currentView}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            onNewTask={() => openNewTaskModal()}
          />
        )}

        {currentView === 'calendar' && (
          <div className={activeLayout === 'bento' ? 'bento-card bento-full' : ''}>
            <CalendarView
              tasks={tasks}
              startOfWeek={profile.inicioSemana}
              onToggleTask={handleToggleTask}
              onOpenAddForDate={(dateStr) => openNewTaskModal(dateStr)}
            />
          </div>
        )}

        {currentView === 'notes' && (
          <div className={activeLayout === 'bento' ? 'bento-card bento-full' : ''}>
            <NotesView
              notes={notes}
              onCreateNote={createNote}
              onContentChange={updateNoteContent}
              onTogglePin={togglePinNote}
              onChangeColor={changeNoteColor}
              onDeleteNote={deleteNote}
            />
          </div>
        )}

        {isTaskDashboard && activeLayout === 'sidebar' && (
          <>
            <DashboardSummary userName={profile.nombre} tasks={tasks} />

            <div className="workspace-grid">
              <TaskList
                currentView={currentView}
                tasks={filteredTasks}
                filter={filter}
                onFilterChange={setFilter}
                onToggleTask={handleToggleTask}
                onEditTask={openEditTaskModal}
                onDeleteTask={(id) => setDeleteTargetId(id)}
                onAddTask={() => openNewTaskModal()}
              />

              <div className="rail-column">
                <PomodoroPanel
                  pomodoro={pomodoro}
                  onSaveSettings={updatePomodoroSettings}
                />

                {pinnedNotes.length > 0 && (
                  <section aria-label="Notas fijadas">
                    <div className="pinned-section-header">
                      <Pin size={14} />
                      <span>{t('pinnedNotes')}</span>
                    </div>
                    <div className="pinned-notes-stack">
                      {pinnedNotes.map((note) => (
                        <NoteCard
                          key={note.id}
                          note={note}
                          onContentChange={updateNoteContent}
                          onTogglePin={togglePinNote}
                          onChangeColor={changeNoteColor}
                          onDelete={deleteNote}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            </div>
          </>
        )}

        {isTaskDashboard && activeLayout === 'bento' && (
          <div className="bento-grid">
            {/* 1. Greeting + Daily Progress (wide) */}
            <section className="bento-card bento-greeting">
              <span className="bento-kicker">
                {t(
                  {
                    today: 'viewTodayTitle',
                    tomorrow: 'viewTomorrowTitle',
                    week: 'viewWeekTitle',
                    all: 'viewAllTitle',
                    completed: 'viewCompletedTitle',
                    pending: 'viewPendingTitle',
                  }[currentView] || 'viewTodayTitle'
                )}
              </span>
              <h1 className="bento-hero-title">
                {t(getGreetingKey(), { name: profile.nombre })}
              </h1>
              <p className="greeting-sub">{t(getGreetingSubKey())}</p>

              <div className="progress-block" style={{ marginTop: 'auto', paddingTop: '20px' }}>
                <div className="progress-meta">
                  <span>
                    {t('progressDetail', {
                      done: todayCompletedCount,
                      total: todayTasksCount,
                    })}
                  </span>
                  <span className="progress-pct">{todayPct}%</span>
                </div>
                <div
                  className="progress-track"
                  role="progressbar"
                  aria-valuenow={todayPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className="progress-fill" style={{ width: `${todayPct}%` }} />
                </div>
              </div>
            </section>

            {/* 2. Stats + Quote */}
            <section className="bento-card bento-stats">
              <div className="bento-stats-grid">
                <div className="bento-stat-box">
                  <span className="bento-stat-num">{todayTasksCount}</span>
                  <span className="metric-label">{t('today')}</span>
                </div>
                <div className="bento-stat-box">
                  <span className="bento-stat-num">{counts.pending}</span>
                  <span className="metric-label">{t('pending')}</span>
                </div>
                <div className="bento-stat-box">
                  <span className="bento-stat-num">{counts.completed}</span>
                  <span className="metric-label">{t('completed')}</span>
                </div>
              </div>
              <p className="bento-quote">{bentoQuote}</p>
            </section>

            {/* 3. Main Tasks Card (large) */}
            <div className="bento-card bento-tasks">
              <TaskList
                currentView={currentView}
                tasks={filteredTasks}
                filter={filter}
                onFilterChange={setFilter}
                onToggleTask={handleToggleTask}
                onEditTask={openEditTaskModal}
                onDeleteTask={(id) => setDeleteTargetId(id)}
                onAddTask={() => openNewTaskModal()}
              />
            </div>

            {/* 4. Pomodoro Card */}
            <div className="bento-pomodoro">
              <PomodoroPanel
                pomodoro={pomodoro}
                onSaveSettings={updatePomodoroSettings}
              />
            </div>

            {/* 5. Pinned Notes / Quick Notes Card */}
            <section className="bento-card bento-notes" aria-label={t('pinnedNotes')}>
              <div className="panel-header" style={{ marginBottom: '12px' }}>
                <div className="panel-title-group">
                  <Pin size={15} style={{ color: 'var(--accent)' }} />
                  <h3 className="panel-title">{t('pinnedNotes')}</h3>
                </div>
              </div>

              {pinnedNotes.length === 0 ? (
                <div className="bento-notes-empty">
                  <p>{t('noPinnedNotes')}</p>
                  <HoverButton
                    type="button"
                    className="btn-secondary"
                    onClick={async () => {
                      await createNote();
                      handleSelectView('notes');
                    }}
                    icon={Plus}
                    iconSize={14}
                  >
                    {t('createNote')}
                  </HoverButton>
                </div>
              ) : (
                <div className="pinned-notes-stack">
                  {pinnedNotes.map((note) => (
                    <NoteCard
                      key={note.id}
                      note={note}
                      onContentChange={updateNoteContent}
                      onTogglePin={togglePinNote}
                      onChangeColor={changeNoteColor}
                      onDelete={deleteNote}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <TaskModal
        isOpen={taskModalOpen}
        editingTask={editingTask}
        defaultDate={defaultModalDate}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
      />

      <DeleteModal
        isOpen={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleConfirmDelete}
      />

      <PreferencesModal
        isOpen={prefsOpen}
        profile={profile}
        onClose={() => {
          setPreviewLayout(null);
          setPrefsOpen(false);
        }}
        onSave={updatePreferences}
        onPreviewLayout={(nextLayout) => setPreviewLayout(nextLayout)}
      />
    </div>
  );
}

export default function App() {
  return (
    <I18nProvider>
      <ToastProvider>
        <AuthProvider>
          <AmbientBackdrop />
          <Workspace />
        </AuthProvider>
      </ToastProvider>
    </I18nProvider>
  );
}
