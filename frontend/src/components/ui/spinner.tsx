export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-16 text-ink-soft">
      <span aria-hidden className="flex gap-1.5">
        <span className="size-3 dot-rise rounded-full bg-land [animation-delay:0s]" />
        <span className="size-3 dot-rise rounded-full bg-sun [animation-delay:0.15s]" />
        <span className="size-3 dot-rise rounded-full bg-coral [animation-delay:0.3s]" />
      </span>
      <span className="font-extrabold">{label}…</span>
    </div>
  )
}
