import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ChevronRight, ClipboardList, Clock, ListChecks, Plus } from 'lucide-react'
import { examApi } from '../../api/examApi'
import { homeworkApi } from '../../api/homeworkApi'
import { problemApi } from '../../api/problemApi'
import useAuthStore from '../../store/authStore'
import MathText from '../../components/MathText'
import ExpressionInput from '../../components/ExpressionInput'
import { getAssetUrl } from '../../utils/helpers'
import { parseApiError } from '../../utils/parseApiError'
import './exams.css'

const message = e => parseApiError(e, 'Could not complete this action. Please try again.').message
const label = value => value?.replaceAll('_', ' ').toLowerCase()
const complete = a => ['SUBMITTED', 'TIMED_OUT'].includes(a.status) && a.report?.answered === a.report?.total

export default function ExamsPage() {
  const { id } = useParams()
  return <div className="exams">{id === 'new' ? <CreateExam /> : id ? <ExamDetail key={id} id={id} /> : <ExamList />}</div>
}
export function ExamList() {
  const staff = useAuthStore(s => ['ADMIN', 'TEACHER'].includes(s.user?.role))
  const [params] = useSearchParams()
  const [page, setPage] = useState(0)
  const showTemplates = staff && params.get('view') === 'templates'
  const query = useQuery({ queryKey: ['exams', page], queryFn: () => examApi.list(page), enabled: !showTemplates, staleTime: 0 })
  const templates = useQuery({ queryKey: ['exam-templates'], queryFn: examApi.templates, enabled: showTemplates })
  const exams = query.data?.content ?? []
  const visibleExams = staff ? exams : [...exams].sort((a, b) => Number(canTake(b)) - Number(canTake(a)))

  return <div className="exam-index">
    <header className="exam-index-header">
      <h1>Exams</h1>
      {staff && <Link className="btn-primary touch-target" to="/exams/new"><Plus size={18} aria-hidden="true" /> Assign exam</Link>}
    </header>

    {staff && <nav className="exam-index-tabs" aria-label="Exam views">
      <Link to="/exams" aria-current={!showTemplates ? 'page' : undefined}>Assigned exams</Link>
      <Link to="/exams?view=templates" aria-current={showTemplates ? 'page' : undefined}>Templates</Link>
    </nav>}

    {showTemplates ? <section aria-label="Exam templates">
      {templates.isLoading && <p role="status">Loading templates…</p>}
      {templates.isError && <p role="alert">{message(templates.error)}</p>}
      {templates.data?.length === 0 && <div className="exam-card exam-index-empty"><h3>No exam templates available</h3><Link to="/exams/new">Create a custom exam</Link></div>}
      <div className="exam-template-grid">{templates.data?.map(template => <article className="exam-card exam-template-card" key={template.code}>
        <h3>{template.title}</h3>
        <ExamMetadata exam={template} />
        <p>{template.domains.join(' · ')}</p>
        <Link className="btn-secondary touch-target exam-index-action" to={`/exams/new?template=${encodeURIComponent(template.code)}`}>Assign to student</Link>
      </article>)}</div>
    </section> : <section aria-label={staff ? 'Assigned exams' : undefined} aria-labelledby={staff ? undefined : 'exam-assessments-heading'}>
      {!staff && <h2 id="exam-assessments-heading">Your assessments</h2>}
      {query.isLoading && <p role="status">Loading exams…</p>}
      {query.isError && <p role="alert">{message(query.error)}</p>}
      {query.isSuccess && !exams.length && <div className="exam-card exam-index-empty">
        <ClipboardList size={24} aria-hidden="true" />
        <h3>{staff ? 'No exams assigned yet' : 'No exams yet'}</h3>
        <p>{staff ? 'Choose a template or build a custom exam for a connected student.' : 'Your teacher will assign your first assessment here.'}</p>
        {staff && <Link to="/exams?view=templates">Browse templates</Link>}
      </div>}
      <div className="exam-index-list">{visibleExams.map(exam => <ExamListCard key={exam.id} exam={exam} staff={staff} />)}</div>
      {query.data && (page > 0 || !query.data.last) && <Pagination page={page} setPage={setPage} last={query.data.last} />}
    </section>}

    {!staff && <details className="exam-index-help">
      <summary>How exams work</summary>
      <p>Your teacher assigns timed, fullscreen assessments and can allow retakes. After each attempt, you can review your results and see which topics to practice.</p>
    </details>}
  </div>
}

