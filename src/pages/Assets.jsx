import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabaseClient'

const STATUS_OPTIONS = [
  'All',
  'Operational',
  'Issue Reported',
  'Under Inspection',
  'Under Maintenance',
  'Out of Service',
  'Retired',
]

export default function Assets() {
  const [assets, setAssets] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    fetchAssets()
  }, [])

  async function fetchAssets() {
    setLoading(true)
    const { data, error } = await supabase
      .from('assets')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching assets:', error.message)
    } else {
      setAssets(data)
    }
    setLoading(false)
  }

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch =
      asset.name.toLowerCase().includes(search.toLowerCase()) ||
      asset.asset_code.toLowerCase().includes(search.toLowerCase())
    const matchesStatus = statusFilter === 'All' || asset.status === statusFilter
    return matchesSearch && matchesStatus
  })

  return (
    <div className="p-4 sm:p-8">
      <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
        <h1 className="text-2xl font-bold text-slate-900">Assets</h1>
        <Link
          to="/assets/new"
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium whitespace-nowrap"
        >
          + Register New Asset
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <input
          type="text"
          placeholder="Search by name or asset code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading assets...</p>
      ) : filteredAssets.length === 0 ? (
        <p className="text-slate-500">No assets found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredAssets.map((asset) => (
            <Link
              key={asset.id}
              to={`/assets/${asset.id}`}
              className="bg-white border border-slate-200 rounded-xl p-4 hover:shadow-md transition"
            >
              <div className="flex items-start justify-between mb-2 gap-2 flex-wrap">
                <h2 className="font-semibold text-slate-900 break-words">{asset.name}</h2>
                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded whitespace-nowrap">
                  {asset.asset_code}
                </span>
              </div>
              <p className="text-sm text-slate-500 mb-2 break-words">{asset.location}</p>
              <span
                className={`text-xs px-2 py-1 rounded font-medium ${
                  asset.status === 'Operational'
                    ? 'bg-green-100 text-green-700'
                    : asset.status === 'Retired'
                    ? 'bg-slate-200 text-slate-600'
                    : asset.status === 'Out of Service'
                    ? 'bg-red-100 text-red-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}
              >
                {asset.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
