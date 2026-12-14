import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import { sequenceBars, type NoteSequence } from '../../core/sequence/index.ts';
import { t } from '../strings.ts';
import type { Theme } from '../theme/theme.ts';
import type { CreateScoreRenderer, ScoreRenderer, TablatureScore } from './score-renderer.ts';
import styles from './tablature.module.css';

interface TablatureProps {
  readonly instrument: InstrumentDefinition;
  readonly sequence: NoteSequence;
  /** The step that sounds; undefined when nothing plays. */
  readonly playingStep: number | undefined;
  readonly createRenderer: CreateScoreRenderer;
  /** The look: the drawing takes its colors, so it is drawn again when the look changes (#84). */
  readonly theme: Theme;
  /** The heading over the drawing; "Pauta e tablatura" when not given. */
  readonly title?: string;
}

/**
 * The sequence as tablature (US-701): in bars of 4/4, a step that crosses the barline tied,
 * and the step that sounds marked, as on the neck.
 */
export function Tablature(props: TablatureProps) {
  const { instrument, sequence, playingStep, createRenderer, theme, title } = props;
  const element = useRef<HTMLDivElement>(null);
  const [renderer, setRenderer] = useState<ScoreRenderer | undefined>(undefined);
  // What is on screen, to know when the drawing has caught up with the sequence.
  const [drawn, setDrawn] = useState<{ score: TablatureScore; theme: Theme } | undefined>(
    undefined,
  );
  const [failed, setFailed] = useState(false);
  const bars = useMemo(() => sequenceBars(sequence), [sequence]);
  const ready =
    !failed &&
    drawn?.score.bars === bars &&
    drawn.score.instrument === instrument &&
    drawn.theme === theme;
  const id = useId();

  useEffect(() => {
    let alive = true;
    let made: ScoreRenderer | undefined;
    createRenderer(element.current!).then(
      (created) => {
        if (alive) {
          made = created;
          setRenderer(created);
        } else {
          created.destroy();
        }
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
      made?.destroy();
      setRenderer(undefined);
    };
  }, [createRenderer]);

  useEffect(() => {
    if (renderer === undefined) return;
    let alive = true;
    const score: TablatureScore = { instrument, bars };
    renderer.show(score).then(
      () => {
        if (!alive) return;
        setDrawn({ score, theme });
        setFailed(false);
      },
      () => {
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [renderer, instrument, bars, theme]);

  useEffect(() => {
    if (renderer !== undefined && ready) renderer.highlight(playingStep);
  }, [renderer, ready, playingStep]);

  return (
    <section className={styles.tablature} aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className={styles.title}>
        {title ?? t('tablature.title')}
      </h3>
      {!ready && !failed && <p className={styles.status}>{t('tablature.loading')}</p>}
      {failed && (
        <p className={styles.status} role="alert">
          {t('tablature.failed')}
        </p>
      )}
      <div
        ref={element}
        className={styles.score}
        role="img"
        aria-label={title ?? t('tablature.label')}
        hidden={failed}
      />
    </section>
  );
}
