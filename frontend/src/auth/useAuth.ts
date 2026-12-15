import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ApiError, refreshCsrf } from '@/api/client'
import { authApi } from '@/api/endpoints'
import type { Role, SignupInput, User } from '@/api/types'

export const meKey = ['me'] as const

/** The signed-in user, or null for a guest. */
export function useMe() {
  return useQuery({
    queryKey: meKey,
    queryFn: async (): Promise<User | null> => {
      try {
        return await authApi.me()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: 5 * 60 * 1000,
  })
}

export function useLogin() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ role, username, password }: { role: Role; username: string; password: string }) =>
      authApi.login(role, username, password),
    onSuccess: (user) => {
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== 'menu' })
      client.setQueryData(meKey, user)
    },
  })
}

export function useSignup() {
  return useMutation({ mutationFn: (input: SignupInput) => authApi.signup(input) })
}

/** Logs out, leaves the page first (so a protected page doesn't bounce to login), then forgets the user. */
export function useLogout() {
  const client = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout()
      } finally {
        await refreshCsrf().catch(() => undefined)
      }
    },
    onSettled: async () => {
      await navigate('/', { replace: true })
      // Let the home page render before forgetting the user, so the page being left can't redirect to login.
      await new Promise((resolve) => setTimeout(resolve, 0))
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'me' && q.queryKey[0] !== 'menu' })
      client.setQueryData(meKey, null)
    },
  })
}

/** Where each role lands after logging in. */
export function homeFor(role: Role) {
  return role === 'MANAGER' ? '/manager/restaurant' : '/menu'
}

export function loginPathFor(role: Role) {
  return role === 'MANAGER' ? '/manager/login' : '/login'
}

/** Only same-site paths for the role, so a crafted link cannot send people elsewhere after logging in. */
export function safeNext(next: string | null, role: Role) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return homeFor(role)
  const managerPath = next === '/manager' || next.startsWith('/manager/')
  const managerOnlyGuestPage = next === '/manager/login' || next === '/manager/signup'
  if (managerOnlyGuestPage) return homeFor(role)
  return managerPath === (role === 'MANAGER') ? next : homeFor(role)
}
