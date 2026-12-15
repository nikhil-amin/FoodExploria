import { Link } from 'react-router'
import { Container } from '@/components/layout/Layout'
import { Button } from '@/components/ui/button'

const changes = [
  { then: 'Passwords stored as plain text', now: 'BCrypt hashes' },
  { then: 'Prices sent from the browser and trusted', now: 'The server prices every order from the menu' },
  { then: 'A random order number shown but never saved', now: 'Saved, unique, readable order numbers' },
  { then: 'Any logged-in user could change any dish', now: 'Managers change only their own restaurant’s dishes' },
  { then: 'Managers typed an image path by hand', now: 'Real photo uploads, checked by content and size' },
  { then: 'Contact form did nothing', now: 'Messages are saved' },
  { then: 'Card number form on the payment page', now: 'A demo payment page with no card fields' },
]

export function AboutPage() {
  return (
    <>
      <div className="relative isolate overflow-hidden">
        <span aria-hidden className="lobe absolute -top-24 -right-24 -z-10 hidden size-[420px] bg-lilac sm:block" />
        <Container className="pb-6">
          <h1 className="display max-w-3xl text-[clamp(3.25rem,9vw,6rem)]">About Food Exploria</h1>
          <p className="mt-6 max-w-2xl text-xl leading-snug">
            An online food-ordering app where customers order from local restaurants, and restaurant managers run
            their menu and orders. One cart can hold dishes from several restaurants; each restaurant gets its own
            order and order number.
          </p>
        </Container>
      </div>

      <Container className="grid gap-12 pt-6 lg:grid-cols-[1fr_1.15fr]">
        <section aria-labelledby="story">
          <h2 id="story" className="display text-4xl">From a 2017 college project</h2>
          <div className="mt-5 max-w-prose space-y-4 text-lg leading-relaxed">
            <p>
              Food Exploria began in 2017 as a PHP and MySQL college project. It has been rebuilt on a modern stack,
              React and TypeScript in front of a Spring Boot and PostgreSQL API, with every original feature kept,
              the security problems fixed and the half-built parts finished.
            </p>
            <p>
              Everything you see here is a portfolio demo: the restaurants, dishes and people are made up, payments
              are pretend, and nothing is delivered. Try it with the demo accounts on the login page.
            </p>
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild chip><Link to="/login#demo">Try the demo accounts</Link></Button>
            <Button asChild variant="secondary"><a href="/api/docs">Read the API docs</a></Button>
          </div>
          <p className="mt-6">
            The 2017 code is kept at the{' '}
            <a className="font-extrabold underline" href="https://github.com/nikhil-amin/FoodExploria/tree/v1-php" rel="noreferrer noopener" target="_blank">
              v1-php tag on GitHub
            </a>
            .
          </p>
        </section>

        <section aria-labelledby="changed" className="rounded-[32px] bg-land p-6 sm:p-8">
          <h2 id="changed" className="display text-4xl">What changed</h2>
          <table className="mt-6 w-full text-left">
            <caption className="sr-only">2017 compared with now</caption>
            <thead>
              <tr className="text-sm">
                <th scope="col" className="pr-4 pb-2 font-extrabold">2017</th>
                <th scope="col" className="pb-2 font-extrabold">Now</th>
              </tr>
            </thead>
            <tbody>
              {changes.map((c) => (
                <tr key={c.then} className="border-t-2 border-ink/15 align-top">
                  <td className="py-3 pr-4 text-ink/80">{c.then}</td>
                  <td className="py-3 font-extrabold">{c.now}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </Container>
    </>
  )
}
