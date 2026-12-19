import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { authApi } from '../../api/authApi'
import useAuthStore from '../../store/authStore'
import AuthLayout from '../../components/layout/AuthLayout'
import OtpInput from '../../components/common/OtpInput'
import SubmitButton from '../../components/common/SubmitButton'
import { getErrorMessage } from '../../utils/helpers'
import { PENDING_EMAIL_KEY } from '../../utils/constants'

const MAX_CODE_ATTEMPTS = 5

export default function VerifyOtpPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const setAuth = useAuthStore((s) => s.setAuth)
  const email = location.state?.email || sessionStorage.getItem(PENDING_EMAIL_KEY)

  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [failedCodes, setFailedCodes] = useState(0)

  // the server kills the code after 5 wrong tries
  const codeDead = failedCodes >= MAX_CODE_ATTEMPTS

  useEffect(() => {
    if (!email) navigate('/register', { replace: true })
  }, [email, navigate])

  useEffect(() => {
    if (cooldown <= 0) return
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [cooldown])

  const verify = async (code) => {
    if (loading || codeDead || code.length !== 6) return
    setLoading(true)
    setError('')
    try {
      const { data } = await authApi.verifyOtp({
              email,
              code,
              purpose: 'EMAIL_VERIFICATION',
            })
      sessionStorage.removeItem(PENDING_EMAIL_KEY)
      const d = data.data
      if (d?.accessToken) {
        // backend logged us in right after verification
        setAuth(d.user)
        toast.success('Email verified. Welcome to Maθable!')
        navigate('/home', { replace: true })
      } else {
        toast.success('Email verified. You can sign in now.')
        navigate('/login', { replace: true })
      }
    } catch (err) {
      // the server gives one message for every failure: show it, don't guess why
      const msg = getErrorMessage(err, 'Invalid or expired code')
      setError(msg)
      setOtp('')
      if (/invalid or expired/i.test(msg)) {
        setFailedCodes((n) => n + 1)
      }
    } finally {
      setLoading(false)
    }
  }

  // auto-submit when all 6 digits are in
  useEffect(() => {
    if (otp.length === 6) verify(otp)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp])

  const resend = async () => {
    try {
      await authApi.resendOtp(email)
      toast.success('If this email exists, a code has been sent.')
      setCooldown(60)
      setError('')
      setFailedCodes(0)
      setOtp('')
    } catch (err) {
      // rate limit comes back as 400 with a message: show it as-is
      toast.error(getErrorMessage(err, 'Could not resend code'))
    }
  }

  if (!email) return null

  return (
    <AuthLayout
      title="Check your email"
      subtitle={<>We sent a 6-digit code to <span className="text-chalk-100 font-medium">{email}</span>. It expires in 10 minutes.</>}
      footer={<Link to="/login" className="inline-flex items-center gap-1.5 hover:text-chalk-100"><ArrowLeft size={14} /> Back to sign in</Link>}
    >
      <form onSubmit={(e) => { e.preventDefault(); verify(otp) }} className="space-y-6">
        {error && <div role="alert" className="alert-error"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</div>}

        {codeDead && (
          <div role="alert" className="alert-error">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            Too many wrong codes. This code no longer works. Request a new one below.
          </div>
        )}

        <fieldset>
          <legend className="input-label">Verification code</legend>
          <OtpInput value={otp} onChange={setOtp} disabled={loading || codeDead} />
        </fieldset>
        <SubmitButton loading={loading} disabled={otp.length !== 6 || codeDead}>Verify email</SubmitButton>
        <p className="flex min-h-10 flex-wrap items-center justify-center gap-x-1.5 text-center text-sm text-chalk-400">
          {codeDead ? 'Need a new code?' : "Didn't get it?"}{' '}
          {cooldown > 0 ? (
            <span className="text-chalk-500">Resend in {cooldown}s</span>
          ) : (
            <button type="button" onClick={resend} className="text-plasma-300 hover:text-plasma-200 font-medium">
              {codeDead ? 'Request a new code' : 'Resend code'}
            </button>
          )}
        </p>
      </form>
    </AuthLayout>
  )
}
