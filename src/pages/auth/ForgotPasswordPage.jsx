import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Mail, ArrowLeft, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/authApi'
import AuthLayout from '../../components/layout/AuthLayout'
import FormField from '../../components/common/FormField'
import SubmitButton from '../../components/common/SubmitButton'
import { getErrorMessage } from '../../utils/helpers'
import { PENDING_EMAIL_KEY } from '../../utils/constants'

export default function ForgotPasswordPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [formError, setFormError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setEmailError('Enter a valid email')
      e.currentTarget.elements.email.focus()
      return
    }
    setLoading(true)
    try {
      await authApi.forgotPassword(email.trim())
      sessionStorage.setItem(PENDING_EMAIL_KEY, email.trim())
      // always the same message: never reveal whether the email exists
      toast.success('If this email exists, a code has been sent.')
      navigate('/reset-password', { state: { email: email.trim() } })
    } catch (err) {
      setFormError(getErrorMessage(err, 'Could not send a reset code.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email to request a reset code."
      footer={<Link to="/login" className="inline-flex items-center gap-1.5 hover:text-chalk-100"><ArrowLeft size={14} /> Back to sign in</Link>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        {formError && <div role="alert" className="alert-error"><AlertCircle size={16} className="mt-0.5 shrink-0" />{formError}</div>}
        <FormField id="email" name="email" label="Email" icon={Mail} type="email" autoComplete="email" required
          placeholder="you@example.com" value={email} error={emailError}
          onChange={(e) => { setEmail(e.target.value); setEmailError('') }} />
        <SubmitButton loading={loading}>Send reset code <ArrowRight size={16} /></SubmitButton>
      </form>
    </AuthLayout>
  )
}
