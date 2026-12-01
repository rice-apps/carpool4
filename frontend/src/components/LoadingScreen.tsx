export function LoadingScreen({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="px-4 py-12 text-center text-[14px] leading-6 text-t2" role="status">
      {label}
    </p>
  );
}
