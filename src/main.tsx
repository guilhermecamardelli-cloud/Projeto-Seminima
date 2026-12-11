import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createWebAudioEngine } from './audio/web/web-audio-engine.ts';
import { loadInstruments } from './lessons/instruments.ts';
import { loadCurriculum } from './lessons/lessons.ts';
import { loadPracticeExercises } from './lessons/practice.ts';
import { loadVoicings } from './lessons/voicings.ts';
import { App } from './ui/app.tsx';
import './ui/base.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

const instruments = loadInstruments();

createRoot(rootElement).render(
  <StrictMode>
    <App
      instruments={instruments}
      voicings={loadVoicings(instruments)}
      practice={loadPracticeExercises()}
      curriculum={loadCurriculum()}
      audio={createWebAudioEngine()}
    />
  </StrictMode>,
);
