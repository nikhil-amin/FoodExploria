import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <div className="relative isolate mx-auto flex size-48 items-center justify-center">
        <span aria-hidden className="lobe absolute inset-0 -z-10 bg-pond" />
        <p className="display text-7xl">404</p>
      </div>
      <h1 className="display mt-8 text-4xl">We can&apos;t find that page</h1>
      <p className="mt-3 text-lg">This spot isn&apos;t on the map. Stay hungry, and let&apos;s get you back on track.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild chip><Link to="/menu">Go to the Food Zone</Link></Button>
        <Button asChild variant="secondary"><Link to="/">Go home</Link></Button>
      </div>
    </div>
  )
}
