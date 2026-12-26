import { Routes, Route, Navigate } from 'react-router-dom'
import { Analytics } from '@vercel/analytics/react'
import { useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Repositories from './pages/Repositories'
import RepositoryDetail from './pages/RepositoryDetail'
import ScanResults from './pages/ScanResults'
import Settings from './pages/Settings'
import SelfImprovement from './pages/SelfImprovement'
import AgentTeam from './pages/AgentTeam'
import TeamDashboard from './pages/analytics/TeamDashboard'
import ComplianceReport from './pages/analytics/ComplianceReport'
import Admin from './pages/Admin'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import Workspace from './pages/Workspace'
import MoeHub from './pages/MoeHub'
import Ecosystem from './pages/Ecosystem'
import Simulator from './pages/Simulator'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cyber-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-neon-magenta border-t-transparent rounded-full animate-spin"></div>
          <p className="text-cyber-400 font-mono">Initializing...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cyber-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-neon-magenta border-t-transparent rounded-full animate-spin"></div>
          <p className="text-cyber-400 font-mono">Initializing...</p>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user } = useAuth()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-cyber-900">
        <div className="w-12 h-12 border-4 border-neon-magenta border-t-transparent rounded-full animate-spin"></div>
        <p className="text-cyber-400 font-mono">Initializing...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        } />
        {/* Public Axiom Workspace & Engine Hub (parity with /app & /simulator) */}
        <Route element={<Layout />}>
          <Route path="/workspace" element={<Workspace />} />
          <Route path="/moe" element={<MoeHub />} />
          <Route path="/ecosystem" element={<Ecosystem />} />
          <Route path="/simulator" element={<Simulator />} />
          <Route path="/self-improvement" element={<SelfImprovement />} />
        </Route>
        <Route element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="/" element={<Dashboard />} />
          <Route path="/repositories" element={<Repositories />} />
          <Route path="/repositories/:id" element={<RepositoryDetail />} />
          <Route path="/repositories/:owner/:name/scan" element={<ScanResults />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/admin" element={
            <AdminOnly>
              <Admin />
            </AdminOnly>
          } />
          <Route path="/agents" element={<AgentTeam />} />
          <Route path="/analytics" element={<TeamDashboard />} />
          <Route path="/analytics/compliance" element={<ComplianceReport />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Analytics />
    </>
  )
}

export default App