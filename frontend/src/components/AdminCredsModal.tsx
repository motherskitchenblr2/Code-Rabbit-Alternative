import { useEffect, useRef, useState } from 'react'
import { KeyRound, ShieldCheck, X } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

interface Props {
  buttonLabel?: string
  buttonClassName?: string
  onUpdated?: (newUsername: string) => void
}

interface CredStatus {
  source?: string
  cf_sync_configured?: boolean
  updated_at?: string | null
}

export default function AdminCredsModal({
  buttonLabel = 'Change Admin ID & Password',
  buttonClassName = 'min-h-[44px] px-3.5 rounded-lg bg-cyber-800 hover:bg-cyber-700 border border-neon-cyan/40 text-neon-cyan text-xs font-mono flex items-center gap-1.5 cursor-pointer',
  onUpdated,
}: Props) {
  const { logout } = useAuth()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [status, setStatus] = useState<CredStatus | null>(null)
  const [curUser, setCurUser] = useState('')
  const [curPass, setCurPass] = useState('')
  const [newUser, setNewUser] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string; note?: string } | null>(null)

  const openModal = () => {
    setMsg(null)
    dialogRef.current?.showModal()
    fetch('/api/v1/auth/credentials/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setStatus(d))
      .catch(() => setStatus(null))
  }

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    const onClose = () => {
      setCurPass('')
      setNewPass('')
      setConfirmPass('')
    }
    dlg.addEventListener('close', onClose)
    return () => dlg.removeEventListener('close', onClose)
  }, [])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMsg(null)
    if (newPass !== confirmPass) {
      setMsg({ kind: 'err', text: 'New password and confirmation do not match.' })
      return
    }
    setBusy(true)
    try {
      const res = await fetch('/api/v1/auth/credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_username: curUser.trim(),
          current_password: curPass,
          new_username: newUser.trim(),
          new_password: newPass,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`)
      // Sync React auth state & clear local tokens since Worker revoked all old sessions
      logout()
      setCurPass('')
      setNewPass('')
      setConfirmPass('')
      setMsg({
        kind: 'ok',
        text: `Updated Admin ID to "${data.username}". Old sessions revoked.`,
        note: `${data.cf_synced ? '✓ Cloudflare Secrets synced.' : 'ℹ D1 updated only.'} ${data.note || ''}`.trim(),
      })
      onUpdated?.(data.username)
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Update failed' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" onClick={openModal} className={buttonClassName}>
        <KeyRound className="w-4 h-4" />
        <span>{buttonLabel}</span>
      </button>

      <dialog
        ref={dialogRef}
        className="rounded-2xl bg-cyber-900 text-cyber-100 border border-cyber-700 p-6 w-[calc(100%-2rem)] max-w-md backdrop:bg-black/75"
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2 className="font-display font-bold text-lg text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-neon-cyan" /> Admin Credentials
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-cyber-800 flex items-center justify-center text-cyber-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mb-4 p-3 rounded-lg bg-cyber-800/70 border border-cyber-700 text-[11px] font-mono space-y-1">
          <div>
            Store: <strong className="text-white">{status?.source === 'd1_pbkdf2' ? 'D1 (PBKDF2-SHA256)' : 'Cloudflare Worker Secret'}</strong>
          </div>
          <div>
            CF Secret Auto-Sync:{' '}
            <strong className={status?.cf_sync_configured ? 'text-neon-green' : 'text-neon-amber'}>
              {status?.cf_sync_configured ? 'Enabled' : 'Not configured (needs CF_SYNC_TOKEN + CF_ACCOUNT_ID)'}
            </strong>
          </div>
        </div>

        {msg && (
          <div
            className={`mb-4 p-3 rounded-lg border text-xs space-y-1 ${
              msg.kind === 'ok'
                ? 'bg-neon-green/10 border-neon-green/40 text-neon-green'
                : 'bg-red-900/30 border-red-500/40 text-red-300'
            }`}
          >
            <p className="font-medium">{msg.text}</p>
            {msg.note && <p className="text-[11px] opacity-90">{msg.note}</p>}
          </div>
        )}

        <form onSubmit={submit} className="space-y-3 text-xs">
          <label className="block space-y-1">
            <span className="font-mono text-cyber-300">Current Admin ID</span>
            <input
              type="text"
              required
              autoComplete="username"
              value={curUser}
              onChange={(e) => setCurUser(e.target.value)}
              className="input-cyber w-full"
              placeholder="admin"
              disabled={busy}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-cyber-300">Current Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={curPass}
              onChange={(e) => setCurPass(e.target.value)}
              className="input-cyber w-full"
              placeholder="••••••••••••"
              disabled={busy}
            />
          </label>
          <hr className="border-cyber-700/70" />
          <label className="block space-y-1">
            <span className="font-mono text-cyber-300">New Admin ID (3–64 chars, no spaces)</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={64}
              autoComplete="off"
              value={newUser}
              onChange={(e) => setNewUser(e.target.value)}
              className="input-cyber w-full"
              placeholder="axiom-admin"
              disabled={busy}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-cyber-300">New Password (min 12 chars)</span>
            <input
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="input-cyber w-full"
              placeholder="••••••••••••"
              disabled={busy}
            />
          </label>
          <label className="block space-y-1">
            <span className="font-mono text-cyber-300">Confirm New Password</span>
            <input
              type="password"
              required
              minLength={12}
              maxLength={128}
              autoComplete="new-password"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              className="input-cyber w-full"
              placeholder="••••••••••••"
              disabled={busy}
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="min-h-[44px] px-4 rounded-lg border border-cyber-700 text-cyber-300 font-mono cursor-pointer"
            >
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-cyber-magenta min-h-[44px] px-4 font-mono">
              {busy ? 'Syncing...' : 'Update & Sync'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
