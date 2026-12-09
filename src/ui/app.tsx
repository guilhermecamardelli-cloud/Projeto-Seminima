import { useState } from 'react';
import type { AudioEngine } from '../audio/index.ts';
import { APP_NAME, DEFAULT_INSTRUMENT_ID } from '../config/app.ts';
import type { ChordVoicing } from '../core/fretboard/index.ts';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import { DEFAULT_NOTATION_STYLE, type NotationStyle } from '../core/notation/index.ts';
import styles from './app.module.css';
import { FretboardExplorer } from './fretboard/fretboard-explorer.tsx';
import { MetronomePanel } from './metronome/metronome-panel.tsx';
import { t } from './strings.ts';
import { ThemeArt } from './theme/theme-art.tsx';
import { DEFAULT_THEME, type Theme } from './theme/theme.ts';
import { TwoWaySwitch } from './two-way-switch.tsx';

interface AppProps {
  readonly instruments: readonly InstrumentDefinition[];
  readonly voicings: readonly ChordVoicing[];
  readonly audio: AudioEngine;
}

export function App({ instruments, voicings, audio }: AppProps) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);
  const [notation, setNotation] = useState<NotationStyle>(DEFAULT_NOTATION_STYLE);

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
        <FretboardExplorer
          instruments={instruments}
          voicings={voicings}
          initialInstrumentId={DEFAULT_INSTRUMENT_ID}
          notation={notation}
          audio={audio}
        />
        <MetronomePanel audio={audio} />
      </main>
      <footer className={styles.footer}>{t('app.status')}</footer>
    </div>
  );
}
