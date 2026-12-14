import { useEffect, useId, useRef, useState } from 'react';
import type { InstrumentDefinition } from '../../core/instrument/index.ts';
import type { FileService } from '../../platform/index.ts';
import { t } from '../strings.ts';
import type { Theme } from '../theme/theme.ts';
import {
  InvalidScoreFileError,
  type CreateFileScoreRenderer,
  type FileScoreRenderer,
  type ScoreFile,
} from './score-renderer.ts';
import styles from './tablature.module.css';

/** The formats alphaTab reads (US-703): Guitar Pro 3 to 8, and MusicXML, plain or compressed. */
export const SCORE_FILE_EXTENSIONS = [
  '.gp',
  '.gp3',
  '.gp4',
  '.gp5',
  '.gpx',
  '.musicxml',
  '.xml',
  '.mxl',
] as const;

interface ScoreFileViewProps {
  readonly files: FileService;
  /** Gives strings and frets to the notes of a file that has none (decision 74). */
  readonly instrument: InstrumentDefinition;
  readonly createRenderer: CreateFileScoreRenderer;
  /** Drawn again in the new colors when the look changes (#84). */
  readonly theme: Theme;
}

type Status =
  | { readonly kind: 'empty' }
  | { readonly kind: 'loading' }
  | { readonly kind: 'invalid'; readonly name: string }
  | { readonly kind: 'failed' }
  | { readonly kind: 'open'; readonly name: string; readonly file: ScoreFile };

/** Opens a Guitar Pro or MusicXML file from the device and shows it as staff and tablature. */
export function ScoreFileView({ files, instrument, createRenderer, theme }: ScoreFileViewProps) {
  const element = useRef<HTMLDivElement>(null);
  const renderer = useRef<Promise<FileScoreRenderer> | undefined>(undefined);
  const [status, setStatus] = useState<Status>({ kind: 'empty' });
  const [track, setTrack] = useState(0);
  const [drawing, setDrawing] = useState(false);
  const id = useId();

  // The library loads with the first file, not with the app.
  function made(): Promise<FileScoreRenderer> {
    renderer.current ??= createRenderer(element.current!);
    return renderer.current;
  }

  useEffect(
    () => () => {
      void renderer.current?.then((made) => made.destroy());
      renderer.current = undefined;
    },
    [],
  );

  const open = status.kind === 'open';
  useEffect(() => {
    if (!open || renderer.current === undefined) return;
    let alive = true;
    void renderer.current
      .then((made) => made.showTrack(track))
      .then(
        () => alive && setDrawing(false),
        () => alive && setStatus({ kind: 'failed' }),
      );
    return () => {
      alive = false;
    };
  }, [open, status, track, theme]);

  async function choose() {
    const picked = await files.open(SCORE_FILE_EXTENSIONS);
    if (picked === undefined) return;
    setStatus({ kind: 'loading' });
    try {
      const file = await (await made()).load(picked.bytes, instrument);
      setTrack(0);
      setDrawing(true);
      setStatus({ kind: 'open', name: picked.name, file });
    } catch (error) {
      setStatus(
        error instanceof InvalidScoreFileError
          ? { kind: 'invalid', name: picked.name }
          : { kind: 'failed' },
      );
    }
  }

  return (
    <section className={styles.tablature} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {t('scoreFile.title')}
      </h2>
      <p className={styles.status}>{t('scoreFile.intro')}</p>
      <div className={styles.fileBar}>
        <button type="button" className={styles.open} onClick={() => void choose()}>
          {t('scoreFile.open')}
        </button>
        {status.kind === 'open' && status.file.tracks.length > 1 && (
          <label className={styles.track}>
            {t('scoreFile.track')}
            <select
              value={track}
              onChange={(event) => {
                setDrawing(true);
                setTrack(Number(event.target.value));
              }}
            >
              {status.file.tracks.map((name, index) => (
                <option key={index} value={index}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>
      {status.kind === 'open' && (
        <p className={styles.status}>
          {status.file.title
            ? t('scoreFile.openTitled', { name: status.name, title: status.file.title })
            : t('scoreFile.openNamed', { name: status.name })}
        </p>
      )}
      {(status.kind === 'loading' || (status.kind === 'open' && drawing)) && (
        <p className={styles.status}>{t('scoreFile.loading')}</p>
      )}
      {status.kind === 'invalid' && (
        <p className={styles.status} role="alert">
          {t('scoreFile.invalid', { name: status.name })}
        </p>
      )}
      {status.kind === 'failed' && (
        <p className={styles.status} role="alert">
          {t('scoreFile.failed')}
        </p>
      )}
      <div
        ref={element}
        className={`${styles.score} ${styles.page}`}
        role="img"
        aria-label={t('scoreFile.label')}
        hidden={status.kind !== 'open'}
      />
    </section>
  );
}
