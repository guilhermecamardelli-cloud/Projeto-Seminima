import { APP_NAME } from '../config/app.ts';
import { t } from './strings.ts';

export function App() {
  return (
    <main>
      <h1>{APP_NAME}</h1>
      <p>{t('app.tagline')}</p>
      <p>{t('app.status')}</p>
    </main>
  );
}
