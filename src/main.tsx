
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/install-prompt';
import App from './App.tsx';
import './index.css';
import { LanguageProvider } from './contexts/LanguageContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Landing from './pages/Landing';
import { lastVersion } from './lib/last-version';

const BASE = '/v3';

const container = document.getElementById("root");
if (!container) throw new Error('Failed to find the root element');

const { pathname, search, hash } = window.location;
// Telegram opens the bot's Mini App with its data in the hash, at whatever address BotFather was given.
const fromTelegram = hash.includes('tgWebAppData=');
const isApp = window.matchMedia('(display-mode: standalone)').matches;
const isOrder = pathname.startsWith('/shop/order/');
const root = createRoot(container);

if (isOrder && lastVersion.get() === 'v2') {
  // The bank and shared links use addresses without a version. The customer goes back to the design they bought in.
  window.location.replace(`/v2${pathname}${search}${hash}`);
} else if (pathname === '/' && !fromTelegram && !isApp) {
  root.render(
    <StrictMode>
      <ThemeProvider>
        <LanguageProvider>
          <Landing />
        </LanguageProvider>
      </ThemeProvider>
    </StrictMode>
  );
} else {
  if (fromTelegram) {
    window.history.replaceState(null, '', `${BASE}/telegram${hash}`);
  } else if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) {
    // Old links and apps installed before the versions had addresses.
    window.history.replaceState(null, '', `${BASE}${pathname === '/' ? '' : pathname}${search}${hash}`);
  }
  if (!isOrder) lastVersion.set('v3');

  root.render(
    <StrictMode>
      <App basename={BASE} />
    </StrictMode>
  );
}
