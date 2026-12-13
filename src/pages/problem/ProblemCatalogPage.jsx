import PageJump from '../../components/common/PageJump'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router-dom'
import { Lock, Plus, BookOpen } from 'lucide-react'
import MathText from '../../components/MathText'
import FilterPanel from '../../components/common/FilterPanel'
import useCategories from '../../hooks/useCategories'
import CategorySelection, { categorySelection } from '../../components/category/CategorySelection'
import { problemApi } from '../../api/problemApi'
import useAuthStore from '../../store/authStore'
import { DIFFICULTY_LEVELS } from '../../utils/constants'

const PAGE_SIZE = 12
const TYPES = { MULTIPLE_CHOICE: 'Multiple choice', OPEN_ANSWER: 'Open answer', NUMERIC: 'Numeric', EXPRESSION: 'Algebraic expression' }
const SORTS = {
  'difficulty-asc': ['difficulty', false], 'difficulty-desc': ['difficulty', true],
  'category-asc': ['category', false], 'category-desc': ['category', true],
  'created-desc': ['created', true], 'created-asc': ['created', false],
}

export default function ProblemCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const role = useAuthStore((s) => s.user?.role)
  const userId = useAuthStore((s) => s.user?.id)
  const staff = role === 'ADMIN' || role === 'TEACHER'
  const categories = useCategories()
  const categoryValues = [...searchParams.getAll('categoryIds').flatMap((value) => value.split(',')), ...searchParams.getAll('categoryId')]
  const selectedCategories = [...new Set(categoryValues.filter((value) => /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value))))].slice(0, 50)
  const difficultyParam = searchParams.get('difficulty') || ''
  const difficulty = Object.hasOwn(DIFFICULTY_LEVELS, difficultyParam) ? difficultyParam : ''
  const typeParam = searchParams.get('problemType') || ''
  const problemType = Object.hasOwn(TYPES, typeParam) ? typeParam : ''
  const sourceParam = searchParams.get('source') || 'all'
  const source = ['all', 'standalone', 'quest'].includes(sourceParam) ? sourceParam : 'all'
  const progressParam = searchParams.get('progress') || 'all'
  const progress = ['all', 'completed', 'unfinished'].includes(progressParam) ? progressParam : 'all'
  const sortParam = searchParams.get('sort') || 'difficulty-asc'
  const sort = Object.hasOwn(SORTS, sortParam) ? sortParam : 'difficulty-asc'
  const rawPage = Number(searchParams.get('page') || 0)
  const page = Number.isSafeInteger(rawPage) && rawPage >= 0 ? rawPage : 0
  const keyword = (searchParams.get('q') || '').trim()
  const [sortBy, descending] = SORTS[sort]
  const selection = categorySelection(categories.data ?? [], selectedCategories)
  const invalidCategories = !!categories.data && selectedCategories.length > 0 && (!selection.mainId || selectedCategories.some((id) => id !== selection.mainId && !selection.subIds.includes(id)))
  const params = { page, size: PAGE_SIZE, sortBy, descending, source, progress, ...(keyword ? { keyword } : {}),
    ...(selectedCategories.length ? { categoryIds: selectedCategories } : {}), ...(difficulty ? { difficulty } : {}), ...(problemType ? { problemType } : {}) }
  const result = useQuery({ queryKey: ['problem-catalog', userId, params], queryFn: () => problemApi.browse(params), enabled: !!userId && !invalidCategories })
  const activeCount = [selectedCategories.length > 0, difficulty, problemType, source !== 'all', progress !== 'all'].filter(Boolean).length

  function setCategories(nextValues) {
    const next = new URLSearchParams(searchParams)
    next.delete('categoryId'); next.delete('categoryIds'); next.delete('page')
    nextValues.forEach((item) => next.append('categoryIds', item))
    setSearchParams(next)
  }

  function update(key, value) {
    const next = new URLSearchParams(searchParams)
    if (!value || value === 'all' || (key === 'sort' && value === 'difficulty-asc') || (key === 'page' && value === '0')) next.delete(key)
    else next.set(key, value)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }
  function clearFilters() {
    const next = new URLSearchParams(searchParams)
    ;['categoryId', 'categoryIds', 'difficulty', 'problemType', 'source', 'progress', 'page'].forEach((key) => next.delete(key))
    setSearchParams(next)
  }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-sm font-medium text-plasma-300">Practice library</p>
        <h1 className="mt-2 text-3xl font-semibold text-white sm:text-4xl">Problems</h1>
        <p className="mt-2 max-w-2xl text-chalk-400">Find practice by topic, difficulty, answer type, and your progress.</p>
      </div>
      {staff && <Link to="/admin/problems/new" className="btn-primary inline-flex items-center gap-2"><Plus size={17} /> New problem</Link>}
    </header>

    {keyword && <p className="text-sm text-chalk-400">Search results for “{keyword}”. {!staff && 'Text search includes standalone problems; quest problems are available through filters.'}</p>}
    <FilterPanel label="Problem" activeCount={activeCount} onClear={clearFilters}>
      <CategorySelection categories={categories.data ?? []} ids={selectedCategories} onChange={setCategories} />
      {invalidCategories && <p role="alert" className="text-amber-300">These category selections do not share one main category. Choose a category again.</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="space-y-2 text-sm text-chalk-300"><span className="block">Difficulty</span><select className="input-field w-full" value={difficulty} onChange={(e) => update('difficulty', e.target.value)}><option value="">All levels</option>{Object.entries(DIFFICULTY_LEVELS).map(([key, level]) => <option key={key} value={key}>Level {level.level} · {level.label}</option>)}</select></label>
        <label className="space-y-2 text-sm text-chalk-300"><span className="block">Answer type</span><select className="input-field w-full" value={problemType} onChange={(e) => update('problemType', e.target.value)}><option value="">All types</option>{Object.entries(TYPES).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="space-y-2 text-sm text-chalk-300"><span className="block">Your progress</span><select className="input-field w-full" value={progress} onChange={(e) => update('progress', e.target.value)}><option value="all">All problems</option><option value="unfinished">Not completed</option><option value="completed">Completed</option></select></label>
        <label className="space-y-2 text-sm text-chalk-300"><span className="block">Problem source</span><select className="input-field w-full" value={source} onChange={(e) => update('source', e.target.value)}><option value="all">All problems</option><option value="standalone">Standalone practice</option><option value="quest">Quest problems</option></select></label>
      </div>
      <p className="text-sm text-chalk-400">Completed includes problems where you revealed the solution. Not completed can include locked quest problems.</p>
    </FilterPanel>
    {categories.isError && <p role="alert" className="text-amber-300">Categories could not be loaded. <button type="button" className="underline" onClick={() => categories.refetch()}>Try again</button></p>}
    <div className="flex flex-wrap items-center justify-between gap-3"><p aria-live="polite" className="text-sm text-chalk-400">{result.data ? `${result.data.totalElements} ${result.data.totalElements === 1 ? 'problem' : 'problems'}` : 'Finding problems…'}</p><label className="flex items-center gap-2 text-sm text-chalk-300">Sort by<select className="input-field w-auto" value={sort} onChange={(e) => update('sort', e.target.value)}><option value="difficulty-asc">Difficulty: low to high</option><option value="difficulty-desc">Difficulty: high to low</option><option value="category-asc">Category: A to Z</option><option value="category-desc">Category: Z to A</option><option value="created-desc">Newest first</option><option value="created-asc">Oldest first</option></select></label></div>
    {result.isLoading && <p className="text-chalk-400">Loading problems…</p>}
    {result.isError && <div role="alert" className="card p-5 text-red-300">Could not load problems. <button type="button" onClick={() => result.refetch()} className="underline">Try again</button></div>}
    {result.data && <>
      {result.data.content.length === 0 ? <div className="card p-8 text-center text-chalk-400"><BookOpen className="mx-auto mb-3" /><p>No problems match these filters.</p>{activeCount > 0 && <button type="button" className="mt-3 text-plasma-300 underline" onClick={clearFilters}>Clear filters</button>}</div> :
        <div className="grid gap-4 md:grid-cols-2">{result.data.content.map((problem) => {
          const level = DIFFICULTY_LEVELS[problem.difficultyLevel]
          const content = <><div className="flex items-center justify-between gap-3 text-sm"><span className="text-chalk-400">Problem #{problem.id}</span><span className={`badge ${level?.badge ?? 'badge-gray'}`}>Level {level?.level ?? '—'} · {level?.label ?? 'Unknown'}</span></div>
            <div className="min-h-12 text-white">{problem.locked ? <span className="flex items-center gap-2 text-chalk-400"><Lock size={16} /> Unlock this problem in its quest</span> : <MathText text={problem.questionText || 'Image question'} />}</div>
            <div className="flex flex-wrap gap-2">{(problem.categories ?? []).map((c) => <span key={c.id} className="rounded-full border border-white/10 px-2.5 py-1 text-sm text-chalk-300">{c.name}</span>)}</div>
            {problem.solved && <span className="text-sm text-emerald-400">Completed</span>}</>
          return problem.locked ? <div key={problem.id} className="card space-y-4 p-5">{content}{problem.questId && <Link className="text-sm text-plasma-300" to={`/quests/${problem.questId}`}>View quest</Link>}</div> :
            <Link key={problem.id} to={`/problems/${problem.id}`} state={{ fromProblemCatalog: true, catalogSearch: searchParams.toString() }} className="card block space-y-4 p-5 transition hover:-translate-y-0.5 hover:border-plasma-400">{content}</Link>
        })}</div>}
      <nav aria-label="Problem pages" className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[auto_auto_auto] sm:justify-center sm:gap-3"><button type="button" className="btn-secondary" disabled={page === 0} onClick={() => update('page', String(page - 1))}>Previous</button><PageJump page={page} totalPages={Math.max(1, result.data.totalPages)} onChange={(next) => update('page', String(next))} /><button type="button" className="btn-secondary" disabled={result.data.last} onClick={() => update('page', String(page + 1))}>Next</button></nav>
    </>}
  </div>
}
