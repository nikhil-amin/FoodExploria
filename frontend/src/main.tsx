import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { ApiError } from '@/api/client'
import { routes } from '@/routes'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      retry: (count, error) => !(error instanceof ApiError && error.status < 500) && count < 2,
    },
  },
})

const router = createBrowserRouter(routes)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        position="bottom-center"
        offset={{ bottom: 24 }}
        mobileOffset={{ bottom: 96 }}
        toastOptions={{
          classNames: {
            toast: '!rounded-[22px] !border-2 !border-ink !bg-water !text-ink !font-sans !text-base !shadow-none',
            title: '!font-extrabold',
            actionButton: '!rounded-full !bg-ink !text-water !font-extrabold !h-11 !px-5 !text-base',
          },
        }}
      />
    </QueryClientProvider>
  </StrictMode>,
)
