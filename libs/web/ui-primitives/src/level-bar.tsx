interface LevelBarProps {
  value: number;
  minimum: number;
  label: string;
}

/** Stock against its minimum. The mark in the middle is the minimum; a full bar is twice that. */
export const LevelBar = ({ value, minimum, label }: LevelBarProps) => {
  const percent = Math.min(100, (value / Math.max(1, minimum * 2)) * 100);
  return (
    <span className={value <= minimum ? 'level level-low' : 'level'} role="img" aria-label={label} title={label}>
      <i style={{ width: `${percent}%` }} />
    </span>
  );
};
