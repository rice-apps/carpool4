/**
 * A time with a tight colon.
 *
 * Tabular figures are what let the time column line up down the board, but they
 * give the colon a full digit advance too — 12.55px against its natural 5.95px
 * at 20px. That reads as "11 : 00", and worse, pushes a five-character time to
 * 62.76px inside a 60px column. Pulling the colon back by the difference
 * (0.33em, split either side) restores both the spacing and the fit, and does
 * it in em so every size inherits the correction.
 */
export function Clock({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const [hour, ...rest] = value.split(":");
  return (
    <span className={className}>
      {hour}
      <span className="tt-colon">:</span>
      {rest.join(":")}
    </span>
  );
}
