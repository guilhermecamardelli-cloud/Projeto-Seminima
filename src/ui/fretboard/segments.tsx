import { useId } from 'react';
import styles from './fretboard-explorer.module.css';

interface SegmentsProps<Option extends string> {
  readonly legend: string;
  readonly options: readonly Option[];
  readonly textOf: (option: Option) => string;
  readonly value: Option;
  readonly onChange: (option: Option) => void;
  readonly className?: string | undefined;
}

/** A choice between a few options, all in view: radio buttons drawn side by side. */
export function Segments<Option extends string>(props: SegmentsProps<Option>) {
  const { legend, options, textOf, value, onChange, className = '' } = props;
  const name = useId();
  return (
    <fieldset className={`${styles.field} ${className}`}>
      <legend>{legend}</legend>
      <div className={styles.segments}>
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{textOf(option)}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
