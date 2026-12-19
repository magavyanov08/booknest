type Tone = 'accent' | 'muted';

interface BadgeProps {
  value: string | number;
  label?: string;
  tone?: Tone;
}

export function Badge({ value, label, tone = 'accent' }: BadgeProps) {
  return (
    <span className={tone === 'muted' ? 'badge badge--muted' : 'badge'} aria-label={label}>
      {value}
    </span>
  );
}
