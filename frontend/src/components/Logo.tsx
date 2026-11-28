/**
 * Wordmark only. No pictorial mark has been designed yet — the favicon carries
 * the route arrow, which is the one shape this interface already uses.
 */
export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`text-[17px] font-extrabold tracking-[-0.035em] ${className}`}
    >
      rice<span className="text-primary">carpool</span>
    </span>
  );
}
