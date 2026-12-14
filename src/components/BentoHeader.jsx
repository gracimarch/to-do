import React from 'react';
import {
  BookOpen,
  LogOut,
  Settings,
} from '@animateicons/react/lucide';
import { formatHeaderDate } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

const NAV_ITEMS = [
  { id: 'today', labelKey: 'today' },
  { id: 'calendar', labelKey: 'calendar' },
  { id: 'tomorrow', labelKey: 'tomorrow' },
  { id: 'week', labelKey: 'weekShort' },
  { id: 'all', labelKey: 'all' },
  { id: 'notes', labelKey: 'notes' },
  { id: 'completed', labelKey: 'completed' },
  { id: 'pending', labelKey: 'pending' },
];

export default function BentoHeader({
  currentView,
  onSelectView,
  onOpenPreferences,
  onLogout,
  counts,
}) {
  const { t, locale } = useI18n();

  return (
    <header className="bento-header">
      <div className="bento-header-top">
        <div className="bento-brand-group">
          <div className="brand">
            <span className="brand-mark">
              <BookOpen size={17} />
            </span>
            <span className="brand-name">{t('appName')}</span>
          </div>
          <span className="bento-date-sep" aria-hidden="true">/</span>
          <span className="bento-header-date">{formatHeaderDate(locale)}</span>
        </div>

        <div className="bento-header-actions">
          <HoverButton
            type="button"
            className="icon-btn"
            onClick={onOpenPreferences}
            title={t('settings')}
            aria-label={t('settings')}
            icon={Settings}
            iconSize={17}
          />

          <HoverButton
            type="button"
            className="icon-btn danger"
            onClick={onLogout}
            title={t('logout')}
            aria-label={t('logout')}
            icon={LogOut}
            iconSize={17}
          />
        </div>
      </div>

      <nav className="bento-nav" aria-label={t('space')}>
        {NAV_ITEMS.map((item) => {
          const count = counts[item.id];
          return (
            <button
              key={item.id}
              type="button"
              className={`bento-nav-pill ${
                currentView === item.id ? 'active' : ''
              }`}
              onClick={() => onSelectView(item.id)}
            >
              <span>{t(item.labelKey)}</span>
              {typeof count === 'number' && count > 0 && (
                <span className="bento-nav-count">{count}</span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
