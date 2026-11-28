export default function AppLoadingPage() {
  return (
    <div role="status" className="flex min-h-40 items-center justify-center gap-3 text-base text-muted-foreground">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none" />
      Loading workspace…
    </div>
  );
}
