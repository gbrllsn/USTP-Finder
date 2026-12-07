// Owned by Trix. Nobody else edits this file.
import { Routes, Route } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'

import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import LostList from './pages/LostList'
import FoundList from './pages/FoundList'
import ReportLost from './pages/ReportLost'
import ReportFound from './pages/ReportFound'
import LostDetails from './pages/LostDetails'
import FoundDetails from './pages/FoundDetails'
import MyPosts from './pages/MyPosts'
import MyClaims from './pages/MyClaims'
import Notifications from './pages/Notifications'
import AdminDashboard from './pages/AdminDashboard'
import AdminClaims from './pages/AdminClaims'
import AdminItems from './pages/AdminItems'
import AdminUsers from './pages/AdminUsers'
import NotFound from './pages/NotFound'
import AdminAudit from './pages/AdminAudit'
import AdminBackup from './pages/AdminBackup'
import DevTools from './pages/DevTools' // TEMPORARY: remove before final deploy

const guard = (page) => <ProtectedRoute>{page}</ProtectedRoute>
const adminGuard = (page) => <ProtectedRoute adminOnly>{page}</ProtectedRoute>

export default function App() {
  return (
    <>
      <Navbar />
      <Routes>
        {/* Public */}
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Logged in */}
        <Route path="/dashboard" element={guard(<Dashboard />)} />
        <Route path="/lost" element={guard(<LostList />)} />
        <Route path="/found" element={guard(<FoundList />)} />
        <Route path="/lost/new" element={guard(<ReportLost />)} />
        <Route path="/found/new" element={guard(<ReportFound />)} />
        <Route path="/lost/:id" element={guard(<LostDetails />)} />
        <Route path="/found/:id" element={guard(<FoundDetails />)} />
        <Route path="/my-posts" element={guard(<MyPosts />)} />
        <Route path="/my-claims" element={guard(<MyClaims />)} />
        <Route path="/notifications" element={guard(<Notifications />)} />

        {/* Admin only */}
        <Route path="/admin" element={adminGuard(<AdminDashboard />)} />
        <Route path="/admin/claims" element={adminGuard(<AdminClaims />)} />
        <Route path="/admin/items" element={adminGuard(<AdminItems />)} />
        <Route path="/admin/users" element={adminGuard(<AdminUsers />)} />
        <Route path="/admin/audit" element={adminGuard(<AdminAudit />)} />
        <Route path="/admin/backup" element={adminGuard(<AdminBackup />)} />

        {/* TEMPORARY test page, dev mode only. Remove before final deploy. */}
        {import.meta.env.DEV && <Route path="/dev" element={<DevTools />} />}

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  )
}

