import { coverUrl } from '../lib/format';

interface CoverProps {
  title: string;
  coverId: number | null;
  className: string;
}

export function Cover({ title, coverId, className }: CoverProps) {
  if (coverId === null) {
    return (
      <figure className={`${className} ${className}--empty`} aria-hidden="true">
        <span className="card__cover-title">{title}</span>
      </figure>
    );
  }
  return (
    <figure className={className} aria-hidden="true">
      <img src={coverUrl(coverId)} alt="" width={180} height={270} loading="lazy" decoding="async" />
    </figure>
  );
}
