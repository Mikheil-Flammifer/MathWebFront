import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminUserApi } from '../../api/adminUserApi'
import { parseApiError } from '../../utils/parseApiError'

const PAGE_SIZE = 5
const SEARCH_DELAY_MS = 250

export default function StudentInviteSearch({ adminId, onInvite, inviting, sentIds }) {
  const [input, setInput] = useState('')
  const [keyword, setKeyword] = useState('')
  const term = input.trim()
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(term), SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [term])

  const current = term.length > 0 && term === keyword
  const results = useQuery({
    queryKey: ['homework-student-search', adminId, keyword],
    queryFn: () => adminUserApi.list({ keyword, page: 0, size: PAGE_SIZE, role: 'STUDENT', active: 'true' }),
    enabled: !!adminId && current,
    retry: false,
  })

  return <div className="card p-4 space-y-4">
    <div><label htmlFor="student-search" className="block text-sm mb-2">Find a student by name or email</label>
      <input id="student-search" type="search" maxLength={100} autoComplete="off" className="input-field w-full" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Start typing a name or email" />
    </div>
    <p className="text-sm text-chalk-400">Choose a student and send an invitation. They must accept before you can assign work.</p>
    {term && <div aria-live="polite" className="space-y-3">
      {!current || results.isLoading ? <p>Searching students…</p> : results.isError ?
        <p role="alert">{parseApiError(results.error, 'Could not search students.').message} <button type="button" onClick={() => results.refetch()} className="underline">Try again</button></p> :
        results.data?.content?.length ? <ul className="space-y-2">{results.data.content.map((student) => {
          const name = `${student.firstName || ''} ${student.lastName || ''}`.trim() || student.email
          const sent = sentIds.includes(student.id)
          return <li key={student.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 p-3">
            <div><p className="font-medium">{name}</p><p className="text-sm text-chalk-400">{student.email}</p>{!student.emailVerified && <p className="text-sm text-amber-300">Email not verified</p>}</div>
            <button type="button" className="btn-secondary" disabled={inviting || sent || !student.emailVerified} aria-label={`Invite ${name}`} onClick={() => onInvite(student.id)}>{sent ? 'Invitation sent' : 'Invite'}</button>
          </li>
        })}</ul> : <p className="text-chalk-400">No active students found.</p>}
      {current && results.data && !results.data.last && <p className="text-sm text-chalk-400">Showing the first 5 matches. Type more to narrow the list.</p>}
    </div>}
  </div>
}
