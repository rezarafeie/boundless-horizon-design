
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './lib/install-prompt';
import App from './App.tsx';
import './index.css';

const container = document.getElementById("root");
if (!container) throw new Error('Failed to find the root element');

// Telegram opens the bot's Mini App with its data in the hash, at whatever address BotFather was given.
if (window.location.hash.includes('tgWebAppData=') && window.location.pathname !== '/telegram') {
  window.history.replaceState(null, '', `/telegram${window.location.hash}`);
}

const root = createRoot(container);
root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
