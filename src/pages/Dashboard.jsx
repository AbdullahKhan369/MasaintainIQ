import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

// Dashboard is the "home base" after login — bigger, icon-led cards that are
// the primary way to reach Assets / Issues / My Issues (Navbar links stay too).
export default function Dashboard() {
  const { profile } = useAuth()
  const [assetCount, setAssetCount] = useState(null)

  useEffect(() => {
    fetchAssetCount()
  }, [])

  // Small nice-to-have stat — a single count query, nothing heavy.
  async function fetchAssetCount() {
    const { count, error } = await supabase
      .from('assets')
      .select('*', { count: 'exact', head: true })

    if (!error) setAssetCount(count)
  }

  return (
    <div className="p-4 sm:p-8">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">
        Welcome, {profile?.full_name || 'there'} 👋
      </h1>
      <p className="text-slate-600 mb-6">
        You are logged in as <span className="font-semibold">{profile?.role}</span>.
        {assetCount !== null && (
          <>
            {' '}Currently tracking{' '}
            <span className="font-semibold">{assetCount}</span> asset
            {assetCount === 1 ? '' : 's'}.
          </>
        )}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
        <Link
          to="/assets"
          className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md hover:border-blue-300 transition"
        >
          <div className="flex items-center gap-3 mb-2">
            <span className="text-2xl">📦</span>
            <p className="font-semibold text-slate-900 text-lg">Assets</p>
          </div>
          <p className="text-sm text-slate-500">View, search, and manage registered assets.</p>
        </Link>

        {profile?.role === 'admin' && (
          <Link
            to="/issues"
            className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">🛠️</span>
              <p className="font-semibold text-slate-900 text-lg">Issues</p>
            </div>
            <p className="text-sm text-slate-500">
              See all reported issues and technician availability.
            </p>
          </Link>
        )}

        {profile?.role === 'technician' && (
          <Link
            to="/my-issues"
            className="bg-white border border-slate-200 rounded-xl p-6 hover:shadow-md hover:border-blue-300 transition"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">✅</span>
              <p className="font-semibold text-slate-900 text-lg">My Issues</p>
            </div>
            <p className="text-sm text-slate-500">
              Toggle on-work status and manage your assigned issues.
            </p>
          </Link>
        )}
      </div>
    </div>
  )
}
