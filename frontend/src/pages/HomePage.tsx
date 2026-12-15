import { Link } from 'react-router'
import deliveryIcon from '@/assets/delivery.png'
import trackingIcon from '@/assets/location.png'
import logo from '@/assets/logo.png'
import minimumIcon from '@/assets/minimum.png'
import hero from '@/assets/slide002.jpg'
import { Button } from '@/components/ui/button'
import { homeFor, useMe } from '@/auth/useAuth'

const promises = [
  { icon: minimumIcon, title: 'No minimum order', text: 'Order any amount you want, no restrictions.' },
  { icon: trackingIcon, title: 'An order number for every order', text: 'Keep it handy whenever you talk to us about your order.' },
  { icon: deliveryIcon, title: 'Superfast delivery', text: 'Hot food delivered to your doorstep.' },
]

const steps = [
  {
    title: 'Open the Food Zone',
    text: 'Log in and browse dishes from every restaurant on Food Exploria, from kathi rolls and thalis to pizzas and desserts.',
  },
  {
    title: 'Choose your dishes',
    text: 'Pick a quantity and add the dishes you have been waiting to enjoy to your cart. Change quantities any time before you check out.',
  },
  {
    title: 'Check out and pay online or cash on delivery',
    text: 'Hit Check Out, confirm your delivery address and choose how to pay. You get an order number for every restaurant you order from.',
  },
]

export function HomePage() {
  const { data: user } = useMe()
  const orderLink = user ? homeFor(user.role) : '/login?next=%2Fmenu'
  return (
    <>
      <section className="relative isolate overflow-hidden bg-stone-900 text-white">
        <img src={hero} alt="" className="absolute inset-0 -z-10 size-full object-cover opacity-40" />
        <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-24 text-center sm:py-32">
          <img src={logo} alt="Food Exploria logo" className="w-48 rounded-2xl shadow-xl ring-4 ring-white/80 sm:w-56" />
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl">Good Food is Good Mood</h1>
          <p className="mt-4 text-xl text-stone-200">Feeling Hungry?</p>
          <Button asChild size="lg" className="mt-6">
            <Link to={orderLink}>Order Now</Link>
          </Button>
        </div>
      </section>

      <section aria-label="Why Food Exploria" className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:grid-cols-3">
        {promises.map((p) => (
          <div key={p.title} className="flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm ring-1 ring-stone-200">
            <img src={p.icon} alt="" className="size-16" />
            <h2 className="mt-4 text-sm font-bold tracking-wide text-brand-800 uppercase">{p.title}</h2>
            <p className="mt-2 text-sm text-stone-600">{p.text}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-3xl px-4 py-6 text-stone-700">
        <h2 className="text-center text-3xl font-bold text-ink">Welcome to Food Exploria</h2>
        <div className="mt-6 space-y-4 leading-relaxed">
          <p>
            Remember the last time guests from Mangalore, Kerala or Chennai announced a surprise visit to your sweet
            home? It is followed by sincere requests: let&apos;s have the famous biryani of Chennai, while someone
            else asks for Kallumakkaya Fry from Calicut. As if the prime purpose was to taste the food rather than to
            see how you are doing. Well, we know they just love being pampered by you.
          </p>
          <p>Whatever the shower of love, we believe in Atithi Devo Bhava. Right as always.</p>
          <p className="font-semibold text-brand-800">Food Exploria: Good Food is Good Mood</p>
          <p>
            Food Exploria makes your quest for a good lunch or dinner, delivered home, all the more interesting,
            especially when you are scratching your head to entertain your guests and meet their demands.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="text-center text-3xl font-bold text-ink">How to order?</h2>
        <p className="mt-2 text-center text-stone-600">All it takes is 3 easy steps:</p>
        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-stone-200">
              <span className="flex size-10 items-center justify-center rounded-full bg-brand-700 font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-bold text-ink">{s.title}</h3>
              <p className="mt-2 text-sm text-stone-600">{s.text}</p>
            </li>
          ))}
        </ol>
        <p className="mt-10 text-center text-lg font-medium text-stone-700">
          Yes, Food Exploria is another way to live life with our loved ones…
        </p>
      </section>
    </>
  )
}
