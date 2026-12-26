import { useRef, useState } from 'react'
import { ExternalLink, RefreshCw, Shield, Terminal, Wifi } from 'lucide-react'

type TsMode = 'manual' | 'auto' | 'disable'
const TS_STORAGE_KEY = 'axiom_webvm_tailscale_v1'
const WEBVM_ORIGIN = 'https://git-fix-webvm.pages.dev'

interface TsConfig {
  mode: TsMode
  authKey: string
  controlUrl: string
}

function loadTsConfig(): TsConfig {
  try {
    const raw = localStorage.getItem(TS_STORAGE_KEY)
    if (raw) {
      const p = JSON.parse(raw) as Partial<TsConfig>
      return {
        mode: p.mode === 'auto' || p.mode === 'disable' ? p.mode : 'manual',
        authKey: typeof p.authKey === 'string' ? p.authKey : '',
        controlUrl: typeof p.controlUrl === 'string' ? p.controlUrl : '',
      }
    }
  } catch { /* ignore */ }
  return { mode: 'manual', authKey: '', controlUrl: '' }
}

function buildWebVmUrl(cfg: TsConfig, connectNow: boolean): string {
  if (cfg.mode === 'disable' || (!connectNow && cfg.mode !== 'auto') || !cfg.authKey.trim()) {
    return WEBVM_ORIGIN
  }
  const hash = new URLSearchParams({ authKey: cfg.authKey.trim() })
  if (cfg.controlUrl.trim()) hash.set('controlUrl', cfg.controlUrl.trim())
  return `${WEBVM_ORIGIN}/#${hash.toString()}`
}

export default function Workspace() {
  const [cfg, setCfg] = useState<TsConfig>(loadTsConfig)
  const [draft, setDraft] = useState<TsConfig>(cfg)
  const [src, setSrc] = useState(() => buildWebVmUrl(loadTsConfig(), false))
  const [reloadKey, setReloadKey] = useState(0)
  const dialogRef = useRef<HTMLDialogElement>(null)

  const saveCfg = (e: React.FormEvent) => {
    e.preventDefault()
    try { localStorage.setItem(TS_STORAGE_KEY, JSON.stringify(draft)) } catch { /* ignore */ }
    setCfg(draft)
    setSrc(buildWebVmUrl(draft, false))
    setReloadKey((k) => k + 1)
    dialogRef.current?.close()
  }

  const connectTs = () => {
    if (!cfg.authKey.trim() || cfg.mode === 'disable') {
      setDraft(cfg)
      dialogRef.current?.showModal()
      return
    }
    setSrc(buildWebVmUrl(cfg, true))
    setReloadKey((k) => k + 1)
  }

  return (
    <section className="flex flex-col gap-4 h-[calc(100dvh-10rem)] min-h-[520px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-neon-cyan" />
            WebVM Sandbox <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-neon-green/10 text-neon-green border border-neon-green/30">root · uid 0</span>
          </h1>
          <p className="text-xs text-cyber-400">Real client-side Debian Linux via CheerpX. Use BrowserPod Edge or Tailscale for external networking.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={connectTs}
            className="min-h-[44px] px-3 rounded-lg bg-cyber-800 hover:bg-cyber-700 border border-neon-cyan/40 text-neon-cyan text-xs font-mono flex items-center gap-1.5 cursor-pointer"
          >
            <Wifi className="w-4 h-4" /> Connect TS ({cfg.mode})
          </button>
          <button
            type="button"
            onClick={() => { setDraft(cfg); dialogRef.current?.showModal() }}
            className="min-h-[44px] px-3 rounded-lg bg-cyber-800 hover:bg-cyber-700 border border-cyber-600 text-cyber-200 text-xs font-mono flex items-center gap-1.5 cursor-pointer"
          >
            <Shield className="w-4 h-4" /> TS Settings
          </button>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            aria-label="Reload WebVM"
            className="min-h-[44px] min-w-[44px] rounded-lg bg-cyber-800 hover:bg-cyber-700 border border-cyber-600 text-cyber-200 flex items-center justify-center cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <a
            href={WEBVM_ORIGIN}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3 rounded-lg bg-neon-magenta/10 hover:bg-neon-magenta/20 border border-neon-magenta/40 text-neon-magenta text-xs font-mono flex items-center gap-1.5"
          >
            Pop out <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      <div className="relative flex-1 min-h-0 rounded-xl overflow-hidden border border-cyber-700/70 bg-black">
        <iframe
          key={reloadKey}
          src={src}
          title="Axiom WebVM Debian Terminal"
          className="absolute inset-0 w-full h-full border-0"
          allow="cross-origin-isolated; clipboard-read; clipboard-write"
        />
      </div>

      <dialog ref={dialogRef} className="rounded-2xl bg-cyber-900 text-cyber-100 border border-cyber-700 p-6 w-full max-w-md backdrop:bg-black/70">
        <form onSubmit={saveCfg} className="space-y-4">
          <h2 className="font-display font-bold text-lg text-white">Tailscale / Headscale Settings</h2>
          <p className="text-xs text-cyber-400">Stored locally in your browser only — never sent to Axiom backend servers.</p>
          <div className="grid grid-cols-3 gap-2">
            {(['manual', 'auto', 'disable'] as TsMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setDraft((d) => ({ ...d, mode: m }))}
                className={`min-h-[44px] rounded-lg border text-xs font-mono capitalize cursor-pointer ${
                  draft.mode === m
                    ? 'border-neon-cyan bg-neon-cyan/15 text-neon-cyan'
                    : 'border-cyber-700 bg-cyber-800 text-cyber-300'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-mono text-cyber-300">Auth Key (tskey-auth-...)</span>
            <input
              type="password"
              autoComplete="off"
              value={draft.authKey}
              onChange={(e) => setDraft((d) => ({ ...d, authKey: e.target.value }))}
              className="input-cyber w-full"
              placeholder="tskey-auth-..."
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-mono text-cyber-300">Headscale Control URL (optional)</span>
            <input
              type="url"
              autoComplete="off"
              value={draft.controlUrl}
              onChange={(e) => setDraft((d) => ({ ...d, controlUrl: e.target.value }))}
              className="input-cyber w-full"
              placeholder="https://headscale.example.com"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-[44px] px-4 rounded-lg border border-cyber-700 text-cyber-300 text-xs font-mono cursor-pointer">
              Cancel
            </button>
            <button type="submit" className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono">
              Save
            </button>
          </div>
        </form>
      </dialog>
    </section>
  )
}
