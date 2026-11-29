import { Link, useSearchParams } from 'react-router-dom'
import { SearchX, Compass, AlertTriangle, Video as VideoIcon } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import { ROLES, DIFFICULTY_LEVELS } from '../../utils/constants'
import useVideos from '../../hooks/useVideos'
import VideoCard from '../../components/video/VideoCard'
import EmptyState from '../../components/common/EmptyState'
import CategorySelection, { categorySelection } from '../../components/category/CategorySelection'
import useCategories from '../../hooks/useCategories'
import SortDropdown from '../../components/category/SortDropdown'
import StreakChip from '../../components/progress/StreakChip'

function CardSkeleton() {
  return (
    <div>
      <div className="thumb-wrap skeleton" />
      <div className="mt-2.5 space-y-2">
        <div className="h-3.5 skeleton rounded w-full" />
        <div className="h-3.5 skeleton rounded w-2/3" />
      </div>
    </div>
  )
}

export default function HomePage() {
  const [params, setParams] = useSearchParams()
  const role = useAuthStore((s) => s.user?.role)
  const isStaff = role === ROLES.ADMIN || role === ROLES.TEACHER

  const query = params.get('q') || ''
  const categories = useCategories()
  const categoryIds = [...new Set([...params.getAll('categoryIds').flatMap((v) => v.split(',')), ...params.getAll('categoryId')].filter((v) => /^[1-9]\d*$/.test(v)))].slice(0, 50)
  const selection = categorySelection(categories.data ?? [], categoryIds)
  const invalidCategories = !!categories.data && categoryIds.length > 0 && (!selection.mainId || categoryIds.some((id) => id !== selection.mainId && !selection.subIds.includes(id)))
  const level = params.get('level') || ''
  const free = params.get('free') || ''
  const source = params.get('source') || 'all'
  const sort = params.get('sort') || 'newest'

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value == null || value === '') next.delete(key)
    else next.set(key, value)
    setParams(next)
  }

  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useVideos({ query, categoryIds: invalidCategories ? [] : categoryIds, level, free, source, sort })
  const videos = data?.pages.flatMap((p) => p.content) ?? []

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">{query ? `Results for "${query}"` : 'Videos'}</h1>
          <p className="text-chalk-400 mt-1">
            {query ? 'Matching lessons across every topic.' : 'Pick a lesson and keep the streak going.'}
          </p>
        </div>
      </div>

      {!query && <StreakChip />}

      <section aria-label="Video filters" className="card space-y-4 p-4 mb-6">
        <div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Filter videos</h2><button type="button" className="text-sm text-plasma-300" onClick={() => { const next = new URLSearchParams(params); ['categoryId', 'categoryIds', 'level', 'free', 'source'].forEach((key) => next.delete(key)); setParams(next) }}>Clear filters</button></div>
        <CategorySelection categories={categories.data ?? []} ids={categoryIds} onChange={(ids) => { const next = new URLSearchParams(params); next.delete('categoryId'); next.delete('categoryIds'); ids.forEach((id) => next.append('categoryIds', id)); setParams(next) }} />
        {categories.isError && <p role="alert">Could not load categories. <button type="button" onClick={() => categories.refetch()}>Try again</button></p>}
        {invalidCategories && <p role="alert">These selections do not share one main category. Choose a category again.</p>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm text-chalk-300">Difficulty<select className="input-field w-full mt-2" value={level} onChange={(e) => updateParam('level', e.target.value)}><option value="">All levels</option>{Object.entries(DIFFICULTY_LEVELS).map(([key, item]) => <option key={key} value={key}>Level {item.level} - {item.label}</option>)}</select></label>
          <label className="text-sm text-chalk-300">Access<select className="input-field w-full mt-2" value={free} onChange={(e) => updateParam('free', e.target.value)}><option value="">All videos</option><option value="true">Free</option><option value="false">Paid</option></select></label>
          <label className="text-sm text-chalk-300">Video source<select className="input-field w-full mt-2" value={source} onChange={(e) => updateParam('source', e.target.value)}><option value="all">All videos</option><option value="standalone">Standalone videos</option><option value="quest">Quest videos</option></select></label>
          <label className="text-sm text-chalk-300">Sort by<div className="mt-2"><SortDropdown value={sort} onChange={(v) => updateParam('sort', v)} /></div></label>
        </div>
      </section>

      {invalidCategories ? null : isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
          {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : isError ? (
        <EmptyState icon={AlertTriangle} title="Couldn't load videos" subtitle="Check that the backend is running and try again." />
      ) : videos.length === 0 ? (
        <EmptyState
          icon={query ? SearchX : Compass}
          title={query ? 'No matches found' : 'No videos found'}
          subtitle={query ? 'Try a different search term.' : 'Try a different category or check back soon.'}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6">
            {videos.map((v) => <VideoCard key={v.id} video={v} />)}
          </div>

          {hasNextPage && (
            <div className="flex justify-center mt-8">
              <button onClick={() => fetchNextPage()} disabled={isFetchingNextPage} className="btn-secondary">
                {isFetchingNextPage ? <span className="spinner-sm" /> : 'Load more'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}