const assessmentStatuses = {
  READY: 'Ready',
  RETAKE_AVAILABLE: 'Retake available',
  IN_PROGRESS: 'In progress',
  COMPLETED: 'Completed',
  INTERRUPTED: 'Interrupted',
}

function canTake(exam) {
  return exam.status === 'READY' || exam.status === 'RETAKE_AVAILABLE'
}

function ExamMetadata({ exam }) {
  const track = exam.track === 'SCHOOL' ? 'School math' : exam.track === 'OLYMPIAD' ? 'Olympiad' : null
  return <ul className="exam-index-metadata" aria-label="Exam details">
    {track && <li>{track}</li>}
    <li><Clock size={15} aria-hidden="true" /> {exam.durationMinutes} min</li>
    <li><ListChecks size={16} aria-hidden="true" /> {exam.questionCount} questions</li>
  </ul>
}

function ExamListCard({ exam, staff }) {
  const status = assessmentStatuses[exam.status]
  const action = ['COMPLETED', 'INTERRUPTED'].includes(exam.status) ? 'View results' : 'View exam'

  return <article className="exam-card exam-index-card">
    <div>
      <div className="exam-index-card-title">
        <h3>{exam.title}</h3>
        {status && <span className="exam-index-status" data-ready={canTake(exam)}>{status}</span>}
      </div>
      {staff && exam.studentName && <p className="exam-index-student">{exam.studentName}</p>}
      <ExamMetadata exam={exam} />
    </div>
    <Link className="btn-secondary touch-target exam-index-action" to={`/exams/${exam.id}`} aria-label={`${action}: ${exam.title}`}>
      {action} <ChevronRight size={16} aria-hidden="true" />
    </Link>
  </article>
}

function Pagination({ page, setPage, last }) { return <div className="exam-actions"><button type="button" className="btn-secondary" disabled={!page} onClick={() => setPage(page - 1)}>Previous</button><span>Page {page + 1}</span><button type="button" className="btn-secondary" disabled={last} onClick={() => setPage(page + 1)}>Next</button></div> }

