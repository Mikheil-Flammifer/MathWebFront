import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Lock, Plus, BookOpen } from 'lucide-react'
import MathText from '../../components/MathText'
import useCategories from '../../hooks/useCategories'
import { problemApi } from '../../api/problemApi'
import useAuthStore from '../../store/authStore'
import { DIFFICULTY_LEVELS } from '../../utils/constants'

const PAGE_SIZE = 12

export default function ProblemCatalogPage() {
  const [category, setCategory] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [sort, setSort] = useState('difficulty')
  const [descending, setDescending] = useState(false)
  const [page, setPage] = useState(0)
  const role = useAuthStore((s) => s.user?.role)
  const userId = useAuthStore((s) => s.user?.id)
  const staff = role === 'ADMIN' || role === 'TEACHER'
  const categories = useCategories()
  const params = { page, size: PAGE_SIZE, sortBy: sort, descending,
    ...(category ? { categoryId: category } : {}), ...(difficulty ? { difficulty } : {}) }
  const result = useQuery({ queryKey: ['problem-catalog', userId, params], queryFn: () => problemApi.browse(params) })

  function change(setter, value) { setter(value); setPage(0) }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-medium text-plasma-300">Practice library</p>
        <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Problems</h1>
        <p className="mt-2 max-w-2xl text-chalk-400">Explore questions by topic and difficulty, and practice at your own pace.</p>
      </div>
      {staff && <Link to="/admin/problems/new" className="btn-primary inline-flex items-center gap-2"><Plus size={17} /> New problem</Link>}
    </header>

    <section aria-label="Problem filters" className="card grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
      <label className="space-y-2 text-sm text-chalk-300"><span className="block">Category</span>
        <select className="input-field w-full" value={category} onChange={(e) => change(setCategory, e.target.value)}>
          <option value="">All categories</option>
          {(categories.data ?? []).map((main) => <optgroup key={main.id} label={main.name}>
            <option value={main.id}>All {main.name}</option>
            {(main.children ?? []).map((sub) => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
          </optgroup>)}
        </select>
      </label>
      <label className="space-y-2 text-sm text-chalk-300"><span className="block">Difficulty</span>
        <select className="input-field w-full" value={difficulty} onChange={(e) => change(setDifficulty, e.target.value)}>
          <option value="">All levels</option>
          {Object.entries(DIFFICULTY_LEVELS).map(([key, level]) => <option key={key} value={key}>Level {level.level} · {level.label}</option>)}
        </select>
      </label>
      <label className="space-y-2 text-sm text-chalk-300"><span className="block">Sort by</span>
        <select className="input-field w-full" value={sort} onChange={(e) => change(setSort, e.target.value)}><option value="difficulty">Difficulty</option><option value="category">Category</option></select>
      </label>
      <label className="space-y-2 text-sm text-chalk-300"><span className="block">Order</span>
        <select className="input-field w-full" value={descending ? 'desc' : 'asc'} onChange={(e) => change(setDescending, e.target.value === 'desc')}><option value="asc">Ascending</option><option value="desc">Descending</option></select>
      </label>
    </section>
    {categories.isError && <p role="alert" className="text-amber-300">Categories could not be loaded. Try refreshing the page.</p>}
    {result.isLoading && <p className="text-chalk-400">Loading problems…</p>}
    {result.isError && <div role="alert" className="card p-5 text-red-300">Could not load problems. <button type="button" onClick={() => result.refetch()} className="underline">Try again</button></div>}
    {result.data && <>
      <p className="text-sm text-chalk-400">{result.data.totalElements} {result.data.totalElements === 1 ? 'problem' : 'problems'}</p>
      {result.data.content.length === 0 ? <div className="card p-8 text-center text-chalk-400"><BookOpen className="mx-auto mb-3" /><p>No problems match these filters.</p></div> :
        <div className="grid gap-4 md:grid-cols-2">{result.data.content.map((problem) => {
          const level = DIFFICULTY_LEVELS[problem.difficultyLevel]
          const content = <><div className="flex items-center justify-between gap-3 text-sm"><span className="text-chalk-400">Problem #{problem.id}</span><span className={`badge ${level?.badge ?? 'badge-gray'}`}>Level {level?.level ?? '—'} · {level?.label ?? 'Unknown'}</span></div>
            <div className="min-h-12 text-white">{problem.locked ? <span className="flex items-center gap-2 text-chalk-400"><Lock size={16} /> Unlock this problem in its quest</span> : <MathText text={problem.questionText || 'Image question'} />}</div>
            <div className="flex flex-wrap gap-2">{(problem.categories ?? []).map((c) => <span key={c.id} className="rounded-full border border-white/10 px-2.5 py-1 text-sm text-chalk-300">{c.name}</span>)}</div>
            {problem.solved && <span className="text-sm text-emerald-400">Solved</span>}</>
          return problem.locked ? <div key={problem.id} className="card space-y-4 p-5">{content}{problem.questId && <Link className="text-sm text-plasma-300" to={`/quests/${problem.questId}`}>View quest</Link>}</div> :
            <Link key={problem.id} to={`/problems/${problem.id}`} state={{ fromProblemCatalog: true }} className="card block space-y-4 p-5 transition hover:-translate-y-0.5 hover:border-plasma-400">{content}</Link>
        })}</div>}
      <nav aria-label="Problem pages" className="flex items-center justify-between gap-4"><button type="button" className="btn-secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</button><span className="text-sm text-chalk-400">Page {page + 1} of {Math.max(1, result.data.totalPages)}</span><button type="button" className="btn-secondary" disabled={result.data.last} onClick={() => setPage((p) => p + 1)}>Next</button></nav>
    </>}
  </div>
}
