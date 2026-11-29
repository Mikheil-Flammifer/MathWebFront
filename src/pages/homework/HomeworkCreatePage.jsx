import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { homeworkApi } from '../../api/homeworkApi'
import { questApi } from '../../api/questApi'
import { problemApi } from '../../api/problemApi'
import MathText from '../../components/MathText'
import { parseApiError } from '../../utils/parseApiError'
import useAuthStore from '../../store/authStore'

async function allConnections() {
  const all = []
  let page = 0
  while (true) {
    const result = await homeworkApi.connections(page)
    all.push(...result.content)
    if (result.last) return all
    page += 1
  }
}

export default function HomeworkCreatePage() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const userId = useAuthStore((s) => s.user?.id)
  const [studentId, setStudentId] = useState('')
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [dueAt, setDueAt] = useState('')
  const [questId, setQuestId] = useState('')
  const [catalogPage, setCatalogPage] = useState(0)
  const [selected, setSelected] = useState([])
  const connections = useQuery({ queryKey: ['homework-connections', userId, 'all'], queryFn: allConnections, enabled: !!userId })
  const quests = useQuery({ queryKey: ['homework-quests'], queryFn: () => questApi.getAdminList() })
  const problems = useQuery({ queryKey: ['homework-problems', questId, catalogPage], queryFn: () => questId === 'catalog'
    ? problemApi.browse({ page: catalogPage, size: 20, sortBy: 'difficulty' }).then((data) => data.content)
    : problemApi.getByQuest(questId).then((res) => res.data.data), enabled: !!questId })
  const create = useMutation({
    mutationFn: (body) => homeworkApi.create(body),
    onSuccess: (result) => {
      client.invalidateQueries({ queryKey: ['homework'] })
      toast.success('Homework assigned')
      navigate(`/homework/${result.summary.id}`)
    },
    onError: (error) => toast.error(parseApiError(error, 'Could not assign homework.').message),
  })
  const accepted = connections.data?.filter((c) => c.accepted) ?? []

  function submit(event) {
    event.preventDefault()
    if (!selected.length) return toast.error('Select at least one problem.')
    if (dueAt && (!Number.isFinite(new Date(dueAt).getTime()) || new Date(dueAt).getTime() <= Date.now())) return toast.error('Choose a due date in the future.')
    create.mutate({ studentId: Number(studentId), title: title.trim(), instructions: instructions.trim() || null, dueAt: dueAt ? new Date(dueAt).toISOString() : null, problemIds: selected.map((p) => p.id) })
  }

  function toggle(problem) {
    setSelected((current) => current.some((p) => p.id === problem.id) ? current.filter((p) => p.id !== problem.id) : current.length < 50 ? [...current, problem] : current)
  }

  return <div className="max-w-4xl mx-auto space-y-6">
    <Link to="/homework" className="text-sm text-plasma-300">← Back to homework</Link>
    <header><h1 className="text-3xl font-semibold">Assign homework</h1><p className="text-chalk-400 mt-2">Choose a connected student and up to 50 existing problems.</p></header>
    <form className="space-y-6" onSubmit={submit}>
      <section className="card p-5 space-y-4">
        <div><label className="block text-sm mb-2" htmlFor="homework-student">Student</label>
          {connections.isError ? <p role="alert">{parseApiError(connections.error).message}</p> : <select id="homework-student" className="input-field w-full" required value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={connections.isLoading}><option value="">{connections.isLoading ? 'Loading students…' : 'Select a student'}</option>{accepted.map((c) => <option key={c.id} value={c.studentId}>{c.studentName} (#{c.studentId})</option>)}</select>}
          {!connections.isLoading && !connections.isError && accepted.length === 0 && <p className="text-sm text-chalk-400 mt-2">A student must accept your invitation first. <Link className="text-plasma-300" to="/homework">Manage invitations</Link></p>}
        </div>
        <div><label className="block text-sm mb-2" htmlFor="homework-title">Title</label><input id="homework-title" className="input-field w-full" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
        <div><label className="block text-sm mb-2" htmlFor="homework-instructions">Instructions <span className="text-chalk-500">(optional)</span></label><textarea id="homework-instructions" className="input-field w-full" rows={4} maxLength={5000} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></div>
        <div><label className="block text-sm mb-2" htmlFor="homework-due">Due date <span className="text-chalk-500">(optional, your local time)</span></label><input id="homework-due" type="datetime-local" className="input-field" value={dueAt} onChange={(e) => setDueAt(e.target.value)} /></div>
      </section>
      <section className="card p-5 space-y-4">
        <div><h2 className="text-xl font-semibold">Problems</h2><p className="text-sm text-chalk-400 mt-1">Select problems from the library or quests. The assignment keeps a snapshot of each problem.</p></div>
        <label htmlFor="homework-quest" className="block text-sm">Browse problems</label>
        {quests.isError ? <p role="alert">{parseApiError(quests.error).message}</p> : <select id="homework-quest" className="input-field w-full" value={questId} onChange={(e) => { setQuestId(e.target.value); setCatalogPage(0) }} disabled={quests.isLoading}><option value="">{quests.isLoading ? 'Loading quests…' : 'Select a quest or library'}</option><option value="catalog">All problems</option>{quests.data?.map((q) => <option key={q.id} value={q.id}>{q.title}{q.published ? '' : ' (draft)'}</option>)}</select>}
        {problems.isLoading && <p>Loading problems…</p>}
        {problems.isError && <p role="alert">{parseApiError(problems.error).message}</p>}
        {questId && problems.data?.length === 0 && <p className="text-chalk-400">No problems in this quest.</p>}
        <div className="space-y-2">{problems.data?.map((problem) => <label key={problem.id} className="flex gap-3 rounded-lg border border-space-500 p-3 cursor-pointer"><input type="checkbox" checked={selected.some((p) => p.id === problem.id)} disabled={selected.length >= 50 && !selected.some((p) => p.id === problem.id)} onChange={() => toggle(problem)} /><span><span className="text-xs text-chalk-400">Problem #{problem.id}</span><br /><MathText text={problem.questionText || 'Image question'} /></span></label>)}</div>
        {questId === 'catalog' && <div className="flex items-center gap-3"><button type="button" className="btn-secondary" disabled={catalogPage === 0} onClick={() => setCatalogPage((p) => p - 1)}>Previous</button><span>Page {catalogPage + 1}</span><button type="button" className="btn-secondary" disabled={!problems.data || problems.data.length < 20} onClick={() => setCatalogPage((p) => p + 1)}>Next</button></div>}
        <div><h3 className="font-medium">Selected: {selected.length} / 50</h3>{selected.length > 0 && <ul className="space-y-2 mt-2">{selected.map((p) => <li key={p.id} className="flex items-start justify-between gap-3 text-sm"><span>#{p.id} · <MathText text={p.questionText || 'Image question'} /></span><button type="button" className="text-plasma-300 shrink-0" onClick={() => toggle(p)}>Remove</button></li>)}</ul>}</div>
      </section>
      <button className="btn-primary" disabled={create.isPending || !selected.length || !studentId || !title.trim()}>{create.isPending ? 'Assigning…' : 'Assign homework'}</button>
    </form>
  </div>
}
