import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  Check,
  CircleAlert,
  Trash2,
  Pencil,
} from '@animateicons/react/lucide';

const ToastContext = createContext(null);

const ICONS = {
  check: <Check size={16} />,
  error: <CircleAlert size={16} />,
  trash: <Trash2 size={16} />,
  edit: <Pencil size={16} />,
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'check') => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="true">
        {toasts.map((t) => (
          <div key={t.id} className="toast-item" role="status">
            <span>{ICONS[t.type] || ICONS.check}</span>
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
