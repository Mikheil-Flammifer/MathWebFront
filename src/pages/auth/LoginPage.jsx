import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/authApi'
import useAuthStore from '../../store/authStore'
import AuthLayout from '../../components/layout/AuthLayout'
import FormField from '../../components/common/FormField'
import SubmitButton from '../../components/common/SubmitButton'
import { getErrorMessage } from '../../utils/helpers'
import { PENDING_EMAIL_KEY } from '../../utils/constants'

const DEFAULT_AFTER_LOGIN = '/home'

// Only allow internal paths like "/subscribe". Blocks "//evil.com",
// "https://evil.com", "/\evil.com" and loops back to the auth pages.
function getSafeRedirect(from) {
  if (typeof from !== 'string') return DEFAULT_AFTER_LOGIN
  if (!from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) {
    return DEFAULT_AFTER_LOGIN
  }
  const authPaths = ['/login', '/register', '/verify-otp', '/forgot-password', '/reset-password']
  if (authPaths.some((p) => from === p || from.startsWith(p + '/') || from.startsWith(p + '?'))) {
    return DEFAULT_AFTER_LOGIN
  }
  return from
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (!email.trim() || !password) return setError('Enter your email and password')
    setLoading(true)
    setError('')
    try {
      const { data } = await authApi.login({ email: email.trim(), password })
      const { user } = data.data
      setAuth(user)
      toast.success(`Welcome back, ${user.firstName}!`)
      navigate(getSafeRedirect(location.state?.from), { replace: true })
    } catch (err) {
      const msg = getErrorMessage(err, 'Login failed')
      // Account exists but email not verified yet: send them to OTP
      if (err.response?.status === 403 && /verif/i.test(msg)) {
        sessionStorage.setItem(PENDING_EMAIL_KEY, email.trim())
        toast(msg)
        navigate('/verify-otp', { state: { email: email.trim() } })
      } else {
        setError(msg)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where you left off."
      footer={<>New here? <Link to="/register" className="text-plasma-300 hover:text-plasma-200 font-medium">Create an account</Link></>}
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        {error && <div role="alert" className="alert-error"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</div>}

        <FormField id="email" name="email" label="Email" icon={Mail} type="email" autoComplete="username" required
          placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />

        <div>
          <FormField id="password" name="password" label="Password" icon={Lock} type="password" autoComplete="current-password" required
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <div className="mt-1 flex justify-end">
            <Link to="/forgot-password" className="inline-flex min-h-11 items-center text-sm font-medium text-plasma-300 hover:text-plasma-200">Forgot password?</Link>
          </div>
        </div>

        <SubmitButton loading={loading}>Sign in <ArrowRight size={16} /></SubmitButton>
      </form>
    </AuthLayout>
  )
}
