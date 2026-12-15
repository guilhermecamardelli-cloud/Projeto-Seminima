import { useId, useState } from 'react';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { Technique } from '../../lessons/techniques.ts';
import type { CreateScoreRenderer } from '../score/score-renderer.ts';
import { Tablature } from '../score/tablature.tsx';
import { t } from '../strings.ts';
import type { Theme } from '../theme/theme.ts';
import styles from './practice.module.css';

interface TechniqueLibraryProps {
  readonly techniques: readonly Technique[];
  readonly instrument: InstrumentDefinition;
  readonly createScore: CreateScoreRenderer;
  readonly theme: Theme;
}

/**
 * The library of techniques (US-801): pick one to read how it is done and see its graded
 * exercises as staff and tablature, with the tempo to start at and to reach.
 */
export function TechniqueLibrary({
  techniques,
  instrument,
  createScore,
  theme,
}: TechniqueLibraryProps) {
  const [openId, setOpenId] = useState<string | undefined>(undefined);
  const id = useId();
  const open = techniques.find((technique) => technique.id === openId);

  return (
    <section className={styles.stats} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.heading}>
        {t('techniques.title')}
      </h2>
      <p className={styles.intro}>{t('techniques.intro')}</p>
      <ul className={styles.list}>
        {techniques.map((technique) => (
          <li key={technique.id}>
            <button
              type="button"
              className={styles.choice}
              aria-pressed={technique.id === openId}
              onClick={() => setOpenId(technique.id === openId ? undefined : technique.id)}
            >
              {technique.title}
            </button>
          </li>
        ))}
      </ul>

      {open && (
        <article className={styles.technique} aria-label={open.title}>
          <h3 className={styles.statsTitle}>{open.title}</h3>
          {open.description.split(/\n\s*\n/).map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {open.exercises.map((exercise) => (
            <div key={exercise.title}>
              <Tablature
                instrument={instrument}
                sequence={exercise.steps}
                playingStep={undefined}
                createRenderer={createScore}
                theme={theme}
                title={exercise.title}
              />
              <p className={styles.intro}>
                {t('techniques.tempo', { start: exercise.startBpm, target: exercise.targetBpm })}
              </p>
            </div>
          ))}
        </article>
      )}
    </section>
  );
}