function CreateExam() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const staff = useAuthStore(s => ['ADMIN', 'TEACHER'].includes(s.user?.role))
  const [templateCode, setTemplateCode] = useState(() => searchParams.get('template') || '')
  const [templateStudent, setTemplateStudent] = useState('')
  const [form, setForm] = useState({ title: '', studentId: '', track: 'SCHOOL', durationMinutes: 45, questionCount: 12 })
  const [selected, setSelected] = useState([])
  const [page, setPage] = useState(0)
  const [studentPage, setStudentPage] = useState(0)
  const [keyword, setKeyword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const students = useQuery({ queryKey: ['exam-students', studentPage], queryFn: () => homeworkApi.connections(studentPage), enabled: staff })
  const templates = useQuery({ queryKey: ['exam-templates'], queryFn: examApi.templates, enabled: staff })
  const problems = useQuery({ queryKey: ['exam-pool', page, keyword], queryFn: () => problemApi.browse({ page, size: 20, keyword }), enabled: staff })
  if (!staff) return <p>Only teachers can assign exams.</p>
  const update = (key, value) => setForm(f => ({ ...f, [key]: value }))
  async function save(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try {
      const result = await examApi.create({ ...form, studentId: Number(form.studentId), durationMinutes: Number(form.durationMinutes), questionCount: Number(form.questionCount), items: selected.map(p => ({ problemId: p.id, domain: p.domain, skill: p.skill })) })
      navigate(`/exams/${result.exam.id}`)
    } catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  async function assignSaved(e) {
    e.preventDefault(); setError(''); setBusy(true)
    try { const result = await examApi.assignTemplate(templateCode, Number(templateStudent)); navigate(`/exams/${result.exam.id}`) }
    catch (e) { setError(message(e)) } finally { setBusy(false) }
  }
  return <><Link to="/exams">← Exams</Link><header className="exam-heading"><div><p className="exam-eyebrow">DESIGN AN ASSESSMENT</p><h1>A clear starting point</h1><p>Create a balanced question pool. Future attempts adapt to this student's earlier evidence.</p></div></header>
    <form onSubmit={assignSaved} className="exam-card exam-stack"><div><p className="exam-eyebrow">READY TO ASSIGN</p><h2>Exam templates</h2><p>Load the five prepared exams with the SQL seed, then choose one for a connected student.</p></div>
      {templates.isLoading && <p>Loading templates…</p>}{templates.isError && <p role="alert">{message(templates.error)}</p>}
      {templates.data?.length === 0 && <p>No templates loaded yet. Run the diagnostic exams SQL after the backend migration.</p>}
      <label>Exam<select required className="input-field" value={templateCode} onChange={e => setTemplateCode(e.target.value)}><option value="">Choose an exam</option>{templates.data?.map(t => <option key={t.code} value={t.code}>{t.title} · {t.track} · {t.durationMinutes} min</option>)}</select></label>
      {templateCode && <p>{templates.data?.find(t => t.code === templateCode)?.questionCount} questions from {templates.data?.find(t => t.code === templateCode)?.poolSize} prepared problems · {templates.data?.find(t => t.code === templateCode)?.domains.join(', ')}</p>}
      <label>Student<select required className="input-field" value={templateStudent} onChange={e => setTemplateStudent(e.target.value)}><option value="">Choose a connected student</option>{students.data?.content.filter(s => s.accepted).map(s => <option key={s.studentId} value={s.studentId}>{s.studentName}</option>)}</select></label>
      {students.isError && <p role="alert">{message(students.error)}</p>}
      {students.data?.content.length === 0 && <p>Connect with a student in Homework before assigning an exam.</p>}
      <Pagination page={studentPage} setPage={setStudentPage} last={!students.data || students.data.last} />
      <button className="btn-primary" disabled={busy || !templateCode || !templateStudent}>Assign selected exam</button>
    </form>
    {error && <p role="alert" className="exam-error">{error}</p>}
    <h2>Or build a custom exam</h2>
    <form onSubmit={save} className="exam-stack"><section className="exam-card exam-form-grid"><label>Exam title<input required maxLength={200} className="input-field" value={form.title} onChange={e => update('title', e.target.value)} /></label>
      <label>Student<select required className="input-field" value={form.studentId} onChange={e => update('studentId', e.target.value)}><option value="">Choose a connected student</option>{students.data?.content.filter(s => s.accepted).map(s => <option key={s.studentId} value={s.studentId}>{s.studentName}</option>)}</select></label>
      <label>Preparation track<select className="input-field" value={form.track} onChange={e => update('track', e.target.value)}><option value="SCHOOL">School mathematics</option><option value="OLYMPIAD">Olympiad preparation</option></select></label>
      <label>Time limit (minutes)<input required type="number" min={5} max={240} className="input-field" value={form.durationMinutes} onChange={e => update('durationMinutes', e.target.value)} /></label>
      <label>Questions per attempt<input required type="number" min={6} max={60} className="input-field" value={form.questionCount} onChange={e => update('questionCount', e.target.value)} /></label>
      <p>Use at least 3 questions per domain; 6–10 gives more useful evidence. Include a range of difficulties. For olympiads, supplement this assessment with a teacher review of written proofs.</p>
    </section>
    {students.isError && <p role="alert">{message(students.error)}</p>}<Pagination page={studentPage} setPage={setStudentPage} last={!students.data || students.data.last} />
    <section className="exam-card"><h2>Private problem bank</h2><p>Only staff-only problems can be used. Create them in the existing problem editor, including images and answer options. Solutions stay private throughout exams.</p><Link to="/admin/problems/new">Create a private problem →</Link>
      <label className="exam-search">Search problems<input className="input-field" value={keyword} onChange={e => { setKeyword(e.target.value); setPage(0) }} /></label>
      {problems.isLoading && <p>Loading problems…</p>}{problems.isError && <p role="alert">{message(problems.error)}</p>}
      {problems.data?.content.map(p => <label key={p.id} className="exam-pick"><input type="checkbox" disabled={!p.staffOnly || (selected.length >= 200 && !selected.some(x => x.id === p.id))} checked={selected.some(x => x.id === p.id)} onChange={() => setSelected(old => old.some(x => x.id === p.id) ? old.filter(x => x.id !== p.id) : [...old, { ...p, domain: '', skill: '' }])} /><div><small>#{p.id} · {label(p.difficultyLevel)} · {p.staffOnly ? 'Private' : 'Public — unavailable for exams'}</small><MathText text={p.questionText || 'Image question'} /></div></label>)}
      <Pagination page={page} setPage={setPage} last={!problems.data || problems.data.last} />
    </section><section className="exam-card"><h2>Diagnostic blueprint · {selected.length} items</h2><p>Use consistent names across exams so progress can be compared. Example: algebra / linear equations, geometry / similar triangles.</p>
      {selected.map(p => <div className="exam-blueprint" key={p.id}><div>#{p.id} <MathText text={p.questionText} /></div>{['domain', 'skill'].map(key => <label key={key}>{key}<input required maxLength={key === 'domain' ? 80 : 100} className="input-field" value={p[key]} onChange={e => setSelected(old => old.map(x => x.id === p.id ? { ...x, [key]: e.target.value } : x))} /></label>)}<button type="button" onClick={() => setSelected(old => old.filter(x => x.id !== p.id))}>Remove</button></div>)}
    </section>{error && <p role="alert" className="exam-error">{error}</p>}<button className="btn-primary" disabled={busy || selected.length < Number(form.questionCount)}>{busy ? 'Assigning…' : 'Assign diagnostic exam'}</button></form>
  </>
}

function ExamDetail({ id }) {
  const navigate = useNavigate()
  const [detail, setDetail] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [accepted, setAccepted] = useState(false)
  const [session, setSession] = useState(null)
  const room = useRef(null)
  async function refresh() {
    try { setDetail(await examApi.get(id)); setHistory(await examApi.history(id)); setError('') } catch(e) { setError(message(e)) }
  }
  useEffect(() => { refresh() }, [id])
  async function start() {
    setBusy(true); setError('')
    try {
      if (!room.current?.requestFullscreen) throw new Error('Fullscreen is not supported. Please use a desktop browser.')
      await room.current.requestFullscreen()
      const result = await examApi.start(id)
      if (!document.fullscreenElement) {
        setDetail(await examApi.finish(id, 'FULLSCREEN_EXIT', result.detail.attempts[0].id))
      } else { setDetail(result.detail); setSession(result.token) }
    } catch(e) { setError(e.response ? message(e) : e.message); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}) }
    finally { setBusy(false) }
  }
  async function action(fn) { setBusy(true); try { setDetail(await fn()); setHistory(await examApi.history(id)); setError('') } catch(e) { setError(message(e)) } finally { setBusy(false) } }
  async function finished(next) { setSession(null); setDetail(next); if (document.fullscreenElement) await document.exitFullscreen().catch(() => {}); try { setHistory(await examApi.history(id)) } catch(e) { setError(message(e)) } }
  const active = detail?.attempts.find(a => a.status === 'ACTIVE')
  return <><div ref={room} className={session ? 'exam-room' : 'exam-room-idle'}>{session && active ? <ExamRoom id={id} detail={detail} token={session} onFinish={finished} /> : busy && <p>Preparing exam…</p>}</div>
    {!session && <><Link to="/exams">← Exams</Link>{error && <p role="alert" className="exam-error">{error}</p>}{!detail ? <button onClick={refresh}>Load exam</button> : <>
      <header className="exam-heading"><div><p className="exam-eyebrow">{detail.exam.track} ASSESSMENT</p><h1>{detail.exam.title}</h1><p>{detail.exam.studentName} · {detail.exam.durationMinutes} minutes · {detail.exam.questionCount} questions</p></div></header>
      {!detail.teacher && !active && detail.attempts.length < detail.exam.allowedAttempts && <section className="exam-card exam-rules"><h2>Before you begin</h2><p>Work somewhere quiet, with paper and a pencil. Your answers save when you select an option or leave an answer field. No hints or solutions are available.</p><ul><li>The timer starts when you enter the exam.</li><li>Leaving fullscreen, switching tabs, reloading, or closing the exam ends the attempt.</li><li>A connection loss longer than 45 seconds ends the attempt. Only your assigning teacher can allow another try.</li><li>Unanswered questions count as zero on the score, but are not treated as evidence of low ability.</li></ul><label><input type="checkbox" checked={accepted} onChange={e => setAccepted(e.target.checked)} /> I understand the exam rules and am ready.</label><button className="btn-primary" disabled={!accepted || busy} onClick={start}>Enter fullscreen & begin</button></section>}
      {active && !detail.teacher && <section className="exam-card"><h2>This attempt was opened elsewhere or interrupted</h2><p>Attempts cannot be resumed after leaving the exam room. Close the attempt to view the saved results and ask your teacher for a retake.</p><button className="btn-secondary" disabled={busy} onClick={() => action(() => examApi.finish(id, 'INTERRUPTED', active.id))}>Close interrupted attempt</button></section>}
      {active && detail.teacher && <section className="exam-card"><p>The student is taking this exam.</p><button onClick={refresh}>Refresh status</button></section>}
      {detail.teacher && detail.attempts.length > 0 && !active && <button className="btn-secondary" disabled={busy || detail.exam.allowedAttempts > detail.attempts.length} onClick={() => action(() => examApi.retake(id))}>{detail.exam.allowedAttempts > detail.attempts.length ? 'Retake available to student' : 'Grant one additional attempt'}</button>}
      {detail.teacher && <section className="exam-card"><h2>Reassess this student</h2><p>Create a follow-up using this blueprint. Selection favors unseen questions near the student's previous level. Include more questions than the exam length to allow fresh forms; repeated questions may show familiarity rather than growth.</p><button className="btn-primary" disabled={busy} onClick={async () => { setBusy(true); try { const next = await examApi.followup(id); navigate(`/exams/${next.exam.id}`) } catch(e) { setError(message(e)) } finally { setBusy(false) } }}>Assign follow-up assessment</button></section>}
      {detail.attempts.map(a => a.report && <Report key={a.id} attempt={a} />)}
      <Progress history={history} />
    </>}</>}
  </>
}

export function ExamRoom({ id, detail, token, onFinish }) {
  const initial = detail.attempts.find(a => a.status === 'ACTIVE')
  const [attempt, setAttempt] = useState(initial)
  const [answers, setAnswers] = useState(() => Object.fromEntries(initial.answers.map(a => [a.problemId, a])))
  const [index, setIndex] = useState(0)
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((Date.parse(initial.deadline) - Date.parse(detail.serverNow)) / 1000)))
  const [saveStatus, setSaveStatus] = useState('Answers saved')
  const [error, setError] = useState('')
  const [ending, setEnding] = useState(false)
  const closing = useRef(false)
  const queue = useRef(Promise.resolve())
  const failed = useRef(new Set())
  const endRef = useRef(null)
  const clockOffset = useRef(Date.parse(detail.serverNow) - Date.now())
  const q = attempt.questions[index]
  function updateText(text) { setAnswers(old => ({ ...old, [q.id]: { text, selectedOptionId: null } })) }
  function saveText(e) { save(q.id, { text: e.target.value, selectedOptionId: null }) }
  function inspect(next) { const latest = next.attempts[0]; if (latest.status !== 'ACTIVE') { closing.current = true; onFinish(next) } else setAttempt(latest) }
  function save(question, answer) {
    setAnswers(old => ({ ...old, [question]: answer })); setSaveStatus('Saving…')
    queue.current = queue.current.then(async () => {
      try { const next = await examApi.answer(id, question, { ...answer, token }); failed.current.delete(question); setSaveStatus(failed.current.size ? 'Some answers are not saved' : 'Answers saved'); if (!failed.current.size) setError(''); inspect(next) }
      catch(e) { failed.current.add(question); setSaveStatus('Answer not saved'); setError(message(e) + ' Leave the answer field again or select another option and reselect your answer to retry.') }
    })
  }
  async function end(reason) {
    if (closing.current) return
    closing.current = true; setEnding(true)
    if (reason === 'SUBMITTED') {
      await queue.current
      if (failed.current.size && Date.now() + clockOffset.current < Date.parse(initial.deadline)) { closing.current = false; setEnding(false); setError('Save the unsaved answer before submitting.'); return }
    }
    try { const next = await examApi.finish(id, reason, initial.id); onFinish(next) }
    catch(e) { setError(message(e)); closing.current = false; if (reason === 'SUBMITTED' && document.fullscreenElement) setEnding(false) }
  }
  endRef.current = end
  useEffect(() => {
    const fullscreen = () => { if (!document.fullscreenElement) endRef.current('FULLSCREEN_EXIT') }
    const visibility = () => { if (document.hidden) endRef.current('INTERRUPTED') }
    const pagehide = () => { examApi.finish(id, 'INTERRUPTED', initial.id).catch(() => {}) }
    const tick = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((Date.parse(initial.deadline) - Date.now() - clockOffset.current) / 1000))
      setRemaining(seconds)
      if (!seconds) endRef.current('SUBMITTED')
    }, 500)
    const heartbeat = setInterval(async () => {
      if (closing.current) return
      if (!document.fullscreenElement || document.hidden) { endRef.current('INTERRUPTED'); return }
      try { const next = await examApi.heartbeat(id, token); inspect(next) } catch { setError('Connection lost. Reconnect within 45 seconds to keep this attempt active.') }
    }, 10000)
    document.addEventListener('fullscreenchange', fullscreen); document.addEventListener('visibilitychange', visibility); window.addEventListener('pagehide', pagehide)
    return () => {
      clearInterval(tick); clearInterval(heartbeat)
      document.removeEventListener('fullscreenchange', fullscreen); document.removeEventListener('visibilitychange', visibility); window.removeEventListener('pagehide', pagehide)
      if (!closing.current) examApi.finish(id, 'INTERRUPTED', initial.id).catch(() => {})
    }
  }, [id, token])
  return <div className="exam-room-inner"><header className="exam-room-header"><div><p className="exam-eyebrow">FOCUS SESSION</p><h2>{detail.exam.title}</h2></div><div role="timer" className={remaining < 300 ? 'exam-timer exam-error' : 'exam-timer'}><Clock size={20} />{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</div></header>
    {error && <p role="alert" className="exam-error">{error}</p>}<div className="exam-room-body"><nav aria-label="Questions" className="exam-question-nav">{attempt.questions.map((item, i) => <button key={item.id} aria-label={`Question ${i + 1}`} aria-current={i === index ? 'step' : undefined} className={i === index ? 'selected' : answers[item.id]?.selectedOptionId || answers[item.id]?.text ? 'answered' : ''} onClick={() => setIndex(i)} disabled={ending}>{i + 1}</button>)}</nav>
    <section className="exam-card exam-question"><p className="exam-eyebrow">QUESTION {index + 1} OF {attempt.questions.length} · {q.domain}</p><MathText text={q.text} />{q.imagePath && <img src={getAssetUrl(q.imagePath)} alt="Question diagram" />}
      <fieldset disabled={ending}><legend className="sr-only">Your answer</legend>{q.type === 'MULTIPLE_CHOICE' ? q.options.map(o => <label className="exam-option" key={o.id}><input type="radio" name={`answer-${q.id}`} checked={answers[q.id]?.selectedOptionId === o.id} onChange={() => save(q.id, { selectedOptionId: o.id, text: null })} /><MathText text={o.text} />{o.imagePath && <img src={getAssetUrl(o.imagePath)} alt="Answer option diagram" />}</label>) : q.type === 'EXPRESSION' ? (
        <ExpressionInput key={q.id} aria-label="Your answer" value={answers[q.id]?.text || ''} onChange={updateText} onBlur={saveText} disabled={ending} />
      ) : <label>Your answer<input key={q.id} className="input-field" maxLength={200} autoComplete="off" value={answers[q.id]?.text || ''} onChange={e => updateText(e.target.value)} onBlur={saveText} placeholder={q.type === 'NUMERIC' ? 'A number, decimal, or fraction' : 'Enter your answer'} /></label>}</fieldset>
      <p role="status">{saveStatus}</p><div className="exam-actions"><button className="btn-secondary" disabled={!index || ending} onClick={() => setIndex(index - 1)}>Previous</button><button className="btn-secondary" disabled={index === attempt.questions.length - 1 || ending} onClick={() => setIndex(index + 1)}>Next</button></div>
    </section></div><footer className="exam-room-footer"><span>{Object.values(answers).filter(a => a.selectedOptionId || a.text?.trim()).length} / {attempt.questions.length} answered · No hints during exams</span><button className="btn-primary" disabled={ending} onClick={() => { if (window.confirm('Submit this exam now? Unanswered questions receive zero points.')) end('SUBMITTED') }}>{ending ? 'Ending exam…' : 'Submit exam'}</button></footer></div>
}

