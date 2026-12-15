import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { userApi } from '../../api/userApi'
import useAuthStore from '../../store/authStore'
import { getErrorMessage } from '../../utils/helpers'
import FormField from '../common/FormField'

export default function AccountPrivacy({ canDelete }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [pending, setPending] = useState(false)

  async function download() {
    setPending(true)
    try {
      const { data } = await userApi.exportData()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'mathable-account-data.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not download your data.'))
    } finally {
      setPending(false)
    }
  }

  async function removeAccount(event) {
    event.preventDefault()
    setPending(true)
    try {
      await userApi.deleteAccount({ currentPassword })
      useAuthStore.getState().logout()
      queryClient.clear()
      toast.success('Your account was deleted.')
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(getErrorMessage(error, 'Could not delete your account.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <section className="card space-y-4">
      <h2 className="section-title">Your data</h2>
      <button type="button" className="btn-secondary" disabled={pending} onClick={download}>Download my data</button>
      {canDelete && !confirming && (
        <div><button type="button" className="text-red-300 underline" onClick={() => setConfirming(true)}>Delete my account</button></div>
      )}
      {canDelete && confirming && (
        <form className="max-w-md space-y-4" onSubmit={removeAccount}>
          <p className="text-sm text-chalk-300">This permanently deletes your account, comments, and learning history. You will lose any remaining pass access.</p>
          <FormField id="deleteAccountPassword" label="Current password" type="password" autoComplete="current-password"
            value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-secondary text-red-300" disabled={pending || !currentPassword}>Permanently delete account</button>
            <button type="button" className="btn-secondary" disabled={pending} onClick={() => { setConfirming(false); setCurrentPassword('') }}>Cancel</button>
          </div>
        </form>
      )}
      <p className="text-sm text-chalk-300">{canDelete ? 'For help with a privacy request, see the ' : 'To request deletion of a staff account, use the contact details in the '}<Link to="/privacy" className="underline">Privacy Policy</Link>.</p>
    </section>
  )
}
