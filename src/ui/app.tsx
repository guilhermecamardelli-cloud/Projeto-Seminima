import { APP_NAME, DEFAULT_INSTRUMENT_ID } from '../config/app.ts';
import type { InstrumentDefinition } from '../core/instrument/index.ts';
import { FretboardExplorer } from './fretboard/fretboard-explorer.tsx';
import { t } from './strings.ts';

interface AppProps {
  readonly instruments: readonly InstrumentDefinition[];
}

export function App({ instruments }: AppProps) {
  return (
    <main>
      <header>
        <h1>{APP_NAME}</h1>
        <p>{t('app.tagline')}</p>
      </header>
      <FretboardExplorer instruments={instruments} initialInstrumentId={DEFAULT_INSTRUMENT_ID} />
      <footer>{t('app.status')}</footer>
    </main>
  );
}
