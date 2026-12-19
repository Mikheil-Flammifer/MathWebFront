import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Mail, Lock, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/authApi'
import AuthLayout from '../../components/layout/AuthLayout'
import FormField from '../../components/common/FormField'
import SubmitButton from '../../components/common/SubmitButton'
import { getErrorMessage } from '../../utils/helpers'
import { PENDING_EMAIL_KEY } from '../../utils/constants'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', confirm: '', ageEligibilityConfirmed: false })
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value
    setForm((f) => ({ ...f, [k]: value }))
    setErrors((er) => ({ ...er, [k]: undefined }))
  }

  const validate = () => {
    const er = {}
    if (!form.firstName.trim()) er.firstName = 'Required'
    if (!form.lastName.trim()) er.lastName = 'Required'
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) er.email = 'Enter a valid email'
    if (form.password.length < 8 || form.password.length > 100) er.password = 'Use 8 to 100 characters.'
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match'
    if (!form.ageEligibilityConfirmed) er.ageEligibilityConfirmed = 'Confirm your age or parent’s permission to register.'
    setErrors(er)
    return Object.keys(er).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!validate()) return
    setLoading(true)
    try {
      const email = form.email.trim()
      await authApi.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email,
        password: form.password,
        ageEligibilityConfirmed: form.ageEligibilityConfirmed,
      })
      sessionStorage.setItem(PENDING_EMAIL_KEY, email)
      toast.success('Account created. Check your email for the code.')
      navigate('/verify-otp', { state: { email } })
    } catch (err) {
      // Spring validation usually puts field errors in data.data
      const fe = err.response?.data?.data
      if (fe && Object.keys(fe).some((field) => Object.hasOwn(form, field))) {
        setErrors(fe)
      } else {
        setFormError(getErrorMessage(err, 'Could not create your account.'))
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Save your progress as you practice."
      footer={<>Already have an account? <Link to="/login" className="text-plasma-300 hover:text-plasma-200 font-medium">Sign in</Link></>}
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        {formError && <div role="alert" className="alert-error"><AlertCircle size={16} className="mt-0.5 shrink-0" />{formError}</div>}
        <div className="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
          <FormField id="firstName" name="firstName" label="First name" autoComplete="given-name" required
            value={form.firstName} onChange={set('firstName')} error={errors.firstName} />
          <FormField id="lastName" name="lastName" label="Last name" autoComplete="family-name" required
            value={form.lastName} onChange={set('lastName')} error={errors.lastName} />
        </div>

        <FormField id="email" name="email" label="Email" icon={Mail} type="email" autoComplete="email" required
          placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} />

        <FormField id="password" name="password" label="Password" icon={Lock} type="password" autoComplete="new-password" required
          hint="Use 8 to 100 characters." value={form.password} onChange={set('password')} error={errors.password} />

        <FormField id="confirm" name="confirm" label="Confirm password" icon={Lock} type="password" autoComplete="new-password" required
          value={form.confirm} onChange={set('confirm')} error={errors.confirm} />

        <div className="rounded-xl border border-space-500 bg-space-800/60 px-3.5 text-sm text-chalk-300">
          <label className="flex min-h-11 cursor-pointer items-center gap-3 py-2 font-medium">
            <input type="checkbox" name="ageEligibilityConfirmed" required checked={form.ageEligibilityConfirmed} onChange={set('ageEligibilityConfirmed')}
              aria-invalid={Boolean(errors.ageEligibilityConfirmed)} aria-describedby={errors.ageEligibilityConfirmed ? 'age-error age-notice' : 'age-notice'}
              className="size-4 shrink-0 accent-plasma-500" />
            I am 16+ or have a parent's permission
          </label>
          {errors.ageEligibilityConfirmed && <p id="age-error" role="alert" className="mb-2 text-red-300">{errors.ageEligibilityConfirmed}</p>}
          <p id="age-notice" className="border-t border-space-500 py-2.5 text-xs text-chalk-400">
            Read the <Link to="/terms" className="text-plasma-200 underline underline-offset-2">Terms of Service</Link> and <Link to="/privacy" className="text-plasma-200 underline underline-offset-2">Privacy Policy</Link> before creating your account.
          </p>
        </div>

        <SubmitButton loading={loading}>Create account <ArrowRight size={16} /></SubmitButton>
      </form>
    </AuthLayout>
  )
}
