import { Container } from '@/components/layout/Layout'

const beliefs = [
  { title: 'Interrogate the premise.', text: 'Test every assumption. Make sure the problems we aim to solve are the right ones.' },
  { title: 'Find the opportunity.', text: 'Dive head first into research and come up with a strategy that feels like an "aha!" moment.' },
  { title: 'Clients == teammates.', text: "You chose Food Exploria, and now we're one team with a shared mission. Let's figure it out together." },
  { title: 'Be tech-agnostic.', text: 'Our engineers favour versatility over specialisation, using the best technology for the job.' },
  { title: 'Design for real life.', text: 'The things we make add measurable value to your business and the lives of your users.' },
]

export function AboutPage() {
  return (
    <Container>
      <p className="text-center text-2xl font-semibold text-brand-800 italic">
        It&apos;s not our work life, it&apos;s our life&apos;s work.
      </p>
      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section>
          <h1 className="text-3xl font-bold">Our team</h1>
          <p className="mt-4 leading-relaxed text-stone-700">
            Food Exploria was founded in 2017. We care about quality, craft and disciplined experimentation. We are
            active contributors to open source software. We help innovate, develop and pioneer.
          </p>
          <h2 className="mt-10 text-2xl font-bold">A few things we believe</h2>
          <ol className="mt-4 space-y-4">
            {beliefs.map((b, i) => (
              <li key={b.title} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
                <p className="font-semibold text-ink">
                  {i + 1}. {b.title}
                </p>
                <p className="mt-1 text-sm text-stone-600">{b.text}</p>
              </li>
            ))}
          </ol>
        </section>
        <section>
          <h2 className="text-3xl font-bold">About us</h2>
          <div className="mt-4 space-y-4 leading-relaxed text-stone-700">
            <p>
              Food Exploria brings restaurants and food lovers together online. Restaurants keep their menus up to
              date from their own control panel, and customers order from several restaurants in one go, with an
              order number for every order.
            </p>
            <p>
              It replaces manual record keeping with a reliable, secure and fast system, so restaurants can spend
              their time on the food rather than on the paperwork, and keep accurate records without duplicate
              entries.
            </p>
          </div>
          <div className="mt-8 rounded-2xl bg-brand-700 p-6 text-white shadow">
            <h2 className="text-xl font-bold">Our mission is to ensure nobody has a bad meal.</h2>
            <p className="mt-3 text-brand-100">We do this by</p>
            <h3 className="mt-4 font-semibold">Helping people discover great food around them.</h3>
            <p className="mt-1 text-sm text-brand-100">
              Restaurants keep their dishes, photos and prices fresh, so you have all you need to make an informed
              choice.
            </p>
            <h3 className="mt-4 font-semibold">Enabling restaurants to create amazing experiences.</h3>
            <p className="mt-1 text-sm text-brand-100">
              With simple management tools, restaurants spend more time focusing on the food itself, which
              translates directly into better dining experiences.
            </p>
          </div>
        </section>
      </div>
    </Container>
  )
}
