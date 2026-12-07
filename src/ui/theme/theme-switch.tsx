import { t } from '../strings.ts';
import type { Theme } from './theme.ts';
import styles from './theme-switch.module.css';

interface ThemeSwitchProps {
  readonly theme: Theme;
  readonly onChange: (theme: Theme) => void;
}

/** Two-position switch, like a pickup selector. The name of each side is the look it gives. */
export function ThemeSwitch({ theme, onChange }: ThemeSwitchProps) {
  const isWood = theme === 'wood';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isWood}
      aria-label={t('theme.label')}
      className={styles.switch}
      onClick={() => onChange(isWood ? 'measure' : 'wood')}
    >
      <span className={isWood ? undefined : styles.current}>{t('theme.measure')}</span>
      <span className={styles.track}>
        <span className={styles.lever} />
      </span>
      <span className={isWood ? styles.current : undefined}>{t('theme.wood')}</span>
    </button>
  );
}
