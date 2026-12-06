import { useState, useEffect, useRef, lazy, Suspense } from 'react'
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { Search, X, Menu, PlayCircle } from 'lucide-react'
import { videoApi } from '../../api/videoApi'
import { problemApi } from '../../api/problemApi'
import useAuthStore from '../../store/authStore'
import { getAssetUrl } from '../../utils/helpers'
import UserMenu from './UserMenu'
import NotificationBell from '../notification/NotificationBell'

const MathText = lazy(() => import('../MathText'))

function LessonThumbnail({ path }) {
  const [failedPath, setFailedPath] = useState(null)
  return <span className="grid h-12 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-space-700 text-plasma-300" aria-hidden="true">
    {path && failedPath !== path ? <img src={getAssetUrl(path)} alt="" loading="lazy" className="h-full w-full object-cover" onError={() => setFailedPath(path)} /> : <PlayCircle size={20} />}
  </span>
}

function LessonSuggestions({ open, current, loading, error, data, onSelect }) {
  if (!open) return null
  return <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-space-500 bg-space-800 p-2 shadow-xl" aria-live="polite">
    {!current || loading ? <p className="px-3 py-2 text-sm text-chalk-400">Searching lessons…</p> : error ?
      <p className="px-3 py-2 text-sm text-chalk-400">Could not load suggestions. Press Enter to search.</p> :
      data?.content?.length ? <ul className="space-y-1">{data.content.map((video) => <li key={video.id}>
        <Link to={`/videos/${video.id}`} onClick={onSelect} className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-chalk-100 hover:bg-space-700 focus:bg-space-700 focus:outline-none">
          <LessonThumbnail path={video.thumbnailPath} />
          <span className="min-w-0"><span className="block truncate font-medium">{video.title}</span>{video.categoryName && <span className="block truncate text-chalk-400">{video.categoryName}</span>}</span>
        </Link>
      </li>)}</ul> : <p className="px-3 py-2 text-sm text-chalk-400">No matching lessons found.</p>}
    {current && data && !data.last && <p className="px-3 pt-2 text-sm text-chalk-400">Showing the first 5 matches. Press Enter to see all results.</p>}
  </div>
}

function ProblemSuggestions({ open, current, loading, error, data, onSelect }) {
  if (!open) return null
  return <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-space-500 bg-space-800 p-2 shadow-xl" aria-live="polite">
    {!current || loading ? <p className="px-3 py-2 text-sm text-chalk-400">Searching problems…</p> : error ?
      <p className="px-3 py-2 text-sm text-chalk-400">Could not load suggestions. Press Enter to search.</p> :
      data?.content?.length ? <ul className="space-y-1">{data.content.map((problem) => <li key={problem.id}>
        <Link to={`/problems/${problem.id}`} onClick={onSelect} className="block rounded-lg px-3 py-2.5 text-sm text-chalk-100 hover:bg-space-700 focus:bg-space-700 focus:outline-none">
          <span className="block text-xs text-chalk-400">Problem #{problem.id}</span>
          <Suspense fallback={<span>{problem.questionText || 'Image question'}</span>}><MathText text={problem.questionText || 'Image question'} /></Suspense>
        </Link>
      </li>)}</ul> : <p className="px-3 py-2 text-sm text-chalk-400">No matching problems found.</p>}
    {current && data && !data.last && <p className="px-3 pt-2 text-sm text-chalk-400">Showing the first 5 matches. Press Enter to see all results.</p>}
  </div>
}

