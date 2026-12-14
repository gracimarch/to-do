import React, { useEffect, useRef, useState } from 'react';
import {
  Bold,
  Italic,
  List,
  Palette,
  Pin,
  Strikethrough,
  Trash2,
  Underline,
} from '@animateicons/react/lucide';
import { NOTE_COLORS } from '../constants/editorial';
import { useI18n } from '../contexts/I18nContext';
import HoverButton from './HoverButton';

export default function NoteCard({
  note,
  onContentChange,
  onTogglePin,
  onChangeColor,
  onDelete,
}) {
  const { t } = useI18n();
  const editorRef = useRef(null);
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    if (document.activeElement !== el && el.innerHTML !== (note.content || '')) {
      el.innerHTML = note.content || '';
    }
  }, [note.content]);

  const execFormat = (command) => {
    document.execCommand(command, false, null);
    if (editorRef.current) {
      onContentChange(note.id, editorRef.current.innerHTML);
    }
  };

  return (
    <article className={`note-card ${note.color || 'yellow'}`}>
      <div
        ref={editorRef}
        className="note-editor"
        contentEditable
        suppressContentEditableWarning
        data-placeholder={t('notePlaceholder')}
        aria-label={t('notesTitle')}
        onInput={(e) => onContentChange(note.id, e.currentTarget.innerHTML)}
      />

      <div className="note-footer">
        <div className="note-toolbar" role="toolbar">
          <HoverButton
            type="button"
            className="note-tool-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('bold')}
            title={t('bold')}
            aria-label={t('bold')}
            icon={Bold}
            iconSize={14}
          />
          <HoverButton
            type="button"
            className="note-tool-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('italic')}
            title={t('italic')}
            aria-label={t('italic')}
            icon={Italic}
            iconSize={14}
          />
          <HoverButton
            type="button"
            className="note-tool-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('underline')}
            title={t('underline')}
            aria-label={t('underline')}
            icon={Underline}
            iconSize={14}
          />
          <HoverButton
            type="button"
            className="note-tool-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('strikeThrough')}
            title={t('strikethrough')}
            aria-label={t('strikethrough')}
            icon={Strikethrough}
            iconSize={14}
          />
          <HoverButton
            type="button"
            className="note-tool-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => execFormat('insertUnorderedList')}
            title={t('bulletList')}
            aria-label={t('bulletList')}
            icon={List}
            iconSize={14}
          />
        </div>

        <div className="note-actions">
          <div className="color-picker-wrap">
            <HoverButton
              type="button"
              className="note-tool-btn"
              onClick={() => setPaletteOpen((p) => !p)}
              title={t('changeColor')}
              aria-label={t('changeColor')}
              aria-expanded={paletteOpen}
              icon={Palette}
              iconSize={15}
            />

            {paletteOpen && (
              <div className="note-colors-popover" role="menu">
                {NOTE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`color-dot ${c} ${
                      note.color === c ? 'active' : ''
                    }`}
                    onClick={() => {
                      onChangeColor(note.id, c);
                      setPaletteOpen(false);
                    }}
                    aria-label={c}
                  />
                ))}
              </div>
            )}
          </div>

          <HoverButton
            type="button"
            className={`note-tool-btn ${note.pinned ? 'active-pin' : ''}`}
            onClick={() => onTogglePin(note.id, note.pinned)}
            title={note.pinned ? t('unpinNote') : t('pinNote')}
            aria-label={note.pinned ? t('unpinNote') : t('pinNote')}
            aria-pressed={note.pinned}
            icon={Pin}
            iconSize={15}
          />

          <HoverButton
            type="button"
            className="note-tool-btn"
            onClick={() => onDelete(note.id)}
            title={t('deleteNote')}
            aria-label={t('deleteNote')}
            icon={Trash2}
            iconSize={15}
          />
        </div>
      </div>
    </article>
  );
}
