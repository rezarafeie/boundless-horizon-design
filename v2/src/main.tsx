import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/lib/install-prompt';
import App from '@/App';
import { lastVersion } from '@/lib/last-version';
import '@/index.css';

lastVersion.set('v2');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App basename="/v2" />
  </StrictMode>
);
