import { useQuery } from '@tanstack/react-query'
import { userApi } from '../api/userApi'
import useAuthStore from '../store/authStore'

export function useStats() {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['me', 'stats', userId],
    queryFn: async () => (await userApi.getStats()).data.data,
    enabled: !!userId,
  })
}

export function useProgress() {
  const userId = useAuthStore((s) => s.user?.id)
  return useQuery({
    queryKey: ['me', 'progress', userId],
    queryFn: async () => (await userApi.getProgress()).data.data,
    enabled: !!userId,
  })
}
