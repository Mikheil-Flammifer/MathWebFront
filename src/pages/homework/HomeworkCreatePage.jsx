import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { homeworkApi } from '../../api/homeworkApi'
import api from '../../api/axios'
import CategorySelection from '../../components/category/CategorySelection'
import { parseApiError } from '../../utils/parseApiError'

const newQuestion = () => ({ questionText: '', type: 'OPEN_ANSWER', correctAnswer: '', categoryIds: [], options: [{ text: '', correct: true }, { text: '', correct: false }] })

export default function HomeworkCreatePage() {
  const navigate = useNavigate()
  const client = useQueryClient()
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [questions, setQuestions] = useState([newQuestion()])
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api.get('/api/categories').then((res) => res.data.data) })
  const save = useMutation({ mutationFn: homeworkApi.saveTemplate, onSuccess: () => {
    client.invalidateQueries({ queryKey: ['homework-bank'] }); toast.success('Homework saved to your bank'); navigate('/homework')
  }, onError: (error) => toast.error(parseApiError(error, 'Could not save homework.').message) })
  function update(index, patch) { setQuestions((old) => old.map((q, i) => i === index ? { ...q, ...patch } : q)) }
  function submit(event) {
    event.preventDefault()
    if (questions.some((q) => !q.categoryIds.length || !q.questionText.trim() || (q.type !== 'MULTIPLE_CHOICE' && !q.correctAnswer.trim()) || (q.type === 'MULTIPLE_CHOICE' && q.options.some((o) => !o.text.trim())))) {
      toast.error('Complete each question, answer and category.'); return
    }
    save.mutate({ title: title.trim(), instructions: instructions.trim() || null, questions: questions.map((q) => ({ ...q, options: q.type === 'MULTIPLE_CHOICE' ? q.options : [], correctAnswer: q.type === 'MULTIPLE_CHOICE' ? null : q.correctAnswer, categoryIds: q.categoryIds.map(Number) })) })
  }
  return <div className="mx-auto max-w-4xl space-y-6">
    <Link to="/homework" className="text-sm text-plasma-300">← Back to homework</Link>
    <header><h1 className="text-3xl font-semibold">Create homework</h1><p className="mt-2 text-chalk-400">Write questions and save them to your homework bank. Assign the saved homework later.</p></header>
    <form onSubmit={submit} className="space-y-5">
      <section className="card space-y-4 p-5">
        <label className="block">Title<input className="input-field mt-2 w-full" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="block">Instructions <span className="text-chalk-400">(optional)</span><textarea className="input-field mt-2 w-full" maxLength={5000} rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} /></label>
      </section>
      {questions.map((q, index) => <section key={index} className="card space-y-4 p-5">
        <div className="flex items-center justify-between"><h2 className="text-xl font-semibold">Question {index + 1}</h2>{questions.length > 1 && <button type="button" className="text-plasma-300" onClick={() => setQuestions((old) => old.filter((_, i) => i !== index))}>Remove</button>}</div>
        <label className="block">Question<textarea required maxLength={10000} rows={3} className="input-field mt-2 w-full" value={q.questionText} onChange={(e) => update(index, { questionText: e.target.value })} /></label>
        <label className="block">Answer type<select className="input-field mt-2 w-full" value={q.type} onChange={(e) => update(index, { type: e.target.value })}><option value="OPEN_ANSWER">Text answer</option><option value="NUMERIC">Number or fraction</option><option value="MULTIPLE_CHOICE">Multiple choice</option></select></label>
        {q.type === 'MULTIPLE_CHOICE' ? <fieldset className="space-y-3"><legend>Answer options (select the correct answer)</legend>{q.options.map((option, optionIndex) => <div className="flex items-center gap-2" key={optionIndex}><input aria-label={`Correct option ${optionIndex + 1}`} type="radio" name={`correct-${index}`} checked={option.correct} onChange={() => update(index, { options: q.options.map((o, i) => ({ ...o, correct: i === optionIndex })) })} /><input aria-label={`Option ${optionIndex + 1}`} className="input-field flex-1" required maxLength={2000} value={option.text} onChange={(e) => update(index, { options: q.options.map((o, i) => i === optionIndex ? { ...o, text: e.target.value } : o) })} />{q.options.length > 2 && <button type="button" onClick={() => { const options = q.options.filter((_, i) => i !== optionIndex); if (!options.some((o) => o.correct)) options[0] = { ...options[0], correct: true }; update(index, { options }) }}>Remove</button>}</div>)}{q.options.length < 10 && <button type="button" className="btn-secondary" onClick={() => update(index, { options: [...q.options, { text: '', correct: false }] })}>Add option</button>}</fieldset> : <label className="block">Correct answer<input required maxLength={200} className="input-field mt-2 w-full" value={q.correctAnswer} onChange={(e) => update(index, { correctAnswer: e.target.value })} /><span className="mt-1 block text-xs text-chalk-400">Separate alternative answers with ||</span></label>}
        <div><h3 className="mb-2 font-medium">Category</h3>{categories.isLoading ? <p>Loading categories…</p> : categories.isError ? <p role="alert">Could not load categories.</p> : <CategorySelection categories={categories.data} ids={q.categoryIds} onChange={(categoryIds) => update(index, { categoryIds })} emptyLabel="Select a category" />}</div>
      </section>)}
      <div className="flex flex-wrap gap-3"><button type="button" className="btn-secondary" disabled={questions.length >= 50} onClick={() => setQuestions((old) => [...old, newQuestion()])}>Add question</button><button className="btn-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save homework'}</button></div>
    </form>
  </div>
}
