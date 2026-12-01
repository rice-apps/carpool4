export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`text-[18px] font-bold tracking-[-0.02em] text-primary ${className}`}
    >
      rice<span className="font-normal text-accent">carpool</span>
    </span>
  );
}
