import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { homeworkApi } from '../../api/homeworkApi'
import { parseApiError } from '../../utils/parseApiError'
import MathText from '../../components/MathText'

async function allConnections() {
  const all = []; let page = 0
  while (true) { const result = await homeworkApi.connections(page++); all.push(...result.content); if (result.last) return all }
}

export default function HomeworkBank({ userId }) {
  const navigate = useNavigate(); const client = useQueryClient()
  const [categoryFilter, setCategoryFilter] = useState('all'); const [subcategoryFilter, setSubcategoryFilter] = useState('all')
  const [selected, setSelected] = useState(null); const [studentId, setStudentId] = useState(''); const [dueAt, setDueAt] = useState('')
  const bank = useQuery({ queryKey: ['homework-bank', userId], queryFn: homeworkApi.listTemplates, enabled: !!userId })
  const connections = useQuery({ queryKey: ['homework-connections', userId, 'all'], queryFn: allConnections, enabled: !!userId })
  const detail = useQuery({ queryKey: ['homework-template', userId, selected?.id], queryFn: () => homeworkApi.getTemplate(selected.id), enabled: !!selected })
  const assign = useMutation({ mutationFn: ({ id, body }) => homeworkApi.assignTemplate(id, body), onSuccess: (id) => {
    client.invalidateQueries({ queryKey: ['homework'] }); toast.success('Homework assigned'); navigate(`/homework/${id}`)
  }, onError: (error) => toast.error(parseApiError(error, 'Could not assign homework.').message) })
  const grouped = new Map()
  const categoryOptions = [...new Set((bank.data || []).map((item) => item.categoryId == null ? 'Mixed categories' : item.categoryName))]
  const subcategoryOf = (item) => item.categoryId == null ? '' : item.mixedSubcategories ? 'Mixed subcategories' : item.subcategoryName || 'General'
  const subcategoryOptions = [...new Set((bank.data || []).filter((item) => categoryFilter === 'all' || (item.categoryId == null ? 'Mixed categories' : item.categoryName) === categoryFilter).map(subcategoryOf).filter(Boolean))]
  for (const item of bank.data || []) {
    if (categoryFilter !== 'all' && (item.categoryId == null ? 'Mixed categories' : item.categoryName) !== categoryFilter) continue
    if (subcategoryFilter !== 'all' && subcategoryOf(item) !== subcategoryFilter) continue
    const category = item.categoryId == null ? 'Mixed categories' : item.categoryName
    const subcategory = item.categoryId == null ? '' : item.mixedSubcategories ? 'Mixed subcategories' : item.subcategoryName || 'General'
    if (!grouped.has(category)) grouped.set(category, new Map())
    if (!grouped.get(category).has(subcategory)) grouped.get(category).set(subcategory, [])
    grouped.get(category).get(subcategory).push(item)
  }
  function submit(event) {
    event.preventDefault()
    if (dueAt && (!Number.isFinite(new Date(dueAt).getTime()) || new Date(dueAt).getTime() <= Date.now())) return toast.error('Choose a due date in the future.')
    assign.mutate({ id: selected.id, body: { studentId: Number(studentId), dueAt: dueAt ? new Date(dueAt).toISOString() : null } })
  }
  return <section className="space-y-4" aria-labelledby="bank-heading"><div><h2 id="bank-heading" className="text-xl font-semibold">Homework bank</h2><p className="mt-1 text-sm text-chalk-400">Choose saved homework to assign to a connected student.</p></div>
    <div className="flex flex-wrap gap-3"><label>Category <select className="input-field" value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setSubcategoryFilter('all') }}><option value="all">All categories</option>{categoryOptions.map((name) => <option key={name}>{name}</option>)}</select></label><label>Subcategory <select className="input-field" value={subcategoryFilter} onChange={(e) => setSubcategoryFilter(e.target.value)}><option value="all">All subcategories</option>{subcategoryOptions.map((name) => <option key={name}>{name}</option>)}</select></label></div>
    {bank.isLoading ? <p>Loading homework bank…</p> : bank.isError ? <p role="alert">{parseApiError(bank.error, 'Could not load homework bank.').message}</p> : !bank.data?.length ? <p className="card p-5 text-chalk-400">No saved homework yet. Create homework to add it to your bank.</p> : [...grouped].map(([category, subgroups]) => <div key={category} className="card space-y-4 p-5"><h3 className="text-lg font-semibold">{category}</h3>{[...subgroups].map(([subcategory, items]) => <div key={subcategory} className="space-y-2">{subcategory && <h4 className="text-sm font-medium text-chalk-400">{subcategory}</h4>}{items.map((item) => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-space-500 p-3"><div><p className="font-medium">{item.title}</p><p className="text-sm text-chalk-400">{item.questionCount} questions</p></div><button className="btn-secondary" onClick={() => { setSelected(item); setStudentId(''); setDueAt('') }}>Assign</button></div>)}</div>)}</div>)}
    {selected && <form onSubmit={submit} className="card space-y-4 p-5"><h3 className="text-lg font-semibold">Assign {selected.title}</h3>{detail.isLoading ? <p>Loading questions…</p> : detail.isError ? <p role="alert">Could not load questions.</p> : <div className="space-y-3">{detail.data?.summary.instructions && <p className="whitespace-pre-wrap">{detail.data.summary.instructions}</p>}{detail.data?.questions.map((question, index) => <div key={question.problemId} className="rounded-lg border border-space-500 p-3"><p className="font-medium">Question {index + 1} · {question.points ?? 1} points</p><MathText text={question.questionText} />{question.type === 'MULTIPLE_CHOICE' ? <ul className="mt-2 text-sm">{question.options.map((option) => <li key={option.id}><MathText text={option.text} />{option.correct ? ' ✓' : ''}</li>)}</ul> : <p className="mt-2 text-sm text-chalk-400">Answer: {question.correctAnswer}</p>}</div>)}</div>}<label className="block">Connected student<select required className="input-field mt-2 w-full" value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">Select a student</option>{connections.data?.filter((c) => c.accepted).map((c) => <option key={c.id} value={c.studentId}>{c.studentName}</option>)}</select></label>{connections.isError && <p role="alert">Could not load students.</p>}{connections.data && !connections.data.some((c) => c.accepted) && <p className="text-sm text-chalk-400">Invite a student and wait for them to accept first.</p>}<label className="block">Due date <span className="text-chalk-400">(optional)</span><input type="datetime-local" className="input-field mt-2 w-full" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></label><div className="flex gap-3"><button className="btn-primary" disabled={!studentId || assign.isPending}>Assign homework</button><button type="button" className="btn-secondary" onClick={() => setSelected(null)}>Cancel</button></div></form>}
  </section>
}
