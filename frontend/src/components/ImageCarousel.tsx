import Autoplay from 'embla-carousel-autoplay'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export function ImageCarousel({ slides }: { slides: { src: string; alt: string }[] }) {
  const [viewportRef, embla] = useEmblaCarousel({ loop: true }, [Autoplay({ delay: 4000, stopOnInteraction: true })])
  const [selected, setSelected] = useState(0)

  useEffect(() => {
    if (!embla) return
    const onSelect = () => setSelected(embla.selectedScrollSnap())
    embla.on('select', onSelect)
    return () => {
      embla.off('select', onSelect)
    }
  }, [embla])

  const prev = useCallback(() => embla?.scrollPrev(), [embla])
  const next = useCallback(() => embla?.scrollNext(), [embla])

  return (
    <div className="relative overflow-hidden rounded-2xl shadow" role="region" aria-roledescription="carousel" aria-label="Featured food">
      <div ref={viewportRef} className="overflow-hidden">
        <div className="flex">
          {slides.map((slide, i) => (
            <div key={slide.src} className="min-w-0 flex-[0_0_100%]" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
              <img src={slide.src} alt={slide.alt} className="h-56 w-full object-cover sm:h-80" />
            </div>
          ))}
        </div>
      </div>
      <button type="button" onClick={prev} aria-label="Previous slide" className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60">
        <ChevronLeft className="size-5" />
      </button>
      <button type="button" onClick={next} aria-label="Next slide" className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-black/40 p-2 text-white hover:bg-black/60">
        <ChevronRight className="size-5" />
      </button>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-2">
        {slides.map((slide, i) => (
          <button
            key={slide.src}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={selected === i}
            onClick={() => embla?.scrollTo(i)}
            className={cn('size-2.5 rounded-full', selected === i ? 'bg-white' : 'bg-white/50')}
          />
        ))}
      </div>
    </div>
  )
}
