import React, { useEffect, useRef, useState } from 'react';
import { X } from '@animateicons/react/lucide';
import { getToday } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';

export default function TaskModal({
  isOpen,
  editingTask,
  defaultDate,
  onClose,
  onSave,
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getToday());
  const [priority, setPriority] = useState('medium');
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTask) {
      setTitle(editingTask.title || '');
      setDescription(editingTask.description || '');
      setDate(editingTask.date || getToday());
      setPriority(editingTask.priority || 'medium');
    } else {
      setTitle('');
      setDescription('');
      setDate(defaultDate || getToday());
      setPriority('medium');
    }
    const timer = setTimeout(() => titleInputRef.current?.focus(), 60);
    return () => clearTimeout(timer);
  }, [isOpen, editingTask, defaultDate]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onSave({ title, description, date, priority }, editingTask?.id);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-modal-title"
      >
        <div className="modal-header">
          <h2 className="modal-title" id="task-modal-title">
            {editingTask ? t('editTask') : t('newTask')}
          </h2>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label={t('close')}
          >
            <X size={18} />
          </button>
        </div>

        <form className="modal-body form-stack" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="task-title" className="form-label">
              {t('taskTitleLabel')}
            </label>
            <input
              ref={titleInputRef}
              id="task-title"
              type="text"
              className="form-input"
              placeholder={t('taskTitlePlaceholder')}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              maxLength={100}
              autoComplete="off"
            />
          </div>

          <div className="form-field">
            <label htmlFor="task-description" className="form-label">
              {t('taskDescLabel')}
            </label>
            <textarea
              id="task-description"
              className="form-textarea"
              placeholder={t('taskDescPlaceholder')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              maxLength={300}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="task-date" className="form-label">
                {t('taskDateLabel')}
              </label>
              <input
                id="task-date"
                type="date"
                className="form-input"
                value={date}
                min={editingTask ? undefined : getToday()}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="task-priority" className="form-label">
                {t('taskPriorityLabel')}
              </label>
              <select
                id="task-priority"
                className="form-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">{t('priorityLow')}</option>
                <option value="medium">{t('priorityMedium')}</option>
                <option value="high">{t('priorityHigh')}</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              {t('cancel')}
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving
                ? t('saving')
                : editingTask
                  ? t('updateTask')
                  : t('saveTask')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
