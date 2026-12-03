import PageJump from '../../components/common/PageJump'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import useAuthStore from '../../store/authStore'
import { homeworkApi } from '../../api/homeworkApi'
import { parseApiError } from '../../utils/parseApiError'
import { dateTime } from './homeworkUtils'
import StudentInviteSearch from './StudentInviteSearch'
import HomeworkBank from './HomeworkBank'

function Pagination({ page, data, setPage }) {
  if (!data || (data.totalPages <= 1 && page === 0)) return null
  return <div className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[auto_auto_auto] sm:justify-center sm:gap-3">
    <button className="btn-secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
    <PageJump page={page} totalPages={Math.max(data.totalPages, 1)} onChange={setPage} />
    <button className="btn-secondary" disabled={data.last} onClick={() => setPage(page + 1)}>Next</button>
  </div>
}

export default function HomeworkPage() {
  const user = useAuthStore((s) => s.user)
  const staff = user?.role === 'TEACHER' || user?.role === 'ADMIN'
  const admin = user?.role === 'ADMIN'
  const [page, setPage] = useState(0)
  const [connectionPage, setConnectionPage] = useState(0)
  const [studentId, setStudentId] = useState('')
  const [sentIds, setSentIds] = useState([])
  const client = useQueryClient()
  const assignments = useQuery({ queryKey: ['homework', user?.id, page], queryFn: () => homeworkApi.list(page), enabled: !!user?.id })
  const connections = useQuery({ queryKey: ['homework-connections', user?.id, connectionPage], queryFn: () => homeworkApi.connections(connectionPage), enabled: !!user?.id })
  const change = useMutation({
    mutationFn: ({ action, id }) => action === 'invite' ? homeworkApi.invite(id) : action === 'accept' ? homeworkApi.accept(id) : homeworkApi.removeConnection(id),
    onSuccess: (_, { action, id }) => {
      toast.success(action === 'invite' ? 'Invitation sent' : action === 'accept' ? 'Invitation accepted' : 'Connection removed')
      setStudentId('')
      if (action === 'invite') setSentIds((current) => [...current, id])
      if (action === 'remove') setSentIds([])
      client.invalidateQueries({ queryKey: ['homework-connections'] })
    },
    onError: (error) => toast.error(parseApiError(error).message),
  })

  function invite(event) {
    event.preventDefault()
    const id = Number(studentId)
    if (!Number.isSafeInteger(id) || id <= 0) return
    change.mutate({ action: 'invite', id })
  }

  return <div className="max-w-5xl mx-auto space-y-8">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="mono-label mb-2">LEARN TOGETHER</p><h1 className="text-3xl font-semibold">Homework</h1>
        <p className="text-chalk-400 mt-2">{staff ? 'Assign practice and follow your students’ progress.' : 'Find assignments and feedback from your teachers.'}</p></div>
      {staff && <Link className="btn-primary" to="/homework/new">Create homework</Link>}
    </header>

    {staff && <HomeworkBank userId={user?.id} />}

    <section className="space-y-4" aria-labelledby="assignments-heading">
      <h2 id="assignments-heading" className="text-xl font-semibold">Assignments</h2>
      {assignments.isLoading ? <p>Loading assignments…</p> : assignments.isError ? <p role="alert">{parseApiError(assignments.error, 'Could not load assignments.').message}</p> :
        assignments.data?.content?.length ? <div className="space-y-3">{assignments.data.content.map((item) =>
          <Link key={item.id} to={`/homework/${item.id}`} className="card p-4 flex flex-wrap justify-between gap-3 hover:border-plasma-500 transition-colors block">
            <div><h3 className="font-semibold">{item.title}</h3><p className="text-sm text-chalk-400 mt-1">{staff ? `Student: ${item.studentName}` : `Teacher: ${item.teacherName}`} · {item.questionCount} questions</p>
              <p className="text-sm text-chalk-400 mt-1">Due: {dateTime(item.dueAt)}</p></div>
            <div className="text-sm text-right"><span className={item.submittedAt ? 'badge badge-success' : item.late ? 'badge badge-warning' : 'badge badge-gray'}>{item.submittedAt ? 'Submitted' : item.late ? 'Overdue' : 'Assigned'}</span>
              {item.submittedAt && <p className="mt-2">{item.score ?? item.correctCount} / {item.totalPoints ?? item.questionCount} points{item.late ? ' · Late' : ''}</p>}</div>
          </Link>)}</div> : <p className="card p-5 text-chalk-400">No homework yet.</p>}
      <Pagination page={page} data={assignments.data} setPage={setPage} />
    </section>

    <section className="space-y-4" aria-labelledby="connections-heading">
      <h2 id="connections-heading" className="text-xl font-semibold">{staff ? 'Students' : 'Teachers and invitations'}</h2>
      {admin ? <StudentInviteSearch adminId={user?.id} sentIds={sentIds} inviting={change.isPending}
        onInvite={(id) => change.mutate({ action: 'invite', id })} /> : staff ? <form className="card p-4 flex flex-wrap items-end gap-3" onSubmit={invite}>
        <div className="flex-1 min-w-48"><label htmlFor="student-id" className="block text-sm mb-2">Invite a student by their ID</label><input id="student-id" type="number" min="1" step="1" required className="input-field w-full" value={studentId} onChange={(e) => setStudentId(e.target.value)} /></div>
        <button className="btn-primary" disabled={change.isPending}>Send invitation</button>
        <p className="w-full text-sm text-chalk-400">Ask your student for the ID shown on their Homework page. They must accept before you can assign work.</p>
      </form> : <p className="card p-4 text-sm">Your student ID: <strong className="text-white">{user?.id ?? 'Loading…'}</strong> <span className="text-chalk-400">· Share this with your teacher to receive an invitation.</span></p>}
      {connections.isLoading ? <p>Loading connections…</p> : connections.isError ? <p role="alert">{parseApiError(connections.error, 'Could not load connections.').message}</p> :
        connections.data?.content?.length ? <div className="space-y-2">{connections.data.content.map((connection) => <div key={connection.id} className="card p-4 flex flex-wrap items-center justify-between gap-3">
          <div><p className="font-medium">{staff ? connection.studentName : connection.teacherName}</p><p className="text-sm text-chalk-400">{connection.accepted ? 'Connected' : 'Invitation pending'}</p></div>
          <div className="flex gap-2">{!staff && !connection.accepted && <button className="btn-primary" disabled={change.isPending} onClick={() => change.mutate({ action: 'accept', id: connection.id })}>Accept</button>}
            <button className="btn-secondary" disabled={change.isPending} onClick={() => { if (window.confirm(connection.accepted ? 'Remove this connection? Existing homework will remain available.' : 'Remove this invitation?')) change.mutate({ action: 'remove', id: connection.id }) }}>{connection.accepted ? 'Remove' : staff ? 'Cancel' : 'Decline'}</button></div>
        </div>)}</div> : <p className="card p-5 text-chalk-400">{staff ? 'No students connected yet.' : 'No invitations or teachers yet.'}</p>}
      <Pagination page={connectionPage} data={connections.data} setPage={setConnectionPage} />
    </section>
  </div>
}
