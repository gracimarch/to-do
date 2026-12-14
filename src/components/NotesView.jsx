import React from 'react';
import { Plus, StickyNote } from '@animateicons/react/lucide';
import { useI18n } from '../contexts/I18nContext';
import NoteCard from './NoteCard';
import HoverButton from './HoverButton';

export default function NotesView({
  notes,
  onCreateNote,
  onContentChange,
  onTogglePin,
  onChangeColor,
  onDeleteNote,
}) {
  const { t } = useI18n();

  return (
    <section aria-label={t('notesTitle')}>
      <div className="notes-header">
        <div>
          <h2 className="section-title">{t('notesTitle')}</h2>
          <p className="notes-subtitle">{t('notesSubtitle')}</p>
        </div>

        <HoverButton
          type="button"
          className="btn-primary"
          onClick={onCreateNote}
          icon={Plus}
          iconSize={17}
        >
          <span>{t('newNote')}</span>
        </HoverButton>
      </div>

      {notes.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">
            <StickyNote size={28} />
          </div>
          <h3 className="empty-title">{t('emptyNotesTitle')}</h3>
          <p className="empty-text">{t('emptyNotesText')}</p>
          <HoverButton
            type="button"
            className="btn-secondary"
            onClick={onCreateNote}
            icon={Plus}
            iconSize={16}
          >
            {t('newNote')}
          </HoverButton>
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onContentChange={onContentChange}
              onTogglePin={onTogglePin}
              onChangeColor={onChangeColor}
              onDelete={onDeleteNote}
            />
          ))}
        </div>
      )}
    </section>
  );
}
