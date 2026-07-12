import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await signOut()
    navigate('/login')
  }

  return (
    <nav className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
      <Link to="/" className="font-bold text-lg">
        MaintainIQ
      </Link>

      <div className="flex items-center gap-4 text-sm">
        {user ? (
          <>
            <Link to="/assets" className="hover:underline">
              Assets
            </Link>

            {profile?.role === 'admin' && (
              <Link to="/issues" className="hover:underline">
                Issues
              </Link>
            )}

            {profile?.role === 'technician' && (
              <Link to="/my-issues" className="hover:underline">
                My Issues
              </Link>
            )}

            <span className="text-slate-300">
              {profile?.full_name || user.email}{' '}
              {profile?.role && (
                <span className="ml-1 px-2 py-0.5 rounded bg-slate-700 text-xs uppercase">
                  {profile.role}
                </span>
              )}
            </span>
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 px-3 py-1.5 rounded"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:underline">
              Log in
            </Link>
            <Link
              to="/signup"
              className="bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded"
            >
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  )
}
