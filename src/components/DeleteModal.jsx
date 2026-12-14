import React, { useState } from 'react';
import { X } from '@animateicons/react/lucide';
import { useI18n } from '../contexts/I18nContext';

export default function DeleteModal({ isOpen, onClose, onConfirm }) {
  const { t } = useI18n();
  const [deleting, setDeleting] = useState(false);

  if (!isOpen) return null;

  const handleConfirm = async () => {
    setDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="modal-card small"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-modal-title"
      >
        <div className="modal-header">
          <h2 className="modal-title" id="delete-modal-title">
            {t('deleteTaskTitle')}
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

        <div className="modal-body">
          <p style={{ fontSize: '0.92rem', color: 'var(--ink-secondary)', marginBottom: '20px' }}>
            {t('deleteTaskWarning')}
          </p>
          <div className="form-actions">
            <button type="button" className="btn-secondary" onClick={onClose}>
              {t('cancel')}
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={handleConfirm}
              disabled={deleting}
            >
              {deleting ? t('deleting') : t('delete')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
