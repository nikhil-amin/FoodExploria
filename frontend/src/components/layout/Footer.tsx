import { Link } from 'react-router'
import logoMark from '@/assets/logo-mark.png'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="relative mt-24 text-ink">
      {/* The land meets the water along one swelling coastline. */}
      <svg aria-hidden viewBox="0 0 1440 90" preserveAspectRatio="none" className="block h-14 w-full sm:h-20">
        <path d="M0 90V58C160 10 330 4 520 34C700 62 840 80 1010 50C1170 22 1300 8 1440 30V90Z" fill="#8ed462" />
      </svg>
      <div className="bg-land">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-6 pb-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" className="inline-flex items-center gap-3 text-2xl font-extrabold tracking-tight">
              <img src={logoMark} alt="" className="size-12 rounded-full bg-[#f5f3ee]" />
              Food Exploria
            </Link>
            <p className="display mt-4 text-3xl">Good Food is Good Mood</p>
          </div>
          <nav aria-label="Footer" className="flex flex-col gap-1">
            <p className="mb-1 text-sm font-extrabold">Explore</p>
            <Link to="/menu" className="w-fit py-1 hover:underline">Food Zone</Link>
            <Link to="/about" className="w-fit py-1 hover:underline">About</Link>
            <Link to="/contact" className="w-fit py-1 hover:underline">Contact</Link>
            <a href="/api/docs" className="w-fit py-1 hover:underline">API docs</a>
          </nav>
          <div className="text-sm leading-relaxed">
            <p className="mb-1 font-extrabold">About this demo</p>
            <p>A 2017 college project, rebuilt. Restaurants, dishes and people are made up, and no payment is ever taken.</p>
          </div>
        </div>
        <p className="mx-auto max-w-6xl border-t-2 border-ink/15 px-4 py-5 text-sm">Food Exploria 2017–{YEAR} · © All Rights Reserved</p>
      </div>
    </footer>
  )
}
