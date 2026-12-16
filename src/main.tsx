import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createWebAudioEngine } from './audio/web/web-audio-engine.ts';
import { APP_SLUG } from './config/app.ts';
import { loadInstruments, loadKeyboards } from './lessons/instruments.ts';
import { loadCurriculum } from './lessons/lessons.ts';
import { loadPracticeExercises } from './lessons/practice.ts';
import { loadProgressions } from './lessons/progressions.ts';
import { loadTechniques } from './lessons/techniques.ts';
import { loadVoicings } from './lessons/voicings.ts';
import { createDesktopPlatform, findDesktopBridge } from './platform/desktop/index.ts';
import { createWebPlatform } from './platform/web/index.ts';
import { createProgressRepository, startProgress } from './progress/index.ts';
import { App } from './ui/app.tsx';
import {
  createAlphaTabFileRenderer,
  createAlphaTabRenderer,
} from './ui/score/alphatab-renderer.ts';
import './ui/base.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

const instruments = loadInstruments();
// The desktop app (US-1104) offers the system's file dialogs; the browser, its own picker.
const bridge = findDesktopBridge(window);
const platform =
  bridge === undefined ? createWebPlatform(APP_SLUG) : createDesktopPlatform(APP_SLUG, bridge);
const repository = createProgressRepository(platform.storage);
// Before the first paint, so that the app does not open in one look and jump to the saved one.
const start = await startProgress(repository);

createRoot(rootElement).render(
  <StrictMode>
    <App
      instruments={instruments}
      voicings={loadVoicings(instruments)}
      practice={loadPracticeExercises()}
      techniques={loadTechniques()}
      progressions={loadProgressions()}
      keyboards={loadKeyboards()}
      curriculum={loadCurriculum()}
      audio={createWebAudioEngine()}
      createScore={createAlphaTabRenderer}
      createFileScore={createAlphaTabFileRenderer}
      files={platform.files}
      microphone={platform.microphone}
      midi={platform.capabilities.midi ? platform.midi : undefined}
      repository={repository}
      start={start}
    />
  </StrictMode>,
);
