import React from 'react';
import { getGreetingKey, getGreetingSubKey, getToday } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';

export default function DashboardSummary({ userName, tasks }) {
  const { t } = useI18n();
  const todayStr = getToday();
  const todayTasks = tasks.filter((t) => t.date === todayStr);
  const todayCompleted = todayTasks.filter((t) => t.completed).length;
  const totalPending = tasks.filter((t) => !t.completed).length;
  const totalCompleted = tasks.filter((t) => t.completed).length;

  const percentage =
    todayTasks.length > 0
      ? Math.round((todayCompleted / todayTasks.length) * 100)
      : 0;

  return (
    <section className="editorial-summary">
      <div>
        <h2 className="greeting-heading">
          {t(getGreetingKey(), { name: userName || 'Usuario' })}
        </h2>
        <p className="greeting-sub">{t(getGreetingSubKey())}</p>
      </div>

      <div className="summary-metrics">
        <div className="metrics-row">
          <div className="metric-item">
            <span className="metric-value">{todayTasks.length}</span>
            <span className="metric-label">{t('today')}</span>
          </div>
          <div className="metric-item">
            <span className="metric-value">{totalPending}</span>
            <span className="metric-label">{t('pending')}</span>
          </div>
          <div className="metric-item">
            <span className="metric-value">{totalCompleted}</span>
            <span className="metric-label">{t('completed')}</span>
          </div>
        </div>

        <div className="progress-block">
          <div className="progress-meta">
            <span>
              {t('progressDetail', {
                done: todayCompleted,
                total: todayTasks.length,
              })}
            </span>
            <span className="progress-pct">{percentage}%</span>
          </div>
          <div
            className="progress-track"
            role="progressbar"
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="progress-fill"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
