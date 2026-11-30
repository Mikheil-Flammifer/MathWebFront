import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, CheckCircle2, CircleDashed, RotateCcw, Sparkles, Target, Trophy } from 'lucide-react'
import StreakCard from '../../components/progress/StreakCard'
import TopicProgressCard from '../../components/progress/TopicProgressCard'
import { useProgressTopics } from '../../hooks/useProgress'
import { useStats } from '../../hooks/useProfileData'

const FILTERS = [
  { id: 'ALL', label: 'All topics' },
  { id: 'LEARNING', label: 'Learning' },
  { id: 'MASTERED', label: 'Mastered' },
  { id: 'NOT_STARTED', label: 'Not started' },
]

function OverviewCard({ icon: Icon, label, value, detail, color }) {
  return <div className="flex min-w-0 items-center gap-3 px-4 py-3 sm:block sm:rounded-2xl sm:border sm:border-white/10 sm:bg-white/[0.04] sm:p-5">
    <div className="flex min-w-0 flex-1 items-start gap-3 sm:justify-between">
      <Icon size={18} className={`${color} mt-0.5 shrink-0 sm:order-2`} aria-hidden="true" />
      <div className="min-w-0 sm:contents"><p className="text-sm text-chalk-300">{label}</p><p className="mt-0.5 break-words text-xs text-chalk-400 sm:hidden">{detail}</p></div>
    </div>
    <div className="shrink-0 text-right text-xl font-semibold text-white sm:mt-3 sm:text-left sm:text-3xl">{value}</div>
    <p className="mt-1 hidden text-sm text-chalk-400 sm:block">{detail}</p>
  </div>
}

