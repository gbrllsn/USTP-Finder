import { NavLink } from 'react-router-dom'

const tab = ({ isActive }) =>
  `whitespace-nowrap px-1 pb-2 text-sm ${isActive ? 'border-b-2 border-blue-900 font-semibold text-blue-900' : 'text-neutral-600 hover:text-neutral-900'}`

export default function AdminNav() {
  return (
    <nav className="mb-6 flex gap-5 overflow-x-auto border-b border-neutral-200">
      <NavLink to="/admin" end className={tab}>Overview</NavLink>
      <NavLink to="/admin/claims" className={tab}>Claims</NavLink>
      <NavLink to="/admin/items" className={tab}>Items</NavLink>
      <NavLink to="/admin/users" className={tab}>Users</NavLink>
      <NavLink to="/admin/audit" className={tab}>Audit log</NavLink>
      <NavLink to="/admin/backup" className={tab}>Backup</NavLink>
    </nav>
  )
}


