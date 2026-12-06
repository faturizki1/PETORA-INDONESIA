type RouteLoadingProps = {
  label: string;
};

export function RouteLoading({ label }: RouteLoadingProps) {
  return (
    <div
      aria-live="polite"
      className="mx-auto w-full max-w-6xl px-4 py-10 text-sm text-[#668076] sm:px-6"
      role="status"
    >
      {label}
    </div>
  );
}
