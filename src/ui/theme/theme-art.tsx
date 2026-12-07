import styles from './theme-art.module.css';
import type { Theme } from './theme.ts';

/** The drawing beside the title. Decorative only. */
export function ThemeArt({ theme }: { readonly theme: Theme }) {
  return theme === 'wood' ? <GuitarBody /> : <QuarterNotes />;
}

/** One bar of 4/4: four quarter notes (semínimas), the first one accented. */
function QuarterNotes() {
  return (
    <div className={styles.bar} aria-hidden="true">
      {[0, 1, 2, 3].map((beat) => (
        <svg key={beat} viewBox="0 0 100 130">
          <circle cx="42" cy={98 - beat * 12} r="24" />
          <rect x="58" y={44 - beat * 12} width="8" height="54" />
        </svg>
      ))}
    </div>
  );
}

function GuitarBody() {
  return (
    <svg className={styles.body} viewBox="0 0 620 400" aria-hidden="true">
      <path
        className={styles.top}
        d="M96 168C70 70 196-30 330 8c62 18 92 4 150-8 112-22 178 78 154 190-22 104-130 164-232 122-50-20-78-14-128 8C186 358 120 262 96 168Z"
      />
      <path
        className={styles.hole}
        d="M262 160c-4-52 42-92 92-88 54 4 88 48 82 98-6 48-48 80-94 74-46-4-76-38-80-84Z"
      />
      <path
        className={styles.rosette}
        d="M282 160c-2-40 32-70 72-68 42 4 66 38 62 76-6 38-38 60-74 56-36-4-58-30-60-64Z"
      />
    </svg>
  );
}
