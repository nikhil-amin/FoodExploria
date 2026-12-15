import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { publicApi } from '@/api/endpoints'
import { menuKey } from '@/api/queryKeys'
import hero from '@/assets/slide002.jpg'
import thali from '@/assets/slide001.jpg'
import { homeFor, useMe } from '@/auth/useAuth'
import { Button } from '@/components/ui/button'
import { cn, landFor, plural } from '@/lib/utils'

const steps = [
  { title: 'Open the Food Zone', text: 'Browse every restaurant on one map, from kathi rolls and thalis to pizzas and desserts.' },
  { title: 'Fill one cart', text: 'Add dishes from as many restaurants as you like and change quantities any time.' },
  { title: 'Check out once', text: 'Pay cash on delivery or with the demo online payment. Each restaurant gets its own order number.' },
]

const promises = [
  { title: 'No minimum order', text: 'Order one roll or a feast.' },
  { title: 'An order number for every restaurant', text: 'Keep it handy whenever you talk to us.' },
  { title: 'Pay your way', text: 'Cash on delivery, or the clearly labelled demo payment.' },
]

export function HomePage() {
  const { data: user } = useMe()
  const menu = useQuery({ queryKey: menuKey, queryFn: publicApi.menu })
  const orderLink = user ? homeFor(user.role) : '/menu'

  const restaurants = [...new Map((menu.data ?? []).map((m) => [m.restaurantId, m.restaurantName])).entries()].map(([id, name]) => ({
    id,
    name,
    dishes: menu.data!.filter((m) => m.restaurantId === id).length,
  }))

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <svg aria-hidden viewBox="0 0 800 600" preserveAspectRatio="none" className="absolute top-0 right-0 -z-10 h-[78%] w-full sm:h-full sm:w-[62%]">
          <path d="M800 0V560C730 600 650 560 590 520C520 474 470 520 400 500C310 474 300 390 230 360C150 326 60 300 40 220C20 140 110 70 120 0Z" fill="#8ed462" />
        </svg>
        {/* Bleeds off the page edge, never cut flat by the next band. */}
        <span aria-hidden className="lobe absolute bottom-10 -left-32 -z-10 hidden size-72 bg-pond lg:block" />
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-10 pb-20 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:pb-28">
          <div>
            <h1 className="display text-[clamp(3.5rem,11vw,7rem)]">Good Food is Good Mood</h1>
            <p className="mt-6 max-w-md text-xl leading-snug">
              Feeling hungry? Fill one cart from several local kitchens. Each restaurant gets its own order and order number.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button asChild size="lg" variant="ink" chip>
                <Link to={orderLink}>Order now</Link>
              </Button>
              {!user && (
                <Button asChild size="lg" variant="secondary">
                  <Link to="/login#demo">Try a demo account</Link>
                </Button>
              )}
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <img src={hero} alt="Plates of Indian food served at a table" className="lobe aspect-[5/4] w-full object-cover" />
            <span className="absolute top-4 -right-1 rounded-full bg-sun px-5 py-2.5 text-lg font-extrabold ring-2 ring-ink sm:-right-4">
              Demo menu
            </span>
            <span aria-hidden className="lobe absolute -bottom-6 -left-4 size-20 bg-coral sm:size-24" />
          </div>
        </div>
      </section>

      <section aria-labelledby="how" className="mx-auto max-w-6xl px-4 py-14">
        <h2 id="how" className="display text-4xl sm:text-5xl">How to order</h2>
        <p className="mt-2 text-lg text-ink-soft">Three stops on the way to a good mood.</p>
        <ol className="relative mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
          <svg aria-hidden viewBox="0 0 900 60" preserveAspectRatio="none" className="absolute top-7 left-[8%] hidden h-12 w-[84%] md:block">
            <path d="M0 30C150 0 300 60 450 30S750 0 900 30" fill="none" stroke="#2c2e2a" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" />
          </svg>
          {steps.map((s, i) => (
            <li key={s.title} className="relative">
              <span className={cn('relative flex size-16 items-center justify-center rounded-full text-2xl font-extrabold ring-4 ring-water', ['bg-land', 'bg-sun', 'bg-coral'][i])}>
                {i + 1}
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">{s.title}</h3>
              <p className="mt-2 max-w-xs text-ink-soft">{s.text}</p>
            </li>
          ))}
        </ol>
        <Button asChild chip className="mt-10">
          <Link to={orderLink}>Open the Food Zone</Link>
        </Button>
      </section>

      {restaurants.length > 0 && (
        <section aria-labelledby="kitchens" className="mx-auto max-w-6xl px-4 py-10">
          <h2 id="kitchens" className="display text-4xl sm:text-5xl">Kitchens on the map</h2>
          <ul className="mt-8 flex flex-wrap gap-3">
            {restaurants.map((r) => (
              <li key={r.id}>
                <Link
                  to={`/menu#restaurant-${r.id}`}
                  className={cn('lobe flex min-h-28 flex-col justify-center px-8 py-5 hover:ring-2 hover:ring-ink hover:ring-inset', landFor(r.id).bg)}
                >
                  <span className="text-2xl font-extrabold">{r.name}</span>
                  <span className="font-extrabold">{plural(r.dishes, 'dish', 'dishes')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Why Food Exploria" className="relative isolate my-14 overflow-hidden bg-lilac">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-3">
          {promises.map((p) => (
            <div key={p.title}>
              <h2 className="text-2xl leading-tight font-extrabold">{p.title}</h2>
              <p className="mt-2">{p.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="welcome" className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 md:grid-cols-[1fr_1.2fr]">
        <img src={thali} alt="A spread of Indian dishes" className="lobe aspect-square w-full max-w-sm object-cover" />
        <div className="max-w-prose">
          <h2 id="welcome" className="display text-4xl sm:text-5xl">Welcome to Food Exploria</h2>
          <p className="mt-5 text-lg leading-relaxed">
            Guests from Mangalore, Kerala or Chennai drop in, and one wants Chennai biryani while another asks for
            Kallumakkaya Fry from Calicut. We believe in Atithi Devo Bhava, so Food Exploria lets you order from several
            kitchens at once and keep everyone happy.
          </p>
          <p className="mt-4 text-lg font-extrabold">Yes, Food Exploria is another way to live life with our loved ones.</p>
        </div>
      </section>
    </>
  )
}
