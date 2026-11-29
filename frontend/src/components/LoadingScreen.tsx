/**
 * Plain text rather than a spinner: these requests usually resolve in under a
 * frame, where motion is noise.
 */
export function LoadingScreen({ label = "Loading…" }: { label?: string }) {
  return (
    <p className="px-4 py-12 text-center text-[14px] text-t2" role="status">
      {label}
    </p>
  );
}
