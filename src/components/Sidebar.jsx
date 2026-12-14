import React, { useState } from 'react';
import { useIconHover } from '@animateicons/react';
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  House,
  Layers,
  LogOut,
  Settings,
  StickyNote,
  Sun,
  CalendarRange,
  X,
} from '@animateicons/react/lucide';
import { useI18n } from '../contexts/I18nContext';

const PRIMARY_NAV = [
  { id: 'today', labelKey: 'today', icon: House },
  { id: 'calendar', labelKey: 'calendar', icon: CalendarDays },
  { id: 'tomorrow', labelKey: 'tomorrow', icon: Sun },
  { id: 'week', labelKey: 'week', icon: CalendarRange },
  { id: 'all', labelKey: 'all', icon: Layers },
  { id: 'notes', labelKey: 'notes', icon: StickyNote },
];

const STATUS_NAV = [
  { id: 'completed', labelKey: 'completed', icon: Check },
  { id: 'pending', labelKey: 'pending', icon: Clock },
];

function SidebarNavButton({ item, label, active, collapsed, count, onClick }) {
  const Icon = item.icon;
  const { ref, triggerProps } = useIconHover();

  return (
    <button
      type="button"
      className={`nav-item ${active ? 'active' : ''}`}
      onClick={onClick}
      title={collapsed ? label : undefined}
      {...triggerProps}
    >
      <span className="nav-icon">
        <Icon ref={ref} size={18} />
      </span>
      <span className="nav-label">{label}</span>
      {typeof count === 'number' && count > 0 && (
        <span className="nav-count">{count}</span>
      )}
    </button>
  );
}

function SidebarActionButton({ icon: Icon, label, danger, collapsed, onClick }) {
  const { ref, triggerProps } = useIconHover();

  return (
    <button
      type="button"
      className={`sidebar-action-btn ${danger ? 'danger' : ''}`}
      onClick={onClick}
      title={collapsed ? label : undefined}
      {...triggerProps}
    >
      <span className="nav-icon">
        <Icon ref={ref} size={17} />
      </span>
      <span>{label}</span>
    </button>
  );
}

export default function Sidebar({
  currentView,
  onSelectView,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onOpenPreferences,
  onLogout,
  counts,
}) {
  const { t } = useI18n();
  const quotes = t('quotes');
  const [quoteIdx] = useState(() =>
    Math.floor(Math.random() * quotes.length)
  );
  const quote = quotes[quoteIdx] || quotes[0];

  const collapseHover = useIconHover();
  const closeHover = useIconHover();

  return (
    <>
      <aside
        className={`sidebar ${mobileOpen ? 'open' : ''}`}
        aria-label="Navegación principal"
      >
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-mark">
              <BookOpen size={17} />
            </span>
            <span className="brand-name">To Do</span>
          </div>

          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? t('expandMenu') : t('minimizeMenu')}
            title={collapsed ? t('expandMenu') : t('minimizeMenu')}
            {...collapseHover.triggerProps}
          >
            {collapsed ? (
              <ChevronRight ref={collapseHover.ref} size={18} />
            ) : (
              <ChevronLeft ref={collapseHover.ref} size={18} />
            )}
          </button>

          <button
            type="button"
            className="sidebar-close-btn"
            onClick={onCloseMobile}
            aria-label={t('closeMenu')}
            {...closeHover.triggerProps}
          >
            <X ref={closeHover.ref} size={18} />
          </button>
        </div>

        <div className="sidebar-section-label">{t('space')}</div>
        <nav className="sidebar-nav">
          {PRIMARY_NAV.map((item) => (
            <SidebarNavButton
              key={item.id}
              item={item}
              label={t(item.labelKey)}
              active={currentView === item.id}
              collapsed={collapsed}
              count={counts[item.id]}
              onClick={() => onSelectView(item.id)}
            />
          ))}
        </nav>

        <div className="sidebar-divider" />

        <div className="sidebar-section-label">{t('status')}</div>
        <nav className="sidebar-nav">
          {STATUS_NAV.map((item) => (
            <SidebarNavButton
              key={item.id}
              item={item}
              label={t(item.labelKey)}
              active={currentView === item.id}
              collapsed={collapsed}
              count={counts[item.id]}
              onClick={() => onSelectView(item.id)}
            />
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="editorial-quote">
            <p className="editorial-quote-text">{quote}</p>
          </div>

          <SidebarActionButton
            icon={Settings}
            label={t('settings')}
            collapsed={collapsed}
            onClick={onOpenPreferences}
          />

          <SidebarActionButton
            icon={LogOut}
            label={t('logout')}
            danger
            collapsed={collapsed}
            onClick={onLogout}
          />
        </div>
      </aside>

      <div
        className={`sidebar-overlay ${mobileOpen ? 'active' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
    </>
  );
}
