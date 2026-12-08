import styles from './two-way-switch.module.css';

interface Side<Option extends string> {
  readonly value: Option;
  readonly text: string;
}

interface TwoWaySwitchProps<Option extends string> {
  /** For screen readers: what is on when the switch is on the right side. */
  readonly label: string;
  readonly left: Side<Option>;
  readonly right: Side<Option>;
  readonly value: Option;
  readonly onChange: (value: Option) => void;
}

/** Two-position switch, like a pickup selector, with the name of each side beside it. */
export function TwoWaySwitch<Option extends string>(props: TwoWaySwitchProps<Option>) {
  const { label, left, right, value, onChange } = props;
  const isRight = value === right.value;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isRight}
      aria-label={label}
      className={styles.switch}
      onClick={() => onChange(isRight ? left.value : right.value)}
    >
      <span className={isRight ? undefined : styles.current}>{left.text}</span>
      <span className={styles.track}>
        <span className={styles.lever} />
      </span>
      <span className={isRight ? styles.current : undefined}>{right.text}</span>
    </button>
  );
}
