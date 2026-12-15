import { Link } from 'react-router'

const YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="mt-16 bg-stone-900 text-stone-400">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-6 text-sm sm:flex-row">
        <p>Food Exploria 2017–{YEAR} | © All Rights Reserved</p>
        <p className="italic text-stone-300">Good Food is Good Mood</p>
        <nav aria-label="Footer" className="flex gap-4">
          <Link to="/about" className="hover:text-white">About</Link>
          <Link to="/contact" className="hover:text-white">Contact Us</Link>
          <a href="/api/docs" className="hover:text-white">API docs</a>
        </nav>
      </div>
    </footer>
  )
}
