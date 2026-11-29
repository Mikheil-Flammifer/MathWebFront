import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminUserApi } from '../../api/adminUserApi'
import { parseApiError } from '../../utils/parseApiError'

const PAGE_SIZE = 10

export default function StudentInviteSearch({ adminId, onInvite, inviting, sentIds }) {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(0)
  const results = useQuery({
    queryKey: ['homework-student-search', adminId, keyword, page],
    queryFn: () => adminUserApi.list({ keyword, page, size: PAGE_SIZE, role: 'STUDENT', active: 'true' }),
    enabled: !!adminId && keyword.length >= 2,
    retry: false,
  })

  function search(event) {
    event.preventDefault()
    const term = input.trim()
    if (term.length < 2) return
    setPage(0)
    setKeyword(term)
  }

  return <div className="card p-4 space-y-4">
    <form onSubmit={search} className="flex flex-wrap items-end gap-3">
      <div className="flex-1 min-w-48"><label htmlFor="student-search" className="block text-sm mb-2">Find a student by name or email</label>
        <input id="student-search" type="search" maxLength={100} className="input-field w-full" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Name or email" />
      </div>
      <button className="btn-primary" disabled={input.trim().length < 2}>Search</button>
    </form>
    <p className="text-sm text-chalk-400">Search for a student, then send an invitation. They must accept before you can assign work.</p>
    {keyword && <div aria-live="polite" className="space-y-3">
      <p className="text-sm text-chalk-400">Results for “{keyword}”</p>
      {results.isLoading ? <p>Searching students…</p> : results.isError ?
        <p role="alert">{parseApiError(results.error, 'Could not search students.').message} <button type="button" onClick={() => results.refetch()} className="underline">Try again</button></p> :
        results.data?.content?.length ? <ul className="space-y-2">{results.data.content.map((student) => {
          const name = `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email
          const sent = sentIds.includes(student.id)
          return <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
            <div><p className="font-medium">{name}</p><p className="text-sm text-chalk-400">{student.email}</p>{!student.emailVerified && <p className="text-sm text-amber-300">Email not verified</p>}</div>
            <button type="button" className="btn-secondary" disabled={inviting || sent || !student.emailVerified} aria-label={`Invite ${name}`} onClick={() => onInvite(student.id)}>{sent ? 'Invitation sent' : 'Invite'}</button>
          </li>
        })}</ul> : <p className="text-chalk-400">No active students found.</p>}
      {results.data?.totalPages > 1 && <nav aria-label="Student search pages" className="flex items-center gap-3 text-sm">
        <button type="button" className="btn-secondary" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</button>
        <span>Page {page + 1} of {results.data.totalPages}</span>
        <button type="button" className="btn-secondary" disabled={results.data.last} onClick={() => setPage((p) => p + 1)}>Next</button>
      </nav>}
    </div>}
  </div>
}
