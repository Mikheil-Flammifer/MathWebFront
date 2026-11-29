import { useInfiniteQuery } from '@tanstack/react-query'
import { videoApi } from '../api/videoApi'

export default function useVideos({ query, categoryIds = [], level, free, source, sort } = {}) {
  const filters = { ...(query ? { keyword: query } : {}), ...(categoryIds.length ? { categoryIds } : {}), ...(level ? { level } : {}), ...(free !== '' && free != null ? { free } : {}), ...(source && source !== 'all' ? { source } : {}), ...(sort ? { sort } : {}) }
  return useInfiniteQuery({
    queryKey: ['videos', filters],
    queryFn: async ({ pageParam = 0 }) => (await videoApi.list(pageParam, 12, filters)).data.data,
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.page + 1 < lastPage.totalPages ? lastPage.page + 1 : undefined,
  })
}
