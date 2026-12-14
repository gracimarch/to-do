import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase/config';

export function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);

  const loadTasks = useCallback(async () => {
    if (!userId) {
      setTasks([]);
      return;
    }
    setLoading(true);
    try {
      const q = query(collection(db, 'tasks'), where('userId', '==', userId));
      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setTasks(list);
    } catch (err) {
      console.error('Error loading tasks:', err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const addTask = useCallback(
    async (taskData) => {
      if (!userId) return;
      const payload = {
        userId,
        title: taskData.title.trim(),
        description: taskData.description.trim(),
        date: taskData.date,
        priority: taskData.priority,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      const docRef = await addDoc(collection(db, 'tasks'), payload);
      setTasks((prev) => [...prev, { id: docRef.id, ...payload }]);
    },
    [userId]
  );

  const updateTask = useCallback(async (id, taskData) => {
    const payload = {
      title: taskData.title.trim(),
      description: taskData.description.trim(),
      date: taskData.date,
      priority: taskData.priority,
    };
    await updateDoc(doc(db, 'tasks', id), payload);
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...payload } : t))
    );
  }, []);

  const deleteTask = useCallback(async (id) => {
    await deleteDoc(doc(db, 'tasks', id));
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toggleTask = useCallback(
    async (id) => {
      const target = tasks.find((t) => t.id === id);
      if (!target) return null;
      const newCompleted = !target.completed;
      await updateDoc(doc(db, 'tasks', id), { completed: newCompleted });
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: newCompleted } : t))
      );
      return { ...target, completed: newCompleted };
    },
    [tasks]
  );

  return {
    tasks,
    loading,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
  };
}
