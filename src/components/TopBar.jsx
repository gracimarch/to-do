import React from 'react';
import { Menu, Plus } from '@animateicons/react/lucide';
import { formatHeaderDate } from '../utils/dates';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

const VIEW_TITLE_KEYS = {
  today: 'viewTodayTitle',
  calendar: 'viewCalendarTitle',
  tomorrow: 'viewTomorrowTitle',
  week: 'viewWeekTitle',
  all: 'viewAllTitle',
  notes: 'viewNotesTitle',
  completed: 'viewCompletedTitle',
  pending: 'viewPendingTitle',
};

export default function TopBar({ currentView, onOpenMobileMenu, onNewTask }) {
  const { t, locale } = useI18n();
  const titleKey = VIEW_TITLE_KEYS[currentView] || 'viewTodayTitle';

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <HoverButton
          type="button"
          className="menu-toggle"
          onClick={onOpenMobileMenu}
          aria-label={t('openMenu')}
          icon={Menu}
          iconSize={18}
        />

        <div>
          <p className="page-date">{formatHeaderDate(locale)}</p>
          <h1 className="page-title">{t(titleKey)}</h1>
        </div>
      </div>

      <HoverButton
        type="button"
        className="btn-primary"
        onClick={onNewTask}
        aria-label={t('newTask')}
        icon={Plus}
        iconSize={17}
      >
        <span className="btn-add-label">{t('newTask')}</span>
      </HoverButton>
    </header>
  );
}
