import { useId, useState } from 'react';
import { APP_SLUG } from '../../config/app.ts';
import type { FileService } from '../../platform/index.ts';
import {
  exportProgress,
  ImportError,
  importProgress,
  summarize,
  type ImportProblem,
  type Progress,
} from '../../progress/index.ts';
import { t } from '../strings.ts';
import { useToday } from '../use-today.ts';
import styles from './progress-file.module.css';

interface ProgressFileProps {
  readonly progress: Progress;
  readonly files: FileService;
  /** Puts the imported progress in place of this one. */
  readonly onReplace: (progress: Progress) => void;
}

type Message =
  | { readonly kind: 'exported'; readonly name: string }
  | { readonly kind: 'imported' }
  | { readonly kind: 'problem'; readonly problem: ImportProblem };

/**
 * Exports the progress to a file and imports it on the web or the desktop (US-1103, decision
 * 89). Importing replaces the whole progress, after the user compares the two and confirms.
 */
export function ProgressFile({ progress, files, onReplace }: ProgressFileProps) {
  const id = useId();
  const today = useToday();
  const [pending, setPending] = useState<Progress>();
  const [message, setMessage] = useState<Message>();

  async function exportFile() {
    const name = `${APP_SLUG}-progresso-${today}.json`;
    const text = exportProgress(progress, new Date().toISOString());
    await files.save({ name, text, type: 'application/json' });
    setMessage({ kind: 'exported', name });
  }

  async function importFile() {
    setMessage(undefined);
    const file = await files.open(['.json']);
    if (file === undefined) return;
    try {
      setPending(importProgress(file.bytes));
    } catch (error) {
      if (!(error instanceof ImportError)) throw error;
      setPending(undefined);
      setMessage({ kind: 'problem', problem: error.problem });
    }
  }

  function confirm(next: Progress) {
    onReplace(next);
    setPending(undefined);
    setMessage({ kind: 'imported' });
  }

  const here = summarize(progress);
  const there = pending && summarize(pending);

  return (
    <section className={styles.panel} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={styles.title}>
        {t('progress-file.title')}
      </h2>
      <p className={styles.hint}>{t('progress-file.intro')}</p>
      <div className={styles.actions}>
        <button type="button" className={styles.button} onClick={() => void exportFile()}>
          {t('progress-file.export')}
        </button>
        <button type="button" className={styles.button} onClick={() => void importFile()}>
          {t('progress-file.import')}
        </button>
      </div>

      {pending && there && (
        <div className={styles.confirm} role="group" aria-labelledby={`${id}-confirm`}>
          <p id={`${id}-confirm`} className={styles.question}>
            {t('progress-file.confirm')}
          </p>
          <p className={styles.hint}>{t('progress-file.confirm-hint')}</p>
          <table className={styles.compare}>
            <thead>
              <tr>
                <td />
                <th scope="col">{t('progress-file.here')}</th>
                <th scope="col">{t('progress-file.file')}</th>
              </tr>
            </thead>
            <tbody>
              {(['lessons', 'points', 'answers'] as const).map((key) => (
                <tr key={key}>
                  <th scope="row">{t(`progress-file.${key}`)}</th>
                  <td>{here[key]}</td>
                  <td>{there[key]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className={styles.actions}>
            <button type="button" className={styles.strong} onClick={() => confirm(pending)}>
              {t('progress-file.replace')}
            </button>
            <button type="button" className={styles.button} onClick={() => setPending(undefined)}>
              {t('progress-file.cancel')}
            </button>
          </div>
        </div>
      )}

      {message?.kind === 'problem' ? (
        <p className={styles.message} role="alert">
          {t(`progress-file.${message.problem}`)}
        </p>
      ) : (
        <p className={styles.message} role="status">
          {message?.kind === 'exported' && t('progress-file.exported', { name: message.name })}
          {message?.kind === 'imported' && t('progress-file.imported')}
        </p>
      )}
    </section>
  );
}
