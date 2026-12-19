import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'
import { AlertCircle, Download, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { userApi } from '../../api/userApi'
import useAuthStore from '../../store/authStore'
import { getErrorMessage } from '../../utils/helpers'
import FormField from '../common/FormField'

export default function AccountPrivacy({ canDelete }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const dialogRef = useRef(null)
  const cancelRef = useRef(null)
  const deleteButtonRef = useRef(null)
  const [confirming, setConfirming] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [downloading, setDownloading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (confirming && dialog && !dialog.open) {
      dialog.showModal()
      cancelRef.current.focus()
    }
  }, [confirming])

  function closeConfirmation() {
    if (deleting) return
    dialogRef.current.close()
    setConfirming(false)
    setCurrentPassword('')
    setDeleteError('')
    deleteButtonRef.current?.focus({ preventScroll: true })
  }

  async function download() {
    setDownloading(true)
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
      setDownloading(false)
    }
  }

  async function removeAccount(event) {
    event.preventDefault()
    if (deleting || !currentPassword) return
    setDeleting(true)
    setDeleteError('')
    try {
      await userApi.deleteAccount({ currentPassword })
      useAuthStore.getState().logout()
      queryClient.clear()
      toast.success('Your account was deleted.')
      navigate('/login', { replace: true })
    } catch (error) {
      setDeleteError(getErrorMessage(error, 'Could not delete your account.'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <section className="card sm:p-6">
      <h2 className="section-title">Data and privacy</h2>
      <div className="mt-4">
        <p className="mb-3 text-sm text-chalk-400">Download a copy of your account data as a JSON file.</p>
        <button
          type="button"
          className="btn-secondary min-h-11 disabled:opacity-60"
          disabled={downloading}
          onClick={download}
        >
          <Download size={16} /> {downloading ? 'Downloading…' : 'Download my data'}
        </button>
      </div>

      {canDelete && (
        <div className="mt-5 border-t border-space-500 pt-4">
          <h3 className="text-base">Account deletion</h3>
          <p className="mb-3 mt-1 text-sm text-chalk-400">Permanently remove your account and learning history.</p>
          <button
            type="button"
            ref={deleteButtonRef}
            aria-haspopup="dialog"
            className="btn-danger min-h-11 bg-red-500/5 text-red-300 hover:bg-red-500/15 hover:text-red-200"
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={16} /> Delete my account
          </button>

          <dialog
            ref={dialogRef}
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-description"
            className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-space-400 bg-space-800 p-5 text-chalk-100 shadow-2xl backdrop:bg-space-950/80 backdrop:backdrop-blur-sm sm:p-6"
            onCancel={(event) => {
              event.preventDefault()
              closeConfirmation()
            }}
          >
            {confirming && (
              <>
                <span className="mb-4 grid size-10 place-items-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-300">
                  <Trash2 size={19} />
                </span>
                <h2 id="delete-account-title" className="text-xl">Delete your account?</h2>
                <p id="delete-account-description" className="mt-2 text-sm text-chalk-300">
                  This permanently deletes your account, comments, and learning history. You will lose any remaining pass access.
                </p>
                <form className="mt-5 space-y-4" onSubmit={removeAccount}>
                  {deleteError && (
                    <div role="alert" className="alert-error">
                      <AlertCircle size={16} className="mt-0.5 shrink-0" /> {deleteError}
                    </div>
                  )}
                  <FormField id="deleteAccountPassword" name="currentPassword" label="Current password" type="password"
                    autoComplete="current-password" required disabled={deleting} value={currentPassword}
                    onChange={(event) => { setCurrentPassword(event.target.value); setDeleteError('') }} />
                  <div className="flex flex-col gap-2 border-t border-space-500 pt-4 sm:flex-row sm:justify-end">
                    <button type="button" ref={cancelRef} className="btn-secondary min-h-11 disabled:opacity-50"
                      disabled={deleting} onClick={closeConfirmation}>Cancel</button>
                    <button type="submit" className="btn-danger min-h-11 bg-red-700 text-white enabled:hover:bg-red-600 disabled:cursor-not-allowed disabled:border-space-400 disabled:bg-space-600 disabled:text-chalk-400"
                      disabled={deleting || !currentPassword} aria-busy={deleting || undefined}>
                      {deleting ? 'Deleting account…' : 'Permanently delete account'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </dialog>
        </div>
      )}
      <p className="mt-4 text-sm text-chalk-400">
        {canDelete ? 'For help with a privacy request, see the ' : 'To request deletion of a staff account, use the contact details in the '}
        <Link to="/privacy" className="text-plasma-300 underline underline-offset-2 hover:text-plasma-200">Privacy Policy</Link>.
      </p>
    </section>
  )
}
