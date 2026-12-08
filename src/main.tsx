import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createWebAudioEngine } from './audio/web/web-audio-engine.ts';
import { loadInstruments } from './lessons/instruments.ts';
import { App } from './ui/app.tsx';
import './ui/base.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <App instruments={loadInstruments()} audio={createWebAudioEngine()} />
  </StrictMode>,
);
