import { useSyncExternalStore } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Chrome fires this once, soon after the site opens, which is long before anyone
// reaches the install page. So it is caught here and kept.
let saved: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function keep(event: BeforeInstallPromptEvent | null) {
  saved = event;
  listeners.forEach((listener) => listener());
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  keep(event as BeforeInstallPromptEvent);
});

export const useInstallPrompt = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => saved,
  );

/** Shows the browser's own install question. True when the customer agreed. */
export async function install(event: BeforeInstallPromptEvent): Promise<boolean> {
  await event.prompt();
  const { outcome } = await event.userChoice;
  keep(null);
  return outcome === 'accepted';
}
