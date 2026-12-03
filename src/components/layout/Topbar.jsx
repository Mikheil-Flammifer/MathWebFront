import { useState, useEffect } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, X, Menu, PlayCircle } from 'lucide-react'
import { videoApi } from '../../api/videoApi'
import useAuthStore from '../../store/authStore'
import { getAssetUrl } from '../../utils/helpers'
import Logo from '../common/Logo'
import UserMenu from './UserMenu'
import NotificationBell from '../notification/NotificationBell'

function LessonThumbnail({ path }) {
  const [failedPath, setFailedPath] = useState(null)
  return <span className="grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-space-700 text-plasma-300" aria-hidden="true">
    {path && failedPath !== path ? <img src={getAssetUrl(path)} alt="" loading="lazy" className="h-full w-full object-cover" onError={() => setFailedPath(path)} /> : <PlayCircle size={20} />}
  </span>
}

function LessonSuggestions({ open, current, loading, error, data }) {
  if (!open) return null
  return <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-space-500 bg-space-800 p-2 shadow-xl" aria-live="polite">
    {!current || loading ? <p className="px-3 py-2 text-sm text-chalk-400">Searching lessons…</p> : error ?
      <p className="px-3 py-2 text-sm text-chalk-400">Could not load suggestions. Press Enter to search.</p> :
      data?.content?.length ? <ul className="space-y-1">{data.content.map((video) => <li key={video.id}>
        <Link to={`/videos/${video.id}`} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-chalk-100 hover:bg-space-700 focus:bg-space-700 focus:outline-none">
          <LessonThumbnail path={video.thumbnailPath} />
          <span className="min-w-0"><span className="block truncate font-medium">{video.title}</span>{video.categoryName && <span className="block truncate text-chalk-400">{video.categoryName}</span>}</span>
        </Link>
      </li>)}</ul> : <p className="px-3 py-2 text-sm text-chalk-400">No matching lessons found.</p>}
    {current && data && !data.last && <p className="px-3 pt-2 text-sm text-chalk-400">Showing the first 5 matches. Press Enter to see all results.</p>}
  </div>
}

export default function Topbar({ onMobileMenuClick }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [searchOpen, setSearchOpen] = useState(false)
  const [active, setActive] = useState(false)
  const [keyword, setKeyword] = useState('')
  const userId = useAuthStore((s) => s.user?.id)
  const isProblems = /^\/problems(?:\s|$)/i.test(q)
  const term = q.replace(/^\/(?:video|problems)(?:\s+|$)/i, '').trim()
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(term), 250)
    return () => clearTimeout(timer)
  }, [term])
  const current = !!term && term === keyword
  const suggestions = useQuery({
    queryKey: ['lesson-suggestions', userId, keyword],
    queryFn: () => videoApi.search(keyword, 0, 5).then((res) => res.data.data),
    enabled: !!userId && active && current && !isProblems,
    retry: false,
  })
  const suggestionsProps = { open: active && !!term && !isProblems, current, loading: suggestions.isLoading,
    error: suggestions.isError, data: current ? suggestions.data : null }
  const searchBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setActive(false)
  }
  const searchKeyDown = (event) => {
    if (event.key === 'Escape') setActive(false)
  }

  // Sync search input with URL
  useEffect(() => {
    setQ(params.get('q') ? (location.pathname === '/problems' ? '/problems ' : '') + params.get('q') : '')
  }, [params])

  // Close search on route change
  useEffect(() => {
    setSearchOpen(false)
    setActive(false)
  }, [location])

  const submit = (e) => {
    e.preventDefault()
    const target = isProblems ? '/problems' : '/home'
    navigate(term ? `${target}?q=${encodeURIComponent(term)}` : target)
    setSearchOpen(false)
    setActive(false)
  }

  const choices = active && !term && !q.trim() && <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-space-500 bg-space-800 p-2 shadow-xl">
    {[['/video', 'Videos'], ['/problems', 'Problems']].map(([prefix, label]) => <button key={prefix} type="button" className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-space-700 focus:bg-space-700" onClick={(event) => { setQ(prefix + ' '); setActive(true); event.currentTarget.closest('form')?.querySelector('input')?.focus() }}>{label}</button>)}
  </div>

  return (
    <header className="sticky top-0 z-30 h-[calc(4rem+env(safe-area-inset-top,0px))] glass border-b border-space-500 flex items-center gap-4 px-4 sm:px-6 lg:px-8 safe-area-inset-top">
      <button
        onClick={onMobileMenuClick}
        className="lg:hidden p-2 rounded-lg hover:bg-space-600 transition-colors no-zoom"
        aria-label="Open menu"
      >
        <Menu size={24} className="text-chalk-200" />
      </button>

      {/* Search - Desktop */}
      <form onSubmit={submit} onBlur={searchBlur} onKeyDown={searchKeyDown} className="hidden sm:block flex-1 max-w-xl" role="search">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-chalk-500 pointer-events-none" />
          <input
            value={q}
            onChange={(e) => { setQ(e.target.value); setActive(true) }}
            onFocus={() => setActive(true)}
            placeholder="Search lessons, e.g. quadratic equations"
            className="input-field pl-10 pr-10 py-2.5 bg-space-800/80 touch-target"
            aria-label="Search videos"
          />
          {q && (
            <button
              type="button"
              onClick={() => { setQ(''); navigate('/home') }}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 btn-icon w-7 h-7 touch-target no-zoom"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
          {choices}
          <LessonSuggestions {...suggestionsProps} />
        </div>
      </form>

      {/* Mobile Search Toggle */}
      <button
        onClick={() => setSearchOpen(!searchOpen)}
        className="sm:hidden p-2 rounded-lg hover:bg-space-600 transition-colors touch-target no-zoom"
        aria-label="Search"
      >
        <Search size={22} className="text-chalk-200" />
      </button>

      {/* User Menu */}
        {/* Notifications + User Menu */}
        <div className="ml-auto flex items-center gap-1.5">
          <NotificationBell />
          <UserMenu />
        </div>

      {/* Mobile Search Bar (slides down) */}
      {searchOpen && (
        <div className="sm:hidden absolute top-16 left-0 right-0 bg-space-800/95 backdrop-blur-md border-b border-space-500 p-4">
          <form onSubmit={submit} onBlur={searchBlur} onKeyDown={searchKeyDown} className="relative" role="search">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-chalk-500" />
            <input
              value={q}
              onChange={(e) => { setQ(e.target.value); setActive(true) }}
              onFocus={() => setActive(true)}
              placeholder="Search lessons..."
              aria-label="Search videos on mobile"
              autoFocus
              className="w-full pl-12 pr-12 py-3 rounded-xl bg-space-700 border border-space-500 text-chalk-50 placeholder:text-chalk-600 focus:outline-none focus:border-plasma-500 text-lg"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-chalk-500 hover:text-chalk-200 p-2 touch-target no-zoom"
              aria-label="Close search"
            >
              <X size={24} />
            </button>
            {choices}
          <LessonSuggestions {...suggestionsProps} />
          </form>
        </div>
      )}
    </header>
  )
}
