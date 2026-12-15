import { useQuery } from '@tanstack/react-query'
import { Plus, UtensilsCrossed } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { publicApi } from '@/api/endpoints'
import { menuKey } from '@/api/queryKeys'
import type { MenuItem } from '@/api/types'
import slide1 from '@/assets/slide001.jpg'
import slide2 from '@/assets/slide002.jpg'
import slide3 from '@/assets/slide003.jpg'
import { MAX_QUANTITY } from '@/cart/cartStore'
import { useCart, useCartMenuSync } from '@/cart/useCart'
import { ImageCarousel } from '@/components/ImageCarousel'
import { QuantityInput } from '@/components/QuantityInput'
import { Container } from '@/components/layout/Layout'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { formatINR } from '@/lib/utils'


function DishCard({ item, onAdd }: { item: MenuItem; onAdd: (item: MenuItem, quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1)
  const inputId = `qty-${item.id}`
  return (
    <article className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-stone-200" aria-labelledby={`dish-${item.id}`}>
      <img src={item.imageUrl} alt={item.name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
      <div className="flex flex-1 flex-col p-5">
        <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">{item.restaurantName}</p>
        <h2 id={`dish-${item.id}`} className="mt-1 text-lg font-bold text-ink">{item.name}</h2>
        <p className="mt-2 flex-1 text-sm text-stone-600">{item.description}</p>
        <p className="mt-4 text-xl font-bold text-ink">{formatINR(item.price)}</p>
        <form
          className="mt-4 flex items-end gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            onAdd(item, quantity)
            setQuantity(1)
          }}
        >
          <div className="w-24">
            <label htmlFor={inputId} className="block text-xs font-medium text-stone-600">Quantity</label>
            <QuantityInput id={inputId} value={quantity} onChange={setQuantity} />
          </div>
          <Button type="submit" className="flex-1" aria-label={`Add ${item.name} to cart`}>
            <Plus aria-hidden /> Add to Cart
          </Button>
        </form>
      </div>
    </article>
  )
}

export function FoodZonePage() {
  const menu = useQuery({ queryKey: menuKey, queryFn: publicApi.menu })
  const cart = useCart()
  useCartMenuSync(menu.data)

  const onAdd = (item: MenuItem, quantity: number) => {
    const result = cart.add(item, quantity)
    if (result.capped) {
      toast.info(`You can order at most ${MAX_QUANTITY} of each dish, so ${item.name} is now ${MAX_QUANTITY}.`)
    } else {
      toast.success(`${item.name} added to your cart (${result.quantity} in cart).`)
    }
  }

  return (
    <Container>
      <ImageCarousel
        slides={[
          { src: slide1, alt: 'A spread of Indian dishes' },
          { src: slide2, alt: 'Fresh food being served' },
          { src: slide3, alt: 'Desserts and drinks' },
        ]}
      />
      <div className="mt-8 rounded-2xl bg-brand-700 px-6 py-8 text-center text-white shadow">
        <h1 className="text-3xl font-extrabold">Food Exploria</h1>
        <p className="mt-2 text-brand-100 italic">Let food be thy medicine and medicine be thy food</p>
      </div>
      <div className="mt-10">
        {menu.isPending && <Spinner label="Loading dishes" />}
        {menu.isError && <Alert tone="error">We couldn&apos;t load the menu. Please refresh the page.</Alert>}
        {menu.data?.length === 0 && (
          <div className="py-16 text-center">
            <UtensilsCrossed className="mx-auto size-12 text-stone-400" aria-hidden />
            <h2 className="mt-4 text-xl font-bold">Oops! No food is available.</h2>
            <p className="text-stone-600">Stay hungry…! Restaurants will add dishes soon.</p>
          </div>
        )}
        {menu.data && menu.data.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {menu.data.map((item) => (
              <DishCard key={item.id} item={item} onAdd={onAdd} />
            ))}
          </div>
        )}
      </div>
    </Container>
  )
}
