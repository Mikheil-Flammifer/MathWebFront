import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Calendar, Crown, Mail, ShieldCheck, UserRound } from 'lucide-react'
import useAuthStore from '../../store/authStore'
import AvatarUpload from '../../components/profile/AvatarUpload'
import EditProfileForm from '../../components/profile/EditProfileForm'
import ChangePasswordForm from '../../components/profile/ChangePasswordForm'
import AccountPrivacy from '../../components/profile/AccountPrivacy'
import { getFullName, formatDate } from '../../utils/helpers'
import { ROLES } from '../../utils/constants'

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'edit', label: 'Edit profile' },
  { id: 'security', label: 'Security' },
]

export default function ProfilePage() {
  const user = useAuthStore((s) => s.user)
  const [tab, setTab] = useState('overview')
  const fullName = getFullName(user) || 'Your profile'
  const joined = user?.createdAt ? formatDate(user.createdAt) : ''
  const isAdmin = user?.role === ROLES.ADMIN
  const access = isAdmin ? 'Administrator access' : user?.hasActiveSubscription === true ? 'Active pass' : user?.hasActiveSubscription === false ? 'No active pass' : 'Status unavailable'
  const emailStatus = user?.emailVerified === true ? 'Verified' : user?.emailVerified === false ? 'Not verified' : 'Status unavailable'

  return <div className="mx-auto max-w-6xl min-w-0 space-y-5 sm:space-y-6">
    <header><p className="mono-label mb-2">YOUR ACCOUNT</p><h1 className="text-3xl font-semibold text-white sm:text-4xl">Profile</h1><p className="mt-2 text-chalk-400">Manage your account details and security.</p></header>
    <section aria-label="Your account" className="relative overflow-hidden rounded-2xl border border-white/10 bg-space-800 p-4 sm:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-plasma-500/10 blur-3xl" />
      <div className="relative flex flex-wrap items-center gap-4 sm:gap-5">
        <AvatarUpload />
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="break-words text-xl font-semibold text-white sm:text-2xl">{fullName}</h2>{user?.role && <span className="badge-plasma">{user.role}</span>}</div>
          {user?.email && <p className="mt-2 flex min-w-0 items-start gap-2 break-all text-sm text-chalk-300"><Mail size={15} className="shrink-0" />{user.email}</p>}
          {joined && <p className="mt-1 flex items-center gap-2 text-sm text-chalk-400"><Calendar size={15} /> Joined {joined}</p>}
        </div>
        <button type="button" className="btn-secondary w-full justify-center sm:w-auto" onClick={() => setTab('edit')}><UserRound size={16} /> Edit profile</button>
      </div>
    </section>
    <nav aria-label="Profile sections" className="grid grid-cols-3 gap-1 border-b border-space-500 pb-3 sm:flex sm:gap-2">
      {TABS.map((item) => <button type="button" key={item.id} aria-pressed={tab === item.id} onClick={() => setTab(item.id)} className={`min-h-11 rounded-lg px-1.5 py-2 text-center text-xs font-medium transition-colors sm:px-4 sm:text-sm ${tab === item.id ? 'bg-plasma-500/15 text-plasma-200' : 'text-chalk-300 hover:bg-white/5 hover:text-white'}`}>{item.label}</button>)}
    </nav>
    {tab === 'overview' && <section className="max-w-xl rounded-2xl border border-white/10 bg-white/[0.04] p-4 animate-fade-in sm:p-5"><div className="flex items-center gap-2"><ShieldCheck size={18} className="text-plasma-300" /><h2 className="text-lg font-semibold">Account details</h2></div>
      <dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="text-chalk-400">Email</dt><dd className="text-right text-chalk-100">{emailStatus}</dd></div><div className="flex justify-between gap-3"><dt className="text-chalk-400">Access</dt><dd className="text-right text-chalk-100">{access}</dd></div></dl>
      {!isAdmin && <Link to="/subscribe" className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-plasma-300 hover:text-plasma-200"><Crown size={16} /> View access</Link>}
    </section>}
    {tab === 'edit' && <section className="card animate-fade-in"><h2 className="section-title">Edit profile</h2><p className="mb-5 mt-2 text-sm text-chalk-400">Update the name shown on your account.</p><EditProfileForm /></section>}
    {tab === 'security' && <>
      <section className="card animate-fade-in"><h2 className="section-title">Change password</h2><p className="mb-5 mt-2 text-sm text-chalk-400">Choose a strong password to protect your account.</p><ChangePasswordForm /></section>
      <AccountPrivacy canDelete={user?.role === ROLES.STUDENT} />
    </>}
  </div>
}
