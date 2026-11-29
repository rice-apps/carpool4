export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`text-[17px] font-extrabold tracking-[-0.035em] ${className}`}
    >
      rice<span className="text-primary">carpool</span>
    </span>
  );
}
