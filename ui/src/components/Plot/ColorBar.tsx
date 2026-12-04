import styles from './ColorBar.module.css';
import { STOPS } from './colorScale';

interface ColorBarProps {
  label?: string;
  min: number;
  max: number;
}

/** Horizontal colour bar with min, label and max. */
export default function ColorBar({ label, min, max }: ColorBarProps) {
  if (!Number.isFinite(min)) {
    return null;
  }

  return (
    <div className={styles.colorBar}>
      <span>{min.toFixed(2)}</span>
      <div
        className={styles.gradient}
        style={{ background: `linear-gradient(to right, ${STOPS.join(', ')})` }}
      />
      <span>{max.toFixed(2)}</span>
      <span className={styles.colorLabel}>{label}</span>
    </div>
  );
}
