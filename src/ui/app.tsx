import { useEffect, useState } from 'react';
import type { AudioEngine } from '../audio/index.ts';
import { APP_NAME, DEFAULT_INSTRUMENT_ID } from '../config/app.ts';
import type { ChordVoicing } from '../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import { DEFAULT_NOTATION_STYLE, type NotationStyle } from '../core/notation/index.ts';
import type { Curriculum } from '../lessons/lessons.ts';
import type { PracticeExercise } from '../lessons/practice.ts';
import styles from './app.module.css';
import { FretboardExplorer } from './fretboard/fretboard-explorer.tsx';
import { LessonsView } from './lessons/lessons-view.tsx';
import { MetronomePanel } from './metronome/metronome-panel.tsx';
import { PracticeView } from './practice/practice-view.tsx';
import { t } from './strings.ts';
import { ThemeArt } from './theme/theme-art.tsx';
import { DEFAULT_THEME, type Theme } from './theme/theme.ts';
import { Tabs } from './tabs.tsx';
import { TwoWaySwitch } from './two-way-switch.tsx';

type Area = 'explore' | 'practice' | 'lessons';

interface AppProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly voicings: readonly ChordVoicing[];
  readonly practice: readonly PracticeExercise[];
  readonly curriculum: Curriculum;
  readonly audio: AudioEngine;
}

export function App({ instruments, voicings, practice, curriculum, audio }: AppProps) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [notation, setNotation] = useState<NotationStyle>(DEFAULT_NOTATION_STYLE);
  const [area, setArea] = useState<Area>('explore');
  const [instrumentId, setInstrumentId] = useState(DEFAULT_INSTRUMENT_ID);
  const instrument = instruments.find(({ id }) => id === instrumentId);
  // Only while the app is open; saving it comes with US-901.
  const [completed, setCompleted] = useState<ReadonlySet<string>>(new Set());

  // The notes of one area do not go on playing in the other.
  useEffect(() => audio.stop(), [audio, area]);

  return (
    <div className={styles.page} data-theme={theme}>
      <div className={styles.bar}>
        <TwoWaySwitch
          label={t('notation.label')}
          left={{ value: 'letters', text: t('notation.letters') }}
          right={{ value: 'solfege', text: t('notation.solfege') }}
          value={notation}
          onChange={setNotation}
        />
        <TwoWaySwitch
          label={t('theme.label')}
          left={{ value: 'measure', text: t('theme.measure') }}
          right={{ value: 'wood', text: t('theme.wood') }}
          value={theme}
          onChange={setTheme}
        />
      </div>
      <header className={styles.header}>
        <div className={styles.title}>
          <h1>{APP_NAME}</h1>
          <p>{t('app.tagline')}</p>
        </div>
        <ThemeArt theme={theme} />
      </header>
      <main>
        <Tabs
          label={t('tabs.label')}
          value={area}
          onChange={setArea}
          tabs={[
            {
              id: 'explore',
              text: t('tabs.explore'),
              panel: (
                <FretboardExplorer
                  instruments={instruments}
                  voicings={voicings}
                  initialInstrumentId={DEFAULT_INSTRUMENT_ID}
                  onInstrumentChange={setInstrumentId}
                  notation={notation}
                  audio={audio}
                />
              ),
            },
            {
              id: 'practice',
              text: t('tabs.practice'),
              panel: instrument && (
                <PracticeView
                  exercises={practice}
                  instrument={instrument}
                  notation={notation}
                  audio={audio}
                />
              ),
            },
            {
              id: 'lessons',
              text: t('tabs.lessons'),
              panel: instrument && (
                <LessonsView
                  curriculum={curriculum}
                  completed={completed}
                  onComplete={(id) => setCompleted((previous) => new Set([...previous, id]))}
                  instrument={instrument}
                  voicings={voicings}
                  notation={notation}
                  audio={audio}
                />
              ),
            },
          ]}
        />
        <MetronomePanel audio={audio} />
      </main>
      <footer className={styles.footer}>{t('app.status')}</footer>
    </div>
  );
}
