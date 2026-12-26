import { useEffect, useState } from 'react'
import { Brain, ShieldAlert, Sparkles, Terminal } from 'lucide-react'

type PolicyMode = 'yolo' | 'ask_imp' | 'pa'

interface Expert { id: string; name: string; role: string; badge: string }
interface AnalyzeResult {
  mode: string
  risk: string
  gate: string
  reasons: string[]
  experts: Expert[]
  advisories: string[]
}
interface LocalLesson { id: string; kw: string; lesson: string }

const MODE_KEY = 'axiom_moe_policy_mode'
const MEM_KEY = 'axiom_moe_local_memory'

const POLICIES: { id: PolicyMode; label: string; desc: string }[] = [
  { id: 'yolo', label: 'Yolo', desc: 'Auto-run with risk advisories' },
  { id: 'ask_imp', label: 'Ask Imp', desc: 'Ask on destructive/security/prod actions' },
  { id: 'pa', label: 'P.A', desc: 'Always ask before executing' },
]

export default function MoeHub() {
  const [mode, setMode] = useState<PolicyMode>(() => {
    const saved = localStorage.getItem(MODE_KEY)
    return saved === 'yolo' || saved === 'pa' ? saved : 'ask_imp'
  })
  const [experts, setExperts] = useState<Expert[]>([])
  const [cmd, setCmd] = useState('git reset --hard HEAD~1')
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [lessons, setLessons] = useState<LocalLesson[]>(() => {
    try { return JSON.parse(localStorage.getItem(MEM_KEY) || '[]') as LocalLesson[] } catch { return [] }
  })
  const [kw, setKw] = useState('')
  const [lessonText, setLessonText] = useState('')

  useEffect(() => {
    fetch('/api/v1/moe/persona')
      .then((r) => r.json())
      .then((d) => setExperts(Array.isArray(d.experts) ? d.experts : []))
      .catch(() => setExperts([]))
  }, [])

  const pickMode = (m: PolicyMode) => {
    setMode(m)
    try { localStorage.setItem(MODE_KEY, m) } catch { /* ignore */ }
  }

  const runGuard = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    try {
      const res = await fetch('/api/v1/moe/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: cmd, mode, memories: lessons.map((l) => ({ trigger_kw: l.kw, lesson: l.lesson })) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Analysis failed')
      setResult(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed')
    }
  }

  const addLesson = (e: React.FormEvent) => {
    e.preventDefault()
    if (!kw.trim() || !lessonText.trim()) return
    const next = [{ id: crypto.randomUUID().slice(0, 8), kw: kw.trim(), lesson: lessonText.trim() }, ...lessons].slice(0, 50)
    setLessons(next)
    try { localStorage.setItem(MEM_KEY, JSON.stringify(next)) } catch { /* ignore */ }
    setKw('')
    setLessonText('')
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-neon-magenta" /> MOE Principal Agent
          </h1>
          <p className="text-xs text-cyber-400">6-expert routing, Terminal Guard policy &amp; Self-Learning Memory.</p>
        </div>
        <div className="flex gap-1.5 bg-cyber-800/80 border border-cyber-700 rounded-xl p-1" role="group" aria-label="Execution policy">
          {POLICIES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => pickMode(p.id)}
              title={p.desc}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-mono transition cursor-pointer ${
                mode === p.id ? 'bg-neon-magenta text-cyber-900 font-bold' : 'text-cyber-300 hover:text-white'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {experts.map((ex) => (
          <div key={ex.id} className="card-cyber-glow p-4 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-white text-sm">{ex.name}</span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30">{ex.badge}</span>
            </div>
            <p className="text-xs text-cyber-400">{ex.role}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <form onSubmit={runGuard} className="card-cyber-glow p-5 space-y-4">
          <h2 className="font-display font-bold text-white flex items-center gap-2 text-base">
            <Terminal className="w-4 h-4 text-neon-amber" /> Terminal &amp; Decision Guard
          </h2>
          <textarea
            rows={3}
            value={cmd}
            onChange={(e) => setCmd(e.target.value)}
            className="input-cyber w-full font-mono text-xs"
            placeholder="Paste a shell command or engineering action..."
          />
          <button type="submit" className="btn-cyber-magenta min-h-[44px] px-4 text-xs font-mono w-full sm:w-auto">
            Analyze Risk ({mode})
          </button>
          {error && <p className="text-xs text-red-400">{error}</p>}
          {result && (
            <div className="rounded-lg bg-cyber-900/90 border border-cyber-700 p-4 space-y-2 text-xs font-mono">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-neon-amber" />
                <span className="text-white">Risk: <strong>{result.risk}</strong></span>
                <span className={`ml-auto px-2 py-0.5 rounded ${result.gate === 'ask' ? 'bg-neon-amber/20 text-neon-amber' : 'bg-neon-green/20 text-neon-green'}`}>
                  gate: {result.gate}
                </span>
              </div>
              {result.reasons.map((r, i) => <p key={i} className="text-red-300">• {r}</p>)}
              {result.advisories.map((a, i) => <p key={i} className="text-cyber-300">→ {a}</p>)}
            </div>
          )}
        </form>

        <div className="card-cyber-glow p-5 space-y-4">
          <h2 className="font-display font-bold text-white flex items-center gap-2 text-base">
            <Sparkles className="w-4 h-4 text-neon-green" /> Local Self-Learning Memory ({lessons.length})
          </h2>
          <form onSubmit={addLesson} className="flex flex-col sm:flex-row gap-2">
            <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="keyword (e.g. apt)" className="input-cyber sm:w-36 text-xs" />
            <input value={lessonText} onChange={(e) => setLessonText(e.target.value)} placeholder="Lesson to remember..." className="input-cyber flex-1 text-xs" />
            <button type="submit" className="min-h-[44px] px-4 rounded-lg bg-neon-green/20 border border-neon-green/40 text-neon-green text-xs font-mono cursor-pointer">
              Save
            </button>
          </form>
          <ul className="space-y-2 max-h-56 overflow-y-auto">
            {lessons.length === 0 && <li className="text-xs text-cyber-500 font-mono">No local lessons yet.</li>}
            {lessons.map((l) => (
              <li key={l.id} className="rounded-lg bg-cyber-900/70 border border-cyber-700/60 p-3 text-xs flex justify-between gap-2">
                <span><strong className="text-neon-cyan font-mono">[{l.kw}]</strong> {l.lesson}</span>
                <button
                  type="button"
                  onClick={() => {
                    const next = lessons.filter((x) => x.id !== l.id)
                    setLessons(next)
                    try { localStorage.setItem(MEM_KEY, JSON.stringify(next)) } catch { /* ignore */ }
                  }}
                  className="text-cyber-500 hover:text-red-400 font-mono cursor-pointer"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
