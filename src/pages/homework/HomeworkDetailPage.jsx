import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { homeworkApi } from '../../api/homeworkApi'
import useAuthStore from '../../store/authStore'
import MathText from '../../components/MathText'
import ExpressionInput from '../../components/ExpressionInput'
import InteractiveGraph from '../../components/common/InteractiveGraph'
import { getAssetUrl } from '../../utils/helpers'
import { parseApiError } from '../../utils/parseApiError'
import { dateTime } from './homeworkUtils'

function embedUrl(question) {
  const ref = question.embedRef
  if (typeof ref !== 'string' || !/^[a-z0-9]{3,20}$/i.test(ref)) return null
  if (question.embedType === 'DESMOS' && ref.length >= 5) return `https://www.desmos.com/calculator/${ref}?embed`
  if (question.embedType === 'GEOGEBRA') return `https://www.geogebra.org/material/iframe/id/${ref}`
  return null
}

function Assignment({ detail, user, onUpdate }) {
  const [answers, setAnswers] = useState({})
  const [feedback, setFeedback] = useState(detail.teacherFeedback || '')
  const { summary, questions, results } = detail
  const submitted = !!summary.submittedAt
  const canSubmit = user?.role === 'STUDENT' && user.id === summary.studentId && !submitted
  const canFeedback = (user?.role === 'TEACHER' || user?.role === 'ADMIN') && user.id === summary.teacherId && submitted
  const submit = useMutation({
    mutationFn: (payload) => homeworkApi.submit(summary.id, payload),
    onSuccess: (updated) => { onUpdate(updated); toast.success('Homework submitted') },
    onError: (error) => toast.error(parseApiError(error, 'Could not submit homework.').message),
  })
  const saveFeedback = useMutation({
    mutationFn: (text) => homeworkApi.feedback(summary.id, text),
    onSuccess: (updated) => { onUpdate(updated); toast.success('Feedback saved') },
    onError: (error) => toast.error(parseApiError(error, 'Could not save feedback.').message),
  })
  const complete = questions.every((q) => q.type === 'MULTIPLE_CHOICE' ? answers[q.problemId]?.selectedOptionId != null : !!answers[q.problemId]?.text?.trim())

  function handleSubmit(event) {
    event.preventDefault()
    if (!complete) return toast.error('Answer every question before submitting.')
    if (!window.confirm('Submit this homework? You cannot change your answers afterwards.')) return
    submit.mutate(questions.map((q) => ({ problemId: q.problemId, selectedOptionId: answers[q.problemId]?.selectedOptionId ?? null, text: answers[q.problemId]?.text?.trim() || null })))
  }

  return <div className="space-y-6">
    <header className="space-y-2"><h1 className="text-3xl font-semibold">{summary.title}</h1>
      <p className="text-chalk-400">Teacher: {summary.teacherName} · Student: {summary.studentName}</p>
      <p className="text-sm text-chalk-400">Due: {dateTime(summary.dueAt)}{summary.late ? ' · Late' : ''}</p>
      {submitted ? <p className="text-emerald-300 font-medium">Score: {summary.score ?? summary.correctCount} / {summary.totalPoints ?? summary.questionCount} points · Submitted {dateTime(summary.submittedAt)}</p> : <p className="text-plasma-300">Not submitted</p>}
      {detail.instructions && <div className="card p-4 mt-3"><h2 className="font-semibold mb-2">Instructions</h2><p className="whitespace-pre-wrap">{detail.instructions}</p></div>}
    </header>
    <form onSubmit={handleSubmit} className="space-y-4">
      {questions.map((question, index) => {
        const result = results?.find((item) => item.problemId === question.problemId)
        const iframe = embedUrl(question)
        return <section className="card p-5 space-y-4" key={question.problemId}>
          <h2 className="font-semibold">Question {index + 1} · {question.points ?? 1} points</h2>
          <p><MathText text={question.questionText} /></p>
          {question.questionImagePath && <img className="max-h-80 max-w-full rounded-lg" src={getAssetUrl(question.questionImagePath)} alt={`Question ${index + 1}`} />}
          {iframe && <InteractiveGraph key={iframe} src={iframe} title={`Interactive graph for question ${index + 1}`} className="w-full h-80 rounded-lg" sandbox="allow-scripts allow-same-origin allow-forms" />}
          {question.type === 'MULTIPLE_CHOICE' ? <fieldset className="space-y-2"><legend className="text-sm text-chalk-400 mb-2">{canSubmit ? 'Choose one answer' : 'Options'}</legend>
            {question.options.map((option) => <label className="flex items-start gap-3 rounded-lg border border-space-500 p-3" key={option.id}>
              {canSubmit ? <input type="radio" name={`question-${question.problemId}`} checked={answers[question.problemId]?.selectedOptionId === option.id} onChange={() => setAnswers((old) => ({ ...old, [question.problemId]: { selectedOptionId: option.id } }))} /> : result?.selectedOptionId === option.id ? <span aria-label="Selected answer">●</span> : <span aria-hidden="true">○</span>}
              <span><MathText text={option.text} />{option.imagePath && <img src={getAssetUrl(option.imagePath)} alt="Answer option" className="max-h-48 max-w-full mt-2 rounded-lg" />}</span>
            </label>)}
          </fieldset> : canSubmit ? <div>
            <label htmlFor={`answer-${question.problemId}`} className="block text-sm mb-2">Your answer {question.type === 'NUMERIC' && '(number or fraction)'}</label>
            {question.type === 'EXPRESSION' ? (
              <ExpressionInput
                id={`answer-${question.problemId}`}
                value={answers[question.problemId]?.text || ''}
                onChange={(text) => setAnswers((old) => ({ ...old, [question.problemId]: { text } }))}
              />
            ) : (
              <input id={`answer-${question.problemId}`} className="input-field w-full" maxLength={200} value={answers[question.problemId]?.text || ''} onChange={(e) => setAnswers((old) => ({ ...old, [question.problemId]: { text: e.target.value } }))} />
            )}
          </div> : result && <p>Your answer: <MathText text={result.text} /></p>}
          {result && <p className={result.correct ? 'text-emerald-300 font-medium' : 'text-red-300 font-medium'}>{result.correct ? 'Correct' : 'Incorrect'}</p>}
        </section>
      })}
      {canSubmit && <div className="space-y-2"><p className="text-sm text-chalk-400">Answer every question. You can submit only once.</p><button className="btn-primary" disabled={!complete || submit.isPending}>{submit.isPending ? 'Submitting…' : 'Submit homework'}</button></div>}
    </form>
    {submitted && <section className="card p-5 space-y-3"><h2 className="text-xl font-semibold">Teacher feedback</h2>
      {canFeedback ? <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); if (feedback.trim()) saveFeedback.mutate(feedback.trim()) }}><label htmlFor="homework-feedback" className="block text-sm text-chalk-400">Share feedback with your student.</label><textarea id="homework-feedback" className="input-field w-full" rows={5} maxLength={5000} value={feedback} onChange={(e) => setFeedback(e.target.value)} /><button className="btn-primary" disabled={!feedback.trim() || saveFeedback.isPending}>{saveFeedback.isPending ? 'Saving…' : 'Save feedback'}</button></form> : <p className="whitespace-pre-wrap text-chalk-300">{detail.teacherFeedback || 'No feedback yet.'}</p>}
    </section>}
  </div>
}

export default function HomeworkDetailPage() {
  const { id } = useParams()
  const user = useAuthStore((s) => s.user)
  const client = useQueryClient()
  const query = useQuery({ queryKey: ['homework-detail', user?.id, id], queryFn: () => homeworkApi.get(id), retry: false, enabled: !!user?.id })
  function onUpdate(detail) {
    client.setQueryData(['homework-detail', user?.id, id], detail)
    client.invalidateQueries({ queryKey: ['homework'] })
  }
  return <div className="max-w-4xl mx-auto space-y-6"><Link to="/homework" className="text-sm text-plasma-300">← Back to homework</Link>
    {query.isLoading ? <p>Loading homework…</p> : query.isError ? <p role="alert">{parseApiError(query.error, 'Could not load homework.').message}</p> : <Assignment key={id} detail={query.data} user={user} onUpdate={onUpdate} />}
  </div>
}
