import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

// Hides pages in the UI. The real protection is Row Level Security in Supabase.
export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, profile, isAdmin, loading } = useAuth()

  if (loading) return <p className="p-6">Loading...</p>
  if (!user) return <Navigate to="/login" replace />

  if (adminOnly) {
    if (!profile) return <p className="p-6">Loading...</p>
    if (!isAdmin) return <Navigate to="/dashboard" replace />
  }

  return children
}