export function Report({ attempt }) {
  const r = attempt.report
  const ranked = r.domains.filter(t => t.answered >= 4).sort((a, b) => b.level - a.level)
  const strongest = ranked[0], weakest = ranked.at(-1)
  return <section className="exam-card exam-report"><div className="exam-heading"><div><p className="exam-eyebrow">ATTEMPT {attempt.number} · {label(attempt.status)}</p><h2>Your diagnostic profile</h2><p>{new Date(attempt.finishedAt).toLocaleString()}</p></div><div className="exam-score">{r.percent}%<small>{r.correct} / {r.total} correct · {r.answered} answered</small></div></div>
    {!complete(attempt) && <p className="exam-notice">Incomplete or interrupted assessment. Use these results cautiously; this attempt will not personalize future exams.</p>}
    {ranked.length > 1 && <p className="exam-notice"><strong>Relative strength: {strongest.name}. Teaching focus: {weakest.name}.</strong> {strongest.lower > weakest.upper ? 'The evidence distinguishes these topic levels.' : 'These estimates overlap, so treat this as a tentative teaching priority and confirm with further questions.'}</p>}
    <p>Ability is estimated on the existing 1–7 difficulty scale. The interval shows uncertainty, not a grade or percentile. These estimates depend on teacher-assigned difficulty and are not standardized placement scores.</p>
    <div className="exam-topic-grid">{r.domains.map(t => <article className="exam-topic" key={t.name}><div className="exam-topic-title"><h3>{t.name}</h3><strong>{t.answered ? `${t.level} / 7` : 'Not assessed'}</strong></div><div className="exam-meter"><span style={{ left: `${(t.lower - 1) / 6 * 100}%`, width: `${(t.upper - t.lower) / 6 * 100}%` }} /><i style={{ left: `${(t.level - 1) / 6 * 100}%` }} /></div><p>90% interval: {t.lower}–{t.upper} · {label(t.evidence)} evidence</p><small>{t.correct} correct / {t.answered} answered / {t.presented} presented</small><p>{t.nextStep}</p></article>)}</div>
    <details><summary>Explore skills and teaching priorities</summary><div className="exam-table-wrap"><table><thead><tr><th>Skill</th><th>Correct / answered</th><th>Estimated level</th><th>Next step</th></tr></thead><tbody>{r.skills.map(t => <tr key={t.name}><td>{t.name}</td><td>{t.correct} / {t.answered}</td><td>{t.answered ? `${t.level} (${t.lower}–${t.upper})` : 'Not assessed'}</td><td>{t.nextStep}</td></tr>)}</tbody></table></div></details>
  </section>
}
export function Progress({ history }) {
  const usable = history.filter(complete)
  const current = usable[0], previous = usable[1]
  return <section className="exam-card"><p className="exam-eyebrow">THE LONG VIEW</p><h2>Progress across assessments</h2><p>Comparisons use completed assessments with every question answered, within the same preparation track and teacher.</p>
    {!previous ? <p>Complete two assessments to see changes in topic ability.</p> : <><p>{previous.title} → {current.title}</p><div className="exam-table-wrap"><table><thead><tr><th>Topic</th><th>Earlier level</th><th>Latest level</th><th>Interpretation</th></tr></thead><tbody>{current.report.domains.map(t => { const old = previous.report.domains.find(x => x.name === t.name); return <tr key={t.name}><td>{t.name}</td><td>{old?.level ?? '—'}</td><td>{t.level}</td><td>{!old || Math.min(t.answered, old.answered) < 4 ? 'More evidence needed' : t.lower > old.upper ? 'Evidence of improvement' : t.upper < old.lower ? 'Revisit this topic' : 'Intervals overlap; change is uncertain'}</td></tr> })}</tbody></table></div></>}
    {history.length > 0 && <details><summary>Assessment history ({history.length})</summary>{history.map((h, i) => <p key={i}><Link to={`/exams/${h.examId}`}>{h.title}</Link> · {new Date(h.finishedAt).toLocaleDateString()} · {label(h.status)} · {h.report?.percent}%</p>)}</details>}
  </section>
}
