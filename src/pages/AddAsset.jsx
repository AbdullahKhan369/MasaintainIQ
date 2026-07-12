import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'
import { generateAssetCode } from '../lib/generateAssetCode'

export default function AddAsset() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [category, setCategory] = useState('')
  const [location, setLocation] = useState('')
  const [condition, setCondition] = useState('Good')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  // Only admins should register new assets.
  if (profile && profile.role !== 'admin') {
    return (
      <div className="p-4 sm:p-8">
        <p className="text-slate-600">
          Only admins can register new assets.{' '}
          <Link to="/assets" className="text-blue-600 hover:underline">
            Back to assets
          </Link>
        </p>
      </div>
    )
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    // Try up to 5 times in case of a rare asset_code collision.
    let attempt = 0
    let inserted = null
    let lastError = null

    while (attempt < 5 && !inserted) {
      const asset_code = generateAssetCode(category)

      const { data, error } = await supabase
        .from('assets')
        .insert({
          asset_code,
          name,
          category,
          location,
          condition,
          status: 'Operational',
        })
        .select()
        .single()

      if (!error) {
        inserted = data
      } else if (error.code === '23505') {
        // duplicate asset_code — try again with a new random code
        lastError = error
        attempt++
      } else {
        lastError = error
        break
      }
    }

    setLoading(false)

    if (!inserted) {
      setError(lastError?.message || 'Could not create asset. Please try again.')
      return
    }

    // Log this in asset_history
    await supabase.from('asset_history').insert({
      asset_id: inserted.id,
      action: 'Asset registered',
      actor: profile?.full_name || 'Admin',
    })

    navigate(`/assets/${inserted.id}`)
  }

  return (
    <div className="p-4 sm:p-8 max-w-lg">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Register New Asset</h1>

      <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 space-y-4">
        {error && (
          <div className="bg-red-50 text-red-700 text-sm p-2 rounded">{error}</div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Asset name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="e.g. Classroom Projector 01"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            required
            placeholder="e.g. Electronics"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Location</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            required
            placeholder="e.g. Block A, Room 101"
            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Condition</label>
          <select
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            className="w-full border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Good">Good</option>
            <option value="Fair">Fair</option>
            <option value="Poor">Poor</option>
          </select>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2 rounded-lg"
        >
          {loading ? 'Creating...' : 'Register Asset'}
        </button>
      </form>
    </div>
  )
}
