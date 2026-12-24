import { useEffect, useRef, useState } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'
import { useAuth } from '../contexts/AuthContext'
import { useWebSocket } from '../contexts/WebSocketContext'
import MobileNav from './MobileNav'
import {
  LayoutDashboard,
  GitBranch,
  Settings,
  LogOut,
  Sun,
  Moon,
  ChevronDown,
  Terminal,
  Sparkles,
  Brain,
  ShieldCheck,
  Users,
  BarChart3,
  Layers,
  Bug,
} from 'lucide-react'

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, authOnly: true },
  { path: '/workspace', label: 'WebVM', icon: Terminal },
  { path: '/moe', label: 'MOE', icon: Brain },
  { path: '/ecosystem', label: 'Engines', icon: Layers },
  { path: '/simulator', label: 'Simulator', icon: Bug },
  { path: '/self-improvement', label: 'Memory', icon: Sparkles },
  { path: '/repositories', label: 'Repos', icon: GitBranch, adminOnly: true },
  { path: '/analytics', label: 'Analytics', icon: BarChart3, adminOnly: true },
  { path: '/agents', label: 'Agents', icon: Users, adminOnly: true },
  { path: '/admin', label: 'Admin', icon: ShieldCheck, adminOnly: true },
  { path: '/settings', label: 'Settings', icon: Settings, authOnly: true },
]

