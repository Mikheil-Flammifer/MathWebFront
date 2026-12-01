import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { homeworkApi } from '../../api/homeworkApi'
import { problemApi } from '../../api/problemApi'
import MathText from '../../components/MathText'
import CategorySelection from '../../components/category/CategorySelection'
import useCategories from '../../hooks/useCategories'
import { DIFFICULTY_LEVELS } from '../../utils/constants'
import { parseApiError } from '../../utils/parseApiError'

export default function HomeworkCreatePage() {
  const navigate = useNavigate(); const client = useQueryClient()
  const [title, setTitle] = useState(''); const [instructions, setInstructions] = useState('')
  const [selected, setSelected] = useState([]); const [page, setPage] = useState(0); const [categoryIds, setCategoryIds] = useState([])
  const categories = useCategories()
  const problems = useQuery({ queryKey: ['homework-problem-picker', page, categoryIds], queryFn: () => problemApi.browse({ page, size: 20, sortBy: 'difficulty', ...(categoryIds.length ? { categoryIds } : {}) }) })
  const save = useMutation({ mutationFn: homeworkApi.saveLinkedTemplate, onSuccess: () => { client.invalidateQueries({ queryKey: ['homework-bank'] }); toast.success('Homework saved'); navigate('/homework') }, onError: (e) => toast.error(parseApiError(e, 'Could not save homework.').message) })
  function toggle(problem) { setSelected((old) => old.some((p) => p.id === problem.id) ? old.filter((p) => p.id !== problem.id) : old.length < 50 ? [...old, { ...problem, points: 1 }] : old) }
  function submit(e) { e.preventDefault(); if (!selected.length) return toast.error('Choose at least one problem.'); if (selected.some((p) => !Number.isInteger(Number(p.points)) || Number(p.points) < 1 || Number(p.points) > 10000)) return toast.error('Points must be between 1 and 10000.'); save.mutate({ title: title.trim(), instructions: instructions.trim() || null, problems: selected.map((p) => ({ problemId: p.id, points: Number(p.points) })) }) }
  const sorted = [...selected].sort((a, b) => (DIFFICULTY_LEVELS[a.difficultyLevel]?.level ?? 99) - (DIFFICULTY_LEVELS[b.difficultyLevel]?.level ?? 99) || a.id - b.id)
  return <div className="mx-auto max-w-4xl space-y-6"><Link to="/homework" className="text-sm text-plasma-300">← Back to homework</Link><header><h1 className="text-3xl font-semibold">Create homework</h1><p className="mt-2 text-chalk-400">Choose existing problems and set their points. Questions are ordered from easier to harder.</p></header><form onSubmit={submit} className="space-y-5">
    <section className="card space-y-4 p-5"><label className="block">Title<input required maxLength={200} className="input-field mt-2 w-full" value={title} onChange={(e) => setTitle(e.target.value)} /></label><label className="block">Instructions (optional)<textarea maxLength={5000} className="input-field mt-2 w-full" value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label></section>
    <section className="card space-y-4 p-5"><h2 className="text-xl font-semibold">Choose problems</h2><CategorySelection categories={categories.data ?? []} ids={categoryIds} onChange={(ids) => { setCategoryIds(ids); setPage(0) }} />{categories.isError && <p role="alert">Could not load categories.</p>}{problems.isLoading && <p>Loading problems…</p>}{problems.isError && <p role="alert">Could not load problems.</p>}{problems.data?.content.map((p) => <label key={p.id} className="flex gap-3 rounded-lg border border-space-500 p-3"><input type="checkbox" checked={selected.some((x) => x.id === p.id)} onChange={() => toggle(p)} /><span>#{p.id} · {DIFFICULTY_LEVELS[p.difficultyLevel]?.label} {p.staffOnly && '· Staff only'}<br /><MathText text={p.questionText || 'Image question'} /></span></label>)}<div className="flex items-center gap-3"><button type="button" className="btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page + 1}</span><button type="button" className="btn-secondary" disabled={!problems.data || problems.data.last} onClick={() => setPage(page + 1)}>Next</button></div></section>
    <section className="card space-y-3 p-5"><h2 className="text-xl font-semibold">Selected: {selected.length} / 50</h2>{sorted.map((p) => <div key={p.id} className="flex flex-wrap items-center gap-3"><span className="flex-1">#{p.id} · <MathText text={p.questionText} /></span><label>Points <input aria-label={`Points for problem ${p.id}`} type="number" min="1" max="10000" required className="input-field w-24" value={p.points} onChange={(e) => setSelected((old) => old.map((item) => item.id === p.id ? { ...item, points: e.target.value } : item))} /></label><button type="button" onClick={() => toggle(p)}>Remove</button></div>)}</section><button className="btn-primary" disabled={!title.trim() || !selected.length || save.isPending}>Save homework</button>
  </form></div>
}