function SearchBox({ mobile = false, onClose }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [mode, setMode] = useState(params.get('q') ? (location.pathname === '/problems' ? 'problems' : 'video') : '')
  const [active, setActive] = useState(false)
  const [keyword, setKeyword] = useState('')
  const input = useRef(null)
  const userId = useAuthStore((s) => s.user?.id)
  const term = q.trim()
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(term), 250)
    return () => clearTimeout(timer)
  }, [term])
  useEffect(() => {
    setQ(params.get('q') || '')
    setMode(params.get('q') ? (location.pathname === '/problems' ? 'problems' : 'video') : '')
  }, [location.pathname, location.search])
  const current = !!term && term === keyword
  const suggestions = useQuery({
    queryKey: ['lesson-suggestions', userId, keyword],
    queryFn: () => videoApi.search(keyword, 0, 5).then((res) => res.data.data),
    enabled: !!userId && active && current && mode !== 'problems', retry: false,
  })
  const problemSuggestions = useQuery({
    queryKey: ['problem-suggestions', userId, keyword],
    queryFn: () => problemApi.browse({ keyword, page: 0, size: 5 }),
    enabled: !!userId && active && current && mode === 'problems', retry: false,
  })
  const submit = (event) => {
    event.preventDefault()
    const target = mode === 'problems' ? '/problems' : '/home'
    navigate(term ? `${target}?q=${encodeURIComponent(term)}` : target)
    setActive(false)
    onClose?.()
  }
  const choose = (next) => { setMode(next); setActive(true); input.current?.focus() }
  const closeResults = () => { setActive(false); onClose?.() }
  return <form role="search" onSubmit={submit} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setActive(false) }}
    onKeyDown={(event) => { if (event.key === 'Escape') setActive(false) }} className="relative w-full">
    <div className="flex min-w-0 items-center gap-1 rounded-xl border border-space-500 bg-space-800 px-2 focus-within:border-plasma-500">
      <Search size={18} className="shrink-0 text-chalk-500" />
      {mode && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-space-600 px-2 py-1 text-sm text-chalk-100">
        {mode === 'video' ? 'Videos' : 'Problems'}
        <button type="button" aria-label={`Remove ${mode === 'video' ? 'videos' : 'problems'} filter`} onClick={() => { setMode(''); setActive(true); input.current?.focus() }} className="p-1 touch-target"><X size={14} /></button>
      </span>}
      <input ref={input} value={q} onChange={(event) => { setQ(event.target.value); setActive(true) }} onFocus={() => setActive(true)}
        onKeyDown={(event) => { if (event.key === 'Backspace' && !q && mode) { event.preventDefault(); setMode('') } }}
        placeholder="Search..." aria-label={mobile ? 'Search videos and problems on mobile' : 'Search videos and problems'} autoFocus={mobile}
        className="min-w-0 flex-1 bg-transparent py-3 text-base text-chalk-50 outline-none placeholder:text-chalk-500" />
      <button type="submit" aria-label="Submit search" className="shrink-0 rounded-lg p-2 touch-target text-plasma-300 hover:bg-space-700"><Search size={20} /></button>
      {mobile && <button type="button" aria-label="Close search" onClick={onClose} className="shrink-0 rounded-lg p-2 touch-target text-chalk-300"><X size={20} /></button>}
    </div>
    {active && !mode && !term && <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-space-500 bg-space-800 p-2 shadow-xl">
      <button type="button" className="block w-full rounded-lg px-3 py-2 text-left hover:bg-space-700" onClick={() => choose('video')}>Videos</button>
      <button type="button" className="block w-full rounded-lg px-3 py-2 text-left hover:bg-space-700" onClick={() => choose('problems')}>Problems</button>
    </div>}
    <LessonSuggestions open={active && !!term && mode !== 'problems'} current={current} loading={suggestions.isLoading} error={suggestions.isError} data={current ? suggestions.data : null} onSelect={closeResults} />
    <ProblemSuggestions open={active && !!term && mode === 'problems'} current={current} loading={problemSuggestions.isLoading} error={problemSuggestions.isError} data={current ? problemSuggestions.data : null} onSelect={closeResults} />
  </form>
}

export default function Topbar({ onMobileMenuClick }) {
  const [searchOpen, setSearchOpen] = useState(false)
  const location = useLocation()
  useEffect(() => setSearchOpen(false), [location.pathname, location.search])
  return <header className="sticky top-0 z-30 h-[calc(4rem+env(safe-area-inset-top,0px))] glass border-b border-space-500 flex items-center gap-4 px-4 sm:px-6 lg:px-8 safe-area-inset-top">
    <button onClick={onMobileMenuClick} className="lg:hidden p-2 rounded-lg hover:bg-space-600 touch-target" aria-label="Open menu"><Menu size={24} /></button>
    <div className="hidden sm:block flex-1 max-w-xl"><SearchBox /></div>
    <button onClick={() => setSearchOpen(!searchOpen)} className="sm:hidden p-2 rounded-lg touch-target" aria-label="Search"><Search size={22} /></button>
    <div className="ml-auto flex items-center gap-1.5"><NotificationBell /><UserMenu /></div>
    {searchOpen && <div className="sm:hidden absolute top-16 left-0 right-0 bg-space-800/95 border-b border-space-500 p-3"><SearchBox mobile onClose={() => setSearchOpen(false)} /></div>}
  </header>
}
