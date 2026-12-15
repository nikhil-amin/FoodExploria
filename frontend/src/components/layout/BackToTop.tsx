import { ArrowUp } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Appears once the visitor is a full screen down; sits above the phone cart bar. */
export function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > window.innerHeight)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  if (!visible) return null
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}
      className="fixed right-4 bottom-28 z-30 flex size-12 items-center justify-center rounded-full bg-ink text-water ring-2 ring-water hover:bg-black md:right-6 md:bottom-8"
      aria-label="Back to top"
      title="Go to top"
    >
      <ArrowUp className="size-5" aria-hidden />
    </button>
  )
}
