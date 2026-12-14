import React, { useState } from 'react';
import {
  Calendar,
  Check,
  ClipboardList,
  Pencil,
  Plus,
  Trash2,
} from '@animateicons/react/lucide';
import { formatTaskDate, isOverdue } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

const SECTION_TITLE_KEYS = {
  today: 'viewTodaySection',
  calendar: 'viewCalendarSection',
  tomorrow: 'viewTomorrowSection',
  week: 'viewWeekSection',
  all: 'viewAllSection',
  notes: 'viewNotesSection',
  completed: 'viewCompletedSection',
  pending: 'viewPendingSection',
};

const PRIORITY_KEYS = {
  low: 'priorityLow',
  medium: 'priorityMedium',
  high: 'priorityHigh',
};

export default function TaskList({
  currentView,
  tasks,
  filter,
  onFilterChange,
  onToggleTask,
  onEditTask,
  onDeleteTask,
  onAddTask,
}) {
  const { t, locale } = useI18n();
  const [togglingId, setTogglingId] = useState(null);
  const showFilterTabs =
    currentView !== 'completed' && currentView !== 'pending';
  const sectionTitle = t(SECTION_TITLE_KEYS[currentView] || 'viewTodaySection');

  const handleToggle = async (id) => {
    setTogglingId(id);
    try {
      await onToggleTask(id);
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <section aria-label={sectionTitle}>
      <div className="section-header">
        <h2 className="section-title">{sectionTitle}</h2>

        {showFilterTabs && (
          <div className="filter-tabs" role="tablist">
            {[
              { id: 'all', label: t('all') },
              { id: 'pending', label: t('pending') },
              { id: 'completed', label: t('completed') },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={filter === tab.id}
                className={`filter-tab ${filter === tab.id ? 'active' : ''}`}
                onClick={() => onFilterChange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <ClipboardList size={28} />
          </div>
          <h3 className="empty-title">{t('emptyTasksTitle')}</h3>
          <p className="empty-text">{t('emptyTasksText')}</p>
          <HoverButton
            type="button"
            className="btn-secondary"
            onClick={onAddTask}
            icon={Plus}
            iconSize={16}
          >
            {t('addTask')}
          </HoverButton>
        </div>
      ) : (
        <div className="tasks-list">
          {tasks.map((task, idx) => {
            const overdue = isOverdue(task.date) && !task.completed;
            return (
              <article
                key={task.id}
                className={`task-row ${task.completed ? 'completed' : ''}`}
                style={{ animationDelay: `${Math.min(idx, 10) * 35}ms` }}
              >
                <button
                  type="button"
                  className={`task-check ${task.completed ? 'checked' : ''} ${
                    togglingId === task.id ? 'loading' : ''
                  }`}
                  onClick={() => handleToggle(task.id)}
                  aria-label={task.title}
                  aria-pressed={task.completed}
                >
                  {task.completed && <Check size={14} />}
                </button>

                <div className="task-body">
                  <div className="task-title">{task.title}</div>
                  {task.description && (
                    <div className="task-desc">{task.description}</div>
                  )}
                  <div className="task-meta">
                    <span className={`task-date ${overdue ? 'overdue' : ''}`}>
                      <Calendar size={13} />
                      {formatTaskDate(
                        task.date,
                        locale,
                        t('today'),
                        t('tomorrow')
                      )}
                    </span>
                    <span className="priority-tag">
                      <span className={`priority-dot ${task.priority}`} />
                      {t(PRIORITY_KEYS[task.priority] || 'priorityMedium')}
                    </span>
                  </div>
                </div>

                <div className="task-actions">
                  <HoverButton
                    type="button"
                    className="icon-btn"
                    onClick={() => onEditTask(task)}
                    title={t('editTask')}
                    aria-label={`${t('editTask')} ${task.title}`}
                    icon={Pencil}
                    iconSize={16}
                  />
                  <HoverButton
                    type="button"
                    className="icon-btn danger"
                    onClick={() => onDeleteTask(task.id)}
                    title={t('delete')}
                    aria-label={`${t('delete')} ${task.title}`}
                    icon={Trash2}
                    iconSize={16}
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
