import { useCallback, useEffect, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';
import { NOTE_COLORS } from '../constants/editorial';

export function useNotes(userId) {
  const [notes, setNotes] = useState([]);
  const saveTimeouts = useRef({});

  useEffect(() => {
    if (!userId) {
      setNotes([]);
      return;
    }

    const q = query(collection(db, 'notas'), where('userId', '==', userId));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const list = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
          return timeB - timeA;
        });
        setNotes(list);
      },
      (err) => {
        console.error('Error listening to notes:', err);
      }
    );

    return () => {
      unsubscribe();
      Object.values(saveTimeouts.current).forEach(clearTimeout);
    };
  }, [userId]);

  const createNote = useCallback(async () => {
    if (!userId) return;
    const randomColor =
      NOTE_COLORS[Math.floor(Math.random() * NOTE_COLORS.length)];
    await addDoc(collection(db, 'notas'), {
      content: '',
      color: randomColor,
      pinned: false,
      userId,
      createdAt: serverTimestamp(),
    });
  }, [userId]);

  const updateNoteContent = useCallback((id, content) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, content } : n))
    );

    if (saveTimeouts.current[id]) {
      clearTimeout(saveTimeouts.current[id]);
    }

    saveTimeouts.current[id] = setTimeout(async () => {
      try {
        await updateDoc(doc(db, 'notas', id), { content });
      } catch (err) {
        console.error('Error auto-guardando nota:', err);
      }
    }, 800);
  }, []);

  const togglePinNote = useCallback(async (id, currentPinned) => {
    await updateDoc(doc(db, 'notas', id), { pinned: !currentPinned });
  }, []);

  const changeNoteColor = useCallback(async (id, color) => {
    await updateDoc(doc(db, 'notas', id), { color });
  }, []);

  const deleteNote = useCallback(async (id) => {
    await deleteDoc(doc(db, 'notas', id));
  }, []);

  return {
    notes,
    pinnedNotes: notes.filter((n) => n.pinned),
    createNote,
    updateNoteContent,
    togglePinNote,
    changeNoteColor,
    deleteNote,
  };
}