export default function ProgressPage() {
  const [filter, setFilter] = useState('ALL')
  const [sort, setSort] = useState('default')
  const { data, isLoading, isError, refetch, isFetching } = useProgressTopics()
  const stats = useStats()
  const topics = useMemo(() => (data || []).filter((topic) => topic.totalProblems > 0), [data])
  const totals = useMemo(() => topics.reduce((sum, topic) => ({
    solved: sum.solved + (topic.solved || 0),
    total: sum.total + (topic.totalProblems || 0),
    firstTry: sum.firstTry + (topic.firstTrySolved || 0),
    mastered: sum.mastered + (topic.level === 'MASTERED' ? 1 : 0),
  }), { solved: 0, total: 0, firstTry: 0, mastered: 0 }), [topics])
  const shown = useMemo(() => {
    const filtered = topics.filter((topic) => filter === 'ALL' || topic.level === filter)
    if (sort === 'highest') return [...filtered].sort((a, b) => (b.percent || 0) - (a.percent || 0) || a.name.localeCompare(b.name))
    if (sort === 'lowest') return [...filtered].sort((a, b) => (a.percent || 0) - (b.percent || 0) || a.name.localeCompare(b.name))
    return filtered
  }, [topics, filter, sort])
  const percent = totals.total ? Math.round((totals.solved / totals.total) * 100) : 0

  return <div className="mx-auto max-w-6xl min-w-0 space-y-6 sm:space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="mono-label mb-2">YOUR LEARNING</p><h1 className="text-3xl font-semibold text-white sm:text-4xl">My progress</h1>
        <p className="mt-2 max-w-2xl text-chalk-400">See how your practice is adding up and choose what to work on next.</p></div>
      <Link to="/problems" className="btn-primary w-full justify-center sm:w-auto"><BookOpen size={17} /> Practice problems</Link>
    </header>

    <section aria-labelledby="overview-heading" className="space-y-3">
      <div><h2 id="overview-heading" className="text-xl font-semibold">Your overview</h2><p className="mt-1 text-sm text-chalk-400">Topic statistics are based on published, categorized problems.</p></div>
      {isError && <div role="alert" className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-chalk-300">Could not load topic progress. <button type="button" className="ml-1 text-plasma-300 underline" onClick={() => refetch()} disabled={isFetching}>Try again</button></div>}
      <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] divide-y divide-white/10 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:rounded-none sm:border-0 sm:bg-transparent sm:divide-y-0 lg:grid-cols-5">
        {isLoading ? <>{[0, 1, 2, 3].map((n) => <div key={n} aria-label="Loading topic statistics" className="h-20 animate-pulse bg-white/5 sm:h-28 sm:rounded-2xl" />)}</> :
          !isError && <>
            <OverviewCard icon={CheckCircle2} label="Problems solved" value={totals.solved} detail={`out of ${totals.total} in topics`} color="text-emerald-400" />
            <OverviewCard icon={Target} label="Topic progress" value={`${percent}%`} detail="of available topic problems" color="text-sky-400" />
            <OverviewCard icon={Sparkles} label="Clean solves" value={totals.firstTry} detail="first try, without hints" color="text-plasma-300" />
            <OverviewCard icon={Trophy} label="Topics mastered" value={`${totals.mastered} / ${topics.length}`} detail="main topics" color="text-amber-400" />
          </>}
        <OverviewCard icon={Sparkles} label="XP earned" detail="earned from practice" color="text-sky-400" value={stats.isLoading ? <span aria-label="Loading XP" className="inline-block h-7 w-14 animate-pulse rounded bg-white/10" /> : stats.isError ? <span className="text-sm font-normal text-chalk-300">Unavailable <button type="button" onClick={() => stats.refetch()} className="text-plasma-300 underline">Retry XP</button></span> : (stats.data?.totalXpEarned ?? 0)} />
      </div>
    </section>

    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,360px)]">
      <section aria-labelledby="topics-heading" className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 id="topics-heading" className="text-xl font-semibold">Explore your topics</h2><p className="mt-1 text-sm text-chalk-400">Open a topic to see its subtopics. Mastery means at least 80% solved and at least half solved cleanly.</p></div>
          <label className="flex w-full items-center gap-3 text-sm text-chalk-400 sm:w-auto">Sort <select className="input-field min-w-0 flex-1 py-2 sm:w-auto sm:flex-none" value={sort} onChange={(event) => setSort(event.target.value)}><option value="default">Default order</option><option value="highest">Most progress</option><option value="lowest">Least progress</option></select></label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap" aria-label="Filter topics">{FILTERS.map((item) => <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={`min-h-11 rounded-full border px-3 py-2 text-sm transition-colors ${filter === item.id ? 'border-plasma-400 bg-plasma-500/15 text-plasma-200' : 'border-space-500 text-chalk-300 hover:border-space-300 hover:text-white'}`}>{item.label}</button>)}</div>
        {isLoading ? <div className="space-y-3"><div className="h-32 animate-pulse rounded-2xl bg-white/5" /><div className="h-32 animate-pulse rounded-2xl bg-white/5" /></div> :
          isError ? null : topics.length === 0 ? <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-chalk-300"><CircleDashed size={24} className="mb-3 text-plasma-300" /><p className="font-medium text-white">Your progress starts here</p><p className="mt-1 text-sm">When categorized problems are available, your topic progress will appear here.</p><Link to="/problems" className="mt-4 inline-block text-sm font-medium text-plasma-300">Browse problems</Link></div> :
            shown.length === 0 ? <div className="rounded-2xl border border-white/10 bg-white/5 p-5 text-sm text-chalk-300">No topics match this filter. <button type="button" className="text-plasma-300 underline" onClick={() => setFilter('ALL')}>Show all topics</button></div> :
              <div className="space-y-3">{shown.map((topic) => <TopicProgressCard key={topic.categoryId} topic={topic} />)}</div>}
      </section>

      <aside className="space-y-5" aria-label="Practice activity">
        <div><h2 className="mb-3 text-xl font-semibold">Practice activity</h2><StreakCard /></div>
        <Link to="/progress/mistakes" className="group block rounded-2xl border border-amber-400/20 bg-amber-400/[0.06] p-5 transition-colors hover:border-amber-400/50">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/15 text-amber-400"><RotateCcw size={20} /></span>
          <span className="mt-4 block font-semibold text-white">Review your mistakes</span>
          <span className="mt-1 block text-sm text-chalk-300">Revisit questions you missed, gave up on, or solved with help.</span>
          <span className="mt-4 block text-sm font-medium text-amber-400 group-hover:text-amber-300">Open review</span>
        </Link>
      </aside>
    </div>
  </div>
}
