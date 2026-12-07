import { useState } from 'react';
import { APP_NAME, DEFAULT_INSTRUMENT_ID } from '../config/app.ts';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import styles from './app.module.css';
import { FretboardExplorer } from './fretboard/fretboard-explorer.tsx';
import { t } from './strings.ts';
import { ThemeArt } from './theme/theme-art.tsx';
import { ThemeSwitch } from './theme/theme-switch.tsx';
import { DEFAULT_THEME, type Theme } from './theme/theme.ts';

interface AppProps {
  readonly instruments: readonly InstrumentDefinition[];
}

export function App({ instruments }: AppProps) {
  const [theme, setTheme] = useState<Theme>(DEFAULT_THEME);

  return (
    <div className={styles.page} data-theme={theme}>
      <div className={styles.bar}>
        <ThemeSwitch theme={theme} onChange={setTheme} />
      </div>
      <header className={styles.header}>
        <div className={styles.title}>
          <h1>{APP_NAME}</h1>
          <p>{t('app.tagline')}</p>
        </div>
        <ThemeArt theme={theme} />
      </header>
      <main>
        <FretboardExplorer instruments={instruments} initialInstrumentId={DEFAULT_INSTRUMENT_ID} />
      </main>
      <footer className={styles.footer}>{t('app.status')}</footer>
    </div>
  );
}
