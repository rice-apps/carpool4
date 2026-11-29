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
