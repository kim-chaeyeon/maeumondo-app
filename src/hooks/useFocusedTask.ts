import { useCallback, useRef } from 'react';
import { useFocusEffect } from 'expo-router';

/** Keep loaded UI while refreshing; ignore responses after blur or a newer focus. */
export function useFocusedTask(task: (isCurrent: () => boolean) => Promise<void>) {
  const focused = useRef(false);
  const version = useRef(0);
  const running = useRef(false);
  const run = useCallback(async () => {
    if (!focused.current || running.current) return;
    running.current = true;
    const id = ++version.current;
    const isCurrent = () => focused.current && version.current === id;
    try { await task(isCurrent); }
    finally { if (isCurrent()) running.current = false; }
  }, [task]);
  useFocusEffect(useCallback(() => {
    focused.current = true;
    void run();
    return () => { focused.current = false; version.current += 1; running.current = false; };
  }, [run]));
  return run;
}
