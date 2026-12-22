import { useSyncExternalStore } from 'react';

// The same width as Tailwind's `lg`, where the tab bar gives way to the top navigation.
const query = window.matchMedia('(min-width: 1024px)');

const subscribe = (onChange: () => void) => {
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export const useIsDesktop = () => useSyncExternalStore(subscribe, () => query.matches);
