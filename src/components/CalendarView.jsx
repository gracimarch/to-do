import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sun,
  X,
} from '@animateicons/react/lucide';
import { PRIORITY_ORDER } from '../constants/editorial';
import { getToday, getTomorrow } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

const PRIORITY_KEYS = {
  low: 'priorityLow',
  medium: 'priorityMedium',
  high: 'priorityHigh',
};

export default function CalendarView({
  tasks,
  startOfWeek,
  onToggleTask,
  onOpenAddForDate,
}) {
  const { t, locale } = useI18n();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState(null);

  const todayStr = getToday();
  const tomorrowStr = getTomorrow();

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthNames = t('months');
  const dayNames =
    startOfWeek === 'monday' ? t('weekdaysMonday') : t('weekdaysSunday');

  const calendarCells = useMemo(() => {
    let firstDayIndex = new Date(year, month, 1).getDay();
    if (startOfWeek === 'monday') {
      firstDayIndex = firstDayIndex === 0 ? 6 : firstDayIndex - 1;
    }

    const lastDate = new Date(year, month + 1, 0).getDate();
    const prevMonthLastDate = new Date(year, month, 0).getDate();
    const cells = [];

    for (let x = firstDayIndex; x > 0; x--) {
      cells.push({
        type: 'other',
        day: prevMonthLastDate - x + 1,
        key: `prev-${x}`,
      });
    }

    for (let i = 1; i <= lastDate; i++) {
      const mStr = String(month + 1).padStart(2, '0');
      const dStr = String(i).padStart(2, '0');
      const dateStr = `${year}-${mStr}-${dStr}`;

      const dayTasks = tasks
        .filter((task) => task.date === dateStr)
        .sort((a, b) => {
          if (a.completed !== b.completed) return a.completed ? 1 : -1;
          return (
            (PRIORITY_ORDER[a.priority] ?? 1) -
            (PRIORITY_ORDER[b.priority] ?? 1)
          );
        });

      cells.push({
        type: 'current',
        day: i,
        dateStr,
        isToday: dateStr === todayStr,
        tasks: dayTasks,
        key: dateStr,
      });
    }

    const total = firstDayIndex + lastDate;
    const remaining = total % 7 === 0 ? 0 : 7 - (total % 7);
    for (let j = 1; j <= remaining; j++) {
      cells.push({ type: 'other', day: j, key: `next-${j}` });
    }

    return cells;
  }, [year, month, startOfWeek, tasks, todayStr]);

  const upcomingGroups = useMemo(() => {
    const upcoming = tasks
      .filter((task) => !task.completed && task.date >= todayStr)
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return (
          (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1)
        );
      })
      .slice(0, 10);

    const groups = [];
    upcoming.forEach((task) => {
      let label = '';
      if (task.date === todayStr) label = t('today');
      else if (task.date === tomorrowStr) label = t('tomorrow');
      else {
        const [y, m, d] = task.date.split('-');
        const dObj = new Date(Number(y), Number(m) - 1, Number(d));
        const raw = dObj
          .toLocaleDateString(locale, {
            weekday: 'short',
            day: 'numeric',
            month: 'short',
          })
          .replace('.', '');
        label = raw.charAt(0).toUpperCase() + raw.slice(1);
      }

      const lastGroup = groups[groups.length - 1];
      if (!lastGroup || lastGroup.label !== label) {
        groups.push({ label, items: [task] });
      } else {
        lastGroup.items.push(task);
      }
    });

    return groups;
  }, [tasks, todayStr, tomorrowStr, locale, t]);

  const selectedDayTasks = useMemo(() => {
    if (!selectedDate) return [];
    return tasks
      .filter((task) => task.date === selectedDate)
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        return (
          (PRIORITY_ORDER[a.priority] ?? 1) - (PRIORITY_ORDER[b.priority] ?? 1)
        );
      });
  }, [selectedDate, tasks]);

  const selectedDayTitle = useMemo(() => {
    if (!selectedDate) return '';
    const [y, m, d] = selectedDate.split('-');
    const raw = new Date(Number(y), Number(m) - 1, Number(d)).toLocaleDateString(
      locale,
      {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }
    );
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }, [selectedDate, locale]);

  const changeMonth = (delta) => {
    setCurrentDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() + delta);
      return next;
    });
  };

  return (
    <section className="calendar-layout" aria-label={t('viewCalendarSection')}>
      <div>
        <div className="calendar-header">
          <h2 className="calendar-month-title">
            {monthNames[month]} {year}
          </h2>
          <div className="calendar-controls">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setCurrentDate(new Date())}
            >
              {t('today')}
            </button>
            <HoverButton
              type="button"
              className="icon-btn"
              onClick={() => changeMonth(-1)}
              aria-label={t('prevMonth')}
              icon={ChevronLeft}
              iconSize={20}
            />
            <HoverButton
              type="button"
              className="icon-btn"
              onClick={() => changeMonth(1)}
              aria-label={t('nextMonth')}
              icon={ChevronRight}
              iconSize={20}
            />
          </div>
        </div>

        <div className="cal-grid-wrap">
          <div className="calendar-weekdays">
            {dayNames.map((d) => (
              <div key={d} className="weekday-cell">
                {d}
              </div>
            ))}
          </div>

          <div className="calendar-days">
            {calendarCells.map((cell) => {
              if (cell.type === 'other') {
                return (
                  <div key={cell.key} className="calendar-day other-month">
                    <span className="day-num">{cell.day}</span>
                  </div>
                );
              }

              const visible = cell.tasks.slice(0, 3);
              const hiddenCount = cell.tasks.length - 3;

              return (
                <button
                  key={cell.key}
                  type="button"
                  className={`calendar-day ${cell.isToday ? 'is-today' : ''}`}
                  onClick={() => setSelectedDate(cell.dateStr)}
                >
                  <span className="day-num">{cell.day}</span>
                  {cell.tasks.length > 0 && (
                    <div className="cal-pills">
                      {visible.map((task) => (
                        <div
                          key={task.id}
                          className={`cal-pill ${
                            task.completed ? 'completed' : `priority-${task.priority}`
                          }`}
                          title={task.title}
                        >
                          {task.title}
                        </div>
                      ))}
                      {hiddenCount > 0 && (
                        <div className="cal-more">
                          {t('moreCount', { count: hiddenCount })}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <aside className="editorial-panel" aria-label={t('upcomingTasks')}>
        <div className="panel-header" style={{ marginBottom: '12px' }}>
          <h3 className="panel-title">{t('upcomingTasks')}</h3>
        </div>

        {upcomingGroups.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: 'var(--ink-muted)' }}>
            {t('noUpcomingTasks')}
          </p>
        ) : (
          upcomingGroups.map((group) => (
            <div key={group.label}>
              <div className="agenda-group-title">{group.label}</div>
              {group.items.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  className={`agenda-item priority-${task.priority}`}
                  onClick={() => {
                    const [y, m] = task.date.split('-');
                    setCurrentDate(new Date(Number(y), Number(m) - 1, 1));
                    setSelectedDate(task.date);
                  }}
                >
                  <div className="agenda-title">{task.title}</div>
                  <div className="agenda-date">
                    {new Date(`${task.date}T12:00:00`).toLocaleDateString(
                      locale,
                      { month: 'short', day: '2-digit' }
                    )}
                  </div>
                </button>
              ))}
            </div>
          ))
        )}
      </aside>

      {selectedDate && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setSelectedDate(null)}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cal-day-modal-title"
          >
            <div className="modal-header">
              <h2 className="modal-title" id="cal-day-modal-title">
                {selectedDayTitle}
              </h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setSelectedDate(null)}
                aria-label={t('close')}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {selectedDayTasks.length === 0 ? (
                <div className="empty-state" style={{ borderTop: 'none', padding: '24px 12px' }}>
                  <div className="empty-icon">
                    <Sun size={24} />
                  </div>
                  <h3 className="empty-title">{t('freeDayTitle')}</h3>
                  <p className="empty-text" style={{ marginBottom: 0 }}>
                    {t('freeDayText')}
                  </p>
                </div>
              ) : (
                <div className="tasks-list">
                  {selectedDayTasks.map((task) => (
                    <div
                      key={task.id}
                      className={`task-row ${task.completed ? 'completed' : ''}`}
                    >
                      <button
                        type="button"
                        className={`task-check ${task.completed ? 'checked' : ''}`}
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.title}
                      >
                        {task.completed && <Check size={14} />}
                      </button>
                      <div className="task-body">
                        <div className="task-title">{task.title}</div>
                        <div className="task-meta">
                          <span className="priority-tag">
                            <span className={`priority-dot ${task.priority}`} />
                            {t(PRIORITY_KEYS[task.priority] || 'priorityMedium')}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="form-actions" style={{ marginTop: '20px' }}>
                <HoverButton
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const targetDate = selectedDate;
                    setSelectedDate(null);
                    onOpenAddForDate(targetDate);
                  }}
                  icon={Plus}
                  iconSize={16}
                >
                  {t('addTaskForDay')}
                </HoverButton>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
