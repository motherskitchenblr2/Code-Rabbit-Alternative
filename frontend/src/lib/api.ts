/// <reference types="vite/client" />
// Axiom API base resolver: keeps relative /api/* on Vite dev & Vercel rewrites,
// routes directly to the live Cloudflare Worker on CF Pages (where _redirects cannot proxy external URLs).
// ponytail: switch to same-origin CF Pages _worker.js proxy when migrating JWTs to HttpOnly cookies.
const DEFAULT_WORKER_ORIGIN = 'https://code-rabbit-backend.mothers-kitchen.workers.dev'

export const API_BASE: string = (() => {
  const envBase = import.meta.env.VITE_API_BASE as string | undefined
  if (envBase) return envBase.replace(/\/+$/, '')
  if (typeof window === 'undefined') return ''
  const host = window.location.hostname
  if (host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app')) return ''
  return DEFAULT_WORKER_ORIGIN
})()

export function apiUrl(path: string): string {
  return path.startsWith('/api/') && API_BASE ? `${API_BASE}${path}` : path
}

let installed = false
export function installApiBase(): void {
  if (installed || !API_BASE || typeof window === 'undefined') return
  installed = true
  const nativeFetch = window.fetch.bind(window)
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    if (typeof input === 'string' && input.startsWith('/api/')) {
      return nativeFetch(`${API_BASE}${input}`, init)
    }
    return nativeFetch(input, init)
  }
}
