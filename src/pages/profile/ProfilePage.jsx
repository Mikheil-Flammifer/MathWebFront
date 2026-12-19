import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Calendar, Crown, Lock, Mail, Pencil, ShieldCheck, UserRound } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import AvatarUpload from '../../components/profile/AvatarUpload'
import EditProfileForm from '../../components/profile/EditProfileForm'
import ChangePasswordForm from '../../components/profile/ChangePasswordForm'
import AccountPrivacy from '../../components/profile/AccountPrivacy'
import { getFullName, formatDate } from '../../utils/helpers'
import { ROLES } from '../../utils/constants'

const TABS = [
  { id: 'overview', label: 'Overview', icon: UserRound },
  { id: 'edit', label: 'Edit profile', icon: Pencil },
  { id: 'security', label: 'Security', icon: Lock },
]

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const [tab, setTab] = useState('overview')
  const fullName = getFullName(user) || 'Your profile'
  const joined = user?.createdAt ? formatDate(user.createdAt) : ''
  const isAdmin = user?.role === ROLES.ADMIN
  const access = isAdmin ? 'Administrator access' : user?.hasActiveSubscription === true ? 'Active pass' : user?.hasActiveSubscription === false ? 'No active pass' : 'Status unavailable'
  const emailStatus = user?.emailVerified === true ? 'Verified' : user?.emailVerified === false ? 'Not verified' : 'Status unavailable'

  return (
    <div className="profile-page mx-auto max-w-5xl space-y-5 sm:space-y-6">
      <header>
        <h1 className="page-title">Profile</h1>
        <p className="mt-2 text-sm text-chalk-400 sm:text-base">Manage your account details and security.</p>
      </header>

      <div className="overflow-hidden rounded-2xl border border-space-500 bg-space-800">
        <section aria-label="Your account" className="flex flex-wrap items-center gap-4 bg-[linear-gradient(115deg,#1c2548_0%,transparent_76%)] p-5 sm:gap-6 sm:p-7">
          <AvatarUpload />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 className="min-w-0 break-words text-xl sm:text-2xl">{fullName}</h2>
              {user?.role && <span className="badge-plasma capitalize">{user.role.toLowerCase()}</span>}
            </div>
            {user?.email && (
              <p className="mt-2 flex items-start gap-2 text-sm text-chalk-300">
                <Mail size={15} className="mt-1 shrink-0" />
                <span className="min-w-0 break-words">{user.email}</span>
              </p>
            )}
            {joined && (
              <p className="mt-1 flex items-center gap-2 text-sm text-chalk-400">
                <Calendar size={15} className="shrink-0" /> Joined {joined}
              </p>
            )}
          </div>
        </section>

        <nav aria-label="Profile sections" className="grid grid-cols-3 border-t border-space-500 bg-space-900/55 sm:flex sm:px-5">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={`flex min-h-12 items-center justify-center gap-2 border-b-2 px-1.5 text-xs font-medium transition-colors focus-visible:z-10 focus-visible:-outline-offset-2 sm:px-4 sm:text-sm ${tab === id ? 'border-plasma-400 bg-plasma-500/10 text-plasma-200' : 'border-transparent text-chalk-300 hover:bg-white/5 hover:text-white'}`}
            >
              <Icon size={16} className="hidden shrink-0 sm:block" /> {label}
            </button>
          ))}
        </nav>
      </div>

      {tab === 'overview' && (
        <section className="card max-w-2xl sm:p-6">
          <h2 className="section-title">Account details</h2>
          <dl className="my-2 divide-y divide-space-500 text-sm">
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-chalk-400"><ShieldCheck size={16} /> Email verification</dt>
              <dd className={`text-right font-medium ${user?.emailVerified ? 'text-emerald-400' : 'text-chalk-100'}`}>{emailStatus}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex items-center gap-2 text-chalk-400"><Crown size={16} /> Access</dt>
              <dd className="text-right font-medium text-chalk-100">{access}</dd>
            </div>
          </dl>
          {!isAdmin && (
            <Link to="/subscribe" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-plasma-300 hover:text-plasma-200">
              View access <ArrowRight size={16} />
            </Link>
          )}
        </section>
      )}

      {tab === 'edit' && (
        <section className="card max-w-2xl sm:p-6">
          <h2 className="section-title">Edit profile</h2>
          <p className="mb-5 mt-2 text-sm text-chalk-400">Update the name shown on your account.</p>
          <EditProfileForm />
        </section>
      )}

      {tab === 'security' && (
        <div className="grid items-start gap-5 xl:grid-cols-2">
          <section className="card sm:p-6">
            <h2 className="section-title">Change password</h2>
            <p className="mb-5 mt-2 text-sm text-chalk-400">Choose a strong password to protect your account.</p>
            <ChangePasswordForm />
          </section>
          <AccountPrivacy canDelete={user?.role === ROLES.STUDENT} />
        </div>
      )}
    </div>
  )
}
