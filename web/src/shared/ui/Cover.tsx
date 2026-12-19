interface CoverProps {
  title: string;
  className: string;
}

const PALETTE = ['#7c3aed', '#0f766e', '#b45309', '#be123c', '#1d4ed8', '#4d7c0f'] as const;

function colorFor(title: string): string {
  let hash = 7;
  for (let index = 0; index < title.length; index += 1) hash = (hash * 31 + title.charCodeAt(index)) % 997;
  return PALETTE[hash % PALETTE.length] ?? PALETTE[0];
}

export function Cover({ title, className }: CoverProps) {
  return (
    <figure className={`${className} ${className}--empty`} aria-hidden="true" style={{ backgroundColor: colorFor(title) }}>
      <span className="card__cover-title">{title}</span>
    </figure>
  );
}
