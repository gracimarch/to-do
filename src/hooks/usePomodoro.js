import { useCallback, useEffect, useRef, useState } from 'react';

const NOTIFICATION_URL =
  'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

export function usePomodoro(initialSettings = { focus: 25, break: 5 }) {
  const [settings, setSettings] = useState(initialSettings);
  const [mode, setMode] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('todo-pomodoro-state'));
      return saved?.mode || 'focus';
    } catch {
      return 'focus';
    }
  });
  const [completedCycles, setCompletedCycles] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('todo-pomodoro-state'));
      return saved?.completedCycles || 0;
    } catch {
      return 0;
    }
  });
  const [timeLeft, setTimeLeft] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('todo-pomodoro-state'));
      if (typeof saved?.timeLeft === 'number') return saved.timeLeft;
    } catch {
      // ignore
    }
    return (initialSettings.focus || 25) * 60;
  });
  const [isRunning, setIsRunning] = useState(false);

  const intervalRef = useRef(null);
  const targetTimeRef = useRef(null);
  const audioRef = useRef(null);
  const modeRef = useRef(mode);
  const settingsRef = useRef(settings);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  useEffect(() => {
    if (
      initialSettings.focus !== settings.focus ||
      initialSettings.break !== settings.break
    ) {
      setSettings(initialSettings);
      if (!isRunning) {
        setTimeLeft(
          (mode === 'focus' ? initialSettings.focus : initialSettings.break) *
            60
        );
      }
    }
  }, [initialSettings.focus, initialSettings.break]);

  useEffect(() => {
    audioRef.current = new Audio(NOTIFICATION_URL);
    audioRef.current.volume = 0.5;
  }, []);

  useEffect(() => {
    localStorage.setItem(
      'todo-pomodoro-state',
      JSON.stringify({
        mode,
        timeLeft,
        isRunning,
        completedCycles,
        lastTick: Date.now(),
      })
    );
  }, [mode, timeLeft, isRunning, completedCycles]);

  const clearTimerInterval = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const switchMode = useCallback(() => {
    audioRef.current?.play().catch(() => {});
    const currentMode = modeRef.current;
    const currentSettings = settingsRef.current;

    if (currentMode === 'focus') {
      setCompletedCycles((c) => c + 1);
      setMode('break');
      const nextTime = currentSettings.break * 60;
      setTimeLeft(nextTime);
      targetTimeRef.current = Date.now() + nextTime * 1000;
    } else {
      setMode('focus');
      const nextTime = currentSettings.focus * 60;
      setTimeLeft(nextTime);
      targetTimeRef.current = Date.now() + nextTime * 1000;
    }
  }, []);

  const syncFromTarget = useCallback(() => {
    if (!targetTimeRef.current) return;
    const remaining = Math.max(
      0,
      Math.round((targetTimeRef.current - Date.now()) / 1000)
    );
    if (remaining <= 0) {
      switchMode();
    } else {
      setTimeLeft(remaining);
    }
  }, [switchMode]);

  useEffect(() => {
    if (!isRunning) {
      clearTimerInterval();
      return;
    }

    clearTimerInterval();
    intervalRef.current = setInterval(syncFromTarget, 500);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncFromTarget();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearTimerInterval();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isRunning, syncFromTarget, clearTimerInterval]);

  const toggle = useCallback(() => {
    setIsRunning((prev) => {
      if (prev) {
        clearTimerInterval();
        targetTimeRef.current = null;
        return false;
      }
      targetTimeRef.current = Date.now() + timeLeft * 1000;
      return true;
    });
  }, [timeLeft, clearTimerInterval]);

  const reset = useCallback(
    (overrideSettings = null) => {
      clearTimerInterval();
      setIsRunning(false);
      targetTimeRef.current = null;
      const activeSettings = overrideSettings || settingsRef.current;
      const duration =
        modeRef.current === 'focus'
          ? activeSettings.focus
          : activeSettings.break;
      setTimeLeft(duration * 60);
    },
    [clearTimerInterval]
  );

  const totalTime =
    (mode === 'focus' ? settings.focus : settings.break) * 60;

  return {
    mode,
    timeLeft,
    totalTime,
    isRunning,
    completedCycles,
    settings,
    toggle,
    reset,
  };
}
