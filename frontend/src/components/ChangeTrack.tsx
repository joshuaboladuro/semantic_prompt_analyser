interface Props {
  /** Both from 0 to 1000, as shown on the page to one decimal place. */
  beforeTenths: number;
  afterTenths: number;
  color: string;
}

/** Where a share started, as an open dot, and where it ended up, as a filled one. */
export function ChangeTrack({ beforeTenths, afterTenths, color }: Props) {
  const from = beforeTenths / 10;
  const to = afterTenths / 10;

  return (
    // The dots are centred on their figure, so the track stops short of the edges to fit them at 0 and 100.
    <div aria-hidden className="relative mx-1.5 h-3">
      <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
      <span
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full opacity-50 transition-all duration-500"
        style={{
          left: `${Math.min(from, to)}%`,
          width: `${Math.abs(to - from)}%`,
          background: color,
        }}
      />
      <span
        className="absolute top-0 size-3 -translate-x-1/2 rounded-full border-2 bg-surface transition-[left] duration-500"
        style={{ left: `${from}%`, borderColor: color }}
      />
      <span
        className="absolute top-0 size-3 -translate-x-1/2 rounded-full transition-[left] duration-500"
        style={{ left: `${to}%`, background: color }}
      />
    </div>
  );
}
