import React, { useEffect, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Settings,
  Timer,
  X,
} from '@animateicons/react/lucide';
import { useToast } from '../contexts/ToastContext';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

const CIRCUMFERENCE = 2 * Math.PI * 74;

function formatTimer(seconds) {
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

export default function PomodoroPanel({
  pomodoro,
  onSaveSettings,
}) {
  const { showToast } = useToast();
  const { t } = useI18n();
  const {
    mode,
    timeLeft,
    totalTime,
    isRunning,
    completedCycles,
    settings,
    toggle,
    reset,
  } = pomodoro;

  const [modalOpen, setModalOpen] = useState(false);
  const [focusInput, setFocusInput] = useState(settings.focus);
  const [breakInput, setBreakInput] = useState(settings.break);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (modalOpen) {
      setFocusInput(settings.focus);
      setBreakInput(settings.break);
    }
  }, [modalOpen, settings.focus, settings.break]);

  const progress = totalTime > 0 ? timeLeft / totalTime : 1;
  const strokeDashoffset = CIRCUMFERENCE - progress * CIRCUMFERENCE;

  const handleSave = async (e) => {
    e.preventDefault();
    const newFocus = parseInt(focusInput, 10);
    const newBreak = parseInt(breakInput, 10);
    if (newFocus > 0 && newBreak > 0) {
      setSaving(true);
      try {
        const next = { focus: newFocus, break: newBreak };
        await onSaveSettings(next);
        reset(next);
        setModalOpen(false);
        showToast(t('toastTimersSaved'), 'check');
      } catch (err) {
        console.error('Error saving pomodoro settings:', err);
        showToast(t('toastTimersError'), 'error');
      } finally {
        setSaving(false);
      }
    }
  };

  return (
    <>
      <section className="editorial-panel" aria-label={t('pomodoro')}>
        <div className="panel-header">
          <div className="panel-title-group">
            <Timer size={18} style={{ color: 'var(--accent)' }} />
            <h3 className="panel-title">{t('pomodoro')}</h3>
          </div>

          <div className="panel-meta">
            <span className="cycles-badge">
              {completedCycles}{' '}
              {completedCycles === 1 ? t('cycleSingular') : t('cyclePlural')}
            </span>
            <HoverButton
              type="button"
              className="icon-btn"
              onClick={() => setModalOpen(true)}
              title={t('pomodoroSettingsTitle')}
              aria-label={t('pomodoroSettingsTitle')}
              icon={Settings}
              iconSize={16}
            />
          </div>
        </div>

        <p className={`pomodoro-mode-label ${mode === 'break' ? 'break' : ''}`}>
          {mode === 'focus' ? t('focusMode') : t('breakMode')}
        </p>

        <div className="pomodoro-ring-wrap">
          <svg
            className="pomodoro-svg"
            width="168"
            height="168"
            viewBox="0 0 168 168"
            aria-hidden="true"
          >
            <circle className="ring-track" cx="84" cy="84" r="74" />
            <circle
              className={`ring-progress ${mode === 'break' ? 'break' : ''}`}
              cx="84"
              cy="84"
              r="74"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>
          <div className="pomodoro-readout" aria-live="off">
            {formatTimer(timeLeft)}
          </div>
        </div>

        <div className="pomodoro-controls">
          <HoverButton
            type="button"
            className="btn-primary"
            onClick={toggle}
            aria-label={isRunning ? t('pause') : t('start')}
            icon={isRunning ? Pause : Play}
            iconSize={16}
          >
            <span>{isRunning ? t('pause') : t('start')}</span>
          </HoverButton>

          <HoverButton
            type="button"
            className="btn-secondary"
            onClick={() => reset()}
            disabled={!isRunning && timeLeft === totalTime}
            title={t('reset')}
            aria-label={t('reset')}
            icon={RotateCcw}
            iconSize={16}
          />
        </div>
      </section>

      {modalOpen && (
        <div
          className="modal-overlay"
          onClick={(e) => e.target === e.currentTarget && setModalOpen(false)}
        >
          <div
            className="modal-card small"
            role="dialog"
            aria-modal="true"
            aria-labelledby="pomo-modal-title"
          >
            <div className="modal-header">
              <h3 className="modal-title" id="pomo-modal-title">
                {t('pomodoroSettingsTitle')}
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModalOpen(false)}
                aria-label={t('close')}
              >
                <X size={18} />
              </button>
            </div>

            <form className="modal-body form-stack" onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="pomo-focus-input" className="form-label">
                    {t('focusMinutes')}
                  </label>
                  <input
                    id="pomo-focus-input"
                    type="number"
                    className="form-input"
                    min={1}
                    max={120}
                    value={focusInput}
                    onChange={(e) => setFocusInput(e.target.value)}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="pomo-break-input" className="form-label">
                    {t('breakMinutes')}
                  </label>
                  <input
                    id="pomo-break-input"
                    type="number"
                    className="form-input"
                    min={1}
                    max={60}
                    value={breakInput}
                    onChange={(e) => setBreakInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  {t('cancel')}
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? t('saving') : t('saveTimers')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
