import { useState } from 'react'
import { Cpu, FileCode2, KeyRound, Layers, ShieldCheck, Sparkles } from 'lucide-react'

type Tab = 'router' | 'digest' | 'inspect' | 'vault' | 'curator'

export default function Ecosystem() {
  const [tab, setTab] = useState<Tab>('router')
  const [input, setInput] = useState('')
  const [out, setOut] = useState<string>('')
  const [loading, setLoading] = useState(false)
  const [vProj, setVProj] = useState('axiom')
  const [vEnv, setVEnv] = useState('prod')
  const [vKey, setVKey] = useState('')
  const [vVal, setVVal] = useState('')

  const run = async (fn: () => Promise<Response>) => {
    setLoading(true)
    try {
      const res = await fn()
      const data = await res.json()
      setOut(JSON.stringify(data, null, 2))
    } catch (err) {
      setOut(JSON.stringify({ error: err instanceof Error ? err.message : 'Request failed' }, null, 2))
    } finally {
      setLoading(false)
    }
  }

  const jwt = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null

  const tabs: { id: Tab; label: string; icon: typeof Cpu }[] = [
    { id: 'router', label: 'Router', icon: Cpu },
    { id: 'digest', label: 'Digest', icon: FileCode2 },
    { id: 'inspect', label: 'Inspect & Gate', icon: ShieldCheck },
    { id: 'vault', label: 'Vault & Audit', icon: KeyRound },
    { id: 'curator', label: 'Curator', icon: Sparkles },
  ]

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
          <Layers className="w-6 h-6 text-neon-cyan" /> Axiom Ecosystem Engines
        </h1>
        <p className="text-xs text-cyber-400">5 standalone edge engines on Cloudflare Worker v3.4.0 — zero external repo links.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => { setTab(id); setOut('') }}
            className={`min-h-[44px] px-3.5 rounded-lg border text-xs font-mono flex items-center gap-1.5 cursor-pointer ${
              tab === id ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan' : 'border-cyber-700 bg-cyber-800 text-cyber-300'
            }`}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      <div className="card-cyber-glow p-5 space-y-4">
        {tab === 'router' && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => run(() => fetch('/api/v1/ecosystem/router'))} className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono">
              List Free-Tier Providers
            </button>
            <button
              type="button"
              onClick={() => run(() => fetch('/api/v1/ecosystem/router/pick', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }))}
              className="min-h-[44px] px-4 rounded-lg border border-neon-cyan/40 text-neon-cyan text-xs font-mono cursor-pointer"
            >
              Pick Best Provider
            </button>
          </div>
        )}

        {(tab === 'digest' || tab === 'inspect') && (
          <>
            <textarea
              rows={5}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="input-cyber w-full font-mono text-xs"
              placeholder={tab === 'digest' ? 'Paste code or docs to compress...' : 'Paste script, diff, or skill prompt to scan + gate...'}
            />
            <button
              type="button"
              onClick={() => run(() => fetch(tab === 'digest' ? '/api/v1/ecosystem/digest' : '/api/v1/ecosystem/inspect', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ content: input }),
              }))}
              className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono"
            >
              {tab === 'digest' ? 'Compress Context' : 'Run Security Scan & Gate'}
            </button>
          </>
        )}

        {tab === 'vault' && (
          <div className="space-y-3">
            <p className="text-xs text-cyber-400">Encrypted with dedicated Worker <code className="text-neon-cyan">VAULT_KEY</code> (AES-256-GCM). Sign in to access.</p>
            <div className="grid sm:grid-cols-3 gap-2">
              <input value={vProj} onChange={(e) => setVProj(e.target.value)} placeholder="project" className="input-cyber text-xs" />
              <input value={vEnv} onChange={(e) => setVEnv(e.target.value)} placeholder="env" className="input-cyber text-xs" />
              <input value={vKey} onChange={(e) => setVKey(e.target.value)} placeholder="SECRET_KEY" className="input-cyber text-xs" />
            </div>
            <input type="password" autoComplete="off" value={vVal} onChange={(e) => setVVal(e.target.value)} placeholder="Secret value (encrypted server-side)" className="input-cyber w-full text-xs" />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => run(() => fetch('/api/v1/ecosystem/vault', { headers: jwt ? { Authorization: `Bearer ${jwt}` } : {} }))}
                className="min-h-[44px] px-4 rounded-lg border border-neon-cyan/40 text-neon-cyan text-xs font-mono cursor-pointer"
              >
                List Vault Metadata
              </button>
              <button
                type="button"
                onClick={() => run(() => fetch('/api/v1/ecosystem/vault', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json', ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
                  body: JSON.stringify({ project: vProj, env: vEnv, key: vKey, value: vVal }),
                }))}
                className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono"
              >
                Store Encrypted
              </button>
              <button
                type="button"
                onClick={() => run(() => fetch('/api/v1/ecosystem/audit', { headers: jwt ? { Authorization: `Bearer ${jwt}` } : {} }))}
                className="min-h-[44px] px-4 rounded-lg border border-cyber-600 text-cyber-200 text-xs font-mono cursor-pointer"
              >
                Audit Ledger
              </button>
            </div>
          </div>
        )}

        {tab === 'curator' && (
          <button
            type="button"
            onClick={() => run(() => fetch('/api/v1/ecosystem/curate', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', ...(jwt ? { Authorization: `Bearer ${jwt}` } : {}) },
              body: '{}',
            }))}
            className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono"
          >
            Run Read-Only Memory Curator
          </button>
        )}

        {loading && <p className="text-xs font-mono text-cyber-400">Running on edge worker...</p>}
        {out && (
          <pre className="p-4 rounded-xl bg-cyber-900 border border-cyber-700 text-xs font-mono text-neon-green overflow-x-auto max-h-96">
            {out}
          </pre>
        )}
      </div>
    </section>
  )
}