export default function Layout() {
  const { theme, toggleTheme } = useTheme()
  const { user, logout } = useAuth()
  const { isConnected } = useWebSocket()
  const navigate = useNavigate()
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!userMenuOpen) return
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node
      if (
        (!menuRef.current || !menuRef.current.contains(target)) &&
        (!mobileMenuRef.current || !mobileMenuRef.current.contains(target))
      ) {
        setUserMenuOpen(false)
      }
    }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [userMenuOpen])

  const handleLogout = () => {
    setUserMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-cyber-900 flex flex-col">
      {/* Background grid */}
      <div className="fixed inset-0 bg-grid pointer-events-none opacity-30" />

      {/* ═══ DESKTOP HEADER ═══ */}
      <header className="hidden md:block sticky top-0 z-50 backdrop-blur-md bg-cyber-900/80 border-b border-cyber-700/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="h-16 flex items-center justify-between">
            {/* Logo */}
            <NavLink to={user ? '/' : '/workspace'} className="flex items-center gap-3" aria-label="Axiom Home">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-neon-magenta to-neon-cyan flex items-center justify-center text-cyber-900 shadow-lg shadow-neon-magenta/20">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <span className="font-bold text-lg text-white tracking-tight font-display">Axiom</span>
                <span className="text-[11px] bg-neon-magenta/10 text-neon-magenta border border-neon-magenta/30 px-2 py-0.5 rounded-full font-mono ml-2">v3.4</span>
              </div>
            </NavLink>

            {/* Desktop Navigation */}
            <nav className="flex items-center space-x-1 overflow-x-auto" aria-label="Main navigation">
              {navItems
                .filter((item) => (!item.authOnly || !!user) && (!item.adminOnly || user?.role === 'admin'))
                .map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                          isActive
                            ? 'bg-neon-magenta/10 text-neon-magenta border border-neon-magenta/30'
                            : 'text-cyber-300 hover:text-neon-cyan hover:bg-cyber-800/50'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      {item.label}
                    </NavLink>
                  )
                })}
            </nav>

            {/* Right Side Actions */}
            <div className="flex items-center gap-3">
              {/* WebSocket Status */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyber-800/50 border border-cyber-700/50">
                <span className={`w-2 h-2 rounded-full transition-colors ${isConnected ? 'bg-neon-green' : 'bg-neon-amber'}`} />
                <span className="text-xs font-mono text-cyber-400">{isConnected ? 'LIVE' : 'OFFLINE'}</span>
              </div>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-lg bg-cyber-800/50 border border-cyber-700/50 hover:bg-cyber-700/50 hover:border-neon-magenta/50 transition-all duration-200 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-5 h-5 text-neon-amber" /> : <Moon className="w-5 h-5 text-neon-cyan" />}
              </button>

              {/* User Menu / Sign In */}
              {!user ? (
                <NavLink
                  to="/login"
                  className="min-h-[44px] px-4 rounded-lg bg-neon-magenta/15 border border-neon-magenta/40 text-neon-magenta hover:bg-neon-magenta/25 text-xs font-mono flex items-center"
                >
                  Sign In
                </NavLink>
              ) : (
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-cyber-800/50 border border-cyber-700/50 hover:bg-cyber-700/50 hover:border-neon-magenta/50 transition-all duration-200 min-h-[44px] cursor-pointer"
                  aria-label="User menu"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-neon-magenta to-neon-cyan flex items-center justify-center text-cyber-900 font-bold text-sm">
                    {user?.username?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <span className="text-sm font-medium text-cyber-200">{user?.username || 'User'}</span>
                  <ChevronDown className="w-4 h-4 text-cyber-400" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-56 z-50 card-cyber-glow py-2 animate-in fade-in zoom-in-95 duration-200">
                      <div className="px-4 py-3 border-b border-cyber-700/50">
                        <p className="font-medium text-cyber-100">{user?.username}</p>
                        <p className="text-xs text-cyber-400 font-mono">{user?.email}</p>
                        <span className="badge-cyber bg-cyber-700 text-cyber-300 capitalize mt-1 inline-block">{user?.role}</span>
                      </div>
                      <NavLink
                        to="/settings"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3 text-cyber-300 hover:text-neon-cyan hover:bg-cyber-800/50 transition-colors min-h-[44px]"
                      >
                        <Settings className="w-4 h-4" />
                        Settings
                      </NavLink>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center gap-2 w-full px-4 py-3 text-red-400 hover:text-red-300 hover:bg-cyber-800/50 transition-colors min-h-[44px] cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Logout
                      </button>
                  </div>
                )}
              </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ═══ MOBILE HEADER (compact) ═══ */}
      <header className="md:hidden sticky top-0 z-50 backdrop-blur-md bg-cyber-900/90 border-b border-cyber-700/50">
        <div className="flex items-center justify-between px-4 h-14">
          {/* Logo compact */}
          <NavLink to={user ? '/' : '/workspace'} className="flex items-center gap-2" aria-label="Axiom Home">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-tr from-neon-magenta to-neon-cyan flex items-center justify-center text-cyber-900 shadow-lg shadow-neon-magenta/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <span className="font-bold text-base text-white tracking-tight font-display">Axiom</span>
          </NavLink>

          {/* Right actions: WS status + theme + avatar */}
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-neon-green' : 'bg-neon-amber'}`} />
            <button
              onClick={toggleTheme}
              className="p-2 rounded-lg hover:bg-cyber-800/50 transition-all duration-200 min-h-[44px] min-w-[44px] flex items-center justify-center cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-neon-amber" /> : <Moon className="w-5 h-5 text-neon-cyan" />}
            </button>
            {!user ? (
              <NavLink
                to="/login"
                className="min-h-[44px] px-3 rounded-lg bg-neon-magenta/15 border border-neon-magenta/40 text-neon-magenta text-xs font-mono flex items-center"
              >
                Sign In
              </NavLink>
            ) : (
            <div className="relative" ref={mobileMenuRef}>
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="w-9 h-9 rounded-full bg-gradient-to-tr from-neon-magenta to-neon-cyan flex items-center justify-center text-cyber-900 font-bold text-sm min-h-[44px] min-w-[44px] cursor-pointer"
                aria-label="User menu"
              >
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </button>
              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-48 z-50 card-cyber-glow py-2 animate-in fade-in zoom-in-95 duration-200">
                    <div className="px-4 py-3 border-b border-cyber-700/50">
                      <p className="font-medium text-cyber-100 text-sm">{user?.username}</p>
                      <span className="badge-cyber bg-cyber-700 text-cyber-300 capitalize mt-1 inline-block text-[11px]">{user?.role}</span>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex items-center gap-2 w-full px-4 py-3 text-red-400 hover:text-red-300 hover:bg-cyber-800/50 transition-colors min-h-[44px] cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      Logout
                    </button>
                </div>
              )}
            </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content — clearance for mobile bottom nav */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-8 pb-mobile-nav">
        <Outlet />
      </main>

      {/* Footer — hidden on mobile (bottom nav replaces it) */}
      <footer className="hidden md:block bg-cyber-900 border-t border-cyber-700/50 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-cyber-400">
            <div className="flex items-center gap-2">
              <Terminal className="w-4 h-4 text-neon-magenta" />
              <span className="text-cyber-300 font-semibold font-display">Axiom</span>
              <span className="hidden sm:inline">• Principled AI Engineering. Verified Code, Self-Learning Memory.</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-cyber-500 font-mono">No external dependencies beyond open standards</span>
              <NavLink to="/" className="text-neon-magenta hover:underline">Back to top</NavLink>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <MobileNav />
    </div>
  )
}
