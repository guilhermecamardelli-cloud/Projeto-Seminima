import { useSyncExternalStore } from 'react';
import { localDay } from '../progress/index.ts';

const MINUTE = 60_000;

/** The local day, which may turn while the app is open or waiting in the background. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, () => localDay(new Date()));
}

/** A sleeping phone stops the timer, so coming back to the app also looks at the clock. */
function subscribe(check: () => void) {
  const timer = setInterval(check, MINUTE);
  document.addEventListener('visibilitychange', check);
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', check);
  };
}
