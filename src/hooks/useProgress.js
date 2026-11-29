import { useQuery } from '@tanstack/react-query';
import { progressApi } from '../api/progressApi';
import useAuthStore from '../store/authStore';

export function useProgressTopics() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['progress', 'topics', userId],
    queryFn: () => progressApi.getTopics(),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });
}

export function useProgressMistakes(categoryId) {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['progress', 'mistakes', userId, categoryId ?? 'all'],
    queryFn: () => progressApi.getMistakes(categoryId),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });
}

export function useStreak() {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: ['progress', 'streak', userId],
    queryFn: () => progressApi.getStreak(),
    enabled: !!userId,
    staleTime: 30 * 1000,
  });
}
