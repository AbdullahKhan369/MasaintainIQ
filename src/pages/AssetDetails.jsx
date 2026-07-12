import { useEffect, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { supabase } from '../lib/supabaseClient'
import { useAuth } from '../context/AuthContext'

export default function AssetDetails() {
  const { id } = useParams()
  const { profile } = useAuth()
  const qrWrapperRef = useRef(null)

  const [asset, setAsset] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  // editable fields
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [condition, setCondition] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    fetchAsset()
    fetchHistory()
  }, [id])

  async function fetchAsset() {
    setLoading(true)
    const { data, error } = await supabase.from('assets').select('*').eq('id', id).single()
    if (error) {
      console.error('Error fetching asset:', error.message)
      setAsset(null)
    } else {
      setAsset(data)
      setName(data.name)
      setLocation(data.location)
      setCondition(data.condition)
      setStatus(data.status)
    }
    setLoading(false)
  }

  async function fetchHistory() {
    const { data, error } = await supabase
      .from('asset_history')
      .select('*')
      .eq('asset_id', id)
      .order('created_at', { ascending: false })

    if (!error) setHistory(data)
  }

  async function handleSave() {
    setSaving(true)
    const { error } = await supabase
      .from('assets')
      .update({ name, location, condition, status })
      .eq('id', id)

    setSaving(false)

    if (error) {
      alert('Error saving: ' + error.message)
      return
    }

    if (status !== asset.status) {
      await supabase.from('asset_history').insert({
        asset_id: id,
        action: `Status changed to ${status}`,
        actor: profile?.full_name || 'Admin',
      })
    }

    setEditing(false)
    fetchAsset()
    fetchHistory()
  }

  const publicUrl = asset ? `${window.location.origin}/asset/${asset.asset_code}` : ''

  function handleCopyLink() {
    navigator.clipboard.writeText(publicUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function handleDownloadQR() {
    // Find the SVG element rendered by QRCodeSVG, convert it to a PNG, then download it.
    const svgElement = qrWrapperRef.current.querySelector('svg')
    const svgData = new XMLSerializer().serializeToString(svgElement)
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' })
    const url = URL.createObjectURL(svgBlob)

    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      canvas.width = img.width
      canvas.height = img.height
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, 0, 0)
      URL.revokeObjectURL(url)

      const pngUrl = canvas.toDataURL('image/png')
      const link = document.createElement('a')
      link.href = pngUrl
      link.download = `${asset.asset_code}-qr.png`
      link.click()
    }
    img.src = url
  }

  if (loading) return <div className="p-8 text-slate-500">Loading...</div>
  if (!asset) return <div className="p-8 text-slate-500">Asset not found.</div>

  return (
    <div className="p-4 sm:p-8 max-w-2xl">
      <Link to="/assets" className="text-sm text-blue-600 hover:underline">
        ← Back to Assets
      </Link>

      <div className="bg-white border border-slate-200 rounded-xl p-6 mt-4">
        <div className="flex items-start justify-between mb-4 gap-3 flex-wrap">
          <div className="min-w-0">
            {editing ? (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="text-xl font-bold border border-slate-300 rounded px-2 py-1 w-full"
              />
            ) : (
              <h1 className="text-xl font-bold text-slate-900 break-words">{asset.name}</h1>
            )}
            <p className="text-sm text-slate-500 mt-1">{asset.asset_code}</p>
          </div>

          {profile?.role === 'admin' && (
            <button
              onClick={() => (editing ? handleSave() : setEditing(true))}
              disabled={saving}
              className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-1.5 rounded-lg text-sm"
            >
              {editing ? (saving ? 'Saving...' : 'Save') : 'Edit'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-slate-500 mb-1">Category</p>
            <p className="text-slate-900">{asset.category}</p>
          </div>
          <div>
            <p className="text-slate-500 mb-1">Location</p>
            {editing ? (
              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 w-full"
              />
            ) : (
              <p className="text-slate-900">{asset.location}</p>
            )}
          </div>
          <div>
            <p className="text-slate-500 mb-1">Condition</p>
            {editing ? (
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 w-full"
              >
                <option value="Good">Good</option>
                <option value="Fair">Fair</option>
                <option value="Poor">Poor</option>
              </select>
            ) : (
              <p className="text-slate-900">{asset.condition}</p>
            )}
          </div>
          <div>
            <p className="text-slate-500 mb-1">Status</p>
            {editing ? (
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="border border-slate-300 rounded px-2 py-1 w-full"
              >
                <option>Operational</option>
                <option>Issue Reported</option>
                <option>Under Inspection</option>
                <option>Under Maintenance</option>
                <option>Out of Service</option>
                <option>Retired</option>
              </select>
            ) : (
              <p className="text-slate-900">{asset.status}</p>
            )}
          </div>
        </div>
      </div>

      {/* QR Code section */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 mt-6">
        <h2 className="font-semibold text-slate-900 mb-4">Public QR Code</h2>

        <div className="flex flex-col sm:flex-row gap-6 items-start">
          <div ref={qrWrapperRef} className="bg-white p-3 border border-slate-200 rounded-lg">
            <QRCodeSVG value={publicUrl} size={160} />
          </div>

          <div className="flex-1 space-y-3">
            <div>
              <p className="text-xs text-slate-500 mb-1">Public link</p>
              <p className="text-sm text-slate-700 break-all bg-slate-50 border border-slate-200 rounded px-2 py-1.5">
                {publicUrl}
              </p>
            </div>

            <div className="flex gap-2 flex-wrap">
              <button
                onClick={handleCopyLink}
                className="bg-slate-800 hover:bg-slate-900 text-white text-sm px-3 py-1.5 rounded-lg"
              >
                {copied ? 'Copied!' : 'Copy Link'}
              </button>
              <button
                onClick={handleDownloadQR}
                className="bg-blue-600 hover:bg-blue-700 text-white text-sm px-3 py-1.5 rounded-lg"
              >
                Download QR
              </button>
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm px-3 py-1.5 rounded-lg"
              >
                Open Public Page
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 mt-6">
        <h2 className="font-semibold text-slate-900 mb-3">Activity History</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">No activity yet.</p>
        ) : (
          <ul className="space-y-3">
            {history.map((entry) => (
              <li key={entry.id} className="text-sm border-l-2 border-slate-200 pl-3">
                <p className="text-slate-900">{entry.action}</p>
                <p className="text-slate-400 text-xs">
                  {entry.actor ? `${entry.actor} · ` : ''}
                  {new Date(entry.created_at).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
